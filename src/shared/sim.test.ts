/**
 * One Bullet - deterministic simulation test suite (Milestone 0).
 *
 * Author / Decider: Ju-Nine
 *
 * These tests lock the physics contract that both the client and the server
 * rely on. The golden-vector test in particular asserts bit-identical output,
 * which is what lets the server re-simulate a shot and reject forged results.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { simulate, type Room, type SimResult } from "./sim";

/** Build an axis-aligned rectangular room. Walls are returned without targets. */
function rectRoom(x0: number, y0: number, x1: number, y1: number): Omit<Room, "targets" | "shooter"> {
  return {
    walls: [
      { a: { x: x0, y: y0 }, b: { x: x1, y: y0 } }, // bottom
      { a: { x: x1, y: y0 }, b: { x: x1, y: y1 } }, // right
      { a: { x: x1, y: y1 }, b: { x: x0, y: y1 } }, // top
      { a: { x: x0, y: y1 }, b: { x: x0, y: y0 } }, // left
    ],
  };
}

/**
 * Test 1 chamber: a 100x100 square. The shot leaves the shooter at (30, 50)
 * heading 45 degrees up-and-right, so it meets the flat top wall at (80, 100)
 * and leaves at 90 degrees to its arrival. A single target sits on the outgoing
 * leg at (90, 90).
 */
const oneBounceRoom: Room = {
  ...rectRoom(0, 0, 100, 100),
  shooter: { x: 30, y: 50 },
  targets: [{ x: 90, y: 90, r: 5 }],
};

/**
 * Test 2 / golden chamber: a 120x80 room with three targets laid on successive
 * legs of a recurring (2, 1) path. Clearing all three takes four reflections.
 */
const threeTargetRoom: Room = {
  ...rectRoom(0, 0, 120, 80),
  shooter: { x: 30, y: 40 },
  targets: [
    { x: 70, y: 60, r: 6 }, // hit on the first leg
    { x: 60, y: 45, r: 6 }, // hit after two bounces
    { x: 80, y: 25, r: 6 }, // hit after four bounces
  ],
};

/**
 * Test 4 chamber: the shooter fires straight up from the center. The bullet
 * bounces vertically along x = 50 and never comes near the corner target.
 */
const missRoom: Room = {
  ...rectRoom(0, 0, 100, 100),
  shooter: { x: 50, y: 50 },
  targets: [{ x: 10, y: 10, r: 5 }],
};

const round = (value: number): number => Math.round(value * 1e9) / 1e9;

describe("simulate: reflection", () => {
  it("Test 1: reflects a 45-degree shot to a 90-degree departure off a flat wall", () => {
    const result = simulate(oneBounceRoom, { x: 1, y: 1 }, { maxBounces: 12 });

    expect(result.bounces).toHaveLength(1);
    expect(result.bouncesUsed).toBe(1);
    expect(result.targetsHit).toEqual([0]);
    expect(result.win).toBe(true);

    expect(result.bounces[0].x).toBeCloseTo(80, 6);
    expect(result.bounces[0].y).toBeCloseTo(100, 6);
  });
});

describe("simulate: multi-bounce chambers", () => {
  it("Test 2: clears three targets in sequence across four reflections", () => {
    const result = simulate(threeTargetRoom, { x: 2, y: 1 }, { maxBounces: 12 });

    expect(result.win).toBe(true);
    expect(result.targetsHit).toEqual([0, 1, 2]);
    expect(result.bouncesUsed).toBe(4);
    expect(result.bounces).toHaveLength(4);

    // The four wall contacts, in order.
    expect(result.bounces[0].x).toBeCloseTo(110, 6);
    expect(result.bounces[0].y).toBeCloseTo(80, 6);
    expect(result.bounces[1].x).toBeCloseTo(120, 6);
    expect(result.bounces[1].y).toBeCloseTo(75, 6);
    expect(result.bounces[2].x).toBeCloseTo(0, 6);
    expect(result.bounces[2].y).toBeCloseTo(15, 6);
    expect(result.bounces[3].x).toBeCloseTo(30, 6);
    expect(result.bounces[3].y).toBeCloseTo(0, 6);
  });
});

