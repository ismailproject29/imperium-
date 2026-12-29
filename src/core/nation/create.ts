import { GROUPS, type Group } from "../politics/ideology";
import { clamp, round1 } from "../rng";
import type { World } from "../world/types";
import type { Nation, Spend } from "./types";

export const interestRate = (debtRatio: number) => 3 + Math.max(0, debtRatio - 60) * 0.06;

export function createNation(world: World, day: number): Nation {
  const e = world.economy, s = world.society;
  const share = (name: string) => s.education.find((x) => x.name === name)?.share ?? 0;
  const tax = round1((e.revenue / e.gdp) * 100);
  const interest = ((e.debt / e.gdp) * interestRate((e.debt / e.gdp) * 100));
  const primary = Math.max(8, tax + 1.5 - interest);
  const ratio: Record<Spend, number> = { pendidikan: 0.22, kesehatan: 0.18, infrastruktur: 0.18, pertahanan: 0.12, sosial: 0.15, administrasi: 0.15 };
  const spend = Object.fromEntries(Object.entries(ratio).map(([k, v]) => [k, round1(primary * v)])) as Record<Spend, number>;
  const count = (t: string) => world.tiles.filter((x) => x.t === t).length;
  const indicators = {
    education: Math.round(clamp(100 - share("Tidak sekolah") * 1.5 - 30 + share("Tinggi"))),
    health: Math.round(clamp(35 + Math.sqrt(e.gdpPerCapita) / 4)),
    environment: Math.round(clamp(55 + count("hutan") / 40 - e.industrialCapacity * 0.3)),
    energy: Math.round(clamp(35 + e.infrastructure * 0.5)),
    defense: 45, tech: Math.round(clamp(10 + share("Tinggi") * 1.8)),
    tourism: Math.round(clamp(15 + count("hutan") / 50 + (count("laut") ? 15 : 0) + count("pegunungan") / 20)),
    housing: Math.round(clamp(75 - e.poverty)),
  };
  return {
    cabinet: {}, relation: {}, notes: {}, barred: [], budget: { tax, spend }, baseSpend: { ...spend }, indicators,
    inflation: 3.5, growth: 2, tradeBalance: round1((e.gdp * (e.tradePotential - 50)) / 1000), shock: 0,
    projects: [], proposals: [], events: [],
    mood: Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0])) as Record<Group, number>,
    series: [{ day, gdp: e.gdp, inflation: 3.5, unemployment: e.unemployment, poverty: e.poverty, debt: round1((e.debt / e.gdp) * 100), approval: 55, population: s.population }],
    achievements: [],
    baseline: { gdp: e.gdp, education: indicators.education, health: indicators.health, environment: indicators.environment, poverty: e.poverty },
    violations: 0, regime: 1, termStart: day, terms: 1, calmSince: day, coupWarned: null, nextId: 1,
  };
}
