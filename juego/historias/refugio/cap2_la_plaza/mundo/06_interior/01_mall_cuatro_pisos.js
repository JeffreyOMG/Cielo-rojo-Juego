// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 3) ═══ contiene: MALL, showMall (v151: estilo megacentro bogotano; v150: mall TRIPLE de largo y atrio más ancho; el refugio por dentro: mall de 4 pisos con arcos de ladrillo, atrio con palmeras, balcones con jardineras moradas, escaleras eléctricas; se arma al llamarlo) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  El refugio por dentro (v147), según las fotos de referencia: un mall de 4 pisos (planta baja + 3), atrio largo con arcos de ladrillo,
    //  balcones con jardineras moradas, palmeras, quioscos, zona de juegos y escaleras eléctricas en zigzag.
    //  Se construye UNA vez cuando la trama lo pide (detrás del negro), lejos de todo lo demás. Eje largo = X; la entrada está al este (+X) y se camina hacia -X.
    //  Lado sur (z < 0) = servicios del refugio (carteles escritos a mano); lado norte (z > 0) = los negocios de antes, casi todos apagados.
    // ============================================================
    // v150 · EL MALL TRIPLE: la entrada (este, x = +34), la escena del sargento y todo lo de v149 quedan donde estaban; el atrio se alarga 136 m hacia el oeste (x de −34 a −170 = 204 m en total, 25 locales por lado y piso)
    // y se ensancha (VZ 8 → 12, WZ 12,6 → 16,6). Hay 2 núcleos de escaleras eléctricas (cores: uno cerca de la entrada y otro en el ala oeste) y la PLAZA CENTRAL en x = PX.
    const MALL = { x: -1000, z: 300, built: false, FY: [0, 4.6, 9.2, 13.8], LEN: 34, XE: 34, XW: -170, NB: 25, BX0: -164, VZ: 12, WZ: 16.6, DZ: 4, TOP: 18.4, cores: [0, -96], PX: -68, GATE: [-15.8, -12.8], PORTAL: { hw: 8, h: 7.4 }, L4: { YD: 18.93, RX0: -104, RX1: -88, RZ0: 13.25, RZ1: 14.85, X0: -88, X1: -36, BR: [-84, -44] } };   // L4 = nivel 4 (v153): cubierta de servicios sobre el centro, rampas de subida, 2 puentes sobre el atrio   // GATE = z de la puerta a la terraza oeste (v151)
    MALL.zm = (z) => Math.abs(z) > 8 ? z + Math.sign(z) * MALL.DZ : z;   // z de la escena original (atrio de ±8) → z del atrio ensanchado (lo que estaba bajo las galerías se corre DZ)
    MALL.W = (x, z) => ({ x: MALL.x + x, z: MALL.z + MALL.zm(z) });
    function showMall() {
      if (MALL.built) return MALL;
      MALL.built = true;
      const MX = MALL.x, MZ = MALL.z, FY = MALL.FY, LEN = MALL.LEN, VZ = MALL.VZ, WZ = MALL.WZ, TOP = MALL.TOP, XW = MALL.XW, XC = (MALL.XE + MALL.XW) / 2, L2 = MALL.XE - MALL.XW, NB = MALL.NB, BX0 = MALL.BX0;
      const B = (w, h, d, c, x, y, z, o) => box(w, h, d, c, MX + x, y, MZ + z, o);
      const BRICK = 0xb8643e, CONC = 0xd9cdb8, WALL = 0xcbb89a;
      const put = (m, x, y, z) => { m.position.set(MX + x, y, MZ + z); scene.add(m); return m; };
      const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));

      // ---- suelo del atrio: porcelanato de 0,75 m (v160: tono por baldosa, vetas, bisel, junta gris e insertos terracota con punto de latón; ver 00_escalones_y_baldosa.js) ----
      for (let i = 0; i < 1260; i++) rnd();   // v160: la textura vieja gastaba 1260 rnd() (3 por punto × 420); se gastan igual para que lo que se arma después (ladrillos, edificios de afuera) salga idéntico
      mallTilePlane(XC, 0.02, 0, L2 + 1, 2 * WZ + 1);   // v160 · antes: damero crema de 1,5 m con junta marrón (los senderos de adoquín van aparte, mallSenderos)
      // ---- ladrillo (un dibujo con cada ladrillo de un tono, junta oscura) y yeso con zócalo (v148) ----
      const brickTexture = (rx, ry) => { const t = canvasTex(128, 128, (g, w, h) => {
        g.fillStyle = '#5e4a3e'; g.fillRect(0, 0, w, h);
        for (let r = 0; r < 8; r++) { const off = r % 2 ? 16 : 0; for (let c = -1; c < 4; c++) { const q = (rnd() * 46) | 0; g.fillStyle = 'rgb(' + (178 - q) + ',' + (92 - q * 0.7) + ',' + (60 - q * 0.5) + ')'; g.fillRect(off + c * 32 + 1.5, r * 16 + 1.5, 29, 13); g.fillStyle = 'rgba(255,200,150,.10)'; g.fillRect(off + c * 32 + 1.5, r * 16 + 1.5, 29, 3); } }
      }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
      const brickMat = mat(0xffffff, brickTexture(1, TOP / 1.6));
      const steelMat = new THREE.MeshLambertMaterial({ color: 0x1d2024 });   // v151 · columnas de estructura metálica negra
      const brickWide = mat(0xffffff, brickTexture(WZ * 2 / 1.3, (TOP + 1.2) / 1.6));
      const brickHead = mat(0xffffff, brickTexture(WZ * 2 / 1.3, (TOP + 1.2 - 7.4) / 1.6));
      const plasterTex = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#efe8d8'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 380; i++) { const q = (rnd() * 26) | 0; g.fillStyle = 'rgba(' + (226 - q) + ',' + (214 - q) + ',' + (192 - q) + ',.22)'; g.fillRect(rnd() * w, rnd() * h, 7, 5); }
        g.fillStyle = '#cdbd9f'; g.fillRect(0, h * 0.66, w, h * 0.34);                     // zócalo pintado (más oscuro)
        g.fillStyle = '#faf5e8'; g.fillRect(0, h * 0.64, w, 7); g.fillStyle = 'rgba(40,26,14,.35)'; g.fillRect(0, h * 0.64 + 7, w, 3); g.fillRect(0, h - 5, w, 5);   // moldura y rodapié
        g.fillStyle = 'rgba(40,26,14,.12)'; g.fillRect(126, 0, 3, h * 0.64);
      });
      plasterTex.wrapS = plasterTex.wrapT = THREE.RepeatWrapping; plasterTex.repeat.set(LEN / 3, (TOP + 1.2) / 4.6);
      const plasterMat = mat(0xffffff, plasterTex);
      const BM = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); return put(q, x, y, z); };
      // ---- cáscara: muros del fondo (yeso), cabeceras de ladrillo y la puerta de vidrio del este ----
      // (v149) las paredes norte y sur con las puertas de los locales las arma mallShops (06_interior/02_mall_recorrible.js)
      { const H = TOP + 1.2, ZA = -WZ - 0.7, ZB = WZ + 0.7, G0 = MALL.GATE[0], G1 = MALL.GATE[1], GH = FY[3] + 3.4;   // v151: cabecera oeste con la PUERTA a la terraza (piso 3, por la galería sur)
        const wp = (z0, z1, y0, y1) => BM(0.6, y1 - y0, z1 - z0, mat(0xffffff, brickTexture((z1 - z0) / 1.3, (y1 - y0) / 1.6)), XW - 0.3, (y0 + y1) / 2, (z0 + z1) / 2);
        const PW = MALL.PORTAL.hw, PH = MALL.PORTAL.h;   // v191: PORTAL de la plaza grande (z ±8, alto 7,4 m) en la planta baja: el atrio ya no tiene la cabecera ciega
        wp(ZA, G0, 0, H); wp(G1, -PW, 0, H); wp(G0, G1, 0, FY[3]); wp(G0, G1, GH, H); wp(-PW, PW, PH, H); wp(PW, ZB, 0, H);   // cabecera oeste (con el cartel grande)
        const brass = mat(0xb08a3c); [-PW, PW].forEach((z) => BM(0.9, PH, 0.7, brass, XW - 0.25, PH / 2, z)); BM(1.0, 0.5, 2 * PW + 1.4, brass, XW - 0.3, PH + 0.05, 0); }   // jambas y cornisa de latón del portal
      BM(0.6, TOP + 1.2 - 7.4, 2 * WZ + 1.4, brickHead, LEN + 0.3, 7.4 + (TOP + 1.2 - 7.4) / 2, 0);            // cabecera este: dintel sobre la puerta
      [-1, 1].forEach((s) => BM(0.6, 7.4, WZ - 5.5, brickMat, LEN + 0.3, 3.7, s * (5.5 + (WZ - 5.5) / 2)));      // y los dos paños al lado de la puerta
      // ---- puerta de vidrio corrediza (v148): 4 hojas, las 2 del centro se abren hacia los lados; vidrio casi transparente con reflejos ----
      { const ALU = 0x3b4048, DX = LEN + 0.15;
        const glassTex = canvasTex(64, 256, (g, w, h) => {
          g.fillStyle = 'rgba(160,205,225,.12)'; g.fillRect(0, 0, w, h);
          g.fillStyle = 'rgba(255,255,255,.20)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(28, 0); g.lineTo(2, h); g.lineTo(-16, h); g.fill();
          g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(42, 0); g.lineTo(50, 0); g.lineTo(26, h); g.lineTo(18, h); g.fill();
        });
        const leafMat = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
        const leaves = [];
        const leaf = (zc, xo, slide) => {
          const lg = new THREE.Group(); lg.userData.dyn = true; lg.position.set(MX + DX + xo, 0, MZ + zc); scene.add(lg); const w = 2.72;
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, 6.15), leafMat); pane.rotation.y = -Math.PI / 2; pane.position.set(0, 3.625, 0); lg.add(pane);
          const part = (bx, by, bz, c, px, py, pz) => { const m = Toon.box(bx, by, bz, c, 0); m.position.set(px, py, pz); lg.add(m); };
          part(0.12, 0.55, w, ALU, 0, 0.275, 0); part(0.12, 0.2, w, ALU, 0, 6.8, 0); part(0.12, 6.9, 0.12, ALU, 0, 3.45, w / 2 - 0.06); part(0.12, 6.9, 0.12, ALU, 0, 3.45, -w / 2 + 0.06);
          part(0.08, 1.1, 0.07, 0xc4c8d0, -0.1, 3.3, (zc < 0 ? 1 : -1) * 0.25 * (slide ? 1 : -1)); part(0.04, 0.12, w - 0.3, 0x2a2e33, 0, 0.55, 0);
          leaves.push({ g: lg, z0: zc, dir: slide ? Math.sign(zc) : 0 }); return lg;
        };
        leaf(-4.125, 0, false); leaf(4.125, 0, false); leaf(-1.375, 0.14, true); leaf(1.375, 0.14, true);
        B(0.35, 0.5, 11.6, ALU, LEN + 0.12, 7.15, 0); [-1, 1].forEach((q) => B(0.35, 7.4, 0.35, ALU, LEN + 0.12, 3.7, q * 5.75)); B(0.1, 0.1, 11.0, 0x5a6068, LEN + 0.12, 6.9, 0);
        let doorK = 0, doorT = 0;
        animated.push((dt) => { doorK += (doorT - doorK) * Math.min(1, dt * 2.2); leaves.forEach((q) => { if (q.dir) q.g.position.z = MZ + q.z0 + q.dir * doorK * 2.6; }); });
        MALL.door = { open: (v) => { doorT = v ? 1 : 0; }, get k() { return doorK; } };
        // marquesina con cartel y el exterior que se ve por la puerta: baldosa, barreras, bolsas de arena, farolas, luz cálida y el perfil de la ciudad
        B(10, 0.35, 13.4, 0x33383f, LEN + 5.4, 7.7, 0); [-1, 1].forEach((q) => B(0.3, 7.5, 0.3, 0x2a2e33, LEN + 10.2, 3.75, q * 6.4));
        { const es = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), basic(0xdedede, { map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0c2a1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffb0'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#e8fff0'; g.font = '900 54px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REFUGIO · ENTRADA', w / 2, h / 2 + 3); }), fog: false })); es.rotation.y = Math.PI / 2; put(es, LEN + 10.4, 7.2, 0); }
        const extTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a3632'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (84 + ((rnd() * 24) | 0)) + ',60,52,.4)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } g.strokeStyle = 'rgba(24,14,12,.6)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
        flat(new THREE.PlaneGeometry(76, 50).rotateX(-Math.PI / 2), extTex, 0xffffff, MX + LEN + 38.5, 0.01, MZ, { rep: [19, 12.5] });
        for (let i = -3; i <= 3; i++) B(1.0, 0.9, 2.6, 0x8d8d86, LEN + 17 + Math.abs(i) * 0.6, 0.45, i * 4.6, { ry: i * 0.05 });
        for (let i = 0; i < 16; i++) B(0.9, 0.34, 0.5, 0x8a7a55, LEN + 13 + (i % 8) * 0.9, 0.17 + Math.floor(i / 8) * 0.34, i < 8 ? -8.6 : 8.6);
        [-1, 1].forEach((q) => { cyl(0.14, 0.2, 8.5, 0x2a2e33, MX + LEN + 13, 4.25, MZ + q * 9, 8); try { Lighting.halo(MX + LEN + 13, 8.4, MZ + q * 9, { color: 0xfff0d0, size: 12, power: 0.4, tag: 'mallout' }); } catch (e) {} });
        { const el = new THREE.PointLight(0xffe8c8, 0.9, 34, 2); el.position.set(MX + LEN + 8, 6, MZ); scene.add(el); }
        for (let i = 0; i < 12; i++) B(7 + rnd() * 7, 14 + rnd() * 18, 8 + rnd() * 6, 0x3a1218, LEN + 80 + rnd() * 34, 0, -66 + i * 12 + rnd() * 4).position.y = 7 + rnd() * 9;
      }
      // ---- galerías de los pisos 1 a 3 (losas a los dos lados, barandas de vidrio y jardineras moradas) ----
      const glassMat = basic(0xbfe6f2, { transparent: true, opacity: 0.22, depthWrite: false });
      const pm = makeMerger(), pmat = {}, PQ = (c) => pmat[c] || (pmat[c] = Toon.mat(c));   // v150: jardineras, mesas y bancas se funden por material (son cientos)
      for (let k = 1; k <= 3; k++) {
        [-1, 1].forEach((s) => {
          B(L2, 0.5, WZ - VZ, CONC, XC, FY[k] - 0.25, s * (VZ + (WZ - VZ) / 2));
          mallTilePlane(XC, FY[k] + 0.015, s * (VZ + (WZ - VZ) / 2), L2, WZ - VZ);   // v160: galería con la misma baldosa del atrio (antes losa lisa)
          mallSegs(k).forEach(([a, b]) => {   // v149: tramos que se saltean los descansos (por ahí se pasa de la escalera a la galería)
            const gm = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1.0, 0.06), glassMat); put(gm, (a + b) / 2, FY[k] + 0.5, s * VZ);
            B(b - a, 0.07, 0.12, 0xcfd4da, (a + b) / 2, FY[k] + 1.02, s * VZ);
          });
          for (let g = 0; g < NB; g++) {                                                                       // jardineras moradas (la foto 2), una por local, salteando los descansos de las escaleras
            const x = BX0 + g * 8; if (mallOnLanding(k, x)) continue;
            pm.add(PQ(0xa4502e), 6.2, 0.85, 0.9, MX + x, FY[k] + 0.43, MZ + s * (VZ + 0.7)); pm.add(PQ(0x2f7a3e), 6.0, 0.55, 0.8, MX + x, FY[k] + 1.05, MZ + s * (VZ + 0.7)); pm.add(PQ((g + k) % 3 === 0 ? 0xe0557f : (g + k) % 3 === 1 ? 0xf2c230 : 0xf4f0e6), 4.6, 0.3, 0.6, MX + x + 0.2, FY[k] + 1.4, MZ + s * (VZ + 0.7));
          }
        });
      }
      { const L4 = MALL.L4, zc = (a, b) => (a + b) / 2;   // techo de la galería del piso 3 (v153: con el hueco de las rampas al nivel 4)
        [-1, 1].forEach((s) => { const seg = (xa, xb, z0, z1) => B(xb - xa, 0.5, z1 - z0, 0x8a7a68, (xa + xb) / 2, TOP + 0.25, s * zc(z0, z1));
          seg(XW, L4.RX0, VZ, WZ); seg(L4.RX1, LEN, VZ, WZ); seg(L4.RX0, L4.RX1, VZ, L4.RZ0 - 0.1); seg(L4.RX0, L4.RX1, L4.RZ1 + 0.1, WZ); }); }
      // ---- pilares de ladrillo y arcos que cruzan el atrio ----
      for (let i = 0; i <= 25; i++) {
        const x = XW + 2 + i * 8;
        [-1, 1].forEach((s) => put(new THREE.Mesh(new THREE.BoxGeometry(0.9, TOP, 0.9), steelMat), x, TOP / 2, s * VZ));
        const arc = Toon.make(new THREE.TorusGeometry(VZ, 0.32, 6, 26, Math.PI), 0x1b1d21, 0.02); arc.scale.y = 0.9; arc.rotation.y = Math.PI / 2; put(arc, x, TOP, 0);   // arco de medio punto de pilar a pilar
        B(0.3, 0.3, 2 * VZ, 0x24272c, x, TOP + 0.1, 0);
        if (x % 16 === 0 && x > XW + 4 && x < LEN - 4) {                                                                // banderolas colgando de los pilares (foto 4)
          const bn = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 5.2), basic(x % 32 === 0 ? 0x7a2a2a : 0x2f4f6f)); bn.rotation.y = Math.PI / 2; put(bn, x + 0.7, 13.6, -VZ + 0.0);
        }
      }
      // ---- bóveda del techo + bandas de luz (claraboyas) ----
      { const vg = new THREE.CylinderGeometry(VZ, VZ, L2, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
        const vault = new THREE.Mesh(vg, new THREE.MeshLambertMaterial({ color: 0xdfe6e4, side: THREE.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false })); vault.scale.y = 0.9; put(vault, XC, TOP, 0);
        [XW - 0.05, LEN + 0.05].forEach((ex, q) => { const cap = new THREE.Mesh(new THREE.CircleGeometry(VZ, 24, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0xcbb89a, side: THREE.DoubleSide })); cap.scale.y = 0.9; cap.rotation.y = q ? -Math.PI / 2 : Math.PI / 2; put(cap, ex, TOP, 0); });   // v150: tapas de media luna en las dos cabeceras (con VZ más grande se veía el cielo por encima)
        [-0.32, 0, 0.32].forEach((a) => { const bg = new THREE.CylinderGeometry(VZ - 0.08, VZ - 0.08, L2 - 3, 6, 1, true, Math.PI / 2 + a - 0.07, 0.14).rotateZ(Math.PI / 2);
          const band = new THREE.Mesh(bg, basic(0xf2d9a4, { side: THREE.DoubleSide, fog: false })); band.scale.y = 0.9; put(band, XC, TOP - 0.05, 0); }); }
      // ---- carteles de los locales (sur = servicios hechos a mano; norte = los negocios de antes) ----
      const SERV = [['REGISTRO', 'AGUA', 'COMEDOR', 'COMEDOR', 'RACIONES', 'OBJETOS PERDIDOS', 'DUCHAS', 'BAÑOS'], ['DORMITORIO A', 'DORMITORIO A', 'DORMITORIO B', 'DORMITORIO B', 'FAMILIAS', 'FAMILIAS', 'NIÑOS', 'NIÑOS'],
        ['ENFERMERÍA', 'ENFERMERÍA', 'URGENCIAS', 'URGENCIAS', 'PEDIATRÍA', 'LABORATORIO', 'FARMACIA', 'AISLAMIENTO'], ['RADIO', 'COMUNICACIONES', 'GENERADORES', 'GENERADORES', 'DEPÓSITO', 'DEPÓSITO', 'MANDO', 'SOLO PERSONAL']];
      const OLD = ['MODA 24', 'ZAPATERÍA LUNA', 'TECNO PLAZA', 'JUGUETES', 'HELADOS', 'LIBRERÍA', 'ÓPTICA', 'CELULARES', 'CAFÉ DEL ATRIO', 'DEPORTES', 'BANCO', 'FARMACIA 24H', 'CINE', 'ARCADE', 'GIMNASIO', 'BOLERA', 'HOGAR Y DECO', 'TIENDA DE CONVENIENCIA'];
      const OLDC = ['#c2342d', '#2f6fd6', '#1f8f4e', '#e08a1e', '#7a3aa8', '#222a33'];
      const signCache = {}, shopCache = {};
      // letrero: el texto se achica solo hasta entrar (antes se cortaba); locales = cartel de color con borde; servicios = papel con cinta y marcador (v148)
      const signTex = (txt, hand, col) => signCache[txt + hand] || (signCache[txt + hand] = canvasTex(512, 96, (g, w, h) => {
        if (hand) {
          g.fillStyle = '#ecdfc0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,98,60,.18)'; for (let i = 0; i < 90; i++) g.fillRect(rnd() * w, rnd() * h, 6, 2);
          g.strokeStyle = '#8a7c5a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = 'rgba(240,226,150,.85)'; g.fillRect(14, -4, 70, 20); g.fillRect(w - 84, h - 16, 70, 20);   // cintas
        } else {
          const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
        }
        let fs = hand ? 58 : 62; const fam = hand ? '"Segoe Print","Bradley Hand","Comic Sans MS",Arial,sans-serif' : '"Arial Black",Impact,Arial,sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = (hand ? '700 ' : '900 ') + fs + 'px ' + fam; fs -= 2; } while (g.measureText(txt).width > w - 56 && fs > 18);
        if (!hand) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(txt, w / 2 + 3, h / 2 + 5); }
        g.fillStyle = hand ? '#1d1a16' : '#ffffff'; g.fillText(txt, w / 2, h / 2 + 2); }));
      // vidriera + puerta de cada local en una sola textura: abiertos con interior de color, cerrados con cortina metálica
      const shopTex = (kind) => shopCache[kind] || (shopCache[kind] = canvasTex(512, 256, (g, w, h) => {
        g.fillStyle = '#2b2d33'; g.fillRect(0, 0, w, h);
        const pane = (x, y, pw, ph) => {
          if (kind === 'shut') {
            g.fillStyle = '#5b5f68'; g.fillRect(x, y, pw, ph); g.fillStyle = 'rgba(20,22,26,.45)'; for (let q = 0; q < ph; q += 9) g.fillRect(x, y + q, pw, 2);
            g.fillStyle = 'rgba(70,40,30,.25)'; for (let q = 0; q < 14; q++) g.fillRect(x + rnd() * pw, y, 4, ph * (0.3 + rnd() * 0.7));
            g.fillStyle = '#222'; g.fillRect(x + pw / 2 - 7, y + ph - 22, 14, 11); return;
          }
          const C = { serv: ['#e2b072', '#8d5b30'], pink: ['#c35a93', '#5d2146'], blue: ['#4796c4', '#1a3e57'] }[kind];
          const gr = g.createLinearGradient(0, y, 0, y + ph); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(x, y, pw, ph);
          g.fillStyle = 'rgba(0,0,0,.30)'; for (let q = 0; q < 3; q++) g.fillRect(x + 10, y + 34 + q * 52, pw - 20, 5);                      // repisas
          g.fillStyle = 'rgba(0,0,0,.22)'; for (let q = 0; q < 5; q++) g.fillRect(x + 20 + q * (pw / 5.4), y + ph * 0.45, 20, ph * 0.5);       // siluetas de estantes y mostrador
        };
        pane(16, 16, 336, 224); pane(372, 16, 124, 224);
        g.fillStyle = 'rgba(255,255,255,.14)'; [[16, 336], [372, 124]].forEach(([x, pw]) => { g.beginPath(); g.moveTo(x + pw * 0.15, 16); g.lineTo(x + pw * 0.42, 16); g.lineTo(x + pw * 0.05, 240); g.lineTo(x - pw * 0.22, 240); g.fill(); });   // reflejo
        g.fillStyle = '#2b2d33'; g.fillRect(184, 16, 8, 224); g.fillRect(362, 16, 10, 224); g.fillRect(372, 16, 124, 6);                           // parteluces y marco de la puerta
        g.fillStyle = '#c4c8d0'; g.fillRect(380, 100, 6, 62); g.fillRect(482, 100, 6, 62);                                                       // manijas
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(16, 214, 336, 26); g.fillRect(372, 214, 124, 26);                                            // zócalo
      }));
      // ---- locales (v149): pared con puerta, vidriera transparente, cuarto amueblado, puertas con llave, llaves y gente (06_interior/02_mall_recorrible.js) ----
      MALL.data = mallShops({ B, put, basic, signTex, SERV, OLD, OLDC, plasterMat, MX, MZ, FY, LEN, WZ, TOP, XW, NB, BX0 });
      // ---- cartel grande de la cabecera oeste ----
      { const big = new THREE.Mesh(new THREE.PlaneGeometry(22, 4.4), basic(0xffffff, { map: canvasTex(1024, 200, (g, w, h) => {
          g.fillStyle = '#071a12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffb0'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
          g.fillStyle = '#e8fff0'; g.font = '900 104px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REFUGIO', w / 2, h / 2 + 6); }), fog: false })); big.rotation.y = Math.PI / 2; put(big, XW + 0.1, 10, 0); }
      // ---- escaleras eléctricas en zigzag (planta baja → piso 3) con sus descansos ----
      MALL.cores.forEach((eo) => { B(10, 0.5, 2 * VZ, CONC, eo - 29, FY[1] - 0.25, 0); B(8, 0.5, 2 * VZ, CONC, eo - 4, FY[2] - 0.25, 0); B(10, 0.5, 2 * VZ, CONC, eo - 29, FY[3] - 0.25, 0);
        mallTilePlane(eo - 29, FY[1] + 0.015, 0, 10, 2 * VZ); mallTilePlane(eo - 4, FY[2] + 0.015, 0, 8, 2 * VZ); mallTilePlane(eo - 29, FY[3] + 0.015, 0, 10, 2 * VZ); });   // v160: los descansos llevan la misma baldosa del atrio
      // v160 · escalones de verdad (huella estriada, contrahuella oscura, borde amarillo), zócalos de acero, divisorias, baranda de vidrio con montantes y pasamanos (00_escalones_y_baldosa.js)
      for (const eo of MALL.cores) for (let k = 0; k < 3; k++)
        mallEscalera({ x0: eo + (k % 2 === 0 ? -8 : -24), x1: eo + (k % 2 === 0 ? -24 : -8), y0: FY[k], y1: FY[k + 1], zc: mallEscZ(k), halfW: 2.28, lanes: 2, moving: true, dirs: [-1, 1], ctx: { MX, MZ, pm, PQ, glass: glassMat, signTex, basic } });   // v163: 2 escaleras ELÉCTRICAS por tramo (z<0 baja · z>0 sube), con escalones que se mueven
      // ---- jardín del atrio: lecho con palmeras (la foto 2) ----
      cyl(3.6, 3.8, 0.5, 0x6b5a45, MX + 2, 0.25, MZ, 18, 0.03); cyl(3.3, 3.3, 0.06, 0x2a1d14, MX + 2, 0.52, MZ, 18);
      const mallPalm = (x, z, h) => {
        const lean = range(-0.1, 0.1), tr = cyl(0.22, 0.36, h, 0x6b4a32, MX + x, h / 2 + 0.5, MZ + z, 7); tr.rotation.z = lean;
        for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2, fr = Toon.box(0.34, 0.06, range(3.2, 4.2), q % 2 ? 0x1d4a2a : 0x2a6a38, 0); fr.position.set(MX + x + Math.sin(a) * 1.7, h + 0.4 - (q % 3) * 0.2, MZ + z + Math.cos(a) * 1.7); fr.rotation.set(0.55, a, 0); scene.add(fr); }
        cyl(0.4, 0.4, 0.4, 0x4a331f, MX + x, h + 0.35, MZ + z, 6);
      };
      [[0.2, -1.2, 8.4], [3.2, 1.4, 9.6], [5, -1.8, 7.4], [1.4, 2.2, 6.8], [-0.8, 0.4, 7.8]].forEach(([x, z, h]) => mallPalm(x, z, h));
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(0.5, 0.6, 0.5, 0x2f6a3a, MX + 2 + Math.cos(a) * 2.6, 0.75, MZ + Math.sin(a) * 2.6, 6); }   // arbustos del borde
      // ---- quioscos beige con techo (la foto 2): agua e información ----
      [[12, -7.3, 'AGUA'], [-12, 6.4, 'INFORMACIÓN']].forEach(([x, z, t]) => {
        B(2.8, 1.1, 1.7, 0xe3c47a, x, 0.55, z); B(3.2, 0.15, 2.1, 0xcfd0c8, x, 2.6, z); [-1, 1].forEach((q) => { B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z + 0.9); B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z - 0.9); });
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), basic(0xffffff, { map: signTex(t, true, '#222') })); put(ks, x, 2.9, z + (z < 0 ? 1.12 : -1.12)).rotation.y = z < 0 ? 0 : Math.PI;
      });
      for (let i = 0; i < 6; i++) cyl(0.45, 0.45, 0.9, 0x2f6fd6, MX + 14 + (i % 3) * 1.0, 0.45 + Math.floor(i / 3) * 0.9, MZ - 6.6, 10, 0.02);   // bidones de agua
      // ---- comedor: mesas largas (oeste) y zona de juegos con pasto sintético (este) ----
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { B(5.2, 0.78, 1.3, 0x9a7a52, -27 + c * 7, 0.39, -4.4 + r * 4.4); B(5.2, 0.4, 0.4, 0x6a4a2a, -27 + c * 7, 0.2, -4.4 + r * 4.4 - 1.1); B(5.2, 0.4, 0.4, 0x6a4a2a, -27 + c * 7, 0.2, -4.4 + r * 4.4 + 1.1); }
      B(9, 0.05, 6, 0x2f8f4a, 21, 0.06, 4.4);
      [[0xe0553a, 0, 0], [0x3a7ad6, 2.4, -1], [0xf2c230, -2.4, 1.2], [0x2fa05a, 0.8, 1.8]].forEach(([c, dx, dz], i) => { B(1.1, 0.9 + (i % 2) * 0.4, 1.1, c, 21 + dx, 0.5, 4.4 + dz); B(0.4, 0.15, 1.2, 0xffffff, 21 + dx, 1.0 + (i % 2) * 0.4, 4.4 + dz); });
      for (let i = 0; i < 7; i++) B(0.12, 0.9, 0.12, i % 2 ? 0xe0553a : 0x3a7ad6, 16.6 + i * 0.95, 0.5, 7.3);                    // la valla de colores (foto 2)
      // ---- luces: cálidas, repartidas por el atrio (el pool las reparte; no recompila shaders) ----
      [[28, 9], [10, 9], [-8, 9], [-26, 9], [-44, 9], [-62, 9], [-68, 8], [-80, 9], [-98, 9], [-116, 9], [-134, 9], [-152, 9]].forEach(([x, y], i) => { const l = new THREE.PointLight(0xffe3b8, 1.05, 42, 2); l.position.set(MX + x, y, MZ); scene.add(l); });
      [[18, -14.5, 2.6], [-18, 14.5, 2.6], [-60, 14.5, 2.6], [-100, -14.5, 2.6], [-140, 14.5, 2.6]].forEach(([x, z, y]) => { const l = new THREE.PointLight(0xfff0d0, 0.6, 22, 2); l.position.set(MX + x, y, MZ + z); scene.add(l); });
      interiorK = 0.55; setMood(currentMood);                                                              // v148: menos ambiente y sin «sol» adentro
      if (typeof window !== 'undefined') { window.__BLOOM_MUL = 0.3; window.__BLOOM_THR = 0.12; }        // y menos resplandor
      mallPhysics({ B, put, MX, MZ, FY, LEN, VZ, WZ, XW });
      mallPlaza({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP });                           // v150: la plaza central (fuente, plazoleta de comidas, quioscos, bancas)
      mallBogota({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP, XW, L2, XC });   // v151 · identidad del documento: senderos de piedra, jardines verticales, lámparas, códigos de color, Plaza de las Flores
      mallTerraza({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP, XW });
      mallExterior({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, XW });   // v154 · paso 4: parqueadero con puente peatonal, metro elevado y avenidas
      mallNivel4({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP, XW });   // v153 · paso 3: nivel 4 (anillo de consultorios y oficinas)
      mallTemas({ B, put, basic, signTex, MX, MZ, FY, WZ });   // v152 · paso 2: carteles y neón del cine, arcade, plazoleta de comidas e hipermercado   // v151 · paso 1: terraza occidental al aire libre (pádel, food trucks, murales, bar)
      mallAnexo({ B, put, basic, MX, MZ, pm, PQ, glassMat, signTex });   // v172 · anexo «Plaza de las Américas» (parte 1: rotonda con domo, entrada monumental, 4 alas en su primer tramo)
      mallGalerias({ B, put, basic, MX, MZ, signTex });   // v178 · galerías en anillo que salen del atrio (el mall deja de ser un tubo recto)
      pm.flush();                                                  // v149: pisos, rampas, barandas y colisiones (se camina por todo el mall)
      return MALL;
    }
