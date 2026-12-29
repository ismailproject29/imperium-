import { SCHEMA_VERSION, type GameState } from "@/core/types";
import { createNation } from "@/core/nation/create";
import { groupSupport } from "@/core/politics/state";
import { generateWorld } from "@/core/world/generate";

/** migrations[n] upgrades a save from version n to n + 1. Add one whenever GameState changes. */
export type Migrations = Record<number, (old: any) => any>;
export const migrations: Migrations = {
  // v1 saves had no geography: rebuild it from their own seed.
  1: (old) => ({ ...old, world: generateWorld(old.seed) }),
  // v2 saves had no politics: the player completes the founding after loading.
  2: (old) => ({ ...old, politics: null }),
  // v3 saves had no government operations; three new social groups need a starting value.
  3: (old) => old.politics
    ? { ...old, politics: { ...old.politics, support: { ...groupSupport(old.world, old.politics.ideology, old.politics.constitution), ...old.politics.support } }, nation: createNation(old.world, old.clock.day) }
    : { ...old, nation: null },
};

export function migrate(raw: unknown, registry: Migrations = migrations, target = SCHEMA_VERSION): GameState {
  let data = raw as any;
  if (!data || typeof data !== "object" || !Number.isInteger(data.schemaVersion)) {
    throw new Error("Data simpanan rusak.");
  }
  if (data.schemaVersion > target) throw new Error("Simpanan ini dibuat oleh versi game yang lebih baru.");
  while (data.schemaVersion < target) {
    const step = registry[data.schemaVersion];
    if (!step) throw new Error(`Tidak ada migrasi dari versi ${data.schemaVersion}.`);
    data = { ...step(data), schemaVersion: data.schemaVersion + 1 };
  }
  if (typeof data.country?.name !== "string" || !Number.isInteger(data.clock?.day) || !Array.isArray(data.history) || !Array.isArray(data.world?.tiles)) {
    throw new Error("Data simpanan rusak.");
  }
  return data as GameState;
}
