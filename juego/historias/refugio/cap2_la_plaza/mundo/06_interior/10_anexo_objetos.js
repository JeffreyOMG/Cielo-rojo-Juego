// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 10) ═══ contiene: nxFrame (v183 · marco de un local: grupo con ejes u/v y primitivas con geometría compartida: caja, cilindro, esfera, torno, toro, plano, vidrio, sub-grupo girado), nxTex (texturas de canvas con caché), NXO (biblioteca de objetos con forma real: maniquí, prenda, perchero redondo, góndola con productos, mostrador, caja registradora, silla, mesa, taburete, planta, lámpara colgante, riel de luces, zapato, laptop, teléfono, TV, oso de peluche, vitrina…) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v183 · «mejorar los objetos de los locales de planta baja».
    //  Antes: casi todo eran cajas (estante = 1 caja + cajitas, maniquí = 2 cilindros y una esfera, mesa = 1 tabla + 1 poste).
    //  Ahora cada objeto está armado con piezas con forma (tornos para botellas y jarrones, toros para anteojos y anillos, cilindros ahusados
    //  para patas, esferas achatadas para frutas/peluches, planos con textura para pantallas y menús…), pero con pocas mallas por objeto y
    //  con geometrías COMPARTIDAS (una sola BoxGeometry unitaria que se escala; un cilindro por cada relación radio-superior/radio-inferior),
    //  así el fusionador estático (StaticBatch) las junta igual que antes.
    //  Ejes del marco: u = a lo largo del frente (positivo hacia l = [dir.z, −dir.x]) · v = hacia el fondo (la pared de atrás está en v = D) · y = altura.
    //  Todo objeto «mira» hacia −v (hacia la puerta / el pasillo) salvo que se gire con ry.
    // ============================================================
    const NXP = { acero: 0xb8bcc4, aceroOsc: 0x5a5f68, negro: 0x14161a, blanco: 0xf4f0e6, madera: 0x8a5a32, maderaOsc: 0x5a3a1f, maderaCl: 0xc9a46a, crema: 0xe8dcc8, piel: 0xe0b894, oro: 0xe0b020, verde: 0x2a6a38, rosa: 0xd94a8a, azul: 0x2f6fd6 };
    const NXC6 = (i) => [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0xf4f0e6, 0x7a3aa8][((i % 6) + 6) % 6];
    const NXC8 = (i) => [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe0b020, 0xf4f0e6, 0x7a3aa8, 0x2a2a34, 0xd94a8a][((i % 8) + 8) % 8];

    // textura de canvas con caché → material sin luz (como los letreros). draw(g, w, h)
    function nxTex(T, key, w, h, draw) {
      const k = 'tx' + key; if (T.cache[k]) return T.cache[k];
      const tex = canvasTex(w, h, draw);
      return (T.cache[k] = T.basic(0xffffff, { map: tex, fog: false }));
    }

    // Marco de un local: (x, z) = punto del frente (coordenadas del mall) · dir = hacia dónde se interna. Devuelve B con las primitivas.
    function nxFrame(T, x, z, dir) {
      const alongZ = dir[1] !== 0, l = [dir[1], -dir[0]], G = T.cache.G || (T.cache.G = {});
      const geo = (k, f) => G[k] || (G[k] = f());
      const mt = (c) => Toon.mat(c), em = (c) => G['m' + c] || (G['m' + c] = T.basic(c, { fog: false }));
      const matOf = (c, o) => (o && o.em) ? em(c) : mt(c);
      const root = new THREE.Group(); root.position.set(T.MX + x, 0, T.MZ + z); root.rotation.y = Math.atan2(dir[0], dir[1]); scene.add(root);
      const rootSolid = (u, v, wu, dv, y0, y1) => { const px = x + l[0] * u + dir[0] * v, pz = z + l[1] * u + dir[1] * v, ex = (alongZ ? wu : dv) / 2, ez = (alongZ ? dv : wu) / 2; return T.solid(px - ex, px + ex, pz - ez, pz + ez, y0, y1); };
      const mk = (grp, solidFn) => {
        const B = {};
        const put = (m, u, y, v, o) => { m.position.set(u, y, v); if (o && (o.rx || o.ry || o.rz)) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); grp.add(m); return m; };
        // y = BASE (caja, cilindro, torno) · esfera y toro: y = CENTRO
        B.box = (w, h, d, col, u, yb, v, o) => { const m = new THREE.Mesh(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), matOf(col, o)); m.scale.set(w, h, d); return put(m, u, yb + h / 2, v, o); };
        B.glow = (w, h, d, col, u, yb, v, o) => B.box(w, h, d, col, u, yb, v, Object.assign({ em: true }, o));   // caja emisiva (sin luz real)
        B.cyl = (rt, rb, h, col, u, yb, v, o) => { const sg = (o && o.seg) || 8, k = 'c' + sg + '_' + (rt / rb).toFixed(3); const m = new THREE.Mesh(geo(k, () => new THREE.CylinderGeometry(rt / rb, 1, 1, sg)), matOf(col, o)); m.scale.set(rb, h, rb); return put(m, u, yb + h / 2, v, o); };
        B.sph = (r, col, u, yc, v, o) => { const sg = (o && o.seg) || 8, m = new THREE.Mesh(geo('s' + sg, () => new THREE.SphereGeometry(1, sg, Math.max(4, sg - 2))), matOf(col, o)), s = (o && o.s) || [1, 1, 1]; m.scale.set(r * s[0], r * s[1], r * s[2]); return put(m, u, yc, v, o); };
        B.lathe = (pts, col, u, yb, v, o) => { const sg = (o && o.seg) || 10, k = 'l' + sg + JSON.stringify(pts); const m = new THREE.Mesh(geo(k, () => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), sg)), matOf(col, o)); return put(m, u, yb, v, o); };
        B.tor = (R, r, col, u, yc, v, o) => { const k = 't' + (r / R).toFixed(3); const m = new THREE.Mesh(geo(k, () => new THREE.TorusGeometry(1, r / R, 6, 14)), matOf(col, o)); m.scale.set(R, R, R); return put(m, u, yc, v, o); };
        B.plane = (w, h, mat, u, yc, v, o) => { const m = new THREE.Mesh(geo('p', () => new THREE.PlaneGeometry(1, 1)), mat); m.scale.set(w, h, 1); return put(m, u, yc, v, o); };
        B.glass = (w, h, d, u, yb, v, op) => { const m = new THREE.Mesh(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), T.glass(op || 0.22)); m.scale.set(w, h, d); return put(m, u, yb + h / 2, v); };
        B.sub = (u, v, ry) => { const g = new THREE.Group(); g.position.set(u, 0, v); g.rotation.y = ry || 0; grp.add(g); const c = Math.cos(ry || 0), s = Math.sin(ry || 0), sw = Math.abs(s) > 0.5; return mk(g, (a, b, wa, db, y0, y1) => solidFn(u + a * c + b * s, v - a * s + b * c, sw ? db : wa, sw ? wa : db, y0, y1)); };
        B.solid = solidFn; B.add = (m) => grp.add(m);
        return B;
      };
      const B = mk(root, rootSolid);
      B.at = (u, v) => [x + l[0] * u + dir[0] * v, z + l[1] * u + dir[1] * v];
      B.T = T;
      return B;
    }

    const NXO = {};

    // ---------- gente de plástico ----------
    // maniquí de vitrina: base, poste, piernas (pantalón) o falda, torso con camisa, hombros, brazos, cuello y cabeza. h ≈ 1,75 m. o.falda = falda en vez de pantalón; o.ry = giro
    NXO.maniqui = (B, u, v, o) => {
      o = o || {}; const S = B.sub(u, v, o.ry === undefined ? 0 : o.ry), top = o.top || 0xc2342d, bot = o.bot || 0x2a2e3a, pel = o.pelo || 0x2a1c12, piel = 0xe6d8c4;
      S.cyl(0.3, 0.34, 0.04, 0x222226, 0, 0, 0, { seg: 12 });
      if (o.falda) { S.cyl(0.14, 0.26, 0.5, bot, 0, 0.72, 0, { seg: 10 }); S.cyl(0.035, 0.04, 0.72, piel, -0.07, 0.04, 0); S.cyl(0.035, 0.04, 0.72, piel, 0.07, 0.04, 0); }
      else { S.cyl(0.07, 0.085, 0.84, bot, -0.1, 0.04, 0, { seg: 6 }); S.cyl(0.07, 0.085, 0.84, bot, 0.1, 0.04, 0, { seg: 6 }); S.cyl(0.19, 0.2, 0.16, bot, 0, 0.8, 0, { seg: 10 }); }
      S.cyl(0.2, 0.15, 0.5, top, 0, 0.94, 0, { seg: 10 });                                   // torso (más ancho arriba)
      S.sph(0.2, top, 0, 1.44, 0, { s: [1.05, 0.3, 0.55], seg: 8 });                       // hombros
      S.cyl(0.045, 0.045, 0.1, piel, 0, 1.46, 0); S.sph(0.115, piel, 0, 1.68, 0, { s: [0.88, 1.1, 0.95] });   // cuello y cabeza
      if (o.pelo !== false) S.sph(0.12, pel, 0, 1.72, 0.025, { s: [0.96, 0.8, 1.0] });     // pelo
      S.cyl(0.04, 0.035, 0.5, top, -0.25, 0.94, 0, { rz: 0.1 }); S.cyl(0.04, 0.035, 0.5, top, 0.25, 0.94, 0, { rz: -0.1 });   // brazos (mangas)
      S.sph(0.04, piel, -0.285, 0.9, 0); S.sph(0.04, piel, 0.285, 0.9, 0);                    // manos
      if (!o.libre) B.solid(u, v, 0.6, 0.6);
    };

    // prenda en gancho: y = altura del gancho. Camiseta (cuerpo + 2 mangas + cuello); o.largo para vestido/abrigo; o.manga=false chaleco
    NXO.prenda = (S, u, y, v, col, o) => {
      o = o || {}; const w = o.w || 0.46, h = o.h || 0.6, ry = o.ry || 0;
      S.box(w, h, 0.055, col, u, y - h - 0.03, v, { ry });
      if (o.manga !== false) { const dx = (w / 2 + 0.07) * Math.cos(ry), dz = -(w / 2 + 0.07) * Math.sin(ry); S.box(0.2, 0.15, 0.055, col, u - dx, y - 0.2, v - dz, { rz: 0.7, ry }); S.box(0.2, 0.15, 0.055, col, u + dx, y - 0.2, v + dz, { rz: -0.7, ry }); }
    };

    // perchero redondo: poste, base en estrella (disco), aro y n prendas colgadas alrededor
    NXO.perchero = (B, u, v, n, c0, o) => {
      o = o || {}; const S = B.sub(u, v, 0), R = 0.46;
      S.cyl(0.02, 0.025, 1.5, NXP.acero, 0, 0, 0); S.cyl(0.26, 0.3, 0.04, NXP.aceroOsc, 0, 0, 0, { seg: 10 });
      S.tor(R, 0.014, NXP.acero, 0, 1.5, 0, { rx: Math.PI / 2 }); S.cyl(0.035, 0.035, 0.06, NXP.acero, 0, 1.5, 0);
      for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n; NXO.prenda(S.sub(Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), -a), 0, 1.5, 0, NXC8(c0 + k * 3 + (k % 2)), { w: 0.34, h: o.h || 0.55, ry: 0 }); }
      B.solid(u, v, 1.1, 1.1);
    };
    // riel de pared con prendas colgadas (largo w a lo largo de u, contra la pared del fondo)
    NXO.rielPared = (B, u, v, w, c0, o) => {
      o = o || {}; const n = Math.max(2, Math.floor(w / 0.42)), y = o.y || 1.75;
      B.cyl(0.015, 0.015, w, NXP.acero, u, y - w / 2, v, { rz: Math.PI / 2 });                // varilla (horizontal: la giramos sobre el eje z)
      B.box(0.04, 0.04, 0.35, NXP.aceroOsc, u - w / 2 + 0.05, y - 0.02, v + 0.15); B.box(0.04, 0.04, 0.35, NXP.aceroOsc, u + w / 2 - 0.05, y - 0.02, v + 0.15);
      for (let k = 0; k < n; k++) NXO.prenda(B, u - w / 2 + 0.2 + k * (w - 0.4) / Math.max(1, n - 1), y, v, NXC8(c0 + k + (k >> 2)), { w: 0.36, h: o.h || 0.62, ry: 0.0 });
    };

    // ---------- mostrador, caja, muebles ----------
    // caja registradora / punto de venta sobre una tapa a altura yb: pantalla táctil con brillo, lector de tarjeta, impresora de recibos
    NXO.pos = (B, u, yb, v, ry) => {
      const S = B.sub(u, v, ry || 0), pan = nxTex(B.T, 'pos', 128, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#12332a'); gr.addColorStop(1, '#1f7a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#9dffc8'; g.font = '700 16px Arial'; g.textAlign = 'left'; g.fillText('TOTAL', 8, 22); g.font = '900 30px Arial'; g.fillText('$ 0', 8, 58); g.fillStyle = 'rgba(255,255,255,.35)'; for (let q = 0; q < 4; q++) g.fillRect(8 + q * 29, 72, 24, 14); });
      S.box(0.36, 0.03, 0.3, NXP.negro, 0, yb, 0); S.cyl(0.03, 0.04, 0.2, NXP.aceroOsc, 0, yb + 0.03, 0.06);
      S.box(0.34, 0.24, 0.035, NXP.negro, 0, yb + 0.22, 0.06, { rx: -0.2 }); S.plane(0.3, 0.2, pan, 0, yb + 0.235, 0.0815, { rx: -0.2 });
      S.box(0.12, 0.03, 0.18, NXP.aceroOsc, 0.3, yb, -0.05, { rx: 0.35 }); S.box(0.14, 0.14, 0.14, 0xe8e8ec, -0.32, yb, 0.0);
    };
    // mostrador con tapa, zócalo, panel frontal de color y voladizo. u,v = centro · w a lo largo de u · d de fondo. o.col cuerpo, o.top tapa, o.acc panel
    NXO.mostrador = (B, u, v, w, d, o) => {
      o = o || {}; const col = o.col || NXP.maderaOsc, top = o.top || 0xe8dcc8, acc = o.acc || col;
      B.box(w, 0.1, d, 0x222226, u, 0, v);                                                  // zócalo oscuro
      B.box(w - 0.04, 0.9, d - 0.04, col, u, 0.1, v);
      B.box(w - 0.5, 0.5, 0.025, acc, u, 0.3, v - d / 2 - 0.0, { }); B.box(w - 0.4, 0.04, 0.03, NXP.oro, u, 0.8, v - d / 2 - 0.005);   // panel y moldura
      B.box(w + 0.08, 0.05, d + 0.16, top, u, 1.0, v - 0.04);                               // tapa con voladizo hacia el cliente
      if (o.solid !== false) B.solid(u, v, w + 0.08, d + 0.16);
    };
    // silla de local: asiento, respaldo, 4 patas. ry = giro (mira hacia −v)
    NXO.silla = (B, u, v, ry, col, o) => {
      o = o || {}; const S = B.sub(u, v, ry || 0), h = o.h || 0.45;
      S.box(0.42, 0.05, 0.42, col, 0, h, 0); S.box(0.42, 0.42, 0.04, col, 0, h + 0.05, 0.2);
      [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach((q) => S.cyl(0.016, 0.02, h, NXP.aceroOsc, q[0], 0, q[1], { seg: 5 }));
    };
    // taburete alto con asiento redondo, aro para los pies y 3 patas
    NXO.taburete = (B, u, v, col, h) => {
      h = h || 0.7; B.cyl(0.2, 0.2, 0.06, col, u, h - 0.06, v, { seg: 10 }); B.cyl(0.03, 0.03, h - 0.06, NXP.aceroOsc, u, 0, v, { seg: 6 });
      B.cyl(0.19, 0.19, 0.03, NXP.aceroOsc, u, 0, v, { seg: 10 }); B.tor(0.15, 0.012, NXP.acero, u, h * 0.4, v, { rx: Math.PI / 2 });
    };
    // mesa redonda de café: tapa, pie y base
    NXO.mesaRedonda = (B, u, v, r, col, h) => {
      h = h || 0.74; B.cyl(r, r, 0.04, col, u, h - 0.04, v, { seg: 14 }); B.cyl(0.04, 0.05, h - 0.04, NXP.aceroOsc, u, 0.03, v, { seg: 6 }); B.cyl(0.26, 0.3, 0.03, NXP.aceroOsc, u, 0, v, { seg: 10 });
      B.solid(u, v, r * 2, r * 2);
    };
    // mesa rectangular con 4 patas (o.h altura, o.col tapa). Con colisión.
    NXO.mesa = (B, u, v, w, d, col, o) => {
      o = o || {}; const h = o.h || 0.8;
      B.box(w, 0.05, d, col, u, h - 0.05, v); B.box(w - 0.12, 0.08, d - 0.12, NXP.maderaOsc, u, h - 0.13, v);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => B.cyl(0.03, 0.04, h - 0.05, NXP.maderaOsc, u + q[0] * (w / 2 - 0.08), 0, v + q[1] * (d / 2 - 0.08), { seg: 5 }));
      if (o.solid !== false) B.solid(u, v, w, d);
    };
    // banco / puf redondo tapizado
    NXO.puf = (B, u, v, col) => { B.cyl(0.26, 0.29, 0.38, col, u, 0.04, v, { seg: 10 }); B.cyl(0.27, 0.27, 0.04, 0xe8dcc8, u, 0.42, v, { seg: 10 }); B.cyl(0.3, 0.3, 0.04, 0x222226, u, 0, v, { seg: 10 }); B.solid(u, v, 0.6, 0.6, 0, 0.6); };
    // sillón: asiento, respaldo y brazos (mira hacia −v por defecto)
    NXO.sillon = (B, u, v, ry, col) => {
      const S = B.sub(u, v, ry || 0);
      S.box(0.9, 0.2, 0.85, col, 0, 0.14, 0); S.box(0.9, 0.55, 0.2, col, 0, 0.3, 0.33); S.box(0.16, 0.34, 0.85, col, -0.43, 0.14, 0); S.box(0.16, 0.34, 0.85, col, 0.43, 0.14, 0);
      S.box(0.62, 0.1, 0.55, 0xe8dcc8, 0, 0.34, -0.05); [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]].forEach((q) => S.cyl(0.03, 0.04, 0.14, NXP.maderaOsc, q[0], 0, q[1], { seg: 5 }));
      B.solid(u, v, 1.0, 1.0, 0, 1.0);
    };
    // planta en maceta: maceta de torno, tierra, hojas (esferas aplastadas) y flores; h = alto total aprox.
    NXO.planta = (B, u, v, h, o) => {
      o = o || {}; h = h || 1.1; const S = B.sub(u, v, 0), n = 6;
      S.lathe([[0.001, 0], [0.15, 0], [0.2, 0.32], [0.23, 0.35], [0.2, 0.35], [0.001, 0.3]], o.pot || 0xa4502e, 0, 0, 0, { seg: 9 }); S.cyl(0.19, 0.19, 0.02, 0x3a2a1a, 0, 0.33, 0, { seg: 9 });
      S.cyl(0.012, 0.02, h - 0.3, 0x4a6a32, 0, 0.34, 0, { seg: 5 });
      for (let k = 0; k < n; k++) { const a = k * 2.4; S.sph(0.2, k % 2 ? 0x2f7a3a : 0x3f8f45, Math.cos(a) * 0.18, h - 0.2 + (k % 3) * 0.1 - 0.15, Math.sin(a) * 0.18, { s: [0.7, 1.0, 0.5], ry: -a, rz: 0.5 }); }
      S.sph(0.17, 0x2a6a38, 0, h, 0, { s: [1, 0.8, 1] });
      if (o.flores) for (let k = 0; k < 3; k++) S.sph(0.05, [0xd94a8a, 0xf2c230, 0xf4f0e6][k], Math.cos(k * 2.1) * 0.14, h + 0.1 + (k % 2) * 0.06, Math.sin(k * 2.1) * 0.14);
      if (o.solid !== false) B.solid(u, v, 0.5, 0.5);
    };
    // lámpara colgante: cable, pantalla cónica y foco emisivo (no suma luz real)
    NXO.colgante = (B, u, y, v, H, col) => {
      B.cyl(0.006, 0.006, H - y, 0x222226, u, y, v, { seg: 4 }); B.cyl(0.06, 0.24, 0.22, col, u, y - 0.22, v, { seg: 10 }); B.sph(0.07, 0xfff1c8, u, y - 0.2, v, { em: true });
    };
    // riel de luces en el techo con focos orientables (H = altura del techo; w a lo largo de u)
    NXO.riel = (B, u, v, w, H, n) => {
      n = n || Math.max(2, Math.floor(w / 1.2)); B.box(w, 0.04, 0.07, 0x222226, u, H - 0.2, v);
      for (let k = 0; k < n; k++) { const uu = u - w / 2 + (k + 0.5) * w / n; B.cyl(0.04, 0.06, 0.16, NXP.negro, uu, H - 0.4, v, { rx: 0.5, seg: 6 }); B.cyl(0.035, 0.035, 0.012, 0xfff1c8, uu, H - 0.485, v - 0.05, { rx: 0.5, seg: 6, em: true }); }
    };
    // cuadro / póster en la pared: marco + lámina de color con una figura simple. kind = tema del dibujo
    NXO.cuadro = (B, u, y, v, w, h, mat, ry) => {
      B.box(w + 0.08, h + 0.08, 0.04, 0x2a2a30, u, y - 0.04, v - 0.0, { ry: ry || 0 }); B.plane(w, h, mat, u, y + h / 2, v - 0.025, { ry: Math.PI + (ry || 0) });
    };
    // espejo de pared con marco
    NXO.espejo = (B, u, y, v, w, h) => { B.box(w + 0.1, h + 0.1, 0.05, NXP.maderaCl, u, y, v); B.box(w, h, 0.02, 0xcfe4ee, u, y + 0.05, v - 0.026, { em: true }); B.box(w * 0.3, h * 0.9, 0.01, 0xf4fbff, u - w * 0.22, y + 0.05 + h * 0.05, v - 0.04, { em: true, rz: 0.3 }); };
    // alfombra con borde
    NXO.alfombra = (B, u, v, w, d, col, bor) => { B.box(w, 0.012, d, bor || 0x2a2a34, u, 0.04, v); B.box(w - 0.2, 0.016, d - 0.2, col, u, 0.04, v); };
    // canasta de compras (cesta con asa) y pila
    NXO.canasta = (B, u, yb, v, col) => { B.box(0.4, 0.2, 0.28, col, u, yb, v); B.box(0.36, 0.02, 0.24, NXP.negro, u, yb + 0.2, v); B.tor(0.17, 0.012, NXP.aceroOsc, u, yb + 0.26, v, { s: 1 }); };
    // etiqueta de precio (cartelito) frente a un producto
    NXO.precio = (B, u, y, v, ry) => { B.box(0.1, 0.06, 0.012, 0xffe14a, u, y, v, { ry: ry || 0 }); };

    // ---------- productos (S = marco o sub-marco; x, y = tope del estante, z = profundidad) ----------
    const NXBOT = [[0.0001, 0], [0.045, 0], [0.05, 0.02], [0.05, 0.16], [0.03, 0.21], [0.026, 0.25], [0.0001, 0.25]];
    const NXJAR = [[0.0001, 0], [0.055, 0], [0.06, 0.01], [0.06, 0.1], [0.05, 0.11], [0.0001, 0.11]];
    const NXVASO = [[0.0001, 0], [0.09, 0], [0.13, 0.12], [0.14, 0.26], [0.1, 0.32], [0.05, 0.36], [0.06, 0.4], [0.0001, 0.4]];
    NXO.botella = (S, x, y, z, k) => { S.lathe(NXBOT, [0x7a4a1a, 0xd9a02a, 0xf4f6f8, 0x3a8fd6, 0x3fb06a][k % 5], x, y, z, { seg: 7 }); S.cyl(0.026, 0.026, 0.04, k % 2 ? 0xf4f6f8 : 0x1f6f3a, x, y + 0.25, z, { seg: 7 }); };
    NXO.tarro = (S, x, y, z, k) => { S.lathe(NXJAR, NXC8(k + 1), x, y, z, { seg: 7 }); };
    NXO.caja = (S, x, y, z, k) => { S.box(0.16, 0.22, 0.1, NXC8(k), x, y, z); };
    NXO.lata = (S, x, y, z, k) => { S.cyl(0.04, 0.04, 0.12, NXC8(k), x, y, z, { seg: 7 }); };
    NXO.libro = (S, x, y, z, k, w) => { const c = [0x2f6fd6, 0x8a2a1a, 0x1f8f4e, 0xe0b020, 0x3a2a4a, 0xd9482b, 0x1f4f7a, 0xe8dcc8][k % 8]; w = w || (0.035 + 0.01 * (k % 4)); S.box(w, 0.2 + 0.03 * ((k * 5) % 4), 0.15, c, x, y, z); };
    // zapato deportivo (suela blanca, capellada de color, puntera, lengüeta, cordones, talón). ry = giro; (x, y, z) = apoyo
    NXO.zapatilla = (S, x, y, z, col, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.3, 0.04, 0.11, 0xf4f0e6, 0, y, 0); T2.box(0.16, 0.1, 0.1, col, 0.06, y + 0.04, 0); T2.sph(0.06, col, -0.07, y + 0.07, 0, { s: [1.4, 0.7, 0.95], seg: 6 });
    };
    // zapato de vestir / tacón (suela fina, cuerpo, taco)
    NXO.tacon = (S, x, y, z, col, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.24, 0.02, 0.075, col, 0, y + 0.07, 0); T2.box(0.12, 0.07, 0.07, col, 0.05, y + 0.09, 0, { rz: -0.2 }); T2.cyl(0.012, 0.016, 0.08, 0x222226, 0.1, y, 0, { seg: 5 });
    };
    // caja de zapatos con tapa y franja
    NXO.cajaZapatos = (S, x, y, z, col, ry) => { S.box(0.34, 0.12, 0.2, col, x, y, z, { ry: ry || 0 }); S.box(0.35, 0.03, 0.21, 0xf4f0e6, x, y + 0.12, z, { ry: ry || 0 }); };
    // oso de peluche (esferas): cuerpo, cabeza, hocico, nariz, orejas, brazos y patas. s = escala
    NXO.oso = (B, u, v, s, col, ry, solid) => {
      s = s || 1; const S = B.sub(u, v, ry || 0), cl = 0xe8d4b0;
      S.sph(0.2 * s, col, 0, 0.3 * s, 0, { s: [1, 1.1, 0.9] }); S.sph(0.13 * s, cl, 0, 0.28 * s, -0.1 * s, { s: [1, 1.1, 0.5] });
      S.sph(0.16 * s, col, 0, 0.68 * s, 0, {}); S.sph(0.07 * s, cl, 0, 0.64 * s, -0.12 * s, { s: [1, 0.8, 0.8] }); S.sph(0.025 * s, 0x14161a, 0, 0.66 * s, -0.19 * s);
      S.sph(0.06 * s, col, -0.12 * s, 0.82 * s, 0); S.sph(0.06 * s, col, 0.12 * s, 0.82 * s, 0); S.sph(0.018 * s, 0x14161a, -0.06 * s, 0.72 * s, -0.14 * s); S.sph(0.018 * s, 0x14161a, 0.06 * s, 0.72 * s, -0.14 * s);
      S.sph(0.075 * s, col, -0.24 * s, 0.3 * s, -0.04 * s, { s: [0.8, 1.3, 0.9] }); S.sph(0.075 * s, col, 0.24 * s, 0.3 * s, -0.04 * s, { s: [0.8, 1.3, 0.9] });
      S.sph(0.09 * s, col, -0.12 * s, 0.07 * s, -0.08 * s, { s: [1, 0.8, 1.3] }); S.sph(0.09 * s, col, 0.12 * s, 0.07 * s, -0.08 * s, { s: [1, 0.8, 1.3] });
      if (solid) B.solid(u, v, 0.5 * s, 0.5 * s, 0, 1);
    };
    // osito simple (4 mallas) para estantes: cuerpo, cabeza y 2 orejas
    NXO.osito = (S, x, y, z, col) => { S.sph(0.1, col, x, y + 0.1, z, { s: [1, 1.1, 0.9], seg: 6 }); S.sph(0.075, col, x, y + 0.26, z, { seg: 6 }); S.sph(0.03, col, x - 0.06, y + 0.32, z, { seg: 5 }); S.sph(0.03, col, x + 0.06, y + 0.32, z, { seg: 5 }); };
    // laptop abierta: base, teclado, pantalla inclinada con brillo
    NXO.laptop = (S, x, y, z, mat, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.34, 0.016, 0.24, NXP.acero, 0, y, 0); T2.box(0.28, 0.004, 0.1, 0x2a2e36, 0, y + 0.016, -0.03); T2.box(0.12, 0.002, 0.06, 0x8a8f98, 0, y + 0.016, 0.07);
      T2.box(0.34, 0.23, 0.012, NXP.acero, 0, y + 0.01, 0.11, { rx: 0.3 }); T2.plane(0.3, 0.2, mat, 0, y + 0.12, 0.0935, { ry: Math.PI, rx: 0.3 });
    };
    // teléfono sobre soporte inclinado (varios tamaños de pantalla brillante)
    NXO.telefono = (S, x, y, z, mat, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.1, 0.012, 0.1, NXP.aceroOsc, 0, y, 0); T2.box(0.075, 0.15, 0.01, NXP.negro, 0, y + 0.02, 0.01, { rx: 0.35 }); T2.plane(0.065, 0.13, mat, 0, y + 0.095, -0.0095, { ry: Math.PI, rx: 0.35 });
    };
    // televisor de pared/soporte: marco negro, pantalla con textura, pie
    NXO.tv = (B, u, yb, v, w, h, mat, pie) => {
      B.box(w + 0.06, h + 0.06, 0.06, NXP.negro, u, yb, v); B.plane(w, h, mat, u, yb + h / 2 + 0.03, v - 0.032, { ry: Math.PI });
      if (pie) { B.box(0.5, 0.03, 0.28, NXP.negro, u, 0, v); B.cyl(0.03, 0.04, yb, NXP.aceroOsc, u, 0.03, v + 0.0); }
    };
    // pantalla de fondo (degradado con onda) — dos variantes cacheadas
    NXO.matPantalla = (T, k) => nxTex(T, 'scr' + (k % 3), 128, 80, (g, w, h) => {
      const c = [['#0a1a4a', '#2fd0ff', '#ff4fd8'], ['#2a0a3a', '#ff8a3a', '#ffe14a'], ['#06281a', '#34e0a0', '#7dff6a']][k % 3], gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = c[2]; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h * 0.6 + Math.sin(x / 14 + k) * h * 0.14; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(w * 0.78, h * 0.25, h * 0.1, 0, 7); g.fill();
    });
    // anteojos de frente: 2 aros (toro), puente; col del armazón; sol = lentes oscuros llenos
    NXO.anteojos = (S, x, y, z, col, sol) => {
      if (sol) { S.cyl(0.05, 0.05, 0.01, col, x - 0.07, y - 0.05, z, { rx: Math.PI / 2, seg: 7 }); S.cyl(0.05, 0.05, 0.01, col, x + 0.07, y - 0.05, z, { rx: Math.PI / 2, seg: 7 }); }
      else { S.tor(0.05, 0.008, col, x - 0.07, y, z, {}); S.tor(0.05, 0.008, col, x + 0.07, y, z, {}); }
    };
    // helado: cucurucho (cono) + 1 a 3 bolas de colores
    NXO.cono = (S, x, y, z, cols) => {
      S.cyl(0.001, 0.035, 0.12, 0xd9a24a, x, y, z, { seg: 8 }); S.cyl(0.036, 0.036, 0.006, 0xb8803a, x, y + 0.112, z, { seg: 8 });
      cols.forEach((c, k) => S.sph(0.04 - k * 0.004, c, x, y + 0.16 + k * 0.065, z, { s: [1, 0.95, 1] }));
    };
    // taza con plato y café
    NXO.taza = (S, x, y, z, col) => { S.cyl(0.05, 0.05, 0.012, 0xf4f0e6, x, y, z, { seg: 7 }); S.cyl(0.032, 0.026, 0.06, col || 0xf4f0e6, x, y + 0.012, z, { seg: 7 }); };
    // pastel con cobertura y cereza; dona: toro de colores
    NXO.pastel = (S, x, y, z, col, top) => { S.cyl(0.085, 0.09, 0.07, col, x, y, z, { seg: 10 }); S.cyl(0.087, 0.087, 0.012, top, x, y + 0.07, z, { seg: 10 }); };
    NXO.dona = (S, x, y, z, col) => { S.tor(0.04, 0.02, col, x, y + 0.022, z, { rx: Math.PI / 2 }); };
    NXO.croissant = (S, x, y, z, ry) => { S.sph(0.05, 0xd9a24a, x, y + 0.035, z, { s: [1.5, 0.7, 0.8], ry: ry || 0 }); };
    // jarrón de torno con flores
    NXO.jarron = (S, x, y, z, col, flores) => { S.lathe(NXVASO, col, x, y, z, { seg: 9 }); for (let k = 0; k < Math.min(3, flores || 3); k++) { const a = k * 2.1; S.sph(0.045, [0xd94a8a, 0xf2c230, 0xf4f0e6, 0xc2342d][k % 4], x + Math.cos(a) * 0.1, y + 0.68, z + Math.sin(a) * 0.1); } };
    // caja de regalo con moño en cruz
    NXO.regalo = (S, x, y, z, col, cinta, s) => { s = s || 1; S.box(0.22 * s, 0.18 * s, 0.22 * s, col, x, y, z); S.box(0.226 * s, 0.18 * s, 0.04 * s, cinta, x, y, z); S.box(0.04 * s, 0.182 * s, 0.226 * s, cinta, x, y, z); if (s >= 1.2) S.sph(0.04 * s, cinta, x, y + 0.2 * s, z, { s: [1.4, 0.7, 0.7] }); };
    // vela en vaso con llama emisiva
    NXO.vela = (S, x, y, z, col) => { S.cyl(0.04, 0.036, 0.09, col, x, y, z, { seg: 8 }); S.sph(0.012, 0xffd25a, x, y + 0.125, z, { em: true, s: [0.8, 1.6, 0.8] }); };
    // globo terráqueo con aro y pie
    NXO.globo = (B, u, yb, v) => { B.cyl(0.1, 0.12, 0.03, NXP.maderaOsc, u, yb, v, { seg: 8 }); B.cyl(0.012, 0.012, 0.22, NXP.oro, u, yb + 0.03, v, { seg: 5 }); B.sph(0.16, 0x2f6fd6, u, yb + 0.31, v, { seg: 10 }); B.sph(0.162, 0x3f8f45, u - 0.03, yb + 0.33, v - 0.02, { s: [0.6, 0.7, 0.4], seg: 7 }); B.tor(0.19, 0.008, NXP.oro, u, yb + 0.31, v, { ry: 1.2 }); };
    // banco de entrenamiento/par de mancuernas
    NXO.mancuerna = (S, x, y, z, kg) => { const r = 0.05 + kg * 0.004; S.cyl(0.014, 0.014, 0.24, NXP.aceroOsc, x, y - 0.12, z, { rz: Math.PI / 2, seg: 5 }); S.cyl(r, r, 0.04, NXP.negro, x - 0.1, y - 0.02, z, { rz: Math.PI / 2, seg: 8 }); S.cyl(r, r, 0.04, NXP.negro, x + 0.1, y - 0.02, z, { rz: Math.PI / 2, seg: 8 }); };
    NXO.pelota = (S, x, y, z, k) => { const c = [0xe8dcc8, 0xe08a1e, 0xc2342d, 0x2f6fd6][k % 4]; S.sph(0.11, c, x, y + 0.11, z, { seg: 8 }); if (k % 4 === 1) { S.tor(0.11, 0.004, 0x222226, x, y + 0.11, z, {}); S.tor(0.11, 0.004, 0x222226, x, y + 0.11, z, { ry: Math.PI / 2 }); } else if (k % 4 === 0) { S.sph(0.04, 0x14161a, x, y + 0.2, z - 0.05, { s: [1, 0.4, 1] }); } };
    // rollo de yoga (cilindro acostado)
    NXO.yoga = (S, x, y, z, col) => S.cyl(0.075, 0.075, 0.6, col, x, y, z, { rx: Math.PI / 2, seg: 8 });
