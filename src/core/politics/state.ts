import { createRng } from "../rng";
import { record } from "../history";
import { createNation } from "../nation/create";
import type { GameState } from "../types";
import type { World } from "../world/types";
import { AXES, GROUPS, optionOf, type Axis, type Group, type Ideology } from "./ideology";
import { FIELDS, RIGHTS, constitutionError, type Constitution, type Field, type SystemKey } from "./government";

export interface Flag {
  pattern: string;
  colors: [string, string, string];
  symbols: { shape: string; color: string; x: number; y: number; size: number }[];
}
export interface Identity {
  capital: string; identity: string; demonym: string; currency: string; symbol: string; motto: string; flag: Flag;
}
export interface Politics {
  identity: Identity;
  ideology: Ideology;
  system: SystemKey;
  constitution: Constitution;
  legitimacy: number;
  militaryLoyalty: number;
  legislatureSupport: number;
  support: Record<Group, number>;
  emergencySince: number | null;
  lastAmendmentDay: number | null;
}
export type Founding = Pick<Politics, "identity" | "ideology" | "system" | "constitution">;

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));

export function groupSupport(world: World, ideology: Ideology, c: Constitution): Record<Group, number> {
  const e = world.economy;
  const out = Object.fromEntries((Object.keys(GROUPS) as Group[]).map((g) => [g, 55])) as Record<Group, number>;
  for (const axis of Object.keys(AXES) as Axis[]) {
    for (const [g, v] of Object.entries(optionOf(axis, ideology[axis]).effects)) out[g as Group] += v;
  }
  const has = (r: string) => c.rights.includes(r);
  out.mahasiswa += (has("pers") ? 4 : -10) + (has("berkumpul") ? 3 : -10);
  out.oposisi += (has("pers") ? 0 : -10) + (has("berkumpul") ? 0 : -10) + (c.election === "langsung" || c.election === "parlemen" ? -5 : -20);
  out.pekerja += (has("serikat") ? 3 : -8) - e.unemployment * 0.6;
  out.pengusaha += has("milik") ? 3 : -18;
  out.religius += has("agama") ? 2 : -15;
  out.petani -= e.poverty * 0.2;
  out.militer += c.power === "mutlak" ? 4 : 0;
  for (const g of Object.keys(out) as Group[]) out[g] = clamp(out[g]);
  return out;
}

/** Population-weighted approval. The military is tracked separately as loyalty. */
export function approval(world: World, support: Record<Group, number>): number {
  const farm = world.economy.sectors.agriculture;
  const weights: Record<Group, number> = {
    pekerja: 100 - world.economy.sectors.agriculture - 25, petani: farm + 5, pengusaha: 8, mahasiswa: 9,
    asn: 8, religius: 15, oposisi: 12, militer: 0,
    kota: world.society.urbanization / 4, desa: (100 - world.society.urbanization) / 4, tokoh: 3,
  };
  const keys = Object.keys(weights) as Group[];
  return clamp(keys.reduce((a, g) => a + support[g] * weights[g], 0) / keys.reduce((a, g) => a + weights[g], 0));
}

export function legitimacyTarget(world: World, p: Politics, day: number): number {
  const c = p.constitution;
  let v = approval(world, p.support);
  v += c.judiciary === "mandiri" ? 6 : c.judiciary === "tunduk" ? -6 : 0;
  v += c.election === "langsung" ? 6 : c.election === "tiada" ? -10 : 0;
  if (p.emergencySince !== null && day - p.emergencySince > 90) v -= 15;
  return clamp(v);
}

export function found(state: GameState, f: Founding): GameState {
  const error = constitutionError(f.system, f.constitution);
  if (error) throw new Error(error);
  const rng = createRng(state.seed ^ 0xc0de);
  const support = groupSupport(state.world, f.ideology, f.constitution);
  const politics: Politics = {
    ...f, support, legitimacy: 0, emergencySince: null, lastAmendmentDay: null,
    militaryLoyalty: clamp(support.militer + (f.system === "militer" ? 20 : 0) + rng() * 10 - 5),
    legislatureSupport: f.constitution.legislature === "tiada" ? 0
      : clamp(f.system === "satuPartai" ? 80 + rng() * 15 : approval(state.world, support) + rng() * 20 - 10),
  };
  politics.legitimacy = legitimacyTarget(state.world, politics, state.clock.day);
  return record({ ...state, politics, nation: createNation(state.world, state.clock.day) }, `Konstitusi ${state.country.name} disahkan. Ibu kota: ${f.identity.capital}.`);
}

export type Change = { kind: "amend"; field: Field; value: string } | { kind: "right"; right: string } | { kind: "emergency" };

export interface Ruling {
  /** can it be done lawfully right now? */
  lawful: boolean;
  detail: string;
}

export const AMENDMENT_GAP = 90;

