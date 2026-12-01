/**
 * One Bullet - Devvit Web server entry.
 *
 * Author / Decider: Ju-Nine
 *
 * A tiny HTTP layer over the pure server modules. The webview talks only to our
 * own `/api/` endpoints, each of which re-validates what it is given:
 *
 *   POST /api/submit-shot                 validate + record a clearing shot
 *   GET  /api/leaderboard?day=N           top shots for a day
 *   POST /internal/on-app-install         auto-spawn initial playable post
 *   POST /internal/on-app-upgrade         ensure playable post exists on upgrade
 *   POST /internal/menu/post-create       moderator menu action to create a post
 *   POST /internal/triggers/post-delete   privacy cleanup acknowledgement
 *
 * All `/internal/` endpoints are registered in devvit.json.
 */

import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer, context, getServerPort, reddit } from "@devvit/web/server";
import { LEADERBOARD_PATH, SUBMIT_SHOT_PATH } from "../shared/api.js";
import type {
  LeaderboardResponse,
  SubmitShotRequest,
  SubmitShotResponse,
} from "../shared/api.js";
import { devvitRedisClient } from "./devvitRedis.js";
import { submitShot } from "./submitShot.js";
import { getTopScores } from "./leaderboard.js";
import { handlePostDelete, type PostDeletePayload } from "./privacy.js";
import { createGamePost, ensureInitialPost } from "./postCreator.js";

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": String(Buffer.byteLength(payload, "utf8")),
  });
  res.end(payload);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const text = Buffer.concat(chunks).toString("utf8");
  if (text.length === 0) return {};
  return JSON.parse(text) as unknown;
}

function currentUserId(): string {
  return context.userId ?? "anonymous";
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "https://one-bullet.invalid");
    const method = req.method ?? "GET";

    if (method === "POST" && url.pathname === SUBMIT_SHOT_PATH) {
      const body = (await readJson(req)) as SubmitShotRequest;
      const result: SubmitShotResponse = await submitShot(
        { redis: devvitRedisClient(), userId: currentUserId() },
        body
      );
      sendJson(res, 200, result);
      return;
    }

    if (method === "GET" && url.pathname === LEADERBOARD_PATH) {
      const day = Number.parseInt(url.searchParams.get("day") ?? "-1", 10);
      const entries = await getTopScores(devvitRedisClient(), day, 10);
      const response: LeaderboardResponse = { dayIndex: day, total: entries.length, entries };
      sendJson(res, 200, response);
      return;
    }

    if (
      method === "POST" &&
      (url.pathname === "/internal/on-app-install" || url.pathname === "/internal/on-app-upgrade")
    ) {
      const subredditName = context.subredditName;
      if (!subredditName) {
        sendJson(res, 400, { status: "error", message: "subredditName missing from context" });
        return;
      }
      const outcome = await ensureInitialPost(reddit, devvitRedisClient(), subredditName);
      console.log(
        `One Bullet ${url.pathname}: created=${outcome.created} postId=${outcome.postId} url=${outcome.url ?? "existing"}`
      );
      sendJson(res, 200, {
        status: "ok",
        message: outcome.created
          ? `Created initial One Bullet post ${outcome.postId} in r/${subredditName}`
          : `Initial One Bullet post ${outcome.postId} already exists in r/${subredditName}`,
        postId: outcome.postId,
        url: outcome.url,
      });
      return;
    }

    if (method === "POST" && url.pathname === "/internal/menu/post-create") {
      const subredditName = context.subredditName;
      if (!subredditName) {
        sendJson(res, 200, { showToast: "Unable to determine subreddit name." });
        return;
      }
      const post = await createGamePost(reddit, subredditName);
      console.log(`One Bullet menu post-create: postId=${post.id} url=${post.url}`);
      sendJson(res, 200, {
        navigateTo: post.url,
      });
      return;
    }

    if (method === "POST" && url.pathname === "/internal/triggers/post-delete") {
      // Privacy: purge the deleted post author's leaderboard and streak state.
      let payload: PostDeletePayload = {};
      try {
        payload = (await readJson(req)) as PostDeletePayload;
      } catch {
        payload = {};
      }
      await handlePostDelete(devvitRedisClient(), payload);
      sendJson(res, 200, { status: "ok" });
      return;
    }

    sendJson(res, 404, { error: "not-found" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "server-error";
    console.error("One Bullet server error:", message);
    sendJson(res, 500, { error: "server-error", message });
  }
});

server.listen(getServerPort());
