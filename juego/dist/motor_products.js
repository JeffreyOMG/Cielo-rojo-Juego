// products.js — productos con textura (etiquetas dibujadas en canvas) y carrito de compras.
// Products.create(tipo, {outline}) -> malla con el origen en la base, etiqueta hacia +Z.
// Products.item(tipo)              -> grupo centrado y agarrable (userData.name / half).
const Products = (() => {
  const FONT = '"Lilita One", Impact, "Arial Black", sans-serif';

  // k: 'box' (caja/carton) | 'bottle' (botella) | 'can' (lata)
  const SPEC = {
    yerba:      { k: 'box', w: 0.24, h: 0.32, d: 0.12, bg: '#f2c230', band: '#1f8f4e', name: 'YERBA', sub: 'MATE 1KG', icon: 'leaf' },
    fideos:     { k: 'box', w: 0.17, h: 0.28, d: 0.05, bg: '#e05a5a', band: '#f2c230', name: 'FIDEOS', sub: '500 G', icon: 'spiral', bandInk: '#e05a5a' },
    arroz:      { k: 'box', w: 0.20, h: 0.28, d: 0.07, bg: '#ffffff', band: '#2f6fd6', name: 'ARROZ', sub: '1 KG', icon: 'wheat' },
    cereal:     { k: 'box', w: 0.22, h: 0.32, d: 0.08, bg: '#f28c28', band: '#e05a5a', name: 'CEREAL', sub: 'CRUJIENTE', icon: 'sun' },
    galletitas: { k: 'box', w: 0.20, h: 0.20, d: 0.07, bg: '#9b5de5', band: '#f2c230', name: 'GALLETAS', sub: 'DULCES', icon: 'star', bandInk: '#7a3fc4' },
    leche:      { k: 'box', w: 0.15, h: 0.30, d: 0.10, bg: '#ffffff', band: '#2f6fd6', name: 'LECHE', sub: '1 LITRO', icon: 'drop' },
    jugo:       { k: 'box', w: 0.15, h: 0.28, d: 0.10, bg: '#f28c28', band: '#4cc15c', name: 'JUGO', sub: 'NARANJA', icon: 'sun' },
    yogur:      { k: 'box', w: 0.12, h: 0.14, d: 0.10, bg: '#ffd1e6', band: '#e0559a', name: 'YOGUR', sub: 'FRUTILLA', icon: 'bubbles' },
    queso:      { k: 'box', w: 0.16, h: 0.08, d: 0.14, bg: '#ffd84d', band: '#f28c28', name: 'QUESO', sub: 'CREMOSO', icon: 'star' },
    manteca:    { k: 'box', w: 0.13, h: 0.06, d: 0.07, bg: '#fff3a8', band: '#2f6fd6', name: 'MANTECA', sub: '200 G', icon: 'drop' },
    papel:      { k: 'box', w: 0.30, h: 0.17, d: 0.20, bg: '#ffffff', band: '#39c5bb', name: 'PAPEL', sub: '12 ROLLOS', icon: 'bubbles' },
    jabon:      { k: 'box', w: 0.14, h: 0.09, d: 0.06, bg: '#9be0ff', band: '#2f6fd6', name: 'JABÓN', sub: 'x3', icon: 'bubbles' },
    aceite:     { k: 'bottle', r: 0.05, h: 0.30, neck: 0.022, liquid: '#f6d23a', label: '#ffffff', band: '#1f8f4e', cap: '#1f8f4e', name: 'ACEITE', icon: 'sun' },
    gaseosa:    { k: 'bottle', r: 0.055, h: 0.42, neck: 0.024, liquid: '#7a2a14', label: '#e05a5a', band: '#b82c2c', cap: '#e05a5a', name: 'COLA', icon: 'bubbles', light: true },
    agua:       { k: 'bottle', r: 0.065, h: 0.45, neck: 0.027, liquid: '#d7efff', label: '#2f6fd6', band: '#1d4fa3', cap: '#2f6fd6', name: 'AGUA', icon: 'drop', light: true },
    detergente: { k: 'bottle', r: 0.06, h: 0.28, neck: 0.025, liquid: '#4cc15c', label: '#ffffff', band: '#2e9a3d', cap: '#f2c230', name: 'DETERG.', icon: 'bubbles' },
    lavandina:  { k: 'bottle', r: 0.065, h: 0.30, neck: 0.03, liquid: '#ffffff', label: '#2f6fd6', band: '#1d4fa3', cap: '#2f6fd6', name: 'LAVANDINA', icon: 'drop', labelInk: '#fff' },
    lata:       { k: 'can', r: 0.045, h: 0.11, label: '#e05a5a', band: '#b82c2c', name: 'TOMATE', icon: 'tomato', labelInk: '#fff' },
    atun:       { k: 'can', r: 0.045, h: 0.08, label: '#2f6fd6', band: '#1d4fa3', name: 'ATÚN', icon: 'fish', labelInk: '#fff' },
    pan:        { k: 'box', w: 0.24, h: 0.13, d: 0.09, bg: '#f0d9a0', band: '#b5651d', name: 'PAN', sub: 'DE MOLDE', icon: 'wheat', bandInk: '#fff' },
    choclo:     { k: 'can', r: 0.045, h: 0.11, label: '#f2c230', band: '#d9a400', name: 'CHOCLO', icon: 'corn', labelInk: '#111' },
  };

  const built = {};

  // ---------- dibujo en canvas ----------
  const cv = (w, h, fn) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  };

  function txt(g, s, x, y, maxW, size, fill, stroke) {
    g.font = size + 'px ' + FONT;
    const w = g.measureText(s).width;
    if (w > maxW) { size *= maxW / w; g.font = size + 'px ' + FONT; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (stroke) { g.lineWidth = size * 0.22; g.strokeStyle = stroke; g.strokeText(s, x, y); }
    g.fillStyle = fill; g.fillText(s, x, y);
  }

  function icon(g, k, x, y, r) {
    g.lineWidth = Math.max(2, r * 0.13); g.strokeStyle = '#111'; g.lineJoin = 'round';
    const fs = (c) => { g.fillStyle = c; g.fill(); g.stroke(); };
    g.beginPath();
    if (k === 'leaf') {
      g.ellipse(x, y, r * 0.55, r, 0.6, 0, Math.PI * 2); fs('#3fae4a');
      g.beginPath(); g.moveTo(x - r * 0.55, y + r * 0.8); g.lineTo(x + r * 0.55, y - r * 0.8); g.stroke();
    } else if (k === 'drop') {
      g.moveTo(x, y - r);
      g.bezierCurveTo(x + r * 1.1, y + r * 0.1, x + r * 0.8, y + r, x, y + r);
      g.bezierCurveTo(x - r * 0.8, y + r, x - r * 1.1, y + r * 0.1, x, y - r);
      fs('#5aa9ff');
    } else if (k === 'spiral') {
      g.arc(x, y, r, 0, Math.PI * 2); fs('#ffd84d');
      for (let i = 1; i <= 2; i++) { g.beginPath(); g.arc(x, y, r * (1 - i * 0.32), 0, Math.PI * 2); g.stroke(); }
    } else if (k === 'wheat') {
      g.moveTo(x, y + r); g.lineTo(x, y - r * 0.2); g.stroke();
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        g.beginPath(); g.ellipse(x + s * r * 0.3, y - r * 0.2 - i * r * 0.32, r * 0.2, r * 0.32, s * 0.6, 0, Math.PI * 2); fs('#e8b84a');
      }
    } else if (k === 'sun') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke();
      }
      g.beginPath(); g.arc(x, y, r * 0.6, 0, Math.PI * 2); fs('#ffd23f');
    } else if (k === 'star') {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r;
        g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath(); fs('#ffd23f');
    } else if (k === 'bubbles') {
      [[-0.45, 0.25, 0.42], [0.35, -0.2, 0.5], [0.0, 0.55, 0.28]].forEach(([dx, dy, rr]) => {
        g.beginPath(); g.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); fs('#d8f3ff');
      });
    } else if (k === 'tomato') {
      g.arc(x, y + r * 0.1, r * 0.85, 0, Math.PI * 2); fs('#ff5a4a');
      g.beginPath(); g.ellipse(x, y - r * 0.7, r * 0.35, r * 0.18, 0, 0, Math.PI * 2); fs('#3fae4a');
    } else if (k === 'fish') {
      g.ellipse(x - r * 0.1, y, r * 0.8, r * 0.45, 0, 0, Math.PI * 2); fs('#a9c8ff');
      g.beginPath(); g.moveTo(x + r * 0.6, y); g.lineTo(x + r, y - r * 0.5); g.lineTo(x + r, y + r * 0.5); g.closePath(); fs('#a9c8ff');
    } else if (k === 'corn') {
      g.ellipse(x, y, r * 0.45, r, 0, 0, Math.PI * 2); fs('#ffe066');
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * r * 0.17, y - r * 0.8); g.lineTo(x + i * r * 0.17, y + r * 0.8); g.stroke(); }
    }
  }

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
