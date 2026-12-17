// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 26) ═══ contiene: nxVida (v186 · PARTE 10 del anexo: proyección en las pantallas de las 8 salas del cine, haz de luz del proyector, público sentado en las butacas y comensales sentados con bandeja en la zona de comidas), nxSentado (persona sentada simplificada: torso, cabeza y pelo) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v186 · PARTE 10. Los personajes del motor no tienen pose sentada, así que la gente sentada es el modelo simplificado «torso + cabeza + pelo» (3 cajas) puesto sobre la butaca/silla/banca.
    //  Sin colisión propia (la butaca y la mesa ya la tienen), sin luces nuevas (la proyección es material emisivo, el haz es una malla translúcida) y con tope de objetos: ~220 en total.
    //  Cine: por sala, proyección (cielo + colina + sol + título), 1 haz cónico desde el fondo y 5 espectadores de espaldas, siempre dentro de un bloque de butacas (nunca en pasillos).
    //  Comidas: 15 comensales (8 mesas redondas y las 3 largas) mirando a la mesa, con su bandeja.
    // ============================================================
    // persona sentada: (x, z) = centro del asiento, ySeat = altura del asiento, (fx, fz) = hacia dónde mira
    function nxSentado(T, x, z, ySeat, fx, fz, shirt, hair) {
      const A = ANEXO, ry = Math.atan2(fx, fz), skin = [0xe8b894, 0xc98f66, 0x8a5a3a][(Math.abs(Math.round(x * 7 + z * 3))) % 3];
      T.box(0.42, 0.6, 0.26, shirt, x - fx * 0.07, ySeat + 0.3, z - fz * 0.07, { ry });
      T.box(0.22, 0.24, 0.22, skin, x - fx * 0.04, ySeat + 0.72, z - fz * 0.04, { ry });
      T.box(0.25, 0.14, 0.25, hair, x - fx * 0.06, ySeat + 0.83, z - fz * 0.06, { ry });
      A.vida.sentados++;
    }
    function nxVida(T) {
      const A = ANEXO, V = A.vida = { sentados: 0, pantallas: 0, haces: 0, bandejas: 0, publico: [], comensales: [] };
      const SH = [0x2f6fd6, 0xc2342d, 0x1f8f4e, 0xe08a1e, 0x7a4fb5, 0x3a3f46, 0xd9d0bc, 0x2a8f96], HR = [0x2a1d14, 0x14110e, 0x6b4423, 0xb98a3c, 0x3a3a3a];
      const SKY = [0x2a3f7a, 0x5a2a6a, 0x1f5a6a, 0x7a3a2a, 0x2a5a3a, 0x3a3f6a, 0x7a5a2a, 0x2a4a7a], HIL = [0x14223d, 0x2a1236, 0x0f2f38, 0x3a1a14, 0x14301e, 0x1a1f38, 0x3a2a12, 0x14233d];
      // ---- cine ----
      (A.cine.salas || []).forEach((s) => {
        const i = s.n - 1, X = (s.rect[0] + s.rect[1]) / 2, zS = s.rect[3], zProj = s.rect[2] + 0.6;                // zS = pared de la pantalla (v = −70), zProj = fondo de la sala
        const plane = (w, h, col, x, y, dz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T.basic(col, { fog: false })); m.rotation.y = Math.PI; return T.put(m, x, y, zS - 0.2 - dz); };
        plane(6.4, 3.2, SKY[i], X, 3.1, 0); plane(6.4, 1.0, HIL[i], X, 1.85, 0.01);                                                      // cielo y colina de la película
        const sun = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), T.basic([0xf2d27a, 0xe8e0c8, 0xf29a6a][i % 3], { fog: false })); sun.rotation.y = Math.PI; T.put(sun, X + (i % 2 ? -1.7 : 1.7), 3.95, zS - 0.22);
        T.sign(s.title, 3.6, 0.42, '#14161a', X, 1.55, zS - 0.23, Math.PI);                                                              // título abajo
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 3.3, zS - zProj, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfd8ff, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        beam.rotation.x = -Math.PI / 2; beam.scale.z = 0.36; T.put(beam, X, 4.4, (zS + zProj) / 2); V.haces++; V.pantallas++;               // haz del proyector (cono aplastado: más ancho que alto)
        // 5 espectadores, repartidos en filas 3…11 y dentro de los bloques A/B (butacas de 0,55 m)
        let seed = (i + 3) * 7919; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
        const usados = {};
        for (let n = 0; n < 5; n++) {
          let k, b, c, key, tries = 0; do { k = 3 + Math.floor(rnd() * 9); b = rnd() < 0.5 ? s.blockA : s.blockB; c = Math.floor(rnd() * 4); key = k + ':' + b[0] + ':' + c; } while (usados[key] && ++tries < 30);
          usados[key] = 1; const y = 0.25 * (k + 1), x = b[0] + 0.33 + 0.55 * c, z = s.rect[3] - 4 - 1.1 * k;
          nxSentado(T, x, z, y + 0.5, 0, 1, SH[Math.floor(rnd() * SH.length)], HR[Math.floor(rnd() * HR.length)]);
          V.publico.push({ sala: s.n, fila: k, x, z, y: y + 0.5 });
        }
      });
      // ---- zona de comidas ----
      const C = A.comidas, tray = (x, z, dx, dz) => { T.box(0.4, 0.03, 0.28, [0xc2342d, 0x2f6fd6, 0xe08a1e][V.bandejas % 3], x + dx, 0.84, z + dz, { ry: Math.atan2(dx, dz) }); V.bandejas++; };
      (C.redondas || []).forEach(([x, z], k) => {
        const m = k % 3; if (m === 2) return; const sillas = m === 0 ? [[1, 0], [-1, 0]] : [[0, 1]];
        sillas.forEach((q, j) => { const sx = x + q[0] * 0.95, sz = z + q[1] * 0.95; nxSentado(T, sx, sz, 0.49, -q[0], -q[1], SH[(k + j * 3) % SH.length], HR[(k + j) % HR.length]); tray(x, z, q[0] * 0.3, q[1] * 0.3); V.comensales.push({ mesa: 'redonda', x: sx, z: sz }); });
      });
      (C.largas || []).forEach(([x, z], k) => {
        const q = k % 2 ? 1 : -1, sx = x + (k - 1) * 0.7, sz = z + q * 0.82; nxSentado(T, sx, sz, 0.49, 0, -q, SH[(k + 4) % SH.length], HR[k % HR.length]); tray(sx, z, 0, q * 0.25); V.comensales.push({ mesa: 'larga', x: sx, z: sz });
      });
    }
