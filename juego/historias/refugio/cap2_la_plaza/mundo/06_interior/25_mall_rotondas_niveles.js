// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 25) ═══ contiene: nxNivel (v184 · arma una pieza a nivel del suelo y la sube a un piso: altura de mallas, luces y personas, y colisiones acotadas en altura), galeriaTilePoly (piso con el porcelanato del atrio en un polígono), nxRotondasNiveles (las 5 rotondas y sus 3 pasarelas repetidas en los pisos 1, 2 y 3, con piso caminable y piso del vano) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v184 · LAS ROTONDAS EN LOS 4 NIVELES. Hasta v183 las 5 rotondas (y sus pasarelas) existían solo en la planta baja, con piso liso beige.
    //  Ahora cada rotonda se repite en los pisos 1, 2 y 3 (y = FY[1..3]) con la misma forma, locales a los dos lados, manzana central cerrada, pasarelas entre ellas
    //  y su vano al atrio en cada nivel. Todas llevan el PORCELANATO del atrio (mallTilePlane / mallBaldosaTex).
    //  · Alto de piso = 4,6 m (GALERIAS.HC): el cielo raso de un nivel es el piso del siguiente. El techo exterior solo va en el piso 3.
    //  · Sin luces puntuales arriba (paneles emisivos) y sin gente ni fuentes: solo estructura, locales y letreros (el tope de luces del anexo ya está lleno).
    //  · La planta baja también pasa por nxNivel(0, …): sus colisiones, que eran infinitas en altura, quedan acotadas a su piso.
    // ============================================================
    // construye con fn() lo que haga falta a nivel del suelo y lo sube Y metros: mallas y luces nuevas, personas nuevas y colisiones nuevas (sin altura → de Y−0,3 a Y+alto de piso)
    function nxNivel(Y, fn) {
      const n0 = scene.children.length, c0 = colliders.length, p0 = MALL.data ? MALL.data.npcSpecs.length : 0;
      fn();
      for (let i = n0; i < scene.children.length; i++) scene.children[i].position.y += Y;
      for (let i = c0; i < colliders.length; i++) { const q = colliders[i]; q.y0 = q.y0 === undefined ? Y - 0.3 : q.y0 + Y; q.y1 = q.y1 === undefined ? Y + GALERIAS.HC : q.y1 + Y; }
      if (MALL.data) for (let i = p0; i < MALL.data.npcSpecs.length; i++) MALL.data.npcSpecs[i].y = (MALL.data.npcSpecs[i].y || 0) + Y;
    }
    // piso de baldosa (la del atrio) sobre un polígono: poly = Vector2(x, −z) en coordenadas del mall, como el resto de los pisos de las galerías
    function galeriaTilePoly(poly, y) {
      const geo = new THREE.ShapeGeometry(new THREE.Shape(poly)).rotateX(-Math.PI / 2), pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv;
      if (pos && uv && uv.setXY) for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 6, -pos.getZ(i) / 6);   // mismas UV que mallTilePlane: 6 m por dibujo, en metros del mall
      return flat(geo, mallBaldosaTex(), 0xffffff, MALL.x, y, MALL.z, { rep: [1, 1] });
    }
    function nxRotondasNiveles(T, c) {
      const G = GALERIAS, FY = MALL.FY, WZ = MALL.WZ;
      // piso del vano (de la galería del atrio hasta la rotonda) en los 4 niveles: la losa de los cuartos era marrón liso
      G.def.forEach((r) => { if (r.hall === false) return; [r.ga, r.gb].forEach((g) => { const xc = MALL.BX0 + 8 * g;
        for (let k = 0; k <= 3; k++) { const z0 = k === 0 ? 17.1 : WZ, z1 = G.Z0 + 0.1; mallTilePlane(xc, FY[k] + (k ? 0.015 : 0.02), r.s * (z0 + z1) / 2, 8, z1 - z0); } }); });
      G.niveles = [];
      for (let k = 1; k <= 3; k++) {
        const Y = FY[k], recs = [];
        nxNivel(Y, () => { G.def.forEach((r, ri) => recs.push(nxGaleria(T, r, ri, k))); galeriaPasarelas(T, k); });
        // pisos caminables (groundAt): caja de cada anillo (los muros mantienen a Fede en el pasillo) y rectángulo de cada pasarela; el anillo arranca un poco antes del vano para no dejar rendija
        recs.forEach((rec) => {
          const xs = rec.exterior.map((p) => p[0]), zs = rec.exterior.map((p) => p[1]);
          let z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
          if (rec.hall) { if (rec.s > 0) z0 = Math.min(z0, 22.4); else z1 = Math.max(z1, -22.4); }
          floors.push({ minX: T.MX + Math.min.apply(null, xs), maxX: T.MX + Math.max.apply(null, xs), minZ: T.MZ + z0, maxZ: T.MZ + z1, y: Y });
        });
        G.data.puentes.forEach((p) => floors.push({ minX: T.MX + p.x0 - 0.2, maxX: T.MX + p.x1 + 0.2, minZ: T.MZ + p.z - p.hw, maxZ: T.MZ + p.z + p.hw, y: Y }));
        G.niveles.push({ k, y: Y, anillos: recs });
      }
    }
