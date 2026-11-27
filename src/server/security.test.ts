/**
 * One Bullet - server security and adversarial test suite (Milestone 4).
 *
 * Author / Decider: Ju-Nine
 *
 * The client is untrusted, so these tests try to break the submit endpoint the
 * way an attacker would: garbage vectors, wrong days, fabricated wins, scores
 * that only "clear" with more bounces than the room allows, and hostile user
 * ids. Everything must be rejected or stored inertly, never accepted or thrown.
 */

import { describe, it, expect } from "vitest";
import { DAILY_CHAMBERS, LAUNCH_EPOCH } from "../shared/dailyChambers.js";
import { simulateShot } from "../shared/sim.js";
import { DAYS_PER_ROTATION } from "../shared/rules.js";
import type { SubmitShotRequest } from "../shared/api.js";
import { submitShot } from "./submitShot.js";
import { validateShot } from "./shotValidator.js";
import { deleteUserData, handlePostDelete } from "./privacy.js";
import { recordDailyScore, getStanding, getTopScores } from "./leaderboard.js";
import { updateStreak } from "./streak.js";
import { leaderboardKey, dailyResultKey, streakKey } from "./redisPort.js";
import { createFakeRedis } from "./testing/fakeRedis.js";
import { findClearingAim } from "./testing/findClear.js";

const TODAY = LAUNCH_EPOCH; // day index 0
const DAY0 = DAILY_CHAMBERS[0];
const VALID_AIM = findClearingAim(DAY0);

function base(overrides: Partial<SubmitShotRequest> = {}): SubmitShotRequest {
  return {
    chamberId: DAY0.id,
    dayIndex: 0,
    aim: { ...VALID_AIM },
    attemptsUsed: 1,
    ...overrides,
  };
}

/** Cast an arbitrary hostile value into the request type without TS help. */
function hostile(value: unknown): SubmitShotRequest {
  return value as SubmitShotRequest;
}

