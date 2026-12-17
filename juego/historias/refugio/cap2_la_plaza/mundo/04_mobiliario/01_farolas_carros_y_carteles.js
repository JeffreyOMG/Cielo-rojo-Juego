// ═══ CAP 2 · MUNDO · mobiliario · 04/07 ═══ contiene: lamp, addFire, wreck, signBoard, carteles de la avenida ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Farolas (casi todas muertas), carros abandonados, fuegos y carteles
    // ============================================================
    function lamp(x, side, lit) {
      const z = LAY.z0 + side * 10.4, hz = z - side * 2.1;
      cyl(0.09, 0.12, 7.4, 0x1c1c20, x, 3.7, z, 6);                                  // poste
      box(0.12, 0.12, 2.2, 0x1c1c20, x, 7.35, z - side * 1.0);                       // brazo sobre la calzada
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.3), lit ? new THREE.MeshBasicMaterial({ color: 0xfff2cc }) : mat(0x2a2a2e));
      head.position.set(x, 7.25, hz); scene.add(head);
      if (!lit) return;
      const L = new THREE.PointLight(0xffd7a0, 1.3, 22, 2); L.position.set(x, 6.9, hz); scene.add(L);
      lampLights.push({ l: L, base: 1.3, ph: rnd() * 50, flick: rnd() < 0.5 });
      Lighting.halo(x, 7.2, hz, { color: 0xffd9a0, size: 7, power: 0.6, flick: 'lamp', tag: 'lamp' });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(6.5, 20), glowMat(0xffc27a, 0.14)); pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.06, hz); scene.add(pool);   // charco de luz en la calzada
    }
    for (let x = LAY.xStart - 8; x > LAY.xAveEnd + 8; x -= 26) {
      lamp(x, -1, rnd() < 0.34);
      lamp(x - 13, 1, rnd() < 0.34);
    }
    // fuego con luz propia (Fire.make de motor/fire.js). Se anima en update() solo cerca de la cámara.
    function addFire(x, z, s, o = {}) {
      const L = new THREE.PointLight(0xff7a30, 2.4, 26, 2); L.position.set(x, 1.6 * s, z); scene.add(L);
      const fx = Fire.make(scene, { x, y: o.y || 0, z, s, detail: o.detail || 'low', smoke: true, light: L, lightBase: 2.4 });
      fires.push({ fx, x, z, nr: true });
      return fx;
    }
    // carro abandonado. Frente del modelo = +X; ry = π → mira al oeste.
    function wreck(type, color, x, z, ry, o = {}) {
      const v = Vehicles.build(type, color, { rust: o.rust === undefined ? 0.7 : o.rust });
      v.position.set(x, o.y || 0, z); v.rotation.y = ry; if (o.roll) v.rotation.z = o.roll; scene.add(v);
      const hl = Vehicles.halfLength(type), c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), ex = hl * c + 1.0 * s, ez = hl * s + 1.0 * c;
      solid(x - ex, x + ex, z - ez, z + ez);
      if (o.fire) addFire(x, z, o.fire, { y: o.fireY });
      return v;
    }
    // estacionados (vacíos, a los costados) y chocados (en el carril izquierdo, lejos del camino del carro)
    [[44, -1, 'sedan', 0x2f6fd6], [10, 1, 'hatch', 0xd98a3a], [-18, -1, 'van', 0xe9e9e4], [-56, 1, 'sedan', 0x8a8f99], [-110, -1, 'hatch', 0x3f9b6a],
     [-150, 1, 'sedan', 0x9c2b25], [-176, -1, 'pickup', 0x444b57], [-214, 1, 'hatch', 0xf2c230], [-236, -1, 'sedan', 0x6b3f1d]].forEach(([x, side, type, col]) => {
      wreck(type, col, x, LAY.z0 + side * 7.5, rnd() < 0.5 ? Math.PI : 0, { rust: 0.4 });
    });
    wreck('sedan', 0x2b3a67, -90, LAY.z0 + 3.4, 0.55, { fire: 1.15 });                    // chocado y ardiendo (junto a donde esperan las sombras)
    wreck('van', 0xb9b9b0, -88.5, LAY.z0 + 7.4, 2.2, { rust: 0.9 });
    wreck('hatch', 0x1f8f4e, -196, LAY.z0 + 4.2, -0.35, { fire: 0.9 });
    wreck('van', 0xf2f2ee, LAY.xJ + 1, LAY.z0 + 34, 1.15, { roll: Math.PI / 2, y: 1.0, fire: 1.5, fireY: 0.6, rust: 1 });   // camión volcado: corta la calle del sur
    wreck('sedan', 0x8a3b30, LAY.xJ - 4, LAY.z0 + 24, 0.2, { fire: 1.0 });
    // ---- carteles de la avenida (miran al este: los ve el carro que viene hacia el oeste) ----
    function signBoard(x, z, w, h, tex, y0 = 3.6) {
      const post = (dz) => cyl(0.07, 0.07, y0 + h / 2, 0x2a2a2e, x, (y0 + h / 2) / 2, z + dz, 6);
      post(-w / 2 + 0.4); post(w / 2 - 0.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 }));
      m.position.set(x + 0.08, y0 + h / 2, z); m.rotation.y = Math.PI / 2; scene.add(m);
      return m;
    }
    const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const arrowRight = (g, x, y, s) => { g.beginPath(); g.moveTo(x - s, y - s * 0.28); g.lineTo(x + s * 0.3, y - s * 0.28); g.lineTo(x + s * 0.3, y - s * 0.7); g.lineTo(x + s, y); g.lineTo(x + s * 0.3, y + s * 0.7); g.lineTo(x + s * 0.3, y + s * 0.28); g.lineTo(x - s, y + s * 0.28); g.closePath(); g.fill(); };
    const arrowUp = (g, x, y, s) => { g.beginPath(); g.moveTo(x - s * 0.28, y + s); g.lineTo(x - s * 0.28, y - s * 0.3); g.lineTo(x - s * 0.7, y - s * 0.3); g.lineTo(x, y - s); g.lineTo(x + s * 0.7, y - s * 0.3); g.lineTo(x + s * 0.28, y - s * 0.3); g.lineTo(x + s * 0.28, y + s); g.closePath(); g.fill(); };
    const texAutopista = canvasTex(512, 220, (g, w, h) => {
      g.fillStyle = '#0d5a34'; roundRect(g, 4, 4, w - 8, h - 8, 18); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 12); g.stroke();
      g.fillStyle = '#f4f4ee'; g.font = '900 54px Arial Black, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('AUTOPISTA', 34, 78); g.fillText('NORTE', 34, 138);
      g.font = '700 34px Arial, sans-serif'; g.fillText('PUENTE · 38 km', 34, 186); arrowRight(g, 410, 110, 70);
    });
    const texPlaza = canvasTex(512, 220, (g, w, h) => {
      g.fillStyle = '#134a8a'; roundRect(g, 4, 4, w - 8, h - 8, 18); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 12); g.stroke();
      g.fillStyle = '#f4f4ee'; g.font = '900 52px Arial Black, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('PLAZA', 34, 80); g.fillText('CENTRAL', 34, 140);
      g.font = '700 32px Arial, sans-serif'; g.fillText('REFUGIO · 100 m', 34, 186); arrowUp(g, 420, 112, 66);
    });
    signBoard(LAY.xAveEnd + 46, LAY.z0 - 11.4, 5.4, 2.3, texAutopista);   // a la derecha (norte), antes del cruce
    signBoard(LAY.xAveEnd + 66, LAY.z0 + 11.4, 5.4, 2.3, texPlaza);       // a la izquierda (sur)
