// ═══ CAP 2 · MUNDO · plaza_y_refugio · 05/07 ═══ contiene: plaza (suelo, fuente, árboles, bancos), refugio (fachada, cartel), reflectores, searchlights, barricadas, carpas ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  La PLAZA CENTRAL con el refugio iluminado al fondo (oeste del cruce)
    // ============================================================
    const PX0 = LAY.plazaX0, PX1 = LAY.plazaX1, PZ = LAY.z0, PCX = (PX0 + PX1) / 2, PW = PX0 - PX1;
    // suelo de baldosas terracota (v145 · borrador según la foto: plaza rojiza con losas grises y cuadros azules)
    { const tiles = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#8c4a3e'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { const q = 110 + ((rnd() * 55) | 0); g.fillStyle = 'rgb(' + (q + 30) + ',' + (q - 30) + ',' + (q - 34) + ')'; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
        g.strokeStyle = 'rgba(30,14,12,.55)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
      });
      flat(new THREE.PlaneGeometry(PW, 100).rotateX(-Math.PI / 2), tiles, 0xffffff, PCX, 0.03, PZ, { rep: [PW / 8, 100 / 8] });
      // losas grises grandes (los rectángulos de concreto de la foto) y cuadros azules cerca de la avenida
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const sx = PCX - 4 - i * 21, sz = PZ - 36 + k * 24; if (Math.abs(sz - PZ) < 7 && i === 0) continue; box(15, 0.03, 16, 0x6f6a66, sx, 0.05, sz); }
      [[PX0 - 6, PZ - 30], [PX0 - 6, PZ - 18], [PX0 - 6, PZ + 18], [PX0 - 6, PZ + 30]].forEach(([x, z]) => box(5, 0.03, 8, 0x2b5f9a, x, 0.06, z)); }
    // cercas verdes bajas en los bordes de la plaza (como las de la foto)
    for (let z = -48; z < 48; z += 8) { if (Math.abs(z + 4) < 5) continue; box(0.15, 0.9, 7.4, 0x2f7a3a, PX0 - 1.2, 0.5, PZ + z); }
    for (let x = 0; x < 3; x++) { box(7.4, 0.9, 0.15, 0x2f7a3a, PX0 - 6 - x * 8, 0.5, PZ - 49); box(7.4, 0.9, 0.15, 0x2f7a3a, PX0 - 6 - x * 8, 0.5, PZ + 49); }
    // kiosco naranja con sombrillas de colores
    { const kx = PCX + 24, kz = PZ - 20;
      cyl(2.0, 2.2, 2.6, 0xd9622a, kx, 1.3, kz, 12, 0.03); cyl(0.2, 2.9, 1.5, 0xf08a3a, kx, 3.3, kz, 12, 0.03); solid(kx - 2.3, kx + 2.3, kz - 2.3, kz + 2.3);
      [0xd23a3a, 0xf2f2ee, 0x2fa05a, 0xe86aa0, 0xf2c230, 0x3a7ad6].forEach((c, i) => { const a = i * 1.05, ux = kx + Math.cos(a) * 5.2, uz = kz + Math.sin(a) * 5.2;
        cyl(0.05, 0.05, 2.3, 0x333333, ux, 1.15, uz, 5); const um = Toon.make(new THREE.ConeGeometry(1.5, 0.55, 8), c, 0); um.position.set(ux, 2.45, uz); scene.add(um); box(0.9, 0.05, 0.9, 0x4a3b2e, ux, 0.78, uz); }); }
    // fuente seca con columna central (corrida al sur para que el carro pase de largo por el eje de la plaza)
    const FZ = PZ + 14;
    cyl(5.2, 5.4, 0.8, 0x857e75, PCX + 6, 0.4, FZ, 20, 0.04);
    cyl(4.4, 4.4, 0.06, 0x120508, PCX + 6, 0.8, FZ, 20);
    cyl(0.7, 0.95, 4.2, 0x8c857b, PCX + 6, 2.9, FZ, 10, 0.04);
    cyl(1.6, 0.9, 0.7, 0x857e75, PCX + 6, 5.2, FZ, 12, 0.04);
    solid(PCX + 6 - 5.4, PCX + 6 + 5.4, FZ - 5.4, FZ + 5.4);
    // palmeras (v145): hileras sobre los ejes de la plaza, como en la foto
    function palm(x, z) {
      const h = range(5.2, 7.4), lean = range(-0.12, 0.12);
      const tr = cyl(0.2, 0.34, h, 0x6b4a32, x, h / 2, z, 7); tr.rotation.z = lean; tr.position.x += lean * -h / 2 * 0.4;
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2, fr = Toon.box(0.28, 0.05, range(2.6, 3.4), k % 2 ? 0x1d4a2a : 0x265a33, 0);
        fr.position.set(x + Math.sin(a) * 1.3, h + 0.15 - (k % 3) * 0.12, z + Math.cos(a) * 1.3); fr.rotation.set(0.5, a, 0); scene.add(fr);   // hojas caídas
      }
      cyl(0.32, 0.32, 0.3, 0x4a331f, x, h - 0.1, z, 6);
      solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
    }
    for (let i = 0; i < 7; i++) { const x = PCX + 18 - i * 11; [-7, 7].forEach((dz) => palm(x + range(-0.6, 0.6), PZ + dz)); }
    [[PX0 - 12, PZ - 40], [PX0 - 12, PZ + 40], [PCX - 30, PZ - 38], [PCX - 30, PZ + 38], [PCX + 10, PZ + 40], [PCX + 10, PZ - 40]].forEach(([x, z]) => palm(x, z));
    // bancos
    for (let i = 0; i < 8; i++) { const x = PCX + 14 - (i % 4) * 11, z = PZ + (i < 4 ? -15 : 15); box(2.2, 0.45, 0.6, 0x4a3b2e, x, 0.4, z, { solid: true }); box(2.2, 0.5, 0.12, 0x4a3b2e, x, 0.78, z + (i < 4 ? -0.28 : 0.28)); }

    // ---------- el refugio (v145 · borrador según la foto: bloque de ladrillo claro, atrio de vidrio y techos de bóveda) ----------
    const RX = LAY.refugeX, RW = 62, RH = 15;
    box(26, RH, RW, 0xb59b74, RX - 13, RH / 2, PZ, { solid: true });                              // cuerpo
    box(22, 5, 40, 0xa88f6c, RX - 16, RH + 2.5, PZ);                                              // segundo cuerpo más atrás
    // techos: bóveda blanca al centro y dos faldones rojos a los lados
    { const vg = new THREE.CylinderGeometry(7, 7, 22, 14, 1, true, 0, Math.PI); vg.rotateZ(Math.PI / 2);
      const vault = new THREE.Mesh(vg, new THREE.MeshLambertMaterial({ color: 0xd9d4ca, side: THREE.DoubleSide })); vault.rotation.y = Math.PI / 2; vault.position.set(RX - 14, RH + 5, PZ); scene.add(vault); }
    [-1, 1].forEach((s2) => { for (const k of [-1, 1]) { const rf = Toon.box(22, 0.5, 9, 0x7a2a2a, 0); rf.position.set(RX - 14, RH + 2.6, PZ + s2 * 17 + k * 3.8); rf.rotation.x = -k * 0.42; scene.add(rf); } });
    const facade = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#c9ae84'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const q = 150 + ((rnd() * 50) | 0); g.fillStyle = 'rgba(' + q + ',' + (q - 24) + ',' + (q - 60) + ',.28)'; g.fillRect(rnd() * w, rnd() * h, 6, 2); }   // ladrillo
      g.fillStyle = '#efe9db'; g.fillRect(0, 0, w, 14); g.fillRect(0, h * 0.48, w, 8); g.fillStyle = '#9a8660'; g.fillRect(0, h - 22, w, 22);   // cornisas y zócalo
      for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const x = 40 + i * 78; if (Math.abs(x - w / 2) < 150) continue; const on = rnd() < 0.55;
        g.fillStyle = on ? '#ffe3a0' : '#1b222c'; g.fillRect(x, 30 + r * 100, 46, 56); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, 30 + r * 100, 46, 8); g.fillStyle = '#3a3128'; g.fillRect(x + 22, 30 + r * 100, 3, 56); }   // ventanas
      g.fillStyle = '#b4d6df'; g.fillRect(w / 2 - 140, 22, 280, h - 44);                                                                       // atrio de vidrio iluminado
      g.fillStyle = 'rgba(70,90,110,.7)'; for (let i = 1; i < 7; i++) g.fillRect(w / 2 - 140 + i * 40, 22, 3, h - 44); for (let r = 1; r < 4; r++) g.fillRect(w / 2 - 140, 22 + r * 50, 280, 3);   // parteluces
      g.fillStyle = '#d23a3a'; g.fillRect(w / 2 - 148, 14, 296, 10);                                                                           // marco rojo del atrio
      g.fillStyle = '#ffd9a0'; g.fillRect(w / 2 - 36, h - 92, 72, 70); g.fillStyle = '#1a1612'; g.fillRect(w / 2 - 2, h - 92, 4, 70);          // puerta
      for (let i = 0; i < 7; i++) { g.fillStyle = '#e03a30'; g.beginPath(); g.arc(w / 2 - 190, 36 + i * 28, 9, 0, 7); g.fill(); g.fillStyle = '#ffb0a0'; g.beginPath(); g.arc(w / 2 - 192, 33 + i * 28, 3, 0, 7); g.fill(); }   // farolitos rojos
      g.fillStyle = '#b3121f'; g.fillRect(w / 2 + 172, 30, 56, 170); g.fillStyle = '#ffe9e0'; g.fillRect(w / 2 + 184, 44, 32, 22); g.fillStyle = '#ffcf6a'; g.fillRect(w / 2 + 184, 80, 32, 100);   // afiche rojo vertical
    });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(RW - 2, RH - 1.5), new THREE.MeshBasicMaterial({ map: facade, color: 0xb9b2aa })); m.position.set(RX + 0.06, (RH - 1.5) / 2 + 0.2, PZ); m.rotation.y = Math.PI / 2; scene.add(m); }
    // escalones
    [0, 1, 2].forEach((i) => box(3.2, 0.2, 14 - i, 0xcfc7b8, RX + 1.6 + (2 - i) * 0.9, 0.1 + i * 0.2 - 0.2 + 0.2, PZ));
    // cartel sobre el techo (brilla y no le afecta la niebla)
    const refSign = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#071a12'; roundRect(g, 4, 4, w - 8, h - 8, 26); g.fill();
      g.strokeStyle = '#7dffb0'; g.lineWidth = 8; roundRect(g, 14, 14, w - 28, h - 28, 20); g.stroke();
      g.fillStyle = '#e8fff0'; g.font = '900 120px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('REFUGIO', w / 2, 128);
      g.font = '700 40px Arial, sans-serif'; g.fillStyle = '#7dffb0'; g.fillText('PLAZA CENTRAL · LUZ · AGUA · AYUDA MÉDICA', w / 2, 200);
    });
    const signM = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: refSign, fog: false }));
    signM.position.set(RX + 0.3, RH + 3.4, PZ); signM.rotation.y = Math.PI / 2; scene.add(signM);
    box(0.5, 3.2, 0.5, 0x2a2a2e, RX, RH + 1.4, PZ - 8); box(0.5, 3.2, 0.5, 0x2a2a2e, RX, RH + 1.4, PZ + 8);
    Lighting.halo(RX + 3, 10, PZ, { color: 0xfff2d0, size: 26, power: 0.42, flick: 'neon', tag: 'refugio' });   // resplandor del portal
    Lighting.halo(RX + 2, RH + 3.4, PZ, { color: 0x7dffb0, size: 24, power: 0.32, flick: 'neon', tag: 'refugio' });
    { const L = new THREE.PointLight(0xfff0cf, 1.5, 55, 2); L.position.set(RX + 8, 6, PZ); scene.add(L); }

    // ---------- reflectores (torres con haces de luz) ----------
    const beamMat = glowMat(0xdff2ff, 0.04);
    function floodTower(x, z, real) {
      cyl(0.28, 0.4, 16, 0x2a2e33, x, 8, z, 8, 0.03);
      box(4.2, 1.6, 0.6, 0x1d2024, x, 16.4, z);
      for (let k = 0; k < 6; k++) { const lm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); lm.position.set(x + 0.9 + (k % 3 - 1) * 1.15, 16.6 + (k < 3 ? 0.35 : -0.3), z + 0.34); scene.add(lm); }
      Lighting.halo(x + 1, 16.6, z + 0.6, { color: 0xdff4ff, size: 18, power: 0.42, flick: 'neon', tag: 'flood' });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(8, 16, 18, 1, true), beamMat); cone.position.set(x + 0.8, 8, z + 0.5); cone.userData.noZone = true; cone.renderOrder = 4; scene.add(cone);   // haz hacia el piso
      const pool = new THREE.Mesh(new THREE.CircleGeometry(15, 24), glowMat(0xcfe8ff, 0.09)); pool.rotation.x = -Math.PI / 2; pool.position.set(x + 0.8, 0.07, z + 0.5); scene.add(pool);              // luz sobre las baldosas
      if (real) { const L = new THREE.PointLight(0xdff2ff, 1.25, 60, 2); L.position.set(x + 1, 14, z + 1); scene.add(L); }
      solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5);
    }
    [[RX + 9, PZ - 25, true], [RX + 9, PZ + 25, false], [PCX + 4, PZ - 44, false], [PCX + 4, PZ + 44, true], [PX0 - 6, PZ - 30, false], [PX0 - 6, PZ + 30, false]].forEach(([x, z, r]) => floodTower(x, z, r));
    // reflectores giratorios en el techo: dos haces largos que barren el cielo
    const searchGeo = new THREE.CylinderGeometry(7, 0.35, 170, 14, 1, true); searchGeo.translate(0, 85, 0);
    [-1, 1].forEach((s, i) => {
      const pivot = new THREE.Group(), tilt = new THREE.Group(), m = new THREE.Mesh(searchGeo, glowMat(0xeaf6ff, 0.04));
      pivot.position.set(RX - 4, RH + 0.5, PZ + s * 20); tilt.rotation.z = 0.42 * (i ? -1 : 1); tilt.rotation.x = 0.2; tilt.add(m); pivot.add(tilt); scene.add(pivot);
      m.frustumCulled = false; m.userData.noZone = true; m.renderOrder = 4; animated.push((dt, t) => { pivot.rotation.y = t * 0.32 * (i ? -1 : 1) + i * 2; });
    });
    // ---------- barricadas, bolsas de arena y carpas delante del refugio ----------
    for (let i = -4; i <= 4; i++) { if (Math.abs(i) < 1) continue; box(1.0, 1.0, 2.8, 0x8d8d86, RX + 22 + Math.abs(i) * 0.5, 0.5, PZ + i * 3.2, { solid: true, ry: i * 0.06 }); }   // barreras de hormigón en V
    for (let i = 0; i < 28; i++) box(0.9, 0.34, 0.5, 0x8a7a55, RX + 5.5 + (i % 7) * 0.9, 0.17 + Math.floor(i / 14) * 0.34, PZ + (i < 14 ? -9.5 : 9.5) + ((i % 14) > 6 ? 0.1 : 0), { ry: (i % 3) * 0.05 });
    [[PCX + 8, PZ - 36], [PCX - 4, PZ + 38], [PCX + 20, PZ + 30]].forEach(([x, z]) => {
      box(5, 2.2, 6, 0xcfd5c4, x, 1.1, z, { solid: true });
      const roof = Toon.make(new THREE.ConeGeometry(4.7, 1.8, 4), 0xe7ecdc, 0); roof.position.set(x, 3.1, z); roof.rotation.y = Math.PI / 4; scene.add(roof);
      box(1.6, 1.6, 0.1, 0xf4efe0, x + 2.55, 0.9, z);                                                              // entrada de la carpa
    });
