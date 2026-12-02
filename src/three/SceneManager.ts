import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BUILDINGS } from '../data/officeMapData';
import { buildCampusScene, SceneBuildResult } from './builders';

export interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface SceneCallbacks {
  onSelectBuilding: (buildingId: string | null) => void;
  onHoverBuilding: (buildingId: string | null) => void;
  onFrameLabels: (labels: ProjectedLabel[], azimuthDeg: number) => void;
  onContextError?: () => void;
}

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _daySky = new THREE.Color(0xbae6fd);
const _sunsetSky = new THREE.Color(0xfdba74);
const _nightSky = new THREE.Color(0x0f172a);
const _sunColorDay = new THREE.Color(0xfffbeb);
const _sunColorSunset = new THREE.Color(0xfb923c);
const _moonColorNight = new THREE.Color(0x93c5fd);
const _hemiSkyDay = new THREE.Color(0xe0f2fe);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x65a30d);
const _hemiGroundNight = new THREE.Color(0x0f172a);

export const DEFAULT_CAMERA_POS: [number, number, number] = [0, 39, 48];
export const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 0, -1];

export class SceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private buildResult: SceneBuildResult;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private starPoints: THREE.Points;
  private starMat: THREE.PointsMaterial;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;
  private hoveredId: string | null = null;
  private selectedId: string | null = null;

  private flyActive = false;
  private flyDestPos = new THREE.Vector3(...DEFAULT_CAMERA_POS);
  private flyDestTarget = new THREE.Vector3(...DEFAULT_CAMERA_TARGET);

  private routeGroup = new THREE.Group();
  private routeCurve: THREE.CatmullRomCurve3 | null = null;
  private routeBeads: THREE.Mesh[] = [];
  private routeDisposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] } = {
    geos: [],
    mats: [],
  };

  private timeOfDay = 13.5; // 13:30 afternoon bright daylight by default
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private envRT: THREE.WebGLRenderTarget;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbae6fd);
    this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.0048);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 450);
    this.camera.position.set(...DEFAULT_CAMERA_POS);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...DEFAULT_CAMERA_TARGET);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 95;
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.screenSpacePanning = false;

    this.controls.addEventListener('start', () => {
      // Stop scripted fly-to when user manually grabs camera
      this.flyActive = false;
    });

    // Warm/Cool Studio Outdoor Lighting
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x65a30d, 0.72);
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.75);
    this.sunLight.position.set(28, 46, 22);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 140;
    const d = 40;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    // Night Starfield Dome
    const starPositions = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI * 0.42);
      const r = 165;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 10;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 1.15,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.starPoints = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.starPoints);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.buildResult = buildCampusScene(this.scene, maxAniso, this.isSoftwareGl);
    this.scene.add(this.routeGroup);

    this.raycaster.layers.set(1);
    this.setTimeOfDay(this.timeOfDay);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextError?.();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moved > 6) return; // Ignore orbit drags
    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.buildResult.interactiveHitBoxes, false);
    if (hits.length > 0) {
      const buildingId = hits[0].object.userData.buildingId as string;
      this.focusBuilding(buildingId);
      this.callbacks.onSelectBuilding(buildingId);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.buildResult.interactiveHitBoxes, false);
    const nextHover = hits.length > 0 ? (hits[0].object.userData.buildingId as string) : null;
    if (nextHover !== this.hoveredId) {
      this.hoveredId = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.updateBuildingHighlights();
      this.callbacks.onHoverBuilding(nextHover);
    }
  };

  private updateBuildingHighlights() {
    for (const entry of this.buildResult.buildingEntries) {
      const isSelected = entry.buildingId === this.selectedId;
      const isHovered = entry.buildingId === this.hoveredId;
      for (const mesh of entry.wallMeshes) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (isSelected) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = 0.22;
        } else if (isHovered) {
          mat.emissive.setHex(0xfde047);
          mat.emissiveIntensity = 0.14;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0.0;
        }
      }
    }
  }

  public setSelectedBuilding(buildingId: string | null) {
    this.selectedId = buildingId;
    this.updateBuildingHighlights();
  }

  public focusBuilding(buildingId: string) {
    const b = BUILDINGS.find((item) => item.id === buildingId);
    if (!b) return;
    this.selectedId = buildingId;
    this.updateBuildingHighlights();

    this.flyDestTarget.set(b.labelAnchor[0], 1.8, b.labelAnchor[2]);
    this.flyDestPos.set(
      b.labelAnchor[0] + b.cameraOffset[0],
      b.cameraOffset[1],
      b.labelAnchor[2] + b.cameraOffset[2],
    );
    this.flyActive = true;
  }

  public resetView() {
    this.selectedId = null;
    this.updateBuildingHighlights();
    this.flyDestPos.set(...DEFAULT_CAMERA_POS);
    this.flyDestTarget.set(...DEFAULT_CAMERA_TARGET);
    this.flyActive = true;
  }

  public setTimeOfDay(hours: number) {
    this.timeOfDay = Math.max(6, Math.min(22, hours));
    // Compute daylight factor (0 = night, 1 = bright midday), sunset peak around 17.5-18.5 or 6.5
    let dayFactor = 1;
    let sunsetFactor = 0;

    if (this.timeOfDay < 7.5) {
      dayFactor = THREE.MathUtils.smoothstep(this.timeOfDay, 6.0, 7.8);
      sunsetFactor = Math.sin(THREE.MathUtils.clamp((this.timeOfDay - 6.0) / 2.2, 0, 1) * Math.PI);
    } else if (this.timeOfDay > 16.5) {
      dayFactor = 1 - THREE.MathUtils.smoothstep(this.timeOfDay, 16.8, 19.2);
      sunsetFactor = Math.sin(THREE.MathUtils.clamp((this.timeOfDay - 16.5) / 2.8, 0, 1) * Math.PI);
    }
    const nightFactor = 1 - dayFactor;

    // Sky & Fog color blend
    _skyColor.copy(_nightSky).lerp(_daySky, dayFactor).lerp(_sunsetSky, sunsetFactor * 0.65);
    (this.scene.background as THREE.Color).copy(_skyColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_skyColor);
      this.scene.fog.density = THREE.MathUtils.lerp(0.0068, 0.0042, dayFactor);
    }

    // Sun/Moon arc
    const sunProgress = (this.timeOfDay - 6) / 13; // 6am -> 7pm
    const arcAngle = THREE.MathUtils.clamp(sunProgress, 0, 1) * Math.PI;
    if (dayFactor > 0.15) {
      this.sunLight.position.set(
        Math.cos(arcAngle) * -42,
        Math.max(12, Math.sin(arcAngle) * 52),
        22,
      );
      this.sunLight.color.copy(_sunColorDay).lerp(_sunColorSunset, sunsetFactor * 0.85);
      this.sunLight.intensity = THREE.MathUtils.lerp(0.4, 1.8, dayFactor);
    } else {
      // Cool moonlight at night
      this.sunLight.position.set(-22, 38, -18);
      this.sunLight.color.copy(_moonColorNight);
      this.sunLight.intensity = 0.55;
    }

    this.hemiLight.color.copy(_hemiSkyNight).lerp(_hemiSkyDay, dayFactor);
    this.hemiLight.groundColor.copy(_hemiGroundNight).lerp(_hemiGroundDay, dayFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.38, 0.78, dayFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.22, 0.58, dayFactor);

    // Stars at night
    this.starMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.45, 0.95) * 0.9;

    // Night lights inside buildings, street lamps, shrine, sign & car headlights
    const lampOn = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.85);
    const nr = this.buildResult.nightRegistry;
    for (const wm of nr.windowMats) {
      wm.emissiveIntensity = lampOn * 1.45;
      wm.color.setHex(lampOn > 0.45 ? 0xfef08a : 0x38bdf8);
    }
    nr.lampBulbMat.emissiveIntensity = 0.05 + lampOn * 2.2;
    nr.lampPoolMat.opacity = lampOn * 0.32;
    nr.shrineLight.intensity = lampOn * 3.8;
    nr.signLight.intensity = lampOn * 3.2;
    nr.carHeadlightMat.emissiveIntensity = 0.1 + lampOn * 2.1;
    for (const pt of nr.courtyardLights) {
      pt.intensity = lampOn * 4.2;
    }
  }

  public setRoute(points: [number, number, number][] | null) {
    // Clean up previous route meshes
    for (const g of this.routeDisposables.geos) g.dispose();
    for (const m of this.routeDisposables.mats) m.dispose();
    this.routeDisposables = { geos: [], mats: [] };
    this.routeGroup.clear();
    this.routeBeads = [];
    this.routeCurve = null;

    if (!points || points.length < 2) return;

    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.18);
    this.routeCurve = curve;

    // Glowing emerald route ribbon tube
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(24, points.length * 14), 0.24, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      transparent: true,
      opacity: 0.88,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.routeGroup.add(tubeMesh);
    this.routeDisposables.geos.push(tubeGeo);
    this.routeDisposables.mats.push(tubeMat);

    // Animated glowing beads along route
    const beadGeo = new THREE.SphereGeometry(0.34, 10, 10);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    this.routeDisposables.geos.push(beadGeo);
    this.routeDisposables.mats.push(beadMat);

    const beadCount = 6;
    for (let i = 0; i < beadCount; i++) {
      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.userData.offset = i / beadCount;
      this.routeGroup.add(bead);
      this.routeBeads.push(bead);
    }

    // Start (blue) & Destination (red-orange) pin markers
    const pinGeo = new THREE.ConeGeometry(0.55, 1.4, 8);
    const startMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.5,
    });
    const endMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.65,
    });
    this.routeDisposables.geos.push(pinGeo);
    this.routeDisposables.mats.push(startMat, endMat);

    const startPin = new THREE.Mesh(pinGeo, startMat);
    startPin.rotation.x = Math.PI;
    startPin.position.set(vecs[0].x, 1.5, vecs[0].z);

    const last = vecs[vecs.length - 1];
    const endPin = new THREE.Mesh(pinGeo, endMat);
    endPin.rotation.x = Math.PI;
    endPin.position.set(last.x, 1.8, last.z);
    this.routeGroup.add(startPin, endPin);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    this.elapsed += delta;

    // 1. Smoothly damped camera preset flight
    if (this.flyActive) {
      const lambda = 5.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.flyDestPos.x, lambda, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.flyDestPos.y, lambda, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.flyDestPos.z, lambda, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.flyDestTarget.x, lambda, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.flyDestTarget.y, lambda, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.flyDestTarget.z, lambda, delta);

      if (
        this.camera.position.distanceTo(this.flyDestPos) < 0.12 &&
        this.controls.target.distanceTo(this.flyDestTarget) < 0.12
      ) {
        this.flyActive = false;
      }
    }

    this.controls.update();

    // 2. Waving Thai Flag animation
    const { geometry: flagGeo, basePositions } = this.buildResult.flagWave;
    const posAttr = flagGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = basePositions[i];
      const by = basePositions[i + 1];
      const waveFactor = bx / 3.0; // 0 at pole, 1 at outer tip
      arr[i + 2] =
        Math.sin(bx * 2.3 - this.elapsed * 4.5) * 0.18 * waveFactor +
        Math.cos(by * 2.0 - this.elapsed * 3.0) * 0.04 * waveFactor;
    }
    posAttr.needsUpdate = true;

    // 3. Moving vehicles along ถนนสวรรค์วิถี
    for (const car of this.buildResult.movingCars) {
      car.group.position.x += car.dir * car.speed * delta;
      if (car.dir === 1 && car.group.position.x > car.maxX) car.group.position.x = car.minX;
      if (car.dir === -1 && car.group.position.x < car.minX) car.group.position.x = car.maxX;
    }

    // 4. Wayfinding animated beads
    if (this.routeCurve && this.routeBeads.length > 0) {
      for (const bead of this.routeBeads) {
        const t = ((this.elapsed * 0.28 + (bead.userData.offset as number)) % 1 + 1) % 1;
        this.routeCurve.getPointAt(t, _targetPos);
        bead.position.copy(_targetPos);
        bead.position.y += 0.22;
      }
    }

    // 5. Render scene
    this.renderer.render(this.scene, this.camera);

    // 6. Project 3D Thai labels to screen coordinates
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const projected: ProjectedLabel[] = BUILDINGS.map((b) => {
      _vec3.set(b.labelAnchor[0], b.labelAnchor[1], b.labelAnchor[2]);
      _vec3.project(this.camera);
      const visible = _vec3.z > -1 && _vec3.z < 1;
      return {
        id: b.id,
        x: (_vec3.x * 0.5 + 0.5) * width,
        y: (-_vec3.y * 0.5 + 0.5) * height,
        visible,
      };
    });

    // Azimuth angle for compass (North is -Z)
    _targetLook.subVectors(this.controls.target, this.camera.position);
    const azimuthDeg = THREE.MathUtils.radToDeg(Math.atan2(_targetLook.x, -_targetLook.z));
    this.callbacks.onFrameLabels(projected, azimuthDeg);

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
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.controls.dispose();
    this.envRT.dispose();
    this.starPoints.geometry.dispose();
    this.starMat.dispose();

    for (const g of this.buildResult.disposables.geometries) g.dispose();
    for (const m of this.buildResult.disposables.materials) m.dispose();
    for (const t of this.buildResult.disposables.textures) t.dispose();
    for (const g of this.routeDisposables.geos) g.dispose();
    for (const m of this.routeDisposables.mats) m.dispose();

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