describe("security: malformed aim fuzzing", () => {
  it("rejects non-finite and non-numeric aim coordinates", async () => {
    const badAims: unknown[] = [
      { x: Number.NaN, y: 1 },
      { x: 1, y: Number.NaN },
      { x: Number.POSITIVE_INFINITY, y: 1 },
      { x: 1, y: Number.NEGATIVE_INFINITY },
      { x: "1", y: 0 },
      { x: null, y: 0 },
      { x: undefined, y: 0 },
      { x: {}, y: 2 },
      { x: [], y: 2 },
      null,
      undefined,
      "deadbeef",
      42,
    ];

    for (const aim of badAims) {
      const redis = createFakeRedis();
      const response = await submitShot(
        { redis, userId: "t2_probe", nowMs: TODAY },
        base({ aim: aim as SubmitShotRequest["aim"] })
      );
      expect(response.accepted).toBe(false);
      expect(response.reason).toBe("malformed-aim");
      expect((await getStanding(redis, 0, "t2_probe")).total).toBe(0);
    }
  });

  it("rejects a zero aim vector", async () => {
    const response = await submitShot(
      { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
      base({ aim: { x: 0, y: 0 } })
    );
    expect(response).toEqual(expect.objectContaining({ accepted: false, reason: "malformed-aim" }));
  });
});

describe("security: extreme magnitudes", () => {
  it("handles giant aim magnitudes without throwing", async () => {
    const redis = createFakeRedis();
    const response = await submitShot(
      { redis, userId: "t2_probe", nowMs: TODAY },
      base({ aim: { x: 1e12, y: 1e12 } })
    );
    // Must agree with the engine's own verdict for the same direction.
    expect(response.accepted).toBe(simulateShot(DAY0, { x: 1e12, y: 1e12 }).success);
  });

  it("rejects subnormal aim magnitudes that collapse to zero", async () => {
    const response = await submitShot(
      { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
      base({ aim: { x: 1e-15, y: 0 } })
    );
    expect(response.accepted).toBe(false);
    expect(response.reason).toBe("did-not-clear");
  });
});

describe("security: malformed bodies", () => {
  it("rejects null and undefined bodies as malformed", async () => {
    for (const body of [null, undefined]) {
      const response = await submitShot(
        { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
        body
      );
      expect(response.accepted).toBe(false);
      expect(response.reason).toBe("malformed-request");
    }
  });

  it("rejects a body with missing fields", async () => {
    const response = await submitShot(
      { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
      hostile({})
    );
    expect(response.accepted).toBe(false);
    expect(response.reason).toBe("invalid-attempts");

    const noAim = await submitShot(
      { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
      hostile({ chamberId: DAY0.id, dayIndex: 0, attemptsUsed: 1 })
    );
    expect(noAim.reason).toBe("malformed-aim");
  });

  it("ignores extra fields that try to fabricate a win", async () => {
    const nonClearing = { x: 0, y: 1 };
    expect(simulateShot(DAY0, nonClearing).success).toBe(false); // precondition

    const response = await submitShot(
      { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
      hostile({ ...base({ aim: nonClearing }), win: true, score: 1, bounces: 0 })
    );
    expect(response.accepted).toBe(false);
    expect(response.reason).toBe("did-not-clear");
  });
});

describe("security: day tampering", () => {
  it("rejects a past day index", () => {
    const nowMs = LAUNCH_EPOCH + 2 * 86_400_000; // today is day 2
    expect(validateShot(base(), nowMs)).toEqual({ ok: false, reason: "wrong-day" });
  });

  it("rejects a future day index", () => {
    const day1 = DAILY_CHAMBERS[1];
    const submission = base({ chamberId: day1.id, dayIndex: 1 });
    expect(validateShot(submission, TODAY)).toEqual({ ok: false, reason: "wrong-day" });
  });

  it("rejects a valid archive shot fired on the wrong day", async () => {
    const day1 = DAILY_CHAMBERS[1];
    const response = await submitShot(
      { redis: createFakeRedis(), userId: "t2_probe", nowMs: TODAY },
      { chamberId: day1.id, dayIndex: 1, aim: findClearingAim(day1), attemptsUsed: 1 }
    );
    expect(response.accepted).toBe(false);
    expect(response.reason).toBe("wrong-day");
  });

  it("rejects an out-of-range day index", () => {
    expect(validateShot(base({ dayIndex: -1 }), TODAY).ok).toBe(false);
    expect(validateShot(base({ dayIndex: 999 }), TODAY)).toEqual({ ok: false, reason: "wrong-day" });
    expect(validateShot(base({ dayIndex: 1.5 }), TODAY)).toEqual({ ok: false, reason: "wrong-day" });
  });
});

describe("security: bounce-budget overflow", () => {
  it("rejects a shot that only clears with more bounces than the room allows", () => {
    const overBudget = { x: -25, y: -11 };
    const withExtraBudget = simulateShot({ ...DAY0, maxBounces: DAY0.maxBounces + 3 }, overBudget);
    expect(withExtraBudget.success).toBe(true); // clears only when given extra bounces
    expect(withExtraBudget.bounceCount).toBeGreaterThan(DAY0.maxBounces);
    expect(simulateShot(DAY0, overBudget).success).toBe(false); // but not within budget

    expect(validateShot(base({ aim: overBudget }), TODAY)).toEqual({
      ok: false,
      reason: "did-not-clear",
    });
  });
});

describe("security: hostile user ids", () => {
  it("ignores a body-supplied user id and uses the context user", async () => {
    const redis = createFakeRedis();
    const response = await submitShot(
      { redis, userId: "t2_real", nowMs: TODAY },
      hostile({ ...base(), userId: "t2_admin", author: "t2_admin" })
    );
    expect(response.accepted).toBe(true);

    const top = await getTopScores(redis, 0, 10);
    expect(top.map((entry) => entry.userId)).toEqual(["t2_real"]);
    const adminStanding = await getStanding(redis, 0, "t2_admin");
    expect(adminStanding.rank).toBe(-1);
    expect(adminStanding.score).toBeUndefined();
  });

  it("stores SQL and XSS payloads inertly as leaderboard members", async () => {
    const redis = createFakeRedis();
    const payloads = ["<script>alert(1)</script>", "'; DROP TABLE users; --", "", "t2_正常"];
    for (const id of payloads) {
      await recordDailyScore(redis, 0, id, 1, 2);
    }
    const top = await getTopScores(redis, 0, 10);
    const members = top.map((entry) => entry.userId);
    for (const id of payloads) {
      expect(members).toContain(id);
    }
    // Payloads are data, never commands: the board is exactly the seeded set.
    expect(members).toHaveLength(payloads.length);
    expect(await redis.zScore(leaderboardKey(0), payloads[0])).toBe(102);
  });
});

describe("security: privacy trigger", () => {
  it("deleteUserData purges every room board and streak without throwing", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_alice", 1, 2);
    await recordDailyScore(redis, DAILY_CHAMBERS.length - 1, "t2_alice", 2, 5);
    await recordDailyScore(redis, 0, "t2_bob", 1, 1);
    await updateStreak(redis, "t2_alice", 0);

    const summary = await deleteUserData(redis, "t2_alice");
    expect(summary.userId).toBe("t2_alice");
    expect(summary.daysScanned).toBe(DAYS_PER_ROTATION);
    expect(summary.boardsTouched).toBe(2);

    expect(await redis.zScore(leaderboardKey(0), "t2_alice")).toBeUndefined();
    expect(await redis.zScore(leaderboardKey(DAILY_CHAMBERS.length - 1), "t2_alice")).toBeUndefined();
    expect(await redis.hGet(dailyResultKey(0), "t2_alice")).toBeUndefined();
    expect(await redis.hGetAll(streakKey("t2_alice"))).toEqual({});

    // Other players are untouched.
    expect(await redis.zScore(leaderboardKey(0), "t2_bob")).toBe(101);
  });

  it("handlePostDelete purges the deleted author's data", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_author", 1, 3);
    await updateStreak(redis, "t2_author", 0);

    const summary = await handlePostDelete(redis, { author: { id: "t2_author" } });
    expect(summary.userId).toBe("t2_author");
    expect(await redis.zScore(leaderboardKey(0), "t2_author")).toBeUndefined();
    expect(await redis.hGetAll(streakKey("t2_author"))).toEqual({});
  });

  it("handlePostDelete is a safe no-op without an author", async () => {
    const redis = createFakeRedis();
    for (const payload of [null, undefined, {}, { author: null }, { author: {} }]) {
      const summary = await handlePostDelete(redis, payload);
      expect(summary.userId).toBeNull();
      expect(summary.boardsTouched).toBe(0);
    }
  });

  it("is idempotent: deleting the same user twice never throws", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_alice", 1, 2);
    await expect(deleteUserData(redis, "t2_alice")).resolves.toBeDefined();
    await expect(deleteUserData(redis, "t2_alice")).resolves.toBeDefined();
  });
});
