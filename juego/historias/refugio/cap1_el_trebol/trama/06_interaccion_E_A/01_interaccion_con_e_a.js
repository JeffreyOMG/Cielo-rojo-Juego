// ═══ CAP 1 · TRAMA · interaccion_E_A · 01/01 ═══ contiene: SPOT, nearSpot, ring, entered, originalDoAction ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Interacción con E / A
    // ============================================================
    const SPOT = { x: 0.2, z: 1.5 };                         // puesto del cajero en la caja 3
    const nearSpot = (r = 1.5) => Math.hypot(player.pos.x - SPOT.x, player.pos.z - SPOT.z) < r;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.78, 40), new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(SPOT.x, 0.03, SPOT.z); ring.visible = false; G.scene.add(ring);

    let entered = false;
    const originalDoAction = player.doAction.bind(player);
    player.doAction = function () {
      if (takeMed()) return;
      if (takePistol()) return;
      if (moveCrates()) return;
      if (attemptCar()) return;
      if (askStreetNpc()) return;
      if (phase === 'decide') { choose('open'); return; }
      if (phase === 'serve') {
        if (tryScan()) return;
        if (SV.state === 'charge' && !player.held && nearSpot(2.6)) { openRegister(); return; }
      }
      originalDoAction();
    };

