ALTER TABLE public.doctor_profiles ADD COLUMN IF NOT EXISTS rqe text NULL;
ALTER TABLE public.doctor_profiles ADD COLUMN IF NOT EXISTS especialidade_rqe text NULL;
COMMENT ON COLUMN public.doctor_profiles.rqe IS 'RQE autodeclarado pelo médico; não verificado';