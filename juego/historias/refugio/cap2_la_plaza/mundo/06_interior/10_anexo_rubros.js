// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 10b) ═══ contiene: nxInterior (v183 · amoblado de un local de planta baja según su rubro: caja con dependiente, estantes con productos, mobiliario y decoración), NXK (un diseño por rubro: cloth sport shoes tech books toys cafe ice pharm jewel optics shop), estante/góndola/vitrina/probador y objetos propios de cada rubro ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v183 · nxLocal (11_) hace la estructura (piso, techo, paredes, vitrina, puerta, letrero) y llama a nxInterior(T, o) para lo de adentro.
    //  Reglas de espacio que respeta cada rubro (las pruebas del anexo las comprueban caminando):
    //   · la puerta y el pasillo del medio quedan libres: |u − du| < 1,15 m hasta el fondo (los muebles se reparten a los lados: c.spots)
    //   · la caja (mostrador + dependiente detrás) ocupa una esquina sobre el lado c.side; c.inCash(u, v) dice si un punto cae en esa zona
    //   · estantes de pared: c.back (fondo), c.sides (laterales; solo si W ≥ 7 y fuera de la zona de caja)
    //  Costo: ~70-170 mallas por local (geometrías compartidas; el fusionador las junta por material). Colisión: solo mostradores, estantes, mesas y muebles grandes.
    // ============================================================
    const NXSLOGAN = { cloth: 'NUEVA COLECCIÓN', sport: 'RENDIMIENTO', tech: 'LO ÚLTIMO EN TECNOLOGÍA', books: 'LEER ES VIVIR', toys: 'DIVERSIÓN GARANTIZADA', cafe: 'CAFÉ DE ORIGEN · COLOMBIA', ice: 'HELADOS ARTESANALES', pharm: 'SALUD Y BIENESTAR', jewel: 'ORO 18 K · PLATA 925', optics: 'CUIDAMOS TU VISTA', shoes: 'CALZADO PARA TODOS', shop: 'REGALOS Y DETALLES' };

    // ---------- objetos de rubro ----------
    // estante de pared o góndola: fondo, laterales, zócalo, tapa y n baldas con productos. (u, v) = centro · w a lo largo · h alto · d fondo · ry giro (el frente mira a −z local)
    NXO.estante = (B, u, v, w, h, d, ry, rows, prod, o) => {
      o = o || {}; const S = B.sub(u, v, ry), fr = o.col || 0x8a7a68, bk = o.back || 0xc9bfa8, pit = (o.pitch || 0.22) * 1.3, per = Math.max(1, Math.floor((w - 0.2) / pit));
      S.box(w, h, 0.03, bk, 0, 0, d / 2 - 0.015); S.box(0.05, h, d, fr, -w / 2 + 0.025, 0, 0); S.box(0.05, h, d, fr, w / 2 - 0.025, 0, 0);
      S.box(w, 0.1, d, 0x2a2a30, 0, 0, 0); S.box(w, 0.05, d, fr, 0, h - 0.05, 0);
      for (let r = 0; r < rows; r++) {
        const y = 0.1 + r * (h - 0.15) / rows; if (r) S.box(w - 0.1, 0.03, d - 0.04, fr, 0, y, 0);
        if (prod) for (let k = 0; k < per; k++) prod(S, -w / 2 + 0.1 + (k + 0.5) * (w - 0.2) / per, y + (r ? 0.03 : 0), 0.0, k + r * 5 + (o.seed || 0), r, (w - 0.2) / per);
      }
      S.solid(0, 0, w, d, 0, o.solidH || undefined); return S;
    };
    // góndola de dos caras al centro (productos por los dos lados)
    NXO.gondola = (B, u, v, w, h, ry, rows, prod, o) => {
      o = o || {}; const S = B.sub(u, v, ry), fr = o.col || 0xcfd4da, pit = (o.pitch || 0.22) * 1.3, per = Math.max(1, Math.floor((w - 0.2) / pit));
      S.box(w, h, 0.04, 0xe8e0d0, 0, 0, 0); S.box(0.05, h, 0.6, fr, -w / 2 + 0.025, 0, 0); S.box(0.05, h, 0.6, fr, w / 2 - 0.025, 0, 0); S.box(w, 0.1, 0.6, 0x2a2a30, 0, 0, 0); S.box(w, 0.04, 0.6, fr, 0, h - 0.04, 0);
      for (let r = 0; r < rows; r++) {
        const y = 0.1 + r * (h - 0.14) / rows; if (r) { S.box(w - 0.1, 0.03, 0.28, fr, 0, y, -0.16); S.box(w - 0.1, 0.03, 0.28, fr, 0, y, 0.16); }
        if (prod) for (let k = 0; k < per; k++) { const x = -w / 2 + 0.1 + (k + 0.5) * (w - 0.2) / per; prod(S, x, y + (r ? 0.03 : 0), -0.16, k + r * 5, r); prod(S.sub(0, 0, Math.PI), -x, y + (r ? 0.03 : 0), -0.16, k + r * 5 + 2, r); }
      }
      S.solid(0, 0, w, 0.6); return S;
    };
    // pila de ropa doblada (3-4 cajas finas de colores) · cesta de bolsas
    NXO.pila = (S, x, y, z, k) => { const n = 3 + (k % 2); for (let q = 0; q < n; q++) S.box(0.3, 0.055, 0.26, NXC8(k + q * 2 + (q > 1 ? 1 : 0)), x + ((q % 2) ? 0.006 : -0.006), y + q * 0.056, z); };
    // autito de juguete: carrocería, cabina de vidrio y 4 ruedas
    NXO.coche = (S, x, y, z, col, ry) => { const T2 = S.sub(x, z, ry || 0); T2.box(0.2, 0.05, 0.1, col, 0, y + 0.03, 0); T2.box(0.1, 0.045, 0.085, 0xbfe6f2, -0.01, y + 0.08, 0); [[-0.065, -0.05], [0.065, -0.05], [-0.065, 0.05], [0.065, 0.05]].forEach((q) => T2.cyl(0.026, 0.026, 0.02, 0x14161a, q[0], y + 0.02, q[1] * 1.05, { rx: Math.PI / 2, seg: 6 })); };
    // cubo de letras (juguete) y pirámide de cubos
    NXO.cubo = (S, x, y, z, k, s) => { s = s || 0.16; S.box(s, s, s, NXC8(k + 1), x, y, z, { ry: (k % 3) * 0.3 }); S.box(s * 0.55, s * 0.55, 0.004 + s, 0xf4f0e6, x, y + s * 0.22, z, { ry: (k % 3) * 0.3 }); };
    // casita de muñecas: cuerpo, techo a dos aguas (2 tablas), puerta y ventanas
    NXO.casita = (B, u, v, ry) => {
      const S = B.sub(u, v, ry || 0);
      S.box(0.9, 0.55, 0.5, 0xf2c230, 0, 0.0, 0); S.box(0.54, 0.05, 0.56, 0xc2342d, -0.22, 0.58, 0, { rz: 0.55 }); S.box(0.54, 0.05, 0.56, 0xc2342d, 0.22, 0.58, 0, { rz: -0.55 });
      S.box(0.14, 0.26, 0.02, 0x6a3a1a, 0, 0, -0.26); S.box(0.14, 0.14, 0.02, 0xbfe6f2, -0.3, 0.28, -0.26); S.box(0.14, 0.14, 0.02, 0xbfe6f2, 0.3, 0.28, -0.26); S.box(0.04, 0.14, 0.04, 0x6a3a1a, 0.3, 0.74, 0);
      B.solid(u, v, 1.0, 0.6, 0, 1.2);
    };
    // manojo de globos atados a un pesito (n globos de colores, cuerdas finas)
    NXO.globos = (B, u, v, n, h) => {
      h = h || 2.2; B.cyl(0.07, 0.08, 0.06, 0x2a2a34, u, 0, v, { seg: 8 });
      for (let k = 0; k < n; k++) { const a = k * 2.4, r = 0.12 + (k % 3) * 0.1, hh = h + (k % 3) * 0.2; B.cyl(0.003, 0.003, hh - 0.2, 0xf4f0e6, u + Math.cos(a) * r * 0.5, 0.06, v + Math.sin(a) * r * 0.5, { seg: 3, rz: Math.cos(a) * 0.06, rx: Math.sin(a) * 0.06 }); B.sph(0.17, NXC8(k * 3 + 1), u + Math.cos(a) * r, hh, v + Math.sin(a) * r, { s: [1, 1.2, 1] }); }
    };
    // busto de terciopelo con collar (arco de oro + dije)
    NXO.busto = (S, x, y, z, col) => { S.lathe([[0.0001, 0], [0.07, 0], [0.07, 0.02], [0.03, 0.04], [0.035, 0.08], [0.085, 0.14], [0.1, 0.19], [0.0001, 0.2]], col || 0x14161a, x, y, z, { seg: 8 }); S.tor(0.06, 0.004, NXP.oro, x, y + 0.14, z - 0.01, { rx: 1.2 }); S.sph(0.014, 0xc2342d, x, y + 0.095, z - 0.058); };
    // reloj sobre almohadilla: correa (toro), esfera, corona
    NXO.reloj = (S, x, y, z, col) => { S.cyl(0.035, 0.035, 0.05, 0x2a2030, x, y, z, { seg: 8 }); S.tor(0.028, 0.008, col || 0x5a3a1f, x, y + 0.06, z, { rx: Math.PI / 2 }); S.cyl(0.026, 0.026, 0.012, NXP.oro, x, y + 0.05, z - 0.0, { seg: 8 }); S.cyl(0.02, 0.02, 0.004, 0xf4f0e6, x, y + 0.062, z, { seg: 8 }); };
    // anillo sobre cojín con piedra
    NXO.anillo = (S, x, y, z, gem) => { S.cyl(0.04, 0.045, 0.04, 0x7a1f2a, x, y, z, { seg: 8 }); S.tor(0.016, 0.003, NXP.oro, x, y + 0.055, z, { }); S.sph(0.009, gem || 0x7dd6ff, x, y + 0.075, z, { seg: 6 }); };
    // vitrina-mostrador de vidrio: base, tapa de vidrio y marco; fn(S, ytop) pone la mercadería dentro
    NXO.vitrina = (B, u, v, w, d, ry, col, fn, hgl) => {
      hgl = hgl || 0.24; const S = B.sub(u, v, ry || 0);
      S.box(w, 0.1, d, 0x222226, 0, 0, 0); S.box(w - 0.04, 0.82, d - 0.04, col, 0, 0.1, 0); S.box(w, 0.04, d, NXP.oro, 0, 0.92, 0);
      S.box(w - 0.1, 0.02, d - 0.1, 0x14161a, 0, 0.96, 0);                                   // terciopelo
      if (fn) fn(S, 0.98, w, d); S.glass(w - 0.04, hgl, d - 0.04, 0, 0.96, 0, 0.2);
      S.box(0.03, hgl, 0.03, NXP.oro, -w / 2 + 0.02, 0.96, -d / 2 + 0.02); S.box(0.03, hgl, 0.03, NXP.oro, w / 2 - 0.02, 0.96, -d / 2 + 0.02); S.box(0.03, hgl, 0.03, NXP.oro, -w / 2 + 0.02, 0.96, d / 2 - 0.02); S.box(0.03, hgl, 0.03, NXP.oro, w / 2 - 0.02, 0.96, d / 2 - 0.02);
      S.solid(0, 0, w, d); return S;
    };
    // probador: 3 paneles, cortina de color, espejo y banquito. (u, v) centro · mira a −v
    NXO.probador = (B, u, v, col, ry) => {
      const S = B.sub(u, v, ry || 0);
      S.box(0.04, 2.1, 1.2, 0xe3d8c2, -0.6, 0, 0); S.box(0.04, 2.1, 1.2, 0xe3d8c2, 0.6, 0, 0); S.box(1.24, 2.1, 0.04, 0xe3d8c2, 0, 0, 0.58); S.box(1.28, 0.08, 1.24, 0x2a2a34, 0, 2.1, 0);
      S.box(0.6, 1.9, 0.03, col, -0.3, 0.1, -0.58, { ry: 0.0 }); S.box(0.04, 1.9, 0.04, NXP.acero, 0, 0.1, -0.58); S.box(0.5, 0.04, 0.03, NXP.acero, -0.3, 2.0, -0.58);   // cortina entreabierta
      NXO.espejo(S, 0, 0.7, 0.55, 0.5, 1.0); S.box(0.4, 0.04, 0.3, NXP.maderaCl, 0.3, 0.42, 0.38); S.box(0.04, 0.4, 0.04, NXP.maderaOsc, 0.3, 0, 0.38);
      B.solid(u, v, 1.3, 1.3);
    };
    // máquina de espresso: cuerpo de acero, 2 grupos con portafiltros, bandeja de goteo, varilla de vapor, manómetro y tazas encima
    NXO.cafetera = (B, u, yb, v) => {
      const S = B.sub(u, v, 0);
      S.box(0.75, 0.04, 0.5, 0x222226, 0, yb, 0); S.box(0.7, 0.36, 0.46, NXP.acero, 0, yb + 0.04, 0); S.box(0.72, 0.03, 0.48, NXP.aceroOsc, 0, yb + 0.4, 0);
      for (let k = 0; k < 2; k++) { const x = -0.17 + k * 0.34; S.cyl(0.05, 0.055, 0.06, NXP.aceroOsc, x, yb + 0.06, -0.26, { seg: 8 }); S.cyl(0.012, 0.012, 0.16, NXP.negro, x, yb + 0.1, -0.35, { rx: Math.PI / 2, seg: 5 }); S.box(0.09, 0.012, 0.09, NXP.aceroOsc, x, yb + 0.04, -0.22); S.sph(0.04, 0xf4f0e6, x, yb + 0.1, -0.26, { s: [1, 0.5, 1] }); }
      S.cyl(0.008, 0.008, 0.3, NXP.acero, 0.33, yb + 0.1, -0.2, { rx: 0.0, seg: 4 }); S.sph(0.04, 0xf4f0e6, 0, yb + 0.3, -0.24, { s: [1, 1, 0.3] }); S.sph(0.02, 0xc2342d, 0.25, yb + 0.3, -0.24, { s: [1, 1, 0.4] });
      for (let k = 0; k < 4; k++) NXO.taza(S, -0.24 + k * 0.16, yb + 0.43, 0.0, k % 2 ? 0xc2342d : 0xf4f0e6);
    };
    // molinillo de café: tolva cónica de vidrio, cuerpo y palanca
    NXO.molino = (B, u, yb, v) => { B.box(0.18, 0.34, 0.2, NXP.negro, u, yb, v); B.cyl(0.11, 0.05, 0.22, 0x6a4a2a, u, yb + 0.34, v, { seg: 8 }); B.cyl(0.04, 0.04, 0.03, NXP.acero, u, yb + 0.56, v, { seg: 8 }); };
    // pastelera: vitrina con 3 baldas y pasteles, donas y croissants
    NXO.pastelera = (B, u, v, w, d) => {
      NXO.vitrina(B, u, v, w, d, 0, 0x5a3a1f, (S, yt, ww, dd) => {
        for (let r = 0; r < 3; r++) {
          const y = yt + 0.0 + r * 0.0; if (r > 0) break; for (let k = 0; k < Math.floor((ww - 0.3) / 0.28); k++) { const x = -ww / 2 + 0.25 + k * 0.28; if (k % 3 === 0) NXO.pastel(S, x, y, 0, [0xf4d0d0, 0xe8dcc8, 0x7a4a2a][k % 3], [0xf4f0e6, 0xd94a8a, 0x3a2418][(k + 1) % 3]); else if (k % 3 === 1) NXO.dona(S, x, y, 0, NXC8(k + 3)); else NXO.croissant(S, x, y, 0, 0.3); }
        }
      }, 0.3);
    };
    // tarro de helado con bola de color (tina) y cuchara
    NXO.tina = (S, x, y, z, col) => { S.cyl(0.1, 0.085, 0.14, 0xf4f0e6, x, y, z, { seg: 8 }); S.sph(0.1, col, x, y + 0.14, z, { s: [1, 0.45, 1], seg: 8 }); S.sph(0.026, col, x + 0.03, y + 0.2, z - 0.02, { seg: 6 }); };
    // heladera: base rosada, 2 filas de tinas de colores, vidrio curvo (caja inclinada), protector de estornudos
    NXO.heladera = (B, u, v, w, d, cols) => {
      const S = B.sub(u, v, 0); S.box(w, 0.1, d, 0x222226, 0, 0, 0); S.box(w - 0.04, 0.8, d - 0.04, 0xfff0f6, 0, 0.1, 0); S.box(w - 0.5, 0.4, 0.02, 0xd94a8a, 0, 0.28, -d / 2 - 0.0); S.box(w, 0.05, d, 0x2a2a34, 0, 0.9, 0);
      const n = Math.max(2, Math.floor((w - 0.3) / 0.24));
      for (let k = 0; k < n; k++) { const x = -w / 2 + 0.2 + k * (w - 0.4) / Math.max(1, n - 1); NXO.tina(S, x, 0.95, -0.12, cols[k % cols.length]); NXO.tina(S, x, 0.95, 0.12, cols[(k + 2) % cols.length]); }
      S.glass(w - 0.04, 0.26, d - 0.04, 0, 0.95, 0, 0.2); S.box(w, 0.015, 0.02, NXP.oro, 0, 1.21, -d / 2 + 0.01); S.solid(0, 0, w, d);
    };
    // pizarra con textura (menú). Pegada a la pared del fondo (mira a −v)
    NXO.menu = (B, u, y, v, w, h, titulo, filas, bg, fg, key) => {
      const m = nxTex(B.T, 'menu' + key, 256, Math.round(256 * h / w), (g, cw, ch) => {
        g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(6, 6, cw - 12, ch - 12);
        g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 ' + Math.round(ch * 0.11) + 'px "Arial Black",Arial'; g.fillText(titulo, cw / 2, ch * 0.17);
        g.textAlign = 'left'; g.font = '700 ' + Math.round(ch * 0.075) + 'px Arial'; filas.forEach((f, k) => { const yy = ch * 0.3 + k * ch * 0.14; g.fillText(f[0], 16, yy); g.textAlign = 'right'; g.fillText(f[1], cw - 16, yy); g.textAlign = 'left'; g.globalAlpha = 0.35; g.fillRect(16, yy + 6, cw - 32, 1); g.globalAlpha = 1; });
      });
      B.box(w + 0.12, h + 0.12, 0.05, NXP.maderaOsc, u, y - 0.06, v); B.plane(w, h, m, u, y + h / 2, v - 0.03, { ry: Math.PI });
    };
    // cartel/póster de pared con figura simple y texto (mira a −v)
    NXO.poster = (B, u, y, v, w, h, txt, col, k) => {
      const m = nxTex(B.T, 'post' + txt + col + k, 128, Math.round(128 * h / w), (g, cw, ch) => {
        const css = '#' + ('000000' + col.toString(16)).slice(-6), gr = g.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, css); gr.addColorStop(1, '#14161a'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
        g.fillStyle = 'rgba(255,255,255,.85)'; if (k % 3 === 0) { g.beginPath(); g.arc(cw * 0.5, ch * 0.4, cw * 0.28, 0, 7); g.fill(); } else if (k % 3 === 1) { g.beginPath(); g.moveTo(0, ch * 0.7); g.lineTo(cw, ch * 0.25); g.lineTo(cw, ch * 0.5); g.lineTo(0, ch); g.fill(); } else { for (let q = 0; q < 6; q++) g.fillRect(cw * 0.12 + q * cw * 0.13, ch * 0.2, cw * 0.07, ch * (0.2 + (q % 3) * 0.12)); }
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 ' + Math.round(cw * 0.15) + 'px "Arial Black",Arial'; g.fillText(txt, cw / 2, ch * 0.9);
      });
      NXO.cuadro(B, u, y, v, w, h, m);
    };

    // ---------- los rubros ----------
    const NXK = {};
    // ROPA: riel de prendas sobre pilas dobladas, percheros redondos, maniquíes en la vitrina, probador, espejo y puf
    NXK.cloth = (c) => {
      const { B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(3.2, (u, v, w, k) => { NXO.rielPared(B, u, bv - 0.35, w - 0.3, i + k * 3, { y: 1.85 }); NXO.estante(B, u, bv - 0.22, w, 0.95, 0.44, 0, 1, NXO.pila, { col: 0xc9bfa8, seed: i + k, pitch: 0.4 }); });
      c.sides(1.6, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.44, ry, 3, NXO.pila, { col: 0xb8a888, pitch: 0.4, seed: k + i }));
      c.spots(2.0, 2.6).forEach((p, k) => NXO.perchero(B, p[0], p[1], 7, i + k * 2, {}));
      const win = (W / 2 - (c.door / 2 + c.du)), wl = (W / 2 + (c.du - c.door / 2));
      [[-1, wl], [1, win]].forEach(([q, ww]) => { if (ww < 0.9) return; const uu = c.du + q * (c.door / 2 + Math.min(0.75, ww / 2)); B.cyl(0.4, 0.4, 0.08, 0x2a2a34, uu, 0, 0.9, { seg: 10 }); NXO.maniqui(B, uu, 0.9, { top: NXC8(i + q + 2), bot: q > 0 ? 0x2a2e3a : 0x5a4a3a, falda: q < 0, ry: Math.PI + q * 0.25 }); });
      if (W >= 8) NXO.probador(B, side * (hw - 0.8), bv - 0.95, NXC8(i + 5), 0);
      NXO.espejo(B, -side * (hw - 0.08), 0.5, c.cashes[0].v + 0.2, 0.7, 1.5);
      if (W >= 6) NXO.puf(B, -side * 1.5, 2.2, NXC8(i + 1));
      NXO.alfombra(B, c.du, 3.4, Math.min(W - 3, 4.0), 2.2, 0x6a3a4a, 0x2a1a22);
    };
    // DEPORTES: pared de zapatillas, camisetas colgadas, mancuernas, pelotas, rollos de yoga, saco de boxeo y maniquíes deportivos
    NXK.sport = (c) => {
      const { B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.46, 0, 4, (S, x, y, z, q, r) => NXO.zapatilla(S, x, y, z, NXC8(q + k * 2 + i), 0), { col: 0x2a2f3a, back: 0x1f2a44, pitch: 0.55 }));
      c.sides(2.0, (u, v, w, k, ry) => { const S = B.sub(u, v, ry); NXO.rielPared(S, 0, 0.3, w - 0.2, i + k, { y: 1.75 }); });
      c.spots(2.4, 2.8).forEach((p, k) => { if (k % 3 === 0) { NXO.perchero(B, p[0], p[1], 6, i + k, { h: 0.5 }); } else if (k % 3 === 1) { const S = B.sub(p[0], p[1], 0); S.box(1.1, 0.04, 0.5, NXP.aceroOsc, 0, 0.4, 0); S.box(1.1, 0.04, 0.5, NXP.aceroOsc, 0, 0.9, 0); [-0.52, 0.52].forEach((q) => S.box(0.05, 0.95, 0.5, NXP.aceroOsc, q, 0, 0)); for (let q = 0; q < 5; q++) { NXO.mancuerna(S, -0.4 + q * 0.2, 0.52 + 0.0, 0.0, 4 + q * 2); NXO.mancuerna(S, -0.4 + q * 0.2, 1.02, 0.0, 3 + q * 2); } S.solid(0, 0, 1.1, 0.5); } else { const S = B.sub(p[0], p[1], 0); S.tor(0.5, 0.02, NXP.acero, 0, 0.45, 0, { rx: Math.PI / 2 }); S.tor(0.5, 0.02, NXP.acero, 0, 0.9, 0, { rx: Math.PI / 2 }); for (let q = 0; q < 4; q++) S.cyl(0.015, 0.015, 0.95, NXP.acero, Math.cos(q * 1.57 + 0.78) * 0.5, 0, Math.sin(q * 1.57 + 0.78) * 0.5, { seg: 4 }); for (let q = 0; q < 5; q++) NXO.pelota(S, Math.cos(q * 0.9) * 0.22 * (q ? 1 : 0), 0.05 + (q > 3 ? 0.35 : 0), Math.sin(q * 0.9) * 0.22 * (q ? 1 : 0), q); S.solid(0, 0, 1.1, 1.1); } });
      const win = (W / 2 - (c.door / 2 + c.du)), wl = (W / 2 + (c.du - c.door / 2));
      [[-1, wl], [1, win]].forEach(([q, ww]) => { if (ww < 0.9) return; const uu = c.du + q * (c.door / 2 + Math.min(0.75, ww / 2)); B.cyl(0.4, 0.4, 0.08, 0x1f2a44, uu, 0, 0.9, { seg: 10 }); NXO.maniqui(B, uu, 0.9, { top: NXC8(i + q + 3), bot: 0x14161a, ry: Math.PI + q * 0.3, pelo: 0x14161a }); });
      for (let q = 0; q < 4; q++) NXO.yoga(B, side * (hw - 0.6) + 0, 0.0 + (q > 2 ? 0.15 : 0), c.bv - 1.4 + 0, NXC8(q + 2));   // pilón de rollos de yoga (se ve apilado)
      if (W >= 8) { B.cyl(0.003, 0.003, H - 2.6, NXP.acero, -side * 2.0, 2.4, 4.4, { seg: 3 }); B.cyl(0.17, 0.17, 0.9, 0xc2342d, -side * 2.0, 1.5, 4.4, { seg: 10 }); B.solid(-side * 2.0, 4.4, 0.6, 0.6); }
      NXO.alfombra(B, c.du, 3.3, Math.min(W - 3, 3.6), 2.0, 0x1f2a44, 0x0e1424);
    };
    // CALZADO: paredes de zapatos (zapatillas, tacones), isla redonda con pedestal, banca de prueba con medidor de pie y cajas apiladas
    NXK.shoes = (c) => {
      const { B, W, D, hw, bv, i } = c, side = c.side;
      const pz = (S, x, y, z, q, r) => { if (q % 3 === 2) NXO.tacon(S, x, y, z, NXC8(q + i), 0); else NXO.zapatilla(S, x, y, z, NXC8(q + 1 + i), 0); };
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.46, 0, 4, pz, { col: 0x6a4a2a, back: 0xe8dcc8, pitch: 0.55, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.44, ry, 3, pz, { col: 0x6a4a2a, back: 0xe8dcc8, pitch: 0.55, seed: k + 2 }));
      c.spots(2.4, 2.8).forEach((p, k) => { const S = B.sub(p[0], p[1], 0); if (k % 2 === 0) { S.cyl(0.55, 0.6, 0.3, 0xe8dcc8, 0, 0, 0, { seg: 12 }); S.cyl(0.4, 0.4, 0.3, 0xe8dcc8, 0, 0.3, 0, { seg: 12 }); for (let q = 0; q < 3; q++) { NXO.zapatilla(S, Math.cos(q * 2.1) * 0.25, 0.3, Math.sin(q * 2.1) * 0.25, NXC8(q + k + i), q * 2.1); } for (let q = 0; q < 3; q++) NXO.tacon(S, Math.cos(q * 2.1 + 0.3) * 0.42, 0.3 - 0.0, Math.sin(q * 2.1 + 0.3) * 0.42, NXC8(q + 3), q * 2.1 + 0.3); S.solid(0, 0, 1.2, 1.2); } else { S.box(1.4, 0.4, 0.45, 0x6a3a1a, 0, 0.0, 0); S.box(1.4, 0.06, 0.45, NXC8(i + 3), 0, 0.4, 0); S.box(0.34, 0.03, 0.12, NXP.aceroOsc, -0.5, 0.46, -0.0); S.cyl(0.05, 0.05, 0.04, NXP.negro, 0.1, 0.46, 0, { seg: 8 }); NXO.zapatilla(S, 0.4, 0.46, 0.0, 0xc2342d, 0.0); S.solid(0, 0, 1.4, 0.45); } });
      for (let q = 0; q < 3; q++) { NXO.cajaZapatos(B, -side * (hw - 0.4), 0.0 + q * 0.15, c.cashes[0].v + 1.8 + 0.0, NXC8(q + i), 1.57); } B.solid(-side * (hw - 0.4), c.cashes[0].v + 1.8, 0.4, 0.4);
      NXO.espejo(B, -side * (hw - 0.08), 0.2, c.cashes[0].v + 1.6, 0.5, 0.8);
      NXO.alfombra(B, c.du, 3.2, Math.min(W - 3, 3.6), 2.0, 0x8a6a4a, 0x4a3420);
    };
    // TECNOLOGÍA: pared de televisores, mesas de exhibición con laptops y teléfonos en soportes, pared de audífonos, parlantes y bancos
    NXK.tech = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(3.0, (u, v, w, k) => { const n = Math.max(1, Math.floor((w - 0.3) / 1.25)); for (let q = 0; q < n; q++) NXO.tv(B, u - (n - 1) * 0.625 + q * 1.25, 1.55, bv - 0.1, 1.1, 0.62, NXO.matPantalla(T, i + k + q), false); NXO.estante(B, u, bv - 0.22, w, 1.2, 0.44, 0, 2, NXO.caja, { col: 0xdfe3e8, back: 0x2a2e36, pitch: 0.4, seed: k }); });
      c.sides(2.0, (u, v, w, k, ry) => { const S = B.sub(u, v, ry); S.box(w, 1.6, 0.04, 0x1a1c22, 0, 0.5, 0.2); for (let q = 0; q < Math.floor(w / 0.65); q++) { const x = -w / 2 + 0.3 + q * 0.65; S.tor(0.09, 0.012, NXP.negro, x, 1.4, 0.12, { }); S.cyl(0.04, 0.04, 0.035, NXC8(q + i), x - 0.09, 1.38, 0.12, { rz: Math.PI / 2, seg: 8 }); S.cyl(0.04, 0.04, 0.035, NXC8(q + i), x + 0.09, 1.38, 0.12, { rz: Math.PI / 2, seg: 8 }); } S.box(w, 0.9, 0.4, 0xdfe3e8, 0, 0, 0.0); S.solid(0, 0.0, w, 0.45); });
      c.spots(2.6, 2.8).forEach((p, k) => { const S = B.sub(p[0], p[1], 0); S.box(1.5, 0.05, 0.8, 0xdfe3e8, 0, 0.85, 0); S.box(1.4, 0.8, 0.7, 0x2a2e36, 0, 0.05, 0); if (k % 2 === 0) { for (let q = 0; q < 3; q++) NXO.laptop(S, -0.45 + q * 0.45, 0.9, 0.0, NXO.matPantalla(T, i + q + k), 0); } else { S.box(1.2, 0.09, 0.6, NXP.negro, 0, 0.9, 0.0); S.box(1.0, 0.09, 0.4, NXP.negro, 0, 0.99, 0.05); for (let q = 0; q < 4; q++) NXO.telefono(S, -0.45 + q * 0.3, 1.08, 0.12, NXO.matPantalla(T, q + k + i), 0); for (let q = 0; q < 3; q++) NXO.telefono(S, -0.3 + q * 0.3, 0.99, -0.12, NXO.matPantalla(T, q + 1), 0); } S.solid(0, 0, 1.5, 0.8); });
      // parlantes torre al lado de los televisores y una consola de juegos con pantalla
      [-1, 1].forEach((q) => { if (W < 6) return; const uu = q * (hw - 0.4); B.box(0.4, 1.3, 0.35, 0x14161a, uu, 0, bv - 0.5); B.cyl(0.12, 0.12, 0.03, 0x3a3f48, uu, 0.85, bv - 0.68, { rx: Math.PI / 2, seg: 10 }); B.cyl(0.07, 0.07, 0.03, 0x3a3f48, uu, 1.1, bv - 0.68, { rx: Math.PI / 2, seg: 8 }); B.solid(uu, bv - 0.5, 0.45, 0.4); });
      for (let q = 0; q < 2; q++) NXO.taburete(B, -side * 1.3 + q * 0.0, 2.7 + q * 0.0 + (q ? 0.7 : 0), q ? 0x2f6fd6 : 0xc2342d, 0.55);
    };
    // LIBRERÍA: estantes altos con libros de lomos distintos, mesa de novedades con pilas, rincón de lectura con sillón y lámpara, globo terráqueo y escalera
    NXK.books = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, lib = (S, x, y, z, q, r, pit) => NXO.libro(S, x, y, z, q + r * 3, 0.07 + 0.012 * ((q * 7 + r) % 5));
      c.back(2.4, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.4, 0, 4, lib, { col: 0x6a4a2a, back: 0x3a2a1a, pitch: 0.17, seed: k * 2 + i }));
      c.sides(2.4, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.38, ry, 3, lib, { col: 0x6a4a2a, back: 0x3a2a1a, pitch: 0.17, seed: k * 3 + i }));
      c.spots(2.4, 3.0).forEach((p, k) => { if (k % 2 === 0) { const S = B.sub(p[0], p[1], 0); NXO.mesa(S, 0, 0, 1.3, 0.9, 0x8a5a32, { solid: false, h: 0.82 }); for (let q = 0; q < 3; q++) { for (let t = 0; t < 3; t++) NXO.libro(S, -0.45 + q * 0.45, 0.82 + t * 0.045, 0.0, q * 4 + t, 0.28); } S.solid(0, 0, 1.3, 0.9); } else { NXO.sillon(B, p[0], p[1], 0.3 * (p[0] > 0 ? -1 : 1), 0x8a2a1a); const S = B.sub(p[0] + (p[0] > 0 ? 0.9 : -0.9), p[1] - 0.2, 0); S.cyl(0.03, 0.04, 1.5, NXP.aceroOsc, 0, 0, 0, { seg: 6 }); S.cyl(0.07, 0.18, 0.22, 0xf2e3b0, 0, 1.5, 0, { seg: 10 }); S.sph(0.05, 0xfff1c8, 0, 1.56, 0, { em: true }); S.cyl(0.14, 0.15, 0.03, NXP.aceroOsc, 0, 0, 0, { seg: 8 }); } });
      NXO.globo(B, -side * (hw - 0.9), 0.0, bv - 1.3); B.solid(-side * (hw - 0.9), bv - 1.3, 0.4, 0.4);
      NXO.alfombra(B, c.du, 3.4, Math.min(W - 3, 3.8), 2.4, 0x5a2a2a, 0x2a1414);
    };
    // JUGUETERÍA: oso gigante, casita de muñecas, estantes con cajas y autitos, bloques, globos y alfombra de colores
    NXK.toys = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      const pt = (S, x, y, z, q, r) => { if (r % 2) NXO.coche(S, x, y, z, NXC8(q + i), 0); else NXO.caja(S, x, y, z, q); };
      c.back(2.4, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.2, 0.44, 0, 3, pt, { col: 0x2f6fd6, back: 0xf2c230, pitch: 0.36, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 1.7, 0.4, ry, 3, (S, x, y, z, q) => { if (q % 3 === 0) NXO.osito(S, x, y, z, NXC8(q + 3)); else NXO.caja(S, x, y, z, q + 2); }, { col: 0xd9482b, back: 0xf4e6b0, pitch: 0.44 }));
      c.spots(2.6, 3.0).forEach((p, k) => { if (k % 3 === 0) NXO.oso(B, p[0], p[1], 1.7, 0xb07a4a, 0, true); else if (k % 3 === 1) NXO.casita(B, p[0], p[1], 0); else { const S = B.sub(p[0], p[1], 0); for (let q = 0; q < 3; q++) for (let t = 0; t < 3 - q; t++) NXO.cubo(S, -0.2 + t * 0.2 + q * 0.1, 0.0 + q * 0.16, 0, q * 3 + t); S.solid(0, 0, 0.7, 0.4); } });
      NXO.globos(B, -side * (hw - 0.5), 3.2, 6, 2.6); NXO.globos(B, c.du + (side > 0 ? -1 : 1) * (c.door / 2 + 0.3), 1.2, 4, 2.3);
      for (let q = 0; q < 4; q++) B.box(0.8, 0.014, 0.8, NXC8(q + 3), c.du + (q % 2 ? 0.4 : -0.4), 0.04, 3.3 + (q > 1 ? 0.8 : 0), {});
    };
    // CAFÉ: barra al fondo con máquina de espresso, molino, vitrina de pasteles y tazas; pizarra con menú, estante con frascos y bolsas, lámparas colgantes, mesas redondas con sillas
    NXK.cafe = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, cv = Math.min(bv - 1.6, 4.3), left = -hw + 0.2, w = W - 0.4;
      B.box(w, 0.1, 0.75, 0x222226, 0, 0, cv); B.box(w - 0.04, 0.9, 0.71, 0x5a3a1f, 0, 0.1, cv); B.box(w - 0.4, 0.5, 0.025, 0xc2342d, 0, 0.3, cv - 0.375); B.box(w + 0.08, 0.05, 0.9, 0xe8dcc8, 0, 1.0, cv - 0.04); B.solid(0, cv, w + 0.1, 0.9);
      const cu = side * (hw - 1.4); NXO.pos(B, cu, 1.05, cv, 0); NXO.cafetera(B, -side * 1.6, 1.05, cv + 0.12); NXO.molino(B, -side * 0.55, 1.05, cv + 0.12);
      NXO.pastelera(B, side * 0.35 > 0 ? -0.3 : 0.3, cv - 0.0, 1.5, 0.6);
      B.box(0.9, 0.012, 0.2, 0xe8dcc8, 0, 1.05, cv);
      for (let q = 0; q < 6; q++) NXO.taza(B, 0.6 * (q % 3) - 1.2, 1.05, cv - 0.25 + (q > 2 ? 0.0 : 0.0), NXC8(q + 3));
      // trasbarra: estante con frascos de café, bolsas y tazas · pizarra con menú
      NXO.estante(B, 0, bv - 0.17, w - 0.6, 1.6, 0.3, 0, 3, (S, x, y, z, q, r) => { if (r === 0) NXO.taza(S, x, y, z, NXC8(q + 3)); else if (r === 1) NXO.tarro(S, x, y, z, q); else S.box(0.12, 0.2, 0.08, [0x5a3a1f, 0xc2342d, 0x2a6a38][q % 3], x, y, z); }, { col: 0x5a3a1f, back: 0x3a2a1a, pitch: 0.26 });
      NXO.menu(B, -1.7 * 0 + 0, 1.8, bv - 0.06, Math.min(2.6, W - 3), 1.1, 'MENÚ', [['Tinto', '$2.500'], ['Capuchino', '$5.000'], ['Chocolate', '$4.500'], ['Pan de bono', '$2.000']], '#1b2a22', '#f4f0e6', 'cafe');
      [-1, 1].forEach((q) => { if (Math.abs(q * 2.0) < hw - 0.5) NXO.colgante(B, q * 2.0, 3.2, 2.3, H, [0xc2342d, 0x2a6a38][(q + 1) >> 1]); });
      c.spots(2.2, 1.9, 1.5, 0.6).forEach((p, k) => { if (p[1] > cv - 1.2) return; NXO.mesaRedonda(B, p[0], p[1], 0.42, NXP.maderaCl); NXO.taza(B, p[0] - 0.1, 0.74, p[1], NXC8(k + 3)); NXO.silla(B, p[0] - 0.62, p[1], -Math.PI / 2, 0xc2342d); NXO.silla(B, p[0] + 0.62, p[1], Math.PI / 2, 0xc2342d); });
      NXO.planta(B, -side * (hw - 0.4), 1.2, 1.3, { flores: true });
    };
    NXK.cafe.cash = (c) => { const cv = Math.min(c.bv - 1.6, 4.3); c.cashes.push({ u: 0, v: cv, w: c.W - 0.8, custom: true, clerk: [c.side * (c.hw - 1.4), cv + 0.75] }); };
    // HELADERÍA: heladera con tinas de sabores, cucuruchos en el mostrador, menú, cono gigante decorativo, taburetes y piso ajedrezado
    NXK.ice = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, cv = Math.min(bv - 1.6, 4.2), cols = [0xf4d0d0, 0xc8903a, 0x7a4a2a, 0xf2e04a, 0x7dd6a0, 0xd94a8a, 0xf4f0e6, 0x8a5acc];
      NXO.heladera(B, side * 0.6 * 0, cv, Math.min(W - 1.6, 4.2), 0.85, cols);
      for (let q = 0; q < 3; q++) NXO.cono(B, -0.6 + q * 0.6 + 0.0, 1.0, cv + 0.45, [cols[(q + i) % 8], cols[(q + 3 + i) % 8], cols[(q + 5) % 8]].slice(0, 1 + (q % 3)));
      NXO.menu(B, 0, 1.7, bv - 0.06, Math.min(2.6, W - 3), 1.2, 'SABORES', [['Vainilla', '$3.500'], ['Chocolate', '$3.500'], ['Mora', '$4.000'], ['Lulo', '$4.000'], ['Arequipe', '$4.500']], '#fff0f6', '#d94a8a', 'ice');
      { const cu0 = -side * (hw - 0.6), cz0 = bv - 0.7; B.cyl(0.001, 0.38, 0.9, 0xd9a24a, cu0, 0.1, cz0, { seg: 10 }); B.sph(0.4, 0xf4d0d0, cu0, 1.2, cz0, { seg: 9 }); B.sph(0.34, 0x7a4a2a, cu0, 1.7, cz0, { seg: 9 }); B.sph(0.07, 0xc2342d, cu0, 2.08, cz0, { seg: 6 }); B.solid(cu0, cz0, 0.8, 0.8); }
      c.spots(2.0, 1.8, 1.5, 0.45).forEach((p, k) => { if (p[1] > cv - 1.0) return; B.cyl(0.4, 0.4, 0.04, 0xf4f0e6, p[0], 0.7, p[1], { seg: 12 }); B.cyl(0.04, 0.05, 0.7, NXP.aceroOsc, p[0], 0, p[1], { seg: 6 }); B.cyl(0.24, 0.26, 0.03, NXP.aceroOsc, p[0], 0, p[1], { seg: 10 }); B.solid(p[0], p[1], 0.8, 0.8); for (let q = 0; q < 2; q++) NXO.taburete(B, p[0] + (q ? 0.65 : -0.65), p[1], q ? 0xd94a8a : 0x3a8fd6, 0.52); NXO.cono(B, p[0], 0.74, p[1], [cols[(k + 1) % 8], cols[(k + 4) % 8]]); });
      NXO.pos(B, side * (hw - 0.8), 1.05, cv + 0.0, 0);
      NXO.planta(B, -side * (hw - 0.4), 1.2, 1.3, { pot: 0xf4b6cf });
    };
    NXK.ice.cash = (c) => { const cv = Math.min(c.bv - 1.6, 4.2); c.cashes.push({ u: 0, v: cv, w: Math.min(c.W - 1.6, 4.2), custom: true, clerk: [0, cv + 0.95] }); };
    // FARMACIA: estantes altos con frascos y cajas, góndolas de dos caras, mostrador con vitrina y cruz verde, balanza, tensiómetro y sillas de espera
    NXK.pharm = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, pp = (S, x, y, z, q, r) => { [NXO.botella, NXO.caja, NXO.tarro][(q + r) % 3](S, x, y, z, q + r); };
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.44, 0, 4, pp, { col: 0xf4f6f8, back: 0xdfe8ee, pitch: 0.32, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.42, ry, 3, pp, { col: 0xf4f6f8, back: 0xdfe8ee, pitch: 0.32, seed: k + 2 }));
      c.spots(2.6, 2.9).forEach((p, k) => NXO.gondola(B, p[0], p[1], 1.6, 1.4, 0, 3, pp, { col: 0xdfe3e8, pitch: 0.34 }));
      B.glow(0.9, 0.26, 0.06, 0x2fd070, 0, 3.0, bv - 0.1); B.glow(0.26, 0.9, 0.06, 0x2fd070, 0, 2.68, bv - 0.1);
      NXO.vitrina(B, side * (hw - 1.1) * 0 + (side > 0 ? -1.2 : 1.2), bv - 1.5, 1.6, 0.6, 0, 0xdfe3e8, (S, yt) => { for (let q = 0; q < 5; q++) NXO.caja(S, -0.6 + q * 0.3, yt, 0, q + i); }, 0.3);
      const bs = B.sub(side * (hw - 0.45), bv - 1.6, 0); bs.box(0.4, 0.06, 0.4, 0xdfe3e8, 0, 0.0, 0); bs.cyl(0.02, 0.03, 0.9, NXP.aceroOsc, 0, 0.06, 0, { seg: 5 }); bs.box(0.34, 0.2, 0.1, 0xf4f6f8, 0, 0.96, 0.0, { rx: -0.5 }); bs.sph(0.07, 0xf4f0e6, 0, 1.08, -0.04, { s: [1, 1, 0.2] }); bs.solid(0, 0, 0.45, 0.45);
      NXO.silla(B, side * (hw - 1.2), 1.9, 3.14, 0x2a6a38); NXO.silla(B, side * (hw - 2.0), 1.9, 3.14, 0x2a6a38);
    };
    // JOYERÍA: vitrinas con bustos, relojes y anillos, torres de vidrio, sillones, caja fuerte y araña de luces
    NXK.jewel = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(3.0, (u, v, w, k) => NXO.vitrina(B, u, bv - 0.3, Math.min(w - 0.2, 2.6), 0.55, 0, 0x2a2030, (S, yt, ww) => { for (let q = 0; q < 3; q++) NXO.busto(S, -ww / 2 + 0.45 + q * (ww - 0.7) / 2, yt, 0, q % 2 ? 0x2a2030 : 0x14161a); }, 1.1));
      c.spots(2.2, 3.0).forEach((p, k) => NXO.vitrina(B, p[0], p[1], 1.6, 0.7, 0, 0x3a2a4a, (S, yt, ww) => { for (let q = 0; q < 5; q++) { if (k % 2) NXO.reloj(S, -0.62 + q * 0.31, yt, 0, q % 2 ? 0x5a3a1f : 0x14161a); else NXO.anillo(S, -0.62 + q * 0.31, yt, 0, [0x7dd6ff, 0xc2342d, 0x34e0a0, 0xf4f0e6, 0xd94a8a][q]); } }, 0.25));
      NXO.sillon(B, -side * 1.8, 2.3, 0.4 * side, 0x3a2a4a); NXO.mesaRedonda(B, -side * (hw - 0.8), 2.3, 0.3, NXP.oro, 0.5);
      NXO.alfombra(B, c.du, 3.2, Math.min(W - 3, 3.4), 2.0, 0x4a2a5a, 0xc8a040);
      B.box(0.7, 0.7, 0.6, 0x3a3f48, side * (hw - 0.6), 0, bv - 0.6, {}); B.cyl(0.1, 0.1, 0.04, NXP.oro, side * (hw - 0.6), 0.35, bv - 0.93, { rx: Math.PI / 2, seg: 10 }); B.solid(side * (hw - 0.6), bv - 0.6, 0.7, 0.6);
      if (W >= 6) { B.tor(0.35, 0.012, NXP.oro, 0, H - 1.9, 3.0, { rx: Math.PI / 2 }); for (let q = 0; q < 6; q++) B.sph(0.05, 0xfff1c8, Math.cos(q * 1.047) * 0.35, H - 1.9, 3.0 + Math.sin(q * 1.047) * 0.35, { em: true }); B.cyl(0.006, 0.006, 1.6, NXP.oro, 0, H - 1.7, 3.0, { seg: 3 }); }
    };
    // ÓPTICA: pared de anteojos en 3 filas, vitrinas bajas con armazones, sillón de examen con foróptero, tabla de letras, espejos de mesa
    NXK.optics = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      const wl = (S, w0, w1, y0, rows) => { for (let r = 0; r < rows; r++) { const n = Math.floor((w1 - w0) / 0.3); for (let q = 0; q < n; q++) NXO.anteojos(S, w0 + 0.11 + q * (w1 - w0) / n + 0.0, y0 + r * 0.5, 0.0, [0x14161a, 0xc2342d, 0x2f6fd6, 0x8a5a32, 0xe0b020][(q + r * 2 + i) % 5], (q + r) % 3 === 0); } };
      c.back(100, (u, v, w) => { B.box(W - 0.4, 2.0, 0.06, 0xeef2f6, u, 0.2, bv - 0.05); for (let r = 0; r < 2; r++) { B.box(W - 0.6, 0.025, 0.12, NXP.acero, u, 0.72 + r * 0.5, bv - 0.14); } const S = B.sub(0, bv - 0.14, 0); wl(S, -(W - 0.8) / 2, (W - 0.8) / 2, 0.75, 2); });
      c.sides(2.2, (u, v, w, k, ry) => { const S = B.sub(u, v, ry); S.box(w, 1.7, 0.05, 0xeef2f6, 0, 0.2, 0.2); S.box(w, 0.025, 0.12, NXP.acero, 0, 0.9, 0.14); wl(S, -w / 2, w / 2, 0.93, 1); S.box(w, 0.8, 0.4, 0xdfe3e8, 0, 0, 0.0); S.solid(0, 0.0, w, 0.45); });
      c.spots(2.4, 2.9).forEach((p, k) => NXO.vitrina(B, p[0], p[1], 1.5, 0.7, 0, 0x1f4f7a, (S, yt) => { for (let q = 0; q < 5; q++) NXO.anteojos(S, -0.55 + q * 0.28, yt + 0.04, 0, NXC8(q + k), q % 2 === 0); }, 0.22));
      NXO.poster(B, -side * (hw - 0.1) * 0 + 0, 2.2, bv - 0.07, 0.9, 1.0, 'E F P T O Z', 0x1f4f7a, 0);
      const ex = B.sub(-side * (hw - 0.9), bv - 1.4, side > 0 ? 0.5 : -0.5); ex.box(0.8, 0.2, 0.8, 0x2a4a6a, 0, 0.14, 0); ex.box(0.7, 0.5, 0.15, 0x2a4a6a, 0, 0.34, 0.3); ex.cyl(0.05, 0.08, 0.14, NXP.aceroOsc, 0, 0, 0, { seg: 6 }); ex.cyl(0.02, 0.02, 1.0, NXP.aceroOsc, 0.4, 0.2, -0.3, { seg: 5 }); ex.box(0.3, 0.05, 0.05, NXP.aceroOsc, 0.28, 1.2, -0.3); ex.cyl(0.07, 0.07, 0.1, NXP.negro, 0.1, 1.15, -0.3, { rx: Math.PI / 2, seg: 8 }); ex.cyl(0.07, 0.07, 0.1, NXP.negro, 0.1, 1.15, -0.1, { rx: Math.PI / 2, seg: 8 }); B.solid(-side * (hw - 0.9), bv - 1.4, 1.1, 1.0);
    };
    // REGALOS / TIENDA GENERAL: estantes con jarrones, velas y cajas de regalo, mesa central con ramos y peluches, globos y cestas
    NXK.shop = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      const pg = (S, x, y, z, q, r) => { const m = (q + r) % 4; if (m === 0) NXO.jarron(S, x, y, z, NXC8(q + 2), 3); else if (m === 1) NXO.regalo(S, x, y, z, NXC8(q), NXC8(q + 3), 1); else if (m === 2) NXO.vela(S, x, y, z, NXC8(q + 1)); else NXO.osito(S, x, y, z, NXC8(q + 4)); };
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.2, 0.44, 0, 3, pg, { col: 0x6a5a4a, back: 0xe8dcc8, pitch: 0.45, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 1.9, 0.42, ry, 3, pg, { col: 0x6a5a4a, back: 0xe8dcc8, pitch: 0.45, seed: k + 3 }));
      c.spots(2.5, 3.0).forEach((p, k) => { const S = B.sub(p[0], p[1], 0); NXO.mesa(S, 0, 0, 1.2, 0.9, 0xe8dcc8, { h: 0.8 }); if (k % 2) { NXO.regalo(S, -0.3, 0.8, 0, 0xc2342d, 0xf4f0e6, 1.3); NXO.regalo(S, 0.2, 0.8, 0.1, 0x2f6fd6, 0xe0b020, 1.0); NXO.vela(S, 0.45, 0.8, -0.2, 0xf4f0e6); } else { NXO.jarron(S, 0, 0.8, 0, 0xd94a8a, 5); NXO.osito(S, 0.35, 0.8, 0.0, 0xb07a4a); } });
      NXO.globos(B, -side * (hw - 0.5), 3.4, 5, 2.5);
      NXO.canasta(B, side * (hw - 0.5), 0.0, bv - 1.6, 0xc8a040); NXO.canasta(B, side * (hw - 0.5), 0.2, bv - 1.6, 0xb08a30);
      NXO.alfombra(B, c.du, 3.4, Math.min(W - 3, 3.6), 2.2, 0x6a3a4a, 0x2a1a22);
    };

    // ---------- piso con textura por rubro (plano con UV a escala real, encima del piso liso del local) ----------
    const NXPISO = { cloth: ['wood', 2.0], books: ['wood', 2.0], shoes: ['wood', 2.0], shop: ['wood', 2.0], sport: ['rubber', 1.5], tech: ['tile', 1.2], optics: ['tile', 1.2], pharm: ['tileg', 1.2], jewel: ['marble', 1.6], cafe: ['checkb', 1.8], ice: ['checkp', 1.8] };
    function nxPiso(T, B, kind, W, D) {
      const st = NXPISO[kind]; if (!st) return;
      const mat = nxTex(T, 'piso' + st[0], 128, 128, (g, w, h) => {
        if (st[0] === 'wood') { g.fillStyle = '#b08455'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { g.fillStyle = ['#a67a4c', '#bb9062', '#9c7144', '#b58a5a'][r % 4]; g.fillRect(0, r * 16, w, 15); g.fillStyle = 'rgba(60,35,15,.5)'; g.fillRect(0, r * 16 + 15, w, 1); g.fillRect(((r * 53) % 100) + 10, r * 16, 1, 15); } }
        else if (st[0] === 'rubber') { g.fillStyle = '#2a3550'; g.fillRect(0, 0, w, h); g.strokeStyle = '#46577e'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = '#34425f'; g.fillRect(w / 2 - 1, 0, 2, h); }
        else if (st[0] === 'tile' || st[0] === 'tileg') { g.fillStyle = st[0] === 'tile' ? '#d6dbe0' : '#e6efe8'; g.fillRect(0, 0, w, h); g.strokeStyle = st[0] === 'tile' ? '#a9b1ba' : '#7fb88f'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(8, 8, w * 0.35, 4); }
        else if (st[0] === 'marble') { g.fillStyle = '#2c2434'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(220,200,255,.22)'; g.lineWidth = 2; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(q * 30, 0); g.lineTo(q * 30 + 40 + (q % 2) * 20, h); g.stroke(); } g.strokeStyle = '#c8a040'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }
        else { const a = st[0] === 'checkb' ? ['#6a4a2a', '#e8dcc8'] : ['#f4b6cf', '#fff0f6']; g.fillStyle = a[1]; g.fillRect(0, 0, w, h); g.fillStyle = a[0]; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); }
      });
      if (mat.map && !mat.userData.rep) { mat.userData.rep = 1; mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; }
      const w = W - 0.3, d = D - 0.3, g = new THREE.PlaneGeometry(w, d), uv = g.attributes && g.attributes.uv;
      if (uv) for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w / st[1], uv.getY(q) * d / st[1]);
      const m = new THREE.Mesh(g, mat); m.position.set(0, 0.05, D / 2); m.rotation.x = -Math.PI / 2; B.add(m);
    }

    // ---------- el armado completo ----------
    function nxInterior(T, o) {
      const W = o.W, D = o.D, H = o.H, du = o.du, door = o.door, i = o.i || 0, kind = NXK[o.kind] ? o.kind : 'shop';
      const B = nxFrame(T, o.x, o.z, o.dir), hw = W / 2 - 0.1, bv = D - 0.125, side = (i % 2) ? 1 : -1;
      const c = { T, B, W, D, H, hw, bv, du, door, i, side, kind, name: o.name, pal: o.pal, cashes: [] };
      const big = W >= 14 && D >= 10;
      if (NXK[kind].cash) NXK[kind].cash(c); else if (big) [-1, 1].forEach((q) => c.cashes.push({ u: q * W / 4, v: 3.2, w: 2.2 })); else { const cw = W >= 7 ? 2.0 : 1.5; c.cashes.push({ u: side * (hw - cw / 2 - 0.05), v: Math.min(D - 2.6, 2.7), w: cw }); }
      const inCash = (u, v, m) => c.cashes.some((q) => Math.abs(u - q.u) < q.w / 2 + m && v > q.v - 0.7 - m && v < q.v + 1.8 + m);
      c.inCash = inCash;
      c.spots = (dx, dv, v0, m) => {
        m = m || 0.55; const out = [], lim = hw - (W >= 7 ? 0.8 : 0.15) - m, vmax = bv - 1.6 - m;
        for (let v = v0 || 3.5; v <= vmax + 0.01; v += dv) for (let k = 0; ; k++) { const off = 1.15 + m + k * dx; if (off > lim) break; [-1, 1].forEach((q) => { const u = du + q * off; if (!inCash(u, v, m)) out.push([u, v]); }); }
        return out.slice(0, 4);
      };
      c.back = (uw, make) => { const n = Math.min(6, Math.max(1, Math.round((W - 0.4) / uw))), w = (W - 0.4) / n; for (let k = 0; k < n; k++) make(-W / 2 + 0.2 + w * (k + 0.5), bv - 0.25, w, k); };
      c.side = side;
      const sideWall = (sgn, v0, v1, uw, make) => { const n = Math.min(4, Math.floor((v1 - v0) / uw)); if (n < 1) return; const l = (v1 - v0) / n; for (let k = 0; k < n; k++) make(sgn * (hw - 0.23), v0 + l * (k + 0.5), l, k, sgn > 0 ? Math.PI / 2 : -Math.PI / 2); };
      c.sides = (uw, make) => { if (W < 9) return; [-1, 1].forEach((q) => { let v0 = 1.9; c.cashes.forEach((k) => { if (Math.abs(k.u - q * hw) < k.w / 2 + 1.0) v0 = Math.max(v0, k.v + 1.8); }); sideWall(q, v0, bv - 0.6 - (big ? 0 : 0.4), uw, make); }); };
      // ---- decoración común: zócalo, franja de color, rieles de luces, cartel del fondo, cuadros ----
      B.box(W - 0.3, 0.1, 0.04, 0x2a2a30, 0, 0.0, bv - 0.02); B.box(0.04, 0.1, D - 0.4, 0x2a2a30, -hw + 0.02, 0.0, D / 2); B.box(0.04, 0.1, D - 0.4, 0x2a2a30, hw - 0.02, 0.0, D / 2);
      B.box(W - 0.3, 0.26, 0.03, o.pal[1], 0, Math.min(H - 1.3, 3.2), bv - 0.015); B.box(W - 0.3, 0.03, 0.035, NXP.oro, 0, Math.min(H - 1.3, 3.2) + 0.26, bv - 0.017);
      NXO.riel(B, 0, Math.max(2.2, D * 0.35), W - 1.8, H, Math.max(2, Math.floor((W - 1.8) / 1.5)));
      if (D >= 9) NXO.riel(B, 0, D * 0.7, W - 1.8, H, Math.max(2, Math.floor((W - 1.8) / 1.5)));
      { const ph = B.at(0, bv - 0.1); T.sign(NXSLOGAN[kind], Math.min(W - 2.2, 5.4), 0.6, o.col, ph[0], Math.min(H - 0.7, 4.1), ph[1], o.RY); }
      nxPiso(T, B, kind, W, D);
      NXK[kind](c);
      // ---- la caja: mostrador, terminal de cobro, bolsas ---- (los rubros con caja propia, café y heladería, ya la armaron)
      c.cashes.forEach((q) => {
        if (q.custom) return;
        NXO.mostrador(B, q.u, q.v, q.w, 0.65, { col: o.pal[1], top: 0xe8dcc8, acc: o.pal[1] });
        NXO.pos(B, q.u + q.w / 2 - 0.45, 1.05, q.v, 0);
        NXO.regalo(B, q.u - q.w / 2 + 0.35, 1.05, q.v - 0.0, 0xf4f0e6, o.pal[1], 0.9); B.box(0.22, 0.3, 0.14, 0xe8dcc8, q.u - 0.1, 1.05, q.v - 0.05); B.box(0.2, 0.01, 0.12, o.pal[1], q.u - 0.1, 1.2, q.v - 0.05);
      });
      // ---- dependiente detrás de la caja (primer puesto) ----
      if (o.npc !== false && i % 3 === 0) {
        const q = c.cashes[0], cl = q.clerk || [q.u, q.v + 0.95], p = B.at(cl[0], cl[1]);
        T.npc({ name: 'Dependiente', label: 'DEPENDIENTE', yaw: Math.atan2(o.dir[0], o.dir[1]) + Math.PI, lines: [['Ya nada se vende, pero el local sigue en pie.', 'Si te sirve algo, llevalo. Ya no importa.'], ['Prefiero estar acá que afuera.', 'Con las luces prendidas se siente como antes.']][i % 2] }, p[0], p[1]);
      }
    }
