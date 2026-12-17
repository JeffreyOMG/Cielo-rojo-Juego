// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 12) ═══ contiene: nxRotonda (v172 · PARTE 1 del anexo: plazoleta central circular con domo de vidrio, anillo de columnas, muro exterior con 5 bocas, fuente, arañas, bancas, materas, directorios y las 4 alas en su primer tramo), nxAla (corredor diagonal con letrero; v173 sin valla) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function nxRotonda(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, R = A.R, RC = A.RC, H = A.H, YT = A.YT, RISE = A.RISE, HW = A.W / 2;
      const bocas = A.bocas(), half = Math.asin(HW / R) * 180 / Math.PI, halfC = Math.asin(HW / RC) * 180 / Math.PI;
      const faceC = (a) => Math.atan2(-Math.cos(A.rad(a)), -Math.sin(A.rad(a)));       // giro para mirar hacia el centro desde el ángulo a
      const rep = (tex, rx, ry) => { const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
      // ---- materiales: yeso con zócalo y moldura (muros), nervaduras de vidrio (domo) ----
      const plasterTex = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) { const q = (rnd() * 24) | 0; g.fillStyle = 'rgba(' + (226 - q) + ',' + (214 - q) + ',' + (190 - q) + ',.25)'; g.fillRect(rnd() * w, rnd() * h, 7, 5); }
        g.fillStyle = '#cdbd9f'; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = '#b08a3c'; g.fillRect(0, h * 0.855, w, 4);      // zócalo + filete de latón
        g.fillStyle = '#d8cbb0'; g.fillRect(0, 0, w, h * 0.06); g.fillStyle = '#b08a3c'; g.fillRect(0, h * 0.06, w, 3);           // cornisa
        g.fillStyle = 'rgba(40,26,14,.10)'; g.fillRect(126, h * 0.07, 3, h * 0.78);
      });
      const wallMat = mat(0xffffff, rep(plasterTex, 1, 1)); wallMat.side = THREE.DoubleSide;
      const domeTex = canvasTex(1024, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(150,205,235,.16)'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(230,240,248,.85)'; g.lineWidth = 5; for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(i * w / 24, 0); g.lineTo(i * w / 24, h); g.stroke(); }
        g.lineWidth = 4; for (let j = 1; j <= 5; j++) { g.beginPath(); g.moveTo(0, j * h / 6); g.lineTo(w, j * h / 6); g.stroke(); }
      });
      const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
      // ---- suelo: círculo con rosetón (estrella de 12 puntas, anillos de latón y un rayo del color de cada boca) ----
      { const RF = R + 1, floorTex = canvasTex(1024, 1024, (g, w, h) => {
          const C = w / 2, sc = C / RF; g.fillStyle = '#eadfc8'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#d9cdb0'; g.beginPath(); g.arc(C, C, RC * sc, 0, 7); g.fill(); g.fillStyle = '#eadfc8'; g.beginPath(); g.arc(C, C, 15 * sc, 0, 7); g.fill();   // corona + centro
          bocas.forEach((a) => { const col = a === 0 ? '#e0b020' : A.alas.filter((q) => q.ang === a)[0].css; g.strokeStyle = col; g.lineWidth = 7 * sc; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(C + Math.cos(A.rad(a)) * 6 * sc, C + Math.sin(A.rad(a)) * 6 * sc); g.lineTo(C + Math.cos(A.rad(a)) * RF * sc, C + Math.sin(A.rad(a)) * RF * sc); g.stroke(); g.globalAlpha = 1; });
          g.fillStyle = '#b08a3c'; g.beginPath(); for (let k = 0; k < 24; k++) { const rr = (k % 2 ? 5 : 10.5) * sc, an = k * Math.PI / 12; g[k ? 'lineTo' : 'moveTo'](C + Math.cos(an) * rr, C + Math.sin(an) * rr); } g.fill();   // estrella central
          g.strokeStyle = '#b08a3c'; [6.5, 11.5, 15, RC, R].forEach((r, i) => { g.lineWidth = (i === 3 ? 6 : 3) * sc * 0.6; g.beginPath(); g.arc(C, C, r * sc, 0, 7); g.stroke(); });
          g.strokeStyle = 'rgba(120,100,70,.30)'; g.lineWidth = 2; for (let k = 0; k < 36; k++) { const an = k * Math.PI / 18; g.beginPath(); g.moveTo(C + Math.cos(an) * 15 * sc, C + Math.sin(an) * 15 * sc); g.lineTo(C + Math.cos(an) * RC * sc, C + Math.sin(an) * RC * sc); g.stroke(); }
        });
        flat(new THREE.CircleGeometry(RF, 72).rotateX(-Math.PI / 2), floorTex, 0xffffff, T.MX + cx, 0.03, T.MZ + cz); }
      // ---- muro exterior de la rotonda: 5 arcos entre las bocas (entrada + 4 alas) y un dintel sobre cada boca ----
      const bs = bocas.map((a) => a).sort((p, q) => p - q);
      bs.forEach((a, i) => { const next = i + 1 < bs.length ? bs[i + 1] : bs[0] + 360, a0 = a + half, a1 = next - half;
        const mt = mat(0xffffff, rep(plasterTex, Math.max(1, Math.round(A.rad(a1 - a0) * R / 6)), 1)); mt.side = THREE.DoubleSide;
        nxArcoMuro(T, cx, cz, R, a0, a1, H, 1.0, mt);
        nxArcoMuro(T, cx, cz, R, a - half, a + half, H - 7.6, 1.0, wallMat, { y0: 7.6, solid: false }); });
      // ---- cielorraso del anillo (entre las columnas y el muro) + tambor y domo de vidrio ----
      { const rg = new THREE.Mesh(new THREE.RingGeometry(RC - 0.4, R + 1.2, 72).rotateX(Math.PI / 2), mat(0xf2efe6)); rg.material.side = THREE.DoubleSide; T.put(rg, cx, YT, cz);
        const Rs = (RC * RC + RISE * RISE) / (2 * RISE), tm = Math.asin(RC / Rs), dome = new THREE.Mesh(new THREE.SphereGeometry(Rs, 56, 18, 0, Math.PI * 2, 0, tm), domeMat);
        T.put(dome, cx, YT + RISE - Rs, cz);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(RC + 0.1, RC + 0.1, 1.2, 48, 1, true), domeMat); T.put(drum, cx, YT + 0.6, cz);
        const cap = Toon.make(new THREE.CylinderGeometry(1.6, 2.0, 0.9, 16), 0x3a3f48, 0); T.put(cap, cx, YT + RISE + 0.1, cz); }
      // ---- anillo de columnas (cada 12°; se omiten las que taparían una boca) ----
      for (let k = 0; k < 30; k++) { const a = k * 12; if (bocas.some((b) => { const d = Math.abs(((a - b + 540) % 360) - 180); return d < halfC + 1.5; })) continue;
        const p = A.P(a, RC); const sh = Toon.make(new THREE.CylinderGeometry(0.55, 0.62, YT - 0.7, 10), 0xe6dcc6, 0); T.put(sh, p[0], (YT - 0.7) / 2 + 0.35, p[1]);
        const bs2 = Toon.make(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 10), 0xb08a3c, 0); T.put(bs2, p[0], 0.18, p[1]); const cp = Toon.make(new THREE.CylinderGeometry(0.9, 0.7, 0.5, 10), 0xb08a3c, 0); T.put(cp, p[0], YT - 0.25, p[1]);
        T.solid(p[0] - 0.62, p[0] + 0.62, p[1] - 0.62, p[1] + 0.62); T.count('columnas'); }
      // ---- fuente central + araña de luz bajo el domo ----
      { const basin = Toon.make(new THREE.CylinderGeometry(4.3, 4.5, 0.7, 28), 0x9a9486, 0); T.put(basin, cx, 0.35, cz);
        const water = new THREE.Mesh(new THREE.CircleGeometry(3.9, 28).rotateX(-Math.PI / 2), T.basic(0x4aa8d8, { transparent: true, opacity: 0.85 })); T.put(water, cx, 0.74, cz);
        const ped = Toon.make(new THREE.CylinderGeometry(0.7, 1.0, 2.2, 12), 0xcfc6b0, 0); T.put(ped, cx, 1.8, cz); const bowl = Toon.make(new THREE.CylinderGeometry(1.9, 0.9, 0.6, 16), 0xcfc6b0, 0); T.put(bowl, cx, 3.0, cz);
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 2.6, 8), T.basic(0xbfe6f2, { transparent: true, opacity: 0.55 })); T.put(jet, cx, 4.5, cz);
        T.solid(cx - 4.5, cx + 4.5, cz - 4.5, cz + 4.5, 0, 1.0);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 6, 40).rotateX(Math.PI / 2), T.basic(0xfff0c0, { fog: false })); T.put(ring, cx, YT + RISE - 5.2, cz);
        for (let k = 0; k < 12; k++) { const p = [cx + Math.cos(k * Math.PI / 6) * 3.6, cz + Math.sin(k * Math.PI / 6) * 3.6]; const bl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), T.basic(0xffe9a8, { fog: false })); T.put(bl, p[0], YT + RISE - 5.5, p[1]); }
        [0, 120, 240].forEach((a) => { const p = [cx + Math.cos(A.rad(a)) * 3.6, cz + Math.sin(A.rad(a)) * 3.6], rod = Toon.make(new THREE.CylinderGeometry(0.04, 0.04, 5.0, 4), 0x3a3f48, 0); T.put(rod, p[0], YT + RISE - 2.6, p[1]); });
        T.light(cx, YT - 3, cz, 0xffe3b8, 1.5, 75); T.light(cx, 2.4, cz, 0x9fd8ff, 0.8, 22); T.count('fuente'); }
      // ---- mobiliario de la plazoleta: bancas mirando a la fuente, materas con árbol, directorios ----
      [22.5, 90, 112.5, 157.5, 202.5, 247.5, 270, 337.5].forEach((a) => { const p = A.P(a, 13); nxMueble(T, 'banca', p[0], p[1], faceC(a)); });
      [22.5, 90, 180, 270, 337.5].forEach((a) => { const p = A.P(a, 19); nxMueble(T, 'matera', p[0], p[1], 0, { r: 1.1, h: 4.4 }); });
      [22.5, 90, 180, 270].forEach((a) => { const p = A.P(a, 22.2); nxMueble(T, 'directorio', p[0], p[1], faceC(a)); });
      [67, 157, 247, 292].forEach((a) => { const p = A.P(a, 22.4); nxMueble(T, 'basurero', p[0], p[1]); });
      // ---- las 4 alas (primer tramo) con su letrero sobre la boca ----
      A.alas.forEach((al) => nxAla(T, al));
      // letrero de la entrada (arriba de la boca a 0°)
      { const p = A.P(0, R - 0.3); T.sign('SALIDA ▸ PLAZA GRANDE Y ATRIO', 11, 1.3, '#12304a', p[0], 10.6, p[1], faceC(0)); }
      T.count('rotonda');
    }

    // Una ala en su primer tramo: corredor de A.W de ancho y A.STUB de largo en diagonal, piso del color del ala, techo con luminarias, letrero sobre la boca (v173: sin valla; la parte 2 la continúa hasta el corredor perimetral en 15_anexo_alas.js).
    function nxAla(T, al) {
      const A = ANEXO, a = al.ang, d = [Math.cos(A.rad(a)), Math.sin(A.rad(a))], n = [-d[1], d[0]], HW = A.W / 2, r0 = A.R - 0.6, r1 = A.R + A.STUB, HT = 7.2;
      const pt = (r, u) => [A.cx + d[0] * r + n[0] * u, A.cz + d[1] * r + n[1] * u];
      const L0 = pt(r0, HW), L1 = pt(r1, HW), R0 = pt(r0, -HW), R1 = pt(r1, -HW), M = pt((r0 + r1) / 2, 0), len = r1 - r0;
      T.wall(L0[0], L0[1], L1[0], L1[1], HT, 0.5, 0xd9cdb8); T.wall(R0[0], R0[1], R1[0], R1[1], HT, 0.5, 0xd9cdb8);
      T.box(len, 0.04, A.W, al.col, M[0], 0.04, M[1], { ry: -A.rad(a) });                                // piso del color del ala
      T.box(len, 0.3, A.W + 1, 0xf2efe6, M[0], HT + 0.15, M[1], { ry: -A.rad(a) });                      // techo
      for (let k = 0; k < 3; k++) { const q = pt(r0 + 3 + k * 6, 0), lm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, A.W - 3), T.basic(0xfff1c8, { fog: false })); lm.rotation.y = -A.rad(a); T.put(lm, q[0], HT - 0.05, q[1]); }
      T.light(M[0], HT - 1.2, M[1], 0xffe8c8, 0.8, 24);
      const ry = Math.atan2(-d[0], -d[1]);                                                                // giro de los letreros (miran hacia el centro); la valla de obra de la parte 1 ya no está: el tramo sigue en 15_anexo_alas.js
      { const q = pt(A.R - 0.5, 0); T.sign(al.nombre, 8.2, 1.3, al.css, q[0], 10.4, q[1], ry); }          // sobre la boca, mirando hacia el centro
      T.count('alas');
    }
