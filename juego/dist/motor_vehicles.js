// vehicles.js — TODOS los vehículos del juego (v24).
// Vehicles.build(tipo, color, opciones) -> THREE.Group con el FRENTE hacia +X y 1 unidad = 1 metro.
//   tipo:   'pickup' (camioneta doble cabina, la de la referencia) | 'sedan' | 'hatch' | 'van'
//   color:  color de la pintura (la camioneta lleva además la franja blanca)
//   opciones:
//     driver: true            -> un conductor (y a veces un acompañante) viaja dentro. SIN esto el vehículo está vacío (estacionado).
//     people: [{seat, shirt, hair, shout, sc}]  -> ocupantes a medida (seat: 'driver' | 'front' | 'rearL' | 'rearR')
//     bsu: true               -> letras «BSU» verdes en la franja (camioneta de Benja)
//     plate: 'RYA-724'        -> patente (si no se indica, se genera una distinta para cada vehículo)
//     rust: 0..1              -> cantidad de óxido (por defecto 0: limpios; solo la camioneta BSU de Benja lo usa)
const Vehicles = (() => {
  // ---------- utilidades ----------
  const shp = (cmds) => { const s = new THREE.Shape(); cmds.forEach((c) => { if (c[0] === 'm') s.moveTo(c[1], c[2]); else if (c[0] === 'l') s.lineTo(c[1], c[2]); else s.quadraticCurveTo(c[1], c[2], c[3], c[4]); }); return s; };
  const extr = (cmds, depth, bev) => { const g = new THREE.ExtrudeGeometry(shp(cmds), { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g; };
  // generador propio (no toca la semilla del mundo)
  let vs = 20260;
  const vr = () => (vs = (vs * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(vr() * a.length)];
  const cTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

  const DARK = 0x1b1f24, STEEL = 0x8a9096, CHROME = 0xaab2ba, TIRE = 0x1a1918, BUMP = 0x3b3d42, WHITE = 0xdad7cb, GLASS = 0x7fb6d4;
  const SHIRTS = [0xc69aff, 0xf2c230, 0x5aa2e0, 0xe8e8e8, 0xd24a43, 0x6fbf73, 0xe58a2e, 0x8a8f99];
  const HAIRS = [0x3b2616, 0x5a3b1f, 0x16120f, 0x8a6a3a, 0xb8b0a0];

  // ---------- texturas (se crean una sola vez) ----------
  let rustT = null, glassM = null;
  const decalMat = (map) => { const m = Toon.mat(0xffffff, map); m.transparent = true; m.alphaTest = 0.12; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; };
  const rustMat = () => {
    if (!rustT) {
      let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      rustT = cTex(256, 128, (g, w, h) => {
        for (let i = 0; i < 52; i++) {
          const x = r() * w, y = r() * h, rad = 3 + r() * 13;
          g.fillStyle = ['#8a4a24', '#a8602e', '#5e3519'][i % 3]; g.globalAlpha = 0.55 + r() * 0.35;
          g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, rr = rad * (0.55 + r() * 0.7); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); } g.closePath(); g.fill();
          if (r() < 0.4) g.fillRect(x - 1, y, 2 + r() * 2, 10 + r() * 28);   // chorreados
        }
        g.globalAlpha = 1;
      });
    }
    return decalMat(rustT);
  };
  // vidrio transparente: deja ver a los ocupantes
  const glass = () => { if (!glassM) { glassM = Toon.mat(GLASS).clone(); glassM.transparent = true; glassM.opacity = 0.3; glassM.depthWrite = false; } return glassM; };
  const plates = {};
  const plateMat = (txt) => plates[txt] || (plates[txt] = new THREE.MeshBasicMaterial({ map: cTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ecebe4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d2026'; g.lineWidth = 8; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#14171c'; g.font = 'bold 66px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4);
  }) }));
  let bsuT = null;
  const bsuMat = () => {
    if (!bsuT) bsuT = cTex(256, 128, (g, w, h) => {
      g.save(); g.translate(w / 2, h / 2); g.transform(1, 0, -0.2, 1, 0, 0);
      g.font = '900 96px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 7; g.strokeStyle = '#0e4a1f'; g.strokeText('BSU', 0, 6); g.fillStyle = '#1f9a3e'; g.fillText('BSU', 0, 6); g.restore();
    });
    return decalMat(bsuT);
  };
  const nextPlate = () => { const L = 'ABCDEFGHJKLMNPRSTUVXZ'; return L[Math.floor(vr() * L.length)] + L[Math.floor(vr() * L.length)] + L[Math.floor(vr() * L.length)] + '-' + (100 + Math.floor(vr() * 900)); };

  // ---------- perfiles de los carros (vista lateral, frente = +X) ----------
  const TYPES = {
    sedan: { body: [['m',-2.1,.3],['l',2,.3],['q',2.28,.3,2.28,.55],['q',2.28,.76,2.05,.82],['l',.9,.94],['l',-1.25,.94],['l',-1.95,.9],['q',-2.27,.84,-2.27,.6],['q',-2.27,.32,-2.1,.3]],
             cab: [['m',.95,.92],['q',.55,1.2,.38,1.42],['l',-.9,1.44],['q',-1.3,1.2,-1.55,.92]], roof: [1.3,-.26,1.5],
             pil: [[.665,1.17,.76,-.72],[-1.225,1.18,.83,.674]], bx: -.3, front: 2.33, rear: -2.34, axle: 1.35, seams: [.85,-.3,-1.4], mir: [.62,1.0],
             seat: .12, rear2: -.95, dash: .8, wheel: .56, hip: .8, sc: .66 },
    hatch: { body: [['m',-1.95,.3],['l',2,.3],['q',2.28,.3,2.28,.55],['q',2.28,.76,2.05,.82],['l',.9,.94],['l',-1.8,.96],['q',-2.1,.9,-2.1,.6],['q',-2.1,.34,-1.95,.3]],
             cab: [['m',.95,.94],['q',.55,1.22,.4,1.45],['l',-1.35,1.5],['q',-1.85,1.2,-2,.95]], roof: [1.8,-.5,1.56],
             pil: [[.675,1.19,.76,-.72],[-1.675,1.225,.85,.70]], bx: -.5, front: 2.33, rear: -2.17, axle: 1.3, seams: [.85,-.5,-1.55], mir: [.62,1.0],
             seat: .08, rear2: -1.1, dash: .8, wheel: .56, hip: .8, sc: .66 },
    van:   { body: [['m',-2.2,.32],['l',2,.32],['q',2.3,.32,2.3,.6],['l',2.3,.9],['q',2.25,1.0,2.05,1.05],['l',1.1,1.1],['l',-2.1,1.1],['q',-2.25,1.1,-2.25,.95],['l',-2.25,.5],['q',-2.25,.34,-2.2,.32]],
             upper: [['m',.2,1.1],['l',.2,1.9],['l',-2,1.9],['q',-2.15,1.9,-2.15,1.75],['l',-2.15,1.1]],
             cabGlass: [['m',1.1,1.1],['l',.75,1.78],['l',.2,1.78],['l',.2,1.1]],
             pil: [], bx: .2, front: 2.37, rear: -2.32, axle: 1.5, seams: [1.0,.2,-1.4], mir: [1.0,1.4],
             seat: .55, rear2: null, dash: 1.0, wheel: .9, hip: .95, sc: .72 },
  };

  // ---------- gente ----------
  // origen = la cadera, mira hacia +Z local (se gira para mirar al frente del vehículo).
  // opts: { shout, driver, d (distancia al volante), style: 'short'|'long'|'cap', skin }
  const SKINS = [0xe0a074, 0xb9805a, 0xf0b090, 0xc68a5c, 0xd9a07a];
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function limb(g, a, b, t, color) {   // caja de a a b (brazo / antebrazo)
    const len = a.distanceTo(b), m = Toon.box(t, t, len, color, 0.006);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V3(0, 0, 1), b.clone().sub(a).normalize());
    g.add(m); return m;
  }
  function person(sc, shirt, hair, opts) {
    const o = opts || {}, look = o.look, E = look ? 1.55 : 1, p = new THREE.Group(), h = 0.5 * sc, skin = o.skin || pick(SKINS), style = look === 'esposa' ? 'long' : look === 'benja' ? 'benja' : (o.style || pick(['short', 'short', 'long', 'cap']));   // v125: look = 'benja' | 'esposa' (diseños de referencia)
    const plain = (geo, color) => new THREE.Mesh(geo, Toon.mat(color));
    const ball = (r, color, x, y, z, sx, sy, sz) => { const m = plain(new THREE.SphereGeometry(r, 8, 6), color); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); p.add(m); return m; };
    const dk = (r, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5), new THREE.MeshBasicMaterial({ color: 0x15110e })); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); p.add(m); return m; };
    // torso, hombros, cuello y cinturón de seguridad
    const torso = Toon.box(0.4 * sc, h, 0.25 * sc, shirt, 0.012); torso.position.y = h / 2; p.add(torso);
    [-1, 1].forEach((sd) => ball(0.075 * sc, shirt, sd * 0.2 * sc, h * 0.9, 0, 1, 1, 1));
    const neck = plain(new THREE.CylinderGeometry(0.05 * sc, 0.055 * sc, 0.09 * sc, 8), skin); neck.position.y = h + 0.03 * sc; p.add(neck);
    if (o.driver || o.belt) { const bt = limb(p, V3(0.17 * sc, h * 0.95, 0.135 * sc), V3(-0.12 * sc, h * 0.06, 0.135 * sc), 0.035 * sc, 0x1b1d21); bt.scale.y = 0.4; }
    // cabeza con cara
    const hy = h + 0.17 * sc, head = Toon.make(new THREE.SphereGeometry(0.16 * sc, 12, 10), skin, 0.012); head.position.y = hy; p.add(head);
    [-1, 1].forEach((sd) => {
      ball(0.035 * sc, skin, sd * 0.158 * sc, hy - 0.005 * sc, 0, 0.6, 1, 1);                                   // orejas
      ball(0.03 * sc * E, look === 'benja' ? 0xf6dede : 0xffffff, sd * 0.06 * sc, hy + 0.02 * sc, 0.14 * sc, 1, 1.1, 0.5);                         // ojos (blanco)
      dk(0.016 * sc * E, sd * 0.06 * sc, hy + 0.02 * sc, 0.158 * sc, 1, 1, 0.6);                                     // pupila
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.013 * sc, 0.01 * sc), new THREE.MeshBasicMaterial({ color: 0x2a1c12 }));
      br.position.set(sd * 0.06 * sc, hy + (o.shout ? 0.085 : 0.07) * sc, 0.15 * sc); br.rotation.z = sd * (o.shout ? -0.35 : 0.08); p.add(br);   // cejas
    });
    if (look) { const ns = Toon.make(new THREE.SphereGeometry(0.034 * sc, 8, 6), look === 'esposa' ? 0xf8f0e2 : 0xb87a66, 0.008); ns.position.set(0, hy - 0.02 * sc, 0.158 * sc); p.add(ns); }   // nariz redonda con contorno
    else ball(0.028 * sc, skin === 0xf0b090 ? 0xe09a7a : 0xc78a5e, 0, hy - 0.012 * sc, 0.16 * sc, 1, 1, 0.9);       // nariz
    if (o.shout) dk(0.035 * sc, 0, hy - 0.075 * sc, 0.145 * sc, 1, 1.25, 0.6);                                   // boca abierta
    else { const sm = new THREE.Mesh(new THREE.TorusGeometry(0.036 * sc, 0.007 * sc, 4, 8, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5a1f1a })); sm.position.set(0, hy - (look ? 0.078 : 0.05) * sc, 0.147 * sc); sm.rotation.z = look ? 0 : Math.PI; p.add(sm); }   // sonrisa leve
    // pelo
    if (style === 'cap') {
      const cc = pick(SHIRTS);
      const dome = Toon.make(new THREE.SphereGeometry(0.172 * sc, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), cc, 0.01); dome.position.set(0, hy + 0.025 * sc, -0.005 * sc); p.add(dome);
      const brim = Toon.box(0.2 * sc, 0.016 * sc, 0.12 * sc, cc, 0.006); brim.position.set(0, hy + 0.05 * sc, 0.17 * sc); brim.rotation.x = 0.15; p.add(brim);
    } else if (style === 'benja') {   // pelo castaño rizado: bolitas alrededor + rodete arriba + flequillo de rulos
      const hb = Toon.make(new THREE.SphereGeometry(0.17 * sc, 10, 8), hair, 0.01); hb.scale.y = 0.78; hb.position.set(0, hy + 0.055 * sc, -0.03 * sc); p.add(hb);
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, c = Toon.make(new THREE.SphereGeometry(0.075 * sc, 7, 6), hair, 0.008); c.position.set(Math.sin(a) * 0.13 * sc, hy + (0.12 + (k % 2) * 0.025) * sc, Math.cos(a) * 0.12 * sc - 0.04 * sc); p.add(c); }
      const bun = Toon.make(new THREE.SphereGeometry(0.1 * sc, 8, 6), hair, 0.01); bun.position.set(0, hy + 0.22 * sc, -0.02 * sc); p.add(bun);
      [-1, 0, 1].forEach((i) => { const pf = Toon.make(new THREE.SphereGeometry(0.058 * sc, 7, 6), hair, 0.008); pf.position.set(i * 0.075 * sc, hy + 0.125 * sc, 0.105 * sc); p.add(pf); });
    } else {
      const hr = Toon.make(new THREE.SphereGeometry(0.175 * sc, 10, 8), hair, 0.01); hr.scale.y = 0.72; hr.position.set(0, hy + 0.06 * sc, -0.025 * sc); p.add(hr);
      const fr = Toon.box(0.27 * sc, 0.05 * sc, 0.07 * sc, hair, 0.006); fr.position.set(0, hy + 0.115 * sc, 0.1 * sc); p.add(fr);                     // flequillo
      if (style === 'long') {
        const bk = Toon.box(0.31 * sc, 0.34 * sc, 0.07 * sc, hair, 0.008); bk.position.set(0, hy - 0.08 * sc, -0.13 * sc); p.add(bk);
        [-1, 1].forEach((sd) => { const lk = Toon.box(0.05 * sc, 0.2 * sc, 0.1 * sc, hair, 0.006); lk.position.set(sd * 0.15 * sc, hy - 0.04 * sc, -0.03 * sc); p.add(lk); });
      }
    }
    // brazos de dos tramos con manos
    [-1, 1].forEach((sd) => {
      const S = V3(sd * 0.2 * sc, h * 0.9, 0.0);
      let H;
      if (o.driver && o.d) H = V3(sd * 0.125, 0.42, o.d - 0.01);                           // manos en el volante (9 y 3)
      else if (o.shout) H = V3(sd * 0.27 * sc, h * 1.2, 0.34 * sc);                         // gritando: brazos arriba
      else H = V3(sd * 0.13 * sc, 0.1 * sc, 0.2 * sc);                                      // acompañante: manos en el regazo
      const E = S.clone().add(H).multiplyScalar(0.5).add(V3(sd * 0.06 * sc, -0.09 * sc, -0.02 * sc));
      limb(p, S, E, 0.09 * sc, shirt); limb(p, E, H, 0.075 * sc, shirt);
      ball(0.04 * sc, skin, H.x, H.y, H.z, 1, 1, 1);
      const lg = Toon.box(0.13 * sc, 0.13 * sc, 0.4 * sc, 0x2a3140, 0.008); lg.position.set(sd * 0.11 * sc, 0.04 * sc, 0.2 * sc); p.add(lg);   // piernas
    });
    p.rotation.y = Math.PI / 2;
    return p;
  }

  // ---------- partes comunes ----------
  function mk(g) {
    const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    const bx = (w, h, d, color, x, y, z, t) => add(Toon.box(w, h, d, color, t === undefined ? 0.02 : t), x, y, z);
    const flat = (mat, w, h, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.set(rx || 0, ry || 0, 0); return add(m, x, y, z); };
    const lamp = (w, h, d, color, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })), x, y, z);
    return { add, bx, flat, lamp };
  }

  function wheel(g, ax, z, R, W, big) {
    const w = new THREE.Group(); w.position.set(ax, R, z); g.add(w);
    const tg = new THREE.CylinderGeometry(R, R, W, 20); tg.rotateX(Math.PI / 2); w.add(Toon.make(tg, TIRE, 0.014));
    [-1, 1].forEach((f) => { const t = new THREE.Mesh(new THREE.TorusGeometry(R * 0.83, big ? 0.045 : 0.03, 6, 18), Toon.mat(0x0f0f0f)); t.position.z = f * W * 0.5; w.add(t); });   // costados del neumático
    const rg = new THREE.CylinderGeometry(R * 0.6, R * 0.6, W + 0.03, 16); rg.rotateX(Math.PI / 2); w.add(new THREE.Mesh(rg, Toon.mat(STEEL)));
    [-1, 1].forEach((f) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(R * 0.6, 0.03, 6, 16), Toon.mat(CHROME)); t.position.z = f * (W / 2 + 0.01); w.add(t);
      const hg = new THREE.CylinderGeometry(R * 0.2, R * 0.2, 0.05, 10); hg.rotateX(Math.PI / 2); const hub = new THREE.Mesh(hg, Toon.mat(DARK)); hub.position.z = f * (W / 2 + 0.03); w.add(hub);
    });
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(R * 1.1, 0.04, W + 0.04), Toon.mat(DARK)); sp.rotation.z = k * Math.PI / 4; w.add(sp); }
    return w;
  }

  // ocupantes
  function seatPos(cfg, seat) {
    const z = (seat === 'driver' || seat === 'rearL') ? -0.42 : 0.42;
    const x = (seat === 'driver' || seat === 'front') ? cfg.seat : cfg.rear2;
    return x == null ? null : [x, z];
  }
  function addPeople(g, cfg, list) {
    g.userData.people = [];   // v144: la trama puede ocultarlos cuando bajan del vehículo
    list.forEach((o) => {
      const sp = seatPos(cfg, o.seat); if (!sp) return;
      const p = person(o.sc || cfg.sc, o.shirt, o.hair, { shout: o.shout, look: o.look, skin: o.skin, driver: o.seat === 'driver', belt: o.seat === 'front', d: cfg.wheel - cfg.seat }); p.position.set(sp[0], cfg.hip, sp[1]); g.add(p); g.userData.people.push(p);
    });
  }
  function resolvePeople(o) {
    if (o.people) return o.people;
    if (!o.driver) return [];
    const l = [{ seat: 'driver', shirt: pick(SHIRTS), hair: pick(HAIRS) }];
    if (vr() < 0.35) l.push({ seat: 'front', shirt: pick(SHIRTS), hair: pick(HAIRS) });
    return l;
  }

  // asientos, tablero y volante
  function interior(m, cfg, withRear) {
    const SEAT = 0x3a3b40, g0 = { add: (o) => m.add(o, o.position.x, o.position.y, o.position.z) };
    [-0.42, 0.42].forEach((z) => {
      m.bx(0.5, 0.14, 0.5, SEAT, cfg.seat, cfg.hip - 0.12, z, 0.01);
      m.bx(0.1, 0.6, 0.5, SEAT, cfg.seat - 0.3, cfg.hip + 0.14, z, 0.01);
      m.bx(0.07, 0.14, 0.2, SEAT, cfg.seat - 0.3, cfg.hip + 0.5, z, 0.008);
    });
    if (withRear && cfg.rear2 != null) {
      m.bx(0.5, 0.14, 1.5, SEAT, cfg.rear2, cfg.hip - 0.12, 0, 0.01);
      m.bx(0.1, 0.55, 1.5, SEAT, cfg.rear2 - 0.3, cfg.hip + 0.12, 0, 0.01);
    }
    m.bx(0.45, 0.12, 1.5, 0x34363b, cfg.dash, cfg.hip + 0.17, 0, 0.01);   // tablero bajo: no tapa el parabrisas
    // volante: aro fino, 3 rayos, centro y columna; inclinado hacia el conductor
    const wy = cfg.hip + 0.42, WR = 0.135, wg = new THREE.Group(), wi = new THREE.Group();
    wg.position.set(cfg.wheel, wy, -0.42); wi.rotation.y = Math.PI / 2; wg.add(wi);
    wi.add(Toon.make(new THREE.TorusGeometry(WR, 0.017, 6, 20), 0x15161a, 0.004));
    [Math.PI / 2 + Math.PI, Math.PI / 6, Math.PI * 5 / 6].forEach((an) => { const sp = Toon.box(WR * 0.95, 0.022, 0.02, 0x1d1e22, 0.003); sp.position.set(Math.cos(an) * WR * 0.5, Math.sin(an) * WR * 0.5, 0); sp.rotation.z = an; wi.add(sp); });
    const hubG = new THREE.CylinderGeometry(0.036, 0.036, 0.035, 10); hubG.rotateX(Math.PI / 2); wi.add(Toon.make(hubG, 0x2b2d33, 0.004));
    wg.rotation.z = -0.55; g0.add(wg);
    const colm = Toon.box(0.26, 0.045, 0.045, 0x1d1e22, 0.004); colm.position.set(cfg.wheel + 0.12, wy - 0.1, -0.42); colm.rotation.z = -0.5; g0.add(colm);   // columna de dirección
  }

  // faros, luces, parrilla, parachoques y patentes de un carro
  function details(m, T, plate, rust) {
    [-1, 1].forEach((s) => {
      m.lamp(0.07, 0.17, 0.38, 0xffe9a0, T.front - 0.02, 0.74, s * 0.62);                 // faro
      m.bx(0.09, 0.23, 0.45, 0x1b1d20, T.front - 0.045, 0.74, s * 0.62, 0.01);            // marco del faro
      m.lamp(0.06, 0.07, 0.16, 0xff9a2a, T.front - 0.02, 0.55, s * 0.74);                 // giro naranja
      m.lamp(0.06, 0.2, 0.4, 0xc8262c, T.rear + 0.03, 0.74, s * 0.6);                     // luz trasera
    });
    m.bx(0.05, 0.2, 0.7, 0x16171a, T.front, 0.66, 0, 0.01);                               // parrilla
    [0.6, 0.66, 0.72].forEach((y) => m.bx(0.03, 0.025, 0.66, 0x55575c, T.front + 0.02, y, 0, 0.003));
    m.bx(0.16, 0.14, 1.66, BUMP, T.front - 0.02, 0.4, 0, 0.015);                          // parachoques
    m.bx(0.14, 0.13, 1.62, BUMP, T.rear + 0.02, 0.44, 0, 0.015);
    const pf = m.flat(plateMat(plate), 0.46, 0.23, T.front + 0.075, 0.42, 0, Math.PI / 2);
    const pr = m.flat(plateMat(plate), 0.46, 0.23, T.rear - 0.06, 0.47, 0, -Math.PI / 2);
    if (rust > 0) {
      const rm = rustMat();
      [-1, 1].forEach((s) => m.flat(rm, 3.8, 0.5, 0, 0.62, s * 0.905, s > 0 ? 0 : Math.PI));  // costados oxidados
      m.flat(rm, 0.9, 0.3, T.front + 0.09, 0.4, 0, Math.PI / 2);
    }
  }

  // =====================================================================
  //  CARROS: sedán · hatchback · furgoneta
  // =====================================================================
  function buildCar(type, color, o) {
    const T = TYPES[type] || TYPES.sedan, g = new THREE.Group(), m = mk(g);
    const plate = o.plate || nextPlate(), rust = o.rust === undefined ? 0 : o.rust, paint = Toon.mat(color);
    g.add(Toon.make(extr(T.body, 1.62, 0.07), color, 0.025));                              // carrocería curva
    m.bx(4.1, 0.1, 1.5, DARK, 0, 0.27, 0);                                                  // piso
    if (type === 'van') {
      g.add(Toon.make(extr(T.upper, 1.56, 0.07), color, 0.025));                            // caja de carga pintada
      g.add(new THREE.Mesh(extr(T.cabGlass, 1.4, 0.05), glass()));                          // cabina de vidrio (se ve el conductor)
      m.bx(0.9, 0.07, 1.58, color, 0.6, 1.84, 0, 0.02);                                     // techo de la cabina
      const A = m.bx(0.07, 0.75, 0.07, color, 0.93, 1.44, 0.72, 0.01); A.rotation.z = 0.46; const A2 = m.bx(0.07, 0.75, 0.07, color, 0.93, 1.44, -0.72, 0.01); A2.rotation.z = 0.46;
      [-1, 1].forEach((s) => m.bx(1.3, 0.42, 0.02, GLASS, -0.9, 1.55, s * 0.8, 0.005));     // ventanas de atrás
    } else {
      g.add(new THREE.Mesh(extr(T.cab, 1.36, 0.07), glass()));                              // vidrios (cabina)
      m.bx(T.roof[0], 0.07, 1.58, color, T.roof[1], T.roof[2], 0, 0.02);                    // techo
      [-1, 1].forEach((s) => {
        T.pil.forEach((p) => { const q = m.bx(p[2], 0.06, 0.06, color, p[0], p[1], s * 0.745, 0.01); q.rotation.z = p[3]; });
        m.bx(0.07, 0.5, 0.06, color, T.bx, 1.18, s * 0.745, 0.01);                          // columna B
      });
    }
    [-1, 1].forEach((s) => {
      T.seams.forEach((x, i) => { m.bx(0.02, 0.5, 0.02, DARK, x, 0.64, s * 0.895, 0); if (i < 2) m.bx(0.16, 0.04, 0.03, CHROME, x + 0.28, 0.84, s * 0.905, 0.004); });
      m.bx(3.7, 0.07, 0.02, DARK, 0, 0.36, s * 0.89, 0);                                    // estribo
      m.bx(0.12, 0.09, 0.16, color, T.mir[0], T.mir[1], s * 0.95, 0.01); m.bx(0.05, 0.04, 0.12, DARK, T.mir[0], T.mir[1] - 0.02, s * 0.87, 0);
    });
    interior(m, T, type !== 'van');
    details(m, T, plate, rust);
    [-T.axle, T.axle].forEach((ax) => { m.add(Toon.make(new THREE.CylinderGeometry(0.38, 0.38, 1.8, 16), DARK, 0.01), ax, 0.37, 0).rotation.x = Math.PI / 2; [-1, 1].forEach((s) => wheel(g, ax, s * 0.8, 0.34, 0.26, false)); });
    addPeople(g, T, resolvePeople(o));
    return g;
  }

  // =====================================================================
  //  CAMIONETA DOBLE CABINA (diseño de la referencia BSU)
  //  largo ≈ 5.7 · ancho ≈ 1.9 · alto ≈ 2.0
  // =====================================================================
  const PK = { front: 2.6, rear: -2.6, seat: 0.55, rear2: -0.3, dash: 1.02, wheel: 0.88, hip: 1.0, sc: 0.85 };
  function buildPickup(color, o) {
    const g = new THREE.Group(), m = mk(g), W = 1.86, Z = 0.935;
    const plate = o.plate || nextPlate(), rust = o.rust === undefined ? 0 : o.rust;
    const rm = rust > 0 ? rustMat() : null, band = Toon.mat(WHITE);
    // chasis y piso
    m.bx(5.0, 0.22, 1.5, DARK, 0, 0.5, 0, 0.02);
    // carrocería: capó, cabina y caja
    m.bx(1.4, 0.6, W, color, 1.9, 0.93, 0, 0.025);
    // v125 · cabina HUECA (antes era un bloque macizo hasta la ventanilla: por dentro se veía una mesa verde y los asientos quedaban enterrados)
    [-1, 1].forEach((s) => m.bx(1.95, 0.6, 0.1, color, 0.225, 0.93, s * 0.88, 0.025));   // puertas
    m.bx(1.95, 0.05, W, 0x1b1c1f, 0.225, 0.66, 0, 0.01);                                  // piso de la cabina
    m.bx(0.1, 0.6, W, color, -0.7, 0.93, 0, 0.025);                                       // pared trasera de la cabina
    m.bx(1.2, 0.05, 1.3, color, 1.9, 1.245, 0, 0.015);                                       // leve joroba del capó
    // caja de carga abierta
    m.bx(1.85, 0.06, 1.7, 0x2a2b2e, -1.675, 0.78, 0, 0.01);
    [-1, 1].forEach((s) => {
      m.bx(1.85, 0.6, 0.1, color, -1.675, 0.93, s * 0.88, 0.02);
      m.bx(0.7, 0.28, 0.22, DARK, -1.65, 0.95, s * 0.7, 0.01);                              // pasarruedas dentro de la caja
    });
    m.bx(0.1, 0.6, W, color, -2.55, 0.93, 0, 0.02);                                          // compuerta
    m.bx(0.1, 0.5, 1.7, color, -0.8, 1.1, 0, 0.02);                                          // frente de la caja
    // cabina: vidrios transparentes + techo + columnas
    g.add(new THREE.Mesh(extr([['m', 1.2, 1.23], ['l', 0.78, 1.9], ['l', -0.55, 1.9], ['l', -0.7, 1.23]], 1.7, 0.05), glass()));
    m.bx(1.5, 0.08, 1.84, color, 0.1, 1.94, 0, 0.025);
    [-1, 1].forEach((s) => {
      const A = m.bx(0.07, 0.8, 0.07, color, 0.99, 1.56, s * 0.86, 0.01); A.rotation.z = 0.56;
      m.bx(0.08, 0.67, 0.07, color, 0.2, 1.57, s * 0.86, 0.01);                              // columna B
      const C = m.bx(0.08, 0.7, 0.07, color, -0.66, 1.57, s * 0.86, 0.01); C.rotation.z = -0.1;
      [1.0, 0.2, -0.68].forEach((x) => m.bx(0.02, 0.58, 0.02, DARK, x, 0.93, s * 0.94, 0));   // juntas de puertas
      [0.33, -0.5].forEach((x) => m.bx(0.17, 0.045, 0.045, DARK, x, 1.14, s * 0.96, 0.004));   // manijas
      // espejos grandes
      m.bx(0.07, 0.07, 0.18, DARK, 1.0, 1.4, s * 0.98, 0.004);
      m.bx(0.1, 0.24, 0.17, DARK, 1.0, 1.5, s * 1.06, 0.014);
    });
    // interior
    interior(m, PK, true);
    // franja blanca de los costados y compuerta (como la referencia) + óxido
    [-1, 1].forEach((s) => {
      const ry = s > 0 ? 0 : Math.PI;
      m.flat(band, 3.65, 0.34, -0.78, 0.93, s * (Z + 0.002), ry);
      if (o.bsu) m.flat(bsuMat(), 1.4, 0.7, -0.35, 0.93, s * (Z + 0.004), ry);
      if (rm) { m.flat(rm, 3.65, 0.62, -0.78, 0.93, s * (Z + 0.006), ry); m.flat(rm, 1.3, 0.62, 1.9, 0.93, s * (Z + 0.006), ry); }
      // pasarruedas: disco oscuro + arco
      [1.75, -1.65].forEach((ax) => {
        const d = new THREE.Mesh(new THREE.CircleGeometry(0.56, 20), Toon.mat(0x121316)); d.position.set(ax, 0.46, s * (Z + 0.01)); d.rotation.y = ry; g.add(d);
        const a = Toon.make(new THREE.TorusGeometry(0.58, 0.06, 6, 16, Math.PI), 0x232529, 0.01); a.position.set(ax, 0.46, s * (Z + 0.012)); a.rotation.y = ry; g.add(a);
      });
    });
    m.flat(band, 1.5, 0.34, -2.602, 0.93, 0, -Math.PI / 2);
    if (o.bsu) m.flat(bsuMat(), 1.3, 0.66, -2.604, 0.93, 0, -Math.PI / 2);
    if (rm) {
      m.flat(rm, 1.5, 1.7, 1.9, 1.256, 0, 0, -Math.PI / 2);                                  // capó
      m.flat(rm, 1.3, 1.7, 0.1, 1.98, 0, 0, -Math.PI / 2);                                   // techo
      m.flat(rm, 1.6, 0.6, -2.608, 0.93, 0, -Math.PI / 2);                                   // compuerta
    }
    // frente: parrilla ancha, faros enormes, giros y parachoques gris oxidado
    m.bx(0.1, 0.4, 0.84, 0x16171a, 2.6, 0.97, 0, 0.012);
    [0.88, 0.97, 1.06].forEach((y) => m.bx(0.04, 0.03, 0.8, 0x55575c, 2.65, y, 0, 0.003));
    [-1, 1].forEach((s) => {
      m.bx(0.12, 0.38, 0.5, 0x1b1d20, 2.58, 1.0, s * 0.7, 0.012);
      m.lamp(0.08, 0.3, 0.42, 0xffe9a0, 2.64, 1.0, s * 0.7);                                 // faro encendido
      m.lamp(0.08, 0.1, 0.22, 0xff9a2a, 2.64, 0.74, s * 0.72);                               // giro naranja
      m.lamp(0.08, 0.4, 0.17, 0xd62323, -2.61, 1.0, s * 0.86);                               // luz trasera roja
    });
    m.bx(0.34, 0.3, 2.0, BUMP, 2.72, 0.55, 0, 0.02);
    m.bx(0.34, 0.3, 2.0, BUMP, -2.72, 0.55, 0, 0.02);
    if (rm) { m.flat(rm, 1.9, 0.3, 2.9, 0.55, 0, Math.PI / 2); m.flat(rm, 1.9, 0.3, -2.9, 0.55, 0, -Math.PI / 2); m.flat(rm, 0.34, 1.9, 2.72, 0.705, 0, 0, -Math.PI / 2); }
    m.flat(plateMat(plate), 0.5, 0.25, 2.895, 0.52, 0, Math.PI / 2);
    m.flat(plateMat(plate), 0.5, 0.25, -2.895, 0.52, 0, -Math.PI / 2);
    // ruedas grandes todo terreno
    [1.75, -1.65].forEach((ax) => [-1, 1].forEach((s) => wheel(g, ax, s * 0.74, 0.46, 0.32, true)));
    addPeople(g, PK, resolvePeople(o));
    return g;
  }

  function build(type, color, opts) {
    const o = opts || {};
    return type === 'pickup' ? buildPickup(color === undefined ? 0x2fa64a : color, o) : buildCar(type, color, o);
  }
  // medidas útiles para colisiones: mitad del largo en X
  const halfLength = (type) => (type === 'pickup' ? 2.9 : 2.4);
  return { build, halfLength, person };
})();
