// ═══ CAP 2 · TRAMA · decision · 04/08 (parte 8) ═══ contiene: mapa del refugio (v188: botón «MAPA» / tecla M, planos de cada piso del atrio, las 5 rotondas, el anexo «Plaza de las Américas», la terraza y el nivel 4; zoom, arrastre, «tú estás aquí») ══
    // ============================================================
    //  MAPA DEL MALL (v188)
    //  · mmDibujar(M, k) es PURO (sin DOM): arma el plano del piso k como texto SVG a partir de los datos reales del mall (M = world.mall.show()):
    //    atrio + locales (M.data.rooms), rotondas y pasarelas (M.galerias), anexo (M.anexo), escaleras, terraza, parqueadero y nivel 4.
    //    Coordenadas del plano = coordenadas del mall (x, z) con el NORTE (+z) hacia arriba y el ESTE (+x, la entrada) a la derecha: SVG (x, −z).
    //  · createMallMap(cx) pone el botón «MAPA», la tecla M (y la acción «teléfono»: Q / X del mando / botón táctil, que en el cap. 2 no se usaba) y la pantalla del mapa.
    //    Abierto: movimiento y cámara quedan bloqueados (PHONE_IS_OPEN), se suelta el ratón y se lo recaptura al cerrar.
    //  · Pisos: 0 PLANTA BAJA (y 0) · 1 (y 4,6) · 2 (y 9,2) · 3 (y 13,8, terraza y parqueadero) · 4 NIVEL 4 (y 18,93, consultorios).
    // ============================================================
    const MM_PISOS = [
      { k: 0, y: 0, nombre: 'PLANTA BAJA', tab: 'PB' },
      { k: 1, y: 4.6, nombre: 'PISO 1', tab: '1' },
      { k: 2, y: 9.2, nombre: 'PISO 2', tab: '2' },
      { k: 3, y: 13.8, nombre: 'PISO 3', tab: '3' },
      { k: 4, y: 18.93, nombre: 'NIVEL 4', tab: 'N4' },
    ];
    const mmPisoDe = (y) => y > 16.3 ? 4 : Math.max(0, Math.min(3, Math.round((y || 0) / 4.6)));

    // estilos del plano (también los usa la prueba para rasterizar el SVG suelto)
    const MM_SVG_CSS = [
      '.m-bgp{fill:#17120f}',
      '.m-lawn{fill:#86b06f}',
      '.m-metro{fill:#d93a2f;stroke:#7a1a14;stroke-width:.3}',
      '.m-blk{fill:#ddd0b0}',
      '.m-floor{fill:#d8ccb4;stroke:#6d5e4c;stroke-width:.25}',
      '.m-corr{fill:none;stroke:#d8ccb4;stroke-linejoin:miter;stroke-miterlimit:6}',
      '.m-floor2{fill:#e7dcc3;stroke:#8a7a64;stroke-width:.25}',
      '.m-void{fill:url(#mmHatch);stroke:#4a3d33;stroke-width:.3}',
      '.m-esc{fill:#e9c25a;stroke:#6e5210;stroke-width:.3}',
      '.m-asc{fill:#9fd0e8;stroke:#2a566e;stroke-width:.3}',
      '.m-water{fill:#6cb4d8;stroke:#2f6f93;stroke-width:.3}',
      '.m-plaza{fill:#ecdcb8;stroke:#8a6a4c;stroke-width:.3}',
      '.m-flor{fill:#c98b64;stroke:#7a4a2e;stroke-width:.3}',
      '.m-ext{fill:#b8b1a2;stroke:#7a7366;stroke-width:.25}',
      '.m-road{fill:#3f3b40;stroke:#2a272b;stroke-width:.3}',
      '.m-terr{fill:#c9a574;stroke:#7a5a34;stroke-width:.3}',
      '.m-court{fill:#3d82bd;stroke:#e8f1f8;stroke-width:.3}',
      '.m-park{fill:#9aa0a8;stroke:#5a5f66;stroke-width:.3}',
      '.m-wall{fill:#3a2f29}',
      '.m-atm{fill:#46506a;stroke:#fff;stroke-width:.15}',
      '.c-shop{fill:#e3b98a;stroke:#4a3a2c;stroke-width:.25}',
      '.c-food{fill:#f0c25a;stroke:#4a3a2c;stroke-width:.25}',
      '.c-med{fill:#ee8f8f;stroke:#4a3a2c;stroke-width:.25}',
      '.c-rest{fill:#8db8e6;stroke:#4a3a2c;stroke-width:.25}',
      '.c-fun{fill:#b99be0;stroke:#4a3a2c;stroke-width:.25}',
      '.c-svc{fill:#86c9a4;stroke:#4a3a2c;stroke-width:.25}',
      '.c-anc{fill:#cf8a5e;stroke:#4a3a2c;stroke-width:.3}',
      '.c-cerr{fill:#615850;stroke:#3a2f29;stroke-width:.2}',
      '.m-t,.m-t2,.m-T,.m-Tv,.m-W,.m-star{font-family:Arial,Helvetica,sans-serif;font-weight:700;text-anchor:middle;pointer-events:none}',
      '.m-t{fill:#241a13}',
      '.m-t2{fill:#3a2a1e}',
      '.m-T{fill:#3a2a1e}',
      '.m-pill{fill:#12304a;stroke:#fff;stroke-width:.35}',
      '.m-pillk{fill:#e0218a;stroke:#fff;stroke-width:.35}',
      '.m-W{fill:#fff;font-weight:700}',
      '.m-arw{fill:#d62a22;stroke:#fff;stroke-width:.25}',
      '.m-tree{fill:#2f8f3a;stroke:#1d5c26;stroke-width:.25}',
      '.m-Tv{fill:#d9cdb7}',
      '.m-star{fill:#d02a1e;stroke:#fff;stroke-width:.25;stroke-linejoin:round}',
      '.rm{cursor:pointer}',
      '.rm.sel>*:first-child{stroke:#ff3b2a;stroke-width:.9}',
    ].join('');
    const MM_DEFS = '<defs><pattern id="mmHatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#2a211c"/><line x1="0" y1="0" x2="0" y2="3" stroke="#4a3a30" stroke-width="1"/></pattern></defs>';

    const mmLimpio = (n) => String(n).replace(/\s*·\s*(NIVEL|PLANTA BAJA)\s*\d?\s*$/i, '');
    const mmEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    function mmWrap(s, max) {
      const w = String(s).replace(/\s*·\s*/g, ' · ').split(/\s+/).filter(Boolean), L = []; let cur = '';
      w.forEach((t) => { if (!cur) cur = t; else if ((cur + ' ' + t).length <= max) cur += ' ' + t; else { L.push(cur); cur = t; } });
      if (cur) L.push(cur); return L;
    }
    // tamaño de letra y líneas para que el nombre entre en una caja de bw × bh metros
    function mmFit(name, bw, bh, maxFs) {
      for (let fs = maxFs; fs >= 0.9; fs -= 0.2) {
        const L = mmWrap(name, Math.max(3, Math.floor(bw * 0.94 / (fs * 0.6)))), longest = Math.max(...L.map((l) => l.length));
        if (longest * fs * 0.6 <= bw * 0.96 && L.length * fs * 1.15 <= bh * 0.96) return { fs, L };
      }
      const fs = 0.9, L = mmWrap(name, Math.max(3, Math.floor(bw * 0.94 / (fs * 0.6))));
      return { fs, L: L.slice(0, Math.max(1, Math.floor(bh / (fs * 1.15)))) };
    }
    // rubro → categoría de color
    function mmCat(kind, name) {
      const n = name || '';
      if (/^(food|cafe|ice|market)$/.test(kind) || /COMIDA|PLAZOLETA|HIPER|PANAD|CAFÉ|HELAD|JUGOS|FRUTAS|COMEDOR|COCINA|SOPA|RACION|TACOS|AREPAS|HAMBURG|PIZZA|SUSHI|POLLO|BURGER/i.test(n)) return 'food';
      if (/^(cinema|arcade|toys|sport|gym)$/.test(kind) || /CINE|ARCADE|JUEGO|GIMNASIO|DEPORT/i.test(n)) return 'fun';
      if (/^(beds|lab|pharm|optics)$/.test(kind) || /ENFERM|URGENC|FARMAC|CLÍNICA|DROGUER|LABORAT|AISLAM|PEDIATR/i.test(n)) return 'med';
      if (kind === 'cots') return 'rest';
      if (/^(desk|gens)$/.test(kind) || /REGISTRO|AGUA|INFORMACI|MANDO|GENERADOR|RADIO|ADMIN|PERSONAL/i.test(n)) return 'svc';
      return 'shop';
    }

    // ---------- el plano de un piso: { body (SVG sin la raíz), bbox [x0,x1,z0,z1], presets [[nombre, bbox]] } ----------
    function mmDibujar(M, k) {
      const A = M.anexo || null, G = M.galerias, D = M.data, XW = M.XW, XE = M.XE, WZ = M.WZ, VZ = M.VZ, BX0 = M.BX0, NB = M.NB;
      const RDB = WZ + 0.6, RD = 5.4, L4 = M.L4;
      const ext = [], flo = [], rom = [], top = [];
      const bb = [1e9, -1e9, 1e9, -1e9];
      const grow = (x0, x1, z0, z1) => { bb[0] = Math.min(bb[0], x0); bb[1] = Math.max(bb[1], x1); bb[2] = Math.min(bb[2], z0); bb[3] = Math.max(bb[3], z1); };
      const f = (n) => Math.round(n * 100) / 100;
      const rect = (x0, x1, z0, z1, cls, extra) => '<rect class="' + cls + '" x="' + f(x0) + '" y="' + f(-z1) + '" width="' + f(x1 - x0) + '" height="' + f(z1 - z0) + '"' + (extra || '') + '/>';
      const poly = (pts, cls, extra) => '<polygon class="' + cls + '" points="' + pts.map((p) => f(p[0]) + ',' + f(-p[1])).join(' ') + '"' + (extra || '') + '/>';
      const line = (pts, w, cls) => '<polyline class="' + cls + '" stroke-width="' + w + '" points="' + pts.map((p) => f(p[0]) + ',' + f(-p[1])).join(' ') + '"/>';
      const circ = (x, z, r, cls) => '<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(-z) + '" r="' + f(r) + '"/>';
      const txt = (x, z, L, fs, cls, rot) => {
        const y0 = -z - (L.length - 1) * fs * 0.575 + fs * 0.35;
        return '<text class="' + cls + '" x="' + f(x) + '" y="' + f(y0) + '" font-size="' + f(fs) + '"' + (rot ? ' transform="rotate(' + rot + ' ' + f(x) + ' ' + f(-z) + ')"' : '') + '>' +
          L.map((l, i) => '<tspan x="' + f(x) + '"' + (i ? ' dy="' + f(fs * 1.15) + '"' : '') + '>' + mmEsc(l) + '</tspan>').join('') + '</text>';
      };
      const title = (x, z, s, fs, cls, rot) => txt(x, z, [s], fs, cls || 'm-T', rot);
      // local con nombre dentro de la caja [x0,x1]×[z0,z1]: <g class="rm"> para poder tocarlo (data-n = nombre, data-d = detalle)
      const room = (x0, x1, z0, z1, name, cls, det, maxFs) => {
        const t = mmFit(name, x1 - x0, z1 - z0, maxFs || 2.0);
        return '<g class="rm" data-n="' + mmEsc(name) + '" data-d="' + mmEsc(det || '') + '">' + rect(x0, x1, z0, z1, cls) + txt((x0 + x1) / 2, (z0 + z1) / 2, t.L, t.fs, 'm-t') + '</g>';
      };
      const pisoTxt = MM_PISOS[k].nombre;
      const star = (x, z, r) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; p.push([x + q * Math.cos(a), z - q * Math.sin(a)]); } return poly(p, 'm-star'); };

      // ---------- ATRIO (planta baja y pisos 1 a 3) ----------
      if (k <= 3) {
        grow(XW, XE, -WZ, WZ);
        flo.push(rect(XW, XE, -WZ, WZ, 'm-floor'));
        if (k >= 1) flo.push(rect(XW + 0.5, XE - 0.5, -VZ, VZ, 'm-void'));
        // franjas de color de las 3 alas (orientación): azul = entrada · naranja = centro · verde = Plaza de las Flores
        [[-34, XE, '#2f6fd6', 'ALA AZUL · ENTRADA'], [-106, -34, '#e08a1e', 'ALA NARANJA · CENTRO'], [XW, -106, '#1f9a54', 'ALA VERDE · PLAZA DE LAS FLORES']].forEach(([a, b, col, t]) => {
          [-1, 1].forEach((s) => flo.push(rect(a, b, s > 0 ? WZ - 1.0 : -WZ, s > 0 ? WZ : -WZ + 1.0, 'm-floor2', ' style="fill:' + col + ';opacity:.85"')));
          top.push(title((a + b) / 2, -13.9, t, 2.7, k === 0 ? 'm-T' : 'm-Tv'));
        });
        // escaleras eléctricas (2 núcleos, zigzag de 3 tramos: sube un carril, baja el otro)
        (M.cores || []).forEach((c) => {
          flo.push(rect(c - 34, c, -7.6, 7.6, 'm-esc'));
          top.push(txt(c - 17, 0, ['ESCALERAS ELÉCTRICAS', '↑ SUBEN · BAJAN ↓'], 2.3, 'm-t2'));
        });
        if (k === 0) {
          flo.push(circ(M.PX, 0, 11, 'm-plaza'), circ(M.PX, 0, 5.2, 'm-water'));
          flo.push(circ(-151, 0, 11.5, 'm-flor'), circ(-151, 0, 5.5, 'm-terr'));
          top.push(txt(M.PX, 8.2, ['PLAZA CENTRAL'], 2.4, 'm-T'), txt(-151, 8.4, ['PLAZA DE LAS FLORES'], 2.2, 'm-T'));
          top.push(txt(XE - 8, 0, ['ENTRADA →'], 2.4, 'm-T'));
          flo.push(rect(XE - 0.4, XE + 14, -7, 7, 'm-ext'));
          top.push(txt(XE + 7, 0, ['PUESTO DE', 'CONTROL'], 2.0, 'm-t2'));
          grow(XE, XE + 14, -7, 7);
        }
        // locales de los dos costados
        const by = {}; (D.rooms || []).forEach((r) => { if (r.k === k) by[r.s + ':' + r.g] = r; });
        const vano = {}; (G.def || []).forEach((r) => { if (r.hall !== false) { vano[r.s + ':' + r.ga] = 1; vano[r.s + ':' + r.gb] = 1; } });
        [-1, 1].forEach((s) => {
          for (let g = 0; g < NB; g++) {
            const xi = BX0 + 8 * g, za = s * RDB, zb = s * (RDB + RD), z0 = Math.min(za, zb), z1 = Math.max(za, zb), key = s + ':' + g, r = by[key];
            if (vano[key]) { flo.push(rect(xi - 4, xi + 4, s > 0 ? WZ : -22.75, s > 0 ? 22.75 : -WZ, 'm-floor', ' style="stroke:none"')); continue; }
            if (r) {
              rom.push(room(xi - 4, xi + 4, z0, z1, r.name, 'c-' + mmCat(r.kind, r.name), (r.st === 'c' ? 'Mostrador · ' : 'Local · ') + pisoTxt + (s > 0 ? ' · lado norte' : ' · lado sur')));
              if (k === 0 && /REGISTRO/.test(r.name)) top.push(star(xi, (z0 + z1) / 2, 2.6));
              if (k === 2 && /ENFERMER/.test(r.name) && xi > -34 && xi < -22) top.push('<g class="rm" data-n="ENFERMERÍA · Laura y Benja" data-d="' + mmEsc('Tu familia está acá · ' + pisoTxt) + '">' + star(xi, (z0 + z1) / 2, 2.6) + '</g>');
            } else rom.push(rect(xi - 4, xi + 4, z0, z1, 'c-cerr', ' data-skip="1"'));
          }
        });
        if (k === 3) { // puerta del muro oeste a la terraza + rampas al nivel 4
          top.push(txt(XW + 11, -14.3, ['◀ A LA TERRAZA'], 2.0, 'm-T'));
        }
        if (k === 3 && L4) [-1, 1].forEach((s) => { flo.push(rect(L4.RX0, L4.RX1, Math.min(s * L4.RZ0, s * L4.RZ1), Math.max(s * L4.RZ0, s * L4.RZ1), 'm-esc')); top.push(txt((L4.RX0 + L4.RX1) / 2, s * 11.0, ['RAMPA ↑ N4'], 1.6, 'm-Tv')); });
      }

      // ---------- ROTONDAS del atrio (5 octógonos) y sus pasarelas ----------
      if (k <= 3 && G) {
        const rings = k === 0 ? (G.data.anillos || []) : ((G.niveles[k - 1] || {}).anillos || []);
        rings.forEach((R) => { flo.push(line(R.eje, 8, 'm-corr')); R.eje.forEach((p) => grow(p[0] - 6, p[0] + 6, p[1] - 6, p[1] + 6));
          if (R.entrada && k === 0) { const e = R.entrada; flo.push(rect(e.hueco.x0, e.hueco.x1, e.hueco.z0 - 1, e.hueco.z1 + 0.5, 'm-corr'), rect(e.x0, e.x1, e.hueco.z1, e.z1, 'm-corr')); grow(e.x0 - 4, e.x1 + 4, e.z0, e.z1 + 12); } });   // v192: túnel + vestíbulo de las Entradas Norte
        (G.data.puentes || []).forEach((p) => { flo.push(rect(p.x0, p.x1, p.z - p.hw, p.z + p.hw, 'm-floor', ' style="stroke:none"')); top.push(txt((p.x0 + p.x1) / 2, p.z + 0.2, ['PASARELA'], 1.7, 'm-t2')); });
        rings.forEach((R) => {
          (R.locales || []).forEach((l) => {
            const u = l.dir, w = [-u[1], u[0]], hw = l.W / 2, c = [l.x + u[0] * l.D / 2, l.z + u[1] * l.D / 2];
            const pts = [[l.x + w[0] * hw, l.z + w[1] * hw], [l.x + w[0] * hw + u[0] * l.D, l.z + w[1] * hw + u[1] * l.D], [l.x - w[0] * hw + u[0] * l.D, l.z - w[1] * hw + u[1] * l.D], [l.x - w[0] * hw, l.z - w[1] * hw]];
            const horiz = Math.abs(u[0]) > 0.5, bw = horiz ? l.D : l.W, bh = horiz ? l.W : l.D, t = mmFit(l.name, bw, bh, 2.0);
            rom.push('<g class="rm" data-n="' + mmEsc(l.name) + '" data-d="' + mmEsc('Local · ' + pisoTxt + ' · ' + R.def.replace('GALERÍA ', 'rotonda ').toLowerCase()) + '">' + poly(pts, 'c-' + mmCat(l.kind, l.name)) + txt(c[0], c[1], t.L, t.fs, 'm-t') + '</g>');
          });
          const an = R.ancla;
          if (an) {
            const s = R.s || (an.z > 0 ? 1 : -1), lo = Math.min(an.z, an.z - s * an.D), hi = Math.max(an.z, an.z - s * an.D);
            rom.push(room(an.x - an.W / 2, an.x + an.W / 2, lo, hi, mmLimpio(an.name), 'c-anc', 'Tienda ancla · ' + pisoTxt, 3.2));
          }
          const ez = R.eje.map((p) => Math.abs(p[1])), s2 = (R.s || 1), zt = Math.max.apply(null, ez), mx = R.eje.reduce((a, p) => a + p[0], 0) / R.eje.length;
          top.push(title(mx, s2 * zt, R.def, 2.8, 'm-T'));
        });
      }

      // ---------- ANEXO «PLAZA DE LAS AMÉRICAS» ----------
      if (A && k <= 2) {
        const cx = A.cx, cz = A.cz, Q = A.Q, SW = A.SW, R = A.R, e = Q + SW / 2, i0 = Q - SW / 2;
        grow(-406, A.PLAZA_X1, -80, 80);
        if (k === 0) {
          ext.push(rect(-386, -362, -150, 150, 'm-road'), rect(-403.5, -396.5, -150, 150, 'm-metro'), title(-374, -62, 'AVENIDA OESTE', 3.0, 'm-Tv', -90), title(-400, 62, 'METRO', 2.6, 'm-Tv', -90));
          flo.push(rect(A.PLAZA_X0, A.PLAZA_X1, -A.PLAZA_ZN, A.PLAZA_ZN, 'm-floor'), rect(A.PLAZA_X1 - 0.6, A.PLAZA_X1, -8, 8, 'm-wall'));
          top.push(txt((A.PLAZA_X0 + A.PLAZA_X1) / 2, 0, ['ENTRADA OESTE', 'pasillo grande con locales · rotonda → Plaza de las Flores'], 2.0, 'm-T', 0));
          // v191b: los 11 locales del pasillo (los mismos de 13_anexo_entrada.js)
          [['JUGUETERÍA ARCO IRIS', 'c-shop'], ['CAFÉ DEL SALÓN', 'c-food'], ['HELADOS LUNA', 'c-food'], ['LIBRERÍA LA ESQUINA', 'c-shop'], ['JOYERÍA ORO', 'c-shop'], ['MODA URBANA', 'c-shop']].forEach(([n, c], i) => { const a = -243 + i * 12; flo.push(rect(a, a + 12, 10.3, 12, c)); top.push(txt(a + 6, 11.15, [n], 1.0, 'm-T')); });
          [['ZAPATERÍA ANDINA', 'c-shop'], ['TECNOPLAZA', 'c-shop'], ['DROGUERÍA SALUD', 'c-shop'], ['ÓPTICA VISTA', 'c-shop']].forEach(([n, c], i) => { const a = -243 + i * 11.5; flo.push(rect(a, a + 11.5, -12, -10.3, c)); top.push(txt(a + 5.75, -11.15, [n], 1.0, 'm-T')); });
          flo.push(rect(-183, -170.5, -12, -10.3, 'c-shop')); top.push(txt(-176.7, -11.15, ['CELULARES YA'], 1.0, 'm-T'));
          { const S = A.GSO; flo.push(rect(S.x0, S.x1, S.z0, -22.8, 'm-floor'), rect(S.x0, M.XW, -22.8, -12, 'm-floor')); top.push(txt((S.x0 + S.x1) / 2, -38, ['GALERÍA SUROESTE', '(nueva · solo planta baja)'], 2.6, 'm-T', 0));
            // v191: jardineras y locales (los mismos de 28_galeria_suroeste.js)
            [-33, -41, -49].forEach((z) => flo.push(rect(-185, -125, z - 1.1, z + 1.1, 'm-lawn')));
            [['MODA CASUAL', -170, -156.8], ['DEPORTES', -156.8, -143.6], ['FARMACIA', -143.6, -130.4], ['BELLEZA', -130.4, -117.2], ['ACCESORIOS', -117.2, -104]].forEach(([n, a, b]) => { flo.push(rect(a, b, -24.8, -22.8, n === 'FARMACIA' ? 'c-food' : 'c-shop')); top.push(txt((a + b) / 2, -23.8, [n], 1.2, 'm-T')); });
            [['ZAPATERÍA', -203, -187], ['TIENDA INFANTIL', -187, -171], ['HOGAR', -171, -157], ['LIBRERÍA', -143, -125], ['ÓPTICA', -125, -105]].forEach(([n, a, b]) => { flo.push(rect(a, b, -61.2, -59.2, 'c-shop')); top.push(txt((a + b) / 2, -60.2, [n], 1.2, 'm-T')); });
            }
          // pasillos del perímetro (norte, sur y oeste) y las 4 alas en diagonal
          flo.push(rect(cx - e, cx + e, i0, e, 'm-floor'), rect(cx - e, cx + e, -e, -i0, 'm-floor'), rect(cx - e, cx - i0, -e, e, 'm-floor'));
          (A.alas || []).forEach((a) => {
            const r = a.ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), p0 = [cx + (R - 1) * c, cz + (R - 1) * s], p1 = [cx + Q * Math.SQRT2 * c, cz + Q * Math.SQRT2 * s];
            flo.push(line([p0, p1], 12, 'm-corr'));
            flo.push('<polyline fill="none" stroke="' + a.css + '" stroke-width="1.3" stroke-opacity=".85" points="' + f(p0[0]) + ',' + f(-p0[1]) + ' ' + f(p1[0]) + ',' + f(-p1[1]) + '"/>');
            top.push(txt(cx + 47 * c, cz + 47 * s, [a.nombre], 2.4, 'm-T'));
          });
          [A.conexion, A.conexionSur].forEach((K) => { if (K) { flo.push(rect(K.x0, K.x1, K.z - K.hw, K.z + K.hw, 'm-floor', ' style=\"stroke:none\"')); top.push(txt((K.x0 + K.x1) / 2, K.z, ['PASARELA'], 2.2, 'm-T')); } });
        }
        // rotonda
        if (k === 0) {
          flo.push(circ(cx, cz, R, 'm-floor'), circ(cx, cz, A.RC, 'm-floor2'), circ(cx, cz, 6, 'm-water'));
          top.push(txt(cx, cz - 10, ['ROTONDA', 'PLAZA DE LAS AMÉRICAS'], 2.6, 'm-T'));
        } else {
          const ring = [], a0 = 13, a1 = 347;
          for (let a = a0; a <= a1; a += 5) ring.push([cx + A.R1 * Math.cos(a * Math.PI / 180), cz + A.R1 * Math.sin(a * Math.PI / 180)]);
          for (let a = a1; a >= a0; a -= 5) ring.push([cx + A.R0 * Math.cos(a * Math.PI / 180), cz + A.R0 * Math.sin(a * Math.PI / 180)]);
          flo.push(circ(cx, cz, A.R1 + 0.5, 'm-void'), poly(ring, 'm-floor'));
          const bx = cx + (k === 1 ? -9 : 9); flo.push(rect(bx - 1.5, bx + 1.5, -23.8, 23.8, 'm-floor'));
          top.push(txt(bx, 0, ['PUENTE'], 1.9, 'm-t2', -90), txt(cx + 12, 0, ['VACÍO DE LA', 'ROTONDA'], 2.0, 'm-Tv'), title(cx, cz - 38.5, 'ROTONDA · ' + pisoTxt, 2.4, 'm-Tv'));
        }
        // escaleras eléctricas y ascensores de la rotonda
        (A.niveles && A.niveles.escaleras || []).forEach((es, i) => {
          if ((i === 0 && k <= 1) || (i === 1 && k >= 1)) flo.push(rect(cx + Math.min(es.x0, es.x1), cx + Math.max(es.x0, es.x1), es.v - 2, es.v + 2, 'm-esc'));
        });
        if (k === 1) flo.push(rect(cx - 18, cx - 15, 0.75, 4.75, 'm-floor'));
        top.push(txt(cx - 16, 6.8, ['ESCALERAS'], 1.7, 'm-t2'));
        (A.niveles && A.niveles.ascensores || []).forEach((a) => { flo.push(rect(cx - 1.6, cx + 1.6, Math.min(a.zA, a.zB), Math.max(a.zA, a.zB), 'm-asc')); top.push(txt(cx, (a.zA + a.zB) / 2, ['ASC.'], 1.3, 'm-t2')); });
        const banoRot = (b) => { const xs = b.corners.map((p) => p[0]), zs = b.corners.map((p) => p[1]), c = [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, zs) + Math.max.apply(null, zs)) / 2], t = mmFit(b.nombre, 4.6, 3, 1.5);
          rom.push('<g class="rm" data-n="' + mmEsc(b.nombre) + '" data-d="' + mmEsc('Baños · rotonda del anexo, ' + pisoTxt) + '">' + poly(b.corners, 'c-svc') + txt(c[0], c[1], t.L, t.fs, 'm-t') + '</g>'); };   // v190
        // locales de la planta baja del anexo
        if (k === 0) {
          (A.locales || []).forEach((l) => rom.push(room(l.rect[0], l.rect[1], l.rect[2], l.rect[3], l.name, l.ancla ? 'c-anc' : 'c-' + mmCat(l.kind, l.name), (l.ancla ? 'Tienda ancla · ' : 'Local · ') + 'anexo, ' + pisoTxt, l.ancla ? 3 : 1.8)));
          const C = A.comidas;
          if (C) {
            flo.push(rect(C.rect[0], C.rect[1], C.rect[2], C.rect[3], 'm-floor2', ' style="fill:#f4e3b8"'));
            (C.puestos || []).forEach((p) => rom.push(room(p.rect[0], p.rect[1], p.rect[2], p.rect[3], p.name, 'c-food', 'Puesto de comidas · anexo', 1.5)));
            (C.banos || []).forEach((b) => rom.push(room(b.rect[0], b.rect[1], b.rect[2], b.rect[3], b.nombre, 'c-svc', 'Baños · zona de comidas', 1.3)));
            (C.redondas || []).forEach((m) => rom.push(circ(m[0], m[1], 1.0, 'c-food')));
            (C.largas || []).forEach((m) => rom.push(rect(m[0] - 3, m[0] + 3, m[1] - 0.8, m[1] + 0.8, 'c-food')));
            top.push(title((C.rect[0] + C.rect[1]) / 2, 51.9, 'ZONA DE COMIDAS', 2.0, 'm-T'));
          }
          const Ci = A.cine;
          if (Ci) {
            flo.push(rect(Ci.lobby[0], Ci.lobby[1], Ci.lobby[2], Ci.lobby[3], 'm-floor2', ' style="fill:#e3d6f2"'), rect(Ci.pasillo[0], Ci.pasillo[1], Ci.pasillo[2], Ci.pasillo[3], 'm-floor'));
            (Ci.salas || []).forEach((s) => rom.push(room(s.rect[0], s.rect[1], s.rect[2], s.rect[3], 'SALA ' + s.n + ' · ' + s.title, 'c-fun', 'Sala de cine · anexo', 1.5)));
            (Ci.banos || []).forEach((b) => rom.push(room(b.rect[0], b.rect[1], b.rect[2], b.rect[3], b.nombre, 'c-svc', 'Baños · cine', 1.3)));
            top.push(title((Ci.lobby[0] + Ci.lobby[1]) / 2, -57, 'CINE PLAZA · LOBBY', 2.4, 'm-T'));
          }
          const S = A.servicios;
          if (S) {
            (S.banos || []).forEach((b) => rom.push(room(b.rect[0], b.rect[1], b.rect[2], b.rect[3], b.nombre, 'c-svc', 'Baños · pasillo oeste', 1.3)));
            (S.cajeros || []).forEach((c) => rom.push('<g class="rm" data-n="CAJERO AUTOMÁTICO" data-d="Servicios · anexo">' + rect(c.x - 1, c.x + 1, c.z - 1, c.z + 1, 'm-atm') + '</g>'));
          }
          (A.banosRotonda || []).filter((b) => b.nivel === 1).forEach(banoRot);   // v190
        } else {
          (A.banosRotonda || []).filter((b) => b.nivel === k + 1).forEach(banoRot);   // v190
          (A.localesNiveles || []).filter((l) => l.nivel === k + 1).forEach((l) => {
            const xs = l.corners.map((p) => p[0]), zs = l.corners.map((p) => p[1]), c = [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, zs) + Math.max.apply(null, zs)) / 2], t = mmFit(l.name, 8.5, 5, 1.7);
            rom.push('<g class="rm" data-n="' + mmEsc(l.name) + '" data-d="' + mmEsc('Local · rotonda del anexo, ' + pisoTxt) + '">' + poly(l.corners, 'c-' + mmCat(l.kind, l.name)) + txt(c[0], c[1], t.L, t.fs, 'm-t') + '</g>');
          });
        }
      }

      // ---------- PISO 3: terraza oeste, puente peatonal y parqueadero ----------
      if (k === 3) {
        const TX0 = -214, TX1 = XW - 0.6;
        grow(-222, XE, -142, 24);
        flo.push(rect(TX0, TX1, -24, 24, 'm-terr'));
        top.push(title((TX0 + TX1) / 2, 16, 'TERRAZA OESTE', 2.6, 'm-T'));
        [-184, -199].forEach((cx) => [-9.2, 0, 9.2].forEach((cz) => { flo.push(rect(cx - 6.5, cx + 6.5, cz - 3.5, cz + 3.5, 'm-court')); top.push('<line x1="' + cx + '" y1="' + f(-cz - 3.5) + '" x2="' + cx + '" y2="' + f(-cz + 3.5) + '" stroke="#f4f4f0" stroke-width=".25"/>'); }));
        top.push(txt(-191.5, -4.6, ['6 CANCHAS DE PÁDEL'], 1.9, 'm-t2'));
        [[-178, 'TACOS'], [-190, 'AREPAS'], [-202, 'HAMBURGUESAS']].forEach(([x, n]) => rom.push(room(x - 3.2, x + 4.9, 19.8, 22.6, n, 'c-food', 'Food truck · terraza', 1.4)));
        rom.push(room(-211.8, -209.4, -8, 4, 'BAR', 'c-food', 'Bar · terraza', 1.2));
        flo.push(rect(-182, -178, -62.2, -23.6, 'm-floor'));
        top.push(txt(-180, -43, ['PUENTE', 'PEATONAL'], 1.9, 'm-t2', -90));
        flo.push(rect(-202, -122, -142, -62, 'm-park'));
        top.push(title(-162, -102, 'PARQUEADERO · NIVEL 3', 3.4, 'm-T'));
      }

      // ---------- NIVEL 4: consultorios y oficinas ----------
      if (k === 4 && L4) {
        const NAMES = [['MEDICINA GENERAL', 'ODONTOLOGÍA', 'DERMATOLOGÍA', 'OFTALMOLOGÍA', 'PEDIATRÍA', 'FISIOTERAPIA'], ['ESTÉTICA Y SPA', 'ADMINISTRACIÓN', 'OFICINAS', 'NOTARÍA', 'PSICOLOGÍA', 'SERVICIOS TÉCNICOS']];
        grow(L4.RX0 - 6, L4.X1 + 6, -28, 28);
        [-1, 1].forEach((s) => {
          flo.push(rect(L4.X0, L4.X1, Math.min(s * 12, s * 22.6), Math.max(s * 12, s * 22.6), 'm-floor'));
          flo.push(rect(L4.RX0, L4.RX1, Math.min(s * L4.RZ0, s * L4.RZ1), Math.max(s * L4.RZ0, s * L4.RZ1), 'm-esc'));
          for (let n = 0; n < 5; n++) { const xm = -76 + 8 * n, name = NAMES[s < 0 ? 0 : 1][n], z0 = Math.min(s * 15.6, s * 21.6), z1 = Math.max(s * 15.6, s * 21.6); rom.push(room(xm - 3.6, xm + 3.6, z0, z1, name, 'c-' + (s < 0 ? 'med' : 'svc'), 'Consultorio / oficina · nivel 4', 1.5)); }
        });
        flo.push(rect(L4.X0, L4.X1, -12, 12, 'm-void'));
        (L4.BR || []).forEach((x) => flo.push(rect(x - 1.5, x + 1.5, -12, 12, 'm-floor')));
        top.push(txt(-66, 0, ['VACÍO DEL ATRIO'], 2.4, 'm-Tv'), title(-66, 26, 'NIVEL 4 · CONSULTORIOS Y OFICINAS', 2.8, 'm-Tv'), txt((L4.RX0 + L4.RX1) / 2, 0, ['RAMPAS', '↓ P3'], 1.6, 'm-Tv'));
      }

      // ---------- zonas para ir directo ----------
      const presets = [['TODO', bb.slice()]];
      if (k <= 3) presets.push(['ATRIO', [XW - 2, XE + 2, -26, 26]]);
      if (k <= 2 && A) presets.push(['ANEXO', [A.cx - 62, A.cx + 66, -(k === 0 ? 76 : 52), k === 0 ? 76 : 52]]);
      if (k <= 3) presets.push(['ROTONDAS', [-205, -5, -80, 80]]);
      if (k === 3) presets.push(['TERRAZA', [-222, -165, -28, 28]], ['PARQUEADERO', [-210, -114, -146, -58]]);
      // v191 · «TODO RELLENO · SIN ESPACIOS NEGROS» (plano del cliente): en la planta baja el complejo es un solo bloque beige con borde verde y las calles alrededor
      if (A) {
        const XE = M.XE || 34, dim = k === 0 ? '' : ' style=\"opacity:.55\"';   // en los pisos de arriba el relleno va más tenue (es el contorno del complejo visto desde arriba)
        ext.unshift(rect(-386, 70, 92, 116, 'm-road'), rect(-386, 70, -116, -98, 'm-road'), rect(-364, XE + 14, -98, 92, 'm-lawn'), rect(-354, XE + 4, -92, 82, 'm-blk', dim),
          txt(-150, 104, ['CALLE PRINCIPAL'], 4, 'm-Tv'), txt(-150, -107, ['AVENIDA SUR'], 4, 'm-Tv'));
        grow(-412, 84, -118, 118);
        // ---- v191 · entradas y salidas, flechas rojas, árboles y rótulos del entorno (plano del cliente) ----
        const pill = (x, z, L, w, cls) => rect(x - w / 2, x + w / 2, z - 2.6, z + 2.6, cls || 'm-pill', ' rx=\"1.3\"') + txt(x, z, [L], 2.1, 'm-W');
        const arw = (x, z, dir) => poly(dir === 'up' ? [[x - 2.4, z - 2], [x + 2.4, z - 2], [x, z + 2.6]] : dir === 'down' ? [[x - 2.4, z + 2], [x + 2.4, z + 2], [x, z - 2.6]] : dir === 'left' ? [[x + 2, z - 2.4], [x + 2, z + 2.4], [x - 2.6, z]] : [[x - 2, z - 2.4], [x - 2, z + 2.4], [x + 2.6, z]], 'm-arw');
        const tp = [];
        for (let z = -88; z <= 80; z += 8.5) tp.push(circ(-359, z, 2.1, 'm-tree'));                      // hilera de árboles entre la avenida oeste y el anexo
        const enN = (G.data.anillos || []).filter((R) => R.entrada).map((R) => R.entrada.xc);   // v192: sin árboles delante de las Entradas Norte
        for (let x = -340; x <= XE + 8; x += 14) { if (!enN.some((xc) => Math.abs(x - xc) < 15)) tp.push(circ(x, 88.5, 2.1, 'm-tree')); tp.push(circ(x, -95, 2.1, 'm-tree')); }
        top.push(tp.join(''), pill(-392, 112, 'METRO AFUERA', 28, 'm-pillk'));
        if (k === 0) top.push(
          pill(XE + 36, 0, 'ENTRADA ESTE', 24), arw(XE + 17, 0, 'left'),                                   // el portón de vidrio del extremo este del atrio (con el puesto de control)
          pill(-150, -77, 'ENTRADA PRINCIPAL', 26), arw(-150, -69, 'up'),                                  // puerta de 12 m de la Galería Suroeste (al parqueadero y a la avenida sur)
          pill(-207, -16.5, 'ENTRADA OESTE', 20), arw(-182, 0, 'right'), arw(-243, 0, 'left'),             // el salón de 24 m: del atrio a la rotonda
          pill(-162, -86.5, 'PARQUEADERO · PUENTE A LA TERRAZA', 44));
        if (k === 0 && G.data.sotano) { const SO = G.data.sotano; SO.tubos.forEach((t) => { const xa = Math.min(t.xt, t.xs), xz = Math.max(t.xt, t.xs); flo.push(rect(xa, xz, SO.zc - SO.ancho / 2, SO.zc + SO.ancho / 2, 'm-esc')); top.push(pill((xa + xz) / 2, SO.zc + 5.2, 'ESCALERA AL SÓTANO', 34)); }); top.push(pill(-154, -52.5, 'PARQUEADERO SUBTERRÁNEO · SÓTANO 1', 66)); }   // v193: el sótano está debajo de la Galería Suroeste
        if (k === 0) (G.data.anillos || []).forEach((R) => { if (R.entrada) top.push(pill(R.entrada.xc, 99.5, R.entrada.nombre, 26), arw(R.entrada.xc, 94.2, 'down')); });   // v192: las dos Entradas Norte (puertas selladas: se ven desde la avenida)                                    // el edificio de parqueaderos (x −202 … −122) se entra por la puerta de abajo y por el puente
      }
      return { body: ext.join('') + flo.join('') + rom.join('') + top.join(''), bbox: bb, presets };
    }

    // ---------- la pantalla ----------
    // si algo falla armando la pantalla (por ejemplo, un entorno sin DOM completo) el juego sigue sin mapa: la exploración nunca depende de esto
    function createMallMap(cx) {
      try { return createMallMapUI(cx); } catch (err) {
        try { (console.error || console.log)('[cap2] mapa del mall no disponible', err); } catch (e) { /* sin consola */ }
        return { open() {}, close() {}, toggle() {}, isOpen: () => false, setPiso() {}, ubicacion: () => null, destroy() {} };
      }
    }
    function createMallMapUI(cx) {
      const M = cx.M, MX = cx.MX, MZ = cx.MZ, allowed = cx.allowed || (() => true), player = cx.player, goals = cx.goals || (() => []);
      const $ = (id) => document.getElementById(id);
      ['mmRoot', 'mmBtn', 'mmStyle'].forEach((id) => { const o = $(id); if (o) o.remove(); });
      const css = document.createElement('style'); css.id = 'mmStyle';
      css.textContent = MM_SVG_CSS + [
        '#mmRoot{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:rgba(12,8,7,.97);color:#f3e9d8;font-family:Oswald,Arial,sans-serif;-webkit-user-select:none;user-select:none}',
        '#mmRoot.hidden,#mmBtn.hidden{display:none}',
        '#mmRoot .mmTop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left))}',
        '#mmRoot .mmTitle{font:400 22px Anton,Oswald,Arial,sans-serif;letter-spacing:.08em;color:#ff6a4a}',
        '#mmRoot .mmPiso{font:700 15px Oswald,Arial,sans-serif;letter-spacing:.06em;opacity:.85;min-width:7.5em}',
        '#mmRoot .mmTabs{display:flex;gap:6px;flex-wrap:wrap}',
        '#mmRoot .mmB{position:relative;font:700 15px Oswald,Arial,sans-serif;letter-spacing:.05em;min-width:42px;height:38px;padding:0 12px;border-radius:10px;border:3px solid #000;background:#2b3038;color:#fff;cursor:pointer;box-shadow:0 3px 0 #000}',
        '#mmRoot .mmB:hover{background:#3a414c}#mmRoot .mmB:active{transform:translateY(2px);box-shadow:0 1px 0 #000}',
        '#mmRoot .mmB.on{background:#e08a1e;color:#111}',
        '#mmRoot .mmB.goal::before{content:"◆";position:absolute;left:4px;top:1px;font-size:12px;line-height:1;color:#ffd23a;text-shadow:0 0 2px #000,0 0 5px #ffb300}',
        '#mmRoot .mmB.here::after{content:"";position:absolute;right:3px;top:3px;width:9px;height:9px;border-radius:50%;background:#ff3b2a;border:2px solid #000}',
        '#mmRoot .mmX{margin-left:auto;background:#7a1f1a}',
        '#mmRoot .mmView{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:grab}',
        '#mmRoot .mmView.drag{cursor:grabbing}',
        '#mmSvg{position:absolute;inset:0;width:100%;height:100%;display:block;background:#17120f}',
        '#mmSvg[data-lod="a"] .m-t,#mmSvg[data-lod="a"] .m-t2{display:none}',
        '#mmSvg[data-lod="c"] .m-T{opacity:.55}',
        '#mmRoot .mmPre{position:absolute;left:max(10px,env(safe-area-inset-left));top:10px;display:flex;gap:6px;flex-wrap:wrap;max-width:calc(100% - 90px)}',
        '#mmRoot .mmTools{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:10px;display:flex;flex-direction:column;gap:6px}',
        '#mmRoot .mmTools .mmB{width:46px;height:46px;padding:0;font-size:22px}',
        '#mmRoot .mmN{position:absolute;right:max(14px,env(safe-area-inset-right));top:10px;width:38px;height:38px;border-radius:50%;border:3px solid #000;background:#2b3038;display:flex;align-items:center;justify-content:center;font:700 16px Oswald,Arial,sans-serif;pointer-events:none}',
        '#mmRoot .mmBot{padding:8px max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:6px;border-top:2px solid #2b2420}',
        '#mmRoot .mmInfo{min-height:22px;font:700 16px Oswald,Arial,sans-serif;letter-spacing:.04em;color:#ffd9a0}',
        '#mmRoot .mmLeg{display:flex;flex-wrap:wrap;gap:4px 14px;font:400 13px Nunito,Arial,sans-serif;opacity:.9}',
        '#mmRoot .mmLeg i{display:inline-block;width:12px;height:12px;border-radius:3px;border:2px solid #000;vertical-align:-2px;margin-right:5px}',
        '#mmRoot .mmHelp{font:400 12px Nunito,Arial,sans-serif;opacity:.6}',
        '#mmBtn{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:13;display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:12px;border:3px solid #000;background:#2b3038e6;color:#fff;font:700 16px Oswald,Arial,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 4px 0 #000}',
        '#mmBtn kbd{font:700 13px Oswald,Arial,sans-serif;background:#e08a1e;color:#111;border-radius:5px;padding:1px 7px}',
        '.touch #mmBtn{display:none}',
        '@media(max-width:700px){#mmRoot .mmTitle{font-size:18px}#mmRoot .mmPiso{display:none}#mmRoot .mmLeg{font-size:11px}}',
      ].join('');
      document.head.appendChild(css);

      const root = document.createElement('div'); root.id = 'mmRoot'; root.className = 'hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Mapa del refugio');
      root.innerHTML =
        '<div class="mmTop"><span class="mmTitle">MAPA · REFUGIO</span><span class="mmPiso" id="mmPiso"></span><div class="mmTabs" id="mmTabs"></div><button class="mmB mmX" id="mmClose" aria-label="Cerrar el mapa">✕ CERRAR</button></div>' +
        '<div class="mmView" id="mmView"><svg id="mmSvg" xmlns="http://www.w3.org/2000/svg" data-lod="a">' + MM_DEFS + '<g id="mmWorld"></g>' +
        '<g id="mmGoals"></g><g id="mmYo" style="display:none"><circle r="11" fill="#ff3b2a" fill-opacity=".25"/><circle r="7" fill="#ff3b2a" stroke="#fff" stroke-width="2"/><path d="M0,-15 L7,-5 L-7,-5 Z" fill="#fff" stroke="#000" stroke-width="1.4"/></g></svg>' +
        '<div class="mmPre" id="mmPre"></div><div class="mmN">N</div>' +
        '<div class="mmTools"><button class="mmB" id="mmIn" aria-label="Acercar">＋</button><button class="mmB" id="mmOut" aria-label="Alejar">－</button><button class="mmB" id="mmMe" aria-label="Centrar en mí" title="Centrar en mí">◎</button></div></div>' +
        '<div class="mmBot"><div class="mmInfo" id="mmInfo"></div>' +
        '<div class="mmLeg"><span><i style="background:#e3b98a"></i>Comercio</span><span><i style="background:#f0c25a"></i>Comida</span><span><i style="background:#ee8f8f"></i>Salud</span><span><i style="background:#8db8e6"></i>Dormitorios</span><span><i style="background:#b99be0"></i>Ocio y deporte</span><span><i style="background:#86c9a4"></i>Servicios</span><span><i style="background:#cf8a5e"></i>Tienda ancla</span><span><i style="background:#e9c25a"></i>Escaleras</span><span><i style="background:#615850"></i>Cerrado</span><span style="color:#ff6a4a">● Vos</span><span style="color:#ff6a4a">★ Objetivo</span><span style="color:#ffd23a">◆ Misión</span></div>' +
        '<div class="mmHelp">Arrastrá para mover · rueda / pellizco para el zoom · 1–5 cambian de piso · C te centra · M, Q o Esc cierran · Mando: stick = mover, RT/LT = zoom, LB/RB = piso, A = centrar, B = cerrar</div></div>';
      document.body.appendChild(root);
      const btn = document.createElement('button'); btn.id = 'mmBtn'; btn.className = 'hidden'; btn.innerHTML = '🗺 MAPA <kbd>M</kbd>'; btn.setAttribute('aria-label', 'Abrir mapa'); document.body.appendChild(btn);
      // en el celular el botón de «teléfono» (que en el cap. 2 no se usa) pasa a ser el del mapa
      const tb = document.querySelector('#tPhone b'), tbtn = $('tPhone'), tbSaved = tb ? tb.innerHTML : null, tlSaved = tbtn ? tbtn.getAttribute('aria-label') : null;
      if (tb) { tb.textContent = '🗺'; tb.style.fontSize = '26px'; } if (tbtn) tbtn.setAttribute('aria-label', 'Mapa');

      const svg = $('mmSvg'), world = $('mmWorld'), yo = $('mmYo'), gl = $('mmGoals'), view = $('mmView'), info = $('mmInfo'), tabs = $('mmTabs'), pre = $('mmPre');
      let open = false, piso = 0, hadLock = false, prevPCA = null, raf = 0, last = 0, sel = null;
      const cache = {}, vp = { x: -68, z: 0, s: 2 };
      const ruta = (k) => cache[k] || (cache[k] = mmDibujar(M, k));

      // ---- vista: centro (x, z) en metros y escala en píxeles por metro ----
      const size = () => { const r = view.getBoundingClientRect(); return { w: Math.max(50, r.width), h: Math.max(50, r.height) }; };
      const clampS = (s) => Math.max(0.6, Math.min(16, s));
      function applyView() {
        const { w, h } = size(), vw = w / vp.s, vh = h / vp.s;
        svg.setAttribute('viewBox', f2(vp.x - vw / 2) + ' ' + f2(-vp.z - vh / 2) + ' ' + f2(vw) + ' ' + f2(vh));
        svg.setAttribute('data-lod', vp.s < 2.7 ? 'a' : vp.s < 6 ? 'b' : 'c');
      }
      const f2 = (n) => Math.round(n * 100) / 100;
      function fit(bb) {
        const { w, h } = size();
        vp.s = clampS(Math.min(w / ((bb[1] - bb[0]) * 1.06 + 4), h / ((bb[3] - bb[2]) * 1.06 + 4)));
        vp.x = (bb[0] + bb[1]) / 2; vp.z = (bb[2] + bb[3]) / 2; applyView();
      }
      function zoomAt(k, px, py) {   // px, py en píxeles dentro del visor (centro si no se da)
        const { w, h } = size(); if (px === undefined) { px = w / 2; py = h / 2; }
        const wx = vp.x + (px - w / 2) / vp.s, wz = vp.z - (py - h / 2) / vp.s;
        vp.s = clampS(vp.s * k); vp.x = wx - (px - w / 2) / vp.s; vp.z = wz + (py - h / 2) / vp.s; applyView();
      }

      // ---- piso ----
      function setPiso(k, keepView) {
        piso = k; const R = ruta(k);
        world.innerHTML = R.body; sel = null; info.textContent = '';
        $('mmPiso').textContent = MM_PISOS[k].nombre;
        tabs.querySelectorAll('.mmB').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
        metasSig = ''; pre.innerHTML = ''; R.presets.forEach(([n, bb]) => { const b = document.createElement('button'); b.className = 'mmB'; b.textContent = n; b.addEventListener('click', () => fit(bb)); pre.appendChild(b); });
        if (!keepView) fit(R.bbox); else applyView();
        pintarYo();
      }
      MM_PISOS.forEach((p) => { const b = document.createElement('button'); b.className = 'mmB'; b.dataset.k = p.k; b.textContent = p.tab; b.title = p.nombre; b.addEventListener('click', () => setPiso(p.k, true)); tabs.appendChild(b); });

      // ---- «vos» ----
      function ubicacion() { const p = player.pos; return { x: p.x - MX, z: p.z - MZ, k: mmPisoDe(p.y || 0), yaw: player.yaw || 0 }; }
      // ---- v201 · puntos de misión: un ◆ numerado en el lugar exacto de lo que toca hacer (los 3 más cercanos, igual que la guía), y una marca en la pestaña del piso donde están ----
      let metas = [], metasSig = '', metasT = 0, metasS = 0, metasG = [];
      const metaCorta = (r) => String(r.t.label).split(' · ')[0];
      function leerMetas(force) {
        const now = performance.now(); if (!force && now - metasT < 400) return; metasT = now;
        try { metas = (goals() || []).slice(0, 3).map((r, i) => ({ i: i + 1, x: (r.t.n && r.t.n.g ? r.t.n.g.position.x : r.t.p.x) - MX, z: (r.t.n && r.t.n.g ? r.t.n.g.position.z : r.t.p.z) - MZ, k: mmPisoDe(r.t.n && r.t.n.g ? (r.t.n.g.position.y || 0) : r.t.p.y), name: metaCorta(r) })); } catch (e) { metas = []; }
        tabs.querySelectorAll('.mmB').forEach((b) => b.classList.toggle('goal', metas.some((m) => m.k === +b.dataset.k)));
      }
      function pintarMetas() {
        if (!gl) return; leerMetas(false);
        const mine = metas.filter((m) => m.k === piso), sig = piso + '|' + mine.map((m) => m.i + m.name + Math.round(m.x) + ',' + Math.round(m.z)).join(';');
        if (sig !== metasSig) {
          metasSig = sig;
          metasS = 0; gl.innerHTML = mine.map((m) => '<g class="gM" data-x="' + f2(m.x) + '" data-z="' + f2(m.z) + '"><circle r="14" fill="#ffd23a" fill-opacity=".28"><animate attributeName="r" values="11;18;11" dur="1.4s" repeatCount="indefinite"/></circle><circle r="9" fill="#ffd23a" stroke="#000" stroke-width="2"/><text y="4" font-size="12" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#000" style="pointer-events:none">' + m.i + '</text><text y="-17" font-size="12" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke" style="pointer-events:none">' + mmEsc(m.name) + '</text></g>').join('');
        }
        if (metasS === vp.s && sig === metasSig && metasG.length === mine.length) return;
        if (metasS === 0 || metasG.length !== mine.length) metasG = Array.from(gl.querySelectorAll('.gM'));
        metasS = vp.s; metasG.forEach((g) => g.setAttribute('transform', 'translate(' + g.getAttribute('data-x') + ' ' + f2(-g.getAttribute('data-z')) + ') scale(' + (1 / vp.s * 1.25) + ')'));
      }
      function pintarYo() {
        pintarMetas();
        const u = ubicacion();
        tabs.querySelectorAll('.mmB').forEach((b) => b.classList.toggle('here', +b.dataset.k === u.k));
        if (u.k !== piso) { yo.style.display = 'none'; return; }
        yo.style.display = '';
        yo.setAttribute('transform', 'translate(' + f2(u.x) + ' ' + f2(-u.z) + ') rotate(' + f2(u.yaw * 180 / Math.PI + 180) + ') scale(' + (1 / vp.s * 1.25) + ')');
      }
      function centrarEnMi() { const u = ubicacion(); if (u.k !== piso) setPiso(u.k, true); vp.x = u.x; vp.z = u.z; vp.s = clampS(Math.max(vp.s, 5)); applyView(); pintarYo(); }

      // ---- tocar un local ----
      function elegir(g) {
        if (sel) sel.classList.remove('sel'); sel = g || null;
        if (!g) { info.textContent = ''; return; }
        g.classList.add('sel'); info.textContent = g.getAttribute('data-n') + (g.getAttribute('data-d') ? '  ·  ' + g.getAttribute('data-d') : '');
      }

      // ---- arrastrar / pellizcar ----
      const ptr = new Map(); let pinch0 = 0, moved = 0, downT = null;
      view.addEventListener('pointerdown', (e) => {
        if (e.target.closest && e.target.closest('.mmB')) return;
        view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; downT = e.target;
        if (ptr.size === 2) { const a = [...ptr.values()]; pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
        view.classList.add('drag'); e.preventDefault();
      });
      view.addEventListener('pointermove', (e) => {
        const p = ptr.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
        if (ptr.size === 1) { vp.x -= dx / vp.s; vp.z += dy / vp.s; applyView(); }
        p.x = e.clientX; p.y = e.clientY;
        if (ptr.size === 2) { const a = [...ptr.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch0 > 0) { const r = view.getBoundingClientRect(); zoomAt(d / pinch0, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top); } pinch0 = d; }
      });
      const soltar = (e) => {
        if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch0 = 0;
        if (!ptr.size) { view.classList.remove('drag'); if (moved < 6 && downT && downT.closest) elegir(downT.closest('.rm')); }
      };
      view.addEventListener('pointerup', soltar); view.addEventListener('pointercancel', soltar);
      view.addEventListener('wheel', (e) => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      $('mmIn').addEventListener('click', () => zoomAt(1.4)); $('mmOut').addEventListener('click', () => zoomAt(1 / 1.4)); $('mmMe').addEventListener('click', centrarEnMi);
      $('mmClose').addEventListener('click', () => cerrar());
      btn.addEventListener('click', () => abrir());
      window.addEventListener('resize', () => { if (open) applyView(); });

      // ---- mando: cruceta/LB/RB cambian de piso, A centra, B / Start cierran (lo llama el bucle del motor con PHONE_CONTROLLER_ACTION) ----
      const pca = (a) => {
        if (!open) return false;
        if (a === 'back') { cerrar(); return true; }
        if (a === 'accept') { centrarEnMi(); return true; }
        if (a === 'left') { setPiso(Math.max(0, piso - 1), true); return true; }
        if (a === 'right') { setPiso(Math.min(4, piso + 1), true); return true; }
        if (a === 'up') { zoomAt(1.3); return true; }
        if (a === 'down') { zoomAt(1 / 1.3); return true; }
        return false;
      };
      let padPrev = {};
      function mando(dt) {
        const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad(); if (!gp) return;
        const ax = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) < 0.18 ? 0 : v; };
        const sx = ax(0), sy = ax(1), zr = ax(3);
        if (sx || sy) { vp.x += sx * dt * 260 / vp.s; vp.z -= sy * dt * 260 / vp.s; applyView(); }
        const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0;
        if (zr || rt > 0.2 || lt > 0.2) { zoomAt(Math.exp((-zr + (rt > 0.2 ? rt : 0) - (lt > 0.2 ? lt : 0)) * dt * 1.6)); }
        [[4, -1], [5, 1]].forEach(([b, d]) => { const on = !!(gp.buttons[b] && gp.buttons[b].pressed); if (on && !padPrev[b]) setPiso(Math.max(0, Math.min(4, piso + d)), true); padPrev[b] = on; });
      }

      // ---- teclado (se atiende en la fase de captura: nada de lo que se aprieta con el mapa abierto llega al juego) ----
      const esAbrir = (ev) => ev.code === 'KeyM' || ev.refugioAction === 'phone' || !!(window.INPUT && window.INPUT.matches && window.INPUT.matches(ev, 'phone'));
      function onKey(ev) {
        if (window.INPUT && window.INPUT.capturing) return;
        if (!open) { if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || !esAbrir(ev)) return; if (allowed()) { ev.stopImmediatePropagation(); ev.preventDefault(); abrir(); } return; }
        if (ev.ctrlKey || ev.metaKey || /^F\d+$/.test(ev.code)) return;
        ev.stopImmediatePropagation(); ev.preventDefault();
        const c = ev.code, st = 70 / vp.s;
        if (c === 'Escape' || (!ev.repeat && esAbrir(ev))) { if (!ev.repeat) cerrar(); return; }
        if (c === 'ArrowLeft' || c === 'KeyA') { vp.x -= st; applyView(); } else if (c === 'ArrowRight' || c === 'KeyD') { vp.x += st; applyView(); }
        else if (c === 'ArrowUp' || c === 'KeyW') { vp.z += st; applyView(); } else if (c === 'ArrowDown' || c === 'KeyS') { vp.z -= st; applyView(); }
        else if (c === 'Equal' || c === 'NumpadAdd' || c === 'KeyE') zoomAt(1.2); else if (c === 'Minus' || c === 'NumpadSubtract') zoomAt(1 / 1.2);
        else if (ev.repeat) return;
        else if (/^Digit[1-5]$/.test(c)) setPiso(+c.slice(5) - 1, true); else if (c === 'PageUp' || c === 'Period') setPiso(Math.min(4, piso + 1), true); else if (c === 'PageDown' || c === 'Comma') setPiso(Math.max(0, piso - 1), true);
        else if (c === 'KeyC' || c === 'KeyF') centrarEnMi(); else if (c === 'Home' || c === 'Digit0') fit(ruta(piso).bbox);
      }
      window.addEventListener('keydown', onKey, true);

      function lazo(t) {
        if (!open) return; const dt = Math.min(0.1, Math.max(0, (t - (last || t)) / 1000)); last = t;
        mando(dt); pintarYo(); raf = requestAnimationFrame(lazo);
      }
      function abrir() {
        if (open || !allowed()) return; open = true; hadLock = !!document.pointerLockElement;
        window.__MAPA_ABIERTO = true; window.PHONE_IS_OPEN = true; window.PHONE_REAL_OPEN = true; window.STORY_PROMPT = '';
        prevPCA = window.PHONE_CONTROLLER_ACTION; window.PHONE_CONTROLLER_ACTION = pca;
        if (document.pointerLockElement) document.exitPointerLock();
        btn.classList.add('hidden'); root.classList.remove('hidden');
        leerMetas(true); const u = ubicacion(); setPiso(u.k, false); vp.x = u.x; vp.z = u.z; vp.s = clampS(Math.max(vp.s, 3.2)); applyView(); pintarYo();
        info.textContent = 'Estás en ' + MM_PISOS[u.k].nombre + '. Tocá un local para ver su nombre.';
        last = 0; raf = requestAnimationFrame(lazo);
      }
      function cerrar(sinRecaptura) {
        if (!open) return; open = false; cancelAnimationFrame(raf);
        root.classList.add('hidden'); window.PHONE_CONTROLLER_ACTION = prevPCA; prevPCA = null;
        window.__MAPA_ABIERTO = false; window.PHONE_IS_OPEN = false; window.PHONE_REAL_OPEN = false;
        if (hadLock && !sinRecaptura && window.GAME_CTL && window.GAME_CTL.resume) { try { window.GAME_CTL.resume(); } catch (e) { /* si el navegador no deja, queda la pausa normal */ } }
      }
      // el botón del HUD aparece solo mientras se puede abrir
      const vig = setInterval(() => { btn.classList.toggle('hidden', open || !allowed()); }, 250);
      return {
        open: abrir, close: cerrar, toggle: () => (open ? cerrar() : abrir()), isOpen: () => open, setPiso, ubicacion,
        destroy() {
          cerrar(true); clearInterval(vig); window.removeEventListener('keydown', onKey, true);
          [root, btn, css].forEach((n) => n.remove());
          if (tb && tbSaved !== null) { tb.innerHTML = tbSaved; tb.style.fontSize = ''; } if (tbtn && tlSaved !== null) tbtn.setAttribute('aria-label', tlSaved);
        },
      };
    }
