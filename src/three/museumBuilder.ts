import * as THREE from 'three';
import {
  MUSEUM_OBSTACLES,
  MUSEUM_PLACEMENTS,
  MUSEUM_ROOMS,
  type AABB,
  type ExhibitPlacement,
} from '../game/museumLayout';
import type { MuseumExhibitItem } from '../data/museumMedia';
import {
  createExhibitPlaqueTexture,
  createFinalSurprisePlaqueTexture,
  createMarbleFloorTextures,
  createPlasterWallTexture,
  createSlattedOakTexture,
  createWelcomeFriezeTexture,
} from './proceduralTextures';

export interface VideoScreenHandle {
  exhibit: MuseumExhibitItem;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  videoEl: HTMLVideoElement;
  videoTex: THREE.VideoTexture | null;
  posterTex: THREE.Texture | null;
  isPlaying: boolean;
  isLoaded: boolean;
  position: THREE.Vector3;
}

export interface MuseumBuildResult {
  interactables: THREE.Object3D[];
  exhibitByMesh: Map<THREE.Object3D, MuseumExhibitItem>;
  videoScreens: VideoScreenHandle[];
  wallColliders: THREE.Object3D[];
  heartSculpture: THREE.Group;
  goldenMotes: THREE.Points;
  dispose: () => void;
}

function createGalleryBench(
  box: AABB,
  woodMat: THREE.Material,
  linenMat: THREE.Material,
  shadowMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  const w = box.maxX - box.minX;
  const d = box.maxZ - box.minZ;
  group.position.set(cx, 0, cz);

  // Soft contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.35, d + 0.35), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);

  // Oak plinth legs (2 architectural slabs)
  const legW = Math.min(0.14, w * 0.14);
  const legD = d * 0.84;
  const isLongZ = d > w;
  const legOffsets = isLongZ ? [-d * 0.36, d * 0.36] : [-w * 0.36, w * 0.36];
  legOffsets.forEach((off) => {
    const legGeo = isLongZ
      ? new THREE.BoxGeometry(w * 0.78, 0.32, legW)
      : new THREE.BoxGeometry(legW, 0.32, legD);
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(isLongZ ? 0 : off, 0.16, isLongZ ? off : 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    group.add(leg);
  });

  // Oak frame deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), woodMat);
  deck.position.y = 0.35;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Tufted gallery linen cushion
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.11, d - 0.08), linenMat);
  cushion.position.y = 0.435;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  group.add(cushion);

  return group;
}

function createPlanterSculpture(
  box: AABB,
  ceramicMat: THREE.Material,
  soilMat: THREE.Material,
  woodMat: THREE.Material,
  leafMat: THREE.Material,
  shadowMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  group.position.set(cx, 0, cz);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.68, 20), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  group.add(shadow);

  // Fluted ceramic pot via LatheGeometry
  const potProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.38, 0.32),
    new THREE.Vector2(0.41, 0.62),
    new THREE.Vector2(0.35, 0.68),
    new THREE.Vector2(0.32, 0.64),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 20), ceramicMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), soilMat);
  soil.position.y = 0.62;
  group.add(soil);

  // Sculpted olive trunk + branch
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 0.95, 10), woodMat);
  trunk.position.y = 1.05;
  trunk.rotation.z = 0.05;
  trunk.castShadow = true;
  group.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.45, 8), woodMat);
  branch.position.set(-0.12, 1.35, 0.05);
  branch.rotation.z = 0.55;
  group.add(branch);

  // Layered organic canopy clusters
  const foliageOffsets: [number, number, number, number][] = [
    [0, 1.62, 0, 0.32],
    [-0.22, 1.52, 0.12, 0.24],
    [0.2, 1.55, -0.08, 0.23],
    [0.04, 1.82, 0.06, 0.22],
  ];
  foliageOffsets.forEach(([fx, fy, fz, r]) => {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    leaf.position.set(fx, fy, fz);
    leaf.castShadow = true;
    group.add(leaf);
  });

  return group;
}

