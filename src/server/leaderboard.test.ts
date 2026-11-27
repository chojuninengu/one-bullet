/**
 * One Bullet - leaderboard storage tests. Author / Decider: Ju-Nine
 */

import { describe, it, expect } from "vitest";
import { createFakeRedis } from "./testing/fakeRedis.js";
import { getStanding, getTopScores, recordDailyScore } from "./leaderboard.js";
import { leaderboardKey, dailyResultKey } from "./redisPort.js";

describe("recordDailyScore", () => {
  it("stores the first result and marks it improved", async () => {
    const redis = createFakeRedis();
    const outcome = await recordDailyScore(redis, 0, "t2_alice", 1, 2);

    expect(outcome).toEqual({ score: 102, attemptsUsed: 1, bounces: 2, improved: true });
    expect(await redis.zScore(leaderboardKey(0), "t2_alice")).toBe(102);
    expect(await redis.hGet(dailyResultKey(0), "t2_alice")).toBe("102");
  });

  it("keeps the best score when a worse shot is submitted", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_alice", 1, 2);
    const worse = await recordDailyScore(redis, 0, "t2_alice", 3, 9);

    expect(worse.improved).toBe(false);
    expect(worse.score).toBe(102);
    expect(await redis.zScore(leaderboardKey(0), "t2_alice")).toBe(102);
  });

  it("overwrites the best when a better shot is submitted", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_alice", 3, 9);
    const better = await recordDailyScore(redis, 0, "t2_alice", 1, 2);

    expect(better).toEqual({ score: 102, attemptsUsed: 1, bounces: 2, improved: true });
    expect(await redis.zScore(leaderboardKey(0), "t2_alice")).toBe(102);
  });
});

describe("getStanding", () => {
  it("ranks the top player first and reports their percentile", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_best", 1, 1);
    await recordDailyScore(redis, 0, "t2_mid", 2, 3);
    await recordDailyScore(redis, 0, "t2_last", 3, 9);

    const best = await getStanding(redis, 0, "t2_best");
    expect(best.rank).toBe(0);
    expect(best.total).toBe(3);
    expect(best.betterThanPct).toBe(100);

    const last = await getStanding(redis, 0, "t2_last");
    expect(last.rank).toBe(2);
    expect(last.betterThanPct).toBe(0);
  });

  it("reports an unranked player as rank -1", async () => {
    const redis = createFakeRedis();
    const standing = await getStanding(redis, 0, "t2_ghost");
    expect(standing).toEqual({ rank: -1, total: 0, score: undefined, betterThanPct: 0 });
  });
});

describe("getTopScores", () => {
  it("returns entries best first with decoded attempts and bounces", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_c", 3, 4);
    await recordDailyScore(redis, 0, "t2_a", 1, 5);
    await recordDailyScore(redis, 0, "t2_b", 2, 1);

    const top = await getTopScores(redis, 0, 10);
    expect(top.map((e) => e.userId)).toEqual(["t2_a", "t2_b", "t2_c"]);
    expect(top[0]).toEqual({
      rank: 0,
      userId: "t2_a",
      score: 105,
      attemptsUsed: 1,
      bounces: 5,
    });
    expect(top[2].attemptsUsed).toBe(3);
    expect(top[2].bounces).toBe(4);
  });

  it("respects the limit", async () => {
    const redis = createFakeRedis();
    await recordDailyScore(redis, 0, "t2_a", 1, 1);
    await recordDailyScore(redis, 0, "t2_b", 1, 2);
    const top = await getTopScores(redis, 0, 1);
    expect(top).toHaveLength(1);
    expect(top[0].userId).toBe("t2_a");
  });
});
