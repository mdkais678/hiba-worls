import { resolveCoupleCollision } from './collision';
import type { AABB } from './museumLayout';

export interface CoupleMovementState {
  kaisX: number;
  kaisZ: number;
  kaisYaw: number;
  kaisVelX: number;
  kaisVelZ: number;
  hibaX: number;
  hibaZ: number;
  hibaYaw: number;
  strideDistance: number;
  speed: number;
}

export interface MovementInput {
  /** Joystick or WASD X (-1 left .. +1 right) */
  moveX: number;
  /** Joystick or WASD Y (+1 forward .. -1 backward) */
  moveY: number;
  /** Camera azimuth yaw in radians (0 = looking toward -Z) */
  cameraYaw: number;
}

export const COUPLE_SIDE_OFFSET = 0.56;
export const CHARACTER_RADIUS = 0.34;
const MAX_WALK_SPEED = 3.5;
const ACCEL_RATE = 11.0;
const DECEL_RATE = 13.0;

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * Math.min(1, Math.max(0, alpha)));
}

export function createInitialCoupleState(x = 0, z = 4.5, yaw = 0): CoupleMovementState {
  // Hiba stands naturally to Kais's right (+X when facing -Z, i.e., yaw = 0)
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  return {
    kaisX: x,
    kaisZ: z,
    kaisYaw: yaw,
    kaisVelX: 0,
    kaisVelZ: 0,
    hibaX: x + rightX * COUPLE_SIDE_OFFSET,
    hibaZ: z + rightZ * COUPLE_SIDE_OFFSET,
    hibaYaw: yaw,
    strideDistance: 0,
    speed: 0,
  };
}

/**
 * Advances Kais (player-controlled) and Hiba (hand-in-hand follower) by dt seconds.
 * When moving forward/left/right, Kais turns smoothly toward the input vector.
 * When backing up slightly (or reversing), both remain gracefully coordinated.
 */
export function stepCoupleMovement(
  state: CoupleMovementState,
  input: MovementInput,
  rawDt: number,
  obstacles: readonly AABB[],
): CoupleMovementState {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  const magSq = input.moveX * input.moveX + input.moveY * input.moveY;
  const clampedMag = magSq > 1 ? 1 : Math.sqrt(magSq);
  const normX = clampedMag > 1e-4 ? (input.moveX / Math.max(1, Math.sqrt(magSq))) : 0;
  const normY = clampedMag > 1e-4 ? (input.moveY / Math.max(1, Math.sqrt(magSq))) : 0;

  // Map joystick/WASD relative to cameraYaw (0 = facing -Z):
  // Forward (normY > 0) moves along (-sin(cameraYaw), -cos(cameraYaw))
  // Right (normX > 0) moves along (cos(cameraYaw), -sin(cameraYaw))
  const sinC = Math.sin(input.cameraYaw);
  const cosC = Math.cos(input.cameraYaw);
  const worldDirX = normX * cosC - normY * sinC;
  const worldDirZ = -normX * sinC - normY * cosC;

  const targetVx = worldDirX * MAX_WALK_SPEED;
  const targetVz = worldDirZ * MAX_WALK_SPEED;

  const rate = clampedMag > 0.05 ? ACCEL_RATE : DECEL_RATE;
  const blend = 1 - Math.exp(-rate * dt);

  let vx = state.kaisVelX + (targetVx - state.kaisVelX) * blend;
  let vz = state.kaisVelZ + (targetVz - state.kaisVelZ) * blend;

  if (clampedMag <= 0.05 && Math.hypot(vx, vz) < 0.04) {
    vx = 0;
    vz = 0;
  }

  const speed = Math.hypot(vx, vz);
  const nextKaisX = state.kaisX + vx * dt;
  const nextKaisZ = state.kaisZ + vz * dt;

  // Smoothly turn Kais toward direction of travel (when speed > threshold)
  let nextKaisYaw = state.kaisYaw;
  if (speed > 0.15) {
    // Yaw = 0 faces -Z => facing vector is (-sin(yaw), -cos(yaw))
    const targetYaw = Math.atan2(-vx, -vz);
    const turnAlpha = 1 - Math.exp(-8.5 * dt);
    nextKaisYaw = lerpAngle(state.kaisYaw, targetYaw, turnAlpha);
  }

  // Hiba's target anchor is always to Kais's right shoulder side
  const rightX = Math.cos(nextKaisYaw);
  const rightZ = -Math.sin(nextKaisYaw);
  const targetHibaX = nextKaisX + rightX * COUPLE_SIDE_OFFSET;
  const targetHibaZ = nextKaisZ + rightZ * COUPLE_SIDE_OFFSET;

  // Hiba follows her side-by-side anchor smoothly with high stiffness so hands never separate
  const followAlpha = 1 - Math.exp(-13.5 * dt);
  const rawHibaX = state.hibaX + (targetHibaX - state.hibaX) * followAlpha;
  const rawHibaZ = state.hibaZ + (targetHibaZ - state.hibaZ) * followAlpha;

  const nextHibaYaw = lerpAngle(state.hibaYaw, nextKaisYaw, 1 - Math.exp(-9.0 * dt));

  const collided = resolveCoupleCollision(
    { x: nextKaisX, z: nextKaisZ },
    { x: rawHibaX, z: rawHibaZ },
    CHARACTER_RADIUS,
    obstacles,
  );

  // Measure actual traveled distance after collision so feet never slide against walls
  const actualDist = Math.hypot(collided.kais.x - state.kaisX, collided.kais.z - state.kaisZ);
  const actualSpeed = dt > 1e-5 ? actualDist / dt : 0;

  return {
    kaisX: collided.kais.x,
    kaisZ: collided.kais.z,
    kaisYaw: nextKaisYaw,
    kaisVelX: actualSpeed < 0.05 && speed > 0.2 ? vx * 0.2 : vx,
    kaisVelZ: actualSpeed < 0.05 && speed > 0.2 ? vz * 0.2 : vz,
    hibaX: collided.hiba.x,
    hibaZ: collided.hiba.z,
    hibaYaw: nextHibaYaw,
    strideDistance: state.strideDistance + actualDist,
    speed: actualSpeed,
  };
}
