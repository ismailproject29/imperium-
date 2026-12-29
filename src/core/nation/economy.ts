import { projectType } from "../command/catalog";
import { minister } from "../cabinet/actions";
import { GROUPS, type Group } from "../politics/ideology";
import { approval, groupSupport } from "../politics/state";
import { clamp, round1 } from "../rng";
import type { GameState } from "../types";
import { interestRate } from "./create";
import type { Nation, Spend } from "./types";

const toward = (value: number, target: number, step: number) => value + clamp(target - value, -step, step);
export const sumSpend = (n: Nation) => Object.values(n.budget.spend).reduce((a, b) => a + b, 0);

/** Yearly public accounts, all in billions. */
export function accounts(state: GameState) {
  const n = state.nation!, e = state.world.economy;
  const debtRatio = (e.debt / e.gdp) * 100;
  const revenue = (e.gdp * n.budget.tax) / 100;
  const programs = (e.gdp * sumSpend(n)) / 100;
  const interest = (e.debt * interestRate(debtRatio)) / 100;
  const upkeep = n.projects.filter((p) => p.done).reduce((a, p) => a + (e.gdp * projectType(p.projectId).upkeep * p.scale) / 100, 0);
  const capital = n.projects.filter((p) => !p.done && !p.stalled).reduce((a, p) => a + (p.cost / p.duration) * 360, 0);
  const total = programs + interest + upkeep + capital;
  return { revenue, programs, interest, upkeep, capital, total, balance: revenue - total, debtRatio };
}

export function economySystem(state: GameState): GameState {
  const n = state.nation;
  if (!n || !state.politics || state.clock.day % 30 !== 0) return state;
  const acc = accounts(state);
  const e = { ...state.world.economy };
  const s = { ...state.world.society };
  const delta = (k: Spend) => n.budget.spend[k] - n.baseSpend[k];

  // public spending slowly moves the indicators it pays for; ministers affect how well
  const skill = (m: "pendidikan" | "kesehatan" | "infrastruktur" | "pertahanan") => (minister(state, m) ? minister(state, m)!.expertise / 100 : 0.3);
  const ind = { ...n.indicators };
  ind.education = round1(clamp(ind.education + delta("pendidikan") * 0.12 + (skill("pendidikan") - 0.45) * 0.08));
  ind.health = round1(clamp(ind.health + delta("kesehatan") * 0.14 + (skill("kesehatan") - 0.45) * 0.08));
  ind.defense = round1(clamp(toward(ind.defense, 45 + delta("pertahanan") * 15, 0.5)));
  ind.housing = round1(clamp(ind.housing - s.urbanization * 0.001 + delta("sosial") * 0.05));
  ind.energy = round1(clamp(ind.energy - n.growth * 0.02));
  ind.environment = round1(clamp(ind.environment - e.industrialCapacity * 0.001 + 0.03));
  e.infrastructure = round1(clamp(e.infrastructure + delta("infrastruktur") * 0.12 - 0.03));

  // output
  const approvalNow = approval(state.world, state.politics.support);
  const annual = 2 + (e.infrastructure - 45) * 0.03 + (ind.education - 55) * 0.02 + (ind.energy - 55) * 0.02 + (ind.tech - 30) * 0.01
    + (ind.tourism - 30) * 0.005 + (e.tradePotential - 50) * 0.01 - Math.max(0, n.budget.tax - 28) * 0.08 - Math.max(0, n.inflation - 6) * 0.15
    - Math.max(0, acc.debtRatio - 80) * 0.03 - (approvalNow < 30 ? 1.5 : 0) + (acc.capital / e.gdp) * 25 + n.shock;
  const growth = round1(clamp(toward(n.growth, annual, 0.5), -12, 12));
  const before = e.gdp;
  e.gdp = Math.round(e.gdp * (1 + growth / 1200) * 1000) / 1000;
  e.debt = Math.round(Math.max(0, e.debt - acc.balance / 12) * 1000) / 1000;
  e.revenue = round1((e.gdp * n.budget.tax) / 100 * 100) / 100;

  const deficit = Math.max(0, (-acc.balance / e.gdp) * 100);
  const inflation = round1(clamp(toward(n.inflation, 2.5 + deficit * 0.5 + Math.max(0, 45 - ind.energy) * 0.12 - n.shock * 0.5, 0.4), -1, 60));
  const natural = clamp(11 - (growth - 2) * 1.2 - (ind.education - 55) * 0.05 - e.industrialCapacity * 0.04, 2, 35);
  e.unemployment = round1(toward(e.unemployment, natural, 0.25));

  s.population = Math.round(s.population * (1 + (2.4 - ind.education * 0.022 + (ind.health - 50) * 0.008 + (approvalNow - 45) * 0.004) / 1200));
  s.urbanization = Math.round(clamp(s.urbanization + 0.03 + Math.max(0, growth) * 0.01, 0, 95) * 100) / 100;
  const ageShift = (ind.health > 50 ? 0.02 : 0.008);
  s.ages = s.ages.map((a) => ({ ...a, share: Math.round((a.share + (a.name === "0–14" ? -ageShift : a.name === "65+" ? ageShift : 0)) * 100) / 100 }));
  // schooling moves people up the ladder
  const up = Math.max(0, ind.education - 45) * 0.0015;
  s.education = s.education.map((x) => ({ ...x }));
  const [none, basic, mid, high] = s.education;
  const a = Math.min(none.share, up), b = Math.min(basic.share, up), c = Math.min(mid.share, up * 0.5);
  none.share = round1(none.share - a); basic.share += a - b; mid.share += b - c; high.share += c;
  for (const x of [basic, mid, high]) x.share = Math.round(x.share * 1000) / 1000;

  const perCapita = Math.round((e.gdp * 1e9) / s.population);
  const poorer = (perCapita - e.gdpPerCapita) / Math.max(1, e.gdpPerCapita);
  e.poverty = round1(clamp(e.poverty * (1 - poorer * 1.2) + (e.unemployment - 9) * 0.004 + (inflation - 5) * 0.004 - delta("sosial") * 0.04, 0.3, 90));
  e.poverty = Math.round(e.poverty * 10) / 10;
  e.gdpPerCapita = perCapita;
  e.sectors = { ...e.sectors };
  e.sectors.agriculture = round1(clamp(e.sectors.agriculture - (e.gdp / before - 1) * 8, 1, 60));
  e.sectors.industry = round1(clamp(toward(e.sectors.industry, 14 + e.industrialCapacity * 0.3, 0.2), 5, 60));
  e.sectors.services = round1(100 - e.sectors.agriculture - e.sectors.industry);
  const tradeBalance = round1(e.gdp * ((e.tradePotential - 50) * 0.0006 + (e.industrialCapacity - 40) * 0.0008 + (e.agriculturalProductivity - 45) * 0.0003 - Math.max(0, 50 - ind.energy) * 0.0008));

  const nation: Nation = { ...n, indicators: ind, growth, inflation, tradeBalance, shock: Math.abs(n.shock) < 0.1 ? 0 : n.shock * 0.85 };
  return { ...state, world: { ...state.world, economy: e, society: s }, nation };
}

