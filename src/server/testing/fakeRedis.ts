/**
 * One Bullet - in-memory Redis fake for tests.
 *
 * Author / Decider: Ju-Nine
 *
 * Implements the same `RedisLike` port the server uses, with the sorted-set
 * ordering Redis guarantees (score ascending, then member lexicographic). Test
 * code imports this; the production server bundle never does.
 */

import type { RedisLike } from "../redisPort.js";

export function createFakeRedis(): RedisLike {
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const zsets = new Map<string, Map<string, number>>();

  const hash = (key: string): Map<string, string> => {
    let h = hashes.get(key);
    if (!h) {
      h = new Map();
      hashes.set(key, h);
    }
    return h;
  };

  const zset = (key: string): Map<string, number> => {
    let z = zsets.get(key);
    if (!z) {
      z = new Map();
      zsets.set(key, z);
    }
    return z;
  };

  return {
    async get(key) {
      return strings.get(key);
    },
    async set(key, value) {
      strings.set(key, value);
      return 1;
    },
    async del(...keys) {
      let removed = 0;
      for (const key of keys) {
        if (strings.delete(key)) removed += 1;
        if (hashes.delete(key)) removed += 1;
        if (zsets.delete(key)) removed += 1;
      }
      return removed;
    },
    async incrBy(key, value) {
      const next = Number.parseInt(strings.get(key) ?? "0", 10) + value;
      strings.set(key, String(next));
      return next;
    },
    async expire() {
      return 1;
    },

    async hSet(key, fieldValues) {
      const h = hash(key);
      let added = 0;
      for (const [field, value] of Object.entries(fieldValues)) {
        if (!h.has(field)) added += 1;
        h.set(field, value);
      }
      return added;
    },
    async hGet(key, field) {
      return hash(key).get(field);
    },
    async hGetAll(key) {
      return Object.fromEntries(hash(key).entries());
    },
    async hDel(key, fields) {
      const h = hashes.get(key);
      if (!h) return 0;
      let removed = 0;
      for (const field of fields) {
        if (h.delete(field)) removed += 1;
      }
      return removed;
    },

    async zAdd(key, ...members) {
      const z = zset(key);
      let added = 0;
      for (const { member, score } of members) {
        if (!z.has(member)) added += 1;
        z.set(member, score);
      }
      return added;
    },
    async zScore(key, member) {
      return zset(key).get(member);
    },
    async zRank(key, member) {
      const ordered = sorted(zset(key));
      const index = ordered.findIndex((entry) => entry.member === member);
      return index < 0 ? undefined : index;
    },
    async zCard(key) {
      return zset(key).size;
    },
    async zRange(key, start, stop) {
      const ordered = sorted(zset(key));
      const from = start < 0 ? Math.max(0, ordered.length + start) : start;
      const to = stop < 0 ? ordered.length + stop : stop;
      return ordered.slice(from, to + 1).map((entry) => ({ ...entry }));
    },
    async zRem(key, members) {
      const z = zsets.get(key);
      if (!z) return 0;
      let removed = 0;
      for (const member of members) {
        if (z.delete(member)) removed += 1;
      }
      return removed;
    },
  };
}

function sorted(z: Map<string, number>): Array<{ member: string; score: number }> {
  return Array.from(z.entries())
    .map(([member, score]) => ({ member, score }))
    .sort((a, b) => (a.score === b.score ? a.member.localeCompare(b.member) : a.score - b.score));
}
