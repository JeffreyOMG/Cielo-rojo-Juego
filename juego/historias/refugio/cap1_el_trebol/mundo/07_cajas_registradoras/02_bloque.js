// ═══ CAP 1 · MUNDO · cajas_registradoras · 02/02 ═══ contiene: cand, pool, item, m ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      const cand = ['jabon', 'manteca', 'galletitas'];
      [0.1, 0.38, 0.62].forEach((y, i) => {
        for (let k = 0; k < 4; k++) {
          const t = cand[(i + k) % 3], s = Products.size(t);
          if (s.h > 0.2) continue;
          const p = stat(t);
          p.position.set(x + 1.2 - 0.34 + k * 0.23, y, -0.9 - 0.14 + s.d / 2 + 0.01);
          p.rotation.y = Math.PI;
        }
      });
      hang('CAJA ' + num, 'CAJA ' + num, 1.5, x, 3.35, 0.4, 0, '#1f8f4e', '#f2c230');
      if (main) {
        regScreen = pos(x + 1.5, 1.55, -0.3, -0.35, 3, [], '$ 0');
        regScreen.draw({ status: 'LIBRE', color: '#1f8f4e' });
        surfaces.push({ minX: x - 2, maxX: x + 0.6, minZ: -0.45, maxZ: 0.45, y: 0.965 });
      } else {
        pos(x + 1.5, 1.55, -0.3, -0.35, num, [], '$ 0').draw({ status: 'CERRADA', color: '#4a5568', hint: 'CAJA CERRADA' });
        // compras de los clientes en la cinta
        const pool = ['galletitas', 'leche', 'cereal', 'yogur', 'aceite', 'jugo'];
        for (let k = 0; k < 3; k++) {
          const t = pool[Math.floor(rnd() * pool.length)];
          const p = stat(t);
          p.position.set(x - 1.6 + k * 0.6, 0.965, (rnd() - 0.5) * 0.3);
          p.rotation.y = (rnd() - 0.5) * 1.2;
        }
      }
    }
    lane(0, 3, true);
    lane(-7.5, 1, false);
    lane(7.5, 2, false);

    // productos agarrables sobre la cinta de la caja 3
    function item(type, name, px, ry) {
      const m = Products.item(type, name);
      m.position.set(px, 0.965 + m.userData.half, 0);
      m.rotation.y = ry;
      scene.add(m);
      items.push(m);
    }
    // (v45) la cinta de la caja 3 empieza vacía: cada cliente pone sus productos (ver story.js, fila de clientes)

