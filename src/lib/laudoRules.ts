// Regras do Relatório Médico Detalhado (documento aprovado em 06/11/2026).
// Funções puras e testáveis, compartilhadas entre tela, PDFs e histórico.

export const DAYS_PER_YEAR = 365;
export const DAYS_PER_QUARTER = 91;

export interface DetailedQuantity {
  dropsPerDay: number;
  bottlesYear: number;
  bottlesQuarter: number;
  dropsPerBottle: number;
}

/** Quantidade do fluxo detalhado, calculada pelo teto de dose ajustado pelo médico. */
export function calcDetailedQuantity(maintenanceDrops: number, dropsPerBottle: number): DetailedQuantity {
  const dropsPerDay = Math.max(0, maintenanceDrops) * 2;
  return {
    dropsPerDay,
    bottlesYear: Math.ceil((dropsPerDay * DAYS_PER_YEAR) / dropsPerBottle),
    bottlesQuarter: Math.ceil((dropsPerDay * DAYS_PER_QUARTER) / dropsPerBottle),
    dropsPerBottle,
  };
}

export function detailedQuantityText(q: DetailedQuantity): string {
  return `Quantidade: ${q.bottlesYear} frascos de 30 mL para 12 meses de tratamento (${q.dropsPerDay} gotas/dia × ${DAYS_PER_YEAR} dias ÷ ${q.dropsPerBottle} gotas por frasco). Necessidade por trimestre: ${q.bottlesQuarter} frascos.`;
}

/** mg de CBD por gota em precisão integral (cbdPct é fração, ex.: 0.58). */
export function cbdMgPerDrop(product: { mgMl: number; cbdPct: number; dropsPerMl: number }): number {
  return (product.mgMl * product.cbdPct) / product.dropsPerMl;
}

export function cbdMgPerDay(maintenanceDrops: number, product: { mgMl: number; cbdPct: number; dropsPerMl: number }): number {
  return maintenanceDrops * 2 * cbdMgPerDrop(product);
}

/** Formata número em pt-BR, arredondando apenas na exibição. */
export function fmtBR(value: number, digits = 2): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

// ─── Risco de interrupção ───
const RISK_PAIN = "retorno da dor em intensidade incapacitante e retomada de medicamentos que causaram efeitos adversos ou foram ineficazes";
const RISK_EPILEPSY = "recorrência de crises, com risco de lesão, internação e estado de mal epiléptico";
const RISK_TEA = "retorno de agitação, autoagressão e irritabilidade, com perda dos ganhos obtidos nas terapias";
const RISK_GENERIC = "piora do quadro clínico e perda da resposta terapêutica obtida";

function riskFor(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("fibromialgia") || n.includes("dor")) return RISK_PAIN;
  if (n.includes("epilepsia")) return RISK_EPILEPSY;
  if (n.includes("tea") || n.includes("autismo")) return RISK_TEA;
  return RISK_GENERIC;
}

/** Combina apenas os riscos aplicáveis às patologias selecionadas, sem repetir. */
export function interruptionRisk(pathologyNames: string[]): string {
  const risks = Array.from(new Set(pathologyNames.map(riskFor)));
  const specific = risks.filter((r) => r !== RISK_GENERIC);
  const list = specific.length > 0 ? specific : [RISK_GENERIC];
  if (list.length === 1) return list[0];
  return `${list.slice(0, -1).join("; ")}; e ${list[list.length - 1]}`;
}

export function interruptionRiskParagraph(pathologyNames: string[]): string {
  const r = interruptionRisk(pathologyNames);
  return `A interrupção ou ausência de acesso ao tratamento implica ${r}.`;
}

