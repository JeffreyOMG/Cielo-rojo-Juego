// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 23) ═══ contiene: nxConexionAtrio (v191 · dos pasarelas cubiertas de ~20 m que unen las tapas este de los pasillos norte y sur del anexo «Plaza de las Américas» con la galería NOROESTE y con la Galería Suroeste; desde v191 ya no cruzan una plaza exterior ni una avenida) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v181 · pasarela anexo ⇄ NOROESTE (95 m, cruzaba la plaza exterior). v191: el anexo está 74 m más al este y las dos pasarelas miden ~20 m:
    //  · NORTE: eje z = cz + Q (45,3) de x = cx + e (−224,7) a la pared oeste de NOROESTE (x −204).
    //  · SUR:   eje z = cz − Q (−45,3) de x = cx + e a la pared oeste de la Galería Suroeste (x −204): vano de 8 m (z −49,3 … −41,3).
    //  Mismos criterios que las pasarelas de v179: 8 m de ancho, cielo raso a 5,6 m, lámparas emisivas, bancas y materas contra las paredes y gente.
    // ============================================================
    const CONEXION_NOMBRE = 'PLAZA DE LAS AMÉRICAS';
    function nxConexionAtrio(T) {
      const A = ANEXO, G = GALERIAS, Hn = G.HC, HW = G.HW, wallCol = 0xdcd2bc;
      const nr = G.data.anillos.find((q) => q.def === 'GALERÍA NOROESTE'), lk = nr && nr.links.find((l) => l.side === 'W' && l.to === CONEXION_NOMBRE);
      const x0 = A.cx + A.circuito.e, recs = [];
      const una = (zc, x1, colA, nombreA, dirTxt) => {
        const len = x1 - x0, xm = (x0 + x1) / 2;
        T.box(len + 0.4, 0.04, 2 * HW, 0xd9d0bc, xm, 0.08, zc); mallTilePlane(xm, 0.105, zc, len + 0.4, 2 * HW);
        T.wall(x0, zc - HW, x1, zc - HW, Hn, 0.3, wallCol); T.wall(x0, zc + HW, x1, zc + HW, Hn, 0.3, wallCol);
        T.box(len / 2, 0.02, 0.5, 0x12304a, (x0 + xm) / 2, 0.11, zc); T.box(len / 2, 0.02, 0.5, colA, (xm + x1) / 2, 0.11, zc);
        T.box(len + 0.4, 0.3, 2 * HW + 0.6, 0xeee8da, xm, Hn + 0.15, zc); T.box(len, 0.12, 2 * HW + 0.8, 0x6a6258, xm, Hn + 0.36, zc);
        const lamp = new THREE.BoxGeometry(1.6, 0.08, 0.9), nL = Math.max(2, Math.floor(len / 8));
        for (let j = 0; j < nL; j++) { const m = new THREE.Mesh(lamp, T.basic(0xfff1c8)); T.put(m, x0 + len * (j + 0.5) / nL, Hn - 0.06, zc); }
        const col = '#' + colA.toString(16).padStart(6, '0');
        T.sign(dirTxt + ' ▶', 6.4, 0.8, col, x0 + 1.6, 3.5, zc, -Math.PI / 2);
        T.sign('◀ ' + CONEXION_NOMBRE + ' · CINE · COMIDAS', 6.8, 0.8, '#12304a', x1 - 1.6, 3.5, zc, Math.PI / 2);
        nxMueble(T, 'banca', xm - 3, zc + 3.35, Math.PI); nxMueble(T, 'matera', xm + 3, zc - 3.0, 0, { r: 0.7, h: 2.6 });
        nxMueble(T, 'directorio', x0 + 3.2, zc + HW - 0.5, Math.PI); nxMueble(T, 'basurero', x1 - 1.2, zc + HW - 0.6, 0);
        const rec = { x0, x1, z: zc, hw: HW, largo: len, desde: 'PASILLO ' + (zc > 0 ? 'NORTE' : 'SUR') + ' · ANEXO', hasta: nombreA, eje: [[x0, zc], [x1, zc]] };
        return rec;
      };
      if (lk) { const r = una(A.cz + A.Q, lk.x, parseInt(nr.css.slice(1), 16), 'GALERÍA NOROESTE', 'ATRIO · GALERÍAS · TIENDAS'); A.conexion = r; G.data.conexion = r; recs.push(r); T.count('conexion');
        T.npc({ name: 'Guardia de la pasarela', label: 'GUARDIA', shirt: 0x1f2a44, yaw: Math.PI / 2, lines: [['Esta pasarela une el anexo con la galería NOROESTE, sin salir a la calle.', 'De ahí se sigue por las pasarelas al atrio.']] }, x0 + 10, A.cz + A.Q - 2.6); }
      { const so = A.GSO, r = una(A.cz - A.Q, so.x0, 0x6a3fa0, 'GALERÍA SUROESTE', 'GALERÍA SUROESTE · TIENDAS'); A.conexionSur = r; recs.push(r); T.count('conexion_sur');
        T.npc({ name: 'Cliente de la pasarela', label: 'CLIENTE', yaw: -Math.PI / 2, lines: [['Por aquí llego a la galería de zapatos y hogar sin dar la vuelta.']] }, x0 + 10, A.cz - A.Q + 2.4); }
      return recs;
    }
