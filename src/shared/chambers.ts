/**
 * One Bullet - Chambers module.
 *
 * Author / Decider: Ju-Nine
 *
 * Contains both the hand-crafted chambers (Milestone 1) and the full
 * 30-day calibrated daily suite (Milestone 2).
 *
 * Each chamber is a closed room with one fixed shooter, two to four targets,
 * and a bounce budget between 3 and 5. Every chamber is guaranteed to be
 * human-solvable and verified by the automated solver.
 *
 * Coordinate space is the canvas convention: x grows right, y grows down.
 */

import type { Chamber, Wall } from "./sim.js";
import { DAILY_CHAMBERS } from "./dailyChambers.js";

/** Build the four boundary segments of an axis-aligned rectangular room. */
export function rectWalls(x0: number, y0: number, x1: number, y1: number): Wall[] {
  return [
    { p1: { x: x0, y: y0 }, p2: { x: x1, y: y0 } }, // top
    { p1: { x: x1, y: y0 }, p2: { x: x1, y: y1 } }, // right
    { p1: { x: x1, y: y1 }, p2: { x: x0, y: y1 } }, // bottom
    { p1: { x: x0, y: y1 }, p2: { x: x0, y: y0 } }, // left
  ];
}

/**
 * Chamber 1: "The Angle".
 * A square room. The shot banks off the right wall and then the top wall,
 * sweeping both targets on its diagonal return. Two reflections.
 */
export const THE_ANGLE: Chamber = {
  id: "the-angle",
  name: "The Angle",
  shooter: { x: 30, y: 80 },
  walls: rectWalls(0, 0, 100, 100),
  targets: [
    { id: "a1", center: { x: 60, y: 50 }, radius: 6 },
    { id: "a2", center: { x: 45, y: 45 }, radius: 6 },
  ],
  maxBounces: 3,
};

/**
 * Chamber 2: "Double Bank".
 * A wide room. The shot zigzags across three walls and threads three targets
 * placed on successive legs. Three reflections.
 */
export const DOUBLE_BANK: Chamber = {
  id: "double-bank",
  name: "Double Bank",
  shooter: { x: 20, y: 70 },
  walls: rectWalls(0, 0, 140, 100),
  targets: [
    { id: "b1", center: { x: 55, y: 35 }, radius: 6 },
    { id: "b2", center: { x: 115, y: 75 }, radius: 6 },
    { id: "b3", center: { x: 70, y: 80 }, radius: 6 },
  ],
  maxBounces: 5,
};

/**
 * Chamber 3: "The Zigzag".
 * A tall room played with a shallow (2, 1) slope, so the bullet ricochets up and
 * down in tight zigzags. Three targets sit on the first, third, and fifth legs.
 * Four reflections.
 */
export const THE_ZIGZAG: Chamber = {
  id: "the-zigzag",
  name: "The Zigzag",
  shooter: { x: 20, y: 100 },
  walls: rectWalls(0, 0, 120, 120),
  targets: [
    { id: "c1", center: { x: 60, y: 80 }, radius: 6 },
    { id: "c2", center: { x: 10, y: 10 }, radius: 5 },
    { id: "c3", center: { x: 60, y: 100 }, radius: 6 },
  ],
  maxBounces: 5,
};

/** Hand-crafted golden path chambers from Milestone 1. */
export const HANDCRAFTED_CHAMBERS: Chamber[] = [THE_ANGLE, DOUBLE_BANK, THE_ZIGZAG];

/** Re-export full 30-day calibrated suite and helpers. */
export { DAILY_CHAMBERS, LAUNCH_EPOCH, getUtcDayIndex } from "./dailyChambers.js";

/** Active chambers for play: defaults to the full 30-day sequence. */
export const CHAMBERS: Chamber[] = DAILY_CHAMBERS;
