// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 8) ═══ contiene: mallExterior (v154 · paso 4: avenidas que rodean el mall, metro elevado con estación y tren detenido, edificio de parqueaderos de 4 niveles conectado a la terraza por un puente peatonal cubierto sobre la avenida sur) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function mallExterior(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, XW } = c, Y = MALL.FY[3], CONC = 0xcfc6b4, DARK = 0x1d2024;
      const gl = basic(0xbfe6f2, { transparent: true, opacity: 0.25, depthWrite: false });
      const rail = (x0, x1, z0, z1, y) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); put(new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), gl), (x0 + x1) / 2, y + 0.55, (z0 + z1) / 2); B(w + 0.04, 0.07, d + 0.04, 0xcfd4da, (x0 + x1) / 2, y + 1.12, (z0 + z1) / 2); solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, y, y + 1.2); };
      // ---- avenidas de alto flujo: norte, sur y oeste (carriles, línea central amarilla, andén) ----
      const lane = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#2d2a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (62 + ((rnd() * 28) | 0)) + ',58,60,.5)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
        g.fillStyle = '#d9b830'; g.fillRect(0, h / 2 - 5, w, 3); g.fillRect(0, h / 2 + 2, w, 3); g.fillStyle = '#e8e8e0'; [h * 0.25, h * 0.75].forEach((y) => { for (let x = 0; x < w; x += 64) g.fillRect(x, y - 2, 32, 4); }); });
      const avenue = (len, wid, x, z, alongZ) => { const geo = new THREE.PlaneGeometry(len, wid).rotateX(-Math.PI / 2); if (alongZ) geo.rotateY(Math.PI / 2); flat(geo, lane, 0xffffff, MX + x, 0.02, MZ + z, { rep: [len / 16, 1] });
        [-1, 1].forEach((q) => B(alongZ ? 3 : len, 0.18, alongZ ? len : 3, 0xa89e8c, alongZ ? x + q * (wid / 2 + 1.5) : x, 0.09, alongZ ? z : z + q * (wid / 2 + 1.5))); };
      const AVX0 = -386, XE_AVE = 70;   // borde oeste de la avenida oeste · extremo este de las avenidas norte y sur
      // v191: la avenida oeste (y el metro) se corren AFUERA del complejo: el anexo (x −345 …) queda pegado al atrio y la avenida pasa por su costado oeste.
      const AVX = -374, VX = -400, VY = 12.0;   // eje de la avenida oeste · eje del viaducto del metro (en el borde exterior, no en el medio)
      avenue(XE_AVE - AVX0, 24, (AVX0 + XE_AVE) / 2, 112, false); avenue(XE_AVE - AVX0, 24, (AVX0 + XE_AVE) / 2, -112, false);   // v178: las avenidas norte y sur van a ±112 m (galerías hasta z ≈ ±75) · v191: arrancan en la avenida oeste
      avenue(300, 24, AVX, 0, true);   // v191: la avenida oeste ahora sí se dibuja (antes quedaba dentro de un comentario)
      // ---- metro elevado (v191: en el borde exterior, al oeste de la avenida oeste, no en el medio): pilares, tablero, estación y tren detenido ----
      for (let z = -140; z <= 140; z += 20) { pm.add(PQ(0x8a8a86), 2.2, VY, 2.2, MX + VX, VY / 2, MZ + z); pm.add(PQ(0x8a8a86), 5.0, 1.0, 2.6, MX + VX, VY - 0.4, MZ + z); }
      B(7, 1.1, 300, 0x76767a, VX, VY + 0.55, 0); [-1, 1].forEach((q) => B(0.25, 1.2, 300, 0x5a5a60, VX + q * 3.4, VY + 1.7, 0));
      B(12, 0.3, 44, DARK, VX, VY + 6.4, 0); [-1, 1].forEach((q) => [-18, -6, 6, 18].forEach((z) => B(0.3, 5.4, 0.3, DARK, VX + q * 5.6, VY + 3.9, z)));
      B(10, 0.3, 40, 0x76767a, VX, VY + 0.7, 0);                                                           // andén de la estación
      { const st = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.4), basic(0xffffff, { map: signTex('ESTACIÓN · REFUGIO', false, '#c2342d'), side: THREE.DoubleSide, fog: false })); put(st, VX, VY + 7.4, 21); }
      [[-30, 0xb8bcc4], [-12, 0xb8bcc4], [6, 0xb8bcc4]].forEach(([z, col]) => { B(3.0, 3.3, 17, col, VX + 1.6, VY + 2.8, z); B(3.05, 0.5, 17.05, 0xc2342d, VX + 1.6, VY + 2.5, z); for (let q = 0; q < 6; q++) B(3.05, 0.9, 1.6, 0x14161a, VX + 1.6, VY + 3.4, z - 7 + q * 2.8); });
      // ---- edificio de parqueaderos (4 niveles) al sur, a la altura de la terraza (nivel 3 = y 13,8) ----
      const PX0 = -202, PX1 = -122, PZ0 = -142, PZ1 = -62, PCX = (PX0 + PX1) / 2, PCZ = (PZ0 + PZ1) / 2, LV = [0, 4.6, 9.2, Y, 18.4];
      LV.slice(1).forEach((y) => { B(PX1 - PX0, 0.4, PZ1 - PZ0, CONC, PCX, y - 0.2, PCZ); [[PX1 - PX0, 0.3, PCX, PZ0], [PX1 - PX0, 0.3, PCX, PZ1]].forEach(([w, d, x, z]) => pm.add(PQ(0xb8ad98), w, 0.9, d, MX + x, y + 0.45, MZ + z)); [PX0, PX1].forEach((x) => pm.add(PQ(0xb8ad98), 0.3, 0.9, PZ1 - PZ0, MX + x, y + 0.45, MZ + PCZ)); });
      for (let xi = 0; xi < 6; xi++) for (let zi = 0; zi < 5; zi++) pm.add(PQ(0x8f877a), 1.1, 18.4, 1.1, MX + PX0 + 2 + xi * 15.2, 9.2, MZ + PZ0 + 2 + zi * 19.2);
      { const bay = (x, y, z, col, alongZ) => pm.add(PQ(col), alongZ ? 1.9 : 4.4, 0.7, alongZ ? 4.4 : 1.9, MX + x, y + 0.55, MZ + z) && pm.add(PQ(0x1d2024), alongZ ? 1.6 : 2.2, 0.55, alongZ ? 2.2 : 1.6, MX + x, y + 1.15, MZ + z);
        const COL = [0xb8bcc4, 0x2f3a56, 0x7a2a2a, 0xe8e4da, 0x2a2e33, 0x3a6a4a, 0x8a7a55];
        LV.slice(0, 4).forEach((y, li) => [-70, -86, -112, -128].forEach((z, ri) => { for (let q = 0; q < 24; q++) { const x = PX0 + 4 + q * 3.2; if ((q * 7 + ri * 5 + li * 3) % 5 < (li === 3 ? 2 : 3)) { if (li === 3 && x > -186 && x < -174) continue; bay(x, y, z, COL[(q + ri + li) % 7], true); if (li === 3) solidY(MX + x - 1.0, MX + x + 1.0, MZ + z - 2.3, MZ + z + 2.3, Y, Y + 1.7); } } })); }
      floors.push({ minX: MX + PX0, maxX: MX + PX1, minZ: MZ + PZ0, maxZ: MZ + PZ1, y: Y });
      rail(PX0, PX0, PZ0, PZ1, Y); rail(PX1, PX1, PZ0, PZ1, Y); rail(PX0, PX1, PZ0, PZ0, Y); rail(PX0, -182, PZ1, PZ1, Y); rail(-178, PX1, PZ1, PZ1, Y);   // barandas del nivel 3 (con el hueco del puente)
      [-210, -194, -162, -146].forEach((x) => { solidY(MX + x - 0.55, MX + x + 0.55, MZ - 100.55, MZ - 99.45, Y, 22); solidY(MX + x - 0.55, MX + x + 0.55, MZ - 70.55, MZ - 69.45, Y, 22); });
      B(7, 5, 7, CONC, PX1 - 4.5, Y + 2.5, PZ0 + 4.5); solidY(MX + PX1 - 8, MX + PX1 - 1, MZ + PZ0 + 1, MZ + PZ0 + 8, Y, Y + 5.2);
      { const sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.8), basic(0xffffff, { map: signTex('ESCALERAS', false, '#1f5f9a'), side: THREE.DoubleSide })); put(sg, PX1 - 4.5, Y + 3.2, PZ0 + 8.1); }
      { const ps = new THREE.Mesh(new THREE.PlaneGeometry(26, 3), basic(0xffffff, { side: THREE.DoubleSide, fog: false, map: canvasTex(1024, 120, (g, w, h) => { g.fillStyle = '#12304a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff'; g.font = '900 78px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARQUEADERO · NIVEL 3', w / 2, h / 2 + 4); }) })); put(ps, -180, 21.2, PZ1 + 0.2); }
      [[-182, -90], [-142, -90], [-162, -125]].forEach(([x, z]) => { const l = new THREE.PointLight(0xffe0b0, 0.9, 40, 2); l.position.set(MX + x, Y + 3.6, MZ + z); scene.add(l); });
      // ---- puente peatonal cubierto: terraza (z −24) → parqueadero (z −62), sobre la avenida sur ----
      { const bx = -180, z0 = -23.6, z1 = -62.2, zc = (z0 + z1) / 2, ln = z0 - z1;
        B(4, 0.4, ln, CONC, bx, Y - 0.2, zc); floors.push({ minX: MX + bx - 2, maxX: MX + bx + 2, minZ: MZ + z1, maxZ: MZ + z0, y: Y });
        [-2, 2].forEach((q) => { rail(bx + q, bx + q, z1, z0, Y); B(0.1, 3.4, ln, 0x2a2e33, bx + q, Y + 3.3, zc); put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, ln), gl), bx + q, Y + 2.3, zc); });
        B(4.6, 0.25, ln, DARK, bx, Y + 4.1, zc); for (let z = z1 + 3; z < z0; z += 6) { B(0.2, 4.0, 0.2, DARK, bx - 2.2, Y + 2.1, z); B(0.2, 4.0, 0.2, DARK, bx + 2.2, Y + 2.1, z); B(4.6, 0.2, 0.2, DARK, bx, Y + 4.0, z); }
        // v191: sin apoyos: el puente cruza por encima del techo de la Galería Suroeste
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.5), basic(0xffffff, { map: signTex('PUENTE · PARQUEADERO', false, '#12304a'), side: THREE.DoubleSide, fog: false })); put(sg, bx, Y + 3.5, z0 - 2); }
      // ---- carros detenidos en las avenidas y el perfil de la ciudad al norte y sur ----
      [[-120, 106], [-60, 118], [20, 106], [-150, -106], [-90, -118], [-20, -106], [-380, 60], [-368, -70], [-380, 110]].forEach(([x, z], i) => { const al = Math.abs(x + 374) < 15; pm.add(PQ([0x7a2a2a, 0xb8bcc4, 0x2f3a56, 0xe8e4da][i % 4]), al ? 1.9 : 4.4, 0.8, al ? 4.4 : 1.9, MX + x, 0.55, MZ + z); pm.add(PQ(0x1d2024), al ? 1.6 : 2.2, 0.55, al ? 2.2 : 1.6, MX + x, 1.2, MZ + z); });
      for (let i = 0; i < 16; i++) { [1, -1].forEach((q) => { const w = 9 + rnd() * 8, h = 22 + rnd() * 30, d = 9 + rnd() * 6, x = -190 + i * 18 + rnd() * 4, z = q * (q > 0 ? 95 : 175) + rnd() * 8;
        if (q > 0 && ENTRADAS_NORTE.some((xc) => Math.abs(x - xc) < w / 2 + 12)) return;   // v192: las torres del perfil no tapan las dos Entradas Norte (se siguen consumiendo los rnd() para no mover las demás)
        B(w, h, d, 0x3a1218, x, h / 2, z); }); }
    }
