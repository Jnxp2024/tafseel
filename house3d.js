// Tafseel 3D townhouse: three floors built from simple shapes, click a floor to open it.
const root = document.getElementById('h3d');
if (root) {
  let started = false;
  const io = new IntersectionObserver((e) => {
    if (e[0].isIntersecting && !started) { started = true; io.disconnect(); start(); }
  }, { rootMargin: '500px' });
  io.observe(root);
}

async function start() {
  const stage = root.querySelector('.stage');
  let THREE, renderer;
  try {
    THREE = await import('./vendor/three.module.min.js');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);
  root.classList.add('live');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cbb8, 1.15));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(9, 18, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -10, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const C = {
    wall: '#f4f0e9', slab: '#d6cdbf', marble: '#ebe4d8', wood: '#b98b60', deck: '#a9774c', walnut: '#7a4a2b',
    walnut2: '#94623c', cream: '#f0e7d9', olive: '#6d7647', dark: '#2b2521', glass: '#b9d6db', rug: '#dccfb9',
    green: '#4d7a48', white: '#ffffff', pot: '#b46a4b', steel: '#c8c8c6', blush: '#d9b39c', water: '#9fd0d8'
  };
  const H = 1.25, T = 0.18;

  function makeFloor(index) {
    const g = new THREE.Group();
    g.userData.floor = index;
    const mats = {};
    const f = { g, mats, cur: g, alpha: 1, y: 0 };
    f.m = (c, o = 1) => {
      const k = c + '|' + o;
      if (!mats[k]) {
        mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: o < 1 ? 0.15 : 0.86, transparent: o < 1, opacity: o });
        mats[k].userData.o = o;
      }
      return mats[k];
    };
    const add = (geo, c, x, y, z, o) => {
      const me = new THREE.Mesh(geo, f.m(c, o));
      me.position.set(x, y, z);
      me.castShadow = o === undefined;
      me.receiveShadow = true;
      f.cur.add(me);
      return me;
    };
    f.box = (w, h, d, c, x, y, z, o) => add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o);
    f.cyl = (r, h, c, x, y, z, o) => add(new THREE.CylinderGeometry(r, r, h, 28), c, x, y + h / 2, z, o);
    f.sph = (r, c, x, y, z) => add(new THREE.SphereGeometry(r, 18, 14), c, x, y, z);
    f.part = (x, z, rot, fn) => {
      const sg = new THREE.Group();
      sg.position.set(x, 0, z); sg.rotation.y = rot;
      g.add(sg); f.cur = sg; fn(); f.cur = g;
    };
    return f;
  }

  // ---------- furniture ----------
  const sofa = (f, w, seat = C.cream, low = false) => {
    const b = low ? 0.3 : 0.38;
    f.box(w, b, 0.95, seat, 0, 0.06, 0);
    f.box(w, low ? 0.36 : 0.5, 0.22, seat, 0, b, -0.365);
    f.box(0.2, 0.26, 0.95, seat, -(w / 2 - 0.1), b, 0);
    f.box(0.2, 0.26, 0.95, seat, (w / 2 - 0.1), b, 0);
    const n = Math.max(1, Math.round(w / 1.1));
    for (let i = 0; i < n; i++) f.box(0.42, 0.3, 0.14, i % 2 ? C.rug : C.olive, -w / 2 + 0.55 + i * ((w - 1.1) / Math.max(1, n - 1)), b + 0.02, -0.2);
  };
  const bed = (f, w, cover = C.rug) => {
    f.box(w, 0.28, 2.1, C.walnut, 0, 0, 0);
    f.box(w - 0.1, 0.22, 2.0, C.white, 0, 0.28, 0.03);
    f.box(w + 0.3, 1.15, 0.12, C.cream, 0, 0, -1.1);
    f.box(w * 0.36, 0.12, 0.42, C.cream, -w / 4, 0.5, -0.68);
    f.box(w * 0.36, 0.12, 0.42, C.cream, w / 4, 0.5, -0.68);
    f.box(w - 0.06, 0.07, 1.15, cover, 0, 0.5, 0.45);
  };
  const table = (f, w, d, h = 0.72, top = C.walnut) => {
    f.box(w, 0.06, d, top, 0, h, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.07, h, 0.07, C.dark, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1));
  };
  const chair = (f, c = C.cream) => {
    f.box(0.42, 0.07, 0.42, c, 0, 0.42, 0);
    f.box(0.42, 0.46, 0.06, c, 0, 0.46, -0.18);
    f.box(0.34, 0.42, 0.34, C.walnut, 0, 0, 0);
  };
  const plant = (f, x, z, s = 1) => {
    f.cyl(0.2 * s, 0.4 * s, C.pot, x, 0, z);
    f.sph(0.42 * s, C.green, x, 0.78 * s, z);
    f.sph(0.3 * s, C.green, x + 0.18 * s, 1.1 * s, z - 0.1 * s);
  };
  const stairs = (f) => { for (let i = 0; i < 8; i++) f.box(1.0, 0.16 * (i + 1), 0.3, C.walnut2, 3.4, 0, 3.05 - i * 0.3); };
  const shell = (f, finish) => {
    f.box(8.4, 0.26, 11.4, C.slab, 0, -0.26, 0);
    f.box(8, 0.04, 11, finish, 0, 0, 0);
  };
  const wall = (f, w, d, x, z, h = H) => f.box(w, h, d, C.wall, x, 0, z);
  const glass = (f, w, d, x, z, h = 1.9, y = 0) => f.box(w, h, d, C.glass, x, y, z, 0.32);

  // ---------- ground floor ----------
  const f0 = makeFloor(0);
  shell(f0, C.marble);
  wall(f0, T, 11, -3.91, 0); wall(f0, T, 11, 3.91, 0);
  wall(f0, 4.2, T, 1.9, -5.41); glass(f0, 3.7, 0.06, -2.05, -5.44);
  wall(f0, 3.9, T, -2.05, 5.41); wall(f0, 2.4, T, 2.8, 5.41);            // front, door gap between
  f0.box(1.1, 2.0, 0.08, C.walnut, 0.75, 0, 5.3);                        // entrance door, open look
  wall(f0, T, 1.8, 2.3, 4.5); wall(f0, 0.8, T, 3.5, 3.6);                // guest WC
  f0.box(0.4, 0.4, 0.55, C.white, 3.4, 0, 4.9); f0.box(0.4, 0.78, 0.16, C.white, 3.4, 0, 5.2);
  f0.box(0.5, 0.8, 0.4, C.walnut, 2.65, 0, 5.1); f0.box(0.54, 0.05, 0.44, C.white, 2.65, 0.8, 5.1);
  stairs(f0);
  // living
  f0.box(3.6, 0.02, 2.8, C.rug, -1.7, 0.04, 2.7);
  f0.part(-3.74, 2.7, Math.PI / 2, () => {
    f0.box(2.8, 1.7, 0.06, C.walnut2, 0, 0, -0.05); f0.box(2.3, 0.38, 0.4, C.walnut, 0, 0, 0.18); f0.box(1.55, 0.86, 0.05, C.dark, 0, 0.62, 0.02);
  });
  f0.part(0.15, 2.7, -Math.PI / 2, () => sofa(f0, 2.6));
  f0.part(-1.7, 4.55, Math.PI, () => sofa(f0, 2.2));
  f0.box(1.25, 0.32, 0.7, C.walnut, -1.7, 0.04, 2.7); f0.cyl(0.16, 0.2, C.olive, -1.5, 0.36, 2.6);
  f0.part(-1.9, 0.75, 0, () => sofa(f0, 1.0, C.olive));
  plant(f0, -3.4, 4.85); plant(f0, 0.4, 0.5, 0.8);
  // dining
  f0.box(3.2, 0.02, 2.4, C.rug, -1.8, 0.04, -2.6);
  f0.part(-1.8, -2.6, 0, () => table(f0, 2.3, 1.0));
  for (const dx of [-0.75, 0, 0.75]) {
    f0.part(-1.8 + dx, -3.42, 0, () => chair(f0));
    f0.part(-1.8 + dx, -1.78, Math.PI, () => chair(f0));
  }
  f0.cyl(0.14, 0.26, C.cream, -1.8, 0.78, -2.6);
  // kitchen
  f0.box(3.3, 0.9, 0.62, C.walnut, 2.15, 0, -5.0); f0.box(3.34, 0.05, 0.66, C.white, 2.15, 0.9, -5.0);
  f0.box(0.62, 0.9, 2.3, C.walnut, 3.5, 0, -3.55); f0.box(0.66, 0.05, 2.34, C.white, 3.5, 0.9, -3.55);
  f0.box(0.8, 1.95, 0.7, C.steel, 0.05, 0, -4.95);
  f0.box(2.1, 0.9, 0.95, C.walnut2, 1.45, 0, -2.5); f0.box(2.2, 0.06, 1.05, C.marble, 1.45, 0.9, -2.5);
  for (const dx of [-0.65, 0, 0.65]) { f0.cyl(0.05, 0.62, C.dark, 1.45 + dx, 0, -1.7); f0.cyl(0.2, 0.07, C.cream, 1.45 + dx, 0.62, -1.7); }
  f0.box(0.6, 0.04, 0.4, C.dark, 2.4, 0.95, -5.0);

  // ---------- first floor ----------
  const f1 = makeFloor(1);
  shell(f1, C.wood);
  wall(f1, T, 11, -3.91, 0); wall(f1, T, 11, 3.91, 0);
  wall(f1, 8, T, 0, -5.41); wall(f1, 2.2, T, -2.9, 5.41); wall(f1, 2.6, T, 2.7, 5.41);
  glass(f1, 3.2, 0.06, -0.2, 5.44); glass(f1, 2.6, 0.06, -1.2, -5.5, 0.8, H);
  stairs(f1);
  // master bedroom
  wall(f1, 3.3, T, -2.35, -0.2); wall(f1, 1.5, T, 3.25, -0.2);
  f1.box(3.4, 0.02, 2.6, C.rug, -1.1, 0.04, -3.2);
  f1.part(-1.1, -4.2, 0, () => bed(f1, 1.9));
  f1.box(0.46, 0.45, 0.42, C.walnut, -2.45, 0, -5.0); f1.box(0.46, 0.45, 0.42, C.walnut, 0.25, 0, -5.0);
  f1.cyl(0.1, 0.28, C.cream, -2.45, 0.45, -5.0); f1.cyl(0.1, 0.28, C.cream, 0.25, 0.45, -5.0);
  f1.box(1.5, 0.4, 0.45, C.cream, -1.1, 0, -2.75);
  f1.box(0.6, 2.0, 2.4, C.walnut, -3.5, 0, -1.7);
  // ensuite
  wall(f1, T, 2.9, 1.55, -3.95); wall(f1, 1.3, T, 3.2, -2.6);
  f1.box(2.2, 0.03, 2.7, C.marble, 2.75, 0.04, -4.0);
  f1.box(1.7, 0.55, 0.78, C.white, 2.85, 0, -4.95); f1.box(1.5, 0.04, 0.58, C.water, 2.85, 0.53, -4.95);
  f1.box(0.5, 0.8, 1.1, C.walnut, 3.55, 0, -3.45); f1.box(0.54, 0.05, 1.14, C.white, 3.55, 0.8, -3.45);
  f1.box(0.4, 0.4, 0.55, C.white, 2.0, 0, -3.3);
  // kids room
  wall(f1, T, 3.9, 0.2, 3.5); wall(f1, 2.9, T, -2.5, 1.2);
  f1.cyl(1.0, 0.02, C.blush, -1.7, 0.04, 3.0);
  f1.part(-3.1, 4.2, 0, () => {
    bed(f1, 1.05, C.olive);
    for (const sx of [-0.55, 0.55]) for (const sz of [-1.0, 1.0]) f1.box(0.07, 1.6, 0.07, C.walnut2, sx, 0, sz);
    f1.box(0.07, 0.07, 2.07, C.walnut2, -0.55, 1.6, 0); f1.box(0.07, 0.07, 2.07, C.walnut2, 0.55, 1.6, 0);
    f1.box(0.07, 0.07, 2.07, C.walnut2, 0, 2.0, 0);
  });
  f1.part(-0.25, 2.4, -Math.PI / 2, () => { table(f1, 1.3, 0.6); f1.box(0.55, 0.34, 0.04, C.dark, 0, 0.8, -0.15); });
  f1.part(-0.95, 2.4, Math.PI / 2, () => chair(f1, C.olive));
  f1.part(-3.62, 2.0, Math.PI / 2, () => {
    f1.box(1.3, 1.8, 0.35, C.walnut, 0, 0, 0);
    for (let r = 0; r < 3; r++) f1.box(1.1, 0.3, 0.06, [C.olive, C.cream, C.blush][r], 0, 0.3 + r * 0.5, 0.17);
  });
  // family lounge
  f1.part(2.1, 4.85, Math.PI, () => sofa(f1, 2.0, C.olive));
  f1.box(0.8, 0.3, 0.5, C.walnut, 2.1, 0.04, 3.9);
  plant(f1, 0.75, 5.0, 0.8);

  // ---------- roof floor ----------
  const f2 = makeFloor(2);
  shell(f2, C.marble);
  wall(f2, 8, T, 0, -5.41); wall(f2, T, 5.0, -3.91, -3.0); wall(f2, T, 5.0, 3.91, -3.0);
  wall(f2, 1.4, T, -3.3, -0.5); wall(f2, 1.4, T, 3.3, -0.5); glass(f2, 5.2, 0.06, 0, -0.5);
  // majlis
  f2.box(4.6, 0.02, 2.6, C.rug, 0, 0.04, -3.1);
  f2.part(0, -4.85, 0, () => sofa(f2, 5.6, C.cream, true));
  f2.part(-3.3, -2.75, Math.PI / 2, () => sofa(f2, 3.2, C.cream, true));
  f2.part(3.3, -2.75, -Math.PI / 2, () => sofa(f2, 3.2, C.cream, true));
  f2.cyl(0.5, 0.3, C.walnut, -0.7, 0.04, -3.1); f2.cyl(0.36, 0.22, C.walnut2, 0.6, 0.04, -2.8);
  f2.cyl(0.1, 0.22, C.olive, -0.7, 0.34, -3.1);
  // terrace
  for (let i = 0; i < 12; i++) f2.box(8, 0.03, 0.42, i % 2 ? C.deck : C.wood, 0, 0.04, -0.2 + i * 0.47 + 0.21);
  glass(f2, 8, 0.05, 0, 5.45, 1.0); glass(f2, 0.05, 5.9, -3.96, 2.5, 1.0); glass(f2, 0.05, 5.9, 3.96, 2.5, 1.0);
  f2.box(1.0, 0.03, 2.4, C.slab, 3.4, 0.07, 2.0);
  for (const sx of [-3.3, 0.1]) for (const sz of [1.2, 4.4]) f2.box(0.12, 2.3, 0.12, C.walnut, sx, 0, sz);
  f2.box(3.6, 0.1, 0.12, C.walnut, -1.6, 2.3, 1.2); f2.box(3.6, 0.1, 0.12, C.walnut, -1.6, 2.3, 4.4);
  for (let i = 0; i < 9; i++) f2.box(0.08, 0.07, 3.5, C.walnut2, -3.3 + i * 0.425, 2.4, 2.8);
  f2.part(-1.6, 4.2, Math.PI, () => sofa(f2, 2.6, C.cream));
  f2.part(-3.2, 2.7, Math.PI / 2, () => sofa(f2, 1.1, C.olive));
  f2.box(1.1, 0.3, 0.7, C.walnut, -1.6, 0.06, 2.8);
  f2.box(1.7, 0.9, 0.62, C.dark, 2.3, 0.06, 5.0); f2.box(1.74, 0.05, 0.66, C.marble, 2.3, 0.96, 5.0);
  plant(f2, 0.9, 5.0); plant(f2, -3.5, 0.6, 0.9); plant(f2, 3.4, 0.3, 0.9);

  const floors = [f0, f1, f2];
  const STEP = 3.5;
  floors.forEach((f, i) => { f.y = i * STEP; f.g.position.y = f.y; scene.add(f.g); });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.13 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true;
  scene.add(ground);

  // ---------- state ----------
  let sel = -1, az = 0.75, aspect = 1, dragging = false, moved = 0, lastX = 0, running = false, last = 0;
  const cam = { r: 30, el: 0.42, ty: 3.6 };
  const goal = { r: 30, el: 0.42, ty: 3.6 };
  const tabs = [...root.querySelectorAll('.tabs button')];
  const caps = [...root.querySelectorAll('.cap')];

  function setGoal() {
    if (sel < 0) { goal.r = Math.max(27, 31 / aspect); goal.el = 0.42; goal.ty = 3.5; }
    else { goal.r = Math.max(19.5, 24 / aspect); goal.el = 0.86; goal.ty = 0.4; }
  }
  function select(i) {
    sel = i; setGoal();
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.f === i)));
    caps.forEach((c) => { c.hidden = +c.dataset.f !== i; });
  }
  tabs.forEach((b) => b.addEventListener('click', () => select(+b.dataset.f)));

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    setGoal();
  }
  new ResizeObserver(size).observe(stage);
  size();
  Object.assign(cam, goal);

  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lastX = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); az -= dx * 0.008;
  });
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  el.addEventListener('pointerup', (e) => {
    dragging = false;
    if (moved > 6) return;
    const r = el.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(floors.filter((f) => f.g.visible).map((f) => f.g), true)[0];
    if (!hit) { if (sel >= 0) select(-1); return; }
    let o = hit.object;
    while (o && o.userData.floor === undefined) o = o.parent;
    if (o) select(sel === o.userData.floor ? -1 : o.userData.floor);
  });
  el.addEventListener('pointercancel', () => { dragging = false; });

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 4.2);
    if (!dragging && !reduce) az += dt * (sel < 0 ? 0.16 : 0.07);
    floors.forEach((f, i) => {
      const ty = sel < 0 ? i * STEP : (i === sel ? 0 : (i < sel ? -7 : 7));
      const ta = sel < 0 || i === sel ? 1 : 0;
      f.y += (ty - f.y) * k; f.alpha += (ta - f.alpha) * k;
      f.g.position.y = f.y;
      f.g.visible = f.alpha > 0.02;
      for (const key in f.mats) {
        const m = f.mats[key], o = m.userData.o * f.alpha, tr = m.userData.o < 1 || f.alpha < 0.985;
        m.opacity = o;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      }
    });
    cam.r += (goal.r - cam.r) * k; cam.el += (goal.el - cam.el) * k; cam.ty += (goal.ty - cam.ty) * k;
    camera.position.set(Math.sin(az) * Math.cos(cam.el) * cam.r, cam.ty + Math.sin(cam.el) * cam.r, Math.cos(az) * Math.cos(cam.el) * cam.r);
    camera.lookAt(0, cam.ty, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  new IntersectionObserver((e) => {
    const on = e[0].isIntersecting;
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!on) running = false;
  }, { rootMargin: '100px' }).observe(stage);
  window.__h3d = { select, state: () => ({ sel, running }) };
}
