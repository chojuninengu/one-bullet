/**
 * One Bullet - Redis port and key builders.
 *
 * Author / Decider: Ju-Nine
 *
 * The server logic depends on this small, Promise-based subset of Redis rather
 * than on the Devvit client directly. That keeps the leaderboard and streak
 * modules fully unit-testable with an in-memory fake, while the Devvit adapter
 * (`devvitRedis.ts`) passes the real client in.
 *
 * Redis has no key scan, so every key we ever read must be derivable. All keys
 * are namespaced under `ob:` (One Bullet).
 */

export interface RedisLike {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<unknown>;
  del(...keys: string[]): Promise<unknown>;
  incrBy(key: string, value: number): Promise<number>;
  expire(key: string, seconds: number): Promise<unknown>;

  hSet(key: string, fieldValues: Record<string, string>): Promise<number>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hDel(key: string, fields: string[]): Promise<number>;

  zAdd(key: string, ...members: Array<{ member: string; score: number }>): Promise<number>;
  zScore(key: string, member: string): Promise<number | undefined>;
  zRank(key: string, member: string): Promise<number | undefined>;
  zCard(key: string): Promise<number>;
  zRange(
    key: string,
    start: number,
    stop: number
  ): Promise<Array<{ member: string; score: number }>>;
  zRem(key: string, members: string[]): Promise<number>;
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** Sorted set of user ids scored by `attempts * 100 + bounces` for one day. */
export function leaderboardKey(dayIndex: number): string {
  return `ob:lb:${pad2(dayIndex)}`;
}

/** Hash of a player's best score for one day, so replays cannot inflate it. */
export function dailyResultKey(dayIndex: number): string {
  return `ob:day:${pad2(dayIndex)}`;
}

/** Hash holding a player's streak fields (lastDay, streak, best). */
export function streakKey(userId: string): string {
  return `ob:streak:${userId}`;
}

/** How long a single day's leaderboard and result hashes are kept. */
export const DAILY_TTL_SECONDS = 60 * 60 * 24 * 60;
