/**
 * One Bullet - device matrix viewport tests (Milestone 4).
 *
 * Author / Decider: Ju-Nine
 *
 * Verifies the pure auto-scaling transform across real phone and tablet aspect
 * ratios. The key guarantee: no wall, the shooter, or any target circle is ever
 * clipped offscreen, and the mapping stays uniform and reversible.
 */

import { describe, it, expect } from "vitest";
import { CHAMBERS } from "../shared/chambers.js";
import type { Chamber, Point } from "../shared/sim.js";
import {
  chamberBounds,
  computeTransform,
  screenToWorld,
  worldToScreen,
  type Bounds,
} from "./viewport.js";

interface Device {
  name: string;
  w: number;
  h: number;
}

const DEVICES: Device[] = [
  { name: "compact phone 360x640", w: 360, h: 640 },
  { name: "iPhone SE 375x667", w: 375, h: 667 },
  { name: "iPhone 15 393x852", w: 393, h: 852 },
  { name: "iPhone Pro Max 430x932", w: 430, h: 932 },
  { name: "Samsung 360x800", w: 360, h: 800 },
  { name: "tablet portrait 768x1024", w: 768, h: 1024 },
  { name: "tablet landscape 1024x768", w: 1024, h: 768 },
  { name: "small 320x480", w: 320, h: 480 },
  { name: "desktop 1440x900", w: 1440, h: 900 },
];

/** Every world point that must remain on screen, including target circles. */
function geometryPoints(chamber: Chamber): Point[] {
  const points: Point[] = [chamber.shooter];
  for (const wall of chamber.walls) {
    points.push(wall.p1, wall.p2);
  }
  for (const target of chamber.targets) {
    const { x, y } = target.center;
    const r = target.radius;
    points.push({ x: x - r, y: y - r }, { x: x + r, y: y - r }, { x: x - r, y: y + r }, { x: x + r, y: y + r });
  }
  return points;
}

function assertContained(chamber: Chamber, device: Device): number {
  const bounds: Bounds = chamberBounds(chamber);
  const t = computeTransform(device.w, device.h, bounds);
  expect(Number.isFinite(t.scale)).toBe(true);
  expect(t.scale).toBeGreaterThan(0);

  let minMargin = Infinity;
  for (const p of geometryPoints(chamber)) {
    const s = worldToScreen(t, p);
    expect(s.x).toBeGreaterThanOrEqual(-1e-6);
    expect(s.x).toBeLessThanOrEqual(device.w + 1e-6);
    expect(s.y).toBeGreaterThanOrEqual(-1e-6);
    expect(s.y).toBeLessThanOrEqual(device.h + 1e-6);
    minMargin = Math.min(minMargin, s.x, s.y, device.w - s.x, device.h - s.y);
  }
  return minMargin;
}

describe("viewport: device matrix containment", () => {
  for (const device of DEVICES) {
    it(`keeps all 30 chambers on screen at ${device.name}`, () => {
      for (const chamber of CHAMBERS) {
        const margin = assertContained(chamber, device);
        // Walls are drawn thick; require real breathing room from the canvas edge.
        expect(margin).toBeGreaterThanOrEqual(12);
      }
    });
  }
});

describe("viewport: transform properties", () => {
  it("maps world to screen uniformly (aspect ratio preserved)", () => {
    const chamber = CHAMBERS[0];
    const t = computeTransform(393, 852, chamberBounds(chamber));

    const a = { x: 10, y: 10 };
    const b = { x: 70, y: 10 };
    const worldDist = 60;
    const sa = worldToScreen(t, a);
    const sb = worldToScreen(t, b);
    const screenDist = Math.abs(sb.x - sa.x);

    expect(screenDist).toBeCloseTo(worldDist * t.scale, 6);
  });

  it("round-trips world <-> screen", () => {
    const t = computeTransform(430, 932, chamberBounds(CHAMBERS[3]));
    for (const p of [{ x: 0, y: 0 }, { x: 42, y: 17 }, { x: -3, y: 88 }]) {
      const round = screenToWorld(t, worldToScreen(t, p));
      expect(round.x).toBeCloseTo(p.x, 9);
      expect(round.y).toBeCloseTo(p.y, 9);
    }
  });

  it("centers the content horizontally", () => {
    const t = computeTransform(768, 1024, chamberBounds(CHAMBERS[0]));
    const bounds = chamberBounds(CHAMBERS[0]);
    const left = worldToScreen(t, { x: bounds.minX, y: bounds.minY }).x;
    const right = worldToScreen(t, { x: bounds.maxX, y: bounds.maxY }).x;
    expect(left).toBeCloseTo(768 - right, 6);
  });
});

describe("viewport: degenerate geometry safety", () => {
  const extremes: Array<{ name: string; chamber: Chamber }> = [
    {
      name: "tall thin room",
      chamber: {
        id: "tall",
        shooter: { x: 5, y: 5 },
        walls: [
          { p1: { x: 0, y: 0 }, p2: { x: 10, y: 0 } },
          { p1: { x: 10, y: 0 }, p2: { x: 10, y: 400 } },
          { p1: { x: 10, y: 400 }, p2: { x: 0, y: 400 } },
          { p1: { x: 0, y: 400 }, p2: { x: 0, y: 0 } },
        ],
        targets: [{ id: "t", center: { x: 5, y: 380 }, radius: 4 }],
        maxBounces: 3,
      },
    },
    {
      name: "wide flat room",
      chamber: {
        id: "flat",
        shooter: { x: 5, y: 5 },
        walls: [
          { p1: { x: 0, y: 0 }, p2: { x: 600, y: 0 } },
          { p1: { x: 600, y: 0 }, p2: { x: 600, y: 12 } },
          { p1: { x: 600, y: 12 }, p2: { x: 0, y: 12 } },
          { p1: { x: 0, y: 12 }, p2: { x: 0, y: 0 } },
        ],
        targets: [{ id: "t", center: { x: 590, y: 6 }, radius: 3 }],
        maxBounces: 3,
      },
    },
  ];

  for (const { name, chamber } of extremes) {
    it(`fits a ${name} on the smallest listed phone`, () => {
      const margin = assertContained(chamber, { name: "small", w: 320, h: 480 });
      expect(margin).toBeGreaterThanOrEqual(0);
    });
  }

  it("never produces a negative or NaN scale even on absurd viewports", () => {
    const bounds = chamberBounds(CHAMBERS[0]);
    for (const [w, h] of [[1, 1], [10, 2000], [2000, 10], [0, 0]]) {
      const t = computeTransform(w, h, bounds);
      expect(Number.isFinite(t.scale)).toBe(true);
      expect(t.scale).toBeGreaterThan(0);
      expect(Number.isFinite(t.offsetX)).toBe(true);
      expect(Number.isFinite(t.offsetY)).toBe(true);
    }
  });
});
