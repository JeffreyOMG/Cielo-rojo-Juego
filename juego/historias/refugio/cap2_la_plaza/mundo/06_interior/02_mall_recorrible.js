// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 4) ═══ contiene: floors, groundAt, solidY, makeMerger, mallShops (locales con cuarto, puertas con llave, llaves, gente), mallPhysics (pisos, escaleras, barandas, colisiones del atrio), mallToggleDoor (v149: el mall se puede recorrer), mallLandings/mallOnLanding/mallSegs (v150: núcleos de escaleras), mallPlaza (v150: plaza central) ══
    // ============================================================
    //  v149 · EL MALL SE RECORRE. Después de la presentación Fede toma el control y puede ir a casi todo el mall (planta baja + 3 pisos por las escaleras eléctricas).
    //  Locales: 'o' abierto (cuarto amueblado, a veces con gente) · 'c' mostrador (se ve adentro, no se entra) · 'LA/LB/LC' puerta con llave (A/B/C) · 'G' guardia en la puerta · 'S' cortina baja.
    //  Pisos y rampas: world.floors/groundAt (misma idea que las casas del cap. 1). Colisiones con altura (y0/y1) para que cada piso tenga las suyas.
    // ============================================================
    const floors = [];     // {minX,maxX,minZ,maxZ,y} o con ramp:{axis,a,b,ya,yb}
    function groundAt(x, z, y) {
      // v163: entre los tramos de ESCALERA ELÉCTRICA (f.esc) ya no se elige siempre «el más alto que alcanza». En el empalme de dos tramos (el pie de uno y la cabeza del otro están en el mismo punto,
      //       uno encima del otro) eso hacía imposible BAJAR desde el descanso: te subía al tramo de arriba. Ahora, entre las escaleras a ±0,45 m de los pies, se queda la MÁS CERCANA (uno no cambia
      //       de tramo solo); si empatan (recién entrando desde el descanso) manda el carril: z>0 = el que sube (el más alto) · z<0 = el que baja (el más bajo). Todo lo demás (pisos, rampas al nivel 4) sigue igual.
      let best = 0, near = null, nd = 1e9, sub = null;   // v193: sub = pisos del SÓTANO (sub:'ramp' = escalera que baja, siempre vale en su rectángulo · sub:'deep' = el piso del sótano, solo vale si ya estás abajo, y < −1) y mandan sobre el suelo y = 0
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
        // v174 (anexo, parte 3): piso en ANILLO { ring: { cx, cz, r0, r1, a0, a1 (grados, 0 = +X, 90 = +Z) } } y huecos rectangulares (holes) para los pozos de los ascensores
        if (f.ring) { const q = f.ring, dx = x - q.cx, dz = z - q.cz, rr = dx * dx + dz * dz; if (rr < q.r0 * q.r0 || rr > q.r1 * q.r1) continue; let an = Math.atan2(dz, dx) * 57.29577951308232; if (an < 0) an += 360; if (an < q.a0 || an > q.a1) continue; }
        if (f.holes) { let inH = false; for (let j = 0; j < f.holes.length; j++) { const hq = f.holes[j]; if (x > hq.minX && x < hq.maxX && z > hq.minZ && z < hq.maxZ) { inH = true; break; } } if (inH) continue; }
        let h = f.y;
        if (f.ramp) { const r = f.ramp, t = r.axis === 'x' ? x : z, k = Math.max(0, Math.min(1, (t - r.a) / (r.b - r.a))); h = r.ya + (r.yb - r.ya) * k; }
        if (f.sub) { if ((f.sub === 'deep' && y > -1.0) || h > y + 0.6) continue; if (sub === null || h > sub) sub = h; continue; }
        if (h > y + 0.6) continue;
        if (!f.esc || h < y - 0.45) { if (h > best) best = h; continue; }
        const d = Math.abs(h - y);
        if (d < nd - 0.02 || (d <= nd + 0.02 && near !== null && (z < MALL.z ? h < near : h > near))) { near = h; nd = Math.min(d, nd); }
      }
      if (sub !== null) return sub;
      return near !== null ? Math.max(near, best) : best;
    }
    const solidY = (x0, x1, z0, z1, y0, y1) => { const c = { minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }; if (y0 !== undefined) c.y0 = y0; if (y1 !== undefined) c.y1 = y1; colliders.push(c); return c; };
    // ---- v150 · núcleos de escaleras eléctricas (MALL.cores: uno cerca de la entrada y otro en el ala oeste): descansos y tramos de baranda que los esquivan ----
    function mallLandings(k) { return MALL.cores.map((eo) => k === 2 ? [eo - 8, eo] : [eo - 34, eo - 24]); }
    function mallOnLanding(k, x) { return mallLandings(k).some(([a, b]) => x + 3.1 > a && x - 3.1 < b); }
    function mallSegs(k) { const out = []; let cur = MALL.XW; mallLandings(k).sort((p, q) => p[0] - q[0]).forEach(([a, b]) => { if (a > cur) out.push([cur, a]); cur = b; }); if (cur < MALL.XE) out.push([cur, MALL.XE]); return out; }
    const mallDoors = [];
    function mallToggleDoor(d) {
      if (!d || !d.col) return;
      d.open = !d.open;
      const i = colliders.indexOf(d.col);
      if (d.open) { if (i >= 0) colliders.splice(i, 1); } else if (i < 0) colliders.push(d.col);
      colTouch();
    }
    animated.push((dt) => { mallDoors.forEach((d) => { d.k += ((d.open ? 1 : 0) - d.k) * Math.min(1, dt * 5); d.g.rotation.y = d.sgn * d.k * Math.PI * 0.48; }); });

    // fusiona cajas por material (un solo dibujo por material en vez de miles de mallas)
    function makeMerger() {
      const groups = new Map();
      const FACES = [   // normal, 4 esquinas (CCW visto de afuera), eje u/v del tamaño para las UV
        [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], 'd', 'h'],
        [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], 'd', 'h'],
        [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], 'w', 'd'],
        [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], 'w', 'd'],
        [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], 'w', 'h'],
        [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], 'w', 'h'],
      ];
      const add = (material, w, h, d, x, y, z, tile) => {
        let g = groups.get(material); if (!g) { g = { p: [], n: [], u: [], i: [] }; groups.set(material, g); }
        const hx = w / 2, hy = h / 2, hz = d / 2, S = { w, h, d };
        FACES.forEach((F) => {
          const base = g.p.length / 3;
          F[1].forEach((c, q) => {
            g.p.push(x + c[0] * hx, y + c[1] * hy, z + c[2] * hz); g.n.push(F[0][0], F[0][1], F[0][2]);
            const uu = q === 1 || q === 2 ? 1 : 0, vv = q >= 2 ? 1 : 0;
            g.u.push(tile ? uu * S[F[2]] / tile[0] : uu, tile ? vv * S[F[3]] / tile[1] : vv);
          });
          g.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
        });
      };
      const flush = () => {
        groups.forEach((g, material) => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setIndex(g.i);
          const m = new THREE.Mesh(geo, material); m.userData.noZone = true; scene.add(m);
        });
        groups.clear();
      };
      return { add, flush };
    }

    // ---- tabla de locales: o abierto · c mostrador · LA/LB/LC llave · G guardia · S cortina ----
    const RD = 5.4;     // fondo de cada local (hacia afuera de la pared del atrio)
    const SLOT_S = [['c', 'c', 'c', 'c', 'o', 'o', 'o', 'o'], ['o', 'o', 'o', 'o', 'o', 'o', 'o', 'o'], ['o', 'o', 'o', 'o', 'o', 'LA', 'LA', 'G'], ['o', 'o', 'LC', 'o', 'LB', 'o', 'LC', 'G']];
    const SLOT_N = [['o', 'o', 'S', 'o', 'o', 'S', 'o', 'o'], ['S', 'o', 'o', 'S', 'o', 'o', 'S', 'o'], ['o', 'S', 'o', 'o', 'S', 'o', 'o', 'S'], ['o', 'o', 'S', 'o', 'o', 'S', 'o', 'LC']];
    // v150 · ala oeste: 17 locales más por lado y piso (los 8 de v149 quedan al este, en los índices 17 a 24). Sin llaves ni guardias; casi todo dormitorios, baños, talleres y comercios viejos.
    const NWING = 17;
    const WSERV = [['LAVANDERÍA', 'BAÑOS', 'DUCHAS', 'RACIONES', 'TALLER', 'DORMITORIO C', 'BAÑOS', 'BODEGA'], ['DORMITORIO C', 'DORMITORIO D', 'FAMILIAS', 'NIÑOS', 'DORMITORIO E', 'FAMILIAS', 'NIÑOS', 'DORMITORIO F'],
      ['DORMITORIO G', 'FAMILIAS', 'BODEGA', 'TALLER', 'DORMITORIO H', 'NIÑOS', 'LAVANDERÍA', 'DORMITORIO C'], ['BODEGA', 'TALLER', 'DORMITORIO C', 'FAMILIAS', 'LAVANDERÍA', 'BAÑOS', 'NIÑOS', 'DORMITORIO D']];
    const wingSlot = (south, k, g) => south ? (((g * 2 + k) % 7 === 3) ? 'S' : 'o') : (((g + k) % 3 === 1) ? 'S' : 'o');
    const KEYS_INFO = { A: { name: 'LABORATORIO / FARMACIA', color: 0x3a8fd6 }, B: { name: 'DEPÓSITO', color: 0x3fb06a }, C: { name: 'MANDO / GENERADORES', color: 0xd64a3a } };
    const SK = [0xe0a074, 0xb9805a, 0xd9a07a, 0xc68a5c, 0xf0b090, 0xc98f7a], HR = ['short', 'long', 'bun', 'ponytail', 'bald'], HC = [0x2a1c12, 0x4a2a1c, 0x111111, 0x7b4a2e, 0x8a8a8a], SHC = [0x8b4fc7, 0x2f6fd6, 0x4a8a4a, 0xc86a3a, 0x7a7f88, 0x6a8ac8, 0xc8a05a, 0x8aa88a];
    const LINES = {
      cots: [['Shh… el nene recién se durmió.', 'Hace tres noches que no apagan las luces. Uno se acostumbra.'], ['Dicen que a la mañana reparten cobijas.', '¿Vos también venís de la avenida? Yo no puedo dejar de pensar en eso.'], ['Acá se duerme. Por favor.', 'Mi hermana salió a buscar agua… hace dos días. No volvió.']],
      shop: [['Este era mi local. Ahora duermo adentro.', 'No toques nada, ¿sí?'], ['Vendía zapatillas. Ahora trueque: una por una lata.', 'El sargento dice que mañana abren el piso de arriba.'], ['Todo bien acá. Todo demasiado bien, ¿no?', 'No mires la puerta de la entrada. Está cerrada. Siempre.']],
      nurse: [['Un voluntario por cama. Más de eso no puedo.', 'Si te sentís mal, avisá antes de que empiece.'], ['Hoy llegaron treinta personas. Ayer, cuarenta y dos.', 'Nadie pregunta de dónde vienen. Tampoco nadie dice a dónde van.']],
      radio: [['Solo estática. A veces una voz que repite coordenadas.', 'Si escucho algo, el sargento es el primero en enterarse.']],
      guard: [['Zona restringida. Solo personal autorizado.', 'Volvé a la luz, por favor.']],
      isol: [['Acá no se entra. Nadie entra.', 'Si preguntás por qué… ya sabés la respuesta.']],
      cook: [['Sopa de lata. Hay para todos, tranquilo.', 'Nadie pasa hambre acá. Eso es lo raro.']],
      water: [['Un litro por persona. Es lo que hay.', 'El agua es buena. La revisan los médicos.']],
    };

    // ---- los locales: paredes con puerta, cuartos amueblados, puertas con llave, llaves, vidrieras y gente ----
    function mallShops(c) {
      const { B, put, basic, signTex, SERV, OLD, OLDC, plasterMat, MX, MZ, FY, LEN, WZ, TOP, XW, NB, BX0 } = c;
      const mg = makeMerger(), PL = [2 * LEN + 1.4, TOP + 1.2], RDB = WZ + 0.6;
      const QC = {}, Q = (col) => QC[col] || (QC[col] = Toon.mat(col));   const LIFE_GLOW = {};   // v150: un material por color (son 200 locales)
      const RW = 32.6 - (XW + 1.4), RC = (32.6 + XW + 1.4) / 2;
      const ALU = 0x3b4048;
      const DATA = { doors: [], keys: [], npcSpecs: [], rooms: [], lights: 0, themed: { cinema: 0, arcade: 0, food: 0, market: 0, tech: 0 }, stats: { open: 0, counter: 0, locked: 0, guard: 0, shut: 0 } };
      const glassCache = {};
      const glassMat = (kind) => glassCache[kind] || (glassCache[kind] = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, map: canvasTex(256, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = kind === 'old' ? 'rgba(150,190,220,.10)' : 'rgba(255,214,150,.10)'; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,.20)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(70, 0); g.lineTo(20, h); g.lineTo(-10, h); g.fill();
        g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(134, 0); g.lineTo(84, h); g.lineTo(70, h); g.fill();
        g.strokeStyle = 'rgba(30,32,38,.85)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h); g.stroke();
      }) }));
      const shutTex = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#585c66'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,22,26,.45)'; for (let q = 0; q < h; q += 8) g.fillRect(0, q, w, 2);
        g.fillStyle = 'rgba(70,40,30,.25)'; for (let q = 0; q < 12; q++) g.fillRect(rnd() * w, 0, 4, h * (0.3 + rnd() * 0.7)); g.fillStyle = '#222'; g.fillRect(w / 2 - 8, h - 22, 16, 11);
      });
      const shutMat = new THREE.MeshBasicMaterial({ map: shutTex, fog: false });
      const kindOf = (name) => /^CINE · SALA|GRAN FORMATO/.test(name) ? 'cinema' : /^ARCADE/.test(name) ? 'arcade' : /^COMIDAS/.test(name) ? 'food' : /^HIPER/.test(name) ? 'market' : /^TECNO/.test(name) ? 'tech' : /DORMITORIO|FAMILIAS|NIÑOS/.test(name) ? 'cots' : /ENFERMER|URGENC|PEDIATR|AISLAM/.test(name) ? 'beds' : /LABORAT/.test(name) ? 'lab' : /FARMAC/.test(name) ? 'pharm' : /RADIO|COMUNIC|MANDO/.test(name) ? 'desk' : /GENERAD/.test(name) ? 'gens' : /DUCHAS|BAÑOS/.test(name) ? 'stalls' : /DEPÓSITO|RACIONES|OBJETOS|AGUA|SOLO PERSONAL|REGISTRO|COMEDOR/.test(name) ? 'shelves' : 'shop';
      const npcSpec = (o) => { DATA.npcSpecs.push(o); return o; };

      // ---- estructura común: pisos y techos de los cuartos, divisorias, fondo ----
      [-1, 1].forEach((s) => {
        const zc = MZ + s * (WZ + (RDB - WZ + RD) / 2 + 0.1), zd = RDB - WZ + RD + 0.2;
        for (let k = 0; k <= 3; k++) mg.add(Q(0x7d6a58), RW, 0.3, zd, MX + RC, FY[k] - 0.15, zc);   // piso de los cuartos de cada nivel (también el cielorraso del de abajo)
        mg.add(Q(0x6a5e52), RW, 0.3, zd, MX + RC, FY[3] + 4.75, zc);                                  // techo del piso 3
        const zb = MZ + s * (RDB + RD + 0.15);
        galeriaFondo(s, mg, Q, zb, MX, FY, TOP, XW, BX0);                                                  // fondo de los cuartos (v178: partido donde las galerías salen del atrio)
        for (let j = 0; j <= NB; j++) {                                                                   // divisorias entre locales
          const x = BX0 - 4 + 8 * j, zm = MZ + s * (RDB + RD / 2);
          mg.add(Q(0xc2b196), 0.3, TOP + 1.2, RD, MX + x, (TOP + 1.2) / 2, zm); solidY(MX + x - 0.2, MX + x + 0.2, zm - RD / 2, zm + RD / 2);
        }
        [[XW - 0.7, XW + 2], [32, 34.7]].forEach(([a, b]) => {                                                 // remates de la pared a los costados
          mg.add(plasterMat, b - a, TOP + 1.2, 0.6, MX + (a + b) / 2, (TOP + 1.2) / 2, MZ + s * (WZ + 0.3), PL);
          solidY(MX + a, MX + b, MZ + s * (WZ + 0.3) - 0.35, MZ + s * (WZ + 0.3) + 0.35);
        });
        floors.push({ minX: MX + XW - 0.7, maxX: MX + 34.7, minZ: Math.min(MZ + s * WZ, MZ + s * (RDB + RD)), maxZ: Math.max(MZ + s * WZ, MZ + s * (RDB + RD)), y: FY[1] }, { minX: MX + XW - 0.7, maxX: MX + 34.7, minZ: Math.min(MZ + s * WZ, MZ + s * (RDB + RD)), maxZ: Math.max(MZ + s * WZ, MZ + s * (RDB + RD)), y: FY[2] }, { minX: MX + XW - 0.7, maxX: MX + 34.7, minZ: Math.min(MZ + s * WZ, MZ + s * (RDB + RD)), maxZ: Math.max(MZ + s * WZ, MZ + s * (RDB + RD)), y: FY[3] });
      });

      for (let k = 0; k <= 3; k++) [-1, 1].forEach((s) => {
        for (let g = 0; g < NB; g++) {
          const wing = g < NWING, i = wing ? 100 + g : g - NWING;   // i = índice del local como en v149 (0 a 7); en el ala oeste i ≥ 100 (nunca coincide con los casos especiales)
          if (galeriaAbre(s, g)) { galeriaPortal(c, mg, s, g, PL, k); continue; }   // v178: este «local» es el vano de una galería · v184: en los 4 niveles (antes solo la planta baja)
          const th = wing ? mallTheme(k, s, g) : null, st0 = wing ? wingSlot(s < 0, k, g) : (s < 0 ? SLOT_S : SLOT_N)[k][i], st = (th && st0 === 'S') ? 'o' : st0, xi = BX0 + 8 * g, yb = FY[k], yt = k === 3 ? TOP + 1.2 : yb + 4.6, band = [yb - 0.3, k === 3 ? yb + 5.0 : yb + 4.6];   // v153: el muro del piso 3 ya no frena a quien camina por la cubierta del nivel 4 (YD = 18,93)
          const name = th ? th.name : s < 0 ? (wing ? WSERV[k][g % 8] : SERV[k][i]) : OLD[(i + k * 3) % OLD.length], serv = s < 0 && !th, col = th ? th.col : OLDC[(i + k) % OLDC.length];
          const dirA = s < 0 ? 1 : -1, A2X = (a) => xi + a * dirA, zW = MZ + s * (WZ + 0.3);
          const wall = (a0, a1, y0, y1) => { if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return; const x0 = A2X(a0), x1 = A2X(a1); mg.add(plasterMat, Math.abs(x1 - x0), y1 - y0, 0.6, MX + (x0 + x1) / 2, (y0 + y1) / 2, zW, PL); };
          const wsolid = (a0, a1) => { const x0 = A2X(a0), x1 = A2X(a1); solidY(MX + Math.min(x0, x1), MX + Math.max(x0, x1), zW - 0.35, zW + 0.35, band[0], band[1]); };
          const zf = MZ + s * (WZ - 0.1), zl = s * (WZ - 0.1), zWl = s * (WZ + 0.3), ry = s < 0 ? 0 : Math.PI;
          // cartel arriba de cada local (todos)
          B(5.8, 1.15, 0.2, 0x34363e, xi, yb + 3.85, zl);
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), basic(0xdedede, { map: signTex(name, serv, col) })); sg.rotation.y = ry; put(sg, xi, yb + 3.85, zf - MZ + (s < 0 ? 0.13 : -0.13));
          if (st === 'S') {                                                                     // cortina metálica bajada: no se entra
            DATA.stats.shut++; wall(-4, 4, yb, yt); wsolid(-4, 4);
            const sh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.0), shutMat); sh.rotation.y = ry; put(sh, xi, yb + 1.6, zf - MZ + (s < 0 ? 0.12 : -0.12));
            continue;
          }
          const kind = kindOf(name); if (DATA.themed[kind] !== undefined) DATA.themed[kind]++;
          const look = kind === 'shop' ? mallLookOf(name) : null;   // v199: cuarto propio para los locales que eran «genéricos» (31_mall_locales_propios.js)
          DATA.rooms.push({ name, kind, st, s, k, g, i, wing, xi, yb, dirA, RDB });   // v170: la trama de las misiones elige locales por nombre/tipo y calcula posiciones adentro
          const P = (w, h, d, color, a, y, v, solid) => {   // a = lado (la puerta está en a = +2,15) · v = fondo desde la pared · y = altura del piso del nivel
            const x = A2X(a), z = s * (RDB + v);
            mg.add(Q(color), w, h, d, MX + x, yb + y, MZ + z);
            if (solid) solidY(MX + x - w / 2, MX + x + w / 2, MZ + z - d / 2, MZ + z + d / 2, band[0], yb + y + h / 2);
          };
          const spot = (a, v) => ({ x: MX + A2X(a), z: MZ + s * (RDB + v), y: yb });
          if (st === 'c') {                                                                     // mostrador de servicio: se ve el cuarto, no se entra
            DATA.stats.counter++;
            wall(-4, -2.9, yb, yt); wall(2.9, 4, yb, yt); wall(-2.9, 2.9, yb, yb + 1.0); wall(-2.9, 2.9, yb + 3.3, yt); wsolid(-4, 4);
            B(5.4, 0.9, 0.9, 0x8a6a3a, xi, yb + 0.45, zl - s * 0.8); solidY(MX + xi - 2.7, MX + xi + 2.7, zf - s * 0.8 - 0.45, zf - s * 0.8 + 0.45, band[0], yb + 0.9);
            B(5.4, 0.08, 1.0, 0xcdbd9a, xi, yb + 0.94, zl - s * 0.8);
            P(5.2, 0.9, 0.7, 0x6e5a40, 0, 0.45, 4.6, true); P(0.9, 1.5, 0.5, 0x9a7a52, -2.6, 0.75, 1.0); P(0.9, 1.5, 0.5, 0x9a7a52, 2.6, 0.75, 1.0);
            P(1.6, 0.14, 0.9, 0xd9d2c0, -1.4, 0.8, 1.0); P(1.0, 0.5, 0.6, 0x2f6fd6, 1.4, 1.0, 0.9);
            const role = i === 0 ? 'registro' : i === 1 ? 'water' : 'cook';
            const sp = spot(i === 0 ? 0 : (i % 2 ? -1 : 1), 1.8);
            npcSpec(Object.assign({ name: role === 'registro' ? 'Voluntaria del registro' : role === 'water' ? 'Voluntario del agua' : 'Cocinero ' + i, label: role === 'registro' ? 'VOLUNTARIA' : 'VOLUNTARIO', role, yaw: s < 0 ? 0 : Math.PI, shirt: 0xe0702a, pants: 0x2b3a67, skin: SK[i % 6], hair: i === 0 ? 'ponytail' : HR[(i + 1) % 5], hairColor: HC[i % 5], lines: LINES[role === 'registro' ? 'water' : role][0] }, sp));
            const l = new THREE.PointLight(0xffe0b0, 0.7, 9, 2); l.position.set(MX + A2X(0), yb + 3.4, MZ + s * (RDB + 2.6)); scene.add(l); DATA.lights++;
            const gw = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.06), basic(0x34363e)); gw.rotation.y = ry; put(gw, xi, yb + 1.07, zf - MZ + (s < 0 ? 0.1 : -0.1));
            continue;
          }
          // ---- local con puerta (abierto, con llave o con guardia) ----
          DATA.stats[st === 'o' ? 'open' : st === 'G' ? 'guard' : 'locked']++;
          wall(-4, -2.9, yb, yt); wall(2.95, 4, yb, yt); wall(1.35, 2.95, yb + 2.7, yt); wall(-2.9, 1.35, yb, yb + 0.6); wall(-2.9, 1.35, yb + 3.3, yt);
          wsolid(-4, 1.35); wsolid(2.95, 4);
          const gl = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 2.7), glassMat(serv ? 'serv' : 'old')); gl.rotation.y = ry; put(gl, A2X(-0.775), yb + 1.95, zf - MZ + (s < 0 ? 0.05 : -0.05));   // vidriera transparente: se ve el cuarto
          [1.35, 2.95].forEach((a) => B(0.12, 2.75, 0.7, ALU, A2X(a), yb + 1.375, zWl)); B(1.7, 0.14, 0.7, ALU, A2X(2.15), yb + 2.74, zWl);
          // piso de color, cuarto y luz
          const rk = serv ? 0xa08a6e : 0x6e5a4e; mg.add(Q(rk), 8, 0.04, RD + 0.4, MX + xi, yb + 0.02, MZ + s * (WZ + (RD + 0.6) / 2 + 0.1));
          if (!wing || (th ? (g + k) % 2 === 0 : (g + k) % 4 === 0)) { const lc = new THREE.PointLight(serv ? 0xffe3b8 : 0xd8e6ff, serv ? 0.75 : 0.5, 9, 2); lc.position.set(MX + xi, yb + 3.4, MZ + s * (RDB + 2.4)); scene.add(lc); DATA.lights++; }   // v150: en el ala oeste solo 1 de cada 4 cuartos lleva luz propia
          // muebles según el tipo
          const GLo = (w, h, d, color, a, y, v) => mg.add(LIFE_GLOW[color] || (LIFE_GLOW[color] = new THREE.MeshBasicMaterial({ color })), w, h, d, MX + A2X(a), yb + y, MZ + s * (RDB + v));
          const put3 = (m, a, y, v) => { m.position.set(MX + A2X(a), yb + y, MZ + s * (RDB + v)); scene.add(m); return m; };
          const SPH = (r, color, a, y, v) => put3(Toon.make(new THREE.SphereGeometry(r, 8, 6), color, 0), a, y, v);
          const CYL = (rt, rb, hh, color, a, y, v) => put3(Toon.make(new THREE.CylinderGeometry(rt, rb, hh, 10), color, 0), a, y, v);
          const SOL = (w, d, a, v, hh) => { const x = A2X(a), z = s * (RDB + v); solidY(MX + x - w / 2, MX + x + w / 2, MZ + z - d / 2, MZ + z + d / 2, band[0], yb + hh); };
          if (kind === 'cots') { for (let q = 0; q < 4; q++) { P(0.9, 0.25, 2.0, 0x4a4e57, -3.2 + q * 1.2, 0.2, 3.7, true); P(0.84, 0.14, 1.5, [0x8b4fc7, 0x2f6fd6, 0xc86a3a, 0x4a8a4a][(q + i + k) % 4], -3.2 + q * 1.2, 0.4, 3.9); P(0.6, 0.12, 0.35, 0xe8e4da, -3.2 + q * 1.2, 0.45, 2.85); } P(0.9, 0.9, 0.9, 0x8a6a3a, 3.4, 0.45, 4.7, true); P(0.7, 0.6, 0.7, 0x6a8a52, 3.4, 1.2, 4.7); }
          else if (kind === 'beds') { for (let q = 0; q < 3; q++) { P(0.95, 0.3, 2.1, 0x9aa3ad, -3.0 + q * 1.3, 0.3, 3.8, true); P(0.88, 0.14, 1.9, 0xf2f4f6, -3.0 + q * 1.3, 0.52, 3.8); P(0.55, 0.12, 0.35, 0xdfe6ee, -3.0 + q * 1.3, 0.6, 4.65); } P(1.0, 1.9, 0.5, 0xd9dde2, 3.4, 0.95, 4.9, true); P(0.9, 0.9, 0.06, 0xc83030, -0.4, 2.4, 5.28); P(0.7, 0.2, 0.07, 0xffffff, -0.4, 2.4, 5.24); P(0.2, 0.7, 0.07, 0xffffff, -0.4, 2.4, 5.24); }
          else if (kind === 'lab' || kind === 'pharm') { P(3.8, 0.9, 0.9, 0xdfe3e8, -1.2, 0.45, 3.2, true); for (let q = 0; q < 6; q++) P(0.18, 0.4, 0.18, [0x3a8fd6, 0xd64a3a, 0x3fb06a, 0xe0b020][q % 4], -2.6 + q * 0.5, 1.15, 3.2); P(3.8, 2.2, 0.45, 0xb8bcc4, -1.0, 1.1, 5.1, true); for (let q = 0; q < 8; q++) P(0.4, 0.3, 0.3, [0xf2f4f6, 0xe0a030, 0x3a8fd6, 0xc83030][q % 4], -2.6 + q * 0.5, 1.2 + (q % 3) * 0.55, 4.9); }
          else if (kind === 'desk') { P(3.4, 0.8, 1.0, 0x5a5f68, -1.2, 0.4, 3.0, true); for (let q = 0; q < 2; q++) { P(0.8, 0.5, 0.08, 0x1a1c20, -2.0 + q * 1.5, 1.15, 3.3); P(0.7, 0.4, 0.03, 0x2fd070, -2.0 + q * 1.5, 1.15, 3.26); } P(0.5, 0.3, 0.4, 0x3a3f48, -0.4, 0.95, 2.8); P(0.08, 2.6, 0.08, 0x888c94, 1.0, 1.3, 4.9); P(1.0, 0.08, 0.08, 0x888c94, 1.0, 2.4, 4.9); P(2.0, 1.2, 0.5, 0x3a3f48, -2.6, 0.6, 5.0, true); }
          else if (kind === 'gens') { P(1.7, 1.3, 1.1, 0xd9a21c, -2.4, 0.65, 3.6, true); P(1.7, 0.2, 1.1, 0x333333, -2.4, 1.4, 3.6); P(1.7, 1.3, 1.1, 0xd9a21c, -0.4, 0.65, 3.6, true); for (let q = 0; q < 3; q++) P(0.5, 0.8, 0.5, 0x4a5a3a, 1.6 - q * 0.0, 0.4 + q * 0.0, 4.9 - q * 0.55, true); P(0.15, 2.2, 0.15, 0x666a72, -1.4, 1.1, 4.8); }
          else if (kind === 'stalls') { for (let q = 0; q < 3; q++) { P(0.12, 2.1, 1.6, 0xc9d4d6, -3.6 + q * 1.3, 1.05, 4.2, true); } P(3.4, 0.9, 0.12, 0xc9d4d6, -2.0, 0.45, 5.3, true); }
          else if (kind === 'cinema') { P(5.6, 2.6, 0.1, 0xdfe8f4, -0.2, 1.7, 5.25); P(5.9, 0.14, 0.3, 0x2a1418, -0.2, 3.05, 5.2); for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { if (q === 3) continue; P(0.62, 0.5, 0.6, 0x9a1f2f, -3.0 + q * 0.95, 0.3 + r * 0.14, 1.2 + r * 1.2, true); P(0.62, 0.55, 0.12, 0x7a1626, -3.0 + q * 0.95, 0.75 + r * 0.14, 1.45 + r * 1.2); } }
          else if (kind === 'arcade') { for (let q = 0; q < 5; q++) { const cc = [0x2f6fd6, 0xc2342d, 0x7a3aa8, 0x1f8f4e, 0xe08a1e][q]; P(0.85, 1.7, 0.8, 0x23262c, -3.2 + q * 1.4, 0.85, 4.9, true); P(0.65, 0.5, 0.06, cc, -3.2 + q * 1.4, 1.25, 4.5); P(0.85, 0.12, 0.8, cc, -3.2 + q * 1.4, 1.75, 4.9); } for (let q = 0; q < 3; q++) P(0.8, 1.6, 0.85, 0x23262c, -3.4 + q * 1.5, 0.8, 2.2, true); P(1.2, 0.4, 1.0, 0xe0553a, 2.8, 0.2, 3.2, true); }
          else if (kind === 'food') { P(3.6, 1.0, 0.8, 0x8a6a3a, -1.4, 0.5, 2.6, true); P(3.6, 0.08, 0.95, 0xcdbd9a, -1.4, 1.02, 2.6); P(3.2, 0.9, 0.06, 0x1a1c20, -1.4, 2.5, 5.2); for (let q = 0; q < 5; q++) P(2.8, 0.1, 0.07, [0xe0553a, 0xf2c230, 0x7dff6a, 0x34e0ff, 0xf4f0e6][q], -1.4, 2.2 + q * 0.17, 5.15); P(1.4, 1.1, 0.8, 0xb8bcc4, -1.4, 0.55, 4.6, true); P(1.1, 0.9, 0.9, 0x8a6a3a, 2.7, 0.45, 2.6, true); }
          else if (kind === 'market') { for (let q = 0; q < 4; q++) { P(3.6, 1.7, 0.5, 0x9aa3ad, -1.6, 0.85, 1.2 + q * 1.15, true); for (let r = 0; r < 5; r++) P(0.5, 0.4, 0.38, [0xd64a3a, 0x6a8a52, 0xe0b020, 0x3a6ea8, 0xf4f0e6][(r + q + i) % 5], -3.0 + r * 0.7, 0.55 + (q % 3) * 0.45, 1.2 + q * 1.15); } P(0.8, 0.3, 0.5, 0x9aa3ad, 3.2, 0.5, 2.2, true); }
          else if (kind === 'tech') { P(3.8, 0.9, 0.9, 0xdfe3e8, -1.6, 0.45, 3.0, true); for (let q = 0; q < 4; q++) { P(1.1, 0.7, 0.08, 0x101216, -3.0 + q * 1.15, 1.9, 5.2); P(0.95, 0.55, 0.03, [0x3a8fd6, 0x34e0ff, 0xff4fd8, 0x7dff6a][q], -3.0 + q * 1.15, 1.9, 5.15); } P(3.8, 0.1, 0.5, 0xb8bcc4, -1.6, 1.2, 5.0); }
          else if (kind === 'shelves') { for (let q = 0; q < 3; q++) { P(3.6, 2.0, 0.45, 0x8a7a68, -1.6, 1.0, 1.4 + q * 1.4, true); for (let r = 0; r < 5; r++) P(0.5, 0.4, 0.35, [0xb08a5a, 0x6a8a52, 0x3a6ea8, 0xd9d2c0][(r + q) % 4], -3.0 + r * 0.7, 0.7 + (r % 3) * 0.55, 1.4 + q * 1.4); } }
          else if (look) mallLookRoom(look, { P, GL: GLo, SPH, CYL, SOL, pk: (arr, n) => arr[Math.abs(n) % arr.length], i, k });
          else { P(3.8, 1.9, 0.5, serv ? 0x9a7a52 : (col === '#c2342d' ? 0xa83a35 : 0x4a6a8a), -1.6, 0.95, 5.0, true); P(2.2, 0.95, 0.9, 0x6e5a40, -2.2, 0.48, 2.6, true); for (let q = 0; q < 4; q++) P(0.4, 0.5, 0.4, [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][(q + i) % 4], -3.2 + q * 0.7, 1.1, 5.0); P(0.5, 1.6, 0.4, 0xd9cdb8, -0.2, 0.8, 4.4); P(0.35, 0.35, 0.35, 0xd9a07a, -0.2, 1.75, 4.4); }
          // ---- v169 · VIDA: objetos personales en cada cuarto abierto (ropa tendida, mochilas, faroles, plantas, cajas, carteles…). Todo estático: se funde en el StaticBatch, no suma llamadas de dibujo ----
          {
            const hh = i * 7 + k * 13 + g * 5 + (s < 0 ? 3 : 0), rr = (n) => Math.abs(Math.sin((hh + 1) * 12.9898 + n * 78.233) * 43758.5453) % 1;
            const pk = (arr, n) => arr[Math.floor(rr(n) * arr.length) % arr.length];
            const GM = (c) => LIFE_GLOW[c] || (LIFE_GLOW[c] = new THREE.MeshBasicMaterial({ color: c }));
            const GL = (w, h, d, color, a, y, v) => mg.add(GM(color), w, h, d, MX + A2X(a), yb + y, MZ + s * (RDB + v));   // luz «encendida» (no recibe sombra: se ve prendida)
            const COL = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0x8b4fc7, 0xe8e4da, 0xc8a05a];
            const screens = kind === 'cinema' || kind === 'arcade' || kind === 'tech';
            // foco colgado con su cable (en todos)
            const ba = -2.4 + rr(1) * 3.4, bv = 2.2 + rr(2) * 2.4;
            P(0.02, 0.8, 0.02, 0x1a1a1a, ba, 4.2, bv); GL(0.17, 0.22, 0.17, serv ? 0xffe2a8 : 0xdfeaff, ba, 3.72, bv);
            // alfombra
            if (kind === 'cots' || (kind === 'shop' && !look) || kind === 'desk' || kind === 'beds') P(2.4 + rr(3), 0.03, 1.5, pk([0x7a3a3a, 0x3a5a7a, 0x5a6a3a, 0x8a6a3a], 4), -1 + rr(5) * 0.4, 0.05, 1.4, false);   // v200: antes los argumentos estaban cambiados (lado 0,06 · altura 0,8…1,8) y la alfombra flotaba a la altura del pecho
            // carteles de pared (fondo del cuarto), nunca donde hay pantallas
            if (!screens && !look) { const pa = -2.8 + rr(6) * 3.2; P(0.9 + rr(7) * 0.5, 1.1 + rr(8) * 0.4, 0.03, pk(COL, 9), pa, 2.55, 5.27); P(0.7, 0.9, 0.035, 0xf2efe6, pa, 2.55, 5.25); P(0.5, 0.18, 0.04, pk(COL, 10), pa, 2.8, 5.23); }
            if (kind === 'cots') {
              // tendedero con ropa, mochilas, bidón de agua, faroles y juguetes
              P(7.0, 0.03, 0.03, 0xd8d0c0, -0.1, 3.35, 1.7);
              for (let q = 0; q < 6; q++) P(0.32 + rr(11 + q) * 0.2, 0.5 + rr(21 + q) * 0.25, 0.04, pk(COL, 30 + q), -3.2 + q * 1.15, 3.05, 1.7);
              P(0.42, 0.55, 0.28, pk(COL, 40), 1.3, 0.3, 4.8); P(0.42, 0.55, 0.28, pk(COL, 41), 1.9, 0.3, 5.0); P(0.3, 0.45, 0.3, 0x3a8fd6, 3.5, 0.26, 4.9); P(0.12, 0.08, 0.12, 0xe8e4da, 3.5, 0.52, 4.9);
              P(0.9, 0.22, 0.6, pk(COL, 42), 3.0, 0.15, 3.4); P(0.8, 0.1, 0.5, pk(COL, 43), 3.0, 0.3, 3.4);
              GL(0.16, 0.24, 0.16, 0xffc766, 0.4, 0.36, 1.3); P(0.2, 0.12, 0.2, 0x3a3f48, 0.4, 0.06, 1.3);
              for (let q = 0; q < 3; q++) P(0.18, 0.18, 0.18, pk(COL, 50 + q), -0.4 + q * 0.28, 0.1, 1.3 + rr(55 + q) * 0.5);
            } else if (kind === 'beds') {
              // suero en soportes, monitor verde y carrito con insumos
              for (let q = 0; q < 3; q++) { P(0.03, 1.8, 0.03, 0xcfd4da, -2.45 + q * 1.3, 0.9, 3.0); P(0.14, 0.24, 0.06, 0xbfe6ff, -2.45 + q * 1.3, 1.75, 3.0); P(0.3, 0.03, 0.3, 0x8a9096, -2.45 + q * 1.3, 0.03, 3.0); }
              GL(0.34, 0.22, 0.05, 0x35f08a, -3.55, 1.6, 4.3); P(0.42, 0.3, 0.1, 0x14181c, -3.55, 1.6, 4.4);
              P(0.8, 0.8, 0.5, 0xdfe3e8, 2.9, 0.4, 4.7); for (let q = 0; q < 4; q++) P(0.16, 0.14, 0.16, pk([0x3a8fd6, 0xd64a3a, 0x3fb06a, 0xe0b020], 60 + q), 2.6 + q * 0.2, 0.87, 4.7);
            } else if (look) { /* v199: el cuarto propio ya trae su vida */ } else if (kind === 'shop' || kind === 'shelves' || kind === 'stalls' || kind === 'market') {
              // mercadería, cajas, maceta y pizarra de trueque
              P(0.7, 0.5, 0.6, 0xa07a4a, 3.2, 0.25, 4.9); P(0.6, 0.45, 0.55, 0xb08a5a, 3.2 + rr(70) * 0.2, 0.72, 4.9); P(0.5, 0.4, 0.5, 0x9a7444, 2.6, 0.2, 5.0);
              P(0.36, 0.3, 0.36, 0x7a4a30, -3.7, 0.15, 0.7); P(0.3, 0.4, 0.3, 0x2e7a3a, -3.7, 0.5, 0.7); P(0.2, 0.3, 0.2, 0x3a9a4a, -3.65, 0.8, 0.72);
              P(1.0, 0.7, 0.05, 0x2a3a2a, 3.55, 1.4, 0.35); P(0.8, 0.04, 0.06, 0xf2efe6, 3.55, 1.55, 0.33); P(0.5, 0.04, 0.06, 0xf2efe6, 3.55, 1.38, 0.33); P(0.1, 0.5, 0.1, 0x6a4a30, 3.1, 0.25, 0.4); P(0.1, 0.5, 0.1, 0x6a4a30, 3.98, 0.25, 0.4);
            } else if (!screens) {
              // genérico: planta, caja, farol y bandera
              P(0.36, 0.3, 0.36, 0x7a4a30, -3.7, 0.15, 0.7); P(0.3, 0.4, 0.3, 0x2e7a3a, -3.7, 0.5, 0.7); P(0.2, 0.3, 0.2, 0x3a9a4a, -3.65, 0.8, 0.72);
              P(0.55, 0.4, 0.5, 0xa07a4a, 3.3, 0.2, 4.9); GL(0.14, 0.2, 0.14, 0xffc766, 3.3, 0.5, 4.9);
            } else {
              // salas con pantallas: lucecitas de ambiente en el piso y un par de bidones
              GL(5.2, 0.03, 0.05, kind === 'arcade' ? 0xff4fd8 : 0x34e0ff, -0.2, 0.06, 1.0); P(0.4, 0.55, 0.4, 0x2a2e36, 3.5, 0.28, 1.0);
            }
          }
          // puerta con llave
          if (st === 'LA' || st === 'LB' || st === 'LC') {
            const kid = st.charAt(1), xd = A2X(2.15), hs = 1, px = MX + xd + hs * 0.75;
            const gp = new THREE.Group(); gp.userData.dyn = true; gp.position.set(px, yb, zW); scene.add(gp);
            const lf = Toon.box(1.5, 2.6, 0.09, KEYS_INFO[kid].color, 0.012); lf.position.set(-hs * 0.75, 1.3, 0); gp.add(lf);
            const hd = Toon.box(0.06, 0.06, 0.2, 0xc4c8d0, 0); hd.position.set(-hs * 1.35, 1.05, 0); gp.add(hd);
            const col2 = solidY(MX + xd - 0.8, MX + xd + 0.8, zW - 0.35, zW + 0.35, band[0], yb + 2.8);
            const d = { g: gp, x: MX + xd, z: zW, y: yb, open: false, k: 0, sgn: s, col: col2, name: 'la puerta de ' + name, locked: true, keyId: kid, lockMsg: 'Cerrada con llave. Dice «' + name + '»… tiene que estar la llave por algún lado.' };
            doors.push(d); mallDoors.push(d); DATA.doors.push(d);
          }
          // gente
          const dd = (i + k * 2) % 3;
          if (wing && (g + k) % 2 !== 0) { /* v169: ala oeste, 1 de cada 2 locales con gente (antes 1 de cada 3) */ }
          else if (kind === 'cots') { const sp1 = spot(-2.2, 1.6); npcSpec(Object.assign({ name: 'Refugiado ' + k + i, label: 'REFUGIADO', role: 'cots', yaw: s < 0 ? 0 : Math.PI, shirt: SHC[(i + k) % 8], pants: 0x3a3a48, skin: SK[(i + k) % 6], hair: HR[(i + k) % 5], hairColor: HC[(i + 2 * k) % 5], lines: LINES.cots[(i + k) % 3] }, sp1)); if (dd === 0) { const sp2 = spot(0.0, 1.7); npcSpec(Object.assign({ name: 'Refugiada ' + k + i, label: 'REFUGIADA', role: 'cots', yaw: s < 0 ? 0.6 : Math.PI + 0.6, shirt: SHC[(i + k + 3) % 8], pants: 0x444b57, skin: SK[(i + 2) % 6], hair: 'long', hairColor: HC[(i + 1) % 5], lines: LINES.cots[(i + k + 1) % 3] }, sp2)); } }
          else if (kind === 'beds' && st !== 'G' && !(k === 2 && i === 0)) { const dr = i === 1 || i === 3; npcSpec(Object.assign({ name: (dr ? 'Médico ' : 'Enfermera ') + k + i, label: dr ? 'MÉDICO' : 'ENFERMERA', role: 'nurse', yaw: s < 0 ? 0 : Math.PI, shirt: 0xf4f6f8, pants: 0x3a5a7a, skin: SK[(i + 3) % 6], hair: dr ? 'short' : 'bun', hairColor: HC[i % 5], glasses: dr, lines: LINES.nurse[i % 2] }, spot(-0.6, 1.8))); }
          else if (kind === 'desk' && i === 0) npcSpec(Object.assign({ name: 'Operador de radio', label: 'OPERADOR', role: 'radio', yaw: s < 0 ? 0 : Math.PI, shirt: 0x5a6a4a, pants: 0x2d3526, skin: SK[2], hair: 'short', hairColor: 0x2a1c12, lines: LINES.radio[0] }, spot(-1.2, 1.9)));
          else if (kind === 'shop' && dd === 0) npcSpec(Object.assign({ name: 'Vecino ' + k + i, label: 'VECINO', role: 'shop', yaw: s < 0 ? 0 : Math.PI, shirt: SHC[(i + 2 * k) % 8], pants: 0x3a3a48, skin: SK[(i + k + 1) % 6], hair: HR[(i + 1) % 5], hairColor: HC[(i + k) % 5], lines: LINES.shop[(i + k) % 3] }, spot(-1.8, 1.8)));
          if (st === 'G') {                                                                      // guardia parado en la puerta: nadie pasa
            const med = kind === 'beds';
            npcSpec(Object.assign({ name: med ? 'Guardia de aislamiento' : 'Guardia del mando', label: med ? 'MÉDICO' : 'SOLDADO', role: 'guard', yaw: s < 0 ? 0 : Math.PI, shirt: med ? 0xf4f6f8 : 0x4d5b43, pants: med ? 0x3a5a7a : 0x2d3526, skin: SK[1], hair: med ? 'short' : 'helmet', hairColor: 0x1a1410, glasses: med, gear: med ? undefined : 'baton', capColor: 0x3b4836, lines: med ? LINES.isol[0] : LINES.guard[0] }, spot(2.15, 0.65)));
          }
        }
      });

      // ---- llaves: A en OBJETOS PERDIDOS (planta baja), B en el quiosco de INFORMACIÓN, C dentro del DEPÓSITO del piso 3 ----
      const keyAt = (id, x, y, z) => {
        const g = new THREE.Group(); g.userData.dyn = true; g.position.set(x, y, z); scene.add(g);
        const ring = Toon.make(new THREE.TorusGeometry(0.1, 0.03, 6, 12), KEYS_INFO[id].color, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
        const shaft = Toon.box(0.04, 0.04, 0.26, KEYS_INFO[id].color, 0); shaft.position.z = 0.17; g.add(shaft);
        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.09), basic(0xffffff)); tag.position.set(0.0, 0.0, -0.17); g.add(tag);
        const hl = new THREE.PointLight(KEYS_INFO[id].color, 0.35, 3.2, 2); hl.position.set(0, 0.3, 0); g.add(hl);
        animated.push((dt, t) => { if (g.visible) { g.rotation.y = t * 1.4; g.position.y = y + Math.sin(t * 2.2 + x) * 0.03; } });
        DATA.keys.push({ id, name: KEYS_INFO[id].name, g, x, y, z }); return g;
      };
      keyAt('A', MX + 9.0, FY[0] + 1.06, MZ - (RDB + 1.4));                  // OBJETOS PERDIDOS (piso 0, 6.º local del sur): sobre el estante del fondo
      keyAt('B', MX - 12.7, 1.22, MZ + 5.75);                                // mostrador del quiosco INFORMACIÓN
      keyAt('C', MX + 1.0, FY[3] + 0.95, MZ - (RDB + 4.1));                  // DEPÓSITO (piso 3): sobre las cajas del fondo
      mg.flush();
      return DATA;
    }

    // ---- pisos caminables, escaleras, barandas y colisiones del atrio ----
    function mallPhysics(c) {
      const { B, put, MX, MZ, FY, LEN, VZ, WZ, XW } = c;
      const glass = new THREE.MeshBasicMaterial({ color: 0xbfe6f2, transparent: true, opacity: 0.22, depthWrite: false });
      // galerías de los pisos 1 a 3 y descansos de las escaleras
      for (let k = 1; k <= 3; k++) [-1, 1].forEach((s) => floors.push({ minX: MX + XW, maxX: MX + LEN, minZ: MZ + (s < 0 ? -WZ : VZ), maxZ: MZ + (s < 0 ? -VZ : WZ), y: FY[k] }));
      MALL.cores.forEach((eo) => floors.push({ minX: MX + eo - 34, maxX: MX + eo - 24, minZ: MZ - VZ, maxZ: MZ + VZ, y: FY[1] }, { minX: MX + eo - 8, maxX: MX + eo, minZ: MZ - VZ, maxZ: MZ + VZ, y: FY[2] }, { minX: MX + eo - 34, maxX: MX + eo - 24, minZ: MZ - VZ, maxZ: MZ + VZ, y: FY[3] }));
      // rampas de las escaleras eléctricas (zigzag): 0: x −8→−24 (piso 0→1) · 1: −24→−8 (1→2) · 2: −8→−24 (2→3)
      for (const eo of MALL.cores) for (let k = 0; k < 3; k++) {
        const x0 = eo + (k % 2 === 0 ? -8 : -24), x1 = eo + (k % 2 === 0 ? -24 : -8), y0 = FY[k], y1 = FY[k + 1];
        const zc = mallEscZ(k);
        floors.push({ minX: MX + eo - 24, maxX: MX + eo - 8, minZ: MZ + zc - 2.3, maxZ: MZ + zc + 2.3, ramp: { axis: 'x', a: MX + x0, b: MX + x1, ya: y0, yb: y1 }, esc: true });
        for (let j = 0; j < 8; j++) {                                                                      // costados de la escalera (vidrio): solo frenan a quien va por esa rampa
          const xa = eo - 24 + j * 2, xc = xa + 1, t = (xc - x0) / (x1 - x0), h = y0 + (y1 - y0) * t;
          [-1, 1].forEach((q) => solidY(MX + xa, MX + xa + 2, MZ + zc + q * 2.28 - 0.12, MZ + zc + q * 2.28 + 0.12, h - 0.3, h + 1.2));
          solidY(MX + xa, MX + xa + 2, MZ + zc - 0.14, MZ + zc + 0.14, h - 0.3, h + 0.9);                          // v163: divisoria entre la que sube y la que baja
        }
      }
      MALL.cores.forEach((eo) => solidY(MX + eo - 24, MX + eo - 11.5, MZ + mallEscZ(0) - 2.3, MZ + mallEscZ(0) + 2.3, -0.3, 1.0));   // debajo de la primera escalera no se pasa a pie (la rampa queda arriba de la cabeza)
      // barandas de los bordes de los descansos que dan al vacío
      const rail = (x0, x1, z0, z1, k, h) => {
        const gm = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.08, Math.abs(x1 - x0)), 1.0, Math.max(0.08, Math.abs(z1 - z0))), glass); put(gm, (x0 + x1) / 2, FY[k] + 0.5, (z0 + z1) / 2);
        B(Math.max(0.12, Math.abs(x1 - x0)), 0.07, Math.max(0.12, Math.abs(z1 - z0)), 0x3a3a40, (x0 + x1) / 2, FY[k] + 1.02, (z0 + z1) / 2);
        solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, FY[k], FY[k] + 1.1);
      };
      MALL.cores.forEach((eo) => {
        // v164: el borde que da al vacío lleva un hueco por cada escalera que llega o sale de ese descanso (piso 1: sale la 0→1 y arranca la 1→2 · piso 2: llega la 1→2 y arranca la 2→3 · piso 3: llega la 2→3)
        const railGaps = (x, k, zs) => { let cur = -VZ; zs.slice().sort((a, b) => a - b).forEach((z) => { if (z - 2.4 > cur) rail(x, x, cur, z - 2.4, k); cur = z + 2.4; }); if (cur < VZ) rail(x, x, cur, VZ, k); };
        railGaps(eo - 24, 1, [mallEscZ(0), mallEscZ(1)]); railGaps(eo - 24, 3, [mallEscZ(2)]); [1, 3].forEach((k) => rail(eo - 34, eo - 34, -VZ, VZ, k));   // v150: el borde oeste del descanso ya no es la pared del fondo
        railGaps(eo - 8, 2, [mallEscZ(1), mallEscZ(2)]); rail(eo, eo, -VZ, VZ, 2);
      });
      // barandas largas de las galerías (a los lados del atrio), salteando los descansos
      const segs = mallSegs;
      for (let k = 1; k <= 3; k++) [-1, 1].forEach((s) => segs(k).forEach(([a, b]) => solidY(MX + a, MX + b, MZ + s * VZ - 0.15, MZ + s * VZ + 0.15, FY[k], FY[k] + 1.1)));
      // jardineras moradas de las galerías
      for (let k = 1; k <= 3; k++) [-1, 1].forEach((s) => { for (let g = 0; g < MALL.NB; g++) { const x = MALL.BX0 + g * 8; if (mallOnLanding(k, x)) continue; solidY(MX + x - 3.1, MX + x + 3.1, MZ + s * (VZ + 0.7) - 0.45, MZ + s * (VZ + 0.7) + 0.45, FY[k], FY[k] + 1.4); } });
      // pilares de ladrillo (todos los pisos)
      for (let i = 0; i <= 25; i++) [-1, 1].forEach((s) => solidY(MX + XW + 2 + i * 8 - 0.65, MX + XW + 2 + i * 8 + 0.65, MZ + s * VZ - 0.65, MZ + s * VZ + 0.65, -1, MALL.TOP));
      // cabeceras: oeste (cartel REFUGIO) y este (vidrio de la entrada: los soldados no dejan salir de noche)
      { const G0 = MALL.GATE[0], G1 = MALL.GATE[1], PW = MALL.PORTAL.hw, PH = MALL.PORTAL.h; solidY(MX + XW - 1.0, MX + XW + 0.15, MZ - WZ - 0.7, MZ + G0); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ + G1, MZ - PW); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ + PW, MZ + WZ + 0.7); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ + G0, MZ + G1, -1, FY[3]); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ - PW, MZ + PW, PH, MALL.TOP + 2); }   // v151: hueco de la puerta a la terraza (solo se pasa desde el piso 3)
      solidY(MX + LEN - 0.15, MX + LEN + 1.0, MZ - WZ - 0.7, MZ + WZ + 0.7);
      // planta baja: jardín con palmeras, quioscos, bidones, mesas del comedor, zona de juegos y valla
      solidY(MX - 1.2, MX + 5.2, MZ - 3.2, MZ + 3.2);
      [[12, -7.3], [-12, 6.4]].forEach(([x, z]) => solidY(MX + x - 1.5, MX + x + 1.5, MZ + z - 0.95, MZ + z + 0.95, -0.3, 2.7));
      solidY(MX + 13.5, MX + 16.5, MZ - 7.1, MZ - 6.1);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) solidY(MX - 27 + q * 7 - 2.6, MX - 27 + q * 7 + 2.6, MZ - 4.4 + r * 4.4 - 0.65, MZ - 4.4 + r * 4.4 + 0.65, -0.3, 1.0);
      [[0, 0], [2.4, -1], [-2.4, 1.2], [0.8, 1.8]].forEach(([dx, dz], i) => solidY(MX + 21 + dx - 0.55, MX + 21 + dx + 0.55, MZ + 4.4 + dz - 0.55, MZ + 4.4 + dz + 0.55, -0.3, 1.0 + (i % 2) * 0.4));
      solidY(MX + 16.5, MX + 22.8, MZ + 7.2, MZ + 7.4, -0.3, 1.0);
    }

    // ---- v150 · PLAZA CENTRAL (el centro del mall, x = MALL.PX): mosaico, fuente con palmeras, plazoleta de comidas, quioscos de sopa/pan/raciones, bancas y un cartel colgante ----
    function mallPlaza(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, VZ } = c, PX = MALL.PX;
      // piso: mosaico circular de anillos
      const mosaic = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#c9b08c'; g.fillRect(0, 0, w, h);
        [[120, '#8a6a4c'], [100, '#d9c4a0'], [76, '#a8805a'], [52, '#e6d3b0']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.fill(); });
        g.strokeStyle = 'rgba(60,40,28,.5)'; g.lineWidth = 3; for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a * Math.PI / 8) * 124, h / 2 + Math.sin(a * Math.PI / 8) * 124); g.stroke(); }
      });
      flat(new THREE.CircleGeometry(11, 40).rotateX(-Math.PI / 2), mosaic, 0xffffff, MX + PX, 0.035, MZ, { rep: [1, 1] });
      // fuente central
      cyl(5.2, 5.4, 0.8, 0xb9bec4, MX + PX, 0.4, MZ, 28, 0.03); cyl(4.7, 4.7, 0.06, 0x2f7fb0, MX + PX, 0.79, MZ, 28);
      cyl(0.55, 0.85, 2.6, 0xcfd3d8, MX + PX, 1.9, MZ, 12, 0.02); cyl(1.7, 1.0, 0.45, 0xcfd3d8, MX + PX, 3.35, MZ, 16, 0.02);
      solidY(MX + PX - 5.4, MX + PX + 5.4, MZ - 5.4, MZ + 5.4, -0.3, 4.0);
      // seis palmeras en jardineras alrededor de la fuente
      const palm = (x, z, h) => {
        cyl(1.5, 1.7, 0.6, 0x6b5a45, MX + x, 0.3, MZ + z, 12, 0.03); cyl(1.3, 1.3, 0.05, 0x2a1d14, MX + x, 0.62, MZ + z, 12);
        const tr = cyl(0.24, 0.38, h, 0x6b4a32, MX + x, h / 2 + 0.6, MZ + z, 7); tr.rotation.z = range(-0.08, 0.08);
        for (let q = 0; q < 9; q++) { const a = q / 9 * Math.PI * 2, fr = Toon.box(0.34, 0.06, range(3.2, 4.4), q % 2 ? 0x1d4a2a : 0x2a6a38, 0); fr.position.set(MX + x + Math.sin(a) * 1.7, h + 0.5 - (q % 3) * 0.2, MZ + z + Math.cos(a) * 1.7); fr.rotation.set(0.55, a, 0); scene.add(fr); }
        cyl(0.42, 0.42, 0.4, 0x4a331f, MX + x, h + 0.45, MZ + z, 6);
        solidY(MX + x - 1.6, MX + x + 1.6, MZ + z - 1.6, MZ + z + 1.6, -0.3, 2.5);
      };
      for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + Math.PI / 6; palm(PX + Math.cos(a) * 9.5, Math.sin(a) * 9.5, 8.5 + (q % 3) * 1.3); }
      // plazoleta de comidas: dos bloques de mesas con taburetes (oeste y este de la fuente)
      const table = (x, z) => {
        pm.add(PQ(0xcdbd9a), 1.9, 0.08, 1.9, MX + x, 0.78, MZ + z); pm.add(PQ(0x6a4a2a), 0.22, 0.76, 0.22, MX + x, 0.38, MZ + z);
        [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]].forEach(([dx, dz]) => { pm.add(PQ(0x9a7a52), 0.45, 0.1, 0.45, MX + x + dx, 0.5, MZ + z + dz); pm.add(PQ(0x6a4a2a), 0.12, 0.45, 0.12, MX + x + dx, 0.23, MZ + z + dz); });
        solidY(MX + x - 1.5, MX + x + 1.5, MZ + z - 1.5, MZ + z + 1.5, -0.3, 1.0);
      };
      [-86, -50].forEach((bx) => [-3.4, 3.4].forEach((cx) => [-8, -3, 3, 8].forEach((rz) => table(bx + cx, rz))));
      // quioscos de la plazoleta (a los lados de la fuente, mirando al centro)
      [[-74, -10, 'SOPA CALIENTE'], [-62, -10, 'PAN Y CAFÉ'], [-74, 10, 'RACIONES NIÑOS'], [-62, 10, 'PUNTO DE ENCUENTRO']].forEach(([x, z, t]) => {
        B(2.8, 1.1, 1.7, 0xe3c47a, x, 0.55, z); B(3.2, 0.15, 2.1, 0xcfd0c8, x, 2.6, z);
        [-1, 1].forEach((q) => { B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z + 0.9); B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z - 0.9); });
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), basic(0xffffff, { map: signTex(t, true, '#222') })); put(ks, x, 2.9, z + (z < 0 ? 1.12 : -1.12)).rotation.y = z < 0 ? 0 : Math.PI;
        solidY(MX + x - 1.5, MX + x + 1.5, MZ + z - 0.95, MZ + z + 0.95, -0.3, 2.7);
      });
      // bancas y macetas a lo largo de los costados del ala oeste (con la espalda contra los pilares)
      const bench = (x, z) => {
        const f = z < 0 ? -1 : 1;
        pm.add(PQ(0x8a6a3a), 2.6, 0.12, 0.7, MX + x, 0.5, MZ + z); pm.add(PQ(0x6a4a2a), 2.6, 0.55, 0.1, MX + x, 0.85, MZ + z + f * 0.3);
        [-1, 1].forEach((q) => pm.add(PQ(0x3a3a40), 0.12, 0.5, 0.6, MX + x + q * 1.1, 0.25, MZ + z));
        solidY(MX + x - 1.4, MX + x + 1.4, MZ + z - 0.4, MZ + z + 0.4, -0.3, 1.0);
      };
      const pot = (x, z) => { pm.add(PQ(0x6b4a32), 0.8, 0.6, 0.8, MX + x, 0.3, MZ + z); pm.add(PQ(0x2f6a3a), 1.2, 1.2, 1.2, MX + x, 1.2, MZ + z); solidY(MX + x - 0.6, MX + x + 0.6, MZ + z - 0.6, MZ + z + 0.6, -0.3, 1.8); };
      [-166, -156, -146, -136, -126, -116, -106, -40].forEach((x, i) => { bench(x, i % 2 ? 10.4 : -10.4); bench(x - 3, i % 2 ? -10.4 : 10.4); pot(x + 4.5, i % 2 ? 10.6 : -10.6); });
      // cartel colgante de la plaza, de un arco (x = −72) a media altura
      { const hs = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), basic(0xffffff, { side: THREE.DoubleSide, fog: false, map: canvasTex(1024, 190, (g, w, h) => {
          g.fillStyle = '#0c2a1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffb0'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#e8fff0'; g.font = '900 92px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PLAZA CENTRAL', w / 2, h / 2 + 4); }) }));
        hs.rotation.y = Math.PI / 2; put(hs, -72.3, 16, 0); [-5, 5].forEach((q) => B(0.06, 11.0, 0.06, 0x2a2e33, -72.3, 22.6, q)); }
    }
