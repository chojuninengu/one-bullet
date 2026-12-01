/**
 * One Bullet - Custom Post creation for Reddit (Devvit Web).
 *
 * Author / Decider: Ju-Nine
 *
 * Spawns playable custom posts via the Devvit Reddit API. Depends on a narrow
 * PostSubmitter port so all logic is unit-testable without live Reddit calls.
 */

import { DAILY_CHAMBERS, getUtcDayIndex } from "../shared/dailyChambers.js";
import type { RedisLike } from "./redisPort.js";

export interface CreatedPost {
  id: string;
  url: string;
  subredditName: string;
}

export interface PostSubmitter {
  submitCustomPost(opts: {
    subredditName: string;
    title: string;
    entry?: string;
    textFallback?: { text: string };
  }): Promise<CreatedPost>;
}

export const INITIAL_POST_KEY = "ob:meta:initial_post_id";

export const POST_FALLBACK_TEXT =
  "Play One Bullet in the Reddit app or on new.reddit.com: one ricocheting bullet, 30 solver-validated daily chambers, zero luck.";

/** Build a clean title referencing today's active chamber. */
export function buildPostTitle(nowMs: number = Date.now()): string {
  const dayIndex = getUtcDayIndex(nowMs);
  const chamber = DAILY_CHAMBERS[dayIndex];
  const label = chamber?.name ?? `Day ${dayIndex + 1}`;
  return `One Bullet: ${label} (Daily Ricochet Puzzle)`;
}

/** Create a new playable One Bullet custom post in the given subreddit. */
export async function createGamePost(
  submitter: PostSubmitter,
  subredditName: string,
  nowMs: number = Date.now()
): Promise<CreatedPost> {
  if (!subredditName || subredditName.trim().length === 0) {
    throw new Error("subredditName is required to create a custom post");
  }
  return submitter.submitCustomPost({
    subredditName,
    title: buildPostTitle(nowMs),
    entry: "default",
    textFallback: { text: POST_FALLBACK_TEXT },
  });
}

export interface EnsureInitialPostResult {
  created: boolean;
  postId: string;
  url?: string;
}

/**
 * Ensure a subreddit has at least one playable One Bullet post after install
 * or upgrade, without duplicating posts on future upgrades.
 */
export async function ensureInitialPost(
  submitter: PostSubmitter,
  redis: RedisLike,
  subredditName: string,
  nowMs: number = Date.now()
): Promise<EnsureInitialPostResult> {
  const existing = await redis.get(INITIAL_POST_KEY);
  if (existing && existing.length > 0) {
    return { created: false, postId: existing };
  }

  const post = await createGamePost(submitter, subredditName, nowMs);
  await redis.set(INITIAL_POST_KEY, post.id);
  return { created: true, postId: post.id, url: post.url };
}
