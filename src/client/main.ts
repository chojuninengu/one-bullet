/**
 * One Bullet - interactive manga canvas client (Milestone 1).
 *
 * Author / Decider: Ju-Nine
 *
 * Visual identity: off-white ink-wash paper, thick jet-black walls, one crimson
 * accent for targets. Controls: drag anywhere to aim, release to fire. The aim
 * preview shows ONLY the first segment (capped at 80px) and never the ricochet.
 * Firing runs the shared deterministic engine and plays a bullet-time ricochet
 * with speed lines, screen shake, and ink-splatter target breaks.
 *
 * The only randomness here is a small integer PRNG for cosmetic FX, so the whole
 * client stays free of Math.random as well.
 */

import { CHAMBERS, getUtcDayIndex } from "../shared/chambers.js";
import { simulateShot } from "../shared/sim.js";
import type { Chamber, Point, SimulationResult, Vector } from "../shared/sim.js";
import { MAX_ATTEMPTS } from "../shared/rules.js";
import { buildShareCard } from "../shared/shareCard.js";
import { computeStreak, EMPTY_STREAK } from "../shared/streak.js";
import type { StreakState } from "../shared/streak.js";
import { SUBMIT_SHOT_PATH } from "../shared/api.js";
import type { SubmitShotRequest, SubmitShotResponse } from "../shared/api.js";
import "./style.css";

const PAPER = "#f7f4ea";
const INK = "#111111";
const CRIMSON = "#e63946";
const PREVIEW_PX = 80;
const LOCAL_STREAK_KEY = "ob:streak";

function loadLocalStreak(): StreakState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STREAK_KEY);
    if (!raw) return { ...EMPTY_STREAK };
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    return {
      lastDay: typeof parsed.lastDay === "number" ? parsed.lastDay : -1,
      streak: typeof parsed.streak === "number" ? parsed.streak : 0,
      best: typeof parsed.best === "number" ? parsed.best : 0,
    };
  } catch {
    return { ...EMPTY_STREAK };
  }
}

