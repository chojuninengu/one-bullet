/**
 * One Bullet - FX lifecycle and reduced-motion tests (Milestone 4).
 *
 * Author / Decider: Ju-Nine
 *
 * Proves the cosmetic effect list stays bounded and drains to empty over a long
 * session, and that reduced motion disables shake and both explosion effects.
 */

import { describe, it, expect } from "vitest";
import {
  advanceFx,
  createSplatter,
  createSpeedLines,
  pushFx,
  shakeForImpact,
  MAX_FX,
  SPEED_LINE_COUNT,
  SPLATTER_COUNT,
  type FX,
} from "./fx.js";

const INK = "#111111";
const CRIMSON = "#e63946";
const ORIGIN = { x: 100, y: 100 };

function deterministicRng(): () => number {
  let seed = 0x12345678;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe("fx: spawning", () => {
  it("emits speed lines and splatter at full intensity normally", () => {
    const rng = deterministicRng();
    expect(createSpeedLines(ORIGIN, rng, false)).toHaveLength(SPEED_LINE_COUNT);
    expect(createSplatter(ORIGIN, rng, false, INK, CRIMSON)).toHaveLength(SPLATTER_COUNT);
  });

  it("emits nothing under reduced motion", () => {
    const rng = deterministicRng();
    expect(createSpeedLines(ORIGIN, rng, true)).toEqual([]);
    expect(createSplatter(ORIGIN, rng, true, INK, CRIMSON)).toEqual([]);
  });

  it("only reports shake when motion is allowed", () => {
    expect(shakeForImpact(false)).toBe(1);
    expect(shakeForImpact(true)).toBe(0);
  });
});

describe("fx: aging and pruning", () => {
  it("prunes lines once their life expires", () => {
    let fx: FX[] = createSpeedLines(ORIGIN, deterministicRng(), false);
    expect(fx).toHaveLength(SPEED_LINE_COUNT);

    fx = advanceFx(fx, 0.2); // life 0.35 -> 0.15
    expect(fx).toHaveLength(SPEED_LINE_COUNT);

    fx = advanceFx(fx, 0.2); // life 0.15 -> -0.05
    expect(fx).toHaveLength(0);
  });

  it("moves particles by velocity times dt", () => {
    const fx: FX[] = [
      { kind: "particle", x: 0, y: 0, vx: 100, vy: -50, r: 2, life: 1, max: 1, color: INK },
    ];
    const next = advanceFx(fx, 0.5);
    expect(next).toHaveLength(1);
    if (next[0].kind === "particle") {
      expect(next[0].x).toBeCloseTo(50, 9);
      expect(next[0].y).toBeCloseTo(-25, 9);
    }
  });

  it("caps the list at MAX_FX, dropping the oldest effects", () => {
    const list: FX[] = [];
    const many = createSpeedLines(ORIGIN, deterministicRng(), false).concat(
      createSpeedLines(ORIGIN, deterministicRng(), false)
    );
    pushFx(list, many, 5);
    expect(list).toHaveLength(5);
  });
});

describe("fx: 50-shot memory lifecycle", () => {
  it("never exceeds the cap and drains to empty between shots", () => {
    const rng = deterministicRng();
    let fx: FX[] = [];
    let peak = 0;

    for (let shot = 0; shot < 50; shot++) {
      pushFx(fx, createSpeedLines(ORIGIN, rng, false));
      pushFx(fx, createSplatter(ORIGIN, rng, false, INK, CRIMSON));

      // Run 1.5s of simulated frames; every effect must expire within that window.
      for (let frame = 0; frame < 90; frame++) {
        fx = advanceFx(fx, 1 / 60);
        peak = Math.max(peak, fx.length);
      }
      expect(fx).toHaveLength(0);
    }

    expect(peak).toBeLessThanOrEqual(MAX_FX);
    expect(peak).toBeLessThanOrEqual(SPEED_LINE_COUNT + SPLATTER_COUNT);
  });
});
