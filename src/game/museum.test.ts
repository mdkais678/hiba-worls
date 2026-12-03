import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSEUM_EXHIBITS } from '../data/museumMedia';
import {
  MUSEUM_OBSTACLES,
  MUSEUM_PLACEMENTS,
  MUSEUM_ROOMS,
  getRoomAtPosition,
} from './museumLayout';
import { resolveCircleAABBs } from './collision';
import { createInitialCoupleState, stepCoupleMovement } from './movement';
import { computeHandClaspTarget, solveTwoBoneIK } from './handHoldingIK';

test('all 35 original media files (13 photos + 22 videos) are uniquely exhibited without duplicates', () => {
  const photos = MUSEUM_EXHIBITS.filter((e) => e.kind === 'photo');
  const videos = MUSEUM_EXHIBITS.filter((e) => e.kind === 'video');
  assert.equal(photos.length, 13);
  assert.equal(videos.length, 22);
  assert.equal(MUSEUM_PLACEMENTS.length, 35);

  const uniqueSources = new Set(MUSEUM_EXHIBITS.map((e) => e.src));
  assert.equal(uniqueSources.size, 35);
});

test('all 6 museum rooms are connected along an unobstructed walkthrough path', () => {
  assert.equal(MUSEUM_ROOMS.length, 6);
  // Check central path at x = 0 through Rooms 1-4, and curving past pedestals (x = -2.0) in Rooms 5-6
  for (let z = 4.5; z >= -106; z -= 0.5) {
    const testX = z < -78 ? -2.0 : 0;
    const resolved = resolveCircleAABBs(testX, z, 0.35, MUSEUM_OBSTACLES);
    assert.equal(
      Math.abs(resolved.x - testX) < 0.01 && Math.abs(resolved.z - z) < 0.01,
      true,
      `Path blocked near (${testX}, ${z})`,
    );
  }
  assert.equal(getRoomAtPosition(0, 4.5).id, 1);
  assert.equal(getRoomAtPosition(0, -18).id, 2);
  assert.equal(getRoomAtPosition(0, -37).id, 3);
  assert.equal(getRoomAtPosition(0, -60).id, 4);
  assert.equal(getRoomAtPosition(0, -83).id, 5);
  assert.equal(getRoomAtPosition(0, -101).id, 6);
});

test('collision prevents walking through walls', () => {
  // Attempt to walk through Room 1 West wall at x = -6
  const pos = resolveCircleAABBs(-6.1, 0, 0.34, MUSEUM_OBSTACLES);
  assert.ok(pos.x >= -5.66 + -0.01, `Expected x >= -5.66, got ${pos.x}`);
});

test('couple movement walks forward, turns, stops cleanly, and keeps Hiba hand-in-hand', () => {
  let state = createInitialCoupleState(0, 4.5, 0);
  const dt = 1 / 60;

  // Walk forward for 1.5s
  for (let i = 0; i < 90; i++) {
    state = stepCoupleMovement(state, { moveX: 0, moveY: 1, cameraYaw: 0 }, dt, MUSEUM_OBSTACLES);
  }
  assert.ok(state.kaisZ < 1.0, 'Kais should advance along -Z');
  assert.ok(state.strideDistance > 2.5, 'Stride distance should accumulate');
  const dist = Math.hypot(state.hibaX - state.kaisX, state.hibaZ - state.kaisZ);
  assert.ok(dist >= 0.45 && dist <= 0.85, `Expected hand-holding distance, got ${dist}`);

  // Turn right and walk for 1.0s
  for (let i = 0; i < 60; i++) {
    state = stepCoupleMovement(state, { moveX: 1, moveY: 0, cameraYaw: 0 }, dt, MUSEUM_OBSTACLES);
  }
  assert.ok(state.kaisX > 1.0, 'Kais should turn and move toward +X');

  // Release input and verify both stop cleanly
  for (let i = 0; i < 60; i++) {
    state = stepCoupleMovement(state, { moveX: 0, moveY: 0, cameraYaw: 0 }, dt, MUSEUM_OBSTACLES);
  }
  assert.equal(state.speed, 0);
});

test('two-bone analytical IK connects Kais right hand and Hiba left hand at the exact clasp point', () => {
  const kaisShoulder = { x: -0.1, y: 1.44, z: 0 };
  const hibaShoulder = { x: 0.46, y: 1.34, z: 0 };
  const clasp = computeHandClaspTarget(
    kaisShoulder,
    hibaShoulder,
    { x: 0, y: 0, z: -1 },
    1.2,
    1.0,
  );

  // Upper arm 0.29m, forearm 0.28m -> max reach 0.57m from each shoulder
  const kaisIK = solveTwoBoneIK(kaisShoulder, clasp, { x: -0.2, y: -0.2, z: 1 }, 0.31, 0.30);
  const hibaIK = solveTwoBoneIK(hibaShoulder, clasp, { x: 0.2, y: -0.2, z: 1 }, 0.29, 0.28);

  const kaisErr = Math.hypot(
    kaisIK.handPos.x - clasp.x,
    kaisIK.handPos.y - clasp.y,
    kaisIK.handPos.z - clasp.z,
  );
  const hibaErr = Math.hypot(
    hibaIK.handPos.x - clasp.x,
    hibaIK.handPos.y - clasp.y,
    hibaIK.handPos.z - clasp.z,
  );

  assert.ok(kaisErr < 0.01, `Kais hand should meet clasp point, error=${kaisErr}`);
  assert.ok(hibaErr < 0.01, `Hiba hand should meet clasp point, error=${hibaErr}`);
});
