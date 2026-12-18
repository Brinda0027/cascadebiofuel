/**
 * Cascade Biofuels - 3D hero
 * A stream of waste fragments (blue) spirals into a glowing pyrolysis
 * reactor and comes out the other side as fuel droplets (green).
 * Pauses when off-screen; draws a single still frame for reduced motion.
 */
import * as THREE from "three";

const hero = document.getElementById("hero");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) { return false; }
}

if (hero && supportsWebGL()) init();

function init() {
  const isSmall = window.innerWidth < 768;
  const COUNT = isSmall ? 650 : 1600;
  const BLUE = new THREE.Color("#1e88e5");
  const AMBER = new THREE.Color("#ff9a3c");
  const GREEN = new THREE.Color("#3fa34d");

  const canvas = document.createElement("canvas");
  canvas.className = "hero-3d";
  canvas.setAttribute("aria-hidden", "true");
  hero.insertBefore(canvas, hero.querySelector(".container"));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe3d6, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 6, 8);
  scene.add(sun);
  const warm = new THREE.PointLight(0xff9a3c, 30, 9, 2);
  scene.add(warm);

  // ---------- layout (recomputed on resize) ----------
  const layout = { halfW: 9, cy: -3, ringR: 1.5 };
  function computeLayout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const halfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    layout.halfW = halfH * camera.aspect * 1.15;
    // reactor sits in the lower part of the screen, under the tagline
    layout.cy = -halfH * (camera.aspect < 1 ? 0.76 : 0.66);
    layout.ringR = Math.min(1.1, halfH * camera.aspect * 0.3);
    reactor.position.y = layout.cy;
    reactor.scale.setScalar(layout.ringR / 1.5);
    warm.position.set(0, layout.cy, 1.2);
  }

  // ---------- the reactor ----------
  const reactor = new THREE.Group();
  scene.add(reactor);

  const glowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,190,110,1)");
    grd.addColorStop(0.35, "rgba(255,140,50,.55)");
    grd.addColorStop(1, "rgba(255,140,50,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.85 }));
  glow.scale.set(3.4, 3.4, 1);
  reactor.add(glow);

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 2),
    new THREE.MeshStandardMaterial({ color: 0xffb066, emissive: 0xff7a1a, emissiveIntensity: 1.4, roughness: 0.3 })
  );
  reactor.add(core);

  const ringMat = (color, opacity) =>
    new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.25, transparent: true, opacity });
  const rings = [
    new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 24, 120), ringMat(0x1e88e5, 0.95)),
    new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.045, 24, 100), ringMat(0x3fa34d, 0.95)),
    new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.02, 16, 140), ringMat(0x0f2a3d, 0.35)),
  ];
  rings[0].rotation.set(0.25, Math.PI / 2 - 0.35, 0);
  rings[1].rotation.set(1.1, 0.4, 0);
  rings[2].rotation.set(Math.PI / 2 - 0.2, 0, 0);
  rings.forEach((r) => reactor.add(r));

  // ---------- path: funnel spiral, wide at the edges, tight at the reactor ----------
  const tmp = new THREE.Vector3();
  function pathPoint(t, offset, out) {
    const x = (t * 2 - 1) * layout.halfW;
    const d = Math.abs(t - 0.5) * 2;                    // 0 at reactor, 1 at edges
    const r = (0.18 + 2.1 * Math.pow(d, 1.4)) * (layout.ringR / 1.5) + 0.25 * d;
    const a = t * Math.PI * 14 + offset;
    out.set(x, layout.cy + Math.sin(a) * r * 0.75 + d * d * 1.2, Math.cos(a) * r);
    return out;
  }

  // ---------- particle stream ----------
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT);
  const seed = new Float32Array(COUNT);
  const offs = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    seed[i] = Math.random();
    offs[i] = Math.random() * Math.PI * 2;
    phase[i] = Math.random();
    size[i] = 0.6 + Math.random() * 1.1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

  const pointsMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uPx: { value: renderer.getPixelRatio() }, uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aPhase; attribute float aSeed;
      varying vec3 vColor; varying float vPhase; varying float vSeed; varying float vFade;
      uniform float uPx; uniform float uScale;
      void main() {
        vColor = color; vPhase = aPhase; vSeed = aSeed;
        vFade = smoothstep(0.0, 0.08, aPhase) * (1.0 - smoothstep(0.92, 1.0, aPhase));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float shrink = 0.55 + 0.45 * smoothstep(0.0, 0.35, abs(aPhase - 0.5));
        gl_PointSize = aSize * shrink * uPx * uScale * (62.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vPhase; varying float vSeed; varying float vFade;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float a;
        if (vPhase < 0.5) {
          // waste: rotated square-ish fragments
          float ang = vSeed * 6.2831;
          mat2 R = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
          vec2 q = abs(R * p);
          a = 1.0 - smoothstep(0.26, 0.32, max(q.x, q.y * (0.7 + vSeed * 0.6)));
        } else {
          // fuel: soft round droplets with a highlight
          float d = length(p);
          a = 1.0 - smoothstep(0.36, 0.5, d);
          float hl = 1.0 - smoothstep(0.0, 0.16, length(p - vec2(-0.12, -0.12)));
          gl_FragColor = vec4(mix(vColor, vec3(1.0), hl * 0.6), a * vFade * 0.9);
          if (gl_FragColor.a < 0.01) discard;
          return;
        }
        gl_FragColor = vec4(vColor, a * vFade * 0.85);
        if (gl_FragColor.a < 0.01) discard;
      }`,
    vertexColors: true,
  });
  const stream = new THREE.Points(geo, pointsMat);
  scene.add(stream);

  // ---------- larger 3D pieces: shards in, droplets out ----------
  const shardGeos = [new THREE.TetrahedronGeometry(0.28), new THREE.OctahedronGeometry(0.24), new THREE.BoxGeometry(0.34, 0.08, 0.26)];
  const shardMat = new THREE.MeshStandardMaterial({ color: 0x5aa9ee, roughness: 0.35, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 });
  const dropGeo = new THREE.SphereGeometry(0.13, 24, 16);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: 0x3fa34d, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 });
  const pieces = [];
  const PIECES = isSmall ? 10 : 22;
  for (let i = 0; i < PIECES; i++) {
    const isShard = i % 2 === 0;
    const m = isShard
      ? new THREE.Mesh(shardGeos[i % shardGeos.length], shardMat)
      : new THREE.Mesh(dropGeo, dropMat);
    if (!isShard) m.scale.set(1, 1.25, 1);
    m.userData = {
      shard: isShard,
      t: isShard ? Math.random() * 0.45 : 0.55 + Math.random() * 0.45,
      off: Math.random() * Math.PI * 2,
      spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.5),
      base: isShard ? 0.8 + Math.random() * 0.6 : 0.7 + Math.random() * 0.5,
    };
    scene.add(m);
    pieces.push(m);
  }

  // ---------- interaction ----------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let scrollP = 0;
  window.addEventListener("scroll", () => {
    scrollP = Math.min(window.scrollY / (hero.offsetHeight || 1), 1);
  }, { passive: true });

  // ---------- update ----------
  const SPEED = 0.045;
  function step(time, dt) {
    for (let i = 0; i < COUNT; i++) {
      let t = phase[i] + dt * SPEED * (0.7 + seed[i] * 0.6);
      if (t > 1) t -= 1;
      phase[i] = t;
      pathPoint(t, offs[i], tmp);
      const j = i * 3;
      // a little turbulence so it doesn't look like a perfect coil
      pos[j] = tmp.x + Math.sin(time * 0.6 + seed[i] * 40) * 0.12;
      pos[j + 1] = tmp.y + Math.cos(time * 0.5 + seed[i] * 30) * 0.12;
      pos[j + 2] = tmp.z;
      // blue -> amber (in the reactor) -> green
      const heat = 1 - Math.min(Math.abs(t - 0.5) / 0.12, 1);
      const c = t < 0.5 ? BLUE : GREEN;
      col[j] = c.r + (AMBER.r - c.r) * heat;
      col[j + 1] = c.g + (AMBER.g - c.g) * heat;
      col[j + 2] = c.b + (AMBER.b - c.b) * heat;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.attributes.aPhase.needsUpdate = true;

    for (const m of pieces) {
      const u = m.userData;
      u.t += dt * SPEED * 0.55;
      if (u.shard && u.t > 0.47) u.t = 0;
      if (!u.shard && u.t > 1) u.t = 0.53;
      pathPoint(u.t, u.off, m.position);
      m.position.z += 0.6;
      const d = Math.abs(u.t - 0.5) * 2;
      const edge = u.shard ? Math.min(u.t / 0.06, 1) : Math.min((1 - u.t) / 0.06, 1);
      const s = u.base * THREE.MathUtils.smoothstep(d, 0.05, 0.35) * edge;
      if (u.shard) {
        m.scale.setScalar(s);
        m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt;
      } else {
        m.scale.set(s, s * 1.25, s);
        m.rotation.y += dt * 0.5;
      }
    }

    rings[0].rotation.z = time * 0.35;
    rings[1].rotation.z = -time * 0.5;
    rings[2].rotation.z = time * 0.15;
    core.rotation.y = time * 0.6;
    const pulse = 1 + Math.sin(time * 2.2) * 0.06;
    core.scale.setScalar(pulse);
    glow.scale.set(3.4 * pulse, 3.4 * pulse, 1);
    warm.intensity = 26 + Math.sin(time * 2.2) * 6;

    // camera drifts with the pointer and eases back as you scroll away
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    camera.position.x = mouse.x * 1.4;
    camera.position.y = -mouse.y * 0.8 - scrollP * 1.5;
    camera.lookAt(0, layout.cy * 0.35 - scrollP * 1.5, 0);
    canvas.style.opacity = String(1 - scrollP * 0.9);
  }

  // ---------- loop ----------
  computeLayout();
  pointsMat.uniforms.uScale.value = Math.min(1, hero.clientHeight / 900) * (isSmall ? 1.2 : 1);

  let running = false, last = 0, elapsed = 0, raf = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    step(elapsed, dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  // spread the stream out, then draw the first frame
  step(0, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(() => canvas.classList.add("is-ready"));

  if (reduceMotion) {
    window.addEventListener("resize", () => { computeLayout(); step(0, 0); renderer.render(scene, camera); });
    return;
  }

  new IntersectionObserver((entries) => {
    entries[0].isIntersecting ? start() : stop();
  }, { threshold: 0 }).observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  let rt = 0;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      computeLayout();
      pointsMat.uniforms.uScale.value = Math.min(1, hero.clientHeight / 900) * (window.innerWidth < 768 ? 1.2 : 1);
    }, 120);
  });

}
