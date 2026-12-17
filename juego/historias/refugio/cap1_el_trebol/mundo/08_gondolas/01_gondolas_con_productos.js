// ═══ CAP 1 · MUNDO · gondolas · 01/01 ═══ contiene: TOPS, LIM, stockShelf, cur, type, sz, run, stockSide ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- góndolas con productos ----------
    batchOn = true;   // v33: desde acá hasta el reloj todo es estático (se fusiona)
    const TOPS = [0.18, 0.575, 1.125, 1.675];
    const LIM = [0.33, 0.49, 0.49, 0.49];            // altura máxima por nivel
    // llena un estante con tandas de productos del mismo tipo
    function stockShelf(cx, cz, len, side, top, lim, pool, front, gap) {   // gap: {a,b} tramo (relativo al centro) ocupado por un poste
      let cur = -len / 2 + 0.18, tries = 0;
      while (cur < len / 2 - 0.1) {
        const type = pool[Math.floor(rnd() * pool.length)];
        const sz = Products.size(type);
        if (sz.h > lim) { if (++tries > 60) return; continue; }
        const run = 1 + Math.floor(rnd() * 2);
        for (let i = 0; i < run; i++) {
          if (gap && cur + sz.w > gap.a && cur < gap.b) cur = gap.b;   // v76: salta el poste central
          if (cur + sz.w > len / 2 - 0.08) return;
          const p = stat(type);
          p.position.set(cx + cur + sz.w / 2, top, cz + side * (front - sz.d / 2 - 0.02));
          p.rotation.y = side > 0 ? 0 : Math.PI;
          cur += sz.w + 0.012;
        }
      }
    }
    function stockSide(cx, cz, len, side, pool, front, gap) {
      TOPS.forEach((top, i) => stockShelf(cx, cz, len, side, top, LIM[i], pool, front, gap));
      // Sin etiquetas de precio: góndolas limpias, solo productos y categorías.
    }
    // sides: { '1': [texto, pool], '-1': [texto, pool] }
    function gondola(cx, cz, len, sides) {
      const D = 0.9;
      ao(cx, cz, len + 0.1, D);
      box(len, 0.18, D, 0x2f6fd6, cx, 0.09, cz, { solid: true, t: 0.02 });             // zócalo
      box(len, 2.17, 0.06, 0xffe8b3, cx, 1.185, cz, { t: 0.015 });                      // panel trasero
      [0.55, 1.1, 1.65].forEach((y) => box(len, 0.05, D - 0.02, 0x2f6fd6, cx, y, cz, { t: 0.012 }));
      [-len / 2, len / 2].forEach((dx) => box(0.08, 2.27, D + 0.02, 0x2f6fd6, cx + dx, 1.135, cz, { t: 0.02 }));   // v95: llegan hasta 2.27, 2 cm dentro de la cabecera (2.25): sin rendija   // v76: 2.2 (antes 2.3) → no coincide con la cabecera
      box(len + 0.08, 0.3, D + 0.05, 0xf28c28, cx, 2.4, cz, { t: 0.03 });             // cabecera naranja
      [1, -1].forEach((s) => {
        const [txt, pool] = sides[s];
        stockSide(cx, cz, len, s, pool, D / 2 - 0.02);
        label(txt, 2.0, 0.25, '#fff3d6', '#c2410c', 42, cx, 2.4, cz + s * (D / 2 + 0.04), s > 0 ? 0 : Math.PI);
      });
      hang(sides[-1][0], sides[1][0], 1.9, cx, 3.35, cz, 0);
    }
    const LIMP = ['detergente', 'lavandina', 'jabon', 'papel'];
    const ALM = ['yerba', 'arroz', 'aceite', 'fideos', 'cereal'];
    const CONS = ['lata', 'atun', 'choclo', 'lata'];
    const DULCE = ['galletitas', 'cereal', 'jugo', 'galletitas'];
    const BEB = ['gaseosa', 'agua', 'jugo', 'gaseosa'];

    gondola(-5.75, 5.0, 5.7, { '-1': ['LIMPIEZA', LIMP], '1': ['CONSERVAS', CONS] });
    gondola(5.75, 5.0, 5.7, { '-1': ['ALMACÉN', ALM], '1': ['PASTAS Y ARROZ', ['fideos', 'arroz', 'fideos']] });
    gondola(-5.75, 8.0, 5.7, { '-1': ['GALLETITAS Y DULCES', DULCE], '1': ['CAFÉ Y CEREALES', ['yerba', 'cereal', 'galletitas']] });
    gondola(5.75, 8.0, 5.7, { '-1': ['JUGOS Y LÁCTEOS', ['jugo', 'leche', 'yogur']], '1': ['ACEITES Y LATAS', ['aceite', 'lata', 'atun', 'choclo']] });

    // cabeceras de góndola (promos) en los extremos que dan al pasillo central
    function endcap(x, z, type, rot) {
      box(0.95, 0.14, 0.95, 0xb5834a, x, 0.07, z, { solid: true, t: 0.02 });
      ao(x, z, 0.95, 0.95);
      const sz = Products.size(type), dir = rot > 0 ? 1 : -1;      // dir: hacia dónde mira el frente (±X)
      // El ancho del producto corre a lo largo de Z y su fondo a lo largo de X: se acomoda en grilla exacta
      const nz = Math.max(1, Math.floor(0.86 / (sz.w + 0.012)));
      const nx = Math.max(1, Math.min(3, Math.floor(0.86 / (sz.d + 0.012))));
      const nl = Math.max(1, Math.min(4, Math.floor(1.05 / sz.h)));
      const rowW = nz * (sz.w + 0.012);
      for (let lv = 0; lv < nl; lv++) for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
        const p = stat(type);
        p.position.set(x + dir * (0.43 - sz.d / 2 - ix * (sz.d + 0.012)), 0.14 + lv * sz.h, z - rowW / 2 + (iz + 0.5) * (sz.w + 0.012));
        p.rotation.y = rot;
      }
      // cartel de oferta sobre un palito, en el borde de atrás (no se mete entre los productos)
      box(0.04, 1.3, 0.04, 0x222222, x - dir * 0.43, 0.8, z, { t: 0.01 });
      label('¡OFERTA!', 0.9, 0.3, '#d42a2a', '#fff', 46, x - dir * 0.41, 1.5, z, rot);
    }
    endcap(-2.35, 5.0, 'cereal', Math.PI / 2);
    endcap(2.35, 5.0, 'yerba', -Math.PI / 2);
    endcap(-2.35, 8.0, 'aceite', Math.PI / 2);
    endcap(2.35, 8.0, 'gaseosa', -Math.PI / 2);

    // estantería contra la pared del fondo (bebidas): dos tramos y, en el medio, la puerta de la bodega
    const WD = 0.7;
    [-6.05, 6.05].forEach((cx) => {
      const len = 9.9;
      box(len, 0.18, WD, 0x2f6fd6, cx, 0.09, 10.45, { solid: true, t: 0.02 });
      ao(cx, 10.45, len, WD);
      box(len, 2.1, 0.06, 0xffe8b3, cx, 1.15, 10.765, { t: 0.015 });   // v78: 5 mm hacia adelante (coplanar con el zócalo de la pared)
      [0.55, 1.1, 1.65].forEach((y) => box(len, 0.05, WD - 0.02, 0x2f6fd6, cx, y, 10.45, { t: 0.012 }));
      [-len / 2, 0, len / 2].forEach((dx) => box(0.08, 2.2, WD + 0.02, 0x2f6fd6, cx + dx, 1.1, 10.45, { t: 0.02 }));
      box(len + 0.08, 0.3, WD + 0.05, 0xf28c28, cx, 2.4, 10.45, { t: 0.03 });
      stockSide(cx, 10.45, len - 0.1, -1, BEB, WD / 2 - 0.02, { a: -0.06, b: 0.06 });
      label('BEBIDAS', 3, 0.3, '#fff3d6', '#c2410c', 52, cx, 2.4, 10.45 - (WD + 0.05) / 2 - 0.02, Math.PI);
    });

    // v32: la isla de ofertas del centro del fondo se QUITÓ: tapaba el pasillo que lleva a la puerta de la bodega.
    // Ahora el pasillo central (x -1.9..1.9) llega libre hasta la puerta, con zona rayada en el piso y cartel colgante.
    (function bodegaAccess() {
      const tex = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1a1a1a';
        for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + 16, h); g.lineTo(i + 16 + h, 0); g.lineTo(i + h, 0); g.fill(); }
        g.clearRect(22, 22, w - 44, h - 44);
      });
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), decal(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85 })));
      fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.007, 9.45); scene.add(fl);
      hang('BODEGA ▲ SOLO PERSONAL', 'BODEGA ▲ SOLO PERSONAL', 2.4, 0, 3.3, 7.2, 0, '#2b3a67', '#f2c230');
    })();

    // pirámide de latas en la entrada
    (function pyramid() {
      const px = 0, pz = -4.9;
      box(2.4, 0.12, 1.1, 0xb5834a, px, 0.06, pz, { solid: true, t: 0.02 });
      ao(px, pz, 2.4, 1.1);
      const types = ['lata', 'choclo', 'atun'];
      // v85: tres pirámides repartidas sobre la tarima (antes una sola, chica, en el centro de una tarima enorme)
      [-0.75, 0, 0.75].forEach((ox, pi) => {
        for (let row = 0; row < 4; row++) {
          const n = 4 - row, t = types[(row + pi) % 3];
          for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
            const p = stat(t);
            p.position.set(px + ox + (i - (n - 1) / 2) * 0.095, 0.12 + row * 0.1, pz - 0.2 + j * 0.4);
          }
        }
      });
      // v85: cartel más chico y más bajo (ya no tapa la vista de las cajas) y el poste termina DEBAJO del cartel (antes lo cruzaba por delante del texto)
      label('LATAS\n2x1', 0.9, 0.55, '#f28c28', '#fff', 40, px, 1.0, pz + 0.02, 0);
      label('LATAS\n2x1', 0.9, 0.55, '#f28c28', '#fff', 40, px, 1.0, pz - 0.02, Math.PI);   // v87: separados 4 cm (coplanares: el de atrás se veía espejado encima)
      box(0.05, 0.62, 0.05, 0x222222, px, 0.43, pz, { t: 0.01 });
    })();

