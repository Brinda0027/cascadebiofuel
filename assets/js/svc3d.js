/**
 * Cascade Biofuels - 3D models for the service page banners
 *  <div class="svc-3d" data-model="tyre"></div>   rolling tyre on an alloy rim
 *  <div class="svc-3d" data-model="bottle"></div> spinning PET bottle
 * Pauses off-screen; one still frame for reduced motion.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const host = document.querySelector(".svc-3d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}
if (host && webglOK()) init(host.dataset.model || "tyre");

/* ---------- models ---------- */
function makeTyre() {
  const group = new THREE.Group();
  const rubber = new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.78, metalness: 0.05 });
  const alloy = new THREE.MeshStandardMaterial({ color: 0xd9dee3, roughness: 0.22, metalness: 1 });
  const darkAlloy = new THREE.MeshStandardMaterial({ color: 0x5b6670, roughness: 0.35, metalness: 1 });

  // tyre body: cross-section profile spun around the axle
  const R_IN = 1.02, R_OUT = 1.62, W = 0.46; // half width
  const prof = [];
  const steps = 24;
  prof.push(new THREE.Vector2(R_IN, -W * 0.82));
  for (let i = 0; i <= steps; i++) {               // rounded shoulder + crown
    const a = -Math.PI / 2 + (i / steps) * Math.PI;
    const bulge = 0.16;
    prof.push(new THREE.Vector2(R_OUT - bulge + Math.cos(a) * bulge, Math.sin(a) * W));
  }
  prof.push(new THREE.Vector2(R_IN, W * 0.82));
  prof.reverse();
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), rubber);
  group.add(body);

  // sidewall ribs (raised rings)
  [-1, 1].forEach((side) => {
    for (const r of [1.22, 1.38]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 128), rubber);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = side * (W * 0.86);
      group.add(ring);
    }
  });

  // tread blocks: two staggered rows of angled lugs = chevron pattern
  const LUGS = 56;
  const lug = new THREE.BoxGeometry(0.05, 0.3, 0.15);   // radial depth, across tread, along tread
  const lugs = new THREE.InstancedMesh(lug, rubber, LUGS * 2);
  const m = new THREE.Matrix4(), qa = new THREE.Quaternion(), qt = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), ONE = new THREE.Vector3(1, 1, 1);
  let k = 0;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < LUGS; i++) {
      const a = (i + row * 0.5) / LUGS * Math.PI * 2;
      const y = row === 0 ? -0.17 : 0.17;
      const r = R_OUT + 0.005;
      qa.setFromAxisAngle(Y, -a);
      qt.setFromAxisAngle(X, row === 0 ? 0.55 : -0.55);   // angled lugs = chevron
      qa.multiply(qt);
      m.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), qa, ONE);
      lugs.setMatrixAt(k++, m);
    }
  }
  group.add(lugs);

  // rim: barrel, lip, hub and five spokes
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, W * 1.5, 96, 1, true), darkAlloy);
  barrel.material.side = THREE.DoubleSide;
  group.add(barrel);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 16, 96), alloy);
  lip.rotation.x = Math.PI / 2; lip.position.y = W * 0.78;
  group.add(lip);
  const back = new THREE.Mesh(new THREE.CircleGeometry(1.0, 64), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, metalness: 0.4 }));
  back.rotation.x = -Math.PI / 2; back.position.y = -W * 0.2;
  group.add(back);
  const face = new THREE.Group();
  face.position.y = W * 0.55;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 48), alloy);
  face.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 32),
    new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.3, metalness: 0.6 }));
  face.add(cap);
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.17), alloy);
    const a = (i / 5) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.6, -0.02, Math.sin(a) * 0.6);
    s.rotation.y = -a;
    s.rotation.x = 0.12;
    face.add(s);
  }
  for (let i = 0; i < 5; i++) {                     // lug nuts
    const a = (i / 5) * Math.PI * 2 + Math.PI / 5;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6), darkAlloy);
    nut.position.set(Math.cos(a) * 0.17, 0.08, Math.sin(a) * 0.17);
    face.add(nut);
  }
  group.add(face);

  // stand the wheel up: axle along Z, facing the camera at an angle
  const wheel = new THREE.Group();
  group.rotation.x = Math.PI / 2;
  wheel.add(group);
  wheel.userData.spinner = group;
  wheel.userData.spinAxis = "y";
  return wheel;
}

