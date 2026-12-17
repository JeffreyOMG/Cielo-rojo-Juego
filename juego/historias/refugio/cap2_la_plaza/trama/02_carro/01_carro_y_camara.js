// ═══ CAP 2 · TRAMA · carro · 02/05 ═══ contiene: car, R (estado de marcha), applyCam, rideTick ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  La camioneta de Benja (la misma del final del cap. 1), vista desde el asiento del acompañante
    // ============================================================
    const car = new THREE.Group();
    const truck = Vehicles.build('pickup', 0x2fa64a, { bsu: true, plate: 'RYA-724', rust: 1, people: [
      { seat: 'driver', look: 'esposa', shirt: 0xf7f5f2, skin: 0xf3d9c4, hair: 0x7b4a2e, sc: 0.85 },
      { seat: 'rearR', look: 'benja', shirt: 0xe3a920, skin: 0xc98f7a, hair: 0x4a2a1c, sc: 0.72 },
    ] });
    truck.rotation.y = -Math.PI / 2; car.add(truck); G.scene.add(car);
    car.traverse((o) => { const m = o.isMesh && o.material; if (m && (Array.isArray(m) ? m.some((q) => q.side === THREE.BackSide) : m.side === THREE.BackSide)) o.visible = false; });   // los contornos negros tapan la vista desde adentro
    const dome = new THREE.PointLight(0xffe2b0, 0.55, 7, 2); dome.position.set(0, 1.75, 0.35); car.add(dome);
    const dash = new THREE.PointLight(0x9fe8ff, 0.5, 3, 2); dash.position.set(-0.2, 1.25, 0.95); car.add(dash);
    const head = new THREE.SpotLight(0xfff0c8, 1.5, 60, 0.6, 0.65, 1); head.position.set(0, 1.05, 2.7);
    const headT = new THREE.Object3D(); headT.position.set(0, 0.15, 28); car.add(head); car.add(headT); head.target = headT;
    const radioScr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.02), new THREE.MeshBasicMaterial({ color: 0x123a22 })); radioScr.position.set(-0.15, 1.17, 0.78); car.add(radioScr);   // pantalla verde de la radio
    const fuelL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0x3a1c06 })); fuelL.position.set(0.42, 1.2, 0.84); car.add(fuelL);                    // luz de reserva (frente al conductor)
    car.position.set(L.xCar0, 0, L.laneZ); car.rotation.y = -Math.PI / 2;
    // estado de marcha y cámara
    const R = { th: -Math.PI / 2, v: 0, vt: 0, look: 0, yawOff: 0, lean: 0, pitchT: -0.05, yaw: Math.PI / 2, pitch: -0.05, roll: 0, camY: 1.55, free: false, t: 0, fuel: false, radio: false, scrT: 0 };
    G.camera.far = 520; G.camera.near = 0.05; G.camera.updateProjectionMatrix();   // el horizonte (domo del cielo, plaza a 100 m) está más lejos que los 100 m de siempre
    function applyCam(dt) {
      const th = R.th, c = Math.cos(th), s = Math.sin(th), e = R.t;
      R.lean += ((R.yawOff < -1.5 ? 1 : 0) - R.lean) * Math.min(1, dt * 3);          // al mirar atrás se inclina hacia Benja
      const lx = -0.42 + 0.30 * R.lean, lz = 0.64;
      player.pos.set(car.position.x + lx * c + lz * s, 0, car.position.z - lx * s + lz * c); player.vel.set(0, 0, 0);
      const base = th + Math.PI;
      if (R.free) {                                                                   // mirar alrededor con el ratón / el stick, dentro de la cabina
        const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad();
        if (gp && gp.axes) { const ax = Math.abs(gp.axes[2]) > 0.2 ? gp.axes[2] : 0, ay = Math.abs(gp.axes[3]) > 0.2 ? gp.axes[3] : 0; player.yaw -= ax * 2.2 * dt; player.pitch = clamp(player.pitch - ay * 1.6 * dt, -0.6, 0.45); }
        const d = clamp(wrapA(player.yaw - base), -1.9, 1.9); R.yaw = base + d; R.pitch = clamp(player.pitch, -0.6, 0.45);
      } else {
        R.yawOff += (R.look - R.yawOff) * Math.min(1, dt * 2.6);
        R.yaw += wrapA(base + R.yawOff + Math.sin(e * 0.7) * 0.012 - R.yaw) * Math.min(1, dt * 9);
        R.pitch += ((Math.abs(R.yawOff) > 1 ? -0.12 : R.pitchT) - R.pitch) * Math.min(1, dt * 3);
      }
      const vf = Math.min(1, R.v / 8.5);
      R.camY = 1.55 + (Math.sin(e * 1.9) * 0.005 + Math.sin(e * 3.1 + 1.3) * 0.0025) * vf;
      R.roll = Math.sin(e * 1.3) * 0.005 * vf;
      G.camera.rotation.order = 'YXZ'; G.camera.rotation.set(R.pitch, R.yaw, R.roll); G.camera.position.set(player.pos.x, R.camY, player.pos.z);
      player.yaw = R.yaw; player.pitch = R.pitch;
    }
    function rideTick(dt) {
      R.v += (R.vt - R.v) * Math.min(1, dt * 1.6);
      if (R.v < 0.02 && R.vt === 0) R.v = 0;
      car.rotation.y = R.th; car.position.x += Math.sin(R.th) * R.v * dt; car.position.z += Math.cos(R.th) * R.v * dt;
      if (Math.abs(Math.sin(R.th)) > 0.99) car.position.z += (L.laneZ - car.position.z) * Math.min(1, dt * 0.8);   // se mantiene en su carril
      // luces del tablero: pantalla de la radio y luz de reserva
      R.scrT -= dt; if (R.scrT <= 0) { R.scrT = 0.07; radioScr.material.color.setHex(R.radio ? (Math.random() < 0.3 ? 0x7dffb0 : 0x2fd070) : 0x123a22); if (R.radio && Math.random() < 0.5) radioBlip(); }
      fuelL.material.color.setHex(R.fuel ? (Math.sin(R.t * 5) > 0 ? 0xff9a1a : 0x6a3a08) : 0x3a1c06);
      engineLevel(R.v);
    }
