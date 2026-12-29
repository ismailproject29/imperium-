import { projectType } from "../command/catalog";
import { record } from "../history";
import { clamp, round1 } from "../rng";
import type { GameState } from "../types";
import { neighbors } from "../world/geography";
import { SIZE, type World } from "../world/types";
import type { Indicator, Project } from "./types";

function road(world: World, from: number): World {
  const tiles = world.tiles.map((t) => ({ ...t }));
  const goal = world.capital.y * SIZE + world.capital.x;
  const prev = new Map([[from, from]]);
  const queue = [from];
  for (let q = 0; q < queue.length && !prev.has(goal); q++) {
    for (const n of neighbors(queue[q])) if (!prev.has(n) && tiles[n].prov >= 0) { prev.set(n, queue[q]); queue.push(n); }
  }
  if (prev.has(goal)) for (let i = goal; i !== from; i = prev.get(i)!) tiles[i].road = true;
  tiles[from].road = true;
  return { ...world, tiles };
}

function complete(state: GameState, project: Project): GameState {
  const type = projectType(project.projectId), n = state.nation!;
  const indicators = { ...n.indicators };
  const e = { ...state.world.economy };
  let world = state.world;
  for (const [key, raw] of Object.entries(type.effects)) {
    const v = raw! * project.scale;
    if (key === "infrastructure") e.infrastructure = Math.round(clamp(e.infrastructure + v));
    else if (key === "industry") e.industrialCapacity = Math.round(clamp(e.industrialCapacity + v));
    else if (key === "agriculture") e.agriculturalProductivity = Math.round(clamp(e.agriculturalProductivity + v));
    else if (key === "trade") e.tradePotential = Math.round(clamp(e.tradePotential + v));
    else if (key === "unemployment") e.unemployment = round1(clamp(e.unemployment + v, 1.5, 60));
    else if (key === "road") { if (project.tile !== null) world = road(world, project.tile); }
    else indicators[key as Indicator] = Math.round(clamp(indicators[key as Indicator] + v));
  }
  return record({ ...state, world: { ...world, economy: e }, nation: { ...n, indicators } }, `${type.name} selesai dibangun.`);
}

/** Daily: every active project advances, unless the state can no longer borrow. */
export function constructionSystem(state: GameState): GameState {
  const n = state.nation;
  if (!n || !n.projects.some((p) => !p.done)) return state;
  const broke = state.world.economy.debt > state.world.economy.gdp * 1.2;
  const finished: Project[] = [];
  const projects = n.projects.map((p) => {
    if (p.done) return p;
    if (broke) return p.stalled ? p : { ...p, stalled: true };
    const next = { ...p, stalled: false, progress: p.progress + 1 };
    if (next.progress >= next.duration) { next.done = true; finished.push(next); }
    return next;
  });
  return finished.reduce(complete, { ...state, nation: { ...n, projects } });
}
