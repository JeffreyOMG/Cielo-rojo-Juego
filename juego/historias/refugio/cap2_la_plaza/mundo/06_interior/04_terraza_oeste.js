// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 5) ═══ contiene: mallTerraza (v151 · paso 1: terraza occidental al aire libre en el piso 3: 6 canchas de pádel, food trucks, murales, bar, bancas, barandas, luz propia; v161: cajas y vidrios fundidos por material; se entra por la puerta del muro oeste, galería sur del piso 3) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function mallTerraza(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, FY, XW } = c, Y = FY[3], X0 = XW - 0.6, X1 = -214, ZN = 24, ZS = -24;   // plataforma: x de −170,6 a −214 · z ±24 · a la altura del piso 3
      const XC = (X0 + X1) / 2, LX = X0 - X1, LZ = ZN - ZS;
      // v161: todo lo que es caja se funde por material con el fusionador del mall (pm): Bm = caja de color, Gm = caja con un material dado (vidrio, malla, bombillos). Antes eran ~230 mallas sueltas.
      const Bm = (w, h, d, col, x, y, z) => { pm.add(PQ(col), w, h, d, MX + x, y, MZ + z); }, Gm = (mt, w, h, d, x, y, z) => { pm.add(mt, w, h, d, MX + x, y, MZ + z); };
      floors.push({ minX: MX + X1, maxX: MX + XW + 0.6, minZ: MZ + ZS, maxZ: MZ + ZN, y: Y });   // se solapa 0,6 m con la galería (el espesor del muro): sin hueco al pasar la puerta
      // ---- losa (v191: el techo del salón de la plaza grande) y el suelo de la calle ----
      const deck = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c9bca6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const q = 170 + ((rnd() * 40) | 0); g.fillStyle = 'rgba(' + q + ',' + (q - 10) + ',' + (q - 30) + ',.35)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } g.strokeStyle = 'rgba(90,76,58,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
      flat(new THREE.PlaneGeometry(LX, LZ).rotateX(-Math.PI / 2), deck, 0xffffff, MX + XC, Y + 0.02, MZ, { rep: [LX / 2.5, LZ / 2.5] });
      Bm(LX, 0.6, LZ, 0x8a7a68, XC, Y - 0.3, 0); /* v191: se quita el volumen macizo de abajo: ahora es el salón cubierto de la plaza grande (13_anexo_entrada.js) */
      { const asph = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2d2a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(' + (60 + ((rnd() * 30) | 0)) + ',56,58,.5)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } });
        flat(new THREE.PlaneGeometry(190, 150).rotateX(-Math.PI / 2), asph, 0xffffff, MX + XW - 105, 0.01, MZ, { rep: [38, 30] }); }
      // ---- barandas de vidrio con pasamanos (el borde de la terraza no se cruza) ----
      const gl = basic(0xbfe6f2, { transparent: true, opacity: 0.25, depthWrite: false });
      const rail = (x0, x1, z0, z1) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); Gm(gl, w, 1.1, d, (x0 + x1) / 2, Y + 0.55, (z0 + z1) / 2); Bm(w + 0.04, 0.07, d + 0.04, 0xcfd4da, (x0 + x1) / 2, Y + 1.12, (z0 + z1) / 2); solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, Y, Y + 1.2); };
      rail(X0, X0, ZS, -MALL.WZ - 0.7); rail(X0, X0, MALL.WZ + 0.7, ZN);   // a los costados del muro (el muro cubre el resto)
      // ---- murales: muro norte y muro del fondo (arte urbano generado) ----
      const mural = (w, h, seed) => canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => {
        g.fillStyle = '#23242b'; g.fillRect(0, 0, W, H); const pal = ['#ff4fa3', '#34e0ff', '#ffd24a', '#7dff6a', '#ff7a2e', '#9a5cff', '#f4f0e6'];
        for (let i = 0; i < 26; i++) { g.fillStyle = pal[(i * 3 + seed) % 7]; g.globalAlpha = 0.85; const x = rnd() * W, y = rnd() * H, r = 30 + rnd() * 120; if (i % 3 === 0) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } else if (i % 3 === 1) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y + r); g.lineTo(x - r, y + r); g.fill(); } else g.fillRect(x - r, y - r / 3, r * 2, r * 0.7); }
        g.globalAlpha = 1; g.fillStyle = '#12131a'; for (let i = 0; i < 5; i++) { const x = (i + 0.5) * W / 5; g.beginPath(); g.arc(x, H * 0.38, H * 0.12, 0, 6.3); g.fill(); g.fillRect(x - H * 0.1, H * 0.5, H * 0.2, H * 0.4); }
        g.fillStyle = '#fff'; g.font = '900 ' + Math.round(H * 0.16) + 'px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(seed ? 'BOGOTÁ VIVE' : 'REFUGIO', W / 2, H * 0.97); });
      { const w1 = new THREE.Mesh(new THREE.BoxGeometry(LX, 4.4, 0.4), new THREE.MeshLambertMaterial({ map: mural(LX, 4.4, 1) })); put(w1, XC, Y + 2.2, ZN - 0.2); solidY(MX + X1, MX + X0, MZ + ZN - 0.45, MZ + ZN + 0.1, Y, Y + 4.5);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, LZ), new THREE.MeshLambertMaterial({ map: mural(LZ, 4.4, 2) })); put(w2, X1 + 0.2, Y + 2.2, 0); solidY(MX + X1 - 0.1, MX + X1 + 0.45, MZ + ZS, MZ + ZN, Y, Y + 4.5);
        [[X1, -182], [-178, X0]].forEach(([a, b]) => { const w3 = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x3a3d45 })); put(w3, (a + b) / 2, Y + 0.6, ZS + 0.15); }); }
      rail(X1 + 0.4, -182, ZS, ZS); rail(-178, X0, ZS, ZS);   // costado sur: baranda, con el hueco (x −182…−178) del puente peatonal al parqueadero (v154)
      // ---- 6 canchas de pádel (2 columnas × 3 filas) con vidrio y malla, red al centro, entrada de costado ----
      const lineTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#1f5f9a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f0'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.moveTo(w * 0.22, 6); g.lineTo(w * 0.22, h - 6); g.moveTo(w * 0.78, 6); g.lineTo(w * 0.78, h - 6); g.moveTo(w * 0.22, h / 2); g.lineTo(w * 0.78, h / 2); g.stroke(); });
      const CL = 13, CW = 7, meshM = basic(0x20242a, { transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
      [-184, -199].forEach((cx) => [-9.2, 0, 9.2].forEach((cz) => {
        flat(new THREE.PlaneGeometry(CL, CW).rotateX(-Math.PI / 2), lineTex, 0xffffff, MX + cx, Y + 0.04, MZ + cz, { rep: [1, 1] });
        [-1, 1].forEach((q) => { Gm(gl, 0.1, 3.0, CW, cx + q * CL / 2, Y + 1.5, cz);                // vidrio de los fondos
          Gm(meshM, CL, 2.0, 0.04, cx, Y + 1.0, cz + q * CW / 2);      // malla de los costados
          Bm(CL, 0.1, 0.1, 0x2a2e33, cx, Y + 2.05, cz + q * CW / 2); Bm(0.12, 3.1, 0.12, 0x2a2e33, cx + q * CL / 2, Y + 1.55, cz + q * CW / 2); Bm(0.12, 3.1, 0.12, 0x2a2e33, cx - q * CL / 2, Y + 1.55, cz + q * CW / 2); });
        Bm(0.06, 0.95, CW, 0xf4f4f0, cx, Y + 0.5, cz);                                                                                           // red
        solidY(MX + cx - CL / 2 - 0.15, MX + cx - CL / 2 + 0.1, MZ + cz - CW / 2, MZ + cz + CW / 2, Y, Y + 3); solidY(MX + cx + CL / 2 - 0.1, MX + cx + CL / 2 + 0.15, MZ + cz - CW / 2, MZ + cz + CW / 2, Y, Y + 3);
        [-1, 1].forEach((q) => { const zz = cz + q * CW / 2; solidY(MX + cx - CL / 2, MX + cx + 2.2, MZ + zz - 0.1, MZ + zz + 0.1, Y, Y + 2.1); solidY(MX + cx + 4.0, MX + cx + CL / 2, MZ + zz - 0.1, MZ + zz + 0.1, Y, Y + 2.1); });   // entrada de 1,8 m a cada costado
        solidY(MX + cx - 0.05, MX + cx + 0.05, MZ + cz - CW / 2, MZ + cz + CW / 2, Y, Y + 1.0);
      }));
      // ---- food trucks (a lo largo del borde norte, con ventanilla, toldo y letrero) ----
      const awnTex = canvasTex(140, 16, (g, w, h) => { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#f6f1e6' : '#d13a30'; g.fillRect(i * 20, 0, 20, h); } });
      [[-178, 'TACOS', 0xd9482b], [-190, 'AREPAS', 0xe8b030], [-202, 'HAMBURGUESAS', 0x2f8f6a]].forEach(([x, t, col]) => { const z = 21.2;
        Bm(6.2, 2.5, 2.6, col, x, Y + 1.55, z); Bm(1.8, 1.8, 2.5, 0x2a2e33, x + 4.0, Y + 1.15, z); Bm(5.0, 0.9, 0.06, 0x14161a, x - 0.2, Y + 1.7, z - 1.33);
        { const aw = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.08, 1.2), mat(0xffffff, awnTex)); aw.rotation.x = 0.2; put(aw, x - 0.02, Y + 2.65, z - 1.8); }   // toldo a rayas: 1 malla (antes 7 listones)
        [-2, 2].forEach((q) => [-1.35, 1.35].forEach((dz) => cyl(0.5, 0.5, 0.3, 0x111114, MX + x + q, Y + 0.5, MZ + z + dz, 10).rotation.x = Math.PI / 2));
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), basic(0xffffff, { map: signTex(t, false, '#' + col.toString(16).padStart(6, '0')) })); put(ks, x - 0.2, Y + 3.15, z - 1.34).rotation.y = Math.PI;
        solidY(MX + x - 3.2, MX + x + 4.9, MZ + z - 1.4, MZ + z + 1.4, Y, Y + 3.2);
        [0, 1, 2].forEach((i) => { pm.add(PQ(0xcdbd9a), 1.2, 0.07, 1.2, MX + x - 2 + i * 1.8, Y + 0.78, MZ + z - 3.4); cyl(0.05, 0.05, 0.76, 0x66686e, MX + x - 2 + i * 1.8, Y + 0.4, MZ + z - 3.4, 6); solidY(MX + x - 2.6 + i * 1.8, MX + x - 1.4 + i * 1.8, MZ + z - 4.0, MZ + z - 2.8, Y, Y + 1); }); });
      // ---- bar de la terraza (fondo oeste), banquetas, sombrillas y cuerdas de luces ----
      Bm(2.4, 1.2, 12, 0x6a4a2a, X1 + 3.4, Y + 0.6, -2); Bm(2.8, 0.12, 12.4, 0x2a2e33, X1 + 3.4, Y + 1.25, -2); Bm(1.0, 2.6, 12, 0x2a2e33, X1 + 1.2, Y + 1.3, -2); Bm(12.4, 0.12, 3.2, 0x1d1f23, X1 + 3.4, Y + 3.9, -2);
      [-6, -2, 2].forEach((z) => { cyl(0.3, 0.3, 0.1, 0xd13a30, MX + X1 + 5.3, Y + 0.85, MZ + z, 8); cyl(0.05, 0.05, 0.8, 0x66686e, MX + X1 + 5.3, Y + 0.42, MZ + z, 6); });
      solidY(MX + X1 + 2.1, MX + X1 + 4.7, MZ - 8.2, MZ + 4.2, Y, Y + 1.4);
      { const bs = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.0), basic(0xffffff, { map: signTex('BAR · TERRAZA', false, '#7a2a6a') })); bs.rotation.y = Math.PI / 2; put(bs, X1 + 0.5, Y + 4.1, -2); }
      const bulbM = basic(0xffe2a0, { fog: false });
      for (let i = 0; i < 6; i++) { const x = -176 - i * 6.6; Bm(0.04, 0.04, LZ - 3, 0x1d1f23, x, Y + 5.3, 0); for (let q = -3; q <= 3; q++) Gm(bulbM, 0.2, 0.2, 0.2, x, Y + 5.2, q * 7); }
      [[-176, 15.5, 0xd13a30], [-176, -15.5, 0xf6f1e6], [-207, 14, 0xf2c230], [-207, -12, 0xd13a30]].forEach(([x, z, col]) => { cyl(0.06, 0.06, 3.1, 0x66686e, MX + x, Y + 1.55, MZ + z, 6); cyl(0.05, 2.3, 0.7, col, MX + x, Y + 3.3, MZ + z, 14); pm.add(PQ(0xcdbd9a), 1.3, 0.07, 1.3, MX + x, Y + 0.78, MZ + z); solidY(MX + x - 0.7, MX + x + 0.7, MZ + z - 0.7, MZ + z + 0.7, Y, Y + 1.0); });
      // ---- bancas de madera (v161): 5 a lo largo del costado sur, mirando a las canchas; fusionadas, con colisión ----
      [-188, -193, -198, -203, -208].forEach((x) => { const z = -21.9;
        Bm(1.9, 0.08, 0.46, 0x8a5a34, x, Y + 0.46, z); Bm(1.9, 0.5, 0.06, 0x8a5a34, x, Y + 0.82, z - 0.22);
        [-0.8, 0.8].forEach((q) => Bm(0.08, 0.44, 0.4, 0x2a2e33, x + q, Y + 0.22, z));
        solidY(MX + x - 0.95, MX + x + 0.95, MZ + z - 0.3, MZ + z + 0.3, Y, Y + 0.95); });
      // ---- puerta de la galería (marco negro y cartel) ----
      { const G0 = MALL.GATE[0], G1 = MALL.GATE[1], zc = (G0 + G1) / 2; [G0, G1].forEach((z) => Bm(0.5, 3.4, 0.3, 0x1d2024, XW - 0.3, Y + 1.7, z)); Bm(0.5, 0.4, G1 - G0 + 0.6, 0x1d2024, XW - 0.3, Y + 3.5, zc);
        const ds = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), basic(0xffffff, { map: signTex('TERRAZA OESTE · PÁDEL', false, '#1f5f9a'), side: THREE.DoubleSide, fog: false })); ds.rotation.y = Math.PI / 2; put(ds, XW + 0.1, Y + 4.1, zc); }
      // ---- luz propia de la terraza (3 luces cálidas) y perfil de la ciudad detrás ----
      [[-182, 6, 0], [-196, 6, 12], [-196, 6, -12]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffe3b8, 1.0, 46, 2); l.position.set(MX + x, Y + y, MZ + z); scene.add(l); });
      for (let i = 0; i < 14; i++) { const w = 8 + rnd() * 8, h = 20 + rnd() * 26, d = 9 + rnd() * 6, x = X1 - 40 - rnd() * 60, z = -80 + i * 12 + rnd() * 4, y = 10 + rnd() * 12; Bm(w, h, d, 0x3a1218, x, y, z); }
    }
