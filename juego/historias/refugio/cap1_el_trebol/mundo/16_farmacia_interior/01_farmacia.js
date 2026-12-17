// ═══ CAP 1 · MUNDO · farmacia_interior · 01/04 ═══ contiene: pharmacyBuild ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
        // =================== FARMACIA: vitrina ancha rota, cartel verde con cruces, interior de farmacia ===================
        function pharmacyBuild() {
          let sd = 11; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
          const zc = o.zc, entL = o.entL, entR = o.entR, FR = 0x3a3f48;
          const cols = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xf4f4f0, 0xe86a5f, 0x6fb6e8, 0xc7a6ee];
          const inst = (list) => {   // cajas instanciadas por color (muchos productos, pocas mallas)
            const g = new THREE.BoxGeometry(1, 1, 1), by = {}, dm = new THREE.Object3D();
            list.forEach((q) => (by[q.c] = by[q.c] || []).push(q));
            Object.keys(by).forEach((c) => {
              const arr = by[c], im = new THREE.InstancedMesh(g, Toon.mat(+c), arr.length);
              arr.forEach((q, k) => { dm.position.set(q.x, q.y, q.z); dm.rotation.set(0, q.ry || 0, q.rz || 0); dm.scale.set(q.w, q.h, q.d); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); });
              im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; scene.add(im);
            });
          };
          const glowTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(170,255,210,0.75)'); gr.addColorStop(1, 'rgba(60,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
          const glow = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };

          // ---- suelo de baldosas sucias
          const ft = canvasTex(256, 256, (g, w, h) => {
            g.fillStyle = '#b9c0bf'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,80,85,.55)'; g.lineWidth = 4;
            for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); }
            for (let k = 0; k < 12; k++) { g.fillStyle = 'rgba(60,80,100,.16)'; g.beginPath(); g.ellipse(rr() * w, rr() * h, 10 + rr() * 26, 6 + rr() * 16, rr() * 3, 0, 6.3); g.fill(); }
            for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(140,190,230,.22)'; g.beginPath(); g.ellipse(rr() * w, rr() * h, 12 + rr() * 22, 8 + rr() * 12, rr() * 3, 0, 6.3); g.fill(); }
          });
          ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(D / 2.4, o.len / 2.4);
          const fl = new THREE.Mesh(new THREE.BoxGeometry(D + 0.02, 0.08, o.len + 0.04), Toon.mat(0xffffff, ft)); fl.position.set(X(T + D / 2 + 0.01), 0.04, zc);   // v95: 2 cm dentro de las paredes (antes compartía sus caras) scene.add(fl);

          // ---- paneles verdes en las paredes interiores
          const gp = 0x1d5a3d;
          box(D, 2.3, 0.04, gp, X(T + D / 2), 1.15, iz0 + 0.02, { t: 0 });
          box(D, 2.3, 0.04, gp, X(T + D / 2), 1.15, iz1 - 0.02, { t: 0 });
          box(0.04, 2.3, o.len, gp, X(T + D - 0.02), 1.15, zc, { t: 0 });

          // ---- luces fluorescentes del techo
          const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), lg = new THREE.BoxGeometry(1.3, 0.05, 0.32);
          const hous = [];
          [2.0, 4.3, 6.4].forEach((u) => [-1.7, 1.7].forEach((dz) => {
            const m = new THREE.Mesh(lg, lightMat); m.position.set(X(T + u), CH - 0.06, zc + dz); scene.add(m);
            hous.push({ x: X(T + u), y: CH - 0.04, z: zc + dz, w: 1.42, h: 0.04, d: 0.44, c: 0x9aa0a6 });
          }));
          inst(hous);

          // ---- carteles verdes colgantes
          [['SALUD', 1.3, 2.0, -1.9], ['MEDICAMENTOS', 2.1, 4.0, 0.2], ['CUIDADO PERSONAL', 2.4, 3.2, 1.9]].forEach(([t, w, u, dz]) => {
            const z = zc + dz, y = CH - 0.65;
            label(t, w, 0.42, '#1b6b45', '#fff', 46, X(T + u), y, z, ry);
            [-1, 1].forEach((k) => { const rod = Toon.make(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), 0x222222, 0); rod.position.set(X(T + u), CH - 0.22, z + k * (w / 2 - 0.2)); scene.add(rod); });
          });

          // ---- estantes laterales con productos
          const prods = [];
          const shelfUnit = (sg) => {
            const zs = sg < 0 ? iz0 + 0.28 : iz1 - 0.28, u0 = 1.5, sl = 5.1, n = Math.round(sl / 0.26);
            box(sl, 1.9, 0.5, 0xc9ced4, X(T + u0 + sl / 2), 0.95, zs, { t: 0.02, solid: true });
            [0.12, 0.57, 1.02, 1.47].forEach((py, r) => {
              prods.push({ x: X(T + u0 + sl / 2), y: py + 0.45 - 0.45 + 0.03, z: zs - sg * 0.33, w: sl, h: 0.05, d: 0.18, c: 0x8d949c });
              for (let k = 0; k < n; k++) { if (rr() < 0.1) continue; const h = 0.18 + rr() * 0.16; prods.push({ x: X(T + u0 + 0.13 + k * (sl - 0.26) / (n - 1)), y: py + 0.06 + h / 2, z: zs - sg * 0.33, w: 0.14 + rr() * 0.06, h, d: 0.11 + rr() * 0.03, c: cols[(rr() * cols.length) | 0], ry: (rr() - 0.5) * 0.2 }); }
            });
          };
          shelfUnit(-1); shelfUnit(1);
          // estante del fondo (sobre el mostrador)
          { const bu = T + D - 0.2, bl = o.len - 0.8, n = Math.round(bl / 0.26);
            box(0.36, 2.6, bl, 0xc9ced4, X(bu), 1.3, zc, { t: 0.02 }); cu(bu - 0.18, bu + 0.18, zc - bl / 2, zc + bl / 2);   // v95: colisión del estante del fondo
            [1.15, 1.55, 1.95, 2.35].forEach((py) => {
              prods.push({ x: X(bu - 0.26), y: py - 0.02, z: zc, w: 0.18, h: 0.05, d: bl, c: 0x8d949c });
              for (let k = 0; k < n; k++) { if (rr() < 0.1) continue; const h = 0.18 + rr() * 0.14; prods.push({ x: X(bu - 0.27), y: py + 0.03 + h / 2, z: zc - bl / 2 + 0.13 + k * (bl - 0.26) / (n - 1), w: 0.11 + rr() * 0.03, h, d: 0.14 + rr() * 0.06, c: cols[(rr() * cols.length) | 0] }); }
            });
          }
          // góndola central azul
          { const gx = X(T + 4.3), gz = zc + 1.5;
            box(2.4, 1.5, 0.8, 0x2f5fb0, gx, 0.75, gz, { t: 0.02, solid: true });
            box(2.46, 0.06, 0.86, 0xe8eef5, gx, 1.52, gz, { t: 0.012 });
            [-1, 1].forEach((sg) => [0.18, 0.62, 1.06].forEach((py) => {
              prods.push({ x: gx, y: py + 0.02, z: gz + sg * 0.46, w: 2.3, h: 0.04, d: 0.14, c: 0x8d949c });
              for (let k = 0; k < 9; k++) { if (rr() < 0.1) continue; const h = 0.2 + rr() * 0.15; prods.push({ x: gx - 1.05 + k * 0.26, y: py + 0.04 + h / 2, z: gz + sg * 0.46, w: 0.15 + rr() * 0.05, h, d: 0.1 + rr() * 0.03, c: cols[(rr() * cols.length) | 0] }); }
            }));
          }
          // cartel con cruz en el frente del mostrador
          { const ct = canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#17804f'; g.fillRect(w / 2 - 14, h / 2 - 52, 28, 104); g.fillRect(w / 2 - 52, h / 2 - 14, 104, 28); });
            const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), decal(new THREE.MeshBasicMaterial({ map: ct, side: THREE.DoubleSide }))); cm.position.set(X(T + D - 0.9 - 0.405), 0.5, zc - 0.9); cm.rotation.y = ry; scene.add(cm); }

