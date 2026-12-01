ALTER TABLE public.doctor_profiles ADD COLUMN IF NOT EXISTS rqe_declared_none boolean NOT NULL DEFAULT false;
ALTER TABLE public.doctor_profiles ADD COLUMN IF NOT EXISTS rqe_prompt_answered_at timestamptz NULL;

CREATE TYPE public.app_role AS ENUM ('laudo_reviewer');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.generated_laudos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ready','failed')),
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  doctor_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  storage_path text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  finalized_at timestamptz NULL
);
CREATE INDEX generated_laudos_doctor_idx ON public.generated_laudos (doctor_id);
CREATE INDEX generated_laudos_status_idx ON public.generated_laudos (status, created_at DESC);
GRANT SELECT, INSERT ON public.generated_laudos TO authenticated;
GRANT ALL ON public.generated_laudos TO service_role;
ALTER TABLE public.generated_laudos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and reviewers can read laudos" ON public.generated_laudos FOR SELECT TO authenticated
  USING ((select auth.uid()) = doctor_id OR (status = 'ready' AND (select public.has_role((select auth.uid()), 'laudo_reviewer'))));
CREATE POLICY "Owners can register laudos" ON public.generated_laudos FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = doctor_id);

-- Snapshot é copiado do servidor: o cliente não fornece dados nem estado.
CREATE OR REPLACE FUNCTION public.generated_laudos_before_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record; d record;
BEGIN
  SELECT * INTO p FROM public.prescriptions WHERE id = NEW.prescription_id;
  IF p IS NULL OR p.doctor_id <> auth.uid() THEN RAISE EXCEPTION 'prescription not owned'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patients WHERE id = p.patient_id AND doctor_id = auth.uid()) THEN RAISE EXCEPTION 'patient not owned'; END IF;
  SELECT rqe, especialidade_rqe, rqe_declared_none INTO d FROM public.doctor_profiles WHERE user_id = auth.uid();
  NEW.doctor_id := auth.uid();
  NEW.patient_id := p.patient_id;
  NEW.snapshot := COALESCE(p.prescription_data, '{}'::jsonb);
  NEW.doctor_snapshot := jsonb_build_object('rqe', d.rqe, 'especialidade_rqe', d.especialidade_rqe, 'rqe_declared_none', COALESCE(d.rqe_declared_none, false));
  NEW.status := 'pending';
  NEW.storage_path := NULL;
  NEW.finalized_at := NULL;
  NEW.created_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.generated_laudos_before_insert() FROM public, anon, authenticated;
CREATE TRIGGER generated_laudos_before_insert BEFORE INSERT ON public.generated_laudos
  FOR EACH ROW EXECUTE FUNCTION public.generated_laudos_before_insert();

-- Finaliza o registro somente se o PDF existir no armazenamento privado.
CREATE OR REPLACE FUNCTION public.finalize_generated_laudo(_id uuid, _success boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, storage AS $$
DECLARE l record; path text;
BEGIN
  SELECT * INTO l FROM public.generated_laudos WHERE id = _id AND doctor_id = auth.uid() AND status = 'pending';
  IF l IS NULL THEN RAISE EXCEPTION 'laudo not found'; END IF;
  path := l.doctor_id::text || '/' || l.id::text || '.pdf';
  IF _success AND EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'laudos' AND name = path) THEN
    UPDATE public.generated_laudos SET status = 'ready', storage_path = path, finalized_at = now() WHERE id = _id;
    RETURN 'ready';
  END IF;
  UPDATE public.generated_laudos SET status = 'failed', finalized_at = now() WHERE id = _id;
  RETURN 'failed';
