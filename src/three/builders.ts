import * as THREE from 'three';
import {
  createGateBannerTexture,
  createGroundLabelTexture,
  createOfficeSignTexture,
  createSoftShadowTexture,
  createThaiFlagTexture,
} from './textures';

export interface NightRegistry {
  windowMats: THREE.MeshStandardMaterial[];
  lampBulbMat: THREE.MeshStandardMaterial;
  lampPoolMat: THREE.MeshBasicMaterial;
  shrineLight: THREE.PointLight;
  signLight: THREE.PointLight;
  courtyardLights: THREE.PointLight[];
  carHeadlightMat: THREE.MeshStandardMaterial;
}

export interface BuildingMeshEntry {
  buildingId: string;
  group: THREE.Group;
  hitBox: THREE.Mesh;
  wallMeshes: THREE.Mesh[];
}

export interface AnimatedCar {
  group: THREE.Group;
  dir: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
}

export interface FlagWaveRef {
  geometry: THREE.PlaneGeometry;
  basePositions: Float32Array;
}

export interface SceneBuildResult {
  interactiveHitBoxes: THREE.Mesh[];
  buildingEntries: BuildingMeshEntry[];
  flagWave: FlagWaveRef;
  movingCars: AnimatedCar[];
  nightRegistry: NightRegistry;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

export function buildCampusScene(
  scene: THREE.Scene,
  maxAniso: number,
  isSoftwareGl: boolean,
): SceneBuildResult {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const shadowTex = trackTex(createSoftShadowTexture());
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );

