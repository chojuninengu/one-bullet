/**
 * One Bullet - deterministic ricochet simulation.
 *
 * Author / Decider: Ju-Nine
 *
 * This module is shared by the client (web canvas) and the server (Devvit
 * validation). Both engines must produce bit-identical results for the same
 * input, so the code deliberately restricts itself to the four basic arithmetic
 * operators (+, -, *, /) and Math.sqrt. Trigonometric functions (Math.sin,
 * Math.cos, Math.atan2) and Math.random are forbidden here: engines can differ
 * in the last bit and that would fork the client and the server.
 *
 * Angles are never represented directly. Aim is a normalized { x, y } vector.
 * Reflection uses the vector formula v' = v - 2 * (v . n) * n.
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** A wall is a line segment from `a` to `b`. */
export interface Wall {
  a: Vec2;
  b: Vec2;
}

/** A target is a circle the bullet must pass through. */
export interface Target {
  x: number;
  y: number;
  r: number;
}

/** A chamber definition. Walls enclose the room; `shooter` is the fixed origin. */
export interface Room {
  walls: Wall[];
  targets: Target[];
  shooter: Vec2;
}

export interface SimOptions {
  /** Maximum number of wall reflections before the bullet stops. Defaults to 12. */
  maxBounces?: number;
  /** Hard cap on the solver loop as a safety net. Defaults to 10000. */
  maxIterations?: number;
}

export interface SimResult {
  /** Wall contact points in order. Its length equals `bouncesUsed`. */
  bounces: Vec2[];
  /** Indices into `room.targets`, in the order the targets were cleared. */
  targetsHit: number[];
  /** Total path length travelled until the simulation stopped. */
  distance: number;
  /** Number of wall reflections performed. */
  bouncesUsed: number;
  /** True when every target in the room was cleared by the single bullet. */
  win: boolean;
}

/** Tolerance used for parametric comparisons. Small enough to be irrelevant, large enough to absorb rounding. */
const EPS = 1e-9;

/**
 * Nearest forward intersection of a ray (origin `o`, unit direction `d`) with a
 * wall segment. Returns the parametric distance `t`, or null when there is no
 * forward hit. Implemented with cross products only (basic arithmetic).
 */
function raySegmentT(o: Vec2, d: Vec2, w: Wall): number | null {
  const ex = w.b.x - w.a.x;
  const ey = w.b.y - w.a.y;

  const denom = d.x * ey - d.y * ex;
  if (denom > -EPS && denom < EPS) return null; // ray is parallel to the wall

  const wx = w.a.x - o.x;
  const wy = w.a.y - o.y;

  const t = (wx * ey - wy * ex) / denom;
  const u = (wx * d.y - wy * d.x) / denom;

  if (u < -EPS || u > 1 + EPS) return null; // intersection lies off the segment
  if (t <= EPS) return null; // behind the origin or effectively on it
  return t;
}

/**
 * Nearest forward intersection of a unit ray with a circle. Returns the entry
 * distance, or null when the ray misses. Uses only +, -, *, / and Math.sqrt.
 */
function rayCircleT(o: Vec2, d: Vec2, cx: number, cy: number, r: number): number | null {
  const mx = o.x - cx;
  const my = o.y - cy;

  const b = d.x * mx + d.y * my; // half of the 2*(d . m) term
  const c = mx * mx + my * my - r * r;
  const disc = b * b - c;
  if (disc < 0) return null;

  const sq = Math.sqrt(disc);
  const t1 = -b - sq;
  const t2 = -b + sq;

  if (t1 > EPS) return t1;
  if (t2 > EPS) return t2;
  return null;
}

/** Unit normal of a wall segment. Sign does not matter for reflection. */
function wallNormal(w: Wall): Vec2 {
  const nx = -(w.b.y - w.a.y);
  const ny = w.b.x - w.a.x;
  const len = Math.sqrt(nx * nx + ny * ny);
  return { x: nx / len, y: ny / len };
}

/** Reflective bounce: v' = v - 2 * (v . n) * n. */
function reflect(d: Vec2, n: Vec2): Vec2 {
  const dot = d.x * n.x + d.y * n.y;
  return { x: d.x - 2 * dot * n.x, y: d.y - 2 * dot * n.y };
}

/**
 * Fire one bullet from `room.shooter` along the normalized aim vector and trace
 * its path through the chamber.
 *
 * The bullet reflects off walls up to `maxBounces` times and passes through
 * every target it crosses. The simulation stops as soon as the last target is
 * cleared (`win`), or when the bounce budget is exhausted.
 */
export function simulate(room: Room, aim: Vec2, options?: SimOptions): SimResult {
  const maxBounces = options?.maxBounces ?? 12;
  const maxIterations = options?.maxIterations ?? 10000;

  const aimLen = Math.sqrt(aim.x * aim.x + aim.y * aim.y);
  if (aimLen === 0) {
    throw new Error("simulate: aim vector must be non-zero");
  }

  let px = room.shooter.x;
  let py = room.shooter.y;
  let dx = aim.x / aimLen;
  let dy = aim.y / aimLen;

  const bounces: Vec2[] = [];
  const targetsHit: number[] = [];
  let distance = 0;
  let bouncesUsed = 0;

  const alive: boolean[] = room.targets.map(() => true);
  let aliveCount = room.targets.length;

  // A chamber always has at least one target, but guard the trivially-won case.
  if (aliveCount === 0) {
    return { bounces, targetsHit, distance, bouncesUsed, win: true };
  }

  for (let iter = 0; iter < maxIterations; iter++) {
    const o: Vec2 = { x: px, y: py };
    const d: Vec2 = { x: dx, y: dy };

    // Nearest wall ahead.
    let wallT = Infinity;
    let wallIndex = -1;
    for (let i = 0; i < room.walls.length; i++) {
      const t = raySegmentT(o, d, room.walls[i]);
      if (t !== null && t < wallT) {
        wallT = t;
        wallIndex = i;
      }
    }
    if (wallIndex < 0) break; // open room: nothing ahead, stop where we are

    // Nearest still-alive target that sits before the wall.
    let hitT = Infinity;
    let hitIndex = -1;
    for (let i = 0; i < room.targets.length; i++) {
      if (!alive[i]) continue;
      const tg = room.targets[i];
      const t = rayCircleT(o, d, tg.x, tg.y, tg.r);
      if (t !== null && t < hitT && t <= wallT + EPS) {
        hitT = t;
        hitIndex = i;
      }
    }

    if (hitIndex >= 0) {
      // Pass through the target and keep flying.
      distance += hitT;
      px += dx * hitT;
      py += dy * hitT;
      targetsHit.push(hitIndex);
      alive[hitIndex] = false;
      aliveCount -= 1;
      if (aliveCount === 0) {
        return { bounces, targetsHit, distance, bouncesUsed, win: true };
      }
      continue;
    }

    // Travel to the wall.
    distance += wallT;
    px += dx * wallT;
    py += dy * wallT;

    if (bouncesUsed >= maxBounces) break; // bounce budget exhausted: stop at the wall

    bounces.push({ x: px, y: py });
    bouncesUsed += 1;

    const n = wallNormal(room.walls[wallIndex]);
    const next = reflect(d, n);
    dx = next.x;
    dy = next.y;
  }

  return { bounces, targetsHit, distance, bouncesUsed, win: aliveCount === 0 };
}
