// ═══ CAP 1 · MUNDO · farmacia_interior · 02/04 ═══ contiene: vitrina ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
          // ---- vitrina: vidrios rotos, marcos de aluminio, zócalo
          const crack = (seed) => canvasTex(256, 256, (g, cw, ch) => {
            g.fillStyle = 'rgba(150,205,235,0.13)'; g.fillRect(0, 0, cw, ch);
            let q = seed * 977 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
            const cx = cw * (0.25 + 0.5 * r()), cy = ch * (0.3 + 0.4 * r()), n = 9, rays = []; g.lineCap = 'round';
            for (let k = 0; k < n; k++) {
              const a = (k / n) * 6.283 + r() * 0.5; let x = cx, y = cy; const pts = [[x, y]], len = 120 + r() * 200;
              for (let t = 0; t < 5; t++) { const st = len / 5 * (0.7 + r() * 0.6); x += Math.cos(a + (r() - 0.5) * 0.25) * st; y += Math.sin(a + (r() - 0.5) * 0.25) * st; pts.push([x, y]); }
              rays.push(pts);
              [['rgba(120,190,255,0.95)', 2.6], ['rgba(255,255,255,0.55)', 0.9]].forEach(([c, lw]) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((pt, i) => (i ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]))); g.stroke(); });
            }
            for (let t = 1; t < 6; t++) for (let k = 0; k < n; k++) { if (r() < 0.3) continue; const A = rays[k][t], B = rays[(k + 1) % n][t]; g.strokeStyle = 'rgba(120,190,255,0.85)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
            if (seed % 3 !== 0) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(cw, 0); g.lineTo(cw - 70 - r() * 50, 0); g.lineTo(cw, 80 + r() * 50); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; }
          });
          [[dz0 + 0.04, entL - 0.04, 0.55, CH - 0.08, 1], [entR + 0.04, dz1 - 0.04, 0.55, CH - 0.08, 2], [entL + 0.04, entR - 0.04, 2.75, CH - 0.08, 3]].forEach(([a, b, y0, y1, sd2]) => {
            const gm = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshBasicMaterial({ map: crack(sd2), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
            gm.position.set(X(0.12), (y0 + y1) / 2, (a + b) / 2); gm.rotation.y = ry; { const _pb = batchOn; batchOn = false; scene.add(gm); batchOn = _pb; } (window.PHARM_GLASS = window.PHARM_GLASS || []).push(gm);
          });
          [dz0, entL, entR, dz1].forEach((z) => box(0.12, CH, 0.12, FR, X(0.12), CH / 2, z, { t: 0.015 }));
          box(0.12, 0.12, dz1 - dz0, FR, X(0.12), CH - 0.06, (dz0 + dz1) / 2, { t: 0.015 });
          box(0.12, 0.1, entR - entL, FR, X(0.12), 2.72, (entL + entR) / 2, { t: 0.015 });
          [[dz0, entL], [entR, dz1]].forEach(([a, b]) => { box(0.34, 0.55, b - a, 0x6f747b, X(0.17), 0.275, (a + b) / 2, { t: 0.02 }); cu(0, 0.34, a, b); });

          // ---- cartel FARMACIA con cruces blancas brillantes
          const fz0 = iz0 - T, fz1 = iz1 + T, fy = CH + 0.75;
          box(0.34, 1.35, fz1 - fz0, 0x0f4d33, X(-0.17), fy, (fz0 + fz1) / 2, { t: 0.03 });
          glow(5.2, 1.9, X(-0.345), fy, o.doorZ);
          label(o.name, 3.9, 1.0, '#1b8a56', '#fff', 200, X(-0.37), fy, o.doorZ, ry);
          const xm = new THREE.MeshBasicMaterial({ color: 0xffffff });
          [fz0 + 0.75, fz1 - 0.75].forEach((z) => {
            [[0.26, 0.84], [0.84, 0.26]].forEach(([wz, hy]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, hy, wz), xm); b.position.set(X(-0.4), fy, z); scene.add(b); });
            glow(1.7, 1.7, X(-0.47), fy, z);
          });
          // cartel del pilar: TU SALUD / NUESTRA / PRIORIDAD + cruz
          { const pt = canvasTex(256, 436, (g, w, h) => {
              g.fillStyle = '#efe0d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b6b45'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16);
              g.font = '56px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b6b45';
              ['TU SALUD', 'NUESTRA', 'PRIORIDAD'].forEach((t, i) => g.fillText(t, w / 2, 70 + i * 62, w - 40));
              g.fillRect(w / 2 - 22, 270, 44, 130); g.fillRect(w / 2 - 65, 313, 130, 44);
            });
            const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.62), decal(new THREE.MeshBasicMaterial({ map: pt, side: THREE.DoubleSide }))); pm.position.set(X(-0.03), 1.75, (fz0 + dz0) / 2); pm.rotation.y = ry; scene.add(pm); }
          // ventanas de los pisos altos
          [6.6, 9.3].forEach((y) => { if (y < H - 0.9) [-1.8, 0, 1.8].forEach((dz) => { box(0.1, 1.4, 1.1, 0x2a2f38, X(-0.05), y, zc + dz, { t: 0.01 }); box(0.06, 1.15, 0.9, 0x15191f, X(-0.09), y, zc + dz, { t: 0 }); }); });

          // ---- costados del edificio (se ven desde el callejón): ventanas, puerta de servicio, caño y cornisa
          [[iz0 - T - 0.05, -1], [iz1 + T + 0.05, 1]].forEach(([zf, sgn]) => {
            [4.6, 7.6, 10.4].forEach((y) => { if (y < H - 0.9) [1.3, 3.9, 6.5].forEach((u) => { box(1.1, 1.4, 0.1, 0x2a2f38, X(T + u), y, zf, { t: 0.01 }); box(0.9, 1.15, 0.06, (u + y) % 3 < 1 ? 0xffd98a : 0x15191f, X(T + u), y, zf + sgn * 0.04, { t: 0 }); }); });
            [1.6, 5.2].forEach((u) => { box(1.1, 1.3, 0.1, 0x2a2f38, X(T + u), 1.9, zf, { t: 0.01 }); box(0.9, 1.05, 0.06, 0x15191f, X(T + u), 1.9, zf + sgn * 0.04, { t: 0 }); });
            box(1.0, 2.2, 0.1, 0x4a4f57, X(T + 7.2), 1.1, zf, { t: 0.015 });
            box(D + 0.5, 0.35, 0.5, 0xd9c6b6, X(T + D / 2), H + 0.12, zf + sgn * 0.1, { t: 0.02 });
            const pipe = Toon.make(new THREE.CylinderGeometry(0.1, 0.1, H - 0.4, 10), 0x6b7078, 0.02); pipe.position.set(X(T + 8.0), H / 2, zf + sgn * 0.1); scene.add(pipe);
          });
          box(0.5, 0.35, fz1 - fz0 + 0.5, 0xd9c6b6, X(-0.1), H + 0.12, zc, { t: 0.02 });   // cornisa del frente

