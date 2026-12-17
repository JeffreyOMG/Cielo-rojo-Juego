// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 22) ═══ contiene: galeriaFlat, galeriaIsla, galeriaAncla (interior del ancla: ropa, hipermercado, gimnasio, plaza de comidas), galeriaExtras (fuente, quioscos, banderines, medallones, gente), galeriaPasarelas (v179 · pasarelas cubiertas que unen las rotondas entre sí) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v179 · MÁS ROTONDAS, UNIDAS ENTRE SÍ. Parte 21 define 5 anillos (GALERIAS.def): NORTE y SUR (v178), NORESTE (sale del atrio) y NOROESTE / SURESTE (sin salida al atrio: se entra por una pasarela).
    //  Cada anillo lleva ahora fuente central, quioscos, banderines, medallones de piso, gente y un ancla con rubro propio. Las pasarelas son corredores cubiertos de 8 m de ancho
    //  entre el lado este de un anillo y el lado oeste del vecino (NOROESTE ⇄ NORTE ⇄ NORESTE y SUR ⇄ SURESTE).
    // ============================================================
    // polígono plano (x, z en coordenadas del mall) a la altura y; una sola malla
    function galeriaFlat(T, pts, y, col) {
      const poly = pts.map((p) => new THREE.Vector2(p[0], -p[1]));
      const m = new THREE.MeshToonMaterial({ color: col, gradientMap: Toon.grad, side: THREE.DoubleSide });
      const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly)).rotateX(-Math.PI / 2), m); q.position.set(T.MX, y, T.MZ); scene.add(q); return q;
    }
    const galeriaHex = (css) => parseInt(css.slice(1), 16);
    // quiosco de venta (isla): mostrador, toldo sobre 4 postes, letrero y mercadería. ry = 0 → largo a lo largo de x; π/2 → a lo largo de z
    function galeriaIsla(T, x, z, ry, name, css, k) {
      const c = Math.cos(ry), s = Math.sin(ry), rot = (u, v) => [x + c * u + s * v, z - s * u + c * v], col = galeriaHex(css), P6 = [0xe0b020, 0xc2342d, 0x1f8f4e, 0xf4f0e6, 0x2f6fd6, 0x7a3aa8];
      T.box(2.8, 1.0, 1.0, 0x6a4a2a, x, 0.5, z, { ry, solid: true }); T.box(3.0, 0.06, 1.2, 0xe8dcc8, x, 1.03, z, { ry });
      [[-1.4, -0.55], [1.4, -0.55], [-1.4, 0.55], [1.4, 0.55]].forEach(([u, v]) => { const p = rot(u, v); T.box(0.08, 2.3, 0.08, 0x2a2e33, p[0], 1.15 + 0.1, p[1], { ry }); });
      T.box(3.2, 0.1, 1.7, col, x, 2.5, z, { ry }); T.box(3.2, 0.14, 0.12, 0xf4f0e6, ...(() => { const p = rot(0, 0.82); return [p[0], 2.42, p[1]]; })(), { ry });
      for (let q = 0; q < 6; q++) { const p = rot(-1.15 + q * 0.46, 0); T.box(0.34, 0.2 + (q % 3) * 0.1, 0.4, P6[(q + (k || 0)) % 6], p[0], 1.16 + (q % 3) * 0.05, p[1], { ry }); }
      const p2 = rot(0, 0.9); T.sign(name, 2.8, 0.5, css, p2[0], 2.12, p2[1], ry); const p3 = rot(0, -0.9); T.sign(name, 2.8, 0.5, css, p3[0], 2.12, p3[1], ry);
      T.count('islas');
    }
    function galeriaMesa(T, x, z, k) {
      const top = Toon.make(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 14), k % 2 ? 0xe8dcc8 : 0xcfa66a, 0); top.position.set(T.MX + x, 0.78, T.MZ + z); scene.add(top);
      const ped = Toon.make(new THREE.CylinderGeometry(0.07, 0.16, 0.76, 8), 0x3a3a40, 0); ped.position.set(T.MX + x, 0.38, T.MZ + z); scene.add(ped);
      T.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 0.9);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((q, j) => { const col = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][(k + j) % 4]; T.box(0.42, 0.06, 0.42, col, x + q[0] * 0.95, 0.46, z + q[1] * 0.95); T.box(q[0] ? 0.05 : 0.42, 0.42, q[0] ? 0.42 : 0.05, col, x + q[0] * 1.15, 0.7, z + q[1] * 1.15); });
    }
    // interior de la tienda ANCLA (D = 24 m de fondo; el pasillo central de x = cx queda libre para entrar hasta el fondo)
    function galeriaAncla(T, r, ri, ak, cx, cu, W, D, up) {   // v187: up = piso de arriba (sin dependientes)
      const s = r.s, Zs = (u) => s * u, C6 = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0xf4f0e6, 0x7a3aa8], FOOD = [0xe0b020, 0xc2342d, 0x1f8f4e, 0xf4f0e6, 0x2f6fd6];
      const FX = [-0.34, -0.16, 0.16, 0.34].map((f) => f * W), yaw = s > 0 ? 0 : Math.PI;
      if (ak === 'cloth' || ak === 'market') {
        const pal = ak === 'market' ? FOOD : C6;
        for (let row = 0; row < 3; row++) for (let q = 0; q < 4; q++) {
          const x = cx - W / 2 + 3 + q * ((W - 6) / 3), u = cu - 10 - row * 4.2;
          T.box(0.5, 1.8, 3.0, 0x9ba1a9, x, 0.9, Zs(u), { solid: true });
          for (let t = 0; t < 5; t++) T.box(0.34, 0.9, 0.5, pal[(q + t + row) % pal.length], x, 1.0, Zs(u - 1.2 + t * 0.6));
        }
      }
      if (ak === 'cloth') {
        for (let q = 0; q < 3; q++) nxManiqui(T, cx - 5 + q * 5, Zs(cu - 6.5), C6[(q + ri) % 6], 1.4);
        (!up) && T.npc({ name: 'Dependiente del ancla', label: 'DEPENDIENTE', yaw: s > 0 ? 0 : Math.PI, lines: [['Esta es la tienda grande de la galería.', 'Hay de todo… menos clientes.']] }, cx + 2, Zs(cu - 3.5));
      } else if (ak === 'market') {
        FX.forEach((x, q) => { T.box(1.6, 0.95, 0.7, 0x6a5a4a, cx + x, 0.475, Zs(cu - 3.6), { solid: true }); T.box(0.45, 0.3, 0.4, 0x14161a, cx + x + 0.3, 1.1, Zs(cu - 3.6)); T.box(0.3, 0.26, 0.05, 0x2fd070, cx + x + 0.3, 1.43, Zs(cu - 3.75)); });
        T.sign('CAJAS 1 · 4', 3.6, 0.6, r.anchor.css, cx, 3.7, Zs(cu - 3.6), 0);
        for (let q = 0; q < 5; q++) { const x = cx + (q % 2 ? 1 : -1) * (W / 2 - 1.2), u = cu - 1.6 - q * 0.9; T.box(0.6, 0.12, 0.9, 0xb8bcc4, x, 0.6, Zs(u)); T.box(0.6, 0.5, 0.06, 0x8a8f96, x, 0.85, Zs(u + 0.42)); T.box(0.05, 0.05, 0.9, 0x2a2e33, x + 0.3, 1.1, Zs(u)); }
        T.sign('FRUTAS · VERDURAS · LÁCTEOS', 6.0, 0.7, '#1f7a3a', cx - W / 4, 3.7, Zs(cu - 10), 0); T.sign('ABARROTES · ASEO', 6.0, 0.7, '#9a1f2f', cx + W / 4, 3.7, Zs(cu - 14.2), 0);
        (!up) && T.npc({ name: 'Cajera', label: 'CAJERA', yaw: yaw, shirt: 0x1f7a3a, lines: [['Las cajas siguen abiertas por costumbre.', 'Llevá lo que necesites: ya nadie cobra.']] }, cx + FX[2], Zs(cu - 5.0));
      } else if (ak === 'gym') {
        T.box(W - 3, 0.03, 4.0, 0x2f3a56, cx, 0.04, Zs(cu - 9.5)); T.box(W - 3, 0.03, 4.0, 0x7a2a2a, cx, 0.04, Zs(cu - 15.5));
        for (let row = 0; row < 3; row++) FX.forEach((x, q) => {
          const u = cu - 8 - row * 3.6 + (row === 2 ? -1.5 : 0);
          if (row < 2) { T.box(0.8, 1.1, 1.8, 0x2a2e33, cx + x, 0.55, Zs(u), { solid: true }); T.box(0.62, 0.42, 0.06, [0x3ad6ff, 0x7dff6a][(q + row) % 2], cx + x, 1.42, Zs(u + (s > 0 ? 0.75 : -0.75))); T.box(0.9, 0.06, 0.6, 0x14161a, cx + x, 0.12, Zs(u - 0.2)); }
          else { T.box(0.5, 0.45, 1.5, 0x1a1a1a, cx + x, 0.38, Zs(u), { solid: true }); T.box(1.9, 0.07, 0.07, 0xb8bcc4, cx + x, 1.25, Zs(u - 0.4)); [-0.85, 0.85].forEach((o) => T.box(0.1, 0.45, 0.45, 0x3a3a40, cx + x + o, 1.25, Zs(u - 0.4))); T.box(0.1, 1.2, 0.1, 0x2a2e33, cx + x - 0.4, 0.6, Zs(u - 0.4)); T.box(0.1, 1.2, 0.1, 0x2a2e33, cx + x + 0.4, 0.6, Zs(u - 0.4)); }
        });
        T.box(W - 2, 2.4, 0.06, 0xbfe6f2, cx, 1.5, Zs(cu - D + 0.25));
        T.sign('PESAS · CARDIO · FUNCIONAL', 6.0, 0.7, '#1f2a44', cx, 4.0, Zs(cu - 6), 0);
        (!up) && T.npc({ name: 'Entrenador', label: 'ENTRENADOR', yaw: yaw, shirt: 0xc2342d, lines: [['Mientras haya luz, yo entreno.', 'Si te sobra tiempo, tomá una colchoneta.']] }, cx + 2, Zs(cu - 5.5));
      } else if (ak === 'food') {
        for (let row = 0; row < 3; row++) FX.forEach((x, q) => galeriaMesa(T, cx + x, Zs(cu - 8 - row * 4.5), q + row));
        [-1, 1].forEach((q, w) => {
          const x = cx + q * W * 0.3, u = cu - D + 2.2;
          T.box(4.6, 1.0, 0.8, 0x6a4a2a, x, 0.5, Zs(u), { solid: true }); T.box(4.8, 0.06, 1.0, 0xe8dcc8, x, 1.03, Zs(u)); T.box(3.6, 0.5, 1.4, 0x9ba1a9, x, 2.7, Zs(u - 0.9)); T.box(1.6, 0.9, 0.7, 0xb9bec4, x - 1.2, 0.45, Zs(u - 1.3), { solid: true });
          T.sign(['PARRILLA · AREPAS', 'SOPAS · ARROCES'][w], 4.4, 0.8, ['#c2342d', '#e08a1e'][w], x, 3.7, Zs(u + 0.3), 0);
          (!up) && T.npc({ name: 'Cocinero', label: 'COCINERO', yaw: yaw, shirt: 0xf4f6f8, lines: [['Hoy no hay fila, pero la plancha sigue caliente.', 'Pedí lo que quieras: igual me sobra todo.'], ['Cocino por costumbre.', 'Si el olor te dio hambre, el puesto funciona.']][w] }, x, Zs(u - 1.3));
        });
        T.sign('PLAZA DE COMIDAS', 7.0, 0.8, r.anchor.css, cx, 4.0, Zs(cu - 6), 0);
      }
    }
    // fuente central, quioscos, banderines, medallones de piso y gente de cada rotonda
    function galeriaExtras(T, r, ri, c) {
      const { P, I, Zs, Hn, xa, xb, zt, U2 } = c, s = r.s, B = 12, css = r.css, col = galeriaHex(css), uS = (U2 + zt - 12) / 2, xm = (xa + xb) / 2;
      const links = r.links || [], hasLink = (side) => links.some((l) => l.side === side);
      // medallón de piso y fuente en el centro del tramo de arriba
      const disc = (x, z, rad, cc, h) => { const d = Toon.make(new THREE.CylinderGeometry(rad, rad, h || 0.03, 28), cc, 0); d.position.set(T.MX + x, 0.05 + (h || 0.03) / 2, T.MZ + z); scene.add(d); return d; };
      disc(xm, Zs(zt), 3.4, 0xe8dcc8); disc(xm, Zs(zt), 2.7, col); disc(xm, Zs(zt), 2.2, 0xe8dcc8);
      { const bs = disc(xm, Zs(zt), 1.35, 0xcfd4da, 0.55); bs.position.y = 0.3; const wt = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.04, 20), T.basic(0x6fc8ec, { fog: false })); T.put(wt, xm, 0.56, Zs(zt));
        const sp = Toon.make(new THREE.CylinderGeometry(0.1, 0.18, 1.5, 8), 0xb8bcc4, 0); sp.position.set(T.MX + xm, 1.2, T.MZ + Zs(zt)); scene.add(sp);
        const tp = Toon.make(new THREE.SphereGeometry(0.34, 8, 6), 0x6fc8ec, 0); tp.position.set(T.MX + xm, 2.0, T.MZ + Zs(zt)); scene.add(tp);
        T.solid(xm - 1.45, xm + 1.45, Zs(zt) - 1.45, Zs(zt) + 1.45, 0, 1.0); }
      // medallones en las esquinas de arriba
      [P[4], P[5]].forEach((p, q) => { const dx = q ? 1.2 : -1.2, du = -1.6; disc(p[0] + dx * 0 + (q ? -2.2 : 2.2), Zs(p[1] - 1.0), 1.7, 0xe8dcc8); disc(p[0] + (q ? -2.2 : 2.2), Zs(p[1] - 1.0), 1.35, col); });
      // quioscos al centro de los tramos laterales (si no hay pasarela ahí)
      const kioscos = [['CAFÉ DE ALTURA', '#4a2f18'], ['JUGOS NATURALES', '#e08a1e'], ['RECARGAS · SIM', '#1f5f9a'], ['FLORES DEL VALLE', '#d94a8a'], ['ARTESANÍAS', '#6a3a2a'], ['DULCES Y BEBIDAS', '#c2342d']];
      [['W', xa - B], ['E', xb + B]].forEach(([side, x], q) => { if (hasLink(side)) return; const k = kioscos[(ri * 2 + q) % kioscos.length]; galeriaIsla(T, x, Zs(uS), Math.PI / 2, k[0], k[1], ri + q); });
      // banderines colgados a lo largo de los tramos rectos
      for (const i of [2, 4, 6]) {
        const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.floor(len / 5)), ang = Math.atan2(Zs(b[1]) - Zs(a[1]), b[0] - a[0]), cc = [col, 0xf4f0e6, 0xe0b020, 0x2f6fd6];
        for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, u = a[1] + (b[1] - a[1]) * t; T.box(0.05, 1.5, 0.8, cc[j % 4], x, Hn - 1.0, Zs(u), { ry: -ang + Math.PI / 2 }); }
      }
      // gente: 3 por rotonda
      const sk = (ri % 2) * 0.5, yaw = s > 0 ? Math.PI : 0;
      [{ n: 'Vecina', l: [['Aquí se respira mejor que en los pisos de arriba.', 'La fuente suena y casi parece normal.']], x: xm + 3.2, u: zt - 2.2 }, { n: 'Joven con mochila', l: [['Me quedo en la galería: hay luz y nadie grita.', 'Si buscás algo, mirá los locales del fondo.']], x: xa - B + 1.6, u: uS + 5 }, { n: 'Señor de la banca', l: [['Llevo horas aquí sentado. Las sombras no entran a la luz.', 'Nunca te alejes de las lámparas.']], x: xb + B - 1.6, u: uS - 5 }].forEach((g, q) => {
        T.npc({ name: g.n, label: g.n.toUpperCase(), yaw: yaw + sk, lines: g.l }, g.x, Zs(g.u));
      });
    }
    // pasarelas cubiertas: del lado este de un anillo al lado oeste del vecino (8 m de ancho, cielo raso a la misma altura)
    function galeriaPasarelas(T, lvl) {
      lvl = lvl || 0; const up = lvl > 0;   // v184: lvl 1 a 3 = la misma pasarela en los pisos de arriba (sin luces, café, gente ni registro de datos)
      const G = GALERIAS, Hn = G.HC, HW = G.HW, wallCol = 0xdcd2bc;
      G.data.anillos.forEach((A) => (A.links || []).forEach((l) => {
        if (l.side !== 'E') return;
        const Bn = G.data.anillos.find((q) => q.def === l.to), lb = Bn && Bn.links.find((q) => q.side === 'W' && q.to === A.def);
        if (!lb) return;
        const x0 = l.x, x1 = lb.x, zc = l.z, len = x1 - x0, xm = (x0 + x1) / 2, s = A.s, nm = 'PASARELA ' + A.def.replace('GALERÍA ', '') + ' ⇄ ' + Bn.def.replace('GALERÍA ', '');
        const quad = [[x0, zc - HW], [x1, zc - HW], [x1, zc + HW], [x0, zc + HW]];
        galeriaTilePoly(quad.map((p) => new THREE.Vector2(p[0], -p[1])), 0.034); galeriaFlat(T, quad, Hn, 0xeee8da); if (lvl === 3) galeriaFlat(T, quad, Hn + 0.25, 0x6a6258);   // v184: piso = porcelanato del atrio
        T.wall(x0, zc - HW, x1, zc - HW, Hn, 0.3, wallCol); T.wall(x0, zc + HW, x1, zc + HW, Hn, 0.3, wallCol);
        T.box(len, 0.02, 0.5, galeriaHex(A.css), (x0 + xm) / 2, 0.05, zc); T.box(len, 0.02, 0.5, galeriaHex(Bn.css), (xm + x1) / 2, 0.05, zc);   // la franja cambia de color a mitad de camino
        const lamp = new THREE.BoxGeometry(1.6, 0.08, 0.9), nL = Math.max(2, Math.floor(len / 5));
        for (let j = 0; j < nL; j++) { const m = new THREE.Mesh(lamp, T.basic(0xfff1c8)); T.put(m, x0 + len * (j + 0.5) / nL, Hn - 0.06, zc); }
        if (!up) { const li = new THREE.PointLight(0xffe6bd, 0.8, 22, 2); li.position.set(T.MX + xm, Hn - 1.2, T.MZ + zc); scene.add(li); }
        // letreros colgantes en las dos bocas (cada uno anuncia a dónde se va)
        T.sign('▶ ' + Bn.def, 5.4, 0.8, Bn.css, x0 + 1.4, 3.5, zc, Math.PI / 2); T.sign('◀ ' + A.def, 5.4, 0.8, A.css, x1 - 1.4, 3.5, zc, Math.PI / 2);
        T.sign(up ? nm + ' · NIVEL ' + (lvl + 1) : nm, Math.min(len - 2, 9), 0.7, '#14161a', xm, 3.9, zc - 2.6, 0);
        // bancas y materas alternadas contra las paredes, directorio, quiosco al medio (si es larga) y gente
        const nP = Math.max(1, Math.floor((len - 6) / 6));
        for (let j = 0; j < nP; j++) {
          const x = x0 + 3 + (len - 6) * (nP === 1 ? 0.5 : j / (nP - 1)), sd = j % 2 ? 1 : -1;
          if (len >= 20 && Math.abs(x - xm) < 2.4) continue;
          j % 3 === 1 ? nxMueble(T, 'matera', x, zc + sd * 3.3, 0, { r: 0.7, h: 2.6 }) : nxMueble(T, 'banca', x, zc + sd * 3.35, sd > 0 ? Math.PI : 0);
        }
        nxMueble(T, 'directorio', xm + 2.2, zc + HW - 0.5, Math.PI);
        nxMueble(T, 'basurero', x0 + 1.2, zc - HW + 0.6, 0); nxMueble(T, 'basurero', x1 - 1.2, zc + HW - 0.6, 0);
        if (len >= 20 && !up) galeriaIsla(T, xm, zc, 0, 'CAFÉ DE LA PASARELA', '#4a2f18', 3);
        if (!up) T.npc({ name: 'Viajero de la pasarela', label: 'VECINO', yaw: Math.PI / 2, lines: [['Las rotondas se comunican por aquí: no hace falta volver al atrio.', 'Norte, sur… todo queda a unos pasos.']] }, xm - 3, zc + 2.4 * (s > 0 ? 1 : -1));
        if (!up) G.data.puentes.push({ a: A.def, b: Bn.def, s, x0, x1, z: zc, hw: HW, eje: [[x0, zc], [x1, zc]], largo: len });
      }));
    }
