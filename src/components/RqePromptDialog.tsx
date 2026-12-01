import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { reportAppError } from "@/lib/errorLogger";
import { shouldAskRqe } from "@/lib/laudoRules";

const DISMISS_KEY = "precision_rqe_prompt_later";

/** Pede RQE uma única vez; nunca bloqueia o uso da plataforma. */
export function RqePromptDialog() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [rqe, setRqe] = useState("");
  const [spec, setSpec] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || sessionStorage.getItem(DISMISS_KEY) === user.id) return;
    supabase.from("doctor_profiles").select("rqe, rqe_prompt_answered_at, rqe_declared_none").eq("user_id", user.id).maybeSingle()
      .then(({ data, error }) => {
        if (error) void reportAppError({ screen: "estrutura_principal", operation: "carregar_rqe", stage: "janela_rqe", error, doctorId: user.id });
        if (shouldAskRqe(data)) setOpen(true);
      });
  }, [user]);

  const save = async (none: boolean) => {
    if (!user) return;
    if (!none && !rqe.trim()) { toast.error("Informe o número do RQE ou marque 'Não possuo RQE'."); return; }
    setSaving(true);
    const update = none
      ? { rqe: null, especialidade_rqe: null, rqe_declared_none: true, rqe_prompt_answered_at: new Date().toISOString() }
      : { rqe: rqe.trim(), especialidade_rqe: spec.trim() || null, rqe_declared_none: false, rqe_prompt_answered_at: new Date().toISOString() };
    const { error } = await supabase.from("doctor_profiles").update(update).eq("user_id", user.id);
    setSaving(false);
    if (error) {
      void reportAppError({ screen: "estrutura_principal", operation: "salvar_rqe", stage: "janela_rqe", error, doctorId: user.id });
      toast.error("Não foi possível salvar agora. Você pode preencher depois em Meu perfil.");
      return;
    }
    toast.success(none ? "Resposta registrada." : "RQE salvo no seu perfil.");
    setOpen(false);
  };

  const later = (o: boolean) => {
    if (!o && user) sessionStorage.setItem(DISMISS_KEY, user.id);
    setOpen(o);
  };

  return (
    <Dialog open={open} onOpenChange={later}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Informe seu RQE</DialogTitle>
          <DialogDescription>
            O RQE e a especialidade aparecem no cabeçalho e na assinatura do relatório médico. Você pode continuar usando a plataforma normalmente.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rqe-num">RQE nº</Label>
            <Input id="rqe-num" value={rqe} onChange={(e) => setRqe(e.target.value)} className="font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rqe-spec">Especialidade do RQE</Label>
            <Input id="rqe-spec" value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="Ex.: Reumatologia" />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="outline" disabled={saving} onClick={() => save(true)}>Não possuo RQE</Button>
          <Button disabled={saving} onClick={() => save(false)}>Salvar RQE</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
