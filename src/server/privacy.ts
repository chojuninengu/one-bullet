/**
 * One Bullet - privacy cleanup.
 *
 * Author / Decider: Ju-Nine
 *
 * Devvit rules require stored user content to be removed when it is deleted on
 * Reddit. A player's data is spread across every daily leaderboard sorted set,
 * every daily result hash, and their streak hash. Redis offers no key scan, so
 * we instead walk the bounded set of known day indices (`0..29`) and issue
 * targeted removals. Nothing here throws when a key or member is absent.
 */

import { DAYS_PER_ROTATION } from "../shared/rules.js";
import { dailyResultKey, leaderboardKey, streakKey, type RedisLike } from "./redisPort.js";

/** Minimal shape of the Devvit PostDelete trigger payload we need. */
export interface PostDeletePayload {
  author?: { id?: string } | null;
}

export interface CleanupSummary {
  /** The user whose data was purged, or null when the payload had no author. */
  userId: string | null;
  /** How many day indices were checked. */
  daysScanned: number;
  /** Total sorted-set members actually removed across all days. */
  boardsTouched: number;
}

/** Remove a user from every daily board and result hash, plus their streak. */
export async function deleteUserData(
  redis: RedisLike,
  userId: string
): Promise<CleanupSummary> {
  let boardsTouched = 0;
  const tasks: Array<Promise<unknown>> = [];

  for (let day = 0; day < DAYS_PER_ROTATION; day++) {
    tasks.push(
      redis.zRem(leaderboardKey(day), [userId]).then((removed) => {
        boardsTouched += removed;
      })
    );
    tasks.push(redis.hDel(dailyResultKey(day), [userId]));
  }
  tasks.push(redis.del(streakKey(userId)));

  await Promise.all(tasks);
  return { userId, daysScanned: DAYS_PER_ROTATION, boardsTouched };
}

/**
 * Handle the `onPostDelete` trigger. The payload carries the deleted post's
 * author; we purge that author's gameplay state. A payload without an author is
 * a harmless no-op.
 */
export async function handlePostDelete(
  redis: RedisLike,
  payload: PostDeletePayload | null | undefined
): Promise<CleanupSummary> {
  const userId = payload?.author?.id ?? null;
  if (!userId) {
    return { userId: null, daysScanned: 0, boardsTouched: 0 };
  }
  return deleteUserData(redis, userId);
}
