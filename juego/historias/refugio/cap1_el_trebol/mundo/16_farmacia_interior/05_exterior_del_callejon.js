// ═══ CAP 1 · MUNDO · farmacia_interior · 05/05 ═══ contiene: torres detrás del callejón, cables, ropa tendida, carteles de bandera, aires, maceteros ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      // ---------- v110 · EXTERIOR DEL CALLEJÓN: ciudad que asoma detrás de los muros, cables, ropa tendida y carteles ----------
      // Todo está a más de 4,5 m de altura (o pegado al muro): no hay colisiones nuevas y el centro del callejón queda libre.
      {
        // torres detrás de los muros de ladrillo: desde el callejón se ven asomar por encima (hotel a la derecha, torre de oficinas a la izquierda)
        [-1, 1].forEach((sd) => { cityBuilding({ x: sd * 13.05, z: 25.6, ry: sd > 0 ? -Math.PI / 2 : Math.PI / 2, w: 8.6, h: 44, d: 12, tall: true, ext: true, kind: sd > 0 ? 'hotel' : 'torre' }); });
        const wire = (x0, y0, z0, x1, y1, z1, c) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), m = Toon.box(0.035, 0.035, L, c || 0x1b1d21, 0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.lookAt(x1, y1, z1); scene.add(m); return m; };
        // cables de luz y teléfono de pared a pared (con caída)
        [[23.2, 8.6, 7.9], [27.8, 9.4, 8.7], [31.5, 8.2, 7.6], [37.0, 9.0, 8.3]].forEach(([z, ya, yb], i) => { wire(AX0 + 0.05, ya, z, AX1 - 0.05, yb, z + (i % 2 ? 0.6 : -0.6)); wire(AX0 + 0.05, ya - 0.5, z + 0.4, AX1 - 0.05, yb - 0.4, z - 0.2, 0x2a2d33); });
        // ropa tendida
        [[25.5, 6.6], [34.5, 7.4]].forEach(([z, y], k) => {
          wire(AX0 + 0.1, y, z, AX1 - 0.1, y - 0.35, z, 0x6b5a48);
          [0xd24a43, 0xf2c230, 0x2f6fd6, 0xe8e8e0, 0x3f9b6a, 0xb54b3d, 0x8a3f7a].forEach((c, i) => { const x = AX0 + 0.7 + i * 0.66; const cl = Toon.box(0.42, i % 2 ? 0.8 : 0.55, 0.03, c, 0.01); cl.position.set(x, y - 0.17 - (x - AX0) * 0.0 - 0.38 - (i % 2 ? 0.1 : 0) - (x - AX0) / (AX1 - AX0) * 0.3, z); cl.rotation.z = (i % 3 - 1) * 0.06; scene.add(cl); });
        });
        // carteles de bandera que sobresalen de los muros (por encima de la cabeza)
        [[AX0, 1, 'BAR', '#2b2140', '#ff8ad8', 24.2], [AX1, -1, 'HOTEL', '#c1272d', '#fff', 27.0], [AX0, 1, 'PENSIÓN', '#1d6b4a', '#ffe28a', 36.2], [AX1, -1, 'FARMACIA 24H', '#2d7d52', '#fff', 33.5]].forEach(([wx, sg, txt, bg, fg, z]) => {
          box(1.5, 0.08, 0.08, 0x30353b, wx + sg * 0.75, 5.55, z, { t: 0 });
          slabel(txt, 1.5, 0.62, bg, fg, 52, wx + sg * 0.8, 5.1, z + 0.03, 0); slabel(txt, 1.5, 0.62, bg, fg, 52, wx + sg * 0.8, 5.1, z - 0.03, Math.PI);   // dos caras: se lee entrando y saliendo
        });
        // aires acondicionados, parabólicas y caños pegados a los muros
        [[AX0, 1, 26.2, 4.2], [AX0, 1, 30.8, 8.8], [AX0, 1, 36.0, 4.4], [AX1, -1, 24.2, 8.8], [AX1, -1, 31.5, 4.2], [AX1, -1, 36.2, 7.6]].forEach(([wx, sg, z, y], i) => {
          box(0.5, 0.45, 0.8, 0xc9ced4, wx + sg * 0.25, y, z, { t: 0.015 }); box(0.05, 0.3, 0.6, 0x7a7f86, wx + sg * 0.52, y, z, { t: 0 });
          if (i % 2 === 0) { const d = Toon.make(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8e8e0, 0.02); d.rotation.z = -sg * Math.PI / 2; d.position.set(wx + sg * 0.3, y + 1.4, z + 0.8); scene.add(d); }
        });
        // maceteros en las ventanas bajas
        [[AX0, 1, 28.5], [AX0, 1, 32.5], [AX1, -1, 28.5], [AX1, -1, 36.5]].forEach(([wx, sg, z], i) => { box(0.3, 0.18, 1.0, 0x8a5a48, wx + sg * 0.2, 3.95, z, { t: 0.01 }); for (let k = 0; k < 3; k++) { const b = Toon.make(new THREE.SphereGeometry(0.2, 8, 6), i % 2 ? 0x4aa85a : 0xd0527a, 0.02); b.position.set(wx + sg * 0.2, 4.2, z - 0.3 + k * 0.3); scene.add(b); } });
        // farolito colgante sobre el centro (luz cálida decorativa, sin PointLight)
        [29.0, 38.2].forEach((z) => { wire(AX0 + 0.05, 7.0, z, AXC, 6.7, z, 0x1b1d21); wire(AXC, 6.7, z, AX1 - 0.05, 7.0, z, 0x1b1d21); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); b.position.set(AXC, 6.5, z); scene.add(b); Lighting.halo(AXC, 6.5, z, { color: 0xffd08a, size: 2.6, power: 0.4, flick: 'lamp', tag: 'farol' }); });
      }
