import { AXES } from "../politics/ideology";
import { createRng, pick } from "../rng";
import type { World } from "../world/types";

export const MINISTRIES = {
  keuangan: { label: "Keuangan", specs: ["Kebijakan moneter", "Kebijakan fiskal", "Perpajakan", "Keuangan publik", "Ekonomi pembangunan", "Ekonomi ketenagakerjaan"] },
  industri: { label: "Perindustrian", specs: ["Ekonomi industri", "Manufaktur", "Perdagangan internasional"] },
  infrastruktur: { label: "Infrastruktur", specs: ["Teknik sipil", "Perumahan", "Tata wilayah"] },
  transportasi: { label: "Perhubungan", specs: ["Penerbangan", "Logistik", "Perkeretaapian"] },
  energi: { label: "Energi", specs: ["Migas", "Energi terbarukan", "Kelistrikan"] },
  pertanian: { label: "Pertanian", specs: ["Agronomi", "Irigasi", "Ketahanan pangan"] },
  pendidikan: { label: "Pendidikan", specs: ["Pendidikan dasar", "Pendidikan tinggi", "Vokasi"] },
  kesehatan: { label: "Kesehatan", specs: ["Kesehatan masyarakat", "Manajemen rumah sakit", "Epidemiologi"] },
  dalamnegeri: { label: "Dalam Negeri", specs: ["Pemerintahan daerah", "Resolusi konflik", "Agraria"] },
  luarnegeri: { label: "Luar Negeri", specs: ["Diplomasi", "Hukum internasional", "Kerja sama ekonomi"] },
  pertahanan: { label: "Pertahanan", specs: ["Strategi militer", "Intelijen", "Industri pertahanan"] },
  lingkungan: { label: "Lingkungan", specs: ["Kehutanan", "Iklim", "Pengelolaan limbah"] },
  teknologi: { label: "Teknologi", specs: ["Telekomunikasi", "Riset", "Ekonomi digital"] },
  pariwisata: { label: "Pariwisata", specs: ["Destinasi", "Budaya", "Pemasaran"] },
} as const;
export type Ministry = keyof typeof MINISTRIES;
export const MINISTRY_KEYS = Object.keys(MINISTRIES) as Ministry[];

export const TRAITS = {
  leadership: "Kepemimpinan", communication: "Komunikasi", integrity: "Integritas", ambition: "Ambisi",
  loyalty: "Loyalitas", negotiation: "Negosiasi", risk: "Toleransi risiko", admin: "Administrasi",
} as const;
export type Trait = keyof typeof TRAITS;

export interface Candidate {
  id: number; name: string; age: number; gender: "Perempuan" | "Laki-laki"; education: string; career: string;
  region: string; culture: string; field: Ministry; specialization: string; expertise: number;
  traits: Record<Trait, number>; ideology: string; alliance: string; goal: string; reputation: number;
  conflict: string | null; relation: number;
}

const F = ["Adi", "Citra", "Bayu", "Dewi", "Eko", "Fitri", "Galih", "Hana", "Indra", "Jelita", "Krisna", "Laras", "Made", "Nadia", "Omar", "Putri", "Raka", "Sari", "Teguh", "Utami", "Vino", "Wulan", "Yoga", "Zahra", "Arman", "Bintang"];
const L = ["Pratama", "Wibisono", "Santika", "Hardjo", "Lestari", "Mahendra", "Nugraha", "Kusuma", "Siregar", "Wijaya", "Anggara", "Permana", "Saputra", "Maharani", "Tanjung", "Surya", "Baskara", "Damar", "Halim", "Paramita", "Rahardja", "Satria", "Winata", "Yudhistira"];
const EDU = ["Sarjana", "Magister", "Doktor"];
const JOBS = ["Akademisi", "Birokrat senior", "Eksekutif swasta", "Aktivis", "Perwira purnawirawan", "Anggota legislatif", "Kepala daerah", "Peneliti", "Konsultan"];
const ALLIANCES = ["Blok Reformasi", "Koalisi Nasional", "Faksi Teknokrat", "Lingkar Presiden", "Independen"];
const GOALS = ["Ingin jadi kepala pemerintahan", "Membangun warisan kebijakan", "Memperkuat daerah asal", "Melayani lalu pensiun", "Memimpin partai"];
const CONFLICTS = ["Memiliki saham di perusahaan kontraktor", "Kerabat memegang konsesi tambang", "Penasihat bank swasta", "Keluarga pemilik lahan luas"];

export const POOL = 500;
const cache = new Map<string, Candidate[]>();

/** Candidates are rebuilt from the seed, so saves never need to store all 500. */
export function candidates(seed: number, world: World): Candidate[] {
  const key = `${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rng = createRng(seed ^ 0xcab1);
  const names = F.flatMap((f) => L.map((l) => `${f} ${l}`));
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const score = () => Math.round(20 + ((rng() + rng()) / 2) * 80);
  const list = Array.from({ length: POOL }, (_, id): Candidate => {
    const field = MINISTRY_KEYS[id % MINISTRY_KEYS.length];
    const specialization = pick(rng, MINISTRIES[field].specs);
    return {
      id, name: names[id], age: 30 + Math.floor(rng() * 40), gender: F.indexOf(names[id].split(" ")[0]) % 2 ? "Perempuan" : "Laki-laki",
      education: `${pick(rng, EDU)} ${specialization}`, career: `${pick(rng, JOBS)}, ${3 + Math.floor(rng() * 25)} tahun`,
      region: pick(rng, world.provinces).name, culture: pick(rng, world.society.cultures).name, field, specialization, expertise: score(),
      traits: Object.fromEntries(Object.keys(TRAITS).map((t) => [t, score()])) as Record<Trait, number>,
      ideology: pick(rng, Object.keys(AXES.economy.options)), alliance: pick(rng, ALLIANCES), goal: pick(rng, GOALS),
      reputation: score(), conflict: rng() < 0.12 ? pick(rng, CONFLICTS) : null, relation: score(),
    };
  });
  cache.set(key, list);
  return list;
}
