/**
 * One Bullet - cosmetic effects (ink splatters and speed lines).
 *
 * Author / Decider: Ju-Nine
 *
 * Pure functions over a flat FX list so the memory lifecycle can be tested
 * without a canvas. The client prunes expired effects every frame, and
 * `pushFx` hard-caps the list so a long session cannot grow without bound.
 *
 * Reduced motion disables screen shake and both explosion effects entirely;
 * the shared trail and the vanished target still convey the hit.
 */

import type { Point } from "../shared/sim.js";

export type FX =
  | { kind: "line"; x: number; y: number; dx: number; dy: number; len: number; life: number; max: number }
  | { kind: "particle"; x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; color: string };

export const SPEED_LINE_COUNT = 7;
export const SPLATTER_COUNT = 12;
export const SPEED_LINE_LIFE = 0.35;
export const SPLATTER_LIFE = 0.5;
/** Hard ceiling on live effects regardless of frame rate or burst size. */
export const MAX_FX = 400;

function normalize(dx: number, dy: number): Point {
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return { x: 0, y: 0 };
  return { x: dx / len, y: dy / len };
}

/** Speed-line burst for a wall impact. Empty under reduced motion. */
export function createSpeedLines(pos: Point, rng: () => number, reducedMotion: boolean): FX[] {
  if (reducedMotion) return [];
  const out: FX[] = [];
  for (let i = 0; i < SPEED_LINE_COUNT; i++) {
    const dir = normalize(rng() * 2 - 1, rng() * 2 - 1);
    out.push({
      kind: "line",
      x: pos.x,
      y: pos.y,
      dx: dir.x,
      dy: dir.y,
      len: 14 + rng() * 34,
      life: SPEED_LINE_LIFE,
      max: SPEED_LINE_LIFE,
    });
  }
  return out;
}

/** Ink-splatter burst for a target break. Empty under reduced motion. */
export function createSplatter(pos: Point, rng: () => number, reducedMotion: boolean, ink: string, crimson: string): FX[] {
  if (reducedMotion) return [];
  const out: FX[] = [];
  for (let i = 0; i < SPLATTER_COUNT; i++) {
    out.push({
      kind: "particle",
      x: pos.x,
      y: pos.y,
      vx: (rng() * 2 - 1) * 46,
      vy: (rng() * 2 - 1) * 46,
      r: 1.6 + rng() * 2.6,
      life: SPLATTER_LIFE,
      max: SPLATTER_LIFE,
      color: rng() > 0.5 ? ink : crimson,
    });
  }
  return out;
}

/** Age, move, and prune one frame of effects. Returns only the survivors. */
export function advanceFx(list: FX[], dt: number): FX[] {
  const next: FX[] = [];
  for (const f of list) {
    f.life -= dt;
    if (f.life <= 0) continue;
    if (f.kind === "particle") {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
    next.push(f);
  }
  return next;
}

/** Append effects, then drop the oldest so the list never exceeds `max`. */
export function pushFx(list: FX[], items: FX[], max: number = MAX_FX): void {
  for (const item of items) list.push(item);
  if (list.length > max) {
    list.splice(0, list.length - max);
  }
}

/** Screen shake impulse for a wall impact; always zero under reduced motion. */
export function shakeForImpact(reducedMotion: boolean): number {
  return reducedMotion ? 0 : 1;
}
