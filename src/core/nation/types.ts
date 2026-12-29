import type { Ministry } from "../cabinet/candidates";
import type { Group } from "../politics/ideology";

export const SPENDING = { pendidikan: "Pendidikan", kesehatan: "Kesehatan", infrastruktur: "Infrastruktur", pertahanan: "Pertahanan", sosial: "Bantuan sosial", administrasi: "Administrasi" } as const;
export type Spend = keyof typeof SPENDING;

export const INDICATORS = { education: "Pendidikan", health: "Kesehatan", environment: "Lingkungan", energy: "Pasokan energi", defense: "Pertahanan", tech: "Teknologi", tourism: "Pariwisata", housing: "Perumahan" } as const;
export type Indicator = keyof typeof INDICATORS;

export interface Advice { ministry: Ministry; minister: string; stance: "setuju" | "catatan" | "menolak"; text: string }
export interface SiteOption { tile: number; reason: string }

export interface Proposal {
  id: number; day: number; projectId: string; command: string;
  sites: SiteOption[]; site: number; scale: number;
  advice: Advice[]; consulted: boolean;
}

export interface Project {
  id: number; projectId: string; tile: number | null; scale: number;
  progress: number; duration: number; cost: number; started: number; done: boolean; stalled: boolean;
}

export interface Choice {
  id: string; label: string;
  /** cost as % of GDP */
  cost?: number;
  legitimacy?: number; military?: number; legislature?: number; shock?: number; violation?: boolean;
  mood?: Partial<Record<Group, number>>;
  indicators?: Partial<Record<Indicator, number>>;
}
export interface GameEvent {
  id: number; day: number; type: string; title: string; text: string;
  choices: Choice[]; critical: boolean; resolved: string | null;
  data?: number;
}

export interface Point { day: number; gdp: number; inflation: number; unemployment: number; poverty: number; debt: number; approval: number; population: number }

export interface Nation {
  cabinet: Partial<Record<Ministry, number>>;
  relation: Record<number, number>;
  notes: Record<number, string[]>;
  barred: number[];
  budget: { tax: number; spend: Record<Spend, number> };
  baseSpend: Record<Spend, number>;
  indicators: Record<Indicator, number>;
  inflation: number; growth: number; tradeBalance: number; shock: number;
  projects: Project[];
  proposals: Proposal[];
  events: GameEvent[];
  mood: Record<Group, number>;
  series: Point[];
  achievements: { id: string; day: number }[];
  baseline: { gdp: number; education: number; health: number; environment: number; poverty: number };
  violations: number; regime: number; termStart: number; terms: number; calmSince: number; coupWarned: number | null;
  nextId: number;
}
