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
  shooter: Point;
  walls: Wall[];
  targets: Target[];
  maxBounces: number;
  maxDistance?: number;
}

export interface SimulationResult {
  success: boolean;
  targetsHit: string[];
  bounces: Point[];
  totalDistance: number;
  finalPosition: Point;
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
  return entryT > 0 ? entryT : 0;
}

/**
 * Runs the deterministic ricochet simulation.
 *
 * @param chamber The room layout, targets, and constraints.
 * @param rawAim The user's aim direction (will be normalized).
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
    // 1. Find the nearest wall intersection
    let nearestHit: RaySegmentHit | null = null;

    for (const wall of chamber.walls) {
      const hit = intersectRaySegment(currentPos, currentDir, wall);
      if (hit !== null) {
        if (nearestHit === null || hit.t < nearestHit.t) {
          nearestHit = hit;
        }
      }
    }

    if (nearestHit === null) {
      // No wall hit: bullet travels into open space
      const remainingDist = Math.min(1000, maxDistance - totalDistance);
      const endPos: Point = {
        x: currentPos.x + currentDir.x * remainingDist,
        y: currentPos.y + currentDir.y * remainingDist,
      };

      // Check remaining targets along this final segment
      checkTargetsOnSegment(
        currentPos,
        endPos,
        currentDir,
        remainingDist,
        remainingTargets,
        targetsHit
      );

      totalDistance += remainingDist;
      currentPos = endPos;
      bounces.push(currentPos);
      break;
    }

    const segLen = nearestHit.t;

    // 2. Check which targets are hit along this segment (before reaching the wall)
    checkTargetsOnSegment(
      currentPos,
      nearestHit.hitPoint,
      currentDir,
      segLen,
      remainingTargets,
      targetsHit
    );

    totalDistance += segLen;
    currentPos = nearestHit.hitPoint;
    bounces.push(currentPos);
    bounceCount++;

    // Check win condition: if all targets are hit, record and continue or finish
    if (targetsHit.length === chamber.targets.length) {
      // All targets cleared!
      break;
    }

    // 3. Reflect the direction vector: v' = v - 2(v . n)n
    const dot = currentDir.x * nearestHit.normal.x + currentDir.y * nearestHit.normal.y;
    currentDir = {
      x: currentDir.x - 2 * dot * nearestHit.normal.x,
      y: currentDir.y - 2 * dot * nearestHit.normal.y,
    };

    // Ensure direction remains normalized
    currentDir = normalizeVector(currentDir);
  }

  const success = targetsHit.length === chamber.targets.length && chamber.targets.length > 0;

  return {
    success,
    targetsHit,
    bounces,
    totalDistance,
    finalPosition: currentPos,
    bounceCount,
  };
}

/**
 * Checks all remaining targets along a single ray segment and records hits in chronological order.
 */
function checkTargetsOnSegment(
  start: Point,
  end: Point,
  dir: Vector,
  segLen: number,
  remainingTargets: Map<string, Target>,
  targetsHitList: string[]
): void {
  interface TargetCollision {
    id: string;
    distance: number;
  }

  const hits: TargetCollision[] = [];

  for (const [id, target] of remainingTargets.entries()) {
    const hitDist = intersectSegmentCircle(start, end, dir, segLen, target);
    if (hitDist !== null) {
      hits.push({ id, distance: hitDist });
    }
  }

  // Sort by entry distance so targets are registered in the exact order they are struck
  hits.sort((a, b) => a.distance - b.distance);

  for (const hit of hits) {
    targetsHitList.push(hit.id);
    remainingTargets.delete(hit.id);
  }
}
