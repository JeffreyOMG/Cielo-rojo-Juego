// ═══ CAP 1 · MUNDO · calzada_y_calle_de_inicio · 01/02 ═══ contiene: rdDashTex, rdZebraTex, roadStrip, ZC, fl, yel, wm, t ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // =====================================================================
    //  CALZADA COMPARTIDA (18 m): la calle de inicio y la avenida del frente son LA MISMA calle.
    //  Doble línea amarilla al centro, carriles con rayas, bordes blancos, cordones, cruces con líneas de pare,
    //  tapas de alcantarilla y rejillas. Se dibuja una vez para la calle de inicio y una vez a cada lado de la avenida.
    // =====================================================================
    const rdDashTex = canvasTex(64, 16, (g) => { g.fillStyle = '#e8e8e0'; g.fillRect(0, 5, 36, 6); });
    const rdZebraTex = canvasTex(32, 128, (g, gw, gh) => { g.fillStyle = '#e8e8e0'; for (let y = 0; y < gh; y += 32) g.fillRect(0, y, gw, 16); });
    function roadStrip(XC, LEN, crossXs) {
      const ZC = STREET_ZC;
      const fl = (pw, pd, m, x, y, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), m); q.rotation.x = -Math.PI / 2; if (ry) q.rotation.z = ry; q.position.set(x, y, z); scene.add(q); return q; };
      fl(LEN, 18, Toon.mat(0x353a40), XC, -0.012, ZC);
      const yel = decal(new THREE.MeshBasicMaterial({ color: 0xd9c24a }));
      fl(LEN, 0.2, yel, XC, 0.004, ZC - 0.3); fl(LEN, 0.2, yel, XC, 0.004, ZC + 0.3);
      [ZC - 4.7, ZC + 4.7].forEach((z) => { const t = rdDashTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(LEN / 6, 1); fl(LEN, 0.3, decal(new THREE.MeshBasicMaterial({ map: t, transparent: true })), XC, 0.005, z); });
      const wm = decal(new THREE.MeshBasicMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.85 }));
      [ZC - 8.6, ZC + 8.6].forEach((z) => fl(LEN, 0.15, wm, XC, 0.005, z));                                  // bordes blancos
      [ZC - 9.12, ZC + 9.12].forEach((z) => box(LEN, 0.16, 0.25, 0xcfc6b4, XC, 0.06, z, { t: 0.01 }));       // cordones
      crossXs.forEach((x) => {
        const t = rdZebraTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8);
        fl(3.2, 17.5, decal(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8 })), x, 0.006, ZC);
        fl(0.35, 8.2, wm, x - 2.4, 0.006, ZC + 4.6); fl(0.35, 8.2, wm, x + 2.4, 0.006, ZC - 4.6);            // líneas de pare (cada sentido frena antes del cruce)
      });
      const mhA = decal(new THREE.MeshBasicMaterial({ color: 0x4a4e55 })), mhB = decal(new THREE.MeshBasicMaterial({ color: 0x24272b }));
      for (let x = XC - LEN / 2 + 9, k = 0; x < XC + LEN / 2 - 4; x += 17, k++) {
        const z = ZC + (k % 2 ? 2.5 : -2.5);
        [[0.46, mhA, 0.007], [0.37, mhB, 0.008]].forEach(([r, m, y]) => { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 14), m); c.rotation.x = -Math.PI / 2; c.position.set(x, y, z); scene.add(c); });   // alcantarilla
        [-1, 1].forEach((s) => { const gr = fl(0.9, 0.3, mhB, x + 6, 0.007, ZC + s * 8.45); const bar = fl(0.9, 0.04, mhA, x + 6, 0.008, ZC + s * 8.45); });                                            // rejilla junto al cordón
      }
    }
    // =====================================================================
    //  CIUDAD AMPLIADA AL FRENTE: la calle se abre en una avenida ancha y viva.
    //  El jugador NO puede avanzar (bloque transparente en x = ±45,6); los autos y la gente SÍ siguen de largo.
    // =====================================================================
    {
      const seedKeep = seed;
      let s2 = 4242; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
      const HS = [24, 36, 48, 62], WS = [9, 12, 15], AVD = -(24 + NS) + 30;   // AVD: cuánto se corrió hacia el norte el frente de la avenida
      const PPX = [['SE BUSCA\nPERSONA\nDESAPARECIDA', '#f4f4ee', '#a01818'], ['NO SALGAS\nDE NOCHE', '#d42a2a', '#fff'], ['EVACUACIÓN\nPUNTO C', '#2b3a67', '#f2c230'], ['OFERTA\n2x1', '#2d7d52', '#fff'], ['CONCIERTO\nSÁBADO 9PM', '#ffd36b', '#222']];
      [-1, 1].forEach((sd) => {
        const XC = sd * 102, LEN = 112, FN = -24 - NS, FS = -9.9;   // FN/FS: frente de los edificios norte y sur (igual que en la calle de inicio)
        // la avenida es la MISMA calzada de 18 m de la calle de inicio, con las mismas veredas
        roadStrip(XC, LEN, [60, 95, 130].map((x) => sd * x));
        box(LEN, 0.12, 2.0, 0xd9cdb8, XC, 0.04, -23.0 - NS, { t: 0.01 }); box(LEN, 0.12, 3.5, 0xe8dcc8, XC, 0.04, -13.2, { t: 0.01 });
        // edificios a los dos lados (los cercanos con detalle y letreros, los lejanos más simples)
        for (let x = 47, i = 0; x < 158; i++) {
          const w = WS[Math.floor(r2() * 3)], st = (i * 3 + (sd > 0 ? 1 : 4)) % FAC.length, far = x >= 95;
          building({ x: sd * (x + w / 2), z: FN, w, h: 10 + Math.floor(r2() * 5) * 6, d: 8, style: st, shop: true, name: SHOP_NAMES[(i * 3 + 1) % SHOP_NAMES.length], far, ext: true });
          building({ x: sd * (x + w / 2), z: FS, ry: Math.PI, w, h: 10 + Math.floor(r2() * 5) * 6, d: 12, style: (st + 2) % FAC.length, shop: true, far, ext: true });
          x += w;
        }
        // vida de calle: autos estacionados, basura, árboles, farolas, afiches y bancas
        [[52, 'sedan', 3, 0], [86, 'hatch', 4, 0], [128, 'pickup', 5, 0]].forEach((c) => { const g = buildCar(c[1], CAR_COLORS[c[2]]); g.position.set(sd * c[0], 0, STREET_ZC - 7.9); g.rotation.y = c[3]; scene.add(g); });
        [[76, 'sedan', 0, 0], [118, 'hatch', 2, 0]].forEach((c) => { const g = buildCar(c[1], CAR_COLORS[c[2]]); g.position.set(sd * c[0], 0, STREET_ZC + 7.9); g.rotation.y = c[3]; scene.add(g); });
        [[56, 0x2e6b46], [90, 0x2f4f8f], [122, 0x7a3b2e]].forEach(([x, c]) => { box(2.0, 1.1, 1.0, c, sd * x, 0.65, FN + 0.7, { t: 0.02 }); box(2.08, 0.1, 1.08, 0x22262b, sd * x, 1.25, FN + 0.7, { t: 0.015 }); });
        [[62, FN + 0.8], [93, FN + 1.0], [101, FS - 0.8], [74, FS - 0.8], [125, FS - 0.8], [66, FN + 0.8]].forEach(([x, z]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(sd * x, 0.3, z); bag.scale.y = 0.85; scene.add(bag); solid(sd * x - 0.3, sd * x + 0.3, z - 0.3, z + 0.3); });   // v95: bolsas con colisión
        for (let x = 53, k = 0; x < 150; x += [27, 19, 33, 23][k % 4], k++) {   // v32: antes cada 12 m
          [[FN + 2.2, -1], [FS - 2.0, 1]].forEach(([z]) => { if (k % 2 && z > -12.5) return; const tr = Toon.make(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 8), 0x6b4a2b, 0.04); tr.position.set(sd * x, 1.1, z); addB(tr, sd * x, z); const c = Toon.make(new THREE.SphereGeometry(1.2, 12, 9), k % 5 === 4 ? 0x7d8a3a : 0x3f9a4f, 0.05); c.position.set(sd * x, 3.1, z); addB(c, sd * x, z); });
        }
        for (let x = 54; x < 150; x += 14) { lamp(sd * x, -22.3 - NS, -sd); lamp(sd * (x + 7), -15.1, sd); }
        [1, 2, 3, 4, 5, 6].forEach((k) => { const pp = PPX[k % 5]; label(pp[0], 0.8, 1.0, pp[1], pp[2], 34, sd * (49 + k * 13), 1.6, FN + 0.1, 0); label(pp[0], 0.8, 1.0, pp[1], pp[2], 34, sd * (52 + k * 14), 1.6, FS - 0.1, Math.PI); });
        [66, 100].forEach((x) => { box(1.6, 0.1, 0.5, 0x8a5a2e, sd * x, 0.5, FS - 1.4, { t: 0.015 }); box(1.6, 0.5, 0.08, 0x8a5a2e, sd * x, 0.8, FS - 1.1, { t: 0.015 }); });
        // bloque transparente: el jugador no pasa (los autos y los peatones no lo ven)
        colliders.push({ minX: sd > 0 ? 45.6 : -47.4, maxX: sd > 0 ? 47.4 : -45.6, minZ: -40 - NS, maxZ: -9.9, end: true });
      });
      // más filas de edificios altos al fondo: la ciudad se ve enorme
      [[-40, 14, 62, 190], [-52, 16, 0, 200], [-70, 18, 0, 210], [-92, 20, 0, 220]].forEach(([zr, dd, x0, x1], row) => {
        [-1, 1].forEach((sd) => {
          for (let x = x0, i = 0; x < x1; i++) {
            const w = WS[Math.floor(r2() * 3)] + 1, h = HS[Math.floor(r2() * 4)] + row * 10;
            building({ x: sd * (x + w / 2), z: zr + AVD, w, h, d: dd, style: (i * 5 + row * 2 + (sd > 0 ? 1 : 3)) % FAC.length, far: true, ext: true, sky: true });
            x += w;
          }
        });
      });
      // más tráfico: los autos recorren toda la avenida y siguen de largo
      [[-110, 1, 2, 'sedan'], [75, 1, 6, 'pickup'], [-85, -1, 1, 'hatch', 'C'], [100, -1, 4, 'hatch']].forEach((c) => { const cg = car(c[0], c[1] > 0 ? STREET_ZC + 2.5 : STREET_ZC - 2.5, CAR_COLORS[c[2]], c[1], c[3], !!c[4]); if (c[4]) cg.userData.crashRole = c[4]; });   // v106: el hatch azul 'C' participa del accidente (se clava por atrás)
      seed = seedKeep;
    }
