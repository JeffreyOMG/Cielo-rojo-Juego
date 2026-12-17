// ═══ CAP 1 · MUNDO · calzada_y_calle_de_inicio · 02/02 ═══ contiene: fl, ft, tr, PP, bx0, c, cloudMat, cloudG ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // v32: se quitaron los 4 árboles de la vereda del frente del súper (tapaban la entrada y la fachada)
    // ---- calle de inicio: calzada, líneas, cruces, árboles, arbustos y afiches ----
    {
      const fl = (pw, pd, m, x, y, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), m); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); scene.add(q); return q; };
      roadStrip(0, 94, [9, -10, 32, -32]);   // misma calzada de 18 m que la avenida del frente
      const ft = (x, z, dead) => {
        MAPINFO.trees.push([x, z, !!dead]);
        const tr = Toon.make(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), 0x6b4a2b, 0.04); tr.position.set(x, 1.1, z); addB(tr, x, z);
        if (!dead) { [[0, 3.1, 0, 1.2], [0.6, 2.7, 0.3, 0.8]].forEach(([dx, y, dz, r]) => { const c = Toon.make(new THREE.SphereGeometry(r, 12, 9), 0x3f9a4f, 0.05); c.position.set(x + dx, y, z + dz); addB(c, x, z); }); }
        else { [[0.5, 0.5], [-0.5, 0.4], [0, -0.6]].forEach(([dx, dz]) => { const br = Toon.make(new THREE.CylinderGeometry(0.04, 0.07, 1.4, 6), 0x4a3320, 0.02); br.position.set(x + dx * 0.6, 2.7, z + dz * 0.6); br.rotation.z = -dx * 0.9; br.rotation.x = dz * 0.9; addB(br, x, z); }); }
        solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35);
      };
      [-41, -27, 30, 43].forEach((x, k) => ft(x, -14.5, k === 1));                 // v32: 4 en vez de 10, irregulares y lejos de la entrada
      [-43, -34, -17.5, 3, 24, 38].forEach((x, k) => ft(x, -22.6 - NS + (k % 2) * 0.5, k === 2));   // v32: 6 en vez de 9, en grupos desparejos
      [-1, 1].forEach((s) => [14, 20, 26, 32, 38, 44].forEach((a, k) => { const b = Toon.make(new THREE.SphereGeometry(0.5, 10, 8), k % 2 ? 0x4e8f3c : 0x6a8f34, 0.04); b.position.set(s * a, 0.45, -12.1); b.scale.set(1.3, 0.8, 1); scene.add(b); solid(s * a - 0.55, s * a + 0.55, -12.5, -11.7); }));   // v95: arbustos con colisión
      const PP = [['SE BUSCA\nPERSONA\nDESAPARECIDA', '#f4f4ee', '#a01818'], ['NO SALGAS\nDE NOCHE', '#d42a2a', '#fff'], ['EVACUACIÓN\nPUNTO C', '#2b3a67', '#f2c230'], ['OFERTA\n2x1', '#2d7d52', '#fff'], ['CONCIERTO\nSÁBADO 9PM', '#ffd36b', '#222']];
      [-43, -29, -22, 14.5, 23, 30, 41].forEach((x, k) => label(PP[k % 5][0], 0.8, 1.0, PP[k % 5][1], PP[k % 5][2], 34, x, 1.6, -10.4, Math.PI));
      [-42, -30, -22, -9, 9, 25, 40].forEach((x, k) => label(PP[(k + 2) % 5][0], 0.8, 1.0, PP[(k + 2) % 5][1], PP[(k + 2) % 5][2], 34, x, 1.6, -23.6 - NS, 0));
    }
    // mobiliario frente al súper: bancas, basureros y parada de bus
    {
      [-5.5, 6].forEach((x) => { box(1.6, 0.1, 0.5, 0x8a5a2e, x, 0.5, -12.4, { t: 0.015 }); box(1.6, 0.5, 0.08, 0x8a5a2e, x, 0.8, -12.12, { t: 0.015 }); [-0.7, 0.7].forEach((dx) => box(0.08, 0.45, 0.45, 0x2b2f35, x + dx, 0.25, -12.4, { t: 0.01 })); solid(x - 0.8, x + 0.8, -12.7, -12.1); });
      [-3.6, 3.8].forEach((x) => { const bin = Toon.make(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 10), 0x2f6b4a, 0.03); bin.position.set(x, 0.4, -12.3); scene.add(bin); solid(x - 0.28, x + 0.28, -12.58, -12.02); });   // v95: cestos con colisión
      const bx0 = -27; box(3.2, 0.1, 1.5, 0x2b3a67, bx0, 2.6, -13.2, { t: 0.02 }); [-1.5, 1.5].forEach((dx) => box(0.08, 2.6, 0.08, 0x2b2f35, bx0 + dx, 1.3, -13.8, { t: 0.01 }));
      box(3.0, 1.6, 0.05, 0x9cc6d8, bx0, 1.5, -13.9, { t: 0.01 }); box(1.8, 0.08, 0.4, 0x8a5a2e, bx0, 0.5, -13.4, { t: 0.015 }); solid(bx0 - 0.9, bx0 + 0.9, -13.7, -13.1);
      label('PARADA\nLÍNEA 14', 0.9, 0.7, '#d42a2a', '#fff', 40, bx0 + 2.0, 2.2, -13.0, 0);
    }
    // tráfico (se mueve) y estacionados (fijos, con colisión) sobre el cordón norte
    car(-24, STREET_ZC + 2.5, CAR_COLORS[0], 1, 'sedan').userData.crashRole = 'A'; car(30, STREET_ZC - 2.5, CAR_COLORS[2], -1, 'van').userData.crashRole = 'B';   // v106: A (sedán rojo) y B (furgoneta amarilla) protagonizan el choque frontal;   // v32: solo 2 en la calle de inicio (antes 3, y pegados al jugador)
    [[-27, 'sedan', 3, 0], [-4.5, 'van', 6, 0], [29, 'hatch', 5, 0]].forEach((p) => {   // v32: 3 estacionados (antes 5)
      const c = buildCar(p[1], CAR_COLORS[p[2]]); c.position.set(p[0], 0, -21.0 - NS); c.rotation.y = p[3]; scene.add(c); solid(p[0] - 2.5, p[0] + 2.5, -22.0 - NS, -20.0 - NS); });
    // v35: nubes planas estilo Minecraft, bien arriba: losas blancas sin textura ni contorno, todas en UNA sola malla
    // (antes eran 9 esferas con contorno a 15-18 m que se veían entre los edificios). Se desplazan lento y el patrón es periódico.
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const cloudG = new THREE.Group(), CELL = 14, PER = 40;
    {
      const hsh = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
      const cg = new THREE.BoxGeometry(CELL, 3.5, CELL);
      for (let i = -50; i < 50; i++) for (let j = -26; j < 14; j++) {
        const ii = ((i % PER) + PER) % PER;
        if (hsh(ii >> 1, j >> 1) * 0.65 + hsh(ii, j) * 0.35 > 0.66) { const m = new THREE.Mesh(cg, cloudMat); m.position.set(i * CELL, 85, j * CELL); cloudG.add(m); }
      }
      mergeStatic(cloudG);
      _sceneAdd(cloudG);
    }

    batchOn = false;
