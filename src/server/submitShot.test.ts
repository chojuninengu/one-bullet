/**
 * One Bullet - submit-shot end-to-end tests (validation + Redis state).
 * Author / Decider: Ju-Nine
 */

import { describe, it, expect } from "vitest";
import { DAILY_CHAMBERS, LAUNCH_EPOCH } from "../shared/dailyChambers.js";
import { simulateShot } from "../shared/sim.js";
import { buildShareCard } from "../shared/shareCard.js";
import { MAX_ATTEMPTS } from "../shared/rules.js";
import { submitShot } from "./submitShot.js";
import { getStanding, getTopScores } from "./leaderboard.js";
import { createFakeRedis } from "./testing/fakeRedis.js";
import { findClearingAim } from "./testing/findClear.js";

const TODAY = LAUNCH_EPOCH;
const TOMORROW = LAUNCH_EPOCH + 86_400_000;
const DAY0 = DAILY_CHAMBERS[0];
const DAY1 = DAILY_CHAMBERS[1];

function requestFor(dayIndex: number, attemptsUsed: number, aim: { x: number; y: number }) {
  return {
    chamberId: DAILY_CHAMBERS[dayIndex].id,
    dayIndex,
    aim,
    attemptsUsed,
  };
}

describe("submitShot: accepted path", () => {
  it("validates, records, and returns the canonical share card", async () => {
    const redis = createFakeRedis();
    const aim = findClearingAim(DAY0);
    const bounces = simulateShot(DAY0, aim).bounceCount;

    const response = await submitShot(
      { redis, userId: "t2_alice", nowMs: TODAY },
      requestFor(0, 1, aim)
    );

    expect(response.accepted).toBe(true);
    expect(response.reason).toBeUndefined();
    expect(response.bounces).toBe(bounces);
    expect(response.attemptsUsed).toBe(1);
    expect(response.streakDays).toBe(1);
    expect(response.rank).toBe(0);
    expect(response.total).toBe(1);
    expect(response.betterThanPct).toBe(100);
    expect(response.shareCard).toBe(
      buildShareCard({
        day: 1,
        attemptsUsed: 1,
        maxAttempts: MAX_ATTEMPTS,
        bounces,
        streakDays: 1,
      })
    );
  });
});

describe("submitShot: rejection and replay safety", () => {
  it("rejects a forged shot and writes nothing to Redis", async () => {
    const redis = createFakeRedis();
    const response = await submitShot(
      { redis, userId: "t2_mallory", nowMs: TODAY },
      requestFor(0, 1, { x: 0, y: 1 })
    );

    expect(response.accepted).toBe(false);
    expect(response.reason).toBe("did-not-clear");
    expect(response.shareCard).toBe("");
    expect((await getStanding(redis, 0, "t2_mallory")).total).toBe(0);
  });

  it("rejects a wrong-day submission", async () => {
    const redis = createFakeRedis();
    const aim = findClearingAim(DAY0);
    const response = await submitShot(
      { redis, userId: "t2_alice", nowMs: TOMORROW },
      requestFor(0, 1, aim)
    );
    expect(response.accepted).toBe(false);
    expect(response.reason).toBe("wrong-day");
  });

  it("is idempotent: replaying the same clear does not duplicate the entry", async () => {
    const redis = createFakeRedis();
    const aim = findClearingAim(DAY0);

    await submitShot({ redis, userId: "t2_alice", nowMs: TODAY }, requestFor(0, 1, aim));
    const replay = await submitShot(
      { redis, userId: "t2_alice", nowMs: TODAY },
      requestFor(0, 1, aim)
    );

    expect(replay.accepted).toBe(true);
    expect(replay.streakDays).toBe(1);
    expect(replay.total).toBe(1);
    expect(await getTopScores(redis, 0, 10)).toHaveLength(1);
  });

  it("keeps the best score when a worse clear is submitted later", async () => {
    const redis = createFakeRedis();
    const aim = findClearingAim(DAY0);
    const bestBounces = simulateShot(DAY0, aim).bounceCount;

    await submitShot({ redis, userId: "t2_alice", nowMs: TODAY }, requestFor(0, 1, aim));
    const worse = await submitShot(
      { redis, userId: "t2_alice", nowMs: TODAY },
      requestFor(0, 3, aim)
    );

    expect(worse.attemptsUsed).toBe(1);
    expect(worse.bounces).toBe(bestBounces);
    expect((await getStanding(redis, 0, "t2_alice")).score).toBe(100 + bestBounces);
  });
});

describe("submitShot: standings and streaks across players and days", () => {
  it("ranks two players and computes percentiles", async () => {
    const redis = createFakeRedis();
    const aim0 = findClearingAim(DAY0);

    const alice = await submitShot(
      { redis, userId: "t2_alice", nowMs: TODAY },
      requestFor(0, 1, aim0)
    );
    const bob = await submitShot(
      { redis, userId: "t2_bob", nowMs: TODAY },
      requestFor(0, 2, aim0)
    );

    expect(alice.rank).toBe(0);
    expect(bob.rank).toBe(1);
    expect(bob.total).toBe(2);

    // Percentiles reflect the final board, so read standings after both play.
    const finalAlice = await getStanding(redis, 0, "t2_alice");
    const finalBob = await getStanding(redis, 0, "t2_bob");
    expect(finalAlice.rank).toBe(0);
    expect(finalAlice.betterThanPct).toBe(100);
    expect(finalBob.rank).toBe(1);
    expect(finalBob.betterThanPct).toBe(0);
  });

  it("advances a streak across consecutive days", async () => {
    const redis = createFakeRedis();
    const aim0 = findClearingAim(DAY0);
    const aim1 = findClearingAim(DAY1);

    const day0 = await submitShot(
      { redis, userId: "t2_alice", nowMs: TODAY },
      requestFor(0, 1, aim0)
    );
    const day1 = await submitShot(
      { redis, userId: "t2_alice", nowMs: TOMORROW },
      requestFor(1, 1, aim1)
    );

    expect(day0.streakDays).toBe(1);
    expect(day1.streakDays).toBe(2);
    expect(day1.shareCard).toContain("Streak: 2 days 🔥");
  });
});
