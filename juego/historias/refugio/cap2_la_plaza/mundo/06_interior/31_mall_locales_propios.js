// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 31) ═══ contiene: mallLookOf, mallLookRoom (v199 · los locales «genéricos» del mall (los 53 que antes compartían el mismo cuarto: mostrador + cajas) ahora tienen interior propio por nombre: moda, zapatería, juguetes, heladería, librería, óptica, celulares, café, deportes, banco, cine (taquilla, dulcería, lobby), gimnasio, bolera, hogar, conveniencia, lavandería, bodega y taller) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v199 · LOCALES PROPIOS. mallShops (02_) sigue clasificando estos cuartos como kind 'shop' (gente, misiones y pruebas no cambian); lo único que cambia es el amoblado.
    //  Marco del cuarto: a = lado (−4…4; la puerta está en a = +2,15 y el carril a 1,2…3,0 queda libre) · v = fondo (0…5,3) · y = altura del CENTRO de la pieza.
    //  Zonas que se respetan: el vecino de los locales «shop» está en (a −1,8 · v 1,8) · las misiones dejan fusibles, cobijas, latas y la batería en TALLER, LAVANDERÍA y BODEGA
    //  en a 2,1…3,7 · v 2,0…3,8: ahí no va ningún mueble sólido.
    //  h = { P, GL, SPH, CYL, SOL, pk, i, k }: P(w,h,d,color,a,y,v,sólido) · GL = igual pero emisivo (luz «encendida») · SPH(r,color,a,y,v) · CYL(rArriba,rAbajo,alto,color,a,y,v) · SOL(w,d,a,v,alto) = colisión.
    // ============================================================
    function mallLookOf(name) {
      const T = [[/^MODA/, 'moda'], [/^ZAPATER/, 'zapatos'], [/^JUGUETES/, 'juguetes'], [/^HELADOS/, 'helados'], [/^LIBRER/, 'libros'], [/^ÓPTICA/, 'optica'], [/^CELULARES/, 'celulares'], [/^CAFÉ/, 'cafe'], [/^DEPORTES/, 'deportes'], [/^BANCO/, 'banco'],
        [/^CINE · TAQUILLA/, 'taquilla'], [/^CINE · DULCER/, 'dulceria'], [/^CINE/, 'cinelobby'], [/^GIMNASIO/, 'gimnasio'], [/^BOLERA/, 'bolera'], [/^HOGAR/, 'hogar'], [/^TIENDA DE CONV/, 'conveniencia'], [/^LAVANDER/, 'lavanderia'], [/^BODEGA/, 'bodega'], [/^TALLER/, 'taller']];
      for (let q = 0; q < T.length; q++) if (T[q][0].test(name)) return T[q][1];
      return null;
    }
    function mallLookRoom(look, h) {
      const { P, GL, SPH, CYL, SOL, pk, i, k } = h;
      const COL = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0x8b4fc7, 0xe8e4da, 0xc8a05a], WOOD = 0x8a6a3a, STEEL = 0xb8bcc4, DARK = 0x23262c, CREAM = 0xe8dcc8;
      const cc = (n) => COL[(((n + i + k) % 7) + 7) % 7];
      // mostrador con tapa; estante de pared con mercadería en filas; riel de ropa; maniquí; banquito; alfombra
      const counter = (a, v, w, body, top, d) => { d = d || 0.7; P(w, 0.9, d, body, a, 0.45, v, true); P(w + 0.1, 0.07, d + 0.1, top, a, 0.94, v); };
      const shelf = (a, v, w, hh, items, rows, frame) => { P(w, hh, 0.5, frame || 0x7a6a58, a, hh / 2, v, true); const n = Math.max(2, Math.floor(w / 0.45)); for (let r = 0; r < rows; r++) for (let q = 0; q < n; q++) P(0.32, 0.28, 0.28, pk(items, r * 9 + q + i), a - w / 2 + 0.3 + q * (w - 0.6) / (n - 1), 0.4 + r * (hh - 0.4) / rows, v - 0.2); };
      const rack = (a, v, n, cols) => { P(1.5, 0.04, 0.04, STEEL, a, 1.55, v); [-0.7, 0.7].forEach((x) => P(0.04, 1.55, 0.04, STEEL, a + x, 0.78, v)); for (let q = 0; q < n; q++) P(0.16, 0.85, 0.05, pk(cols || COL, q * 3 + i), a - 0.6 + q * 1.2 / (n - 1), 1.08, v); SOL(1.5, 0.45, a, v, 1.6); };
      const mann = (a, v, c, c2) => { CYL(0.15, 0.19, 0.7, c, a, 0.85, v); CYL(0.15, 0.11, 0.35, c2 || 0x2a2e3a, a, 0.33, v); SPH(0.11, CREAM, a, 1.38, v); CYL(0.25, 0.25, 0.04, 0x222222, a, 0.03, v); SOL(0.5, 0.5, a, v, 1.5); };
      const stool = (a, v, c) => { CYL(0.18, 0.18, 0.06, c, a, 0.66, v); CYL(0.03, 0.03, 0.62, STEEL, a, 0.32, v); SOL(0.4, 0.4, a, v, 0.7); };
      const rug = (a, v, w, d, c) => P(w, 0.03, d, c, a, 0.05, v);
      const reg = (a, v) => { P(0.34, 0.22, 0.3, DARK, a, 1.08, v); GL(0.24, 0.12, 0.02, 0x7dffb0, a, 1.22, v - 0.12); };
      const box = (a, v, c, n) => { for (let q = 0; q < (n || 1); q++) P(0.5, 0.32, 0.4, c, a, 0.16 + q * 0.32, v); SOL(0.55, 0.45, a, v, 0.35 * (n || 1)); };
      const barrel = (a, v, c) => { CYL(0.3, 0.3, 0.9, c, a, 0.45, v); CYL(0.31, 0.31, 0.05, 0x14161a, a, 0.7, v); SOL(0.65, 0.65, a, v, 0.95); };
      const lamp = (a, v, c) => { CYL(0.03, 0.04, 1.5, STEEL, a, 0.75, v); CYL(0.16, 0.2, 0.22, c, a, 1.55, v); GL(0.14, 0.05, 0.14, 0xfff1c8, a, 1.43, v); };

      if (look === 'moda') {
        shelf(-1.0, 5.0, 5.6, 2.0, COL, 4); rack(-2.9, 3.7, 6); rack(-0.7, 3.7, 6); mann(-3.4, 0.7, cc(1)); mann(-3.5, 2.3, cc(4), 0x5a4a3a);
        counter(3.4, 4.4, 0.8, WOOD, CREAM, 1.3); reg(3.4, 4.1); rug(-1.5, 2.8, 2.6, 1.6, 0x6a3a4a); GL(0.04, 1.5, 0.8, 0x9fb8c8, -3.92, 1.2, 2.6);
      } else if (look === 'zapatos') {
        shelf(-1.0, 5.0, 5.6, 2.2, [0xc2342d, 0x1f2a44, 0xe8e4da, 0x2a2a30, 0xe08a1e, 0x6a3a1a], 5); CYL(0.6, 0.65, 0.35, CREAM, -2.8, 0.18, 3.4); SOL(1.3, 1.3, -2.8, 3.4, 0.4);
        for (let q = 0; q < 3; q++) P(0.3, 0.12, 0.13, cc(q * 2), -2.8 + Math.cos(q * 2.1) * 0.3, 0.42, 3.4 + Math.sin(q * 2.1) * 0.3);
        P(1.8, 0.45, 0.5, WOOD, -0.6, 0.23, 3.0, true); P(0.34, 0.03, 0.14, STEEL, -0.2, 0.47, 3.0); box(3.4, 4.8, 0x6a3a1a, 3); box(3.4, 4.3, 0x8a5a2a, 2); rug(-1.2, 2.6, 2.6, 1.4, 0x8a6a4a);
      } else if (look === 'juguetes') {
        shelf(-1.2, 5.0, 5.2, 2.0, COL, 4, 0x2f6fd6); SPH(0.5, 0xb07a4a, -3.0, 0.6, 3.9); SPH(0.34, 0xb07a4a, -3.0, 1.35, 3.9); SPH(0.12, 0xb07a4a, -3.22, 1.62, 3.9); SPH(0.12, 0xb07a4a, -2.78, 1.62, 3.9); SOL(1.0, 1.0, -3.0, 3.9, 1.7);
        for (let q = 0; q < 3; q++) for (let t = 0; t < 3 - q; t++) P(0.28, 0.28, 0.28, cc(q * 3 + t), -1.2 + t * 0.3 + q * 0.15, 0.14 + q * 0.28, 3.6);
        SOL(0.9, 0.3, -1.0, 3.6, 0.9); [0xf2c230, 0xc2342d, 0x2f6fd6, 0x1f8f4e].forEach((c, q) => P(0.8, 0.03, 0.8, c, -2.4 + (q % 2) * 0.8 + 0.4, 0.04, 1.0 + (q > 1 ? 0.8 : 0)));
        [-3.5, 0.2].forEach((a, q) => { P(0.01, 1.3, 0.01, 0xf4f0e6, a, 2.3, 4.2); SPH(0.17, cc(q + 2), a, 3.0, 4.2); });
      } else if (look === 'helados') {
        counter(-0.9, 3.7, 3.6, 0xfff0f6, 0xd94a8a); P(3.5, 0.28, 0.55, 0xbfe6f2, -0.9, 1.1, 3.7); for (let q = 0; q < 6; q++) CYL(0.12, 0.1, 0.16, [0xf4d0d0, 0xc8903a, 0x7a4a2a, 0xf2e04a, 0x7dd6a0, 0x8a5acc][q], -2.4 + q * 0.3, 1.18, 3.7);
        GL(2.4, 1.0, 0.05, 0xff8fbf, -0.9, 2.4, 5.25); P(2.6, 1.2, 0.04, 0xffffff, -0.9, 2.4, 5.27); [-3.0, -2.0].forEach((a) => stool(a, 2.7, 0xd94a8a));
        CYL(0.02, 0.3, 0.8, 0xd9a24a, -3.4, 0.5, 4.8); SPH(0.32, 0xf4d0d0, -3.4, 1.05, 4.8); SPH(0.07, 0xc2342d, -3.4, 1.4, 4.8); SOL(0.7, 0.7, -3.4, 4.8, 1.3); P(4.0, 0.03, 1.2, 0xf4b6cf, -0.9, 0.04, 2.5);
      } else if (look === 'libros') {
        shelf(-2.2, 5.0, 3.4, 2.3, [0x6a2a2a, 0x2a4a6a, 0x3a5a3a, 0xc8a05a, 0x4a3a2a, 0x8a4a2a], 5, 0x5a3a1a); shelf(0.6, 5.0, 1.6, 2.3, [0x2a4a6a, 0x6a2a2a, 0xe8e4da], 5, 0x5a3a1a);
        shelf(-3.5, 3.0, 2.2, 1.7, [0x3a5a3a, 0xc8a05a, 0x6a2a2a, 0x2a4a6a], 3, 0x5a3a1a); P(1.4, 0.8, 0.9, 0x8a5a32, 0.1, 0.4, 3.3, true); for (let q = 0; q < 3; q++) for (let t = 0; t < 3; t++) P(0.3, 0.05, 0.22, cc(q + t * 2), -0.3 + q * 0.4, 0.83 + t * 0.05, 3.3);
        P(0.9, 0.45, 0.9, 0x8a2a1a, -2.6, 0.23, 2.5, true); P(0.9, 0.55, 0.2, 0x8a2a1a, -2.6, 0.7, 2.95); SOL(0.9, 0.9, -2.6, 2.5, 0.8); lamp(-3.6, 2.6, 0xf2e3b0);
      } else if (look === 'optica') {
        P(5.6, 1.6, 0.06, 0xeef2f6, -0.8, 1.3, 5.25); for (let r = 0; r < 2; r++) for (let q = 0; q < 8; q++) P(0.3, 0.09, 0.04, [0x14161a, 0xc2342d, 0x2f6fd6, 0x8a5a32][(q + r + i) % 4], -3.2 + q * 0.62, 0.9 + r * 0.55, 5.18);
        [-2.8, -1.1].forEach((a) => { P(1.4, 0.9, 0.6, 0x1f4f7a, a, 0.45, 3.3, true); P(1.4, 0.06, 0.6, 0xbfe6f2, a, 0.93, 3.3); for (let q = 0; q < 4; q++) P(0.26, 0.07, 0.04, cc(q), a - 0.5 + q * 0.33, 1.0, 3.3); });
        P(0.8, 0.2, 0.8, 0x2a4a6a, -3.2, 0.3, 4.4); P(0.7, 0.5, 0.15, 0x2a4a6a, -3.2, 0.65, 4.8); P(0.3, 0.05, 0.05, STEEL, -3.0, 1.3, 4.4); SOL(0.9, 0.9, -3.2, 4.5, 0.9); GL(0.7, 1.0, 0.03, 0xf4f4f4, 0.8, 2.0, 5.2); for (let q = 0; q < 5; q++) P(0.5 - q * 0.07, 0.06, 0.02, 0x14161a, 0.8, 2.35 - q * 0.17, 5.17);
      } else if (look === 'celulares') {
        for (let q = 0; q < 5; q++) { P(0.9, 0.7, 0.05, 0x101216, -3.0 + q * 1.25, 1.9, 5.2); GL(0.8, 0.6, 0.02, [0x3a8fd6, 0x34e0ff, 0xff4fd8, 0x7dff6a, 0xf2c230][q], -3.0 + q * 1.25, 1.9, 5.16); }
        [[-2.4, 3.2, 2.6], [-1.6, 4.3, 2.8]].forEach(([a, v, w]) => { counter(a, v, w, 0xdfe3e8, 0xbfe6f2, 0.8); for (let q = 0; q < Math.floor(w / 0.5); q++) P(0.14, 0.03, 0.26, DARK, a - w / 2 + 0.3 + q * 0.5, 1.0, v); });
        P(0.6, 1.5, 0.5, DARK, 3.45, 0.75, 4.8, true); GL(0.4, 0.3, 0.02, 0x34e0ff, 3.45, 1.2, 4.54); SOL(0.6, 0.5, 3.45, 4.8, 1.5);
      } else if (look === 'cafe') {
        counter(-1.4, 4.1, 4.6, 0x5a3a1f, 0xe8dcc8, 0.8); P(0.6, 0.4, 0.4, STEEL, -0.6, 1.2, 4.1); P(0.7, 0.05, 0.5, DARK, -0.6, 1.0, 4.1); for (let q = 0; q < 5; q++) P(0.1, 0.1, 0.1, q % 2 ? 0xc2342d : 0xf4f0e6, -2.9 + q * 0.3, 1.03, 4.0); reg(-3.2, 4.1);
        P(5.2, 1.5, 0.3, 0x3a2a1a, -1.0, 1.6, 5.15); for (let q = 0; q < 8; q++) P(0.2, 0.3, 0.15, [0x5a3a1f, 0xc2342d, 0x2a6a38][q % 3], -3.1 + q * 0.62, 1.4 + (q % 2) * 0.55, 5.0); GL(2.2, 0.9, 0.04, 0x1b2a22, -1.4, 2.65, 5.2); GL(1.6, 0.05, 0.02, 0xf4f0e6, -1.4, 2.95, 5.17);
        [[-3.1, 2.6], [0.3, 2.1]].forEach(([a, v], q) => { CYL(0.4, 0.4, 0.05, 0xe8dcc8, a, 0.75, v); CYL(0.04, 0.05, 0.72, STEEL, a, 0.36, v); SOL(0.8, 0.8, a, v, 0.8); stool(a - 0.7, v, 0xc2342d); stool(a + 0.7, v, 0xc2342d); });
        [-2.6, -0.4].forEach((a, q) => { P(0.01, 0.9, 0.01, STEEL, a, 3.0, 3.0); CYL(0.16, 0.22, 0.2, [0xc2342d, 0x2a6a38][q], a, 2.5, 3.0); });
      } else if (look === 'deportes') {
        shelf(-1.0, 5.0, 5.6, 2.2, [0xc2342d, 0x1f2a44, 0xf4f0e6, 0xe08a1e, 0x2a2a30], 4, 0x2a2f3a); rack(-3.0, 3.2, 6, [0xc2342d, 0x2f6fd6, 0xf2c230, 0x1f8f4e]);
        P(1.4, 0.9, 0.5, 0x2a2f3a, -0.4, 0.45, 3.6, true); for (let q = 0; q < 6; q++) P(0.15, 0.1, 0.1, 0x14161a, -0.9 + q * 0.2, 1.0, 3.6); for (let q = 0; q < 6; q++) P(0.15, 0.1, 0.1, 0x14161a, -0.9 + q * 0.2, 0.62, 3.6);
        CYL(0.45, 0.4, 0.6, 0x2a2e36, -3.3, 0.3, 1.0); SOL(0.9, 0.9, -3.3, 1.0, 0.6); [0xc2342d, 0xe08a1e, 0xf4f0e6, 0x2f6fd6].forEach((c, q) => SPH(0.18, c, -3.3 + (q % 2) * 0.2 - 0.1, 0.65, 1.0 + (q > 1 ? 0.2 : -0.1)));
        P(0.01, 1.4, 0.01, STEEL, 3.4, 3.0, 4.3); CYL(0.17, 0.17, 0.9, 0xc2342d, 3.4, 1.5, 4.3); P(1.6, 0.04, 0.7, 0x1f2a44, -1.8, 0.05, 2.3);
      } else if (look === 'banco') {
        P(4.4, 1.1, 0.6, 0x2a3a5a, -1.6, 0.55, 3.6, true); P(4.5, 0.06, 0.7, 0xd8cfba, -1.6, 1.13, 3.6); P(4.4, 0.8, 0.04, 0xbfe6f2, -1.6, 1.6, 3.5); [-2.6, -0.8].forEach((a) => { P(0.5, 0.03, 0.04, DARK, a, 1.1, 3.35); GL(0.3, 0.2, 0.02, 0x7dffb0, a, 1.35, 3.8); });
        P(1.8, 2.2, 0.3, 0x6a6f78, -2.0, 1.1, 5.1, true); P(0.6, 0.6, 0.06, STEEL, -2.0, 1.1, 4.92); P(0.05, 0.5, 0.05, 0xe0b020, -2.0, 1.1, 4.88); P(0.7, 1.9, 0.5, 0x1f4f3a, 3.4, 0.95, 4.7, true); GL(0.45, 0.35, 0.02, 0x7dffb0, 3.4, 1.4, 4.44);
        [[0.0, 1.0], [0.0, 2.4]].forEach(([a, v]) => P(0.06, 0.9, 0.06, 0xe0b020, a, 0.45, v)); P(0.02, 0.02, 1.4, 0xc2342d, 0.0, 0.85, 1.7); rug(-1.6, 2.2, 3.4, 1.0, 0x1f2a44);
      } else if (look === 'taquilla') {
        P(3.2, 1.1, 0.7, 0x7a1f2a, -1.6, 0.55, 3.5, true); P(3.3, 0.07, 0.8, 0xe0b020, -1.6, 1.14, 3.5); P(3.2, 0.9, 0.04, 0xbfe6f2, -1.6, 1.65, 3.4); GL(1.4, 0.3, 0.03, 0xff4040, -1.6, 2.3, 3.35); reg(-0.6, 3.6);
        [0xe0553a, 0x3a8fd6, 0xb06aff, 0x7dff6a].forEach((c, q) => { P(0.96, 1.36, 0.04, 0x14161a, -3.0 + q * 1.1, 1.9, 5.26); GL(0.86, 1.26, 0.02, c, -3.0 + q * 1.1, 1.9, 5.23); });
        [[-3.3, 2.0], [-3.3, 1.0]].forEach(([a, v]) => P(0.06, 0.9, 0.06, 0xe0b020, a, 0.45, v)); P(0.02, 0.02, 1.0, 0xc2342d, -3.3, 0.85, 1.5); P(4.4, 0.03, 2.2, 0x5a1220, -1.7, 0.05, 1.9);
      } else if (look === 'dulceria') {
        counter(-1.4, 3.9, 4.2, 0x7a1f2a, 0xe0b020, 0.8); P(4.0, 0.3, 0.6, 0xbfe6f2, -1.4, 1.1, 3.9); for (let q = 0; q < 10; q++) P(0.16, 0.12, 0.16, cc(q * 2), -3.0 + q * 0.34, 1.02, 3.9);
        P(0.8, 1.9, 0.7, 0xc2342d, -3.3, 0.95, 4.9, true); P(0.6, 0.9, 0.04, 0xf2e04a, -3.3, 1.3, 4.52); GL(0.5, 0.3, 0.02, 0xfff1c8, -3.3, 1.75, 4.5); P(0.6, 1.5, 0.5, DARK, 0.3, 0.75, 5.0, true); GL(0.4, 0.5, 0.02, 0xff4040, 0.3, 1.2, 4.74);
        GL(3.4, 0.7, 0.04, 0xf2c230, -1.4, 2.4, 5.25); for (let q = 0; q < 3; q++) P(0.9, 0.08, 0.02, 0x7a1f2a, -2.5 + q * 1.1, 2.4, 5.22);
      } else if (look === 'cinelobby') {
        P(1.9, 0.45, 0.55, 0x7a1626, -2.8, 0.23, 3.0, true); P(1.9, 0.5, 0.15, 0x7a1626, -2.8, 0.7, 3.3); P(1.9, 0.45, 0.55, 0x7a1626, -2.8, 0.23, 4.3, true); P(1.9, 0.5, 0.15, 0x7a1626, -2.8, 0.7, 4.6);
        [0xe0553a, 0x3a8fd6, 0xb06aff].forEach((c, q) => { P(1.0, 1.4, 0.04, 0x14161a, -3.0 + q * 1.5, 2.0, 5.26); GL(0.9, 1.3, 0.02, c, -3.0 + q * 1.5, 2.0, 5.23); });
        P(0.9, 1.8, 0.8, 0xe0553a, -0.4, 0.9, 4.8, true); P(0.7, 0.8, 0.04, 0xbfe6f2, -0.4, 1.3, 4.38); GL(0.6, 0.12, 0.02, 0xfff1c8, -0.4, 1.9, 4.38); rug(-1.6, 3.2, 3.4, 3.4, 0x5a1220); [[-0.3, 1.2], [-0.3, 2.4]].forEach(([a, v]) => P(0.06, 0.9, 0.06, 0xe0b020, a, 0.45, v));
      } else if (look === 'gimnasio') {
        GL(5.8, 1.8, 0.04, 0xbfd8e4, -0.6, 1.7, 5.27); for (let q = 0; q < 3; q++) { const a = -3.3 + q * 1.1; P(0.8, 0.2, 1.7, DARK, a, 0.2, 4.2, true); P(0.06, 1.1, 0.06, STEEL, a - 0.3, 0.8, 3.45); P(0.06, 1.1, 0.06, STEEL, a + 0.3, 0.8, 3.45); P(0.7, 0.3, 0.1, 0x14161a, a, 1.3, 3.42); GL(0.5, 0.2, 0.02, [0x34e0ff, 0x7dff6a, 0xff4fd8][q], a, 1.3, 3.36); }
        P(0.5, 0.45, 1.5, DARK, -2.4, 0.23, 2.9, true); P(1.8, 0.06, 0.06, STEEL, -2.4, 1.05, 2.4); P(0.1, 0.5, 0.5, DARK, -3.2, 0.8, 2.4); P(0.1, 0.5, 0.5, DARK, -1.6, 0.8, 2.4);
        P(1.6, 0.9, 0.5, 0x3a3f48, 0.2, 0.45, 4.9, true); for (let q = 0; q < 6; q++) P(0.15, 0.1, 0.1, 0x14161a, -0.4 + q * 0.2, 1.0, 4.9); P(1.6, 0.04, 0.7, 0xc2342d, -3.0, 0.05, 1.0);
      } else if (look === 'bolera') {
        [-3.0, -1.5].forEach((a, q) => { P(1.1, 0.03, 3.9, 0xc8a050, a, 0.05, 3.2); P(0.14, 0.05, 3.9, DARK, a - 0.62, 0.05, 3.2); P(0.14, 0.05, 3.9, DARK, a + 0.62, 0.05, 3.2); for (let r = 0; r < 4; r++) for (let t = 0; t <= r; t++) { P(0.1, 0.36, 0.1, 0xf4f0e6, a - r * 0.1 + t * 0.2, 0.25, 4.9 - r * 0.2); P(0.11, 0.05, 0.11, 0xc2342d, a - r * 0.1 + t * 0.2, 0.36, 4.9 - r * 0.2); } });
        GL(2.8, 0.6, 0.05, 0x34e0ff, -2.25, 2.6, 5.25); counter(3.45, 4.5, 0.8, WOOD, CREAM, 1.3); [0xc2342d, 0x2f6fd6, 0x7a3aa8].forEach((c, q) => SPH(0.11, c, 3.45, 1.06, 4.1 + q * 0.4)); for (let q = 0; q < 4; q++) P(0.14, 0.1, 0.3, cc(q), 3.9 - 0.9, 0.5, 4.8);
      } else if (look === 'hogar') {
        P(2.2, 0.45, 0.9, 0x6a8ac8, -2.4, 0.23, 4.0, true); P(2.2, 0.55, 0.2, 0x6a8ac8, -2.4, 0.72, 4.45); P(0.2, 0.3, 0.9, 0x5a7ab8, -3.4, 0.55, 4.0); P(0.2, 0.3, 0.9, 0x5a7ab8, -1.4, 0.55, 4.0); [-2.9, -1.9].forEach((a, q) => P(0.4, 0.4, 0.14, cc(q + 2), a, 0.7, 4.2));
        P(1.0, 0.4, 0.6, WOOD, -2.4, 0.2, 3.0, true); rug(-2.4, 3.2, 3.0, 2.2, 0x7a3a3a); P(1.6, 2.0, 0.4, 0x7a5a3a, -0.1, 1.0, 5.0, true); for (let q = 0; q < 3; q++) P(1.4, 0.04, 0.38, 0x5a3a1a, -0.1, 0.5 + q * 0.55, 4.98); lamp(-3.6, 2.8, 0xf2e3b0);
        [-3.0, -1.8].forEach((a, q) => { P(0.7, 0.9, 0.04, [0x2f6fd6, 0xc2342d][q], a, 2.1, 5.26); P(0.55, 0.75, 0.02, [0xf4d0d0, 0xf2e04a][q], a, 2.1, 5.23); }); P(1.2, 0.9, 0.5, 0x7a5a3a, 3.2, 0.45, 5.0, true);
      } else if (look === 'conveniencia') {
        P(5.4, 2.0, 0.6, 0x2a3a4a, -0.8, 1.0, 5.0, true); for (let q = 0; q < 5; q++) { GL(0.8, 1.6, 0.02, 0xbfeaff, -2.8 + q * 1.0, 1.0, 4.68); for (let r = 0; r < 3; r++) P(0.6, 0.18, 0.04, cc(q + r * 2), -2.8 + q * 1.0, 0.5 + r * 0.5, 4.64); }
        [-3.0, -1.5].forEach((a, q) => { P(0.5, 1.4, 2.2, 0x9aa3ad, a, 0.7, 3.5, true); for (let r = 0; r < 4; r++) for (let t = 0; t < 5; t++) P(0.12, 0.22, 0.28, cc(q + r + t), a - 0.28, 0.35 + r * 0.32, 2.7 + t * 0.4); });
        counter(-3.0, 0.9, 1.8, 0xdfe3e8, 0x2a2e36, 0.6); reg(-2.4, 0.9); P(0.4, 1.4, 0.5, 0xd64a3a, 3.55, 0.7, 1.0, true); for (let q = 0; q < 4; q++) P(0.05, 0.1, 0.4, cc(q), 3.3, 0.4 + q * 0.3, 1.0);
      } else if (look === 'lavanderia') {
        for (let q = 0; q < 5; q++) { const a = -3.2 + q * 0.95, c = q < 3 ? 0xe8e8ee : 0x9aa3ad; P(0.8, 1.0, 0.7, c, a, 0.5, 4.9, true); P(0.5, 0.5, 0.05, 0x2a3a4a, a, 0.6, 4.52); P(0.36, 0.36, 0.04, 0x8ac8e8, a, 0.6, 4.49); P(0.6, 0.06, 0.03, 0x34e0ff, a, 0.93, 4.52); }
        P(1.8, 0.85, 0.9, WOOD, -2.5, 0.43, 3.0, true); for (let q = 0; q < 3; q++) P(0.4, 0.06, 0.3, cc(q * 2), -3.0 + q * 0.5, 0.88 + (q % 2) * 0.06, 3.0); [-3.45, -0.9].forEach((a, q) => { P(0.5, 0.4, 0.45, cc(q + 3), a, 0.2, 1.4); SOL(0.5, 0.45, a, 1.4, 0.4); });
        P(0.7, 0.9, 0.5, 0x9aa3ad, -0.1, 0.45, 3.7, true); P(5.5, 0.02, 0.02, 0xd8d0c0, -0.5, 2.5, 1.3); for (let q = 0; q < 5; q++) P(0.28, 0.5, 0.03, cc(q * 2 + 1), -3.0 + q * 0.95, 2.2, 1.3);
      } else if (look === 'bodega') {
        shelf(-1.0, 5.0, 4.6, 2.2, [0xa07a4a, 0xb08a5a, 0x6a8a52, 0x3a6ea8], 4, 0x4a5a6a); [-3.2, -2.1].forEach((a, q) => { P(1.1, 0.12, 1.1, WOOD, a, 0.06, 3.6, true); P(0.6, 0.4, 0.5, 0xa07a4a, a, 0.32, 3.6); P(0.5, 0.35, 0.45, 0xb08a5a, a + 0.1, 0.7, 3.6); if (q) P(0.5, 0.4, 0.4, 0x9a7444, a, 1.1, 3.6); });
        barrel(-3.4, 2.3, 0x2a6a8a); barrel(-3.4, 1.6, 0xc2342d); box(3.5, 4.6, 0xa07a4a, 3); box(2.9, 4.8, 0xb08a5a, 2); P(0.5, 1.2, 0.04, STEEL, -0.2, 0.6, 1.5, true); P(0.5, 0.04, 0.4, STEEL, -0.2, 0.05, 1.7);
      } else if (look === 'taller') {
        P(2.6, 0.9, 0.8, 0x5a5f68, -2.4, 0.45, 4.8, true); P(2.7, 0.07, 0.9, STEEL, -2.4, 0.94, 4.8); P(0.2, 0.25, 0.3, DARK, -3.3, 1.1, 4.8); for (let q = 0; q < 5; q++) P(0.3, 0.05, 0.08, cc(q), -2.8 + q * 0.35, 1.0, 4.7);
        P(2.8, 1.5, 0.05, 0x8a7a58, -2.4, 1.95, 5.27); for (let q = 0; q < 7; q++) P(0.07, 0.4 + (q % 3) * 0.12, 0.04, [STEEL, 0xc2342d, 0x2f6fd6][q % 3], -3.5 + q * 0.38, 1.9, 5.22);
        P(0.9, 1.1, 0.6, 0xc2342d, 0.0, 0.55, 4.9, true); P(0.9, 0.04, 0.6, DARK, 0.0, 1.12, 4.9); [0, 1, 2].forEach((q) => CYL(0.35, 0.35, 0.2, 0x1a1a1e, -3.4, 0.1 + q * 0.2, 3.0)); SOL(0.8, 0.8, -3.4, 3.0, 0.6); GL(0.3, 0.05, 0.3, 0x6aa8ff, -1.0, 0.96, 4.7);
        barrel(3.5, 4.8, 0x2a2e36); P(0.12, 1.4, 0.12, 0x666a72, 0.9, 0.7, 4.9, true);
      }
    }
