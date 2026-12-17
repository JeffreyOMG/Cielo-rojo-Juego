// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 30) ═══ contiene: SOTANO, sotanoRestar, sotanoTilePlane, nxSotano (v193 · PARQUEADERO SUBTERRÁNEO de autos: un sótano de 98 × 33 m bajo la Galería Suroeste, a −4,6 m, con 4 hileras de bahías, columnas, ~40 carros, luminarias y DOS escaleras que bajan desde la galería) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v193 · PARQUEADERO SUBTERRÁNEO (plano del cliente). Sótano 1 bajo la Galería Suroeste: x −203,2 … −105,2 · z −59 … −25,9 · piso a y = −4,6 · techo (losa) a −0,3.
    //  · Entradas: 2 escaleras (de 9,2 m, pendiente 0,5) en el pasillo central de la galería: ESCALERA OESTE (arriba en x −191,8, baja hacia el oeste) y ESCALERA ESTE (arriba en x −121, baja hacia el este); z −37 … −33,8.
    //  · Física (groundAt, 02_mall_recorrible.js): `sub:'ramp'` = la parte alta de la escalera (siempre vale en su rectángulo, y manda sobre el suelo y = 0), `sub:'deep'` = el piso del sótano y la parte baja de la escalera (solo valen si ya estás abajo, y < −1).
    //  · La parte alta de cada escalera (6,4 m, hasta −3,2) tiene pared a los dos lados (baranda de 1,1 m arriba) y un hueco en el piso y en la losa; la parte baja (2,8 m) queda bajo la losa con los costados abiertos.
    //  · Todas las colisiones del sótano llevan y0/y1 propios (−4,8 … −0,2): no frenan en la planta baja, y las de la planta baja no frenan abajo.
    // ============================================================
    const SOTANO = { x0: -203.2, x1: -105.2, z0: -59, z1: -25.9, FB: -4.6, zc: -35.4, ancho: 3.2,
      tubos: [ { n: 'OESTE', xt: -191.8, xb: -201, xs: -198.2 }, { n: 'ESTE', xt: -121, xb: -111.8, xs: -114.6 } ] };
    // rectángulos (x0,x1,z0,z1) de un área menos los huecos de las escaleras
    function sotanoRestar(x0, x1, z0, z1) {
      const zc = SOTANO.zc, hw = SOTANO.ancho / 2, hz0 = zc - hw, hz1 = zc + hw, hs = SOTANO.tubos.map((t) => [Math.min(t.xt, t.xs), Math.max(t.xt, t.xs)]).sort((a, b) => a[0] - b[0]), out = [];
      const zA = Math.max(z0, hz0), zB = Math.min(z1, hz1);
      if (z0 < hz0) out.push([x0, x1, z0, Math.min(z1, hz0)]);
      if (zB > zA) { let cur = x0; hs.forEach(([a, b]) => { if (b <= cur || a >= x1) return; if (a > cur) out.push([cur, a, zA, zB]); cur = Math.max(cur, b); }); if (cur < x1) out.push([cur, x1, zA, zB]); }
      if (z1 > hz1) out.push([x0, x1, Math.max(z0, hz1), z1]);
      return out.filter((r) => r[1] - r[0] > 0.01 && r[3] - r[2] > 0.01);
    }
    function sotanoTilePlane(x0, x1, z0, z1) { sotanoRestar(x0, x1, z0, z1).forEach(([a, b, c, d]) => mallTilePlane((a + b) / 2, 0.02, (c + d) / 2, b - a, d - c)); }
    function nxSotano(T) {
      const MX = T.MX, MZ = T.MZ, S = SOTANO, { x0, x1, z0, z1, FB, zc } = S, W = x1 - x0, D = z1 - z0, WALL = 0x8c8a86, DARK = 0x2a2e33, YB = 0xe6b422, HW = S.ancho / 2, H = 4.3;
      const hy = { y0: FB - 0.2, y1: -0.2 };
      // ---- paredes perimetrales (contención) ----
      const RP = { xa: -118.6, xb: -111.4, zTop: -97, zFlat: -64, zSlab: -75 }, rxc = (RP.xa + RP.xb) / 2, rW = RP.xb - RP.xa;   // v197 · RAMPA DE CARROS: boca en el muro sur, 7,2 m (2 carriles) · sube al sur hasta la avenida (y = 0 en z −97) · techada hasta z −75
      [[x0, z0, RP.xa, z0], [RP.xb, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach(([a, b, c, d]) => T.wall(a, b, c, d, H + 0.3, 0.4, WALL, { y0: FB }));
      // ---- losa del techo (con el hueco de cada escalera) y luminarias ----
      sotanoRestar(x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2).forEach(([a, b, c, d]) => T.box(b - a, 0.4, d - c, 0x9a968e, (a + b) / 2, -0.5, (c + d) / 2));
      { const lm = T.basic(0xfff1c8, { fog: false }); for (let x = x0 + 6; x < x1 - 3; x += 8) [-34.4, -50.4].forEach((z) => { if (S.tubos.some((t) => x > Math.min(t.xt, t.xs) - 2 && x < Math.max(t.xt, t.xs) + 2 && z === -34.4)) return; T.put(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.5), lm), x, -0.76, z); }); }
      // ---- piso pintado: asfalto, bahías (4 hileras), flechas de la vía ----
      const tx = canvasTex(2048, 704, (g, cw, ch) => {
        const sx = cw / W, sz = ch / D; g.fillStyle = '#5b5853'; g.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '255,255,255') + ',.045)'; g.fillRect(Math.random() * cw, Math.random() * ch, 2 + Math.random() * 5, 2); }
        g.strokeStyle = '#f2f2ea'; g.lineWidth = 3; g.font = '900 20px Arial'; g.fillStyle = '#f2f2ea'; g.textAlign = 'center';
        [[-31.6, -26.4, 'A'], [-42.4, -37.2, 'B'], [-47.6, -42.4, 'C'], [-58.4, -53.2, 'D']].forEach(([za, zb, L]) => {
          for (let k = 0; k <= 33; k++) { const px = (-199.2 + 2.8 * k - x0) * sx; g.beginPath(); g.moveTo(px, (za - z0) * sz); g.lineTo(px, (zb - z0) * sz); g.stroke(); }
          for (let k = 0; k < 33; k += 4) g.fillText(L + (k / 4 + 1), (-199.2 + 2.8 * k + 1.4 - x0) * sx, ((za + zb) / 2 - z0) * sz + 7);
        });
        g.fillStyle = '#e6b422'; [-34.4, -50.4].forEach((z) => { for (let x = -190; x < -112; x += 18) { const px = (x - x0) * sx, pz = (z - z0) * sz; g.beginPath(); g.moveTo(px - 24, pz - 8); g.lineTo(px + 24, pz - 8); g.lineTo(px + 24, pz - 18); g.lineTo(px + 54, pz); g.lineTo(px + 24, pz + 18); g.lineTo(px + 24, pz + 8); g.lineTo(px - 24, pz + 8); g.closePath(); g.fill(); } });
      });
      { const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), T.basic(0xffffff, { map: tx, fog: false })); T.put(fl, (x0 + x1) / 2, FB + 0.02, (z0 + z1) / 2); }
      T.box(W, 0.3, D, 0x4a4743, (x0 + x1) / 2, FB - 0.15, (z0 + z1) / 2);
      // ---- columnas con franja amarilla y negra ----
      for (let k = 2; k <= 32; k += 6) [-31.6, -42.4, -53.2].forEach((z) => { const x = -199.2 + 2.8 * k; T.box(0.8, H, 0.8, 0xb9b5ac, x, FB + H / 2, z, { solid: true, y0: FB, y1: -0.3 }); T.box(0.86, 0.5, 0.86, YB, x, FB + 0.45, z); T.box(0.86, 0.5, 0.86, DARK, x, FB + 0.95, z); });
      // ---- carros estacionados (cuerpo + cabina; cada uno es una colisión baja) ----
      const COLS = [0xb3262d, 0x1f4f9c, 0xd9d9d4, 0x2a2e33, 0x6b7077, 0x2f7a3e, 0xe0b020, 0x8a4a22];
      [[-29, 0], [-39.8, 1], [-45, 2], [-55.8, 3]].forEach(([z, r]) => { for (let k = 0; k < 33; k++) { if ((k * 7 + r * 13) % 10 > 2) continue; const x = -199.2 + 1.4 + 2.8 * k, c = COLS[(k + r * 3) % 8]; if (r === 3 && x > RP.xa - 1.2 && x < RP.xb + 1.2) continue;
        T.box(1.8, 0.8, 4.3, c, x, FB + 0.65, z); T.box(1.6, 0.6, 2.2, 0x23303a, x, FB + 1.35, z + (r % 2 ? 0.3 : -0.3)); T.solid(x - 0.95, x + 0.95, z - 2.15, z + 2.15, FB, FB + 1.8); } });
      // ---- escaleras: peldaños, parte alta con paredes/barandas y tapas, rótulos ----
      S.tubos.forEach((t) => {
        const N = 20, run = (t.xb - t.xt) / N, sgnu = t.xt < t.xb ? 1 : -1, hAt = (x) => -4.6 * Math.abs((x - t.xt) / (t.xb - t.xt));
        for (let i = 0; i < N; i++) { const xm = t.xt + run * (i + 0.5); T.box(Math.abs(run) + 0.02, 0.14, S.ancho - 0.2, 0xb8b2a6, xm, hAt(xm) - 0.07, zc); }
        const xa = Math.min(t.xt, t.xs), xz = Math.max(t.xt, t.xs), xm = (xa + xz) / 2;
        [-1, 1].forEach((q) => T.box(xz - xa, 5.7, 0.3, 0xcfc8b8, xm, -1.75, zc + q * (HW + 0.15), { solid: true, y0: FB - 0.2, y1: 1.3 }));
        T.box(0.3, 1.2, S.ancho + 0.6, 0xcfc8b8, t.xs, 0.6, zc, { solid: true, y0: -0.2, y1: 1.3 });                                  // tapa del extremo de abajo (arriba del suelo)
        T.box(xz - xa + 0.3, 0.1, 0.2, 0xb08a3c, xm, 1.15, zc - HW - 0.15); T.box(xz - xa + 0.3, 0.1, 0.2, 0xb08a3c, xm, 1.15, zc + HW + 0.15);   // pasamanos de latón
        const xTop = t.xt + (-sgnu) * 0.5, ryTop = t.xt > t.xb ? Math.PI / 2 : -Math.PI / 2;                                         // el rótulo de arriba mira hacia quien llega
        T.sign('PARQUEADERO ▾ SÓTANO 1', 3.4, 0.9, '#14161a', xTop, 3.6, zc, ryTop);
        const xW = t.xb < t.xt ? x0 + 0.27 : x1 - 0.27; if (Math.abs(xW - t.xb) < 4) T.sign('◂ ESCALERA OESTE · GALERÍA' .replace('OESTE', t.n), 3.6, 0.8, '#12304a', xW, -2.0, zc, t.xb < t.xt ? Math.PI / 2 : -Math.PI / 2);
        floors.push({ minX: MX + xa, maxX: MX + xz, minZ: MZ + zc - HW, maxZ: MZ + zc + HW, y: 0, sub: 'ramp', ramp: { axis: 'x', a: MX + t.xt, b: MX + t.xs, ya: 0, yb: -3.2 } });                // parte alta
        floors.push({ minX: MX + Math.min(t.xs, t.xb), maxX: MX + Math.max(t.xs, t.xb), minZ: MZ + zc - HW, maxZ: MZ + zc + HW, y: -4.6, sub: 'deep', ramp: { axis: 'x', a: MX + t.xs, b: MX + t.xb, ya: -3.2, yb: -4.6 } });   // parte baja
      });
      floors.push({ minX: MX + x0 + 0.2, maxX: MX + x1 - 0.2, minZ: MZ + z0 + 0.2, maxZ: MZ + z1 - 0.2, y: FB, sub: 'deep' });
      // ---- v197 · RAMPA DE CARROS a la avenida sur ----
      {
        const ZT = RP.zTop, ZF = RP.zFlat, L = ZF - ZT, rise = -FB, yR = (z) => (z >= ZF ? FB : FB * ((z - ZT) / (ZF - ZT)));
        const al = Math.atan2(rise, L), Ls = Math.hypot(L, rise), zm = (ZT + ZF) / 2;
        // piso de la rampa (textura de asfalto con línea central) inclinado
        const rtx = canvasTex(256, 1024, (g, cw, ch) => { g.fillStyle = '#4b4843'; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '255,255,255') + ',.05)'; g.fillRect(Math.random() * cw, Math.random() * ch, 2 + Math.random() * 4, 2); }
          g.fillStyle = '#e6b422'; for (let y = 0; y < ch; y += 90) g.fillRect(cw / 2 - 3, y, 6, 46); g.fillStyle = '#f2f2ea'; g.fillRect(6, 0, 5, ch); g.fillRect(cw - 11, 0, 5, ch);
          g.fillStyle = '#f2f2ea'; for (let y = 140; y < ch; y += 300) { g.beginPath(); g.moveTo(cw * 0.27, y + 34); g.lineTo(cw * 0.27 - 26, y + 34); g.lineTo(cw * 0.27, y); g.lineTo(cw * 0.27 + 26, y + 34); g.closePath(); g.fill(); } });
        { const geo = new THREE.PlaneGeometry(rW, Ls).rotateX(-Math.PI / 2).rotateX(al); T.put(new THREE.Mesh(geo, T.basic(0xffffff, { map: rtx, fog: false })), rxc, FB / 2 + 0.02, zm); }
        // base de concreto bajo la rampa (cierra el hueco visual desde abajo) y losa del techo hasta z −75
        T.box(rW + 0.8, 0.3, z0 - ZF + 0.4, 0x4a4743, rxc, FB - 0.15, (ZF + z0) / 2);
        T.box(rW + 0.8, 0.4, z0 - 0.2 - RP.zSlab, 0x9a968e, rxc, -0.5, (RP.zSlab + z0 - 0.2) / 2);
        // muros laterales (segmentos que siguen la pendiente, con un borde de 0,35 m sobre la calle) + colisión continua
        for (let z = ZT; z < z0 - 0.2; z += 2) { const z2 = Math.min(z + 2, z0 - 0.2), zc2 = (z + z2) / 2, top = zc2 > -62.4 ? -0.35 : 0.35, bot = Math.min(yR(z), yR(z2)) - 0.3;
          [RP.xa - 0.2, RP.xb + 0.2].forEach((x) => T.box(0.4, top - bot, z2 - z + 0.02, 0x8c8a86, x, (top + bot) / 2, zc2)); }
        T.solid(RP.xa - 0.4, RP.xa, ZT, z0, FB - 0.2, 0.35); T.solid(RP.xb, RP.xb + 0.4, ZT, z0, FB - 0.2, 0.35);
        // luminarias bajo la losa y portal en la calle
        { const lm2 = T.basic(0xfff1c8, { fog: false }); [-61, -66, -71].forEach((z) => T.put(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.5), lm2), rxc, -0.76, z)); }
        [RP.xa - 0.2, RP.xb + 0.2].forEach((x) => { T.box(0.4, 3.6, 0.4, DARK, x, 1.8, ZT - 0.4); T.box(0.5, 0.5, 0.5, YB, x, 0.25, ZT - 0.4); });
        T.box(rW + 0.8, 0.7, 0.4, DARK, rxc, 3.55, ZT - 0.4);
        T.sign('SALIDA VEHICULAR · AVENIDA SUR', 6.4, 0.55, '#12304a', rxc, 3.55, ZT - 0.65, Math.PI); T.sign('RAMPA ▾ SÓTANO 1 · ALTURA MÁXIMA 2,1 m', 6.4, 0.55, '#b3261e', rxc, 3.55, ZT - 0.15, 0);
        // pisos para la física: tramo alto (siempre vale, manda sobre y = 0), tramo bajo y descanso (solo valen si ya estás abajo)
        const zH = ZT + L * (3.2 / rise);
        floors.push({ minX: MX + RP.xa, maxX: MX + RP.xb, minZ: MZ + ZT, maxZ: MZ + zH, y: 0, sub: 'ramp', ramp: { axis: 'z', a: MZ + ZT, b: MZ + zH, ya: 0, yb: -3.2 } });
        floors.push({ minX: MX + RP.xa, maxX: MX + RP.xb, minZ: MZ + zH, maxZ: MZ + ZF, y: -4.6, sub: 'deep', ramp: { axis: 'z', a: MZ + zH, b: MZ + ZF, ya: -3.2, yb: -4.6 } });
        floors.push({ minX: MX + RP.xa, maxX: MX + RP.xb, minZ: MZ + ZF, maxZ: MZ + z0 + 0.4, y: FB, sub: 'deep' });
        S.rampa = { xa: RP.xa, xb: RP.xb, zTop: ZT, zFlat: ZF, zH };
      }
      // ---- rótulos del sótano y vigilante ----
      T.sign('SÓTANO 1 · PARQUEADERO', 10, 1.0, '#12304a', -154, -1.9, z1 - 0.27, Math.PI); T.sign('SÓTANO 1 · PARQUEADERO', 10, 1.0, '#12304a', -154, -1.9, z0 + 0.27, 0);
      T.sign('PISO SÓTANO 1 · ALTURA MÁXIMA 2,1 m', 6, 0.6, '#b3261e', -128, -2.7, z0 + 0.27, 0);
      T.npc({ name: 'Vigilante del sótano', label: 'VIGILANTE', yaw: Math.PI, lines: [['Aquí abajo guardamos los carros de los que trabajan en el mall.', 'La rampa de los carros sale a la avenida sur, al fondo a la derecha. Pero desde que la cortaron, nadie la usa: afuera no hay a dónde ir.']] }, -176, -34.4);
      (GALERIAS.data.sotano = { x0, x1, z0, z1, FB, zc, ancho: S.ancho, tubos: S.tubos.map((t) => Object.assign({}, t)), rampa: S.rampa });
      T.count('sotano');
    }
