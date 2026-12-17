// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 0) ═══ contiene: mallBaldosaTex/mallTilePlane (v160: porcelanato de 0,75 m con tono por baldosa, vetas, bisel, junta gris e insertos terracota con punto de latón), mallSenderos (v160: adoquín con bisel, filete de latón por dentro y del color del ala por fuera), mallEscalera (v160: escalones de verdad, zócalos de acero, divisorias, baranda de vidrio con montantes y pasamanos; la usan las 6 escaleras de los 2 núcleos y las 2 rampas al nivel 4) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v160 · PISO Y ESCALERAS DEL MALL (cap. 2).
    //  Solo cambia lo que se VE: las colisiones, las rampas (`floors`) y los costados de vidrio (`solidY`) siguen siendo los de mallPhysics / mallNivel4,
    //  así que se camina igual que antes. Estas funciones se llaman desde showMall (01_), mallBogota (03_) y mallNivel4 (06_).
    //  Usan su propio generador de azar (mallLcg) para NO mover la semilla `rnd()` del mundo (lo que se arma después sigue igual).
    // ============================================================
    // v164 · cada tramo de escalera va al LADO del anterior (zigzag real), ya no uno encima del otro: los tramos pares (0 y 2) por el lado −Z y el impar (1) por el lado +Z.
    //        El descanso de arriba de un tramo es el de salida del siguiente, así que se cruza de lado a lado por el descanso. Lo usan mallEscalera (01_), mallPhysics (02_) y las barandas.
    const MALL_ESC_Z = 3.4;
    function mallEscZ(k) { return k % 2 === 0 ? -MALL_ESC_Z : MALL_ESC_Z; }
    function mallLcg(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

    // ---- porcelanato: 8 × 8 baldosas de 0,75 m por dibujo (6 m); tono distinto por baldosa, vetas, bisel, junta gris, y en cada unión de 2 × 2 baldosas un inserto terracota con un punto de latón ----
    let mallBaldosaCache = null;
    function mallBaldosaTex() {
      if (mallBaldosaCache) return mallBaldosaCache;
      const R = mallLcg(160), N = 8, S = 1024, T = S / N;
      mallBaldosaCache = canvasTex(S, S, (g, w, h) => {
        g.fillStyle = '#8d8e92'; g.fillRect(0, 0, w, h);                                             // junta gris
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const x = i * T, y = j * T, k = (R() * 22) | 0, wm = (R() * 8) | 0;                      // tono propio: un poco más oscuro que la v159 para que no se queme con la luz
          const r = 205 - k, gg = 192 - k - (wm >> 1), b = 166 - k - wm;
          g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(x + 3, y + 3, T - 6, T - 6);
          for (let q = 0, nv = 3 + ((R() * 3) | 0); q < nv; q++) {                                           // vetas finas, más claras o más oscuras
            g.strokeStyle = R() < 0.5 ? 'rgba(120,98,70,.20)' : 'rgba(255,248,232,.26)'; g.lineWidth = 1 + R() * 1.6;
            g.beginPath(); let px = x + 6 + R() * (T - 12), py = y + 4; g.moveTo(px, py);
            for (let s = 1; s <= 4; s++) { px += (R() - 0.5) * 34; px = Math.max(x + 5, Math.min(x + T - 5, px)); py = y + 4 + s * (T - 8) / 4; g.lineTo(px, py); }
            g.stroke();
          }
          g.fillStyle = 'rgba(255,250,236,.55)'; g.fillRect(x + 3, y + 3, T - 6, 3); g.fillRect(x + 3, y + 3, 3, T - 6);       // bisel: luz arriba e izquierda
          g.fillStyle = 'rgba(70,56,40,.38)'; g.fillRect(x + 3, y + T - 6, T - 6, 3); g.fillRect(x + T - 6, y + 3, 3, T - 6);     // sombra abajo y derecha
        }
        for (let a = 0; a <= S; a += 2 * T) for (let c = 0; c <= S; c += 2 * T) {                   // insertos en las uniones (también en el borde: al repetirse cierran el rombo)
          g.save(); g.translate(a, c); g.rotate(Math.PI / 4);
          g.fillStyle = '#5a2e22'; g.fillRect(-15, -15, 30, 30); g.fillStyle = '#a8553a'; g.fillRect(-12, -12, 24, 24); g.fillStyle = 'rgba(255,200,160,.22)'; g.fillRect(-12, -12, 24, 4);
          g.restore();
          g.fillStyle = '#6b5420'; g.beginPath(); g.arc(a, c, 5.2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d3ad55'; g.beginPath(); g.arc(a, c, 3.8, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,244,190,.8)'; g.beginPath(); g.arc(a - 1.2, c - 1.2, 1.3, 0, Math.PI * 2); g.fill();
        }
        const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,248,230,.10)'); sh.addColorStop(0.5, 'rgba(255,248,230,0)'); sh.addColorStop(1, 'rgba(255,248,230,.07)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
      });
      mallBaldosaCache.wrapS = mallBaldosaCache.wrapT = THREE.RepeatWrapping; mallBaldosaCache.repeat.set(1, 1);
      mallBaldosaCache.anisotropy = 16;   // v164: con 4 los puntos de latón y los rombos terracota se estiraban en rayas doradas vistos desde arriba / en ángulo rasante
      return mallBaldosaCache;
    }
    // plano de baldosa: las UV salen de la posición (en metros del mall, 6 m por dibujo), así todos los pisos comparten la misma textura y la misma cuadrícula
    function mallTilePlane(cx, y, cz, w, d) {
      const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv;
      if (pos && uv && uv.setXY) for (let i = 0; i < pos.count; i++) uv.setXY(i, (cx + pos.getX(i)) / 6, -(cz + pos.getZ(i)) / 6);
      const m = flat(geo, mallBaldosaTex(), 0xffffff, MALL.x + cx, y, MALL.z + cz, { rep: [1, 1] });
      return m;
    }

    // ---- senderos de adoquín con bisel (dos largos + un rombo en el centro de cada ala): filete de latón por dentro y filete del color del ala por fuera ----
    function mallSenderos(c) {
      const { MX, MZ, L2, XC, WING, put } = c, ZP = [-7.6, 7.6], HW = 0.75, R = mallLcg(161);
      const stone = canvasTex(256, 256, (g, w, h) => {
        const N = 8, T = w / N; g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const q = 62 + ((R() * 30) | 0), x = i * T, y = j * T;
          g.fillStyle = 'rgb(' + q + ',' + (q + 2) + ',' + (q + 9) + ')'; g.fillRect(x + 2, y + 2, T - 4, T - 4);
          g.fillStyle = 'rgba(205,210,222,.34)'; g.fillRect(x + 2, y + 2, T - 4, 3); g.fillRect(x + 2, y + 2, 3, T - 4);     // bisel
          g.fillStyle = 'rgba(8,8,12,.40)'; g.fillRect(x + 2, y + T - 5, T - 4, 3); g.fillRect(x + T - 5, y + 2, 3, T - 4);
        }
      });
      stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(1, 1);
      const lay = (w, d, cx, cz, y, tex, col, rot) => {               // plano horizontal con UV en metros (1,5 m por dibujo de adoquín)
        const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv;
        if (tex && pos && uv && uv.setXY) for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 1.5, -pos.getZ(i) / 1.5);
        const m = flat(geo, tex, col === undefined ? 0xffffff : col, MX + cx, y, MZ + cz, { rep: [1, 1] }); if (rot) m.rotation.y = rot; return m;
      };
      ZP.forEach((z) => {
        lay(L2 - 2, HW * 2, XC, z, 0.028, stone);
        [-1, 1].forEach((q) => lay(L2 - 2, 0.06, XC, z + q * (HW - 0.11), 0.032, null, 0xc9a24a));                                  // filete de latón (por dentro)
        WING.forEach((w) => { const a = Math.max(w.x0, XC - (L2 - 2) / 2), b = Math.min(w.x1, XC + (L2 - 2) / 2); if (b <= a) return;
          [-1, 1].forEach((q) => lay(b - a, 0.07, (a + b) / 2, z + q * (HW + 0.045), 0.026, null, w.col)); });                      // filete del color del ala (por fuera)
      });
      [[30, 0, 0], [-68, 15.2, 1], [-151, 0, 2]].forEach(([x, z, wi]) => {                                                         // rombos: anillo del ala, latón, adoquín, latón, adoquín
        const col = WING[wi].col;
        [[3.78, 0.025, null, col], [3.62, 0.027, null, 0xc9a24a], [3.4, 0.03, stone, 0xffffff], [3.0, 0.032, null, 0xc9a24a], [2.84, 0.034, stone, 0xffffff]].forEach(([s, y, tex, cc]) => lay(s, s, x, z, y, tex, cc, Math.PI / 4));
      });
    }

    // ---- escalera eléctrica con escalones de verdad (v160) ----
    //  o = { x0, y0, x1, y1 (la rampa, en x/y del mall; x1 < x0 si baja hacia −X), zc (centro en z), halfW (mitad del ancho hasta el vidrio), lanes, ctx: { MX, MZ, pm, PQ, glass } }
    //  Fix del bug del video: el viejo código giraba un grupo con atan2(dy, dx); cuando la escalera sube hacia −X el ángulo pasaba de 90° y el grupo quedaba boca abajo
    //  (baranda y estrías debajo de la losa). Acá el ángulo es atan(dy / dx), siempre entre −90° y 90°: la cara de arriba queda arriba en las dos direcciones.
    let mallStepMats = null;
    function mallEscalera(o) {
      const { MX, MZ, pm, PQ, glass } = o.ctx, sx = Math.sign(o.x1 - o.x0) || 1, runX = Math.abs(o.x1 - o.x0), rise = o.y1 - o.y0;
      const ang = Math.atan(rise / (o.x1 - o.x0)), ca = Math.cos(ang), sa = Math.sin(ang), L = Math.hypot(o.x1 - o.x0, rise);
      const yAt = (x) => o.y0 + rise * (x - o.x0) / (o.x1 - o.x0);
      if (!mallStepMats) {
        const tt = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#5b5c63'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.fillStyle = '#202125'; g.fillRect(0, i * 9 + 1, w, 4); g.fillStyle = 'rgba(210,214,224,.28)'; g.fillRect(0, i * 9 + 5, w, 1.5); } });   // huella estriada (surcos en el sentido de la marcha)
        tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
        mallStepMats = { tread: Toon.mat(0xffffff, tt), riser: PQ(0x1d1f24), edge: PQ(0xf2c230), steel: PQ(0x9ba1a9), black: PQ(0x15161a), post: PQ(0xc3c8d0) };
      }
      const M = mallStepMats, nSteps = Math.max(2, Math.round(rise / 0.2)), dx = runX / nSteps;
      const inner = 2 * (o.halfW - 0.18), DIV = 0.28, nl = o.lanes || 1, laneW = (inner - (nl - 1) * DIV) / nl;
      const laneZ = (i) => -inner / 2 + laneW / 2 + i * (laneW + DIV);
      // 1 · escalones: cuerpo oscuro (la contrahuella), huella estriada encima y borde amarillo al frente de cada peldaño; todo fusionado por material
      //     v163: con o.moving (y THREE.InstancedMesh) cada carril es una escalera ELÉCTRICA: los escalones se mueven (un InstancedMesh por pieza) y llevan a quien se para encima.
      //     o.dirs[l] = +1 sube (va de x0 a x1) · −1 baja (va de x1 a x0). Los escalones se hunden bajo el descanso en las puntas (placa del peine) y reaparecen del otro lado.
      const movingOK = !!(o.moving && THREE.InstancedMesh && THREE.Matrix4);
      if (movingOK) mallEscMover(o, { M, MX, MZ, sx, runX, rise, dx, nSteps, nl, laneW, laneZ, yAt, scene });
      else for (let i = 0; i < nSteps; i++) {
        const xm = o.x0 + sx * (i + 0.5) * dx, top = yAt(xm), xf = o.x0 + sx * i * dx;
        for (let l = 0; l < nl; l++) {
          const z = o.zc + laneZ(l);
          pm.add(M.riser, dx, 0.38, laneW, MX + xm, top - 0.04 - 0.19, MZ + z);
          pm.add(M.tread, dx - 0.01, 0.04, laneW, MX + xm, top - 0.02, MZ + z);
          pm.add(M.edge, 0.06, 0.05, laneW, MX + xf + sx * 0.035, top - 0.021, MZ + z);
        }
      }
      // 2 · piezas largas inclinadas (sobre la rampa; u = distancia hacia "arriba" de la rampa, w = ancho)
      const slab = (w, h, d, color, u, z, t, mesh) => {
        const m = mesh || Toon.box(w, h, d, color, t === undefined ? 0.012 : t);
        m.position.set(MX + (o.x0 + o.x1) / 2 - u * sa, (o.y0 + o.y1) / 2 + u * ca, MZ + o.zc + z); m.rotation.z = ang; scene.add(m); return m;
      };
      slab(L + 0.3, 0.32, 2 * o.halfW + 0.04, 0x5d6068, -0.46, 0, 0.01);                                      // losa inferior (por debajo se ve la panza)
      for (let l = 1; l < nl; l++) { const z = (laneZ(l - 1) + laneZ(l)) / 2; slab(L, 0.5, DIV - 0.02, 0x9ba1a9, 0.0, z); slab(L, 0.03, 0.1, 0x15161a, 0.255, z, 0.0); }   // divisorias de acero con tira negra
      [-1, 1].forEach((q) => {
        slab(L, 0.5, 0.18, 0x9ba1a9, 0.0, q * (o.halfW - 0.09));                                                // zócalo de acero a cada lado
        const gp = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, 0.04), glass); slab(0, 0, 0, 0, 0.75, q * (o.halfW - 0.1), 0, gp);   // baranda de vidrio
        slab(L, 0.08, 0.12, 0x15161a, 1.29, q * (o.halfW - 0.1), 0.012);                                         // pasamanos negro
        const np = Math.max(2, Math.round(runX / 2.0));                                                       // montantes cada ~2 m (verticales, fusionados)
        for (let p = 0; p <= np; p++) { const xp = o.x0 + sx * runX * p / np; pm.add(M.post, 0.07, 1.14, 0.07, MX + xp, yAt(xp) + 0.25 + 0.57, MZ + o.zc + q * (o.halfW - 0.1)); }
      });
      // 3 · v163: letrero pintado en el piso, justo antes de la entrada de cada carril (verde SUBE · rojo BAJA), con la flecha hacia donde va la escalera
      if (movingOK && o.ctx.signTex && o.ctx.basic) for (let l = 0; l < nl; l++) {
        const d = (o.dirs || [-1, 1])[l], xe = d > 0 ? o.x0 : o.x1, out = d > 0 ? -sx : sx, tx = d > 0 ? sx : -sx;   // xe = donde se sube a ese carril · out = hacia afuera de la rampa · tx = sentido de la marcha
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), o.ctx.basic(0xffffff, { map: o.ctx.signTex(d > 0 ? 'SUBE ↑' : 'BAJA ↓', false, d > 0 ? '#1f7a3a' : '#a42a2a'), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        pl.rotation.x = -Math.PI / 2; pl.rotation.z = -tx * Math.PI / 2;
        pl.position.set(MX + xe + out * 1.3, yAt(xe) + 0.05, MZ + o.zc + laneZ(l)); scene.add(pl);
      }
    }
    // ---- v163 · escalones móviles + transporte del jugador ----
    const mallEscLanes = [];                                    // carriles eléctricos: { xlo, xhi, zlo, zhi, vx (m/s hacia +X), y(x) } en coordenadas del mundo
    const MALL_ESC_SPEED = 0.9;                                 // m/s en horizontal (≈ 0,5 m/s por la pendiente: velocidad real de una escalera de centro comercial, un poco más viva)
    let mallEscHooked = false;
    function mallEscMover(o, k) {
      const { M, MX, MZ, sx, runX, rise, dx, nSteps, nl, laneW, laneZ, yAt, scene } = k, dirs = o.dirs || [-1, 1], mt = new THREE.Matrix4();
      const gR = new THREE.BoxGeometry(dx, 0.38, laneW), gT = new THREE.BoxGeometry(dx - 0.01, 0.04, laneW), gE = new THREE.BoxGeometry(0.06, 0.05, laneW);
      for (let l = 0; l < nl; l++) {
        const dir = dirs[l] || 1, z = MZ + o.zc + laneZ(l);
        const mk = (g, m) => { const im = new THREE.InstancedMesh(g, m, nSteps); im.frustumCulled = false; scene.add(im); return im; };
        const lane = { dir, imR: mk(gR, M.riser), imT: mk(gT, M.tread), imE: mk(gE, M.edge), cx: MX + (o.x0 + o.x1) / 2, z, xlo: MX + Math.min(o.x0, o.x1), xhi: MX + Math.max(o.x0, o.x1), zlo: z - laneW / 2, zhi: z + laneW / 2, vx: sx * dir * MALL_ESC_SPEED, ya: o.y0, yb: o.y1, xa: MX + o.x0, xb: MX + o.x1, t0: -1 };
        lane.pos = (t) => {                                   // acomoda todos los escalones en el instante t (las 3 piezas por escalón)
          const off = MALL_ESC_SPEED * t * dir;
          for (let i = 0; i < nSteps; i++) {
            const c = ((((i + 0.5) * dx + off) % runX) + runX) % runX, xm = o.x0 + sx * c, top = yAt(xm), ed = Math.min(c, runX - c), hide = ed < dx * 0.5 ? (1 - ed / (dx * 0.5)) * 0.62 : 0;
            mt.makeTranslation(MX + xm, top - 0.04 - 0.19 - hide, z); lane.imR.setMatrixAt(i, mt);
            mt.makeTranslation(MX + xm, top - 0.02 - hide, z); lane.imT.setMatrixAt(i, mt);
            mt.makeTranslation(MX + xm - sx * (dx / 2 - 0.035), top - 0.021 - hide, z); lane.imE.setMatrixAt(i, mt);   // borde amarillo al frente (lado x0) de cada escalón
          }
          lane.imR.instanceMatrix.needsUpdate = lane.imT.instanceMatrix.needsUpdate = lane.imE.instanceMatrix.needsUpdate = true;
        };
        lane.pos(0); mallEscLanes.push(lane);
      }
      if (!mallEscHooked && typeof animated !== 'undefined') {   // un solo gancho para todas: mueve los escalones cercanos y lleva al jugador que está parado en un carril
        mallEscHooked = true;
        let ride = null;                                        // carril en el que va Fede (hasta que se baje: así no lo agarran los tramos apilados del empalme)
        animated.push((dt, t) => {
          const w = (typeof API !== 'undefined') ? API.watch : null;
          for (let i = 0; i < mallEscLanes.length; i++) {
            const L = mallEscLanes[i];
            if (w && Math.abs(w.x - L.cx) < 40 && Math.abs(w.z - L.z) < 40 && Math.abs((w.y || 0) - (L.ya + L.yb) / 2) < 12) L.pos(t);   // lejos no se anima (ahorra CPU)
          }
          if (!w) return;
          const inL = (L) => w.x >= L.xlo && w.x <= L.xhi && w.z >= L.zlo && w.z <= L.zhi, hAt = (L) => L.ya + (L.yb - L.ya) * (w.x - L.xa) / (L.xb - L.xa), py = w.y || 0;
          if (ride && (!inL(ride) || Math.abs(py - hAt(ride)) > 0.5)) ride = null;
          if (!ride) { const gy = (typeof groundAt === 'function') ? groundAt(w.x, w.z, py) : py;   // sube al carril cuyo escalón es el piso que tiene bajo los pies
            if (Math.abs(py - gy) < 0.2) for (let i = 0; i < mallEscLanes.length; i++) { const L = mallEscLanes[i]; if (inL(L) && Math.abs(hAt(L) - gy) < 0.06) { ride = L; break; } } }
          if (ride) w.x += ride.vx * dt;                           // parado sobre el carril: la escalera lo lleva (si camina, se suma)
        });
      }
    }
