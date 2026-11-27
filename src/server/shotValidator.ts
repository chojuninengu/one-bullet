/**
 * One Bullet - server-side shot validator.
 *
 * Author / Decider: Ju-Nine
 *
 * The client is untrusted. Before any result reaches Redis we look the chamber
 * up from the committed daily list, require it to be today's chamber, and
 * re-run the shared deterministic engine. A forged aim vector that does not
 * actually clear the room is rejected, so the leaderboard cannot be faked.
 */

import { DAILY_CHAMBERS, getUtcDayIndex } from "../shared/dailyChambers.js";
import { simulateShot } from "../shared/sim.js";
import { MAX_ATTEMPTS } from "../shared/rules.js";
import type { SubmitShotRequest } from "../shared/api.js";

export type RejectionReason =
  | "malformed-request"
  | "invalid-attempts"
  | "unknown-chamber"
  | "wrong-day"
  | "malformed-aim"
  | "did-not-clear";

export interface ShotAccepted {
  ok: true;
  chamberId: string;
  dayIndex: number;
  attemptsUsed: number;
  /** Authoritative bounce count from the server's own simulation. */
  bounces: number;
  /** Targets cleared, in order, from the server's own simulation. */
  targetsHit: string[];
}

export interface ShotRejected {
  ok: false;
  reason: RejectionReason;
}

export type ShotValidation = ShotAccepted | ShotRejected;

function reject(reason: RejectionReason): ShotRejected {
  return { ok: false, reason };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Validate a submitted shot against the canonical chamber for `nowMs`' day.
 *
 * @param submission The raw client payload.
 * @param nowMs Server clock used to decide which chamber is today's.
 */
export function validateShot(
  submission: SubmitShotRequest | null | undefined,
  nowMs: number = Date.now()
): ShotValidation {
  if (!submission || typeof submission !== "object") {
    return reject("malformed-request");
  }

  const attemptsUsed = submission.attemptsUsed;
  if (!Number.isInteger(attemptsUsed) || attemptsUsed < 1 || attemptsUsed > MAX_ATTEMPTS) {
    return reject("invalid-attempts");
  }

  const dayIndex = submission.dayIndex;
  if (!Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex >= DAILY_CHAMBERS.length) {
    return reject("wrong-day");
  }

  const chamber = DAILY_CHAMBERS[dayIndex];
  if (!chamber || chamber.id !== submission.chamberId) {
    return reject("unknown-chamber");
  }

  // Replayed and wrong-day submissions are refused: only today's chamber counts.
  if (dayIndex !== getUtcDayIndex(nowMs)) {
    return reject("wrong-day");
  }

  const aim = submission.aim;
  if (!aim || !isFiniteNumber(aim.x) || !isFiniteNumber(aim.y) || (aim.x === 0 && aim.y === 0)) {
    return reject("malformed-aim");
  }

  const result = simulateShot(chamber, aim);
  if (!result.success) {
    return reject("did-not-clear");
  }

  return {
    ok: true,
    chamberId: chamber.id,
    dayIndex,
    attemptsUsed,
    bounces: result.bounceCount,
    targetsHit: result.targetsHit,
  };
}
