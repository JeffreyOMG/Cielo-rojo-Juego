// ═══ CAP 1 · MUNDO · fiambreria_carniceria · 01/01 ═══ contiene: cx, fx, vit, US, blob, m, cyl, TY ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- fiambrería y carnicería (mostrador contra la pared izquierda, al fondo) ----------
    (function deli() {
      const cx = -10.55, z0 = 3.4, z1 = 9.0, zc = (z0 + z1) / 2, L = z1 - z0, zm = 6.3;   // zm: divisoria fiambres | carnes
      const fx = cx + 0.12;                                                              // eje de la vitrina
      box(0.9, 1.0, L, 0xf4f4f4, cx, 0.5, zc, { solid: true, t: 0.03 });
      ao(cx, zc, 1.0, L + 0.1);
      solid(-11.9, -10.1, 3.3, 9.1);                                                    // nadie pasa detrás del mostrador
      box(0.95, 0.12, L + 0.05, 0x1f8f4e, cx, 0.06, zc, { t: 0.02 });
      box(1.0, 0.05, L + 0.1, 0xb5834a, cx, 1.025, zc, { t: 0.02 });

      // vitrina de vidrio: marcos + divisoria
      const vit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, L - 0.2),
        new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.16, depthWrite: false }));
      vit.position.set(fx, 1.26, zc); scene.add(vit);
      [z0 + 0.02, zm, z1 - 0.02].forEach((z) => box(0.64, 0.46, 0.04, 0x555555, fx, 1.26, z, { t: 0.01 }));   // v78: marcos de los extremos fuera de las bandejas (antes cortaban la bandeja y el pollo)
      box(0.64, 0.04, L - 0.1, 0x555555, fx, 1.49, zc, { t: 0.01 });

      // bandejas y comida
      const US = new THREE.SphereGeometry(1, 14, 10);
      const blob = (col, rx, ry, rz, x, y, z) => {
        const m = Toon.make(US, col, 0.012 / ((rx + ry + rz) / 3));
        m.scale.set(rx, ry, rz); m.position.set(x, y, z); scene.add(m); return m;
      };
      const cyl = (col, r, h, x, y, z, rx = 0, rz = 0, t = 0.012) => {
        const m = Toon.make(new THREE.CylinderGeometry(r, r, h, 16), col, t);
        m.rotation.set(rx, 0, rz); m.position.set(x, y, z); scene.add(m); return m;
      };
      const TY = 1.075;                                                                  // plano de las bandejas
      const slots = [3.9, 4.85, 5.8, 6.75, 7.65, 8.55];
      slots.forEach((z) => box(0.58, 0.025, 0.8, 0xe8eef5, fx, TY - 0.0125, z, { t: 0.01 }));
      // 1) jamón cocido: pieza grande rosada + fetas apiladas
      blob(0xf0a0a8, 0.2, 0.11, 0.3, fx, TY + 0.11, slots[0] - 0.05);
      blob(0xfff0e0, 0.18, 0.012, 0.28, fx, TY + 0.2, slots[0] - 0.05);
      for (let i = 0; i < 3; i++) box(0.22, 0.02, 0.16, 0xf6b5bb, fx + 0.12, TY + 0.012 + i * 0.022, slots[0] + 0.3, { t: 0.006 });
      // 2) quesos: dos ruedas con agujeros
      [[0.17, 0.12, -0.2], [0.12, 0.09, 0.22]].forEach(([r, h, dz]) => {
        cyl(0xffd84d, r, h, fx, TY + h / 2, slots[1] + dz);
        [[-0.05, 0.03], [0.06, -0.04], [0.02, 0.07]].forEach(([ox, oz]) => blob(0xe3b422, 0.022, 0.006, 0.022, fx + ox * r / 0.17, TY + h + 0.003, slots[1] + dz + oz * r / 0.17));
      });
      // 3) salames
      [[-0.07, 0.05], [0.07, 0.05], [0, 0.145]].forEach(([ox, oy]) => {
        cyl(0xa5392f, 0.05, 0.56, fx + ox, TY + oy, slots[2], Math.PI / 2, 0);
        cyl(0xf0e6d2, 0.052, 0.03, fx + ox, TY + oy, slots[2] - 0.12, Math.PI / 2, 0, 0.004);
      });
      // 4) bifes (carnicería)
      [[-0.06, -0.2], [0.08, -0.02], [-0.04, 0.2]].forEach(([ox, oz], i) => {
        blob(0xc8323c, 0.17, 0.03, 0.11, fx + ox, TY + 0.03 + (i === 1 ? 0.045 : 0), slots[3] + oz);
        blob(0xfff0e0, 0.17, 0.012, 0.022, fx + ox, TY + 0.052 + (i === 1 ? 0.045 : 0), slots[3] + oz - 0.085);
      });
      // 5) chorizos
      for (let i = 0; i < 5; i++) {   // v78: 3 abajo y 2 encima en los huecos (antes se atravesaban entre sí)
        cyl(0xb5452f, 0.035, 0.24, fx, TY + 0.035 + (i > 2 ? 0.062 : 0), slots[4] - 0.25 + (i % 3) * 0.25 + (i > 2 ? 0.125 : 0), 0, Math.PI / 2);
      }
      // 6) pollos
      [-0.2, 0.2].forEach((dz) => {
        blob(0xf1c27d, 0.14, 0.1, 0.17, fx, TY + 0.1, slots[5] + dz);
        [-1, 1].forEach((sd) => blob(0xe8b06a, 0.04, 0.045, 0.08, fx + sd * 0.14, TY + 0.1, slots[5] + dz));
      });

      // carteles de precio en el frente del mostrador
      const price = ['JAMÓN COCIDO\n$8.900 kg', 'QUESO BARRA\n$7.500 kg', 'SALAME\n$9.200 kg', 'BIFE CHORIZO\n$9.990 kg', 'CHORIZOS\n$5.500 kg', 'POLLO ENTERO\n$3.200 kg'];
      price.forEach((t, i) => label(t, 0.9, 0.42, '#fff6a8', '#d42a2a', 36, cx + 0.46, 0.62, slots[i], Math.PI / 2));

      // balanza y caja
      box(0.3, 0.1, 0.34, 0xdddddd, -10.92, 1.1, z0 + 0.3, { t: 0.015 });
      box(0.3, 0.28, 0.06, 0x16213a, -10.92, 1.3, z0 + 0.3, { t: 0.015 });

      // riel con jamones crudos, salames y chorizos colgando
      const RX = -11.2, RY = 3.2;
      box(0.05, 0.05, L - 0.3, 0x555b66, RX, RY, zc, { t: 0.01 });
      [z0 + 0.2, z1 - 0.2].forEach((z) => {
        const r = Toon.make(new THREE.CylinderGeometry(0.015, 0.015, 5.55 - RY, 6), 0x222222, 0.008);
        r.position.set(RX, RY + (5.55 - RY) / 2, z); scene.add(r);
      });
      const hamGeo = Toon.lathe([[0, 0], [0.025, 0.005], [0.03, 0.06], [0.05, 0.12], [0.085, 0.22], [0.125, 0.34], [0.15, 0.46], [0.15, 0.56], [0.12, 0.64], [0.06, 0.68], [0, 0.69]], 12);
      [3.95, 4.5, 5.05, 5.6, 6.1].forEach((z, i) => {
        const h = Toon.make(hamGeo, i % 2 ? 0x8e3b2c : 0x9d4733, 0.015);
        h.scale.set(1, 1, 0.82); h.rotation.y = 0.4 * i;
        h.position.set(RX, RY - 0.12 - 0.69, z); scene.add(h);
        box(0.012, 0.12, 0.012, 0x8a6a4a, RX, RY - 0.06, z, { t: 0 });
        box(0.07, 0.03, 0.07, 0x2a1c12, RX, RY - 0.12 - 0.69, z, { t: 0.005 });          // pezuña
      });
      [4.225, 4.775, 5.325, 5.85].forEach((z) => {
        cyl(0xa5392f, 0.045, 0.4, RX, RY - 0.25, z, 0, 0);
        box(0.012, 0.1, 0.012, 0x8a6a4a, RX, RY - 0.03, z, { t: 0 });
      });
      [6.8, 7.4, 8.0, 8.6].forEach((z) => {                                              // collares de chorizos
        for (let k = 0; k < 4; k++) cyl(0xb5452f, 0.036, 0.16, RX + (k % 2 ? 0.02 : -0.02), RY - 0.14 - k * 0.17, z, 0, 0, 0.01);
        box(0.012, 0.1, 0.012, 0x8a6a4a, RX, RY - 0.03, z, { t: 0 });
      });

      // carteles colgantes (un solo cartel con frente y dorso, ya no se pisan y ya no se ve espejado)
      hang('FIAMBRERÍA', 'FIAMBRERÍA', 2.6, cx + 0.2, 3.7, 4.9, Math.PI / 2, '#d42a2a', '#fff');
      hang('CARNICERÍA', 'CARNICERÍA', 2.4, cx + 0.2, 3.7, 7.7, Math.PI / 2, '#8b1a1a', '#fff');
      // pizarras de precios en la pared
      label('FIAMBRES x KG\nJAMÓN COCIDO $8.900\nQUESO BARRA $7.500\nSALAME $9.200\nMORTADELA $4.800', 1.5, 1.1, '#2b3a67', '#fff', 30, -11.73, 1.65, 4.3, Math.PI / 2);
      label('CARNES x KG\nBIFE CHORIZO $9.990\nASADO $7.900\nCHORIZO $5.500\nPOLLO $3.200', 1.5, 1.1, '#8b1a1a', '#fff', 30, -11.73, 1.65, 8.1, Math.PI / 2);
    })();

