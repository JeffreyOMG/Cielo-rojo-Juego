// ═══ CAP 2 · MUNDO · mobiliario · 02/07 ═══ contiene: pórtico LED, semáforos, cebra, banderines de local, paradas de bus, afiches en postes, conos, contenedores y tambores con fuego ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Más ciudad y más carteles (v142): todo barato (cajas, planos, sin luces nuevas)
    //  Usa: box, cyl, canvasTex, roundRect, animated, faces (de 03_edificios), SHOP_H, ROAD_W
    // ============================================================
    const basic = (color) => new THREE.MeshBasicMaterial({ color });
    const plane = (w, h, tex, x, y, z, ry, o = {}) => {   // cartel plano (normal hacia +X con ry = π/2)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: o.tint || 0xdcdcdc, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.alpha, opacity: o.alpha || 1 }));
      m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
    };

    // ---- pórtico sobre la avenida: panel LED ámbar que titila ----
    {
      const gx = LAY.xAveEnd + 92, zA = LAY.z0 - 11.8, zB = LAY.z0 + 11.8;
      [zA, zB].forEach((z) => cyl(0.16, 0.2, 7.2, 0x2a2a30, gx, 3.6, z, 8));
      box(0.35, 0.4, zB - zA, 0x2a2a30, gx, 7.1, LAY.z0);
      const led = canvasTex(1024, 160, (g, w, h) => {
        g.fillStyle = '#0a0705'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2a12'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = '#ffb21e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 64px Arial Black, Arial, sans-serif';
        g.fillText('EVACUACIÓN · PLAZA CENTRAL', w / 2, 56); g.font = '900 44px Arial Black, Arial, sans-serif'; g.fillStyle = '#ff6a3a'; g.fillText('NO USE LA AUTOPISTA', w / 2, 122);
        g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);   // líneas de puntos LED
      });
      const pan = plane(14, 2.2, led, gx + 0.25, 6.0, LAY.z0, Math.PI / 2, { tint: 0xffffff });
      animated.push((dt, t) => { const n = Math.sin(t * 37) * Math.sin(t * 11.3); const k = n > 0.9 ? 0.15 : 0.8 + 0.2 * Math.sin(t * 5); pan.material.color.setRGB(k, k, k); });
    }

    // ---- paso de cebra antes del cruce y semáforos (uno parpadea ámbar, el otro muerto) ----
    for (let z = LAY.z0 - 8; z <= LAY.z0 + 8.01; z += 1.5) box(3.0, 0.03, 0.75, 0xcfcfc4, LAY.xAveEnd + 4.5, 0.045, z);
    [-1, 1].forEach((s, i) => {
      const x = LAY.xAveEnd + 2.0, z = LAY.z0 + s * 9.7;
      cyl(0.08, 0.1, 5.0, 0x1c1c20, x, 2.5, z, 6);
      box(0.4, 1.15, 0.4, 0x15151a, x + 0.05, 4.6, z);
      const cols = [[0x6a1212, 0xff2a2a], [0x6a4a0a, 0xffb020], [0x0f3a1c, 0x2fd070]];
      const lamps = cols.map(([off], k) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.26), basic(off)); l.position.set(x + 0.27, 4.95 - k * 0.36, z); scene.add(l); return l; });
      if (i === 0) animated.push((dt, t) => { lamps[1].material.color.setHex(Math.sin(t * 4) > 0 ? 0xffb020 : 0x3a2406); });
      else animated.push((dt, t) => { lamps[0].material.color.setHex(Math.sin(t * 29) * Math.sin(t * 7.1) > 0.92 ? 0xff2a2a : 0x6a1212); });
    });

    // ---- banderines (cartel perpendicular a la fachada) en algunos locales ----
    const bladeTex = [['FARMACIA', '24 H', '#0f5a3a'], ['HOTEL', '★★', '#3a1f4a'], ['CAFÉ', '☕', '#2b1d17'], ['REFUGIO', '▶ PLAZA', '#134a8a']].map(([a, b, bg]) => canvasTex(160, 256, (g, w, h) => {
      g.fillStyle = bg; roundRect(g, 4, 4, w - 8, h - 8, 14); g.fill(); g.strokeStyle = '#f2efe6'; g.lineWidth = 5; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
      g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 40; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif';
      while (g.measureText(a).width > w - 40 && fs > 16) { fs -= 2; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif'; }
      g.fillText(a, w / 2, h * 0.38); g.font = '700 34px Arial, sans-serif'; g.fillText(b, w / 2, h * 0.68);
    }));
    let bn = 0;
    faces.forEach((f) => {
      if (rnd() > 0.45) return;
      const x = f.cx + f.w / 2 - 0.5, z = LAY.z0 + f.side * (ROAD_W / 2 + 3.9 - 1.15);
      plane(1.1, 1.7, bladeTex[bn++ % bladeTex.length], x, SHOP_H + 1.4, z, Math.PI / 2, { double: true, tint: 0xc8c8c8 });
      box(0.06, 0.06, 1.2, 0x222226, x, SHOP_H + 2.3, z + f.side * 0.55);   // brazo que lo sostiene
    });

    // ---- paradas de bus con afiche ----
    const texBus = canvasTex(256, 160, (g, w, h) => {
      g.fillStyle = '#1b2a3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd24a'; g.fillRect(0, 0, w, 34); g.fillStyle = '#1a1a1a'; g.font = '900 24px Arial Black, Arial'; g.textAlign = 'left'; g.fillText('LÍNEA 14 · SUSPENDIDA', 10, 25);
      g.fillStyle = '#e8e8e8'; g.font = '700 22px Arial'; g.fillText('Hasta nuevo aviso', 12, 76); g.fillText('permanezca en refugio', 12, 104); g.fillStyle = '#ff5a4a'; g.fillRect(12, 124, w - 24, 4);
    });
    [[-80, -1], [-125, 1], [24, -1]].forEach(([x, s]) => {
      const z = LAY.z0 + s * 11.6;
      box(3.2, 0.12, 1.7, 0x2a2a30, x, 2.6, z);                                      // techo
      [-1.5, 1.5].forEach((dx) => box(0.1, 2.6, 0.1, 0x2a2a30, x + dx, 1.3, z));
      box(3.1, 1.9, 0.05, 0x1a2a30, x, 1.5, z + s * 0.8).material.transparent = true;   // vidrio de fondo
      box(3.0, 0.1, 0.55, 0x4a3f36, x, 0.55, z + s * 0.45);                           // banca
      plane(1.3, 0.82, texBus, x + 0.4, 1.6, z + s * 0.77, s === -1 ? 0 : Math.PI);
    });

    // ---- afiches pegados en los postes de las farolas ----
    const flyerTex = [['DESAPARECIDO', '#f2efe6', '#7a1c1c'], ['NO SALGAS', '#1a1a1a', '#ffd24a'], ['REFUGIO', '#134a8a', '#f2efe6']].map(([t, bg, fg]) => canvasTex(128, 176, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 17px Arial Black, Arial'; g.fillText(t, w / 2, 26);
      g.fillRect(34, 40, 60, 70); g.fillStyle = bg; g.beginPath(); g.arc(64, 66, 13, 0, 7); g.fill(); g.fillRect(48, 82, 32, 22);   // retrato
      g.fillStyle = fg; g.fillRect(20, 126, 88, 4); g.fillRect(28, 140, 72, 4); g.fillRect(36, 154, 56, 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }));
    for (let x = LAY.xStart - 8, i = 0; x > LAY.xAveEnd + 8; x -= 26, i++) {
      if (rnd() < 0.6) plane(0.42, 0.58, flyerTex[i % 3], x + 0.11, 1.7 + rnd() * 0.3, LAY.z0 - 10.4, Math.PI / 2, { tint: 0xb8b8b8 });
      if (rnd() < 0.6) plane(0.42, 0.58, flyerTex[(i + 1) % 3], x - 13 + 0.11, 1.7 + rnd() * 0.3, LAY.z0 + 10.4, Math.PI / 2, { tint: 0xb8b8b8 });
    }

    // ---- conos y barricada junto al camión volcado, contenedores y tambores con fuego ----
    for (let i = 0; i < 8; i++) {
      const x = LAY.xJ + 10 - i * 1.7, z = LAY.z0 + 10.2 + (i % 2) * 0.5;
      cyl(0.03, 0.2, 0.62, 0xff6a1a, x, 0.31, z, 8); box(0.42, 0.04, 0.42, 0x222222, x, 0.02, z);
    }
    box(3.2, 0.9, 0.18, 0xd8d2c0, LAY.xAveEnd + 12, 0.65, LAY.z0 + 9.2, { ry: 0.25 }); box(3.2, 0.12, 0.2, 0xd23a2a, LAY.xAveEnd + 12, 1.0, LAY.z0 + 9.2, { ry: 0.25 });   // valla de la policía
    [[-34, 1], [-100, -1], [-205, 1]].forEach(([x, s]) => { const z = LAY.z0 + s * 9.9; box(2.3, 1.25, 1.15, 0x24402e, x, 0.78, z, { solid: true }); box(2.4, 0.1, 1.25, 0x1a2e22, x, 1.45, z); });
    [[-60, -1], [-190, 1], [-250, -1]].forEach(([x, s]) => {
      const z = LAY.z0 + s * 9.6; cyl(0.34, 0.34, 0.95, 0x3a3430, x, 0.48, z, 10);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), basic(0xff8a1e)); top.rotation.x = -Math.PI / 2; top.position.set(x, 0.97, z); scene.add(top);
      animated.push((dt, t) => { const k = 0.75 + 0.25 * Math.sin(t * 17 + x); top.material.color.setRGB(1, 0.5 * k, 0.1 * k); });
    });
