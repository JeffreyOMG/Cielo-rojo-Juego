// ═══ CAP 1 · MUNDO · bodega · 03/03 ═══ contiene: tapeTop, frontMats, cGeo, carton, k, geo, shelving, zc ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      const tapeTop = Toon.mat(0xffffff, canvasTex(64, 64, (g) => {
        g.fillStyle = '#c9985a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8d3a6'; g.fillRect(26, 0, 12, 64);
      }));
      const frontMats = CARTS.map(([name, c]) => Toon.mat(0xffffff, canvasTex(160, 112, (g, w, h) => {
        g.fillStyle = '#c9985a'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#e8d3a6'; g.fillRect(0, 0, w, 14);
        g.fillStyle = '#fff'; g.fillRect(14, 26, w - 28, 64);
        g.fillStyle = c; g.fillRect(14, 26, w - 28, 22);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '24px ' + FONT; g.fillStyle = '#fff'; g.fillText(name, w / 2, 38);
        g.font = '20px ' + FONT; g.fillStyle = '#111'; g.fillText('x12 · RESERVA', w / 2, 68);
        g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(14, 26, w - 28, 64);
        g.strokeStyle = '#8a6a3a'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
      })));
      const cGeo = {};
      function carton(ti, w, h, d) {   // v89: módulo positivo (con px negativo el índice daba negativo → cara sin material → cajas blancas en los pallets)
        const k = w.toFixed(2) + ',' + h.toFixed(2) + ',' + d.toFixed(2);
        const geo = cGeo[k] || (cGeo[k] = new THREE.BoxGeometry(w, h, d));
        return Toon.makeMulti(geo, [kraft, kraft, tapeTop, kraft, frontMats[((ti % frontMats.length) + frontMats.length) % frontMats.length], kraft], 0.012);
      }

      // estantes metálicos contra las paredes laterales
      function shelving(cx, dir, z0, z1) {
        const zc = (z0 + z1) / 2, L = z1 - z0, D = 0.58;
        const boards = [0.28, 0.82, 1.36, 1.9];
        boards.forEach((y) => box(D, 0.05, L, 0xb8bec6, cx, y, zc, { t: 0.01 }));
        const nPost = Math.max(2, Math.round(L / 2.1));
        for (let i = 0; i <= nPost; i++) {
          const z = z0 + 0.06 + i * (L - 0.12) / nPost;
          [-1, 1].forEach((sd) => box(0.06, 2.2, 0.06, 0xf28c28, cx + sd * (D / 2 - 0.02), 1.1, z, { t: 0.01 }));
        }
        boards.forEach((y, bi) => {
          let z = z0 + 0.12;
          while (z < z1 - 0.5) {
            if (rnd() < 0.15) { z += 0.3; continue; }
            const w = 0.4 + rnd() * 0.1, h = bi === 3 ? 0.3 : 0.36 + rnd() * 0.08;
            const c = carton(Math.floor(rnd() * CARTS.length), w, h, 0.42);
            c.rotation.y = dir * Math.PI / 2;
            c.position.set(cx, y + 0.025 + h / 2, z + w / 2);
            scene.add(c);
            z += w + 0.03;
          }
        });
        solid(cx - D / 2, cx + D / 2, z0, z1);
      }
      batchOn = true;
      shelving(-RX + 0.45, 1, 12.0, 20.4);
      shelving(RX - 0.45, -1, 12.0, 20.4);

      // pallets con cajas apiladas
      function pallet(px, pz, levels) {
        const wood = 0xb5834a;
        box(1.2, 0.05, 1.0, wood, px, 0.135, pz, { t: 0.012 });
        [-0.5, 0, 0.5].forEach((dx) => box(0.12, 0.1, 1.0, wood, px + dx, 0.05, pz, { t: 0.01 }));
        const h = 0.34;
        for (let lv = 0; lv < levels; lv++) for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) {
          const c = carton((lv * 3 + ix * 2 + iz + Math.round(px * 3) + 8) % CARTS.length, 0.55, h, 0.46);
          c.rotation.y = Math.PI + (rnd() - 0.5) * 0.1;
          c.position.set(px - 0.28 + ix * 0.56, 0.16 + h / 2 + lv * h, pz - 0.24 + iz * 0.48);
          scene.add(c);
        }
        solid(px - 0.65, px + 0.65, pz - 0.55, pz + 0.55);
      }
      pallet(-5.2, 12.9, 2);
      pallet(5.0, 12.9, 3);
      pallet(-5.0, 19.2, 3);
      pallet(-3.5, 19.2, 2);
      pallet(0.2, 19.3, 3);
      pallet(1.7, 19.3, 3);

      // transpaleta
      (function jack() {
        const x = 3.0, z = 12.4;
        [-0.2, 0.2].forEach((dx) => box(0.14, 0.08, 1.0, 0xd42a2a, x + dx, 0.09, z + 0.2, { t: 0.01 }));
        box(0.5, 0.16, 0.2, 0xd42a2a, x, 0.2, z - 0.28, { t: 0.012 });
        box(0.05, 1.0, 0.05, 0x222222, x, 0.7, z - 0.4, { t: 0.01 });
        box(0.46, 0.05, 0.05, 0x222222, x, 1.2, z - 0.4, { t: 0.01 });
        solid(x - 0.4, x + 0.4, z - 0.55, z + 0.75);
      })();
      batchOn = false;

      // ---------- v101: barricada de la puerta del súper (la ponen los compañeros adentro de la bodega) ----------
      // BODEGA_FX.blockSuper(true, true): las cajas caen una por una y la puerta queda trabada · blockSuper(false, true): las sacan.
      const superBlk = mkCrates(0, 12.05, 2, 3, 3);
      const superCol = { minX: -1.45, maxX: 1.45, minZ: 11.25, maxZ: 12.9 };
      const superDoor = doors.find((d) => d.name === 'la bodega');
      superBlk.cs.forEach((m) => { m.userData.fin = m.position.clone(); m.visible = false; });   // se oculta cada caja (no el grupo: la visibilidad por zonas maneja el grupo)
      const superTm = [];
      window.BODEGA_FX.blockSuper = (v, anim) => {
        superTm.forEach(clearTimeout); superTm.length = 0;
        const i = colliders.indexOf(superCol);
        if (v && i < 0) colliders.push(superCol); if (!v && i >= 0) colliders.splice(i, 1);
        if (superDoor) { superDoor.locked = !!v; superDoor.lockMsg = 'La puerta del súper está tapada con cajas.'; }
        const t0 = performance.now();
        superBlk.cs.forEach((m, k) => {
          const f = m.userData.fin;
          if (!anim) { m.visible = !!v; m.position.copy(f); return; }
          const wait = v ? k * 150 : k * 60;
          superTm.push(setTimeout(() => {
            const a0 = performance.now(), dur = v ? 320 : 600;
            if (v) { m.visible = true; m.position.set(f.x, f.y + 1.1, f.z); }
            const step = () => {
              const u = Math.min(1, (performance.now() - a0) / dur);
              if (v) m.position.y = f.y + 1.1 * (1 - u * u);                                   // cae y se apoya
              else { m.position.x = f.x + (k % 2 ? 1 : -1) * 1.4 * u; m.position.z = f.z + 1.2 * u; m.position.y = Math.max(0.31, f.y * (1 - u)); m.rotation.y += 0.05; if (u >= 1) m.visible = false; }
              if (u < 1) requestAnimationFrame(step); else if (v) m.position.copy(f);
            };
            step();
          }, wait));
        });
      };
      // v104: las sombras REVIENTAN la barricada del súper (cinemática de la noche): las cajas salen despedidas hacia adentro, caen y desaparecen.
      // Devuelve false si no había barricada. Antes la puerta se abría hacia las cajas y las sombras nacían/caminaban DENTRO de la pila.
      window.BODEGA_FX.smashSuper = () => {
        superTm.forEach(clearTimeout); superTm.length = 0;
        const ci = colliders.indexOf(superCol); if (ci >= 0) colliders.splice(ci, 1);
        if (superDoor) superDoor.locked = false;
        const vis = superBlk.cs.filter((m) => m.visible);
        if (!vis.length) return false;
        try { if (typeof Characters !== 'undefined' && Characters.puff) Characters.puff(scene, { x: 0, z: 11.6 }, 1.3); } catch (e) {}
        vis.forEach((m, k) => { const f = m.userData.fin, s = k % 2 ? 1 : -1;
          m.userData.sm = { vx: s * (0.8 + Math.random() * 1.6) + f.x * 0.9, vz: 2.2 + Math.random() * 2.2, vy: 2.6 + Math.random() * 2.4, rx: (Math.random() - 0.5) * 6, rz: (Math.random() - 0.5) * 6, ry: (Math.random() - 0.5) * 5 }; });
        const t0 = performance.now(), G = 15, FLY = 0.8, SHR0 = 1.1, SHR1 = 1.5;
        const step = () => {
          const t = (performance.now() - t0) / 1000, h = Math.min(t, FLY), u = Math.max(0, Math.min(1, (t - SHR0) / (SHR1 - SHR0)));
          vis.forEach((m) => { const q = m.userData.sm, f = m.userData.fin;
            m.position.set(f.x + q.vx * h, Math.max(0.31, f.y + q.vy * t - 0.5 * G * t * t), f.z + q.vz * h);
            m.rotation.set(q.rx * h * 0.35, q.ry * h, q.rz * h * 0.35);
            m.scale.setScalar(1 - u); });
          if (t < SHR1) requestAnimationFrame(step);
          else vis.forEach((m) => { m.visible = false; m.scale.setScalar(1); m.rotation.set(0, 0, 0); m.position.copy(m.userData.fin); });
        };
        step();
        return true;
      };
