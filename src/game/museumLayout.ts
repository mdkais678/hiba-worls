import { MUSEUM_EXHIBITS, type MuseumExhibitItem } from '../data/museumMedia';

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'wall' | 'bench' | 'pedestal' | 'pillar' | 'planter';
}

export interface RoomDefinition {
  id: number;
  indexLabel: string;
  name: string;
  subtitle: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  ceilingHeight: number;
  warmth: 'gallery' | 'memories' | 'cinema' | 'special' | 'surprise';
  spawnPoint: { x: number; z: number; yaw: number };
}

export interface ExhibitPlacement {
  exhibit: MuseumExhibitItem;
  x: number;
  y: number;
  z: number;
  rotY: number; // Facing direction of the frame/screen normal
  displayWidth: number;
  displayHeight: number;
}

export const MUSEUM_ROOMS: RoomDefinition[] = [
  {
    id: 1,
    indexLabel: '01',
    name: 'Welcome Gallery',
    subtitle: 'A World Made for Hiba',
    minX: -6,
    maxX: 6,
    minZ: -8,
    maxZ: 10.5,
    ceilingHeight: 5.4,
    warmth: 'gallery',
    spawnPoint: { x: 0, z: 4.5, yaw: 0 },
  },
  {
    id: 2,
    indexLabel: '02',
    name: "Hiba's Photo Gallery",
    subtitle: 'Portraits in soft light',
    minX: -9,
    maxX: 9,
    minZ: -28,
    maxZ: -8,
    ceilingHeight: 5.6,
    warmth: 'gallery',
    spawnPoint: { x: 0, z: -10.5, yaw: 0 },
  },
  {
    id: 3,
    indexLabel: '03',
    name: 'Memories Gallery',
    subtitle: 'Moments held close',
    minX: -8.5,
    maxX: 8.5,
    minZ: -46,
    maxZ: -28,
    ceilingHeight: 5.4,
    warmth: 'memories',
    spawnPoint: { x: 0, z: -30.5, yaw: 0 },
  },
  {
    id: 4,
    indexLabel: '04',
    name: 'Video Cinema',
    subtitle: 'Motion & melody',
    minX: -10.5,
    maxX: 10.5,
    minZ: -74,
    maxZ: -46,
    ceilingHeight: 6.0,
    warmth: 'cinema',
    spawnPoint: { x: 0, z: -48.5, yaw: 0 },
  },
  {
    id: 5,
    indexLabel: '05',
    name: 'Special Memory Room',
    subtitle: 'Warm evening keepsakes',
    minX: -9,
    maxX: 9,
    minZ: -92,
    maxZ: -74,
    ceilingHeight: 5.8,
    warmth: 'special',
    spawnPoint: { x: 0, z: -76.5, yaw: 0 },
  },
  {
    id: 6,
    indexLabel: '06',
    name: 'Final Surprise Room',
    subtitle: 'Happy Pre-Birthday, Hiba',
    minX: -9.5,
    maxX: 9.5,
    minZ: -110,
    maxZ: -92,
    ceilingHeight: 6.6,
    warmth: 'surprise',
    spawnPoint: { x: 0, z: -94.5, yaw: 0 },
  },
];

const WALL_THICKNESS = 0.45;
const PORTAL_HALF_WIDTH = 2.6;

function buildPortalWallPair(
  idPrefix: string,
  roomMinX: number,
  roomMaxX: number,
  z: number,
  height: number,
  portalHalfWidth = PORTAL_HALF_WIDTH,
): AABB[] {
  const halfT = WALL_THICKNESS / 2;
  return [
    {
      id: `${idPrefix}-left`,
      minX: roomMinX - WALL_THICKNESS,
      maxX: -portalHalfWidth,
      minZ: z - halfT,
      maxZ: z + halfT,
      height,
      kind: 'wall',
    },
    {
      id: `${idPrefix}-right`,
      minX: portalHalfWidth,
      maxX: roomMaxX + WALL_THICKNESS,
      minZ: z - halfT,
      maxZ: z + halfT,
      height,
      kind: 'wall',
    },
  ];
}

