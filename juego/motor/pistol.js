// pistol.js — v55 · modelo único de la PISTOLA 9 mm (estilo toon con contorno negro).
// Basado en la referencia: corredera larga con estrías atrás, miras, marco con riel, linterna táctica bajo el cañón,
// guardamonte, botones laterales, empuñadura con cargador de base ancha.
// Convención del modelo: el cañón apunta a −Z, arriba = +Y, el origen está en la parte alta de la empuñadura (donde cierra la mano).
// Pistol.build({ scale, light }) → THREE.Group con  userData.muzzle (Object3D en la boca del cañón)  y  userData.flash (fogonazo, oculto).
const Pistol = (() => {
  const SLIDE = 0x555b66, SLIDE_HI = 0x6b727f, FRAME = 0x2b2e35, GRIP = 0x1b1d22, GRIP_PANEL = 0x2d3037, DARK = 0x111316, LIGHT = 0x3a3e46;
  let lensMat = null, FX = null;   // v136: FX = texturas y materiales compartidos del fogonazo (se crean una sola vez)

  // ---- v136 · fogonazo realista: estrella de destello + chorro de gas + resplandor + humito que sale del cañón ----
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const mkTex = (c) => { const tx = new THREE.CanvasTexture(c); tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false; return tx; };
  function fxInit() {
    if (FX) return FX;
    // estrella: 8 rayos de largo y grosor distinto sobre un núcleo blanco
    const cs = cv(128, 128), xs = cs.getContext('2d'); xs.translate(64, 64); xs.globalCompositeOperation = 'lighter';
    const rays = [[0, 62, 6], [0.8, 38, 5], [1.55, 58, 7], [2.3, 34, 4], [3.14, 60, 6], [3.95, 40, 5], [4.7, 56, 7], [5.5, 36, 4]];
    rays.forEach(([a, len, wd]) => {
      xs.save(); xs.rotate(a); const gr = xs.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, 'rgba(255,248,215,1)'); gr.addColorStop(0.3, 'rgba(255,190,80,0.75)'); gr.addColorStop(1, 'rgba(255,90,10,0)');
      xs.fillStyle = gr; xs.beginPath(); xs.moveTo(0, -wd); xs.lineTo(len, 0); xs.lineTo(0, wd); xs.closePath(); xs.fill(); xs.restore();
    });
    const core = xs.createRadialGradient(0, 0, 0, 0, 0, 30); core.addColorStop(0, 'rgba(255,255,240,1)'); core.addColorStop(0.35, 'rgba(255,215,120,0.85)'); core.addColorStop(1, 'rgba(255,120,20,0)');
    xs.fillStyle = core; xs.fillRect(-64, -64, 128, 128);
    // chorro de gas: gota alargada (base en el cañón u=0, punta u=1) con borde turbulento
    const cj = cv(128, 64), xj = cj.getContext('2d'), im = xj.createImageData(128, 64);
    for (let py = 0; py < 64; py++) for (let px = 0; px < 128; px++) {
      const u = px / 127, y = (py / 63) * 2 - 1, wp = 0.78 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 0.9), n = 0.5 + 0.5 * Math.sin(u * 23 + y * 7) * Math.sin(u * 11 - y * 5);
        const dd = wp > 0.001 ? Math.abs(y + (n - 0.5) * 0.25 * u) / wp : 9, a = Math.pow(Math.max(0, 1 - dd), 0.9) * Math.pow(1 - u, 0.8), h = Math.max(0, 1 - dd * 1.4) * (1 - u * 0.8), i = (py * 128 + px) * 4;
      im.data[i] = 255; im.data[i + 1] = 255 * (0.35 + 0.6 * h * h); im.data[i + 2] = 255 * (0.05 + 0.65 * Math.pow(h, 3)); im.data[i + 3] = 255 * Math.min(1, a * 1.15);
    }
    xj.putImageData(im, 0, 0);
    // resplandor y humito
    const cg = cv(64, 64), xg = cg.getContext('2d'), gg = xg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,200,120,1)'); gg.addColorStop(0.4, 'rgba(255,130,40,0.45)'); gg.addColorStop(1, 'rgba(255,80,10,0)'); xg.fillStyle = gg; xg.fillRect(0, 0, 64, 64);
    const cw = cv(64, 64), xw = cw.getContext('2d'), iw = xw.createImageData(64, 64);
    for (let py = 0; py < 64; py++) for (let px = 0; px < 64; px++) {
      const x = px / 31.5 - 1, y = py / 31.5 - 1, r = Math.hypot(x, y), n = 0.55 + 0.45 * Math.sin(x * 5.1 + 1.3) * Math.cos(y * 4.3 - 0.7) * Math.sin((x + y) * 3.2), i = (py * 64 + px) * 4;
      iw.data[i] = iw.data[i + 1] = iw.data[i + 2] = 215; iw.data[i + 3] = 255 * Math.pow(Math.max(0, 1 - r), 1.3) * n;
    }
    xw.putImageData(iw, 0, 0);
    const add = (map) => new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending });
    FX = {
      star: mkTex(cs), jet: mkTex(cj), glow: mkTex(cg), wisp: mkTex(cw),
      starM: () => add(FX.star), glowM: () => add(FX.glow),
      jetM: new THREE.MeshBasicMaterial({ map: mkTex(cj), transparent: true, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
      jetGeo: (() => { const q = new THREE.PlaneGeometry(0.2, 0.075); q.translate(0.1, 0, 0); q.rotateY(Math.PI / 2); return q; })(),   // largo hacia −Z, base en la boca
      pool: [], tick: null,
    };
    return FX;
  }
  // humito del cañón: bocanadas chicas que suben y se desvanecen (viven en la escena donde esté el arma; hay un pozo compartido)
  const _wv = new THREE.Vector3();
  function wispBurst(muzzle, S) {
    let top = muzzle; while (top.parent) top = top.parent;
    if (!top.isScene) return;
    muzzle.getWorldPosition(_wv);
    const F = fxInit(), now = performance.now();
    for (let k = 0; k < 4; k++) {
      let w = F.pool.find((q) => !q.on && q.sp.parent === top);
      if (!w) {
        if (F.pool.length >= 24) w = F.pool.find((q) => !q.on); if (!w) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: F.wisp, color: 0xb9b9bd, transparent: true, opacity: 0, depthWrite: false, fog: false })); sp.renderOrder = 5; w = { sp, on: false }; F.pool.push(w); }
        if (w.sp.parent !== top) { if (w.sp.parent) w.sp.parent.remove(w.sp); top.add(w.sp); }
      }
      w.on = true; w.t0 = now + k * 22; w.life = 650 + Math.random() * 450; w.S = S;
      w.p0 = _wv.clone(); w.vx = (Math.random() - 0.5) * 0.12; w.vz = (Math.random() - 0.5) * 0.12; w.vy = 0.1 + Math.random() * 0.12; w.sp.visible = false; w.sp.material.rotation = Math.random() * 6.28;
    }
    if (!F.tick) F.tick = requestAnimationFrame(wispStep);
  }
  function wispStep() {
    const F = FX, now = performance.now(); let any = false;
    for (const w of F.pool) {
      if (!w.on) continue;
      const a = (now - w.t0) / w.life;
      if (a < 0) { any = true; continue; }
      if (a >= 1) { w.on = false; w.sp.visible = false; continue; }
      any = true; const e = a * (2 - a), sec = (now - w.t0) / 1000;
      w.sp.visible = true; w.sp.position.set(w.p0.x + w.vx * sec, w.p0.y + w.vy * sec * (0.6 + e), w.p0.z + w.vz * sec);
      w.sp.scale.setScalar((0.035 + e * 0.13) * w.S); w.sp.material.opacity = 0.34 * Math.pow(1 - a, 1.4) * Math.min(1, a * 10);
    }
    F.tick = any ? requestAnimationFrame(wispStep) : null;
  }

  const box = (g, w, h, d, c, x, y, z, t, rx, rz) => {
    const m = Toon.box(w, h, d, c, t === undefined ? 0.0022 : t); m.position.set(x, y, z);
    if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; g.add(m); return m;
  };
  const cyl = (g, r, len, c, x, y, z, axis, t) => {          // cilindro alineado a un eje ('z' = largo hacia el cañón, 'x' = botón lateral)
    const geo = new THREE.CylinderGeometry(r, r, len, 12);
    if (axis === 'z') geo.rotateX(Math.PI / 2); else if (axis === 'x') geo.rotateZ(Math.PI / 2);
    const m = Toon.make(geo, c, t === undefined ? 0.0016 : t); m.position.set(x, y, z); g.add(m); return m;
  };

  function build(o) {
    o = o || {};
    const S = o.scale || 1, root = new THREE.Group(), g = new THREE.Group();
    root.add(g); g.scale.setScalar(S);

    // ---- corredera (gunmetal) con filo más claro arriba
    box(g, 0.034, 0.038, 0.205, SLIDE, 0, 0.036, -0.012);
    box(g, 0.028, 0.006, 0.2, SLIDE_HI, 0, 0.057, -0.012, 0.001);                 // lomo brillante
    for (let k = 0; k < 6; k++) box(g, 0.0365, 0.03, 0.0032, DARK, 0, 0.036, 0.052 + k * 0.0072, 0.0005);   // estrías traseras
    box(g, 0.0366, 0.012, 0.03, DARK, 0, 0.04, -0.04, 0.0005);                    // ventana de extracción oscura
    // ---- miras
    box(g, 0.006, 0.011, 0.012, DARK, -0.009, 0.0645, 0.088, 0.0012);             // alza (dos postes)
    box(g, 0.006, 0.011, 0.012, DARK, 0.009, 0.0645, 0.088, 0.0012);
    box(g, 0.0075, 0.011, 0.012, DARK, 0, 0.0645, -0.105, 0.0012);                // punto de mira
    box(g, 0.0035, 0.0035, 0.0035, 0xf1f1e8, 0, 0.0672, -0.1056, 0);              // puntito blanco
    // ---- cañón que asoma
    cyl(g, 0.0095, 0.03, DARK, 0, 0.036, -0.122, 'z');
    cyl(g, 0.0052, 0.032, 0x000000, 0, 0.036, -0.1225, 'z', 0);
    // ---- marco (con riel adelante) y guardamonte
    box(g, 0.03, 0.03, 0.15, FRAME, 0, 0.004, -0.045);
    box(g, 0.032, 0.012, 0.115, LIGHT, 0, -0.012, -0.065, 0.0015);                // riel inferior
    box(g, 0.016, 0.006, 0.07, FRAME, 0, -0.037, -0.017);                         // guardamonte (fondo)
    box(g, 0.016, 0.034, 0.007, FRAME, 0, -0.022, -0.051);                        // guardamonte (frente)
    box(g, 0.008, 0.022, 0.007, DARK, 0, -0.019, -0.016, 0.0012, 0.26);           // gatillo
    // ---- botones laterales (3 en la referencia) y palancas
    [-0.018, 0.018].forEach((x) => {
      cyl(g, 0.0052, 0.004, 0x3c4048, x, 0.0, 0.008, 'x', 0.0012); cyl(g, 0.0052, 0.004, 0x3c4048, x, 0.0, -0.008, 'x', 0.0012);
    });
    cyl(g, 0.0052, 0.004, 0x3c4048, 0.018, 0.014, 0.0, 'x', 0.0012);
    box(g, 0.004, 0.009, 0.03, SLIDE_HI, -0.0175, 0.009, 0.036, 0.0012);          // palanca de seguro (lado izq)
    box(g, 0.004, 0.009, 0.03, SLIDE_HI, 0.0175, 0.009, 0.036, 0.0012);
    box(g, 0.02, 0.012, 0.014, FRAME, 0, 0.026, 0.092, 0.0015);                   // cola de castor
    // ---- linterna táctica bajo el cañón
    const lg = new THREE.Group(); lg.position.set(0, -0.032, -0.085); g.add(lg);
    box(lg, 0.016, 0.01, 0.05, DARK, 0, 0.014, -0.0, 0.0012);                     // montura
    cyl(lg, 0.0155, 0.07, 0x363a42, 0, 0, -0.01, 'z');                            // cuerpo
    cyl(lg, 0.0175, 0.014, 0x23262b, 0, 0, -0.052, 'z');                          // cabezal
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(lg, 0.0045, 0.0045, 0.012, 0x23262b, Math.cos(a) * 0.0185, Math.sin(a) * 0.0185, -0.06, 0.0008); }   // dientes del bisel
    lensMat = lensMat || new THREE.MeshBasicMaterial({ color: 0xcfe6ff, fog: false });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 14), lensMat); lens.rotation.y = Math.PI; lens.position.set(0, 0, -0.0595); lg.add(lens);
    // ---- empuñadura (inclinada hacia atrás) + cargador
    const gp = new THREE.Group(); gp.position.set(0, -0.012, 0.047); gp.rotation.x = -0.2; g.add(gp);
    box(gp, 0.03, 0.112, 0.05, GRIP, 0, -0.054, 0);
    box(gp, 0.0325, 0.078, 0.034, GRIP_PANEL, 0, -0.057, 0.001, 0.0014);          // paneles laterales
    for (let k = 0; k < 5; k++) box(gp, 0.0332, 0.0032, 0.032, GRIP, 0, -0.03 - k * 0.0135, 0.001, 0.0006);   // textura
    box(gp, 0.033, 0.013, 0.058, 0x2a2d33, 0, -0.117, 0.003);                    // base del cargador (más ancha)
    box(gp, 0.0335, 0.004, 0.02, 0xc23a30, 0, -0.117, 0.03, 0.0005);           // marquita roja
    box(gp, 0.02, 0.014, 0.01, GRIP, 0, -0.005, 0.029, 0.0012);                  // cola de empuñadura

    // ---- boca del cañón + fogonazo (oculto)
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.036 * S, -0.138 * S); root.add(muzzle);
    const F = fxInit();
    const flash = new THREE.Group(); flash.visible = false; muzzle.add(flash);
    const glow = new THREE.Sprite(F.glowM()); glow.scale.setScalar(0.5); glow.material.opacity = 0.55; glow.position.z = -0.03; glow.renderOrder = 10;
    const jetA = new THREE.Mesh(F.jetGeo, F.jetM), jetB = new THREE.Mesh(F.jetGeo, F.jetM); jetB.rotation.z = Math.PI / 2; jetA.renderOrder = jetB.renderOrder = 11;
    const star = new THREE.Sprite(F.starM()); star.scale.setScalar(0.27); star.position.z = -0.012; star.renderOrder = 12;
    flash.add(glow, jetA, jetB, star); flash.scale.setScalar(S);
    // cada disparo (flash.visible pasa a true) cambia al azar el giro, el tamaño y el largo del chorro, y suelta humito; los que ya lo usan no cambian
    let vis = false;
    Object.defineProperty(flash, 'visible', {
      configurable: true, enumerable: true, get() { return vis; },
      set(v) {
        v = !!v; if (v && !vis) {
          star.material.rotation = Math.random() * 6.283; star.scale.setScalar(0.22 + Math.random() * 0.1);
          const jl = 0.8 + Math.random() * 0.5; jetA.scale.set(1, 0.9 + Math.random() * 0.3, jl); jetB.scale.set(1, 0.9 + Math.random() * 0.3, jl); jetA.rotation.z = (Math.random() - 0.5) * 0.5; jetB.rotation.z = Math.PI / 2 + (Math.random() - 0.5) * 0.5;
          glow.material.opacity = 0.4 + Math.random() * 0.25; wispBurst(muzzle, S);
        }
        vis = v;
      },
    });
    root.userData.muzzle = muzzle; root.userData.flash = flash; root.userData.S = S;
    return root;
  }
  return { build };
})();
window.Pistol = Pistol;
