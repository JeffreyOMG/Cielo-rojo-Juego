// ═══ CAP 1 · MUNDO · ciudad_carros_y_edificios · 04/04 ═══ contiene: cityBuilding, lotBuilding, tallBuilding, prismGeo, tileMat, bHotel, bVilla, bTienda, bTorre, bApart, bGas ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- v110 · EDIFICIOS DE CIUDAD VARIADOS ----------
    // Además de los edificios genéricos (building), la ciudad tiene: HOTELES (marquesina, alfombra, cartel en el techo y bandera),
    // CASAS GRANDES con jardín, techo a dos aguas y porche, CASITAS en hilera, TIENDAS con cartel (banco, café, óptica, bar...),
    // TORRES DE OFICINAS de vidrio con antena, EDIFICIOS DE DEPARTAMENTOS con balcones y una GASOLINERA.
    // Misma convención que building(): frente = +z local, el cuerpo se extiende hacia −z, ry gira el conjunto.
    // Usan su propio generador de azar (cr) para no alterar la semilla del mundo (rnd).
    let _cs = 1130201; const cr = () => (_cs = (_cs * 16807) % 2147483647) / 2147483647;
    const cpick = (a) => a[Math.floor(cr() * a.length)];
    const cwp = (o, lx, lz) => { const r = o.ry || 0, c = Math.cos(r), s = Math.sin(r); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };   // punto local -> mundo
    // texturas de fachada: una baldosa de 1 tramo x 2 pisos que se repite (se fusionan igual que las de facTex)
    const _TB = {}, _TC = {};
    function tileMat(key, draw, bays, floors) {
      const base = _TB[key] || (_TB[key] = canvasTex(128, 256, draw)); base.wrapS = base.wrapT = THREE.RepeatWrapping;
      const ry = Math.max(1, floors / 2), k = key + '|' + bays + '|' + floors; let t = _TC[k];
      if (!t) { t = base.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(bays, ry); t.userData = t.userData || {}; t.userData.fac = { base, rx: bays, ry }; _TC[k] = t; }
      return Toon.mat(0xffffff, t);
    }
    const WALLS = { cream: '#ecd9bb', rose: '#f0c9b6', mint: '#cfe3d2', sun: '#f3e2a2', sky: '#cdd9e8', sand: '#dcc7a2', terra: '#d98a5b', lilac: '#d8cdf0', white: '#f1efe8', ocre: '#e1b96b', teal: '#8fb5b0', brick: '#b5654c' };
    // paletas cortas a propósito: cada combinación nueva de textura es otra llamada de dibujo por manzana
    const WFRAME = { cream: '#4a3a30', rose: '#4a3a30', mint: '#2f3a4a', sand: '#4a3a30', terra: '#f1f1ea', teal: '#f1f1ea', sun: '#5a4636', sky: '#2f3a4a', white: '#4a3a30' };
    const WSHUT = { cream: '#3f6b4a', rose: '#7a3b2e', mint: '#2f5f9a', sand: '#5b4630', terra: '#2f5f9a', teal: '#7a3b2e', sun: '#3f6b4a', sky: '#8a3f7a', white: '#2f5f9a' };
    const glassFill = (g, x, y, w, h, lit, glass) => {
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      if (lit) { gr.addColorStop(0, '#ffe6a8'); gr.addColorStop(1, '#f2b960'); } else { gr.addColorStop(0, glass || '#6f98b8'); gr.addColorStop(1, '#2f4a62'); }
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (!lit) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(x + 3, y + h - 3); g.lineTo(x + w * .45, y + 3); g.lineTo(x + w * .62, y + 3); g.lineTo(x + 12, y + h - 3); g.fill(); }
    };
    const tHotel = (wall, v) => (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128, lit = ((v >> f) & 1) === 1;
        g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, oy, 7, 128); g.fillRect(121, oy, 7, 128);
        g.fillStyle = '#3a3330'; g.fillRect(26, oy + 22, 76, 74); glassFill(g, 30, oy + 26, 68, 66, lit); g.fillStyle = '#3a3330'; g.fillRect(62, oy + 26, 4, 66);
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(10, oy + 100, 108, 7);
        g.fillStyle = 'rgba(40,30,25,.85)'; for (let b = 14; b < 116; b += 7) g.fillRect(b, oy + 107, 2, 17); g.fillRect(10, oy + 106, 108, 3);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(10, oy + 124, 108, 4);
      }
    };
    const tGlass = (glass, v) => (g) => {
      g.fillStyle = '#26384a'; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        for (let c = 0; c < 4; c++) glassFill(g, c * 32 + 2, oy + 4, 28, 90, ((v * 7 + f * 5 + c * 3) % 9) === 0, glass);
        g.fillStyle = '#c9d2da'; g.fillRect(0, oy + 98, 128, 6); g.fillStyle = '#1a2530'; g.fillRect(0, oy + 104, 128, 24);
      }
    };
    const tApart = (wall, frame, v) => (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        [14, 82].forEach((x, i) => { g.fillStyle = frame; g.fillRect(x - 3, oy + 20, 38, 56); glassFill(g, x, oy + 23, 32, 50, ((v + f * 2 + i) % 5) === 0); g.fillStyle = frame; g.fillRect(x + 15, oy + 23, 2, 50); });
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(4, oy + 112, 120, 6);
        g.fillStyle = frame; g.fillRect(4, oy + 90, 120, 3); for (let b = 6; b < 124; b += 6) g.fillRect(b, oy + 93, 2, 19);
        if ((v + f) % 3 === 0) { g.fillStyle = '#c9ced4'; g.fillRect(92, oy + 80, 22, 11); g.fillStyle = '#7a7f86'; g.fillRect(95, oy + 83, 16, 2); }
      }
    };
    const tVilla = (wall, shut, v) => (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      g.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 128, 1);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        g.fillStyle = shut; g.fillRect(22, oy + 24, 15, 70); g.fillRect(91, oy + 24, 15, 70);
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 28; y < 92; y += 6) { g.fillRect(22, oy + y, 15, 1); g.fillRect(91, oy + y, 15, 1); }
        g.fillStyle = '#f4f1ea'; g.fillRect(38, oy + 22, 52, 76); glassFill(g, 42, oy + 26, 44, 66, ((v + f) % 3) === 0); g.fillStyle = '#f4f1ea'; g.fillRect(62, oy + 26, 4, 66); g.fillRect(34, oy + 98, 60, 6);
        g.fillStyle = '#4a7a3a'; g.fillRect(38, oy + 104, 52, 8);
        ['#e0457a', '#f2c230', '#ffffff'].forEach((c, i) => { g.fillStyle = c; for (let x = 42 + i * 3; x < 88; x += 10) { g.beginPath(); g.arc(x, oy + 103, 3, 0, 6.3); g.fill(); } });
      }
    };
    const tBand = (wall, v) => (g) => {   // ventanas en cinta (moderno)
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) { const oy = f * 128; g.fillStyle = '#2a2f36'; g.fillRect(0, oy + 30, 128, 56); for (let c = 0; c < 4; c++) glassFill(g, c * 32 + 2, oy + 33, 28, 50, ((v + f * 3 + c * 2) % 7) === 0); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, oy + 86, 128, 5); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, oy + 120, 128, 8); }
    };
    const tArch = (wall, v) => (g) => {   // ventanas con arco (clásico)
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        [12, 72].forEach((x, i) => {
          const lit = ((v + f + i) % 3) === 0; g.fillStyle = '#f4f1ea'; g.fillRect(x - 3, oy + 38, 50, 64); g.beginPath(); g.arc(x + 22, oy + 38, 25, Math.PI, 0); g.fill();
          glassFill(g, x, oy + 40, 44, 58, lit); g.beginPath(); g.arc(x + 22, oy + 40, 22, Math.PI, 0); g.fillStyle = lit ? '#f2b960' : '#4a6c88'; g.fill();
          g.fillStyle = '#f4f1ea'; g.fillRect(x + 20, oy + 18, 4, 80); g.fillRect(x, oy + 62, 44, 3); g.fillRect(x - 5, oy + 102, 54, 5);
        });
      }
    };
    const tLoft = (wall, v) => (g) => {   // ladrillo con ventanal industrial
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256); g.fillStyle = 'rgba(0,0,0,.1)'; for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 128, 1);
      for (let f = 0; f < 2; f++) { const oy = f * 128; g.fillStyle = '#2d2a28'; g.fillRect(12, oy + 18, 104, 90); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) glassFill(g, 15 + c * 25, oy + 21 + r * 29, 22, 26, ((v * 3 + f + r * 2 + c) % 8) === 0); }
    };
    const SHUF = (a) => a.map((x) => [cr(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    function pickFace(floors, bays) {   // estilo de fachada al azar (pocas combinaciones para no disparar las llamadas de dibujo)
      const r = cr(), v = Math.floor(cr() * 2);
      if (r < 0.2) { const wk = cpick(['white', 'sky', 'sand']); return { wk, mat: tileMat('band_' + wk + v, tBand(WALLS[wk], v), bays, floors) }; }
      if (r < 0.42) { const wk = cpick(['cream', 'ocre', 'rose']); return { wk, mat: tileMat('arch_' + wk + v, tArch(WALLS[wk], v), bays, floors) }; }
      if (r < 0.54) { const wk = cpick(['brick', 'terra']); return { wk, mat: tileMat('loft_' + wk + v, tLoft(WALLS[wk], v), bays, floors) }; }
      const wk = cpick(['cream', 'rose', 'mint', 'sand', 'terra', 'teal']); return { wk, mat: tileMat('apart_' + wk + v, tApart(WALLS[wk], WFRAME[wk], v), bays, floors) };
    }
    const ADS = ['OFERTAS', 'ALQUILO', 'SEGUROS', 'ABIERTO 24H', 'LIQUIDACIÓN', 'VENDO', 'CLÍNICA', 'COMIDA'];
    function extras(g, o, wallHex, w, h, d, floors, n) {   // rompen la silueta: no todos los edificios son una caja con tapa
      const wc = new THREE.Color(wallHex), light = wc.clone().multiplyScalar(1.06).getHex(), dark = wc.clone().multiplyScalar(0.9).getHex(), acc = cpick([0x7a1f2b, 0x1f4f6b, 0x2b5a3a, 0x5a3a7a, 0x9a6a1f]);
      SHUF(['step', 'mansard', 'turret', 'bay', 'fins', 'board']).slice(0, n).forEach((k) => {
        if (k === 'step' && w >= 7) { const bd = d * 0.6, hh = cpick([3.1, 6.2]); gb(g, w * 0.62, hh, bd, dark, 0, h + hh / 2, -bd / 2 - 1.2); gb(g, w * 0.5, 1.5, 0.05, 0x35566e, 0, h + hh * 0.55, -1.15, 0); gb(g, w * 0.66, 0.3, bd + 0.3, 0xe9e2d2, 0, h + hh, -bd / 2 - 1.2); }
        else if (k === 'mansard') { const r = Toon.make(prismGeo(d + 0.6, 2.6, w + 0.6), cpick(ROOFS), 0.03); r.rotation.y = Math.PI / 2; r.position.set(0, h, -d / 2); g.add(r); [-1, 1].forEach((s) => gb(g, 1.0, 1.0, 0.5, light, s * w * 0.25, h + 0.9, -d * 0.5 + d * 0.5 + 0.1 - d * 0.25, 0.02)); }
        else if (k === 'turret' && w >= 7) { const sx = cr() < 0.5 ? -1 : 1, x = sx * (w / 2 - 1.5), hh = h + 1.2; gc(g, 1.5, 1.5, hh, light, x, hh / 2, -1.2, 12); for (let y = 6.2; y < hh; y += 6.2) gc(g, 1.62, 1.62, 0.22, 0xd8d0c0, x, y, -1.2, 12); for (let y = 5; y < hh - 1; y += 3.1) gb(g, 0.7, 1.4, 0.06, 0x35566e, x, y, 0.3, 0); const cn = Toon.make(new THREE.ConeGeometry(1.9, 2.6, 12), cpick(ROOFS), 0.03); cn.position.set(x, hh + 1.3, -1.2); g.add(cn); }
        else if (k === 'bay' && w >= 8) { const H = Math.max(3.1, (floors - 2) * 3.1), x = (cr() - 0.5) * (w - 4.4); gb(g, 2.4, H, 0.9, light, x, 4.6 + H / 2, 0.45); for (let y = 6.0; y < 4.6 + H; y += 3.1) gb(g, 1.6, 1.5, 0.05, cr() < 0.3 ? 0xf3d9a0 : 0x35566e, x, y, 0.92, 0); gb(g, 2.6, 0.25, 1.1, 0xe9e2d2, x, 4.6 + H, 0.5); }
        else if (k === 'fins') { const nf = Math.max(3, Math.round(w / 2.2)); for (let i = 0; i < nf; i++) gb(g, 0.22, h, 0.4, acc, -w / 2 + 0.6 + i * (w - 1.2) / (nf - 1), h / 2, 0.22); }
        else if (k === 'board') { const p = cwp(o, 0, -d * 0.4), bw = Math.min(w * 0.7, 6); [-1, 1].forEach((s) => gb(g, 0.2, 2.6, 0.2, 0x30353b, s * bw * 0.4, h + 1.3, -d * 0.4)); slabel(cpick(ADS), bw, 1.6, cpick(['#d24a43', '#1f4f6b', '#2d7d52', '#f2c230']), cpick(['#fff', '#ffe28a']), 56, p[0], h + 3.2, p[1], o.ry || 0); }
      });
    }
    // ---- utilidades de armado ----
    const gb = (g, w, h, d, c, x, y, z, t) => { const m = Toon.box(w, h, d, c, t === undefined ? 0.02 : t); m.position.set(x, y, z); g.add(m); return m; };
    const gc = (g, r0, r1, h, c, x, y, z, seg) => { const m = Toon.make(new THREE.CylinderGeometry(r0, r1, h, seg || 10), c, 0.02); m.position.set(x, y, z); g.add(m); return m; };
    const gs = (g, r, c, x, y, z, sy) => { const m = Toon.make(new THREE.SphereGeometry(r, 10, 8), c, 0.03); m.position.set(x, y, z); if (sy) m.scale.y = sy; g.add(m); return m; };
    const slabel = (text, w, h, bg, fg, fs, x, y, z, ry) => { const m = label(text, w / 2, h / 2, bg, fg, fs / 2, x, y, z, ry); m.scale.set(2, 2, 1); return m; };   // carteles a media resolución (atlas más chico)
    const BEACON = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
    function prismGeo(w, h, d) {   // prisma triangular: base ancho w (eje x), cumbrera a lo largo de z (largo d)
      const a = w / 2, z = d / 2, P = [[-a, 0, -z], [a, 0, -z], [0, h, -z], [-a, 0, z], [a, 0, z], [0, h, z]];
      const T = [[0, 2, 1], [3, 4, 5], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4], [0, 1, 4], [0, 4, 3]], pos = [];
      T.forEach((t) => t.forEach((i) => pos.push(P[i][0], P[i][1], P[i][2])));
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(T.length * 6).fill(0), 2)); geo.computeVertexNormals(); return geo;
    }
    function cBody(g, w, h, d, faceMat, wallHex, parent) {
      const sideMat = Toon.mat(new THREE.Color(wallHex).multiplyScalar(0.82).getHex()), roofMat = Toon.mat(0x6d7075), geo = new THREE.BoxGeometry(w, h, d), P = parent || g;
      const main = new THREE.Mesh(geo, [sideMat, sideMat, roofMat, roofMat, faceMat, sideMat]); main.position.set(0, h / 2, -d / 2); P.add(main);
      const out = new THREE.Mesh(geo, Toon.ink); out.scale.set((w + 0.16) / w, (h + 0.16) / h, (d + 0.16) / d); out.position.copy(main.position); P.add(out);
      return main;
    }
    const mkGroup = (o) => { const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0; return g; };
    const evenFloors = (h, lo, hi) => Math.min(hi, Math.max(lo, 2 * Math.round(h * 1.35 / 3.1 / 2)));
    const roofGear = (g, w, h, d, n) => {   // tanque, aire acondicionado y antena en la azotea
      gc(g, 0.7, 0.7, 1.2, 0x8a8f95, (cr() - 0.5) * w * 0.5, h + 1.15, -d * 0.5, 10);
      for (let i = 0; i < n; i++) gb(g, 1.1, 0.6, 0.8, 0xc9ced4, (cr() - 0.5) * w * 0.7, h + 0.75, -d * (0.25 + cr() * 0.5));
    };
    // ---- HOTEL ----
    const HOTELS = ['GRAN HOTEL', 'HOTEL PLAZA', 'HOTEL ESTRELLA', 'HOTEL ORIENTE', 'HOTEL BELLAVISTA', 'HOTEL REAL', 'HOTEL CENTRAL', 'HOTEL MIRADOR', 'HOTEL ASTORIA'];
    function bHotel(o) {
      const w = Math.max(10, o.w), floors = evenFloors(Math.max(o.h, 26), 8, 16), h = floors * 3.1, d = Math.min(o.d, 12), bays = Math.max(3, Math.round(w / 4));
      const wk = cpick(['cream', 'rose', 'sky']), wall = WALLS[wk], v = 1 + Math.floor(cr() * 2), name = cpick(HOTELS), acc = cpick([0x7a1f2b, 0x1f4f6b, 0x2b5a3a, 0x5a3a7a]);
      const g = mkGroup(o), arch = cr() < 0.35; cBody(g, w, h, d, arch ? tileMat('arch_' + wk + v, tArch(wall, v), bays, floors) : tileMat('hotel_' + wk + v, tHotel(wall, v), bays, floors), wall);
      gb(g, w - 0.6, 4.4, 0.5, 0x4a3a34, 0, 2.2, 0.25);                                  // planta baja oscura
      gb(g, w * 0.62, 3.0, 0.08, 0x9cc6d8, 0, 1.7, 0.55, 0.01); gb(g, w * 0.62 - 0.4, 2.8, 0.05, 0xf3d9a0, 0, 1.7, 0.5, 0);   // vidrio + luz interior
      gc(g, 0.9, 0.9, 2.4, 0x6a8fa0, 0, 1.2, 0.95, 14); gc(g, 1.0, 1.0, 0.12, 0x30353b, 0, 2.45, 0.95, 14);   // puerta giratoria
      gb(g, w * 0.5, 0.3, 3.0, acc, 0, 4.6, 1.6); [-1, 1].forEach((s) => gb(g, 0.3, 4.5, 0.3, 0xd8c9a8, s * w * 0.25, 2.25, 2.9));   // marquesina y columnas
      gb(g, 2.2, 0.04, 3.4, 0x8d1c2c, 0, 0.06, 1.8, 0);                                    // alfombra roja
      [-1, 1].forEach((s) => { gc(g, 0.04, 0.04, 3.2, 0x30353b, s * w * 0.25, 6.4, 2.9, 6); gb(g, 0.04, 0.5, 0.85, s > 0 ? 0xc1272d : 0x2f5fb0, s * w * 0.25, 7.6, 3.35, 0); });   // banderas
      gb(g, w + 0.6, 0.45, 1.1, 0xf6ead2, 0, h + 0.15, 0.25); gb(g, w + 0.1, 0.5, 0.3, wall, 0, h + 0.55, -0.1);   // cornisa y parapeto
      [-1, 1].forEach((s) => gb(g, 0.2, 2.2, 0.2, 0x30353b, s * w * 0.3, h + 1.4, -0.5));
      const sw = Math.min(w * 0.8, 7); let p = cwp(o, 0, -0.4); slabel(name, sw, 1.5, '#16202e', '#ffd36b', 62, p[0], h + 2.6, p[1], o.ry || 0);   // cartel del techo
      p = cwp(o, 0, 3.15); slabel(name, Math.min(w * 0.46, 5), 0.7, '#1c1c28', '#ffd36b', 40, p[0], 4.6, p[1], o.ry || 0);   // cartel de la marquesina
      gb(g, 0.1, 0.1, 2.2, 0x30353b, -w / 2 + 0.3, 8.2, 1.1); p = cwp(o, -w / 2 + 0.3, 1.1); slabel('HOTEL', 2.0, 0.75, '#c1272d', '#fff', 52, p[0], 7.5, p[1], (o.ry || 0) + Math.PI / 2);   // cartel de bandera
      if (cr() < 0.5) extras(g, o, new THREE.Color(wall).getHex(), w, h, d, floors, 1);
      roofGear(g, w, h, d, 2); gc(g, 0.05, 0.05, 7, 0x30353b, w * 0.3, h + 4.0, -d * 0.5, 6); const bc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), BEACON); bc.position.set(w * 0.3, h + 7.5, -d * 0.5); g.add(bc);
      return g;
    }
    // ---- CASA GRANDE / CASITA ----
    const ROOFS = [0xa0452e, 0x4a4f58, 0x5b6f84, 0x6b4a3a, 0x7d3b32];
    function bVilla(o, small) {
      const w = small ? Math.min(o.w, 6.4) : Math.min(o.w, 14), W = w - (small ? 0.6 : 0.8), sb = small ? 1.5 : 3.2, d = Math.max(5.5, Math.min(o.d, 11) - sb), h = 6.2, bays = Math.max(2, Math.round(W / 3.2));
      const wk = cpick(small ? ['terra', 'mint', 'sun', 'rose', 'teal'] : ['cream', 'sand', 'sun', 'sky', 'mint', 'rose']), wall = WALLS[wk], v = cr() < 0.5 ? 0 : 2, shut = WSHUT[wk], roofC = cpick(ROOFS);
      const g = mkGroup(o), hg = new THREE.Group(); hg.position.z = -sb; g.add(hg);
      cBody(g, W, h, d, tileMat('villa_' + wk + shut + v, tVilla(wall, shut, v), bays, 2), wall, hg);
      const rh = small ? 2.4 : 2.9, front = small || cr() < 0.35;
      if (front) { const r = Toon.make(prismGeo(W + 1.2, rh, d + 1.2), roofC, 0.03); r.position.set(0, h, -d / 2); hg.add(r); const tri = Toon.make(prismGeo(W + 0.2, rh * 0.97, 0.08), new THREE.Color(wall).getHex(), 0.01); tri.position.set(0, h + 0.02, 0.64); hg.add(tri); [-1, 1].forEach((s) => gb(hg, 0.15, 0.15, d + 1.3, roofC, s * (W / 2 + 0.55), h + 0.05, -d / 2, 0)); }
      else { const r = Toon.make(prismGeo(d + 1.2, rh, W + 1.2), roofC, 0.03); r.rotation.y = Math.PI / 2; r.position.set(0, h, -d / 2); hg.add(r); }
      gb(hg, 0.8, 2.6, 0.8, 0x8a5a48, W * 0.28, h + rh - 0.2, -d * 0.55);                   // chimenea
      const dx = small ? -W * 0.22 : -W * 0.18;
      gb(hg, 1.5, 2.5, 0.06, 0xf4f1ea, dx, 1.25, 0.04, 0); gb(hg, 1.15, 2.3, 0.1, 0x5b3a24, dx, 1.15, 0.08, 0.01); gb(hg, 0.1, 0.1, 0.06, 0xf2c230, dx + 0.4, 1.1, 0.16, 0);   // puerta
      gb(hg, 2.2, 0.15, 0.9, 0xb8b4aa, dx, 0.08, 0.5, 0.01);                                 // escalón
      if (!small) { gb(hg, 3.2, 0.2, 2.0, roofC, dx, 3.05, 1.0); [-1, 1].forEach((s) => gc(hg, 0.1, 0.1, 3.0, 0xf4f1ea, dx + s * 1.4, 1.5, 1.95, 8)); }   // porche
      else gb(hg, 1.9, 0.14, 0.95, 0xb54b3d, dx, 2.75, 0.5);                                 // toldito
      // jardín y reja hacia la vereda
      gb(g, w - 0.6, 0.06, sb, 0x5c9a46, 0, 0.03, -sb / 2, 0); gb(g, 1.4, 0.05, sb - 0.1, 0xcfc7b8, dx, 0.06, -sb / 2, 0);
      const gate = dx; [[-w / 2, gate - 0.9], [gate + 0.9, w / 2]].forEach(([a, b]) => { if (b - a > 0.2) gb(g, b - a, small ? 0.9 : 0.8, 0.22, small ? 0xf4f1ea : 0xe9e2d2, (a + b) / 2, 0.4, 0.15); });
      [-w / 2 + 0.2, gate - 1.0, gate + 1.0, w / 2 - 0.2].forEach((x) => gb(g, 0.4, 1.3, 0.4, 0xd8d0c0, x, 0.65, 0.15));
      [[-w * 0.3, -sb * 0.5], [w * 0.3, -sb * 0.6]].forEach(([x, z], i) => { if (small && i) return; const hdg = Toon.make(new THREE.SphereGeometry(0.5, 8, 6), 0x4e8f3c, 0.03); hdg.scale.set(1.6, 0.8, 1); hdg.position.set(x, 0.4, z + sb * 0.35); g.add(hdg); });
      if (!small) [-1, 1].forEach((s) => { gc(g, 0.12, 0.17, 2.0, 0x6b4a2b, s * w * 0.36, 1.0, -1.3, 7); gs(g, 1.1, 0x3f9a4f, s * w * 0.36, 2.8, -1.3); gs(g, 0.7, 0x4aa85a, s * w * 0.36 + 0.5, 2.5, -1.1); });
      return g;
    }
    // ---- TIENDA ----
    const STORES = [['MINIMARKET', '#2d7d52', '#fff', 0x26764b], ['BANCO', '#1f3a5f', '#f2d27a', 0x1f3a5f], ['CAFÉ', '#7a4a2a', '#ffe9c4', 0xc28a1e], ['RESTAURANTE', '#a42d2d', '#fff', 0xb54b3d], ['ÓPTICA', '#2f5f9a', '#fff', 0x2f5f9a], ['CELULARES', '#222a38', '#7be0ff', 0x30363c],
      ['ROPA', '#8a3f7a', '#fff', 0x8a3f7a], ['JUGUETERÍA', '#f2c230', '#222', 0xc28a1e], ['HELADERÍA', '#e87aa6', '#fff', 0xe87aa6], ['LAVANDERÍA', '#4aa3c7', '#fff', 0x2f5f9a], ['BARBERÍA', '#20232a', '#ffd36b', 0x30363c], ['ELECTRO', '#d8501f', '#fff', 0xb54b3d],
      ['PIZZERÍA', '#b8322a', '#ffe28a', 0xb54b3d], ['BAR', '#2b2140', '#ff8ad8', 0x4a3a6a], ['CAMBIO', '#1d6b4a', '#ffe28a', 0x1d6b4a], ['CLÍNICA', '#e8f1f5', '#1f6fa8', 0x2f5f9a], ['GIMNASIO', '#30363c', '#9dff5a', 0x30363c], ['LIBRERÍA', '#6b3f2a', '#ffe9c4', 0x7a4a2a], ['FLORES', '#d0527a', '#fff', 0x26764b], ['TALLER', '#3c4047', '#f2c230', 0x30363c]];
    function shopFront(g, o, w, st) {   // planta baja de comercio: vitrinas, puerta, toldo y cartel
      gb(g, w - 0.5, 3.4, 0.4, 0x3b4047, 0, 1.7, 0.2);
      const nv = w > 8 ? 2 : 1, vw = (w - 3.2) / nv; for (let i = 0; i < nv; i++) { const x = -w / 2 + 0.9 + vw / 2 + i * (vw + 0.2); gb(g, vw, 2.2, 0.06, 0x9cc6d8, x, 1.6, 0.42, 0.01); gb(g, vw - 0.3, 2.0, 0.04, 0xf3d9a0, x, 1.6, 0.38, 0); }
      gb(g, 1.0, 2.3, 0.08, 0x433b34, w / 2 - 1.2, 1.15, 0.42, 0.01);
      const aw = gb(g, w - 0.3, 0.22, 1.3, st[3], 0, 3.5, 0.9, 0.03); aw.rotation.x = 0.2;
      const p = cwp(o, 0, 0.5); slabel(st[0], Math.min(w - 1.0, 6.4), 1.1, st[1], st[2], 56, p[0], 4.45, p[1], o.ry || 0);
    }
    function bTienda(o) {
      const w = Math.max(5, o.w), floors = Math.min(10, evenFloors(o.h, 4, 8) + (cr() < 0.3 ? 2 : 0)), h = floors * 3.1, d = Math.min(o.d, 10), bays = Math.max(2, Math.round(w / 3)), st = cpick(STORES);
      const fc = pickFace(floors, bays), wall = WALLS[fc.wk];
      const g = mkGroup(o); cBody(g, w, h, d, fc.mat, wall);
      gb(g, w + 0.6, 0.4, 1.0, 0xf6ead2, 0, h + 0.1, 0.25); gb(g, w + 0.1, 0.45, 0.3, wall, 0, h + 0.52, -0.1);
      shopFront(g, o, w, st);
      if (st[0] === 'BANCO' && w >= 7) { [-1, 1].forEach((s) => gc(g, 0.28, 0.3, 4.2, 0xe8e0d0, s * (w / 2 - 1.0), 2.1, 1.0, 12)); gb(g, w - 1.2, 0.5, 1.4, 0xd8d0c0, 0, 4.4, 0.8); gb(g, 4.0, 0.15, 1.0, 0xbdb6a8, 0, 0.08, 1.2, 0.01); }
      if (['CAFÉ', 'RESTAURANTE', 'HELADERÍA', 'PIZZERÍA', 'BAR'].includes(st[0])) [-w * 0.25, w * 0.05].forEach((x) => { gc(g, 0.4, 0.4, 0.05, 0xf4f1ea, x, 0.85, 0.85, 10); gc(g, 0.05, 0.05, 0.85, 0x30363c, x, 0.42, 0.85, 6); [-1, 1].forEach((s) => gb(g, 0.35, 0.5, 0.35, st[3], x + s * 0.6, 0.27, 0.85)); });
      if (['FLORES', 'MINIMARKET'].includes(st[0])) for (let i = 0; i < 3; i++) gb(g, 0.7, 0.5, 0.5, [0xd0527a, 0xf2c230, 0x4aa85a][i], -w / 2 + 1.0 + i * 0.9, 0.27, 0.8);
      if (cr() < 0.55) extras(g, o, new THREE.Color(wall).getHex(), w, h, d, floors, 1 + (cr() < 0.3 ? 1 : 0));
      roofGear(g, w, h, d, 1);
      return g;
    }
    // ---- DEPARTAMENTOS ----
    function bApart(o) {
      const w = Math.max(6, o.w), floors = Math.min(14, evenFloors(Math.max(o.h, 16), 6, 12) + (cr() < 0.3 ? 2 : 0) - (cr() < 0.2 ? 2 : 0)), h = floors * 3.1, d = Math.min(o.d, 12), bays = Math.max(2, Math.round(w / 3));
      const fc = pickFace(floors, bays), wall = WALLS[fc.wk];
      const g = mkGroup(o); cBody(g, w, h, d, fc.mat, wall);
      gb(g, w + 0.6, 0.4, 1.0, 0xe9e2d2, 0, h + 0.1, 0.25); gb(g, w + 0.1, 0.45, 0.3, wall, 0, h + 0.52, -0.1);
      if (cr() < 0.5 && w >= 7) shopFront(g, o, w, cpick(STORES));
      else { gb(g, w - 0.5, 3.4, 0.4, 0x4a4038, 0, 1.7, 0.2); gb(g, 1.8, 2.5, 0.08, 0x9cc6d8, 0, 1.3, 0.42, 0.01); gb(g, 2.6, 0.2, 1.4, 0x30363c, 0, 2.9, 0.9); [-1, 1].forEach((s) => { gb(g, 0.8, 0.6, 0.8, 0x6b4a2b, s * (w / 2 - 1.3), 0.3, 0.8); gs(g, 0.5, 0x4e8f3c, s * (w / 2 - 1.3), 0.95, 0.8); }); }
      if (cr() < 0.7) extras(g, o, new THREE.Color(wall).getHex(), w, h, d, floors, 1 + (cr() < 0.4 ? 1 : 0));
      roofGear(g, w, h, d, 2); const bc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), BEACON); bc.position.set(-w * 0.3, h + 1.3, -d * 0.5); g.add(bc);
      return g;
    }
    // ---- TORRE DE OFICINAS ----
    const CORPS = ['BANCO NACIONAL', 'TELCO', 'SEGUROS SOL', 'PETRO', 'GRUPO AURORA', 'INMOBILIARIA', 'CENTRAL ENERGÍA'];
    function bTorre(o) {
      const w = Math.max(8, o.w), floors = evenFloors(Math.max(o.h, 38), 14, 26), h = floors * 3.1, d = Math.min(o.d, 12), gk = cpick(['#6f98b8', '#5f8099']), v = Math.floor(cr() * 2), name = cpick(CORPS);
      const g = mkGroup(o), pf = 4, tw = w * 0.82, td = d * 0.8, bays = Math.max(2, Math.round(w / 3)), tb = Math.max(2, Math.round(tw / 3)), ph = pf * 3.1, th = h - ph;
      cBody(g, w, ph, d, tileMat('apart_podium', tApart('#c9c4b8', '#3a3a3a', 0), bays, pf), '#c9c4b8');
      gb(g, w - 0.5, 3.6, 0.4, 0x2a323a, 0, 1.8, 0.2); gb(g, w * 0.7, 3.0, 0.06, 0x7aa6bc, 0, 1.6, 0.44, 0.01); gb(g, w * 0.5, 0.25, 2.0, 0x30363c, 0, 3.7, 1.2); gb(g, w + 0.4, 0.35, 0.9, 0xd8d4c8, 0, ph + 0.05, 0.2);
      const tm = tileMat('glass_' + gk + v, tGlass(gk, v), tb, floors - pf), sideM = Toon.mat(0x5d6f80), roofM = Toon.mat(0x4a4f56), tg = new THREE.BoxGeometry(tw, th, td);
      const tower = new THREE.Mesh(tg, [sideM, sideM, roofM, roofM, tm, sideM]); tower.position.set(0, ph + th / 2, -1.2 - td / 2); g.add(tower);
      const to = new THREE.Mesh(tg, Toon.ink); to.scale.set((tw + 0.16) / tw, (th + 0.16) / th, (td + 0.16) / td); to.position.copy(tower.position); g.add(to);
      gb(g, tw * 0.6, 2.4, td * 0.6, 0x3d4650, 0, h + 1.2, -1.2 - td / 2); gc(g, 0.07, 0.07, 10, 0x30353b, tw * 0.2, h + 7.4, -1.2 - td / 2, 6);
      [[0.2, h + 12.4], [-0.25, h + 2.6]].forEach(([k, y]) => { const bc = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), BEACON); bc.position.set(k > 0 ? tw * 0.2 : -tw * 0.28, y, k > 0 ? -1.2 - td / 2 : -1.2 - td * 0.25); g.add(bc); });
      const p = cwp(o, 0, -1.2 + 0.08); slabel(name, Math.min(tw * 0.8, 6.4), 1.1, '#101820', '#7be0ff', 54, p[0], h - 2.2, p[1], o.ry || 0);
      return g;
    }
    // ---- GASOLINERA ----
    function bGas(o) {
      const w = Math.max(13, o.w), d = Math.min(o.d, 12), g = mkGroup(o);
      gb(g, w, 0.04, 6.5, 0x3c4046, 0, 0.02, -3.4, 0);                                       // piso de pista
      gb(g, w * 0.5, 4.0, 3.2, 0xe6e2d8, w * 0.1, 2.0, -d + 1.6); gb(g, w * 0.5 + 0.4, 0.3, 3.6, 0xd24a43, w * 0.1, 4.1, -d + 1.7);   // minimercado
      gb(g, w * 0.3, 2.0, 0.06, 0x9cc6d8, w * 0.1, 1.5, -d + 3.22, 0.01);
      gb(g, w * 0.82, 0.45, 4.8, 0xdcdcd8, 0, 5.1, -2.7); gb(g, w * 0.82, 0.12, 4.8, 0xd24a43, 0, 4.82, -2.7, 0);   // marquesina
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => gc(g, 0.18, 0.18, 5.0, 0xc9ced4, s * w * 0.38, 2.5, -2.7 + t * 1.9, 8)));
      [-w * 0.2, w * 0.2].forEach((x) => { gb(g, 0.7, 1.7, 0.55, 0xd8d4c8, x, 0.85, -2.7); gb(g, 0.74, 0.5, 0.6, 0xd24a43, x, 1.55, -2.7); });
      gc(g, 0.12, 0.12, 7.5, 0x30353b, w / 2 - 0.8, 3.75, -0.9, 8); const p = cwp(o, w / 2 - 0.8, -0.9); slabel('GAS\n$1.99', 1.6, 2.0, '#d24a43', '#fff', 60, p[0], 7.0, p[1], o.ry || 0);
      const p2 = cwp(o, 0, -2.7 + 2.5); slabel('ESTACIÓN DE SERVICIO', Math.min(w * 0.6, 6), 0.7, '#1f2a3a', '#ffe28a', 40, p2[0], 5.1, p2[1], o.ry || 0);
      return g;
    }
    // ---- selector ----
    let _lastK = '';
    function cityKind(o) {   // azar ponderado según el ancho del lote; no repite el tipo del vecino
      if (o.tall) { const r = cr(); return r < 0.4 ? 'torre' : r < 0.7 ? 'hotel' : 'apart'; }
      const W = o.w >= 10 ? { hotel: 2, tienda: 3, apart: 3, villa: 2, torre: 2, gas: o.w >= 13 ? 0.6 : 0 } : o.w >= 7 ? { tienda: 3, apart: 3, villa: 2, torre: o.w >= 8 ? 1.5 : 0, casita: 1 } : { casita: 3, tienda: 3, apart: 2 };
      const ks = Object.keys(W).filter((k) => k !== _lastK && W[k] > 0); let t = ks.reduce((q, k) => q + W[k], 0) * cr(), pick = ks[0];
      for (const k of ks) { t -= W[k]; if (t <= 0) { pick = k; break; } }
      return (_lastK = pick);
    }
    function cityBuilding(o) {
      const kind = o.kind || cityKind(o);
      if (!o.noMap) MAPINFO.buildings.push({ x: o.x, z: o.z, ry: o.ry || 0, w: o.w, d: o.d, far: false, ext: !!o.ext });
      const g = ({ hotel: bHotel, villa: (q) => bVilla(q, false), casita: (q) => bVilla(q, true), tienda: bTienda, apart: bApart, torre: bTorre, gas: bGas }[kind] || bTienda)(o);
      addB(g, o.x, o.z); return g;
    }
    const lotBuilding = (o, p) => (cr() < (p === undefined ? 0.78 : p) ? cityBuilding(o) : building(o));   // un lote: edificio nuevo (78 %) o genérico de siempre
    const tallBuilding = (o) => (cr() < 0.6 ? cityBuilding(Object.assign({}, o, { tall: true, ext: true })) : building(o));   // segunda fila: torres, hoteles altos