// ─── Textos sugeridos ───
export function conclusionDefault(p: { productLabel: string; doseMgDay: number; pathologyNames: string[] }): string {
  return `Considerando o quadro clínico apresentado, a falha documentada dos tratamentos listados na seção 4, incluindo os previstos no protocolo do SUS, e a inexistência de substituto nas listas oficiais do SUS ou entre os produtos de Cannabis registrados no Brasil, o tratamento com ${p.productLabel}, na dose de ${fmtBR(p.doseMgDay, 1)} mg/dia, é IMPRESCINDÍVEL para este paciente. O início e a continuidade são URGENTES, sob risco de ${interruptionRisk(p.pathologyNames)}. A resposta será reavaliada pelas escalas descritas, com relatório a cada 6 meses.`;
}

export function productJustificationDefault(p: { productLabel: string; cannabinoids: string; mgMl: number; doseMgDay: number }): string {
  return `Foi indicado o produto ${p.productLabel}, pela sua composição específica (${p.cannabinoids}) e concentração de ${fmtBR(p.mgMl, 1)} mg/mL, que permite atingir a dose de ${fmtBR(p.doseMgDay, 1)} mg/dia em volume viável para uso contínuo. Produtos de Cannabis diferem entre si em composição, concentração e perfil de canabinoides; a substituição exigiria nova titulação, com risco de perda do controle clínico.`;
}

/** Palavras obrigatórias ausentes da conclusão (gera apenas pendência interna). */
export function missingConclusionKeywords(text: string): string[] {
  const missing: string[] = [];
  if (!/IMPRESCIND[IÍ]VEL/.test(text)) missing.push("IMPRESCINDÍVEL");
  if (!/URGENTES?\b/.test(text)) missing.push("URGENTE");
  return missing;
}

/**
 * Atualiza textos sugeridos sem perder edições do médico: só substitui
 * campos cujo valor atual ainda é igual ao sugerido anteriormente (ou vazio).
 */
export function refreshUntouchedDefaults(
  current: Record<string, string>,
  previousDefaults: Record<string, string>,
  nextDefaults: Record<string, string>,
): Record<string, string> {
  const out = { ...current };
  for (const key of Object.keys(nextDefaults)) {
    const cur = current[key];
    if (!cur || !cur.trim() || cur === previousDefaults[key]) out[key] = nextDefaults[key];
  }
  return out;
}

// ═══════════════════ Entrega 2 — dados estruturados do relatório ═══════════════════
// Estrutura irmã das respostas em texto (answers), versionada dentro de
// prescription_data.laudo. Registros antigos não têm `laudo` e seguem
// usando os textos legados.

export const LAUDO_VERSION = 2;

export type FailureReason = "ineficacia" | "efeito_adverso" | "contraindicacao";
export const FAILURE_REASON_LABEL: Record<FailureReason, string> = {
  ineficacia: "Ineficácia",
  efeito_adverso: "Efeito adverso",
  contraindicacao: "Contraindicação",
};

export interface TreatmentRow {
  id: string;
  name: string;
  maxDose: string;
  start: string; // AAAA-MM ou AAAA-MM-DD
  end: string;
  reason: FailureReason | "";
  description: string;
  /** Nome do item do protocolo SUS a que esta linha corresponde, se houver */
  susItem?: string;
}

export interface SusItemStatus {
  item: string;
  status: "usado" | "nao_usado" | "";
  notUsedReason: string;
}

export type AlternativeUnfitReason = "concentracao_insuficiente" | "composicao_diferente" | "falha_anterior" | "outro";
export const ALT_UNFIT_LABEL: Record<AlternativeUnfitReason, string> = {
  concentracao_insuficiente: "Concentração insuficiente para volume viável",
  composicao_diferente: "Composição diferente",
  falha_anterior: "Falha anterior",
  outro: "Outro",
};

export interface AlternativeRow {
  id: string;
  option: string;
  status: "usado" | "nao_serve" | "";
  product: string;
  dose: string;
  duration: string;
  result: string;
  unfitReason: AlternativeUnfitReason | "";
  unfitText: string;
}

export interface ScaleRow {
  id: string;
  scale: string;
  value: string;
  date: string; // AAAA-MM-DD
}

export interface LaudoData {
  version: number;
  treatments: TreatmentRow[];
  susItems: SusItemStatus[];
  alternatives: AlternativeRow[];
  scales: ScaleRow[];
  conflictDeclared: boolean;
}

