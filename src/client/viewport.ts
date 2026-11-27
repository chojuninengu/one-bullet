/**
 * One Bullet - viewport transform.
 *
 * Author / Decider: Ju-Nine
 *
 * The chamber lives in world units; the canvas lives in CSS pixels. This module
 * turns one into the other and is deliberately pure so the device matrix can be
 * tested across real phone and tablet aspect ratios without a browser.
 *
 * Containment guarantee: after `computeTransform`, every world point inside the
 * chamber bounds (and any target circle around a bound point) maps inside the
 * canvas, because content is scaled to fit the available box and then clamped.
 */

import type { Chamber, Point } from "../shared/sim.js";

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ViewTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  minX: number;
  minY: number;
}

/** World-space breathing room added around the chamber bounds. */
export const VIEWPORT_PAD = 16;
/** Horizontal space reserved for the canvas edges. */
export const HORIZONTAL_RESERVE = 28;
/** Vertical space reserved for the HUD and the drag hint. */
export const VERTICAL_RESERVE = 120;
/** Never shrink the available box below this, even on tiny viewports. */
export const MIN_AVAILABLE = 120;
/** Small downward bias so the playfield sits a touch below the HUD. */
export const VERTICAL_BIAS = 8;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Axis-aligned bounds covering the shooter, every wall endpoint, and every target. */
export function chamberBounds(chamber: Chamber): Bounds {
  let minX = chamber.shooter.x;
  let minY = chamber.shooter.y;
  let maxX = minX;
  let maxY = minY;

  const consider = (p: Point): void => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  };

  for (const wall of chamber.walls) {
    consider(wall.p1);
    consider(wall.p2);
  }
  for (const target of chamber.targets) {
    consider(target.center);
  }

  return { minX, minY, maxX, maxY };
}

/**
 * Fit the chamber bounds into a `cssW x cssH` canvas, preserving aspect ratio and
 * centering the content. The scale is additionally capped by the raw canvas size
 * so content can never exceed the canvas even on degenerate viewports.
 */
export function computeTransform(cssW: number, cssH: number, bounds: Bounds): ViewTransform {
  const pad = VIEWPORT_PAD;
  const availW = Math.max(MIN_AVAILABLE, cssW - HORIZONTAL_RESERVE);
  const availH = Math.max(MIN_AVAILABLE, cssH - VERTICAL_RESERVE);
  // Guard against a zero-size canvas so the absolute caps can never divide to 0.
  const safeW = Math.max(1, cssW);
  const safeH = Math.max(1, cssH);

  const worldW = bounds.maxX - bounds.minX + pad * 2;
  const worldH = bounds.maxY - bounds.minY + pad * 2;

  const scale = Math.min(
    availW / worldW,
    availH / worldH,
    safeW / worldW,
    safeH / worldH
  );

  const contentW = worldW * scale;
  const contentH = worldH * scale;
  const originX = clamp((cssW - contentW) / 2, 0, Math.max(0, cssW - contentW));
  const originY = clamp((cssH - contentH) / 2 + VERTICAL_BIAS, 0, Math.max(0, cssH - contentH));

  return {
    scale,
    offsetX: originX + pad * scale - bounds.minX * scale,
    offsetY: originY + pad * scale - bounds.minY * scale,
    minX: bounds.minX,
    minY: bounds.minY,
  };
}

export function worldToScreen(t: ViewTransform, p: Point): Point {
  return { x: p.x * t.scale + t.offsetX, y: p.y * t.scale + t.offsetY };
}

export function screenToWorld(t: ViewTransform, p: Point): Point {
  return { x: (p.x - t.offsetX) / t.scale, y: (p.y - t.offsetY) / t.scale };
}
