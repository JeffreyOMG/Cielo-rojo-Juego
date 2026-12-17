// ═══ CAP 2 · MUNDO · autopista · 06/07 (parte 2) ═══ contiene: BR, showBridge (puente de acero, río, bosque, montañas y embotellamiento; se arma al llamarlo) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Final «salir de la ciudad» (v144): el puente al norte, trabado de carros, con el río, el bosque y las montañas oscuras.
    //  Se construye UNA vez cuando la trama lo pide (detrás del negro), lejos de la avenida: centro en (BR.x, BR.z). Coche avanza hacia -Z.
    // ============================================================
    const BR = { x: 600, z: -900, built: false, laneX: 0, startZ: 0, stopZ: 0, bridgeZ: 0, fill: null };
    function showBridge() {
      if (BR.built) return BR;
      BR.built = true;
      const BX = BR.x, BZ = BR.z, ROAD = 18, STEEL = 0x4a3f3c;
      const bm = (c) => new THREE.MeshBasicMaterial({ color: c });
      BR.laneX = BX + 4.5; BR.startZ = BZ + 200; BR.stopZ = BZ + 77.8; BR.bridgeZ = BZ - 90;

      // ---- tierra a las dos orillas, barranco y río ----
      flat(new THREE.PlaneGeometry(1100, 720).rotateX(-Math.PI / 2), null, 0x101a14, BX, -0.04, BZ + 354, {});     // orilla sur
      flat(new THREE.PlaneGeometry(1100, 640).rotateX(-Math.PI / 2), null, 0x0d1612, BX, -0.04, BZ - 496, {});     // orilla norte
      box(1100, 6, 2, 0x0c0a0b, BX, -3.04, BZ - 6); box(1100, 6, 2, 0x0c0a0b, BX, -3.04, BZ - 176);                // paredes del barranco
      const riverTex = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#08121f'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (120 + ((rnd() * 80) | 0)) + ',' + (50 + ((rnd() * 30) | 0)) + ',' + (60 + ((rnd() * 30) | 0)) + ',' + (0.12 + rnd() * 0.25) + ')'; g.fillRect(rnd() * w, rnd() * h, 18 + rnd() * 60, 1.5 + rnd() * 2); }   // destellos rojizos de la luna
      });
      riverTex.wrapS = riverTex.wrapT = THREE.RepeatWrapping; riverTex.repeat.set(30, 4);
      const river = new THREE.Mesh(new THREE.PlaneGeometry(1100, 170).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: riverTex, color: 0xbfc8d8 })); river.position.set(BX, -5.5, BZ - 91); scene.add(river);
      animated.push((dt) => { riverTex.offset.x += dt * 0.012; riverTex.offset.y += dt * 0.004; });
      const mistTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(190,150,160,.55)'); gr.addColorStop(1, 'rgba(190,150,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.4, depthWrite: false })); m.position.set(BX - 420 + i * 140, -2.6, BZ - 91 + range(-30, 30)); scene.add(m); }   // niebla sobre el agua

      // ---- calzada larga y tablero del puente ----
      { const geo = new THREE.PlaneGeometry(640, ROAD); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI / 2);
        flat(geo, asphaltTex(), 0xffffff, BX, 0.02, BZ - 20, { rep: [640 / 12, 1] }); }
      box(ROAD + 2.2, 1.4, 172, 0x303036, BX, -0.72, BZ - 91);
      [BZ - 45, BZ - 91, BZ - 137].forEach((z) => box(12, 6.5, 3, 0x2a2a2e, BX, -3.3, z));                          // pilares dentro del río
      // armadura de acero a los dos lados
      [-1, 1].forEach((s) => {
        const x = BX + s * 9.8;
        box(0.25, 0.9, 172, STEEL, x, 0.5, BZ - 91);                                                               // baranda
        for (let k = 0; k < 14; k++) {
          const zA = BZ - 6 - k * 12, zM = zA - 6;
          cyl(0.22, 0.22, 7.2, STEEL, x, 3.6, zA, 6);                                                              // poste
          box(0.5, 0.5, 12.2, STEEL, x, 7.3, zM);                                                                  // cordón superior
          const dg = box(0.25, 0.25, Math.hypot(12, 7), STEEL, x, 3.6, zM); dg.rotation.x = Math.atan2(7, 12) * (k % 2 ? 1 : -1);   // diagonal
        }
        cyl(0.22, 0.22, 7.2, STEEL, x, 3.6, BZ - 6 - 14 * 12, 6);
      });
      for (let k = 0; k <= 14; k += 2) box(ROAD + 1.6, 0.35, 0.35, STEEL, BX, 7.3, BZ - 6 - k * 12);              // arriostres de arriba
      // cartel de la entrada
      { const tex = canvasTex(1024, 300, (g, w, h) => {
          g.fillStyle = '#0d5a34'; roundRect(g, 4, 4, w - 8, h - 8, 22); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 8; roundRect(g, 16, 16, w - 32, h - 32, 14); g.stroke();
          g.fillStyle = '#f4f4ee'; g.font = '900 100px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('PUENTE NORTE', w / 2, 140); g.font = '700 62px Arial, sans-serif'; g.fillText('SALIDA DE LA CIUDAD', w / 2, 232); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.8), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b8b8 })); m.position.set(BX, 10.2, BZ - 6); scene.add(m);
        [-5.5, 5.5].forEach((dx) => box(0.3, 3.2, 0.3, STEEL, BX + dx, 8.9, BZ - 6)); }

      // ---- embotellamiento: carros dejados que traban toda la salida ----
      const mk = (type, col, x, z, ry, o = {}) => { const v = Vehicles.build(type, col, { rust: o.rust === undefined ? 0.6 : o.rust }); v.position.set(x, o.y || 0, z); v.rotation.y = ry; if (o.roll) v.rotation.z = o.roll; scene.add(v); if (o.fire) addFire(x, z, o.fire, { y: o.fireY }); return v; };
      const TYPES = ['sedan', 'hatch', 'van', 'pickup', 'sedan', 'hatch'], COLS = [0x2f6fd6, 0xd98a3a, 0xe9e9e4, 0x8a8f99, 0x3f9b6a, 0x9c2b25, 0x444b57, 0xf2c230, 0x6b3f1d, 0x2b3a67];
      mk('sedan', 0x8a8f99, BR.laneX, BZ + 70, Math.PI / 2, { rust: 0.8 });                                         // el que le tapa el carril a la camioneta
      for (let i = 1; i < 12; i++) {
        const z = BZ + 70 - i * 7.6 + range(-1, 1);
        mk(pick(TYPES), pick(COLS), BR.laneX + range(-0.5, 0.5), z, Math.PI / 2 + range(-0.2, 0.2), { fire: (i === 4) ? 1.1 : 0 });
        if (rnd() < 0.85) mk(pick(TYPES), pick(COLS), BX - 4.5 + range(-0.5, 0.5), z + range(-2, 2), (rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2) + range(-0.25, 0.25));
      }
      mk('van', 0xcfcfc6, BX + 0.5, BZ + 36, Math.PI / 2 + 1.05, { rust: 0.9 }); mk('pickup', 0x444b57, BX - 1.5, BZ + 12, 0.35);   // cruzados en la calzada
      for (let i = 0; i < 12; i++) mk(pick(TYPES), pick(COLS), BX + (i % 2 ? 4.5 : -4.5) + range(-0.5, 0.5), BZ - 6 - i * 13 - range(0, 5), Math.PI / 2 + (i % 3 === 0 ? Math.PI : 0) + range(-0.15, 0.15), { fire: i === 5 ? 1.3 : 0 });   // sobre el puente
      [[BX + 8.3, BZ + 118], [BX - 8.3, BZ + 150], [BX + 8.2, BZ + 176], [BX - 8.4, BZ + 98]].forEach(([x, z]) => mk(pick(TYPES), pick(COLS), x, z, Math.PI / 2 + range(-0.5, 0.5), { rust: 0.9 }));   // antes del atasco, en la banquina

      // ---- bosque: pinos oscuros con instancias (muy barato) ----
      { const NT = 380, dummy = new THREE.Object3D();
        const crownA = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 8.5, 7).translate(0, 5.2, 0), bm(0x0b1d13), NT);
        const crownB = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 6.2, 7).translate(0, 9.4, 0), bm(0x0e2a1b), NT);
        for (let i = 0; i < NT; i++) {
          const north = rnd() < 0.45, side = rnd() < 0.5 ? -1 : 1, dx = 15 + Math.pow(rnd(), 1.6) * 360;
          const z = north ? BZ - 182 - rnd() * 360 : BZ - 2 + rnd() * 420 + (rnd() < 0.3 ? 0 : 0);
          const sc = range(0.8, 2.0); dummy.position.set(BX + side * dx, -0.04, z); dummy.scale.set(sc, sc * range(0.9, 1.35), sc); dummy.rotation.y = rnd() * 6; dummy.updateMatrix();
          crownA.setMatrixAt(i, dummy.matrix); crownB.setMatrixAt(i, dummy.matrix);
        }
        crownA.frustumCulled = false; crownB.frustumCulled = false; scene.add(crownA, crownB); }
      for (let i = 0; i < 12; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), bm(0x0a130f)); h.scale.set(range(50, 90), range(18, 32), range(50, 90)); h.position.set(BX + (i % 2 ? 1 : -1) * range(90, 300), -6, BZ + range(-200, 330)); scene.add(h); }   // lomas bajas

      // ---- montañas lejanas (sin niebla: se recortan contra el cielo rojo) ----
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + range(-0.12, 0.12), R = range(250, 340), h = range(95, 200), r = range(110, 200);
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6, 1), new THREE.MeshBasicMaterial({ color: pick([0x1d0a12, 0x240c14, 0x16070d]), fog: false }));
        m.position.set(BX + Math.cos(a) * R * 1.25, h / 2 - 8, BZ - 60 + Math.sin(a) * R); m.rotation.y = rnd() * 6; m.userData.noZone = true; scene.add(m);
      }
      // luz tenue para ver a la familia cuando baja
      BR.fill = new THREE.PointLight(0xffd2a8, 1.1, 24, 2); BR.fill.position.set(BR.laneX - 3, 5, BR.stopZ); scene.add(BR.fill);
      return BR;
    }
