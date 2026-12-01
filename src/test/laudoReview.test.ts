import { describe, it, expect } from "vitest";
import { reviewFindings, shouldAskRqe, reviewStatusLabel } from "@/lib/laudoRules";

const base = { conclusion: "… é IMPRESCINDÍVEL … URGENTES …", rqe: "9876", rqeSpecialty: "Reumatologia", pathologyNames: ["Fibromialgia"], maxMgDay: 150, weightKg: 60, literatureMaxMgDay: 200, answers: { evolucao: "Caso real" } };

describe("revisão interna", () => {
  it("médico que marcou 'Não possuo RQE' sempre gera Revisar com motivo médico sem RQE", () => {
    const f = reviewFindings({ ...base, rqe: null, rqeSpecialty: null, rqeDeclaredNone: true });
    expect(f.map((x) => x.code)).toEqual(["medico_sem_rqe"]);
    expect(f[0].what).toBe("Médico sem RQE");
    expect(reviewStatusLabel(f)).toBe("Revisar (1)");
  });
  it("laudo completo fica OK", () => expect(reviewStatusLabel(reviewFindings(base))).toBe("OK"));
  it("dose 205,01 > 200 gera pendência", () => expect(reviewFindings({ ...base, maxMgDay: 205.01 }).map((x) => x.code)).toEqual(["dose_acima"]));
  it("janela de RQE só aparece sem RQE e sem resposta", () => {
    expect(shouldAskRqe({ rqe: null, rqe_prompt_answered_at: null, rqe_declared_none: false })).toBe(true);
    expect(shouldAskRqe({ rqe: null, rqe_prompt_answered_at: "2026-12-01T00:00:00Z", rqe_declared_none: true })).toBe(false);
    expect(shouldAskRqe({ rqe: "123", rqe_prompt_answered_at: null })).toBe(false);
  });
});
