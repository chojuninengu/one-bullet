/**
 * One Bullet - streak rule tests. Author / Decider: Ju-Nine
 */

import { describe, it, expect } from "vitest";
import { computeStreak, EMPTY_STREAK } from "./streak.js";

describe("computeStreak", () => {
  it("starts a new streak at one on the first ever clear", () => {
    expect(computeStreak(EMPTY_STREAK, 0)).toEqual({ lastDay: 0, streak: 1, best: 1 });
  });

  it("grows by one when the next consecutive day is cleared", () => {
    const prev = { lastDay: 0, streak: 1, best: 1 };
    expect(computeStreak(prev, 1)).toEqual({ lastDay: 1, streak: 2, best: 2 });
  });

  it("is idempotent when the same day is re-cleared", () => {
    const prev = { lastDay: 4, streak: 3, best: 5 };
    const next = computeStreak(prev, 4);
    expect(next).toEqual(prev);
    expect(next).not.toBe(prev); // returns a copy, never the same object
  });

  it("resets to one after a missed day", () => {
    const prev = { lastDay: 4, streak: 3, best: 5 };
    expect(computeStreak(prev, 6)).toEqual({ lastDay: 6, streak: 1, best: 5 });
  });

  it("remembers the best streak across resets", () => {
    const prev = { lastDay: 4, streak: 7, best: 7 };
    expect(computeStreak(prev, 20)).toEqual({ lastDay: 20, streak: 1, best: 7 });
  });
});
