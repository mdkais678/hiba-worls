import * as THREE from 'three';
import { computeHandClaspTarget, solveTwoBoneIK, type Vec3 } from '../game/handHoldingIK';

export interface ArticulatedArm {
  shoulderPivot: THREE.Group;
  upperArmMesh: THREE.Mesh;
  elbowPivot: THREE.Group;
  forearmMesh: THREE.Mesh;
  handGroup: THREE.Group;
  upperLen: number;
  lowerLen: number;
}

export interface ArticulatedLeg {
  hipPivot: THREE.Group;
  kneePivot: THREE.Group;
}

export interface CharacterRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  chest: THREE.Group;
  headGroup: THREE.Group;
  leftArm: ArticulatedArm;
  rightArm: ArticulatedArm;
  leftLeg: ArticulatedLeg;
  rightLeg: ArticulatedLeg;
  skirtMesh?: THREE.Mesh;
  dupattaTail?: THREE.Mesh;
  hairBack?: THREE.Group;
  contactShadow: THREE.Mesh;
}

const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpVecC = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _parentWorldQuat = new THREE.Quaternion();
const _downAxis = new THREE.Vector3(0, -1, 0);

function createTaperedLimbGeometry(
  topRadius: number,
  bottomRadius: number,
  length: number,
  radialSegments = 16,
): THREE.LatheGeometry {
  // Ascending Y order (-length to 0) ensures outward-facing normals on LatheGeometry
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -length),
    new THREE.Vector2(bottomRadius * 0.85, -length + 0.006),
    new THREE.Vector2(bottomRadius, -length + 0.025),
    new THREE.Vector2((topRadius + bottomRadius) * 0.52, -length * 0.48),
    new THREE.Vector2(topRadius, -0.025),
    new THREE.Vector2(topRadius * 0.88, -0.004),
    new THREE.Vector2(0.001, 0),
  ];
  const geo = new THREE.LatheGeometry(points, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

function createTorsoLatheGeometry(
  waistR: number,
  chestR: number,
  height: number,
  scaleZ = 0.68,
): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(waistR * 0.96, 0.02),
    new THREE.Vector2(waistR * 0.94, height * 0.25),
    new THREE.Vector2(chestR * 0.98, height * 0.72),
    new THREE.Vector2(chestR, height * 0.90),
    new THREE.Vector2(chestR * 0.56, height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(points, 20);
  geo.scale(1, 1, scaleZ);
  geo.computeVertexNormals();
  return geo;
}

function createArm(
  shoulderX: number,
  shoulderY: number,
  upperLen: number,
  lowerLen: number,
  upperSleeveMat: THREE.Material,
  forearmMat: THREE.Material,
  skinMat: THREE.Material,
  cuffMat?: THREE.Material,
): ArticulatedArm {
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(shoulderX, shoulderY, 0);

  // Smooth spherical shoulder cap matching upper arm top radius
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), upperSleeveMat);
  shoulderCap.castShadow = true;
  shoulderPivot.add(shoulderCap);

  const upperGeo = createTaperedLimbGeometry(0.052, 0.042, upperLen);
  const upperArmMesh = new THREE.Mesh(upperGeo, upperSleeveMat);
  upperArmMesh.castShadow = true;
  shoulderPivot.add(upperArmMesh);

  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, -upperLen, 0);
  shoulderPivot.add(elbowPivot);

  // Smooth spherical elbow joint matching forearm top radius
  const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 10), forearmMat);
  elbowCap.castShadow = true;
  elbowPivot.add(elbowCap);

  const foreGeo = createTaperedLimbGeometry(0.041, 0.031, lowerLen);
  const forearmMesh = new THREE.Mesh(foreGeo, forearmMat);
  forearmMesh.castShadow = true;
  elbowPivot.add(forearmMesh);

  if (cuffMat) {
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.022, 14), cuffMat);
    cuff.position.set(0, -lowerLen + 0.014, 0);
    elbowPivot.add(cuff);
  }

  const handGroup = new THREE.Group();
  handGroup.position.set(0, -lowerLen, 0);
  elbowPivot.add(handGroup);

  const palmGeo = new THREE.SphereGeometry(0.036, 12, 10);
  palmGeo.scale(0.85, 1.15, 0.68);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.024, 0);
  palm.castShadow = true;
  handGroup.add(palm);

  const thumbGeo = new THREE.SphereGeometry(0.017, 8, 8);
  thumbGeo.scale(0.8, 1.4, 0.8);
  const thumb = new THREE.Mesh(thumbGeo, skinMat);
  thumb.position.set(shoulderX > 0 ? -0.022 : 0.022, -0.014, -0.017);
  handGroup.add(thumb);

  return {
    shoulderPivot,
    upperArmMesh,
    elbowPivot,
    forearmMesh,
    handGroup,
    upperLen,
    lowerLen,
  };
}

