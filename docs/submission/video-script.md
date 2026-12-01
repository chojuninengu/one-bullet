# One Bullet - 55-Second Demo Video Script

**Speaker:** Ju-Nine
**Target Length:** 55 seconds (safely under Reddit's 1-minute demo cap)
**Format:** Screen recording of the live Reddit post with natural voiceover
**Live Post URL:** https://www.reddit.com/r/one_bullet_daily_dev/comments/1ya99hs/
**Capture:** Vertical 1080x1920 (Reddit mobile app or phone-sized browser window at 390x844)
**Author / Decider:** Ju-Nine

---

## Pre-record Checklist

- Open the live Reddit post in `r/one_bullet_daily_dev`: `https://www.reddit.com/r/one_bullet_daily_dev/comments/1ya99hs/`.
- Confirm the post loads directly from Reddit (`one-bullet-daily` v0.1.3, no local dev server needed).
- Practice one clean clearing angle on today's chamber so the shot clears smoothly on camera.
- Keep cursor/touch movements slow and deliberate so the bullet-time ricochet reads clearly.
- Total spoken length is ~135 words (~52 to 55 seconds at a natural, unhurried pace).

---

## 0:00 to 0:10 - Hook (Live on Reddit)

**VO:** "This is One Bullet. A daily manga ricochet puzzle built natively for Reddit: one bullet, forty-five seconds, zero luck."

**On screen:**
- 0:00 Start directly on the live Reddit post in `r/one_bullet_daily_dev`.
- 0:03 Expand the game view. Show the clean ink-on-paper chamber, HUD (`AMMO 3 / 3`), and pulsing `DRAG TO AIM`.
- 0:07 Begin dragging. Show the ink aim arrow stopping at 80px (first segment only, no bounce preview).

---

## 0:10 to 0:30 - The Ricochet Payoff

**VO:** "Drag once to aim. The preview never shows a bounce, so reading the walls is the whole puzzle. Release, and bullet time kicks in as one deterministic shot banks off the walls and shatters every target in the room."

**On screen:**
- 0:12 Release the drag. Let bullet-time slow motion breathe.
- 0:15 First wall impact: manga speed lines flash and subtle screen shake triggers.
- 0:19 Second wall bounce and target hits: crimson ink splatters shatter every target.
- 0:24 Result card snaps in: `CHAMBER CLEARED`, attempts, bounces, streak, and daily percentile from Redis.

**Direction:** Do not rush the slow-motion arc. The bounce payoff is the star of the video.

---

## 0:30 to 0:45 - Reddit Community Loop and Archive

**VO:** "Tap Share My Shot to copy a spoiler-tagged comment card: your score stays visible, while the ricochet path stays hidden behind Reddit spoiler tags. Every day unlocks a new solver-validated room, with thirty calibrated chambers in the archive."

**On screen:**
- 0:31 Tap `SHARE MY SHOT`. Show the `COPIED TO CLIPBOARD` toast.
- 0:34 Paste the spoiler-tagged card into the Reddit comment box under the post so judges see the live spoiler markup.
- 0:39 Open `CHAMBER ARCHIVE` briefly and scroll across the 30 Easy, Medium, and Hard daily chambers.

---

## 0:45 to 0:55 - Architecture and Wrap

**VO:** "Under the hood, client and Devvit server share one deterministic TypeScript engine with zero trig or random calls, so the server re-simulates every winning shot before updating Redis leaderboards. One bullet, one gesture, built for Reddit."

**On screen:**
- 0:45 Fire one quick trick shot in a second archive chamber (for visual variety).
- 0:52 Hold cleanly on the cleared result card (or a crisp end title card: `One Bullet - Built with Devvit Web, TypeScript & Redis`).

---

## Quick Reminders

- Keep total runtime strictly under 60 seconds (52 to 57 seconds is the sweet spot).
- Record on the real Reddit post so judges immediately see it running live inside Reddit.
- Never show a bounce line in the aim preview; the first-segment-only rule is a core feature.
