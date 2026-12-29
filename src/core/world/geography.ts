import { createRng } from "../rng";
import { fbm } from "./noise";
import { SIZE, type Mineral, type Tile } from "./types";

export const TEMPLATE_COUNT = 1000;
export const LANDFORMS = ["Daratan luas", "Negara pesisir", "Pulau besar", "Kepulauan", "Negeri lembah",
  "Dataran tinggi", "Cekungan sungai", "Semenanjung", "Negeri danau", "Cekungan pedalaman"] as const;

/** 1,000 templates = 10 landforms x 10 relief levels x 10 moisture levels. */
export function templateParams(id: number) {
  return { landform: Math.floor(id / 100), relief: Math.floor(id / 10) % 10, moisture: id % 10 };
}

export function pickClimate(relief: number, moisture: number, r: number): string {
  const latitude = ["panas", "sedang", "dingin"][r < 0.5 ? 0 : r < 0.88 ? 1 : 2];
  if (relief >= 8) return "Pegunungan";
  if (moisture <= 2) return latitude === "dingin" ? "Kontinental" : "Arid";
  if (latitude === "panas") return moisture >= 6 ? "Tropis" : "Subtropis";
  if (latitude === "sedang") return moisture <= 4 ? "Mediterania" : "Sedang";
  return moisture >= 6 && r > 0.95 ? "Kutub" : "Kontinental";
}

export const neighbors = (i: number): number[] => {
  const x = i % SIZE, y = (i / SIZE) | 0, out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < SIZE - 1) out.push(i + 1);
  if (y > 0) out.push(i - SIZE);
  if (y < SIZE - 1) out.push(i + SIZE);
  return out;
};

/** How far a point is pushed toward the sea (positive = higher ground). */
function shape(landform: number, u: number, v: number): number {
  const d = Math.hypot(u, v);
  switch (landform) {
    case 1: return -0.45 * u;
    case 2: return 0.35 - 0.75 * d;
    case 3: return 0.04 - 0.2 * d;
    case 4: return 0.3 * Math.abs(u) - 0.1;
    case 5: return 0.25 - 0.2 * d;
    case 6: return 0.25 * Math.abs(u) - 0.3 * v - 0.1;
    case 7: return 0.3 - 0.9 * Math.abs(v + u * 0.2) - 0.25 * u;
    case 0: return -0.3 * v;
    case 9: return 0.3 * d - 0.15;
    default: return 0;
  }
}
const SEA_SHARE = [0.18, 0.28, 0.45, 0.62, 0, 0, 0.2, 0.45, 0, 0];

export function generateTerrain(seed: number, templateId: number) {
  const { landform, relief, moisture } = templateParams(templateId);
  const rng = createRng(seed ^ 0x51ed);
  const climate = pickClimate(relief, moisture, rng());
  const height = fbm(seed ^ 0x1111, 15), wet = fbm(seed ^ 0x2222, 10), cover = fbm(seed ^ 0x3333, 5), ore = fbm(seed ^ 0x4444, 6);

  const elev = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const x = i % SIZE, y = (i / SIZE) | 0;
    return height(x, y) + shape(landform, (x / (SIZE - 1)) * 2 - 1, (y / (SIZE - 1)) * 2 - 1);
  });
  const sorted = [...elev].sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const sea = SEA_SHARE[landform];
  const seaLevel = sea ? q(sea) : -Infinity;
  const land = 1 - sea;
  const mountainAt = q(sea + land * (0.97 - relief * 0.028));
  const hillAt = q(sea + land * (0.85 - relief * 0.045));
  const lakeAt = sea ? -Infinity : q(landform === 8 ? 0.13 : 0.015 + moisture * 0.003);

  const tiles: Tile[] = elev.map((e, i) => {
    const x = i % SIZE, y = (i / SIZE) | 0;
    let t: Tile["t"] = "dataran";
    if (e < seaLevel) t = "laut";
    else if (e <= lakeAt) t = "danau";
    else if (e >= mountainAt) t = "pegunungan";
    else if (e >= hillAt) t = "perbukitan";
    else {
      const w = moisture / 9 * 0.7 + wet(x, y) * 0.6;
      if (climate === "Kutub" || (climate === "Pegunungan" && cover(x, y) > 0.66)) t = "tundra";
      else if (w < (climate === "Arid" ? 0.62 : 0.34)) t = "gurun";
      else if (cover(x, y) + w * 0.35 > 0.82) t = "hutan";
    }
    return { t, river: false, mineral: null, prov: -1, dist: -1, pop: 0, road: false };
  });

  carveRivers(tiles, elev, 1 + Math.round(moisture / 2), rng);

  const isWater = (i: number) => tiles[i].t === "laut" || tiles[i].t === "danau";
  const fertile = climate === "Kutub" ? 0 : climate === "Arid" ? 0.08 : 0.2 + moisture * 0.025;
  tiles.forEach((tile, i) => {
    const nearWater = tile.river || neighbors(i).some((n) => isWater(n) || tiles[n].river);
    if (tile.t === "dataran" && (nearWater ? rng() < fertile * 2.4 : rng() < fertile * 0.7)) tile.t = "pertanian";
    if (tile.t === "gurun" && tile.river) tile.t = "pertanian";
  });

  placeMinerals(tiles, ore, rng);
  return { tiles, climate, landform: LANDFORMS[landform], elev };
}