function createCentralPedestal(
  box: AABB,
  marbleMat: THREE.Material,
  goldMat: THREE.Material,
  shadowMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  group.position.set(cx, 0, cz);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.35, 28), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.94, 0.16, 28), marbleMat);
  base.position.y = 0.08;
  base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, box.height - 0.24, 28), marbleMat);
  shaft.position.y = 0.16 + (box.height - 0.24) / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.025, 10, 32), goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = box.height - 0.08;
  group.add(trim);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.72, 0.08, 28), marbleMat);
  cap.position.y = box.height - 0.04;
  cap.receiveShadow = true;
  group.add(cap);

  return group;
}

function createFloralSanctuaryTop(goldMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const vaseMat = new THREE.MeshStandardMaterial({ color: 0xe6d8c3, roughness: 0.28, metalness: 0.1 });
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.36, 18), vaseMat);
  vase.position.y = 0.18;
  group.add(vase);

  const flowerColors = [0xd96b78, 0xe8a1a8, 0xf2d0b6, 0xc75264];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const r = i < 4 ? 0.08 : 0.22;
    const h = i < 4 ? 0.52 : 0.43;
    const petalMat = new THREE.MeshStandardMaterial({
      color: flowerColors[i % flowerColors.length],
      roughness: 0.55,
    });
    const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), petalMat);
    blossom.position.set(Math.cos(angle) * r, h, Math.sin(angle) * r);
    group.add(blossom);
  }

  // Warm glowing sanctuary candles around the base
  const candleWax = new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.7 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc66d });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cx = Math.cos(a) * 0.52;
    const cz = Math.sin(a) * 0.52;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.11 + (i % 3) * 0.04, 10), candleWax);
    candle.position.set(cx, 0.06, cz);
    group.add(candle);

    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), flameMat);
    flame.scale.set(0.7, 1.4, 0.7);
    flame.position.set(cx, 0.14 + (i % 3) * 0.04, cz);
    group.add(flame);

    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 10), goldMat);
    holder.position.set(cx, 0.008, cz);
    group.add(holder);
  }

  return group;
}

function createHeartSculpture(goldMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.25);
  heartShape.bezierCurveTo(0, 0.25, -0.05, 0.48, -0.25, 0.48);
  heartShape.bezierCurveTo(-0.55, 0.48, -0.55, 0.12, -0.55, 0.12);
  heartShape.bezierCurveTo(-0.55, -0.15, -0.30, -0.38, 0, -0.58);
  heartShape.bezierCurveTo(0.30, -0.38, 0.55, -0.15, 0.55, 0.12);
  heartShape.bezierCurveTo(0.55, 0.12, 0.55, 0.48, 0.25, 0.48);
  heartShape.bezierCurveTo(0.10, 0.48, 0, 0.25, 0, 0.25);

  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  });
  heartGeo.center();

  const roseGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd98a7c,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0x4d1e1c,
    emissiveIntensity: 0.35,
  });

  const heartMesh = new THREE.Mesh(heartGeo, roseGoldMat);
  heartMesh.position.y = 0.65;
  heartMesh.castShadow = true;
  group.add(heartMesh);

  // Orbiting gold halo ring
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 10, 48), goldMat);
  halo.position.y = 0.65;
  halo.rotation.x = 0.4;
  group.add(halo);

  return group;
}