function createLeg(
  hipX: number,
  thighLen: number,
  shinLen: number,
  trouserMat: THREE.Material,
  skinOrSockMat: THREE.Material,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
): ArticulatedLeg {
  const hipPivot = new THREE.Group();
  hipPivot.position.set(hipX, 0, 0);

  const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), trouserMat);
  hipPivot.add(hipCap);

  const thighGeo = createTaperedLimbGeometry(0.084, 0.062, thighLen);
  const thigh = new THREE.Mesh(thighGeo, trouserMat);
  thigh.castShadow = true;
  hipPivot.add(thigh);

  const kneePivot = new THREE.Group();
  kneePivot.position.set(0, -thighLen, 0);
  hipPivot.add(kneePivot);

  const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.061, 12, 10), skinOrSockMat);
  kneePivot.add(kneeCap);

  const shinGeo = createTaperedLimbGeometry(0.061, 0.044, shinLen);
  const shin = new THREE.Mesh(shinGeo, skinOrSockMat);
  shin.castShadow = true;
  kneePivot.add(shin);

  // Sculpted shoe (upper + sole) grounded cleanly at foot bottom
  const footGroup = new THREE.Group();
  footGroup.position.set(0, -shinLen, 0);
  kneePivot.add(footGroup);

  const upperShoeGeo = new THREE.SphereGeometry(0.056, 12, 10);
  upperShoeGeo.scale(0.95, 0.65, 1.85);
  const upperShoe = new THREE.Mesh(upperShoeGeo, shoeMat);
  upperShoe.position.set(0, -0.025, -0.036);
  upperShoe.castShadow = true;
  footGroup.add(upperShoe);

  const soleGeo = new THREE.BoxGeometry(0.095, 0.022, 0.21);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, -0.052, -0.035);
  footGroup.add(sole);

  return { hipPivot, kneePivot };
}

function addFacialFeatures(
  headGroup: THREE.Group,
  eyeColor: number,
  lipColor: number,
  skinMat: THREE.Material,
  isFemale: boolean,
) {
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f5, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.15 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1e1916, roughness: 0.85 });
  const lipMat = new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.45 });

  [-0.042, 0.042].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), eyeWhiteMat);
    sclera.scale.set(1.1, 0.85, 0.65);
    sclera.position.set(ex, 0.015, -0.105);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 8), irisMat);
    iris.position.set(ex, 0.015, -0.113);
    headGroup.add(iris);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.012), browMat);
    brow.position.set(ex, 0.042, -0.106);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headGroup.add(brow);
  });

  // Subtle nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.036, 8), skinMat);
  nose.rotation.x = -Math.PI / 2.2;
  nose.position.set(0, -0.004, -0.118);
  headGroup.add(nose);

  // Gentle warm smile arc
  const smileGeo = new THREE.TorusGeometry(0.022, 0.0045, 6, 12, Math.PI * 0.72);
  const smile = new THREE.Mesh(smileGeo, lipMat);
  smile.position.set(0, -0.034, -0.106);
  smile.rotation.z = Math.PI + Math.PI * 0.14;
  headGroup.add(smile);

  if (isFemale) {
    // Delicate pearl/gold stud earrings
    const earringMat = new THREE.MeshStandardMaterial({
      color: 0xe7c77a,
      metalness: 0.85,
      roughness: 0.2,
    });
    [-0.105, 0.105].forEach((earX) => {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), earringMat);
      stud.position.set(earX, -0.025, -0.01);
      headGroup.add(stud);
    });
  }
}

