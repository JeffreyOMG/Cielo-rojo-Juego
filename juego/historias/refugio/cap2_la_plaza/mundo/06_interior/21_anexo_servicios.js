// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 21) ═══ contiene: nxServicios (v180 · PARTE 7 y última del anexo: 9 cajeros automáticos con letrero, 2 baños señalizados en el pasillo oeste, letreros de orientación, bancas / materas / papeleras en pasillos, alas, niveles 2 y 3 y puentes, y 17 personas repartidas), nxBanoOeste, nxBancaY ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v180 · PARTE 7 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz). Todo va sobre lo ya construido y deja libre el eje de los pasillos, de las alas y de la rotonda.
    //  · Cajeros (nxMueble 'cajero', de frente al público): en los 3 tramos macizos de pared interior del corredor (norte u 30,4 · sur u 30,4 · oeste v 30,4), 2 bancos de 2 contra el muro de la rotonda (22,5° y 337,5°), 1 en el lobby del cine y 1 en la zona de comidas. Letrero «CAJEROS 24 H» sobre cada uno.
  //      El cajero mira hacia su +z local: la cara es (sen ry, cos ry).
    //  · Baños del pasillo oeste (H y M, u −57,5…−50,3, v 18…25,5 y 26…33,5): puerta de 2,6 m al pasillo oeste (la pared exterior oeste se parte en 15_anexo_alas.js), cubículos, lavamanos, espejos y letreros.
    //  · Letreros de orientación sobre los tramos macizos de pared: «◂ COMIDAS» y «BAÑOS ▸» (norte), «CINE ▸» (sur).
    //  · Mobiliario: bancas, materas y papeleras en los extremos macizos de los 3 pasillos; materas, bancas y papeleras junto a las paredes de las 4 alas; 4 bancas por nivel en el anillo (sentadas contra el muro, de cara al vacío); 1 banca en cada puente.
    //  · Gente (17): guardias, clientes y espectadores en la rotonda, alas, pasillos, niveles, lobby del cine, zona de comidas y salas.
    // ============================================================
    function nxBancaY(T, x, y, z, ry) {                                                                       // banca a la altura y de un nivel (colisión acotada: solo frena a quien camina en ese nivel)
      const A = ANEXO, c = Math.cos(ry), s = Math.sin(ry), hx = Math.abs(c) * 1.0 + Math.abs(s) * 0.3, hz = Math.abs(s) * 1.0 + Math.abs(c) * 0.3, p = [x - 0.25 * s, z - 0.25 * c];
      T.box(2.0, 0.45, 0.55, 0x8a6a3a, x, y + 0.45, z, { ry }); T.box(2.0, 0.45, 0.1, 0x6a4a2a, p[0], y + 0.85, p[1], { ry });
      T.solid(x - hx, x + hx, z - hz, z + hz, y, y + 0.95); A.servicios.bancas++;
    }

    // baño en el pasillo oeste: puerta de 2,6 m sobre la pared este (la del pasillo); (vs, ve) = v de las paredes sur y norte; tipo 'H' o 'M'
    function nxBanoOeste(T, vs, ve, tipo) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, x1 = cx - e, x0 = x1 - 7.2, z0 = cz + vs, z1 = cz + ve, zc = (z0 + z1) / 2, X = (x0 + x1) / 2;
      T.rectWalls(x0, x1, z0, z1, { h: 7.2, gaps: { e: [[zc - 1.3, zc + 1.3]] }, col: 0xdce6e6 });
      T.box(7.2, 0.04, ve - vs, tipo === 'H' ? 0xb9d2e6 : 0xe6c1d6, X, 0.04, zc); T.box(7.5, 0.2, ve - vs + 0.3, 0xf2efe6, X, 3.7, zc);                    // piso y cielo raso a 3,6 m
      T.put(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 5.8), T.basic(0xfff1c8, { fog: false })), X + 0.8, 3.55, zc);
      for (let k = 0; k < 5; k++) { const z = z0 + 1.0 + k * 1.2; T.box(1.5, 2.0, 0.06, 0xc9d4d6, x0 + 0.95, 1.0, z, { solid: true }); if (k < 4) T.box(1.1, 1.7, 0.06, tipo === 'H' ? 0x7fa6c8 : 0xc87fa6, x0 + 1.75, 0.9, z + 0.6, { ry: Math.PI / 2 }); }   // cubículos con sus puertas
      for (let k = 0; k < 3; k++) { const x = x0 + 3.2 + k * 1.3; T.box(0.8, 0.85, 0.55, 0xf4f6f8, x, 0.43, z1 - 0.5, { solid: true }); T.put(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.05), T.basic(0xdff4ff, { fog: false })), x, 1.7, z1 - 0.18); }       // lavamanos y espejos sobre la pared norte (la puerta está en la este)
      const nm = tipo === 'H' ? 'HOMBRES ♂' : 'MUJERES ♀';
      T.sign(nm, 3.0, 0.7, tipo === 'H' ? '#1f5f9a' : '#9a1f6a', x1 + 0.3, 3.9, zc, Math.PI / 2); T.sign('♿  ACCESIBLE', 1.6, 0.4, '#1f5f9a', x1 + 0.3, 2.6, zc + 1.9, Math.PI / 2);
      A.servicios.banos.push({ tipo, nombre: nm, door: [x1 + 2.0, zc], inside: [x1 - 1.2, zc], rect: [x0, x1, z0, z1] });
      T.count('banos');
    }

    function nxServicios(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, YL = A.YL, rad = A.rad, pol = (a, r) => [cx + Math.cos(rad(a)) * r, cz + Math.sin(rad(a)) * r];
      A.servicios = { cajeros: [], banos: [], bancas: 0, materas: 0, papeleras: 0, letreros: 0, gente: 0 };
      const npc0 = MALL.data ? MALL.data.npcSpecs.length : 0;
      // ---- cajeros: (x, z) en coordenadas del mall, ry = giro (cara = (sen ry, cos ry)) ----
      const cajero = (x, z, ry, sign) => {
        nxMueble(T, 'cajero', x, z, ry); const f = [Math.sin(ry), Math.cos(ry)];
        if (sign) { T.sign('CAJEROS 24 H', 2.4, 0.5, '#1f4f3a', x + f[0] * 0.45, 3.05, z + f[1] * 0.45, ry); A.servicios.letreros++; }
        A.servicios.cajeros.push({ x, z, ry, front: [x + f[0] * 1.2, z + f[1] * 1.2] });
      };
      cajero(cx + 30.4, cz + 40.95, 0, true);                      // pasillo norte (tramo macizo de la pared interior)
      cajero(cx + 30.4, cz - 40.95, Math.PI, true);                // pasillo sur
      cajero(cx - 40.95, cz + 30.4, -Math.PI / 2, true);           // pasillo oeste
      [22.5, 337.5].forEach((a, k) => { const p = pol(a, 31.9), ry = Math.atan2(-Math.cos(rad(a)), -Math.sin(rad(a))), t = [-Math.sin(rad(a)), Math.cos(rad(a))];    // 2 bancos de 2 contra el muro de la rotonda, de cara al centro
        cajero(p[0] + t[0] * 0.65, p[1] + t[1] * 0.65, ry, false); cajero(p[0] - t[0] * 0.65, p[1] - t[1] * 0.65, ry, false);
        const q = pol(a, 31.2); T.sign('CAJEROS 24 H', 2.4, 0.5, '#1f4f3a', q[0], 3.05, q[1], ry); A.servicios.letreros++; });
      cajero(cx + 0.6, cz - 62.6, Math.PI / 2, true);              // lobby del cine (pared oeste, junto al control)
      cajero(cx + 0.6, cz + 52.6, Math.PI / 2, true);              // zona de comidas (pared oeste, junto a la entrada)
      // ---- baños del pasillo oeste ----
      nxBanoOeste(T, 18, 25.5, 'H'); nxBanoOeste(T, 26, 33.5, 'M');
      // ---- letreros de orientación (sobre los tramos macizos, a 5,6 m) ----
      T.sign('◂ COMIDAS', 3.2, 0.7, '#b8322a', cx + 26.9, 5.6, cz + 40.6, 0); T.sign('BAÑOS ▸', 3.2, 0.7, '#1f5f9a', cx + 30.5, 5.6, cz + 40.6, 0);     // norte: el salón queda a la izquierda y los baños a la derecha
      T.sign('CINE ▸', 3.2, 0.7, '#8a1f1f', cx + 28.5, 5.6, cz - 40.6, Math.PI);                                                                       // sur: desde el pasillo, el cine queda a la derecha
      A.servicios.letreros += 3;
      // ---- mobiliario de los pasillos: en los extremos macizos de la pared interior (no en el eje) ----
      const banca = (x, z, ry) => { nxMueble(T, 'banca', x, z, ry); A.servicios.bancas++; }, matera = (x, z) => { nxMueble(T, 'matera', x, z, 0, { r: 0.7, h: 2.6 }); A.servicios.materas++; }, papelera = (x, z) => { nxMueble(T, 'basurero', x, z, 0); A.servicios.papeleras++; };
      banca(cx + 27.0, cz + 41.1, 0); banca(cx - 27.2, cz + 41.1, 0); matera(cx - 30.4, cz + 41.6); papelera(cx - 31.2, cz + 41.2); papelera(cx + 25.9, cz + 41.0);
      banca(cx + 27.0, cz - 41.1, Math.PI); banca(cx - 27.2, cz - 41.1, Math.PI); matera(cx - 30.4, cz - 41.6); papelera(cx - 31.2, cz - 41.2); papelera(cx + 25.9, cz - 41.0);
      banca(cx - 41.1, cz + 27.0, -Math.PI / 2); banca(cx - 41.1, cz - 27.2, -Math.PI / 2); matera(cx - 41.6, cz - 30.4); papelera(cx - 41.2, cz - 31.2); papelera(cx - 41.0, cz + 25.9);
      // ---- alas: 2 materas, 1 banca y 1 papelera por ala, pegadas a las paredes (a 4,8 m del eje) ----
      A.alas.forEach((al) => {
        const a = rad(al.ang), ax = [Math.cos(a), Math.sin(a)], nn = [-ax[1], ax[0]], at = (r, lat) => [cx + ax[0] * r + nn[0] * lat, cz + ax[1] * r + nn[1] * lat];
        let p = at(37, 4.8); matera(p[0], p[1]); p = at(37, -4.8); matera(p[0], p[1]);
        p = at(40.6, -4.6); nxMueble(T, 'banca', p[0], p[1], -a); A.servicios.bancas++;                         // la banca queda a lo largo de la pared (eje de la banca = eje del ala)
        p = at(48, -4.8); papelera(p[0], p[1]);
      });
      // ---- niveles 2 y 3: 4 bancas por anillo, contra el muro, de cara al vacío, y 1 en cada puente ----
      [[YL[1], [101, 172, 250, 301]], [YL[2], [78, 153, 185, 281]]].forEach((q) => q[1].forEach((ang) => { const p = pol(ang, 31.2); nxBancaY(T, p[0], q[0], p[1], Math.atan2(-Math.cos(rad(ang)), -Math.sin(rad(ang)))); }));
      nxBancaY(T, cx - 9 + 1.0, YL[1], cz, -Math.PI / 2); nxBancaY(T, cx + 9 - 1.0, YL[2], cz, Math.PI / 2);
      // ---- gente (17): guardias, clientes, espectadores ----
      const LN = [['Qué tranquilo está todo hoy.', 'No pasa nadie, pero la ronda es la ronda.'], ['Vine a dar una vuelta. Esto sigue siendo lo mejor del barrio.', 'Antes costaba caminar entre tanta gente.'], ['Me quedo un rato en la banca y sigo.', 'Todavía se siente como antes, con las luces prendidas.']];
      const gente = (name, label, x, z, face, o) => { o = o || {}; T.npc(Object.assign({ name, label, yaw: Math.atan2(face[0] - x, face[1] - z), lines: LN[A.servicios.gente % 3] }, o), x, z); A.servicios.gente++; };
      gente('Guardia', 'GUARDIA', cx + 21, cz + 4, [cx, cz], { shirt: 0x1f2a44 }); gente('Cliente', 'CLIENTE', cx - 9, cz - 9, [cx, cz]); gente('Cliente', 'CLIENTE', cx + 8, cz + 11, [cx, cz]); gente('Cliente', 'CLIENTE', cx - 7, cz + 9, [cx, cz]);
      A.alas.forEach((al) => { const a = rad(al.ang), p = [cx + Math.cos(a) * 32 + Math.sin(a) * 3.2, cz + Math.sin(a) * 32 - Math.cos(a) * 3.2]; gente('Cliente', 'CLIENTE', p[0], p[1], [cx, cz]); });
      gente('Cliente', 'CLIENTE', cx - 12, cz + 44, [cx + 40, cz + 44]); gente('Cliente', 'CLIENTE', cx - 5, cz - 44.5, [cx + 40, cz - 44.5]); gente('Cliente', 'CLIENTE', cx - 44.2, cz - 6, [cx - 44.2, cz + 40]);
      gente('Guardia', 'GUARDIA', cx + 8, cz - 55, [cx + 8, cz - 40], { shirt: 0x1f2a44 }); gente('Guardia', 'GUARDIA', cx + 4, cz + 51.8, [cx + 30, cz + 51.8], { shirt: 0x1f2a44 });
      const s3 = A.cine.salas[2], s6 = A.cine.salas[5];
      gente('Espectador', 'ESPECTADOR', s3.aisleL, cz - 79.5, [s3.aisleL, cz - 70], { y: 1.5 }); gente('Espectador', 'ESPECTADOR', s6.aisleL, cz - 83.9, [s6.aisleL, cz - 70], { y: 2.5 });
      const l1 = pol(168, 26.5), l2 = pol(157, 28.2);   // v182: las bancas y estas 2 personas se movieron para dejar sitio a los locales de los niveles 2 y 3 · v190: la del nivel 2 pasó de 177° a 168° (paseo) para dejar sitio al baño de hombres
      gente('Cliente', 'CLIENTE', l1[0], l1[1], [cx, cz], { y: YL[1] }); gente('Cliente', 'CLIENTE', l2[0], l2[1], [cx, cz], { y: YL[2] });
      A.servicios.npc = [npc0, MALL.data ? MALL.data.npcSpecs.length : 0]; A.stats.servicios = 1;
    }
