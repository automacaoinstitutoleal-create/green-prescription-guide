import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";
import {
  type LaudoData, type TreatmentRow, type AlternativeRow, type ScaleRow, type FailureReason, type AlternativeUnfitReason,
  FAILURE_REASON_LABEL, ALT_UNFIT_LABEL, CONFLICT_DECLARATION, scaleSuggestionsFor, EPILEPSY_MIN_USED, pathologyGroup,
} from "@/lib/laudoRules";

const uid = () => Math.random().toString(36).slice(2, 10);
const selectCls = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";

interface Props {
  laudo: LaudoData;
  onChange: (next: LaudoData) => void;
  pathologyNames: string[];
}

export function LaudoStructuredForm({ laudo, onChange, pathologyNames }: Props) {
  const set = (patch: Partial<LaudoData>) => onChange({ ...laudo, ...patch });
  const updTreat = (id: string, patch: Partial<TreatmentRow>) => set({ treatments: laudo.treatments.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const updAlt = (id: string, patch: Partial<AlternativeRow>) => set({ alternatives: laudo.alternatives.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  const updScale = (id: string, patch: Partial<ScaleRow>) => set({ scales: laudo.scales.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const newTreat = (name = "", susItem?: string): TreatmentRow => ({ id: uid(), name, maxDose: "", start: "", end: "", reason: "", description: "", susItem });

  const setSusStatus = (item: string, status: "usado" | "nao_usado") => {
    const susItems = laudo.susItems.map((s) => (s.item === item ? { ...s, status } : s));
    let treatments = laudo.treatments;
    if (status === "usado" && !treatments.some((t) => t.susItem === item)) treatments = [...treatments, newTreat(item, item)];
    if (status === "nao_usado") treatments = treatments.filter((t) => t.susItem !== item);
    onChange({ ...laudo, susItems, treatments });
  };

  const hasEpilepsy = pathologyNames.some((n) => pathologyGroup(n) === "epilepsia");
  const suggestions = scaleSuggestionsFor(pathologyNames);

  return (
    <div className="space-y-6">
      {/* Tratamentos prévios */}
      <section className="space-y-3 rounded-lg border p-4">
        <div>
          <h3 className="font-semibold">Tratamentos prévios (seção 4 do relatório)</h3>
          <p className="text-xs text-muted-foreground">Preencha apenas o que o paciente realmente usou. Todos os campos de cada linha são obrigatórios.</p>
        </div>

        {laudo.susItems.length > 0 && (
          <div className="space-y-2 rounded-md bg-muted/50 p-3">
            <p className="text-sm font-medium">Protocolo do SUS para o diagnóstico</p>
            {hasEpilepsy && <p className="text-xs text-muted-foreground">Epilepsia: antiepilépticos do PCDT; pelo menos {EPILEPSY_MIN_USED} devem ter sido usados.</p>}
            {laudo.susItems.map((s) => (
              <div key={s.item} className="grid gap-2 sm:grid-cols-[200px_auto_1fr] sm:items-center">
                <span className="text-sm">{s.item}</span>
                <div className="flex gap-1">
                  <Button type="button" size="sm" variant={s.status === "usado" ? "default" : "outline"} onClick={() => setSusStatus(s.item, "usado")}>Usei</Button>
                  <Button type="button" size="sm" variant={s.status === "nao_usado" ? "default" : "outline"} onClick={() => setSusStatus(s.item, "nao_usado")}>Não usei</Button>
                </div>
                {s.status === "nao_usado" && (
                  <Input aria-label={`Motivo clínico para não usar ${s.item}`} placeholder="Motivo clínico (obrigatório)" value={s.notUsedReason}
                    onChange={(e) => set({ susItems: laudo.susItems.map((x) => (x.item === s.item ? { ...x, notUsedReason: e.target.value } : x)) })} />
                )}
              </div>
            ))}
          </div>
        )}

        {laudo.treatments.map((t) => (
          <div key={t.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-6">
            <div className="sm:col-span-2"><Label className="text-xs">Medicamento/terapia</Label>
              <Input aria-label="Medicamento ou terapia" value={t.name} disabled={Boolean(t.susItem)} onChange={(e) => updTreat(t.id, { name: e.target.value })} /></div>
            <div><Label className="text-xs">Dose máxima</Label><Input aria-label={`Dose máxima de ${t.name}`} value={t.maxDose} onChange={(e) => updTreat(t.id, { maxDose: e.target.value })} /></div>
            <div><Label className="text-xs">Início</Label><Input aria-label={`Início de ${t.name}`} type="month" value={t.start} onChange={(e) => updTreat(t.id, { start: e.target.value })} /></div>
            <div><Label className="text-xs">Fim</Label><Input aria-label={`Fim de ${t.name}`} type="month" value={t.end} onChange={(e) => updTreat(t.id, { end: e.target.value })} /></div>
            <div><Label className="text-xs">Motivo da falha</Label>
              <select aria-label={`Motivo da falha de ${t.name}`} className={selectCls} value={t.reason} onChange={(e) => updTreat(t.id, { reason: e.target.value as FailureReason })}>
                <option value="">Selecione</option>
                {Object.entries(FAILURE_REASON_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></div>
            <div className="sm:col-span-5"><Input aria-label={`Descrição da falha de ${t.name}`} placeholder="Descrição (obrigatória)" value={t.description} onChange={(e) => updTreat(t.id, { description: e.target.value })} /></div>
            <Button type="button" variant="ghost" size="sm" disabled={Boolean(t.susItem)} onClick={() => set({ treatments: laudo.treatments.filter((x) => x.id !== t.id) })}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => set({ treatments: [...laudo.treatments, newTreat()] })}><Plus className="mr-1 h-4 w-4" /> Adicionar outro tratamento</Button>
      </section>

      {/* Alternativas */}
      <section className="space-y-3 rounded-lg border p-4">
        <div>
          <h3 className="font-semibold">Alternativas disponíveis no Brasil</h3>
          <p className="text-xs text-muted-foreground">Inclua produtos de Cannabis vendidos em farmácias. Registre só o que foi de fato avaliado.</p>
        </div>
        {laudo.alternatives.map((a) => (
          <div key={a.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-6">
            <div className="sm:col-span-3"><Label className="text-xs">Opção</Label><Input aria-label="Alternativa" value={a.option} onChange={(e) => updAlt(a.id, { option: e.target.value })} /></div>
            <div className="sm:col-span-2 flex items-end gap-1">
              <Button type="button" size="sm" variant={a.status === "usado" ? "default" : "outline"} onClick={() => updAlt(a.id, { status: "usado" })}>Usei</Button>
              <Button type="button" size="sm" variant={a.status === "nao_serve" ? "default" : "outline"} onClick={() => updAlt(a.id, { status: "nao_serve" })}>Não serve</Button>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => set({ alternatives: laudo.alternatives.filter((x) => x.id !== a.id) })}><Trash2 className="h-4 w-4" /></Button>
            {a.status === "usado" && (<>
              <Input aria-label="Produto usado" placeholder="Produto" value={a.product} onChange={(e) => updAlt(a.id, { product: e.target.value })} />
              <Input aria-label="Dose usada" placeholder="Dose" value={a.dose} onChange={(e) => updAlt(a.id, { dose: e.target.value })} />
              <Input aria-label="Tempo de uso" placeholder="Tempo" value={a.duration} onChange={(e) => updAlt(a.id, { duration: e.target.value })} />
              <Input aria-label="Resultado" className="sm:col-span-3" placeholder="Resultado" value={a.result} onChange={(e) => updAlt(a.id, { result: e.target.value })} />
            </>)}
            {a.status === "nao_serve" && (<>
              <select aria-label="Motivo de não servir" className={`${selectCls} sm:col-span-3`} value={a.unfitReason} onChange={(e) => updAlt(a.id, { unfitReason: e.target.value as AlternativeUnfitReason })}>
                <option value="">Selecione o motivo</option>
                {Object.entries(ALT_UNFIT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <Input aria-label="Detalhe do motivo" className="sm:col-span-3" placeholder={a.unfitReason === "outro" ? "Descreva (obrigatório)" : "Detalhe (opcional)"} value={a.unfitText} onChange={(e) => updAlt(a.id, { unfitText: e.target.value })} />
            </>)}
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => set({ alternatives: [...laudo.alternatives, { id: uid(), option: "", status: "", product: "", dose: "", duration: "", result: "", unfitReason: "", unfitText: "" }] })}><Plus className="mr-1 h-4 w-4" /> Adicionar alternativa</Button>
      </section>

      {/* Escalas */}
      <section className="space-y-3 rounded-lg border p-4">
        <div>
          <h3 className="font-semibold">Escalas de base (obrigatório: pelo menos 1 com valor e data)</h3>
          {suggestions.length > 0 && <p className="text-xs text-muted-foreground">Sugestões: {suggestions.join(", ")}</p>}
        </div>
        {laudo.scales.map((s) => (
          <div key={s.id} className="grid gap-2 sm:grid-cols-[1fr_120px_170px_auto]">
            <Input aria-label="Nome da escala" list="scale-suggestions" placeholder="Escala" value={s.scale} onChange={(e) => updScale(s.id, { scale: e.target.value })} />
            <Input aria-label={`Valor da escala ${s.scale}`} placeholder="Valor" value={s.value} onChange={(e) => updScale(s.id, { value: e.target.value })} />
            <Input aria-label={`Data da escala ${s.scale}`} type="date" value={s.date} onChange={(e) => updScale(s.id, { date: e.target.value })} />
            <Button type="button" variant="ghost" size="sm" onClick={() => set({ scales: laudo.scales.filter((x) => x.id !== s.id) })}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        <datalist id="scale-suggestions">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((name) => (
            <Button key={name} type="button" variant="outline" size="sm" onClick={() => set({ scales: [...laudo.scales, { id: uid(), scale: name, value: "", date: "" }] })}><Plus className="mr-1 h-3 w-3" />{name}</Button>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => set({ scales: [...laudo.scales, { id: uid(), scale: "", value: "", date: "" }] })}><Plus className="mr-1 h-3 w-3" /> Outra escala</Button>
        </div>
      </section>

      {/* Declaração */}
      <label className="flex items-start gap-3 rounded-lg border border-primary/40 p-4">
        <Checkbox aria-label="Declaração de ausência de conflito" checked={laudo.conflictDeclared} onCheckedChange={(v) => set({ conflictDeclared: v === true })} />
        <span className="text-sm"><strong>Obrigatório:</strong> {CONFLICT_DECLARATION}</span>
      </label>
    </div>
  );
}

export { Textarea };