export function createKaisCharacter(contactShadowTex: THREE.CanvasTexture): CharacterRig {
  const root = new THREE.Group();
  root.name = 'Kais';

  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdfb18d, roughness: 0.65, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x243042, roughness: 0.78, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.82 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf5f2ec, roughness: 0.45 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc5, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.75 });

  // Hip pivot sits at leg length (~0.88m)
  const thighLen = 0.42;
  const shinLen = 0.40;
  const legBottomOffset = 0.063;
  const hipHeight = thighLen + shinLen + legBottomOffset; // ~0.883m

  const pelvis = new THREE.Group();
  pelvis.position.set(0, hipHeight, 0);
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), trouserMat);
  pelvisMesh.scale.set(1.06, 0.78, 0.78);
  pelvis.add(pelvisMesh);

  const leftLeg = createLeg(-0.088, thighLen, shinLen, trouserMat, trouserMat, shoeMat, soleMat);
  const rightLeg = createLeg(0.088, thighLen, shinLen, trouserMat, trouserMat, shoeMat, soleMat);
  pelvis.add(leftLeg.hipPivot, rightLeg.hipPivot);

  // Chest / Jacket
  const chest = new THREE.Group();
  chest.position.set(0, 0.04, 0);
  pelvis.add(chest);

  const torsoMesh = new THREE.Mesh(createTorsoLatheGeometry(0.146, 0.188, 0.52), jacketMat);
  torsoMesh.castShadow = true;
  chest.add(torsoMesh);

  // Inner cream shirt front panel
  const teePanel = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.36, 0.03), shirtMat);
  teePanel.position.set(0, 0.27, -0.112);
  chest.add(teePanel);

  // Collar lapels
  [-0.062, 0.062].forEach((lx) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.25, 0.03), jacketMat);
    lapel.position.set(lx, 0.34, -0.11);
    lapel.rotation.z = lx < 0 ? -0.18 : 0.18;
    chest.add(lapel);
  });

  // Tailored full-sleeve jacket arms with cream shirt cuffs pulled naturally into shoulders
  const leftArm = createArm(-0.165, 0.445, 0.30, 0.28, jacketMat, jacketMat, skinMat, shirtMat);
  const rightArm = createArm(0.165, 0.445, 0.30, 0.28, jacketMat, jacketMat, skinMat, shirtMat);
  chest.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 14), skinMat);
  neck.position.set(0, 0.54, 0);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.67, 0);
  chest.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.125, 20, 16);
  headGeo.scale(0.92, 1.08, 0.96);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  addFacialFeatures(headGroup, 0x2a1d17, 0xb97a6b, skinMat, false);

  // Styled textured hair
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 14), hairMat);
  hairCrown.scale.set(0.95, 0.85, 1.02);
  hairCrown.position.set(0, 0.045, 0.018);
  headGroup.add(hairCrown);

  const hairFrontWave = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), hairMat);
  hairFrontWave.scale.set(1.45, 0.55, 0.75);
  hairFrontWave.position.set(-0.015, 0.115, -0.052);
  hairFrontWave.rotation.x = 0.35;
  headGroup.add(hairFrontWave);

  return {
    root,
    pelvis,
    chest,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    contactShadow,
  };
}

