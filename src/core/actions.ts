import { record } from "./history";
import { generateWorld } from "./world/generate";
import { SCHEMA_VERSION, type GameState, type Speed } from "./types";

export const NAME_MAX = 40;

export function cleanName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, NAME_MAX);
}

export function newGame(countryName: string, seed: number): GameState {
  const name = cleanName(countryName);
  if (!name) throw new Error("Nama negara wajib diisi.");
  const base: GameState = {
    schemaVersion: SCHEMA_VERSION,
    id: `game-${seed.toString(36)}-${Date.now().toString(36)}`,
    seed,
    country: { name },
    world: generateWorld(seed),
    clock: { day: 0, speed: "paused" },
    politics: null,
    nation: null,
    history: [],
  };
  return record(base, `Anda dilantik sebagai Presiden ${name}.`);
}

export const setSpeed = (state: GameState, speed: Speed): GameState => ({
  ...state,
  clock: { ...state.clock, speed },
});

export function renameCountry(state: GameState, raw: string): GameState {
  const name = cleanName(raw);
  if (!name || name === state.country.name) return state;
  return record({ ...state, country: { name } }, `Nama negara diubah dari ${state.country.name} menjadi ${name}.`);
}
