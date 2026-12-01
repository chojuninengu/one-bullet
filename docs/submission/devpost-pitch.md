# One Bullet

**Tagline:** A daily manga ricochet puzzle on Reddit: one bullet, 45 seconds, zero luck.

**Author / Decider:** Ju-Nine

---

## Elevator Pitch and Stage Directions (the first 15 seconds)

This is exactly what a judge experiences, second by second.

- **0:00** The judge opens the demo post. The inline splash is one manga panel: today's chamber silhouette in ink on paper, a single crimson target, and one button. No instructions, no menu, no wall of text.
- **0:03** Tap. The webview expands full screen. The HUD reads `DAY 01: THE ANGLE` and `AMMO 3 / 3`. A pulsing crimson ring sits on the shooter and one line pulses: `DRAG TO AIM`.
- **0:06** The judge drags anywhere. An ink arrow up to 80px long extends from the shooter. It shows only the first segment, never a single ricochet. Reading the walls is the whole game.
- **0:09** Release. The arrow becomes a bullet. Everything goes into bullet time.
- **0:11** The bullet banks off the right wall, then the top wall. Manga speed lines crack on each impact and the frame gives a short shake.
- **0:13** The shot threads both targets. Ink splatters outward and the targets shatter.
- **0:15** A single clean result card: `CHAMBER CLEARED`, attempts `1`, bounces `2`, streak `1`, "better than 100% of players today", plus `SHARE MY SHOT` and `CHAMBER ARCHIVE`. One tap copies a spoiler-tagged comment card ready to paste into the thread.

Zero luck. The shot the judge aimed is the shot that happens, on every device, because the physics is deterministic and re-simulated on the server.

---

## Inspiration

We wanted the Wordle feeling with a tactile, physical payoff: a five-second daily ritual that people compare in the comments, but with the satisfying clack of tactical billiards instead of letters. Past Devvit winners all share one trait, a single gesture that reads instantly and feels good. So we built around one gesture: drag, release, watch a bullet do something clever. The ink-on-paper manga look is a deliberate anti-slop choice. It costs nothing to render (CSS and canvas shapes only, no stock assets) and it makes a 45-second loop feel like a collectible panel.

---

## What It Does

- **One bullet, three attempts.** A daily chamber locks in at 00:00 UTC. Each attempt fires one bullet that reflects perfectly off the walls up to a bounce budget. You clear the room when the bullet passes through every target in a single shot.
- **Deterministic reflections.** The aim is a normalized vector, not an angle. The bullet path is fully reproducible, so the puzzle is skill and prediction, never engine luck.
- **30 solver-calibrated chambers.** An offline solver sweeps 720 directions (0.5 degree steps) per room and keeps only chambers whose solution coverage lands in a target difficulty band: Easy 4 to 12 percent, Medium 1.5 to 4 percent, Hard 0.3 to 1.5 percent. The day index is `utcDay - launchDay`. A built-in archive lets the judge flip through all 30.
- **Server-verified leaderboards.** Scores live in Redis sorted sets scored `attempts * 100 + bounces`, so fewer attempts always wins and fewer bounces breaks the tie. The server re-runs the shared engine on every submitted shot, so a forged, replayed, or wrong-day result is rejected and the board cannot be faked.
- **Streaks.** Consecutive-day clears are tracked per player in a Redis hash and shown on the result card.
- **Reddit-native sharing.** One tap copies a spoiler-tagged comment card: visible numbers for bragging, the ricochet line hidden behind a spoiler tag so it never ruins the puzzle.

The share card looks like this:

```
One Bullet: Day 07
Result: 2/3 attempts (4 bounces)
Streak: 3 days 🔥
>!🎯💥⬛⬜🎯!<
```

---

## How We Built It

