// ═══ MOTOR · vehicles · 04/04 ═══ contiene: buildCar, T, plate, A, PK, buildPickup, g, rm ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // =====================================================================
  //  CARROS: sedán · hatchback · furgoneta
  // =====================================================================
  function buildCar(type, color, o) {
    const T = TYPES[type] || TYPES.sedan, g = new THREE.Group(), m = mk(g);
    const plate = o.plate || nextPlate(), rust = o.rust === undefined ? 0 : o.rust, paint = Toon.mat(color);
    g.add(Toon.make(extr(T.body, 1.62, 0.07), color, 0.025));                              // carrocería curva
    m.bx(4.1, 0.1, 1.5, DARK, 0, 0.27, 0);                                                  // piso
    if (type === 'van') {
      g.add(Toon.make(extr(T.upper, 1.56, 0.07), color, 0.025));                            // caja de carga pintada
      g.add(new THREE.Mesh(extr(T.cabGlass, 1.4, 0.05), glass()));                          // cabina de vidrio (se ve el conductor)
      m.bx(0.9, 0.07, 1.58, color, 0.6, 1.84, 0, 0.02);                                     // techo de la cabina
      const A = m.bx(0.07, 0.75, 0.07, color, 0.93, 1.44, 0.72, 0.01); A.rotation.z = 0.46; const A2 = m.bx(0.07, 0.75, 0.07, color, 0.93, 1.44, -0.72, 0.01); A2.rotation.z = 0.46;
      [-1, 1].forEach((s) => m.bx(1.3, 0.42, 0.02, GLASS, -0.9, 1.55, s * 0.8, 0.005));     // ventanas de atrás
    } else {
      g.add(new THREE.Mesh(extr(T.cab, 1.36, 0.07), glass()));                              // vidrios (cabina)
      m.bx(T.roof[0], 0.07, 1.58, color, T.roof[1], T.roof[2], 0, 0.02);                    // techo
      [-1, 1].forEach((s) => {
        T.pil.forEach((p) => { const q = m.bx(p[2], 0.06, 0.06, color, p[0], p[1], s * 0.745, 0.01); q.rotation.z = p[3]; });
        m.bx(0.07, 0.5, 0.06, color, T.bx, 1.18, s * 0.745, 0.01);                          // columna B
      });
    }
    [-1, 1].forEach((s) => {
      T.seams.forEach((x, i) => { m.bx(0.02, 0.5, 0.02, DARK, x, 0.64, s * 0.895, 0); if (i < 2) m.bx(0.16, 0.04, 0.03, CHROME, x + 0.28, 0.84, s * 0.905, 0.004); });
      m.bx(3.7, 0.07, 0.02, DARK, 0, 0.36, s * 0.89, 0);                                    // estribo
      m.bx(0.12, 0.09, 0.16, color, T.mir[0], T.mir[1], s * 0.95, 0.01); m.bx(0.05, 0.04, 0.12, DARK, T.mir[0], T.mir[1] - 0.02, s * 0.87, 0);
    });
    interior(m, T, type !== 'van');
    details(m, T, plate, rust);
    [-T.axle, T.axle].forEach((ax) => { m.add(Toon.make(new THREE.CylinderGeometry(0.38, 0.38, 1.8, 16), DARK, 0.01), ax, 0.37, 0).rotation.x = Math.PI / 2; [-1, 1].forEach((s) => wheel(g, ax, s * 0.8, 0.34, 0.26, false)); });
    addPeople(g, T, resolvePeople(o));
    return g;
  }

  // =====================================================================
  //  CAMIONETA DOBLE CABINA (diseño de la referencia BSU)
  //  largo ≈ 5.7 · ancho ≈ 1.9 · alto ≈ 2.0
  // =====================================================================
  const PK = { front: 2.6, rear: -2.6, seat: 0.55, rear2: -0.3, dash: 1.02, wheel: 0.88, hip: 1.0, sc: 0.85 };
  function buildPickup(color, o) {
    const g = new THREE.Group(), m = mk(g), W = 1.86, Z = 0.935;
    const plate = o.plate || nextPlate(), rust = o.rust === undefined ? 0 : o.rust;
    const rm = rust > 0 ? rustMat() : null, band = Toon.mat(WHITE);
    // chasis y piso
    m.bx(5.0, 0.22, 1.5, DARK, 0, 0.5, 0, 0.02);
    // carrocería: capó, cabina y caja
    m.bx(1.4, 0.6, W, color, 1.9, 0.93, 0, 0.025);
    // v125 · cabina HUECA (antes era un bloque macizo hasta la ventanilla: por dentro se veía una mesa verde y los asientos quedaban enterrados)
    [-1, 1].forEach((s) => m.bx(1.95, 0.6, 0.1, color, 0.225, 0.93, s * 0.88, 0.025));   // puertas
    m.bx(1.95, 0.05, W, 0x1b1c1f, 0.225, 0.66, 0, 0.01);                                  // piso de la cabina
    m.bx(0.1, 0.6, W, color, -0.7, 0.93, 0, 0.025);                                       // pared trasera de la cabina
    m.bx(1.2, 0.05, 1.3, color, 1.9, 1.245, 0, 0.015);                                       // leve joroba del capó
    // caja de carga abierta
    m.bx(1.85, 0.06, 1.7, 0x2a2b2e, -1.675, 0.78, 0, 0.01);
    [-1, 1].forEach((s) => {
      m.bx(1.85, 0.6, 0.1, color, -1.675, 0.93, s * 0.88, 0.02);
      m.bx(0.7, 0.28, 0.22, DARK, -1.65, 0.95, s * 0.7, 0.01);                              // pasarruedas dentro de la caja
    });
    m.bx(0.1, 0.6, W, color, -2.55, 0.93, 0, 0.02);                                          // compuerta
    m.bx(0.1, 0.5, 1.7, color, -0.8, 1.1, 0, 0.02);                                          // frente de la caja
    // cabina: vidrios transparentes + techo + columnas
    g.add(new THREE.Mesh(extr([['m', 1.2, 1.23], ['l', 0.78, 1.9], ['l', -0.55, 1.9], ['l', -0.7, 1.23]], 1.7, 0.05), glass()));
    m.bx(1.5, 0.08, 1.84, color, 0.1, 1.94, 0, 0.025);
    [-1, 1].forEach((s) => {
      const A = m.bx(0.07, 0.8, 0.07, color, 0.99, 1.56, s * 0.86, 0.01); A.rotation.z = 0.56;
      m.bx(0.08, 0.67, 0.07, color, 0.2, 1.57, s * 0.86, 0.01);                              // columna B
      const C = m.bx(0.08, 0.7, 0.07, color, -0.66, 1.57, s * 0.86, 0.01); C.rotation.z = -0.1;
      [1.0, 0.2, -0.68].forEach((x) => m.bx(0.02, 0.58, 0.02, DARK, x, 0.93, s * 0.94, 0));   // juntas de puertas
      [0.33, -0.5].forEach((x) => m.bx(0.17, 0.045, 0.045, DARK, x, 1.14, s * 0.96, 0.004));   // manijas
      // espejos grandes
      m.bx(0.07, 0.07, 0.18, DARK, 1.0, 1.4, s * 0.98, 0.004);
      m.bx(0.1, 0.24, 0.17, DARK, 1.0, 1.5, s * 1.06, 0.014);
    });
    // interior
    interior(m, PK, true);
    // franja blanca de los costados y compuerta (como la referencia) + óxido
    [-1, 1].forEach((s) => {
      const ry = s > 0 ? 0 : Math.PI;
      m.flat(band, 3.65, 0.34, -0.78, 0.93, s * (Z + 0.002), ry);
      if (o.bsu) m.flat(bsuMat(), 1.4, 0.7, -0.35, 0.93, s * (Z + 0.004), ry);
      if (rm) { m.flat(rm, 3.65, 0.62, -0.78, 0.93, s * (Z + 0.006), ry); m.flat(rm, 1.3, 0.62, 1.9, 0.93, s * (Z + 0.006), ry); }
      // pasarruedas: disco oscuro + arco
      [1.75, -1.65].forEach((ax) => {
        const d = new THREE.Mesh(new THREE.CircleGeometry(0.56, 20), Toon.mat(0x121316)); d.position.set(ax, 0.46, s * (Z + 0.01)); d.rotation.y = ry; g.add(d);
        const a = Toon.make(new THREE.TorusGeometry(0.58, 0.06, 6, 16, Math.PI), 0x232529, 0.01); a.position.set(ax, 0.46, s * (Z + 0.012)); a.rotation.y = ry; g.add(a);
      });
    });
    m.flat(band, 1.5, 0.34, -2.602, 0.93, 0, -Math.PI / 2);
    if (o.bsu) m.flat(bsuMat(), 1.3, 0.66, -2.604, 0.93, 0, -Math.PI / 2);
    if (rm) {
      m.flat(rm, 1.5, 1.7, 1.9, 1.256, 0, 0, -Math.PI / 2);                                  // capó
      m.flat(rm, 1.3, 1.7, 0.1, 1.98, 0, 0, -Math.PI / 2);                                   // techo
      m.flat(rm, 1.6, 0.6, -2.608, 0.93, 0, -Math.PI / 2);                                   // compuerta
    }
    // frente: parrilla ancha, faros enormes, giros y parachoques gris oxidado
    m.bx(0.1, 0.4, 0.84, 0x16171a, 2.6, 0.97, 0, 0.012);
    [0.88, 0.97, 1.06].forEach((y) => m.bx(0.04, 0.03, 0.8, 0x55575c, 2.65, y, 0, 0.003));
    [-1, 1].forEach((s) => {
      m.bx(0.12, 0.38, 0.5, 0x1b1d20, 2.58, 1.0, s * 0.7, 0.012);
      m.lamp(0.08, 0.3, 0.42, 0xffe9a0, 2.64, 1.0, s * 0.7);                                 // faro encendido
      m.lamp(0.08, 0.1, 0.22, 0xff9a2a, 2.64, 0.74, s * 0.72);                               // giro naranja
      m.lamp(0.08, 0.4, 0.17, 0xd62323, -2.61, 1.0, s * 0.86);                               // luz trasera roja
    });
    m.bx(0.34, 0.3, 2.0, BUMP, 2.72, 0.55, 0, 0.02);
    m.bx(0.34, 0.3, 2.0, BUMP, -2.72, 0.55, 0, 0.02);
    if (rm) { m.flat(rm, 1.9, 0.3, 2.9, 0.55, 0, Math.PI / 2); m.flat(rm, 1.9, 0.3, -2.9, 0.55, 0, -Math.PI / 2); m.flat(rm, 0.34, 1.9, 2.72, 0.705, 0, 0, -Math.PI / 2); }
    m.flat(plateMat(plate), 0.5, 0.25, 2.895, 0.52, 0, Math.PI / 2);
    m.flat(plateMat(plate), 0.5, 0.25, -2.895, 0.52, 0, -Math.PI / 2);
    // ruedas grandes todo terreno
    [1.75, -1.65].forEach((ax) => [-1, 1].forEach((s) => wheel(g, ax, s * 0.74, 0.46, 0.32, true)));
    addPeople(g, PK, resolvePeople(o));
    return g;
  }

  function build(type, color, opts) {
    const o = opts || {};
    return type === 'pickup' ? buildPickup(color === undefined ? 0x2fa64a : color, o) : buildCar(type, color, o);
  }
  // medidas útiles para colisiones: mitad del largo en X
  const halfLength = (type) => (type === 'pickup' ? 2.9 : 2.4);
  return { build, halfLength, person };
})();
