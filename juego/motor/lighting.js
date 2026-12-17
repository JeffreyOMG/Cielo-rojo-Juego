// lighting.js — iluminación configurable (v97).
// Controla: intensidad de la luz, contraste de sombras, tono de color, viñeta, halos de luz (resplandor de lámparas, neón y fuego),
// rayos de luz por las ventanas y parpadeo de luces. Todo se cambia en AJUSTES > PANTALLA > ILUMINACIÓN y se aplica al instante.
//
// Uso desde el mundo:  Lighting.attach(scene)  |  Lighting.halo(x, y, z, { color, size, power, flick, tag })  |  Lighting.shaft({...})
//                      Lighting.ambK / sunK / tintAmb / tintSun (multiplicadores que usa setMood)  |  Lighting.onChange(fn)
const Lighting = (() => {
  const isTouch = () => ('ontouchstart' in window) && window.matchMedia && matchMedia('(pointer:coarse)').matches;
  const defaults = () => ({ lLight: 78, lShadow: 1, lTone: 1, lVig: isTouch() ? 0 : 25, lHalo: isTouch() ? 0 : 1, lShafts: !isTouch(), lFlicker: true });
  const cfg = defaults();
  const KEYS = Object.keys(cfg);
  // rampas del toon shader (sombra, medio, luz): más baja la primera = sombras más marcadas
  const RAMPS = [[135, 200, 255], [95, 175, 255], [55, 140, 255]];
  // tono: color de la luz ambiente y del sol + capa de color sobre la imagen [r, g, b, alfa]
  const TONES = [
    { amb: 0xffffff, sun: 0xffffff, grade: null },                       // neutra
    { amb: 0xfff3e2, sun: 0xffe6c2, grade: [255, 176, 90, 0.07] },       // cálida
    { amb: 0xe2ecff, sun: 0xd5e4ff, grade: [90, 140, 255, 0.07] },       // fría
    { amb: 0xc9d6f5, sun: 0xffd2a0, grade: [255, 140, 60, 0.06] },       // cine: sombras frías, luz cálida
  ];
  const tintAmb = new THREE.Color(), tintSun = new THREE.Color();
  const L = { cfg, defaults, KEYS, ambK: 1, sunK: 1, tintAmb, tintSun, mood: 0, shaftOpen: 1, scene: null, listeners: [] };

  // ---------- capas de pantalla: viñeta y tono ----------
  let vig = null, grade = null;
  const mkLayer = (id, z) => { const d = document.createElement('div'); d.id = id; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:' + z + ';display:none'; document.body.appendChild(d); return d; };
  const layers = () => { if (!vig) { vig = mkLayer('fxVignette', 3); grade = mkLayer('fxGrade', 3); grade.style.mixBlendMode = 'overlay'; } };

  // ---------- halos (sprites aditivos) ----------
  let haloTex = null;
  const matCache = {};
  const hTex = () => haloTex || (haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); return t;
  })());
  const hMat = (color) => matCache[color] || (matCache[color] = new THREE.SpriteMaterial({ map: hTex(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
  const halos = [], shafts = [];
  const add = (o) => THREE.Object3D.prototype.add.call(L.scene, o);   // directo a la escena: no pasa por los lotes de objetos estáticos

  // halo: resplandor alrededor de una luz. flick: 'fluo' (tubo del techo), 'lamp' (farol), 'neon', 'fire' o nada.
  L.halo = (x, y, z, o = {}) => {
    if (!L.scene) return null;
    const s = new THREE.Sprite(hMat(o.color === undefined ? 0xffe2b0 : o.color));
    s.position.set(x, y, z); s.userData.noZone = true; s.renderOrder = 5; s.frustumCulled = true; s.visible = false;
    add(s);
    const h = { s, z, size: o.size || 3, power: o.power === undefined ? 0.5 : o.power, flick: o.flick || '', ph: Math.random() * 100, on: true, tag: o.tag || '', x, y, k: 1 };
    halos.push(h); return h;
  };
  L.halos = halos;
  L.setHalosOn = (tag, v) => { halos.forEach((h) => { if (h.tag === tag) h.on = !!v; }); };
  L.setHaloColor = (tag, color) => { halos.forEach((h) => { if (h.tag === tag) h.s.material = hMat(color); }); };

  // shaft: rayo de luz inclinado desde una ventana hasta el piso. { x, w, y0 (alto de la ventana), z0 (ventana), z1 (donde toca el piso), dx (desvío lateral), color }
  const shaftTex = (() => { let t = null; return () => t || (t = (() => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d');
    const gv = g.createLinearGradient(0, 0, 0, 128); gv.addColorStop(0, 'rgba(255,255,255,.9)'); gv.addColorStop(0.55, 'rgba(255,255,255,.35)'); gv.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gv; g.fillRect(0, 0, 32, 128);
    g.globalCompositeOperation = 'destination-in';
    const gh = g.createLinearGradient(0, 0, 32, 0); gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.3, 'rgba(0,0,0,1)'); gh.addColorStop(0.7, 'rgba(0,0,0,1)'); gh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gh; g.fillRect(0, 0, 32, 128);
    return new THREE.CanvasTexture(c);
  })()); })();
  L.shaft = (o) => {
    if (!L.scene) return null;
    const hw = o.w / 2, dx = o.dx || 0, y0 = o.y0, z0 = o.z0, z1 = o.z1;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([o.x - hw, y0, z0, o.x + hw, y0, z0, o.x + hw + dx + hw * 0.6, 0.03, z1, o.x - hw + dx - hw * 0.6, 0.03, z1], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 2, 1, 0, 3, 2]);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: shaftTex(), color: o.color || 0xfff0cf, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0 }));
    m.userData.noZone = true; m.renderOrder = 4; m.visible = false; m.frustumCulled = false;
    add(m);
    shafts.push({ m, z0: Math.min(z0, z1), z1: Math.max(z0, z1), base: o.power === undefined ? 0.16 : o.power, ph: Math.random() * 50 });
    return m;
  };

  L.attach = (scene) => { L.scene = scene; };
  L.onChange = (fn) => { L.listeners.push(fn); };
  L.setMood = (m) => { L.mood = m; };

  // ---------- aplicar ajustes ----------
  const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
  L.configure = (S) => {
    const d = defaults();
    cfg.lLight = num(S.lLight, 40, 120, d.lLight);
    cfg.lShadow = Number.isInteger(S.lShadow) && S.lShadow >= 0 && S.lShadow < 3 ? S.lShadow : d.lShadow;
    cfg.lTone = Number.isInteger(S.lTone) && S.lTone >= 0 && S.lTone < 4 ? S.lTone : d.lTone;
    cfg.lVig = num(S.lVig, 0, 100, d.lVig);
    cfg.lHalo = Number.isInteger(S.lHalo) && S.lHalo >= 0 && S.lHalo < 3 ? S.lHalo : d.lHalo;
    cfg.lShafts = S.lShafts === undefined ? d.lShafts : !!S.lShafts;
    cfg.lFlicker = S.lFlicker === undefined ? d.lFlicker : !!S.lFlicker;
    L.ambK = L.sunK = cfg.lLight / 100;
    const T = TONES[cfg.lTone]; tintAmb.setHex(T.amb); tintSun.setHex(T.sun);
    if (typeof Toon !== 'undefined' && Toon.setRamp) Toon.setRamp(RAMPS[cfg.lShadow]);
    layers();
    const v = Math.max(cfg.lVig, cfg.lTone === 3 ? 35 : 0) / 100;   // «Cine» siempre lleva algo de viñeta
    vig.style.display = v > 0.01 ? 'block' : 'none';
    vig.style.background = 'radial-gradient(ellipse at center, rgba(0,0,0,0) ' + Math.round(62 - 22 * v) + '%, rgba(0,0,0,' + (0.7 * v).toFixed(2) + ') 100%)';
    if (T.grade) { grade.style.display = 'block'; grade.style.background = 'rgba(' + T.grade[0] + ',' + T.grade[1] + ',' + T.grade[2] + ',' + (T.grade[3] * 2.2).toFixed(3) + ')'; }
    else grade.style.display = 'none';
    L.listeners.forEach((f) => { try { f(); } catch (e) {} });
  };

  // ---------- cada fotograma ----------
  const HALO_K = [0, 0.55, 1];
  const inZ = (ints, a, b) => { if (!ints) return true; for (let i = 0; i < ints.length; i += 2) if (b >= ints[i] && a <= ints[i + 1]) return true; return false; };
  let T = 0;
  L.update = (dt, camPos, ints) => {
    T += dt;
    const level = HALO_K[cfg.lHalo], size = cfg.lHalo === 2 ? 1.3 : 1, m = L.mood, fl = cfg.lFlicker;
    for (let i = 0; i < halos.length; i++) {
      const h = halos[i], s = h.s;
      const dx = h.x - camPos.x, dz = h.z - camPos.z, far = dx * dx + dz * dz > 5600;   // más allá de ~75 m no se dibuja
      if (!level || !h.on || far || !inZ(ints, h.z - 0.5, h.z + 0.5)) { if (s.visible) s.visible = false; continue; }
      let k = 1;
      if (fl) {
        const n = Math.sin(T * 41 + h.ph) * Math.sin(T * 13.3 + h.ph * 1.7);
        if (h.flick === 'fluo') k = m > 0.3 ? (n > 0.8 ? 0.25 : 0.8 + 0.2 * Math.sin(T * 9 + h.ph)) : 1 - 0.03 * Math.abs(n);
        else if (h.flick === 'lamp') k = m > 0.4 ? (n > 0.88 ? 0.2 : 0.85) : 1;
        else if (h.flick === 'neon') k = 0.9 + 0.1 * Math.sin(T * 11 + h.ph) * Math.sin(T * 3.7);
        else if (h.flick === 'fire') k = 0.75 + 0.25 * Math.sin(T * 8.5 + h.ph) * Math.sin(T * 3.1 + h.ph);
      }
      if (h.flick === 'fluo' || h.flick === 'lamp') k *= (1 - 0.35 * (1 - m) * (h.flick === 'lamp' ? 0.8 : 0));   // de día los faroles casi no se notan
      s.material.opacity = Math.min(1, h.power * level * k);
      const sz = h.size * size * (0.96 + 0.04 * k);
      s.scale.set(sz, sz, 1); s.visible = true;
    }
    for (let i = 0; i < shafts.length; i++) {
      const sh = shafts[i];
      const o = cfg.lShafts && L.shaftOpen > 0.02 ? sh.base * (1 - 0.8 * m) * L.shaftOpen * (0.88 + 0.12 * Math.sin(T * 0.6 + sh.ph)) : 0;
      if (o <= 0.003 || !inZ(ints, sh.z0, sh.z1)) { if (sh.m.visible) sh.m.visible = false; continue; }
      sh.m.material.opacity = o; sh.m.visible = true;
      if (m > 0.3 && sh.m.material.color.getHex() !== 0xffb090) sh.m.material.color.setHex(0xffb090);
      else if (m <= 0.3 && sh.m.material.color.getHex() === 0xffb090) sh.m.material.color.setHex(0xfff0cf);
    }
  };

  return L;
})();
