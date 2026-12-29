export const FIELDS = {
  power: { label: "Kewenangan eksekutif", options: { seimbang: "Seimbang", kuat: "Kuat", terbatas: "Terbatas", mutlak: "Mutlak" } },
  legislature: { label: "Lembaga legislatif", options: { unikameral: "Satu kamar", bikameral: "Dua kamar", konsultatif: "Dewan konsultatif", tiada: "Tidak ada" } },
  judiciary: { label: "Kemandirian peradilan", options: { mandiri: "Mandiri", sebagian: "Sebagian", tunduk: "Tunduk pada eksekutif" } },
  election: { label: "Pemilihan pemimpin", options: { langsung: "Pemilu langsung", parlemen: "Dipilih parlemen", partai: "Ditunjuk partai", tiada: "Tanpa pemilu" } },
  term: { label: "Masa jabatan", options: { "5": "5 tahun", "4": "4 tahun", "6": "6 tahun", "7": "7 tahun", "0": "Tanpa batas waktu" } },
  limit: { label: "Batas periode", options: { "2": "2 periode", "1": "1 periode", "3": "3 periode", "0": "Tanpa batas" } },
  emergency: { label: "Keadaan darurat disetujui", options: { parlemen: "Parlemen", pengadilan: "Pengadilan", presiden: "Kepala pemerintahan sendiri" } },
  local: { label: "Otonomi daerah", options: { sedang: "Sedang", tinggi: "Tinggi", rendah: "Rendah" } },
  amendment: { label: "Cara amandemen", options: { duapertiga: "Dua pertiga parlemen", mayoritas: "Mayoritas parlemen", referendum: "Referendum", dekret: "Dekret" } },
} as const;

export type Field = keyof typeof FIELDS;
export type Constitution = Record<Field, string> & { rights: string[] };

export const RIGHTS: Record<string, string> = {
  pers: "Kebebasan pers", berkumpul: "Kebebasan berkumpul", agama: "Kebebasan beragama",
  milik: "Hak milik", serikat: "Hak berserikat", minoritas: "Perlindungan minoritas",
};

export interface System {
  label: string;
  executive: string;
  accountability: string;
  appointment: "kepala" | "persetujuan" | "parlemen";
  dismissal: "bebas" | "mosi" | "dewan";
  /** allowed values per field; the first is the default */
  allowed: Record<Field, string[]>;
  rights: string[];
}

const all = (f: Field) => Object.keys(FIELDS[f].options);
const democratic = ["pers", "berkumpul", "agama", "milik", "serikat", "minoritas"];
const base: Record<Field, string[]> = {
  power: ["seimbang", "kuat", "terbatas"], legislature: ["unikameral", "bikameral"], judiciary: ["mandiri", "sebagian"],
  election: ["langsung"], term: ["5", "4", "6", "7"], limit: ["2", "1", "3"], emergency: ["parlemen", "pengadilan"],
  local: ["sedang", "tinggi", "rendah"], amendment: ["duapertiga", "referendum", "mayoritas"],
};
const parliamentary: Partial<Record<Field, string[]>> = { election: ["parlemen"], limit: ["0", "2", "3"], power: ["terbatas", "seimbang"] };

function system(label: string, executive: string, accountability: string, appointment: System["appointment"],
  dismissal: System["dismissal"], change: Partial<Record<Field, string[]>> = {}, rights = democratic): System {
  return { label, executive, accountability, appointment, dismissal, allowed: { ...base, ...change }, rights };
}

