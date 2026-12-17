// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 16) ═══ contiene: nxNiveles (v174 · PARTE 3 del anexo: balcones en anillo en la rotonda a y = 4,6 (nivel 2) y 9,2 (nivel 3), torre de escaleras eléctricas ground→2→3, 2 puentes sobre el vacío central, 2 ascensores panorámicos con puertas), ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v174 · PARTE 3 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz). Niveles: YL = [0, 4.6, 9.2] (los mismos del mall).
    //  · Balcón en ANILLO (r 24,6 → 32,5) en el nivel 2 y en el 3, cerrado en forma de C: queda abierto frente a la entrada (0°, ±13°) para no tapar el domo al entrar. Cruza las bocas de las 4 alas (a 45°, 135°, 225° y 315°) como un mirador sobre cada ala; allí lleva baranda.
  //      El piso del anillo es un `floors` con `ring` y `holes` (groundAt en 02_mall_recorrible.js); la baranda interior (r = 24,6) deja huecos donde llegan los puentes y las escaleras.
    //  · Escaleras eléctricas (mallEscalera, con escalones que se mueven) en el oeste: tramo A (suelo → nivel 2) de u = −7,5 a −15 · descanso P1 (nivel 2) · tramo B (nivel 2 → 3) de u = −18 a −25, que termina sobre el anillo del nivel 3. v = +2,75 (entre dos columnas del anillo).
    //  · Un puente corto del descanso P1 al anillo del nivel 2 (v = −2,5) y 2 puentes largos sobre el vacío: nivel 2 en u = −9 y nivel 3 en u = +9, de lado a lado de la rotonda.
    //  · 2 ascensores panorámicos (a 90° y a 270°, pegados al muro): una cabina de vidrio que sube y baja 0 → 4,6 → 9,2 → 4,6 → 0 y se detiene 5 s en cada nivel; la puerta de cada piso solo se abre cuando la cabina está ahí.
    // ============================================================
    function nxNiveles(T, c) {
      const A = ANEXO, cx = A.cx, cz = A.cz, MX = T.MX, MZ = T.MZ, YL = [0, 4.6, 9.2], R0 = 24.6, R1 = 32.5, AE = 13, SX = 1.6, rad = A.rad;
      A.YL = YL; A.R0 = R0; A.R1 = R1; A.AE = AE; A.niveles = { escaleras: [], puentes: [], ascensores: [] };
      const slabMat = mat(0xd8cfba); slabMat.side = THREE.DoubleSide;
      const steel = new THREE.MeshBasicMaterial({ color: 0x3a3a40, side: THREE.DoubleSide });
      // ---- piso en anillo con ventanas para los pozos de los ascensores (a 90° y 270°) ----
      const ringArc = (a0, a1, y) => { const g = new THREE.RingGeometry(R0, R1, Math.max(8, Math.ceil((a1 - a0) / 3.5)), 1, rad(a0), rad(a1 - a0)).rotateX(Math.PI / 2); const me = new THREE.Mesh(g, slabMat); me.position.set(MX + cx, y - 0.02, MZ + cz); scene.add(me); return me; };
      const hole = (s) => ({ minX: MX + cx - SX, maxX: MX + cx + SX, minZ: MZ + cz + Math.min(s * 29.0, s * 32.5), maxZ: MZ + cz + Math.max(s * 29.0, s * 32.5) });
      [1, 2].forEach((k) => {
        const y = YL[k];
        ringArc(AE, 82, y); ringArc(98, 262, y); ringArc(278, 360 - AE, y);
        [1, -1].forEach((s) => {                                                                              // relleno de la ventana (el pozo queda abierto)
          T.box(9, 0.05, 5, 0xd8cfba, cx, y - 0.04, cz + s * 26.5); T.box(2.9, 0.05, 3.5, 0xd8cfba, cx - 3.05, y - 0.04, cz + s * 30.75); T.box(2.9, 0.05, 3.5, 0xd8cfba, cx + 3.05, y - 0.04, cz + s * 30.75);
        });
        nxArcoMuro(T, cx, cz, R0, AE, 360 - AE, 0.4, 0.3, steel, { solid: false, y0: y - 0.4 });             // canto de la losa
        floors.push({ minX: MX + cx - R1, maxX: MX + cx + R1, minZ: MZ + cz - R1, maxZ: MZ + cz + R1, y, ring: { cx: MX + cx, cz: MZ + cz, r0: R0, r1: R1, a0: AE, a1: 360 - AE }, holes: [hole(1), hole(-1)] });
        // tapas de la C (frente a la entrada) y barandas sobre las bocas de las alas
        [AE, 360 - AE].forEach((a) => { const p0 = A.P(a, R0), p1 = A.P(a, R1); T.wall(p0[0], p0[1], p1[0], p1[1], 1.1, 0.12, 0xbfc8cf, { y0: y }); });
        [45, 135, 225, 315].forEach((a) => { nxArcoMuro(T, cx, cz, R1 + 0.15, a - 11, a + 11, 1.0, 0.15, T.glass(0.3), { y0: y }); nxArcoMuro(T, cx, cz, R1 + 0.15, a - 11, a + 11, 0.07, 0.15, steel, { y0: y + 1.0, solid: false }); });
      });
      // ---- baranda interior del anillo (r = 24,6) con huecos para los puentes y las escaleras ----
      const railArcs = (y, gaps) => { let cur = AE + 2; gaps.slice().sort((p, q) => p[0] - q[0]).concat([[360 - AE - 2, 400]]).forEach((g) => { if (g[0] - cur > 0.5) { nxArcoMuro(T, cx, cz, R0 + 0.05, cur, g[0], 1.0, 0.1, T.glass(0.3), { y0: y }); nxArcoMuro(T, cx, cz, R0 + 0.05, cur, g[0], 0.07, 0.12, steel, { y0: y + 1.0, solid: false }); } cur = Math.max(cur, g[1]); }); };
      railArcs(YL[1], [[107, 116], [244, 253], [182, 190]]);                    // nivel 2: puente en u = −9 (a 111° y 249°) y puente corto del descanso (a 186°)
      railArcs(YL[2], [[64, 73], [287, 296], [169, 178.5]]);                     // nivel 3: puente en u = +9 (a 68° y 292°) y la llegada del tramo B (a 174°)
      // baranda de vidrio recta alineada a un eje (coordenadas relativas al centro)
      const rail = (x0, z0, x1, z1, y) => {
        const w = Math.max(0.06, Math.abs(x1 - x0)), d = Math.max(0.06, Math.abs(z1 - z0)), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
        T.put(new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, d), T.glass(0.3)), xm, y + 0.55, zm);
        T.box(Math.max(0.12, w), 0.07, Math.max(0.12, d), 0x3a3a40, xm, y + 1.07, zm);
        T.solid(Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1, Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1, y, y + 1.1);
      };
      // ---- puentes sobre el vacío: losa de 3 m, viga de acero por debajo y baranda de vidrio ----
      const puente = (u, y, nivel) => {
        const len = 47.6;
        T.box(3, 0.2, len, 0xd8cfba, cx + u, y - 0.12, cz); T.box(1.2, 0.35, len, 0x6d6a63, cx + u, y - 0.4, cz);
        floors.push({ minX: MX + cx + u - 1.5, maxX: MX + cx + u + 1.5, minZ: MZ + cz - len / 2, maxZ: MZ + cz + len / 2, y });
        [-1.5, 1.5].forEach((q) => rail(cx + u + q, cz - 23.4, cx + u + q, cz + 23.4, y));
        A.niveles.puentes.push({ u, y, nivel }); T.count('niveles');
      };
      puente(-9, YL[1], 2); puente(9, YL[2], 3);
      // ---- torre de escaleras eléctricas (oeste) ----
      const ctxE = { MX, MZ, pm: c.pm, PQ: c.PQ, glass: c.glassMat, signTex: c.signTex, basic: c.basic };
      const VC = 2.75, HW = 1.5;
      const tramo = (x0, y0, x1, y1) => {
        mallEscalera({ x0: cx + x0, y0, x1: cx + x1, y1, zc: cz + VC, halfW: HW, lanes: 2, moving: true, dirs: [-1, 1], ctx: ctxE });   // z<0 baja · z>0 sube (como las del mall)
        floors.push({ minX: MX + cx + Math.min(x0, x1), maxX: MX + cx + Math.max(x0, x1), minZ: MZ + cz + VC - HW, maxZ: MZ + cz + VC + HW, ramp: { axis: 'x', a: MX + cx + x0, b: MX + cx + x1, ya: y0, yb: y1 } });
        const run = Math.abs(x1 - x0), sx = Math.sign(x1 - x0), n = Math.ceil(run / 2);
        for (let j = 0; j < n; j++) {                                                                          // costados de vidrio y divisoria: solo frenan a quien va por la rampa
          const xa = x0 + sx * j * 2, xb = x0 + sx * Math.min(run, (j + 1) * 2), xc = (xa + xb) / 2, h = y0 + (y1 - y0) * (xc - x0) / (x1 - x0);
          [-1, 1].forEach((q) => T.solid(Math.min(xa, xb) + cx, Math.max(xa, xb) + cx, cz + VC + q * (HW - 0.02) - 0.12, cz + VC + q * (HW - 0.02) + 0.12, h - 0.3, h + 1.2));
          T.solid(Math.min(xa, xb) + cx, Math.max(xa, xb) + cx, cz + VC - 0.14, cz + VC + 0.14, h - 0.3, h + 0.9);
        }
        A.niveles.escaleras.push({ x0, y0, x1, y1, v: VC }); T.count('niveles');
      };
      tramo(-7.5, YL[0], -15, YL[1]);                                                                         // A: suelo → nivel 2
      tramo(-18, YL[1], -25, YL[2]);                                                                          // B: nivel 2 → nivel 3 (termina sobre el anillo del nivel 3)
      T.solid(cx - 15, cx - 11.5, cz + VC - HW, cz + VC + HW, -0.3, 1.0);                                    // bajo el tramo A no se pasa a pie
      // descanso P1 (nivel 2) entre los dos tramos, con baranda; el puente corto lo une al anillo
      T.box(3, 0.2, 8.3, 0xd8cfba, cx - 16.5, YL[1] - 0.12, cz + 0.25); T.box(2.2, 0.3, 8.3, 0x6d6a63, cx - 16.5, YL[1] - 0.36, cz + 0.25);
      floors.push({ minX: MX + cx - 18, maxX: MX + cx - 15, minZ: MZ + cz - 3.9, maxZ: MZ + cz + 4.4, y: YL[1] });
      rail(cx - 18, cz + 4.4, cx - 15, cz + 4.4, YL[1]); rail(cx - 18, cz - 3.9, cx - 15, cz - 3.9, YL[1]); rail(cx - 15, cz - 3.9, cx - 15, cz + VC - HW - 0.05, YL[1]); rail(cx - 18, cz - 1.3, cx - 18, cz + VC - HW - 0.05, YL[1]);
      T.box(6.6, 0.2, 2.4, 0xd8cfba, cx - 21.3, YL[1] - 0.12, cz - 2.5); T.box(2.0, 0.3, 6.6, 0x6d6a63, cx - 21.3, YL[1] - 0.36, cz - 2.5, { ry: Math.PI / 2 });
      floors.push({ minX: MX + cx - 24.8, maxX: MX + cx - 18, minZ: MZ + cz - 3.7, maxZ: MZ + cz - 1.3, y: YL[1] });
      rail(cx - 24.8, cz - 3.7, cx - 18, cz - 3.7, YL[1]); rail(cx - 24.8, cz - 1.3, cx - 18, cz - 1.3, YL[1]);
      // ---- ascensores panorámicos ----
      const ctrl = [];
      const ascensor = (s, off) => {
        const zA = s * 29.0, zB = s * 32.5, zc = (zA + zB) / 2, zmin = Math.min(zA, zB), zmax = Math.max(zA, zB);
        [-1, 1].forEach((q) => { T.put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 11.4, 3.5), T.glass(0.25)), cx + q * SX, 5.7, cz + zc); T.solid(cx + q * SX - 0.1, cx + q * SX + 0.1, cz + zmin, cz + zmax, -0.3, 11.2);
          [zA, zB].forEach((z) => T.box(0.16, 11.4, 0.16, 0x9ba1a9, cx + q * SX, 5.7, cz + z)); });
        T.box(3.6, 0.2, 3.9, 0x9ba1a9, cx, 11.4, cz + zc);
        // cabina (piezas sueltas que suben y bajan juntas) y su piso, que es el que lleva al jugador (groundAt)
        const parts = [], addP = (m, dy) => { m.userData.dyn = true; parts.push([m, dy]); return m; };
        addP(T.box(2.8, 0.15, 3.0, 0x8d939c, cx, 0, cz + zc), -0.075);
        [-1, 1].forEach((q) => addP(T.put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 3.0), T.glass(0.3)), cx + q * 1.4, 0, cz + zc), 1.2));
        addP(T.put(new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.3, 0.05), T.glass(0.3)), cx, 0, cz + zB - s * 0.1), 1.2);
        addP(T.box(2.8, 0.1, 3.0, 0x9ba1a9, cx, 0, cz + zc), 2.4);
        addP(T.put(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 2.0), T.basic(0xfff1c8, { fog: false })), cx, 0, cz + zc), 2.33);
        const f0 = zA - s * 0.1, f1 = zB - s * 0.05, cf = { minX: MX + cx - 1.4, maxX: MX + cx + 1.4, minZ: MZ + cz + Math.min(f0, f1), maxZ: MZ + cz + Math.max(f0, f1), y: 0 }; floors.push(cf);   // el borde de la puerta se mete 10 cm bajo el piso del anillo: sin rendija
        // puertas de cada piso: cristal + colisión que solo se quita cuando la cabina está parada ahí
        const gz = zA - s * 0.25, gates = [];
        [0, 1, 2].forEach((k) => {
          const gm = T.put(new THREE.Mesh(new THREE.BoxGeometry(2 * SX - 0.2, 2.3, 0.06), T.glass(0.4)), cx, YL[k] + 1.15, cz + gz); gm.userData.dyn = true;
          const col = T.solid(cx - SX + 0.1, cx + SX - 0.1, cz + gz - 0.1, cz + gz + 0.1, YL[k] - 0.2, YL[k] + 2.4);
          col.dyn = true; gates.push({ gm, col, o: { minX: col.minX, maxX: col.maxX, minZ: col.minZ, maxZ: col.maxZ } });
          T.box(2 * SX - 0.2, 0.12, 0.12, 0x3a3a40, cx, YL[k] + 2.35, cz + gz);
          if (k < 2) T.sign('ASCENSOR PANORÁMICO', 5, 0.7, '#12304a', cx, YL[k] + 2.8, cz + gz - s * 0.1, s > 0 ? Math.PI : 0);
        });
        const seq = [0, 1, 2, 1]; let lastY = -99;
        animated.push((dt, t) => {
          const tt = (((t + off) % 28) + 28) % 28, idx = Math.floor(tt / 7), wi = tt - idx * 7, a = seq[idx], b = seq[(idx + 1) % 4];
          let y, lvl = -1; if (wi < 5) { y = YL[a]; lvl = a; } else { const k = (wi - 5) / 2; y = YL[a] + (YL[b] - YL[a]) * k * k * (3 - 2 * k); }
          if (Math.abs(y - lastY) > 1e-4) { lastY = y; cf.y = y; parts.forEach((q) => { q[0].position.y = y + q[1]; }); }
          const wch = (typeof API !== 'undefined') ? API.watch : null;
          const near = wch && Math.abs(wch.x - (MX + cx)) < SX + 0.3 && Math.abs(wch.z - (MZ + cz + gz)) < 0.9;     // si alguien está parado en la puerta, no se cierra encima de él
          gates.forEach((g, k) => { const open = (lvl === k && wi > 0.6 && wi < 4.6) || (near && lvl === k); g.gm.visible = !open; const o = g.o, c2 = g.col; if (open) { c2.minX = c2.maxX = c2.minZ = c2.maxZ = 1e9; } else { c2.minX = o.minX; c2.maxX = o.maxX; c2.minZ = o.minZ; c2.maxZ = o.maxZ; } });
        });
        ctrl.push({ s, cf, hole: hole(s) }); A.niveles.ascensores.push({ s, off, zA, zB, SX }); T.count('niveles');
      };
      ascensor(1, 0); ascensor(-1, 14);
      A.niveles.cabinas = ctrl;
      // ---- letreros de nivel en el muro oeste ----
      T.sign('NIVEL 2  ·  ESCALERAS Y ASCENSORES', 9, 1.0, '#12304a', cx - 32.35, YL[1] + 2.3, cz, Math.PI / 2);
      T.sign('NIVEL 3  ·  MIRADOR', 9, 1.0, '#12304a', cx - 32.35, YL[2] + 2.3, cz, Math.PI / 2);
    }