function saveLocalStreak(state: StreakState): void {
  try {
    window.localStorage.setItem(LOCAL_STREAK_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable (private mode); offline streak is best-effort.
  }
}

type Phase = "aiming" | "firing" | "cleared" | "failed";

type FX =
  | { kind: "line"; x: number; y: number; dx: number; dy: number; len: number; life: number; max: number }
  | { kind: "particle"; x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; color: string };

interface Transform {
  scale: number;
  offsetX: number;
  offsetY: number;
  minX: number;
  minY: number;
}

/** Small deterministic PRNG (mulberry32). Cosmetic only; keeps FX reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Triangle wave in [0, 1] without any trig. */
function tri(time: number, period: number): number {
  const x = (time % period) / period;
  return x < 0.5 ? x * 2 : 2 - x * 2;
}

function normalize(v: Vector): Vector {
  const len = Math.sqrt(v.x * v.x + v.y * v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

/** Distance from `origin` to the first wall hit along a unit direction. */
function firstWallDistance(chamber: Chamber, origin: Point, dir: Vector): number {
  let best = Infinity;
  for (const w of chamber.walls) {
    const vx = w.p2.x - w.p1.x;
    const vy = w.p2.y - w.p1.y;
    const denom = dir.x * vy - dir.y * vx;
    if (denom > -1e-9 && denom < 1e-9) continue;
    const wx = w.p1.x - origin.x;
    const wy = w.p1.y - origin.y;
    const t = (wx * vy - wy * vx) / denom;
    const u = (wx * dir.y - wy * dir.x) / denom;
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 && t < best) best = t;
  }
  return best;
}

const CHAMBER_DIFFICULTIES: Record<string, "EASY" | "MEDIUM" | "HARD"> = {
  "day-01-the-angle": "EASY",
  "day-02-crossfire": "EASY",
  "day-03-pocket-bank": "EASY",
  "day-04-refraction": "MEDIUM",
  "day-05-corner-pocket": "EASY",
  "day-06-dual-strike": "EASY",
  "day-07-center-stage": "MEDIUM",
  "day-08-the-funnel": "MEDIUM",
  "day-09-wide-alley": "EASY",
  "day-10-springboard": "MEDIUM",
  "day-11-double-bank": "MEDIUM",
  "day-12-corridor-sweep": "MEDIUM",
  "day-13-diamond-bank": "HARD",
  "day-14-split-decision": "HARD",
  "day-15-the-zigzag": "HARD",
  "day-16-slanted-deflector": "EASY",
  "day-17-box-divide": "HARD",
  "day-18-rebound-cross": "HARD",
  "day-19-the-perch": "HARD",
  "day-20-switchback": "MEDIUM",
  "day-21-the-needle": "MEDIUM",
  "day-22-triple-rebound": "MEDIUM",
  "day-23-sniper-alley": "MEDIUM",
  "day-24-blind-bank": "MEDIUM",
  "day-25-pinball-gate": "MEDIUM",
  "day-26-ghost-angle": "MEDIUM",
  "day-27-the-labyrinth": "HARD",
  "day-28-zero-tolerance": "MEDIUM",
  "day-29-quad-bank": "MEDIUM",
  "day-30-the-masterpiece": "HARD",
};

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly elName = el<HTMLSpanElement>("chamberName");
  private readonly elAmmo = el<HTMLSpanElement>("ammo");
  private readonly elHint = el<HTMLDivElement>("hint");
  private readonly elCard = el<HTMLDivElement>("card");
  private readonly elTitle = el<HTMLHeadingElement>("cardTitle");
  private readonly elSubtitle = el<HTMLParagraphElement>("cardSubtitle");
  private readonly elAttempts = el<HTMLElement>("statAttempts");
  private readonly elBounces = el<HTMLElement>("statBounces");
  private readonly elNext = el<HTMLButtonElement>("nextBtn");
  private readonly elMotion = el<HTMLButtonElement>("motionToggle");
  private readonly elArchiveBtn = el<HTMLButtonElement>("archiveBtn");
  private readonly elCardArchiveBtn = el<HTMLButtonElement>("cardArchiveBtn");
  private readonly elCloseArchiveBtn = el<HTMLButtonElement>("closeArchiveBtn");
  private readonly elArchiveModal = el<HTMLDivElement>("archiveModal");
  private readonly elArchiveGrid = el<HTMLDivElement>("archiveGrid");
  private readonly elShare = el<HTMLButtonElement>("shareBtn");
  private readonly elToast = el<HTMLDivElement>("toast");
  private readonly elCardStanding = el<HTMLParagraphElement>("cardStanding");
  private readonly elStatStreak = el<HTMLElement>("statStreak");

  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private paperPattern: CanvasPattern | null = null;

  private chamberIndex = 0;
  private chamber: Chamber = CHAMBERS[0];
  private attemptsUsed = 0;
  private readonly todayIndex: number = getUtcDayIndex();

  private lastAim: Vector | null = null;
  private shareText = "";
  private lastStreak = 0;
  private lastPercentile: number | null = null;
  private localStreak: StreakState = loadLocalStreak();
  private toastTimer: number | undefined;

  private phase: Phase = "aiming";
  private dragging = false;
  private pointer: Point = { x: 0, y: 0 };
  private aimWorld: Vector | null = null;

  private result: SimulationResult | null = null;
  private path: Point[] = [];
  private pathDists: number[] = [];
  private totalPathDist = 0;
  private traveled = 0;
  private speed = 240;
  private impacts: Array<{ dist: number; pos: Point }> = [];
  private impactCursor = 0;
  private hitEvents: Array<{ id: string; dist: number; pos: Point }> = [];
  private hitCursor = 0;
  private destroyed = new Set<string>();

  private fx: FX[] = [];
  private shake = 0;
  private reducedMotion = false;

  private transform: Transform = { scale: 1, offsetX: 0, offsetY: 0, minX: 0, minY: 0 };
  private rng = mulberry32(0x1f123bb5);
  private lastTime = 0;

  constructor() {
    this.canvas = el<HTMLCanvasElement>("game");
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;

    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.applyMotionLabel();

    window.addEventListener("resize", () => this.resize());
    this.bindPointer();
    this.elNext.addEventListener("click", () => this.onNext());
    this.elMotion.addEventListener("click", () => {
      this.reducedMotion = !this.reducedMotion;
      this.applyMotionLabel();
    });
    this.elArchiveBtn.addEventListener("click", () => this.openArchive());
    this.elCardArchiveBtn.addEventListener("click", () => this.openArchive());
    this.elCloseArchiveBtn.addEventListener("click", () => this.closeArchive());
    this.elShare.addEventListener("click", () => {
      void this.copyShare();
    });
    this.elArchiveModal.addEventListener("click", (e) => {
      if (e.target === this.elArchiveModal) this.closeArchive();
    });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    this.populateArchive();
    this.resize();
    this.setChamber(this.todayIndex);
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));

    if (import.meta.env.DEV) {
      // Dev-only automation hook used by the headless smoke test (M4 reuses it).
      (window as unknown as { __oneBullet?: unknown }).__oneBullet = {
        state: () => ({
          phase: this.phase,
          chamberId: this.chamber.id,
          attemptsUsed: this.attemptsUsed,
          streakDays: this.lastStreak,
          betterThanPct: this.lastPercentile,
          shareText: this.shareText,
          shooter: { ...this.chamber.shooter },
          transform: { ...this.transform },
        }),
      };
    }
  }

  private applyMotionLabel(): void {
    this.elMotion.textContent = this.reducedMotion ? "MOTION OFF" : "MOTION ON";
    this.elMotion.setAttribute("aria-pressed", String(this.reducedMotion));
  }

  private resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = this.canvas.clientWidth || window.innerWidth;
    this.cssH = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.paperPattern = this.makePaperPattern();
    this.updateTransform();
  }

  private makePaperPattern(): CanvasPattern | null {
    const tile = document.createElement("canvas");
    tile.width = 22;
    tile.height = 22;
    const tctx = tile.getContext("2d");
    if (!tctx) return null;
    tctx.fillStyle = PAPER;
    tctx.fillRect(0, 0, 22, 22);
    tctx.fillStyle = "rgba(17, 17, 17, 0.05)";
    tctx.beginPath();
    tctx.arc(4, 4, 1.1, 0, Math.PI * 2);
    tctx.arc(15, 12, 1.1, 0, Math.PI * 2);
    tctx.fill();
    return tctx.createPattern(tile, "repeat");
  }

  private bounds(): { minX: number; minY: number; maxX: number; maxY: number } {
    let minX = this.chamber.shooter.x;
    let minY = this.chamber.shooter.y;
    let maxX = minX;
    let maxY = minY;
    const consider = (p: Point): void => {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    };
    for (const w of this.chamber.walls) {
      consider(w.p1);
      consider(w.p2);
    }
    for (const t of this.chamber.targets) consider(t.center);
    return { minX, minY, maxX, maxY };
  }

  private updateTransform(): void {
    const b = this.bounds();
    const pad = 16;
    const availW = Math.max(120, this.cssW - 28);
    const availH = Math.max(120, this.cssH - 120);
    const worldW = b.maxX - b.minX + pad * 2;
    const worldH = b.maxY - b.minY + pad * 2;
    const scale = Math.min(availW / worldW, availH / worldH);
    const contentW = worldW * scale;
    const contentH = worldH * scale;
    const originX = (this.cssW - contentW) / 2;
    const originY = (this.cssH - contentH) / 2 + 8;
    this.transform = {
      scale,
      offsetX: originX + pad * scale - b.minX * scale,
      offsetY: originY + pad * scale - b.minY * scale,
      minX: b.minX,
      minY: b.minY,
    };
  }

  private toScreen(p: Point): Point {
    const t = this.transform;
    return { x: p.x * t.scale + t.offsetX, y: p.y * t.scale + t.offsetY };
  }

  private toWorld(p: Point): Point {
    const t = this.transform;
    return { x: (p.x - t.offsetX) / t.scale, y: (p.y - t.offsetY) / t.scale };
  }

  private setChamber(index: number): void {
    this.chamberIndex = ((index % CHAMBERS.length) + CHAMBERS.length) % CHAMBERS.length;
    this.chamber = CHAMBERS[this.chamberIndex];
    this.attemptsUsed = 0;
    this.resetForAim();
    this.elName.textContent = this.chamber.name ?? this.chamber.id;
    this.updateAmmo();
    this.elCard.hidden = true;
    this.updateArchiveSelection();
  }

  private populateArchive(): void {
    this.elArchiveGrid.innerHTML = "";
    CHAMBERS.forEach((chamber, index) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "archive-card";
      card.dataset.index = String(index);
      if (index === this.chamberIndex) card.classList.add("is-active");

      const dayStr = `DAY ${(index + 1).toString().padStart(2, "0")}`;
      const diff = CHAMBER_DIFFICULTIES[chamber.id] ?? "MEDIUM";
      const isToday = index === this.todayIndex;

      card.innerHTML = `
        <div class="archive-card-top">
          <span class="archive-day">${dayStr}</span>
          ${isToday ? '<span class="badge badge-today">TODAY</span>' : `<span class="badge badge-${diff.toLowerCase()}">${diff}</span>`}
        </div>
        <div class="archive-name">${chamber.name ?? chamber.id}</div>
        <div class="archive-meta">
          <span>${chamber.targets.length} targets</span>
          <span>${chamber.maxBounces} max</span>
        </div>
      `;

      card.addEventListener("click", () => {
        this.setChamber(index);
        this.closeArchive();
      });

      this.elArchiveGrid.appendChild(card);
    });
  }

  private updateArchiveSelection(): void {
    const cards = this.elArchiveGrid.querySelectorAll<HTMLButtonElement>(".archive-card");
    cards.forEach((c) => {
      const idx = Number(c.dataset.index);
      c.classList.toggle("is-active", idx === this.chamberIndex);
    });
  }

  private openArchive(): void {
    this.updateArchiveSelection();
    this.elArchiveModal.hidden = false;
  }

  private closeArchive(): void {
    this.elArchiveModal.hidden = true;
  }

  private resetForAim(): void {
    this.phase = "aiming";
    this.dragging = false;
    this.aimWorld = null;
    this.result = null;
    this.path = [];
    this.pathDists = [];
    this.totalPathDist = 0;
    this.traveled = 0;
    this.impacts = [];
    this.hitEvents = [];
    this.hitCursor = 0;
    this.impactCursor = 0;
    this.destroyed.clear();
    this.fx = [];
    this.shake = 0;
    this.showHint(true);
  }

  private updateAmmo(): void {
    const remaining = MAX_ATTEMPTS - this.attemptsUsed;
    this.elAmmo.textContent = `${remaining} / ${MAX_ATTEMPTS}`;
  }

  private showHint(visible: boolean): void {
    this.elHint.classList.toggle("is-visible", visible);
  }

  private bindPointer(): void {
    const canvas = this.canvas;
    canvas.addEventListener("pointerdown", (e) => {
      if (this.phase !== "aiming" || !this.elArchiveModal.hidden) return;
      canvas.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.showHint(false);
      this.trackPointer(e);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      this.trackPointer(e);
    });
    const release = (e: PointerEvent): void => {
      if (!this.dragging) return;
      this.dragging = false;
      this.trackPointer(e);
      this.releaseShot();
    };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
  }

  private trackPointer(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    if (this.phase !== "aiming") return;
    const world = this.toWorld(this.pointer);
    this.aimWorld = { x: world.x - this.chamber.shooter.x, y: world.y - this.chamber.shooter.y };
  }

  private releaseShot(): void {
    const dragPx = this.aimWorld
      ? Math.sqrt(this.aimWorld.x * this.aimWorld.x + this.aimWorld.y * this.aimWorld.y) * this.transform.scale
      : 0;
    if (!this.aimWorld || dragPx < 12) {
      this.aimWorld = null;
      this.showHint(true);
      return;
    }
    this.fire(this.aimWorld);
  }

  private fire(aim: Vector): void {
    this.attemptsUsed += 1;
    this.lastAim = { x: aim.x, y: aim.y };
    this.updateAmmo();

    const result = simulateShot(this.chamber, aim);
    this.result = result;
    this.buildAnimation(result);

    const duration = this.reducedMotion
      ? 0.32
      : clamp(1.05 + 0.26 * result.bounceCount, 1.1, 3.1);
    this.speed = this.totalPathDist / duration;

    this.phase = "firing";
    this.traveled = 0;
    this.shake = 0;
    this.destroyed.clear();
    this.showHint(false);
  }

  private buildAnimation(result: SimulationResult): void {
    const path: Point[] = result.bounces.map((p) => ({ ...p }));
    const last = path[path.length - 1];
    if (Math.abs(last.x - result.finalPosition.x) > 1e-9 || Math.abs(last.y - result.finalPosition.y) > 1e-9) {
      path.push({ ...result.finalPosition });
    }
    this.path = path;

    const dists: number[] = [0];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const seg = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
      dists.push(dists[i - 1] + seg);
    }
    this.pathDists = dists;
    this.totalPathDist = dists[dists.length - 1];

    // Wall impacts are every bounce vertex except the shooter.
    this.impacts = [];
    for (let i = 1; i < result.bounces.length; i++) {
      this.impacts.push({ dist: dists[i], pos: { ...path[i] } });
    }
    this.impactCursor = 0;

    // Resolve the along-path distance at which each target is struck.
    this.hitEvents = [];
    for (const id of result.targetsHit) {
      const target = this.chamber.targets.find((t) => t.id === id);
      if (!target) continue;
      const point = this.closestOnPath(target.center);
      this.hitEvents.push({ id, dist: point.dist, pos: point.pos });
    }
    this.hitEvents.sort((a, b) => a.dist - b.dist);
    this.hitCursor = 0;
  }

  private closestOnPath(c: Point): { dist: number; pos: Point } {
    let bestDist = Infinity;
    let best: Point = this.path[0] ?? { x: c.x, y: c.y };
    let bestAlong = 0;
    for (let i = 0; i < this.path.length - 1; i++) {
      const a = this.path[i];
      const b = this.path[i + 1];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const lenSq = abx * abx + aby * aby;
      let proj = lenSq > 0 ? ((c.x - a.x) * abx + (c.y - a.y) * aby) / lenSq : 0;
      proj = clamp(proj, 0, 1);
      const px = a.x + abx * proj;
      const py = a.y + aby * proj;
      const d2 = (px - c.x) * (px - c.x) + (py - c.y) * (py - c.y);
      if (d2 < bestDist) {
        bestDist = d2;
        best = { x: px, y: py };
        bestAlong = this.pathDists[i] + proj * Math.sqrt(lenSq);
      }
    }
    return { dist: bestAlong, pos: best };
  }

  private pointAtDistance(d: number): Point {
    const path = this.path;
    const dists = this.pathDists;
    if (path.length < 2) return path[0] ?? { x: 0, y: 0 };
    let i = 1;
    while (i < dists.length - 1 && d > dists[i]) i++;
    const a = path[i - 1];
    const b = path[i];
    const seg = dists[i] - dists[i - 1];
    const local = seg > 0 ? clamp((d - dists[i - 1]) / seg, 0, 1) : 0;
    return { x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local };
  }

  private spawnSpeedLines(pos: Point): void {
    const count = this.reducedMotion ? 0 : 7;
    for (let i = 0; i < count; i++) {
      const dx = this.rng() * 2 - 1;
      const dy = this.rng() * 2 - 1;
      const dir = normalize({ x: dx, y: dy });
      this.fx.push({
        kind: "line",
        x: pos.x,
        y: pos.y,
        dx: dir.x,
        dy: dir.y,
        len: 14 + this.rng() * 34,
        life: 0.35,
        max: 0.35,
      });
    }
  }

  private spawnSplatter(pos: Point): void {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const dx = this.rng() * 2 - 1;
      const dy = this.rng() * 2 - 1;
      this.fx.push({
        kind: "particle",
        x: pos.x,
        y: pos.y,
        vx: dx * 46,
        vy: dy * 46,
        r: 1.6 + this.rng() * 2.6,
        life: 0.5,
        max: 0.5,
        color: this.rng() > 0.5 ? INK : CRIMSON,
      });
    }
  }

  private update(dt: number): void {
    for (const f of this.fx) f.life -= dt;
    this.fx = this.fx.filter((f) => f.life > 0);
    for (const f of this.fx) {
      if (f.kind === "particle") {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      }
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 5.5);

    if (this.phase !== "firing") return;

    this.traveled += this.speed * dt;

    while (this.impactCursor < this.impacts.length && this.traveled >= this.impacts[this.impactCursor].dist) {
      const impact = this.impacts[this.impactCursor];
      this.impactCursor += 1;
      this.spawnSpeedLines(impact.pos);
      if (!this.reducedMotion) this.shake = 1;
    }

    while (this.hitCursor < this.hitEvents.length && this.traveled >= this.hitEvents[this.hitCursor].dist) {
      const hit = this.hitEvents[this.hitCursor];
      this.hitCursor += 1;
      this.destroyed.add(hit.id);
      this.spawnSplatter(hit.pos);
    }

    if (this.traveled >= this.totalPathDist) {
      this.traveled = this.totalPathDist;
      this.finishFiring();
    }
  }

  private finishFiring(): void {
    const result = this.result;
    if (!result) return;
    if (result.success) {
      this.phase = "cleared";
      this.prepareShare(result);
      this.showCard(true);
      const aim = this.lastAim;
      if (aim && this.chamberIndex === this.todayIndex) {
        void this.submitToServer(aim);
      }
    } else if (this.attemptsUsed >= MAX_ATTEMPTS) {
      this.phase = "failed";
      this.showCard(false);
    } else {
      this.phase = "aiming";
      this.aimWorld = null;
      this.showHint(true);
    }
  }

  private showCard(win: boolean): void {
    const result = this.result;
    this.elTitle.textContent = win ? "CHAMBER CLEARED" : "OUT OF AMMO";
    this.elSubtitle.textContent = win
      ? "One clean shot."
      : "The chamber held. Reset and try again.";
    this.elAttempts.textContent = String(this.attemptsUsed);
    this.elBounces.textContent = result ? String(result.bounceCount) : "0";
    this.elStatStreak.textContent = String(this.lastStreak);
    this.elShare.hidden = !win;
    this.elNext.textContent = win ? "NEXT CHAMBER" : "RETRY CHAMBER";
    this.renderStanding(win);
    this.elCard.hidden = false;
  }

  /** Build the local (offline) share card and advance the local streak. */
  private prepareShare(result: SimulationResult): void {
    if (this.chamberIndex === this.todayIndex) {
      this.localStreak = computeStreak(this.localStreak, this.todayIndex);
      saveLocalStreak(this.localStreak);
    }
    this.lastStreak = this.localStreak.streak;
    this.lastPercentile = null;
    this.shareText = buildShareCard({
      day: this.chamberIndex + 1,
      attemptsUsed: this.attemptsUsed,
      maxAttempts: MAX_ATTEMPTS,
      bounces: result.bounceCount,
      streakDays: this.lastStreak,
    });
  }

  private renderStanding(win: boolean): void {
    if (win && this.lastPercentile !== null) {
      this.elCardStanding.textContent = `Better than ${this.lastPercentile}% of players today`;
      this.elCardStanding.hidden = false;
    } else {
      this.elCardStanding.hidden = true;
    }
  }

  /** Send the clearing shot to the server for validation and ranking. */
  private async submitToServer(aim: Vector): Promise<void> {
    // Standalone Vite dev has no Devvit server, so skip the call to keep the
    // console clean. Inside the Devvit webview the built client always posts.
    if (import.meta.env.DEV) return;

    const request: SubmitShotRequest = {
      chamberId: this.chamber.id,
      dayIndex: this.chamberIndex,
      aim: { x: aim.x, y: aim.y },
      attemptsUsed: this.attemptsUsed,
    };
    try {
      const response = await fetch(SUBMIT_SHOT_PATH, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
      });
      if (!response.ok) return;
      const data = (await response.json()) as SubmitShotResponse;
      if (!data.accepted || this.phase !== "cleared") return;
      this.shareText = data.shareCard || this.shareText;
      this.lastStreak = data.streakDays;
      this.lastPercentile = data.betterThanPct;
      this.elStatStreak.textContent = String(this.lastStreak);
      this.renderStanding(true);
    } catch {
      // Offline or outside Devvit: keep the locally built share card.
    }
  }

  private async copyShare(): Promise<void> {
    if (!this.shareText) return;
    try {
      await navigator.clipboard.writeText(this.shareText);
      this.showToast("COPIED TO CLIPBOARD");
    } catch {
      this.fallbackCopy(this.shareText);
    }
  }

  private fallbackCopy(text: string): void {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(area);
    this.showToast(ok ? "COPIED TO CLIPBOARD" : "COPY FAILED");
  }

  private showToast(message: string): void {
    this.elToast.textContent = message;
    this.elToast.hidden = false;
    if (this.toastTimer !== undefined) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.elToast.hidden = true;
    }, 1700);
  }

  private onNext(): void {
    if (this.phase === "failed") {
      this.setChamber(this.chamberIndex);
    } else {
      this.setChamber(this.chamberIndex + 1);
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.update(dt);
    this.render(now / 1000);
    requestAnimationFrame((t) => this.loop(t));
  }

  private render(time: number): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);
    ctx.fillStyle = this.paperPattern ?? PAPER;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    let sx = 0;
    let sy = 0;
    if (!this.reducedMotion && this.shake > 0) {
      sx = (this.rng() * 2 - 1) * this.shake * 6;
      sy = (this.rng() * 2 - 1) * this.shake * 6;
    }
    ctx.save();
    ctx.translate(sx, sy);
    this.drawWalls();
    this.drawTargets();
    this.drawTrail();
    this.drawPreview();
    this.drawShooter(time);
    this.drawBullet();
    this.drawFx();
    ctx.restore();
  }

  private drawWalls(): void {
    const ctx = this.ctx;
    const width = clamp(this.transform.scale * 4, 6, 26);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const w of this.chamber.walls) {
      const a = this.toScreen(w.p1);
      const b = this.toScreen(w.p2);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
  }

  private drawTargets(): void {
    const ctx = this.ctx;
    const scale = this.transform.scale;
    for (const t of this.chamber.targets) {
      if (this.destroyed.has(t.id)) continue;
      const c = this.toScreen(t.center);
      const r = t.radius * scale;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fillStyle = CRIMSON;
      ctx.fill();
      ctx.lineWidth = clamp(scale * 0.9, 2, 5);
      ctx.strokeStyle = INK;
      ctx.stroke();
      // inner highlight disc
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(2, r * 0.32), 0, Math.PI * 2);
      ctx.fillStyle = PAPER;
      ctx.fill();
    }
  }

  private drawTrail(): void {
    if (this.phase === "aiming" || this.path.length < 2 || this.traveled <= 0) return;
    const ctx = this.ctx;
    const points: Point[] = [this.path[0]];
    for (let i = 1; i < this.path.length; i++) {
      if (this.pathDists[i] <= this.traveled) {
        points.push(this.path[i]);
      } else {
        points.push(this.pointAtDistance(this.traveled));
        break;
      }
    }
    if (points.length < 2) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = clamp(this.transform.scale * 1.1, 2, 6);
    ctx.beginPath();
    const first = this.toScreen(points[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < points.length; i++) {
      const p = this.toScreen(points[i]);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  private drawPreview(): void {
    if (this.phase !== "aiming" || !this.dragging || !this.aimWorld) return;
    const dir = normalize(this.aimWorld);
    if (dir.x === 0 && dir.y === 0) return;
    const origin = this.toScreen(this.chamber.shooter);
    const wall = firstWallDistance(this.chamber, this.chamber.shooter, dir);
    const lenPx = Math.min(PREVIEW_PX, wall * this.transform.scale);
    const end = { x: origin.x + dir.x * lenPx, y: origin.y + dir.y * lenPx };

    const ctx = this.ctx;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const px = -dir.y;
    const py = dir.x;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(end.x + dir.x * 12, end.y + dir.y * 12);
    ctx.lineTo(end.x + px * 7, end.y + py * 7);
    ctx.lineTo(end.x - px * 7, end.y - py * 7);
    ctx.closePath();
    ctx.fill();
  }

  private drawShooter(time: number): void {
    const ctx = this.ctx;
    const c = this.toScreen(this.chamber.shooter);
    const scale = this.transform.scale;
    const base = clamp(scale * 3.4, 6, 18);

    if (this.phase === "aiming") {
      const pulse = tri(time, 1.2);
      ctx.beginPath();
      ctx.arc(c.x, c.y, base + 8 + pulse * 8, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(230, 57, 70, ${0.15 + pulse * 0.35})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // barrel
    const dir = this.aimWorld && this.dragging ? normalize(this.aimWorld) : { x: 1, y: 0 };
    ctx.strokeStyle = INK;
    ctx.lineWidth = clamp(scale * 1.6, 3, 8);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + dir.x * base * 1.9, c.y + dir.y * base * 1.9);
    ctx.stroke();

    // base
    ctx.beginPath();
    ctx.arc(c.x, c.y, base, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c.x, c.y, base * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
  }

  private drawBullet(): void {
    if (this.phase !== "firing") return;
    const ctx = this.ctx;
    const pos = this.toScreen(this.pointAtDistance(this.traveled));
    const prev = this.toScreen(this.pointAtDistance(Math.max(0, this.traveled - 14)));
    const r = clamp(this.transform.scale * 0.9, 3, 8);

    ctx.strokeStyle = "rgba(17, 17, 17, 0.35)";
    ctx.lineWidth = r * 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PAPER;
    ctx.stroke();
  }

  private drawFx(): void {
    const ctx = this.ctx;
    const scale = this.transform.scale;
    for (const f of this.fx) {
      const alpha = clamp(f.life / f.max, 0, 1);
      if (f.kind === "line") {
        const p = this.toScreen({ x: f.x, y: f.y });
        const inner = f.len * 0.35;
        const outer = f.len * (1.15 - alpha * 0.15);
        ctx.strokeStyle = `rgba(17, 17, 17, ${alpha * 0.85})`;
        ctx.lineWidth = clamp(scale * 0.5, 1.5, 4);
        ctx.beginPath();
        ctx.moveTo(p.x + f.dx * inner * scale, p.y + f.dy * inner * scale);
        ctx.lineTo(p.x + f.dx * outer * scale, p.y + f.dy * outer * scale);
        ctx.stroke();
      } else {
        const p = this.toScreen({ x: f.x, y: f.y });
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, f.r * scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
}

new Game();
