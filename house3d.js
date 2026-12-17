// Tafseel 3D townhouse: three furnished floors, cutaway walls, click a floor to open it.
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
  let THREE, RoomEnvironment, RoundedBoxGeometry, mergeGeometries, renderer;
  try {
    THREE = await import('./vendor/three.module.min.js');
    ({ RoomEnvironment } = await import('./vendor/RoomEnvironment.js'));
    ({ RoundedBoxGeometry } = await import('./vendor/RoundedBoxGeometry.js'));
    ({ mergeGeometries } = await import('./vendor/BufferGeometryUtils.js'));
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  let pr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  stage.appendChild(renderer.domElement);
  root.classList.add('live');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xcbb9a0, 0.8));
  const sun = new THREE.DirectionalLight(0xffe9cc, 2.6);
  sun.position.set(10, 20, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 20, bottom: -16, near: 1, far: 80 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 5;
  scene.add(sun);

  // ---------- procedural textures ----------
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  function canvasTex(size, draw, rx = 1, ry = 1, color = true) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const grain = canvasTex(512, (g, s) => {
    g.fillStyle = '#f4f1ee'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const y = rnd() * s, a = 0.04 + rnd() * 0.12;
      g.strokeStyle = `rgba(60,35,20,${a})`; g.lineWidth = 0.6 + rnd() * 1.8;
      g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(s * 0.3, y + rnd() * 10 - 5, s * 0.6, y + rnd() * 10 - 5, s, y + rnd() * 6 - 3); g.stroke();
    }
  });
  const planks = canvasTex(1024, (g, s) => {
    const rows = 10, h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 300;
      while (x < s) {
        const w = 260 + rnd() * 260, l = 52 + rnd() * 12;
        g.fillStyle = `hsl(${26 + rnd() * 6},${36 + rnd() * 8}%,${l}%)`; g.fillRect(x, r * h, w, h);
        for (let i = 0; i < 16; i++) {
          g.strokeStyle = `rgba(70,40,20,${0.05 + rnd() * 0.1})`; g.lineWidth = 0.6 + rnd();
          const y = r * h + rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + rnd() * 4 - 2); g.stroke();
        }
        g.fillStyle = 'rgba(40,22,10,.55)'; g.fillRect(x + w - 1.5, r * h, 1.5, h);
        x += w;
      }
      g.fillStyle = 'rgba(40,22,10,.5)'; g.fillRect(0, r * h, s, 1.5);
    }
  }, 2.6, 3.6);
  const marble = canvasTex(1024, (g, s) => {
    g.fillStyle = '#efe9de'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(150,128,100,${0.05 + rnd() * 0.16})`; g.lineWidth = 0.5 + rnd() * 2.6;
      let x = rnd() * s, y = rnd() * s; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += rnd() * 220 - 60; y += rnd() * 200 - 100; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(120,105,90,.28)'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
  }, 2, 2.75);
  const weave = canvasTex(256, (g, s) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) for (let x = 0; x < s; x += 3) {
      const v = 215 + Math.floor(rnd() * 40); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 3, 3);
    }
  }, 6, 6);
  const rugTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#e2d6c1'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(122,74,43,.55)'; g.lineWidth = 6; g.strokeRect(22, 22, s - 44, s - 44);
    g.lineWidth = 2; g.strokeRect(40, 40, s - 80, s - 80);
    g.strokeStyle = 'rgba(109,118,71,.35)'; g.lineWidth = 2;
    for (let y = 70; y < s - 60; y += 46) for (let x = 70; x < s - 60; x += 46) {
      g.beginPath(); g.moveTo(x + 14, y); g.lineTo(x + 28, y + 14); g.lineTo(x + 14, y + 28); g.lineTo(x, y + 14); g.closePath(); g.stroke();
    }
  });

  const plaster = canvasTex(256, (g, s) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { const v = 110 + Math.floor(rnd() * 40); g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(rnd() * s, rnd() * s, 1 + rnd() * 5, 0, 7); g.fill(); }
  }, 3, 2, false);
  const grassTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#7c9f58'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${80 + rnd() * 30},${35 + rnd() * 20}%,${30 + rnd() * 28}%,.55)`; g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2, 2 + rnd() * 4); }
  }, 7, 8);
  const C = {
    grass: { c: '#ffffff', k: 'grass' }, pave: { c: '#cdc6ba', k: 'pave' }, pool: { c: '#58bcd2', k: 'gloss' }, bush: { c: '#4a7446', k: 'bush' }, bush2: { c: '#5d8a4e', k: 'bush' },
    trunk: { c: '#8a6a4a', k: 'wood' }, pearl: { c: '#ecebe7', k: 'gloss' }, graphite: { c: '#3b3f44', k: 'gloss' }, tyre: { c: '#1c1c1c', k: 'paint0' },
    wall: { c: '#f6f2ea', k: 'paint' }, slab: { c: '#cfc5b5', k: 'paint' },
    marble: { c: '#ddd3c2', k: 'marble' }, wood: { c: '#c79e75', k: 'planks' }, deck: { c: '#a9774c', k: 'wood' }, deck2: { c: '#b98b60', k: 'wood' },
    walnut: { c: '#6b4630', k: 'wood', pm: 2.1 }, walnut2: { c: '#8a6244', k: 'wood', pm: 2.9 }, oak: { c: '#c8a27a', k: 'wood' },
    cream: { c: '#f1e8da', k: 'fabric' }, olive: { c: '#6d7647', k: 'fabric' }, sand: { c: '#d9c9ae', k: 'fabric' }, blush: { c: '#d9b39c', k: 'fabric' }, linen: { c: '#ffffff', k: 'fabric' },
    rug: { c: '#e6dccb', k: 'rug' }, dark: { c: '#26211d', k: 'satin' }, steel: { c: '#d4d4d2', k: 'satin' }, brass: { c: '#c9a25a', k: 'metal' },
    glass: { c: '#cfe6ea', k: 'glass' }, ceramic: { c: '#ffffff', k: 'gloss' }, stone: { c: '#efe9de', k: 'gloss' }, water: { c: '#9fd0d8', k: 'gloss' },
    green: { c: '#4d7a48', k: 'leaf' }, green2: { c: '#3c6a3c', k: 'leaf' }, pot: { c: '#b46a4b', k: 'paint' },
    glow: { c: '#ffd9a0', k: 'emit' }, screen: { c: '#11161c', k: 'gloss' }, art: { c: '#c9b79a', k: 'paint' }
  };
  function mk(tok, o) {
    const p = { color: tok.c, transparent: o < 1, opacity: o, envMapIntensity: 0.55 };
    switch (tok.k) {
      case 'wood': Object.assign(p, { map: grain, roughness: 0.5 }); break;
      case 'planks': Object.assign(p, { map: planks, roughness: 0.42 }); break;
      case 'marble': Object.assign(p, { map: marble, roughness: 0.3, envMapIntensity: 0.5 }); break;
      case 'rug': Object.assign(p, { map: rugTex, roughness: 1 }); break;
      case 'fabric': Object.assign(p, { map: weave, bumpMap: weave, bumpScale: 1.2, roughness: 0.96 }); break;
      case 'metal': Object.assign(p, { metalness: 0.9, roughness: 0.3, envMapIntensity: 1 }); break;
      case 'glass': Object.assign(p, { roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6 }); break;
      case 'gloss': Object.assign(p, { roughness: 0.18, envMapIntensity: 0.9 }); break;
      case 'satin': Object.assign(p, { roughness: 0.45 }); break;
      case 'grass': Object.assign(p, { map: grassTex, roughness: 1, envMapIntensity: 0.2 }); break;
      case 'pave': Object.assign(p, { map: marble, roughness: 0.7, envMapIntensity: 0.3 }); break;
      case 'bush': Object.assign(p, { roughness: 0.95, envMapIntensity: 0.25 }); break;
      case 'paint0': Object.assign(p, { roughness: 0.9 }); break;
      case 'leaf': Object.assign(p, { roughness: 0.8, flatShading: true }); break;
      case 'emit': Object.assign(p, { emissive: tok.c, emissiveIntensity: 2.2, roughness: 0.4 }); break;
      default: Object.assign(p, { roughness: 0.88, bumpMap: plaster, bumpScale: 0.6 });
    }
    return new THREE.MeshStandardMaterial(p);
  }

  const H = 1.25, WH = 2.7, T = 0.18;
  const NORMALS = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };

  function makeFloor(index) {
    const g = new THREE.Group();
    g.userData.floor = index;
    const cache = {};
    const f = { g, mats: [], cur: g, side: '', alpha: 1, y: 0, sides: {}, lights: [], slots: [], mcache: {} };
    for (const k in NORMALS) f.sides[k] = { a: 1, meshes: [] };
    f.m = (tok, o = 1) => {
      const k = tok.c + tok.k + o + f.side;
      if (!cache[k]) { const m = mk(tok, o); m.userData.o = o; m.userData.side = f.side; m.userData.k = tok.k; m.userData.tok = tok; cache[k] = m; f.mats.push(m); }
      return cache[k];
    };
    const add = (geo, tok, x, y, z, o = 1) => {
      const me = new THREE.Mesh(geo, f.m(tok, o));
      me.position.set(x, y, z);
      me.castShadow = o >= 1 && tok.k !== 'emit';
      me.receiveShadow = tok.k !== 'emit';
      f.cur.add(me);
      if (f.side) f.sides[f.side].meshes.push(me);
      return me;
    };
    f.box = (w, h, d, tok, x, y, z, o) => add(new THREE.BoxGeometry(w, h, d), tok, x, y + h / 2, z, o);
    f.rbox = (w, h, d, tok, x, y, z, r = 0.07) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), tok, x, y + h / 2, z);
    f.cyl = (r, h, tok, x, y, z, o) => add(new THREE.CylinderGeometry(r, r, h, 20), tok, x, y + h / 2, z, o);
    f.sph = (r, tok, x, y, z) => add(new THREE.IcosahedronGeometry(r, tok.k === 'leaf' ? 1 : 2), tok, x, y, z);
    f.part = (x, z, rot, fn) => {
      const sg = new THREE.Group();
      sg.position.set(x, 0, z); sg.rotation.y = rot;
      g.add(sg); f.cur = sg; fn(); f.cur = g;
    };
    f.lamp = (x, y, z, power = 14) => {
      const l = new THREE.PointLight(0xffd2a0, power, 9, 2);
      l.position.set(x, y, z); l.userData.p = power; g.add(l); f.lights.push(l);
    };
    return f;
  }

  // ---------- walls ----------
  function piece(f, side, a, b, y, h, tok, o, t = T) {
    const len = b - a, mid = (a + b) / 2;
    if (side === 'N') return f.box(len, h, t, tok, mid, y, -5.41, o);
    if (side === 'S') return f.box(len, h, t, tok, mid, y, 5.41, o);
    if (side === 'W') return f.box(t, h, len, tok, -3.91, y, mid, o);
    return f.box(t, h, len, tok, 3.91, y, mid, o);
  }
  function outer(f, side, spans) {
    f.side = side;
    for (const [a, b, type] of spans) {
      if (type === 'w') piece(f, side, a, b, 0, WH, C.wall);
      else if (type === 'g') {
        piece(f, side, a, b, 0, 0.9, C.wall); piece(f, side, a, b, 2.15, WH - 2.15, C.wall);
        piece(f, side, a, b, 0.9, 1.25, C.glass, 0.26, 0.05);
        piece(f, side, a, b, 0.9, 0.05, C.dark, 1, 0.1); piece(f, side, a, b, 2.1, 0.05, C.dark, 1, 0.1);
        piece(f, side, (a + b) / 2 - 0.025, (a + b) / 2 + 0.025, 0.9, 1.25, C.dark, 1, 0.1);
      } else if (type === 'd') {
        piece(f, side, a, b, 2.25, WH - 2.25, C.wall);
        piece(f, side, a, b, 0, 2.25, C.glass, 0.24, 0.05);
        piece(f, side, a, b, 2.2, 0.05, C.dark, 1, 0.1);
        for (let i = 0; i <= 3; i++) { const p = a + (b - a) * i / 3; piece(f, side, p - 0.025, p + 0.025, 0, 2.25, C.dark, 1, 0.1); }
      } else if (type === 'o') piece(f, side, a, b, 2.1, WH - 2.1, C.wall);
      else if (type === 'r') { piece(f, side, a, b, 0, 1.0, C.glass, 0.28, 0.05); piece(f, side, a, b, 1.0, 0.04, C.steel, 1, 0.08); }
    }
    f.side = '';
  }
  // anything fixed to an outer wall: fn receives a placer that works in wall coordinates (along, height, inward offset)
  function onWall(f, side, fn) {
    f.side = side;
    const n = NORMALS[side];
    fn((len, h, depth, tok, along, y, inward) => {
      const off = (side === 'N' || side === 'S' ? 5.32 : 3.82) - inward - depth / 2;
      if (side === 'N' || side === 'S') return f.box(len, h, depth, tok, along, y, n[1] * off);
      return f.box(depth, h, len, tok, n[0] * off, y, along);
    });
    f.side = '';
  }
  const curtains = (f, side, a, b) => onWall(f, side, (put) => {
    put(0.45, 2.45, 0.1, C.linen, a + 0.1, 0.05, 0.04); put(0.45, 2.45, 0.1, C.linen, b - 0.1, 0.05, 0.04);
    put(b - a + 0.5, 0.05, 0.05, C.dark, (a + b) / 2, 2.5, 0.06);
  });
  const wall = (f, w, d, x, z, h = H) => f.box(w, h, d, C.wall, x, 0, z);
  const shell = (f, finish) => {
    f.box(8.4, 0.26, 11.4, C.slab, 0, -0.26, 0);
    f.box(8, 0.04, 11, finish, 0, 0, 0);
  };

  // ---------- furniture ----------
  const sofa = (f, w, seat = C.cream, low = false) => {
    if (!low && w < 1.5) f.slots.push({ type: 'arm', group: f.cur, w, tok: seat, low });
    const b = low ? 0.3 : 0.4;
    f.box(w - 0.1, 0.08, 0.85, C.dark, 0, 0, 0);
    f.rbox(w, b - 0.06, 0.95, seat, 0, 0.08, 0, 0.09);
    f.rbox(w, low ? 0.36 : 0.4, 0.26, seat, 0, b - 0.02, -0.345, 0.11);
    f.rbox(0.22, 0.3, 0.95, seat, -(w / 2 - 0.11), b - 0.02, 0, 0.09);
    f.rbox(0.22, 0.3, 0.95, seat, (w / 2 - 0.11), b - 0.02, 0, 0.09);
    const n = Math.max(1, Math.round((w - 0.44) / 0.85)), sw = (w - 0.48) / n;
    for (let i = 0; i < n; i++) f.rbox(sw - 0.03, 0.14, 0.68, seat, -w / 2 + 0.24 + sw * (i + 0.5), b, 0.1, 0.06);
    const pn = Math.max(2, Math.round(w / 1.2));
    for (let i = 0; i < pn; i++) f.rbox(0.42, 0.36, 0.16, i % 2 ? C.sand : C.olive, -w / 2 + 0.55 + i * ((w - 1.1) / Math.max(1, pn - 1)), b + 0.12, -0.17, 0.08);
  };
  const bed = (f, w, cover = C.sand) => {
    f.box(w, 0.26, 2.1, C.walnut, 0, 0.04, 0);
    f.rbox(w - 0.08, 0.26, 2.02, C.linen, 0, 0.28, 0.02, 0.1);
    f.rbox(w + 0.34, 1.2, 0.14, C.cream, 0, 0, -1.1, 0.06);
    for (let i = 1; i < 4; i++) f.box(0.012, 1.05, 0.02, C.sand, -w / 2 + w * i / 4, 0.08, -1.025);
    f.rbox(w * 0.38, 0.16, 0.46, C.linen, -w / 4, 0.52, -0.7, 0.08);
    f.rbox(w * 0.38, 0.16, 0.46, C.linen, w / 4, 0.52, -0.7, 0.08);
    f.rbox(w * 0.26, 0.14, 0.3, C.olive, 0, 0.56, -0.42, 0.07);
    f.rbox(w - 0.02, 0.1, 1.2, cover, 0, 0.5, 0.44, 0.05);
  };
  const table = (f, w, d, h = 0.72, top = C.walnut) => {
    f.rbox(w, 0.06, d, top, 0, h, 0, 0.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.06, h, 0.06, C.dark, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1));
  };
  const chair = (f, tok = C.cream) => {
    f.slots.push({ type: 'chair', group: f.cur, tok });
    f.rbox(0.44, 0.1, 0.44, tok, 0, 0.4, 0, 0.05);
    f.rbox(0.44, 0.5, 0.08, tok, 0, 0.46, -0.19, 0.04);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.04, 0.4, 0.04, C.walnut, sx * 0.17, 0, sz * 0.17);
  };
  const plant = (f, x, z, s = 1) => f.part(x, z, (x * 7 + z * 3) % 6.28, () => {
    f.slots.push({ type: 'plant', group: f.cur, s });
    f.cyl(0.21 * s, 0.42 * s, C.pot, 0, 0, 0);
    f.sph(0.42 * s, C.green, 0, 0.82 * s, 0);
    f.sph(0.3 * s, C.green2, 0.2 * s, 1.12 * s, -0.1 * s);
  });
  const vase = (f, x, y, z, s = 2) => f.part(x, z, 0, () => {
    f.slots.push({ type: 'vase', group: f.cur, y, s });
    f.cyl(0.1, 0.24, C.ceramic, 0, y, 0); f.sph(0.18, C.green2, 0, y + 0.36, 0);
  });
  const pendant = (f, x, z, y = 1.75, r = 0.14) => { f.cyl(0.008, WH - y, C.dark, x, y, z); f.sph(r, C.glow, x, y, z); };
  const stairs = (f) => {
    for (let i = 0; i < 8; i++) {
      f.box(1.0, 0.07, 0.3, C.walnut2, 3.3, 0.16 * (i + 1) - 0.07, 3.05 - i * 0.3);
      f.box(0.9, 0.012, 0.02, C.glow, 3.3, 0.16 * (i + 1) - 0.085, 3.18 - i * 0.3);
    }
    f.box(0.14, 0.1, 2.72, C.dark, 3.3, 0.52, 2.0).rotation.x = 0.49;
    f.box(0.04, 1.0, 2.5, C.glass, 2.78, 0.25, 2.0, 0.25).rotation.x = 0.49;
  };

  // ---------- ground floor ----------
  const f0 = makeFloor(0);
  shell(f0, C.marble);
  outer(f0, 'N', [[-4, -0.3, 'd'], [-0.3, 4, 'w']]);
  outer(f0, 'S', [[-4, -3.3, 'w'], [-3.3, -0.9, 'g'], [-0.9, 0.15, 'w'], [0.15, 1.35, 'o'], [1.35, 4, 'w']]);
  outer(f0, 'W', [[-5.5, 5.5, 'w']]);
  outer(f0, 'E', [[-5.5, -4.5, 'w'], [-4.5, -2.6, 'g'], [-2.6, 5.5, 'w']]);
  curtains(f0, 'S', -3.5, -0.7); curtains(f0, 'N', -3.9, -0.4);
  onWall(f0, 'S', (put) => put(1.1, 2.08, 0.06, C.walnut, 0.75, 0, -0.02));
  onWall(f0, 'N', (put) => { put(3.3, 0.7, 0.36, C.walnut, 2.15, 1.55, 0); put(3.3, 0.6, 0.02, C.stone, 2.15, 0.95, 0); put(3.2, 0.02, 0.03, C.glow, 2.15, 1.53, 0.2); put(7.6, 0.03, 0.04, C.glow, 0, 2.62, 0); });
  onWall(f0, 'W', (put) => {
    put(3.0, 2.3, 0.06, C.walnut2, 2.7, 0, 0);
    for (let i = 0; i < 14; i++) put(0.05, 2.3, 0.04, C.walnut, 1.3 + i * 0.215, 0, 0.06);
    put(1.7, 0.95, 0.04, C.screen, 2.7, 0.85, 0.1);
    put(0.03, 2.3, 0.03, C.glow, 1.17, 0, 0.05); put(0.03, 2.3, 0.03, C.glow, 4.23, 0, 0.05);
    for (let i = 0; i < 3; i++) { put(0.62, 0.95, 0.04, C.dark, -3.3 + i * 0.72, 1.1, 0); put(0.54, 0.87, 0.02, C.art, -3.3 + i * 0.72, 1.14, 0.04); }
    put(10.6, 0.03, 0.04, C.glow, 0, 2.62, 0);
  });
  wall(f0, T, 1.8, 2.3, 4.5); wall(f0, 0.8, T, 3.5, 3.6);                // guest washroom
  f0.rbox(0.4, 0.4, 0.55, C.ceramic, 3.4, 0, 4.85, 0.08); f0.rbox(0.4, 0.8, 0.16, C.ceramic, 3.4, 0, 5.18, 0.05);
  f0.box(0.5, 0.8, 0.4, C.walnut, 2.65, 0, 5.08); f0.box(0.54, 0.05, 0.44, C.stone, 2.65, 0.8, 5.08);
  stairs(f0);
  // living
  f0.box(3.6, 0.025, 2.8, C.rug, -1.7, 0.04, 2.7);
  f0.box(2.4, 0.4, 0.42, C.walnut, -3.55, 0, 2.7).rotation.y = Math.PI / 2;
  f0.part(0.15, 2.7, -Math.PI / 2, () => sofa(f0, 2.7));
  f0.part(-1.7, 4.6, Math.PI, () => sofa(f0, 2.3));
  f0.cyl(0.5, 0.05, C.stone, -1.9, 0.33, 2.8); f0.cyl(0.2, 0.33, C.dark, -1.9, 0, 2.8); f0.cyl(0.33, 0.04, C.walnut, -1.25, 0.24, 2.4); f0.cyl(0.13, 0.24, C.dark, -1.25, 0, 2.4); vase(f0, -1.9, 0.38, 2.8, 1.6);
  f0.part(-1.9, 0.8, 0, () => sofa(f0, 1.05, C.olive));
  plant(f0, -3.4, 4.85); plant(f0, 0.5, 0.45, 0.8);
  f0.cyl(0.02, 1.5, C.brass, -3.4, 0, 0.9); f0.sph(0.16, C.glow, -3.4, 1.55, 0.9);
  // dining
  f0.box(3.3, 0.025, 2.5, C.rug, -1.8, 0.04, -2.7);
  f0.part(-1.8, -2.7, 0, () => table(f0, 2.4, 1.05));
  for (const dx of [-0.78, 0, 0.78]) {
    f0.part(-1.8 + dx, -3.5, 0, () => chair(f0));
    f0.part(-1.8 + dx, -1.9, Math.PI, () => chair(f0));
  }
  vase(f0, -1.8, 0.78, -2.7, 2.4);
  pendant(f0, -2.3, -2.7, 1.7); pendant(f0, -1.3, -2.7, 1.7);
  // kitchen
  f0.box(3.3, 0.9, 0.62, C.walnut, 2.15, 0, -5.0); f0.box(3.34, 0.05, 0.66, C.stone, 2.15, 0.9, -5.0);
  f0.box(0.62, 0.9, 2.3, C.walnut, 3.5, 0, -3.55); f0.box(0.66, 0.05, 2.34, C.stone, 3.5, 0.9, -3.55);
  f0.box(0.82, 2.0, 0.7, C.steel, 0.1, 0, -4.95); f0.box(0.02, 1.2, 0.02, C.dark, 0.1, 0.5, -4.59);
  f0.box(2.1, 0.9, 0.95, C.walnut2, 1.45, 0, -2.5); f0.rbox(2.25, 0.06, 1.08, C.stone, 1.45, 0.9, -2.5, 0.02);
  for (const dx of [-0.65, 0, 0.65]) { f0.cyl(0.03, 0.62, C.brass, 1.45 + dx, 0, -1.7); f0.cyl(0.2, 0.08, C.cream, 1.45 + dx, 0.62, -1.7); }
  f0.box(0.06, 0.96, 1.08, C.stone, 0.33, 0, -2.5); f0.box(0.06, 0.96, 1.08, C.stone, 2.57, 0, -2.5);
  f0.box(1.7, 0.04, 0.05, C.glow, 1.45, 1.85, -2.5); f0.cyl(0.006, WH - 1.85, C.dark, 0.75, 1.85, -2.5); f0.cyl(0.006, WH - 1.85, C.dark, 2.15, 1.85, -2.5);
  f0.box(0.6, 0.02, 0.42, C.screen, 2.5, 0.955, -5.0); f0.cyl(0.12, 0.16, C.steel, 1.4, 0.955, -5.0);
  f0.lamp(0, 2.3, -0.5, 20); 

  // ---------- first floor ----------
  const f1 = makeFloor(1);
  shell(f1, C.wood);
  outer(f1, 'N', [[-4, 2.3, 'w'], [2.3, 3.4, 'g'], [3.4, 4, 'w']]);
  outer(f1, 'S', [[-4, -2.7, 'w'], [-2.7, -0.6, 'g'], [-0.6, 1.0, 'w'], [1.0, 3.2, 'g'], [3.2, 4, 'w']]);
  outer(f1, 'W', [[-5.5, -5.0, 'w'], [-5.0, -3.3, 'g'], [-3.3, 3.3, 'w'], [3.3, 5.0, 'g'], [5.0, 5.5, 'w']]);
  outer(f1, 'E', [[-5.5, 0.6, 'w'], [0.6, 2.8, 'g'], [2.8, 5.5, 'w']]);
  curtains(f1, 'W', -5.2, -3.1); curtains(f1, 'S', -2.9, -0.4); curtains(f1, 'S', 0.8, 3.4);
  onWall(f1, 'N', (put) => { put(1.5, 0.7, 0.04, C.dark, -1.1, 1.5, 0); put(1.38, 0.58, 0.02, C.art, -1.1, 1.56, 0.04); put(7.6, 0.03, 0.04, C.glow, 0, 2.62, 0); });
  onWall(f1, 'W', (put) => put(10.6, 0.03, 0.04, C.glow, 0, 2.62, 0));
  stairs(f1);
  // master bedroom
  wall(f1, 3.3, T, -2.35, -0.2); wall(f1, 1.5, T, 3.25, -0.2);
  f1.box(3.6, 0.025, 2.8, C.rug, -1.1, 0.04, -3.1);
  f1.part(-1.1, -4.2, 0, () => bed(f1, 1.9));
  for (const x of [-2.5, 0.3]) { f1.box(0.5, 0.45, 0.42, C.walnut, x, 0, -5.0); f1.cyl(0.04, 0.2, C.brass, x, 0.45, -5.0); f1.sph(0.12, C.glow, x, 0.75, -5.0); }
  f1.rbox(1.5, 0.42, 0.45, C.cream, -1.1, 0, -2.75, 0.08);
  f1.box(0.6, 2.3, 2.4, C.walnut, -3.5, 0, -1.7); for (let i = 1; i < 4; i++) f1.box(0.02, 2.3, 0.02, C.dark, -3.19, 0, -2.9 + i * 0.6);
  // ensuite
  wall(f1, T, 2.9, 1.55, -3.95); wall(f1, 1.3, T, 3.2, -2.6);
  f1.box(2.2, 0.03, 2.75, C.marble, 2.75, 0.04, -4.0);
  f1.rbox(1.7, 0.56, 0.8, C.ceramic, 2.85, 0, -4.93, 0.12); f1.box(1.46, 0.03, 0.56, C.water, 2.85, 0.545, -4.93);
  f1.box(0.5, 0.8, 1.1, C.walnut, 3.55, 0, -3.45); f1.box(0.54, 0.05, 1.14, C.stone, 3.55, 0.8, -3.45); f1.cyl(0.18, 0.08, C.ceramic, 3.55, 0.85, -3.45);
  f1.rbox(0.4, 0.4, 0.55, C.ceramic, 2.0, 0, -3.3, 0.08);
  // kids room
  wall(f1, T, 3.9, 0.2, 3.5); wall(f1, 2.9, T, -2.5, 1.2);
  f1.cyl(1.05, 0.025, C.blush, -1.6, 0.04, 3.1);
  f1.part(-3.1, 4.2, 0, () => {
    bed(f1, 1.05, C.olive);
    for (const sx of [-0.56, 0.56]) for (const sz of [-1.0, 1.0]) f1.box(0.06, 1.6, 0.06, C.oak, sx, 0, sz);
    f1.box(0.06, 0.06, 2.06, C.oak, -0.56, 1.6, 0); f1.box(0.06, 0.06, 2.06, C.oak, 0.56, 1.6, 0); f1.box(0.06, 0.06, 2.06, C.oak, 0, 2.02, 0);
    for (const sz of [-1.0, 1.0]) for (const sx of [-1, 1]) { const b = f1.box(0.7, 0.05, 0.05, C.oak, sx * 0.28, 1.78, sz); b.rotation.z = -sx * 0.62; }
  });
  f1.part(-0.28, 2.4, -Math.PI / 2, () => { table(f1, 1.3, 0.6, 0.72, C.oak); f1.box(0.55, 0.34, 0.03, C.screen, 0, 0.84, -0.16); f1.box(0.06, 0.06, 0.06, C.dark, 0, 0.78, -0.16); });
  f1.part(-0.98, 2.4, Math.PI / 2, () => chair(f1, C.olive));
  f1.part(-3.6, 2.0, Math.PI / 2, () => {
    f1.box(1.3, 1.8, 0.35, C.oak, 0, 0, 0);
    for (let r = 0; r < 3; r++) for (let b = 0; b < 7; b++) f1.box(0.11, 0.26 + rnd() * 0.1, 0.05, [C.olive, C.cream, C.blush, C.walnut][Math.floor(rnd() * 4)], -0.48 + b * 0.16, 0.25 + r * 0.52, 0.16);
  });
  f1.sph(0.2, C.blush, -1.2, 0.24, 3.6); f1.rbox(0.5, 0.36, 0.5, C.sand, -2.2, 0.04, 2.6, 0.16);
  // family lounge
  f1.part(2.1, 4.85, Math.PI, () => sofa(f1, 2.1, C.olive));
  f1.box(1.8, 0.02, 1.4, C.rug, 2.1, 0.04, 3.95);
  f1.rbox(0.85, 0.3, 0.55, C.walnut, 2.1, 0.06, 3.85, 0.04);
  plant(f1, 0.75, 5.0, 0.8);
  f1.lamp(-1.1, 2.1, -3.2); 

  // ---------- roof floor ----------
  const f2 = makeFloor(2);
  shell(f2, C.marble);
  outer(f2, 'N', [[-4, 4, 'w']]);
  outer(f2, 'W', [[-5.5, -4.2, 'w'], [-4.2, -1.8, 'g'], [-1.8, -0.5, 'w'], [-0.5, 5.5, 'r']]);
  outer(f2, 'E', [[-5.5, -4.2, 'w'], [-4.2, -1.8, 'g'], [-1.8, -0.5, 'w'], [-0.5, 5.5, 'r']]);
  outer(f2, 'S', [[-4, 4, 'r']]);
  onWall(f2, 'N', (put) => {
    put(7.6, 2.4, 0.05, C.walnut2, 0, 0, 0);
    for (let i = 0; i < 5; i++) put(1.0, 1.5, 0.03, C.cream, -3.0 + i * 1.5, 0.75, 0.05);
    put(7.6, 0.03, 0.04, C.glow, 0, 2.62, 0);
  });
  wall(f2, 1.4, T, -3.3, -0.5, WH); wall(f2, 1.4, T, 3.3, -0.5, WH);
  f2.box(5.2, 2.25, 0.05, C.glass, 0, 0, -0.5, 0.24); f2.box(5.2, WH - 2.25, T, C.wall, 0, 2.25, -0.5);
  for (let i = 0; i <= 4; i++) f2.box(0.05, 2.25, 0.09, C.dark, -2.6 + i * 1.3, 0, -0.5);
  // majlis
  f2.box(4.8, 0.025, 2.7, C.rug, 0, 0.04, -3.0);
  f2.part(0, -4.8, 0, () => sofa(f2, 5.7, C.cream, true));
  f2.part(-3.25, -2.75, Math.PI / 2, () => sofa(f2, 3.1, C.cream, true));
  f2.part(3.25, -2.75, -Math.PI / 2, () => sofa(f2, 3.1, C.cream, true));
  f2.cyl(0.52, 0.3, C.walnut, -0.7, 0.05, -3.0); f2.cyl(0.36, 0.22, C.walnut2, 0.65, 0.05, -2.7);
  vase(f2, -0.7, 0.35, -3.0, 1.8);
  pendant(f2, 0, -3.0, 2.0, 0.22);
  // terrace
  for (let i = 0; i < 13; i++) f2.box(8, 0.035, 0.42, i % 2 ? C.deck : C.deck2, 0, 0.04, -0.2 + i * 0.44 + 0.2);
  f2.box(1.0, 0.03, 2.4, C.slab, 3.3, 0.08, 2.0);
  for (const sx of [-3.3, 0.1]) for (const sz of [1.2, 4.4]) f2.box(0.13, 2.35, 0.13, C.walnut, sx, 0.07, sz);
  f2.box(3.6, 0.12, 0.13, C.walnut, -1.6, 2.4, 1.2); f2.box(3.6, 0.12, 0.13, C.walnut, -1.6, 2.4, 4.4);
  for (let i = 0; i < 11; i++) f2.box(0.07, 0.09, 3.5, C.walnut2, -3.3 + i * 0.34, 2.52, 2.8);
  f2.part(-1.6, 4.2, Math.PI, () => sofa(f2, 2.7, C.cream));
  f2.part(-3.15, 2.7, Math.PI / 2, () => sofa(f2, 1.1, C.olive));
  f2.rbox(1.15, 0.3, 0.75, C.walnut, -1.6, 0.07, 2.8, 0.04); f2.cyl(0.14, 0.14, C.glow, -1.6, 0.37, 2.8);
  f2.box(1.7, 0.9, 0.62, C.dark, 2.3, 0.07, 5.0); f2.box(1.76, 0.05, 0.68, C.stone, 2.3, 0.97, 5.0); f2.box(0.7, 0.03, 0.45, C.steel, 2.6, 1.02, 5.0);
  plant(f2, 0.9, 5.0); plant(f2, -3.5, 0.4, 0.9); plant(f2, 3.4, 0.3, 0.9); plant(f2, 3.5, 4.2, 0.7);
  f2.lamp(0, 2.2, -3.0); 

  // ---------- garden, parking and boundary (shown with all floors and with the ground floor) ----------
  const site = makeFloor(0);
  const SITE_Y = -0.3;
  {
    const f = site, G = 0.06;
    f.box(19, G, 22, C.grass, 1.5, 0, -1);
    f.box(5.6, 0.03, 9.4, C.pave, 7.9, G, 5.3);                               // driveway
    f.box(1.6, 0.03, 4.4, C.pave, 0.75, G, 7.9); f.box(4.4, 0.03, 1.4, C.pave, 3.2, G, 9.2);
    for (let i = 0; i < 7; i++) f.box(8.4, 0.04, 0.42, i % 2 ? C.deck : C.deck2, 0, G, -8.6 + i * 0.44);   // back deck
    f.box(6.8, 0.12, 3.5, C.stone, -1.6, G, -10.15); f.box(6.1, 0.05, 2.8, C.pool, -1.6, G + 0.1, -10.15, 0.92);
    for (const x of [3.2, 4.5]) { f.rbox(0.7, 0.24, 1.9, C.cream, x, G + 0.12, -10.0, 0.08); f.rbox(0.7, 0.12, 0.6, C.cream, x, G + 0.36, -10.7, 0.05).rotation.x = -0.5; f.box(0.6, 0.12, 1.7, C.walnut2, x, G, -10.0); }
    f.cyl(0.03, 2.3, C.dark, 3.85, G, -11.1); f.cyl(1.35, 0.05, C.cream, 3.85, G + 2.3, -11.1);
    f.part(-2.2, -7.2, 0, () => sofa(f, 2.6)); f.cyl(0.45, 0.3, C.stone, -2.2, G, -5.95 - 0.0 + 0);
    // carport and cars
    for (const x of [5.3, 10.5]) for (const z of [1.0, 7.2]) f.box(0.14, 2.5, 0.14, C.dark, x, G, z);
    f.box(0.14, 0.14, 6.4, C.dark, 5.3, 2.5, 4.1); f.box(0.14, 0.14, 6.4, C.dark, 10.5, 2.5, 4.1);
    for (let i = 0; i < 14; i++) f.box(5.5, 0.06, 0.14, C.walnut2, 7.9, 2.66, 1.1 + i * 0.47);
    const car = (x, z, col) => f.part(x, z, 0, () => {
      f.rbox(1.9, 0.6, 4.6, col, 0, 0.34, 0, 0.24);
      f.rbox(1.7, 0.56, 2.5, C.screen, 0, 0.88, -0.25, 0.25);
      f.rbox(1.56, 0.05, 1.9, col, 0, 1.42, -0.25, 0.02);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = f.cyl(0.36, 0.26, C.tyre, sx * 0.86, 0, sz * 1.45); w.rotation.z = Math.PI / 2; w.position.y = 0.38; const h = f.cyl(0.2, 0.27, C.steel, sx * 0.86, 0, sz * 1.45); h.rotation.z = Math.PI / 2; h.position.y = 0.38; }
      f.box(0.5, 0.08, 0.04, C.glow, -0.6, 0.62, 2.3); f.box(0.5, 0.08, 0.04, C.glow, 0.6, 0.62, 2.3);
    });
    car(6.75, 4.2, C.pearl); car(9.25, 4.0, C.graphite);
    // boundary wall, fades on the side facing the viewer
    const bw = (side, w, d, x, z) => { f.side = side; f.box(w, 1.25, d, C.wall, x, 0, z); f.box(w + 0.06, 0.06, d + 0.06, C.dark, x, 1.25, z); f.side = ''; };
    bw('N', 19, 0.2, 1.5, -12); bw('W', 0.2, 22, -8, -1); bw('E', 0.2, 22, 11, -1);
    bw('S', 8.1, 0.2, -3.95, 10); bw('S', 4.8, 0.2, 3.8, 10); bw('S', 1.4, 0.2, 10.3, 10);
    f.side = 'S'; f.box(1.3, 1.15, 0.06, C.walnut, 0.75, 0, 10); f.side = '';
    // planting
    const palm = (x, z, h = 4.4) => f.part(x, z, (x * 3 + z) % 3, () => {
      f.cyl(0.15, h, C.trunk, 0, 0, 0);
      for (let i = 0; i < 9; i++) {
        const pv = new THREE.Group(); pv.position.y = h; pv.rotation.y = i * 0.7; f.cur.add(pv);
        const prev = f.cur; f.cur = pv;
        f.box(0.4, 0.03, 2.0, i % 2 ? C.green : C.green2, 0, -0.28, 1.0).rotation.x = 0.5 + (i % 3) * 0.12;
        f.cur = prev;
      }
    });
    const tree = (x, z, s = 1) => { f.cyl(0.12 * s, 1.5 * s, C.trunk, x, 0, z); f.sph(1.1 * s, C.bush, x, 2.3 * s, z); f.sph(0.8 * s, C.bush2, x + 0.6 * s, 2.9 * s, z - 0.3 * s); f.sph(0.75 * s, C.bush2, x - 0.6 * s, 2.7 * s, z + 0.4 * s); };
    palm(-6.6, 8.2); palm(-6.4, -10.6, 5); palm(9.8, -10.6); palm(3.4, 7.2, 3.8);
    tree(-6.3, -3.2); tree(9.6, -5.5, 0.9); tree(-6.2, 3.4, 0.8);
    f.rbox(0.6, 0.9, 13, C.bush, -7.45, G, -0.5, 0.25); f.rbox(0.6, 0.9, 6.5, C.bush, 10.45, G, -7.5, 0.25); f.rbox(7, 0.7, 0.6, C.bush2, -3.8, G, 9.45, 0.25);
    plant(f, -0.45, 6.5, 1.1); plant(f, 1.95, 6.5, 1.1); plant(f, -4.9, -7.0, 1.2); plant(f, 4.9, -7.0, 1.2);
    for (const z of [6.6, 8.2, 9.6]) { f.cyl(0.04, 0.45, C.dark, 1.75, G, z); f.sph(0.08, C.glow, 1.75, G + 0.5, z); }
    for (const x of [-5, -1.6, 1.8]) { f.cyl(0.04, 0.45, C.dark, x, G, -8.25); f.sph(0.08, C.glow, x, G + 0.5, -8.25); }
  }
  site.y = SITE_Y; site.g.position.y = SITE_Y; scene.add(site.g);

  const floors = [f0, f1, f2];
  const STEP = 3.5;
  floors.forEach((f, i) => { f.y = i * STEP; f.g.position.y = f.y; scene.add(f.g); });

  const units = [f0, f1, f2, site];
  function bake(f) {
    f.g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(f.g.matrixWorld).invert(), buckets = new Map(), dead = [];
    const slotGroups = new Set(f.slots.map((sl) => sl.group));
    f.g.traverse((o) => {
      if (!o.isMesh) return;
      for (let q = o.parent; q && q !== f.g; q = q.parent) if (slotGroups.has(q)) return;
      const key = o.material.uuid + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      for (const n of Object.keys(geo.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') geo.deleteAttribute(n);
      if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
      buckets.get(key).geos.push(geo); dead.push(o);
    });
    for (const o of dead) o.parent.remove(o);
    for (const k in f.sides) f.sides[k].meshes = [];
    for (const b of buckets.values()) {
      const m = new THREE.Mesh(mergeGeometries(b.geos, false), b.mat);
      m.castShadow = b.cast; m.receiveShadow = b.recv; f.g.add(m);
      if (b.mat.userData.side) f.sides[b.mat.userData.side].meshes.push(m);
    }
  }
  units.forEach(bake);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.45; ground.receiveShadow = true;
  scene.add(ground);

  // ---------- real textures and furniture models (loaded after first paint) ----------
  const real = { g: null, a: 0, mats: [] };
  const REAL_URL = 'https://d8j0ntlcm91z4.cloudfront.net/user_3MKmUJX4cKt0iOI9EURo8lhouPq/hf_20261217_205939_22a981f2-3e07-4a4a-b496-58b6af1bc711.glb';
  const allMats = () => units.flatMap((f) => f.mats);
  const TL = new THREE.TextureLoader(); TL.setCrossOrigin('anonymous');
  const HF = 'https://wsrv.nl/?url=d8j0ntlcm91z4.cloudfront.net/user_3MKmUJX4cKt0iOI9EURo8lhouPq/';
  const photo = (file, rx, ry, kind, tint) => TL.load(HF + file + '&w=1024&output=webp&q=82', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = kind === 'rug' ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping;
    t.repeat.set(rx, ry); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    for (const m of allMats()) {
      if (m.userData.k !== kind) continue;
      if (kind === 'wood' && !m.userData.tok.pm) continue;
      m.map = t; m.color.set(tint); if (kind === 'wood') m.color.multiplyScalar(m.userData.tok.pm); m.needsUpdate = true;
    }
  });
  photo('hf_20261217_202013_3e69d8d6-2a11-4af1-aa33-fe15609de22d.e6aee191196b305593b3834dd7a1281a0b70bdc06cc138dddfcdc55743f1cb47.png', 2.4, 3.3, 'planks', '#ffffff');
  photo('hf_20261217_202019_4b3a0a37-b4a1-4ced-bd7f-5dc4403fab83.4fe22f8374144adb29b5a6e732e4baa89d0f88a77d7b79249735f55768a93138.png', 2, 2.75, 'marble', '#f3ede3');
  photo('hf_20261217_202014_5aaeedc5-c2e3-486f-b045-39f1aaddc7ed.82df0c4824cacfc7465ad0649523e0ce39d6bf84fe1365279df4878a03ffeae8.png', 1, 1, 'rug', '#ffffff');
  photo('hf_20261217_202015_131db94e-0e72-44a1-ac3c-085fa44e1f9b.b1ed562c927f58129c5c04074617af6d897bb89707eb5ce8ae5543211931746c.png', 1, 1, 'wood', '#ffffff');

  (async () => {
    let GLTFLoader;
    try { ({ GLTFLoader } = await import('./vendor/GLTFLoader.js')); } catch (e) { return; }
    const L = new GLTFLoader();
    L.setCrossOrigin('anonymous');
    L.load(REAL_URL, (gl) => {
      const m = gl.scene, box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const k = 12.5 / Math.max(sz.x, sz.z);
      const holder = new THREE.Group();
      m.position.set(-c.x, -box.min.y, -c.z); holder.add(m); holder.scale.setScalar(k); holder.position.y = -0.22;
      holder.userData.floor = 0;
      m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = 0.6; o.material.userData.o = 1; real.mats.push(o.material); } });
      holder.visible = false; scene.add(holder); real.g = holder; real.h = sz.y * k; setGoal();
    }, undefined, () => {});
    const load = (u) => new Promise((res) => L.load(u, (g) => res(g.scene), undefined, () => res(null)));
    const [chairM, vaseM, plantM] = await Promise.all(['SheenChair', 'GlassVaseFlowers', 'Plant'].map((n) => load('./models/' + n + '.glb')));
    const sofaM = null;
    const inst = (model, f, tok, cast = true) => {
      const c = model.clone(true);
      c.traverse((o) => {
        if (!o.isMesh) return;
        const src = o.material, name = (src.name || '').toLowerCase();
        if (name.includes('label') || name.includes('wings')) { o.visible = false; return; }
        const fabric = name.includes('fabric'), key = src.uuid + (fabric && tok ? tok.c : '');
        if (!f.mcache[key]) {
          const m = src.clone();
          if (fabric && tok) { m.map = null; m.color.set(tok.c); if (m.sheenColor) m.sheenColor.set(tok.c).multiplyScalar(0.6); }
          if (m.aoMap && m.aoMap.channel > 0 && !o.geometry.attributes['uv' + m.aoMap.channel]) m.aoMap = null;
          if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = 0.35; }
          m.envMapIntensity = 0.7;
          m.userData.o = m.opacity; m.userData.side = '';
          f.mcache[key] = m; f.mats.push(m);
        }
        o.material = f.mcache[key];
        o.castShadow = cast && o.material.userData.o >= 1; o.receiveShadow = cast;
      });
      return c;
    };
    for (const f of units) for (const sl of f.slots) {
      const g = sl.group, put = [];
      if (sl.type === 'sofa' && sofaM) {
        const n = Math.max(1, Math.round(sl.w / 2.19)), pw = sl.w / n, sx = pw / 2.19;
        for (let i = 0; i < n; i++) { const c = inst(sofaM, f, sl.tok); c.scale.set(sx, sl.low ? 0.86 : 1, 1); c.position.set(-sl.w / 2 + pw * (i + 0.5) + 0.02 * sx, 0, 0.1); put.push(c); }
      } else if (sl.type === 'arm' && chairM) {
        const c = inst(chairM, f, sl.tok), k = Math.min(1.2, sl.w / 0.9); c.scale.setScalar(k); put.push(c);
      } else if (sl.type === 'chair' && chairM) {
        const c = inst(chairM, f, sl.tok); c.scale.set(0.58, 1.2, 0.78); put.push(c);
      } else if (sl.type === 'vase' && vaseM) {
        const c = inst(vaseM, f, null, false); c.scale.setScalar(sl.s); c.position.set(-0.05 * sl.s, sl.y, 0); put.push(c);
      }
      else if (sl.type === 'plant' && plantM) {
        const c = inst(plantM, f, null, false), k = sl.s * 2.1; c.scale.setScalar(k); c.position.set(0.046 * k, 0, 0.09 * k); put.push(c);
      }
      if (!put.length) continue;
      while (g.children.length) g.remove(g.children[0]);
      for (const c of put) g.add(c);
    }
  })();

  // ---------- state ----------
  let sel = -1, az = 0.75, aspect = 1, dragging = false, moved = 0, lastX = 0, running = false, last = 0;
  const cam = { r: 34, el: 0.4, ty: 4.6 };
  const goal = { r: 34, el: 0.4, ty: 4.6 };
  const tabs = [...root.querySelectorAll('.tabs button')];
  const caps = [...root.querySelectorAll('.cap')];

  function setGoal() {
    if (sel < 0) { goal.r = Math.max(38, 40 / aspect); goal.el = real.g ? 0.5 : 0.42; goal.ty = real.g ? real.h * 0.4 : 3.8; }
    else if (sel === 0) { goal.r = Math.max(33, 40 / aspect); goal.el = 0.82; goal.ty = 0.4; }
    else { goal.r = Math.max(21, 26 / aspect); goal.el = 0.8; goal.ty = 0.9; }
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
    const hit = ray.intersectObjects(units.filter((f) => f.g.visible).map((f) => f.g).concat(real.g && real.g.visible ? [real.g] : []), true).find((h) => h.object.visible);
    if (!hit) { if (sel >= 0) select(-1); return; }
    let o = hit.object;
    while (o && o.userData.floor === undefined) o = o.parent;
    if (o) select(sel === o.userData.floor ? -1 : o.userData.floor);
  });
  el.addEventListener('pointercancel', () => { dragging = false; });

  let fc = 0, acc = 0;
  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 4.2), k2 = reduce ? 1 : 1 - Math.exp(-dt * 9);
    if (!dragging && !reduce) az += dt * (sel < 0 ? 0.15 : 0.06);
    const cx = Math.sin(az), cz = Math.cos(az);
    units.forEach((f, i) => {
      const ty = f === site ? SITE_Y : (sel < 0 ? i * STEP : (i === sel ? 0 : (i < sel ? -8 : 8)));
      const ta = f === site ? (sel <= 0 ? 1 : 0) : (sel < 0 ? (real.g ? 0 : 1) : (i === sel ? 1 : 0));
      f.y += (ty - f.y) * k; f.alpha += (ta - f.alpha) * k;
      f.g.position.y = f.y;
      f.g.visible = f.alpha > 0.02;
      for (const key in f.sides) {
        const s = f.sides[key], n = NORMALS[key];
        s.a += ((n[0] * cx + n[1] * cz > 0.1 ? 0 : 1) - s.a) * k2;
        const vis = s.a > 0.03;
        if (s.vis !== vis) { s.vis = vis; for (const me of s.meshes) me.visible = vis; }
      }
      for (const m of f.mats) {
        const a = f.alpha * (m.userData.side ? f.sides[m.userData.side].a : 1);
        const tr = m.userData.o < 1 || a < 0.985;
        m.opacity = m.userData.o * a;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      }
      for (const l of f.lights) l.intensity = l.userData.p * f.alpha;
    });
    if (real.g) {
      real.a += ((sel < 0 ? 1 : 0) - real.a) * k;
      real.g.visible = real.a > 0.02;
      for (const m of real.mats) { const tr = real.a < 0.985; m.opacity = real.a; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } }
    }
    cam.r += (goal.r - cam.r) * k; cam.el += (goal.el - cam.el) * k; cam.ty += (goal.ty - cam.ty) * k;
    camera.position.set(cx * Math.cos(cam.el) * cam.r, cam.ty + Math.sin(cam.el) * cam.r, cz * Math.cos(cam.el) * cam.r);
    camera.lookAt(0, cam.ty, 0);
    sun.position.set(Math.sin(az + 0.7) * 15, 20, Math.cos(az + 0.7) * 15);
    if (fc % 3 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (fc === 2) root.classList.add('ready');
    fc++; acc += dt;
    if (fc % 45 === 0) {
      if (acc / 45 > 0.03 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); size(); }
      acc = 0;
    }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver((e) => {
    const on = e[0].isIntersecting;
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!on) running = false;
  }, { rootMargin: '100px' }).observe(stage);
  window.__h3d = { select, state: () => ({ sel, running }) };
}