/** Monthly: groups react to their living conditions; grievances fade slowly. */
export function societySystem(state: GameState): GameState {
  const n = state.nation, p = state.politics;
  if (!n || !p || state.clock.day % 30 !== 0) return state;
  const e = state.world.economy, i = n.indicators;
  const base = groupSupport(state.world, p.ideology, p.constitution);
  const living: Partial<Record<Group, number>> = {
    pekerja: -(e.unemployment - 10) * 1.2 - Math.max(0, n.inflation - 5) * 1.5,
    petani: (e.agriculturalProductivity - 45) * 0.15 - (e.poverty - 15) * 0.2,
    pengusaha: n.growth * 2 - 4 - (n.budget.tax - 22) * 0.6,
    mahasiswa: (i.education - 55) * 0.2 + (i.environment - 50) * 0.1,
    asn: (n.budget.spend.administrasi - n.baseSpend.administrasi) * 8,
    oposisi: -n.violations * 3,
    militer: (i.defense - 45) * 0.6,
    kota: (i.health - 55) * 0.2 + (i.housing - 55) * 0.2 - Math.max(0, n.inflation - 5),
    desa: (i.health - 55) * 0.15 + (e.infrastructure - 45) * 0.15,
    tokoh: n.growth - n.violations * 2,
  };
  const social = (n.budget.spend.sosial - n.baseSpend.sosial) * 4;
  const mood = { ...n.mood };
  const support = { ...p.support };
  for (const g of Object.keys(GROUPS) as Group[]) {
    mood[g] = round1(mood[g] * 0.93);
    const help = g === "pekerja" || g === "petani" || g === "desa" ? social : 0;
    support[g] = Math.round(toward(p.support[g], clamp(base[g] + (living[g] ?? 0) + mood[g] + help), 6));
  }
  const approve = approval(state.world, support);
  const legislatureSupport = p.constitution.legislature === "tiada" ? 0 : p.system === "satuPartai" ? p.legislatureSupport
    : Math.round(toward(p.legislatureSupport, approve, 2));
  const militaryLoyalty = Math.round(toward(p.militaryLoyalty, support.militer, 3));
  const point = { day: state.clock.day, gdp: e.gdp, inflation: n.inflation, unemployment: e.unemployment, poverty: e.poverty, debt: round1((e.debt / e.gdp) * 100), approval: approve, population: state.world.society.population };
  return { ...state, politics: { ...p, support, legislatureSupport, militaryLoyalty }, nation: { ...n, mood, series: [...n.series, point].slice(-240) } };
}
