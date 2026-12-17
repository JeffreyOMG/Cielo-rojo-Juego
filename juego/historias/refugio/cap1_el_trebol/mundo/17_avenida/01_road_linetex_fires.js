// ═══ CAP 1 · MUNDO · avenida · 01/02 ═══ contiene: z0, road, lineTex, cl, fires, fire, streetCar, smallAlley ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      (function avenida() {
        const z0 = AZ1 - 0.1, z1 = ZEND, L = z1 - z0, zc = (z0 + z1) / 2;
        const road = new THREE.Mesh(new THREE.PlaneGeometry(26, L + 70), Toon.mat(0x353a40)); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.015, zc + 35);   // v111: la calle sigue 70 m más allá del límite (sin edificio que la cierre)
         scene.add(road);
        const lineTex = canvasTex(16, 64, (g) => { g.fillStyle = '#d9c24a'; g.fillRect(5, 0, 6, 36); });
        lineTex.wrapS = lineTex.wrapT = THREE.RepeatWrapping; lineTex.repeat.set(1, L / 6);
        const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, L), decal(new THREE.MeshBasicMaterial({ map: lineTex, transparent: true }))); cl.rotation.x = -Math.PI / 2; cl.position.set(0, 0.004, zc); scene.add(cl);
        const fires = [];
        const fire = (x, z, lit) => {
          const _pb = batchOn; batchOn = false;   // v71: llamas y humo se animan
          solid(x - 0.9, x + 0.9, z - 0.9, z + 0.9); let light = null;
          if (lit) { light = new THREE.PointLight(0xff5b18, 2.5, 13, 2); light.position.set(x, 2, z); scene.add(light); Lighting.halo(x, 1.6, z, { color: 0xff7a2a, size: 7, power: 0.55, flick: 'fire', tag: 'fuego' }); }
          // v108: fuego y humo nuevos (motor/fire.js): llamas en 3 capas, humo que sube y se aclara, brasas y resplandor. Los de la entrada (lit) llevan más detalle.
          const fx = Fire.make(scene, { x, z, s: lit ? 1.25 : 1.05, detail: lit ? 'high' : 'low', light, lightBase: 2.3 });
          fx.g.rotation.y = Math.random() * 6.283;   // cada fuego mira para un lado distinto
          fires.push({ x, z, light, fx, flames: [], smoke: [], phase: Math.random() * 5 }); batchOn = _pb;
        };
        const streetCar = (x, z, color, type) => { const g = buildCar(type, color); const L = Vehicles.halfLength(type) + 0.35; g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; scene.add(g); solid(x - 1.65, x + 1.65, z - L, z + L); };
        const smallAlley = (side, gap) => {   // callejón chico y cerrado, con basura
          const zm = (gap[0] + gap[1]) / 2, x0 = 12.9, x1 = 38, sx = (a) => side * a;
          const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, gap[1] - gap[0]), Toon.mat(0x4d5157)); fl.rotation.x = -Math.PI / 2; fl.position.set(sx((x0 + x1) / 2), -0.012, zm); scene.add(fl);
          building({ x: sx(x1 + 0.2), z: zm, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 5.2, h: 20, d: 10, style: 1, far: true });
          solid(side > 0 ? x1 : -x1 - 8, side > 0 ? x1 + 8 : -x1, gap[0] - 1, gap[1] + 1);
          const dump = (a, z, c) => { box(2.0, 1.1, 1.0, c, sx(a), 0.65, z, { t: 0.02, solid: true }); box(2.08, 0.1, 1.08, 0x22262b, sx(a), 1.25, z, { t: 0.015 }); };
          dump(18, gap[0] + 0.7, 0x2e6b46); dump(27, gap[1] - 0.7, 0x2f4f8f); dump(33, gap[0] + 0.7, 0x7a3b2e);
          box(0.9, 0.9, 0.9, 0xc9985a, sx(22), 0.45, gap[1] - 0.6, { t: 0.015, solid: true }); box(0.7, 0.7, 0.7, 0xb5834a, sx(22.9), 0.35, gap[1] - 0.5, { t: 0.015, solid: true });
          [[15, 0.9], [24, -1.0], [30, 0.8], [35, -0.7]].forEach(([a, dz]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(sx(a), 0.3, zm + dz); bag.scale.y = 0.85; scene.add(bag); solid(sx(a) - 0.3, sx(a) + 0.3, zm + dz - 0.3, zm + dz + 0.3); });   // v95: bolsas con colisión
          const br = Toon.make(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), 0x2f6fd6, 0.025); br.position.set(sx(30.5), 0.48, gap[1] - 0.6); scene.add(br); solid(sx(30.5) - 0.35, sx(30.5) + 0.35, gap[1] - 0.95, gap[1] - 0.25);
          const pd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), decal(new THREE.MeshBasicMaterial({ color: 0x2c3036, transparent: true, opacity: 0.55 }))); pd.rotation.x = -Math.PI / 2; pd.position.set(sx(20), 0.01, zm); scene.add(pd);
        };
        // v131: MANZANAS. Las filas de edificios se cortan con calles paralelas a la avenida (x 62-70 y 102-110, a ~40 m entre sí).
        // XCAR: la calle del carro (z 132-145) se alarga hasta x ±300 y termina en un edificio, para que en el final no se vea el vacío.
        const CUTS = [[62, 70], [102, 110]], XCAR = 300; MAPINFO.cuts = CUTS;
        const segsX = (a, b) => { let out = [[a, b]]; CUTS.forEach(([c0, c1]) => { out = out.flatMap(([p, q]) => (q <= c0 || p >= c1) ? [[p, q]] : [[p, Math.min(q, c0)], [Math.max(p, c1), q]].filter(([u, v]) => v - u > 0.05)); }); return out; };
        const solidRow = (side, a, b, za, zb) => segsX(a, b).forEach(([u, v]) => solid(side > 0 ? u : -v, side > 0 ? v : -u, za, zb));
        const rowBuild = (side, x0, x1, fn) => {   // recorre x0..x1 saltando los cortes (el edificio que invade un corte se acorta)
          for (let x = x0, i = 0, prev = -1; x < x1; i++) {
            const cut = CUTS.find(([c0, c1]) => x < c1 && x + 5 > c0);
            if (cut && x >= cut[0]) { x = cut[1]; continue; }
            let bw = 5 + rnd() * 8; const c2 = CUTS.find(([c0]) => c0 > x && x + bw > c0); if (c2) bw = c2[0] - x;
            const st = pickStyle(i + side, prev); prev = st; if (bw >= 2.5) fn(x, bw, st, i); x += bw;
          }
        };
        const sideStreet = (side, gap) => {
          if (gap[1] - gap[0] < 8) return smallAlley(side, gap);   // calle transversal abierta con cuadras a los dos lados
          // v130: fondo de cada fila = lo que cabe hasta la próxima calle o callejón (máx. 10 m). Antes todas medían 10 m: los cuerpos se
          // metían unos dentro de otros y tapaban los callejones chicos. Si sobran menos de 4 m no se pone edificio (queda un muro macizo).
          const pg = GAPS.filter((q) => q[1] <= gap[0] + 0.01).pop(), ng2 = GAPS.find((q) => q[0] >= gap[1] - 0.01);
          const dA = Math.min(10, gap[0] - (pg ? pg[1] : 53)), dB = Math.min(10, (ng2 ? ng2[0] : ZEND + 2) - gap[1]);
          const CARST = gap[0] === 132, XE = CARST ? XCAR : XS;   // v131: la calle del carro es larga
          const zm = (gap[0] + gap[1]) / 2, RW = CARST ? XCAR + 25 - 13 : SL + 73, rd = new THREE.Mesh(new THREE.PlaneGeometry(RW, gap[1] - gap[0]), Toon.mat(0x353a40)); rd.rotation.x = -Math.PI / 2; rd.position.set(side * (CARST ? 13 + RW / 2 : SCX + 36.5), -0.015, zm); scene.add(rd);
          rowBuild(side, 38, XS, (x, bw, st, i) => {
            if (dA >= 4) lotBuilding({ x: side * (x + bw / 2), z: gap[0], ry: 0, w: bw, h: rh(), d: dA, style: st, shop: true });
            if (dB >= 4) lotBuilding({ x: side * (x + bw / 2), z: gap[1], ry: Math.PI, w: bw, h: rh(), d: dB, style: pickStyle(i + 9, st), shop: true });
          });
          if (CARST) {   // tramo largo (x 150..300): edificios sencillos y lejanos (baratos) + edificio que cierra la calle
            for (let x = XS, i = 0, prev = -1; x < XE; i++) {
              const bw = 7 + rnd() * 7, st = pickStyle(i + side + 4, prev); prev = st;
              if (x < 215) { lotBuilding({ x: side * (x + bw / 2), z: gap[0], ry: 0, w: bw, h: rh(), d: dA, style: st, shop: true }); lotBuilding({ x: side * (x + bw / 2), z: gap[1], ry: Math.PI, w: bw, h: rh(), d: dB, style: pickStyle(i + 9, st), shop: true }); }
              else { building({ x: side * (x + bw / 2), z: gap[0], ry: 0, w: bw, h: 10 + rnd() * 18, d: dA, style: st, far: true, noMap: true }); building({ x: side * (x + bw / 2), z: gap[1], ry: Math.PI, w: bw, h: 10 + rnd() * 18, d: dB, style: st + 1, far: true, noMap: true }); }
              x += bw;
            }
            solid(side > 0 ? XE : -(XE + 4), side > 0 ? XE + 4 : -XE, gap[0] - dA - 1, gap[1] + dB + 1);   // muro al final de la calle: nadie sale del mapa
            building({ x: side * (XE + 2), z: zm, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: gap[1] - gap[0] + dA + dB + 6, h: 36, d: 14, style: 3, far: true, noMap: true });
          }
          solidRow(side, 38, XE + 2, gap[0] - dA - 1, gap[0]); solidRow(side, 38, XE + 2, gap[1], gap[1] + dB + 1);
          if (false) building({ x: side * (XS + 4), z: zm, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 14, h: 28 + rnd() * 10, d: 14, style: Math.floor(zm), far: true });
          streetCar(side * 22, zm + 2, CAR_COLORS[(Math.floor(zm) + side + 8) % 8], 'sedan');
        };
        [-1, 1].forEach((side, si) => {
          
          let z = 53, i = 0, prev = -1;
          while (z < z1 - 1) {
            const gap = GAPS.find((g) => z >= g[0] - 0.01 && z < g[1]);
            if (gap) { sideStreet(side, gap); z = gap[1]; continue; }
            const ng = GAPS.find((g) => g[0] > z); let w = 5 + rnd() * 8; if (ng && z + w > ng[0]) w = ng[0] - z;
            if (w < 3) { z = ng[0]; continue; }
            const st = pickStyle(i++ + si * 3, prev); prev = st;
            const isE = ESHOPS.some((q) => q.side === side && z < q.b - 0.01 && z + w > q.a + 0.01), bgr = (isE ? building : lotBuilding)({ x: side * 13.2, z: z + w / 2, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w, h: rh(), d: 10, style: st, shop: true });
            if (isE) bgr.visible = false;
            z += w;
          }
          for (let zz = 53; zz < z1; ) { const g = GAPS.find((q) => zz >= q[0] - 0.01 && zz < q[1]); if (g) { zz = g[1]; continue; } const ng = GAPS.find((q) => q[0] > zz); let w = 11 + rnd() * 3; if (ng && zz + w > ng[0]) w = ng[0] - zz; if (w < 3) { zz = ng[0]; continue; } tallBuilding({ x: side * 23.6, z: zz + w / 2, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w, h: 28 + rnd() * 26, d: 14, style: Math.floor(zz) + 4, far: true }); zz += w; }   // segunda fila (horizonte)
          [46, 62, 78, 94, 110, 126, 142, 158, 174, 190, 206, 222, 238].forEach((lz0) => { const inGap = GAPS.concat([[40, 53]]).find(([a, b]) => lz0 > a - 0.5 && lz0 < b + 0.5); let lz = lz0; if (inGap) { const dA = Math.abs(lz0 - inGap[0]), dB = Math.abs(inGap[1] - lz0); lz = dA <= dB ? inGap[0] - 1.6 : inGap[1] + 1.6; } lamp(side * 11.0, lz, -side); });   // v157: la farola va en el andén, junto a la esquina, no en medio de la boca de la calle
          LOTS.map((l) => (l[1] === ZEND ? [l[0], ZEND + 2] : l)).forEach((s) => {
            const sh = ESHOPS.find((q) => q.side === side && q.a === s[0]);
            if (!sh) return solid(side > 0 ? 13.1 : -38, side > 0 ? 38 : -13.1, s[0], s[1]);   // v130: 13,1 (antes 12,5: pared invisible sobre el andén)
            const pl = (c) => Toon.mat(c);
            const plasterTex = canvasTex(128, 128, (g, w, h) => {
              g.fillStyle = '#e5d2c2'; g.fillRect(0, 0, w, h);
              for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(120,90,70,.07)'; g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 3 + Math.random() * 8); }
              g.fillStyle = 'rgba(110,80,60,.28)'; g.fillRect(0, h - 5, w, 5);
            });
            plasterTex.wrapS = plasterTex.wrapT = THREE.RepeatWrapping;
            const plasterMat = (rx, ry) => { const t = plasterTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return Toon.mat(0xffffff, t); };
            enterShop({ dir: side, face: side * 13.2, xb: side * 23.2, z0: sh.a, z1: sh.b, zc: (sh.a + sh.b) / 2, len: sh.b - sh.a - 0.6, depth: sh.depth || 8, doorZ: sh.doorZ, doorW: sh.doorW || 1.4, home: sh.home, up: sh.up, dark: sh.dark, H: sh.H, mat: sh.pharmacy ? plasterMat : () => pl(sh.wall), floor: sh.floor, accent: sh.accent, name: sh.name, bg: sh.bg, facade: true, pharmacy: sh.pharmacy, CH: sh.CH, dz0: sh.dz0, dz1: sh.dz1, entL: sh.entL, entR: sh.entR });
            solid(side > 0 ? 23.2 : -38, side > 0 ? 38 : -23.2, sh.a, sh.b);
          });
        });
        // calle transversal (z 40..53): se sale del callejón y se gira a izquierda o derecha, entre cuadras de edificios
        [-1, 1].forEach((side) => {
          const rd = new THREE.Mesh(new THREE.PlaneGeometry(SL + 73, 13), Toon.mat(0x353a40)); rd.rotation.x = -Math.PI / 2; rd.position.set(side * (SCX + 36.5), -0.015, 46.5); scene.add(rd);
          rowBuild(side, 13, XS, (x, w, st, i) => {
            lotBuilding({ x: side * (x + w / 2), z: 40, ry: 0, w, h: rh(), d: 10, style: st, shop: true });
            if (x >= 37) lotBuilding({ x: side * (x + w / 2), z: 53, ry: Math.PI, w, h: rh(), d: 10, style: pickStyle(i + 7, st), shop: true });
          });
          solidRow(side, 13, XS + 2, 28, 40); solidRow(side, 38, XS + 2, 53, 64);
          if (false) building({ x: side * (XS + 4), z: 46.5, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 14, h: 30, d: 14, style: 3, far: true });
        });
        // fondo de la avenida: plaza cerrada por edificios
        for (let x = -26, i = 0; false && x < 26; i++) { const w = 8 + rnd() * 2; building({ x: x + w / 2, z: z1 + 0.5, ry: Math.PI, w, h: 16 + rnd() * 14, d: 10, style: i * 2 + 1, shop: true }); x += w; }
        for (let x = -50, i = 0; false && x < 50; i++) { const w = 12 + rnd() * 3; building({ x: x + w / 2, z: z1 + 11, ry: Math.PI, w, h: 34 + rnd() * 26, d: 14, style: i * 5 + 2, far: true }); x += w; }
        // carros abandonados y fuegos a lo largo de la avenida
        streetCar(-7.7, 49.2, 0x8c3030, 'sedan'); streetCar(7.7, 58.2, 0x40546b, 'van');
        // (z 130-195 queda libre de autos y fuegos: ahí pasan la escena del bus y la persecución)
        [[-9, 67, 3, 'hatch'], [8.5, 90, 5, 'sedan'], [-7.5, 96, 6, 'pickup'], [9, 108, 4, 'hatch'], [-8, 117, 7, 'sedan'], [8, 127, 1, 'van'], [-8, 196, 5, 'van'], [7.8, 208, 6, 'hatch'], [-8.3, 221, 2, 'pickup'], [8, 236, 1, 'sedan']].forEach((c) => streetCar(c[0], c[1], CAR_COLORS[c[2]], c[3]));
        [[-1, 46, true], [1, 46, true], [-1, 56, false], [1, 58.8, false], [-1, 88, false], [1, 99, false], [-1, 114, false], [1, 200, false], [-1, 218, false], [1, 234, false]].forEach((f) => fire(f[0] * 10.2, f[1], f[2]));
