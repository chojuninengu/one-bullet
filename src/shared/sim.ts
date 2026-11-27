/**
 * One Bullet - Deterministic 2D Ricochet Simulation Engine
 *
 * Strict Invariants:
 *  - Deterministic across all JS engines (V8, JavaScriptCore, SpiderMonkey).
 *  - Uses ONLY basic arithmetic (+, -, *, /, Math.sqrt).
 *  - NO Math.sin, Math.cos, Math.atan2, or Math.random.
 *  - Aim is represented as a normalized 2D direction vector (dx, dy).
 *  - Author & Decider: Ju-Nine
 */

export interface Point {
  x: number;
  y: number;
}

export interface Vector {
  x: number;
  y: number;
}

export interface Wall {
  p1: Point;
  p2: Point;
}

export interface Target {
  id: string;
  center: Point;
  radius: number;
}

export interface Chamber {
  id: string;
  /** Optional human-readable name used by the client and the end card. */
  name?: string;
  shooter: Point;
  walls: Wall[];
  targets: Target[];
  maxBounces: number;
  maxDistance?: number;
}

export interface SimulationResult {
  success: boolean;
  targetsHit: string[];
  /** Trajectory vertices: shooter first, then every wall contact, then the stop point. */
  bounces: Point[];
  totalDistance: number;
  finalPosition: Point;
  /** Number of wall reflections performed before the bullet stopped. */
  bounceCount: number;
}

const EPSILON = 1e-6;

/**
 * Normalizes a 2D vector using only basic arithmetic and Math.sqrt.
 */
export function normalizeVector(v: Vector): Vector {
  const lenSq = v.x * v.x + v.y * v.y;
  if (lenSq < EPSILON) {
    return { x: 0, y: 0 };
  }
  const len = Math.sqrt(lenSq);
  return {
    x: v.x / len,
    y: v.y / len,
  };
}

/**
 * 2D dot product.
 */
export function dotProduct(a: Vector, b: Vector): number {
  return a.x * b.x + a.y * b.y;
}

/**
 * 2D cross product: a.x * b.y - a.y * b.x.
 */
export function crossProduct(a: Vector, b: Vector): number {
  return a.x * b.y - a.y * b.x;
}

/**
 * Calculates ray-segment intersection.
 * Ray: P + t * D, with t > EPSILON.
 * Segment: A to B, S(u) = A + u * (B - A), with 0 <= u <= 1.
 *
 * Returns t (distance along ray) and the outward normal vector of the wall if hit, or null.
 */
interface RaySegmentHit {
  t: number;
  hitPoint: Point;
  normal: Vector;
}

function intersectRaySegment(
  origin: Point,
  dir: Vector,
  wall: Wall
): RaySegmentHit | null {
  const vx = wall.p2.x - wall.p1.x;
  const vy = wall.p2.y - wall.p1.y;

  const denom = dir.x * vy - dir.y * vx;
  // If denom is close to zero, ray and segment are parallel
  if (denom > -EPSILON && denom < EPSILON) {
    return null;
  }

  const wx = wall.p1.x - origin.x;
  const wy = wall.p1.y - origin.y;

  const t = (wx * vy - wy * vx) / denom;
  const u = (wx * dir.y - wy * dir.x) / denom;

  // Collision must be in front of the ray (t > EPSILON) and on the segment (0 <= u <= 1)
  if (t <= EPSILON || u < -EPSILON || u > 1 + EPSILON) {
    return null;
  }

  // Calculate segment normal: perpendicular to (vx, vy)
  const normLen = Math.sqrt(vx * vx + vy * vy);
  if (normLen < EPSILON) {
    return null;
  }

  let nx = -vy / normLen;
  let ny = vx / normLen;

  // Ensure normal points against the incoming ray direction
  if (dir.x * nx + dir.y * ny > 0) {
    nx = -nx;
    ny = -ny;
  }

  return {
    t,
    hitPoint: {
      x: origin.x + t * dir.x,
      y: origin.y + t * dir.y,
    },
    normal: { x: nx, y: ny },
  };
}

/**
 * Checks if a ray segment from `start` to `end` passes through a circle target.
 * Returns the distance from `start` to the entry point if hit, or null.
 */
function intersectSegmentCircle(
  start: Point,
  end: Point,
  dir: Vector,
  segLen: number,
  target: Target
): number | null {
  const mx = target.center.x - start.x;
  const my = target.center.y - start.y;

  // Projection of target center onto ray direction
  const proj = mx * dir.x + my * dir.y;

  // Distance squared from target center to ray line
  const distSqToLine = mx * mx + my * my - proj * proj;
  const rSq = target.radius * target.radius;

  if (distSqToLine > rSq) {
    return null; // Ray line misses circle entirely
  }

  // Half-chord distance inside circle
  const halfChord = Math.sqrt(rSq - distSqToLine);
  const entryT = proj - halfChord;
  const exitT = proj + halfChord;

  // Check if circle overlap occurs within the segment interval [0, segLen]
  if (exitT < 0 || entryT > segLen) {
    return null;
  }

  // Distance to first contact point along the segment
  void end;
  return entryT > 0 ? entryT : 0;
}

