export type Group = "pekerja" | "petani" | "pengusaha" | "mahasiswa" | "asn" | "religius" | "oposisi" | "militer" | "kota" | "desa" | "tokoh";
export const GROUPS: Record<Group, string> = {
  pekerja: "Pekerja", petani: "Petani", pengusaha: "Pengusaha", mahasiswa: "Mahasiswa",
  asn: "Pegawai negeri", religius: "Komunitas keagamaan", oposisi: "Oposisi politik", militer: "Militer",
  kota: "Warga kota", desa: "Warga desa", tokoh: "Tokoh berpengaruh",
};

export interface Option { label: string; policy: string; effects: Partial<Record<Group, number>> }

export const AXES = {
  economy: { label: "Sistem ekonomi", options: {
    campuran: { label: "Ekonomi campuran", policy: "Pasar dengan peran negara seperlunya", effects: { pengusaha: 3, pekerja: 3 } },
    liberal: { label: "Liberal", policy: "Pasar terbuka, investasi swasta", effects: { pengusaha: 14, pekerja: -6, mahasiswa: 4 } },
    libertarian: { label: "Libertarian", policy: "Pajak rendah, negara minimal", effects: { pengusaha: 16, pekerja: -10, asn: -12, petani: -5 } },
    sosdem: { label: "Sosial demokrasi", policy: "Pasar dengan jaminan sosial kuat", effects: { pekerja: 10, mahasiswa: 6, asn: 6, pengusaha: -4 } },
    sosialis: { label: "Sosialis", policy: "Kepemilikan publik atas sektor strategis", effects: { pekerja: 14, petani: 8, pengusaha: -14 } },
    komunis: { label: "Komunis", policy: "Perencanaan terpusat, milik bersama", effects: { pekerja: 14, petani: 2, pengusaha: -28, religius: -12 } },
  } },
  politics: { label: "Orientasi politik", options: {
    demokratis: { label: "Demokratis", policy: "Partisipasi dan pemilu kompetitif", effects: { mahasiswa: 10, oposisi: 12, militer: -2 } },
    nasionalis: { label: "Nasionalis", policy: "Persatuan dan kedaulatan nasional", effects: { militer: 10, petani: 4, oposisi: -4 } },
    teknokratis: { label: "Teknokratis", policy: "Keputusan berbasis keahlian", effects: { asn: 10, pengusaha: 4, petani: -4 } },
    revolusioner: { label: "Revolusioner", policy: "Perombakan cepat tatanan lama", effects: { pekerja: 6, mahasiswa: 6, pengusaha: -10, militer: -6, asn: -6 } },
    otoritarian: { label: "Otoritarian", policy: "Stabilitas di atas kebebasan", effects: { militer: 10, mahasiswa: -16, oposisi: -22 } },
  } },
  social: { label: "Kebijakan sosial", options: {
    moderat: { label: "Moderat", policy: "Menjaga keseimbangan nilai", effects: { asn: 3, pengusaha: 2 } },
    konservatif: { label: "Konservatif", policy: "Menjaga tradisi dan keluarga", effects: { religius: 12, petani: 8, mahasiswa: -8 } },
    progresif: { label: "Progresif", policy: "Perluasan hak dan kesetaraan", effects: { mahasiswa: 14, religius: -10, petani: -3 } },
    religius: { label: "Religius", policy: "Nilai agama sebagai pedoman publik", effects: { religius: 20, mahasiswa: -8, oposisi: -6 } },
    hijau: { label: "Lingkungan", policy: "Keberlanjutan sebagai prioritas", effects: { mahasiswa: 10, petani: 5, pengusaha: -8, pekerja: -3 } },
  } },
  foreign: { label: "Politik luar negeri", options: {
    nonblok: { label: "Non-blok", policy: "Bebas aktif tanpa pakta militer", effects: { petani: 2, militer: 2, oposisi: 2 } },
    internasionalis: { label: "Internasionalis", policy: "Perdagangan dan lembaga global", effects: { pengusaha: 8, mahasiswa: 5, petani: -6 } },
    proteksionis: { label: "Proteksionis", policy: "Mendahulukan produksi dalam negeri", effects: { petani: 8, pekerja: 6, pengusaha: -5 } },
    aliansi: { label: "Aliansi pertahanan", policy: "Keamanan bersama sekutu", effects: { militer: 10, mahasiswa: -4 } },
  } },
} satisfies Record<string, { label: string; options: Record<string, Option> }>;

export type Axis = keyof typeof AXES;
export type Ideology = Record<Axis, string>;
export const DEFAULT_IDEOLOGY: Ideology = { economy: "campuran", politics: "demokratis", social: "moderat", foreign: "nonblok" };

export const optionOf = (axis: Axis, key: string): Option => (AXES[axis].options as Record<string, Option>)[key];