export function createHibaCharacter(contactShadowTex: THREE.CanvasTexture): CharacterRig {
  const root = new THREE.Group();
  root.name = 'Hiba';

  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xecc3a4, roughness: 0.6, metalness: 0.02 });
  // Sage-emerald & warm champagne embroidery outfit (DoubleSide ensures crisp skirt hem rendering)
  const dressMat = new THREE.MeshStandardMaterial({
    color: 0x2d6e5e,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const dupattaMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8d4,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4ae68, roughness: 0.3, metalness: 0.7 });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0xcba668, roughness: 0.38, metalness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.58 });

  const thighLen = 0.39;
  const shinLen = 0.37;
  const legBottomOffset = 0.063;
  const hipHeight = thighLen + shinLen + legBottomOffset; // ~0.823m

  const pelvis = new THREE.Group();
  pelvis.position.set(0, hipHeight, 0);
  root.add(pelvis);

  const leftLeg = createLeg(-0.075, thighLen, shinLen, dressMat, skinMat, sandalMat, sandalMat);
  const rightLeg = createLeg(0.075, thighLen, shinLen, dressMat, skinMat, sandalMat, sandalMat);
  pelvis.add(leftLeg.hipPivot, rightLeg.hipPivot);

  // Flowing flared A-line kurta skirt (ascending Y so normals face outward!)
  const skirtPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.228, -0.555),
    new THREE.Vector2(0.216, -0.48),
    new THREE.Vector2(0.186, -0.32),
    new THREE.Vector2(0.146, -0.14),
    new THREE.Vector2(0.116, 0.045),
    new THREE.Vector2(0.001, 0.05),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPoints, 28);
  skirtGeo.scale(1, 1, 0.85);
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(skirtGeo, dressMat);
  skirtMesh.castShadow = true;
  pelvis.add(skirtMesh);

  // Flush gold embroidered hem border hugging the bottom skirt edge
  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.009, 8, 32), goldTrimMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.scale.set(1, 0.85, 1);
  hemTrim.position.y = -0.552;
  skirtMesh.add(hemTrim);

  // Chest / Bodice
  const chest = new THREE.Group();
  chest.position.set(0, 0.03, 0);
  pelvis.add(chest);

  const torsoMesh = new THREE.Mesh(createTorsoLatheGeometry(0.114, 0.146, 0.47, 0.72), dressMat);
  torsoMesh.castShadow = true;
  chest.add(torsoMesh);

  // Soft contoured champagne dupatta draping smoothly over right shoulder
  const dupattaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 0.16, -0.115),
    new THREE.Vector3(0.09, 0.34, -0.105),
    new THREE.Vector3(0.125, 0.44, 0.0),
    new THREE.Vector3(0.105, 0.28, 0.11),
    new THREE.Vector3(0.06, 0.04, 0.128),
  ]);
  const dupattaGeo = new THREE.TubeGeometry(dupattaCurve, 24, 0.026, 8, false);
  dupattaGeo.scale(1.05, 1, 0.65);
  const dupattaTail = new THREE.Mesh(dupattaGeo, dupattaMat);
  dupattaTail.castShadow = true;
  chest.add(dupattaTail);

  // Arms with emerald kurta sleeves + delicate gold wrist bangles (leftArm holds Kais's right hand!)
  const leftArm = createArm(-0.135, 0.405, 0.275, 0.265, dressMat, dressMat, skinMat, goldTrimMat);
  const rightArm = createArm(0.135, 0.405, 0.275, 0.265, dressMat, dressMat, skinMat, goldTrimMat);
  chest.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.1, 14), skinMat);
  neck.position.set(0, 0.49, 0);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.615, 0);
  chest.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.115, 20, 16);
  headGeo.scale(0.9, 1.04, 0.93);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  addFacialFeatures(headGroup, 0x261a14, 0xc76d72, skinMat, true);

  // Sculpted long dark hair (crown + side framing locks + cascading back)
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.123, 18, 14), hairMat);
  hairCrown.scale.set(0.96, 0.92, 1.02);
  hairCrown.position.set(0, 0.032, 0.015);
  headGroup.add(hairCrown);

  [-0.092, 0.092].forEach((hx) => {
    const lock = new THREE.Mesh(createTaperedLimbGeometry(0.032, 0.018, 0.25, 10), hairMat);
    lock.position.set(hx, 0.02, -0.02);
    lock.rotation.z = hx < 0 ? -0.14 : 0.14;
    headGroup.add(lock);
  });

  const hairBack = new THREE.Group();
  hairBack.position.set(0, 0.02, 0.078);
  headGroup.add(hairBack);

  const backCascadeGeo = new THREE.SphereGeometry(0.125, 16, 14);
  backCascadeGeo.scale(1.05, 2.25, 0.52);
  const backCascade = new THREE.Mesh(backCascadeGeo, hairMat);
  backCascade.position.set(0, -0.18, 0.02);
  backCascade.castShadow = true;
  hairBack.add(backCascade);

  return {
    root,
    pelvis,
    chest,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    skirtMesh,
    dupattaTail,
    hairBack,
    contactShadow,
  };
}

/**
 * Aligns an articulated arm's upperArm and forearm bones to the solved world-space
 * shoulder -> elbow -> hand positions using world-to-local quaternion conversion.
 */
