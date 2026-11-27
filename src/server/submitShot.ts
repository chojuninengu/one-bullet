/**
 * One Bullet - submit-shot orchestration.
 *
 * Author / Decider: Ju-Nine
 *
 * The single entry point the HTTP layer calls. It validates the shot against
 * the deterministic engine, records the result on the daily leaderboard, advances
 * the streak, and returns the canonical share card. Everything it touches is a
 * `RedisLike`, so the whole flow is unit-tested against an in-memory fake.
 */

import { buildShareCard } from "../shared/shareCard.js";
import { MAX_ATTEMPTS } from "../shared/rules.js";
import type { SubmitShotRequest, SubmitShotResponse } from "../shared/api.js";
import { validateShot } from "./shotValidator.js";
import { recordDailyScore, getStanding } from "./leaderboard.js";
import { updateStreak } from "./streak.js";
import type { RedisLike } from "./redisPort.js";

export interface SubmitDeps {
  redis: RedisLike;
  userId: string;
  nowMs?: number;
}

/**
 * Validate and record one clearing shot.
 *
 * A rejected submission never writes to Redis. An accepted submission is
 * idempotent: replaying it keeps the player's best score and daily streak.
 */
export async function submitShot(
  deps: SubmitDeps,
  request: SubmitShotRequest | null | undefined
): Promise<SubmitShotResponse> {
  const nowMs = deps.nowMs ?? Date.now();
  const validation = validateShot(request, nowMs);

  if (!validation.ok) {
    return {
      accepted: false,
      reason: validation.reason,
      dayIndex: typeof request?.dayIndex === "number" ? request.dayIndex : -1,
      attemptsUsed: typeof request?.attemptsUsed === "number" ? request.attemptsUsed : 0,
      bounces: 0,
      streakDays: 0,
      betterThanPct: 0,
      rank: -1,
      total: 0,
      shareCard: "",
    };
  }

  const { dayIndex, bounces } = validation;

  const recorded = await recordDailyScore(
    deps.redis,
    dayIndex,
    deps.userId,
    validation.attemptsUsed,
    bounces
  );
  const streak = await updateStreak(deps.redis, deps.userId, dayIndex);

  const standing = await getStanding(deps.redis, dayIndex, deps.userId);

  const shareCard = buildShareCard({
    day: dayIndex + 1,
    attemptsUsed: recorded.attemptsUsed,
    maxAttempts: MAX_ATTEMPTS,
    bounces: recorded.bounces,
    streakDays: streak.streak,
  });

  return {
    accepted: true,
    dayIndex,
    attemptsUsed: recorded.attemptsUsed,
    bounces: recorded.bounces,
    streakDays: streak.streak,
    betterThanPct: standing.betterThanPct,
    rank: standing.rank,
    total: standing.total,
    shareCard,
  };
}