export const MUSEUM_OBSTACLES: AABB[] = [
  // South Entrance Wall (Room 1)
  {
    id: 'r1-south',
    minX: -6 - WALL_THICKNESS,
    maxX: 6 + WALL_THICKNESS,
    minZ: 10.5 - WALL_THICKNESS / 2,
    maxZ: 10.5 + WALL_THICKNESS / 2,
    height: 5.4,
    kind: 'wall',
  },
  // Room 1 Side Walls
  {
    id: 'r1-west',
    minX: -6 - WALL_THICKNESS,
    maxX: -6,
    minZ: -8,
    maxZ: 10.5,
    height: 5.4,
    kind: 'wall',
  },
  {
    id: 'r1-east',
    minX: 6,
    maxX: 6 + WALL_THICKNESS,
    minZ: -8,
    maxZ: 10.5,
    height: 5.4,
    kind: 'wall',
  },
  // Portal 1 -> 2 (widest outer bounds)
  ...buildPortalWallPair('p1-2', -9, 9, -8, 5.6),

  // Room 2 Side Walls
  {
    id: 'r2-west',
    minX: -9 - WALL_THICKNESS,
    maxX: -9,
    minZ: -28,
    maxZ: -8,
    height: 5.6,
    kind: 'wall',
  },
  {
    id: 'r2-east',
    minX: 9,
    maxX: 9 + WALL_THICKNESS,
    minZ: -28,
    maxZ: -8,
    height: 5.6,
    kind: 'wall',
  },
  // Room 2 Benches (facing West & East photo walls) & Corner Planters
  {
    id: 'r2-bench-w',
    minX: -4.4,
    maxX: -3.2,
    minZ: -19.6,
    maxZ: -16.4,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r2-bench-e',
    minX: 3.2,
    maxX: 4.4,
    minZ: -19.6,
    maxZ: -16.4,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r2-planter-sw',
    minX: -7.9,
    maxX: -6.9,
    minZ: -10.5,
    maxZ: -9.5,
    height: 1.2,
    kind: 'planter',
  },
  {
    id: 'r2-planter-se',
    minX: 6.9,
    maxX: 7.9,
    minZ: -10.5,
    maxZ: -9.5,
    height: 1.2,
    kind: 'planter',
  },
  // Portal 2 -> 3
  ...buildPortalWallPair('p2-3', -9, 9, -28, 5.6),

  // Room 3 Side Walls
  {
    id: 'r3-west',
    minX: -8.5 - WALL_THICKNESS,
    maxX: -8.5,
    minZ: -46,
    maxZ: -28,
    height: 5.4,
    kind: 'wall',
  },
  {
    id: 'r3-east',
    minX: 8.5,
    maxX: 8.5 + WALL_THICKNESS,
    minZ: -46,
    maxZ: -28,
    height: 5.4,
    kind: 'wall',
  },
  // Room 3 Colonnade Pillars (wide central aisle x in [-4.5, 4.5])
  { id: 'r3-pillar-nw', minX: -5.3, maxX: -4.6, minZ: -41.35, maxZ: -40.65, height: 5.4, kind: 'pillar' },
  { id: 'r3-pillar-ne', minX: 4.6, maxX: 5.3, minZ: -41.35, maxZ: -40.65, height: 5.4, kind: 'pillar' },
  { id: 'r3-pillar-sw', minX: -5.3, maxX: -4.6, minZ: -33.35, maxZ: -32.65, height: 5.4, kind: 'pillar' },
  { id: 'r3-pillar-se', minX: 4.6, maxX: 5.3, minZ: -33.35, maxZ: -32.65, height: 5.4, kind: 'pillar' },
  {
    id: 'r3-bench-w',
    minX: -4.2,
    maxX: -3.1,
    minZ: -38.5,
    maxZ: -35.5,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r3-bench-e',
    minX: 3.1,
    maxX: 4.2,
    minZ: -38.5,
    maxZ: -35.5,
    height: 0.48,
    kind: 'bench',
  },
  // Portal 3 -> 4
  ...buildPortalWallPair('p3-4', -10.5, 10.5, -46, 6.0),

  // Room 4 Cinema Side Walls
  {
    id: 'r4-west',
    minX: -10.5 - WALL_THICKNESS,
    maxX: -10.5,
    minZ: -74,
    maxZ: -46,
    height: 6.0,
    kind: 'wall',
  },
  {
    id: 'r4-east',
    minX: 10.5,
    maxX: 10.5 + WALL_THICKNESS,
    minZ: -74,
    maxZ: -46,
    height: 6.0,
    kind: 'wall',
  },
  // Cinema Benches (facing West & East screen rows)
  {
    id: 'r4-bench-1w',
    minX: -4.8,
    maxX: -3.6,
    minZ: -57.2,
    maxZ: -53.6,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r4-bench-1e',
    minX: 3.6,
    maxX: 4.8,
    minZ: -57.2,
    maxZ: -53.6,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r4-bench-2w',
    minX: -4.8,
    maxX: -3.6,
    minZ: -67.2,
    maxZ: -63.6,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r4-bench-2e',
    minX: 3.6,
    maxX: 4.8,
    minZ: -67.2,
    maxZ: -63.6,
    height: 0.48,
    kind: 'bench',
  },
  // Portal 4 -> 5
  ...buildPortalWallPair('p4-5', -10.5, 10.5, -74, 6.0),

  // Room 5 Special Memory Side Walls
  {
    id: 'r5-west',
    minX: -9 - WALL_THICKNESS,
    maxX: -9,
    minZ: -92,
    maxZ: -74,
    height: 5.8,
    kind: 'wall',
  },
  {
    id: 'r5-east',
    minX: 9,
    maxX: 9 + WALL_THICKNESS,
    minZ: -92,
    maxZ: -74,
    height: 5.8,
    kind: 'wall',
  },
  // Room 5 Central Floral Sanctuary Pedestal
  {
    id: 'r5-pedestal',
    minX: -0.95,
    maxX: 0.95,
    minZ: -83.95,
    maxZ: -82.05,
    height: 1.1,
    kind: 'pedestal',
  },
  // Portal 5 -> 6
  ...buildPortalWallPair('p5-6', -9.5, 9.5, -92, 6.6, 2.8),

  // Room 6 Final Surprise Side & North Walls
  {
    id: 'r6-west',
    minX: -9.5 - WALL_THICKNESS,
    maxX: -9.5,
    minZ: -110,
    maxZ: -92,
    height: 6.6,
    kind: 'wall',
  },
  {
    id: 'r6-east',
    minX: 9.5,
    maxX: 9.5 + WALL_THICKNESS,
    minZ: -110,
    maxZ: -92,
    height: 6.6,
    kind: 'wall',
  },
  {
    id: 'r6-north',
    minX: -9.5 - WALL_THICKNESS,
    maxX: 9.5 + WALL_THICKNESS,
    minZ: -110 - WALL_THICKNESS,
    maxZ: -110,
    height: 6.6,
    kind: 'wall',
  },
  // Room 6 Central Keepsake Heart Pedestal
  {
    id: 'r6-heart-pedestal',
    minX: -1.05,
    maxX: 1.05,
    minZ: -101.85,
    maxZ: -99.75,
    height: 1.25,
    kind: 'pedestal',
  },
  // Room 6 Flanking Benches
  {
    id: 'r6-bench-w',
    minX: -6.4,
    maxX: -5.2,
    minZ: -102.4,
    maxZ: -99.2,
    height: 0.48,
    kind: 'bench',
  },
  {
    id: 'r6-bench-e',
    minX: 5.2,
    maxX: 6.4,
    minZ: -102.4,
    maxZ: -99.2,
    height: 0.48,
    kind: 'bench',
  },
];

