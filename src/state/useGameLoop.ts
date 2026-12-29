import { useEffect } from "react";
import { tick } from "@/core/engine";
import { getGame, setGame } from "./store";

const FRAME_MS = 100;

/** The single game clock. Time stands still while the tab is hidden. */
export function useGameLoop() {
  useEffect(() => {
    let last = performance.now();
    let carry = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(now - last, 500); // never skip ahead after a stall
      last = now;
      const game = getGame();
      if (!game || game.clock.speed === "paused" || document.hidden) {
        carry = 0;
        return;
      }
      const result = tick(game, carry + elapsed);
      carry = result.remainderMs;
      setGame(result.state);
    }, FRAME_MS);
    return () => window.clearInterval(timer);
  }, []);
}
