// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 17) ═══ contiene: nxLocales (v175 · PARTE 4 del anexo: 21 locales medianos y pequeños en los frentes interiores del corredor perimetral, 3 tiendas ancla que salen hacia afuera del anillo, 10 islas/quioscos en pasillos y alas), nxIsla, nxPonLocal (usa nxLocal de 11_anexo_locales.js sin tocarlo) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v175 · PARTE 4 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz).
    //  · Frentes interiores (D = 6 m): sobre las paredes interiores del corredor (v = +40,3 · v = −40,3 · u = −40,3) van 7 locales por lado entre −25,5 y +25,5 m (el resto de la pared queda maciza: ahí empiezan las paredes en diagonal de las alas).
    //    Miran al pasillo y se internan hacia la rotonda; el fondo (a 34,3 m del centro) deja 0,8 m libres hasta el muro de la rotonda (33,5 m).
    //  · Anclas (22 × 16 m, altura 7): salen hacia AFUERA del anillo, donde antes había pared exterior: «ALMACENES PLAZA» (norte, u −23…−1) · «ELECTRO AMÉRICAS» (sur, u −23…−1) · «DEPORTES AMÉRICAS» (oeste, v −11…11).
    //  · Islas: quioscos de 2,6 m con techo de color, mostrador, letrero por los dos lados y a veces vendedor. Van corridas al costado de la línea central de cada pasillo y de cada ala (el eje queda libre).
    //  nxLocal (fragmento 11, de Sebas) no se modificó: nxPonLocal lo llama, anota el local en ANEXO.locales y le suma un panel de luz en el techo (emisivo, sin costo de luz real).
    // ============================================================
    function nxPonLocal(T, o) {
      const A = ANEXO, dir = o.dir, W = o.W, D = o.D, H = o.H || 5.4, alongZ = dir[1] !== 0;
      nxLocal(T, o);
      const p = [o.x + dir[0] * D * 0.5, o.z + dir[1] * D * 0.5];                                                  // panel de luz del techo (emisivo)
      const lm = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? W - 1.4 : 0.9, 0.05, alongZ ? 0.9 : W - 1.4), T.basic(0xfff1c8, { fog: false })); T.put(lm, p[0], H - 0.12, p[1]);
      const x0 = alongZ ? o.x - W / 2 : Math.min(o.x, o.x + dir[0] * D), x1 = alongZ ? o.x + W / 2 : Math.max(o.x, o.x + dir[0] * D), z0 = alongZ ? Math.min(o.z, o.z + dir[1] * D) : o.z - W / 2, z1 = alongZ ? Math.max(o.z, o.z + dir[1] * D) : o.z + W / 2;
      const du = o.doorU || 0, l = [dir[1], -dir[0]], door = [o.x + l[0] * du, o.z + l[1] * du];
      A.locales.push({ name: o.name, kind: o.kind, W, D, ancla: !!o.ancla, rect: [x0, x1, z0, z1], front: [door[0] - dir[0] * 2.6, door[1] - dir[1] * 2.6], inside: [door[0] + dir[0] * 0.9, door[1] + dir[1] * 0.9] });
    }

    // isla / quiosco: mostrador sólido, techo de color sobre 4 postes y letrero por los dos lados (ry = giro del quiosco)
    function nxIsla(T, x, z, ry, name, col, css, vendedor) {
      const c = Math.cos(ry), s = Math.sin(ry), R = (u, v) => [x + c * u + s * v, z - s * u + c * v];
      T.box(2.6, 1.0, 1.1, 0x5a3a1f, x, 0.5, z, { ry, solid: true }); T.box(2.8, 0.08, 1.3, 0xe8dcc8, x, 1.04, z, { ry });
      T.box(3.0, 0.14, 2.0, col, x, 3.0, z, { ry });
      [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]].forEach((q) => { const p = R(q[0], q[1]); T.box(0.1, 3.0, 0.1, 0x3a3a40, p[0], 1.5, p[1]); });
      [1, -1].forEach((q) => { const p = R(0, q * 1.05); T.sign(name, 2.6, 0.5, css, p[0], 3.45, p[1], q > 0 ? ry : ry + Math.PI); });
      const p2 = R(0, 0.95); T.box(0.9, 0.3, 0.4, 0x14161a, p2[0], 1.2, p2[1], { ry });
      if (vendedor) { const p = R(0, 1.05); T.npc({ name: 'Vendedor', label: 'VENDEDOR', yaw: Math.atan2(-s, -c), lines: [['Todavía tengo existencias, llevá lo que quieras.', 'Nadie viene a pagar, pero yo sigo abriendo.'], ['Antes esto era un hormiguero.', 'Ahora hasta el eco me hace compañía.']][(A_N.isla++) % 2] }, p[0], p[1]); }
      T.count('islas');
    }
    const A_N = { isla: 0 };

    function nxLocales(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, i = A.circuito.i, SH = 25.5, D = 6;
      A.locales = []; A_N.isla = 0; let n = 0;
      // ---- frentes interiores: [ancho, rubro, nombre, color del letrero] ----
      const lado = (dir, x0, z0, fila, alongX) => {
        let u = -SH; fila.forEach((f) => { const W = f[0], uc = u + W / 2, p = alongX ? [x0 + uc, z0] : [x0, z0 + uc]; nxPonLocal(T, { x: p[0], z: p[1], dir, W, D, kind: f[1], name: f[2], col: f[3], i: n++ }); u += W; });
      };
      lado([0, -1], cx, cz + i, [[10, 'books', 'LIBRERÍA PÁGINAS', '#6a3a1a'], [5, 'jewel', 'JOYERÍA ORO', '#3a2a4a'], [8, 'optics', 'ÓPTICA VISIÓN', '#1f4f7a'], [5, 'ice', 'HELADOS POLO', '#d94a8a'], [8, 'shoes', 'ZAPATOS RUTA', '#6a3a1a'], [5, 'toys', 'JUGUETES SOL', '#2f6fd6'], [10, 'pharm', 'DROGUERÍA VIDA', '#1f6f3a']], true);       // norte
      lado([0, 1], cx, cz - i, [[8, 'cafe', 'CAFÉ ANDES', '#5a3a1f'], [6, 'cloth', 'MODA JOVEN', '#3a3a48'], [5, 'tech', 'CELULARES YA', '#14161a'], [10, 'sport', 'SPORT 90', '#1f2a44'], [5, 'jewel', 'RELOJES', '#3a2a4a'], [8, 'shop', 'REGALOS', '#6a5a4a'], [9, 'books', 'PAPELERÍA', '#4a3a2a']], true);                          // sur
      lado([1, 0], cx - i, cz, [[6, 'toys', 'JUEGOS', '#d9482b'], [10, 'cloth', 'BOUTIQUE LUNA', '#3a3a48'], [5, 'optics', 'LENTES', '#1f4f7a'], [8, 'cafe', 'PANADERÍA', '#5a3a1f'], [5, 'ice', 'FRUTAS Y JUGOS', '#d94a8a'], [8, 'tech', 'COMPUTADORES', '#14161a'], [9, 'shoes', 'CALZADO', '#6a3a1a']], false);                                      // oeste
      // ---- 3 anclas (hacia afuera del anillo) ----
      const e = A.circuito.e;
      nxPonLocal(T, { x: cx - 12, z: cz + e, dir: [0, 1], W: 22, D: 16, H: 7, kind: 'cloth', name: 'ALMACENES PLAZA', col: '#7a1f1f', i: n++, ancla: true, npc: false });
      nxPonLocal(T, { x: cx - 12, z: cz - e, dir: [0, -1], W: 22, D: 16, H: 7, kind: 'tech', name: 'ELECTRO AMÉRICAS', col: '#14161a', i: n++, ancla: true, npc: false });
      nxPonLocal(T, { x: cx - e, z: cz, dir: [-1, 0], W: 22, D: 16, H: 7, kind: 'sport', name: 'DEPORTES AMÉRICAS', col: '#1f2a44', i: n++, ancla: true, npc: false });
      // ---- islas: corridas del eje (el eje del pasillo queda libre) ----
      const Q = A.Q, isl0 = A.stats.islas || 0;
      [[10, 'FLORES', 0xd94a8a, '#8a2a5a', true], [24, 'CELULARES', 0x2f6fd6, '#14161a', false]].forEach((q) => nxIsla(T, cx + q[0], cz + Q + 2.0, 0, q[1], q[2], q[3], q[4]));
      [[-12, 'HELADOS', 0x7dd6e0, '#d94a8a', true], [12, 'GAFAS', 0xf2c230, '#1f4f7a', false]].forEach((q) => nxIsla(T, cx + q[0], cz - Q - 2.0, 0, q[1], q[2], q[3], q[4]));
      [[-16, 'JUGOS', 0x7dff6a, '#1f6f3a', true], [16, 'RELOJES', 0xb9805a, '#3a2a4a', false]].forEach((q) => nxIsla(T, cx - Q - 2.0, cz + q[0], Math.PI / 2, q[1], q[2], q[3], q[4]));
      [[45, 'INFORMACIÓN', 0x3a8fd6, '#1f4f7a'], [135, 'RECARGAS', 0xe08a1e, '#14161a'], [225, 'PASTELERÍA', 0xf4a0b0, '#6a3a1a'], [315, 'CAFÉ EXPRESO', 0x8a5a3a, '#5a3a1f']].forEach((q, k) => {
        const a = A.rad(q[0]), ax = [Math.cos(a), Math.sin(a)], nn = [-ax[1], ax[0]], p = [cx + ax[0] * 44 + nn[0] * 3.0, cz + ax[1] * 44 + nn[1] * 3.0];     // 44 m del centro, 3 m al costado del eje
        nxIsla(T, p[0], p[1], -a, q[1], q[2], q[3], k % 2 === 0);
      });
      A.stats.anclas = 3; A.cantIslas = (A.stats.islas || 0) - isl0;       // v180: las islas de las galerías del atrio también suman a stats.islas; esta cuenta es solo la del anexo
    }
