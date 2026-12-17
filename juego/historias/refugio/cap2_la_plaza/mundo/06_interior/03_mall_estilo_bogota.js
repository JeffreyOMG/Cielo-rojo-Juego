// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 4) ═══ contiene: mallBogota (v151: identidad del megacentro bogotano del documento de diseño: senderos de piedra, jardines verticales, lámparas colgantes, ala por color y la Plaza de las Flores) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v151 · «Megacentro semiabierto latinoamericano» (documento de diseño):
    //   · suelo crema con senderos geométricos de adoquín gris oscuro · columnas negras con jardín vertical · lámparas colgantes geométricas
    //   · wayfinding: 3 alas por color (AZUL = entrada · NARANJA = centro/plaza central · VERDE = Plaza de las Flores), en pilares y carteles colgantes
    //   · PLAZA DE LAS FLORES (ala oeste, x ≈ −151): patio de ladrillo terracota, tarima circular de madera, 2 quioscos de postres/café con toldos rojo y blanco,
    //     sombrillas grandes, esculturas luminosas de colores y un pórtico alto de tres arcos
    // ============================================================
    function mallBogota(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, VZ, TOP, XW, L2, XC } = c, LEN = MALL.LEN;
      const WING = [{ x0: -34, x1: LEN, col: 0x2f6fd6, css: '#2f6fd6', t: 'ALA AZUL · ENTRADA' }, { x0: -106, x1: -34, col: 0xe08a1e, css: '#e08a1e', t: 'ALA NARANJA · CENTRO' }, { x0: XW, x1: -106, col: 0x1f9a54, css: '#1f9a54', t: 'ALA VERDE · PLAZA DE LAS FLORES' }];
      const wingAt = (x) => WING.find((w) => x >= w.x0 && x < w.x1) || WING[0];
      const PXF = -151;   // centro de la Plaza de las Flores (entre el 2.º núcleo de escaleras y el pórtico del fondo)

      // ---- senderos de adoquín con bisel (dos largos + rombos en el centro de cada ala), con filete de latón por dentro y filete del color del ala por fuera (v160; 00_escalones_y_baldosa.js) ----
      for (let i = 0; i < 90; i++) rnd();   // v160: el adoquín viejo gastaba 90 rnd(); se gastan igual para que el resto del mundo salga idéntico
      mallSenderos({ MX, MZ, L2, XC, WING, put });

      // ---- columnas: jardín vertical (arbusto + parches claros) y banda del color del ala ----
      for (let i = 0; i <= 25; i++) {
        const x = XW + 2 + i * 8, w = wingAt(x);
        [-1, 1].forEach((s) => {
          pm.add(PQ(0x2f7a3e), 1.25, 5.2, 1.25, MX + x, 2.9, MZ + s * VZ);
          for (let q = 0; q < 5; q++) pm.add(PQ(q % 2 ? 0x56a64a : 0x1f5a2e), 0.5, 0.5, 1.32, MX + x, 1.0 + q * 0.95 + ((i + q) % 3) * 0.12, MZ + s * VZ + ((q % 2) ? 0.04 : -0.04));
          pm.add(PQ(w.col), 1.1, 0.5, 1.1, MX + x, 5.75, MZ + s * VZ);            // banda de color del ala (orientación sin minimapa)
        });
      }
      // ---- carteles colgantes de cada ala + lámparas colgantes geométricas (octaedros cálidos) ----
      WING.forEach((w) => { const cx = w === WING[2] ? -126 : (w.x0 + w.x1) / 2 + (w === WING[0] ? 12 : 0);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.6), basic(0xffffff, { map: signTex(w.t, false, w.css), side: THREE.DoubleSide, fog: false })); sg.rotation.y = Math.PI / 2; put(sg, cx, 19.5, 0);
        [-4.5, 4.5].forEach((q) => B(0.05, 9, 0.05, 0x2a2e33, cx, 24.0, q)); });
      { const lg = new THREE.OctahedronGeometry(0.85), lm = basic(0xffe2a0, { fog: false });
        for (let x = XW + 12; x < LEN - 4; x += 16) [-5, 5].forEach((z) => { const l = new THREE.Mesh(lg, lm); l.scale.y = 1.5; put(l, x, 21.5, z); B(0.04, 7.5, 0.04, 0x2a2e33, x, 25.4, z); }); }

      // ---- PLAZA DE LAS FLORES ----
      const brickPave = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6a3a2a'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let q = -1; q < 4; q++) { const k = (rnd() * 40) | 0; g.fillStyle = 'rgb(' + (190 - k) + ',' + (92 - k * 0.6) + ',' + (58 - k * 0.4) + ')'; g.fillRect((r % 2 ? 16 : 0) + q * 32 + 1.5, r * 16 + 1.5, 29, 13); } });
      flat(new THREE.PlaneGeometry(28, 2 * VZ - 0.6).rotateX(-Math.PI / 2), brickPave, 0xffffff, MX + PXF + 1, 0.032, MZ, { rep: [28 / 2.4, (2 * VZ - 0.6) / 2.4] });
      // tarima circular de madera (con un anillo más claro)
      cyl(4.6, 4.8, 0.5, 0x6b4426, MX + PXF, 0.25, MZ, 40, 0.03);   // v168: borde de la tarima (madera oscura)
      { const plank = canvasTex(256, 256, (g, w, h) => { const n = 12, pw = w / n; for (let i = 0; i < n; i++) { const k = (rnd() * 34) | 0; g.fillStyle = 'rgb(' + (176 - k) + ',' + (124 - k * 0.8) + ',' + (78 - k * 0.6) + ')'; g.fillRect(i * pw, 0, pw, h);
          g.fillStyle = 'rgba(70,40,20,0.35)'; g.fillRect(i * pw, 0, 2, h); for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(90,55,28,0.22)'; g.fillRect(i * pw + 3 + rnd() * (pw - 7), 0, 1, h); }
          const cut = (rnd() * h) | 0; g.fillStyle = 'rgba(70,40,20,0.35)'; g.fillRect(i * pw, cut, pw, 2); } });   // tablones con vetas y juntas
        flat(new THREE.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), plank, 0xffffff, MX + PXF, 0.52, MZ, { rep: [1, 1] });
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.35, 4.6, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd9b36a })); ring.position.set(MX + PXF, 0.525, MZ); scene.add(ring); }   // aro claro en el borde
      for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; cyl(0.12, 0.12, 4.2, 0x2a2e33, MX + PXF + Math.cos(a) * 4.9, 2.1, MZ + Math.sin(a) * 4.9, 6); }
      B(10.2, 0.1, 0.1, 0xfff0c8, PXF, 4.25, 0); B(0.1, 0.1, 10.2, 0xfff0c8, PXF, 4.25, 0);   // cuerdas de luces sobre la tarima
      solidY(MX + PXF - 4.9, MX + PXF + 4.9, MZ - 4.9, MZ + 4.9, -0.3, 0.6);
      // jardineras de flores en anillo alrededor de la tarima
      const FL = [0xe0557f, 0xf2c230, 0xf4f0e6, 0xb06ad6, 0xff8a3a];
      for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2 + 0.3, x = PXF + Math.cos(a) * 7.6, z = Math.sin(a) * 7.6;
        pm.add(PQ(0xa4502e), 1.7, 0.55, 1.7, MX + x, 0.3, MZ + z); pm.add(PQ(0x2f7a3e), 1.45, 0.3, 1.45, MX + x, 0.7, MZ + z);
        for (let f = 0; f < 4; f++) pm.add(PQ(FL[(q + f) % 5]), 0.34, 0.34, 0.34, MX + x - 0.5 + (f % 2) * 1.0, 0.98, MZ + z - 0.5 + ((f / 2) | 0) * 1.0);
        solidY(MX + x - 0.9, MX + x + 0.9, MZ + z - 0.9, MZ + z + 0.9, -0.3, 1.2); }
      // quioscos de postres/café con toldo rojo y blanco
      [[-141, -8, 'POSTRES'], [-141, 8, 'CAFÉ Y TINTO'], [-161, -8.2, 'HELADOS'], [-161, 8.2, 'FLORES']].forEach(([x, z, t]) => {
        B(3.6, 1.15, 1.9, 0xefe3c8, x, 0.58, z); B(3.8, 0.14, 2.1, 0x7a4a2a, x, 1.2, z);
        for (let q = 0; q < 7; q++) B(0.55, 0.1, 2.7, q % 2 ? 0xf6f1e6 : 0xd13a30, x - 1.65 + q * 0.55, 2.75 - 0.0, z).rotation.x = (z < 0 ? 1 : -1) * 0.12;
        [-1, 1].forEach((q) => { B(0.1, 2.2, 0.1, 0x2a2e33, x + q * 1.8, 1.7, z - 1.0); B(0.1, 2.2, 0.1, 0x2a2e33, x + q * 1.8, 1.7, z + 1.0); });
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), basic(0xffffff, { map: signTex(t, true, '#222') })); put(ks, x, 3.05, z + (z < 0 ? 1.4 : -1.4)).rotation.y = z < 0 ? 0 : Math.PI;
        solidY(MX + x - 1.9, MX + x + 1.9, MZ + z - 1.0, MZ + z + 1.0, -0.3, 2.9); });
      // sombrillas grandes con mesita
      [[-146, 5.4, 0xd13a30], [-156, 5.4, 0xf6f1e6], [-146, -5.4, 0xf2c230], [-156, -5.4, 0xd13a30], [-159, 0, 0xf6f1e6]].forEach(([x, z, col]) => {
        cyl(0.06, 0.06, 3.1, 0x66686e, MX + x, 1.55, MZ + z, 6); cyl(0.05, 2.3, 0.7, col, MX + x, 3.3, MZ + z, 14); pm.add(PQ(0xcdbd9a), 1.3, 0.07, 1.3, MX + x, 0.78, MZ + z); solidY(MX + x - 0.7, MX + x + 0.7, MZ + z - 0.7, MZ + z + 0.7, -0.3, 1.0); });
      // esculturas luminosas de colores
      [[-139, 0, 0x34e0ff], [-163, 0, 0xff4fd8], [-151, -10.6, 0x9dff4a], [-151, 10.6, 0xffa12e]].forEach(([x, z, col]) => {
        cyl(0.5, 0.7, 1.0, 0x2a2e33, MX + x, 0.5, MZ + z, 8); const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), basic(col, { fog: false })); put(m1, x, 1.9, z);
        const m2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 6, 18), basic(col, { fog: false })); m2.rotation.x = Math.PI / 2.4; put(m2, x, 1.9, z);
        try { Lighting.halo(MX + x, 2.0, MZ + z, { color: col, size: 7, power: 0.5, tag: 'mallflor' }); } catch (e) {}
        solidY(MX + x - 0.8, MX + x + 0.8, MZ + z - 0.8, MZ + z + 0.8, -0.3, 2.8); });
      // pórtico alto de tres arcos de ladrillo (cierra la plaza por el oeste)
      { const PXA = -166.2; [-9, -3, 3, 9].forEach((z) => { B(1.1, 7.2, 1.1, 0xb8643e, PXA, 3.6, z); solidY(MX + PXA - 0.55, MX + PXA + 0.55, MZ + z - 0.55, MZ + z + 0.55, -0.3, 8); });
        [-6, 0, 6].forEach((z) => { const arc = Toon.make(new THREE.TorusGeometry(3, 0.42, 6, 20, Math.PI), 0xb8643e, 0.02); arc.rotation.y = Math.PI / 2; put(arc, PXA, 7.2, z); });
        B(1.3, 0.5, 20.6, 0xa0522d, PXA, 7.9, 0); }
      // cartel colgante de la plaza
      { const hs = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), basic(0xffffff, { side: THREE.DoubleSide, fog: false, map: canvasTex(1024, 190, (g, w, h) => {
          g.fillStyle = '#12301c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd24a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#fff3d0'; g.font = '900 78px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PLAZA DE LAS FLORES', w / 2, h / 2 + 4); }) }));
        hs.rotation.y = Math.PI / 2; put(hs, PXF + 0.2, 16, 0); [-5, 5].forEach((q) => B(0.06, 12, 0.06, 0x2a2e33, PXF + 0.2, 22.2, q)); }
    }