describe("simulate: golden vector", () => {
  it("Test 3: produces bit-identical output for the locked multi-bounce shot", () => {
    // This object is the contract. It must match exactly, not approximately:
    // the server re-runs this same function to validate client shots.
    const expected: SimResult = {
      bounces: [
        { x: 110, y: 80 },
        { x: 120, y: 75 },
        { x: 1.4210854715202004e-14, y: 15.000000000000007 },
        { x: 30.000000000000032, y: -1.7763568394002505e-15 },
      ],
      targetsHit: [0, 1, 2],
      distance: 318.22985673746956,
      bouncesUsed: 4,
      win: true,
    };

    expect(simulate(threeTargetRoom, { x: 2, y: 1 }, { maxBounces: 12 })).toEqual(expected);
  });

  it("Test 3b: produces bit-identical output for the single-bounce shot", () => {
    const first = simulate(oneBounceRoom, { x: 1, y: 1 }, { maxBounces: 12 });
    const second = simulate(oneBounceRoom, { x: 1, y: 1 }, { maxBounces: 12 });

    expect(first).toEqual(second);
    expect(first.bounces).toEqual([{ x: 80, y: 100 }]);
    expect(first.distance).toBeCloseTo(79.85281374238572, 9);
  });
});

describe("simulate: limits and misses", () => {
  it("Test 4a: misses every target and reports a loss at the bounce limit", () => {
    const result = simulate(missRoom, { x: 0, y: 1 }, { maxBounces: 3 });

    expect(result.targetsHit).toEqual([]);
    expect(result.win).toBe(false);
    expect(result.bouncesUsed).toBe(3);
    expect(result.bounces).toHaveLength(3);
    expect(result.distance).toBeCloseTo(350, 9);

    // Straight vertical travel: every contact keeps x = 50.
    for (const b of result.bounces) {
      expect(b.x).toBeCloseTo(50, 9);
    }
  });

  it("Test 4b: cannot clear the room when the bounce budget is too small", () => {
    const result = simulate(threeTargetRoom, { x: 2, y: 1 }, { maxBounces: 1 });

    expect(result.win).toBe(false);
    expect(result.bouncesUsed).toBe(1);
    // Only the first target is reachable within one reflection.
    expect(result.targetsHit).toEqual([0]);
  });
});

describe("simulate: determinism and invariants", () => {
  it("scales an unnormalized aim to the same result as the normalized vector", () => {
    const normalized = { x: 0.8944271909999159, y: 0.4472135954999579 }; // (2, 1) / sqrt(5)
    const fromUnit = simulate(threeTargetRoom, normalized, { maxBounces: 12 });
    const fromScaled = simulate(threeTargetRoom, { x: 20, y: 10 }, { maxBounces: 12 });

    expect(round(fromScaled.distance)).toBeCloseTo(round(fromUnit.distance), 6);
    expect(fromScaled.targetsHit).toEqual(fromUnit.targetsHit);
    expect(fromScaled.bouncesUsed).toBe(fromUnit.bouncesUsed);
  });

  it("uses only +, -, *, / and Math.sqrt in the simulation source", () => {
    // Strip comments so the scan inspects executable code, not prose.
    const source = readFileSync(new URL("./sim.ts", import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");

    for (const forbidden of ["Math.sin", "Math.cos", "Math.tan", "Math.atan2", "Math.random"]) {
      expect(source).not.toContain(forbidden);
    }
    expect(source).toContain("Math.sqrt");
  });

  it("rejects a zero-length aim vector", () => {
    expect(() => simulate(oneBounceRoom, { x: 0, y: 0 })).toThrow(/non-zero/);
  });
});
