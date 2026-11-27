/**
 * One Bullet - Milestone 1 chamber contract tests.
 *
 * Author / Decider: Ju-Nine
 *
 * Verifies that the three hand-crafted chambers are well-formed, that each one
 * has a real clearing shot, and that the trajectories are bit-identical run to
 * run (the golden vectors the server will re-derive in M3).
 */

import { describe, it, expect } from "vitest";
import { simulateShot, type SimulationResult } from "./sim.js";
import { HANDCRAFTED_CHAMBERS, THE_ANGLE, DOUBLE_BANK, THE_ZIGZAG } from "./chambers.js";

/** The intended "well-aimed shot" for each chamber, used for golden output. */
const SOLUTIONS: Record<string, { x: number; y: number }> = {
  "the-angle": { x: 1, y: -1 },
  "double-bank": { x: 1, y: -1 },
  "the-zigzag": { x: 2, y: -1 },
};

describe("chambers: structure", () => {
  it("ships exactly three distinct hand-crafted chambers with valid budgets", () => {
    expect(HANDCRAFTED_CHAMBERS).toHaveLength(3);

    const ids = HANDCRAFTED_CHAMBERS.map((c) => c.id);
    expect(new Set(ids).size).toBe(3);

    for (const chamber of HANDCRAFTED_CHAMBERS) {
      expect(chamber.walls.length).toBeGreaterThanOrEqual(3);
      expect(chamber.targets.length).toBeGreaterThanOrEqual(2);
      expect(chamber.targets.length).toBeLessThanOrEqual(4);
      expect(chamber.maxBounces).toBeGreaterThanOrEqual(3);
      expect(chamber.maxBounces).toBeLessThanOrEqual(5);

      const targetIds = chamber.targets.map((t) => t.id);
      expect(new Set(targetIds).size).toBe(targetIds.length);

      for (const target of chamber.targets) {
        expect(target.radius).toBeGreaterThan(0);
      }
    }
  });

  it("names the chambers for the end card", () => {
    expect(THE_ANGLE.name).toBe("The Angle");
    expect(DOUBLE_BANK.name).toBe("Double Bank");
    expect(THE_ZIGZAG.name).toBe("The Zigzag");
  });
});

describe("chambers: solvability", () => {
  it("clears every chamber with its intended shot, in the expected order", () => {
    const expectations: Record<string, { hits: string[]; bounces: number }> = {
      "the-angle": { hits: ["a1", "a2"], bounces: 2 },
      "double-bank": { hits: ["b1", "b2", "b3"], bounces: 3 },
      "the-zigzag": { hits: ["c1", "c2", "c3"], bounces: 4 },
    };

    for (const chamber of HANDCRAFTED_CHAMBERS) {
      const result = simulateShot(chamber, SOLUTIONS[chamber.id]);
      expect(result.success).toBe(true);
      expect(result.targetsHit).toEqual(expectations[chamber.id].hits);
      expect(result.bounceCount).toBe(expectations[chamber.id].bounces);
      expect(result.bounceCount).toBeLessThanOrEqual(chamber.maxBounces);
    }
  });

  it("finds at least one clearing aim per chamber in a direction sweep", () => {
    for (const chamber of HANDCRAFTED_CHAMBERS) {
      let clearingAims = 0;
      for (let dx = -14; dx <= 14; dx++) {
        for (let dy = -14; dy <= 14; dy++) {
          if (dx === 0 && dy === 0) continue;
          const result = simulateShot(chamber, { x: dx, y: dy });
          if (result.success) clearingAims += 1;
        }
      }
      // A human-solvable chamber must have real coverage, not a single pixel angle.
      expect(clearingAims).toBeGreaterThanOrEqual(5);
    }
  });

  it("never succeeds when the shot cannot reach a target within the budget", () => {
    // Aim straight into a corner far from every target on "The Angle".
    const result = simulateShot(THE_ANGLE, { x: -1000, y: -1 });
    expect(result.success).toBe(false);
    expect(result.targetsHit.length).toBeLessThan(THE_ANGLE.targets.length);
  });
});

describe("chambers: golden vectors", () => {
  it("locks the bit-identical result for The Angle", () => {
    const expected: SimulationResult = {
      success: true,
      targetsHit: ["a1", "a2"],
      bounces: [
        { x: 30, y: 80 },
        { x: 100, y: 9.999999999999993 },
        { x: 90, y: 0 },
      ],
      totalDistance: 170.77669529663683,
      finalPosition: { x: 49.242640687119305, y: 40.757359312880695 },
      bounceCount: 2,
    };
    expect(simulateShot(THE_ANGLE, SOLUTIONS["the-angle"])).toEqual(expected);
  });

  it("locks the bit-identical result for Double Bank", () => {
    const expected: SimulationResult = {
      success: true,
      targetsHit: ["b1", "b2", "b3"],
      bounces: [
        { x: 20, y: 70 },
        { x: 90, y: 0 },
        { x: 140, y: 50.00000000000001 },
        { x: 90, y: 100 },
      ],
      totalDistance: 262.70057685088807,
      finalPosition: { x: 74.24264068711929, y: 84.24264068711929 },
      bounceCount: 3,
    };
    expect(simulateShot(DOUBLE_BANK, SOLUTIONS["double-bank"])).toEqual(expected);
  });

  it("locks the bit-identical result for The Zigzag", () => {
    const expected: SimulationResult = {
      success: true,
      targetsHit: ["c1", "c2", "c3"],
      bounces: [
        { x: 20, y: 100 },
        { x: 120.00000000000003, y: 49.99999999999999 },
        { x: 20.00000000000003, y: -7.105427357601002e-15 },
        { x: 0, y: 10.000000000000007 },
        { x: 120, y: 70 },
      ],
      totalDistance: 441.2135954999578,
      finalPosition: { x: 65.3665631459996, y: 97.3167184270002 },
      bounceCount: 4,
    };
    expect(simulateShot(THE_ZIGZAG, SOLUTIONS["the-zigzag"])).toEqual(expected);
  });
});
