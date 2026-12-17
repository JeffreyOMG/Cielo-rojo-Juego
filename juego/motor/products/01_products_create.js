// ═══ MOTOR · products · 01/02 ═══ contiene: Products, FONT, SPEC, built, cv, c, t, txt ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

