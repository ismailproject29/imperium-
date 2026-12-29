import { describe, expect, it } from "vitest";
import { newGame } from "@/core/actions";
import { advanceDay } from "@/core/engine";
import { DEFAULT_IDEOLOGY } from "@/core/politics/ideology";
import { SYSTEMS, constitutionError, defaultConstitution, type SystemKey } from "@/core/politics/government";
import { enact, found, ruling, type Founding } from "@/core/politics/state";

const identity = { capital: "Kota", identity: "x", demonym: "x", currency: "x", symbol: "¤", motto: "x", flag: { pattern: "polos", colors: ["#000", "#000", "#000"] as [string, string, string], symbols: [] } };
const setup = (system: SystemKey, over: Partial<Founding["constitution"]> = {}) =>
  found(newGame("Nusa", 5), { identity, ideology: DEFAULT_IDEOLOGY, system, constitution: { ...defaultConstitution(system), ...over } });
const tune = (g: ReturnType<typeof setup>, patch: object) => ({ ...g, politics: { ...g.politics!, ...patch } });

describe("politik", () => {
  it("setiap sistem punya konstitusi bawaan yang sah", () => {
    for (const k of Object.keys(SYSTEMS) as SystemKey[]) expect(constitutionError(k, defaultConstitution(k))).toBeNull();
  });
  it("menolak konstitusi yang mustahil", () => {
    expect(() => setup("monarkiAbsolut", { election: "langsung" })).toThrow();
    expect(() => setup("khusus", { legislature: "tiada" })).toThrow();
  });
  it("sistem pemerintahan mengubah apa yang boleh dilakukan", () => {
    const amend = { kind: "amend", field: "local", value: "rendah" } as const;
    expect(ruling(tune(setup("presidensial"), { legislatureSupport: 40 }), amend).lawful).toBe(false);
    expect(ruling(setup("monarkiAbsolut"), { ...amend, value: "sedang" }).lawful).toBe(true);
    expect(ruling(setup("militer"), { kind: "emergency" }).lawful).toBe(true);
  });
  it("amandemen sah berlaku lalu ada jeda 90 hari", () => {
    const g = tune(setup("presidensial"), { legislatureSupport: 80 });
    const next = enact(g, { kind: "amend", field: "local", value: "tinggi" });
    expect(next.politics!.constitution.local).toBe("tinggi");
    expect(ruling(next, { kind: "right", right: "pers" }).lawful).toBe(false);
  });
  it("pelanggaran: tanpa paksa tidak terjadi; dipaksa ada akibat", () => {
    const g = tune(setup("presidensial"), { legislatureSupport: 30, militaryLoyalty: 80 });
    const change = { kind: "right", right: "pers" } as const;
    expect(enact(g, change)).toBe(g);
    const forced = enact(g, change, true);
    expect(forced.politics!.legitimacy).toBeLessThan(g.politics!.legitimacy);
    expect(forced.politics!.constitution.rights).toContain("pers"); // court annuls it
    expect(forced.history.at(-1)!.text).toContain("Mahkamah");
    const weakCourt = enact(tune(g, { constitution: { ...g.politics!.constitution, judiciary: "sebagian" } }), change, true);
    expect(weakCourt.politics!.constitution.rights).not.toContain("pers");
    expect(enact(tune(g, { militaryLoyalty: 20 }), change, true).history.at(-1)!.text).toContain("Militer menolak");
  });
  it("legitimasi pulih perlahan tiap bulan", () => {
    let g: ReturnType<typeof advanceDay> = tune(setup("presidensial"), { legitimacy: 0 });
    for (let d = 0; d < 60; d++) g = advanceDay(g);
    expect(g.politics!.legitimacy).toBe(6);
  });
});
