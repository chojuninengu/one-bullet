/**
 * One Bullet - Devvit Web server entry.
 *
 * Author / Decider: Ju-Nine
 *
 * A tiny HTTP layer over the pure server modules. The webview talks only to our
 * own `/api/` endpoints, each of which re-validates what it is given:
 *
 *   POST /api/submit-shot          validate + record a clearing shot
 *   GET  /api/leaderboard?day=N    top shots for a day
 *   POST /internal/triggers/post-delete   privacy cleanup acknowledgement
 *
 * Register the `/internal/` endpoint in devvit.json under triggers.onPostDelete.
 */

import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer, context, getServerPort } from "@devvit/web/server";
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

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, JSON_HEADERS);
  res.end(JSON.stringify(body));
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
  } catch {
    sendJson(res, 500, { error: "server-error" });
  }
});

server.listen(getServerPort());
