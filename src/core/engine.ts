import { achievementSystem } from "./nation/achievements";
import { constructionSystem } from "./nation/construction";
import { economySystem, societySystem } from "./nation/economy";
import { eventSystem } from "./nation/events";
import { politicsSystem } from "./politics/state";
import type { GameState, Speed } from "./types";

/** A system reacts to one passing day. Later phases register economy, construction, etc. here. */
export type System = (state: GameState) => GameState;

export const systems: System[] = [constructionSystem, economySystem, societySystem, politicsSystem, eventSystem, achievementSystem];

export const MS_PER_DAY: Record<Exclude<Speed, "paused">, number> = { normal: 1000, fast: 200 };

export function advanceDay(state: GameState, pipeline: System[] = systems): GameState {
  const next = { ...state, clock: { ...state.clock, day: state.clock.day + 1 } };
  return pipeline.reduce((s, system) => system(s), next);
}

/** Turns elapsed real time into game days; returns the unused remainder. */
export function tick(state: GameState, elapsedMs: number, pipeline: System[] = systems) {
  if (state.clock.speed === "paused") return { state, remainderMs: 0 };
  const step = MS_PER_DAY[state.clock.speed];
  let remainderMs = elapsedMs;
  while (remainderMs >= step && state.clock.speed !== "paused") {
    state = advanceDay(state, pipeline);
    remainderMs -= step;
  }
  return { state, remainderMs };
}
