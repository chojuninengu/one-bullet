/**
 * One Bullet - shot validator tests. Author / Decider: Ju-Nine
 */

import { describe, it, expect } from "vitest";
import { DAILY_CHAMBERS, LAUNCH_EPOCH } from "../shared/dailyChambers.js";
import { simulateShot } from "../shared/sim.js";
import { validateShot } from "./shotValidator.js";
import { findClearingAim } from "./testing/findClear.js";
import type { SubmitShotRequest } from "../shared/api.js";

const TODAY = LAUNCH_EPOCH; // day index 0
const TOMORROW = LAUNCH_EPOCH + 86_400_000; // day index 1
const DAY0 = DAILY_CHAMBERS[0];

function base(overrides: Partial<SubmitShotRequest> = {}): SubmitShotRequest {
  return {
    chamberId: DAY0.id,
    dayIndex: 0,
    aim: findClearingAim(DAY0),
    attemptsUsed: 1,
    ...overrides,
  };
}

describe("validateShot", () => {
  it("accepts a genuine clearing shot for today", () => {
    const aim = findClearingAim(DAY0);
    const result = validateShot(base({ aim }), TODAY);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.chamberId).toBe(DAY0.id);
      expect(result.dayIndex).toBe(0);
      expect(result.bounces).toBe(simulateShot(DAY0, aim).bounceCount);
      expect(result.targetsHit.length).toBe(DAY0.targets.length);
    }
  });

  it("rejects a forged aim that does not clear the room", () => {
    const forged = { x: 0, y: 1 };
    expect(simulateShot(DAY0, forged).success).toBe(false); // precondition

    const result = validateShot(base({ aim: forged }), TODAY);
    expect(result).toEqual({ ok: false, reason: "did-not-clear" });
  });

  it("rejects a shot for a chamber that is not today's", () => {
    const result = validateShot(base(), TOMORROW);
    expect(result).toEqual({ ok: false, reason: "wrong-day" });
  });

  it("rejects a mismatched chamber id", () => {
    const result = validateShot(base({ chamberId: "not-a-chamber" }), TODAY);
    expect(result).toEqual({ ok: false, reason: "unknown-chamber" });
  });

  it("rejects an out-of-range day index", () => {
    const result = validateShot(base({ dayIndex: 999 }), TODAY);
    expect(result).toEqual({ ok: false, reason: "wrong-day" });
  });

  it("rejects a zero aim vector", () => {
    const result = validateShot(base({ aim: { x: 0, y: 0 } }), TODAY);
    expect(result).toEqual({ ok: false, reason: "malformed-aim" });
  });

  it("rejects a non-finite aim vector", () => {
    const result = validateShot(base({ aim: { x: Number.NaN, y: 1 } }), TODAY);
    expect(result).toEqual({ ok: false, reason: "malformed-aim" });
  });

  it("rejects impossible attempt counts", () => {
    expect(validateShot(base({ attemptsUsed: 0 }), TODAY)).toEqual({
      ok: false,
      reason: "invalid-attempts",
    });
    expect(validateShot(base({ attemptsUsed: 4 }), TODAY)).toEqual({
      ok: false,
      reason: "invalid-attempts",
    });
    expect(validateShot(base({ attemptsUsed: 1.5 }), TODAY)).toEqual({
      ok: false,
      reason: "invalid-attempts",
    });
  });
});
