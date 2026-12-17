// ═══ CAP 1 · MUNDO · avenida · 02/02 ═══ contiene: flat, white, zebra, curbTex, POS, pi, tree, dashH ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
        // ---- mejoras: calzada, andenes, afiches y vegetación ----
        const flat = (pw, pd, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };
        const white = decal(new THREE.MeshBasicMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.85 }));
        // v157 · SUELO DE LA CIUDAD. Debajo de la avenida y las calles laterales no había suelo (solo calles, andenes y edificios): entre filas de edificios,
        //   en los callejones chicos, en los bordes y al final de la avenida se veía el fondo del cielo (~10.000 m² vacíos). Ahora hay una losa gris bajo todo.
        flat(900, 340, Toon.mat(0x5b5f66), 0, -0.045, 38 + 170);
        // v157 · ajusta una coordenada z para que un objeto de ±m metros quede dentro de una manzana (LOTS) y no en la boca de una calle (donde no hay andén); null si no cabe
        const snapLot = (z, m) => { let best = null, bd = 1e9; LOTS.forEach(([a, b]) => { if (b - a < 2 * m + 0.4) return; const zz = Math.min(Math.max(z, a + m + 0.2), b - m - 0.2), dd = Math.abs(zz - z); if (dd < bd) { bd = dd; best = zz; } }); return bd <= 6 ? best : null; };
        const zebra = canvasTex(128, 32, (g, gw, gh) => { g.fillStyle = '#e8e8e0'; for (let x = 0; x < gw; x += 32) g.fillRect(x, 0, 16, gh); });
        zebra.wrapS = zebra.wrapT = THREE.RepeatWrapping; zebra.repeat.set(5, 1);
        [55, 70.8, 86.2, 100.8, 116.2, 130.8, 146.2, 162.8, 178.2, 192.8, 208.2, 224.8, 240.2].forEach((cz) => flat(21, 3, decal(new THREE.MeshBasicMaterial({ map: zebra, transparent: true, opacity: 0.8 })), 0, 0.006, cz));   // cruces peatonales
        [[-3, 62], [3.5, 90], [-4, 96], [2, 118], [-2.5, 47], [4, 66], [-3, 128], [3, 139], [-4, 155], [2, 166], [-3, 180], [3, 200], [-4, 215], [2, 230]].forEach(([x, z]) => { const mh = flat(0.9, 0.9, decal(new THREE.MeshBasicMaterial({ color: 0x1c1f23 })), x, 0.007, z); mh.geometry = new THREE.CircleGeometry(0.45, 14); });   // alcantarillas
        [[-5, 60, 3, 1.4], [6, 86, 2.4, 1.8], [-2, 107, 3.2, 1.5], [4, 120, 2.6, 1.6], [-3, 135, 3, 1.5], [5, 156, 2.8, 1.6], [-4, 190, 3, 1.5], [4, 222, 2.8, 1.6]].forEach(([x, z, a, b]) => flat(a, b, decal(new THREE.MeshBasicMaterial({ color: 0x24282d, transparent: true, opacity: 0.7 })), x, 0.006, z));   // parches de asfalto
        const curbTex = canvasTex(64, 64, (g) => { g.fillStyle = '#9a9a9c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(40,40,44,.55)'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); });
        curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping; curbTex.repeat.set(2, L / 1.1);
        LOTS.forEach(([a, b]) => [-1, 1].forEach((side) => {   // andenes por tramos: no tapan las calles transversales
          const len = b - a, cz = (a + b) / 2, t = curbTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, len / 1.1);
          const sw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, len), Toon.mat(0xffffff, t)); sw.position.set(side * 12.05, 0.07, cz); scene.add(sw);   // v130: el andén llega hasta la fachada (x 13,2); antes quedaba una ranura de 0,2 m   // v157: el scene.add(sw) había quedado DENTRO del comentario (v130) y los andenes de la avenida no se dibujaban
          box(0.16, 0.18, len - 0.02, 0xc4c4be, side * 10.97, 0.09, cz, { t: 0.01 });   // v95: 1 cm hacia la calle y 2 cm más corto: ya no comparte cara con la losa
          flat(0.15, len, white, side * 10.45, 0.005, cz);
        }));
        // v157 · ESQUINAS Y BOCAS DE CALLE. El andén de la avenida terminaba en seco en el borde de cada calle transversal y el de la calle empezaba en x 13: no se tocaban
        //   (quedaba un cuadrado sin piso en la esquina). Ahora cada esquina tiene su losa que une los dos andenes (con cordón) y en los callejones chicos (cerrados) el andén cruza la boca.
        GAPS.concat([[40, 53]]).forEach(([zA, zB]) => [-1, 1].forEach((side) => {
          const tn = () => { const t = curbTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t; };
          const pad = (z0, z1) => { const sw2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, z1 - z0), Toon.mat(0xffffff, tn())); sw2.position.set(side * 12.05, 0.07, (z0 + z1) / 2); scene.add(sw2); box(0.16, 0.18, z1 - z0 - 0.02, 0xc4c4be, side * 10.97, 0.09, (z0 + z1) / 2, { t: 0.01 }); };
          if (zB - zA < 8) pad(zA, zB);                  // callejón chico y cerrado: el andén de la avenida pasa de largo
          else { pad(zA, zA + 2.1); pad(zB - 2.1, zB); } // calle abierta: losas de esquina (2,1 m = ancho del andén de la calle)
        }));
        const POS = [['SE BUSCA\nPERSONA\nDESAPARECIDA', '#f4f4ee', '#a01818'], ['NO SALGAS\nDE NOCHE', '#d42a2a', '#fff'], ['EVACUACIÓN\nPUNTO C', '#2b3a67', '#f2c230'], ['¿LA VISTE?\nLLAMÁ AL\n555-0142', '#e6d3ff', '#222'], ['CONCIERTO\nSÁBADO 9PM', '#ffd36b', '#222'], ['OFERTA\n2x1', '#2d7d52', '#fff']];
        let pi = 0; [[-1, [57, 68, 88, 90, 116]], [1, [58, 67, 86, 98, 116]]].forEach(([side, zs]) => zs.forEach((z) => { const pp = POS[pi++ % POS.length]; if (doorNear(side, z, 1.2)) return; label(pp[0], 0.8, 1.0, pp[1], pp[2], 34, side * 12.82, 1.55, z, side > 0 ? -Math.PI / 2 : Math.PI / 2); }));
        label(POS[0][0], 0.8, 1.0, POS[0][1], POS[0][2], 34, AX0 + 0.06, 1.7, 23.5, Math.PI / 2); label(POS[1][0], 0.8, 1.0, POS[1][1], POS[1][2], 34, AX1 - 0.06, 1.7, 36.5, -Math.PI / 2);   // afiches en el callejón
        const tree = (x, z, dead) => {
          MAPINFO.trees.push([x, z, !!dead]);
          const tr = Toon.make(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), 0x6b4a2b, 0.04); tr.position.set(x, 1.1, z); addB(tr, x, z);
          if (!dead) { [[0, 3.1, 0, 1.25], [0.6, 2.7, 0.3, 0.8]].forEach(([dx, y, dz, r]) => { const c = Toon.make(new THREE.SphereGeometry(r, 12, 9), 0x3f9a4f, 0.05); c.position.set(x + dx, y, z + dz); addB(c, x, z); }); }
          else { [[0.5, 0.5], [-0.5, 0.4], [0, -0.6]].forEach(([dx, dz]) => { const br = Toon.make(new THREE.CylinderGeometry(0.04, 0.07, 1.4, 6), 0x4a3320, 0.02); br.position.set(x + dx * 0.6, 2.7, z + dz * 0.6); br.rotation.z = -dx * 0.9; br.rotation.x = dz * 0.9; addB(br, x, z); }); }
          box(0.9, 0.2, 0.9, 0x77736c, x, 0.2, z, { t: 0.015 }); solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
        };
        [-1, 1].forEach((side, si) => {
          [[62, 0], [104, 1], [121, 0], [128, 1], [150, 0], [164, 1], [176, 0], [196, 1], [208, 0], [230, 1]].forEach(([z, d], k) => { { const zt = snapLot(z + si, 1.0); if (zt !== null && !doorNear(side, zt, 1.8) && ((k + si) % 2 === 0 || k === 1)) tree(side * 11.9, zt, d); } });   // v157: snapLot = nunca en la boca de una calle                                                        // árboles (algunos secos)
          [58, 66, 89, 99, 116.5, 126, 148, 160, 178, 200, 220, 240].forEach((z0, k) => { const z = snapLot(z0, 0.7); if (z === null) return; const b = Toon.make(new THREE.SphereGeometry(0.5, 10, 8), k % 2 ? 0x4e8f3c : 0x6a8f34, 0.04); b.position.set(side * 12.3, 0.45, z); b.scale.set(1, 0.8, 1.3); scene.add(b); if (!doorNear(side, z, 1.8)) solid(side * 12.3 - 0.45, side * 12.3 + 0.45, z - 0.55, z + 0.55); });   // v95: colisión (salvo junto a puertas de tienda)   // arbustos
        });
        // ---- calles laterales: andenes, líneas, cruces, árboles y vegetación ----
        const dashH = canvasTex(64, 16, (g) => { g.fillStyle = '#d9c24a'; g.fillRect(0, 5, 36, 6); }); dashH.wrapS = dashH.wrapT = THREE.RepeatWrapping; dashH.repeat.set(SL / 6, 1);
        const zebraZ = canvasTex(32, 128, (g, gw, gh) => { g.fillStyle = '#e8e8e0'; for (let y = 0; y < gh; y += 32) g.fillRect(0, y, gw, 16); }); zebraZ.wrapS = zebraZ.wrapT = THREE.RepeatWrapping; zebraZ.repeat.set(1, 6);
        [[40, 53], [72, 85], [102, 115], [132, 145], [164, 177], [194, 207], [226, 239]].forEach(([zA, zB], li) => {
          const zm = (zA + zB) / 2, CARST = zA === 132, LEN = CARST ? XCAR - 13 : SL, CX = 13 + LEN / 2;   // v131: la calle del carro (132-145) es larga
          [-1, 1].forEach((side) => {
            const dashL = dashH.clone(); dashL.needsUpdate = true; dashL.wrapS = dashL.wrapT = THREE.RepeatWrapping; dashL.repeat.set(LEN / 6, 1);
            flat(LEN, 0.5, decal(new THREE.MeshBasicMaterial({ map: dashL, transparent: true })), side * CX, 0.004, zm);                                 // línea central
            flat(3, zB - zA - 4.2, decal(new THREE.MeshBasicMaterial({ map: zebraZ, transparent: true, opacity: 0.8 })), side * 15.4, 0.006, zm);       // cruce peatonal
            [zA, zB].forEach((zEdge, e) => {
              const zs = e ? zEdge - 1.05 : zEdge + 1.05, tx = (a) => { const t = curbTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(LEN / 1.1, 2); return t; };
              const sw = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.14, 2.1), Toon.mat(0xffffff, tx())); sw.position.set(side * CX, 0.07, zs); scene.add(sw);   // andén
              box(LEN, 0.18, 0.16, 0xc4c4be, side * CX, 0.09, e ? zEdge - 2.18 : zEdge + 2.18, { t: 0.01 });                                              // cordón
              flat(LEN, 0.15, white, side * CX, 0.005, e ? zEdge - 2.6 : zEdge + 2.6);                                                                       // línea de borde
              for (let k = 0; k < 16; k++) { const tx0 = side * (19 + k * 9 + (e ? 4 : 0)); if (Math.abs(Math.abs(tx0) - 15.4) < 2 || CUTS.some(([c0, c1]) => Math.abs(tx0) > c0 - 1.5 && Math.abs(tx0) < c1 + 1.5)) continue; tree(tx0, zs, (k + li + e) % 3 === 2); }
              if (CARST) for (let k = 0; k < 8; k++) tree(side * (170 + k * 18 + (e ? 9 : 0)), zs, (k + e) % 3 === 2);   // tramo largo: árboles más espaciados
              for (let k = 0; k < 13; k++) { const b = Toon.make(new THREE.SphereGeometry(0.5, 10, 8), k % 2 ? 0x4e8f3c : 0x6a8f34, 0.04); b.position.set(side * (23 + k * 10 + (e ? 3 : 0)), 0.45, e ? zEdge - 0.7 : zEdge + 0.7); b.scale.set(1.3, 0.8, 1); scene.add(b); solid(b.position.x - 0.55, b.position.x + 0.55, b.position.z - 0.4, b.position.z + 0.4); }   // arbustos (v95: con colisión)
              [28, 48, 64, 84, 100, 120, 136].concat(CARST ? [160, 190, 220, 250, 280] : []).forEach((lx) => { const cc = CUTS.find(([c0, c1]) => lx > c0 - 1 && lx < c1 + 1); if (cc) lx = cc[1] + 1.5; lamp(side * lx, zs + (e ? -0.5 : 0.5), side); });   // las farolas no caen sobre las calles nuevas
            });
          });
        });
        // ---- v131 · calles paralelas a la avenida que cortan las filas en MANZANAS (andenes, cruces peatonales y cierres en los extremos) ----
        {
          const NZ0 = 30, NZ1 = ZEND + 2, cz0 = (NZ0 + NZ1) / 2, allGaps = [[40, 53]].concat(GAPS);
          const segs = []; { let z = NZ0; allGaps.forEach(([a, b]) => { if (a > z) segs.push([z, a]); z = Math.max(z, b); }); if (z < NZ1) segs.push([z, NZ1]); }
          const zebraC = zebra.clone(); zebraC.needsUpdate = true; zebraC.wrapS = zebraC.wrapT = THREE.RepeatWrapping; zebraC.repeat.set(2.5, 1);
          const dashV = canvasTex(16, 64, (g) => { g.fillStyle = '#d9c24a'; g.fillRect(5, 0, 6, 36); }); dashV.wrapS = dashV.wrapT = THREE.RepeatWrapping; dashV.repeat.set(1, (NZ1 - NZ0) / 6);
          CUTS.forEach(([c0, c1], ci) => [-1, 1].forEach((side) => {
            const cx = side * (c0 + c1) / 2, cw = c1 - c0;
            flat(cw, NZ1 - NZ0, Toon.mat(0x353a40), cx, -0.014, cz0);   // calzada
            flat(0.5, NZ1 - NZ0, decal(new THREE.MeshBasicMaterial({ map: dashV, transparent: true })), cx, 0.004, cz0);   // línea central
            segs.forEach(([za, zb]) => [-1, 1].forEach((e) => {   // andenes y cordones en cada borde
              const len = zb - za; if (len < 2) return; const ex = cx + e * (cw / 2 - 1.05);
              const sw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, len), Toon.mat(0x9a9a9c)); sw.position.set(ex, 0.07, (za + zb) / 2); scene.add(sw);
              box(0.16, 0.18, len - 0.02, 0xc4c4be, cx + e * (cw / 2 - 2.18), 0.09, (za + zb) / 2, { t: 0.01 });
            }));
            allGaps.forEach(([a, b]) => { if (b - a < 8) return; [a - 1.6, b + 1.6].forEach((zc) => flat(cw - 0.6, 2.4, decal(new THREE.MeshBasicMaterial({ map: zebraC, transparent: true, opacity: 0.8 })), cx, 0.006, zc)); });   // cruces peatonales en las esquinas
            [[NZ0, 0], [NZ1, Math.PI]].forEach(([zc, ry], k) => {   // cierre en cada extremo: edificio + muro invisible (nadie sale del mapa)
              building({ x: cx, z: zc + (k ? 0 : 0), ry, w: cw + 6, h: 26 + ((ci + k) % 3) * 6, d: 12, style: 2 + ci + k, far: true, noMap: true });
              solid(Math.min(cx - cw / 2 - 1, cx + cw / 2 + 1), Math.max(cx - cw / 2 - 1, cx + cw / 2 + 1), k ? zc : zc - 3, k ? zc + 3 : zc);
            });
          }));
        }
        streetExteriorFires = fires;
      })();
      batchOn = false;
      }

      // franjas de precaución en el piso, a los dos lados de la puerta
      const stripeTex = canvasTex(256, 64, (g, w, h) => {
        g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#111';
        for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 24, h); g.lineTo(x + 24 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); }
      });
      [9.55, 11.75].forEach((z) => {
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.45), decal(new THREE.MeshBasicMaterial({ map: stripeTex })));
        sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.008, z);
        scene.add(sp);
      });
    })();

    function toggleDoor(d) {
      d.open = !d.open;
      const i = colliders.indexOf(d.col);
      if (d.open) { if (i >= 0) colliders.splice(i, 1); } else if (i < 0) colliders.push(d.col);
    }

    flushBatches();
    // v41: lo que está detrás del súper (z > 40, la avenida) no se ve desde adentro pero three.js lo dibuja igual (no hay oclusión).
    // Se guarda la lista para ocultarlo mientras el jugador está dentro (main.js).
    const farObjs = [];
    scene.children.forEach((c) => { if (c.isLight || c === cloudG || !c.position) return; const zz = c.userData && c.userData.zz0 !== undefined ? c.userData.zz0 : c.position.z; if (zz >= (c.userData && c.userData.zz0 !== undefined ? 30 : 40)) farObjs.push(c); });
    flushProducts();

