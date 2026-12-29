import type { GameState } from "./types";

export function record(state: GameState, text: string): GameState {
  const id = (state.history.at(-1)?.id ?? 0) + 1;
  return { ...state, history: [...state.history, { id, day: state.clock.day, text }].slice(-500) };
}
