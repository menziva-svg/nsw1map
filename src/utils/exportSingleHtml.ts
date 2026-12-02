import { BUILDINGS, WAYPOINT_EDGES, WAYPOINT_NODES } from '../data/officeMapData';

export function downloadSingleHtmlFile() {
  const payloadData = JSON.stringify({
    buildings: BUILDINGS,
    nodes: WAYPOINT_NODES,
    edges: WAYPOINT_EDGES,
  });

  const html = `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>แผนที่ 3 มิติ สพป.นครสวรรค์ เขต 1 (Single HTML)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; font-family: 'Sarabun', sans-serif; background: #bae6fd; }
    h1, h2, h3, .display { font-family: 'Prompt', sans-serif; }
    #canvas-wrap { position: fixed; inset: 0; }
    #labels-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
    .float-label {
      position: absolute; transform: translate(-50%, -100%); pointer-events: auto;
      background: rgba(255,255,255,0.94); color: #0f172a; border: 1px solid rgba(15,23,42,0.12);
      border-radius: 8px; padding: 4px 10px; font-family: 'Prompt', sans-serif; font-size: 12px; font-weight: 600;
      box-shadow: 0 4px 14px rgba(15,23,42,0.14); cursor: pointer; white-space: nowrap; transition: transform .15s, background .15s;
    }
    .float-label:hover { transform: translate(-50%, -108%) scale(1.04); background: #2563eb; color: #fff; }
    .float-label.active { background: #1d4ed8; color: #fff; border-color: #93c5fd; }
    .topbar {
      position: fixed; top: 14px; left: 14px; right: 14px; z-index: 20;
      display: flex; align-items: center; justify-content: space-between; gap: 12px; pointer-events: none;
    }
    .card {
      pointer-events: auto; background: rgba(255,255,255,0.92); color: #0f172a;
      border: 1px solid rgba(15,23,42,0.1); border-radius: 12px; box-shadow: 0 8px 24px rgba(15,23,42,0.12);
    }
    .left-menu {
      position: fixed; top: 76px; left: 14px; bottom: 14px; width: 256px; z-index: 20;
      padding: 12px; display: flex; flex-direction: column; gap: 8px; overflow-y: auto;
    }
    .right-panel {
      position: fixed; top: 76px; right: 14px; width: 220px; z-index: 20; padding: 12px;
    }
    .info-card {
      position: fixed; bottom: 14px; right: 14px; width: 340px; max-height: 55vh; overflow-y: auto;
      z-index: 20; padding: 14px; display: none;
    }
    .btn {
      border: 1px solid rgba(15,23,42,0.12); background: #fff; color: #0f172a;
      border-radius: 8px; padding: 7px 10px; font-size: 13px; cursor: pointer; text-align: left;
      font-family: 'Prompt', sans-serif; transition: background .15s;
    }
    .btn:hover { background: #eff6ff; }
    .btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
    .time-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-top: 8px; }
    input[type="range"] { width: 100%; margin-top: 8px; accent-color: #2563eb; }
    body.night .card { background: rgba(15,23,42,0.9); color: #f8fafc; border-color: rgba(255,255,255,0.14); }
    body.night .btn { background: rgba(30,41,59,0.9); color: #e2e8f0; border-color: rgba(255,255,255,0.14); }
    body.night .btn.active { background: #3b82f6; color: #fff; }
    body.night .float-label { background: rgba(15,23,42,0.92); color: #f8fafc; border-color: rgba(255,255,255,0.2); }
  </style>
  <script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
    }
  }
  </script>
</head>
<body>
  <div id="canvas-wrap"></div>
  <div id="labels-layer"></div>

  <div class="topbar">
    <div class="card" style="padding:10px 14px; display:flex; align-items:center; gap:12px;">
      <div>
        <h1 class="display" style="font-size:15px; font-weight:700;">สำนักงานเขตพื้นที่การศึกษาประถมศึกษานครสวรรค์ เขต 1</h1>
        <p style="font-size:12px; opacity:0.75;">แผนที่ 3 มิติโต้ตอบได้ · ถนนสวรรค์วิถี</p>
      </div>
      <button id="reset-btn" class="btn" style="padding:6px 12px;">มุมมองรวม</button>
    </div>
  </div>

  <aside class="card left-menu">
    <h2 class="display" style="font-size:13px; font-weight:700;">เลือกชมอาคาร / จุดสำคัญ</h2>
    <div id="building-list" style="display:flex; flex-direction:column; gap:6px;"></div>
  </aside>

  <aside class="card right-panel">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h2 class="display" style="font-size:13px; font-weight:700;">เวลาจำลอง</h2>
      <span id="time-display" class="display" style="font-size:12px; font-weight:600;">13:30 น.</span>
    </div>
    <input id="time-slider" type="range" min="6" max="22" step="0.25" value="13.5" />
    <div class="time-row">
      <button class="btn" data-time="7.5">เช้า</button>
      <button class="btn" data-time="13.5">กลางวัน</button>
      <button class="btn" data-time="17.8">เย็น</button>
      <button class="btn" data-time="20.5">กลางคืน</button>
    </div>
  </aside>

  <section id="info-card" class="card info-card">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
      <div>
        <div id="info-zone" style="font-size:12px; opacity:0.7;"></div>
        <h3 id="info-title" class="display" style="font-size:16px; font-weight:700; margin-top:2px;"></h3>
      </div>
      <button id="close-info" class="btn" style="padding:4px 8px;">ปิด</button>
    </div>
    <p id="info-desc" style="font-size:13px; line-height:1.5; margin-top:8px;"></p>
    <div id="info-depts" style="margin-top:10px; font-size:13px;"></div>
    <button id="nav-btn" class="btn active" style="width:100%; text-align:center; margin-top:12px;">นำทางจากประตูทางเข้ามาที่นี่</button>
    <div id="nav-status" style="font-size:12px; margin-top:8px; line-height:1.5;"></div>
  </section>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

    const DATA = ${payloadData};
    const BUILDINGS = DATA.buildings;

    const wrap = document.getElementById('canvas-wrap');
    const labelsLayer = document.getElementById('labels-layer');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.0045);

    const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 350);
    camera.position.set(0, 39, 48);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, -1);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x65a30d, 0.75);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.7);
    sun.position.set(28, 46, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const winMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0xffd166, emissiveIntensity: 0 });
    const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffd166, emissiveIntensity: 0.05 });

    // Ground & Road
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: 0xbbe08d, roughness: 0.92 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(220, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    mainRoad.position.set(0, 0.02, -25.8); scene.add(mainRoad);
    const courtyard = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.14, 21), new THREE.MeshStandardMaterial({ color: 0xc28e5c }));
    courtyard.position.set(-0.5, 0.06, -0.5); scene.add(courtyard);

    function addBuilding(x, z, w, h, d, roofColor) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
      body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.2, 4), new THREE.MeshStandardMaterial({ color: roofColor, flatShading: true }));
      roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.y = h + 1.1; roof.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h * 0.45, d * 0.7), winMat);
      win.position.y = h * 0.55;
      g.add(body, roof, win);
      g.position.set(x, 0, z);
      scene.add(g);
    }

    addBuilding(-22.5, 1.5, 6.2, 4.8, 23, 0x9a3412); // อาคาร 1
    addBuilding(21.5, -9.5, 5.5, 4.6, 8.4, 0x0f766e); // นิเทศ 1
    addBuilding(21.5, -0.2, 5.5, 4.6, 8.4, 0x0f766e); // นิเทศ 2
    addBuilding(21.5, 8.2, 5.2, 2.8, 6.4, 0x0f766e); // นิเทศ 3
    addBuilding(-9.5, 19.5, 12.6, 4.8, 7.4, 0xb45309); // แสงเทียน
    addBuilding(10.5, 19.5, 17.8, 4.8, 6.8, 0x9a3412); // อาคาร 2

    // ซุ้มพระ & เสาธง & ป้ายหน้าเขต
    const shrine = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.2, 4), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    shrine.position.set(6.4, 1.6, -16.8); shrine.rotation.y = Math.PI / 4; scene.add(shrine);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 8.2), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
    pole.position.set(-20.5, 4.1, -16.8); scene.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.1), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
    flag.position.set(-19.0, 7.2, -16.8); scene.add(flag);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.2, 0.4), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
    sign.position.set(-1, 1.8, -20); scene.add(sign);

    // Street lamps
    [-20, 0, 20].forEach((lx) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      p.position.set(lx, 1.9, -21.2); scene.add(p);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.2), lampBulbMat);
      b.position.set(lx, 3.8, -21.2); scene.add(b);
    });

    // Floating labels + Menu
    const listEl = document.getElementById('building-list');
    const labelEls = {};
    let selectedId = null;
    let flyActive = false;
    const destPos = new THREE.Vector3(0, 39, 48);
    const destTarget = new THREE.Vector3(0, 0, -1);

    function selectBuilding(id) {
      selectedId = id;
      const b = BUILDINGS.find((x) => x.id === id);
      if (!b) return;
      destTarget.set(b.labelAnchor[0], 1.8, b.labelAnchor[2]);
      destPos.set(b.labelAnchor[0] + b.cameraOffset[0], b.cameraOffset[1], b.labelAnchor[2] + b.cameraOffset[2]);
      flyActive = true;
      document.getElementById('info-zone').textContent = b.zoneLabel;
      document.getElementById('info-title').textContent = b.name;
      document.getElementById('info-desc').textContent = b.summary;
      document.getElementById('info-depts').innerHTML = '<strong>หน่วยงาน:</strong><ul style="margin-left:16px;margin-top:4px;">' + b.departments.map(d => '<li>' + d + '</li>').join('') + '</ul>';
      document.getElementById('nav-status').textContent = '';
      document.getElementById('info-card').style.display = 'block';
      Object.entries(labelEls).forEach(([k, el]) => el.classList.toggle('active', k === id));
    }

    BUILDINGS.forEach((b) => {
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.textContent = b.shortName;
      btn.onclick = () => selectBuilding(b.id);
      listEl.appendChild(btn);

      const lbl = document.createElement('button');
      lbl.className = 'float-label';
      lbl.textContent = b.shortName;
      lbl.onclick = () => selectBuilding(b.id);
      labelsLayer.appendChild(lbl);
      labelEls[b.id] = lbl;
    });

    document.getElementById('reset-btn').onclick = () => {
      destPos.set(0, 39, 48); destTarget.set(0, 0, -1); flyActive = true;
    };
    document.getElementById('close-info').onclick = () => {
      document.getElementById('info-card').style.display = 'none';
    };

    // Route Line
    let routeMesh = null;
    document.getElementById('nav-btn').onclick = () => {
      const b = BUILDINGS.find((x) => x.id === selectedId);
      if (!b) return;
      if (routeMesh) { scene.remove(routeMesh); routeMesh.geometry.dispose(); }
      const nStart = DATA.nodes['node-entry'];
      const nEnd = DATA.nodes[b.entranceNodeId];
      const pts = [new THREE.Vector3(nStart.x, 0.35, nStart.z), new THREE.Vector3(nEnd.x, 0.35, nEnd.z)];
      const curve = new THREE.CatmullRomCurve3(pts);
      routeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.25, 8, false), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }));
      scene.add(routeMesh);
      const dist = Math.round(Math.hypot(nStart.x - nEnd.x, nStart.z - nEnd.z) * 1.8);
      document.getElementById('nav-status').textContent = 'เส้นทางนำทาง: จากประตูทางเข้า (ทิศตะวันออก) → ' + b.shortName + ' (ระยะทางประมาณ ' + dist + ' เมตร)';
    };

    function updateTime(hrs) {
      const h = Math.floor(hrs);
      const m = Math.round((hrs - h) * 60);
      document.getElementById('time-display').textContent = String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ' น.';
      let day = 1;
      if (hrs > 16.5) day = 1 - Math.min(1, Math.max(0, (hrs - 16.5) / 2.7));
      if (hrs < 7.5) day = Math.min(1, Math.max(0, (hrs - 6) / 1.5));
      const night = 1 - day;
      document.body.classList.toggle('night', night > 0.5);
      const sky = new THREE.Color(0x0f172a).lerp(new THREE.Color(0xbae6fd), day);
      scene.background.copy(sky); scene.fog.color.copy(sky);
      sun.intensity = 0.45 + day * 1.3;
      winMat.emissiveIntensity = night * 1.4;
      lampBulbMat.emissiveIntensity = 0.05 + night * 2.0;
    }

    const slider = document.getElementById('time-slider');
    slider.oninput = (e) => updateTime(parseFloat(e.target.value));
    document.querySelectorAll('[data-time]').forEach((btn) => {
      btn.onclick = () => { slider.value = btn.dataset.time; updateTime(parseFloat(btn.dataset.time)); };
    });

    controls.addEventListener('start', () => { flyActive = false; });
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    const tmp = new THREE.Vector3();
    function animate() {
      const dt = Math.min(clock.getDelta(), 0.1);
      if (flyActive) {
        camera.position.lerp(destPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(destTarget, 1 - Math.exp(-5 * dt));
        if (camera.position.distanceTo(destPos) < 0.15) flyActive = false;
      }
      controls.update();
      renderer.render(scene, camera);

      BUILDINGS.forEach((b) => {
        tmp.set(b.labelAnchor[0], b.labelAnchor[1], b.labelAnchor[2]).project(camera);
        const el = labelEls[b.id];
        if (tmp.z > -1 && tmp.z < 1) {
          el.style.display = 'block';
          el.style.left = ((tmp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
          el.style.top = ((-tmp.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        } else {
          el.style.display = 'none';
        }
      });
      requestAnimationFrame(animate);
    }
    updateTime(13.5);
    animate();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sppo-nakhonsawan1-3d-map.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
