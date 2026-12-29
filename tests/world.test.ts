import { describe, expect, it } from "vitest";
import { generateWorld, isLand } from "@/core/world/generate";

describe("generator dunia", () => {
  it("deterministik", () => {
    expect(generateWorld(123, 45)).toEqual(generateWorld(123, 45));
  });

  it("1.000 template: unik dan konsisten", () => {
    const seen = new Set<string>();
    const problems: string[] = [];
    for (let id = 0; id < 1000; id++) {
      const w = generateWorld(id * 7919 + 3, id);
      const e = w.economy, land = w.tiles.filter(isLand);
      seen.add(w.tiles.map((t) => t.t[0] + t.t[1]).join(""));
      const check = (ok: boolean, what: string) => ok || problems.push(`${id}: ${what}`);
      check(land.length > 400, `daratan ${land.length}`);
      check(land.every((t) => t.prov >= 0 && t.dist >= 0), "petak tanpa wilayah");
      check(w.tiles.every((t) => isLand(t) || (t.pop === 0 && !t.road && !t.mineral)), "isi di air");
      check(w.ports.length === 0 || w.tiles.some((t) => t.t === "laut"), "pelabuhan tanpa laut");
      check(w.society.population > 100_000 && w.society.population < 500e6, `penduduk ${w.society.population}`);
      check(Math.abs(e.gdp - (e.gdpPerCapita * w.society.population) / 1e9) < 0.01, "PDB tidak cocok");
      check(e.revenue < e.gdp && e.debt < e.gdp, "fiskal");
      check(e.sectors.services > 0, "sektor jasa");
      check(Object.values(e).flatMap((v) => (typeof v === "number" ? [v] : [])).every(Number.isFinite), "NaN");
      check(w.society.education.every((s) => s.share >= 0), "pendidikan negatif");
      check(w.challenges.length >= 1, "tanpa tantangan");
    }
    expect(problems.slice(0, 10)).toEqual([]);
    expect(seen.size).toBe(1000);
  }, 120_000);
});
