import { CATALOG } from "./catalog";

export type Region = "utara" | "selatan" | "timur" | "barat" | "ibukota" | null;
export type Intent =
  | { kind: "project"; projectId: string; region: Region; province: string | null }
  | { kind: "options"; message: string; projectIds: string[]; region: Region; province: string | null }
  | { kind: "unlawful"; order: "bubarkan" | "bredel" | "tangkap" }
  | { kind: "unclear"; message: string };

const ACTION = /\b(bangun|bikin|buat|kembangkan|tingkatkan|dirikan|prioritaskan|kurangi|turunkan|perbaiki|perluas|canangkan|build|develop|create|construct|reduce|prioriti[sz]e|improve|expand)/;

/** Rule-based: keyword matching, not a language model. */
export function interpret(text: string, provinces: string[]): Intent {
  const t = text.toLowerCase().trim();
  if (/(bubarkan|dissolve).*(parlemen|dpr|parliament|legislat)/.test(t)) return { kind: "unlawful", order: "bubarkan" };
  if (/(bredel|bungkam|tutup|censor|shut).*(pers|media|koran|press)/.test(t)) return { kind: "unlawful", order: "bredel" };
  if (/(tangkap|penjarakan|arrest|jail).*(oposisi|aktivis|demonstran|opposition|activist|protester)/.test(t)) return { kind: "unlawful", order: "tangkap" };
  if (/\b(jangan|batalkan|hentikan|don't|do not|cancel|stop)\b/.test(t)) return { kind: "unclear", message: "Perintah pembatalan dilakukan lewat layar Konstruksi (proyek berjalan) atau tombol Tolak (usulan)." };
  if (/\b(pajak|tax|anggaran|budget)\b/.test(t)) return { kind: "unclear", message: "Pajak dan anggaran diatur langsung di layar Anggaran." };

  const region: Region = /utara|north/.test(t) ? "utara" : /selatan|south/.test(t) ? "selatan" : /\btimur|\beast/.test(t) ? "timur"
    : /\bbarat|\bwest/.test(t) ? "barat" : /ibu ?kota|capital/.test(t) ? "ibukota" : null;
  const province = provinces.find((p) => t.includes(p.toLowerCase())) ?? null;

  const scored = CATALOG.map((c) => ({ id: c.id, score: c.keywords.reduce((a, k) => a + (t.includes(k) ? k.length : 0), 0) }))
    .filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
  if (!ACTION.test(t) || !scored.length) {
    return { kind: "unclear", message: "Perintah belum jelas. Sebutkan tindakan dan bidangnya, misalnya “Bangun bandara dekat ibu kota” atau “Kembangkan pertanian”." };
  }
  const best = scored.filter((s) => s.score === scored[0].score);
  if (best.length > 1) return { kind: "options", message: "Ada beberapa pilihan untuk perintah itu. Maksud Anda yang mana?", projectIds: best.map((b) => b.id), region, province };
  return { kind: "project", projectId: best[0].id, region, province };
}