function applyArmIKWorldPositions(
  arm: ArticulatedArm,
  shoulderWorld: Vec3,
  elbowWorld: Vec3,
  handWorld: Vec3,
) {
  const parent = arm.shoulderPivot.parent!;
  parent.getWorldQuaternion(_parentWorldQuat).invert();

  // Upper arm direction in world space
  _tmpDir.set(
    elbowWorld.x - shoulderWorld.x,
    elbowWorld.y - shoulderWorld.y,
    elbowWorld.z - shoulderWorld.z,
  ).normalize();

  _tmpQuat.setFromUnitVectors(_downAxis, _tmpDir);
  arm.shoulderPivot.quaternion.copy(_parentWorldQuat).multiply(_tmpQuat);
  arm.shoulderPivot.updateMatrixWorld(true);

  // Forearm direction in world space relative to shoulderPivot
  arm.shoulderPivot.getWorldQuaternion(_parentWorldQuat).invert();
  _tmpDir.set(
    handWorld.x - elbowWorld.x,
    handWorld.y - elbowWorld.y,
    handWorld.z - elbowWorld.z,
  ).normalize();
  _tmpQuat.setFromUnitVectors(_downAxis, _tmpDir);
  arm.elbowPivot.quaternion.copy(_parentWorldQuat).multiply(_tmpQuat);
}

/**
 * Updates both Kais and Hiba's walk animations, breathing idle, and
 * physical hand-holding IK every frame.
 */