function makeBottle() {
  const wrap = new THREE.Group();
  // PET bottle silhouette (radius, height)
  const pts = [
    [0.0, -1.6], [0.42, -1.6], [0.52, -1.52], [0.56, -1.4], [0.6, -1.2],
    [0.6, -0.55], [0.56, -0.45], [0.6, -0.35], [0.6, 0.35], [0.56, 0.45], [0.6, 0.55],
    [0.6, 0.75], [0.5, 1.05], [0.32, 1.32], [0.21, 1.48], [0.2, 1.62], [0.0, 1.62],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bottleGeo = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(80), 96);
  bottleGeo.computeVertexNormals();
  // see-through look without "transmission" (which re-draws the scene every frame)
  const plastic = new THREE.MeshPhysicalMaterial({
    color: 0x7fc4f2, roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.32,
    clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4, specularIntensity: 1,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const bottle = new THREE.Mesh(bottleGeo, plastic);
  wrap.add(bottle);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.26, 48),
    new THREE.MeshStandardMaterial({ color: 0x1e88e5, roughness: 0.35 }));
  cap.position.y = 1.74;
  wrap.add(cap);
  for (let i = 0; i < 24; i++) {                    // cap ridges
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), cap.material);
    const a = (i / 24) * Math.PI * 2;
    r.position.set(Math.cos(a) * 0.255, 1.74, Math.sin(a) * 0.255);
    wrap.add(r);
  }
  // recycling-green label band
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.605, 0.605, 0.7, 96, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.5, side: THREE.DoubleSide }));
  wrap.add(label);

  const outer = new THREE.Group();
  outer.add(wrap);
  outer.rotation.z = -0.35;
  outer.userData.spinner = wrap;
  outer.userData.spinAxis = "y";
  return outer;
}

/* ---------- scene ---------- */
function init(kind) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0, 9);

  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 1.2); fill.position.set(-1, 0.5, 6); scene.add(fill);
  const rimBlue = new THREE.DirectionalLight(0x6cc1ff, 2.5); rimBlue.position.set(-5, 2, -3); scene.add(rimBlue);
  const rimGreen = new THREE.DirectionalLight(0x7fdc8c, 2); rimGreen.position.set(5, -3, -2); scene.add(rimGreen);

  const model = kind === "bottle" ? makeBottle() : makeTyre();
  scene.add(model);
  const spinner = model.userData.spinner;

  // soft glow disc behind the model
  const glow = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"); const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, kind === "bottle" ? "rgba(108,193,255,.55)" : "rgba(127,220,140,.45)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.scale.set(6, 6, 1); s.position.z = -2;
    return s;
  })();
  scene.add(glow);

  // floating specks: oil droplets for tyres, plastic flakes for bottles
  const N = 70;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(N * 3), pSeed = [];
  for (let i = 0; i < N; i++) {
    pSeed.push({ a: Math.random() * Math.PI * 2, r: 2.2 + Math.random() * 1.2, y: (Math.random() - 0.5) * 3, s: 0.2 + Math.random() * 0.5 });
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const specks = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: kind === "bottle" ? 0x6cc1ff : 0x7fdc8c, size: 0.06, transparent: true, opacity: 0.85, depthWrite: false,
  }));
  scene.add(specks);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const fit = Math.min(1, camera.aspect / 0.9);
    model.scale.setScalar(fit);
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (ev) => {
    mouse.tx = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (ev.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let t = 0;
  function step(dt) {
    t += dt;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    if (kind === "bottle") {
      spinner.rotation.y += dt * 0.9;
      model.rotation.x = 0.15 + mouse.y * 0.25;
      model.rotation.y = mouse.x * 0.5;
    } else {
      spinner.rotation.y -= dt * 1.4;                       // rolling
      model.rotation.y = -0.55 + mouse.x * 0.45;            // show the rim face at an angle
      model.rotation.x = 0.18 + mouse.y * 0.25;
    }
    model.position.y = Math.sin(t * 1.2) * 0.12;
    for (let i = 0; i < N; i++) {
      const p = pSeed[i];
      p.a += dt * p.s * (kind === "bottle" ? 0.6 : -0.8);
      p.y += dt * 0.15 * p.s; if (p.y > 1.8) p.y = -1.8;
      pPos[i * 3] = Math.cos(p.a) * p.r;
      pPos[i * 3 + 1] = p.y + Math.sin(t + i) * 0.05;
      pPos[i * 3 + 2] = Math.sin(p.a) * p.r * 0.5;
    }
    pGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  resize();
  step(0.016);
  requestAnimationFrame(() => host.classList.add("is-ready"));
  window.addEventListener("resize", () => { resize(); if (reduceMotion) step(0); });
  if (reduceMotion) return;

  let raf = 0, last = 0, running = false;
  const loop = (now) => { step(Math.min((now - last) / 1000, 0.05)); last = now; raf = requestAnimationFrame(loop); };
  const start = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  new IntersectionObserver((en) => (en[0].isIntersecting ? start() : stop())).observe(host);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
}
