/**
 * One Bullet - streak storage.
 *
 * Author / Decider: Ju-Nine
 *
 * Streaks live in a small Redis hash per user (`ob:streak:<userId>`). The rule
 * itself is pure (`shared/streak.ts`); this module only loads, advances, and
 * persists it.
 */

import { computeStreak, EMPTY_STREAK } from "../shared/streak.js";
import type { StreakState } from "../shared/streak.js";
import { streakKey, type RedisLike } from "./redisPort.js";

function parseIntOr(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export async function getStreak(redis: RedisLike, userId: string): Promise<StreakState> {
  const fields = await redis.hGetAll(streakKey(userId));
  return {
    lastDay: parseIntOr(fields.lastDay, EMPTY_STREAK.lastDay),
    streak: parseIntOr(fields.streak, EMPTY_STREAK.streak),
    best: parseIntOr(fields.best, EMPTY_STREAK.best),
  };
}

/**
 * Advance and persist the player's streak after clearing `dayIndex`.
 * Re-clearing the same day is idempotent and leaves the hash untouched.
 */
export async function updateStreak(
  redis: RedisLike,
  userId: string,
  dayIndex: number
): Promise<StreakState> {
  const prev = await getStreak(redis, userId);
  const next = computeStreak(prev, dayIndex);

  const changed = next.lastDay !== prev.lastDay || next.streak !== prev.streak || next.best !== prev.best;
  if (changed) {
    await redis.hSet(streakKey(userId), {
      lastDay: String(next.lastDay),
      streak: String(next.streak),
      best: String(next.best),
    });
  }

  return next;
}

/** Remove a player's stored streak (used when their content is deleted). */
export async function clearStreak(redis: RedisLike, userId: string): Promise<void> {
  await redis.del(streakKey(userId));
}
