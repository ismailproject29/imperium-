import { ruleAdvisor, type MinisterAdvisor } from "../ai/advisor";
import { minister, note } from "../cabinet/actions";
import { record } from "../history";
import type { Proposal, SiteOption } from "../nation/types";
import { clamp } from "../rng";
import type { GameState } from "../types";
import { neighbors } from "../world/geography";
import { SIZE } from "../world/types";
import { TERRAIN_OK, projectType, type ProjectType } from "./catalog";
import type { Region } from "./interpret";

export function findSites(state: GameState, type: ProjectType, region: Region, province: string | null): SiteOption[] {
  if (type.site === "nasional") return [];
  const w = state.world, site = type.site;
  const used = new Set(state.nation!.projects.map((p) => p.tile));
  const capital = w.capital.y * SIZE + w.capital.x;
  const prov = province ? w.provinces.findIndex((p) => p.name === province) : -1;
  const scored = w.tiles.flatMap((t, i) => {
    if (t.prov < 0 || used.has(i) || i === capital || !TERRAIN_OK[site].includes(t.t)) return [];
    const x = i % SIZE, y = (i / SIZE) | 0;
    if (site === "pantai" && !neighbors(i).some((n) => w.tiles[n].t === "laut")) return [];
    if (site === "sungai" && !t.river) return [];
    if (prov >= 0 && t.prov !== prov) return [];
    if (region === "utara" && y > SIZE / 3) return [];
    if (region === "selatan" && y < (2 * SIZE) / 3) return [];
    if (region === "barat" && x > SIZE / 3) return [];
    if (region === "timur" && x < (2 * SIZE) / 3) return [];
    const far = Math.hypot(x - w.capital.x, y - w.capital.y);
    if (region === "ibukota" && far > 8) return [];
    const near = neighbors(i).flatMap((n) => [n, ...neighbors(n)]);
    const people = near.reduce((a, n) => a + w.tiles[n].pop, 0);
    const road = near.some((n) => w.tiles[n].road);
    let score = (road ? 2 : 0) - far / 20;
    score += site === "kota" ? Math.log10(people + 1) * 2 : site === "desa" ? Math.log10(people + 1) : -Math.log10(people + 1) * 0.5;
    if (site === "industri") score += road ? 2 : 0;
    const reason = [`Provinsi ${w.provinces[t.prov].name}`, t.t, road ? "dekat jalan" : "belum ada jalan", `${people.toLocaleString("id-ID")} jiwa di sekitar`].join(", ");
    return [{ tile: i, reason, score }];
  }).sort((a, b) => b.score - a.score);
  const out: typeof scored = [];
  for (const s of scored) {
    if (out.every((o) => Math.hypot(s.tile % SIZE - (o.tile % SIZE), ((s.tile / SIZE) | 0) - ((o.tile / SIZE) | 0)) > 4)) out.push(s);
    if (out.length === 3) break;
  }
  return out.map(({ tile, reason }) => ({ tile, reason }));
}

const STEEL = ["bandara", "jalan", "kereta", "pelabuhan", "pangkalan"];

/** Materials the country lacks have to be imported, which raises the price. */
export function importFactor(state: GameState, type: ProjectType): number {
  const has = (...m: string[]) => state.world.tiles.some((t) => t.mineral && m.includes(t.mineral));
  if (type.id === "pltu" && !has("batubara", "gas")) return 1.5;
  if (type.id === "surya" && !has("tanahJarang")) return 1.15;
  if (STEEL.includes(type.id) && !has("besi")) return 1.15;
  return 1;
}

export function costOf(state: GameState, type: ProjectType, scale: number) {
  return Math.round(state.world.economy.gdp * type.cost * scale * importFactor(state, type)) / 100;
}

export function advise(state: GameState, projectId: string, scale: number, tile: number | null, advisor: MinisterAdvisor = ruleAdvisor) {
  const project = projectType(projectId);
  return [project.ministry, ...project.support].map((m) => advisor.advise(m, minister(state, m), { state, project, scale, tile }));
}

export type Outcome = { state: GameState; message: string };

/** Creates a proposal only. Nothing is built until the player approves it. */
export function propose(state: GameState, projectId: string, command: string, region: Region, province: string | null): Outcome {
  const n = state.nation!;
  const type = projectType(projectId);
  const sites = findSites(state, type, region, province);
  if (type.site !== "nasional" && !sites.length) return { state, message: `Tidak ada lokasi yang cocok untuk ${type.name.toLowerCase()}${region || province ? " di wilayah itu" : ""}.` };
  const tile = sites[0]?.tile ?? null;
  const proposal: Proposal = { id: n.nextId, day: state.clock.day, projectId, command, sites, site: 0, scale: 1, consulted: false, advice: advise(state, projectId, 1, tile) };
  let next: GameState = { ...state, nation: { ...n, nextId: n.nextId + 1, proposals: [...n.proposals, proposal].slice(-10) } };
  const lead = minister(state, type.ministry);
  if (lead) next = note(next, lead.id, `Menyusun usulan ${type.name} atas perintah: “${command}”.`);
  return { state: next, message: `Usulan ${type.name} siap ditinjau.` };
}

