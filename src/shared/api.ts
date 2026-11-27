/**
 * One Bullet - client/server API contract.
 *
 * Author / Decider: Ju-Nine
 *
 * The client only ever fetches its own `/api/` endpoints. These types are the
 * single contract shared by the browser client and the Devvit server, so a
 * change to one side is a type error on the other.
 */

export interface ShotAim {
  x: number;
  y: number;
}

/** Body of `POST /api/submit-shot`. */
export interface SubmitShotRequest {
  /** Chamber the shot was fired at, e.g. "day-07-center-stage". */
  chamberId: string;
  /** 0-based day index of the chamber. */
  dayIndex: number;
  /** Raw aim vector; the server normalizes and re-simulates it. */
  aim: ShotAim;
  /** Attempt number that cleared the room (1..MAX_ATTEMPTS). */
  attemptsUsed: number;
}

/** Response of `POST /api/submit-shot`. */
export interface SubmitShotResponse {
  /** True only when the server re-simulated the shot and it cleared the room. */
  accepted: boolean;
  /** Machine-readable rejection reason when `accepted` is false. */
  reason?: string;
  dayIndex: number;
  attemptsUsed: number;
  /** Bounces used by the server's authoritative simulation. */
  bounces: number;
  /** Server-tracked consecutive-day streak after this clear. */
  streakDays: number;
  /** Percentage of today's players this result beats, 0..100. */
  betterThanPct: number;
  /** 0-based ascending rank on today's leaderboard, or -1 when unranked. */
  rank: number;
  /** Number of players on today's leaderboard. */
  total: number;
  /** Canonical spoiler-tagged share text. */
  shareCard: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  score: number;
  attemptsUsed: number;
  bounces: number;
}

/** Response of `GET /api/leaderboard?day=N`. */
export interface LeaderboardResponse {
  dayIndex: number;
  total: number;
  entries: LeaderboardEntry[];
}

export const SUBMIT_SHOT_PATH = "/api/submit-shot";
export const LEADERBOARD_PATH = "/api/leaderboard";
