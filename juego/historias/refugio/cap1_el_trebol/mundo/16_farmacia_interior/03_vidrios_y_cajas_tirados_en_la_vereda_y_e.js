// ═══ CAP 1 · MUNDO · farmacia_interior · 03/04 ═══ contiene: brickTex, brickMat, asphalt, slab, dumpster ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
          // ---- vidrios y cajas tirados en la vereda y en la entrada
          const shg = new THREE.BoxGeometry(1, 0.01, 1), shm = new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.6, depthWrite: false }), SN = 70, shards = new THREE.InstancedMesh(shg, shm, SN), dm = new THREE.Object3D();
          for (let k = 0; k < SN; k++) { const u = -0.2 + rr() * 2.0 - (rr() < 0.3 ? 0 : 0); const out = k % 3 !== 0; const uu = out ? -(0.1 + rr() * 1.7) : 0.5 + rr() * 1.6; dm.position.set(X(uu), uu < 0 ? 0.152 : 0.092, dz0 + 0.1 + rr() * (dz1 - dz0 - 0.2)); dm.rotation.set(0, rr() * 6.28, 0); const sc = 0.06 + rr() * 0.16; dm.scale.set(sc, 1, sc * (0.5 + rr())); dm.updateMatrix(); shards.setMatrixAt(k, dm.matrix); }
          shards.instanceMatrix.needsUpdate = true; shards.frustumCulled = false; scene.add(shards);
          const junk = []; for (let k = 0; k < 9; k++) junk.push({ x: X(-(0.2 + rr() * 1.6)), y: 0.14 + 0.04, z: dz0 + 0.3 + rr() * (dz1 - dz0 - 0.6), w: 0.2 + rr() * 0.12, h: 0.07, d: 0.12 + rr() * 0.08, c: cols[(rr() * cols.length) | 0], ry: rr() * 6.28 });
          inst(prods.concat(junk));
        }
        if (!PH) {
        label(o.name, 3.6, 0.7, o.bg, '#fff', 44, X(-0.05), 3.25, o.doorZ, ry);
        if (!o.home) label('ABIERTO', 0.95, 0.34, '#2d7d52', '#fff', 40, X(-0.05), 1.75, dz1 + 0.5, ry);
        if (o.facade) {
          [[iz0 - T, dz0], [dz1, iz1 + T]].forEach(([a, b]) => { const wl = b - a - 0.5; if (wl > 0.7) box(0.08, 1.4, wl, 0x9cc6d8, X(-0.04), 1.4, (a + b) / 2, { t: 0.01 }); });
          [4.6, 7.4].forEach((y) => { if (y < H - 0.9) [-1.8, 0, 1.8].forEach((dz) => { box(0.1, 1.4, 1.1, 0x2a2f38, X(-0.05), y, o.zc + dz, { t: 0.01 }); box(0.06, 1.15, 0.9, 0x15191f, X(-0.09), y, o.zc + dz, { t: 0 }); }); });
          const aw = Toon.box(1.1, 0.18, o.len - 0.4, o.accent, 0.03); aw.position.set(X(-0.55), 2.85, o.zc); aw.rotation.z = dir * 0.18; scene.add(aw);
        }
        if (o.home) furnishHome(o, X, T, D, iz0, iz1, CH, ry);
        } else { try { pharmacyBuild(); } catch (err) { console.error('Farmacia: error al construir', err); } }
      };
      (function callejon() {
        const brickTex = canvasTex(128, 128, (g) => {
          g.fillStyle = '#a3604a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(60,25,15,.55)'; g.lineWidth = 3;
          for (let y = 0; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y / 16) % 2 ? 0 : 32; x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } }
        });
        brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
        const brickMat = (rx, ry) => { const t = brickTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return Toon.mat(0xffffff, t); };
        const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(AX1 - AX0, AL + 0.4), Toon.mat(0x4d5157));
        asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(AXC, -0.006, RZ1 + AL / 2); scene.add(asphalt);
        box(AX1 - AX0, 0.06, 0.7, 0x8d9096, AXC, 0.03, RZ1 + 0.55, { t: 0.01 });
        // paredes: dos edificios altos, uno a cada lado, con ventanas y escaleras de incendio
        [[-13, AX0], [AX1, 13]].forEach(([a, b], k) => {
          const w = Toon.make(new THREE.BoxGeometry(b - a, WH, AL), BRICK, 0.04); w.material = brickMat(8, 5);
          w.position.set((a + b) / 2, WH / 2, RZ1 + AL / 2);
          if (k === 0) enterShop({ dir: -1, face: AX0, xb: -13, z0: RZ1, z1: AZ1, zc: 33.2, len: 5, depth: 8, doorZ: 33.2, doorW: 1.4, H: WH, mat: brickMat, floor: 0x8a6a45, accent: 0x2f5f9a, name: 'FERRETERÍA', bg: '#2f5f9a' });
          else enterShop({ dir: 1, face: AX1, xb: 13, z0: RZ1, z1: AZ1, zc: 29.5, len: 4.4, depth: 4.2, doorZ: 29.5, doorW: 1.4, H: WH, mat: brickMat, floor: 0x8a6a45, accent: 0xb54b3d, name: 'KIOSCO 24H', bg: '#b54b3d' });
          const fx = k ? AX1 - 0.05 : AX0 + 0.05, sg = k ? -1 : 1;
          [24.5, 28.5, 32.5, 36.5].forEach((z, i) => [4.6, 7.8, 11.0].forEach((y, j) => {
            box(0.1, 1.4, 1.1, 0x2a2f38, fx, y, z, { t: 0.01 });
            box(0.06, 1.15, 0.9, (i + j + k) % 5 === 0 ? 0xffd98a : 0x15191f, fx + sg * 0.05, y, z, { t: 0 });
          }));
          const fz = k ? 30.5 : 26.5;
          [3.4, 6.6, 9.8].forEach((y) => { box(0.9, 0.08, 2.6, 0x2b2f35, fx + sg * 0.45, y, fz, { t: 0.01 }); box(0.04, 0.9, 2.6, 0x2b2f35, fx + sg * 0.9, y + 0.45, fz, { t: 0 }); });
          [-1.25, 1.25].forEach((dz) => box(0.06, 6.6, 0.06, 0x2b2f35, fx + sg * 0.9, 6.6, fz + dz, { t: 0 }));
          const pipe = Toon.make(new THREE.CylinderGeometry(0.1, 0.1, WH - 0.5, 10), 0x6b7078, 0.02); pipe.position.set(fx + sg * 0.12, WH / 2, k ? 23.2 : 38.2); scene.add(pipe);
        });
        
        const slab = Toon.make(new THREE.BoxGeometry(AX1 - AX0, 7, 0.3), BRICK, 0.04); slab.material = brickMat(2, 2); slab.position.set(AXC, 7.3, RZ1 + 0.16); scene.add(slab);   // cierra el fondo sobre la puerta
        // volquetes, cajones, barriles: contra las paredes; el centro (x 3.6..6.4) queda libre
        const dumpster = (x, z, color) => { box(1.0, 1.1, 2.0, color, x, 0.65, z, { t: 0.02, solid: true }); box(1.08, 0.1, 2.08, 0x22262b, x, 1.25, z, { t: 0.015 }); };
        dumpster(3.05, 25.5, 0x2e6b46); dumpster(6.95, 34.0, 0x2f4f8f); dumpster(3.05, 36.5, 0x7a3b2e);
        [[6.9, 26.0, 0.9], [6.9, 27.0, 0.7]].forEach(([x, z, s]) => box(s, s, s, 0xc9985a, x, s / 2, z, { t: 0.015, solid: true }));
