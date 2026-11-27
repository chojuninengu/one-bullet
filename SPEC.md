# One Bullet: Spec (v1, locked 2026-11-27)

**Target**: Reddit's Game of the Day Hackathon (Devpost, Devvit Web).  
**Hard deadline**: Dec 8, 2026, 6:00pm PST (Dec 9, 03:00 in Cameroon).  
**Our internal submit target**: Dec 8, 12:00 Cameroon time (about 15 hours of buffer).  
**Author & Decider**: Ju-Nine  

---

## Goal
A daily Reddit puzzle where you fire ONE ricocheting bullet and must clear every target in the room.

## User
A mobile Reddit scroller with 45 seconds to spare who likes Wordle-style dailies and shooter or tactical games.

## Demo Moment (Stage Directions)
- **Judge does**: Opens the demo post, taps "Take the shot", drags to aim, releases.
- **System does**: Plays a slow-motion ricochet with manga-style speed lines, and targets shatter on contact.
- **Judge sees**: A single result card showing attempts used, bounces, "better than X% of players today", the streak, and two buttons: "Share my shot" and "Best shots of the day".

## First 10 Seconds
The splash shows today's chamber silhouette and one button. In game, one pulsing arrow says "drag to aim". No wall of instructions.

## Rules
- A chamber is a room made of wall segments, with one fixed shooter position and 2 to 5 targets.
- 3 attempts per day. Each attempt fires one bullet that reflects perfectly off walls, up to a max bounce count.
- A target is cleared when the bullet passes through it. Win = all targets cleared by a single bullet.
- Score = attempts used (lower is better), tie-break by fewer bounces.
- The aim preview shows ONLY the first segment, never the bounces. The puzzle is predicting the ricochets.

## In (Max 3 Features)
1. **Daily chamber + archive**: The one-shot ricochet gameplay with bullet-time and manga FX, plus an archive of past chambers so judges can see the variety.
2. **Result card + streaks + percentile**: Backed by Redis sorted sets, and re-simulated on the server so the leaderboard cannot be faked.
3. **Community loop**: Opt-in "Share my shot" as a spoiler-tagged comment, and a "Best shots of the day" replay gallery. Shots are just aim vectors, so replays are tiny and deterministic.

## Out (The Temptations We Kill)
Auth beyond Reddit's context, realtime multiplayer, a level editor, user-made chambers, monetization, multiple themes, settings screens, publishing the app (we upload it privately), and any Call of Duty, GTA or anime assets or names.

## Visual Identity
Ink-on-paper manga panel look: off-white paper, thick black ink walls, one accent color for targets, halftone shading, and speed lines when the bullet hits something. The style comes from CSS and canvas shapes, with no stock assets. It must fit the viewport, have accessible contrast, and offer a reduced-motion option.

## Technical Rules (Non-Negotiable)
- **Deterministic sim**: Shared module used by client AND server. Only `+ - * / sqrt` and integer PRNG. NO `Math.sin/cos/atan2/random` (engines can differ in the last bit). The aim is a normalized vector, not an angle.
- **Content pipeline**: Chambers are generated offline by a solver that sweeps aim directions and keeps only rooms whose solution coverage is inside a target difficulty band. About 30 validated chambers are committed as JSON. The day index is `utcDay - launchDay`.
- **Devvit**: Splash screen opens an expanded webview. Do not rely on inline mode (experimental, reported mobile sizing bug). Redis needs the `redis` permission. Redis has no key scan and no plain sets or lists, so use sorted sets and hashes. Keep the bundle small. Deploy to a private test subreddit from day 1.
- **Privacy**: Respect Devvit rules, including deleting stored user content when it is deleted on Reddit.

## How It Maps to the Judging Criteria
| Criterion | How we address it |
|---|---|
| Delightful UX | One-gesture aiming, bullet-time payoff, one clean end card |
| Polish | Manga identity, device-matrix testing, performance budget, bug-bash |
| Reddit-y | Spoiler share comments, best-shot replays, comment-thread discussion, streak/flair-ready |
| Daily Content | Solver-validated chambers with calibrated difficulty, plus an archive |

## Success Criteria
- [ ] The demo post loads on a real iPhone and Android in the Reddit app and is playable end to end.
- [ ] 30 chambers exist, each solver-validated and each played through once by a human.
- [ ] 3 strangers complete their first shot with no instructions in under 20 seconds.
- [ ] Identical input produces identical output on client and server (golden-vector tests pass).
- [ ] Forged, replayed and wrong-day shots are rejected by the server.

## Red Flags (The 3 Things That Can Kill the Demo)
1. The Devvit deploy or webview misbehaves on mobile, so we test this FIRST.
2. Unfair or unsolvable chambers, so the solver gates all content.
3. It looks generic, which reads as AI slop, so the visual identity issue is not optional.

## Schedule (Backwards from Dec 8 Noon Cameroon Time)
| Days | Milestone | Deliverable |
|---|---|---|
| Nov 28 | M0 Smoke test | Devvit hello-world on a private test subreddit, opening on a phone, plus the sim core with tests |
| Nov 29-30 | M1 Golden path | Aim, fire, ricochet, win/lose, bullet-time on 3 hand-made chambers |
| Dec 1-2 | M2 Content | Solver, 30 validated chambers, day index, archive |
| Dec 3-4 | M3 Community | Server API, result card, streaks, share comment, best shots |
| Dec 5-6 | M4 Hardening | Onboarding test, security tests, device matrix, performance |
| Dec 7 | M5 Ship | Public demo post, Devpost text and screenshots, dry-run submit |
| Dec 8 | Buffer | Final submit by 12:00 Cameroon time |

**If we fall behind, cut in this order**: best-shots gallery, then streaks, then archive polish. Never cut onboarding, the visual identity, or the server validation.
