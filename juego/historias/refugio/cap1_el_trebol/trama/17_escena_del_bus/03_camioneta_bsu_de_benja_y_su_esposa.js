// ═══ CAP 1 · TRAMA · escena_del_bus · 03/05 ═══ contiene: debris, car, truck, beam, bLight, rays, wave, burst ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      const debris = [];
      for (let i = 0; i < 34; i++) { const d = Toon.box(0.25 + (i % 3) * 0.12, 0.2, 0.3, i % 3 === 0 ? 0xe9e9e4 : (i % 2 ? 0x2a2a2a : 0x1f7a3a), 0.01);   // v157: más trozos de chapa (blanco/verde/negro del BSU)
       d.visible = false; G.scene.add(d); debris.push({ m: d, v: new THREE.Vector3() }); }

      // ---- camioneta BSU de Benja y su esposa: doble cabina verde y blanca, patente RYA-724 (frente hacia +Z) ----
      // El diseño vive en js/vehicles.js (frente en +X); acá se gira para que mire a +Z y se suben los dos ocupantes gritando.
      const car = new THREE.Group();
      const truck = Vehicles.build('pickup', 0x2fa64a, { bsu: true, plate: 'RYA-724', rust: 1, people: [
        { seat: 'driver', look: 'esposa', shirt: 0xf7f5f2, skin: 0xf3d9c4, hair: 0x7b4a2e, sc: 0.85 },    // Laura (la esposa) conduce (lado izquierdo)
        { seat: 'rearR', look: 'benja', shirt: 0xe3a920, skin: 0xc98f7a, hair: 0x4a2a1c, sc: 0.72 },     // Benja, atrás
      ] });
      truck.rotation.y = -Math.PI / 2; car.add(truck);
      car.visible = false; G.scene.add(car);

      // ---- Beto: haz de luz, rayos, onda negra y partículas ----
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
      beam.visible = false; G.scene.add(beam);
      const bLight = new THREE.PointLight(0xff2a2a, 0, 20, 2); G.scene.add(bLight);
      const rays = new THREE.Group();
      for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0xff4a4a })); r.rotation.set(Math.random() * 3.14, Math.random() * 6.28, 0); r.translateZ(1.5); rays.add(r); }
      rays.visible = false; G.scene.add(rays);
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 40), new THREE.MeshBasicMaterial({ color: 0x120808, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      wave.rotation.x = -Math.PI / 2; wave.visible = false; G.scene.add(wave);
      const burst = [];
      for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14 + (i % 3) * 0.06, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: [0xf2c230, 0xe0a074, 0x111111, 0xff2a2a][i % 4] })); m.visible = false; G.scene.add(m); burst.push({ m, v: new THREE.Vector3() }); }

      busAssets = { bus, body, charred, flames, shards, smoke, light, fireball, core, debris, car, beam, bLight, rays, wave, burst };
      return busAssets;
    }
    buildBusAssets();

    function busPose(tb) {
      if (tb < 2.0) { const u = Math.max(0, tb / 2.0); return { x: -3, z: 126 + 31 * Math.pow(u, 1.6), yaw: 0, roll: 0, y: 1.45 }; }
      const v = Math.min(1, (tb - 2.0) / 1.6), e = 1 - Math.pow(1 - v, 2.2);
      return { x: -3 + (WRECK.x + 3) * e, z: 157 + (WRECK.z - 157) * e, yaw: -Math.PI / 2 * e, roll: (Math.PI / 2) * Math.pow(Math.min(1, e * 1.25), 1.2), y: 1.45 + 1.2 * Math.sin(Math.PI * v) * (1 - 0.4 * v) - 0.15 * v };
    }

    function startBusScene() {
      if (phase !== 'leavePharmacy') return; phase = 'busCut'; window.__CUTSCENE = true; window.STORY_PROMPT = ''; colInit();   // v157: prepara escombros, polvo y chispas del choque
      if (phoneOpen) closePhone();
      window.PHONE_IS_OPEN = true;            // bloquea movimiento y cámara durante la cinemática
      // v127 · posición de la escena (junto a la puerta). Si Fede, Beto o Rosa quedaron lejos, se tapa con un corte a negro y se recolocan sin saltos visibles
      const ox = player.pos.x, oz = player.pos.z;
      player.pos.x = Math.max(player.pos.x, -12.4); player.pos.z = Math.min(161.0, Math.max(159.6, player.pos.z)); player.vel.set(0, 0, 0);
      const bt0 = npcByName('Don Beto'), ro = npcByName('Doña Rosa');
      const dP = Math.hypot(ox - player.pos.x, oz - player.pos.z);
      const dB = bt0 ? Math.hypot(bt0.g.position.x - player.pos.x, bt0.g.position.z - player.pos.z) : 0;
      const dR = (ro && ro.g.parent) ? Math.hypot(ro.g.position.x - player.pos.x, ro.g.position.z - player.pos.z) : 0;
      const jump = dP > 1.2 || dB > 5 || dR > 6;
      if (jump) { fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1; void fadeEl.offsetWidth; setTimeout(() => { fadeEl.style.transition = 'opacity .9s'; fadeEl.style.opacity = 0; }, 160); }
      if (dB > 5 && bt0) { bt0.g.position.set(player.pos.x + 1.6, 0, player.pos.z - 1.9); bt0.g.rotation.y = Math.PI; }   // Beto aparece al lado (no vuela desde lejos)
      if (jump) { const ddx = -3 - player.pos.x, ddz = 130 - player.pos.z; player.yaw = Math.atan2(-ddx, -ddz); player.pitch = 0; }   // mirando hacia donde viene el bus (sin giro brusco)
      setBars(true);                          // v76: franjas de cine (los subtítulos suben sobre ellas)
      if (ro && ro.g.parent) { ro.script = null; ro.path = null; if (dR > 6) ro.g.position.set(player.pos.x + 1.5, 0, player.pos.z - 1.4); ro.frozen = true; ro.setExpression('scared'); }   // Rosa se queda junto a Fede, asustada
      cut = { t0: performance.now(), last: performance.now(), tt: 0, ev: {}, yaw: player.yaw, pitch: player.pitch, roll: 0, camY: 1.65, shake: 0, shadows: [], sparks: 0, fireOn: false, boom: -1 };
      objectiveSet('¿Qué es ese ruido?');
      const b = npcByName('Don Beto');
      if (b) { b.script = null; b.path = null; b.frozen = true; b.panic = false; b.turn = false; cut.bs = { x: b.g.position.x, z: b.g.position.z }; }
    }

    function camLook(tx, ty, tz, k, dt) {
      const dx = tx - player.pos.x, dz = tz - player.pos.z, dy = ty - cut.camY, d = Math.hypot(dx, dz) || 1;
      cut.yaw += wrapA(Math.atan2(-dx, -dz) - cut.yaw) * Math.min(1, dt * k);
      cut.pitch += (Math.atan2(dy, d) - cut.pitch) * Math.min(1, dt * k);
    }
    function applyCam() {
      const sh = cut.shake, jx = (Math.random() - 0.5) * sh * 0.18, jy = (Math.random() - 0.5) * sh * 0.18;
      G.camera.rotation.order = 'YXZ';
      G.camera.rotation.set(cut.pitch + jy * 0.4, cut.yaw + jx * 0.4, cut.roll);
      G.camera.position.set(player.pos.x + jx, cut.camY + jy, player.pos.z);
      camClearNpcs(player.pos.x, player.pos.z, 0.9);   // v85
      player.yaw = cut.yaw; player.pitch = cut.pitch;
    }

    function busTick(nowT, p) {
      if (!cut) return;
      const A = busAssets, dt = Math.min(0.05, (nowT - cut.last) / 1000); cut.last = nowT;
      cut.tt = (cut.tt || 0) + dt; const t = cut.tt;      // v76: reloj propio (se detiene con la pausa)
      const ev = (k, at, fn) => { if (t >= at && !cut.ev[k]) { cut.ev[k] = 1; fn(); } };
      const b = npcByName('Don Beto');

      // ---------- fuego, humo y luz (después del choque) ----------
      if (cut.fireOn) {
        const ft = t - 4.3, grow = Math.min(1, 0.25 + ft / 3.3) * (cut.boom >= 0 ? 1.5 : 1);
        A.flames.forEach((f, i) => { f.g.visible = true; f.g.scale.setScalar(grow); f.update(t + i * 0.83); });   // v154: fuego realista (el mismo de la avenida)
        A.smoke.forEach((m, i) => { const ph = ((t * 0.9 + i * 0.65) % 6) / 6; m.visible = true; m.position.set(WRECK.x - 3 + (i % 5) * 1.5 + ph * 2, 2 + ph * 9, WRECK.z + ((i * 7) % 3 - 1) + ph * 1.5); const sc = 0.9 + ph * 3.4; m.scale.set(sc, sc, sc); m.material.opacity = 0.55 * (1 - ph); });
        A.light.intensity = (cut.boom >= 0 ? (t - cut.boom < 1.6 ? 9 : 4.5) : 2.4) + Math.sin(t * 13) * 0.6 + Math.random() * 0.5;
      }
