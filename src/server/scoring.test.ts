/**
 * One Bullet - scoring tests. Author / Decider: Ju-Nine
 */

import { describe, it, expect } from "vitest";
import { betterThanPercent, decodeScore, encodeScore } from "./scoring.js";

describe("encodeScore / decodeScore", () => {
  it("packs attempts and bounces into one sortable integer", () => {
    expect(encodeScore(1, 2)).toBe(102);
    expect(encodeScore(3, 11)).toBe(311);
  });

  it("round-trips", () => {
    expect(decodeScore(encodeScore(2, 7))).toEqual({ attemptsUsed: 2, bounces: 7 });
  });

  it("orders fewer attempts above more attempts regardless of bounces", () => {
    // 1 attempt with many bounces still beats 2 attempts with one bounce.
    expect(encodeScore(1, 99)).toBeLessThan(encodeScore(2, 1));
  });

  it("breaks ties by fewer bounces", () => {
    expect(encodeScore(2, 3)).toBeLessThan(encodeScore(2, 9));
  });
});

describe("betterThanPercent", () => {
  it("returns 100 for the top player", () => {
    expect(betterThanPercent(0, 10)).toBe(100);
  });

  it("returns 0 for the last player", () => {
    expect(betterThanPercent(9, 10)).toBe(0);
  });

  it("returns a percentage of the other players beaten", () => {
    // Rank 5 of 11: 5 of the 10 others are behind, so 50%.
    expect(betterThanPercent(5, 11)).toBe(50);
  });

  it("returns 100 for a single-player board", () => {
    expect(betterThanPercent(0, 1)).toBe(100);
  });

  it("returns 0 for an unranked player", () => {
    expect(betterThanPercent(-1, 10)).toBe(0);
  });
});
