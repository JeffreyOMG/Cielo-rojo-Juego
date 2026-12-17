// ═══ MOTOR · products · 02/02 ═══ contiene: boxTex, W, bh, top, roundTex, can, H, lx ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  function boxTex(s) {
    const W = 192, H = Math.max(64, Math.round((W * s.h) / s.w));
    return cv(W, H, (g) => {
      g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
      const bh = H * 0.27;
      g.fillStyle = s.band; g.fillRect(0, 0, W, bh);
      txt(g, s.name, W / 2, bh / 2 + 2, W * 0.86, bh * 0.82, '#fff', '#111');
      const top = bh, bot = H * 0.8;
      icon(g, s.icon, W / 2, (top + bot) / 2, Math.min(W * 0.28, ((bot - top) / 2) * 0.85));
      txt(g, s.sub, W / 2, H * 0.9, W * 0.8, H * 0.13, '#111');
      g.strokeStyle = '#111'; g.lineWidth = 12; g.strokeRect(0, 0, W, H);
    });
  }

  // botellas y latas: la etiqueta va en el centro (u=0.5 queda hacia +Z)
  function roundTex(s) {
    const can = s.k === 'can';
    const H = 320, W = Math.round((H * 2 * Math.PI * s.r) / s.h);
    return cv(W, H, (g) => {
      if (can) { g.fillStyle = '#b8bec6'; g.fillRect(0, 0, W, H); }
      else {
        g.fillStyle = s.liquid; g.fillRect(0, 0, W, H);
        g.fillStyle = s.cap; g.fillRect(0, 0, W, H * 0.1);          // tapa (parte alta)
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, H * 0.1, W, H * 0.04);
      }
      const lx = W / 2 - W / 6, lw = W / 3;
      const ly = can ? H * 0.1 : H * 0.4, lh = can ? H * 0.8 : H * 0.46;
      g.fillStyle = s.label; g.fillRect(lx, ly, lw, lh);
      g.fillStyle = s.band; g.fillRect(lx, ly, lw, lh * 0.3);
      txt(g, s.name, W / 2, ly + lh * 0.15 + 1, lw * 0.92, lh * 0.26, '#fff', '#111');
      icon(g, s.icon, W / 2, ly + lh * 0.66, Math.min(lw * 0.3, lh * 0.22));
      g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(lx, ly, lw, lh);
      if (can) { g.fillStyle = '#111'; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 6, W, 6); }
      else { g.fillStyle = '#111'; g.fillRect(0, H - 6, W, 6); }
    });
  }

  function bottleGeo(s) {
    const N = 30, pts = [], sm = (t) => t * t * (3 - 2 * t);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), y = s.h * t;
      let r;
      if (i === 0 || i === N - 1) r = 0;
      else if (t < 0.04) r = s.r * (0.7 + (0.3 * t) / 0.04);
      else if (t < 0.62) r = s.r;
      else if (t < 0.8) r = s.r + (s.neck - s.r) * sm((t - 0.62) / 0.18);
      else r = t > 0.9 ? s.neck * 1.15 : s.neck;
      pts.push([r, y]);
    }
    const g = Toon.lathe(pts, 14);
    g.rotateY(Math.PI);
    return g;
  }

  function canGeo(s) {
    const N = 12, pts = [];
    for (let i = 0; i < N; i++) {
      const y = (s.h * i) / (N - 1);
      pts.push([i === 0 || i === N - 1 ? 0 : (i === 1 || i === N - 2 ? s.r * 0.94 : s.r), y]);
    }
    const g = Toon.lathe(pts, 14);
    g.rotateY(Math.PI);
    return g;
  }

  function build(type) {
    const s = SPEC[type];
    if (!s) throw new Error('Producto desconocido: ' + type);
    const o = { s };
    if (s.k === 'box') {
      o.geo = new THREE.BoxGeometry(s.w, s.h, s.d);
      o.geo.translate(0, s.h / 2, 0);
      const side = Toon.mat(new THREE.Color(s.bg).multiplyScalar(0.85).getHex());
      o.mat = [side, side, Toon.mat(new THREE.Color(s.band).getHex()), side, Toon.mat(0xffffff, boxTex(s)), side];
      o.size = { w: s.w, h: s.h, d: s.d };
    } else {
      o.geo = s.k === 'can' ? canGeo(s) : bottleGeo(s);
      o.mat = Toon.mat(0xffffff, roundTex(s));
      o.size = { w: s.r * 2, h: s.h, d: s.r * 2 };
    }
    return o;
  }
  const get = (type) => built[type] || (built[type] = build(type));

  // ---------- API ----------
  const size = (type) => get(type).size;

  function create(type, opts) {
    const o = get(type);
    const m = new THREE.Mesh(o.geo, o.mat);
    if (opts && opts.outline) Toon.outline(m, 0.012);
    return m;
  }

  // Producto agarrable: origen en el centro, con contorno
  function item(type, label) {
    const o = get(type);
    const g = new THREE.Group();
    const m = create(type, { outline: true });
    m.position.y = -o.size.h / 2;
    g.add(m);
    g.userData = { name: label || type, half: o.size.h / 2 };
    return g;
  }

  // Carrito de supermercado (origen en el piso, centro; el manubrio mira a -Z)
  function cart(fill) {
    const g = new THREE.Group();
    const silver = 0xc9ced6, red = 0xe05a5a;
    const put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    const grid = cv(64, 64, (c) => {
      c.clearRect(0, 0, 64, 64); c.strokeStyle = '#6f7782'; c.lineWidth = 6;
      for (let i = 0; i <= 64; i += 16) {
        c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.stroke();
        c.beginPath(); c.moveTo(0, i); c.lineTo(64, i); c.stroke();
      }
    });
    grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(3, 2);
    const wire = new THREE.MeshToonMaterial({ color: 0xffffff, map: grid, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, gradientMap: Toon.grad });
    put(Toon.box(0.5, 0.03, 0.8, silver, 0.012), 0, 0.42, 0.05);
    [-1, 1].forEach((s) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), wire);
      side.rotation.y = Math.PI / 2; put(side, s * 0.27, 0.62, 0.05);
      const end = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.4), wire);
      put(end, 0, 0.62, 0.05 + s * 0.4);
    });
    [[-0.27, 0.05 - 0.4], [0.27, 0.05 - 0.4], [-0.27, 0.45], [0.27, 0.45]].forEach(([x, z]) => put(Toon.box(0.03, 0.03, 0.03, red, 0.008), x, 0.82, z));
    put(Toon.box(0.56, 0.03, 0.03, red, 0.01), 0, 0.82, -0.35);
    put(Toon.box(0.56, 0.03, 0.03, red, 0.01), 0, 0.82, 0.45);
    [-0.27, 0.27].forEach((x) => { put(Toon.box(0.03, 0.03, 0.8, red, 0.01), x, 0.82, 0.05); });
    put(Toon.box(0.58, 0.045, 0.045, red, 0.012), 0, 0.9, -0.5);            // manubrio
    [-0.26, 0.26].forEach((x) => put(Toon.box(0.035, 0.5, 0.035, silver, 0.01), x, 0.65, -0.46));
    put(Toon.box(0.46, 0.03, 0.9, silver, 0.01), 0, 0.14, 0.0);
    [-0.2, 0.2].forEach((x) => [-0.4, 0.4].forEach((z) => {
      const w = Toon.make(new THREE.SphereGeometry(0.06, 8, 6), 0x2a2a2a, 0.012);
      put(w, x, 0.065, z);
      put(Toon.box(0.025, 0.1, 0.025, silver, 0.008), x, 0.17, z * 0.85);
    }));
    if (fill) {
      const pool = ['yerba', 'leche', 'fideos', 'cereal', 'aceite', 'arroz'];
      for (let i = 0; i < 4; i++) {
        const p = create(pool[(i * 3 + fill) % pool.length]);
        put(p, -0.15 + (i % 2) * 0.3, 0.435, -0.15 + Math.floor(i / 2) * 0.3).rotation.y = (i - 1.5) * 0.4;
      }
    }
    return g;
  }

  const TYPES = Object.keys(SPEC);
  const parts = (type) => { const o = get(type); return { geo: o.geo, mat: o.mat }; };
  return { create, item, size, cart, parts, TYPES, SPEC };
})();
