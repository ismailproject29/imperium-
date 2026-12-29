import { record } from "../history";
import { SYSTEMS } from "../politics/government";
import { clamp } from "../rng";
import type { GameState } from "../types";
import { MINISTRIES, candidates, type Candidate, type Ministry } from "./candidates";

export function minister(state: GameState, ministry: Ministry): Candidate | null {
  const id = state.nation?.cabinet[ministry];
  return id === undefined ? null : candidates(state.seed, state.world)[id];
}

export const relationOf = (state: GameState, c: Candidate) => clamp(c.relation + (state.nation?.relation[c.id] ?? 0));

export function note(state: GameState, id: number, text: string): GameState {
  const n = state.nation!;
  return { ...state, nation: { ...n, notes: { ...n.notes, [id]: [...(n.notes[id] ?? []), text].slice(-12) } } };
}

export function appointmentCheck(state: GameState, c: Candidate): { ok: boolean; detail: string } {
  const p = state.politics!, n = state.nation!;
  if (n.barred.includes(c.id)) return { ok: false, detail: "Kandidat ini tidak bersedia lagi." };
  if (Object.values(n.cabinet).includes(c.id)) return { ok: false, detail: "Sudah duduk di kabinet." };
  if (SYSTEMS[p.system].appointment === "kepala" || p.constitution.legislature === "tiada") return { ok: true, detail: "Anda menunjuk langsung." };
  const vote = Math.round(clamp(p.legislatureSupport + (c.reputation - 50) * 0.5 - (c.conflict ? 10 : 0)));
  return { ok: vote >= 45, detail: `Perkiraan suara legislatif ${vote}% (perlu 45%).` };
}

export function appoint(state: GameState, ministry: Ministry, id: number): GameState {
  if (!state.nation || !state.politics) return state;
  const c = candidates(state.seed, state.world)[id];
  if (!appointmentCheck(state, c).ok) return state;
  const cabinet = { ...state.nation.cabinet };
  if (cabinet[ministry] !== undefined) return state; // dismiss the incumbent first
  cabinet[ministry] = id;
  const next = record({ ...state, nation: { ...state.nation, cabinet } }, `${c.name} dilantik sebagai Menteri ${MINISTRIES[ministry].label}.`);
  return note(next, id, `Dilantik di ${MINISTRIES[ministry].label}.`);
}

export function dismissalCheck(state: GameState): { ok: boolean; detail: string } {
  const p = state.politics!;
  if (SYSTEMS[p.system].dismissal === "dewan" && p.legislatureSupport < 50) return { ok: false, detail: "Dewan partai menolak pemberhentian." };
  return { ok: true, detail: "Sesuai konstitusi." };
}

export function dismiss(state: GameState, ministry: Ministry): GameState {
  const c = minister(state, ministry);
  if (!c || !dismissalCheck(state).ok) return state;
  const n = state.nation!;
  const cabinet = { ...n.cabinet };
  delete cabinet[ministry];
  const mood = { ...n.mood };
  if (c.reputation > 70) { mood.oposisi -= 4; mood.asn -= 3; }
  const next = record({ ...state, nation: { ...n, cabinet, mood, relation: { ...n.relation, [c.id]: (n.relation[c.id] ?? 0) - 30 } } }, `${c.name} diberhentikan dari ${MINISTRIES[ministry].label}.`);
  return note(next, c.id, "Diberhentikan presiden.");
}