export function buildMuseumScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  contactShadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): MuseumBuildResult {
  const disposables: { dispose: () => void }[] = [];
  const interactables: THREE.Object3D[] = [];
  const exhibitByMesh = new Map<THREE.Object3D, MuseumExhibitItem>();
  const videoScreens: VideoScreenHandle[] = [];
  const wallColliders: THREE.Object3D[] = [];

  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Materials
  const { map: floorMap, roughnessMap: floorRoughMap } = createMarbleFloorTextures(maxAnisotropy);
  track(floorMap);
  track(floorRoughMap);

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorMap,
      roughnessMap: floorRoughMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const wallTex = track(createPlasterWallTexture(maxAnisotropy));
  const whiteWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallTex,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  const warmWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7efe4,
      map: wallTex,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const oakTex = track(createSlattedOakTexture(maxAnisotropy));
  const acousticOakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: oakTex,
      roughness: 0.75,
      metalness: 0.04,
    }),
  );

  const baseboardMat = track(new THREE.MeshStandardMaterial({ color: 0x3a322c, roughness: 0.6, metalness: 0.15 }));
  const oakWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x9c7650, roughness: 0.68 }));
  const linenMat = track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.92 }));
  const goldBrassMat = track(new THREE.MeshStandardMaterial({ color: 0xc8a25a, metalness: 0.85, roughness: 0.24 }));
  const darkFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x221f1c, metalness: 0.25, roughness: 0.42 }));
  const mattePaperMat = track(new THREE.MeshStandardMaterial({ color: 0xf9f6ef, roughness: 0.94 }));
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.55 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.96 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x5c7554, roughness: 0.82 }));
  const travertineMat = track(new THREE.MeshStandardMaterial({ color: 0xefe7da, roughness: 0.42, metalness: 0.05 }));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );

  // Continuous Museum Floor Slab
  const floorMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 130)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -51);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Architectural Ceilings & Recessed Skylight Coffers per Room
  const ceilingMat = track(new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.92 }));
  const skylightGlowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfffcf5,
    }),
  );
  const warmSkylightMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffefd6,
    }),
  );

  for (const room of MUSEUM_ROOMS) {
    const rw = room.maxX - room.minX + 0.9;
    const rd = room.maxZ - room.minZ;
    const cz = (room.minZ + room.maxZ) / 2;

    const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(rw, rd)), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, room.ceilingHeight, cz);
    scene.add(ceiling);

    // Skylight panel inset
    const skyW = Math.min(rw * 0.44, 5.4);
    const skyD = rd * 0.58;
    const skyMat = room.warmth === 'special' || room.warmth === 'surprise' ? warmSkylightMat : skylightGlowMat;
    const skylight = new THREE.Mesh(track(new THREE.PlaneGeometry(skyW, skyD)), skyMat);
    skylight.rotation.x = Math.PI / 2;
    skylight.position.set(0, room.ceilingHeight - 0.03, cz);
    scene.add(skylight);

    // Subtle skylight trim frame
    const trimRing = new THREE.Mesh(
      track(new THREE.BoxGeometry(skyW + 0.16, 0.08, skyD + 0.16)),
      room.warmth === 'surprise' ? goldBrassMat : baseboardMat,
    );
    trimRing.position.set(0, room.ceilingHeight - 0.07, cz);
    //Hollow effect by adding side rails rather than covering skylight
    trimRing.visible = false;

    const railGeoX = track(new THREE.BoxGeometry(skyW + 0.14, 0.09, 0.08));
    [-skyD / 2, skyD / 2].forEach((rz) => {
      const rMesh = new THREE.Mesh(railGeoX, room.warmth === 'surprise' ? goldBrassMat : baseboardMat);
      rMesh.position.set(0, room.ceilingHeight - 0.04, cz + rz);
      scene.add(rMesh);
    });
  }

  // Room 4 Cinema Acoustic Slatted Side Accent Panels (offset cleanly 0.03m from wall)
  [-10.46, 10.46].forEach((xPos) => {
    const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(26, 4.6)), acousticOakMat);
    panel.position.set(xPos, 2.6, -60);
    panel.rotation.y = xPos < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(panel);
  });

  // Room Obstacles: Walls, Benches, Pillars, Planters, Pedestals
  let floralGroup: THREE.Group | null = null;
  let heartGroup: THREE.Group | null = null;

  for (const box of MUSEUM_OBSTACLES) {
    const w = box.maxX - box.minX;
    const d = box.maxZ - box.minZ;
    const cx = (box.minX + box.maxX) / 2;
    const cz = (box.minZ + box.maxZ) / 2;

    if (box.kind === 'wall' || box.kind === 'pillar') {
      const isWarmRoom = cz < -73.5;
      const mat = isWarmRoom ? warmWallMat : whiteWallMat;
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(w, box.height, d)), mat);
      wall.position.set(cx, box.height / 2, cz);
      wall.castShadow = !isSoftwareGl && box.kind === 'pillar';
      wall.receiveShadow = true;
      scene.add(wall);
      wallColliders.push(wall);

      // Clean dark bronze architectural baseboard
      const base = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.03, 0.14, d + 0.03)),
        baseboardMat,
      );
      base.position.set(cx, 0.07, cz);
      scene.add(base);
    } else if (box.kind === 'bench') {
      scene.add(createGalleryBench(box, oakWoodMat, linenMat, shadowMat));
    } else if (box.kind === 'planter') {
      scene.add(createPlanterSculpture(box, ceramicMat, soilMat, oakWoodMat, leafMat, shadowMat));
    } else if (box.kind === 'pedestal') {
      scene.add(createCentralPedestal(box, travertineMat, goldBrassMat, shadowMat));
      if (box.id === 'r5-pedestal') {
        floralGroup = createFloralSanctuaryTop(goldBrassMat);
        floralGroup.position.set(cx, box.height, cz);
        scene.add(floralGroup);
      } else if (box.id === 'r6-heart-pedestal') {
        heartGroup = createHeartSculpture(goldBrassMat);
        heartGroup.position.set(cx, box.height, cz);
        scene.add(heartGroup);
      }
    }
  }

  // Portal Headers (span above the 5.2m–5.6m doorways so portals look like real museum arches)
  const portalConfigs = [
    { z: -8, halfW: 2.6, roomH: 5.6, warm: false },
    { z: -28, halfW: 2.6, roomH: 5.6, warm: false },
    { z: -46, halfW: 2.6, roomH: 6.0, warm: false },
    { z: -74, halfW: 2.6, roomH: 6.0, warm: true },
    { z: -92, halfW: 2.8, roomH: 6.6, warm: true },
  ];
  for (const p of portalConfigs) {
    const headerH = p.roomH - 3.9;
    const header = new THREE.Mesh(
      track(new THREE.BoxGeometry(p.halfW * 2 + 0.1, headerH, 0.45)),
      p.warm ? warmWallMat : whiteWallMat,
    );
    header.position.set(0, 3.9 + headerH / 2, p.z);
    scene.add(header);

    // Subtle brass portal trim on warm rooms
    if (p.warm) {
      const lintel = new THREE.Mesh(
        track(new THREE.BoxGeometry(p.halfW * 2 + 0.14, 0.08, 0.5)),
        goldBrassMat,
      );
      lintel.position.set(0, 3.92, p.z);
      scene.add(lintel);
    }
  }

  // Welcome Gallery Frieze Plaque above Portal 1->2 (facing +Z toward spawn!)
  const welcomeTex = track(createWelcomeFriezeTexture(maxAnisotropy));
  const welcomePlaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.6, 1.44)),
    track(new THREE.MeshBasicMaterial({ map: welcomeTex })),
  );
  welcomePlaque.position.set(0, 4.72, -7.73);
  scene.add(welcomePlaque);

  // Welcome Gallery Gold Rim around the Welcome Plaque
  const welcomeBacking = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.76, 1.58, 0.05)),
    goldBrassMat,
  );
  welcomeBacking.position.set(0, 4.72, -7.76);
  scene.add(welcomeBacking);

  // Room 6 Final Surprise Monument Wall Plaque (facing +Z on North wall z = -109.76)
  const surpriseTex = track(createFinalSurprisePlaqueTexture(maxAnisotropy));
  const surpriseFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.6, 4.65, 0.08)),
    goldBrassMat,
  );
  surpriseFrame.position.set(0, 3.72, -109.75);
  scene.add(surpriseFrame);

  const surprisePlaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(6.3, 4.4)),
    track(new THREE.MeshBasicMaterial({ map: surpriseTex })),
  );
  surprisePlaque.position.set(0, 3.72, -109.70);
  scene.add(surprisePlaque);

  // Build All 35 Real Exhibits (13 Photos + 22 Videos)
  const textureLoader = new THREE.TextureLoader();

  for (const placement of MUSEUM_PLACEMENTS) {
    buildExhibitUnit(
      placement,
      scene,
      textureLoader,
      track,
      maxAnisotropy,
      darkFrameMat,
      goldBrassMat,
      mattePaperMat,
      interactables,
      exhibitByMesh,
      videoScreens,
    );
  }

  // Floating Golden Dust Motes in Rooms 5 & 6
  const moteCount = 160;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 16 - 8;
    motePositions[i * 3 + 1] = 0.6 + Math.abs(Math.cos(i * 78.233)) * 4.5;
    motePositions[i * 3 + 2] = -76 - Math.abs(Math.sin(i * 39.17)) * 32;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      color: 0xf4cf7e,
      size: 0.075,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const goldenMotes = new THREE.Points(moteGeo, moteMat);
  goldenMotes.frustumCulled = false;
  scene.add(goldenMotes);

  return {
    interactables,
    exhibitByMesh,
    videoScreens,
    wallColliders,
    heartSculpture: heartGroup ?? new THREE.Group(),
    goldenMotes,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      for (const vs of videoScreens) {
        vs.videoEl.pause();
        vs.videoEl.removeAttribute('src');
        vs.videoEl.load();
        vs.videoTex?.dispose();
        vs.posterTex?.dispose();
      }
    },
  };
}

