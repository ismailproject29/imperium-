import type { Candidate, Ministry } from "../cabinet/candidates";
import type { ProjectType } from "../command/catalog";
import type { Advice } from "../nation/types";
import type { GameState } from "../types";

export interface Brief { state: GameState; project: ProjectType; scale: number; tile: number | null }

/**
 * Seam for a future language model. A real LLM version must run on a server route
 * (never with a key in the browser) and may only advise: all numbers stay in the engine.
 */
export interface MinisterAdvisor {
  readonly label: string;
  advise(ministry: Ministry, minister: Candidate | null, brief: Brief): Advice;
}

const fmt = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export const ruleAdvisor: MinisterAdvisor = {
  label: "Berbasis aturan (bukan AI)",
  advise(ministry, minister, { state, project, scale, tile }) {
    const n = state.nation!, e = state.world.economy;
    const debt = (e.debt / e.gdp) * 100, cost = project.cost * scale;
    let stance: Advice["stance"] = "setuju";
    let text = "Kementerian kami siap mendukung pelaksanaannya.";
    const warn = (t: string, s: Advice["stance"] = "catatan") => { stance = stance === "menolak" ? stance : s; text = t; };

    if (!minister) {
      return { ministry, minister: "Pejabat sementara", stance: "catatan", text: "Belum ada menteri. Tidak ada kajian mendalam; risiko keterlambatan lebih tinggi." };
    }
    if (ministry === "keuangan") {
      text = `Biaya ${fmt(cost)}% PDB; utang sekarang ${fmt(debt)}% PDB. Masih terjangkau.`;
      if (debt > 90) warn(`Utang ${fmt(debt)}% PDB. Saya menolak menambah proyek sebesar ini.`, "menolak");
      else if (debt + cost > 60 || cost > 1.5) warn(`Biaya ${fmt(cost)}% PDB akan menambah utang (${fmt(debt)}%). Pertimbangkan skala lebih kecil.`);
    } else if (ministry === "lingkungan") {
      const harm = project.effects.environment ?? 0;
      if (harm <= -5) warn(`Dampak lingkungan berat (${fmt(harm * scale)}). Indeks saat ini ${n.indicators.environment}. Saya tidak merekomendasikan.`, n.indicators.environment < 45 ? "menolak" : "catatan");
      else if (harm < 0) warn(`Ada dampak lingkungan ringan (${fmt(harm * scale)}); perlu pengelolaan limbah.`);
      else text = "Dampak lingkungan netral atau positif.";
    } else if (ministry === "dalamnegeri") {
      if (project.displacement >= 0.5) warn("Pembebasan lahan berisiko memicu konflik warga. Sarankan konsultasi publik dahulu.");
      else text = "Risiko konflik lahan rendah.";
    } else if (ministry === "infrastruktur" && project.id === "industri") {
      text = `Infrastruktur ${e.infrastructure}/100, energi ${n.indicators.energy}/100.`;
      if (e.infrastructure < 45 || n.indicators.energy < 50) warn(text + " Listrik dan logistik belum memadai; bangun itu dulu.");
    } else if (ministry === project.ministry) {
      const fit = minister.expertise > 65 ? "Kajian kami matang" : "Kajian kami masih terbatas";
      const priority = project.effects.unemployment ? `pengangguran ${fmt(e.unemployment)}%` : project.effects.industry ? `kapasitas industri ${e.industrialCapacity}/100`
        : project.effects.agriculture ? `produktivitas tani ${e.agriculturalProductivity}/100` : `infrastruktur ${e.infrastructure}/100`;
      text = `${fit}. Dengan ${priority}, ${project.name.toLowerCase()} layak dijalankan${tile === null ? " secara nasional" : ""}. Kebutuhan: ${project.needs.toLowerCase()}, ${fmt(project.workers * scale)} pekerja.`;
      if (n.indicators.energy < 30 && (project.effects.energy ?? 0) < 0) warn("Pasokan listrik terlalu lemah untuk proyek ini.");
    }
    if (minister.traits.integrity < 35 && ministry === project.ministry) text += " (Harga dari kontraktor rekanan saya sudah bagus.)";
    return { ministry, minister: minister.name, stance, text };
  },
};
