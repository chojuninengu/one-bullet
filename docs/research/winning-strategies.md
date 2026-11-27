# Reddit Hackathon Intelligence & Winning Strategies

A data-driven breakdown of what wins Reddit Developer Platform (Devvit) hackathons, based on winners from *Games with a Hook (2026)*, *Fun and Games with Devvit Web (2025)*, and *Games & Puzzles*.

---

## 🏆 Profile of Past Devvit Winners

| Hackathon | Grand Winner / Best Daily | Winning Mechanic | Why It Won |
|---|---|---|---|
| **Games with a Hook (2026)** | **Sketchy Solutions** | Single-stroke line puzzle | 1-gesture touch control, immediate tactile feedback, zero tutorial needed. |
| **Fun and Games (2025)** | **Hexaword** | Daily word grid challenge | Deterministic daily board, Wordle-style share card, addictive replayability. |
| **Fun and Games (2025)** | **Oneline** | Path tracing | Minimalist vector art, fast 30-second loop, accessible on mobile. |
| **Games & Puzzles (2025)** | **Pixel Together** | Community canvas co-op | Reddit community collaboration, persistent subreddit canvas state. |

---

## 🎯 The 4 Golden Rules of Winning on Devvit

### 1. The 3-Second Rule (Zero Tutorial)
Reddit judges and mobile users scroll past anything requiring a paragraph of instructions.
- The screen must communicate the objective visually.
- In *One Bullet*: One shooter, targets, one pulsing arrow: "Drag to aim".

### 2. High Tactile Polish > Heavy Graphics
Games trying to render heavy 3D assets or complex sprites feel sluggish inside Reddit's mobile webview.
- Canvas-based physics, smooth 60 fps line reflections, satisfying screen shake, and manga speed lines score higher on "Delightful UX" than 3D models.
- Custom vector styling (ink on paper, high-contrast monochrome with one accent color) looks intentional, artisanal, and distinct from AI slop.

### 3. Server-Verified Determinism
Hackathon judges test for edge cases and exploitability:
- If a client can send `score: 9999` to an endpoint and top the leaderboard, it loses points for technical craft.
- By storing only the normalized aim vector (`dx, dy`) and simulating the ricochet on both client and server, the server validates every winning shot independently before writing to Redis sorted sets.

### 4. The Reddit Comment Loop (Native Virality)
The hackathon rubric specifically grades "Reddit-y" community integration:
- Winning games give players a one-click button to copy a spoiler-tagged comment card into the Reddit thread.
- Community members compare bounce angles and streaks in the post comments, driving up post engagement and upvotes.