function buildExhibitUnit(
  placement: ExhibitPlacement,
  scene: THREE.Scene,
  textureLoader: THREE.TextureLoader,
  track: <T extends { dispose: () => void }>(res: T) => T,
  maxAnisotropy: number,
  darkFrameMat: THREE.Material,
  goldBrassMat: THREE.Material,
  mattePaperMat: THREE.Material,
  interactables: THREE.Object3D[],
  exhibitByMesh: Map<THREE.Object3D, MuseumExhibitItem>,
  videoScreens: VideoScreenHandle[],
) {
  const { exhibit, x, y, z, rotY, displayWidth, displayHeight } = placement;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;
  scene.add(group);

  const isVideo = exhibit.kind === 'video';
  const framePad = isVideo ? 0.14 : 0.22;
  const outerW = displayWidth + framePad * 2;
  const outerH = displayHeight + framePad * 2;

  // Outer museum frame / cinema bezel
  const frameBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(outerW, outerH, 0.08)),
    isVideo ? darkFrameMat : exhibit.roomId >= 5 ? goldBrassMat : darkFrameMat,
  );
  frameBox.position.z = 0.02;
  frameBox.castShadow = true;
  group.add(frameBox);

  // Museum matte board for photos
  if (!isVideo) {
    const matte = new THREE.Mesh(
      track(new THREE.BoxGeometry(displayWidth + 0.18, displayHeight + 0.18, 0.09)),
      mattePaperMat,
    );
    matte.position.z = 0.022;
    group.add(matte);
  }

  // Media display plane (handles upright and -90deg rotated clips cleanly without stretching!)
  const isRotated = exhibit.defaultRotationDeg === -90 || exhibit.defaultRotationDeg === 90;
  const planeW = isRotated ? displayHeight : displayWidth;
  const planeH = isRotated ? displayWidth : displayHeight;
  const mediaGeo = track(new THREE.PlaneGeometry(planeW, planeH));

  if (exhibit.kind === 'photo') {
    const tex = track(textureLoader.load(exhibit.src));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;

    const mediaMat = track(
      new THREE.MeshBasicMaterial({
        map: tex,
      }),
    );
    const mediaMesh = new THREE.Mesh(mediaGeo, mediaMat);
    mediaMesh.position.z = 0.072;
    if (isRotated) {
      mediaMesh.rotation.z = exhibit.defaultRotationDeg === -90 ? Math.PI / 2 : -Math.PI / 2;
    }
    group.add(mediaMesh);
    interactables.push(mediaMesh);
    exhibitByMesh.set(mediaMesh, exhibit);
  } else {
    // Video Cinema Screen: real <video> element + real first-frame canvas poster
    const videoEl = document.createElement('video');
    videoEl.src = exhibit.src;
    videoEl.crossOrigin = 'anonymous';
    videoEl.loop = true;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.preload = 'metadata';

    // Real canvas initially holding crisp cinema title while metadata/frame loads,
    // replaced automatically by the real video's decoded first frame or live VideoTexture!
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 256;
    posterCanvas.height = 456;
    const pCtx = posterCanvas.getContext('2d')!;
    pCtx.fillStyle = '#1d1b18';
    pCtx.fillRect(0, 0, posterCanvas.width, posterCanvas.height);
    pCtx.strokeStyle = 'rgba(200, 162, 90, 0.5)';
    pCtx.lineWidth = 3;
    pCtx.strokeRect(12, 12, posterCanvas.width - 24, posterCanvas.height - 24);
    pCtx.fillStyle = '#f5efe6';
    pCtx.font = '600 22px "Cormorant Garamond", Georgia, serif';
    pCtx.textAlign = 'center';
    pCtx.fillText(exhibit.title, posterCanvas.width / 2, posterCanvas.height / 2 - 10, 210);
    pCtx.fillStyle = '#c8a25a';
    pCtx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    pCtx.fillText('TAP TO PLAY', posterCanvas.width / 2, posterCanvas.height / 2 + 24);

    const posterTex = track(new THREE.CanvasTexture(posterCanvas));
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.anisotropy = maxAnisotropy;

    const mediaMat = track(
      new THREE.MeshStandardMaterial({
        map: posterTex,
        emissive: 0xffffff,
        emissiveMap: posterTex,
        emissiveIntensity: 0.72,
        roughness: 0.35,
        metalness: 0.05,
      }),
    );

    const mediaMesh = new THREE.Mesh(mediaGeo, mediaMat);
    mediaMesh.position.z = 0.072;
    if (isRotated) {
      mediaMesh.rotation.z = exhibit.defaultRotationDeg === -90 ? Math.PI / 2 : -Math.PI / 2;
    }
    group.add(mediaMesh);
    interactables.push(mediaMesh);
    exhibitByMesh.set(mediaMesh, exhibit);

    const worldPos = new THREE.Vector3();
    group.getWorldPosition(worldPos);

    const handle: VideoScreenHandle = {
      exhibit,
      mesh: mediaMesh,
      material: mediaMat,
      videoEl,
      videoTex: null,
      posterTex,
      isPlaying: false,
      isLoaded: false,
      position: worldPos,
    };

    // Capture a real frame from the actual video without mutating posterCanvas dimensions
    const drawPosterFrame = () => {
      try {
        if (videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
          pCtx.drawImage(videoEl, 0, 0, posterCanvas.width, posterCanvas.height);
          posterTex.needsUpdate = true;
        }
      } catch {
        // Ignore if frame draw unavailable in headless software decoding
      }
    };

    videoEl.addEventListener('loadedmetadata', () => {
      if (videoEl.duration > 1.3 && videoEl.currentTime < 0.2) {
        try {
          videoEl.currentTime = 0.9;
        } catch {
          // Ignore seek errors prior to buffer readiness
        }
      }
    });

    videoEl.addEventListener('loadeddata', () => {
      handle.isLoaded = true;
      drawPosterFrame();
    });

    videoEl.addEventListener('seeked', drawPosterFrame);

    videoScreens.push(handle);
  }

  // Brass / Museum Title Plaque below each exhibit
  const plaqueTex = track(
    createExhibitPlaqueTexture(
      exhibit.title,
      isVideo ? 'Cinema Memory \u00B7 Tap to Play' : 'Portrait \u00B7 Tap to View',
      maxAnisotropy,
    ),
  );
  const plaqueMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.95, 0.26)),
    track(new THREE.MeshBasicMaterial({ map: plaqueTex })),
  );
  plaqueMesh.position.set(0, -outerH / 2 - 0.24, 0.02);
  group.add(plaqueMesh);
  interactables.push(plaqueMesh);
  exhibitByMesh.set(plaqueMesh, exhibit);
}
