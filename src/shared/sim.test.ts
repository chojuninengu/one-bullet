import { describe, it, expect } from "vitest";
import {
  simulateShot,
  normalizeVector,
  Chamber,
  Wall,
  Target,
} from "./sim.js";
import simSource from "./sim.ts?raw";

describe("Deterministic Ricochet Engine (sim.ts)", () => {
  it("normalizes vectors using only basic arithmetic without trig", () => {
    const v = normalizeVector({ x: 3, y: 4 });
    expect(v.x).toBeCloseTo(0.6, 6);
    expect(v.y).toBeCloseTo(0.8, 6);
    expect(v.x * v.x + v.y * v.y).toBeCloseTo(1.0, 6);

    // Zero vector
    const zero = normalizeVector({ x: 0, y: 0 });
    expect(zero).toEqual({ x: 0, y: 0 });
  });

  it("Test 1: Simple 90-degree wall reflection", () => {
    // Room with a vertical wall at x = 100 from y = -100 to y = 100
    const walls: Wall[] = [
      { p1: { x: 100, y: -100 }, p2: { x: 100, y: 100 } },
    ];
    const chamber: Chamber = {
      id: "test-single-reflection",
      shooter: { x: 0, y: 0 },
      walls,
      targets: [],
      maxBounces: 1,
    };

    // Aim 45 degrees up and right: (1, 1) normalized
    const result = simulateShot(chamber, { x: 1, y: 1 });

    // Should hit wall at x = 100, y = 100
    expect(result.bounces.length).toBe(2);
    expect(result.bounces[0]).toEqual({ x: 0, y: 0 });
    expect(result.bounces[1].x).toBeCloseTo(100, 4);
    expect(result.bounces[1].y).toBeCloseTo(100, 4);
    expect(result.bounceCount).toBe(1);
  });

  it("Test 2: Multi-bounce chamber clearing 3 targets in sequence", () => {
    // Room with vertical wall at x=60 and top wall at y=100
    const walls: Wall[] = [
      { p1: { x: 60, y: 0 }, p2: { x: 60, y: 100 } }, // Right vertical bounce wall
      { p1: { x: 0, y: 100 }, p2: { x: 100, y: 100 } }, // Top horizontal bounce wall
      { p1: { x: 0, y: 0 }, p2: { x: 0, y: 100 } }, // Left wall
      { p1: { x: 0, y: 0 }, p2: { x: 100, y: 0 } }, // Bottom wall
    ];

    // Targets placed along 3 distinct legs of the trajectory:
    // Leg 1: (10, 20) -> (60, 70) passes through (30, 40)
    // Leg 2: (60, 70) -> (30, 100) passes through (40, 90)
    // Leg 3: (30, 100) -> (0, 70) passes through (15, 85)
    const targets: Target[] = [
      { id: "t1", center: { x: 30, y: 40 }, radius: 6 },
      { id: "t2", center: { x: 40, y: 90 }, radius: 6 },
      { id: "t3", center: { x: 15, y: 85 }, radius: 6 },
    ];

    const chamber: Chamber = {
      id: "test-multibounce-cleared",
      shooter: { x: 10, y: 20 },
      walls,
      targets,
      maxBounces: 4,
    };

    // Aim 45 degrees up and right: (1, 1)
    const res = simulateShot(chamber, { x: 1, y: 1 });

    expect(res.success).toBe(true);
    expect(res.targetsHit).toEqual(["t1", "t2", "t3"]);
    // Two reflections are needed; the third until-now-reached wall is never hit
    // because the bullet stops the instant the final target is cleared.
    expect(res.bounceCount).toBe(2);
    expect(res.bounces[1].x).toBeCloseTo(60, 3);
    expect(res.bounces[1].y).toBeCloseTo(70, 3);
    expect(res.bounces[2].x).toBeCloseTo(30, 3);
    expect(res.bounces[2].y).toBeCloseTo(100, 3);
    // The bullet stops on the last target's edge, not on a wall behind it.
    const cdx = res.finalPosition.x - 15;
    const cdy = res.finalPosition.y - 85;
    expect(Math.sqrt(cdx * cdx + cdy * cdy)).toBeCloseTo(6, 3);
  });

  it("Test 3: Golden vector test verifying bit-identical output", () => {
    const boxWalls: Wall[] = [
      { p1: { x: 0, y: 0 }, p2: { x: 200, y: 0 } },
      { p1: { x: 200, y: 0 }, p2: { x: 200, y: 200 } },
      { p1: { x: 200, y: 200 }, p2: { x: 0, y: 200 } },
      { p1: { x: 0, y: 200 }, p2: { x: 0, y: 0 } },
    ];

    const goldenChamber: Chamber = {
      id: "chamber-golden-01",
      shooter: { x: 50, y: 50 },
      walls: boxWalls,
      targets: [
        { id: "alpha", center: { x: 150, y: 150 }, radius: 15 },
        { id: "beta", center: { x: 150, y: 50 }, radius: 15 },
      ],
      maxBounces: 4,
    };

    // Fixed aim vector (diagonal)
    const goldenAim = { x: 0.7071067811865475, y: 0.7071067811865475 };
    const runA = simulateShot(goldenChamber, goldenAim);
    const runB = simulateShot(goldenChamber, goldenAim);

    // Exact identity check across duplicate invocations
    expect(runA.totalDistance).toBe(runB.totalDistance);
    expect(runA.bounceCount).toBe(runB.bounceCount);
    expect(runA.targetsHit).toEqual(runB.targetsHit);
    expect(runA.bounces).toEqual(runB.bounces);

    // Verify first hit is alpha
    expect(runA.targetsHit).toContain("alpha");
    // Verify first bounce point on top wall (x=200, y=200)
    expect(runA.bounces[1].x).toBeCloseTo(200, 3);
    expect(runA.bounces[1].y).toBeCloseTo(200, 3);
  });

  it("Test 4: Edge case where bullet misses all targets and hits bounce cap", () => {
    const walls: Wall[] = [
      { p1: { x: 0, y: 0 }, p2: { x: 100, y: 0 } },
      { p1: { x: 100, y: 0 }, p2: { x: 100, y: 100 } },
      { p1: { x: 100, y: 100 }, p2: { x: 0, y: 100 } },
      { p1: { x: 0, y: 100 }, p2: { x: 0, y: 0 } },
    ];

    const targets: Target[] = [
      { id: "isolated-target", center: { x: 10, y: 10 }, radius: 2 },
    ];

    const chamber: Chamber = {
      id: "test-miss",
      shooter: { x: 50, y: 50 },
      walls,
      targets,
      maxBounces: 4,
    };

    // Aim straight right (along y=50 line), far away from target at (10, 10)
    const result = simulateShot(chamber, { x: 1, y: 0 });

    expect(result.success).toBe(false);
    expect(result.targetsHit).toEqual([]);
    expect(result.bounceCount).toBe(4); // Reached max bounces
    expect(result.bounces.length).toBe(5); // Shooter + 4 bounces
  });

  it("handles ray parallel to wall without throwing NaN or crashing", () => {
    const wall: Wall = { p1: { x: 0, y: 10 }, p2: { x: 100, y: 10 } };
    const chamber: Chamber = {
      id: "test-parallel",
      shooter: { x: 0, y: 0 },
      walls: [wall],
      targets: [],
      maxBounces: 2,
    };

    // Aim horizontally along y=0 (parallel to wall at y=10)
    const result = simulateShot(chamber, { x: 1, y: 0 });
    expect(Number.isNaN(result.totalDistance)).toBe(false);
    expect(result.bounceCount).toBe(0); // Never hits the parallel wall
  });
});

describe("Deterministic engine invariants", () => {
  it("uses only +, -, *, / and Math.sqrt in executable code", () => {
    // Strip comments so the scan inspects code, not prose.
    const code = simSource
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");

    for (const forbidden of [
      "Math.sin",
      "Math.cos",
      "Math.tan",
      "Math.atan2",
      "Math.random",
    ]) {
      expect(code).not.toContain(forbidden);
    }
    expect(code).toContain("Math.sqrt");
  });
});
