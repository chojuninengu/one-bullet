# 💥 One Bullet (Ricochet Daily Ops)

> **Reddit Game of the Day Hackathon 2026 Submission**  
> **Platform**: Reddit Developer Platform (Devvit Web + Redis)  
> **Target Prize**: Best Daily Game ($15,000 Cash)  
> **Architect & Decider**: Ju-Nine  
> **Status**: Phase 1 Complete (Locked Spec) &bull; Phase 2 In Progress  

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
├── index.html                        # Vite game shell (HUD, end card, canvas)
├── vite.config.ts                    # Minimal Vite config (dev server + build)
├── package.json                      # Scripts (dev, build, test, typecheck) and dev tooling
├── tsconfig.json                     # Strict TypeScript config
├── public/
│   └── favicon.svg                   # Manga bullet mark, no stock assets
├── src/
│   ├── shared/
│   │   ├── sim.ts                    # Deterministic shared ricochet simulation (client + server)
│   │   ├── sim.test.ts               # Engine suite: reflection, multi-bounce, limits, invariants
│   │   ├── chambers.ts               # Three hand-crafted, human-solvable M1 chambers
│   │   └── chambers.test.ts          # Structure, solvability sweep, and golden-vector locks
│   └── client/
│       ├── main.ts                   # Manga canvas client: aim, fire, bullet-time, end card
│       └── style.css                 # Ink-on-paper visual identity
└── docs/
    └── research/
        └── winning-strategies.md     # Competitive analysis of past Devvit hackathon winners
```

---

## 📅 Delivery Milestones (Deadline: Dec 8, 2026)

| Milestone | Target Date | Status | Deliverable |
|---|---|---|---|
| **M0: Smoke Test** | Nov 28 | 🟡 Sim done, Devvit pending | Deterministic sim core with unit tests (done); Devvit hello-world in private test subreddit (pending) |
| **M1: Golden Path** | Nov 29-30 | 🟢 Done | Aim, fire, ricochet, win/lose, bullet-time on 3 hand-crafted chambers |
| **M2: Content Pipeline** | Dec 1-2 | ⚪ Queued | Chamber solver + 30 validated chambers committed as JSON |
| **M3: Community & Redis**| Dec 3-4 | ⚪ Queued | Devvit Redis leaderboards, streaks, and Reddit comment card generation |
| **M4: Hardening** | Dec 5-6 | ⚪ Queued | Onboarding test, mobile device matrix verification, performance audit |
| **M5: Ship & Submit** | Dec 7-8 | ⚪ Queued | Public demo post in subreddit, Devpost submission packaging, final buffer |
