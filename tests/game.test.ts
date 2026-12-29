import { describe, expect, it } from "vitest";
import { newGame, setSpeed } from "@/core/actions";
import { appoint, dismiss } from "@/core/cabinet/actions";
import { MINISTRY_KEYS, candidates } from "@/core/cabinet/candidates";
import { CATALOG } from "@/core/command/catalog";
import { interpret } from "@/core/command/interpret";
import { approve, propose } from "@/core/command/proposal";
import { advanceDay, tick } from "@/core/engine";
import { ACHIEVEMENTS } from "@/core/nation/achievements";
import { accounts } from "@/core/nation/economy";
import { resolveEvent } from "@/core/nation/events";
import { defaultConstitution, SYSTEMS, type SystemKey } from "@/core/politics/government";
import { DEFAULT_IDEOLOGY } from "@/core/politics/ideology";
import { found } from "@/core/politics/state";
import type { GameState } from "@/core/types";
import { migrate } from "@/persistence/migrations";

const identity = { capital: "Kota", identity: "x", demonym: "x", currency: "x", symbol: "¤", motto: "x", flag: { pattern: "polos", colors: ["#000", "#000", "#000"] as [string, string, string], symbols: [] } };
const start = (seed = 11, system: SystemKey = "presidensial") =>
  found(newGame("Nusa", seed), { identity, ideology: DEFAULT_IDEOLOGY, system, constitution: defaultConstitution(system) });
const run = (s: GameState, days: number) => { for (let i = 0; i < days; i++) s = advanceDay(s); return s; };
const staffed = (s: GameState) => MINISTRY_KEYS.reduce((g, m) => {
  const best = candidates(g.seed, g.world).filter((c) => c.field === m).sort((a, b) => b.expertise - a.expertise);
  for (const c of best) { const next = appoint(g, m, c.id); if (next !== g) return next; }
  return g;
}, s);

describe("kabinet", () => {
  it("500 kandidat unik, deterministik", () => {
    const g = start();
    const list = candidates(g.seed, g.world);
    expect(list).toHaveLength(500);
    expect(new Set(list.map((c) => c.name)).size).toBe(500);
  });
  it("lantik dan berhentikan sesuai aturan", () => {
    const g = start();
    const hired = appoint(g, "keuangan", 0);
    expect(hired.nation!.cabinet.keuangan).toBe(0);
    expect(appoint(hired, "industri", 0)).toBe(hired);
    expect(dismiss(hired, "keuangan").nation!.cabinet.keuangan).toBeUndefined();
    const party = start(11, "satuPartai");
    const seated = appoint(party, "keuangan", 0);
    const weak = { ...seated, politics: { ...seated.politics!, legislatureSupport: 20 } };
    expect(dismiss(weak, "keuangan")).toBe(weak);
  });
});

describe("perintah presiden", () => {
  const cases: [string, string][] = [
    ["Build a new international airport near the capital.", "bandara"],
    ["Reduce unemployment to below 5 percent.", "vokasi"],
    ["Create a national agricultural development program.", "tani"],
    ["Prioritize renewable energy.", "surya"],
    ["Construct a new industrial zone in the northern region.", "industri"],
    ["Develop a national industrialization strategy.", "industri"],
  ];
  it.each(cases)("%s", (text, id) => {
    const intent = interpret(text, []);
    expect(intent.kind === "project" ? intent.projectId : intent.kind === "options" ? intent.projectIds[0] : intent.kind).toBe(id);
  });
  it("perintah kabur tidak membangun apa pun", () => {
    expect(interpret("halo semuanya", []).kind).toBe("unclear");
    expect(interpret("bandara", []).kind).toBe("unclear");
    expect(interpret("Develop the national education system.", []).kind).toBe("options");
    expect(interpret("jangan bangun bandara", []).kind).toBe("unclear");
  });
  it("usulan butuh persetujuan, lalu dibangun dan berdampak", () => {
    let g = staffed(start());
    const out = propose(g, "sekolah", "x", null, null);
    expect(out.state.nation!.projects).toHaveLength(0);
    expect(out.state.nation!.proposals[0].advice.length).toBeGreaterThan(1);
    g = approve(out.state, out.state.nation!.proposals[0].id, true);
    const before = g.nation!.indicators.education;
    expect(accounts(g).capital).toBeGreaterThan(0);
    g = run(g, g.nation!.projects[0].duration);
    expect(g.nation!.projects[0].done).toBe(true);
    expect(g.nation!.indicators.education).toBeGreaterThan(before + 3);
    expect(g.nation!.achievements.map((a) => a.id)).toContain("kabinet");
  });
});