export const CONFLICT_DECLARATION =
  "Declaro não possuir vínculo comercial, financeiro ou de patrocínio com o fabricante, o importador ou o distribuidor do produto prescrito.";

export const ALTERNATIVES_CLOSING =
  "Não há, entre as alternativas terapêuticas disponíveis no mercado brasileiro, opção adequada para este paciente, pelos motivos acima.";

type PathologyGroup = "dor" | "tea" | "epilepsia" | "ansiedade" | "insonia" | "outra";
export function pathologyGroup(name: string): PathologyGroup {
  const n = name.toLowerCase();
  if (n.includes("fibromialgia") || n.includes("dor")) return "dor";
  if (n.includes("tea") || n.includes("autismo")) return "tea";
  if (n.includes("epilepsia")) return "epilepsia";
  if (n.includes("ansiedade") || n.includes("pânico")) return "ansiedade";
  if (n.includes("insônia")) return "insonia";
  return "outra";
}

/**
 * Itens do protocolo SUS exibidos automaticamente.
 * Dor/fibromialgia e TEA: lista definida no documento aprovado.
 * Epilepsia: antiepilépticos do PCDT Epilepsia (Portaria Conjunta
 * SAES/SCTIE/MS nº 17/2018), sem acrescentar fármacos fora dessa lista.
 */
export const SUS_PROTOCOL: Partial<Record<PathologyGroup, string[]>> = {
  dor: ["Amitriptilina", "Nortriptilina", "Gabapentina", "Morfina"],
  tea: ["Risperidona"],
  epilepsia: [
    "Valproato de sódio / ácido valproico", "Carbamazepina", "Lamotrigina", "Topiramato",
    "Levetiracetam", "Fenobarbital", "Fenitoína", "Clobazam", "Etossuximida", "Gabapentina",
    "Primidona", "Vigabatrina",
  ],
};
export const EPILEPSY_MIN_USED = 2;

export function susItemsFor(pathologyNames: string[]): string[] {
  const out: string[] = [];
  for (const n of pathologyNames) for (const i of SUS_PROTOCOL[pathologyGroup(n)] ?? []) if (!out.includes(i)) out.push(i);
  return out;
}

export const SCALE_SUGGESTIONS: Record<PathologyGroup, string[]> = {
  dor: ["EVA (0–10)", "FIQR"],
  tea: ["CGI-S", "ATEC", "ABC"],
  epilepsia: ["Crises/mês (últimos 3 meses)"],
  ansiedade: ["GAD-7", "HAM-A"],
  insonia: ["ISI"],
  outra: [],
};
export function scaleSuggestionsFor(pathologyNames: string[]): string[] {
  return Array.from(new Set(pathologyNames.flatMap((n) => SCALE_SUGGESTIONS[pathologyGroup(n)])));
}

/** Sincroniza a lista SUS com as patologias, preservando o que já foi preenchido. */
export function syncSusItems(current: SusItemStatus[], pathologyNames: string[]): SusItemStatus[] {
  return susItemsFor(pathologyNames).map((item) => current.find((c) => c.item === item) ?? { item, status: "", notUsedReason: "" });
}

export function emptyLaudo(): LaudoData {
  return { version: LAUDO_VERSION, treatments: [], susItems: [], alternatives: [], scales: [], conflictDeclared: false };
}

const filled = (s: string | undefined) => Boolean(s && s.trim());
function treatmentComplete(t: TreatmentRow) {
  return filled(t.name) && filled(t.maxDose) && filled(t.start) && filled(t.end) && t.reason !== "" && filled(t.description);
}

