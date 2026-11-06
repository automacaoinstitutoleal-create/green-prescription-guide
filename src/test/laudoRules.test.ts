import { describe, it, expect } from "vitest";
import {
  calcDetailedQuantity, detailedQuantityText, cbdMgPerDay, interruptionRisk,
  conclusionDefault, productJustificationDefault, missingConclusionKeywords, refreshUntouchedDefaults,
} from "@/lib/laudoRules";
import { PRODUCTS } from "@/lib/prescriptionData";
import { fillDefaultText } from "@/lib/anamneseSchema";

const relief = PRODUCTS.find((p) => p.name === "RELIEF")!;

describe("quantidade do relatório detalhado", () => {
  it("22 gotas 2x/dia: 18 frascos/ano e 5/trimestre", () => {
    const q = calcDetailedQuantity(22, 900);
    expect(q.dropsPerDay).toBe(44);
    expect(q.bottlesYear).toBe(18);
    expect(q.bottlesQuarter).toBe(5);
  });
  it("texto impresso", () => {
    expect(detailedQuantityText(calcDetailedQuantity(22, 900))).toBe(
      "Quantidade: 18 frascos de 30 mL para 12 meses de tratamento (44 gotas/dia × 365 dias ÷ 900 gotas por frasco). Necessidade por trimestre: 5 frascos.",
    );
  });
});

describe("dose de CBD", () => {
  it("Relief 22 gotas 2x/dia ≈ 205,01 mg CBD/dia e 3,42 mg/kg em 60 kg", () => {
    const mg = cbdMgPerDay(22, relief);
    expect(mg).toBeCloseTo(205.01, 2);
    expect(mg / 60).toBeCloseTo(3.42, 2);
  });
});

describe("risco de interrupção", () => {
  it("fibromialgia", () => expect(interruptionRisk(["Fibromialgia"])).toContain("retorno da dor em intensidade incapacitante"));
  it("epilepsia", () => expect(interruptionRisk(["Epilepsia"])).toContain("estado de mal epiléptico"));
  it("TEA sem quadro álgico", () => {
    const r = interruptionRisk(["Autismo (TEA)"]);
    expect(r).toContain("autoagressão");
    expect(r).not.toMatch(/dor|álgico/);
  });
  it("genérico sem sintoma específico", () => expect(interruptionRisk(["Insônia"])).toBe("piora do quadro clínico e perda da resposta terapêutica obtida"));
  it("multipatologia combina só os aplicáveis", () => {
    const r = interruptionRisk(["Epilepsia", "Autismo (TEA)", "Insônia"]);
    expect(r).toContain("crises");
    expect(r).toContain("agitação");
    expect(r).not.toContain("piora do quadro clínico");
  });
});

describe("conclusão e justificativa", () => {
  const c = conclusionDefault({ productLabel: "GREENLION RELIEF 7237MG", doseMgDay: 205.01, pathologyNames: ["Fibromialgia"] });
  it("só IMPRESCINDÍVEL/URGENTES em caixa alta", () => {
    expect(c).toContain("IMPRESCINDÍVEL");
    expect(c).toContain("URGENTES");
    expect(c).not.toMatch(/EVIDÊNCIAS CIENTÍFICAS ROBUSTAS|ÚLTIMA TERAPÊUTICA|irreversível|Tema 1161|Conitec/i);
    expect(missingConclusionKeywords(c)).toEqual([]);
  });
  it("remoção das palavras vira pendência", () => {
    expect(missingConclusionKeywords("texto sem palavras")).toEqual(["IMPRESCINDÍVEL", "URGENTE"]);
  });
  it("justificativa sem superioridade de mercado nem Pamplona", () => {
    const j = productJustificationDefault({ productLabel: "RELIEF", cannabinoids: "CBD 58%", mgMl: 241, doseMgDay: 205 });
    expect(j).not.toMatch(/mais adequada disponível|Pamplona|71%/);
    expect(j).toContain("nova titulação");
  });
  it("placeholder do schema usa as novas regras", () => {
    const t = fillDefaultText("{conclusion}", { patientName: "X", patientAge: 40, pathology: "Fibromialgia", productLabel: "P", productLine: "PRECISION", productCannabinoids: "CBD", doseSummary: "", healthcareCoverage: "SUS", doseMgDay: 100, pathologyNames: ["Fibromialgia"] } as never);
    expect(t).toContain("na dose de 100 mg/dia");
  });
});

describe("preserva edição do médico", () => {
  it("só atualiza textos sugeridos intocados", () => {
    const out = refreshUntouchedDefaults({ a: "velho padrão", b: "editado" }, { a: "velho padrão", b: "padrão b" }, { a: "novo", b: "novo b" });
    expect(out).toEqual({ a: "novo", b: "editado" });
  });
});
