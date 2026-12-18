import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

/** Colores de regalo compartidos con la interfaz. */
export const GIFT_HEX = {
  red: '#d64545',
  green: '#2f8f5b',
  gold: '#e0a93b',
  blue: '#3f6fb5',
  pink: '#d96a8a',
  purple: '#7b5bb5',
  teal: '#22a6a1',
};

/** Paletas de cada estilo de árbol. */
export const TREE_STYLES = {
  classic: { top: '#4aa673', mid: '#2f8556', low: '#1f6b45', trunk: '#6f4424', emissive: '#0a3a22', glow: 0.05 },
  snow: { top: '#f4fafc', mid: '#d8eaf2', low: '#b6d4e2', trunk: '#7d7366', emissive: '#6aa4c4', glow: 0.12 },
  rose: { top: '#f6a3bd', mid: '#dd7393', low: '#b8506f', trunk: '#6e3f4a', emissive: '#7a2040', glow: 0.12 },
  gold: { top: '#ffe391', mid: '#e3ac40', low: '#b07a1f', trunk: '#5c3d1a', emissive: '#8a5a00', glow: 0.14 },
  neon: { top: '#57f2d4', mid: '#22cbb0', low: '#0f8f7a', trunk: '#123b3a', emissive: '#2de1c2', glow: 0.6 },
  midnight: { top: '#8fa4e6', mid: '#556bb5', low: '#2f3f7c', trunk: '#3a3f56', emissive: '#1a2a6a', glow: 0.3 },
};

const SHAPES = {
  classic: { sx: 1, sy: 1 },
  slim: { sx: 0.8, sy: 1.12 },
  wide: { sx: 1.2, sy: 0.92 },
  tall: { sx: 0.88, sy: 1.22 },
};

const TOPPERS = ['star', 'snowflake', 'heart', 'none'];

const GROUND = {
  midnight: '#0c2a2a',
  aurora: '#111638',
  rose: '#2a1626',
  ember: '#2a1a12',
  snow: '#e6eef4',
};

const TIERS = [
  { radius: 1.95, height: 2.0, base: 0.72, matKey: 'low', count: 9, t: 0.2, offset: 0.3 },
  { radius: 1.5, height: 1.78, base: 1.92, matKey: 'mid', count: 7, t: 0.22, offset: 0.7 },
  { radius: 1.05, height: 1.62, base: 2.98, matKey: 'top', count: 5, t: 0.28, offset: 0.2 },
];

const ORNAMENT_SLOTS = (() => {
  const slots = [];
  for (const tier of TIERS) {
    for (let i = 0; i < tier.count; i++) {
      const angle = (i / tier.count) * Math.PI * 2 + tier.offset;
      const t = tier.t + (i % 2) * 0.05;
      const rad = tier.radius * (1 - t) * 0.97;
      slots.push({
        x: Math.cos(angle) * rad,
        y: tier.base + tier.height * t,
        z: Math.sin(angle) * rad,
      });
    }
  }
  return slots;
})();

function disposeObject(obj) {
  obj.traverse((node) => {
    if (node.isMesh || node.isPoints) {
      if (node.geometry) node.geometry.dispose();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) if (m && m.dispose) m.dispose();
    }
  });
}

/**
 * Crea la escena 3D del árbol dentro de `container`.
 * Devuelve null si WebGL no está disponible.
 */
