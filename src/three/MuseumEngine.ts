import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { MuseumExhibitItem } from '../data/museumMedia';
import {
  MUSEUM_OBSTACLES,
  MUSEUM_PLACEMENTS,
  MUSEUM_ROOMS,
  getRoomAtPosition,
  type RoomDefinition,
} from '../game/museumLayout';
import {
  createInitialCoupleState,
  lerpAngle,
  stepCoupleMovement,
  type CoupleMovementState,
} from '../game/movement';
import {
  createHibaCharacter,
  createKaisCharacter,
  updateCouplePose,
  type CharacterRig,
} from './characterRig';
import { buildMuseumScene, type MuseumBuildResult, type VideoScreenHandle } from './museumBuilder';
import { createContactShadowTexture } from './proceduralTextures';

export interface EngineCallbacks {
  onRoomChange: (room: RoomDefinition) => void;
  onNearbyExhibitChange: (exhibit: MuseumExhibitItem | null) => void;
  onSelectExhibit: (exhibit: MuseumExhibitItem) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class MuseumEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private kaisRig: CharacterRig;
  private hibaRig: CharacterRig;
  private museum: MuseumBuildResult;

  private coupleState: CoupleMovementState;
  private cameraYaw = 0;
  private cameraPitch = 0.24;
  private smoothCamPos = new THREE.Vector3(1.45, 1.88, 8.2);
  private smoothCamLook = new THREE.Vector3(-0.95, 1.38, 2.8);

  private joystickInput = { x: 0, y: 0 };
  private keysPressed = new Set<string>();
  private paused = false;
  private isTitleMode = true;
  private activeRoomId = 1;
  private nearbyExhibitId: string | null = null;

  private raycaster = new THREE.Raycaster();
  private startTimeMs = performance.now();
  private lastFrameTimeMs = performance.now();
  private frameId = 0;
  private disposed = false;