function carveRivers(tiles: Tile[], elev: number[], count: number, rng: () => number) {
  // Priority flood from the sea, lakes or map edge: every land tile gets a path to an outlet.
  const next = new Int32Array(elev.length).fill(-1);
  const seen = new Uint8Array(elev.length);
  const open: [number, number][] = [];
  const push = (level: number, i: number) => {
    let at = open.length;
    open.push([level, i]);
    while (at > 0) {
      const p = (at - 1) >> 1;
      if (open[p][0] <= open[at][0]) break;
      [open[p], open[at]] = [open[at], open[p]];
      at = p;
    }
  };
  const pop = () => {
    const top = open[0], last = open.pop()!;
    if (open.length) {
      open[0] = last;
      let at = 0;
      for (;;) {
        let s = at;
        for (const c of [2 * at + 1, 2 * at + 2]) if (c < open.length && open[c][0] < open[s][0]) s = c;
        if (s === at) break;
        [open[s], open[at]] = [open[at], open[s]];
        at = s;
      }
    }
    return top;
  };
  const water = (i: number) => tiles[i].t === "laut" || tiles[i].t === "danau";
  const hasSea = tiles.some((t) => t.t === "laut");
  tiles.forEach((_, i) => {
    const edge = i % SIZE === 0 || i % SIZE === SIZE - 1 || i < SIZE || i >= SIZE * (SIZE - 1);
    if (hasSea ? tiles[i].t === "laut" : water(i) || edge) { seen[i] = 1; push(elev[i], i); }
  });
  while (open.length) {
    const [level, i] = pop();
    for (const n of neighbors(i)) {
      if (seen[n]) continue;
      seen[n] = 1;
      next[n] = i;
      push(Math.max(level, elev[n]), n);
    }
  }
  const sources = tiles.map((_, i) => i).filter((i) => tiles[i].t === "pegunungan" || tiles[i].t === "perbukitan");
  for (let r = 0; r < count && sources.length; r++) {
    let i = sources[Math.floor(rng() * sources.length)];
    while (i >= 0 && !water(i)) { tiles[i].river = true; i = next[i]; }
  }
}

function placeMinerals(tiles: Tile[], ore: (x: number, y: number) => number, rng: () => number) {
  const hosts: [Mineral, Tile["t"][], number][] = [
    ["minyak", ["gurun", "dataran", "tundra"], 0.5], ["gas", ["gurun", "dataran", "tundra", "hutan"], 0.5],
    ["batubara", ["perbukitan", "hutan"], 0.6], ["besi", ["perbukitan", "pegunungan"], 0.55],
    ["tembaga", ["pegunungan", "perbukitan"], 0.45], ["emas", ["pegunungan"], 0.3], ["tanahJarang", ["pegunungan", "gurun"], 0.25],
  ];
  for (const [mineral, terrain, chance] of hosts) {
    if (rng() > chance) continue;
    const spots = tiles.map((_, i) => i)
      .filter((i) => terrain.includes(tiles[i].t) && !tiles[i].mineral)
      .sort((a, b) => ore(b % SIZE + mineral.length * 7, (b / SIZE) | 0) - ore(a % SIZE + mineral.length * 7, (a / SIZE) | 0));
    const amount = 3 + Math.floor(rng() * 14);
    for (const i of spots.slice(0, amount)) tiles[i].mineral = mineral;
  }
}