export function createTreeScene(container, options = {}) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const canvas = renderer.domElement;
  canvas.className = 'scene-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  camera.position.set(0, 3.15, 11.4);
  camera.lookAt(0, 2.55, 0);

  /* ---------- Luces ---------- */

  const hemi = new THREE.HemisphereLight(0xdff3ff, 0x1a2318, 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
  keyLight.position.set(4.5, 8.5, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -2;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7fb8ff, 1.0);
  rimLight.position.set(-5, 5, -6);
  scene.add(rimLight);

  const warmLight = new THREE.PointLight(0xffb86b, 22, 10, 2);
  warmLight.position.set(0, 1.5, 2.4);
  scene.add(warmLight);

  /* ---------- Suelo ---------- */

  const groundMat = new THREE.MeshStandardMaterial({ color: GROUND.midnight, roughness: 0.95, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(4.3, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.012;
  ground.receiveShadow = true;
  scene.add(ground);

  const pivot = new THREE.Group();
  scene.add(pivot);

  /* ---------- Árbol ---------- */

  const treeGroup = new THREE.Group();
  pivot.add(treeGroup);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6f4424', roughness: 0.85, metalness: 0 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.37, 0.95, 12), trunkMat);
  trunk.position.y = 0.475;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  const coneMats = {};
  for (const key of ['top', 'mid', 'low']) {
    coneMats[key] = new THREE.MeshStandardMaterial({
      color: '#2f8556',
      roughness: 0.62,
      metalness: 0.05,
      flatShading: true,
    });
  }
  for (const tier of TIERS) {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(tier.radius, tier.height, 11, 1), coneMats[tier.matKey]);
    mesh.position.y = tier.base + tier.height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    treeGroup.add(mesh);
  }

  /* ---------- Luces del árbol ---------- */

  const fairyGroup = new THREE.Group();
  const fairyMats = [0, 1, 2].map(
    () =>
      new THREE.MeshBasicMaterial({
        color: 0xffd67a,
        transparent: true,
        opacity: 0.9,
      })
  );
  const bulbGeo = new THREE.SphereGeometry(0.048, 8, 6);
  let bulbIndex = 0;
  for (const tier of TIERS) {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const t = 0.08 + 0.78 * (i / (count - 1));
      const angle = i * 1.75 + tier.offset * 2;
      const rad = tier.radius * (1 - t) * 0.99;
      const bulb = new THREE.Mesh(bulbGeo, fairyMats[bulbIndex % 3]);
      bulb.position.set(Math.cos(angle) * rad, tier.base + tier.height * t, Math.sin(angle) * rad);
      fairyGroup.add(bulb);
      bulbIndex++;
    }
  }
  treeGroup.add(fairyGroup);

  /* ---------- Adornos ---------- */

  let ornamentGroup = null;

  function addOrnament(slot, color, shrink) {
    const r = shrink ? 0.12 : 0.16;
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.25,
      metalness: 0.35,
      emissive: new THREE.Color(color).multiplyScalar(0.3),
      emissiveIntensity: 1,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
    const scale = shrink ? 1.08 : 1;
    ball.position.set(slot.x * scale, slot.y, slot.z * scale);
    ball.castShadow = false;
    ornamentGroup.add(ball);

    const capMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.75, roughness: 0.3 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 8), capMat);
    cap.position.set(slot.x * scale, slot.y + r + 0.03, slot.z * scale);
    ornamentGroup.add(cap);
  }

  function rebuildOrnaments(gifts) {
    if (ornamentGroup) {
      treeGroup.remove(ornamentGroup);
      disposeObject(ornamentGroup);
    }
    ornamentGroup = new THREE.Group();
    const list = (gifts || []).slice(0, 24);
    if (list.length === 0) {
      const palette = ['#f2c14e', '#e05555', '#8fb4ff', '#fff2dc', '#ff9ab5', '#5fd39a'];
      ORNAMENT_SLOTS.slice(0, 15).forEach((slot, i) => addOrnament(slot, palette[i % palette.length], false));
    } else {
      list.forEach((gift, i) => {
        const slot = ORNAMENT_SLOTS[i % ORNAMENT_SLOTS.length];
        addOrnament(slot, GIFT_HEX[gift.color] || GIFT_HEX.red, i >= ORNAMENT_SLOTS.length);
      });
    }
    treeGroup.add(ornamentGroup);
  }

  /* ---------- Punta del árbol ---------- */

  let topperGroup = null;
  const starLight = new THREE.PointLight(0xffd67a, 20, 8, 2);
  starLight.position.set(0, 5.15, 0.15);
  treeGroup.add(starLight);

  function buildStar() {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outer = 0.42;
    const inner = 0.19;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSize: 0.028,
      bevelThickness: 0.028,
      bevelSegments: 2,
    });
    geo.center();
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffd15c',
      emissive: '#ff9d2e',
      emissiveIntensity: 1.15,
      metalness: 0.45,
      roughness: 0.3,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 5.02;
    return mesh;
  }

  function buildSnowflake() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#dff3ff',
      emissive: '#7fc4ff',
      emissiveIntensity: 0.7,
      metalness: 0.4,
      roughness: 0.3,
    });
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.075, 0.075), mat);
      bar.rotation.z = (i * Math.PI) / 3;
      group.add(bar);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mat);
    group.add(core);
    group.position.y = 5.05;
    return group;
  }

  function buildHeart() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#ff6b8b',
      emissive: '#c22a55',
      emissiveIntensity: 0.6,
      metalness: 0.25,
      roughness: 0.3,
    });
    const left = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat);
    left.position.set(-0.17, 0.13, 0);
    const right = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat);
    right.position.set(0.17, 0.13, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 16), mat);
    tip.rotation.z = Math.PI;
    tip.position.set(0, -0.17, 0);
    group.add(left, right, tip);
    group.scale.z = 0.75;
    group.position.y = 5.02;
    return group;
  }

  function rebuildTopper(name) {
    if (topperGroup) {
      treeGroup.remove(topperGroup);
      disposeObject(topperGroup);
      topperGroup = null;
    }
    const kind = TOPPERS.includes(name) ? name : 'star';
    if (kind === 'none') return;
    topperGroup = kind === 'snowflake' ? buildSnowflake() : kind === 'heart' ? buildHeart() : buildStar();
    treeGroup.add(topperGroup);
  }

  /* ---------- Cajas de regalo ---------- */

  let giftsGroup = null;

  function rebuildGifts(gifts) {
    if (giftsGroup) {
      pivot.remove(giftsGroup);
      disposeObject(giftsGroup);
    }
    giftsGroup = new THREE.Group();
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: '#e9b84c',
      metalness: 0.55,
      roughness: 0.3,
    });
    const list = (gifts || []).slice(0, 14);
    list.forEach((gift, i) => {
      const size = 0.36 + ((i * 7) % 5) * 0.045;
      const angle = i * 2.399963 + 0.7;
      const radius = 1.8 + (i % 3) * 0.28 + (i > 9 ? 0.18 : 0);
      const box = new THREE.Group();
      box.position.set(Math.cos(angle) * radius, (size * 0.85) / 2, Math.sin(angle) * radius);
      box.rotation.y = angle + 0.6;

      const mat = new THREE.MeshStandardMaterial({
        color: GIFT_HEX[gift.color] || GIFT_HEX.red,
        roughness: 0.42,
        metalness: 0.12,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.85, size), mat);
      body.castShadow = true;
      body.receiveShadow = true;
      box.add(body);

      const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(size * 0.17, size * 0.87, size * 1.03), ribbonMat);
      ribbonA.castShadow = true;
      const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(size * 1.03, size * 0.87, size * 0.17), ribbonMat);
      ribbonB.castShadow = true;
      box.add(ribbonA, ribbonB);

      giftsGroup.add(box);
    });
    pivot.add(giftsGroup);
  }

  /* ---------- Nieve ---------- */

  const SNOW_COUNT = 650;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowSpeed = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 13;
    snowPos[i * 3 + 1] = Math.random() * 10;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
    snowSpeed[i] = 0.35 + Math.random() * 0.85;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.055,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const snow = new THREE.Points(snowGeo, snowMat);
  scene.add(snow);

  /* ---------- Estilo ---------- */

  function setStyle(raw = {}) {
    const style = {
      tree: TREE_STYLES[raw.tree] ? raw.tree : 'classic',
      topper: TOPPERS.includes(raw.topper) ? raw.topper : 'star',
      shape: SHAPES[raw.shape] ? raw.shape : 'classic',
      lights: raw.lights !== false,
      theme: GROUND[raw.theme] ? raw.theme : 'midnight',
    };
    const pal = TREE_STYLES[style.tree];
    for (const k of ['top', 'mid', 'low']) {
      const m = coneMats[k];
      m.color.set(pal[k]);
      m.emissive.set(pal.emissive);
      m.emissiveIntensity = pal.glow;
    }
    trunkMat.color.set(pal.trunk);

    const shape = SHAPES[style.shape];
    treeGroup.scale.set(shape.sx, shape.sy, shape.sx);

    groundMat.color.set(GROUND[style.theme]);
    if (style.theme === 'snow') {
      hemi.intensity = 1.25;
      groundMat.roughness = 0.8;
    } else {
      hemi.intensity = 0.95;
      groundMat.roughness = 0.95;
    }

    fairyGroup.visible = style.lights;
    warmLight.visible = style.lights;
    rebuildTopper(style.topper);
  }

  /* ---------- Tamaño y bucle ---------- */

  function resize() {
    const w = Math.max(1, container.clientWidth || 1);
    const h = Math.max(1, container.clientHeight || 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.85 ? 44 : 36;
    camera.updateProjectionMatrix();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const clock = new THREE.Clock();
  let raf = null;
  let running = false;
  let visible = true;
  let dragging = false;
  let lastX = 0;
  let yaw = 0;
  let yawTarget = 0;
  let t = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;

    if (!dragging && !reduce) yawTarget += dt * 0.14;
    yaw += (yawTarget - yaw) * Math.min(1, dt * 6);
    pivot.rotation.y = yaw;

    if (!reduce) {
      const arr = snowGeo.attributes.position.array;
      for (let i = 0; i < SNOW_COUNT; i++) {
        arr[i * 3 + 1] -= snowSpeed[i] * dt;
        if (arr[i * 3 + 1] < -0.2) {
          arr[i * 3 + 1] = 9.6;
          arr[i * 3] = (Math.random() - 0.5) * 13;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;

      for (let i = 0; i < fairyMats.length; i++) {
        fairyMats[i].opacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.1));
      }
      starLight.intensity = 20 + Math.sin(t * 2.2) * 6;
    }

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    frame();
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function onVisibility() {
    if (document.hidden) stop();
    else if (visible) start();
  }
  document.addEventListener('visibilitychange', onVisibility);

  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start();
        else stop();
      },
      { threshold: 0.02 }
    );
    io.observe(container);
  }

  /* ---------- Girar con el dedo o el ratón ---------- */

  function onPointerDown(e) {
    dragging = true;
    lastX = e.clientX;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Sin captura.
    }
    canvas.classList.add('is-grabbing');
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    yawTarget += dx * 0.009;
    yaw += dx * 0.009;
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Sin captura.
    }
    canvas.classList.remove('is-grabbing');
  }

  if (options.interactive !== false) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
  }

  function dispose() {
    stop();
    ro.disconnect();
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    disposeObject(scene);
    renderer.dispose();
    if (canvas.parentNode === container) container.removeChild(canvas);
  }

  /* ---------- Arranque ---------- */

  setStyle(options.style || {});
  rebuildOrnaments(options.gifts || []);
  rebuildGifts(options.gifts || []);
  start();

  return {
    setStyle,
    setGifts(gifts) {
      rebuildOrnaments(gifts);
      rebuildGifts(gifts);
    },
    dispose,
  };
}
