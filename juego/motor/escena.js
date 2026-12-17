// escena.js — fondos de los menús de REFUGIO YA: el refugio bajo la tormenta (luna roja, torre de vigilancia con foco,
// muro con portón, bosque, cartel oxidado, auto abandonado, calle mojada) dibujado en SVG + lluvia en canvas. Sin imágenes.
//   REFUGIO_SCENE.mount(elemento)  -> crea 3 variantes apiladas: 'home' (menú), 'settings' (ajustes) y 'title' (pantalla de inicio)
//   El CSS (refugio-oscuro.css) decide cuál se ve según  .menu[data-scene="..."].
(() => {
  'use strict';
  const W = 1600, H = 900;
  const mkRnd = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n1 = (v) => Math.round(v * 10) / 10;
  let U = 0;
  const clipG = (poly, inner) => { const id = 'cp' + (++U); return '<clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>'; };

  // ---------- paletas ----------
  const PAL = {
    home:     { top: '#07030a', mid: '#2e0a12', bot: '#7a1a1e', cloud: '0.66 0.08 0.09', glow: '#d2342c', moon: ['#ffb39a', '#e1604f', '#8f2230'], far: '#3a0d14', mid2: '#1b080c', near: '#080305', ground: ['#33232a', '#1a1115', '#07040a'], sheen: .04, haze: '#8a2229' },
    settings: { top: '#05030a', mid: '#240812', bot: '#5a1117', cloud: '0.70 0.07 0.09', glow: '#d8352c', moon: ['#ffc2aa', '#ea6a58', '#9a2434'], far: '#2c0a12', mid2: '#14060a', near: '#060204', ground: ['#2f2128', '#160e12', '#050208'], sheen: .04, haze: '#6e181f' },
    title:    { top: '#04060b', mid: '#0b0f16', bot: '#1c1e27', cloud: '0.20 0.23 0.30', glow: '#c32b2b', moon: ['#ff9a86', '#d4503f', '#7d2230'], far: '#10131a', mid2: '#0a0c12', near: '#040508', ground: ['#262c39', '#10131b', '#040509'], sheen: .05, haze: '#2d3340' },
  };

  // ---------- piezas ----------
  function defs(p, c) {
    return `<defs>
<linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.top}"/><stop offset=".55" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.bot}"/></linearGradient>
<radialGradient id="${p}moonG" cx=".38" cy=".34" r=".78"><stop offset="0" stop-color="${c.moon[0]}"/><stop offset=".55" stop-color="${c.moon[1]}"/><stop offset="1" stop-color="${c.moon[2]}"/></radialGradient>
<radialGradient id="${p}halo"><stop offset="0" stop-color="${c.glow}" stop-opacity=".62"/><stop offset=".35" stop-color="${c.glow}" stop-opacity=".22"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}amber"><stop offset="0" stop-color="#fff0c8" stop-opacity=".95"/><stop offset=".18" stop-color="#ffc474" stop-opacity=".6"/><stop offset=".5" stop-color="#ff9a3c" stop-opacity=".18"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}redg"><stop offset="0" stop-color="#ff5a44" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a44" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd08a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd08a" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1514"/><stop offset=".5" stop-color="#2b2422"/><stop offset="1" stop-color="#171212"/></linearGradient>
<linearGradient id="${p}road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ground[0]}"/><stop offset=".45" stop-color="${c.ground[1]}"/><stop offset="1" stop-color="${c.ground[2]}"/></linearGradient>
<linearGradient id="${p}mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.haze}" stop-opacity="0"/><stop offset=".62" stop-color="${c.haze}" stop-opacity=".5"/><stop offset="1" stop-color="${c.haze}" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a44" stop-opacity=".34"/><stop offset=".5" stop-color="#ff5a44" stop-opacity=".08"/><stop offset="1" stop-color="#ff5a44" stop-opacity="0"/></linearGradient>
<pattern id="${p}blocks" width="96" height="22" patternUnits="userSpaceOnUse"><path d="M0 .5H96M0 11.5H96M0 .5V11M48 11.5V22" stroke="#000" stroke-opacity=".55" stroke-width="1.4" fill="none"/></pattern>
<linearGradient id="${p}rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff7a62" stop-opacity="0"/><stop offset=".6" stop-color="#ff7a62" stop-opacity=".55"/><stop offset="1" stop-color="#ffb08a" stop-opacity=".8"/></linearGradient>
<pattern id="${p}link" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H13M0 0V13" stroke="#9aa0ac" stroke-opacity=".34" stroke-width="1.1" fill="none"/></pattern>
<filter id="${p}cloudR" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0032 .0085" numOctaves="5" seed="6"/><feColorMatrix type="matrix" values="0 0 0 0 ${c.cloud.split(' ')[0]}  0 0 0 0 ${c.cloud.split(' ')[1]}  0 0 0 0 ${c.cloud.split(' ')[2]}  2.1 0 0 0 -.78"/></filter>
<filter id="${p}cloudK" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0045 .011" numOctaves="5" seed="19"/><feColorMatrix type="matrix" values="0 0 0 0 .01  0 0 0 0 0  0 0 0 0 .01  2.4 0 0 0 -.95"/></filter>
<filter id="${p}tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85 .35" numOctaves="3" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -.45"/></filter>
<filter id="${p}rust" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .09" numOctaves="4" seed="12"/><feColorMatrix type="matrix" values="0 0 0 0 .42  0 0 0 0 .14  0 0 0 0 .07  3.4 0 0 0 -1.75"/></filter>
<filter id="${p}crater" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="4" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 .3  0 0 0 0 .04  0 0 0 0 .08  0 0 0 1.9 -.7" result="n"/><feComposite in="n" in2="SourceAlpha" operator="in"/></filter>
<filter id="${p}rough" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="5" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.4"/></filter>
<filter id="${p}b2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="${p}b5"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="${p}b12"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="${p}b28" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="28"/></filter>
</defs>`;
  }

  function branch(rnd, x, y, a, len, w, d, out) {
    if (d <= 0 || len < 7) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    const cx = (x + x2) / 2 + (rnd() - 0.5) * len * 0.32, cy = (y + y2) / 2 + (rnd() - 0.5) * len * 0.32;
    out.push('<path d="M' + (x | 0) + ' ' + (y | 0) + 'Q' + (cx | 0) + ' ' + (cy | 0) + ' ' + (x2 | 0) + ' ' + (y2 | 0) + '" stroke-width="' + w.toFixed(1) + '"/>');
    const n = d > 3 ? 2 : (rnd() < 0.6 ? 2 : 1);
    for (let i = 0; i < n; i++) branch(rnd, x2, y2, a + (rnd() - 0.5) * 1.15, len * (0.62 + rnd() * 0.2), w * 0.68, d - 1, out);
    if (rnd() < 0.55) branch(rnd, x + (x2 - x) * 0.55, y + (y2 - y) * 0.55, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), len * 0.5, w * 0.55, d - 2, out);
  }
  // árbol pelado: tronco + ramas (se dibuja en negro casi puro)
  function bareTree(rnd, x, base, top, lean, trunkW, spread, fill) {
    const out = [];
    const tx = x + lean;
    out.push('<path d="M' + (x - trunkW * 0.7) + ' ' + base + 'Q' + (x + lean * 0.2) + ' ' + ((base + top) / 2) + ' ' + (tx - trunkW * 0.25) + ' ' + top + 'L' + (tx + trunkW * 0.25) + ' ' + top + 'Q' + (x + lean * 0.2 + trunkW) + ' ' + ((base + top) / 2) + ' ' + (x + trunkW * 0.7) + ' ' + base + 'Z" fill="' + fill + '" stroke="none"/>');
    const nb = 6 + (rnd() * 3 | 0);
    for (let i = 0; i < nb; i++) {
      const t = 0.25 + (i / nb) * 0.75, by = base + (top - base) * t, bx = x + lean * t, side = i % 2 ? 1 : -1;
      branch(rnd, bx, by, (side > 0 ? -0.35 : -Math.PI + 0.35) + (rnd() - 0.5) * 0.7, spread * (0.5 + rnd() * 0.5) * (1.1 - t * 0.5), trunkW * (0.38 - t * 0.12) + 2, 5, out);
    }
    branch(rnd, tx, top, -Math.PI / 2 + (rnd() - 0.5) * 0.5, spread * 0.5, trunkW * 0.22 + 1.5, 5, out);
    return '<g fill="none" stroke="' + fill + '" stroke-linecap="round" stroke-linejoin="round">' + out.join('') + '</g>';
  }
  function pine(x, base, h, w, fill) {
    const T = 10, r = [], l = [];
    for (let t = 1; t <= T; t++) {
      const yy = base - h + h * t / T, xr = (w / 2) * (t / T);
      r.push((x + xr * 0.74 | 0) + ',' + (yy - h / T * 0.38 | 0), (x + xr | 0) + ',' + (yy | 0));
      l.unshift((x - xr | 0) + ',' + (yy | 0), (x - xr * 0.74 | 0) + ',' + (yy - h / T * 0.38 | 0));
    }
    return '<polygon fill="' + fill + '" points="' + x + ',' + (base - h) + ' ' + r.join(' ') + ' ' + l.join(' ') + '"/>';
  }
  function pineRow(rnd, x0, x1, base, hMin, hMax, wMin, wMax, fill, step) {
    let s = '';
    for (let x = x0; x < x1; x += step * (0.6 + rnd() * 0.8)) s += pine(x | 0, base + (rnd() * 10 | 0), hMin + rnd() * (hMax - hMin), wMin + rnd() * (wMax - wMin), fill);
    return s;
  }
  function sky(p, c, moon) {
    return `<rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
<ellipse cx="${moon.x}" cy="${moon.y + 60}" rx="760" ry="330" fill="url(#${p}halo)" opacity=".85"/>
<rect width="${W}" height="520" filter="url(#${p}cloudR)" opacity=".92"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r * 6.5}" fill="url(#${p}halo)"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r}" fill="url(#${p}moonG)"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r}" filter="url(#${p}crater)" opacity=".55"/>
<rect width="${W}" height="520" filter="url(#${p}cloudK)" opacity=".78"/>`;
  }
  // torre de vigilancia: devuelve [base, fx]; el foco apunta hacia la derecha-arriba
  function tower(p, o) {
    const { cx, ty, cw, ch, baseY, bw } = o, fill = '#060405', py = ty + 14 + ch + 8;
    const L = (x1, y1, x2, y2, w) => '<line x1="' + (x1 | 0) + '" y1="' + (y1 | 0) + '" x2="' + (x2 | 0) + '" y2="' + (y2 | 0) + '" stroke-width="' + w + '"/>';
    const xAt = (side, y) => { const t = (y - py) / (baseY - py), top = cx + side * cw / 2, bot = cx + side * bw / 2; return top + (bot - top) * t; };
    let legs = L(cx - cw / 2, py, cx - bw / 2, baseY, 4.5) + L(cx + cw / 2, py, cx + bw / 2, baseY, 4.5) + L(cx - cw / 2 + 16, py, cx - bw / 2 + 22, baseY, 2.5) + L(cx + cw / 2 - 16, py, cx + bw / 2 - 22, baseY, 2.5);
    const n = Math.max(4, ((baseY - py) / 38) | 0);
    for (let i = 0; i < n; i++) {
      const y1 = py + (baseY - py) * i / n, y2 = py + (baseY - py) * (i + 1) / n;
      legs += L(xAt(-1, y1), y1, xAt(1, y2), y2, 1.8) + L(xAt(1, y1), y1, xAt(-1, y2), y2, 1.8) + L(xAt(-1, y2), y2, xAt(1, y2), y2, 2.2);
    }
    const lx = cx + cw / 2 + 14, ly = ty + 14 + ch * 0.55;
    const base = `<g stroke="${fill}" stroke-linecap="square" fill="none">${legs}</g>
<g fill="${fill}"><polygon points="${cx - cw / 2 - 16},${ty + 16} ${cx - cw / 2 + 8},${ty - 6} ${cx},${ty - 30} ${cx + cw / 2 - 8},${ty - 6} ${cx + cw / 2 + 16},${ty + 16}"/>
<rect x="${cx - cw / 2}" y="${ty + 14}" width="${cw}" height="${ch}"/><rect x="${cx - cw / 2 - 16}" y="${py - 8}" width="${cw + 32}" height="9"/>
<rect x="${cx + 4}" y="${ty - 62}" width="2.4" height="34"/></g>
<g stroke="${fill}" stroke-width="2" fill="none"><path d="M${cx - cw / 2 - 16} ${py - 22}H${cx + cw / 2 + 16}M${cx - cw / 2 - 14} ${py - 22}V${py - 8}M${cx + cw / 2 + 14} ${py - 22}V${py - 8}M${cx - cw / 4} ${py - 22}V${py - 8}M${cx + cw / 4} ${py - 22}V${py - 8}"/></g>
<rect x="${cx - cw / 2 + 12}" y="${ty + 26}" width="${cw - 24}" height="${ch * 0.42}" fill="#3a2410"/>
<rect x="${cx - cw / 2 + 12}" y="${ty + 26}" width="${cw - 24}" height="${ch * 0.42}" fill="#ffc77a" opacity=".38"/>
<g fill="${fill}"><rect x="${cx - cw / 2 + 12 + (cw - 24) * 0.33}" y="${ty + 26}" width="3" height="${ch * 0.42}"/><rect x="${cx - cw / 2 + 12 + (cw - 24) * 0.66}" y="${ty + 26}" width="3" height="${ch * 0.42}"/></g>
<rect x="${lx - 9}" y="${ly - 7}" width="16" height="14" rx="3" fill="#15110e"/>`;
    const a = -0.17, sp = 0.15, Ld = 1200, bx = (an) => (lx + Math.cos(an) * Ld) | 0, by = (an) => (ly + Math.sin(an) * Ld) | 0;
    const fx = `<g class="beam"><polygon points="${lx},${ly} ${bx(a - sp)},${by(a - sp)} ${bx(a + sp)},${by(a + sp)}" fill="url(#${p}beamG${o.id})" filter="url(#${p}b5)"/></g>
<circle cx="${lx}" cy="${ly}" r="62" fill="url(#${p}amber)"/><circle cx="${lx}" cy="${ly}" r="9" fill="#fff6dc"/>
<circle cx="${cx - cw / 2 + 12 + (cw - 24) / 2}" cy="${ty + 38}" r="${cw * 0.55}" fill="url(#${p}amber)" opacity=".28"/>`;
    const grad = `<linearGradient id="${p}beamG${o.id}" gradientUnits="userSpaceOnUse" x1="${lx}" y1="${ly}" x2="${bx(a)}" y2="${by(a)}"><stop offset="0" stop-color="#fff4d6" stop-opacity=".95"/><stop offset=".15" stop-color="#ffe2a8" stop-opacity=".5"/><stop offset=".6" stop-color="#ffd9a0" stop-opacity=".14"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></linearGradient>`;
    return [base, fx, grad];
  }
  // alambre de púas (espiral) a lo largo de una línea
  function barbed(x1, y1, x2, y2, up) {
    const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, (len / 4) | 0), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    let d = '', d2 = '';
    for (let i = 0; i <= n; i++) {
      const t = i * 4, ph = i * 1.25, ox = Math.cos(ph) * 6, oy = Math.sin(ph) * 6 - up;
      const x = x1 + ux * t + ox * -uy * 0 + ox, y = y1 + uy * t + oy;
      d += (i ? 'L' : 'M') + n1(x) + ' ' + n1(y);
      if (i % 5 === 0) d2 += 'M' + n1(x - 4) + ' ' + n1(y - 4) + 'L' + n1(x + 4) + ' ' + n1(y + 4) + 'M' + n1(x - 4) + ' ' + n1(y + 4) + 'L' + n1(x + 4) + ' ' + n1(y - 4);
    }
    return '<path d="' + d + '" stroke="#050304" stroke-width="2.2" fill="none"/><path d="' + d2 + '" stroke="#050304" stroke-width="1.4" fill="none"/><path d="' + d + '" stroke="#9a8d90" stroke-opacity=".22" stroke-width=".8" fill="none" transform="translate(0 -1)"/>';
  }
  // muro de hormigón en perspectiva con portón. o: {TL,TR,BR,BL, gate:{x1,x2}}
  function wall(p, rnd, o) {
    const topY = (x) => o.TL[1] + (o.TR[1] - o.TL[1]) * (x - o.TL[0]) / (o.TR[0] - o.TL[0]);
    const botY = (x) => o.BL[1] + (o.BR[1] - o.BL[1]) * (x - o.BL[0]) / (o.BR[0] - o.BL[0]);
    const pts = [o.TL, o.TR, o.BR, o.BL].map((q) => q.join(',')).join(' ');
    let s = '<polygon points="' + pts + '" fill="url(#' + p + 'wall)"/>' + clipG(pts, '<rect x="' + o.TL[0] + '" y="' + (o.TR[1] - 20) + '" width="' + (o.TR[0] - o.TL[0]) + '" height="420" filter="url(#' + p + 'tex)" opacity=".6"/><rect x="' + o.TL[0] + '" y="' + (o.TR[1] - 20) + '" width="' + (o.TR[0] - o.TL[0]) + '" height="420" fill="url(#' + p + 'blocks)" opacity=".5"/>');
    // juntas verticales y manchas de humedad
    for (let x = o.TL[0] + 70; x < o.TR[0]; x += 85 + rnd() * 20) s += '<line x1="' + (x | 0) + '" y1="' + topY(x) + '" x2="' + (x | 0) + '" y2="' + botY(x) + '" stroke="#000" stroke-opacity=".38" stroke-width="2"/>';
    for (let i = 0; i < 9; i++) { const x = o.TL[0] + rnd() * (o.TR[0] - o.TL[0]); s += '<rect x="' + (x | 0) + '" y="' + topY(x) + '" width="' + (10 + rnd() * 26 | 0) + '" height="' + (60 + rnd() * 120 | 0) + '" fill="#000" opacity=".22" filter="url(#' + p + 'b5)"/>'; }
    // cornisa y alambre de púas
    s += '<polygon points="' + o.TL[0] + ',' + (o.TL[1] - 7) + ' ' + o.TR[0] + ',' + (o.TR[1] - 7) + ' ' + o.TR[0] + ',' + o.TR[1] + ' ' + o.TL[0] + ',' + o.TL[1] + '" fill="#0c0909"/>';
    for (let x = o.TL[0] + 20; x < o.TR[0]; x += 52) s += '<path d="M' + x + ' ' + (topY(x) - 6) + 'L' + (x + 12) + ' ' + (topY(x) - 36) + 'M' + (x + 12) + ' ' + (topY(x) - 36) + 'L' + (x + 4) + ' ' + (topY(x) - 36) + '" stroke="#050304" stroke-width="3" fill="none"/>';
    s += barbed(o.TL[0], topY(o.TL[0]) - 22, o.TR[0], topY(o.TR[0]) - 22, 0) + barbed(o.TL[0], topY(o.TL[0]) - 34, o.TR[0], topY(o.TR[0]) - 34, 0);
    const g = o.gate, gx1 = g.x1, gx2 = g.x2, gt = (x) => topY(x) + 30, gb = (x) => botY(x) - 4;
    // pilares
    const pil = (x, w) => '<polygon points="' + x + ',' + (topY(x) - 26) + ' ' + (x + w) + ',' + (topY(x + w) - 26) + ' ' + (x + w) + ',' + botY(x + w) + ' ' + x + ',' + botY(x) + '" fill="#1e1816"/><polygon points="' + x + ',' + (topY(x) - 26) + ' ' + (x + w) + ',' + (topY(x + w) - 26) + ' ' + (x + w) + ',' + botY(x + w) + ' ' + x + ',' + botY(x) + '" fill="#000" opacity=".2"/><rect x="' + (x - 6) + '" y="' + (topY(x) - 34) + '" width="' + (w + 12) + '" height="10" fill="#0d0a0a"/>';
    s += pil(gx1 - 52, 52) + pil(gx2, 52);
    // hoja del portón con barrotes
    const doorPts = gx1 + ',' + gt(gx1) + ' ' + gx2 + ',' + gt(gx2) + ' ' + gx2 + ',' + gb(gx2) + ' ' + gx1 + ',' + gb(gx1);
    s += '<polygon points="' + doorPts + '" fill="#0d0908"/><polygon points="' + doorPts + '" fill="#ffb15a" opacity=".1"/>';
    for (let x = gx1 + 8; x < gx2; x += 11) s += '<line x1="' + x + '" y1="' + (gt(x) + 6) + '" x2="' + x + '" y2="' + gb(x) + '" stroke="#000" stroke-opacity=".6" stroke-width="3"/><line x1="' + (x + 3) + '" y1="' + (gt(x) + 6) + '" x2="' + (x + 3) + '" y2="' + gb(x) + '" stroke="#7a5a3a" stroke-opacity=".18" stroke-width="1"/>';
    const mid = (gx1 + gx2) / 2;
    s += '<line x1="' + mid + '" y1="' + gt(mid) + '" x2="' + mid + '" y2="' + gb(mid) + '" stroke="#000" stroke-width="5"/>';
    for (const f of [0.32, 0.66]) s += '<line x1="' + gx1 + '" y1="' + (gt(gx1) + (gb(gx1) - gt(gx1)) * f | 0) + '" x2="' + gx2 + '" y2="' + (gt(gx2) + (gb(gx2) - gt(gx2)) * f | 0) + '" stroke="#050303" stroke-width="5"/>';
    s += clipG(doorPts, '<rect x="' + gx1 + '" y="' + (topY(gx1) - 10) + '" width="' + (gx2 - gx1) + '" height="300" filter="url(#' + p + 'rust)" opacity=".18"/>');
    return { svg: s, topY, botY, lamps: [[gx1 - 26, topY(gx1) - 32], [gx2 + 26, topY(gx2) - 32], [(gx1 + gx2) / 2, gt(mid) - 8]] };
  }
  function lampFx(p, lamps, big) {
    return lamps.map(([x, y]) => '<polygon points="' + (x - 6) + ',' + y + ' ' + (x + 6) + ',' + y + ' ' + (x + (big || 70)) + ',' + (y + 210) + ' ' + (x - (big || 70)) + ',' + (y + 210) + '" fill="url(#' + p + 'cone)" opacity=".55"/><circle cx="' + x + '" cy="' + y + '" r="' + (big ? 54 : 44) + '" fill="url(#' + p + 'amber)"/><circle cx="' + x + '" cy="' + y + '" r="4.5" fill="#fff4d8"/>').join('');
  }
  function sign(p, o) {   // cartel "REFUGIO →" oxidado, en perspectiva
    const { TL, TR, BR, BL } = o, pts = [TL, TR, BR, BL].map((q) => q.join(',')).join(' ');
    const cx = (TL[0] + TR[0] + BR[0] + BL[0]) / 4, cy = (TL[1] + TR[1] + BR[1] + BL[1]) / 4;
    const ang = Math.atan2(TR[1] - TL[1], TR[0] - TL[0]) * 180 / Math.PI * 0.82;
    const post = (x, y0, y1, w) => '<polygon points="' + (x - w) + ',' + y0 + ' ' + (x + w) + ',' + y0 + ' ' + (x + w * 0.8) + ',' + y1 + ' ' + (x - w * 0.8) + ',' + y1 + '" fill="#0c0807"/>';
    return post(o.p1, BL[1] - 20, o.gy + 30, 11) + post(o.p2, BR[1] - 20, o.gy + 6, 10) +
      '<polygon points="' + pts + '" fill="#171110" stroke="#050303" stroke-width="9" stroke-linejoin="round"/>' +
      '<polygon points="' + pts + '" fill="#2c211c" opacity=".85"/>' + clipG(pts, '<rect x="' + (BL[0] - 10) + '" y="' + (TL[1] - 10) + '" width="' + (TR[0] - BL[0] + 20) + '" height="' + (BR[1] - TL[1] + 20) + '" filter="url(#' + p + 'rust)" opacity=".5"/><rect x="' + (BL[0] - 10) + '" y="' + (TL[1] - 10) + '" width="' + (TR[0] - BL[0] + 20) + '" height="' + (BR[1] - TL[1] + 20) + '" filter="url(#' + p + 'tex)" opacity=".45"/>') +
      '<g transform="translate(' + (cx | 0) + ' ' + (cy + 8 | 0) + ') rotate(' + n1(ang) + ') skewX(-8)"><g filter="url(#' + p + 'rough)"><text x="-34" y="24" text-anchor="middle" font-family="RY Anton,Anton,Impact,sans-serif" font-size="82" textLength="214" lengthAdjust="spacingAndGlyphs" fill="#a39a8c" stroke="#2a211c" stroke-width="2">REFUGIO</text>' +
      '<path d="M0 -4h38l-9 -16 28 26 -28 26 9 -16h-38z" fill="#a39a8c" stroke="#2a211c" stroke-width="2" transform="translate(96 4) scale(.8)"/></g></g>' +
      '<polygon points="' + pts + '" fill="none" stroke="#6e5a4a" stroke-opacity=".25" stroke-width="2"/>';
  }
  function car(p, x, y, s, flip, shade) {
    const body = 'M8 168C6 138 30 128 78 120L190 108C214 78 252 58 322 58L392 62C446 66 478 96 494 132L514 140C524 160 524 192 508 204L36 204C14 200 8 188 8 168Z';
    return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})${flip ? ' translate(-526 0)' : ''}">
