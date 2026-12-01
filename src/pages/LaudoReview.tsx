import { Fragment, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { reportAppError } from "@/lib/errorLogger";
import { reviewStatusLabel, type ReviewFinding } from "@/lib/laudoRules";

interface Row { id: string; created_at: string; patient_name: string; doctor_name: string | null; doctor_crm: string | null; pathology: string | null; findings: ReviewFinding[] }

export default function LaudoReview() {
  const { user } = useAuth();
  const [state, setState] = useState<"loading" | "forbidden" | "ok">("loading");
  const [rows, setRows] = useState<Row[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("list_laudos_for_review").then(({ data, error }) => {
      if (error) {
        if (error.code !== "42501") void reportAppError({ screen: "revisao_laudos", operation: "listar_laudos", stage: "carregamento", error, doctorId: user.id });
        setState("forbidden");
        return;
      }
      setRows((data ?? []) as unknown as Row[]);
      setState("ok");
    });
  }, [user]);

  const openPdf = async (id: string) => {
    const win = window.open("", "_blank");
    const { data: l } = await supabase.from("generated_laudos").select("storage_path").eq("id", id).maybeSingle();
    const { data, error } = l?.storage_path
      ? await supabase.storage.from("laudos").createSignedUrl(l.storage_path, 300)
      : { data: null, error: new Error("Arquivo indisponível") };
    if (error || !data) {
      win?.close();
      void reportAppError({ screen: "revisao_laudos", operation: "abrir_pdf", stage: "link_temporario", error, doctorId: user?.id });
      toast.error("Não foi possível abrir o PDF.");
      return;
    }
    if (win) win.location.href = data.signedUrl; else window.location.href = data.signedUrl;
  };

  return (
    <AppShell pageEyebrow="Equipe interna" pageTitle="Revisão de laudos" pageDescription="Relatórios detalhados gerados na plataforma e suas pendências internas.">
      {state === "loading" && <p className="text-[13px] text-ink-soft">Carregando…</p>}
      {state === "forbidden" && <div className="card-editorial p-6 text-[13.5px]">Acesso restrito à equipe interna de revisão.</div>}
      {state === "ok" && (
        <div className="card-editorial overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="border-b border-border text-left text-ink-soft">
              <tr><th className="p-3">Paciente</th><th className="p-3">Médico</th><th className="p-3">Data</th><th className="p-3">Situação</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-ink-soft">Nenhum laudo gerado ainda.</td></tr>}
              {rows.map((r) => (
                <Fragment key={r.id}>
                  <tr className="border-b border-border">
                    <td className="p-3 font-medium">{r.patient_name}<div className="text-[11.5px] text-ink-soft">{r.pathology}</div></td>
                    <td className="p-3">{r.doctor_name || "—"}<div className="font-mono text-[11px] text-ink-soft">CRM {r.doctor_crm || "—"}</div></td>
                    <td className="p-3">{new Date(r.created_at).toLocaleDateString("pt-BR")}</td>
                    <td className="p-3">
                      <button onClick={() => setOpenId(openId === r.id ? null : r.id)} disabled={!r.findings.length}>
                        <Badge variant={r.findings.length ? "destructive" : "secondary"}>{reviewStatusLabel(r.findings)}</Badge>
                      </button>
                    </td>
                    <td className="p-3 text-right"><Button size="sm" variant="outline" onClick={() => openPdf(r.id)}>Abrir PDF</Button></td>
                  </tr>
                  {openId === r.id && (
                    <tr className="border-b border-border bg-muted/40">
                      <td colSpan={5} className="p-4">
                        <ul className="space-y-3">
                          {r.findings.map((f) => (
                            <li key={f.code} className="text-[12.5px]">
                              <p className="font-semibold">{f.what} <span className="font-normal text-ink-soft">· {f.section}</span></p>
                              <p><span className="text-ink-soft">Por quê:</span> {f.why}</p>
                              <p><span className="text-ink-soft">Como corrigir:</span> {f.fix}</p>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
