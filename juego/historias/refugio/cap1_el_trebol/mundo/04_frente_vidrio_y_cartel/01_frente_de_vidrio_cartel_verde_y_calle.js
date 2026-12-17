// ═══ CAP 1 · MUNDO · frente_vidrio_y_cartel · 01/02 ═══ contiene: glass, entranceGate, slatsG, gy, slat, bottomBar, shutterBox, shutterProg ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- frente de vidrio, cartel verde y calle ----------
    box(11.1, 0.9, 0.5, 0x1f8f4e, -6.85, 0.45, -11, { t: 0.04 });
    box(11.1, 0.9, 0.5, 0x1f8f4e, 6.85, 0.45, -11, { t: 0.04 });
    solid(-12.4, -1.3, -11.3, -10.7); solid(1.3, 12.4, -11.3, -10.7);   // el frente ahora es una pared real (hueco = puerta)
    box(24.8, 2.6, 0.5, 0x1f8f4e, 0, 4.4, -11, { t: 0.04 });
    for (let x = -12; x <= 12; x += 4) { if (x === 0) continue; box(Math.abs(x) === 12 ? 0.5 : 0.4, 5.7, 0.6, 0x222222, x, 2.85, -11, { t: 0.03 }); }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(24, 2.1),
      new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
    glass.position.set(0, 1.95, -11);
    scene.add(glass);
    // v97: rayos de luz que entran por las ventanas del frente (se apagan con la persiana baja y con el cielo rojo)
    [-10, -6, -2, 2, 6, 10].forEach((x, i) => Lighting.shaft({ x, w: 2.6, y0: 3.0, z0: -10.9, z1: -4.2 - (i % 2) * 0.8, dx: 1.1, power: 0.15 }));
    // Persiana metálica: solo cubre las ventanas del frente (y 0.9 a 3.1) y se desenrolla desde arriba.
    const entranceGate = new THREE.Group();
    entranceGate.position.set(0, 3.1, -10.55); scene.add(entranceGate);
    const slatsG = new THREE.Group(); entranceGate.add(slatsG);
    // Cubre TODO el frente, del cartel al piso (incluido el hueco de la puerta), y baja hasta tocar el suelo.
    for (let k = 0; k < 30; k++) {
      const gy = k * 0.1033;
      const slat = Toon.box(23.4, 0.085, 0.075, k % 2 ? 0x969ba0 : 0xb9bdc1, 0.012);
      slat.position.set(0, -gy - 0.05, 0); slatsG.add(slat);
    }
    const bottomBar = Toon.box(23.5, 0.11, 0.13, 0x6e747b, 0.015); bottomBar.position.set(0, -3.06, 0.01); slatsG.add(bottomBar);
    [-11.75, 11.75].forEach((x) => { const gd = Toon.box(0.16, 3.2, 0.14, 0x555b62, 0.02); gd.position.set(x, -1.55, 0.015); entranceGate.add(gd); });
    const shutterBox = Toon.box(23.7, 0.26, 0.24, 0x777d83, 0.02);
    shutterBox.position.set(0, 0.1, 0); entranceGate.add(shutterBox);
    entranceGate.visible = false; slatsG.scale.y = 0.001;
    let shutterProg = 0, shutterTarget = 0, shutterSpeed = 0.3, doorsLocked = false, doorOpen = 0;
    const gapCol = { minX: -1.3, maxX: 1.3, minZ: -11.25, maxZ: -10.75 };
    // Puertas automáticas corredizas (entrada y salida): marco de aluminio grueso, zócalo de chapa,
    // franja de seguridad, reflejo en el vidrio y manijas verticales de acero.
    const ALU = 0xb8bec6, STEELH = 0xd3d8de, SHEET = 0x4f545b;
    const glassTexDoor = canvasTex(128, 256, (g, cw, ch) => {
      g.fillStyle = 'rgba(207,234,255,0.20)'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(255,255,255,0.30)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(46, 0); g.lineTo(cw - 10, ch); g.lineTo(cw - 46, ch); g.closePath(); g.fill();   // reflejo en diagonal
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(58, 0); g.lineTo(72, 0); g.lineTo(cw - 2, ch * 0.78); g.lineTo(cw - 16, ch * 0.78); g.closePath(); g.fill();
    });
    const hazardTexDoor = canvasTex(256, 24, (g, cw, ch) => {
      g.fillStyle = '#f2c230'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#111';
      for (let x = -ch; x < cw + ch; x += 32) { g.beginPath(); g.moveTo(x, ch); g.lineTo(x + 16, ch); g.lineTo(x + 16 + ch, 0); g.lineTo(x + ch, 0); g.closePath(); g.fill(); }
    });
    function doorPanel(s) {   // v95: zócalo y perfil entre los montantes (antes compartían plano con ellos) y montantes hasta el travesaño
      const g = new THREE.Group(); g.position.set(s * 0.65, 0, -10.92); scene.add(g);
      const bar = (ww, hh, x, y, dz, col) => { const m = Toon.box(ww, hh, 0.1 + (dz || 0), col || ALU, 0.014); m.position.set(x, y, 0); g.add(m); return m; };
      bar(1.3, 0.13, 0, 3.0);                                   // travesaño superior (grueso)
      bar(0.12, 2.935, -0.59, 1.4675); bar(0.12, 2.935, 0.59, 1.4675);   // montantes gruesos
      bar(1.06, 0.55, 0, 0.275, 0.01, SHEET);                    // zócalo de chapa
      bar(1.06, 0.07, 0, 0.58);                                  // perfil entre chapa y vidrio
      const rib = Toon.box(1.12, 0.03, 0.115, 0x3c4046, 0.006); rib.position.set(0, 0.3, 0); g.add(rib);   // pliegue de la chapa
      // vidrio con reflejo (se ve de los dos lados)
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 2.3), new THREE.MeshBasicMaterial({ map: glassTexDoor, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      gl.position.set(0, 1.77, 0); g.add(gl);
      // franja de seguridad: banda esmerilada + tira amarilla y negra
      const fb = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
      fb.position.set(0, 1.5, 0.003); g.add(fb);
      const hz = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.07), new THREE.MeshBasicMaterial({ map: hazardTexDoor, side: THREE.DoubleSide }));
      hz.position.set(0, 1.5, 0.004); g.add(hz);
      // manijas verticales de acero en el borde del encuentro, con soportes (a los dos lados)
      [-1, 1].forEach((f) => {
        const hg = new THREE.CylinderGeometry(0.024, 0.024, 0.85, 10);
        const hd = Toon.make(hg, STEELH, 0.008); hd.position.set(-s * 0.5, 1.1, f * 0.12); g.add(hd);
        [0.3, -0.3].forEach((dy) => { const po = Toon.box(0.04, 0.04, 0.08, 0x8e949b, 0.004); po.position.set(-s * 0.5, 1.1 + dy, f * 0.075); g.add(po); });
      });
      return g;
    }
    const doorL = doorPanel(-1), doorR = doorPanel(1);
