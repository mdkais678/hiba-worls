export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface TwoBoneIKResult {
  shoulderPos: Vec3;
  elbowPos: Vec3;
  handPos: Vec3;
  upperLen: number;
  lowerLen: number;
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function length(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function normalize(v: Vec3): Vec3 {
  const len = length(v);
  if (len < 1e-7) return { x: 0, y: -1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/**
 * Computes the shared world-space clasp point between Kais's right shoulder
 * and Hiba's left shoulder, adding natural stride swing along their forward axis.
 */
export function computeHandClaspTarget(
  kaisShoulder: Vec3,
  hibaShoulder: Vec3,
  forwardDir: Vec3,
  stridePhase: number,
  walkBlend: number,
): Vec3 {
  const midX = (kaisShoulder.x + hibaShoulder.x) * 0.5;
  const midZ = (kaisShoulder.z + hibaShoulder.z) * 0.5;
  // Slightly lower than the lower shoulder (~0.88m waist/hip level)
  const baseY = Math.min(kaisShoulder.y, hibaShoulder.y) - 0.43;

  const swingAmp = 0.09 * walkBlend;
  const swingForward = Math.sin(stridePhase) * swingAmp;
  const gentleLift = Math.abs(Math.sin(stridePhase)) * 0.025 * walkBlend;

  return {
    x: midX + forwardDir.x * swingForward,
    y: baseY + gentleLift,
    z: midZ + forwardDir.z * swingForward,
  };
}

/**
 * Analytical 2-bone IK solver using the Law of Cosines.
 * Guarantees that the hand reaches targetPos (or full reach if slightly beyond),
 * while keeping the elbow bent naturally backward/downward using poleDir.
 */
export function solveTwoBoneIK(
  shoulderPos: Vec3,
  targetPos: Vec3,
  poleDir: Vec3,
  upperLen: number,
  lowerLen: number,
): TwoBoneIKResult {
  const toTarget = sub(targetPos, shoulderPos);
  const rawDist = length(toTarget);
  const minReach = Math.abs(upperLen - lowerLen) + 0.02;
  const maxReach = upperLen + lowerLen - 0.004;
  const clampedDist = Math.min(Math.max(rawDist, minReach), maxReach);

  const dir = normalize(toTarget);
  const handPos = add(shoulderPos, scale(dir, clampedDist));

  // Law of cosines for shoulder angle alpha between shoulder->target and shoulder->elbow
  const cosAlpha = Math.max(
    -1,
    Math.min(
      1,
      (upperLen * upperLen + clampedDist * clampedDist - lowerLen * lowerLen) /
        (2 * upperLen * clampedDist),
    ),
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Orthogonalize pole direction perpendicular to dir
  const poleProj = dot(poleDir, dir);
  let orthoPole = sub(poleDir, scale(dir, poleProj));
  if (length(orthoPole) < 1e-5) {
    // Fallback perpendicular axis
    const alt: Vec3 = Math.abs(dir.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    orthoPole = cross(dir, alt);
  }
  const bendDir = normalize(orthoPole);

  const elbowPos = add(
    shoulderPos,
    add(scale(dir, upperLen * cosAlpha), scale(bendDir, upperLen * sinAlpha)),
  );

  return {
    shoulderPos,
    elbowPos,
    handPos,
    upperLen,
    lowerLen,
  };
}
