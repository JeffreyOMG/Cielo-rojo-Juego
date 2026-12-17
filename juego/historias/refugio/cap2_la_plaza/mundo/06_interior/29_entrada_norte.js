// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 29) ═══ contiene: ENTRADAS_NORTE, nxEntradaNorte (v192 · las dos ENTRADAS NORTE del plano: un túnel de 8 m por la hilera de locales del extremo norte de las rotondas NORTE y NORESTE, un vestíbulo de 20 × 14 m con fachada de vidrio, puertas selladas y marquesina) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v192 · ENTRADAS NORTE (plano del cliente: «2 entradas al norte»). Se abren en el centro del tramo norte de GALERÍA NORTE (1) y GALERÍA NORESTE (2).
    //  Cada una: túnel de 8 m (z 70 … 76, la hilera de locales se abre) → vestíbulo de 20 × 14 m (z 76 … 90, techo a 6,4 m) → fachada de vidrio al norte con puertas selladas
    //  («cerrado por seguridad», como el resto del mall: no se sale a la avenida) → acera, marquesina, bolardos y jardineras afuera.
    //  Solo planta baja (arriba la hilera de locales sigue cerrada). Se llama desde nxGaleria (21_mall_galerias.js) con el borde exterior O del anillo.
    // ============================================================
    const ENTRADAS_NORTE = [-112, -32];   // x del centro de cada entrada (el centro del tramo norte de su rotonda); la usa también el perfil de torres de 07_exterior_bogota.js
    function nxEntradaNorte(T, r, O) {
      const n = r.entN, xc = (O[4][0] + O[5][0]) / 2, uO = O[4][1], zS = uO + 6, zF = 90, zA = 98, H = 6.4, HX = 10, DX = 4, wallCol = 0xdcd2bc, BRASS = 0xb08a3c, DARK = 0x2a2e33, CONC = 0xcfc6b4, STONE = 0x8a7a68, GREEN = 0x2f7a3e;
      const css = r.css, col = parseInt(css.slice(1), 16), nombre = 'ENTRADA NORTE ' + n;
      // ---- piso (baldosa del mall) y franja de guía del color de la galería ----
      mallTilePlane(xc, 0.02, (uO + zS) / 2, 2 * DX, zS - uO); mallTilePlane(xc, 0.02, (zS + zF) / 2, 2 * HX, zF - zS);
      T.box(0.6, 0.02, zF - uO, col, xc, 0.05, (uO + zF) / 2);
      // ---- túnel por la hilera de locales: paredes a los dos lados, cielo raso, rótulo colgante hacia el pasillo ----
      [-DX, DX].forEach((q) => T.wall(xc + q, uO, xc + q, zS, 4.4, 0.3, wallCol));
      T.box(2 * DX + 0.6, 0.3, zS - uO + 0.2, 0xeee8da, xc, 4.55, (uO + zS) / 2);
      T.sign(nombre + ' ▸ SALÓN DE ENTRADA', 7.2, 0.8, css, xc, 3.9, uO + 0.25, Math.PI);
      // ---- vestíbulo: paredes laterales, pared del fondo con el vano del túnel y dintel, techo con luminarias emisivas ----
      [-HX, HX].forEach((q) => T.wall(xc + q, zS, xc + q, zF, H, 0.4, wallCol));
      [[xc - HX, xc - DX], [xc + DX, xc + HX]].forEach(([a, b]) => T.wall(a, zS + 0.15, b, zS + 0.15, H, 0.3, wallCol));
      T.box(2 * DX, H - 4.4, 0.3, wallCol, xc, (H + 4.4) / 2, zS + 0.15);
      T.box(2 * HX + 0.8, 0.4, zF - zS + 0.6, 0xeee8da, xc, H + 0.2, (zS + zF) / 2);
      { const lm = T.basic(0xfff1c8, { fog: false }); [-6, 0, 6].forEach((dx) => [80, 86].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.8), lm); T.put(p, xc + dx, H - 0.05, z); })); }
      // ---- fachada norte: dos paños de vidrio con parteluces, y en el centro el vano de 8 m con las puertas selladas ----
      [[xc - HX, xc - DX], [xc + DX, xc + HX]].forEach(([a, b]) => {
        const xm = (a + b) / 2, w = b - a;
        T.put(new THREE.Mesh(new THREE.BoxGeometry(w, H - 1.0, 0.1), T.glass(0.3)), xm, 0.3 + (H - 1.0) / 2, zF);
        T.box(w + 0.2, 0.7, 0.4, DARK, xm, H - 0.35, zF); T.box(w + 0.2, 0.3, 0.4, DARK, xm, 0.15, zF);
        for (let k = 0; k <= 3; k++) T.box(0.14, H - 0.7, 0.14, DARK, a + (w * k) / 3, 0.3 + (H - 1.0) / 2, zF);
        T.solid(a - 0.1, b + 0.1, zF - 0.25, zF + 0.25, 0, H);
      });
      T.box(2 * DX + 0.6, 0.8, 0.5, BRASS, xc, H - 0.4, zF);                                            // dintel de latón sobre las puertas
      [-DX, 0, DX].forEach((q) => T.box(0.25, H - 0.8, 0.3, BRASS, xc + q, (H - 0.8) / 2, zF));         // jambas y poste central
      [-DX / 2, DX / 2].forEach((q) => { T.put(new THREE.Mesh(new THREE.BoxGeometry(DX - 0.4, 3.6, 0.08), T.glass(0.4)), xc + q, 1.9, zF); T.box(0.06, 0.9, 0.08, BRASS, xc + q + (q < 0 ? 0.35 : -0.35), 1.2, zF - 0.1); });
      T.box(2 * DX, 0.06, 0.06, DARK, xc, 1.05, zF - 0.4); T.box(2 * DX, 0.06, 0.06, DARK, xc, 0.7, zF - 0.4);   // cadenas puestas por la guardia
      T.solid(xc - DX, xc + DX, zF - 0.3, zF + 0.3, 0, H);                                                     // puertas selladas: de aquí no se sale
      T.sign('CERRADO POR SEGURIDAD · NO SALIR', 6.4, 0.7, '#b3261e', xc, 2.7, zF - 0.45, Math.PI);
      T.sign(nombre + ' · SALIDA CERRADA', 11, 1.1, '#12304a', xc, H - 1.5, zF - 0.4, Math.PI);
      // ---- afuera: pretil con el letrero grande, acera, marquesina, bolardos y jardineras (vista desde la avenida, no se puede llegar) ----
      T.box(2 * HX + 0.8, 2.2, 0.5, wallCol, xc, H + 1.1, zF);
      T.sign(nombre, 13, 1.6, '#c2342d', xc, H + 1.1, zF + 0.3, 0); T.sign('CENTRO COMERCIAL · PLAZA DE LAS AMÉRICAS', 9, 0.6, '#14161a', xc, H + 2.6, zF + 0.3, 0);
      T.box(28, 0.12, zA - zF + 1, CONC, xc, 0.06, (zF + zA) / 2 + 0.5);
      T.box(2 * HX + 4, 0.3, 5.2, DARK, xc, 5.4, zF + 2.7); [-HX - 1.5, HX + 1.5].forEach((q) => T.box(0.4, 5.4, 0.4, DARK, xc + q, 2.7, zF + 5.1));
      for (let q = -9; q <= 9; q += 3) T.box(0.35, 0.9, 0.35, 0xe0b020, xc + q, 0.45, zA - 1.2);
      [-12, 12].forEach((q) => { T.box(3.2, 0.7, 1.4, STONE, xc + q, 0.35, zF + 2); T.box(2.8, 0.55, 1.0, GREEN, xc + q, 0.95, zF + 2); });
      // ---- adentro: bancas, materas, directorio, cajero, guardia ----
      [[-7.2, 0], [7.2, Math.PI]].forEach(([dx, ry]) => nxMueble(T, 'banca', xc + dx, 83, ry));
      [[-8.6, zS + 1.6], [8.6, zS + 1.6], [-8.6, zF - 1.6], [8.6, zF - 1.6]].forEach(([dx, z]) => nxMueble(T, 'matera', xc + dx, z, 0, { r: 0.8, h: 2.8 }));
      nxMueble(T, 'directorio', xc - HX + 0.6, 80.5, Math.PI / 2);
      nxMueble(T, 'cajero', xc + HX - 0.6, 80.5, -Math.PI / 2);
      (GALERIAS.data.cajeros = GALERIAS.data.cajeros || []).push({ x: xc + HX - 0.6, z: 80.5 });
      T.npc({ name: 'Guardia de la ' + nombre.toLowerCase(), label: 'GUARDIA', yaw: Math.PI, lines: [['Esta entrada la cerramos desde que empezó todo. Por aquí no sale nadie.', 'Si buscas la salida, sigue por el atrio: el portón del este es el único con puesto de control.']] }, xc + 2.6, zF - 3);
      T.count('entrada_norte');
      return { n, nombre, xc, x0: xc - HX, x1: xc + HX, z0: uO, z1: zF, hueco: { x0: xc - DX, x1: xc + DX, z0: uO, z1: zS }, puerta: { x: xc, z: zF - 0.8 } };
    }
