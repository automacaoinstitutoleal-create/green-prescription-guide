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
