// fire.js — fuego y humo reutilizables. v136: rehecho con sprites de textura procedural (antes: conos lisos).
// Fire.make(padre, {x,y,z,s,detail,smoke,light,lightBase}) → { g, inner, update(t), light, base }   (misma API que v108)
//   · cuerpo de la llama: 3-4 lenguas en forma de gota con borde turbulento, núcleo blanco-amarillo → naranja → rojo (mezcla aditiva)
//   · lengüetas que nacen en la base, suben, se afinan y se enrojecen; cada ciclo nacen en otro lugar y con otra inclinación
//   · humo: bocanadas de textura nubosa que giran, suben, se ensanchan y se aclaran; abajo reciben el tinte naranja del fuego
//   · brasas que saltan, halo suave sobre la llama y resplandor sobre el piso
//   Texturas y geometrías se generan UNA vez y se comparten; nada se crea durante el juego.
//   update(t) recibe segundos. g = grupo exterior (lo maneja el sistema de zonas), inner = lo que se oculta por distancia.
//   detail: 'high' (4 cuerpos, 6 lengüetas, 7 bocanadas, 4 brasas) | 'low' (3, 3, 4, 2) para fuegos lejanos o de fondo
const Fire = (() => {
  let TEX = null, GLOWGEO = null;
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, s) => { let t = 0, a = 0.5; for (let i = 0; i < 4; i++) { t += a * vnoise(x, y, s + i * 7); x *= 2.03; y *= 2.03; a *= 0.5; } return t; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const canvasTex = (w, h, fill) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), im = x.createImageData(w, h);
    fill(im.data, w, h); x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
  };
  // lengua de fuego en forma de gota (base abajo, punta arriba). wid = ancho relativo; rag = cuánto se deshilacha el borde
  const flameTex = (seed, wid, rag) => canvasTex(64, 128, (d, w, h) => {
    for (let py = 0; py < h; py++) {
      const y = 1 - py / (h - 1);
      for (let px = 0; px < w; px++) {
        const x = (px / (w - 1)) * 2 - 1, i = (py * w + px) * 4;
        const wp = wid * Math.pow(1 - y, 1.05) * Math.pow(Math.min(1, (y + 0.05) / 0.24), 0.5);
        const n = fbm(x * 2.4 + 4.1, y * 3.6, seed), n2 = fbm(x * 5 + 9, y * 7 - 2, seed + 31);
        const xd = x + (n - 0.5) * rag * (0.25 + y * 0.9);
        const dd = wp > 0.001 ? Math.abs(xd) / wp : 9;
        let a = clamp(1 - dd, 0, 1); a = Math.pow(a, 0.85) * (0.78 + 0.45 * n2) * clamp(y / 0.07, 0, 1) * clamp((1 - y) * 6, 0, 1);
        const heat = clamp((1 - dd * 1.55) * (1 - y * 0.85) + (n2 - 0.5) * 0.25, 0, 1);
        d[i] = 255 * Math.min(1, 0.78 + 0.4 * heat); d[i + 1] = 255 * (0.1 + 0.85 * Math.pow(heat, 1.5)); d[i + 2] = 255 * (0.02 + 0.63 * Math.pow(heat, 2.5)); d[i + 3] = 255 * clamp(a, 0, 1);
      }
    }
  });
  const smokeTexture = (seed) => canvasTex(64, 64, (d, w, h) => {
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = (px / (w - 1)) * 2 - 1, y = (py / (h - 1)) * 2 - 1, r = Math.hypot(x, y), i = (py * w + px) * 4;
      const n = fbm(x * 1.9 + 5, y * 1.9 + 5, seed), f = clamp((1 - r) / 0.85, 0, 1), a = Math.pow(f, 1.25) * clamp(0.35 + 1.15 * n, 0, 1);
      const v = 190 + 65 * n; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 * clamp(a * 1.05, 0, 1);
    }
  });
  const dotTex = (w, core, edge) => canvasTex(w, w, (d, ww) => {   // punto/halo suave; core y edge = [r,g,b]
    for (let py = 0; py < ww; py++) for (let px = 0; px < ww; px++) {
      const x = (px / (ww - 1)) * 2 - 1, y = (py / (ww - 1)) * 2 - 1, r = Math.min(1, Math.hypot(x, y)), i = (py * ww + px) * 4, k = Math.pow(1 - r, 2);
      d[i] = core[0] * k + edge[0] * (1 - k); d[i + 1] = core[1] * k + edge[1] * (1 - k); d[i + 2] = core[2] * k + edge[2] * (1 - k); d[i + 3] = 255 * Math.pow(1 - r, 1.7);
    }
  });
  const tex = () => TEX || (TEX = {
    body: [flameTex(3, 0.92, 0.55), flameTex(17, 0.8, 0.7)],
    lick: [flameTex(41, 0.55, 0.95), flameTex(77, 0.62, 0.85)],
    smoke: [smokeTexture(5), smokeTexture(23)],
    ember: dotTex(16, [255, 245, 190], [255, 120, 20]),
    glow: dotTex(64, [255, 190, 110], [255, 80, 10]),
  });
  const lcg = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };   // propio: no toca ninguna semilla del juego
  let SEED = 7;

  function make(parent, o) {
    o = o || {};
    const T = tex(), rnd = lcg(SEED += 977), s = o.s || 1, hi = o.detail !== 'low';
    const g = new THREE.Group(); g.position.set(o.x || 0, o.y || 0, o.z || 0);
    const inner = new THREE.Group(); g.add(inner);
    const bodies = [], licks = [], puffs = [], embers = [];
    const spr = (map, additive, ro, cy) => {
      const m = new THREE.SpriteMaterial({ map, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
      const sp = new THREE.Sprite(m); sp.center.set(0.5, cy === undefined ? 0.5 : cy); sp.renderOrder = ro; sp.frustumCulled = false; inner.add(sp); return sp;
    };
    // ---- cuerpo de la llama (siempre presente) ----
    for (let i = 0, n = hi ? 4 : 3; i < n; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.3 * s;
      bodies.push({ m: spr(T.body[i % 2], true, 2, 0.03), ox: Math.cos(a) * d, oz: Math.sin(a) * d, w: (0.95 + rnd() * 0.3) * s * (1 - i * 0.08), h: (1.75 + rnd() * 0.5) * s * (1 - i * 0.1), ph: rnd() * 6.283, sp: 5 + rnd() * 4 });
    }
    // ---- lengüetas que suben y se apagan ----
    for (let i = 0, n = hi ? 6 : 3; i < n; i++) licks.push({ m: spr(T.lick[i % 2], true, 2, 0.08), i, ph: rnd(), spd: 0.9 + rnd() * 0.7, w: 0.42 + rnd() * 0.22, h: 1.15 + rnd() * 0.55 });
    // ---- halo suave sobre la llama y resplandor en el piso ----
    const halo = spr(T.glow, true, 1, 0.5); halo.position.y = 0.85 * s;
    const glowMat = new THREE.MeshBasicMaterial({ map: T.glow, color: 0xff6a20, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    GLOWGEO = GLOWGEO || (() => { const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); return q; })();
    const glow = new THREE.Mesh(GLOWGEO, glowMat); glow.position.y = 0.03; glow.scale.set(3.6 * s, 1, 3.6 * s); glow.renderOrder = 1; inner.add(glow);
    // ---- humo ----
    if (o.smoke !== false) {
      for (let i = 0, n = hi ? 7 : 4; i < n; i++) puffs.push({ m: spr(T.smoke[i % 2], false, 0, 0.5), ph: i / n + rnd() * 0.05, spd: 0.1 + rnd() * 0.05, big: 0.8 + rnd() * 0.5, i, dir: rnd() < 0.5 ? -1 : 1 });
    }
    // ---- brasas ----
    for (let i = 0, n = hi ? 4 : 2; i < n; i++) embers.push({ m: spr(T.ember, true, 3, 0.5), ph: rnd(), spd: 0.35 + rnd() * 0.3, a: rnd() * 6.283, w: 0.4 + rnd() * 0.9 });
    parent.add(g);

    const api = { g, inner, light: o.light || null, base: o.lightBase || 2.3, phase: rnd() * 6.283 };
    api.update = function (t) {
      // cuerpo: cada lengua se estira y se inclina con su propio ritmo
      for (let i = 0; i < bodies.length; i++) {
        const q = bodies[i], f = Math.sin(t * q.sp + q.ph) * 0.5 + 0.5, f2 = Math.sin(t * q.sp * 0.47 + q.ph * 1.7), f3 = Math.sin(t * 13 + q.ph * 3);
        q.m.position.set(q.ox + 0.05 * s * Math.sin(t * 3 + q.ph), 0, q.oz);
        q.m.scale.set(q.w * (1.08 - 0.2 * f), q.h * (0.7 + 0.3 * f + 0.12 * f2), 1);
        q.m.material.rotation = 0.12 * Math.sin(t * 2.1 + q.ph) + 0.06 * f2; q.m.material.opacity = clamp(0.72 + 0.16 * f + 0.07 * f3, 0, 1);
      }
      // lengüetas: nacen en un punto distinto cada ciclo, suben, se afinan y pasan de amarillo a rojo
      for (let i = 0; i < licks.length; i++) {
        const q = licks[i], c = q.ph + t * q.spd, cyc = Math.floor(c), u = c - cyc;
        const r1 = hash(cyc, q.i, 11), r2 = hash(cyc, q.i, 12), r3 = hash(cyc, q.i, 13), k = 1 - u;
        q.m.position.set((r1 * 2 - 1) * 0.38 * s + Math.sin(t * 4 + r3 * 6 + u * 5) * 0.1 * u * s + u * u * 0.35 * s, (0.05 + u * 1.35) * s, (r2 * 2 - 1) * 0.38 * s);
        q.m.scale.set(q.w * s * (0.35 + 0.65 * k), q.h * s * (0.55 + 0.45 * k), 1);
        q.m.material.rotation = (r3 - 0.5) * 0.5 + 0.18 * Math.sin(t * 6 + r1 * 9) * u;
        q.m.material.opacity = 0.9 * Math.pow(k, 1.25) * Math.min(1, u * 9);
        q.m.material.color.setRGB(1, 1 - 0.42 * u, 1 - 0.7 * u);
      }
      const hf = 0.85 + 0.15 * Math.sin(t * 9 + api.phase) * Math.sin(t * 3.7 + api.phase);
      halo.scale.setScalar(2.9 * s * hf); halo.material.opacity = 0.3 * hf;
      glowMat.opacity = 0.36 + 0.1 * Math.sin(t * 9 + api.phase) * Math.sin(t * 3.7 + api.phase);
      // humo: sube, gira, se ensancha, pasa de negro a gris y se desvanece; el viento lo empuja hacia +x; abajo lo tiñe el fuego
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i], c = t * p.spd + p.ph, cyc = Math.floor(c), u = c - cyc, e = u * u, rr = hash(cyc, p.i, 21) - 0.5, ww = 1 - u;
        const y = (1.2 + u * 8.3) * s, sc = (0.6 + u * 3.0) * s * p.big;
        p.m.position.set((e * 3.6 + Math.sin(t * 0.8 + p.i * 2) * 0.35 * u + rr * 0.5) * s, y, (Math.cos(t * 0.6 + p.i * 2) * 0.4 * u + rr * 0.4) * s);
        p.m.scale.set(sc, sc * 0.92, 1); p.m.material.rotation = p.i * 1.3 + rr * 3 + t * 0.12 * p.dir;
        p.m.material.opacity = 0.7 * Math.pow(ww, 1.3) * Math.min(1, u * 6);
        const cc = 0.1 + 0.34 * u, warm = ww * ww * ww; p.m.material.color.setRGB(cc + 0.3 * warm, cc + 0.09 * warm, cc);
        p.m.visible = p.m.material.opacity > 0.01;
      }
      // brasas: suben zigzagueando y se apagan
      for (let i = 0; i < embers.length; i++) {
        const b = embers[i], u = (t * b.spd + b.ph) % 1, k = (1 - u) * (0.7 + 0.5 * Math.sin(t * 20 + b.a * 9));
        b.m.position.set((Math.cos(b.a) * 0.3 * s) + Math.sin(t * 3 + b.a * 4) * 0.35 * u * b.w * s + u * 1.1 * s, (0.9 + u * 4.2) * s, Math.sin(b.a) * 0.3 * s + Math.cos(t * 2.4 + b.a * 3) * 0.3 * u * s);
        b.m.scale.setScalar(Math.max(0.01, 0.16 * k * s)); b.m.material.opacity = clamp(k * 1.2, 0, 1); b.m.visible = u < 0.96;
      }
      if (api.light) api.light.intensity = api.base * (0.72 + 0.28 * Math.sin(t * 6 + api.phase) + 0.2 * Math.sin(t * 13.7 + api.phase * 2));
    };
    api.update(0);
    return api;
  }
  return { make };
})();
