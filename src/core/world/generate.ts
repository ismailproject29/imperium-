import { createRng } from "../rng";
import { generateTerrain, neighbors, TEMPLATE_COUNT } from "./geography";
import { makeName } from "./names";
import { SIZE, type Economy, type Province, type Share, type Site, type Society, type Tile, type World } from "./types";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const site = (i: number): Site => ({ x: i % SIZE, y: (i / SIZE) | 0 });
const far = (a: Site, b: Site) => Math.hypot(a.x - b.x, a.y - b.y);
export const isLand = (t: Tile) => t.t !== "laut" && t.t !== "danau";

const HABITABLE: Record<Tile["t"], number> = { laut: 0, danau: 0, dataran: 1, pertanian: 1.8, hutan: 0.35, gurun: 0.06, tundra: 0.05, perbukitan: 0.45, pegunungan: 0.07 };

/** Picks well spread, high scoring land tiles. */
function spread(candidates: number[], score: number[], count: number): number[] {
  const chosen: number[] = [];
  while (chosen.length < Math.min(count, candidates.length)) {
    let best = -1, bestValue = -1;
    for (const i of candidates) {
      if (chosen.includes(i)) continue;
      const gap = chosen.length ? Math.min(...chosen.map((c) => far(site(c), site(i)))) : 10;
      const value = (0.2 + score[i]) * Math.min(gap, 24) ** 1.5;
      if (value > bestValue) { bestValue = value; best = i; }
    }
    chosen.push(best);
  }
  return chosen;
}

/** Flood-fills regions over land from the seeds; cut-off islands join the nearest seed. */
function regions(members: number[], seeds: number[]): Map<number, number> {
  const inside = new Set(members);
  const owner = new Map(seeds.map((s, k) => [s, k]));
  const queue = [...seeds];
  for (let q = 0; q < queue.length; q++) {
    for (const n of neighbors(queue[q])) {
      if (inside.has(n) && !owner.has(n)) { owner.set(n, owner.get(queue[q])!); queue.push(n); }
    }
  }
  for (const i of members) {
    if (!owner.has(i)) {
      const d = seeds.map((s) => far(site(s), site(i)));
      owner.set(i, d.indexOf(Math.min(...d)));
    }
  }
  return owner;
}

function buildRoad(tiles: Tile[], from: number, to: number) {
  const prev = new Map<number, number>([[from, from]]);
  const queue = [from];
  for (let q = 0; q < queue.length && !prev.has(to); q++) {
    for (const n of neighbors(queue[q])) {
      if (!prev.has(n) && isLand(tiles[n])) { prev.set(n, queue[q]); queue.push(n); }
    }
  }
  if (!prev.has(to)) return; // separate island: sea link only
  for (let i = to; i !== from; i = prev.get(i)!) tiles[i].road = true;
  tiles[from].road = true;
}

function shares(rng: () => number, names: string[], skew: number): Share[] {
  const raw = names.map((_, k) => (0.3 + rng()) / (k + 1) ** skew);
  const total = raw.reduce((a, b) => a + b, 0);
  const out = names.map((name, k) => ({ name, share: round((100 * raw[k]) / total) })).sort((a, b) => b.share - a.share);
  out[0].share = round(out[0].share + 100 - out.reduce((a, s) => a + s.share, 0));
  return out;
}

export function templateFor(seed: number): number {
  return Math.floor(createRng(seed ^ 0x7777)() * TEMPLATE_COUNT);
}

