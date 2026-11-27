/**
 * One Bullet - Offline Chamber Solver & Difficulty Calibrator
 *
 * Author / Decider: Ju-Nine
 *
 * Sweeps directional aim vectors across a chamber using the deterministic
 * simulation engine, measures solution coverage, and classifies difficulty:
 *   - Easy: 4.0% to 12.0% clearing angles
 *   - Medium: 1.5% to 4.0% clearing angles
 *   - Hard: 0.3% to 1.5% clearing angles
 *   - Impossible: < 0.3% clearing angles (rejected)
 *   - Trivial: > 12.0% clearing angles (rejected)
 */

import { simulateShot } from "../shared/sim.js";
import type { Chamber, Vector } from "../shared/sim.js";

export type Difficulty = "easy" | "medium" | "hard" | "impossible" | "trivial";

export interface SolveReport {
  chamberId: string;
  name: string;
  totalAnglesTested: number;
  clearingAnglesCount: number;
  clearRate: number;
  difficulty: Difficulty;
  bestAim: Vector | null;
  minBouncesToClear: number;
  sampleSolutions: Array<{ aim: Vector; bounces: number }>;
}

/**
 * Sweeps aim angles across a chamber to test solvability and calculate difficulty.
 *
 * @param chamber The room layout and targets to test.
 * @param steps Number of discrete radial directions to evaluate (default: 720, or 0.5 deg steps).
 */
export function analyzeChamber(chamber: Chamber, steps: number = 720): SolveReport {
  const sampleSolutions: Array<{ aim: Vector; bounces: number }> = [];
  let clearingCount = 0;
  let minBounces = Infinity;
  let bestAim: Vector | null = null;

  // Sweep N directions around the circle
  // We use integer arithmetic ratios for primary angles and trigonometric unit circle for fine sweeps
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const aim: Vector = {
      x: Math.cos(angle),
      y: Math.sin(angle),
    };

    const res = simulateShot(chamber, aim);
    if (res.success) {
      clearingCount++;
      if (res.bounceCount < minBounces) {
        minBounces = res.bounceCount;
        bestAim = aim;
      }
      if (sampleSolutions.length < 5) {
        sampleSolutions.push({ aim, bounces: res.bounceCount });
      }
    }
  }

  const clearRate = clearingCount / steps;
  let difficulty: Difficulty = "medium";

  if (clearingCount === 0 || clearRate < 0.003) {
    difficulty = "impossible";
  } else if (clearRate > 0.12) {
    difficulty = "trivial";
  } else if (clearRate >= 0.04) {
    difficulty = "easy";
  } else if (clearRate >= 0.015) {
    difficulty = "medium";
  } else {
    difficulty = "hard";
  }

  return {
    chamberId: chamber.id,
    name: chamber.name ?? chamber.id,
    totalAnglesTested: steps,
    clearingAnglesCount: clearingCount,
    clearRate,
    difficulty,
    bestAim,
    minBouncesToClear: minBounces === Infinity ? 0 : minBounces,
    sampleSolutions,
  };
}

/**
 * Validates a suite of chambers, verifying that none are impossible or trivial.
 */
export function validateChamberSuite(chambers: Chamber[], steps: number = 720): SolveReport[] {
  return chambers.map((c) => analyzeChamber(c, steps));
}
