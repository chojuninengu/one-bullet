/**
 * One Bullet - Devvit Redis adapter.
 *
 * Author / Decider: Ju-Nine
 *
 * The Devvit client uses a fluent, typed-builder interface whose static types
 * resolve to the underlying values at runtime. Our server logic depends on the
 * narrow `RedisLike` port instead, so this adapter presents the real client
 * under that port. It is the only server file that imports the Devvit SDK.
 */

import { redis } from "@devvit/web/server";
import type { RedisLike } from "./redisPort.js";

/** Present the Devvit redis client under the testable RedisLike port. */
export function devvitRedisClient(): RedisLike {
  return redis as unknown as RedisLike;
}
