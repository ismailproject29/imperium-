import type { Ministry } from "../cabinet/candidates";
import type { Indicator } from "../nation/types";
import type { Group } from "../politics/ideology";
import type { Terrain } from "../world/types";

export interface ProjectType {
  id: string; name: string; sector: string; ministry: Ministry; support: Ministry[];
  /** cost and yearly maintenance as % of GDP */
  cost: number; upkeep: number; workers: number; days: number;
  site: "kota" | "desa" | "pantai" | "sungai" | "industri" | "alam" | "nasional";
  needs: string;
  effects: Partial<Record<Indicator | "infrastructure" | "industry" | "agriculture" | "unemployment" | "trade" | "road", number>>;
  mood: Partial<Record<Group, number>>;
  displacement: number;
  keywords: string[];
}

const p = (id: string, name: string, sector: string, ministry: Ministry, support: Ministry[], cost: number, upkeep: number,
  workers: number, days: number, site: ProjectType["site"], needs: string, effects: ProjectType["effects"], mood: ProjectType["mood"],
  displacement: number, keywords: string): ProjectType =>
  ({ id, name, sector, ministry, support, cost, upkeep, workers, days, site, needs, effects, mood, displacement, keywords: keywords.split(",") });

export const CATALOG: ProjectType[] = [
  p("bandara", "Bandara internasional", "Transportasi", "transportasi", ["keuangan", "lingkungan", "dalamnegeri"], 1.8, 0.08, 9000, 720, "kota", "Lahan datar, baja, semen", { infrastructure: 5, trade: 7, tourism: 8, environment: -3 }, { pengusaha: 8, desa: -5 }, 0.6, "bandara,airport,bandar udara"),
  p("jalan", "Jalan raya nasional", "Infrastruktur", "infrastruktur", ["keuangan", "dalamnegeri"], 1.4, 0.06, 12000, 540, "desa", "Aspal, baja", { infrastructure: 7, trade: 3, road: 1, environment: -2 }, { pengusaha: 5, desa: 3, petani: -3 }, 0.5, "jalan,highway,tol,road"),
  p("kereta", "Jalur kereta api", "Transportasi", "transportasi", ["keuangan", "infrastruktur"], 2.2, 0.07, 11000, 900, "desa", "Baja", { infrastructure: 8, trade: 4, road: 1 }, { pekerja: 6, petani: -3 }, 0.5, "kereta,railway,rail"),
  p("pelabuhan", "Pelabuhan niaga", "Transportasi", "transportasi", ["keuangan", "lingkungan"], 1.3, 0.06, 7000, 600, "pantai", "Garis pantai, baja", { trade: 10, infrastructure: 4, environment: -3 }, { pengusaha: 8 }, 0.4, "pelabuhan,port,seaport"),
  p("sekolah", "Program sekolah nasional", "Pendidikan", "pendidikan", ["keuangan"], 0.9, 0.12, 8000, 360, "desa", "Guru dan gedung", { education: 6 }, { mahasiswa: 4, desa: 5, asn: 3 }, 0, "sekolah,school,pendidikan,education,literasi"),
  p("universitas", "Universitas negeri", "Pendidikan", "pendidikan", ["keuangan", "teknologi"], 0.8, 0.1, 3000, 540, "kota", "Dosen dan gedung", { education: 4, tech: 5 }, { mahasiswa: 10 }, 0.1, "universitas,kampus,university,pendidikan,education"),
  p("vokasi", "Program pelatihan kerja", "Pendidikan", "pendidikan", ["keuangan", "industri"], 0.5, 0.1, 2000, 270, "nasional", "Instruktur", { unemployment: -1.5, education: 2 }, { pekerja: 8, mahasiswa: 3 }, 0, "pelatihan,vokasi,training,pengangguran,unemployment,lapangan kerja,jobs"),
  p("rs", "Rumah sakit rujukan", "Kesehatan", "kesehatan", ["keuangan"], 0.8, 0.15, 3500, 480, "kota", "Tenaga medis", { health: 6 }, { kota: 6, asn: 3 }, 0.1, "rumah sakit,hospital,kesehatan,health"),
  p("puskesmas", "Jaringan klinik desa", "Kesehatan", "kesehatan", ["keuangan"], 0.5, 0.1, 3000, 300, "desa", "Tenaga medis", { health: 5 }, { desa: 8, petani: 3 }, 0, "puskesmas,klinik,clinic,kesehatan,health"),
  p("rusun", "Perumahan rakyat", "Perumahan", "infrastruktur", ["keuangan", "dalamnegeri"], 1.0, 0.03, 10000, 420, "kota", "Semen, lahan", { housing: 10, unemployment: -0.5 }, { pekerja: 9, kota: 5 }, 0.3, "perumahan,rumah susun,housing,hunian"),
  p("irigasi", "Bendungan dan irigasi", "Pertanian", "pertanian", ["keuangan", "lingkungan", "dalamnegeri"], 1.1, 0.05, 7000, 600, "sungai", "Sungai, semen", { agriculture: 10, energy: 2, environment: -2 }, { petani: 12, desa: -3 }, 0.6, "irigasi,bendungan,irrigation,dam,pertanian,agriculture"),
  p("tani", "Program pembangunan pertanian", "Pertanian", "pertanian", ["keuangan"], 0.6, 0.12, 5000, 300, "nasional", "Benih, pupuk", { agriculture: 8, unemployment: -0.4 }, { petani: 12, desa: 5 }, 0, "program pertanian,agricultural,pertanian,agriculture,pangan,petani"),
  p("industri", "Kawasan industri", "Industri", "industri", ["keuangan", "infrastruktur", "lingkungan", "dalamnegeri"], 1.6, 0.05, 25000, 600, "industri", "Listrik, jalan, lahan", { industry: 10, unemployment: -2, environment: -8, energy: -4, trade: 3 }, { pekerja: 8, pengusaha: 10, petani: -8, desa: -5 }, 0.8, "industri,industrial,industrialisasi,industrialization,pabrik,kawasan"),
  p("pltu", "Pembangkit batu bara/gas", "Energi", "energi", ["keuangan", "lingkungan"], 1.2, 0.08, 5000, 540, "industri", "Batu bara atau gas", { energy: 14, environment: -8 }, { pengusaha: 5, mahasiswa: -5, desa: -4 }, 0.5, "pltu,pembangkit,listrik,power,energi,batu bara"),
  p("surya", "Energi surya dan angin", "Energi", "energi", ["keuangan", "lingkungan"], 1.4, 0.04, 4000, 420, "desa", "Lahan, tanah jarang", { energy: 9, environment: 4 }, { mahasiswa: 6 }, 0.2, "surya,solar,angin,wind,terbarukan,renewable,energi hijau,energi"),
  p("teknopark", "Taman teknologi", "Teknologi", "teknologi", ["keuangan", "pendidikan"], 0.7, 0.07, 2500, 450, "kota", "Listrik, peneliti", { tech: 10, industry: 2 }, { mahasiswa: 6, pengusaha: 5 }, 0.1, "teknologi,technology,digital,riset,internet"),
  p("pangkalan", "Pangkalan pertahanan", "Pertahanan", "pertahanan", ["keuangan", "luarnegeri"], 1.1, 0.12, 4000, 480, "desa", "Baja", { defense: 10 }, { militer: 12, desa: -3 }, 0.4, "pangkalan,militer,military,pertahanan,defense,base"),
  p("hutan", "Reboisasi dan konservasi", "Lingkungan", "lingkungan", ["keuangan", "dalamnegeri"], 0.4, 0.05, 6000, 360, "alam", "Bibit", { environment: 10, tourism: 3 }, { mahasiswa: 7, pengusaha: -3 }, 0.1, "reboisasi,hutan,forest,lingkungan,environment,konservasi"),
  p("wisata", "Destinasi wisata unggulan", "Pariwisata", "pariwisata", ["keuangan", "lingkungan"], 0.6, 0.05, 6000, 390, "alam", "Akses jalan", { tourism: 14, unemployment: -0.6, environment: -2 }, { pengusaha: 6, desa: 4 }, 0.2, "wisata,pariwisata,tourism,resort"),
];
export const projectType = (id: string) => CATALOG.find((c) => c.id === id)!;

export const TERRAIN_OK: Record<Exclude<ProjectType["site"], "nasional">, Terrain[]> = {
  kota: ["dataran", "pertanian", "gurun"], desa: ["dataran", "pertanian", "gurun", "perbukitan", "hutan", "tundra"],
  pantai: ["dataran", "pertanian", "gurun", "hutan", "perbukitan", "tundra"], sungai: ["dataran", "pertanian", "hutan", "perbukitan", "gurun", "tundra"],
  industri: ["dataran", "gurun", "pertanian"], alam: ["hutan", "perbukitan", "pegunungan", "gurun"],
};
