// ═══ CAP 1 · MUNDO · frutas_y_verduras · 01/01 ═══ contiene: x, kinds, board ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- frutas y verduras (derecha) ----------
    (function produce() {
      const x = 9.7;
      const kinds = [
        { z: -7.0, col: 0xe05a5a, r: 0.13, name: 'MANZANAS', price: '$890' },
        { z: -5.4, col: 0xf28c28, r: 0.14, name: 'NARANJAS', price: '$650' },
        { z: -3.8, col: 0x4cc15c, r: 0.15, name: 'LECHUGA', price: '$490' },
      ];
      kinds.forEach((k) => {
        box(1.3, 0.5, 1.3, 0xb5651d, x, 0.25, k.z, { solid: true, t: 0.03 });
        ao(x, k.z, 1.36, 1.36);
        box(1.36, 0.06, 1.36, 0x8a4b12, x, 0.52, k.z, { t: 0.02 });
        // tablón inclinado de exhibición
        const board = box(1.2, 0.04, 1.2, 0x8a4b12, x, 0.57, k.z, { t: 0.015 });   // v77: apoyado sobre la tapa (antes flotaba 5 cm)
        board.rotation.z = 0;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
          const s = Toon.make(new THREE.SphereGeometry(Math.min(k.r, 0.14), 10, 8), k.col, 0.012);   // v95: radio <= 0.14 (separación 0.3): ya no se pisan
          const sy = k.name === 'LECHUGA' ? 0.8 : 1;   // v77: cada fruta apoya sobre el tablón (tope y=0.59), sin flotar
          s.position.set(x - 0.45 + a * 0.3 + (b % 2) * 0.05, 0.585 + Math.min(k.r, 0.14) * sy + (a + b) % 2 * 0.012, k.z - 0.45 + b * 0.3);
          if (k.name === 'LECHUGA') s.scale.set(1, 0.8, 1);
          scene.add(s);
        }
        label(k.name + '\n' + k.price, 1.0, 0.5, '#fff6a8', '#d42a2a', 44, x - 0.69, 0.9, k.z, -Math.PI / 2);
      });
      label('FRUTAS Y VERDURAS', 2.6, 0.55, '#4cc15c', '#fff', 56, x, 2.2, -5.4, -Math.PI / 2);
      box(0.06, 1.4, 0.06, 0x222222, x, 1.2, -6.2, { t: 0.01 });   // v77: entre dos cajones (antes atravesaba las naranjas); v88: termina debajo del cartel (y 1,9), ya no cruza el texto
    })();