function computeDisplaySize(exhibit: MuseumExhibitItem, targetHeight: number): {
  displayWidth: number;
  displayHeight: number;
} {
  // Visual aspect ratio respects whether the original media is rotated 90 degrees
  const isRotated = exhibit.defaultRotationDeg === -90 || exhibit.defaultRotationDeg === 90;
  const rawW = isRotated ? exhibit.height : exhibit.width;
  const rawH = isRotated ? exhibit.width : exhibit.height;
  const aspect = rawW / rawH;
  const clampedW = Math.min(Math.max(targetHeight * aspect, 1.15), 3.4);
  const clampedH = clampedW / aspect;
  return {
    displayWidth: Number(clampedW.toFixed(3)),
    displayHeight: Number(clampedH.toFixed(3)),
  };
}

export function buildExhibitPlacements(): ExhibitPlacement[] {
  const byId = new Map(MUSEUM_EXHIBITS.map((item) => [item.id, item]));
  const placements: ExhibitPlacement[] = [];

  const place = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    targetHeight: number,
  ) => {
    const exhibit = byId.get(id);
    if (!exhibit) {
      throw new Error(`Missing exhibit id: ${id}`);
    }
    const { displayWidth, displayHeight } = computeDisplaySize(exhibit, targetHeight);
    placements.push({
      exhibit,
      x,
      y,
      z,
      rotY,
      displayWidth,
      displayHeight,
    });
  };

  // Room 1 — Welcome Gallery (2 portraits)
  place('photo-01', -5.92, 2.25, 0.2, Math.PI / 2, 2.4);
  place('photo-02', 5.92, 2.25, 0.2, -Math.PI / 2, 2.4);

  // Room 2 — Hiba's Photo Gallery (5 portraits)
  place('photo-03', -8.92, 2.25, -12.6, Math.PI / 2, 2.5);
  place('photo-04', -8.92, 2.25, -18.0, Math.PI / 2, 2.65);
  place('photo-05', -8.92, 2.25, -23.4, Math.PI / 2, 2.45);
  place('photo-06', 8.92, 2.25, -14.6, -Math.PI / 2, 2.55);
  place('photo-07', 8.92, 2.25, -21.4, -Math.PI / 2, 2.55);

  // Room 3 — Memories Gallery (4 portraits)
  place('photo-08', -8.42, 2.25, -33.2, Math.PI / 2, 2.55);
  place('photo-09', -8.42, 2.25, -40.8, Math.PI / 2, 2.45);
  place('photo-10', 8.42, 2.25, -33.2, -Math.PI / 2, 1.9);
  place('photo-11', 8.42, 2.25, -40.8, -Math.PI / 2, 1.9);

  // Room 4 — Video Cinema (16 original videos, 8 West + 8 East)
  const cinemaZ = [-49.6, -52.7, -55.8, -58.9, -62.0, -65.1, -68.2, -71.3];
  for (let i = 0; i < 8; i++) {
    const id = `video-${String(i + 1).padStart(2, '0')}`;
    const item = byId.get(id)!;
    const h = item.defaultRotationDeg ? 1.85 : 2.95;
    place(id, -10.42, 2.4, cinemaZ[i], Math.PI / 2, h);
  }
  for (let i = 0; i < 8; i++) {
    const id = `video-${String(i + 9).padStart(2, '0')}`;
    const item = byId.get(id)!;
    const h = item.defaultRotationDeg ? 1.85 : 2.95;
    place(id, 10.42, 2.4, cinemaZ[i], -Math.PI / 2, h);
  }

  // Room 5 — Special Memory Room (2 photos + 6 videos)
  place('photo-12', -8.92, 2.25, -77.6, Math.PI / 2, 2.4);
  place('photo-13', 8.92, 2.25, -77.6, -Math.PI / 2, 1.9);

  const specialZ = [-81.4, -85.0, -88.6];
  for (let i = 0; i < 3; i++) {
    const id = `video-${17 + i}`;
    const item = byId.get(id)!;
    const h = item.defaultRotationDeg ? 1.85 : 2.8;
    place(id, -8.92, 2.3, specialZ[i], Math.PI / 2, h);
  }
  for (let i = 0; i < 3; i++) {
    const id = `video-${20 + i}`;
    const item = byId.get(id)!;
    const h = item.defaultRotationDeg ? 1.85 : 2.8;
    place(id, 8.92, 2.3, specialZ[i], -Math.PI / 2, h);
  }

  return placements;
}

export const MUSEUM_PLACEMENTS: ExhibitPlacement[] = buildExhibitPlacements();

export function getRoomAtPosition(x: number, z: number): RoomDefinition {
  for (const room of MUSEUM_ROOMS) {
    if (z <= room.maxZ && z >= room.minZ && x >= room.minX - 1 && x <= room.maxX + 1) {
      return room;
    }
  }
  if (z > 10.5) return MUSEUM_ROOMS[0];
  return MUSEUM_ROOMS[MUSEUM_ROOMS.length - 1];
}
