import { record } from "../history";
import { clamp } from "../rng";
import type { GameState } from "../types";

export const ACHIEVEMENTS: { id: string; title: string; by: string; need: string; test: (s: GameState) => boolean }[] = [
  { id: "kabinet", title: "Kabinet Lengkap", by: "Nasional", need: "Isi seluruh 14 kementerian", test: (s) => Object.keys(s.nation!.cabinet).length === 14 },
  { id: "bangun", title: "Peletak Fondasi", by: "Nasional", need: "Selesaikan 1 proyek", test: (s) => s.nation!.projects.some((p) => p.done) },
  { id: "pembangun", title: "Bapak Pembangunan", by: "Nasional", need: "Selesaikan 10 proyek", test: (s) => s.nation!.projects.filter((p) => p.done).length >= 10 },
  { id: "sehat", title: "Keunggulan Kesehatan Global", by: "Dewan Kesehatan Dunia (fiktif)", need: "Indeks kesehatan naik 10 poin", test: (s) => s.nation!.indicators.health - s.nation!.baseline.health >= 10 },
  { id: "manusia", title: "Pengakuan Pembangunan Manusia", by: "Program Pembangunan PBB-simulasi", need: "Pendidikan +8, kesehatan +6, kemiskinan turun", test: (s) => s.nation!.indicators.education - s.nation!.baseline.education >= 8 && s.nation!.indicators.health - s.nation!.baseline.health >= 6 && s.world.economy.poverty < s.nation!.baseline.poverty },
  { id: "ekonomi", title: "Prestasi Pembangunan Ekonomi", by: "Bank Pembangunan Dunia (fiktif)", need: "PDB +20% dengan utang di bawah 70%", test: (s) => s.world.economy.gdp >= s.nation!.baseline.gdp * 1.2 && s.world.economy.debt < s.world.economy.gdp * 0.7 },
  { id: "iklim", title: "Kepemimpinan Iklim", by: "Forum Iklim (fiktif)", need: "Indeks lingkungan naik 10 poin", test: (s) => s.nation!.indicators.environment - s.nation!.baseline.environment >= 10 },
  { id: "damai", title: "Pengakuan Perdamaian Global", by: "Majelis Perdamaian (fiktif)", need: "3 tahun stabil dengan legitimasi di atas 60", test: (s) => s.clock.day - s.nation!.calmSince >= 1080 && s.politics!.legitimacy > 60 },
  { id: "budaya", title: "Negara Pembelajar", by: "Lembaga Budaya Dunia (fiktif)", need: "Indeks pendidikan 80", test: (s) => s.nation!.indicators.education >= 80 },
  { id: "g20", title: "Anggota Klub Ekonomi Besar", by: "Kelompok Dua Puluh-simulasi", need: "PDB 500 miliar", test: (s) => s.world.economy.gdp >= 500 },
];

export const reputation = (s: GameState) => Math.round(clamp(40 + s.nation!.achievements.length * 6 - s.nation!.violations * 8 + (s.politics!.legitimacy - 50) * 0.2));

export function achievementSystem(state: GameState): GameState {
  if (!state.nation || !state.politics || state.clock.day % 30 !== 0) return state;
  let s = state;
  if (s.politics!.legitimacy < 40) s = { ...s, nation: { ...s.nation!, calmSince: s.clock.day } };
  for (const a of ACHIEVEMENTS) {
    if (s.nation!.achievements.some((x) => x.id === a.id) || !a.test(s)) continue;
    s = record({ ...s, nation: { ...s.nation!, achievements: [...s.nation!.achievements, { id: a.id, day: s.clock.day }] } }, `Penghargaan: ${a.title} (${a.by}).`);
  }
  return s;
}
