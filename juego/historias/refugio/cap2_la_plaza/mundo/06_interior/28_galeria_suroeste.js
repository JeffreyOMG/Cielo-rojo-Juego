// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 28) ═══ contiene: nxGaleriaSuroeste (v191 · Galería Suroeste: sala de solo planta baja de 100 × 44 m bajo el puente de la terraza, al sur del salón «Entrada Oeste»: 3 jardineras largas, 10 locales, entrada desde el salón, desde la pasarela del anexo y desde el parqueadero) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v191 · GALERÍA SUROESTE (plano del cliente: «nueva · solo planta baja»). x −204 … −104, z −62 … −22,8 (el fondo de los locales del atrio llega a z −22,6) (+ vestíbulo x −204 … −170, z −22,8 … −12 pegado al vidrio sur del salón).
    //  · Entradas: abertura de 14 m del salón (x −197 … −183) · vano de 8 m de la pasarela del anexo (pared oeste, z −49,3 … −41,3) · puerta de 12 m al parqueadero (pared sur, x −156 … −144).
    //  · Locales: fila norte contra la fachada del atrio (MODA CASUAL, DEPORTES, FARMACIA, BELLEZA, ACCESORIOS) y fila sur (ZAPATERÍA, TIENDA INFANTIL, HOGAR | LIBRERÍA, ÓPTICA). 3 jardineras de 60 m al centro.
    //  · Techo plano a 5 m: el puente de la terraza (y = 13,8) lo cruza por encima.
    // ============================================================
    function nxGaleriaSuroeste(T) {
      const S = ANEXO.GSO, x0 = S.x0, x1 = S.x1, z0 = S.z0, z1 = -22.8, zf = -12, XW = MALL.XW, H = 5.0, wallCol = 0xdcd2bc, STONE = 0x8a7a68, GREEN = 0x2f7a3e;
      // ---- piso (baldosa) y techo ----
      sotanoTilePlane(x0, x1, z0, z1); mallTilePlane((x0 + XW) / 2, 0.02, (z1 + zf) / 2, XW - x0, zf - z1);
      T.box(x1 - x0 + 0.8, 0.4, z1 - z0 + 0.4, 0xeee8da, (x0 + x1) / 2, H + 0.2, (z0 + z1) / 2); T.box(XW - x0 + 0.8, 0.4, zf - z1 + 0.4, 0xeee8da, (x0 + XW) / 2, H + 0.2, (z1 + zf) / 2);
      T.box(x1 - x0 + 1.2, 0.3, 0.5, 0x6a6258, (x0 + x1) / 2, H + 0.55, z0); T.box(0.5, 0.3, z1 - z0 + 0.4, 0x6a6258, x1, H + 0.55, (z0 + z1) / 2); T.box(0.5, 0.3, z1 - zf + 6.4, 0x6a6258, x0, H + 0.55, (z0 + zf) / 2);
      // ---- paredes con sus vanos ----
      T.wall(x0, zf, x0, -41.3, H, 0.4, wallCol, { y0: 0 }); T.wall(x0, -49.3, x0, z0, H, 0.4, wallCol, { y0: 0 });                 // oeste · vano de la pasarela (z −49,3 … −41,3)
      T.wall(x0, z0, -156, z0, H, 0.4, wallCol, { y0: 0 }); T.wall(-144, z0, x1, z0, H, 0.4, wallCol, { y0: 0 });                   // sur · puerta de 12 m al parqueadero
      T.wall(x1, z0, x1, z1, H, 0.4, wallCol, { y0: 0 });                                                               // este
      T.wall(-170, z1 - 0.15, x1, z1 - 0.15, H, 0.3, wallCol, { y0: 0 });                                       // norte: cierra contra el fondo de los locales del atrio (z −22,6)
      T.box(12.8, 0.7, 0.6, 0xb08a3c, -150, H - 0.35, z0);                                                    // dintel de la puerta sur
      T.sign('ENTRADA PRINCIPAL ▸ GALERÍA SUROESTE', 12, 1.0, '#12304a', -150, 4.0, z0 - 0.35, Math.PI);
      T.sign('◂ PARQUEADERO · PUENTE A LA TERRAZA', 10, 0.8, '#14161a', -150, 3.0, z0 + 0.35, 0);
      // ---- 3 jardineras largas al centro (z −33, −41, −49) con seto y flores ----
      [-33, -41, -49].forEach((z, k) => { const a = -185, b = -125, xm = (a + b) / 2; T.box(b - a, 0.7, 2.2, STONE, xm, 0.35, z, { solid: true, y0: 0, y1: H }); T.box(b - a - 0.6, 0.55, 1.7, GREEN, xm, 0.95, z);
        for (let x = a + 3; x < b; x += 6) T.box(0.5, 0.45, 0.5, (x + k) % 12 ? 0xe0553a : 0xf2c230, x, 1.4, z); });
      // ---- locales: color de fachada + vitrina + letrero ----
      const loc = (nom, col, xa, xb, zw, ry, txt) => { const w = xb - xa, xm = (xa + xb) / 2, f = ry === 0 ? 1 : -1;   // f: hacia dónde mira el local (+1 al norte, −1 al sur); zw: la pared donde se apoya
        T.box(w - 0.4, 3.4, 1.0, col, xm, 1.7, zw + f * 0.5, { solid: true, y0: 0, y1: H }); T.box(w - 1.4, 1.5, 0.1, 0xcfe8f2, xm, 1.7, zw + f * 1.03);
        T.sign(nom, Math.min(w - 0.8, 11), 1.1, txt || '#14161a', xm, 3.9, zw + f * 1.1, ry); };
      const N = [['MODA CASUAL', 0xe8c14a], ['DEPORTES', 0xb99be0], ['FARMACIA', 0xe8c14a], ['BELLEZA', 0xe58fc0], ['ACCESORIOS', 0xe8c14a]];
      N.forEach(([n, c], i) => loc(n, c, -170 + i * 13.2, -170 + (i + 1) * 13.2, z1, Math.PI));
      const Sd = [['ZAPATERÍA', 0xe8c14a, -203, -187], ['TIENDA INFANTIL', 0xe58fc0, -187, -171], ['HOGAR', 0xe8c14a, -171, -157], ['LIBRERÍA', 0xe8a060, -143, -125], ['ÓPTICA', 0xe58fc0, -125, -105]];
      Sd.forEach(([n, c, a, b]) => loc(n, c, a, b, z0, 0));
      // ---- luminarias emisivas, bancas, materas, directorio, gente ----
      { const lm = T.basic(0xfff1c8, { fog: false }); for (let x = -196; x < x1 - 4; x += 14) [-26, -39, -52].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 2.4), lm); T.put(p, x, H - 0.05, z); }); }
      [-175, -158, -142, -128].forEach((x) => { nxMueble(T, 'banca', x, -36.8, Math.PI); nxMueble(T, 'banca', x, -44.8, 0); });
      [[-195, -26], [-112, -26], [-195, -56], [-112, -56]].forEach(([x, z]) => nxMueble(T, 'matera', x, z, 0, { r: 0.8, h: 2.8 }));
      nxMueble(T, 'directorio', -176, -20.5, Math.PI); nxMueble(T, 'directorio', -202.4, -45.3 + 7, Math.PI / 2);
      T.sign('GALERÍA SUROESTE · SOLO PLANTA BAJA', 12, 1.0, '#6a3fa0', (DX0c() + DX1c()) / 2, 4.2, zf - 0.4, 0);
      T.npc({ name: 'Vendedora de zapatos', label: 'VENDEDORA', yaw: Math.PI, lines: [['Estrenamos galería: zapatería, hogar, librería y óptica, todo bajo la terraza.', 'Y por el puente de arriba se pasa al parqueadero.']] }, -195, -57);
      T.npc({ name: 'Lector de la librería', label: 'CLIENTE', yaw: 0, lines: [['Aquí huele a libro nuevo y no hay que cruzar la calle.']] }, -134, -57.5);
      T.npc({ name: 'Mamá con coche', label: 'CLIENTE', yaw: Math.PI / 2, lines: [['Con la tienda infantil aquí al lado, ya no me pierdo por el atrio.']] }, -168, -30);
      T.count('galeria_suroeste');
      function DX0c() { return -197; } function DX1c() { return -183; }
    }
