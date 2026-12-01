# 💥 One Bullet (Ricochet Daily Ops)

> **Reddit Game of the Day Hackathon 2026 Submission**  
> **Platform**: Reddit Developer Platform (Devvit Web + Redis)  
> **Target Prize**: Best Daily Game ($15,000 Cash)  
> **Architect & Decider**: Ju-Nine  
> **Status**: M0-M5 Complete &bull; Live on Reddit as `one-bullet-daily` v0.1.3  
> **Live Demo Post**: https://www.reddit.com/r/one_bullet_daily_dev/comments/1ya99hs/  
> **Demo Video (56s)**: https://youtu.be/PNvApNjAeUU  
> **Devvit App Page**: https://developers.reddit.com/apps/one-bullet-daily  

## Quickstart

```bash
npm install
npm run dev        # play locally at http://localhost:5173
npm test           # 109 unit tests
npm run build      # dist/client (webview) + dist/server (Devvit server)
```

---

## 🎯 Overview

**One Bullet** is a tactile, daily tactical ricochet puzzle designed specifically for the mobile Reddit feed.

Every day at 00:00 UTC, a new solver-validated tactical chamber unlocks. You are given **ONE bullet** and must clear every target in the room by predicting bouncing angles off ink-styled walls.

- **Gesture**: Single drag-to-aim with bullet-time slow motion on release.
- **Visuals**: High-contrast manga ink-on-paper aesthetic with dynamic speed lines and screen shake.
- **Backend**: Deterministic physics simulation re-verified on the server, backed by Devvit's native Redis sorted sets for sub-second leaderboards and streak tracking.
- **Community**: One-click spoiler-tagged Reddit comment card sharing.

---

## 📂 Project Structure

```
03-reddit-game-2026/
├── SPEC.md                           # Locked v1 spec with rules, constraints, and schedule
├── README.md                         # Project roadmap and quickstart
├── devvit.json                       # Devvit app config: post/server dirs, redis permission, triggers
├── index.html                        # Vite game shell (HUD, end card, archive, share, canvas)
├── vite.config.ts                    # Vite client build into dist/client for the webview
├── package.json                      # Scripts (dev, build, clean, test, typecheck) and dev tooling
├── tsconfig.json                     # Strict TypeScript config
├── public/
│   └── favicon.svg                   # Manga bullet mark, no stock assets
├── src/
│   ├── shared/
│   │   ├── sim.ts / sim.test.ts      # Deterministic ricochet engine (client + server)
│   │   ├── chambers.ts               # M1 hand-crafted chambers + barrel helpers
│   │   ├── chambers.test.ts          # Structure, solvability sweep, golden-vector locks
│   │   ├── dailyChambers.ts          # 30 solver-validated daily chambers + UTC day index
│   │   ├── rules.ts                  # Shared constants (attempts, rotation length)
│   │   ├── streak.ts / streak.test.ts# Pure streak rule (server + offline client)
│   │   ├── shareCard.ts / .test.ts   # Spoiler-tagged Reddit share card
│   │   └── api.ts                    # Typed client/server API contract
│   ├── solver/
│   │   ├── solver.ts / solver.test.ts# Offline coverage solver + difficulty bands
│   │   └── generate30.ts             # Regenerates the committed 30-day suite
│   ├── client/
│   │   ├── main.ts                   # Manga canvas client: aim, fire, bullet-time, share
│   │   ├── viewport.ts / .test.ts    # Pure auto-scaling transform + device matrix tests
│   │   ├── fx.ts / fx.test.ts        # Bounded ink-splatter + speed-line lifecycle
│   │   ├── timer.ts / timer.test.ts  # Replacing toast timer (no leaks on rapid clicks)
│   │   └── style.css                 # Ink-on-paper visual identity
│   └── server/
│       ├── index.ts                  # Devvit Web server entry (/api + /internal routes)
│       ├── devvitRedis.ts            # Devvit redis client -> RedisLike adapter
│       ├── redisPort.ts              # RedisLike port + scan-free key builders
│       ├── shotValidator.ts / .test.ts  # Server re-simulation of submitted shots
│       ├── leaderboard.ts / .test.ts    # Redis sorted-set daily leaderboard
│       ├── streak.ts / .test.ts         # Redis hash streak storage
│       ├── scoring.ts / scoring.test.ts # Score packing + percentile math
│       ├── submitShot.ts / .test.ts     # Validate + record + share-card orchestration
│       ├── privacy.ts                    # onPostDelete cleanup of boards + streaks
│       ├── security.test.ts              # Adversarial fuzzing of /api/submit-shot
│       └── testing/                  # In-memory Redis fake + solver helper
└── docs/
    ├── research/
    │   └── winning-strategies.md     # Competitive analysis of past Devvit hackathon winners
    └── submission/
        ├── devpost-pitch.md          # Devpost submission copy (tagline, stage directions, build)
        └── video-script.md           # 55-second stage-direction demo script for Ju-Nine
```

---

## Devvit wiring

`devvit.json` targets the Devvit Web config schema:

- `name` = `one-bullet-daily` (App Directory slug; `one-bullet` was taken).
- `post.dir` = `dist/client` (the Vite webview bundle), entry `index.html` (`height: "tall"`).
- `server.dir` = `dist/server`, entry `index.cjs` (esbuild bundle of `src/server`).
- `permissions.redis` = `true` for leaderboards and streaks; `permissions.reddit` = `true` for custom post creation.
- `triggers` = `onAppInstall`, `onAppUpgrade` (idempotent post creation), and `onPostDelete` (privacy cleanup).
- `menu.items` = moderator action "Create One Bullet Post" (`/internal/menu/post-create`).

- Live Demo Post: https://www.reddit.com/r/one_bullet_daily_dev/comments/1ya99hs/
- Demo Video (56s): https://youtu.be/PNvApNjAeUU
- Live App Page: https://developers.reddit.com/apps/one-bullet-daily
- Test Subreddit: https://www.reddit.com/r/one_bullet_daily_dev

The client posts winning shots to `POST /api/submit-shot`, which re-runs the
shared engine server-side before anything is written to Redis.

---

## 📅 Delivery Milestones (Deadline: Dec 8, 2026)

| Milestone | Target Date | Status | Deliverable |
|---|---|---|---|
| **M0: Smoke Test** | Nov 28 | 🟢 Done | Deterministic sim core with tests; Devvit scaffold landed in M3 |
| **M1: Golden Path** | Nov 29-30 | 🟢 Done | Aim, fire, ricochet, win/lose, bullet-time on 3 hand-crafted chambers |
| **M2: Content Pipeline** | Dec 1-2 | 🟢 Done | Directional solver + 30 validated daily chambers + UTC day index + archive |
| **M3: Community & Redis**| Dec 3-4 | 🟢 Done | Devvit Web server, Redis leaderboards, streaks, spoiler share card |
| **M4: Hardening** | Dec 5-6 | 🟢 Done | Adversarial security fuzzing, device-matrix transform tests, FX/timer memory audit |
| **M5: Ship & Submit** | Dec 7-8 | 🟢 Shipped | Devpost pitch + 56s demo video; `one-bullet-daily` v0.1.3 live on r/one_bullet_daily_dev |
