# One Bullet

**Elevator Pitch:** A daily manga ricochet puzzle on Reddit: one bullet, 45 seconds, zero luck. Aim once, watch deterministic ricochets clear the room, and share spoiler-free shots.

**Author / Decider:** Ju-Nine

---

## Inspiration

I wanted to combine the five-second daily ritual of Wordle with the tactile, physical payoff of tactical billiards. Scrolling through Reddit on mobile, the best daily games are the ones you understand in three seconds without reading a tutorial and immediately want to compare in the comment thread.

I designed One Bullet around a single gesture: drag, release, and watch one bullet bank off the walls to clear the room. For the visuals, I deliberately chose an ink-on-paper manga panel look drawn purely with CSS and HTML5 Canvas shapes (zero stock assets). It loads almost instantly inside a mobile Reddit webview and gives a 45-second daily loop an unmistakable, handcrafted identity.

---

## What it does

- **One bullet, three attempts:** Every day at 00:00 UTC, a new chamber unlocks. You drag once to aim, and the preview shows only the first segment (capped at 80px), never the bounces. Reading the angles is the entire puzzle.
- **Bullet-time ricochet payoff:** Releasing the shot triggers slow-motion ricochets with manga speed lines, subtle screen shake on wall impacts, and crimson ink-splatter shatters as targets clear.
- **30 solver-calibrated chambers + Archive:** Every chamber is validated offline by a 720-angle directional sweep solver and calibrated into Easy, Medium, and Hard difficulty bands. An in-game Chamber Archive lets players and judges browse all 30 rooms anytime.
- **Server-verified Redis leaderboards and streaks:** Winning shots are submitted as normalized aim vectors (`dx, dy`) and re-simulated on the Devvit server before writing to Redis sorted sets (`attempts * 100 + bounces`) and per-user streak hashes.
- **Reddit-native spoiler share cards:** One tap copies a spoiler-tagged comment card ready to paste directly into the post thread so players can compare attempts, bounces, and streaks without spoiling the solution:

```text
One Bullet: Day 04
Result: 1/3 attempts (3 bounces)
Streak: 1 day 🔥
>!🎯💥⬛⬛⬛🎯!<
```

---

## How I built it

- **Shared deterministic physics engine (`src/shared/sim.ts`):** A single pure TypeScript module runs identically on both the browser client and the Devvit server. It uses only `+`, `-`, `*`, `/`, and `Math.sqrt`, reflecting rays via `v' = v - 2(v . n)n`. Functions like `Math.sin`, `Math.cos`, `Math.atan2`, and `Math.random` are strictly banned and enforced by an automated source-scanning test so client and server never diverge by even a single floating-point bit.
- **Offline content pipeline (`src/solver/`):** A 720-direction solver sweeps each candidate chamber in 0.5-degree increments, rejects impossible or trivial rooms, and locks 30 validated daily chambers into `src/shared/dailyChambers.ts` with a UTC day index.
- **Devvit Web + Redis backend (`src/server/`):** Configured in `devvit.json` (`dist/client` webview + `dist/server/index.cjs` esbuild bundle) with `POST /api/submit-shot`, `GET /api/leaderboard`, moderator post-creation menu actions, `onAppInstall`/`onAppUpgrade` custom post hooks, and an `onPostDelete` privacy purge using scan-free Redis keys.
- **Lightweight manga canvas client (`src/client/`):** Built with Vite and HTML5 2D Canvas (`~9.6 kB` gzipped), featuring a pure auto-scaling viewport transform tested across 9 mobile/desktop aspect ratios, bounded particle lifecycles, and a reduced-motion toggle.
- **Verification:** 109 automated Vitest tests across 14 test files covering golden vectors, solver calibration, adversarial security fuzzing, viewport containment, and memory lifecycles, plus headless Playwright smoke tests.

---

## Challenges I ran into

- **Bit-identical determinism across client and server:** Because JavaScript engines can differ in the last bit on transcendental functions, I eliminated all trig and `Math.random` from the simulation, passed normalized aim vectors instead of angles, and locked trajectories with golden-vector tests.
- **Calibrating difficulty without impossible rooms:** Hand-placing targets often creates rooms that look solvable but have zero winning angles within the bounce budget. Building the 720-angle sweep solver turned level design into a verifiable pipeline where every committed chamber is guaranteed solvable.
- **Devvit proxy HTTP compliance in production:** While verifying live cloud logs after deploying to Reddit, I caught that Devvit's HTTP proxy (`fetchWebbit`) rejects Node `http.ServerResponse` JSON replies unless an explicit `Content-Length` header is set. Fixing `sendJson` with `Buffer.byteLength` resolved live trigger and API responses immediately.
- **Mobile webview ergonomics:** Preventing pull-to-refresh and text selection during drag-aiming required combining `touch-action: none`, `overscroll-behavior: none`, and a mathematically bounded viewport transform so walls and targets never clip on compact or tall phones.

---

## Accomplishments that I'm proud of

- Shipping a real, permanently hosted Devvit Web app (`one-bullet-daily` v0.1.3) running live on Reddit's cloud infrastructure with Redis leaderboards, streaks, and zero external servers.
- Achieving a `9.6 kB` gzipped interactive manga webview backed by 109 passing unit and adversarial security tests.
- Designing anti-cheat from first principles: because every shot is a tiny normalized vector, the server independently re-simulates and rejects forged, over-budget, replayed, or wrong-day submissions.

---

## What I learned

- Building natively for Reddit means designing for the comment thread from day one, not bolting social sharing on at the end.
- Isolating the Devvit SDK behind narrow TypeScript ports (`RedisLike`, `PostSubmitter`) makes server logic, security fuzzing, and privacy cleanup 100% unit-testable locally while keeping live Reddit deployment rock-solid.
- Checking live `devvit logs` immediately after deployment catches real platform constraints (like explicit `Content-Length` headers) that local mocks never expose.

---

## What's next for One Bullet

- A "Best Shots of the Day" replay gallery where players can watch the cleanest winning trajectories directly inside the post (since each replay is just a tiny `{dx, dy}` vector).
- Community user flair milestones tied to daily completion streaks.
- Expanding the solver-calibrated archive with new obstacle geometries and weekly themed challenge packs.

---

## Live Links & Built With

- **Live Demo Post:** https://www.reddit.com/r/one_bullet_daily_dev/comments/1ya99hs/
- **Demo Video (56s):** https://youtu.be/PNvApNjAeUU
- **Devvit App Page:** https://developers.reddit.com/apps/one-bullet-daily
- **Test Subreddit:** https://www.reddit.com/r/one_bullet_daily_dev
- **GitHub Repository (MIT):** https://github.com/chojuninengu/one-bullet
- **Built With:** TypeScript, Devvit, Redis, HTML5 Canvas, Vite, Vitest, Playwright