/** Pendências que BLOQUEIAM a emissão (esclarecimento do usuário de 06/11/2026). */
export function blockingIssues(input: { laudo: LaudoData; weight: number | null | undefined; pathologyNames: string[] }): string[] {
  const { laudo, weight, pathologyNames } = input;
  const issues: string[] = [];
  if (!weight || weight <= 0) issues.push("Informe o peso do paciente (maior que zero) no cadastro.");
  const validScales = laudo.scales.filter((s) => filled(s.scale) && filled(s.value) && filled(s.date));
  if (validScales.length < 1) issues.push("Registre pelo menos uma escala com valor e data.");
  if (laudo.scales.some((s) => (filled(s.scale) || filled(s.value) || filled(s.date)) && !(filled(s.scale) && filled(s.value) && filled(s.date))))
    issues.push("Complete nome, valor e data de todas as escalas iniciadas.");
  for (const t of laudo.treatments) if (!treatmentComplete(t)) { issues.push(`Complete todos os campos do tratamento "${t.name || "sem nome"}".`); }
  for (const s of laudo.susItems) {
    if (s.status === "") issues.push(`Protocolo SUS: indique se usou ${s.item}.`);
    else if (s.status === "nao_usado" && !filled(s.notUsedReason)) issues.push(`Protocolo SUS: informe o motivo clínico para não ter usado ${s.item}.`);
    else if (s.status === "usado" && !laudo.treatments.some((t) => t.susItem === s.item && treatmentComplete(t)))
      issues.push(`Protocolo SUS: preencha a linha de tratamento de ${s.item}.`);
  }
  if (pathologyNames.some((n) => pathologyGroup(n) === "epilepsia")) {
    const used = laudo.susItems.filter((s) => SUS_PROTOCOL.epilepsia!.includes(s.item) && s.status === "usado").length;
    if (used < EPILEPSY_MIN_USED) issues.push(`Epilepsia: registre pelo menos ${EPILEPSY_MIN_USED} antiepilépticos do protocolo já utilizados.`);
  }
  if (laudo.treatments.length === 0) issues.push("Adicione pelo menos um tratamento prévio na tabela.");
  if (laudo.alternatives.length === 0) issues.push("Registre pelo menos uma alternativa disponível no Brasil (incluindo Cannabis em farmácias).");
  for (const a of laudo.alternatives) {
    const label = a.option || "sem nome";
    if (!filled(a.option) || a.status === "") issues.push(`Alternativa "${label}": informe a opção e se foi usada ou não serve.`);
    else if (a.status === "usado" && !(filled(a.product) && filled(a.dose) && filled(a.duration) && filled(a.result)))
      issues.push(`Alternativa "${label}": preencha produto, dose, tempo e resultado.`);
    else if (a.status === "nao_serve" && (a.unfitReason === "" || (a.unfitReason === "outro" && !filled(a.unfitText))))
      issues.push(`Alternativa "${label}": informe o motivo.`);
  }
  if (!laudo.conflictDeclared) issues.push("Marque a declaração de ausência de vínculo com o fabricante.");
  return issues;
}

// ─── Roteiros curtos para ditado (evolução, sintomas, impacto) ───
export const DICTATION_SCRIPT = "Quando começou? Como piorou? O que o paciente deixou de conseguir fazer?";
export const STORY_FIELDS = ["evolucao", "sintomas_atuais", "impacto_funcional"] as const;
export const STANDARD_STORY_WARNING = "O relato do paciente está igual ao texto padrão. Descreva o caso deste paciente.";
export function storyIsStandard(answers: Record<string, string>): boolean {
  return STORY_FIELDS.some((f) => (answers[f] ?? "").trim() === DICTATION_SCRIPT);
}

// ─── Dose no relatório ───
export function doseReportText(p: { initialMgDay: number; maxMgDay: number; weightKg: number }): string {
  return `Dose inicial de ${fmtBR(p.initialMgDay, 1)} mg/dia, com ajuste progressivo conforme resposta clínica até ${fmtBR(p.maxMgDay, 1)} mg/dia (${fmtBR(p.maxMgDay / p.weightKg, 2)} mg/kg/dia). A quantidade foi calculada pela dose máxima do ajuste, para evitar interrupção do tratamento durante a titulação.`;
}

