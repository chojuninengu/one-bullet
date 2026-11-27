/**
 * One Bullet - score encoding and percentile math.
 *
 * Author / Decider: Ju-Nine
 *
 * A player's daily score packs both ranking keys into one integer so a Redis
 * sorted set orders them correctly: fewer attempts always wins, and within the
 * same attempt count fewer bounces breaks the tie.
 *
 *     score = attemptsUsed * 100 + bounces
 */

export interface DecodedScore {
  attemptsUsed: number;
  bounces: number;
}

export function encodeScore(attemptsUsed: number, bounces: number): number {
  return attemptsUsed * 100 + bounces;
}

export function decodeScore(score: number): DecodedScore {
  const safe = score > 0 ? Math.round(score) : 0;
  return {
    attemptsUsed: Math.floor(safe / 100),
    bounces: safe % 100,
  };
}

/**
 * Percentage of players a rank beats, excluding the player themself.
 *
 * `rank` is 0-based ascending (0 is best). Returns 100 for the top player and a
 * single-player board, 0 for the last place, rounded to one decimal place.
 */
export function betterThanPercent(rank: number, total: number): number {
  if (total <= 1) return 100;
  if (rank < 0) return 0;
  const ahead = total - 1 - rank;
  const pct = (ahead / (total - 1)) * 100;
  return Math.round(pct * 10) / 10;
}
