// ═══ CAP 2 · MUNDO · calles · 01/07 ═══ contiene: asphaltTex, road, aveRoad, crossRoad, highway, sidewalks, ground ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Calzadas: avenida (a lo largo de X) y calle transversal (a lo largo de Z)
    // ============================================================
    const asphaltTex = () => canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#25252b'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = 28 + ((rnd() * 28) | 0); g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 5) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
      g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 7; i++) g.fillRect(rnd() * w, h * (0.25 + rnd() * 0.5), 60 + rnd() * 140, 5 + rnd() * 7);   // manchas y marcas de goma
      g.fillStyle = '#d6b022'; g.fillRect(0, h / 2 - 8, w, 3); g.fillRect(0, h / 2 + 5, w, 3);                                                     // doble línea amarilla
      g.fillStyle = '#cfcfc6'; [h * 0.25, h * 0.75].forEach((yy) => { g.fillRect(36, yy - 2, 170, 4); g.fillRect(300, yy - 2, 170, 4); });         // rayas de carril discontinuas
      g.fillRect(0, 10, w, 3); g.fillRect(0, h - 13, w, 3);                                                                                        // bordes
    });
    const ROAD_W = 18;
    const roadMesh = (len, cx, cz, alongZ) => {
      const geo = new THREE.PlaneGeometry(len, ROAD_W); geo.rotateX(-Math.PI / 2); if (alongZ) geo.rotateY(Math.PI / 2);
      return flat(geo, asphaltTex(), 0xffffff, cx, 0.02, cz, { rep: [len / 12, 1] });
    };
    // suelo oscuro de toda la zona (tierra / cemento)
    flat(new THREE.PlaneGeometry(1400, 900).rotateX(-Math.PI / 2), null, 0x1b1517, -150, -0.04, LAY.z0, {});
    // avenida: desde xStart hasta el borde de la calle transversal
    roadMesh(LAY.xStart - LAY.xAveEnd, (LAY.xStart + LAY.xAveEnd) / 2, LAY.z0, false);
    // calle transversal (a lo largo de Z): al norte la AUTOPISTA (260 m), al sur la calle cortada (80 m); cubre también el cruce
    roadMesh(340, LAY.xJ, LAY.z0 - 90, true);
    // veredas de la avenida (bloque bajo con cordón)
    const curb = 0x6a645f;
    [-1, 1].forEach((s) => {
      const xe = LAY.xAveEnd + 3.6, L = LAY.xStart - xe;   // termina donde empieza la vereda de la calle transversal
      box(L, 0.18, 3.6, curb, (LAY.xStart + xe) / 2, 0.09, LAY.z0 + s * (ROAD_W / 2 + 1.8));
    });
    // veredas de la calle transversal
    [-1, 1].forEach((s) => {
      box(3.6, 0.18, 250, curb, LAY.xJ + s * (ROAD_W / 2 + 1.8), 0.09, LAY.z0 - ROAD_W / 2 - 125);          // a lo largo de la autopista
      box(3.6, 0.18, 70, curb, LAY.xJ + s * (ROAD_W / 2 + 1.8), 0.09, LAY.z0 + ROAD_W / 2 + 35);            // calle cortada
    });
    // alcantarillas con vapor tenue y basura en la calzada (detalles bajos y baratos)
    for (let i = 0; i < 26; i++) {
      const x = range(LAY.xAveEnd + 12, LAY.xStart - 6), z = LAY.z0 + (rnd() < 0.5 ? -1 : 1) * range(4.2, 8.0);
      if (rnd() < 0.5) box(range(0.4, 1.1), 0.12, range(0.3, 0.8), pick([0x2b2b30, 0x3a3328, 0x2c3a2c, 0x4a2b2b]), x, 0.1, z, { ry: range(0, 3) });   // bolsas / cajas tiradas
      else { const m = cyl(0.42, 0.42, 0.03, 0x111114, x, 0.04, z, 12); m.rotation.y = 0; }                                                                // tapa de alcantarilla
    }