describe("simulasi jangka panjang", () => {
  it("20 negara x 10 tahun di semua sistem: angka tetap masuk akal, kudeta tidak pasti terjadi", () => {
    const systems = Object.keys(SYSTEMS) as SystemKey[];
    let overthrown = 0;
    const bad: string[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      let g = staffed(start(seed, systems[seed % systems.length]));
      for (const type of CATALOG.slice(0, 6)) {
        const out = propose(g, type.id, "x", null, null);
        const p = out.state.nation!.proposals.at(-1);
        g = p ? approve(out.state, p.id, true) : g;
      }
      g = run(g, 3600);
      const e = g.world.economy;
      const numbers = [e.gdp, e.debt, e.unemployment, e.poverty, g.nation!.inflation, g.politics!.legitimacy, g.world.society.population, ...Object.values(g.nation!.indicators), ...Object.values(g.politics!.support)];
      if (!numbers.every(Number.isFinite) || e.gdp <= 0 || e.unemployment > 40 || g.world.society.education.some((x) => x.share < 0)) bad.push(`seed ${seed}`);
      if (g.history.some((h) => /KUDETA|REVOLUSI/.test(h.text))) overthrown++;
      expect(g.nation!.events.length).toBeGreaterThan(0);
    }
    expect(bad).toEqual([]);
    expect(overthrown).toBeLessThan(10);
  }, 120_000);
  it("pergantian lewat pemilu tidak mengubah konstitusi", () => {
    let g = start(2);
    const custom = { ...g.politics!.constitution, local: "tinggi" };
    g = { ...g, politics: { ...g.politics!, constitution: custom }, nation: { ...g.nation!, terms: 2, termStart: -1800 } };
    g = run(g, 30);
    expect(g.nation!.regime).toBe(2);
    expect(g.politics!.constitution).toEqual(custom);
  });
  it("kondisi buruk bisa berujung kudeta, setelah peringatan", () => {
    let g = start(3);
    for (let i = 0; i < 2000 && g.politics!.system !== "militer"; i++) {
      if (i % 30 === 0) g = { ...g, politics: { ...g.politics!, militaryLoyalty: 5, legitimacy: 15, support: { ...g.politics!.support, militer: 5 } } };
      g = advanceDay(g);
    }
    expect(g.politics!.system).toBe("militer");
    expect(g.history.some((h) => h.text.startsWith("KUDETA"))).toBe(true);
    expect(g.nation!.events.some((e) => e.type === "kudeta")).toBe(true);
  });
  it("peristiwa kritis menjeda waktu dan pilihan berdampak", () => {
    let g: GameState = setSpeed(start(3), "fast");
    g = { ...g, politics: { ...g.politics!, militaryLoyalty: 5, legitimacy: 15, support: { ...g.politics!.support, militer: 5 } } };
    g = tick(g, 200 * 400).state;
    expect(g.clock.speed).toBe("paused");
    const ev = g.nation!.events.find((e) => e.critical && !e.resolved)!;
    const after = resolveEvent(g, ev.id, ev.choices[0].id);
    expect(after.nation!.events.find((e) => e.id === ev.id)!.resolved).toBe(ev.choices[0].label);
  });
  it("save v3 dimigrasikan", () => {
    const { nation, ...v3 } = start();
    const up = migrate({ ...v3, schemaVersion: 3 });
    expect(up.nation!.indicators).toEqual(nation!.indicators);
    expect(ACHIEVEMENTS.length).toBeGreaterThan(5);
  });
});
