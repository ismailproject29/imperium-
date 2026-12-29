import type { Nation } from "./nation/types";
import type { Politics } from "./politics/state";
import type { World } from "./world/types";

export const SCHEMA_VERSION = 4;

export type Speed = "paused" | "normal" | "fast";

export interface DecisionRecord {
  id: number;
  day: number;
  text: string;
}

export interface GameState {
  schemaVersion: number;
  id: string;
  seed: number;
  country: { name: string };
  world: World;
  /** null until the founding is completed */
  politics: Politics | null;
  clock: { day: number; speed: Speed };
  /** government operations; exists once politics does */
  nation: Nation | null;
  history: DecisionRecord[];
}