export const SYSTEMS = {
  presidensial: system("Republik presidensial", "Presiden memimpin negara dan pemerintahan", "Menteri bertanggung jawab kepada presiden", "kepala", "bebas"),
  parlementer: system("Republik parlementer", "Pemerintahan bergantung pada kepercayaan parlemen", "Kabinet bertanggung jawab kepada parlemen", "persetujuan", "mosi", parliamentary),
  semi: system("Republik semi-presidensial", "Presiden berbagi kuasa dengan kabinet parlemen", "Kabinet bertanggung jawab kepada presiden dan parlemen", "persetujuan", "mosi"),
  monarkiKonstitusional: system("Monarki konstitusional", "Pemerintahan dijalankan dalam batas konstitusi kerajaan", "Kabinet bertanggung jawab kepada parlemen", "persetujuan", "mosi", parliamentary),
  monarkiAbsolut: system("Monarki absolut", "Kuasa eksekutif terpusat pada penguasa", "Menteri hanya bertanggung jawab kepada penguasa", "kepala", "bebas", {
    power: ["mutlak", "kuat"], legislature: ["tiada", "konsultatif"], judiciary: ["tunduk", "sebagian"], election: ["tiada"], term: ["0"],
    limit: ["0"], emergency: ["presiden"], local: ["rendah", "sedang"], amendment: ["dekret"] }, ["milik"]),
  federal: system("Republik federal", "Presiden memimpin; negara bagian punya kuasa sendiri", "Menteri bertanggung jawab kepada presiden", "persetujuan", "bebas",
    { legislature: ["bikameral"], local: ["tinggi"] }),
  kesatuan: system("Negara kesatuan", "Pemerintah pusat memegang kedaulatan penuh", "Menteri bertanggung jawab kepada presiden", "kepala", "bebas",
    { local: ["rendah", "sedang"] }),
  satuPartai: system("Negara satu partai", "Partai tunggal mengendalikan pemerintahan", "Menteri bertanggung jawab kepada partai", "kepala", "dewan", {
    power: ["kuat", "mutlak", "seimbang"], legislature: ["unikameral", "konsultatif"], judiciary: ["tunduk", "sebagian"], election: ["partai"],
    limit: ["0", "2"], emergency: ["presiden", "parlemen"], amendment: ["mayoritas", "duapertiga", "dekret"] }, ["agama"]),
  militer: system("Pemerintahan militer", "Dewan militer memegang kuasa", "Menteri bertanggung jawab kepada komando", "kepala", "bebas", {
    power: ["mutlak", "kuat"], legislature: ["tiada", "konsultatif"], judiciary: ["tunduk", "sebagian"], election: ["tiada"], term: ["0"],
    limit: ["0"], emergency: ["presiden"], local: ["rendah"], amendment: ["dekret"] }, []),
  khusus: system("Susunan khusus", "Ditentukan sendiri lewat konstitusi", "Mengikuti konstitusi yang Anda susun", "persetujuan", "bebas",
    Object.fromEntries((Object.keys(FIELDS) as Field[]).map((f) => [f, all(f)])) as Record<Field, string[]>),
} satisfies Record<string, System>;

export type SystemKey = keyof typeof SYSTEMS;

export function defaultConstitution(key: SystemKey): Constitution {
  const s: System = SYSTEMS[key];
  const fields = Object.fromEntries((Object.keys(FIELDS) as Field[]).map((f) => [f, s.allowed[f][0]]));
  return { ...(fields as Record<Field, string>), rights: [...s.rights] };
}

/** Returns why a constitution is impossible under a system, or null when it is valid. */
export function constitutionError(key: SystemKey, c: Constitution): string | null {
  const s: System = SYSTEMS[key];
  for (const f of Object.keys(FIELDS) as Field[]) {
    if (!s.allowed[f].includes(c[f])) return `${FIELDS[f].label} tidak sesuai dengan ${s.label}.`;
  }
  const noParliament = c.legislature === "tiada";
  if (noParliament && (c.election === "parlemen" || c.emergency === "parlemen" || c.amendment === "mayoritas" || c.amendment === "duapertiga")) {
    return "Tanpa lembaga legislatif, tidak ada yang bisa diberi wewenang parlemen.";
  }
  if (c.emergency === "pengadilan" && c.judiciary === "tunduk") return "Pengadilan yang tunduk tidak bisa mengawasi keadaan darurat.";
  if (c.power === "mutlak" && c.judiciary === "mandiri") return "Kuasa mutlak tidak bisa berdampingan dengan peradilan mandiri.";
  return null;
}
