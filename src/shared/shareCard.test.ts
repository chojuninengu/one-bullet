/**
 * One Bullet - share card tests. Author / Decider: Ju-Nine
 */

import { describe, it, expect } from "vitest";
import { buildShareCard } from "./shareCard.js";

describe("buildShareCard", () => {
  it("renders the exact spoiler-tagged card", () => {
    const card = buildShareCard({
      day: 7,
      attemptsUsed: 2,
      maxAttempts: 3,
      bounces: 4,
      streakDays: 3,
    });

    expect(card).toBe(
      [
        "One Bullet: Day 07",
        "Result: 2/3 attempts (4 bounces)",
        "Streak: 3 days 🔥",
        ">!🎯💥⬛⬜🎯!<",
      ].join("\n")
    );
  });

  it("zero-pads single digit day numbers", () => {
    const card = buildShareCard({
      day: 1,
      attemptsUsed: 1,
      maxAttempts: 3,
      bounces: 2,
      streakDays: 1,
    });
    expect(card.startsWith("One Bullet: Day 01\n")).toBe(true);
  });

  it("keeps the ricochet glyphs behind a Reddit spoiler tag", () => {
    const card = buildShareCard({
      day: 30,
      attemptsUsed: 3,
      maxAttempts: 3,
      bounces: 11,
      streakDays: 12,
    });
    const lines = card.split("\n");
    const trajectory = lines[lines.length - 1];
    expect(trajectory).toBe(">!🎯💥⬛⬜🎯!<");
    expect(trajectory.startsWith(">!")).toBe(true);
    expect(trajectory.endsWith("!<")).toBe(true);
  });
});
