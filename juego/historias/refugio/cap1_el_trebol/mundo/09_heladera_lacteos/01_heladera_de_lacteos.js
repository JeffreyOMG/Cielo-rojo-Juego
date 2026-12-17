// ═══ CAP 1 · MUNDO · heladera_lacteos · 01/01 ═══ contiene: x0, shelves, pool, z, gl ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- heladera de lácteos (pared izquierda) ----------
    (function fridge() {
      const x0 = -11.7, z0 = -8.4, z1 = -0.6, zc = (z0 + z1) / 2, L = z1 - z0;
      box(0.08, 2.4, L, 0xcfefff, x0, 1.2, zc, { t: 0.02 });                       // fondo
      box(0.98, 0.18, L, 0x2f6fd6, x0 + 0.5, 0.09, zc, { t: 0.02 });   // v77: 2 cm menos que los laterales (evita caras coplanares)
      box(1.05, 0.2, L + 0.1, 0x2f6fd6, x0 + 0.5, 2.5, zc, { t: 0.03 });
      [z0, z1].forEach((z) => box(1.0, 2.4, 0.08, 0xcfefff, x0 + 0.5, 1.2, z, { t: 0.02 }));
      const shelves = [0.5, 1.0, 1.5, 2.0];
      shelves.forEach((y) => box(0.9, 0.04, L, 0xe8f4ff, x0 + 0.5, y, zc, { t: 0.01 }));
      const pool = ['leche', 'yogur', 'queso', 'manteca', 'jugo', 'leche'];
      [0.2, ...shelves.map((y) => y + 0.02)].forEach((top, lv) => {
        let z = z0 + 0.15, tries = 0;
        while (z < z1 - 0.15 && tries < 80) {
          const t = pool[Math.floor(rnd() * pool.length)], sz = Products.size(t);
          if (sz.h > 0.44 || (lv === 0 && sz.h > 0.3)) { tries++; continue; }
          if (z + sz.w > z1 - 0.12) { tries += 20; continue; }     // no entra: probamos otro tipo (y cortamos pronto)
          for (let i = 0, run = 2 + Math.floor(rnd() * 4); i < run; i++) {
            if (z + sz.w > z1 - 0.12) break;
            const p = stat(t);
            p.position.set(x0 + 0.04 + 0.06 + sz.d / 2, top, z + sz.w / 2);
            p.rotation.y = Math.PI / 2;
            z += sz.w + 0.012;
          }
        }
      });
      // puertas de vidrio con manijas
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.2),
        new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide }));
      gl.rotation.y = Math.PI / 2; gl.position.set(x0 + 0.98, 1.2, zc);
      scene.add(gl);
      for (let z = z0; z <= z1 + 0.01; z += L / 4) {
        box(0.05, 2.3, 0.05, 0x333c4a, x0 + 0.98, 1.2, z, { t: 0.01 });
        if (z < z1 - 0.1) box(0.03, 0.5, 0.03, 0x888888, x0 + 0.99, 1.2, z + L / 8, { t: 0.008 });
      }
      solid(x0 - 0.05, x0 + 1.05, z0 - 0.05, z1 + 0.05);
      ao(x0 + 0.5, zc, 1.05, L + 0.1);
      label('LÁCTEOS', 2.2, 0.55, '#2f6fd6', '#fff', 66, x0 + 1.05, 2.5, zc, Math.PI / 2);
    })();

