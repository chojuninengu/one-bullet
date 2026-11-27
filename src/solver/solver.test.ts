/**
 * One Bullet - Solver and 30-Day Pipeline Unit Tests
 *
 * Author / Decider: Ju-Nine
 *
 * Validates the offline directional sweep solver and verifies that all
 * 30 progressive daily chambers satisfy the competition constraints.
 */

import { describe, it, expect } from "vitest";
import { analyzeChamber } from "./solver.js";
import { DAILY_CHAMBERS, LAUNCH_EPOCH, getUtcDayIndex } from "../shared/dailyChambers.js";
import { THE_ANGLE } from "../shared/chambers.js";
import type { Chamber } from "../shared/sim.js";

describe("solver: analysis", () => {
  it("detects clearing angles and calibrated difficulty on known room", () => {
    const report = analyzeChamber(THE_ANGLE, 360);
    expect(report.clearingAnglesCount).toBeGreaterThan(0);
    expect(report.clearRate).toBeGreaterThan(0.04);
    expect(report.difficulty).toBe("easy");
    expect(report.bestAim).not.toBeNull();
    expect(report.minBouncesToClear).toBeLessThanOrEqual(THE_ANGLE.maxBounces);
  });

  it("classifies an enclosed unwinnable room as impossible", () => {
    const unwinnableChamber: Chamber = {
      id: "boxed-target",
      name: "Boxed Target",
      shooter: { x: 10, y: 10 },
      walls: [
        // Outer room
        { p1: { x: 0, y: 0 }, p2: { x: 100, y: 0 } },
        { p1: { x: 100, y: 0 }, p2: { x: 100, y: 100 } },
        { p1: { x: 100, y: 100 }, p2: { x: 0, y: 100 } },
        { p1: { x: 0, y: 100 }, p2: { x: 0, y: 0 } },
        // Enclosed box surrounding the target completely
        { p1: { x: 40, y: 40 }, p2: { x: 60, y: 40 } },
        { p1: { x: 60, y: 40 }, p2: { x: 60, y: 60 } },
        { p1: { x: 60, y: 60 }, p2: { x: 40, y: 60 } },
        { p1: { x: 40, y: 60 }, p2: { x: 40, y: 40 } },
      ],
      targets: [
        { id: "trapped", center: { x: 50, y: 50 }, radius: 3 },
      ],
      maxBounces: 4,
    };

    const report = analyzeChamber(unwinnableChamber, 180);
    expect(report.clearingAnglesCount).toBe(0);
    expect(report.clearRate).toBe(0);
    expect(report.difficulty).toBe("impossible");
    expect(report.bestAim).toBeNull();
  });

  it("classifies a wide open giant target as trivial", () => {
    const trivialChamber: Chamber = {
      id: "giant-target",
      name: "Giant Target",
      shooter: { x: 50, y: 80 },
      walls: [
        { p1: { x: 0, y: 0 }, p2: { x: 100, y: 0 } },
        { p1: { x: 100, y: 0 }, p2: { x: 100, y: 100 } },
        { p1: { x: 100, y: 100 }, p2: { x: 0, y: 100 } },
        { p1: { x: 0, y: 100 }, p2: { x: 0, y: 0 } },
      ],
      targets: [
        { id: "huge", center: { x: 50, y: 30 }, radius: 25 },
      ],
      maxBounces: 3,
    };

    const report = analyzeChamber(trivialChamber, 180);
    expect(report.clearRate).toBeGreaterThan(0.12);
    expect(report.difficulty).toBe("trivial");
  });
});

describe("30-day content pipeline: verification", () => {
  it("ships exactly 30 unique daily chambers", () => {
    expect(DAILY_CHAMBERS).toHaveLength(30);

    const ids = DAILY_CHAMBERS.map((c) => c.id);
    expect(new Set(ids).size).toBe(30);

    const names = DAILY_CHAMBERS.map((c) => c.name);
    expect(new Set(names).size).toBe(30);
  });

  it("satisfies all chamber geometry and bounce constraints", () => {
    for (const [index, chamber] of DAILY_CHAMBERS.entries()) {
      // Must have at least 4 walls
      expect(chamber.walls.length, `Chamber ${index + 1} walls`).toBeGreaterThanOrEqual(4);

      // Target count between 2 and 4
      expect(chamber.targets.length, `Chamber ${index + 1} targets`).toBeGreaterThanOrEqual(2);
      expect(chamber.targets.length, `Chamber ${index + 1} targets`).toBeLessThanOrEqual(4);

      // Max bounces between 3 and 5
      expect(chamber.maxBounces, `Chamber ${index + 1} maxBounces`).toBeGreaterThanOrEqual(3);
      expect(chamber.maxBounces, `Chamber ${index + 1} maxBounces`).toBeLessThanOrEqual(5);

      // Unique target IDs in chamber
      const targetIds = chamber.targets.map((t) => t.id);
      expect(new Set(targetIds).size, `Chamber ${index + 1} target IDs`).toBe(targetIds.length);

      // Positive radii
      for (const target of chamber.targets) {
        expect(target.radius, `Chamber ${index + 1} target ${target.id} radius`).toBeGreaterThan(0);
      }
    }
  });

  it("verifies all 30 chambers are strictly solvable within difficulty bands", () => {
    for (const [index, chamber] of DAILY_CHAMBERS.entries()) {
      const report = analyzeChamber(chamber, 360);
      expect(
        report.clearingAnglesCount,
        `Day ${index + 1} (${chamber.name}) must have at least 1 clearing angle`
      ).toBeGreaterThanOrEqual(1);

      expect(
        ["easy", "medium", "hard"],
        `Day ${index + 1} (${chamber.name}) difficulty`
      ).toContain(report.difficulty);
    }
  });
});

describe("date indexing: day calculation", () => {
  it("computes the correct day index from launch epoch", () => {
    // Exact launch epoch = Day 0
    expect(getUtcDayIndex(LAUNCH_EPOCH)).toBe(0);

    // 1 day after launch epoch = Day 1
    expect(getUtcDayIndex(LAUNCH_EPOCH + 86400000)).toBe(1);

    // 29 days after launch epoch = Day 29 (Chamber 30)
    expect(getUtcDayIndex(LAUNCH_EPOCH + 29 * 86400000)).toBe(29);

    // Cycles back on day 30 (modulo 30)
    expect(getUtcDayIndex(LAUNCH_EPOCH + 30 * 86400000)).toBe(0);

    // Dates before launch epoch clamp gracefully to Day 0
    expect(getUtcDayIndex(LAUNCH_EPOCH - 86400000)).toBe(0);
  });
});
