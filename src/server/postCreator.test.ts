/**
 * One Bullet - Custom Post creator unit tests.
 *
 * Author / Decider: Ju-Nine
 */

import { describe, it, expect, vi } from "vitest";
import { LAUNCH_EPOCH } from "../shared/dailyChambers.js";
import { createFakeRedis } from "./testing/fakeRedis.js";
import {
  INITIAL_POST_KEY,
  POST_FALLBACK_TEXT,
  buildPostTitle,
  createGamePost,
  ensureInitialPost,
  type CreatedPost,
  type PostSubmitter,
} from "./postCreator.js";

function makeFakeSubmitter(): {
  submitter: PostSubmitter;
  calls: Array<{ subredditName: string; title: string; entry?: string; textFallback?: { text: string } }>;
} {
  const calls: Array<{
    subredditName: string;
    title: string;
    entry?: string;
    textFallback?: { text: string };
  }> = [];
  let seq = 1;
  const submitter: PostSubmitter = {
    submitCustomPost: vi.fn(async (opts): Promise<CreatedPost> => {
      calls.push(opts);
      const id = `t3_fake${seq++}`;
      return {
        id,
        subredditName: opts.subredditName,
        url: `https://www.reddit.com/r/${opts.subredditName}/comments/${id}/`,
      };
    }),
  };
  return { submitter, calls };
}

describe("postCreator", () => {
  it("builds a title anchored to today's daily chamber", () => {
    const title = buildPostTitle(LAUNCH_EPOCH);
    expect(title).toBe("One Bullet: Day 01: The Angle (Daily Ricochet Puzzle)");
  });

  it("creates a custom post using the default entrypoint and text fallback", async () => {
    const { submitter, calls } = makeFakeSubmitter();
    const post = await createGamePost(submitter, "one_bullet_daily_dev", LAUNCH_EPOCH);

    expect(post.id).toBe("t3_fake1");
    expect(post.url).toContain("/r/one_bullet_daily_dev/");
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual({
      subredditName: "one_bullet_daily_dev",
      title: "One Bullet: Day 01: The Angle (Daily Ricochet Puzzle)",
      entry: "default",
      textFallback: { text: POST_FALLBACK_TEXT },
    });
  });

  it("rejects an empty subreddit name", async () => {
    const { submitter } = makeFakeSubmitter();
    await expect(createGamePost(submitter, "")).rejects.toThrow("subredditName is required");
  });

  it("ensureInitialPost creates a post once and stays idempotent on subsequent upgrades", async () => {
    const { submitter, calls } = makeFakeSubmitter();
    const redis = createFakeRedis();

    const first = await ensureInitialPost(submitter, redis, "one_bullet_daily_dev", LAUNCH_EPOCH);
    expect(first.created).toBe(true);
    expect(first.postId).toBe("t3_fake1");
    expect(first.url).toContain("t3_fake1");
    expect(await redis.get(INITIAL_POST_KEY)).toBe("t3_fake1");

    const second = await ensureInitialPost(submitter, redis, "one_bullet_daily_dev", LAUNCH_EPOCH);
    expect(second.created).toBe(false);
    expect(second.postId).toBe("t3_fake1");
    expect(calls).toHaveLength(1);
  });
});
