// ═══ MOTOR · vehicles · 01/04 ═══ contiene: Vehicles, shp, extr, vs, vr, pick, cTex, DARK ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

