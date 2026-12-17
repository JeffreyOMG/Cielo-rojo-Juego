// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 18) ═══ contiene: nxComidas (v176 · PARTE 5 del anexo: salón de comidas de 35 × 19,7 m al norte del pasillo norte con 8 puestos, 6 mesas redondas × 2 filas + 3 mesas largas con bancas, estación de bandejas y reciclaje, 2 baños señalizados con su puerta al pasillo, gente), nxPuesto (puesto de comida con mostrador, cocina, campana, menú y letrero), nxMesaRedonda, nxMesaLarga, nxBano ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v176 · PARTE 5 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz).
    //  · Salón: u 0…35, v 50,3…70 (HT = 7,2). Abierto al pasillo norte en todo su frente (35 m, sin pared: el pasillo de entrada mide 35 m); paredes oeste, este y norte; techo con paneles de luz emisivos; letrero «ZONA DE COMIDAS» sobre el frente.
    //  · 8 puestos: 7 sobre la pared norte (u centros 2,5 + 5·k, de 5 m de ancho) y 1 sobre la pared oeste (v = 58). Cada uno: mostrador sólido, vitrina de vidrio, cocina de acero, campana, menú y letrero colgante, cocinero.
    //  · Comedor: 12 mesas redondas con 4 sillas (filas v = 54,5 y 62,5; u = 8 + 5·k) y 3 mesas largas con bancas (v = 58,5; u = 10,5 · 20,5 · 30,5). Pasillos libres en u = 15,5 y u = 25,5 y en las franjas v ≈ 52, 56,5 y 65,2.
  //      Las mesas tienen colisión; las sillas y bancas no (son de adorno, para no cerrar los pasillos).
    //  · Estación de bandejas y reciclaje en la pared oeste (v 62…66) con 3 basureros.
    //  · Baños (al este del salón, sobre la pared exterior norte, u 35,4…50,1): HOMBRES y MUJERES, 7,2 × 7,5 m, puerta de 2,6 m al pasillo (frente a la boca del ala norte), cubículos, lavamanos y espejos.
    //  La pared exterior norte (15_anexo_alas.js) se parte: queda 1 m en u −1…0 y el resto lo hacen el salón y los baños.
    // ============================================================
    function nxMesaRedonda(T, x, z, k) {
      const A = ANEXO, top = Toon.make(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 16), k % 2 ? 0xe8dcc8 : 0xcfa66a, 0); top.position.set(T.MX + x, 0.78, T.MZ + z); scene.add(top);
      const ped = Toon.make(new THREE.CylinderGeometry(0.07, 0.16, 0.76, 8), 0x3a3a40, 0); ped.position.set(T.MX + x, 0.38, T.MZ + z); scene.add(ped);
      T.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 0.9);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((q, j) => {
        const sx = x + q[0] * 0.95, sz = z + q[1] * 0.95, col = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][(k + j) % 4];
        T.box(0.42, 0.06, 0.42, col, sx, 0.46, sz); T.box(q[0] ? 0.05 : 0.42, 0.42, q[0] ? 0.42 : 0.05, col, sx + q[0] * 0.2, 0.7, sz + q[1] * 0.2);
        A.comidas.sillas++;
      });
      A.comidas.mesas++; A.comidas.redondas.push([x, z]);
    }
    function nxMesaLarga(T, x, z, k) {
      const A = ANEXO;
      T.box(3.0, 0.06, 0.9, 0x8a6a3a, x, 0.78, z); [-1.3, 1.3].forEach((q) => T.box(0.1, 0.76, 0.8, 0x3a3a40, x + q, 0.38, z));
      T.solid(x - 1.5, x + 1.5, z - 0.45, z + 0.45, 0, 0.9);
      [-1, 1].forEach((q) => { T.box(3.0, 0.06, 0.32, 0xc2342d, x, 0.46, z + q * 0.82); [-1.3, 1.3].forEach((p) => T.box(0.08, 0.44, 0.28, 0x3a3a40, x + p, 0.22, z + q * 0.82)); A.comidas.sillas += 6; });
      A.comidas.mesas++; A.comidas.largas.push([x, z]);
    }

    // puesto de comida: (x, z) = centro del puesto sobre la pared; f = vector unitario hacia los clientes; 5 m de frente × 3,5 m de fondo
    function nxPuesto(T, x, z, f, name, css, menu, k) {
      const A = ANEXO, th = Math.atan2(f[0], f[1]), c = Math.cos(th), s = Math.sin(th), P = (a, d) => [x + c * a + s * d, z - s * a + c * d], o = { ry: th };
      [-2.5, 2.5].forEach((a) => { const p = P(a, 1.75); T.box(0.12, 2.6, 3.5, 0xe8dcc8, p[0], 1.3, p[1], { ry: th, solid: true }); });                  // costados del puesto
      let p = P(0, 2.7); T.box(4.6, 1.0, 0.8, 0x6a4a2a, p[0], 0.5, p[1], { ry: th, solid: true }); T.box(4.8, 0.06, 1.0, 0xe8dcc8, p[0], 1.03, p[1], o);             // mostrador
      p = P(0, 3.1); T.put(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 0.04), T.glass(0.3)), {}), p[0], 1.32, p[1]).rotation.y = th;              // vitrina
      [-1.4, 1.4].forEach((a) => { const q = P(a, 1.0); T.box(1.6, 0.9, 0.7, 0xb9bec4, q[0], 0.45, q[1], { ry: th, solid: true }); });                                  // cocina de acero
      p = P(0, 1.0); T.box(3.6, 0.5, 1.4, 0x9ba1a9, p[0], 2.45, p[1], o);                                                                                            // campana
      p = P(0, 0.15); T.sign(menu, 4.0, 1.0, '#14161a', p[0], 2.0, p[1], th);                                                                                         // menú contra la pared
      p = P(0, 3.3); T.sign(name, 4.4, 0.8, css, p[0], 3.5, p[1], th);                                                                                                 // letrero colgante
      p = P(0.4, 1.85); T.npc({ name: 'Cocinero', label: 'COCINERO', yaw: th, shirt: 0xf4f6f8, lines: [['Hoy no hay fila, pero la plancha sigue caliente.', 'Pedí lo que quieras: igual me sobra todo.'], ['Cocino por costumbre.', 'Si el olor te dio hambre, el puesto funciona.']][k % 2] }, p[0], p[1]);
      const fr = P(0, 3.9); A.comidas.puestos.push({ name, front: fr, rect: [Math.min(P(-2.5, 0)[0], P(2.5, 3.5)[0]), Math.max(P(-2.5, 0)[0], P(2.5, 3.5)[0]), Math.min(P(-2.5, 0)[1], P(2.5, 3.5)[1]), Math.max(P(-2.5, 0)[1], P(2.5, 3.5)[1])] });
      T.count('puestos');
    }

    // baño: bloque con la puerta de 2,6 m sobre el lado sur (el del pasillo); xc = centro, w ancho, d fondo; tipo 'H' u 'M'; vBase = v de la pared de la puerta (por defecto la pared exterior norte) y lista = dónde anotarlo (v177: el cine lo usa con vBase = −64)
    function nxBano(T, xc, w, d, tipo, vBase, lista) {
      const A = ANEXO, e = A.circuito.e, cx = A.cx, cz = A.cz, x0 = cx + xc - w / 2, x1 = cx + xc + w / 2, z0 = cz + (vBase === undefined ? e : vBase), z1 = z0 + d, X = cx + xc;
      T.rectWalls(x0, x1, z0, z1, { h: 7.2, gaps: { s: [[X - 1.3, X + 1.3]] }, col: 0xdce6e6 });
      T.box(w, 0.04, d, tipo === 'H' ? 0xb9d2e6 : 0xe6c1d6, X, 0.04, (z0 + z1) / 2); T.box(w + 0.3, 0.2, d + 0.3, 0xf2efe6, X, 3.7, (z0 + z1) / 2);        // piso y cielo raso a 3,6 m
      T.put(new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.05, 1.0), T.basic(0xfff1c8, { fog: false })), X, 3.55, (z0 + z1) / 2 + 0.5);
      for (let k = 0; k < 5; k++) { const z = z0 + 2.5 + k * 1.0; T.box(1.5, 2.0, 0.06, 0xc9d4d6, x0 + 0.95, 1.0, z, { solid: true }); if (k < 4) T.box(0.06, 1.7, 0.8, tipo === 'H' ? 0x7fa6c8 : 0xc87fa6, x0 + 1.7, 0.9, z + 0.5); }   // cubículos con sus puertas
      for (let k = 0; k < 3; k++) { const z = z0 + 3.0 + k * 1.5; T.box(0.55, 0.85, 0.8, 0xf4f6f8, x1 - 0.5, 0.43, z, { solid: true }); T.put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.9), T.basic(0xdff4ff, { fog: false })), x1 - 0.18, 1.7, z); }   // lavamanos y espejos
      const nm = tipo === 'H' ? 'HOMBRES ♂' : 'MUJERES ♀';
      T.sign(nm, 3.0, 0.7, tipo === 'H' ? '#1f5f9a' : '#9a1f6a', X, 3.9, z0 - 0.2, Math.PI); T.sign('♿  ACCESIBLE', 1.6, 0.4, '#1f5f9a', X + 1.9, 2.6, z0 - 0.2, Math.PI);
      (lista || A.comidas.banos).push({ tipo, nombre: nm, door: [X, z0 - 2.0], inside: [X, z0 + 1.2], rect: [x0, x1, z0, z1] });
      T.count('banos');
    }

    function nxComidas(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, HT = 7.2, V1 = 70, WC = 0xd9cdb8;
      A.comidas = { rect: [cx, cx + 35, cz + e, cz + V1], puestos: [], banos: [], redondas: [], largas: [], mesas: 0, sillas: 0, diners: 0 };
      // ---- envolvente: paredes oeste, este y norte; piso, techo y paneles de luz; el frente (v = e) queda abierto al pasillo ----
      T.wall(cx, cz + e, cx, cz + V1, HT, 0.5, WC); T.wall(cx + 35, cz + e, cx + 35, cz + V1, HT, 0.5, WC); T.wall(cx, cz + V1, cx + 35, cz + V1, HT, 0.5, WC);
      T.box(35, 0.04, V1 - e, 0xcdb68c, cx + 17.5, 0.04, cz + (e + V1) / 2); [15.5, 25.5].forEach((u) => T.box(1.6, 0.06, V1 - e - 1, 0xa97c50, cx + u, 0.07, cz + (e + V1) / 2));    // franjas hacia los pasillos libres
      T.box(35.6, 0.3, V1 - e + 0.3, 0xf2efe6, cx + 17.5, HT + 0.15, cz + (e + V1) / 2);
      [54, 60, 65.5].forEach((v) => [5, 12, 19, 26, 33].forEach((u) => T.put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 1.2), T.basic(0xfff1c8, { fog: false })), cx + u, HT - 0.1, cz + v)));
      T.box(35, 1.0, 0.5, 0xb8322a, cx + 17.5, HT - 0.5, cz + e + 0.1);                                                                          // viga del frente
      T.sign('ZONA DE COMIDAS', 12, 1.4, '#b8322a', cx + 17.5, 5.6, cz + e + 0.4, Math.PI);                                                       // se lee desde el pasillo
      // ---- 8 puestos ----
      const N = [['PIZZA NÁPOLES', '#c2342d', 'PIZZA · PASTA · LASAÑA'], ['BURGER PLAZA', '#e08a1e', 'HAMBURGUESAS · PAPAS'], ['SUSHI KAI', '#1f3f6f', 'SUSHI · RAMEN'], ['POLLO DORADO', '#a8741a', 'POLLO ASADO · ALITAS'], ['TACOS EL PASO', '#2f7a3a', 'TACOS · BURRITOS'], ['CAFÉ & PAN', '#5a3a1f', 'CAFÉ · PAN · TORTAS'], ['HELADERÍA LUNA', '#d94a8a', 'HELADOS · POSTRES']];
      N.forEach((q, k) => nxPuesto(T, cx + 2.5 + 5 * k, cz + V1, [0, -1], q[0], q[1], q[2], k));
      nxPuesto(T, cx, cz + 58, [1, 0], 'JUGOS TROPICAL', '#1f8f4e', 'JUGOS · BATIDOS · FRUTA', 7);
      // ---- comedor ----
      [54.5, 62.5].forEach((v, r) => [8, 13, 18, 23, 28, 33].forEach((u, k) => nxMesaRedonda(T, cx + u, cz + v, k + r)));
      [10.5, 20.5, 30.5].forEach((u, k) => nxMesaLarga(T, cx + u, cz + 58.5, k));
      // ---- estación de bandejas y reciclaje (pared oeste) ----
      T.box(0.8, 1.0, 2.6, 0x8d939c, cx + 0.6, 0.5, cz + 64, { solid: true }); T.box(0.5, 0.12, 0.4, 0xc2342d, cx + 0.6, 1.08, cz + 63.2); T.box(0.5, 0.12, 0.4, 0x2f6fd6, cx + 0.6, 1.08, cz + 64.8);
      [62.2, 66.0, 66.7].forEach((v) => nxMueble(T, 'basurero', cx + 0.7, cz + v, 0));
      T.sign('BANDEJAS Y RECICLAJE', 3.0, 0.6, '#1f6f3a', cx + 0.35, 2.4, cz + 64, Math.PI / 2);
      // ---- baños ----
      nxBano(T, 39.0, 7.2, 7.5, 'H'); nxBano(T, 46.6, 7.0, 7.5, 'M');
      // ---- comensales (de pie junto a las sillas, mirando a la mesa) ----
      [[18, 54.5, 1, 0], [28, 62.5, -1, 0], [13, 62.5, 0, -1], [20.5, 58.5, 0, 1], [33, 54.5, -1, 0], [8, 54.5, 0, 1]].forEach((q, k) => {
        const sx = q[0] + q[2] * 0.95 + (q[3] ? 0 : 0), sz = q[1] + q[3] * 0.95; A.comidas.diners++;
        T.npc({ name: 'Comensal', label: 'COMENSAL', yaw: Math.atan2(-q[2], -q[3]), lines: [['Vine por costumbre. La comida sigue igual de buena.', 'Qué silencio hay. Antes no se escuchaba ni pensar.'], ['Este es mi lugar. Siempre me siento acá.', 'Si buscás a alguien, miralo aquí: todos pasan por la plaza de comidas.']][k % 2] }, cx + (q[3] ? q[0] : sx), cz + (q[3] ? sz : q[1]));
      });
      A.stats.comidas = 1;
    }
