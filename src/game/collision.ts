import type { AABB } from './museumLayout';

export interface CirclePos {
  x: number;
  z: number;
}

/**
 * Resolves a circle of given radius against all solid AABBs in the museum.
 * Iterates twice so corner contacts settle cleanly without jitter or getting stuck.
 */
export function resolveCircleAABBs(
  x: number,
  z: number,
  radius: number,
  obstacles: readonly AABB[],
): CirclePos {
  let cx = x;
  let cz = z;

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const box = obstacles[i];
      const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));

      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          cx += (dx / dist) * overlap;
          cz += (dz / dist) * overlap;
        } else {
          // Circle center is inside the AABB: push out along nearest edge
          const penLeft = Math.abs(cx - box.minX);
          const penRight = Math.abs(box.maxX - cx);
          const penBottom = Math.abs(cz - box.minZ);
          const penTop = Math.abs(box.maxZ - cz);
          const minPen = Math.min(penLeft, penRight, penBottom, penTop);

          if (minPen === penLeft) cx = box.minX - radius;
          else if (minPen === penRight) cx = box.maxX + radius;
          else if (minPen === penBottom) cz = box.minZ - radius;
          else cz = box.maxZ + radius;
        }
      }
    }
  }

  return { x: cx, z: cz };
}

/**
 * Resolves collision for BOTH Kais and Hiba while keeping their comfortable
 * side-by-side spacing so neither walks through walls or pinches around doorways.
 */
export function resolveCoupleCollision(
  kais: CirclePos,
  hiba: CirclePos,
  characterRadius: number,
  obstacles: readonly AABB[],
): { kais: CirclePos; hiba: CirclePos } {
  const kResolved = resolveCircleAABBs(kais.x, kais.z, characterRadius, obstacles);
  const hResolved = resolveCircleAABBs(hiba.x, hiba.z, characterRadius, obstacles);

  // If Hiba was pushed into a wall near a tight corner, gently pull Kais away
  // only if their separation exceeds natural arm reach, then re-resolve both.
  const dx = hResolved.x - kResolved.x;
  const dz = hResolved.z - kResolved.z;
  const dist = Math.hypot(dx, dz);
  const maxReach = 0.88;
  const minSep = 0.42;

  let kx = kResolved.x;
  let kz = kResolved.z;
  let hx = hResolved.x;
  let hz = hResolved.z;

  if (dist > maxReach && dist > 1e-5) {
    const excess = dist - maxReach;
    const nx = dx / dist;
    const nz = dz / dist;
    // Share pull so neither tunnels through wall
    kx += nx * excess * 0.5;
    kz += nz * excess * 0.5;
    hx -= nx * excess * 0.5;
    hz -= nz * excess * 0.5;
  } else if (dist < minSep && dist > 1e-5) {
    const push = minSep - dist;
    const nx = dx / dist;
    const nz = dz / dist;
    hx += nx * push * 0.6;
    hz += nz * push * 0.6;
    kx -= nx * push * 0.4;
    kz -= nz * push * 0.4;
  }

  const finalKais = resolveCircleAABBs(kx, kz, characterRadius, obstacles);
  const finalHiba = resolveCircleAABBs(hx, hz, characterRadius, obstacles);
  return { kais: finalKais, hiba: finalHiba };
}
