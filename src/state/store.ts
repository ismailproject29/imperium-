import { useSyncExternalStore } from "react";
import type { GameState } from "@/core/types";

let game: GameState | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const getGame = () => game;

export function setGame(next: GameState | null) {
  if (next === game) return;
  game = next;
  listeners.forEach((fn) => fn());
}

export function updateGame(fn: (g: GameState) => GameState) {
  if (game) setGame(fn(game));
}

export const useGame = () => useSyncExternalStore(subscribe, getGame, () => null);
