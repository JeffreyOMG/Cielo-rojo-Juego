// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 11) ═══ contiene: nxLocal (v170 · generador de locales de tamaños y rubros distintos: vitrina de vidrio, letrero luminoso, estantes, maniquíes o mesas, caja registradora), nxManiqui, nxMueble (bancas, materas con árbol, basureros, directorios, cajeros, baños) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function nxManiqui(T, x, z, col, h) {
      const b = Toon.make(new THREE.CylinderGeometry(0.17, 0.24, (h || 1.2), 8), col, 0); b.position.set(T.MX + x, (h || 1.2) / 2 + 0.12, T.MZ + z); scene.add(b);
      const hd = Toon.make(new THREE.SphereGeometry(0.14, 8, 6), 0xe8dcc8, 0); hd.position.set(T.MX + x, (h || 1.2) + 0.32, T.MZ + z); scene.add(hd);
      const ba = Toon.make(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10), 0x222222, 0); ba.position.set(T.MX + x, 0.06, T.MZ + z); scene.add(ba);
    }
    // Local con frente sobre la línea (x, z), que se interna hacia dir = [dx, dz]. W = ancho a lo largo del pasillo · D = fondo. kind: sport cloth tech books toys cafe ice pharm jewel optics shoes shop
    function nxLocal(T, o) {
      const dir = o.dir, W = o.W, D = o.D, H = o.H || 5.4, kind = o.kind || 'shop', alongZ = dir[1] !== 0, l = [dir[1], -dir[0]];
      const M = (u, v) => [o.x + l[0] * u + dir[0] * v, o.z + l[1] * u + dir[1] * v];
      const Bf = (w, h, d, col, u, y, v, solid) => { const p = M(u, v); return T.box(alongZ ? w : d, h, alongZ ? d : w, col, p[0], y, p[1], { solid }); };
      const P = (w, h, d, col, u, yb, v, solid) => Bf(w, h, d, col, u, yb + h / 2, v, solid);   // yb = base
      const pal = { sport: [0xf4f0e6, 0x1f2a44], cloth: [0xe8e0d0, 0x3a3a48], tech: [0xdfe3e8, 0x14161a], books: [0xa88a5a, 0x4a3a2a], toys: [0xf2c230, 0x2f6fd6], cafe: [0xd9c9a8, 0x5a3a1f], ice: [0xfff0f6, 0xd94a8a], pharm: [0xf4f6f8, 0x1f6f3a], jewel: [0x2a2030, 0x6a5a2a], optics: [0xeef2f6, 0x1f4f7a], shoes: [0xe8dcc8, 0x6a3a1a], shop: [0xe8e0d0, 0x6a5a4a] }[kind] || [0xe8e0d0, 0x6a5a4a];
      const RY = Math.atan2(-dir[0], -dir[1]); const col = o.col || '#2b2f3a', door = Math.min(3.2, W - 2.4), du = (o.doorU || 0);
      // piso y techo del local
      P(W, 0.04, D, pal[1], 0, 0, D / 2); P(W, 0.2, D, 0xf2efe6, 0, H, D / 2);
      // paredes: laterales y fondo con colisión; frente = zócalo + puerta + vitrina de vidrio + dintel con letrero luminoso
      Bf(0.2, H, D, 0xe3d8c2, -W / 2, H / 2, D / 2, true); Bf(0.2, H, D, 0xe3d8c2, W / 2, H / 2, D / 2, true); Bf(W, H, 0.25, pal[0], 0, H / 2, D, true);
      const a0 = -W / 2, a1 = du - door / 2, b0 = du + door / 2, b1 = W / 2;
      [[a0, a1], [b0, b1]].forEach(([s, e]) => { if (e - s > 0.05) { Bf(e - s, 0.7, 0.25, 0x3a3f48, (s + e) / 2, 0.35, 0, true); const p = M((s + e) / 2, 0.0), gm = new THREE.Mesh(new THREE.PlaneGeometry(e - s, 2.7), T.glass(0.22)); gm.rotation.y = RY; T.put(gm, p[0], 2.05, p[1]); Bf(0.1, 3.4, 0.2, 0x2b2d33, s, 1.7, 0); Bf(0.1, 3.4, 0.2, 0x2b2d33, e, 1.7, 0); } });
      Bf(W, 1.0, 0.25, 0xe3d8c2, 0, H - 0.5, 0); Bf(door, 0.08, 0.3, 0x2b2d33, du, 3.45, 0);
      { const p = M(0, -0.14), ry = RY; T.sign(o.name, Math.min(W - 0.4, 6.2), 0.9, col, p[0], H - 0.5, p[1], ry); }
      // interior según el rubro (v183: objetos con forma real; ver 10_anexo_objetos.js y 10_anexo_rubros.js)
      nxInterior(T, { x: o.x, z: o.z, dir, W, D, H, kind, name: o.name, i: o.i || 0, du, door, pal, col, RY, npc: o.npc });
      if ((o.i || 0) % 2 === 0) { const p = M(0, D * 0.45); T.light(p[0], 3.6, p[1], kind === 'tech' ? 0xd8e6ff : 0xffe8c8, 0.45, 10); }
      T.count('locales'); T.count('k_' + kind);
    }

    // ---- mobiliario urbano ----
    function nxMueble(T, tipo, x, z, ry, o) {
      const { B } = T; o = o || {}; const c = Math.cos(ry || 0), s = Math.sin(ry || 0), rot = (u, v) => [x + c * u + s * v, z - s * u + c * v];
      if (tipo === 'banca') { T.box(2.0, 0.45, 0.55, 0x8a6a3a, x, 0.45, z, { ry, solid: true }); T.box(2.0, 0.45, 0.1, 0x6a4a2a, ...(() => { const p = rot(0, -0.25); return [p[0], 0.85, p[1]]; })(), { ry }); [-0.8, 0.8].forEach((u) => { const p = rot(u, 0); B(0.08, 0.4, 0.45, 0x2a2e33, p[0], 0.2, p[1], { ry }); }); }
      else if (tipo === 'matera') { const r = o.r || 0.9; const pt = Toon.make(new THREE.CylinderGeometry(r, r * 0.85, 0.8, 12), 0xa4502e, 0.02); pt.position.set(T.MX + x, 0.4, T.MZ + z); scene.add(pt); const sl = Toon.make(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.06, 12), 0x3a2a1a, 0); sl.position.set(T.MX + x, 0.8, T.MZ + z); scene.add(sl);
        const h = o.h || 3.2, tr = Toon.make(new THREE.CylinderGeometry(0.09, 0.13, h, 6), 0x6b4a32, 0); tr.position.set(T.MX + x, 0.8 + h / 2, T.MZ + z); scene.add(tr);
        for (let q = 0; q < 3; q++) { const f = Toon.make(new THREE.SphereGeometry(r * (1.05 - q * 0.2), 8, 6), q % 2 ? 0x2a6a38 : 0x1d4a2a, 0); f.position.set(T.MX + x + (q - 1) * 0.15, 0.8 + h - 0.2 + q * 0.5, T.MZ + z); scene.add(f); } T.solid(x - r, x + r, z - r, z + r, 0, 1.0); }
      else if (tipo === 'basurero') { const b = Toon.make(new THREE.CylinderGeometry(0.28, 0.24, 0.9, 10), 0x4a5a6a, 0); b.position.set(T.MX + x, 0.45, T.MZ + z); scene.add(b); const t = Toon.make(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), 0x2a2e33, 0); t.position.set(T.MX + x, 0.92, T.MZ + z); scene.add(t); T.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 1); }
      else if (tipo === 'directorio') { T.box(1.5, 2.3, 0.2, 0x2a2e33, x, 1.15, z, { ry, solid: true }); const p = rot(0, 0.12), m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.9), T.basic(0xffffff, { map: T.cache.dir || (T.cache.dir = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#0c1c2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dd0ff'; g.font = '900 26px Arial'; g.textAlign = 'center'; g.fillText('DIRECTORIO', w / 2, 34); g.strokeStyle = '#4aa0d0'; g.lineWidth = 3; g.beginPath(); g.arc(128, 170, 70, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 170, 30, 0, 7); g.stroke(); [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]].forEach(([a, b]) => { g.beginPath(); g.moveTo(128 + a * 30, 170 + b * 30); g.lineTo(128 + a * 110, 170 + b * 110); g.stroke(); }); g.fillStyle = '#e8fff0'; g.font = '700 18px Arial'; g.fillText('TOQUE PARA BUSCAR', w / 2, 340); })), fog: true })); m.rotation.y = ry || 0; T.put(m, p[0], 1.3, p[1]); }
      else if (tipo === 'cajero') { T.box(1.0, 2.2, 0.7, 0x1f4f3a, x, 1.1, z, { ry, solid: true }); const p = rot(0, 0.37), m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), T.basic(0x7dffb0, { fog: false })); m.rotation.y = ry || 0; T.put(m, p[0], 1.55, p[1]); T.box(0.7, 0.08, 0.3, 0x14161a, ...(() => { const q = rot(0, 0.5); return [q[0], 1.15, q[1]]; })(), { ry }); const q2 = rot(0, 0.36); T.sign('CAJERO ATM', 0.9, 0.22, '#1f6f3a', q2[0], 2.0, q2[1], ry || 0); }
      else if (tipo === 'bano') { const w = o.w || 8, d = o.d || 6; T.rectWalls(x - w / 2, x + w / 2, z, z + d, { h: 4.0, gaps: { s: [[x - 1.3, x + 1.3]] }, no: [], col: 0xdce6e6 }); [-1, 1].forEach((q) => { for (let i = 0; i < 3; i++) T.box(0.1, 2.1, 1.3, 0xc9d4d6, x + q * (w / 2 - 1.2) - q * 0 , 1.05, z + 1.4 + i * 1.5, {}); }); for (let i = 0; i < 3; i++) T.box(0.8, 0.14, 0.5, 0xf4f6f8, x, 0.9, z + d - 0.5 - i * 0.0 + 0 * i, {}); T.sign('BAÑOS ♂ ♀', 3.2, 0.7, '#1f5f9a', x, 3.6, z - 0.2, Math.PI); T.light(x, 3.4, z + d / 2, 0xe8f4ff, 0.5, 9); }
      T.count('mobiliario');
    }