export function reviseProposal(state: GameState, id: number, change: { site?: number; scale?: number }): GameState {
  const n = state.nation!;
  const proposals = n.proposals.map((p) => {
    if (p.id !== id) return p;
    const next = { ...p, ...change };
    return { ...next, advice: advise(state, p.projectId, next.scale, p.sites[next.site]?.tile ?? null) };
  });
  return { ...state, nation: { ...n, proposals } };
}

export function consult(state: GameState, id: number): GameState {
  const n = state.nation!;
  const p = n.proposals.find((x) => x.id === id);
  if (!p || p.consulted) return state;
  return record({ ...state, nation: { ...n, proposals: n.proposals.map((x) => (x.id === id ? { ...x, consulted: true } : x)), mood: { ...n.mood, desa: n.mood.desa + 2 } } },
    `Konsultasi publik digelar untuk ${projectType(p.projectId).name}.`);
}

export function legalCheck(state: GameState, p: Proposal): { ok: boolean; notes: string[] } {
  const type = projectType(p.projectId), pol = state.politics!;
  const notes: string[] = [];
  let ok = true;
  const big = type.cost * p.scale >= 1.2;
  if (type.displacement > 0) notes.push("Wajib ganti rugi pembebasan lahan.");
  if ((type.effects.environment ?? 0) < 0) notes.push("Wajib kajian dampak lingkungan.");
  if (big && pol.constitution.legislature !== "tiada" && pol.constitution.legislature !== "konsultatif" && pol.constitution.power !== "mutlak") {
    ok = pol.legislatureSupport >= 45;
    notes.push(`Proyek besar perlu persetujuan legislatif (dukungan ${pol.legislatureSupport}%, perlu 45%).`);
  }
  return { ok, notes };
}

export function reject(state: GameState, id: number): GameState {
  const n = state.nation!;
  const p = n.proposals.find((x) => x.id === id);
  if (!p) return state;
  return record({ ...state, nation: { ...n, proposals: n.proposals.filter((x) => x.id !== id) } }, `Usulan ${projectType(p.projectId).name} ditolak.`);
}

export function approve(state: GameState, id: number, force = false): GameState {
  const n = state.nation!, pol = state.politics!;
  const p = n.proposals.find((x) => x.id === id);
  if (!p) return state;
  const legal = legalCheck(state, p);
  if (!legal.ok && !force) return state;
  const type = projectType(p.projectId);
  const tile = p.sites[p.site]?.tile ?? null;
  const calm = p.consulted ? 0.4 : 1;
  const mood = { ...n.mood };
  for (const [g, v] of Object.entries(type.mood)) mood[g as keyof typeof mood] += v! * p.scale * (v! < 0 ? calm : 1);
  if (type.displacement >= 0.5) mood.desa -= type.displacement * 8 * calm;
  const lead = minister(state, type.ministry);
  const speed = lead ? 1.15 - (lead.traits.admin + lead.expertise) / 700 : 1.2;
  const project = {
    id: p.id, projectId: p.projectId, tile, scale: p.scale, progress: 0, started: state.clock.day, done: false, stalled: false,
    duration: Math.round(type.days * Math.sqrt(p.scale) * speed) + (p.consulted ? 30 : 0),
    cost: costOf(state, type, p.scale) * (lead && lead.traits.integrity < 35 ? 1.2 : 1),
  };
  let next: GameState = { ...state, nation: { ...n, mood, proposals: n.proposals.filter((x) => x.id !== id), projects: [...n.projects, project] } };
  if (!legal.ok) {
    next = {
      ...next,
      politics: { ...pol, legitimacy: clamp(pol.legitimacy - 10), legislatureSupport: clamp(pol.legislatureSupport - 10) },
      nation: { ...next.nation!, violations: n.violations + 1 },
    };
  }
  if (lead) next = note(next, lead.id, `Memimpin ${type.name}.`);
  return record(next, `${legal.ok ? "" : "PELANGGARAN: tanpa persetujuan legislatif, "}${type.name} disetujui.`);
}

export function cancelProject(state: GameState, id: number): GameState {
  const n = state.nation!;
  const p = n.projects.find((x) => x.id === id);
  if (!p || p.done) return state;
  return record({ ...state, nation: { ...n, projects: n.projects.filter((x) => x.id !== id), mood: { ...n.mood, pekerja: n.mood.pekerja - 4 } } },
    `Proyek ${projectType(p.projectId).name} dihentikan.`);
}