/**
 * Finds every still-alive target struck along a single ray segment and returns
 * them sorted by entry distance, nearest first.
 */
function collectTargetHits(
  start: Point,
  dir: Vector,
  segLen: number,
  remainingTargets: Map<string, Target>
): Array<{ id: string; distance: number }> {
  const end: Point = {
    x: start.x + dir.x * segLen,
    y: start.y + dir.y * segLen,
  };

  const hits: Array<{ id: string; distance: number }> = [];

  for (const [id, target] of remainingTargets.entries()) {
    const hitDist = intersectSegmentCircle(start, end, dir, segLen, target);
    if (hitDist !== null) {
      hits.push({ id, distance: hitDist });
    }
  }

  hits.sort((a, b) => a.distance - b.distance);
  return hits;
}

/**
 * Runs the deterministic ricochet simulation.
 *
 * The bullet reflects off walls up to `maxBounces` times and passes through each
 * target it crosses. The simulation stops the instant the last target is
 * cleared, so the reported `bounceCount` is the number of reflections the shot
 * actually needed, not one more.
 *
 * @param chamber The room layout, targets, and constraints.
 * @param rawAim The user's aim direction (normalized internally).
 * @returns SimulationResult containing all trajectory and clearance data.
 */
export function simulateShot(
  chamber: Chamber,
  rawAim: Vector
): SimulationResult {
  const aim = normalizeVector(rawAim);
  if (aim.x === 0 && aim.y === 0) {
    return {
      success: false,
      targetsHit: [],
      bounces: [chamber.shooter],
      totalDistance: 0,
      finalPosition: chamber.shooter,
      bounceCount: 0,
    };
  }

  const remainingTargets = new Map<string, Target>();
  chamber.targets.forEach((t) => remainingTargets.set(t.id, t));

  const targetsHit: string[] = [];
  const bounces: Point[] = [{ ...chamber.shooter }];

  let currentPos: Point = { ...chamber.shooter };
  let currentDir: Vector = { ...aim };
  let totalDistance = 0;
  let bounceCount = 0;
  const maxDistance = chamber.maxDistance ?? 10000;

  while (bounceCount < chamber.maxBounces && totalDistance < maxDistance) {
    // 1. Find the nearest wall intersection ahead of the bullet.
    let nearestHit: RaySegmentHit | null = null;
    for (const wall of chamber.walls) {
      const hit = intersectRaySegment(currentPos, currentDir, wall);
      if (hit !== null && (nearestHit === null || hit.t < nearestHit.t)) {
        nearestHit = hit;
      }
    }

    // 2. How far the bullet may travel on this leg.
    const legLimit =
      nearestHit === null
        ? Math.min(1000, maxDistance - totalDistance)
        : nearestHit.t;

    // 3. Find targets struck on this leg, nearest first.
    const hits = collectTargetHits(currentPos, currentDir, legLimit, remainingTargets);

    if (hits.length > 0) {
      // The bullet passes through every target it crosses, in order.
      const lastHit = hits[hits.length - 1];
      for (const hit of hits) {
        targetsHit.push(hit.id);
        remainingTargets.delete(hit.id);
      }

      totalDistance += lastHit.distance;
      currentPos = {
        x: currentPos.x + currentDir.x * lastHit.distance,
        y: currentPos.y + currentDir.y * lastHit.distance,
      };

      if (remainingTargets.size === 0) {
        // Every target is cleared: the bullet stops on the last one it crossed.
        break;
      }
      // Otherwise keep flying in the same direction past the target.
      continue;
    }

    // 4. No target on this leg.
    if (nearestHit === null) {
      // Open space: travel the remaining budget and stop.
      totalDistance += legLimit;
      currentPos = {
        x: currentPos.x + currentDir.x * legLimit,
        y: currentPos.y + currentDir.y * legLimit,
      };
      bounces.push(currentPos);
      break;
    }

    // Travel to the wall and record the reflection.
    totalDistance += nearestHit.t;
    currentPos = nearestHit.hitPoint;
    bounces.push(currentPos);
    bounceCount++;

    if (remainingTargets.size === 0) {
      break;
    }

    // Reflect: v' = v - 2(v . n)n, then re-normalize.
    const dot =
      currentDir.x * nearestHit.normal.x + currentDir.y * nearestHit.normal.y;
    currentDir = normalizeVector({
      x: currentDir.x - 2 * dot * nearestHit.normal.x,
      y: currentDir.y - 2 * dot * nearestHit.normal.y,
    });
  }

  const success =
    targetsHit.length === chamber.targets.length && chamber.targets.length > 0;

  return {
    success,
    targetsHit,
    bounces,
    totalDistance,
    finalPosition: currentPos,
    bounceCount,
  };
}
