// ═══ CAP 2 · MUNDO · autopista · 06/07 ═══ contiene: pórtico con cartel, carros incendiados de la autopista, calle cortada, semáforo muerto ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  AUTOPISTA NORTE (a oscuras, con fuegos a lo lejos) y el cruce
    // ============================================================
    const HX = LAY.xJ;
    // pórtico sobre la autopista con el cartel verde (mira al sur: lo ve quien llega desde el cruce)
    { const gz = LAY.z0 - 44;
      cyl(0.35, 0.35, 8, 0x3a3d42, HX - 10.5, 4, gz, 8, 0.03); cyl(0.35, 0.35, 8, 0x3a3d42, HX + 10.5, 4, gz, 8, 0.03);
      box(22, 0.7, 0.7, 0x3a3d42, HX, 8, gz);
      const tex = canvasTex(1024, 320, (g, w, h) => {
        g.fillStyle = '#0d5a34'; roundRect(g, 4, 4, w - 8, h - 8, 22); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 8; roundRect(g, 16, 16, w - 32, h - 32, 14); g.stroke();
        g.fillStyle = '#f4f4ee'; g.font = '900 96px Arial Black, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('AUTOPISTA NORTE', 56, 130);
        g.font = '700 64px Arial, sans-serif'; g.fillText('PUENTE  38 km', 56, 230); arrowUp(g, 880, 170, 92);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.4), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b8b8 })); m.position.set(HX, 10.6, gz + 0.45); scene.add(m);   // normal +Z (hacia el cruce)
      box(0.4, 2.6, 0.4, 0x3a3d42, HX - 5, 9.0, gz + 0.1); box(0.4, 2.6, 0.4, 0x3a3d42, HX + 5, 9.0, gz + 0.1);
      Lighting.halo(HX, 10.6, gz + 1.2, { color: 0xbfffd8, size: 10, power: 0.22, flick: 'neon', tag: 'autopista' });
    }
    // carros incendiados y abandonados a lo largo de la autopista: lo único que ilumina
    [[-80, 4.0, 'sedan', 0x8a3b30, 1.3, 1.45], [-98, -4.5, 'van', 0xcfcfc6, 1.5, 1.6], [-132, 3.2, 'hatch', 0x2b3a67, 1.25, 1.55], [-170, -2.0, 'pickup', 0x444b57, 1.7, 1.55], [-214, 5.0, 'sedan', 0x6b3f1d, 1.3, 1.6]].forEach(([dz, dx, type, col, fire, ry]) => {
      wreck(type, col, HX + dx, LAY.z0 + dz, ry + (dx > 0 ? 0 : Math.PI), { fire, rust: 0.9 });
    });
    // farolas de la autopista (todas muertas)
    for (let k = 0; k < 9; k++) { const z = LAY.z0 - 28 - k * 28; [-1, 1].forEach((s) => { cyl(0.09, 0.12, 7.4, 0x1c1c20, HX + s * 10.4, 3.7, z, 6); box(2.2, 0.12, 0.12, 0x1c1c20, HX + s * 9.3, 7.35, z); }); }
    // semáforo muerto colgado en el cruce
    { const zz = LAY.z0 - 9.8; cyl(0.1, 0.12, 6, 0x222226, LAY.xAveEnd + 1.2, 3, zz, 6); box(0.12, 0.12, 5, 0x222226, LAY.xAveEnd + 1.2, 6, zz + 0.0); box(0.4, 1.1, 0.4, 0x1a1a1d, LAY.xAveEnd + 1.2, 5.4, zz + 2.2);
      const dead = [0x2a1010, 0x2a2410, 0x0f2414]; dead.forEach((c, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: c })); l.position.set(LAY.xAveEnd + 1.5, 5.75 - i * 0.32, zz + 2.2); scene.add(l); }); }
    // escombros y bolsas en el cruce
    for (let i = 0; i < 14; i++) box(range(0.4, 1.4), range(0.15, 0.5), range(0.4, 1.2), pick([0x2b2b30, 0x3a3328, 0x4a2b2b, 0x555049]), LAY.xJ + range(-8, 8), 0.2, LAY.z0 + range(-8, 8), { ry: range(0, 3) });