END $$;
REVOKE EXECUTE ON FUNCTION public.finalize_generated_laudo(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.finalize_generated_laudo(uuid, boolean) TO authenticated;

-- Pendências derivadas no servidor (espelha reviewFindings de src/lib/laudoRules.ts).
CREATE OR REPLACE FUNCTION public.laudo_review_findings(s jsonb, d jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE out jsonb := '[]'::jsonb; concl text; script text := 'Quando começou? Como piorou? O que o paciente deixou de conseguir fazer?';
  missing text[] := '{}'; spec text; rqe text; names text[]; g text; ok boolean := true; areas text[]; maxd numeric; litd numeric;
BEGIN
  concl := COALESCE(s->'anamneseAnswers'->>'conclusao_texto', '');
  IF concl !~ 'IMPRESCIND[IÍ]VEL' THEN missing := missing || 'IMPRESCINDÍVEL'; END IF;
  IF concl !~ 'URGENTES?\y' THEN missing := missing || 'URGENTE'; END IF;
  IF array_length(missing, 1) > 0 THEN
    out := out || jsonb_build_object('code','palavras_conclusao','section','Conclusão clínica','what','Faltam: ' || array_to_string(missing, ', '),'why','A conclusão sugerida traz essas palavras e elas foram removidas.','fix','Reinserir IMPRESCINDÍVEL e URGENTES na conclusão, se clinicamente adequado.');
  END IF;

  IF COALESCE((d->>'rqe_declared_none')::boolean, false) THEN
    out := out || jsonb_build_object('code','medico_sem_rqe','section','Identificação do médico','what','Médico sem RQE','why','O médico declarou não possuir RQE.','fix','Avaliar se o relatório deve ser assinado por médico com RQE na área da patologia.');
  ELSE
    rqe := btrim(COALESCE(s->>'doctorRqe', ''));
    spec := lower(COALESCE(s->>'doctorRqeSpecialty', ''));
    SELECT array_agg(lower(x->>'name')) INTO names FROM jsonb_array_elements(COALESCE(s->'pathologies', '[]'::jsonb)) x;
    FOREACH g IN ARRAY COALESCE(names, '{}') LOOP
      areas := CASE
        WHEN g LIKE '%fibromialgia%' OR g LIKE '%dor%' THEN ARRAY['dor','reumatologia','anestesiologia','neurologia','fisiatria','medicina física']
        WHEN g LIKE '%tea%' OR g LIKE '%autismo%' THEN ARRAY['psiquiatria','neurologia','neuropediatria','pediatria']
        WHEN g LIKE '%epilepsia%' THEN ARRAY['neurologia','neuropediatria','neurofisiologia']
        WHEN g LIKE '%ansiedade%' OR g LIKE '%pânico%' THEN ARRAY['psiquiatria']
        WHEN g LIKE '%insônia%' THEN ARRAY['psiquiatria','neurologia','medicina do sono']
        ELSE NULL END;
      IF areas IS NOT NULL AND NOT EXISTS (SELECT 1 FROM unnest(areas) a WHERE position(a IN spec) > 0) THEN ok := false; END IF;
    END LOOP;
    IF rqe = '' OR NOT ok THEN
      out := out || jsonb_build_object('code','rqe','section','Identificação do médico','what', CASE WHEN rqe = '' THEN 'RQE ausente' ELSE 'RQE em "' || COALESCE(NULLIF(s->>'doctorRqeSpecialty',''),'—') || '" não corresponde à área da patologia' END,'why','Relatório sem RQE na área da patologia tende a ser questionado.','fix','Confirmar RQE e especialidade no perfil do médico.');
    END IF;
  END IF;

  maxd := NULLIF(s->>'maxCbdMgDay','')::numeric; litd := NULLIF(s->>'literatureMaxMgDay','')::numeric;
  IF litd > 0 AND maxd > litd THEN
    out := out || jsonb_build_object('code','dose_acima','section','Protocolo terapêutico','what','Dose máxima ' || replace(round(maxd,2)::text,'.',',') || ' mg/dia acima de ' || replace(round(litd,0)::text,'.',',') || ' mg/dia da literatura','why','Dose acima da faixa do catálogo/literatura.','fix','Conferir a dose ou justificar clinicamente no relatório.');
  END IF;

  IF btrim(COALESCE(s->'anamneseAnswers'->>'evolucao','')) = script OR btrim(COALESCE(s->'anamneseAnswers'->>'sintomas_atuais','')) = script OR btrim(COALESCE(s->'anamneseAnswers'->>'impacto_funcional','')) = script THEN
    out := out || jsonb_build_object('code','relato_padrao','section','História da doença atual','what','Relato igual ao roteiro padrão','why','O relato não descreve o caso deste paciente.','fix','Descrever evolução, sintomas e impacto do paciente.');
  END IF;
  RETURN out;
END $$;
REVOKE EXECUTE ON FUNCTION public.laudo_review_findings(jsonb, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.laudo_review_findings(jsonb, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.list_laudos_for_review()
RETURNS TABLE (id uuid, created_at timestamptz, patient_name text, doctor_name text, doctor_crm text, pathology text, findings jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'laudo_reviewer') THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
  SELECT l.id, l.created_at, pt.full_name, dp.full_name, dp.crm, l.snapshot->>'pathology',
    public.laudo_review_findings(l.snapshot, l.doctor_snapshot || jsonb_build_object('rqe_declared_none', COALESCE(dp.rqe_declared_none, false) OR COALESCE((l.doctor_snapshot->>'rqe_declared_none')::boolean, false)))
  FROM public.generated_laudos l
  JOIN public.patients pt ON pt.id = l.patient_id
  LEFT JOIN public.doctor_profiles dp ON dp.user_id = l.doctor_id
  WHERE l.status = 'ready'
  ORDER BY l.created_at DESC;
END $$;
REVOKE EXECUTE ON FUNCTION public.list_laudos_for_review() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.list_laudos_for_review() TO authenticated;

-- Armazenamento privado: o médico grava/lê só a própria pasta; revisores leem tudo.
CREATE POLICY "Doctors upload own laudos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'laudos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Doctors and reviewers read laudos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'laudos' AND ((storage.foldername(name))[1] = (select auth.uid())::text OR (select public.has_role((select auth.uid()), 'laudo_reviewer'))));