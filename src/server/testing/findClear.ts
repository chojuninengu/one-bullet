/**
 * One Bullet - test helper that finds a clearing shot for a chamber.
 * Author / Decider: Ju-Nine
 *
 * Sweeps integer direction vectors so tests never hardcode a solution and stay
 * valid if chamber geometry is re-tuned.
 */

import { simulateShot } from "../../shared/sim.js";
import type { Chamber, Vector } from "../../shared/sim.js";

export function findClearingAim(chamber: Chamber, range: number = 40): Vector {
  for (let dx = -range; dx <= range; dx++) {
    for (let dy = -range; dy <= range; dy++) {
      if (dx === 0 && dy === 0) continue;
      if (simulateShot(chamber, { x: dx, y: dy }).success) {
        return { x: dx, y: dy };
      }
    }
  }
  throw new Error(`no clearing aim found for chamber ${chamber.id}`);
}