  // Shared materials with calibrated PBR roughness/metalness
  const whiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82, metalness: 0.04 }),
  );
  const creamPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.88, metalness: 0.05 }),
  );
  const terracottaRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72, metalness: 0.08, flatShading: true }),
  );
  const darkRoofTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65, metalness: 0.12 }),
  );
  const woodDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7, metalness: 0.05 }),
  );
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.25 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.88 }),
  );
  const redAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55, metalness: 0.1 }),
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.82 }),
  );
  const darkPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.65 }),
  );

  // Night-reactive materials
  const windowMatMain = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0xffd166,
      emissiveIntensity: 0.0,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );
  const lampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xffd166,
      emissiveIntensity: 0.05,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );
  const lampPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  const carHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.1,
      roughness: 0.2,
    }),
  );

  const buildingEntries: BuildingMeshEntry[] = [];
  const interactiveHitBoxes: THREE.Mesh[] = [];

  function addContactShadow(parent: THREE.Object3D, w: number, d: number, y = 0.025) {
    const geo = trackGeo(new THREE.PlaneGeometry(w, d));
    const mesh = new THREE.Mesh(geo, shadowMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    parent.add(mesh);
  }

  function registerHitBox(
    buildingId: string,
    group: THREE.Group,
    w: number,
    h: number,
    d: number,
    centerOffset: [number, number, number] = [0, h / 2, 0],
    wallMeshes: THREE.Mesh[] = [],
  ) {
    const hitGeo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.set(centerOffset[0], centerOffset[1], centerOffset[2]);
    hitBox.userData.buildingId = buildingId;
    hitBox.layers.enable(1);
    group.add(hitBox);
    interactiveHitBoxes.push(hitBox);
    buildingEntries.push({ buildingId, group, hitBox, wallMeshes });
  }

  // Helper: create extruded gable roof prism along Z or X
  function createGableRoof(widthX: number, lengthZ: number, height: number, mat: THREE.Material): THREE.Mesh {
    const overhang = 0.55;
    const hw = widthX / 2 + overhang;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(0, height);
    shape.lineTo(hw, 0);
    shape.closePath();

    const extrudeLen = lengthZ + overhang * 2;
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: extrudeLen,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 1,
      }),
    );
    geo.translate(0, 0, -extrudeLen / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Helper: reusable multi-part Low-Poly building
  function createOfficeBuilding(opts: {
    width: number;
    length: number;
    floors: 1 | 2;
    roofHeight: number;
    roofColor?: number;
    porchSide: 'east' | 'west' | 'north' | 'south';
    windowsX: number;
    windowsZ: number;
  }): { group: THREE.Group; wallMesh: THREE.Mesh } {
    const g = new THREE.Group();
    const floorH = 2.4;
    const wallH = opts.floors * floorH;
    const plinthH = 0.35;

    // 1. Plinth base
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.width + 0.5, plinthH, opts.length + 0.5)),
      creamPlinthMat,
    );
    plinth.position.y = plinthH / 2;
    plinth.receiveShadow = true;
    plinth.castShadow = !isSoftwareGl;
    g.add(plinth);

    // 2. Main white stucco wall body (cloned material per building for subtle highlight feedback)
    const bWallMat = trackMat(whiteWallMat.clone());
    const wallMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.width, wallH, opts.length)),
      bWallMat,
    );
    wallMesh.position.y = plinthH + wallH / 2;
    wallMesh.castShadow = !isSoftwareGl;
    wallMesh.receiveShadow = true;
    g.add(wallMesh);

    // 3. Mid-floor horizontal trim band (for 2-story)
    if (opts.floors === 2) {
      const band = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(opts.width + 0.16, 0.18, opts.length + 0.16)),
        creamPlinthMat,
      );
      band.position.y = plinthH + floorH;
      g.add(band);
    }

    // 4. Gable Roof
    const rMat = opts.roofColor
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: opts.roofColor,
            roughness: 0.72,
            metalness: 0.08,
            flatShading: true,
          }),
        )
      : terracottaRoofMat;

    let roof: THREE.Mesh;
    if (opts.width >= opts.length) {
      // Ridge runs along X
      roof = createGableRoof(opts.length, opts.width, opts.roofHeight, rMat);
      roof.rotation.y = Math.PI / 2;
    } else {
      // Ridge runs along Z
      roof = createGableRoof(opts.width, opts.length, opts.roofHeight, rMat);
    }
    roof.position.y = plinthH + wallH;
    g.add(roof);

    // 5. Roof ridge cap
    const ridgeLen = Math.max(opts.width, opts.length) + 1.15;
    const ridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.width >= opts.length ? ridgeLen : 0.24, 0.18, opts.width >= opts.length ? 0.24 : ridgeLen)),
      darkRoofTrimMat,
    );
    ridge.position.y = plinthH + wallH + opts.roofHeight + 0.04;
    g.add(ridge);

    // 6. Windows on all sides
    const winGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.05, 0.12));
    const winFrameGeo = trackGeo(new THREE.BoxGeometry(1.12, 1.22, 0.08));

    const addWindowGrid = (
      count: number,
      span: number,
      fixedCoord: number,
      isXWall: boolean,
    ) => {
      for (let fl = 0; fl < opts.floors; fl++) {
        const wy = plinthH + fl * floorH + 1.25;
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * (span - 2.2);
          // Skip center ground floor window where porch door sits
          if (fl === 0 && Math.abs(t) < 0.9) {
            if (
              (opts.porchSide === 'east' && isXWall && fixedCoord > 0) ||
              (opts.porchSide === 'west' && isXWall && fixedCoord < 0) ||
              (opts.porchSide === 'north' && !isXWall && fixedCoord < 0) ||
              (opts.porchSide === 'south' && !isXWall && fixedCoord > 0)
            ) {
              continue;
            }
          }
          const frame = new THREE.Mesh(winFrameGeo, frameMat);
          const pane = new THREE.Mesh(winGeo, windowMatMain);
          if (isXWall) {
            frame.rotation.y = Math.PI / 2;
            pane.rotation.y = Math.PI / 2;
            frame.position.set(fixedCoord, wy, t);
            pane.position.set(fixedCoord + (fixedCoord > 0 ? 0.03 : -0.03), wy, t);
          } else {
            frame.position.set(t, wy, fixedCoord);
            pane.position.set(t, wy, fixedCoord + (fixedCoord > 0 ? 0.03 : -0.03));
          }
          g.add(frame, pane);
        }
      }
    };

    addWindowGrid(opts.windowsZ, opts.length, opts.width / 2 + 0.02, true);
    addWindowGrid(opts.windowsZ, opts.length, -opts.width / 2 - 0.02, true);
    addWindowGrid(opts.windowsX, opts.width, opts.length / 2 + 0.02, false);
    addWindowGrid(opts.windowsX, opts.width, -opts.length / 2 - 0.02, false);

    // 7. Entrance Porch with Columns, Canopy, Steps & Wooden Door
    const porchGroup = new THREE.Group();
    const doorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.9, 0.14)), woodDoorMat);
    doorMesh.position.set(0, plinthH + 0.95, 0.03);
    porchGroup.add(doorMesh);

    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.2, 1.5)), rMat);
    canopy.position.set(0, plinthH + 2.2, 0.75);
    canopy.castShadow = !isSoftwareGl;
    porchGroup.add(canopy);

    const colGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.15, 8));
    [-1.05, 1.05].forEach((cx) => {
      const col = new THREE.Mesh(colGeo, whiteWallMat);
      col.position.set(cx, plinthH + 1.08, 1.3);
      porchGroup.add(col);
    });

    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.18, 1.4)), creamPlinthMat);
    step1.position.set(0, 0.09, 0.7);
    porchGroup.add(step1);

    if (opts.porchSide === 'east') {
      porchGroup.rotation.y = Math.PI / 2;
      porchGroup.position.x = opts.width / 2;
    } else if (opts.porchSide === 'west') {
      porchGroup.rotation.y = -Math.PI / 2;
      porchGroup.position.x = -opts.width / 2;
    } else if (opts.porchSide === 'north') {
      porchGroup.rotation.y = Math.PI;
      porchGroup.position.z = -opts.length / 2;
    } else {
      porchGroup.position.z = opts.length / 2;
    }
    g.add(porchGroup);

    // 8. Rooftop AC condenser accents
    const acGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.55, 0.38));
    const ac = new THREE.Mesh(acGeo, steelMat);
    ac.position.set(opts.width * 0.25, plinthH + 0.7, opts.length / 2 + 0.2);
    g.add(ac);

    addContactShadow(g, opts.width + 2.4, opts.length + 2.4);
    return { group: g, wallMesh };
  }

  // =========================================================================
  // 1. TERRAIN, SURROUNDING CITY BLOCKS, MAIN ROAD (ถ.สวรรค์วิถี) & COURTYARD
  // =========================================================================
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa7d489, roughness: 0.94, metalness: 0.0 }),
  );
  const outerGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(280, 280)), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Campus concrete/grass base slab
  const campusYardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbe8a4, roughness: 0.9, metalness: 0.0 }),
  );
  const campusYard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 0.14, 48)), campusYardMat);
  campusYard.position.set(0, -0.05, 2.5);
  campusYard.receiveShadow = true;
  scene.add(campusYard);

  // Main Road on North: ถนนสวรรค์วิถี (Z = -26)
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, metalness: 0.05 }),
  );
  const mainRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(260, 0.12, 8.2)), asphaltMat);
  mainRoad.position.set(0, 0.01, -25.8);
  mainRoad.receiveShadow = true;
  scene.add(mainRoad);

  // Dashed lane lines on ถนนสวรรค์วิถี
  const roadLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 }),
  );
  const dashGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.03, 0.22));
  for (let x = -110; x <= 110; x += 6.5) {
    const dash = new THREE.Mesh(dashGeo, roadLineMat);
    dash.position.set(x, 0.075, -25.8);
    scene.add(dash);
  }

  // Front Sidewalk along North perimeter
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
  );
  const sidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(62, 0.14, 2.6)), sidewalkMat);
  sidewalk.position.set(0, 0.03, -20.5);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  // Street Label "ถ. สวรรค์วิถี" on the road
  const roadLabelTex = trackTex(createGroundLabelTexture('ถ. สวรรค์วิถี', '#F8FAFC', null, maxAniso));
  const roadLabelMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(9.5, 2.6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: roadLabelTex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    ),
  );
  roadLabelMesh.rotation.x = -Math.PI / 2;
  roadLabelMesh.position.set(-22, 0.09, -23.7);
  scene.add(roadLabelMesh);

  // Internal One-Way Asphalt Loop Road around ลานนิโรจน์นภาพร
  const loopSegments: [number, number, number, number][] = [
    // [x, z, widthX, depthZ]
    [14.5, -3.5, 3.8, 33.5], // East leg from entrance down to south turn
    [-15.5, -3.5, 3.8, 33.5], // West leg from south turn up to exit
    [-0.5, -13.5, 33.8, 3.6], // North leg inside front gates
    [-0.5, 12.5, 33.8, 3.8], // South leg in front of Building 2 & Hall
  ];
  loopSegments.forEach(([x, z, w, d]) => {
    const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.1, d)), asphaltMat);
    seg.position.set(x, 0.04, z);
    seg.receiveShadow = true;
    scene.add(seg);
  });

  // White dashed center markings on internal loop road
  const whiteStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  for (let z = -12; z <= 11; z += 3.2) {
    const sE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.02, 1.5)), whiteStripeMat);
    sE.position.set(14.5, 0.095, z);
    const sW = sE.clone();
    sW.position.x = -15.5;
    scene.add(sE, sW);
  }
  for (let x = -13; x <= 12; x += 3.2) {
    const sN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.02, 0.14)), whiteStripeMat);
    sN.position.set(x, 0.095, -13.5);
    const sS = sN.clone();
    sS.position.z = 12.5;
    scene.add(sN, sS);
  }

  // Front Perimeter Fence (with openings at East Entrance X=14.5 & West Exit X=-15.5)
  const fenceWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 }));
  const fenceCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 }));
  const fenceSpans: [number, number][] = [
    [-23.5, 8.5], // West of Exit Gate
    [-0.5, 22.5], // Between Exit Gate & Entrance Gate
    [22.5, 8.5], // East of Entrance Gate
  ];
  fenceSpans.forEach(([cx, w]) => {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 1.1, 0.35)), fenceWallMat);
    wall.position.set(cx, 0.55, -19.2);
    wall.castShadow = !isSoftwareGl;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.1, 0.15, 0.45)), fenceCapMat);
    cap.position.set(cx, 1.15, -19.2);
    scene.add(wall, cap);
  });

  // =========================================================================
  // 2. CENTRAL ZONE: ลานนิโรจน์นภาพร (Courtyard, Parking, Cars, Plaque)
  // =========================================================================
  const courtyardGroup = new THREE.Group();
  const courtyardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc28e5c, roughness: 0.88, metalness: 0.02 }),
  );
  const courtyardSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24.5, 0.14, 21.0)), courtyardMat);
  courtyardSlab.position.set(-0.5, 0.05, -0.5);
  courtyardSlab.receiveShadow = true;
  courtyardGroup.add(courtyardSlab);

  // Curb border around ลานนิโรจน์นภาพร
  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 }));
  const curbN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(25.0, 0.22, 0.35)), curbMat);
  curbN.position.set(-0.5, 0.11, -11.0);
  const curbS = curbN.clone();
  curbS.position.z = 10.0;
  const curbE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.22, 21.4)), curbMat);
  curbE.position.set(11.8, 0.11, -0.5);
  const curbW = curbE.clone();
  curbW.position.x = -12.8;
  courtyardGroup.add(curbN, curbS, curbE, curbW);

  // Parking bay white stall lines
  for (let px = -9.5; px <= 8.5; px += 2.25) {
    const lineN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.02, 3.6)), whiteStripeMat);
    lineN.position.set(px, 0.13, -7.2);
    const lineS = lineN.clone();
    lineS.position.z = 6.2;
    courtyardGroup.add(lineN, lineS);
  }

  // Ground text "ลานนิโรจน์นภาพร" in center
  const plazaTex = trackTex(createGroundLabelTexture('ลานนิโรจน์นภาพร', '#FFFBEB', null, maxAniso));
  const plazaTextMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11.0, 3.0)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: plazaTex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    ),
  );
  plazaTextMesh.rotation.x = -Math.PI / 2;
  plazaTextMesh.position.set(-0.5, 0.14, -0.5);
  courtyardGroup.add(plazaTextMesh);

  registerHitBox('niroj-courtyard', courtyardGroup, 24.5, 2.5, 21.0, [-0.5, 1.25, -0.5]);
  scene.add(courtyardGroup);

  // Cute Low-Poly Parked Vehicles Helper
  function createLowPolyCar(bodyColor: number, isVan = false): THREE.Group {
    const car = new THREE.Group();
    const carMat = trackMat(
      new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.25 }),
    );
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.5 }),
    );
    const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));

    const bodyLen = isVan ? 2.45 : 2.15;
    const bodyH = isVan ? 0.88 : 0.58;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, bodyH, bodyLen)), carMat);
    body.position.y = 0.28 + bodyH / 2;
    body.castShadow = !isSoftwareGl;
    car.add(body);

    if (!isVan) {
      const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.46, 1.18)), carMat);
      cabin.position.set(0, 0.28 + bodyH + 0.22, -0.1);
      cabin.castShadow = !isSoftwareGl;
      car.add(cabin);
      const wind = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.07, 0.36, 1.02)), glassMat);
      wind.position.set(0, 0.28 + bodyH + 0.21, -0.1);
      car.add(wind);
    } else {
      const wind = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.21, 0.38, 1.75)), glassMat);
      wind.position.set(0, 0.28 + bodyH - 0.22, 0.15);
      car.add(wind);
    }

    // 4 wheels
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 10));
    [
      [-0.58, 0.22, 0.65],
      [0.58, 0.22, 0.65],
      [-0.58, 0.22, -0.65],
      [0.58, 0.22, -0.65],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      car.add(w);
    });

    // Headlights
    const hlGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.06));
    [-0.36, 0.36].forEach((hx) => {
      const hl = new THREE.Mesh(hlGeo, carHeadlightMat);
      hl.position.set(hx, 0.5, bodyLen / 2 + 0.02);
      car.add(hl);
    });

    addContactShadow(car, 1.6, bodyLen + 0.4, 0.03);
    return car;
  }

  // Park colorful low-poly cars & vans inside ลานนิโรจน์นภาพร (matching Image 2!)
  const carColors = [0xfacc15, 0xf97316, 0x38bdf8, 0xfbbf24, 0xfb923c];
  [-8.3, -6.1, -3.9, 0.6, 2.8, 5.0, 7.2].forEach((px, idx) => {
    const isVan = idx >= 4;
    const car = createLowPolyCar(isVan ? 0xf8fafc : carColors[idx % carColors.length], isVan);
    car.position.set(px, 0.12, -7.2);
    car.rotation.y = Math.PI;
    scene.add(car);
  });
  [-8.3, -6.1, -1.6, 0.6, 2.8, 7.2].forEach((px, idx) => {
    const car = createLowPolyCar(carColors[(idx + 2) % carColors.length], false);
    car.position.set(px, 0.12, 6.2);
    scene.add(car);
  });

  // Red Low-Poly Motorcycles parked near East Supervision zone (as shown in Image 2)
  function createMotorcycle(): THREE.Group {
    const moto = new THREE.Group();
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.4, 0.95)), redAccentMat);
    frame.position.y = 0.42;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.5)), darkPoleMat);
    seat.position.set(0, 0.65, -0.1);
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8));
    const wF = new THREE.Mesh(wheelGeo, darkPoleMat);
    wF.rotation.z = Math.PI / 2;
    wF.position.set(0, 0.2, 0.36);
    const wB = wF.clone();
    wB.position.z = -0.36;
    moto.add(frame, seat, wF, wB);
    return moto;
  }
  for (let i = 0; i < 5; i++) {
    const m = createMotorcycle();
    m.position.set(17.4, 0.05, 11.4 + i * 0.95);
    m.rotation.y = -Math.PI / 2;
    scene.add(m);
  }

  // =========================================================================
  // 3. WEST ZONE: อาคาร 1 (กลุ่มอำนวยการ)
  // =========================================================================
  const b1 = createOfficeBuilding({
    width: 6.2,
    length: 23.0,
    floors: 2,
    roofHeight: 2.3,
    roofColor: 0x9a3412,
    porchSide: 'east',
    windowsX: 2,
    windowsZ: 8,
  });
  b1.group.position.set(-22.5, 0, 1.5);
  registerHitBox('building-1', b1.group, 7.2, 8.2, 24.0, [0, 4.1, 0], [b1.wallMesh]);
  scene.add(b1.group);

  // =========================================================================
  // 4. EAST ZONE: อาคารนิเทศ สีขาว จำนวน 3 อาคาร
  // =========================================================================
  const supGroup = new THREE.Group();
  const supWallMeshes: THREE.Mesh[] = [];

  const sup1 = createOfficeBuilding({
    width: 5.5,
    length: 8.4,
    floors: 2,
    roofHeight: 2.0,
    roofColor: 0x0f766e,
    porchSide: 'west',
    windowsX: 2,
    windowsZ: 3,
  });
  sup1.group.position.set(21.5, 0, -9.5);
  supGroup.add(sup1.group);
  supWallMeshes.push(sup1.wallMesh);

  const sup2 = createOfficeBuilding({
    width: 5.5,
    length: 8.4,
    floors: 2,
    roofHeight: 2.0,
    roofColor: 0x0f766e,
    porchSide: 'west',
    windowsX: 2,
    windowsZ: 3,
  });
  sup2.group.position.set(21.5, 0, -0.2);
  supGroup.add(sup2.group);
  supWallMeshes.push(sup2.wallMesh);

  const sup3 = createOfficeBuilding({
    width: 5.2,
    length: 6.4,
    floors: 1,
    roofHeight: 1.8,
    roofColor: 0x0f766e,
    porchSide: 'west',
    windowsX: 2,
    windowsZ: 2,
  });
  sup3.group.position.set(21.5, 0, 8.2);
  supGroup.add(sup3.group);
  supWallMeshes.push(sup3.wallMesh);

  // Covered walkways connecting the 3 supervision buildings
  const walkwayRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.6 }));
  [-4.8, 4.5].forEach((wz) => {
    const linkRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.16, 1.8)), walkwayRoofMat);
    linkRoof.position.set(20.6, 2.5, wz);
    const linkFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.25, 1.6)), creamPlinthMat);
    linkFloor.position.set(20.6, 0.125, wz);
    supGroup.add(linkRoof, linkFloor);
  });

  registerHitBox('supervision-cluster', supGroup, 7.2, 8.0, 26.0, [21.5, 4.0, -0.6], supWallMeshes);
  scene.add(supGroup);

  // =========================================================================
  // 5. SOUTH ZONE: ห้องประชุมแสงเทียน (ด้านซ้าย) & อาคาร 2 สีขาว (ด้านขวา)
  // =========================================================================
  const hall = createOfficeBuilding({
    width: 12.6,
    length: 7.4,
    floors: 2,
    roofHeight: 2.5,
    roofColor: 0xb45309,
    porchSide: 'north',
    windowsX: 4,
    windowsZ: 2,
  });
  hall.group.position.set(-9.5, 0, 19.5);
  registerHitBox('saengthian-hall', hall.group, 13.6, 8.5, 8.6, [0, 4.25, 0], [hall.wallMesh]);
  scene.add(hall.group);

  const b2 = createOfficeBuilding({
    width: 17.8,
    length: 6.8,
    floors: 2,
    roofHeight: 2.3,
    roofColor: 0x9a3412,
    porchSide: 'north',
    windowsX: 6,
    windowsZ: 2,
  });
  b2.group.position.set(10.5, 0, 19.5);
  registerHitBox('building-2', b2.group, 18.8, 8.2, 7.8, [0, 4.1, 0], [b2.wallMesh]);
  scene.add(b2.group);

  // =========================================================================
  // 6. NORTH FRONT ZONE: ซุ้มพระ, ประตูทางเข้า/ออก, ป้ายสำนักงาน, เสาธง, เต็นท์
  // =========================================================================
  // 6A. ซุ้มพระ & ประตูทางเข้า (ทิศตะวันออก)
  const shrineGateGroup = new THREE.Group();

  // East Entrance Gate Arch (X = 14.5, Z = -19.2)
  function createGateArch(bannerText: string, bannerColor: string): THREE.Group {
    const gate = new THREE.Group();
    const pillarGeo = trackGeo(new THREE.BoxGeometry(0.75, 4.2, 0.75));
    const capGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.35, 0.95));
    [-2.4, 2.4].forEach((gx) => {
      const p = new THREE.Mesh(pillarGeo, creamPlinthMat);
      p.position.set(gx, 2.1, 0);
      p.castShadow = !isSoftwareGl;
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(gx, 4.35, 0);
      gate.add(p, cap);
    });
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.85, 0.55)), darkRoofTrimMat);
    beam.position.set(0, 4.0, 0);
    beam.castShadow = !isSoftwareGl;
    gate.add(beam);

    const bTex = trackTex(createGateBannerTexture(bannerText, bannerColor, maxAniso));
    const bMat = trackMat(new THREE.MeshBasicMaterial({ map: bTex }));
    const boardF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 0.72)), bMat);
    boardF.position.set(0, 4.0, -0.29);
    boardF.rotation.y = Math.PI;
    const boardB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 0.72)), bMat);
    boardB.position.set(0, 4.0, 0.29);
    gate.add(boardF, boardB);

    // Barrier arm
    const barrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.1, 0.1)), redAccentMat);
    barrier.position.set(-0.3, 1.05, 0);
    gate.add(barrier);

    return gate;
  }

  const eastGate = createGateArch('ประตูทางเข้า · สพป.นว.1', '#15803D');
  eastGate.position.set(14.5, 0, -19.2);
  shrineGateGroup.add(eastGate);

  // Guardhouse next to East Entrance (X = 10.6, Z = -17.4)
  const guardHouse = new THREE.Group();
  const ghBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.2, 2.0)), whiteWallMat);
  ghBase.position.y = 1.1;
  ghBase.castShadow = !isSoftwareGl;
  const ghRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.75, 0.9, 4)), terracottaRoofMat);
  ghRoof.rotation.y = Math.PI / 4;
  ghRoof.position.y = 2.65;
  const ghWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.85, 2.05)), windowMatMain);
  ghWin.position.y = 1.4;
  guardHouse.add(ghBase, ghRoof, ghWin);
  guardHouse.position.set(10.6, 0, -17.4);
  shrineGateGroup.add(guardHouse);

  // ซุ้มพระพุทธรูป (X = 6.5, Z = -16.8)
  const pavilion = new THREE.Group();
  const stepA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.24, 3.6)), creamPlinthMat);
  stepA.position.y = 0.12;
  const stepB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.24, 3.0)), whiteWallMat);
  stepB.position.y = 0.36;
  pavilion.add(stepA, stepB);

  const pavColGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 8));
  [
    [-1.1, -1.1],
    [1.1, -1.1],
    [-1.1, 1.1],
    [1.1, 1.1],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(pavColGeo, redAccentMat);
    col.position.set(px, 1.75, pz);
    col.castShadow = !isSoftwareGl;
    pavilion.add(col);
  });

  // Two-tier Thai Pavilion Roof
  const pavRoof1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.5, 1.1, 4)), redAccentMat);
  pavRoof1.rotation.y = Math.PI / 4;
  pavRoof1.position.y = 3.55;
  pavRoof1.castShadow = !isSoftwareGl;
  const pavRoof2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.65, 0.95, 4)), goldMat);
  pavRoof2.rotation.y = Math.PI / 4;
  pavRoof2.position.y = 4.25;
  const chofah = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.85, 6)), goldMat);
  chofah.position.y = 5.05;
  pavilion.add(pavRoof1, pavRoof2, chofah);

  // Golden Seated Buddha Statue inside pavilion
  const lotusBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.78, 0.4, 8)), goldMat);
  lotusBase.position.y = 0.68;
  const legs = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.62, 0.28, 8)), goldMat);
  legs.position.y = 1.02;
  const torso = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 0.85, 8)), goldMat);
  torso.position.y = 1.5;
  const head = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.24, 1)), goldMat);
  head.position.y = 2.02;
  const crown = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.25, 6)), goldMat);
  crown.position.y = 2.34;
  pavilion.add(lotusBase, legs, torso, head, crown);

  const shrineLight = new THREE.PointLight(0xffcf6b, 0, 12, 1.8);
  shrineLight.position.set(0, 2.5, 0);
  pavilion.add(shrineLight);

  addContactShadow(pavilion, 4.4, 4.4);
  pavilion.position.set(6.4, 0, -16.8);
  shrineGateGroup.add(pavilion);

  registerHitBox('buddha-shrine', shrineGateGroup, 11.5, 5.5, 5.5, [10.5, 2.75, -17.5]);
  scene.add(shrineGateGroup);

  // 6B. Red & Yellow Event Tents (เต็นท์รับรอง, X = -7.5, Z = -16.8)
  const tentsGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const tx = -9.8 + i * 2.45;
    const tent = new THREE.Group();
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6));
    [
      [-1.05, -1.05],
      [1.05, -1.05],
      [-1.05, 1.05],
      [1.05, 1.05],
    ].forEach(([lx, lz]) => {
      const l = new THREE.Mesh(legGeo, steelMat);
      l.position.set(lx, 1.05, lz);
      tent.add(l);
    });
    const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.75, 1.1, 4)), redAccentMat);
    canopy.rotation.y = Math.PI / 4;
    canopy.position.y = 2.65;
    canopy.castShadow = !isSoftwareGl;
    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.16, 2.35)), goldMat);
    trim.position.y = 2.08;
    tent.add(canopy, trim);
    tent.position.set(tx, 0, -16.8);
    tentsGroup.add(tent);
  }
  scene.add(tentsGroup);

  // 6C. Main Office Sign along ถนนสวรรค์วิถี (X = -1.0, Z = -20.0)
  const signGroup = new THREE.Group();
  const signBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.65, 1.2)), creamPlinthMat);
  signBase.position.y = 0.325;
  signBase.castShadow = !isSoftwareGl;
  const signPillarGeo = trackGeo(new THREE.BoxGeometry(0.55, 3.1, 0.65));
  [-3.2, 3.2].forEach((sx) => {
    const sp = new THREE.Mesh(signPillarGeo, darkRoofTrimMat);
    sp.position.set(sx, 1.85, 0);
    sp.castShadow = !isSoftwareGl;
    signGroup.add(sp);
  });
  const signBoardBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 1.9, 0.32)), goldMat);
  signBoardBox.position.y = 2.25;
  signBoardBox.castShadow = !isSoftwareGl;
  signGroup.add(signBase, signBoardBox);

  const signTex = trackTex(createOfficeSignTexture(maxAniso));
  const signFaceMat = trackMat(new THREE.MeshBasicMaterial({ map: signTex }));
  const signFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.95, 1.72)), signFaceMat);
  signFront.position.set(0, 2.25, -0.18);
  signFront.rotation.y = Math.PI; // Faces North (-Z) toward ถนนสวรรค์วิถี
  const signBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.95, 1.72)), signFaceMat);
  signBack.position.set(0, 2.25, 0.18); // Also readable from inside courtyard
  signGroup.add(signFront, signBack);

  const signLight = new THREE.PointLight(0xfff3c4, 0, 12, 1.8);
  signLight.position.set(0, 3.6, -1.2);
  signGroup.add(signLight);

  signGroup.position.set(-1.0, 0, -20.0);
  registerHitBox('office-sign', signGroup, 7.8, 3.8, 2.4, [0, 1.9, 0]);
  scene.add(signGroup);

  // 6D. เสาธงชาติไทย & ประตูทางออก (ทิศตะวันตก, X = -15.5 to -20.5, Z = -17.5)
  const flagExitGroup = new THREE.Group();

  const westGate = createGateArch('ประตูทางออก (ทิศตะวันตก)', '#B91C1C');
  westGate.position.set(-15.5, 0, -19.2);
  flagExitGroup.add(westGate);

  // Thai Flagpole in front of Building 1 (West side facing main road)
  const flagpoleGroup = new THREE.Group();
  const fpBase1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.7, 0.25, 12)), creamPlinthMat);
  fpBase1.position.y = 0.125;
  const fpBase2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.0, 1.15, 0.25, 12)), whiteWallMat);
  fpBase2.position.y = 0.375;
  const fpPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 8.2, 10)), steelMat);
  fpPole.position.y = 4.55;
  fpPole.castShadow = !isSoftwareGl;
  const fpOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 10)), goldMat);
  fpOrb.position.y = 8.75;
  flagpoleGroup.add(fpBase1, fpBase2, fpPole, fpOrb);

  const flagTex = trackTex(createThaiFlagTexture(maxAniso));
  const flagGeo = trackGeo(new THREE.PlaneGeometry(3.0, 1.95, 16, 8));
  // Shift plane so left edge attaches cleanly to the pole
  flagGeo.translate(1.5, 0, 0);
  const flagBasePositions = new Float32Array(flagGeo.attributes.position.array);
  const flagMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: flagTex,
      side: THREE.DoubleSide,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.06, 7.55, 0);
  flagMesh.castShadow = !isSoftwareGl;
  flagpoleGroup.add(flagMesh);

  flagpoleGroup.position.set(-20.5, 0, -16.8);
  flagExitGroup.add(flagpoleGroup);

  registerHitBox('flagpole-exit', flagExitGroup, 8.5, 9.0, 5.5, [-18.0, 4.5, -18.0]);
  scene.add(flagExitGroup);

  // =========================================================================
  // 7. STREET LAMPS & NIGHT LIGHTING RIG
  // =========================================================================
  const courtyardLights: THREE.PointLight[] = [];

  function createStreetLamp(x: number, z: number, rotY: number, addLight = false) {
    const lamp = new THREE.Group();
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.1, 3.8, 8)), darkPoleMat);
    post.position.y = 1.9;
    post.castShadow = !isSoftwareGl;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.9)), darkPoleMat);
    arm.position.set(0, 3.8, 0.4);
    const hood = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.2, 8)), darkPoleMat);
    hood.position.set(0, 3.74, 0.8);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), lampBulbMat);
    bulb.position.set(0, 3.6, 0.8);

    const pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.6, 16)), lampPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.12, 0.8);

    lamp.add(post, arm, hood, bulb, pool);
    lamp.position.set(x, 0, z);
    lamp.rotation.y = rotY;
    scene.add(lamp);

    if (addLight && !isSoftwareGl) {
      const pt = new THREE.PointLight(0xffd27d, 0, 16, 1.7);
      pt.position.set(x, 3.4, z);
      scene.add(pt);
      courtyardLights.push(pt);
    }
  }

  // Lamps along ถนนสวรรค์วิถี
  [-24, -12, 0, 12, 24].forEach((lx, idx) => {
    createStreetLamp(lx, -21.2, Math.PI, idx % 2 === 0);
  });
  // Lamps inside ลานนิโรจน์นภาพร
  createStreetLamp(-13.2, -5.0, Math.PI / 2, true);
  createStreetLamp(-13.2, 6.0, Math.PI / 2, false);
  createStreetLamp(12.2, -5.0, -Math.PI / 2, true);
  createStreetLamp(12.2, 6.0, -Math.PI / 2, false);
  createStreetLamp(0.0, 10.6, Math.PI, true);

  // =========================================================================
  // 8. LOW-POLY TREES, HEDGES & SURROUNDING NEIGHBORHOOD CONTEXT
  // =========================================================================
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
  const leafPalette = [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d];
  const leafMats = leafPalette.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true })),
  );

  function createLowPolyTree(x: number, z: number, scale = 1.0, variant = 0) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 7)), trunkMat);
    trunk.position.y = 0.7;
    trunk.castShadow = !isSoftwareGl;
    tree.add(trunk);

    const lMat = leafMats[variant % leafMats.length];
    const c1 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.15, 0)), lMat);
    c1.position.y = 2.15;
    c1.castShadow = !isSoftwareGl;
    const c2 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.85, 0)), lMat);
    c2.position.set(0.45, 2.85, 0.25);
    c2.castShadow = !isSoftwareGl;
    const c3 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.75, 0)), lMat);
    c3.position.set(-0.4, 2.65, -0.3);
    tree.add(c1, c2, c3);

    addContactShadow(tree, 2.4, 2.4);
    tree.scale.setScalar(scale);
    tree.position.set(x, 0, z);
    scene.add(tree);
  }

  // Campus trees matching map greenery
  const treeCoords: [number, number, number][] = [
    [-10.5, -10.0, 1.05],
    [-11.0, -4.5, 0.9],
    [-11.0, 2.0, 1.0],
    [10.2, -9.8, 1.0],
    [10.5, 1.5, 0.95],
    [-18.0, 15.0, 1.15],
    [1.0, 19.0, 0.95],
    [25.8, -14.0, 1.1],
    [26.2, -5.0, 1.0],
    [26.0, 5.0, 1.1],
    [25.5, 14.0, 1.05],
    [-27.0, -12.0, 1.15],
    [-27.5, 0.0, 1.0],
    [-27.0, 11.0, 1.1],
    [-1.5, -17.5, 0.85],
    [2.5, -17.5, 0.85],
  ];
  treeCoords.forEach(([tx, tz, ts], i) => createLowPolyTree(tx, tz, ts, i));

  // Decorative green bushes along courtyard edge
  const hedgeGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.55, 0.75));
  const hedgeMat = leafMats[1];
  [-5.5, 4.5].forEach((hx) => {
    const h = new THREE.Mesh(hedgeGeo, hedgeMat);
    h.position.set(hx, 0.35, 9.6);
    h.castShadow = !isSoftwareGl;
    scene.add(h);
  });

  // Distant surrounding neighborhood low-poly context (blocks & perimeter trees so horizon feels rich)
  const neighborColors = [0xe2e8f0, 0xfef3c7, 0xdbeafe, 0xf1f5f9];
  const neighborRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 }));
  const neighborPositions: [number, number, number, number, number][] = [
    [-42, -39, 9, 4.5, 7],
    [-24, -40, 11, 5.2, 8],
    [-6, -39, 8, 4.0, 7],
    [14, -40, 10, 5.8, 8],
    [34, -39, 9, 4.2, 7],
    [-42, -5, 8, 4.0, 12],
    [-43, 14, 9, 4.6, 10],
    [40, -8, 9, 5.0, 11],
    [41, 12, 8, 4.2, 10],
    [-18, 36, 12, 4.5, 8],
    [12, 37, 11, 4.8, 8],
  ];
  neighborPositions.forEach(([nx, nz, nw, nh, nd], idx) => {
    const ng = new THREE.Group();
    const nWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(nw, nh, nd)),
      trackMat(new THREE.MeshStandardMaterial({ color: neighborColors[idx % neighborColors.length], roughness: 0.9 })),
    );
    nWall.position.y = nh / 2;
    const nRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(nw + 0.5, 0.4, nd + 0.5)), neighborRoofMat);
    nRoof.position.y = nh + 0.2;
    ng.add(nWall, nRoof);
    ng.position.set(nx, 0, nz);
    scene.add(ng);
  });

  // Outer perimeter tree grove
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const rx = Math.cos(angle) * 48;
    const rz = Math.sin(angle) * 44;
    if (rz < -20 && rz > -31) continue; // Keep main road clear
    createLowPolyTree(rx, rz, 1.15 + (i % 3) * 0.15, i + 1);
  }

  // =========================================================================
  // 9. MOVING CARS ON ถนนสวรรค์วิถี
  // =========================================================================
  const movingCars: AnimatedCar[] = [];
  const laneSpecs: { z: number; dir: 1 | -1; x: number; speed: number; color: number }[] = [
    { z: -24.0, dir: 1, x: -45, speed: 6.5, color: 0xfacc15 },
    { z: -24.0, dir: 1, x: 15, speed: 5.8, color: 0x38bdf8 },
    { z: -27.6, dir: -1, x: 42, speed: 7.2, color: 0xf87171 },
    { z: -27.6, dir: -1, x: -12, speed: 6.0, color: 0xf8fafc },
  ];
  laneSpecs.forEach((spec) => {
    const car = createLowPolyCar(spec.color, spec.color === 0xf8fafc);
    car.position.set(spec.x, 0.06, spec.z);
    car.rotation.y = spec.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(car);
    movingCars.push({ group: car, dir: spec.dir, speed: spec.speed, minX: -75, maxX: 75 });
  });

  return {
    interactiveHitBoxes,
    buildingEntries,
    flagWave: { geometry: flagGeo, basePositions: flagBasePositions },
    movingCars,
    nightRegistry: {
      windowMats: [windowMatMain],
      lampBulbMat,
      lampPoolMat,
      shrineLight,
      signLight,
      courtyardLights,
      carHeadlightMat,
    },
    disposables: { geometries, materials, textures },
  };
}
