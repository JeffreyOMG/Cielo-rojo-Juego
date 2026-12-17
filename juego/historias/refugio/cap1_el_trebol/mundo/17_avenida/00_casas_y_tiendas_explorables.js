// ═══ CAP 1 · MUNDO · avenida · 00/02 ═══ contiene: HOME_REAL_LIGHTS, furnishHome (casas y tiendas explorables, v121) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- v121 · CASAS Y TIENDAS EXPLORABLES ----------
    // Seis locales de la avenida con entrada, varios cuartos, muebles, TV, gente y cosas escondidas (cajas de botín).
    // enterShop arma el cascarón (paredes, puerta, fachada, techo); acá se amuebla por dentro según o.home.
    // Coordenadas locales: u = profundidad desde la fachada hacia adentro (0,3 = cara interior del frente), w = z relativo al centro del local.
    // Las cajas de botín se anotan en window.HOME_LOOT (las crea el inventario) y la gente en window.HOME_PEOPLE (la crea trama/17_vecinos_de_las_casas).
    const HOME_REAL_LIGHTS = true;   // true = cada casa/tienda lleva una luz real (se ven mejor); false = solo halos (más liviano para PCs/celulares flojos)
    function furnishHome(o, X, T, D, iz0, iz1, CH, ry) {
      const zc = o.zc, dir = o.dir, hw = o.len / 2, UB = T + D;   // UB: cara interior del fondo
      const WOOD = 0x7a5232, DARK = 0x2a2f38, WHITE = 0xeeeeea, CLOTH = [0xb5524a, 0x4f7fb0, 0x5a9a6a, 0xd7a93a, 0x8a5aa6];
      window.HOME_LOOT = window.HOME_LOOT || []; window.HOME_PEOPLE = window.HOME_PEOPLE || [];
      const _c0 = colliders.length;   // v129: todo lo que se agrega desde acá es de la planta baja (no frena a quien está arriba)
      // caja por rangos: u0..u1 (profundidad), w0..w1 (ancho), y0..y1 (altura)
      const bx = (u0, u1, w0, w1, y0, y1, c, sol) => {
        const du = u1 - u0, dw = w1 - w0, h = y1 - y0; if (du < 0.01 || dw < 0.01 || h < 0.01) return null;
        return box(du, h, dw, c, X((u0 + u1) / 2), (y0 + y1) / 2, zc + (w0 + w1) / 2, { t: 0.012, solid: !!sol });
      };
      const wall = (c) => c || 0xe9e4d8;
      // tabique a profundidad u (cruza el ancho) con vanos [w0,w1]
      const wallU = (u, a, b, gaps, c) => { let p = a; gaps.forEach(([g0, g1]) => { bx(u - 0.08, u + 0.08, p, g0, 0, CH, wall(c), true); bx(u - 0.08, u + 0.08, g0, g1, 2.25, CH, wall(c), false); hingeDoor(X(u), zc + (g0 + g1) / 2, 'z', g1 - g0 - 0.04, [dir, 0], 'la puerta', { color: o.home === 'abandonada' ? 0x4a3a2a : 0x8a5a3a }); p = g1; }); bx(u - 0.08, u + 0.08, p, b, 0, CH, wall(c), true); };
      // tabique a ancho w (corre a lo hondo) con vanos [u0,u1]
      const wallW = (w, a, b, gaps, c) => { let p = a; gaps.forEach(([g0, g1]) => { bx(p, g0, w - 0.08, w + 0.08, 0, CH, wall(c), true); bx(g0, g1, w - 0.08, w + 0.08, 2.25, CH, wall(c), false); p = g1; }); bx(p, b, w - 0.08, w + 0.08, 0, CH, wall(c), true); };
      // ---- muebles ----
      const sofa = (u, w, fc, col) => {   // fc = +1 mira hacia el fondo, -1 mira hacia la calle
        bx(u - 0.42, u + 0.42, w - 0.95, w + 0.95, 0.08, 0.46, col, true);
        if (fc > 0) bx(u - 0.42, u - 0.2, w - 0.95, w + 0.95, 0.46, 0.98, col, false); else bx(u + 0.2, u + 0.42, w - 0.95, w + 0.95, 0.46, 0.98, col, false);
        bx(u - 0.42, u + 0.42, w - 1.05, w - 0.9, 0.46, 0.7, col, false); bx(u - 0.42, u + 0.42, w + 0.9, w + 1.05, 0.46, 0.7, col, false);
      };
      const table = (u, w, lu, lw, c) => { bx(u - lu / 2, u + lu / 2, w - lw / 2, w + lw / 2, 0.68, 0.76, c || WOOD, true); bx(u - lu / 2 + 0.1, u + lu / 2 - 0.1, w - lw / 2 + 0.1, w + lw / 2 - 0.1, 0, 0.68, 0x4a3320, false); };
      const chair = (u, w, col) => { bx(u - 0.2, u + 0.2, w - 0.2, w + 0.2, 0, 0.46, col || WOOD, true); };
      const bed = (u0, w0, wd, sheet) => { bx(u0, u0 + 2.0, w0, w0 + wd, 0.12, 0.48, WOOD, true); bx(u0 + 0.05, u0 + 1.95, w0 + 0.05, w0 + wd - 0.05, 0.48, 0.64, sheet, false); bx(u0 + 1.55, u0 + 1.92, w0 + 0.12, w0 + wd - 0.12, 0.64, 0.78, WHITE, false); };
      const wardrobe = (u0, u1, w0, w1) => { bx(u0, u1, w0, w1, 0, 2.15, 0x6b4a2b, true); bx(u0 - 0.01, u0 + 0.01, (w0 + w1) / 2 - 0.02, (w0 + w1) / 2 + 0.02, 0.2, 1.9, 0x2a1d10, false); };
      const counter = (u0, u1, w0, w1, top) => { bx(u0, u1, w0, w1, 0, 0.88, 0x9a8670, true); bx(u0, u1, w0, w1, 0.88, 0.94, top || 0xd8d4c8, false); };
      const fridge = (u0, u1, w0, w1) => { bx(u0, u1, w0, w1, 0, 1.85, WHITE, true); bx(u0 - 0.02, u0, (w0 + w1) / 2 - 0.03, (w0 + w1) / 2 + 0.03, 0.9, 1.4, 0x8d9096, false); };
      const plant = (u, w) => { const p = Toon.make(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), 0x8a5a3a, 0.02); p.position.set(X(u), 0.16, zc + w); scene.add(p); const l = Toon.make(new THREE.SphereGeometry(0.34, 8, 6), 0x3f8a4a, 0.03); l.position.set(X(u), 0.68, zc + w); l.scale.y = 1.25; scene.add(l); };
      const rug = (u0, u1, w0, w1, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(u1 - u0, w1 - w0), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(X((u0 + u1) / 2), 0.1, zc + (w0 + w1) / 2); scene.add(m); };
      // estante con productos en las dos caras (o en una): pu0..pu1 a lo hondo, w centro, wd grosor
      const shelf = (u0, u1, w, wd, faces, seed, cols) => {
        bx(u0, u1, w - wd / 2, w + wd / 2, 0, 1.95, 0x6b4a2b, true);
        const cc = cols || [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e0d0];
        const n = Math.max(2, Math.floor((u1 - u0 - 0.2) / 0.4));
        faces.forEach((fc, k) => [0.3, 0.85, 1.4].forEach((y, j) => { for (let i = 0; i < n; i++) bx(u0 + 0.12 + i * ((u1 - u0 - 0.4) / Math.max(1, n - 1)), u0 + 0.12 + i * ((u1 - u0 - 0.4) / Math.max(1, n - 1)) + 0.3, w + fc * (wd / 2 + 0.12) - 0.13, w + fc * (wd / 2 + 0.12) + 0.13, y, y + 0.34, cc[(i + j + k + seed) % cc.length], false); }));
      };
      // estante contra el fondo: largo a lo ancho (w0..w1), pegado a la profundidad u, productos hacia la sala
      const shelfW = (w0, w1, u, ud, seed) => {
        bx(u, u + ud, w0, w1, 0, 1.95, 0x6b4a2b, true);
        const cc = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e0d0], n = Math.max(2, Math.floor((w1 - w0 - 0.2) / 0.4));
        [0.3, 0.85, 1.4].forEach((y, j) => { for (let i = 0; i < n; i++) { const w = w0 + 0.12 + i * ((w1 - w0 - 0.4) / Math.max(1, n - 1)); bx(u - 0.26, u - 0.02, w, w + 0.3, y, y + 0.34, cc[(i + j + seed) % cc.length], false); } });
      };
      // televisor sobre mueble: u,w; fc: -1 mira a la calle, +1 mira al fondo; s: escala
      const tv = (u, w, fc, s) => {
        s = s || 1; const du = 0.22;
        bx(u - du, u + du, w - 0.55 * s, w + 0.55 * s, 0, 0.5, WOOD, true);
        bx(u - 0.07, u + 0.07, w - 0.5 * s, w + 0.5 * s, 0.5, 0.5 + 0.55 * s, 0x15171b, false);
        const st = canvasTex(64, 40, (g, cw, ch) => { for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) { const v = 90 + Math.floor(Math.random() * 120); g.fillStyle = 'rgb(' + (v - 30) + ',' + v + ',' + Math.min(255, v + 40) + ')'; g.fillRect(x, y, 2, 2); } });
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.92 * s, 0.5 * s), new THREE.MeshBasicMaterial({ map: st }));
        sc.position.set(X(u + fc * 0.075), 0.5 + 0.28 * s, zc + w); sc.rotation.y = fc < 0 ? ry : ry + Math.PI; scene.add(sc);
        Lighting.halo(X(u + fc * 0.9), 0.95, zc + w, { color: 0x7fb8ff, size: 2.8, power: 0.32, flick: 'fluo', tag: 'tv' });
      };
      const loot = (u, w, items, hidden) => window.HOME_LOOT.push({ x: X(u), z: zc + w, items: items, hidden: hidden !== false });
      const person = (u, w, p) => window.HOME_PEOPLE.push(Object.assign({ x: X(u), z: zc + w, yaw: dir > 0 ? -Math.PI / 2 : Math.PI / 2, turn: true, expr: 'worried' }, p));
      const boxes = (u, w, n) => { for (let i = 0; i < n; i++) { bx(u + (i % 2) * 0.05, u + 0.45 + (i % 2) * 0.05, w - 0.25, w + 0.25, i * 0.38, i * 0.38 + 0.38, i % 2 ? 0xc9985a : 0xb4854a, i === 0); } };
      const NOTE = {
        mercado: 'NOTA · «Cerramos a las 6. Las luces del barrio parpadean y la gente no vuelve. No salgan de noche. — Hernán»',
        casa: 'NOTA · «Mañana nos vamos con los de arriba. Dejé comida debajo de la cama. Si volvemos tarde, no abran.»',
        abuela: 'NOTA · «Nena, si venís a buscarme: las sombras odian la luz. Dejé las velas prendidas en la pieza del fondo.»',
        vieja: 'NOTA · «Esto no es de la casa. Lo escondí yo, detrás del armario. Si lo encontraste, suerte. Quedan pocos.»',
      };
      window.HOME_NOTES = Object.assign(window.HOME_NOTES || {}, NOTE);
      switch (o.home) {
        case 'market': {   // MINIMARKET: góndolas, caja, depósito al fondo con rincones escondidos
          [-2.6, -0.3, 2.0].forEach((w, i) => shelf(1.9, 5.8, w, 0.7, [-1, 1], i));
          shelf(1.9, 5.8, -hw + 0.28, 0.5, [1], 3);   // v129: el estante de la derecha se quitó, ahí sube la escalera
          counter(0.9, 1.5, -4.4, -2.3, o.accent); bx(0.95, 1.2, -3.6, -3.2, 0.94, 1.14, DARK, false); tv(1.2, -4.0, -1, 0.5);
          wallU(7.0, -hw, hw, [[-1.6, -0.2]]);
          shelfW(-4.6, -1.4, UB - 0.5, 0.5, 1); shelfW(1.0, 4.0, UB - 0.5, 0.5, 2);
          boxes(8.0, 4.7, 4); boxes(8.1, -4.9, 3); bx(7.9, 8.5, 2.4, 3.9, 0, 0.14, 0x8a6a45, false);   // cajas apiladas y una tarima
          loot(8.9, 4.75, ['municion', 'agua', 'pan']); loot(7.45, -4.85, ['nota_mercado', 'atun', 'galletas']);
          person(1.9, -3.7, { name: 'Don Hernán', skin: 0xd9a07a, shirt: 0xf4f4f4, pants: 0x2b3a67, hair: 'bald', hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0x9a9a9a, badge: 'ENCARGADO', sub: '#ffe0b3', lines: ['No tengo nada de plata para dar, solo comida.', 'Si vas a buscar algo, mirá bien el depósito. Yo escondí cosas.', 'Se fueron todos… yo me quedo cuidando el negocio.', 'De noche no abro. La luz de la góndola es lo único que me calma.'] });
          break;
        }
        case 'casa': {   // CASA FAMILIAR: living con TV, cocina y dormitorio
          rug(1.0, 3.6, -1.2, 2.0, 0x7b3f3f); sofa(2.3, 0.4, 1, CLOTH[1]); table(3.3, 0.4, 0.9, 0.55, 0x6b4a2b); tv(4.38, 0.4, -1, 1.1);
          table(1.9, -3.6, 1.6, 0.9, WOOD); [-0.9, 0.9].forEach((d) => { chair(1.9 + d, -4.3, CLOTH[2]); chair(1.9 + d, -2.9, CLOTH[2]); }); plant(0.7, -4.9);
          wallU(4.7, -hw, 3.85, [[-4.15, -3.05], [2.75, 3.85]]); wallW(0, 4.78, UB, []);   // v129: a la derecha del tabique queda libre la escalera (w 3,9..5,2)
          counter(8.5, UB, -5.1, -1.2); fridge(8.5, UB, -0.95, -0.15); table(6.5, -3.0, 1.2, 0.8, 0xb59a6a); chair(6.5, -2.2, CLOTH[0]);
          bed(7.2, 3.4, 1.5, CLOTH[4]); bx(8.5, 9.1, 2.6, 3.25, 0, 0.55, WOOD, true); wardrobe(5.1, 6.4, 0.2, 0.8); tv(5.3, 2.0, 1, 0.7);
          loot(7.7, -4.9, ['agua', 'pan', 'atun']); loot(8.9, 1.2, ['municion', 'nota_casa']);
          person(7.2, -2.3, { name: 'Doña Elvira', scale: 0.94, skin: 0xf0b090, shirt: 0xc7664a, skirt: 0x5b4a6e, hair: 'bun', hairColor: 0xe4e4e4, sub: '#ffd2c0', lines: ['Mi marido salió a buscar agua… ya pasaron dos días.', 'Revisá el dormitorio, hay una caja detrás de la cama.', 'Cierren bien la puerta cuando se vayan, por favor.', 'Anoche se oían cosas en la avenida. No me animo a mirar.'] });
          break;
        }
        case 'ferre': {   // FERRETERÍA: pasillos largos, mostrador y depósito
          shelf(1.2, 6.4, -hw + 0.28, 0.5, [1], 0, [0x2f5f9a, 0xd24a43, 0xf2c230, 0x8d9096]); shelf(2.3, 5.3, 0, 0.7, [-1, 1], 2, [0x3f9b6a, 0xf2c230, 0x8d9096, 0xd24a43]);
          counter(0.9, 1.5, -2.9, -1.1, o.accent); bx(1.0, 1.25, -2.2, -1.8, 0.94, 1.14, DARK, false);
          wallU(7.0, -hw, hw, [[-0.7, 0.7]]);
          boxes(8.0, -2.9, 5); boxes(8.0, 2.9, 4); [[7.5, -1.5], [7.7, 1.6]].forEach(([u, w]) => { const c = Toon.make(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10), 0xd24a43, 0.02); c.position.set(X(u), 0.17, zc + w); scene.add(c); });
          loot(8.9, -2.85, ['municion', 'municion']); loot(7.4, 2.95, ['botiquin']);
          person(8.1, 0.2, { name: 'Don Chucho', skin: 0xc68a5c, shirt: 0xd9892f, pants: 0x3a3a48, hair: 'short', hairColor: 0x2a1c12, glasses: true, sub: '#ffd9a0', lines: ['¡Shhh! Hablá bajo. Hace un rato pasaron por la vereda.', 'Todo lo que sirve está en el depósito. Llevate lo que quieras.', 'Si ves una sombra, no la mires fijo. Eso las atrae.'] });
          break;
        }
        case 'abuela': {   // CASA DE LA ABUELA: living con TV, pieza y baño
          rug(0.9, 3.4, -3.0, 1.0, 0x6a4d7c); tv(4.38, -2.5, -1, 1.0); sofa(2.7, -2.1, 1, CLOTH[3]); table(3.5, -2.1, 0.8, 0.5, 0x6b4a2b); plant(0.7, -2.9);
          wallU(4.7, -hw, 1.8, [[-1.8, -0.6], [0.6, 1.8]]); wallW(0, 4.78, UB, []);   // v129: escalera a la derecha (w 1,9..3,2)
          bed(6.6, -2.9, 1.4, CLOTH[0]); wardrobe(5.1, 6.3, -3.1, -2.2); bx(8.4, 9.0, -0.65, -0.1, 0, 0.55, WOOD, true);
          bx(8.3, UB, 0.35, 1.5, 0, 0.55, 0xeeeeea, true); bx(6.3, 6.9, 0.5, 1.0, 0, 0.42, 0xeeeeea, true); bx(7.0, 7.4, 3.0, 3.18, 0.9, 1.0, 0xdfe6ea, false); bx(7.0, 7.5, 2.8, 3.2, 0, 0.8, 0xeeeeea, true);
          loot(8.9, -2.85, ['galletas', 'cereal', 'nota_abuela']); loot(8.9, 2.9, ['botiquin', 'municion']);
          person(3.3, -0.2, { name: 'Abuela Nena', scale: 0.9, skin: 0xf0b090, shirt: 0x9a6bb0, skirt: 0x4a4a5e, hair: 'bun', hairColor: 0xf4f4f4, bigNose: true, sub: '#e6d3ff', lines: ['Ay, mijo, ¿vos sos el del supermercado?', 'Yo no me muevo de mi casa. Acá tengo mis cosas y mis velas.', 'Hay una cajita en el baño, detrás de la bañera, para quien la necesite.', 'La luz las espanta, acordate. Siempre una vela prendida.'] });
          break;
        }
        case 'consultorio': {   // CONSULTORIO: recepción con TV y dos salas de examen
          counter(1.4, 2.0, -3.1, -0.6, 0xcfd6d2); bx(1.5, 1.85, -2.2, -1.6, 0.94, 1.12, DARK, false); [2.6, 3.4].forEach((u) => chair(u, -0.2, 0x2f6fd6));
          tv(4.38, -2.5, -1, 0.8); plant(0.7, -2.9);
          wallU(4.7, -hw, 1.8, [[-1.8, -0.6], [0.6, 1.8]]); wallW(0, 4.78, UB, []);   // v129: escalera a la derecha (w 1,9..3,2)
          bed(6.4, -2.5, 1.1, 0xcfd6d2); bed(6.4, 1.4, 1.1, 0xcfd6d2); bx(5.1, 5.9, -3.1, -2.4, 0, 1.3, 0xcfd6d2, true); bx(6.5, 7.3, 2.65, 3.15, 0, 1.3, 0xcfd6d2, true);
          loot(8.9, -2.9, ['botiquin', 'botiquin']); loot(8.9, 2.9, ['municion', 'agua']);
          person(2.9, -1.8, { name: 'Dra. Mena', skin: 0xd9a07a, shirt: 0xf4f4f4, pants: 0x2f6fd6, hair: 'bun', hairColor: 0x2a1c12, glasses: true, badge: 'DOCTORA', sub: '#c9f1ff', lines: ['No tengo pacientes desde ayer… ni colegas.', 'En las salas de atrás quedaron botiquines. Servite.', 'Si te sentís mal, comé algo y descansá. La mente también se enferma.'] });
          break;
        }
        case 'abandonada': {   // CASA ABANDONADA: oscura, revuelta, con un cuarto escondido al fondo
          bx(1.0, 1.9, -2.4, -0.6, 0, 0.5, 0x5a4a38, true); bx(2.6, 3.4, 0.4, 1.0, 0, 0.5, 0x5a4a38, true); boxes(1.3, -2.8, 3); bx(3.8, 4.6, -3.0, -2.4, 0.0, 0.9, 0x4a3a2a, true);
          [[1.5, 1.6], [3.3, -1.2], [4.2, 0.6]].forEach(([u, w], i) => bx(u, u + 0.7, w, w + 0.18, 0.02, 0.05, 0x6b4a2b, false));
          wallU(5.5, -hw, 1.9, [[-2.2, -1.0]]);   // v129: la escalera pasa por la derecha
          bx(6.0, 8.0, 0.4, 1.4, 0.0, 0.2, 0x7a6a58, true); bx(6.2, 6.8, -0.9, -0.2, 0, 1.0, 0x6b4a2b, true);
          wardrobe(6.0, 7.2, -3.2, -2.4); boxes(8.0, 2.8, 4); bx(8.2, UB, -2.0, -1.2, 0, 1.2, 0x4a3a2a, true);
          Lighting.halo(X(7.5), 0.9, zc + 0.9, { color: 0xffa040, size: 3.0, power: 0.4, flick: 'fire', tag: 'vela' });
          loot(8.9, 2.95, ['municion', 'municion', 'botiquin']); loot(8.9, -2.85, ['nota_vieja', 'atun', 'agua']);
          break;
        }
        default: break;
      }
      // v129: lo de la planta baja no frena a quien está arriba; después se arma la puerta de entrada y el piso de arriba
      for (let i = _c0; i < colliders.length; i++) if (colliders[i].y1 === undefined && colliders[i].y0 === undefined) colliders[i].y1 = CH;
      {
        const fw = o.doorW || 1.4, openStart = o.home === 'market' || o.home === 'ferre' || o.home === 'consultorio';
        const fc = { market: 0x6c7a8a, ferre: 0x5a5f66, consultorio: 0xcfd6d2, abandonada: 0x4a3a2a }[o.home] || 0x8a5a3a, gl = o.home === 'market' || o.home === 'consultorio';
        if (fw > 1.7) [-1, 1].forEach((sg) => hingeDoor(X(T / 2), o.doorZ + sg * fw / 4, 'z', fw / 2 - 0.03, [dir, 0], 'la puerta', { color: fc, glass: gl, open: openStart }));
        else hingeDoor(X(T / 2), o.doorZ, 'z', fw - 0.05, [dir, 0], 'la puerta', { color: fc, glass: gl, open: openStart });
      }
      if (o.up && HOME_STAIRS[o.home]) furnishUp(o, X, T, D, iz0, iz1, CH, ry, HOME_STAIRS[o.home]);
    }
