export const SIZE = 56;

export const TERRAIN = ["laut", "danau", "dataran", "pertanian", "hutan", "gurun", "tundra", "perbukitan", "pegunungan"] as const;
export type Terrain = (typeof TERRAIN)[number];

export const RESOURCES = ["minyak", "gas", "batubara", "besi", "tembaga", "emas", "tanahJarang"] as const;
export type Mineral = (typeof RESOURCES)[number];

export interface Tile {
  t: Terrain;
  river: boolean;
  mineral: Mineral | null;
  /** province index, -1 for water */
  prov: number;
  /** district index inside the province, -1 for water */
  dist: number;
  pop: number;
  road: boolean;
}

export interface Site { x: number; y: number }
export interface Province extends Site { name: string; districts: (Site & { name: string })[] }

export interface Share { name: string; share: number }

export interface Economy {
  /** all money values are in billions of US$ equivalent, per year */
  gdp: number;
  gdpPerCapita: number;
  revenue: number;
  debt: number;
  sectors: { agriculture: number; industry: number; services: number };
  industrialCapacity: number;
  agriculturalProductivity: number;
  unemployment: number;
  poverty: number;
  tradePotential: number;
  infrastructure: number;
}

export interface Society {
  population: number;
  urbanization: number;
  cultures: Share[];
  languages: Share[];
  religions: Share[];
  education: Share[];
  /** share of national income per fifth of the population, poorest first */
  incomeQuintiles: number[];
  ages: Share[];
  traditions: string[];
}

export interface World {
  templateId: number;
  landform: string;
  climate: string;
  tiles: Tile[];
  provinces: Province[];
  capital: Site;
  ports: Site[];
  airport: Site;
  society: Society;
  economy: Economy;
  challenges: string[];
}