  private pointerDownPos: { x: number; y: number; id: number; time: number } | null = null;
  private lookDragId: number | null = null;
  private lastLookX = 0;
  private lastLookY = 0;
  private videoCheckAccumulator = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf4efe7);
    this.scene.fog = new THREE.FogExp2(0xf4efe7, 0.011);

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 140);

    // Mandatory RoomEnvironment studio reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.setupLighting();

    const contactShadowTex = createContactShadowTexture();
    this.museum = buildMuseumScene(
      this.scene,
      this.renderer.capabilities.getMaxAnisotropy(),
      contactShadowTex,
      this.isSoftwareGl,
    );

    this.kaisRig = createKaisCharacter(contactShadowTex);
    this.hibaRig = createHibaCharacter(contactShadowTex);
    this.scene.add(this.kaisRig.root, this.hibaRig.root);

    this.coupleState = createInitialCoupleState(0, 4.5, 0);
    updateCouplePose(this.kaisRig, this.hibaRig, {
      ...this.coupleState,
      elapsed: 0,
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private setupLighting() {
    // Cool sky / warm stone bounce Hemisphere fill
    const hemi = new THREE.HemisphereLight(0xf6f8fc, 0xd8cec0, 0.92);
    hemi.position.set(0, 12, -40);
    this.scene.add(hemi);

    // Warm gallery skylight Directional Key Light (single shadow caster)
    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
    dirLight.position.set(12, 22, 10);
    dirLight.castShadow = !this.isSoftwareGl;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 85;
    dirLight.shadow.camera.left = -22;
    dirLight.shadow.camera.right = 22;
    dirLight.shadow.camera.top = 22;
    dirLight.shadow.camera.bottom = -22;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    this.scene.add(dirLight);

    // Warm ambient accents along the 6-room journey (budgeted <= 5 unshadowed PointLights)
    const roomLights: [number, number, number, number, number, number][] = [
      [0, 4.5, 0, 0xfff3e0, 1.1, 24],      // Room 1 Welcome
      [0, 4.6, -18, 0xfff6ea, 1.15, 28],   // Room 2 Photo Gallery
      [0, 4.5, -37, 0xfff3e2, 1.1, 26],    // Room 3 Memories
      [0, 4.8, -60, 0xfcead2, 1.25, 32],   // Room 4 Cinema
      [0, 4.8, -86, 0xffd7a3, 1.5, 30],    // Room 5 Special Warmth
      [0, 5.2, -103, 0xffd596, 1.75, 30],  // Room 6 Surprise Gold
    ];
    for (const [lx, ly, lz, color, intensity, distance] of roomLights) {
      const pt = new THREE.PointLight(color, intensity, distance, 1.5);
      pt.position.set(lx, ly, lz);
      this.scene.add(pt);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keysPressed.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private onBlur = () => {
    this.keysPressed.clear();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keysPressed.clear();
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.paused || this.isTitleMode) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY, id: e.pointerId, time: performance.now() };
    this.lookDragId = e.pointerId;
    this.lastLookX = e.clientX;
    this.lastLookY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.lookDragId !== e.pointerId || this.paused || this.isTitleMode) return;
    const dx = e.clientX - this.lastLookX;
    const dy = e.clientY - this.lastLookY;
    this.lastLookX = e.clientX;
    this.lastLookY = e.clientY;

    this.cameraYaw -= dx * 0.0045;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.003, 0.08, 0.56);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.lookDragId === e.pointerId) {
      this.lookDragId = null;
    }
    if (!this.pointerDownPos || this.pointerDownPos.id !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    const elapsed = performance.now() - this.pointerDownPos.time;
    this.pointerDownPos = null;

    // Short tap/click with minimal drag => raycast gallery exhibit
    if (dist < 14 && elapsed < 450 && !this.paused && !this.isTitleMode) {
      this.handleTapRaycast(e.clientX, e.clientY);
    }
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (this.lookDragId === e.pointerId) {
      this.lookDragId = null;
    }
    if (this.pointerDownPos?.id === e.pointerId) {
      this.pointerDownPos = null;
    }
  };

  private handleTapRaycast(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.museum.interactables, false);
    if (hits.length > 0 && hits[0].distance < 22) {
      const exhibit = this.museum.exhibitByMesh.get(hits[0].object);
      if (exhibit) {
        this.callbacks.onSelectExhibit(exhibit);
      }
    }
  }

  public setCallbacks(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  public setTitleMode(isTitle: boolean) {
    this.isTitleMode = isTitle;
    if (!isTitle) {
      // Snap camera smoothly behind couple as user enters museum
      this.cameraYaw = lerpAngle(this.cameraYaw, 0, 0.4);
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keysPressed.clear();
      this.joystickInput.x = 0;
      this.joystickInput.y = 0;
      for (const vs of this.museum.videoScreens) {
        if (vs.isPlaying) {
          vs.videoEl.pause();
          vs.isPlaying = false;
        }
      }
    }
  }

  public setJoystickInput(x: number, y: number) {
    this.joystickInput.x = x;
    this.joystickInput.y = y;
  }

  public teleportToRoom(roomId: number) {
    const room = MUSEUM_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    this.coupleState = createInitialCoupleState(room.spawnPoint.x, room.spawnPoint.z, room.spawnPoint.yaw);
    this.cameraYaw = room.spawnPoint.yaw;
    this.smoothCamPos.set(room.spawnPoint.x, 2.3, room.spawnPoint.z + 3.8);
    this.smoothCamLook.set(room.spawnPoint.x + 0.28, 1.32, room.spawnPoint.z);
    this.activeRoomId = room.id;
    this.callbacks.onRoomChange(room);
  }

  public getCouplePosition(): { x: number; z: number; roomId: number } {
    return {
      x: this.coupleState.kaisX,
      z: this.coupleState.kaisZ,
      roomId: this.activeRoomId,
    };
  }

  private getCombinedMoveInput(): { moveX: number; moveY: number } {
    let kx = 0;
    let ky = 0;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) ky += 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) ky -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) kx += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) kx -= 1;

    const moveX = Math.abs(this.joystickInput.x) > 0.05 ? this.joystickInput.x : kx;
    const moveY = Math.abs(this.joystickInput.y) > 0.05 ? this.joystickInput.y : ky;
    return { moveX, moveY };
  }

  private updateNearbyExhibitsAndVideos(dt: number) {
    this.videoCheckAccumulator += dt;
    if (this.videoCheckAccumulator < 0.22) return;
    this.videoCheckAccumulator = 0;

    const cx = (this.coupleState.kaisX + this.coupleState.hibaX) * 0.5;
    const cz = (this.coupleState.kaisZ + this.coupleState.hibaZ) * 0.5;

    // 1. Find closest exhibit within interactive range (7.2m)
    let closestExhibit: MuseumExhibitItem | null = null;
    let closestDist = 7.2;
    for (const p of MUSEUM_PLACEMENTS) {
      const d = Math.hypot(p.x - cx, p.z - cz);
      if (d < closestDist) {
        closestDist = d;
        closestExhibit = p.exhibit;
      }
    }

    const nextId = closestExhibit?.id ?? null;
    if (nextId !== this.nearbyExhibitId) {
      this.nearbyExhibitId = nextId;
      this.callbacks.onNearbyExhibitChange(closestExhibit);
    }

    // 2. Manage live VideoTexture playback budget (max 2 simultaneous on GPU, 0/1 on software GL)
    // Skip continuous live video texture decoding on software GL to keep navigation silky-smooth
    if (this.isSoftwareGl || this.paused) return;

    const maxActiveVideos = 2;
    const ranked: { handle: VideoScreenHandle; dist: number }[] = [];
    for (const vs of this.museum.videoScreens) {
      const dist = Math.hypot(vs.position.x - cx, vs.position.z - cz);
      ranked.push({ handle: vs, dist });
    }
    ranked.sort((a, b) => a.dist - b.dist);

    const activeSet = new Set<VideoScreenHandle>();
    for (let i = 0; i < Math.min(maxActiveVideos, ranked.length); i++) {
      if (ranked[i].dist < 10.5) {
        activeSet.add(ranked[i].handle);
      }
    }

    for (const { handle } of ranked) {
      if (activeSet.has(handle)) {
        if (!handle.videoTex) {
          handle.videoTex = new THREE.VideoTexture(handle.videoEl);
          handle.videoTex.colorSpace = THREE.SRGBColorSpace;
          handle.videoTex.minFilter = THREE.LinearFilter;
          handle.videoTex.magFilter = THREE.LinearFilter;
        }
        if (!handle.isPlaying) {
          handle.isPlaying = true;
          handle.videoEl.play().catch(() => {
            handle.isPlaying = false;
          });
        }
        if (handle.videoEl.readyState >= 2 && handle.material.map !== handle.videoTex) {
          handle.material.map = handle.videoTex;
          handle.material.emissiveMap = handle.videoTex;
          handle.material.needsUpdate = true;
        }
      } else if (handle.isPlaying) {
        handle.isPlaying = false;
        handle.videoEl.pause();
      }
    }
  }

  private updateCamera(dt: number, elapsed: number) {
    const centerX = (this.coupleState.kaisX + this.coupleState.hibaX) * 0.5;
    const centerZ = (this.coupleState.kaisZ + this.coupleState.hibaZ) * 0.5;

    if (this.isTitleMode) {
      // Frame both Kais & Hiba holding hands on the right side of the sunlit Welcome Gallery
      const orbitOffset = Math.sin(elapsed * 0.28) * 0.35;
      const desiredPosX = centerX + 1.45 + orbitOffset;
      const desiredPosZ = Math.min(9.4, centerZ + 3.7);
      _camTargetPos.set(desiredPosX, 1.88, desiredPosZ);
      _camLookTarget.set(centerX - 0.95, 1.38, centerZ - 1.7);
    } else {
      // Responsive third-person camera behind & slightly above the couple
      const followDist = this.camera.aspect < 0.85 ? 4.85 : 4.25;
      const horizDist = followDist * Math.cos(this.cameraPitch);
      const heightOffset = 1.35 + followDist * Math.sin(this.cameraPitch);

      const sinY = Math.sin(this.cameraYaw);
      const cosY = Math.cos(this.cameraYaw);

      _camLookTarget.set(centerX, 1.32, centerZ);
      _camTargetPos.set(
        centerX + sinY * horizDist,
        heightOffset,
        centerZ + cosY * horizDist,
      );

      // Wall pull-in raycast so camera never clips behind walls
      _rayOrigin.copy(_camLookTarget);
      _rayDir.copy(_camTargetPos).sub(_rayOrigin);
      const desiredLen = _rayDir.length();
      if (desiredLen > 0.1) {
        _rayDir.divideScalar(desiredLen);
        this.raycaster.set(_rayOrigin, _rayDir);
        this.raycaster.far = desiredLen;
        const wallHits = this.raycaster.intersectObjects(this.museum.wallColliders, false);
        this.raycaster.far = Infinity;
        if (wallHits.length > 0 && wallHits[0].distance < desiredLen) {
          const safeDist = Math.max(1.1, wallHits[0].distance - 0.35);
          _camTargetPos.copy(_rayOrigin).addScaledVector(_rayDir, safeDist);
        }
      }
    }

    const damp = 1 - Math.exp(-8.5 * dt);
    this.smoothCamPos.lerp(_camTargetPos, damp);
    this.smoothCamLook.lerp(_camLookTarget, damp);

    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamLook);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = Math.max(0, (nowMs - this.lastFrameTimeMs) / 1000);
    this.lastFrameTimeMs = nowMs;
    const dt = Math.min(rawDt, 0.05);
    const elapsed = (nowMs - this.startTimeMs) / 1000;

    if (!this.paused && !this.isTitleMode) {
      const { moveX, moveY } = this.getCombinedMoveInput();
      this.coupleState = stepCoupleMovement(
        this.coupleState,
        { moveX, moveY, cameraYaw: this.cameraYaw },
        dt,
        MUSEUM_OBSTACLES,
      );

      // Room change detection
      const room = getRoomAtPosition(this.coupleState.kaisX, this.coupleState.kaisZ);
      if (room.id !== this.activeRoomId) {
        this.activeRoomId = room.id;
        this.callbacks.onRoomChange(room);
      }

      this.updateNearbyExhibitsAndVideos(dt);
    }

    // Update character animations & hand-holding IK
    updateCouplePose(this.kaisRig, this.hibaRig, {
      ...this.coupleState,
      elapsed,
    });

    // Subtle celebration animations in Room 6
    this.museum.heartSculpture.rotation.y = elapsed * 0.55;
    this.museum.goldenMotes.rotation.y = Math.sin(elapsed * 0.15) * 0.08;
    this.museum.goldenMotes.position.y = Math.sin(elapsed * 0.7) * 0.12;

    this.updateCamera(dt, elapsed);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.museum.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
