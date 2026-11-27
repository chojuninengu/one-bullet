/**
 * One Bullet - streak rule.
 *
 * Author / Decider: Ju-Nine
 *
 * Pure streak arithmetic shared by the server (persisted in a Redis hash) and
 * the client (persisted in localStorage for offline play). Keeping the rule in
 * one place means an offline streak and a server streak advance identically.
 */

export interface StreakState {
  /** Day index of the most recent cleared day, or -1 when the player has none. */
  lastDay: number;
  /** Current consecutive-day streak. */
  streak: number;
  /** Best streak the player ever reached. */
  best: number;
}

export const EMPTY_STREAK: StreakState = { lastDay: -1, streak: 0, best: 0 };

/**
 * Advance a streak when the player clears `day`.
 *
 * - Already counted today: unchanged (idempotent, so a replayed submission is safe).
 * - Cleared yesterday: the streak grows by one.
 * - Any other gap (or first ever clear): the streak restarts at one.
 */
export function computeStreak(prev: StreakState, day: number): StreakState {
  if (day === prev.lastDay) {
    return { ...prev };
  }

  const streak = prev.lastDay >= 0 && day === prev.lastDay + 1 ? prev.streak + 1 : 1;

  return {
    lastDay: day,
    streak,
    best: streak > prev.best ? streak : prev.best,
  };
}