<ellipse cx="262" cy="210" rx="280" ry="22" fill="#000" opacity=".6" filter="url(#${p}b12)"/>
<clipPath id="${p}carclip${x | 0}"><path d="${body}"/></clipPath>
<path d="${body}" fill="${shade || '#1a0e0f'}"/>
<g clip-path="url(#${p}carclip${x | 0})"><rect x="0" y="40" width="540" height="180" filter="url(#${p}rust)" opacity=".2"/><rect x="0" y="40" width="540" height="180" filter="url(#${p}tex)" opacity=".4"/>
<rect x="0" y="40" width="540" height="60" fill="url(#${p}rim)" opacity=".35"/></g>
<path d="M200 112C222 84 254 70 318 70L388 74C424 78 446 98 458 124L372 126L206 126Z" fill="#06080b"/>
<path d="M212 122C228 96 256 82 316 82L350 84L330 122Z" fill="#9a4a4a" opacity=".18"/>
<path d="M8 168C6 138 30 128 78 120L190 108" fill="none" stroke="#ff9a82" stroke-opacity=".55" stroke-width="2.4"/>
<path d="M190 108C214 78 252 58 322 58L392 62C446 66 478 96 494 132" fill="none" stroke="#ff7a62" stroke-opacity=".5" stroke-width="2.4"/>
<rect x="2" y="150" width="26" height="12" rx="4" fill="#d8c8a8" opacity=".7"/><rect x="0" y="186" width="540" height="16" fill="#08050a" opacity=".8"/>
<g><circle cx="112" cy="204" r="44" fill="#07050a"/><circle cx="112" cy="204" r="25" fill="#17141a"/><circle cx="112" cy="204" r="10" fill="#2c2a32"/>
<circle cx="408" cy="204" r="44" fill="#07050a"/><circle cx="408" cy="204" r="25" fill="#17141a"/><circle cx="408" cy="204" r="10" fill="#2c2a32"/></g>
<path d="M60 206C60 150 164 150 164 206" fill="none" stroke="#000" stroke-width="10" opacity=".7"/>
</g>`;
  }
  function barrels(p, x, y, n, s) {
    let o = '';
    for (let i = 0; i < n; i++) {
      const bx = x + i * 74 * s + ((i % 2) ? 20 : 0), by = y + ((i % 2) ? -16 : 0) * s, w = 62 * s, h = 92 * s, col = i % 2 ? '#5a1612' : '#6d1a14';
      o += '<g><ellipse cx="' + (bx + w / 2) + '" cy="' + (by + h + 4) + '" rx="' + (w * 0.62) + '" ry="' + (9 * s) + '" fill="#000" opacity=".6"/><rect x="' + bx + '" y="' + by + '" width="' + w + '" height="' + h + '" rx="6" fill="' + col + '"/>' + clipG(bx + ',' + by + ' ' + (bx + w) + ',' + by + ' ' + (bx + w) + ',' + (by + h) + ' ' + bx + ',' + (by + h), '<rect x="' + bx + '" y="' + by + '" width="' + w + '" height="' + h + '" filter="url(#' + p + 'rust)" opacity=".4"/>') +
        '<ellipse cx="' + (bx + w / 2) + '" cy="' + by + '" rx="' + (w / 2) + '" ry="' + (9 * s) + '" fill="#2a0b0a"/><g stroke="#1a0605" stroke-width="3"><line x1="' + bx + '" y1="' + (by + h * 0.28) + '" x2="' + (bx + w) + '" y2="' + (by + h * 0.28) + '"/><line x1="' + bx + '" y1="' + (by + h * 0.72) + '" x2="' + (bx + w) + '" y2="' + (by + h * 0.72) + '"/></g>' +
        '<rect x="' + (bx + w * 0.78) + '" y="' + by + '" width="' + (w * 0.1) + '" height="' + h + '" fill="#ff7a62" opacity=".22"/></g>';
    }
    return o;
  }
  function road(p, c, top, lamps, reds, rnd) {
    let s = '<rect x="0" y="' + top + '" width="' + W + '" height="' + (H - top) + '" fill="url(#' + p + 'road)"/><rect x="0" y="' + top + '" width="' + W + '" height="' + (H - top) + '" filter="url(#' + p + 'tex)" opacity=".42"/><rect x="0" y="' + top + '" width="' + W + '" height="' + ((H - top) * 0.6 | 0) + '" fill="url(#' + p + 'sheen)" opacity="' + (c.sheen / 0.34).toFixed(2) + '"/>';
    s += '<rect x="0" y="' + (top - 30) + '" width="' + W + '" height="90" fill="url(#' + p + 'mist)" opacity=".9"/>';
    // charcos que reflejan el cielo rojo
    for (let i = 0; i < 9; i++) { const x = 120 + rnd() * 1400, y = top + 40 + rnd() * (H - top - 70), w = 90 + rnd() * 260; s += '<ellipse cx="' + (x | 0) + '" cy="' + (y | 0) + '" rx="' + (w | 0) + '" ry="' + (6 + rnd() * 14 | 0) + '" fill="#a02a2a" opacity="' + (0.1 + rnd() * 0.16).toFixed(2) + '" filter="url(#' + p + 'b5)"/><ellipse cx="' + (x | 0) + '" cy="' + (y | 0) + '" rx="' + (w * 0.5 | 0) + '" ry="2.4" fill="#ffb59a" opacity=".22" filter="url(#' + p + 'b2)"/>'; }
    // reflejos verticales de las lámparas y de la luna
    lamps.forEach(([x, y]) => { s += '<ellipse cx="' + x + '" cy="' + (H * 0.8 | 0) + '" rx="22" ry="' + (H * 0.14 | 0) + '" fill="#ffb15a" opacity=".2" filter="url(#' + p + 'b12)"/><ellipse cx="' + x + '" cy="' + (H * 0.76 | 0) + '" rx="5" ry="' + (H * 0.1 | 0) + '" fill="#ffdca0" opacity=".28" filter="url(#' + p + 'b5)"/>'; });
    reds.forEach(([x, y, r]) => { s += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 2.4 | 0) + '" fill="#ff4a38" opacity=".14" filter="url(#' + p + 'b12)"/>'; });
    // grietas
    for (let i = 0; i < 7; i++) { let x = rnd() * W, y = top + 40 + rnd() * (H - top - 40), d = 'M' + (x | 0) + ' ' + (y | 0); for (let k = 0; k < 6; k++) { x += (rnd() - 0.3) * 60; y += (rnd() - 0.5) * 16; d += 'L' + (x | 0) + ' ' + (y | 0); } s += '<path d="' + d + '" stroke="#000" stroke-opacity=".7" stroke-width="2" fill="none"/>'; }
    return s;
  }
  function grass(rnd, x0, x1, base, hMax, fill, rim) {
    let s = '<g>', r = '';
    for (let x = x0; x < x1; x += 3 + rnd() * 5) {
      const h = (14 + rnd() * hMax) * (0.4 + 0.6 * Math.sin((x - x0) / (x1 - x0) * Math.PI)), lean = (rnd() - 0.5) * 22;
      s += '<path d="M' + (x | 0) + ' ' + base + 'Q' + ((x + lean * 0.3) | 0) + ' ' + ((base - h * 0.6) | 0) + ' ' + ((x + lean) | 0) + ' ' + ((base - h) | 0) + 'L' + ((x + 3 + lean * 0.8) | 0) + ' ' + ((base - h * 0.6) | 0) + 'Q' + ((x + 4) | 0) + ' ' + ((base - h * 0.3) | 0) + ' ' + ((x + 5) | 0) + ' ' + base + 'Z" fill="' + fill + '"/>';
      if (rim && rnd() < 0.18) r += '<path d="M' + (x | 0) + ' ' + base + 'Q' + ((x + lean * 0.3) | 0) + ' ' + ((base - h * 0.6) | 0) + ' ' + ((x + lean) | 0) + ' ' + ((base - h) | 0) + '" stroke="' + rim + '" stroke-opacity=".6" stroke-width="1.2" fill="none"/>';
    }
    return s + '</g>' + r;
  }
  function chainFence(p, pts, postsEvery, top) {   // valla de malla en un cuadrilátero [TL,TR,BR,BL]
    const [TL, TR, BR, BL] = pts, poly = pts.map((q) => q.join(',')).join(' ');
    let s = '<polygon points="' + poly + '" fill="#0a0a0d" opacity=".55"/><polygon points="' + poly + '" fill="url(#' + p + 'link)"/>';
    const n = Math.round((TR[0] - TL[0]) / postsEvery);
    for (let i = 0; i <= n; i++) { const t = i / n, x = TL[0] + (TR[0] - TL[0]) * t, y1 = TL[1] + (TR[1] - TL[1]) * t, y2 = BL[1] + (BR[1] - BL[1]) * t; s += '<polygon points="' + (x - 4) + ',' + (y1 - 6) + ' ' + (x + 4) + ',' + (y1 - 6) + ' ' + (x + 5) + ',' + y2 + ' ' + (x - 5) + ',' + y2 + '" fill="#0a090b"/><line x1="' + x + '" y1="' + (y1 - 6) + '" x2="' + (x + 16) + '" y2="' + (y1 - 28) + '" stroke="#0a090b" stroke-width="3"/>'; }
    if (top) s += barbed(TL[0], TL[1] - 22, TR[0], TR[1] - 22, 0) + barbed(TL[0], TL[1] - 12, TR[0], TR[1] - 12, 0);
    return s;
  }

  // ---------- variantes ----------
  function sceneHome(p) {
    const c = PAL.home, rnd = mkRnd(41), moon = { x: 1223, y: 129, r: 41 };
    const wl = { TL: [745, 458], TR: [1600, 335], BR: [1600, 700], BL: [745, 566], gate: { x1: 1053, x2: 1254 } };
    const tw = tower(p, { cx: 1373, ty: 186, cw: 190, ch: 58, baseY: 370, bw: 170, id: 'h' });
    const W1 = wall(p, rnd, wl);
    const ground = 560;
    let b = sky(p, c, moon);
    b += '<g opacity=".9">' + pineRow(rnd, -40, 1700, 420, 70, 150, 34, 70, c.far, 26) + '</g><rect y="330" width="1600" height="110" fill="url(#' + p + 'mist)"/>';
    b += '<g opacity=".95">' + pineRow(rnd, 560, 1700, 440, 50, 120, 30, 60, c.mid2, 30) + '</g>';
    // torre eléctrica lejana
    b += '<g stroke="#0a0508" stroke-width="2" fill="none"><path d="M1196 300L1182 392M1204 300L1218 392M1190 330H1210M1186 352H1214M1196 300L1214 352M1204 300L1186 352M1160 306H1242M1170 318H1232"/></g><path d="M1160 306Q1120 330 1090 322M1242 306Q1290 330 1330 322" stroke="#0a0508" stroke-width="1.2" fill="none"/>';
    b += tw[0] + W1.svg;
    b += road(p, c, ground, [[1004, 800], [1280, 790]], [[1223, 640, 40]], rnd);
    b += '<ellipse cx="800" cy="580" rx="720" ry="46" fill="#6a1a20" opacity=".35" filter="url(#' + p + 'b28)"/><ellipse cx="1154" cy="700" rx="300" ry="64" fill="#ffa24a" opacity=".16" filter="url(#' + p + 'b28)"/><ellipse cx="1223" cy="760" rx="46" ry="120" fill="#ff5a44" opacity=".12" filter="url(#' + p + 'b12)"/>';
    // bosque izquierdo, valla de madera y cartel
    b += bareTree(rnd, 40, 700, -20, 60, 52, 330, '#030203') + bareTree(rnd, 545, 560, -30, -26, 30, 190, '#030203');
    b += '<rect x="-60" y="580" width="820" height="190" fill="#040204" filter="url(#' + p + 'b28)"/>' + pineRow(rnd, -20, 520, 640, 150, 300, 110, 190, '#050204', 62);
    b += '<rect x="0" y="380" width="1600" height="250" fill="url(#' + p + 'mist)" opacity=".8"/>';
    b += '<g fill="#050304">';
    for (let i = 0; i < 6; i++) { const x = 300 + i * 78, y = 520 + i * 16; b += '<polygon points="' + x + ',' + y + ' ' + (x + 16) + ',' + (y + 2) + ' ' + (x + 17) + ',' + (y + 120) + ' ' + (x - 1) + ',' + (y + 120) + '"/>'; }
    b += '<polygon points="298,552 770,640 770,656 298,566"/><polygon points="298,582 770,676 770,690 298,596"/></g>';
    b += sign(p, { TL: [482, 270], TR: [748, 412], BR: [744, 483], BL: [452, 426], p1: 500, p2: 716, gy: 650 });
    b += '<circle cx="628" cy="300" r="5" fill="#fff" opacity=".0"/>';
    b += '<path d="M606 286H650L640 298H616Z" fill="#050304"/>';
    b += car(p, 1230, 520, 1.28, false, '#1a0d0e');
    b += grass(rnd, -20, 800, 735, 110, '#030203', '#ffb15a') + grass(rnd, -20, 700, 790, 70, '#020102', '#ff9a5a') + grass(rnd, 1330, 1620, 770, 70, '#030203', '#ff8a6a');
    b += '<rect y="840" width="1600" height="60" fill="#000" opacity=".55" filter="url(#' + p + 'b28)"/>';
    const fx = tw[1] + lampFx(p, W1.lamps) + '<polygon points="540,290 720,360 740,440 492,396" fill="url(#' + p + 'cone)" opacity=".28"/><circle cx="628" cy="296" r="60" fill="url(#' + p + 'amber)"/><circle cx="628" cy="296" r="4" fill="#fff4d8"/>';
    return { defs: defs(p, c) + '<defs>' + tw[2] + '</defs>', base: b, fx };
  }
  function sceneSettings(p) {
    const c = PAL.settings, rnd = mkRnd(77), moon = { x: 1120, y: 70, r: 50 };
    const tw = tower(p, { cx: 1354, ty: 40, cw: 220, ch: 66, baseY: 560, bw: 330, id: 's' });
    const wl = { TL: [930, 470], TR: [1600, 400], BR: [1600, 690], BL: [930, 590], gate: { x1: 1100, x2: 1260 } };
    let b = sky(p, c, moon);
    b += '<g opacity=".9">' + pineRow(rnd, -40, 1700, 470, 80, 170, 36, 80, c.far, 26) + '</g><rect y="360" width="1600" height="130" fill="url(#' + p + 'mist)"/>';
    b += pineRow(rnd, 600, 1700, 500, 60, 130, 34, 64, c.mid2, 32);
    b += tw[0];
    const W1 = wall(p, rnd, wl);
    b += W1.svg;
    b += '<g filter="url(#' + p + 'rough)" opacity=".5"><text x="1252" y="568" text-anchor="middle" font-family="RY Anton,Anton,Impact,sans-serif" font-size="54" letter-spacing="3" fill="#6a3b34">REFUGIO</text></g>';
    b += chainFence(p, [[900, 420], [1600, 360], [1600, 690], [900, 760]], 120, true);
    b += road(p, c, 640, [[1180, 790], [1400, 800]], [[1120, 700, 60]], rnd);
    b += '<ellipse cx="900" cy="640" rx="760" ry="50" fill="#6a1a20" opacity=".4" filter="url(#' + p + 'b28)"/>';
    b += bareTree(rnd, 90, 760, -30, 80, 64, 380, '#030203') + bareTree(rnd, 420, 620, -10, -40, 34, 330, '#030203') + bareTree(rnd, 760, 580, 40, 30, 26, 220, '#030203');
    b += '<rect x="-60" y="620" width="640" height="150" fill="#040204" filter="url(#' + p + 'b28)"/>' + pineRow(rnd, -20, 600, 700, 160, 320, 110, 190, '#040204', 70);
    b += '<rect x="0" y="400" width="1600" height="300" fill="url(#' + p + 'mist)" opacity=".6"/>';
    b += car(p, 60, 612, 0.96, true, '#150b0c') + barrels(p, 1400, 590, 3, 1.1);
    b += grass(rnd, 540, 960, 800, 70, '#030203', '#ff8a6a') + grass(rnd, -20, 560, 860, 70, '#020102', null);
    const fx = tw[1] + lampFx(p, W1.lamps);
    return { defs: defs(p, c) + '<defs>' + tw[2] + '</defs>', base: b, fx };
  }
  function sceneTitle(p) {
    const c = PAL.title, rnd = mkRnd(23), moon = { x: 1029, y: 124, r: 33 };
    const tw = tower(p, { cx: 1316, ty: 104, cw: 200, ch: 62, baseY: 640, bw: 320, id: 't' });
    let b = sky(p, c, moon);
    b += '<g opacity=".95">' + pineRow(rnd, -40, 1700, 520, 100, 200, 40, 90, '#0c1017', 28) + '</g><rect y="380" width="1600" height="200" fill="url(#' + p + 'mist)"/>';
    b += '<polygon points="1130,340 1600,300 1600,640 1130,700" fill="#14161b"/><polygon points="1130,340 1600,300 1600,640 1130,700" filter="url(#' + p + 'tex)" opacity=".4"/>';
    b += tw[0];
    b += road(p, c, 700, [], [[1029, 760, 40]], rnd).replace(/<ellipse[^>]*fill="#a02a2a"[^>]*\/>/g, '');
    b += chainFence(p, [[980, 520], [1600, 340], [1600, 560], [980, 760]], 90, false);
    b += barbed(980, 500, 1600, 322, 0) + barbed(980, 490, 1600, 312, 0);
    b += bareTree(rnd, 90, 800, -20, 90, 70, 420, '#020203') + bareTree(rnd, 400, 700, 20, -60, 36, 360, '#020203') + bareTree(rnd, 14, 800, 100, 30, 40, 300, '#020203');
    b += pineRow(rnd, -20, 600, 760, 260, 440, 100, 190, '#030305', 90);
    b += '<rect width="1600" height="900" fill="url(#' + p + 'mist)" opacity=".5"/><ellipse cx="800" cy="640" rx="760" ry="170" fill="#aab4c8" opacity=".1" filter="url(#' + p + 'b28)"/><ellipse cx="1180" cy="760" rx="420" ry="80" fill="#c9d2e2" opacity=".08" filter="url(#' + p + 'b28)"/>';
    b += grass(rnd, -30, 760, 910, 190, '#020203', null) + grass(rnd, -30, 760, 930, 120, '#010102', null) + grass(rnd, 860, 1640, 910, 140, '#020203', null);
    b += '<rect width="1600" height="900" fill="#000" opacity=".2"/>';
    const fx = tw[1];
    return { defs: defs(p, c) + '<defs>' + tw[2] + '</defs>', base: b, fx };
  }

  // ---------- montaje ----------
  // Para que el menú no se trabe, los fondos van PRE-DIBUJADOS como imágenes (assets/menu/escena_*.webp, 1920x1080).
  // El SVG de arriba solo se usa si falta la imagen, o para regenerarlas (docs/herramientas/hornear_fondos.py).
  const VARIANTS = { home: sceneHome, settings: sceneSettings, title: sceneTitle };
  function svgArt(v) {
    const s = VARIANTS[v]('s' + v[0] + '_');
    const open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" class="';
    return open + 'artBase">' + s.defs + s.base + '</svg>' + open + 'artFx">' + s.defs + s.fx + '</svg>';
  }
  function mount(host) {
    if (!host || host.dataset.mounted) return;
    host.dataset.mounted = '1';
    // v184: solo la imagen de la pantalla que se ve se pide al abrir; las otras dos (decenas de KB cada una) cuando el navegador está libre
    // o en cuanto el menú cambia de escena (lo que pase primero). Así el primer dibujado del título no compite con descargas ni decodificaciones.
    const arts = {};
    const load = (v) => {
      const a = arts[v]; if (!a || a.loaded) return; a.loaded = true;
      const img = new Image();
      img.alt = ''; img.decoding = 'async'; img.draggable = false;
      img.onerror = () => { a.el.innerHTML = svgArt(v); };
      img.src = 'assets/menu/escena_' + v + '.webp';
      a.el.appendChild(img);
    };
    Object.keys(VARIANTS).forEach((v) => {
      const art = document.createElement('div');
      art.className = 'sceneArt v-' + v;
      arts[v] = { el: art, loaded: false };
      host.insertBefore(art, host.firstChild);
    });
    const menu = host.closest('.menu') || document.getElementById('menu');
    const cur = () => (menu && menu.dataset.scene) || 'title';
    load(cur());
    if (menu && window.MutationObserver) new MutationObserver(() => load(cur())).observe(menu, { attributes: true, attributeFilter: ['data-scene'] });
    const rest = () => Object.keys(VARIANTS).forEach(load);
    if (window.requestIdleCallback) requestIdleCallback(rest, { timeout: 2500 }); else setTimeout(rest, 1500);
    const cv = document.createElement('canvas');
    cv.className = 'rain'; host.appendChild(cv);
    rain(cv, host);
  }
  // lluvia liviana: pocas gotas, un solo trazo por tanda, 25 cuadros/s, canvas a 40 % de resolución; se detiene si el menú está cerrado o la pestaña oculta
  function rain(cv, host) {
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    const N = reduce ? 0 : ((window.TOUCH && window.TOUCH.enabled) || matchMedia('(pointer:coarse)').matches ? 40 : 60), drops = [];
    const SC = 0.4;
    let w = 0, h = 0, last = 0, acc = 0, wasHidden = false;
    const size = () => { const r = host.getBoundingClientRect(); w = cv.width = Math.max(2, (r.width * SC) | 0); h = cv.height = Math.max(2, (r.height * SC) | 0); };
    const mk = (d, init) => { d.x = Math.random() * (w + 100) - 50; d.y = init ? Math.random() * h : -20 - Math.random() * 60; d.l = 7 + Math.random() * 11; d.v = 480 + Math.random() * 360; d.t = (Math.random() * 3) | 0; return d; };
    size(); window.addEventListener('resize', size);
    for (let i = 0; i < N; i++) drops.push(mk({}, true));
    const ALPHA = [0.16, 0.26, 0.38];
    let shown = true;   // v184: visibilidad por observador (offsetParent en cada cuadro obligaba a calcular el layout)
    if (window.IntersectionObserver) new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting; }).observe(host);
    function frame(t) {
      requestAnimationFrame(frame);
      if (!N || document.hidden || !shown) { wasHidden = true; return; }
      const dt = wasHidden ? 0.033 : Math.min(0.1, (t - last) / 1000 || 0.033); wasHidden = false; last = t;
      acc += dt; if (acc < 0.04) return;      // ~25 cuadros/s
      const step = acc; acc = 0;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1; ctx.lineCap = 'butt';
      const sx = -0.16;
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = 'rgba(205,215,235,' + ALPHA[k] + ')'; ctx.beginPath();
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i]; if (d.t !== k) continue;
          ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * sx, d.y - d.l);
        }
        ctx.stroke();
      }
      for (let i = 0; i < drops.length; i++) { const d = drops[i]; d.y += d.v * step; d.x += d.v * step * sx; if (d.y > h + 10) mk(d, false); }
    }
    requestAnimationFrame(frame);
  }
  window.REFUGIO_SCENE = { mount };
})();