// ─── Pendências internas (revisão; nunca bloqueiam nem avisam o médico, exceto relato padrão) ───
export interface ReviewFinding { code: string; section: string; what: string; why: string; fix: string }

/**
 * Mapeamento conservador patologia → especialidades de RQE compatíveis.
 * Usado apenas para pendência interna; sem RQE ou sem correspondência = revisar.
 * O RQE é autodeclarado e não é verificado em registro oficial.
 */
export const RQE_AREAS: Record<PathologyGroup, string[]> = {
  dor: ["dor", "reumatologia", "anestesiologia", "neurologia", "fisiatria", "medicina física"],
  tea: ["psiquiatria", "neurologia", "neuropediatria", "pediatria"],
  epilepsia: ["neurologia", "neuropediatria", "neurofisiologia"],
  ansiedade: ["psiquiatria"],
  insonia: ["psiquiatria", "neurologia", "medicina do sono"],
  outra: [],
};

export function reviewFindings(s: {
  conclusion: string; rqe?: string | null; rqeSpecialty?: string | null; pathologyNames: string[];
  rqeDeclaredNone?: boolean;
  maxMgDay: number; weightKg: number; literatureMaxMgDay: number; answers: Record<string, string>;
}): ReviewFinding[] {
  const out: ReviewFinding[] = [];
  const kw = missingConclusionKeywords(s.conclusion);
  if (kw.length) out.push({ code: "palavras_conclusao", section: "Conclusão clínica", what: `Faltam: ${kw.join(", ")}`, why: "A conclusão sugerida traz essas palavras e elas foram removidas.", fix: "Reinserir IMPRESCINDÍVEL e URGENTES na conclusão, se clinicamente adequado." });
  const groups = Array.from(new Set(s.pathologyNames.map(pathologyGroup))).filter((g) => RQE_AREAS[g].length);
  const spec = (s.rqeSpecialty ?? "").toLowerCase();
  if (s.rqeDeclaredNone)
    out.push({ code: "medico_sem_rqe", section: "Identificação do médico", what: "Médico sem RQE", why: "O médico declarou não possuir RQE.", fix: "Avaliar se o relatório deve ser assinado por médico com RQE na área da patologia." });
  else if (!s.rqe?.trim() || (groups.length && !groups.every((g) => RQE_AREAS[g].some((a) => spec.includes(a)))))
    out.push({ code: "rqe", section: "Identificação do médico", what: s.rqe?.trim() ? `RQE em "${s.rqeSpecialty || "—"}" não corresponde à área da patologia` : "RQE ausente", why: "Relatório sem RQE na área da patologia tende a ser questionado.", fix: "Confirmar RQE e especialidade no perfil do médico." });
  if (s.literatureMaxMgDay > 0 && s.maxMgDay > s.literatureMaxMgDay + 1e-9)
    out.push({ code: "dose_acima", section: "Protocolo terapêutico", what: `Dose máxima ${fmtBR(s.maxMgDay, 2)} mg/dia acima de ${fmtBR(s.literatureMaxMgDay, 0)} mg/dia da literatura`, why: "Dose acima da faixa do catálogo/literatura.", fix: "Conferir a dose ou justificar clinicamente no relatório." });
  if (storyIsStandard(s.answers))
    out.push({ code: "relato_padrao", section: "História da doença atual", what: "Relato igual ao roteiro padrão", why: "O relato não descreve o caso deste paciente.", fix: "Descrever evolução, sintomas e impacto do paciente." });
  return out;
}

export function reviewStatusLabel(findings: unknown[]): string {
  return findings.length ? `Revisar (${findings.length})` : "OK";
}

/** Janela de RQE no login: aparece só se o médico não tem RQE e ainda não respondeu. */
export function shouldAskRqe(p: { rqe?: string | null; rqe_prompt_answered_at?: string | null; rqe_declared_none?: boolean } | null): boolean {
  if (!p) return false;
  return !p.rqe?.trim() && !p.rqe_prompt_answered_at && !p.rqe_declared_none;
}
