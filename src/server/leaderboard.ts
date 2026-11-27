/**
 * One Bullet - daily leaderboard storage.
 *
 * Author / Decider: Ju-Nine
 *
 * Each day has one Redis sorted set (`ob:lb:<day>`) scored by
 * `attempts * 100 + bounces`, so ascending order is best first. A companion
 * hash (`ob:day:<day>`) records each player's best score for the day; a replayed
 * or worse submission never overwrites it, which is what makes the board
 * tamper-resistant even before validation is considered.
 */

import { betterThanPercent, decodeScore, encodeScore } from "./scoring.js";
import {
  DAILY_TTL_SECONDS,
  dailyResultKey,
  leaderboardKey,
  type RedisLike,
} from "./redisPort.js";
import type { LeaderboardEntry } from "../shared/api.js";

export interface RecordOutcome {
  /** The player's best score for the day after this submission. */
  score: number;
  attemptsUsed: number;
  bounces: number;
  /** True when this submission beat the player's previous best (or was first). */
  improved: boolean;
}

export interface Standing {
  rank: number;
  total: number;
  score: number | undefined;
  betterThanPct: number;
}

/**
 * Record a validated clear. Keeps the player's best (lowest) score for the day,
 * so replaying an easier-to-fake but worse shot cannot improve the board.
 */
export async function recordDailyScore(
  redis: RedisLike,
  dayIndex: number,
  userId: string,
  attemptsUsed: number,
  bounces: number
): Promise<RecordOutcome> {
  const submitted = encodeScore(attemptsUsed, bounces);
  const results = dailyResultKey(dayIndex);
  const board = leaderboardKey(dayIndex);

  const existingRaw = await redis.hGet(results, userId);
  const existing = existingRaw === undefined ? undefined : Number.parseInt(existingRaw, 10);

  if (existing !== undefined && Number.isFinite(existing) && existing <= submitted) {
    // Keep the stored best; make sure it is present on the sorted set as well.
    await redis.zAdd(board, { member: userId, score: existing });
    const decoded = decodeScore(existing);
    return {
      score: existing,
      attemptsUsed: decoded.attemptsUsed,
      bounces: decoded.bounces,
      improved: false,
    };
  }

  await redis.hSet(results, { [userId]: String(submitted) });
  await redis.zAdd(board, { member: userId, score: submitted });
  await redis.expire(board, DAILY_TTL_SECONDS);
  await redis.expire(results, DAILY_TTL_SECONDS);

  return { score: submitted, attemptsUsed, bounces, improved: true };
}

export async function getStanding(
  redis: RedisLike,
  dayIndex: number,
  userId: string
): Promise<Standing> {
  const board = leaderboardKey(dayIndex);
  const [total, rankRaw, score] = await Promise.all([
    redis.zCard(board),
    redis.zRank(board, userId),
    redis.zScore(board, userId),
  ]);
  const rank = rankRaw === undefined ? -1 : rankRaw;
  return {
    rank,
    total,
    score,
    betterThanPct: rank < 0 ? 0 : betterThanPercent(rank, total),
  };
}

/** Top `limit` entries in best-first order. */
export async function getTopScores(
  redis: RedisLike,
  dayIndex: number,
  limit: number = 10
): Promise<LeaderboardEntry[]> {
  if (limit <= 0) return [];
  const raw = await redis.zRange(leaderboardKey(dayIndex), 0, limit - 1);
  return raw.map((entry, index) => {
    const decoded = decodeScore(entry.score);
    return {
      rank: index,
      userId: entry.member,
      score: entry.score,
      attemptsUsed: decoded.attemptsUsed,
      bounces: decoded.bounces,
    };
  });
}
