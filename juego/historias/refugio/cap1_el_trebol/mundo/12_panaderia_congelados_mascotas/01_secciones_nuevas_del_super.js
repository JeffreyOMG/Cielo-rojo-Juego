// ═══ CAP 1 · MUNDO · panaderia_congelados_mascotas · 01/01 ═══ contiene: x, BR, PC ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- v32: secciones nuevas del súper (todas contra las paredes: no tocan el pasillo central ni la puerta de la bodega) ----------
    // PANADERÍA (pared derecha, al fondo)
    (function bakery() {
      const x = 11.6, z0 = 4.3, z1 = 9.3, zc = (z0 + z1) / 2, L = z1 - z0;
      box(0.06, 2.3, L, 0xf3dfb2, 11.95, 1.2, zc, { t: 0.015 });
      ao(x, zc, 0.9, L + 0.1);
      box(0.8, 0.14, L, 0x8a5a2e, x, 0.07, zc, { solid: true, t: 0.02 });
      [0.5, 1.0, 1.5].forEach((y) => box(0.72, 0.05, L, 0x8a5a2e, x, y, zc, { t: 0.012 }));
      [z0, z1].forEach((z) => box(0.78, 2.3, 0.08, 0x6b4423, x, 1.15, z, { t: 0.02 }));   // v77: divisores girados 90° (antes cortaban los panes) y sin el del medio
      box(0.84, 0.3, L + 0.1, 0xd98a3a, x, 2.4, zc, { t: 0.03 });
      label('PANADERÍA', 2.2, 0.3, '#fff3d6', '#9a4a10', 52, x - 0.43, 2.4, zc, -Math.PI / 2);
      const BR = [0xd9a05a, 0xc2803a, 0xe8c27a];
      [0.525, 1.025, 1.525].forEach((y, r) => {
        for (let z = z0 + 0.35, k = 0; z < z1 - 0.2; z += 0.52, k++) {
          if ((k + r) % 3 === 2) { box(0.6, 0.1, 0.2, BR[(k + r) % 3], x, y + 0.075, z - 0.1, { t: 0.006 }); box(0.6, 0.1, 0.2, BR[(k + r + 1) % 3], x, y + 0.075, z + 0.14, { t: 0.006 }); }   // baguettes
          else box(0.42, 0.16, 0.38, BR[(k + r) % 3], x, y + 0.105, z, { t: 0.006 });                                                                                               // panes
        }
      });
      solid(11.15, 12.0, z0 - 0.1, z1 + 0.1);
    })();
    // CONGELADOS Y HIELO (pared derecha, junto a las cajas)
    (function freezers() {
      [[-1.8, 'HELADOS'], [0.2, 'CONGELADOS'], [2.2, 'HIELO']].forEach(([z, nm], i) => {
        box(1.0, 0.85, 1.8, 0xe8eef2, 11.3, 0.43, z, { solid: true, t: 0.025 });
        ao(11.3, z, 1.1, 1.9);
        box(1.02, 0.12, 1.82, 0x2f6fd6, 11.3, 0.06, z, { t: 0.02 });   // v77: un poco más grande que el cajón (antes caras coplanares: titilaba azul/blanco)
        box(0.9, 0.06, 1.7, 0xa9d4ea, 11.3, 0.88, z, { t: 0.015 });
        box(0.08, 0.1, 1.76, 0x2b2f35, 10.8, 0.92, z, { t: 0.01 });
        label(nm, 1.2, 0.3, '#2f6fd6', '#fff', 44, 10.795, 0.45, z, -Math.PI / 2);
        if (i === 2) [-0.5, 0, 0.5].forEach((dz) => box(0.5, 0.42, 0.34, 0xf4f8fb, 11.3, 1.12, z + dz, { t: 0.015 }));   // bolsas de hielo
      });
      label('CONGELADOS', 2.0, 0.45, '#2f6fd6', '#fff', 52, 11.72, 2.2, -0.8, -Math.PI / 2);   // v88: delante de la franja verde (x 11,75); antes quedaba metido en ella y la franja lo cortaba
    })();
    // MASCOTAS Y BAZAR (pared izquierda, entre la caja 1 y la fiambrería)
    (function pets() {
      const x = -11.55, z0 = 0.0, z1 = 3.0, zc = (z0 + z1) / 2, L = z1 - z0;
      box(0.06, 2.3, L, 0xdcecf7, -11.95, 1.2, zc, { t: 0.015 });
      ao(x, zc, 0.8, L + 0.1);
      box(0.7, 0.14, L, 0x2f6fd6, x, 0.07, zc, { solid: true, t: 0.02 });
      [0.55, 1.1, 1.65].forEach((y) => box(0.62, 0.05, L, 0x2f6fd6, x, y, zc, { t: 0.012 }));
      [z0, z1].forEach((z) => box(0.68, 2.3, 0.08, 0x2f6fd6, x, 1.15, z, { t: 0.02 }));   // v77: divisores girados 90° (la estantería corre a lo largo de z)
      box(0.74, 0.3, L + 0.1, 0x2b8a5a, x, 2.4, zc, { t: 0.03 });
      label('MASCOTAS Y BAZAR', 2.5, 0.28, '#e8fff0', '#17603a', 44, x + 0.38, 2.4, zc, Math.PI / 2);
      const PC = [0xd24a43, 0xf2c230, 0x3f9b6a, 0x2f6fd6, 0xe58a2e, 0x8a5cc2];
      [0.575, 1.125, 1.675].forEach((y, r) => {
        for (let z = z0 + 0.3, k = 0; z < z1 - 0.2; z += 0.46, k++) {
          const big = r === 0;                                   // abajo: bolsas grandes de alimento
          box(big ? 0.4 : 0.3, big ? 0.42 : 0.3 + (k % 2) * 0.08, big ? 0.34 : 0.26, PC[(k + r * 2) % 6], x + 0.02, y + (big ? 0.235 : 0.17 + (k % 2) * 0.04), z, { t: 0.008 });
        }
      });
      solid(-12.0, -11.2, z0 - 0.1, z1 + 0.1);
    })();