export function ruling(state: GameState, change: Change): Ruling {
  const p = state.politics!;
  const c = p.constitution;
  if (change.kind === "emergency") {
    if (c.emergency === "presiden") return { lawful: true, detail: "Konstitusi memberi Anda wewenang langsung." };
    if (c.emergency === "parlemen") return { lawful: p.legislatureSupport > 50, detail: `Dukungan parlemen ${p.legislatureSupport}%, perlu lebih dari 50%.` };
    return { lawful: false, detail: "Pengadilan belum menemukan ancaman yang membenarkan keadaan darurat." };
  }
  if (p.lastAmendmentDay !== null && state.clock.day - p.lastAmendmentDay < AMENDMENT_GAP) {
    return { lawful: false, detail: `Amandemen baru bisa diajukan ${AMENDMENT_GAP - (state.clock.day - p.lastAmendmentDay)} hari lagi.` };
  }
  if (c.amendment === "dekret") return { lawful: true, detail: "Amandemen cukup dengan dekret." };
  if (c.amendment === "referendum") {
    const a = approval(state.world, p.support);
    return { lawful: a > 50, detail: `Dukungan rakyat ${a}%, referendum perlu lebih dari 50%.` };
  }
  const need = c.amendment === "duapertiga" ? 67 : 51;
  return { lawful: p.legislatureSupport >= need, detail: `Dukungan parlemen ${p.legislatureSupport}%, perlu ${need}%.` };
}

export function changed(c: Constitution, change: Exclude<Change, { kind: "emergency" }>): Constitution {
  if (change.kind === "amend") return { ...c, [change.field]: change.value };
  return { ...c, rights: c.rights.includes(change.right) ? c.rights.filter((r) => r !== change.right) : [...c.rights, change.right] };
}

/** force = act without the constitutional approval: a violation with consequences. */
export function enact(state: GameState, change: Change, force = false): GameState {
  const p = state.politics;
  if (!p) return state;
  const day = state.clock.day;
  if (change.kind === "emergency" && p.emergencySince !== null) {
    return record({ ...state, politics: { ...p, emergencySince: null } }, "Keadaan darurat dicabut.");
  }
  let title = "Keadaan darurat diberlakukan";
  let constitution = p.constitution;
  if (change.kind !== "emergency") {
    constitution = changed(p.constitution, change);
    const error = constitutionError(p.system, constitution);
    if (error) return state;
    title = change.kind === "amend"
      ? `Amandemen: ${FIELDS[change.field].label} diubah`
      : `Amandemen hak: ${RIGHTS[change.right].toLowerCase()} ${constitution.rights.includes(change.right) ? "dijamin" : "dicabut"}`;
  }

  const verdict = ruling(state, change);
  if (!verdict.lawful && !force) return state;

  let next: Politics = { ...p };
  let text = `${title}.`;
  let succeeds = true;
  if (!verdict.lawful) {
    const refused = p.militaryLoyalty < 40;
    const annulled = !refused && p.constitution.judiciary === "mandiri";
    succeeds = !refused && !annulled;
    next.legitimacy = clamp(p.legitimacy - 20);
    next.militaryLoyalty = clamp(p.militaryLoyalty - 8);
    next.legislatureSupport = p.constitution.legislature === "tiada" ? 0 : clamp(p.legislatureSupport - 15);
    next.support = { ...p.support, oposisi: clamp(p.support.oposisi - 15), mahasiswa: clamp(p.support.mahasiswa - 10) };
    text = `PELANGGARAN KONSTITUSI: ${title.toLowerCase()} tanpa persetujuan. ` +
      (refused ? "Militer menolak menjalankannya." : annulled ? "Mahkamah membatalkannya." : "Perintah tetap berlaku.");
  }
  if (succeeds) {
    if (change.kind === "emergency") next.emergencySince = day;
    else {
      next = { ...next, constitution, lastAmendmentDay: day };
      // Reaction = the difference the new text makes, keeping everything else that happened.
      const before = groupSupport(state.world, p.ideology, p.constitution), after = groupSupport(state.world, p.ideology, constitution);
      next.support = Object.fromEntries((Object.keys(GROUPS) as Group[]).map((g) => [g, clamp(next.support[g] + after[g] - before[g])])) as Record<Group, number>;
      if (constitution.legislature === "tiada") next.legislatureSupport = 0;
    }
  }
  let nation = state.nation;
  if (!verdict.lawful && nation) {
    nation = { ...nation, violations: nation.violations + 1, mood: { ...nation.mood, oposisi: nation.mood.oposisi - 15, mahasiswa: nation.mood.mahasiswa - 10 } };
  }
  return record({ ...state, politics: next, nation }, text);
}

/** Monthly: legitimacy moves toward what the institutions and public mood can sustain. */
export function politicsSystem(state: GameState): GameState {
  const p = state.politics;
  if (!p || state.clock.day % 30 !== 0) return state;
  const gap = legitimacyTarget(state.world, p, state.clock.day) - p.legitimacy;
  if (!gap) return state;
  return { ...state, politics: { ...p, legitimacy: p.legitimacy + Math.sign(gap) * Math.min(3, Math.abs(gap)) } };
}