- **Shared deterministic engine (`src/shared/sim.ts`).** One TypeScript module runs on both the browser client and the Devvit server. It uses only `+`, `-`, `*`, `/`, and `Math.sqrt`. Expressions such as `Math.sin`, `Math.cos`, `Math.atan2`, and `Math.random` are banned outright, because engines can diverge in the last bit and that would fork client and server results. Reflection uses the vector formula `v' = v - 2 (v . n) n`. A source-scanning test fails the build if a forbidden function ever appears.
- **Devvit Web.** `devvit.json` points `post.dir` at the Vite webview bundle (`dist/client`) and `server.dir` at an esbuild CJS bundle (`dist/server/index.cjs`). The server exposes `POST /api/submit-shot`, `GET /api/leaderboard`, and an `onPostDelete` privacy trigger.
- **Redis with no key scan.** Sorted sets for daily boards, hashes for per-day best scores and streaks, and bounded key builders (`ob:lb:DD`, `ob:day:DD`, `ob:streak:<user>`). Player data is purgeable without a scan.
- **Vite canvas client.** A single canvas draws walls as thick ink strokes, targets as crimson discs, and effects with an integer PRNG so even the cosmetics are reproducible. The camera transform is a pure function, tested across phone and tablet aspect ratios.
- **Vitest + Playwright.** 109 unit tests across 14 files, plus a headless browser smoke test that clears real chambers through real pointer drags.

---

## Challenges

- **Bit-identical floating point across platforms.** The core risk was client and server disagreeing by one ULP, which would let a winning shot fail server validation. We removed every transcendental function from the hot path, restricted the aim to arithmetic on a vector, and locked the output with golden-vector tests. The server literally re-runs the same function the browser ran.
- **Difficulty calibration without trigonometry in the engine.** The engine cannot use `Math.sin` or `Math.cos`, but the offline solver can. We sweep 720 directions in the solver, measure the clearing rate, and classify each room, then commit only rooms inside a band. That keeps the runtime deterministic while still giving us calibrated content.
- **Aim preview that cannot spoil the puzzle.** The preview is capped at 80px and clipped to the first wall, so it can never reveal a bounce, but it still feels responsive.
- **Server trust.** The client is untrusted. Beyond the engine re-run, we fuzzed the endpoint with `NaN`, `Infinity`, subnormal and giant magnitudes, missing and extra fields, wrong-day indices, fabricated wins, shots that only clear if the bounce budget is exceeded, and SQL/XSS-style user ids. Every one is rejected or stored inertly.
- **Mobile webview behavior.** `touch-action: none`, `overscroll-behavior: none`, and user-select suppression keep drag-aiming from triggering pull-to-refresh or text selection. The transform guarantees no wall, shooter, or target ever clips, verified across nine viewports from 360x640 up to 1440x900.

---

## Accomplishments and What We Learned

- **A self-contained deterministic sim.** The same pure module powers gameplay and anti-cheat, and the golden vectors prove it byte for byte.
- **Content that gates itself.** The solver is the gate. Nothing impossible or trivial ships, because the pipeline rejects it before commit.
- **A security posture instead of a security afterthought.** Forged, replayed, wrong-day, over-budget, and hostile-input shots are all covered by tests, not vibes.
- **Polish that is cheap to run.** The entire interactive webview bundle is about 10 kB gzipped, which matters inside a mobile Reddit webview.
- **What we would do next.** A "best shots of the day" replay gallery (shots are just aim vectors, so replays are tiny), flair integration for streaks, and a larger calibrated archive.

---

## Judging Criteria Map

| Criterion | How One Bullet addresses it |
|---|---|
| Delightful UX | One gesture to aim, bullet-time ricochet payoff, one clean result card |
| Polish | Ink-on-paper manga identity, 60fps canvas, device matrix, reduced-motion support |
| Reddit-native | Spoiler-tagged share cards, streaks, per-day leaderboards, comment-thread discussion |
| Daily Content | 30 solver-calibrated chambers, a UTC day index, and an in-app archive |

---

## Built With

TypeScript, Devvit, Redis, HTML5 Canvas, Vite, Vitest, Playwright.

---

## Build, Test, Run

```bash
npm install
npm test          # 109 unit tests
npm run dev       # play locally at http://localhost:5173
npm run build     # dist/client (webview) + dist/server (Devvit server)
npx devvit upload # publish a private version to the App Directory
```

Package status: shipped and verified live on Reddit's cloud infrastructure. **v0.1.3** is uploaded and permanently installed as `one-bullet-daily` on `r/one_bullet_daily_dev` with live Redis persistence and zero server errors.

- Live Demo Post: https://www.reddit.com/r/one_bullet_daily_dev/comments/1ya99hs/
- Demo Video (56s): https://youtu.be/PNvApNjAeUU
- App page: https://developers.reddit.com/apps/one-bullet-daily
- Test subreddit: https://www.reddit.com/r/one_bullet_daily_dev
- GitHub repository (MIT): https://github.com/chojuninengu/one-bullet