export function updateCouplePose(
  kais: CharacterRig,
  hiba: CharacterRig,
  params: {
    kaisX: number;
    kaisZ: number;
    kaisYaw: number;
    hibaX: number;
    hibaZ: number;
    hibaYaw: number;
    strideDistance: number;
    speed: number;
    elapsed: number;
  },
) {
  const walkBlend = Math.min(1, params.speed / 2.6);
  const stridePhase = params.strideDistance * 4.2;
  const idleBreath = Math.sin(params.elapsed * 2.1);

  // 1. Place roots flush on floor (y = 0)
  kais.root.position.set(params.kaisX, 0, params.kaisZ);
  kais.root.rotation.y = params.kaisYaw;

  hiba.root.position.set(params.hibaX, 0, params.hibaZ);
  hiba.root.rotation.y = params.hibaYaw;

  // 2. Pelvis vertical bob synced to stride (double frequency = 2 steps per cycle)
  const bobK = Math.abs(Math.sin(stridePhase)) * 0.032 * walkBlend;
  const bobH = Math.abs(Math.sin(stridePhase + 0.15)) * 0.028 * walkBlend;
  kais.pelvis.position.y = 0.883 + bobK;
  hiba.pelvis.position.y = 0.823 + bobH;

  // Gentle torso lean & breathing
  kais.chest.rotation.x = -0.05 * walkBlend + idleBreath * 0.015;
  kais.chest.rotation.y = Math.sin(stridePhase) * 0.05 * walkBlend;
  hiba.chest.rotation.x = -0.04 * walkBlend + Math.sin(params.elapsed * 2.1 + 0.6) * 0.015;
  hiba.chest.rotation.y = Math.sin(stridePhase + 0.15) * 0.04 * walkBlend;

  // Subtle affectionate head glance / sway
  kais.headGroup.rotation.y = -0.08 * (1 - walkBlend) + Math.sin(params.elapsed * 0.7) * 0.04;
  hiba.headGroup.rotation.y = 0.10 * (1 - walkBlend) + Math.sin(params.elapsed * 0.75 + 1.0) * 0.04;

  // 3. Legs stride & knee bend (feet never slide!)
  const legSwing = 0.56 * walkBlend;
  const kLegAngleL = Math.sin(stridePhase) * legSwing;
  const kLegAngleR = -Math.sin(stridePhase) * legSwing;
  kais.leftLeg.hipPivot.rotation.x = kLegAngleL;
  kais.rightLeg.hipPivot.rotation.x = kLegAngleR;
  kais.leftLeg.kneePivot.rotation.x = -Math.max(0, -Math.cos(stridePhase)) * 0.52 * walkBlend;
  kais.rightLeg.kneePivot.rotation.x = -Math.max(0, Math.cos(stridePhase)) * 0.52 * walkBlend;

  const hLegAngleL = Math.sin(stridePhase + 0.15) * legSwing * 0.92;
  const hLegAngleR = -Math.sin(stridePhase + 0.15) * legSwing * 0.92;
  hiba.leftLeg.hipPivot.rotation.x = hLegAngleL;
  hiba.rightLeg.hipPivot.rotation.x = hLegAngleR;
  hiba.leftLeg.kneePivot.rotation.x = -Math.max(0, -Math.cos(stridePhase + 0.15)) * 0.46 * walkBlend;
  hiba.rightLeg.kneePivot.rotation.x = -Math.max(0, Math.cos(stridePhase + 0.15)) * 0.46 * walkBlend;

  // Skirt, dupatta, and hair secondary motion
  if (hiba.skirtMesh) {
    hiba.skirtMesh.rotation.x = 0.05 * walkBlend + Math.sin(stridePhase * 2) * 0.03 * walkBlend;
  }
  if (hiba.dupattaTail) {
    hiba.dupattaTail.rotation.x = 0.14 + 0.14 * walkBlend + Math.sin(stridePhase) * 0.06 * walkBlend;
  }
  if (hiba.hairBack) {
    hiba.hairBack.rotation.x = 0.06 * walkBlend + Math.abs(Math.sin(stridePhase)) * 0.07 * walkBlend;
  }

  // 4. Outer free arms swing naturally opposite leg stride
  kais.leftArm.shoulderPivot.rotation.set(
    -Math.sin(stridePhase) * 0.42 * walkBlend + idleBreath * 0.02,
    0,
    -0.08,
  );
  kais.leftArm.elbowPivot.rotation.set(0.18 + 0.18 * walkBlend, 0, 0);

  hiba.rightArm.shoulderPivot.rotation.set(
    Math.sin(stridePhase + 0.15) * 0.36 * walkBlend + idleBreath * 0.02,
    0,
    0.09,
  );
  hiba.rightArm.elbowPivot.rotation.set(0.2 + 0.16 * walkBlend, 0, 0);

  // 5. CRITICAL HAND-HOLDING IK:
  // Update world matrices first so shoulder world positions are exact
  kais.root.updateMatrixWorld(true);
  hiba.root.updateMatrixWorld(true);

  kais.rightArm.shoulderPivot.getWorldPosition(_tmpVecA);
  hiba.leftArm.shoulderPivot.getWorldPosition(_tmpVecB);

  const kaisShoulder: Vec3 = { x: _tmpVecA.x, y: _tmpVecA.y, z: _tmpVecA.z };
  const hibaShoulder: Vec3 = { x: _tmpVecB.x, y: _tmpVecB.y, z: _tmpVecB.z };

  // Forward direction vector from average yaw
  const avgYaw = params.kaisYaw;
  const fwd: Vec3 = { x: -Math.sin(avgYaw), y: 0, z: -Math.cos(avgYaw) };
  const right: Vec3 = { x: Math.cos(avgYaw), y: 0, z: -Math.sin(avgYaw) };

  const claspTarget = computeHandClaspTarget(
    kaisShoulder,
    hibaShoulder,
    fwd,
    stridePhase,
    walkBlend,
  );

  // Pole vectors keep elbows bent gracefully slightly backward & outward
  const kaisPole: Vec3 = {
    x: -fwd.x * 0.9 - right.x * 0.25,
    y: -0.22,
    z: -fwd.z * 0.9 - right.z * 0.25,
  };
  const hibaPole: Vec3 = {
    x: -fwd.x * 0.9 + right.x * 0.25,
    y: -0.22,
    z: -fwd.z * 0.9 + right.z * 0.25,
  };

  const kaisIK = solveTwoBoneIK(
    kaisShoulder,
    claspTarget,
    kaisPole,
    kais.rightArm.upperLen,
    kais.rightArm.lowerLen,
  );
  const hibaIK = solveTwoBoneIK(
    hibaShoulder,
    claspTarget,
    hibaPole,
    hiba.leftArm.upperLen,
    hiba.leftArm.lowerLen,
  );

  applyArmIKWorldPositions(kais.rightArm, kaisIK.shoulderPos, kaisIK.elbowPos, kaisIK.handPos);
  applyArmIKWorldPositions(hiba.leftArm, hibaIK.shoulderPos, hibaIK.elbowPos, hibaIK.handPos);

  // Orient clasped hands slightly inward toward each other for a natural clasp look
  _tmpVecC.set(hibaIK.handPos.x, hibaIK.handPos.y, hibaIK.handPos.z);
  kais.rightArm.handGroup.rotation.set(0, 0, -0.25);
  hiba.leftArm.handGroup.rotation.set(0, 0, 0.25);
}
