// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 15) ═══ contiene: nxCircuito (v173 · PARTE 2 del anexo: las 4 alas siguen hasta un corredor perimetral de 10 m (lados norte, oeste y sur); las alas norte y este terminan en L, las alas oeste y sur en T; circuito sin callejones sin salida), nxTriangulo (piso/techo triangular de las bocas diagonales) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v173 · PARTE 2 del ANEXO. Geometría (u, v) = (x − cx, z − cz), en metros desde el centro de la rotonda.
    //  Corredor perimetral: 3 lados de A.SW = 10 m de ancho, ejes en u = −Q, v = +Q, v = −Q (Q = 45,3). El lado este (u = +Q) NO existe: lo cruzaría el corredor de entrada.
    //  Esquinas: 45° (norte) y 315° (este) = L (el ala desemboca de costado en el pasillo, que sigue solo hacia el oeste) · 135° (oeste) y 225° (sur) = T (el ala llega a la esquina y el pasillo sigue por dos lados).
    //  Con Q = 45,3 el tramo de la parte 1 (r = 51) termina justo en la boca de las esquinas en T, y en la mitad de la boca de las esquinas en L (le falta la pared derecha, 12 m en diagonal).
    //  Circuitos: rotonda → ala norte → pasillo norte → ala oeste → rotonda · rotonda → ala oeste → pasillo oeste → ala sur → rotonda · rotonda → ala sur → pasillo sur → ala este → rotonda.
    // ============================================================
    // piso o techo triangular (3 puntos en coordenadas del mall) a la altura y
    function nxTriangulo(T, p0, p1, p2, y, col) {
      const g = new THREE.BufferGeometry(), up = y > 1 ? -1 : 1;      // el techo mira hacia abajo, el piso hacia arriba
      g.setAttribute('position', new THREE.Float32BufferAttribute([p0[0], 0, p0[1], p1[0], 0, p1[1], p2[0], 0, p2[1]], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, up, 0, 0, up, 0, 0, up, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); g.setIndex([0, 1, 2]);
      const m = mat(col); m.side = THREE.DoubleSide;
      const me = new THREE.Mesh(g, m); me.position.set(T.MX, y, T.MZ); me.userData.noZone = true; scene.add(me); return me;
    }

    function nxCircuito(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, Q = 45.3, SW = 10, hs = SW / 2, HT = 7.2, WC = 0xd9cdb8, e = Q + hs, i = Q - hs, m = Q - 13.5, l = Q + 3.5;
      A.Q = Q; A.SW = SW; A.HT = HT; A.circuito = { e: e, i: i, m: m, l: l };
      const W = (u0, v0, u1, v1) => T.wall(cx + u0, cz + v0, cx + u1, cz + v1, HT, 0.5, WC);          // pared del corredor (coordenadas relativas a la rotonda)
      const col = (id) => A.alas.filter((q) => q.id === id)[0];
      // ---- paredes exteriores y tapas del lado este ----
      // v175: las paredes exteriores tienen un hueco donde salen las 3 anclas de 22 m (norte y sur en u −23…−1, oeste en v −11…11); ahí el frente es el del local
      W(-e, e, -23, e); W(-1, e, 0, e); W(35, e, 35.4, e); W(50.1, e, e, e);     // v176: el salón de comidas (u 0…35) y los 2 baños (u 35,4…50,1) hacen el resto de la pared norte
       W(-e, -e, -23, -e); W(-1, -e, 0, -e); W(35, -e, e, -e);     // v177: la fachada y la entrada del cine (u 0…35) hacen el resto de la pared sur
       W(-e, -e, -e, -11); W(-e, 11, -e, 18); W(-e, 25.5, -e, 26); W(-e, 33.5, -e, e);     // v180: los 2 baños del pasillo oeste (v 18…25,5 y 26…33,5) hacen su tramo de la pared exterior oeste
       W(e, i, e, i + 1); W(e, e - 1, e, e); W(e, -e, e, -e + 1); W(e, -i - 1, e, -i);     // v191: vanos de 8 m en las tapas este del pasillo norte (a NOROESTE) y del sur (a la Galería Suroeste): salen las pasarelas cortas (23_anexo_conexion.js)
      // ---- paredes interiores (dejan las bocas de las 4 alas) ----
      // v175: entre −25,5 y +25,5 m el frente es el de los 7 locales de cada lado (17_anexo_locales_alas.js); quedan macizos los extremos hasta las bocas
      W(-m, i, -25.5, i); W(25.5, i, m, i); W(l, i, e, i);          // lado norte, de la boca del ala oeste a la boca del ala norte
      W(-m, -i, -25.5, -i); W(25.5, -i, m, -i); W(l, -i, e, -i);    // lado sur
      W(-i, -m, -i, -25.5); W(-i, 25.5, -i, m);                       // lado oeste, entre las dos bocas en T
      // ---- esquinas en L (45° y 315°): la pared derecha del ala sigue 12 m en diagonal hasta el pasillo ----
      W(i, m, l, i); W(i, -m, l, -i);
      // ---- pisos: base de baldosa clara + franja de 0,8 m con el color de cada ala (guía de recorrido) ----
      T.box(2 * e, 0.04, SW, 0xe6dcc6, cx, 0.04, cz + Q); T.box(2 * e, 0.04, SW, 0xe6dcc6, cx, 0.04, cz - Q); T.box(SW, 0.04, 2 * i, 0xe6dcc6, cx - Q, 0.04, cz);
      T.box(Q, 0.06, 0.8, col('oeste').col, cx - Q / 2, 0.07, cz + Q); T.box(Q, 0.06, 0.8, col('norte').col, cx + Q / 2, 0.07, cz + Q);      // pasillo norte: mitad oeste naranja · mitad este azul
      T.box(0.8, 0.06, Q, col('oeste').col, cx - Q, 0.07, cz + Q / 2); T.box(0.8, 0.06, Q, col('sur').col, cx - Q, 0.07, cz - Q / 2);          // pasillo oeste: mitad norte naranja · mitad sur verde
      T.box(Q, 0.06, 0.8, col('sur').col, cx - Q / 2, 0.07, cz - Q); T.box(Q, 0.06, 0.8, col('este').col, cx + Q / 2, 0.07, cz - Q);          // pasillo sur: mitad oeste verde · mitad este rojo
      // triángulos de las bocas: L (el ala desemboca de costado) en 45° y 315°, T (el rincón interior) en 135° y 225°
      const tri = (a, b, c, al) => { nxTriangulo(T, [cx + a[0], cz + a[1]], [cx + b[0], cz + b[1]], [cx + c[0], cz + c[1]], 0.045, col(al).col); nxTriangulo(T, [cx + a[0], cz + a[1]], [cx + b[0], cz + b[1]], [cx + c[0], cz + c[1]], HT + 0.02, 0xf2efe6); };
      tri([m, i], [i, m], [l, i], 'norte'); tri([m, -i], [i, -m], [l, -i], 'este'); tri([-i, m], [-m, i], [-i, i], 'oeste'); tri([-i, -m], [-m, -i], [-i, -i], 'sur');
      // ---- techos del corredor ----
      T.box(2 * e + 0.6, 0.3, SW + 0.6, 0xf2efe6, cx, HT + 0.15, cz + Q); T.box(2 * e + 0.6, 0.3, SW + 0.6, 0xf2efe6, cx, HT + 0.15, cz - Q); T.box(SW + 0.6, 0.3, 2 * i, 0xf2efe6, cx - Q, HT + 0.15, cz);
      // ---- luminarias a lo largo de los tres pasillos y una luz cálida por lado ----
      const lamp = (x, z, ry) => { const lm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, SW - 4), T.basic(0xfff1c8, { fog: false })); lm.rotation.y = ry; T.put(lm, x, HT - 0.05, z); };
      for (let u = -Q + 4; u <= Q + 1; u += 9) { lamp(cx + u, cz + Q, 0); lamp(cx + u, cz - Q, 0); }
      for (let v = -Q + 13; v <= Q - 13; v += 9) lamp(cx - Q, cz + v, Math.PI / 2);
      T.light(cx, HT - 1.2, cz + Q, 0xffe8c8, 0.8, 42); T.light(cx, HT - 1.2, cz - Q, 0xffe8c8, 0.8, 42); T.light(cx - Q, HT - 1.2, cz, 0xffe8c8, 0.8, 42);
      // ---- letreros de las 4 esquinas (sobre la pared exterior, mirando al pasillo) ----
      T.sign('ALA NORTE', 8, 1.1, col('norte').css, cx + (i + l) / 2, 4.4, cz + e - 0.3, Math.PI);
      T.sign('ALA OESTE', 8, 1.1, col('oeste').css, cx - Q + 1, 4.4, cz + e - 0.3, Math.PI);
      T.sign('ALA SUR', 8, 1.1, col('sur').css, cx - Q + 1, 4.4, cz - e + 0.3, 0);
      T.sign('ALA ESTE', 8, 1.1, col('este').css, cx + (i + l) / 2, 4.4, cz - e + 0.3, 0);
      T.sign('◂ ALA OESTE  ·  ALA NORTE ▸', 11, 0.9, '#12304a', cx, 5.6, cz + i + 0.3, 0);       // sobre la pared interior del pasillo norte (la cara que mira al norte; se lee de oeste a este)
      T.sign('◂ ALA ESTE  ·  ALA SUR ▸', 11, 0.9, '#12304a', cx, 5.6, cz - i - 0.3, Math.PI);        // pasillo sur (cara que mira al sur: el que camina hacia ella tiene el este a su izquierda)
      T.count('circuito');
    }
