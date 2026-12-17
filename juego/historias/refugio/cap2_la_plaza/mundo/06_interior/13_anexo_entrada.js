// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 13) ═══ contiene: nxEntrada (v191 · salón «ENTRADA OESTE» de 24 m que une la rotonda «Plaza de las Américas» con el atrio / Plaza de las Flores: piso único, columnas, vidrio, techo bajo la terraza, mobiliario y gente; reemplaza a la fachada, el corredor abovedado y la plaza exterior de v172) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v191 · ENTRADA OESTE. Plano del cliente: la rotonda desemboca en un salón rectangular de 24 m de ancho (z ±12) que llega al portal del muro oeste del atrio (Plaza de las Flores).
    //  Antes: rotonda → corredor abovedado → fachada → plaza exterior → avenida con metro → terraza/atrio (116 m de por medio).
    //  Coordenadas del mall (x, z). Salón: de la rotonda (x ≈ −245) al muro oeste del atrio (x −170), z = ±PLAZA_ZN (12). Todo bajo techo: desde x −214 lo cubre la losa de la terraza (13,2 m) y de ahí a la rotonda una losa igual.
    //  · v191b: es un PASILLO GRANDE INTERIOR (no exterior): paredes macizas a los dos lados con 11 LOCALES de 11-12 m (norte: 6; sur: 4 al oeste de la abertura y 1 al este), 12 columnas delante de los locales y calle central de 20 m con palmeras, bancas y directorios. El costado SUR tiene una abertura de 14 m (x −197 … −183) a la Galería Suroeste (28_galeria_suroeste.js).
    //  · Las alas diagonales (45° y 315°) de la rotonda salen por detrás de las paredes (sus paredes cruzan z = ±19 en x ≈ −247).
    //  El portal del atrio (z ±8, alto 7,4 m) está en 01_mall_cuatro_pisos.js (muro) y 02_mall_recorrible.js (colisión).
    // ============================================================
    function nxEntrada(T) {
      const A = ANEXO, X0 = A.PLAZA_X0, XH = A.PLAZA_XH, ZN = A.PLAZA_ZN, cx = A.cx, XW = MALL.XW, TOPH = MALL.FY[3] - 0.6, XA = cx + 29.5;   // XA: donde arranca el vidrio (dentro del muro de la rotonda)
      const STONE = 0x8a7a68, BRASS = 0xb08a3c, DARK = 0x2a2e33, SD = A.GSO, DX0 = -197, DX1 = -183;   // abertura sur a la Galería Suroeste
      // ---- piso: una sola losa de baldosa de la rotonda al atrio ----
      mallTilePlane((X0 + XW + 0.6) / 2, 0.02, 0, XW + 0.6 - X0, 2 * ZN);
      // ---- alfombra de acceso por el eje (franja dorada con dos filetes azules) ----
      { const a = cx + 33, b = XW - 0.5, xm = (a + b) / 2, L = b - a; T.box(L, 0.06, 5, 0xe0b020, xm, 0.07, 0); [-1, 1].forEach((s) => T.box(L, 0.06, 0.4, 0x1f4f7a, xm, 0.08, s * 3.2)); }
      // ---- techo: la losa de la terraza llega hasta x −214; de ahí a la rotonda se prolonga una losa igual ----
      { const xa = XA - 0.6, L = XH - xa + 0.4; T.box(L, 0.6, 2 * ZN + 0.8, STONE, (xa + XH + 0.4) / 2, TOPH + 0.3, 0); T.box(L, 0.15, 2 * ZN + 0.8, 0xd9cdb8, (xa + XH + 0.4) / 2, TOPH - 0.07, 0); }
      // ---- columnas (12) delante de los locales, paredes macizas con zócalo y cornisa, y los LOCALES de las dos bandas ----
      const xs = [-238, -226, XH, -202, -190, -178], WC = 0xdcd2bc, DEP = 1.7;
      [-1, 1].forEach((s) => { const z = s * 9.6; xs.forEach((x) => { if (s < 0 && x > DX0 - 1 && x < DX1 + 1) return; T.box(1.1, TOPH, 1.1, 0xd9c9a8, x, TOPH / 2, z, { solid: true, y0: 0, y1: TOPH }); }); });
      [-1, 1].forEach((s) => { const zz = s * ZN, segs = s < 0 ? [[XA, DX0], [DX1, XW]] : [[XA, XW]];
        segs.forEach(([a, b]) => { T.wall(a, zz, b, zz, TOPH, 0.5, WC, { y0: 0 }); T.box(b - a, 0.5, 0.7, BRASS, (a + b) / 2, TOPH - 0.25, zz - s * 0.1); T.box(b - a, 0.4, 0.6, STONE, (a + b) / 2, 0.2, zz - s * 0.1); }); });
      T.box(0.5, 0.5, 0.6, BRASS, DX0, TOPH - 0.25, -ZN); T.box(0.5, 0.5, 0.6, BRASS, DX1, TOPH - 0.25, -ZN);
      T.box(0.5, TOPH, 0.7, BRASS, DX0, TOPH / 2, -ZN, { solid: true, y0: 0, y1: TOPH }); T.box(0.5, TOPH, 0.7, BRASS, DX1, TOPH / 2, -ZN, { solid: true, y0: 0, y1: TOPH });   // jambas de la abertura a la galería
      { const loc = (nom, col, xa, xb, zw, f) => { const w = xb - xa, xm = (xa + xb) / 2;   // f: hacia dónde mira el local (+1 al norte, −1 al sur); zw: la pared donde se apoya
          T.box(w - 0.5, 3.4, DEP, col, xm, 1.7, zw + f * DEP / 2, { solid: true, y0: 0, y1: TOPH }); T.box(w - 1.6, 1.6, 0.1, 0xcfe8f2, xm, 1.75, zw + f * (DEP + 0.03));
          T.box(w - 0.5, 0.3, DEP + 0.3, BRASS, xm, 3.55, zw + f * DEP / 2); T.sign(nom, Math.min(w - 1.0, 10.5), 1.1, '#14161a', xm, 4.35, zw + f * (DEP + 0.1), f > 0 ? 0 : Math.PI); };
        // norte (z = +12, miran al sur): de x −243 a −171 en 6 locales de 12 m
        [['JUGUETERÍA ARCO IRIS', 0xb99be0], ['CAFÉ DEL SALÓN', 0xe8c14a], ['HELADOS LUNA', 0xe8c14a], ['LIBRERÍA LA ESQUINA', 0xe8a060], ['JOYERÍA ORO', 0xe8c14a], ['MODA URBANA', 0xe58fc0]].forEach(([n, c], i) => loc(n, c, -243 + i * 12, -243 + (i + 1) * 12, ZN, -1));
        // sur (z = −12, miran al norte): 4 al oeste de la abertura y 1 al este
        [['ZAPATERÍA ANDINA', 0xe8c14a], ['TECNOPLAZA', 0xb99be0], ['DROGUERÍA SALUD', 0xe58fc0], ['ÓPTICA VISTA', 0xe8a060]].forEach(([n, c], i) => loc(n, c, -243 + i * 11.5, -243 + (i + 1) * 11.5, -ZN, 1));
        loc('CELULARES YA', 0xe8c14a, DX1, XW - 0.5, -ZN, 1); }
      // ---- luminarias emisivas, palmeras, bancas, materas, directorios ----
      { const lm = T.basic(0xfff1c8, { fog: false }); for (let x = -236; x < XW - 4; x += 12) [-5, 5].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(5, 0.12, 3.2), lm); T.put(p, x + 4, TOPH - 0.06, z); }); }
      [[-234, -7], [-234, 7], [-220, -7], [-220, 7], [-206, 7], [-176, 7]].forEach(([x, z]) => nxPalma(T, x, z, 7));
      [-232, -218, -206, -194, -180].forEach((x) => nxMueble(T, 'banca', x, 6.2, Math.PI)); [-232, -218, -206, -176].forEach((x) => nxMueble(T, 'banca', x, -6.2, 0));
      [[-226, -7], [-212, 7], [-198, 7], [-188, -7]].forEach(([x, z]) => nxMueble(T, 'matera', x, z, 0, { r: 0.9, h: 3.6 }));
      [[-210, -5, 0], [-210, 5, Math.PI]].forEach(([x, z, ry]) => nxMueble(T, 'directorio', x, z, ry));
      // ---- letreros: de cara a quien viene de la rotonda (hacia +X) y a quien viene del atrio (hacia −X) ----
      T.sign('ENTRADA OESTE ▸ PLAZA DE LAS FLORES · ATRIO', 15, 1.4, '#12304a', XH - 0.3, 10.6, 0, -Math.PI / 2); T.sign('◂ ROTONDA · PLAZA DE LAS AMÉRICAS', 14, 1.3, '#a8231c', XH + 0.3, 10.6, 0, Math.PI / 2);
      T.sign('PLAZA DE LAS FLORES · ATRIO DEL REFUGIO', 13, 1.4, '#12304a', XW - 0.72, 9.0, 0, -Math.PI / 2);
      T.sign('GALERÍA SUROESTE ▸ ZAPATOS · HOGAR · LIBRERÍA', 13, 1.0, '#6a3fa0', (DX0 + DX1) / 2, 11.2, -ZN + 0.5, 0);
      T.count('salon');
      // ---- gente del salón ----
      T.npc({ name: 'Guardia del salón', label: 'GUARDIA', shirt: 0x1f2a44, yaw: -Math.PI / 2, lines: [['Esta es la Entrada Oeste: de aquí se va a la rotonda, al cine y a las comidas.', 'Y por el portal del fondo, a la Plaza de las Flores y al atrio.']] }, -224, -6.5);
      T.npc({ name: 'Guardia del portal', label: 'GUARDIA', shirt: 0x1f2a44, yaw: Math.PI / 2, lines: [['Antes había que dar la vuelta por la avenida.', 'Ahora el salón llega hasta el atrio: no hay que salir.']] }, XW - 5, 6.5);
      T.npc({ name: 'Vecina del salón', label: 'VECINA', yaw: 0, lines: [['El metro lo pasaron a la avenida de afuera, ya no pasa por el medio.', 'Se oye más lejos, y se respira mejor.']] }, -212, 3);
      T.npc({ name: 'Cliente de la galería', label: 'CLIENTE', yaw: Math.PI, lines: [['Por esa abertura se pasa a la Galería Suroeste: zapatos, hogar y libros, todo bajo la terraza.']] }, DX0 - 3, -7.5);
      T.count('entrada');
    }
