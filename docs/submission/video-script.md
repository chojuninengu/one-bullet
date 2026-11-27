# One Bullet - 90-Second Demo Video Script

**Speaker:** Ju-Nine
**Length:** 90 seconds
**Format:** screen capture of the live game with voiceover, plus two short overlay cards
**Capture:** 1080x1920 vertical (phone-framed, Reddit feed native). Record on a real device or a phone-sized browser window at 390x844.
**Author / Decider:** Ju-Nine

---

## Pre-record Checklist

- Run `npm run dev` and open the game; confirm the chamber shows `DAY 01: THE ANGLE`.
- Have a known winning drag ready so the demo shot clears on the first attempt.
- Turn sound design on: a soft whoosh on fire, a sharp tick per wall hit, a crack on target break.
- Pre-open a Reddit comment box in a second window to paste the share card live.
- Keep the cursor large and visible; move slowly on camera.
- Total spoken words are about 240, which lands at roughly 90 seconds at a natural pace. Do not rush.

---

## 0:00 to 0:15 - Hook

**VO:** "This is One Bullet. A daily puzzle on Reddit where you get one shot, one bullet, and forty-five seconds to clear the room. No luck. Only angles."

**On screen:**
- 0:00 Cold open on the inline post splash: ink on paper, one chamber silhouette, one button reading `TAKE THE SHOT`. Hold for a beat.
- 0:03 Tap. The webview expands to full screen. HUD shows `DAY 01: THE ANGLE` and `AMMO 3 / 3`.
- 0:06 A pulsing crimson ring on the shooter, one line pulsing: `DRAG TO AIM`.
- 0:09 Drag and hold. An ink arrow extends up to 80px from the shooter and stops at the first wall.

**Direction:** Let the interface breathe. Do not explain the controls on screen, the game already does.

---

## 0:15 to 0:45 - Gameplay Demo and Ricochet Payoff

**VO:** "Aim is a single drag. The preview shows only the first segment, never the bounce. Release, and time slows down while the bullet does the rest. Watch it bank off the right wall, then the top wall, and thread both targets in one shot. That ricochet is not luck. The physics is deterministic and it is re-simulated on the server, so the shot you aimed is the shot that happens, on every device."

**On screen:**
- 0:17 Release the shot. Bullet time engages. Follow the bullet with the frame.
- 0:21 First wall hit: speed lines crack, subtle screen shake.
- 0:25 Second wall hit: another impact burst.
- 0:28 The bullet crosses both targets. Ink splatter, targets shatter.
- 0:31 Result card lands: `CHAMBER CLEARED`, attempts `1`, bounces `2`, streak `1`, "better than 100% of players today".
- 0:36 Fire a deliberate miss to show the `AMMO 2 / 3` counter and a second attempt, then clear it.

**Direction:** Slow, deliberate cursor movement. The payoff is the slow-motion arc, do not cut away early.

---

## 0:45 to 1:15 - Reddit Integration and Spoiler Cards

**VO:** "The result card is built for the thread. One tap copies a spoiler-tagged comment card: the numbers stay visible to compare, and the actual ricochet line stays hidden behind a spoiler tag so nobody gets spoiled. Scores go to a per-day Redis leaderboard, ranked by attempts and then by bounces. Streaks carry across days. And because every shot is just an aim vector, the server can replay any win to prove it is real."

**On screen:**
- 0:47 Open the `CHAMBER ARCHIVE` and scroll the 30 calibrated chambers.
- 0:53 Tap `SHARE MY SHOT`. Toast: `COPIED TO CLIPBOARD`.
- 0:56 Paste into the Reddit comment box. Show the spoiler tag collapsing the ricochet line.
- 1:02 Cut to a compact overlay card titled "Server-verified" listing: re-simulated shots, sorted-set leaderboard, streaks in Redis, privacy purge on post delete.
- 1:08 Return to the game on a different day (`DAY 07`) to show daily variety.

**Direction:** Keep the paste real, not simulated. Judges notice when the comment loop is faked.

---

## 1:15 to 1:30 - Technical Architecture and Wrap

**VO:** "Under the hood it is one deterministic TypeScript engine shared by the canvas client and the Devvit server. Only plus, minus, times, divide, and square root. No trig, no random, so client and server agree bit for bit. Around it: 30 solver-calibrated chambers, 105 tests, and a ten kilobyte webview. One bullet, one gesture, zero luck. Built for Reddit."

**On screen:**
- 1:17 Overlay card "How it works": shared sim, Devvit Web, Redis sorted sets, Vite canvas client.
- 1:24 Quick montage of three chambers clearing, one frame each.
- 1:28 End card: `One Bullet`, tagline, `TypeScript, Devvit, Redis, HTML5 Canvas, Vite, Vitest, Playwright`.

**Direction:** Land the last line on a beat and hold the end card for two seconds.

---

## Do Not

- Do not narrate the controls in the Hook; the pulsing arrow is the tutorial.
- Do not reveal a bounce in the aim preview at any point; the preview is first-segment only.
- Do not show a loading spinner or a lag frame; trim to the tightest run.
- Do not exceed 92 seconds; the Devpost limit is a ceiling, not a target.