export function generateWorld(seed: number, templateId = templateFor(seed)): World {
  const { tiles, climate, landform } = generateTerrain(seed, templateId);
  const rng = createRng(seed ^ 0xbeef);
  const used = new Set<string>();
  const land = tiles.map((_, i) => i).filter((i) => isLand(tiles[i]));
  const coast = land.filter((i) => neighbors(i).some((n) => tiles[n].t === "laut"));

  const suit = tiles.map((t, i) => {
    if (!isLand(t)) return 0;
    const water = t.river || neighbors(i).some((n) => tiles[n].river || !isLand(tiles[n]));
    return HABITABLE[t.t] * (water ? 1.7 : 1) * (climate === "Kutub" ? 0.25 : 1);
  });

  const seeds = spread(land, suit, 5 + Math.floor(rng() * 4));
  const provOf = regions(land, seeds);
  const provinces: Province[] = seeds.map((s, p) => {
    const members = land.filter((i) => provOf.get(i) === p);
    const dSeeds = spread(members, suit, 2 + Math.floor(rng() * 3));
    const distOf = regions(members, dSeeds);
    for (const i of members) { tiles[i].prov = p; tiles[i].dist = distOf.get(i)!; }
    return { ...site(s), name: makeName(rng, used), districts: dSeeds.map((d) => ({ ...site(d), name: makeName(rng, used) })) };
  });

  // --- people ---
  const development = rng(); // historical luck: institutions and past investment
  const capacity = suit.reduce((a, b) => a + b, 0);
  const population = Math.round(capacity * (3000 + rng() ** 2 * 45000));
  const urbanization = round(clamp(22 + development * 55 + rng() * 14, 15, 92));
  const scores = seeds.map((s) => suit[s] + rng());
  const capitalIndex = seeds[scores.indexOf(Math.max(...scores))];

  const cityWeight = (i: number) => seeds.reduce((sum, s) => sum + (s === capitalIndex ? 3 : 1) * Math.exp(-far(site(s), site(i)) / 1.6), 0);
  const city = land.map(cityWeight);
  const cityTotal = land.reduce((a, i, k) => a + city[k] * (suit[i] + 0.05), 0);
  land.forEach((i, k) => {
    tiles[i].pop = Math.round(population * ((urbanization / 100) * (city[k] * (suit[i] + 0.05)) / cityTotal + (1 - urbanization / 100) * suit[i] / capacity));
  });
  const realPopulation = tiles.reduce((a, t) => a + t.pop, 0);

  // --- infrastructure ---
  const ports = spread(coast, suit, coast.length ? 1 + Math.round(development * 2) : 0);
  const infrastructure = Math.round(clamp(12 + development * 68 + rng() * 16 - (landform === "Kepulauan" ? 8 : 0), 5, 95));
  const linked = [...seeds].sort((a, b) => far(site(a), site(capitalIndex)) - far(site(b), site(capitalIndex)))
    .slice(0, Math.max(2, Math.round(seeds.length * infrastructure / 80)));
  for (const s of linked) if (s !== capitalIndex) buildRoad(tiles, capitalIndex, s);

  // --- economy, derived from the land and the people ---
  const count = (f: (t: Tile) => boolean) => tiles.filter(f).length;
  const oilGas = count((t) => t.mineral === "minyak" || t.mineral === "gas");
  const minerals = count((t) => !!t.mineral);
  const farms = count((t) => t.t === "pertanian");
  const forests = count((t) => t.t === "hutan");

  const tradePotential = Math.round(clamp((ports.length ? 35 + ports.length * 12 : 12) + infrastructure * 0.3 + (landform === "Cekungan pedalaman" ? -8 : 0), 5, 100));
  const literacy = clamp(50 + development * 46 + rng() * 6, 40, 99);
  const higher = round(clamp(2 + development * 28 + rng() * 5, 2, 40));
  const secondary = round(clamp(12 + development * 42 + rng() * 6, 10, 55));
  const none = round(clamp(100 - literacy, 1, 40));
  const education: Share[] = [
    { name: "Tidak sekolah", share: none }, { name: "Dasar", share: round(100 - none - secondary - higher) },
    { name: "Menengah", share: secondary }, { name: "Tinggi", share: higher },
  ];

  const rentPerCapita = (oilGas * 1.0e9 + (minerals - oilGas) * 0.45e9) / realPopulation;
  const gdpPerCapita = Math.round(900 + 22000 * development ** 2 * (0.6 + tradePotential / 200) + higher * 110 + infrastructure * 30 + Math.min(rentPerCapita, 18000));
  const gdp = round((gdpPerCapita * realPopulation) / 1e9, 2);

  const industrialCapacity = Math.round(clamp(development * 55 + infrastructure * 0.3 + Math.min(minerals, 30) * 0.5, 3, 95));
  const agriculturalProductivity = Math.round(clamp((farms / land.length) * 130 + development * 35 + 10, 3, 95));
  const rawAgri = clamp(38 * (1 - development) * (0.4 + farms / land.length * 3) + 3, 2, 48);
  const rawIndustry = clamp(14 + industrialCapacity * 0.22 + Math.min(rentPerCapita / 700, 20), 10, 50);
  const agriculture = round(rawAgri), industry = round(rawIndustry);

  const gini = clamp(0.27 + rng() * 0.2 + Math.min(rentPerCapita / 90000, 0.1) - development * 0.05, 0.25, 0.55);
  const raw = [0, 1, 2, 3, 4].map((k) => ((k + 1) / 5) ** (1 / (1 - gini) + gini) - (k / 5) ** (1 / (1 - gini) + gini));
  const incomeQuintiles = raw.map((v) => round(v * 100));
  incomeQuintiles[4] = round(100 - incomeQuintiles.slice(0, 4).reduce((a, b) => a + b, 0));

  const poverty = round(clamp(95 * Math.exp(-gdpPerCapita / 5500) * (0.4 + gini * 1.8), 0.5, 70));
  const unemployment = round(clamp(14 - development * 7 - industrialCapacity * 0.03 + (higher < 10 ? 2 : 0) + rng() * 6, 2, 28));
  const revenue = round(gdp * clamp(0.11 + development * 0.2 + Math.min(oilGas, 25) * 0.003, 0.1, 0.4), 2);
  const debt = round(gdp * clamp(0.15 + rng() * 0.75 - Math.min(oilGas, 25) * 0.008, 0.05, 0.95), 2);

  const economy: Economy = {
    gdp, gdpPerCapita, revenue, debt,
    sectors: { agriculture, industry, services: round(100 - agriculture - industry) },
    industrialCapacity, agriculturalProductivity, unemployment, poverty, tradePotential, infrastructure,
  };

  // --- society ---
  const make = (n: number) => Array.from({ length: n }, () => makeName(rng, used));
  const cultures = shares(rng, make(2 + Math.floor(rng() * 4)).map((n) => `Suku ${n}`), 1.2);
  const languages = cultures.map((c) => ({ name: `Bahasa ${c.name.slice(5)}`, share: c.share }));
  const religions = shares(rng, [...make(2 + Math.floor(rng() * 2)).map((n) => `Keyakinan ${n}`), "Tanpa agama"], 1.3);
  const young = round(clamp(42 - development * 26 + rng() * 4, 13, 45));
  const old = round(clamp(3 + development * 16 + rng() * 3, 3, 24));
  const TRADITIONS = ["Gotong royong desa", "Musyawarah adat", "Penghormatan pada tetua", "Pasar mingguan", "Festival panen", "Serikat pengrajin", "Tradisi merantau", "Hukum adat atas tanah"];
  const society: Society = {
    population: realPopulation, urbanization, cultures, languages, religions, education, incomeQuintiles,
    ages: [{ name: "0–14", share: young }, { name: "15–64", share: round(100 - young - old) }, { name: "65+", share: old }],
    traditions: [...TRADITIONS].sort(() => rng() - 0.5).slice(0, 3),
  };

  // --- challenges: only ones the numbers actually support, worst first ---
  const issues: [number, boolean, string][] = [
    [9, minerals >= 12 && infrastructure < 45, "Kaya mineral tetapi infrastruktur lemah."],
    [9, realPopulation > 30e6 && secondary + higher < 40, "Penduduk besar tetapi pendidikan rendah."],
    [8, agriculturalProductivity >= 50 && industrialCapacity < 40, "Pertanian kuat tetapi industri terbatas."],
    [8, realPopulation < 10e6 && minerals >= 15, "Penduduk sedikit dengan sumber daya besar; rawan bergantung pada ekspor mentah."],
    [8, tradePotential < 35, "Terisolasi secara geografis dengan akses dagang terbatas."],
    [7, poverty > 25, "Kemiskinan meluas."],
    [6, debt / gdp > 0.65, "Utang negara membebani anggaran."],
    [6, unemployment > 12, "Pengangguran tinggi."],
    [5, farms / land.length < 0.08, "Lahan pertanian sempit; rawan ketergantungan pangan."],
    [4, infrastructure < 40, "Infrastruktur tertinggal."],
    [4, old > 16, "Penduduk menua."],
    [3, gini > 0.4, "Ketimpangan pendapatan tajam."],
    [2, forests / land.length > 0.3 && development < 0.4, "Hutan luas terancam pembukaan lahan."],
  ];
  const challenges = issues.filter((i) => i[1]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((i) => i[2]);
  if (!challenges.length) challenges.push("Ekonomi relatif mapan; tantangannya menjaga pertumbuhan.");

  const airport = site(capitalIndex);
  return { templateId, landform, climate, tiles, provinces, capital: site(capitalIndex), airport, ports: ports.map(site), society, economy, challenges };
}

export function resourceSummary(world: World) {
  const count = (f: (t: Tile) => boolean) => world.tiles.filter(f).length;
  const list: [string, number][] = [
    ["Minyak", count((t) => t.mineral === "minyak")], ["Gas alam", count((t) => t.mineral === "gas")],
    ["Batu bara", count((t) => t.mineral === "batubara")], ["Besi", count((t) => t.mineral === "besi")],
    ["Tembaga", count((t) => t.mineral === "tembaga")], ["Emas", count((t) => t.mineral === "emas")],
    ["Tanah jarang", count((t) => t.mineral === "tanahJarang")], ["Kayu", count((t) => t.t === "hutan")],
    ["Lahan tani", count((t) => t.t === "pertanian")], ["Air tawar", count((t) => t.river || t.t === "danau")],
  ];
  return list;
}
