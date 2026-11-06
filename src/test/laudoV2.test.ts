import { describe, it, expect } from "vitest";
import {
  emptyLaudo, syncSusItems, susItemsFor, blockingIssues, scaleSuggestionsFor, doseReportText, cbdMgPerDay,
  reviewFindings, storyIsStandard, DICTATION_SCRIPT, type LaudoData, conclusionDefault,
} from "@/lib/laudoRules";
import { doctorCredentialLine } from "@/lib/pdfTheme";
import { PRODUCTS } from "@/lib/prescriptionData";

const relief = PRODUCTS.find((p) => p.name === "RELIEF")!;
const fibro = ["Fibromialgia"];

function completeFibroLaudo(): LaudoData {
  const l = emptyLaudo();
  l.susItems = syncSusItems([], fibro).map((s) => ({ ...s, status: "usado" as const }));
  l.treatments = l.susItems.map((s, i) => ({ id: String(i), name: s.item, susItem: s.item, maxDose: "x", start: "2024-01", end: "2024-06", reason: "ineficacia" as const, description: "sem resposta" }));
  l.alternatives = [{ id: "a", option: "CBD de farmácia", status: "nao_serve", product: "", dose: "", duration: "", result: "", unfitReason: "concentracao_insuficiente", unfitText: "" }];
  l.scales = [{ id: "s", scale: "EVA (0–10)", value: "8", date: "2026-11-01" }, { id: "f", scale: "FIQR", value: "72", date: "2026-11-01" }];
  l.conflictDeclared = true;
  return l;
}

describe("protocolo SUS", () => {
  it("fibromialgia mostra os 4 fármacos", () => expect(susItemsFor(fibro)).toEqual(["Amitriptilina", "Nortriptilina", "Gabapentina", "Morfina"]));
  it("TEA mostra risperidona", () => expect(susItemsFor(["Autismo (TEA)"])).toEqual(["Risperidona"]));
  it("epilepsia exige pelo menos 2 usados", () => {
    const l = emptyLaudo();
    l.susItems = syncSusItems([], ["Epilepsia"]).map((s) => ({ ...s, status: "nao_usado" as const, notUsedReason: "x" }));
    expect(blockingIssues({ laudo: l, weight: 30, pathologyNames: ["Epilepsia"] }).some((i) => i.includes("pelo menos 2"))).toBe(true);
  });
  it("não usado sem motivo bloqueia", () => {
    const l = completeFibroLaudo();
    l.susItems[0] = { ...l.susItems[0], status: "nao_usado", notUsedReason: "" };
    expect(blockingIssues({ laudo: l, weight: 60, pathologyNames: fibro }).join()).toContain("motivo clínico");
  });
  it("preserva preenchimento ao trocar patologias", () => {
    const cur = [{ item: "Gabapentina", status: "usado" as const, notUsedReason: "" }];
    expect(syncSusItems(cur, fibro).find((s) => s.item === "Gabapentina")!.status).toBe("usado");
  });
});

describe("campos obrigatórios para emitir", () => {
  it("caso completo não bloqueia", () => expect(blockingIssues({ laudo: completeFibroLaudo(), weight: 60, pathologyNames: fibro })).toEqual([]));
  it("peso zero bloqueia", () => expect(blockingIssues({ laudo: completeFibroLaudo(), weight: 0, pathologyNames: fibro }).join()).toContain("peso"));
  it("sem escala datada bloqueia", () => {
    const l = completeFibroLaudo(); l.scales = [{ id: "s", scale: "EVA", value: "8", date: "" }];
    expect(blockingIssues({ laudo: l, weight: 60, pathologyNames: fibro }).join()).toContain("escala");
  });
  it("sem declaração bloqueia", () => {
    const l = completeFibroLaudo(); l.conflictDeclared = false;
    expect(blockingIssues({ laudo: l, weight: 60, pathologyNames: fibro }).join()).toContain("declaração");
  });
  it("tratamento sem justificativa bloqueia", () => {
    const l = completeFibroLaudo(); l.treatments[0].description = "";
    expect(blockingIssues({ laudo: l, weight: 60, pathologyNames: fibro }).length).toBeGreaterThan(0);
  });
  it("alternativa 'outro' sem texto bloqueia", () => {
    const l = completeFibroLaudo(); l.alternatives[0].unfitReason = "outro";
    expect(blockingIssues({ laudo: l, weight: 60, pathologyNames: fibro }).join()).toContain("motivo");
  });
});

describe("escalas sugeridas", () => {
  it("dor: EVA e FIQR", () => expect(scaleSuggestionsFor(fibro)).toEqual(["EVA (0–10)", "FIQR"]));
  it("TEA: CGI-S/ATEC/ABC", () => expect(scaleSuggestionsFor(["Autismo (TEA)"])).toEqual(["CGI-S", "ATEC", "ABC"]));
});

describe("dose no relatório", () => {
  it("texto mg/dia e mg/kg/dia", () => {
    const t = doseReportText({ initialMgDay: cbdMgPerDay(2, relief), maxMgDay: cbdMgPerDay(22, relief), weightKg: 60 });
    expect(t).toContain("até 205 mg/dia (3,42 mg/kg/dia)");
    expect(t).toContain("Dose inicial de 18,6 mg/dia");
  });
});

describe("RQE no cabeçalho", () => {
  it("formato CRM · RQE · Especialidade", () =>
    expect(doctorCredentialLine({ full_name: "X", crm: "12345/SP", specialty: "Clínica", rqe: "9876", especialidade_rqe: "Reumatologia" }))
      .toBe("CRM 12345/SP · RQE nº 9876 · Reumatologia"));
});

describe("pendências internas (não bloqueiam)", () => {
  const base = { conclusion: conclusionDefault({ productLabel: "P", doseMgDay: 205, pathologyNames: fibro }), rqe: "1", rqeSpecialty: "Reumatologia", pathologyNames: fibro, weightKg: 60, literatureMaxMgDay: 200, answers: {} };
  it("dose 205,01 > 200 gera pendência", () => expect(reviewFindings({ ...base, maxMgDay: cbdMgPerDay(22, relief) }).map((f) => f.code)).toEqual(["dose_acima"]));
  it("sem RQE gera pendência", () => expect(reviewFindings({ ...base, rqe: "", maxMgDay: 100 }).map((f) => f.code)).toContain("rqe"));
  it("RQE de área diferente gera pendência", () => expect(reviewFindings({ ...base, rqeSpecialty: "Dermatologia", maxMgDay: 100 }).map((f) => f.code)).toContain("rqe"));
  it("palavras removidas", () => expect(reviewFindings({ ...base, conclusion: "texto", maxMgDay: 100 }).map((f) => f.code)).toContain("palavras_conclusao"));
  it("relato padrão", () => {
    expect(storyIsStandard({ evolucao: DICTATION_SCRIPT })).toBe(true);
    expect(reviewFindings({ ...base, maxMgDay: 100, answers: { evolucao: DICTATION_SCRIPT } }).map((f) => f.code)).toContain("relato_padrao");
  });
});
