// ═══ CAP 2 · TRAMA · decision · 04/05 (parte 2) ═══ contiene: bridgeScene (final «salir»: 40 minutos después, llegada al puente trabado, sin gasolina, bajan y plano abierto del paisaje) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Final «salir de la ciudad» (v144). Todo con cámara exterior (S.cam). El puente se arma detrás del negro (world.bridge.show()).
    // ============================================================
    async function bridgeScene() {
      const BRG = world.bridge.show(), BX = BRG.x, BZ = BRG.z, THREEc = G.camera;
      engineLevel(0); radioLevel(0); R.radio = false; R.vt = 0; R.v = 0; S.turning = null; S.approach = false;
      // ---- negro con el rótulo del tiempo ----
      fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1;
      fadeEl.innerHTML = '<div style="font:700 clamp(14px,2vw,22px) Arial,sans-serif;letter-spacing:.4em;opacity:.55">REFUGIO YA · CAPÍTULO 2</div>' +
        '<div style="margin-top:18px;font:900 clamp(34px,7vw,92px) Impact,Arial Black,sans-serif;letter-spacing:.08em;color:#f4efe2;text-shadow:0 4px 0 #000">DESPUÉS DE 40 MINUTOS…</div>';
      // la camioneta reaparece lejos, camino al puente (por la derecha, a unos 200 m)
      car.position.set(BRG.laneX, 0, BRG.startZ); R.th = -Math.PI; car.rotation.y = R.th; R.look = 0;
      const people = (truck.userData && truck.userData.people) || [];
      people.forEach((p) => { p.visible = true; });
      world.fog.near = 40; world.fog.far = 340; G.camera.far = 900; G.camera.updateProjectionMatrix();   // se ve el valle y las montañas
      head.intensity = 1.5; head.visible = true;
      // cámara fija a un costado del camino, mirando a la camioneta que llega
      const cam = { x: BX - 10.5, y: 2.1, z: BRG.stopZ + 20, tx: BRG.laneX, ty: 1.4, tz: BRG.startZ, fov: 58 };
      let lookAtCar = true, stopped = false;
      S.cam = (dt) => {
        if (lookAtCar) { cam.tx = car.position.x; cam.ty = 1.5; cam.tz = car.position.z; }
        G.camera.fov += (cam.fov - G.camera.fov) * Math.min(1, dt * 2); G.camera.updateProjectionMatrix();
        G.camera.position.set(cam.x, cam.y, cam.z); G.camera.lookAt(cam.tx, cam.ty, cam.tz);
        player.pos.set(cam.x, 0, cam.z); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
        if (BRG.fill) BRG.fill.position.set(car.position.x - 3, 5, car.position.z);
      };
      S.cam(0.016);
      await sleep(3.8);
      fade(0, 2.2); setTimeout(() => { fadeEl.innerHTML = ''; }, 2500); setPhase('c2_end', 0.98);
      objectiveSet('Llegaron al puente.');
      tone(180, .5, .07, 'sawtooth'); engineLevel(5); R.vt = 6.2;
      await sleep(3.5);
      // ---- se acercan: el atasco es enorme ----
      await talk('LAURA', 'Fede… mirá el puente. Está lleno de carros.', 3200);
      await talk('FEDE', 'Todos tuvieron la misma idea.', 2400);
      await until(() => car.position.z <= BRG.stopZ + 4.2);
      R.vt = 0; stopped = true;
      await until(() => R.v < 0.05);
      // ---- se queda sin gasolina ----
      R.fuel = true; await sleep(0.4);
      for (let i = 0; i < 4; i++) { engineLevel(i % 2 ? 1 : 4); head.intensity = i % 2 ? 0.3 : 1.6; tone(90 - i * 9, 0.25, 0.09, 'sawtooth'); await sleep(0.35); }
      engineLevel(0); head.intensity = 0; dome.intensity = 0.15; tone(60, 0.9, 0.1, 'triangle'); lookAtCar = true;
      cam.fov = 48;
      await sleep(1.3);
      await talk('FEDE', 'No… no, no. Ahora no.', 2200);
      await talk('LAURA', 'Se acabó la gasolina, Fede.', 2400);
      await talk('BENJA', 'Papá… ¿y ahora qué hacemos?', 2600);
      await talk('FEDE', 'Bajemos. El puente está ahí… lo cruzamos a pie.', 3400);
      // ---- bajan de la camioneta ----
      tone(150, 0.12, 0.12, 'square'); await sleep(0.25); tone(110, 0.18, 0.12, 'square');
      people.forEach((p) => { p.visible = false; });
      const cx = car.position.x, cz = car.position.z, fam = [];
      const mkp = (name, dx, dz, o) => { const n = new NPC(G.scene, Object.assign({ name, x: cx + dx, z: cz + dz, yaw: Math.PI, expr: 'scared' }, o)); n.frozen = false; npcs.push(n); fam.push(n); return n; };
      const fede = mkp('Fede', -2.1, -0.9, { shirt: 0x5a6fa8, pants: 0x2d3040, skin: 0xe0a074, hair: 'short', hairColor: 0x2a1c12 });
      const laura = mkp('Laura', -2.2, 0.5, { shirt: 0xf7f5f2, pants: 0x5a7db0, skin: 0xf3d9c4, hair: 'long', hairColor: 0x7b4a2e });
      const benja = mkp('Benja', -1.4, 1.5, { shirt: 0xf2d04a, pants: 0x9cc7ee, skin: 0xf0b090, hair: 'short', hairColor: 0x7b4a2e, scale: 0.72 });
      // caminan por la banquina izquierda, entre los carros, hacia el puente
      const wx = BX - 7.3;
      fede.script = { x: wx, z: cz - 6 }; laura.script = { x: wx + 0.9, z: cz - 5 }; benja.script = { x: wx + 0.4, z: cz - 3.8 };
      fam.forEach((n) => { n.speed = 1.25; });
      await sleep(1.2);
      fam.forEach((n) => { if (n.setExpression) n.setExpression('neutral'); });
      lookAtCar = false;
      // cámara: los sigue de cerca y luego sube y se abre (zoom out) para mostrar las afueras
      const follow = { t: 0 };
      cam.x = cx - 9; cam.y = 1.7; cam.z = cz + 9; cam.fov = 46;
      let T2 = 0;
      S.cam = (dt) => {
        T2 += dt;
        const k = Math.min(1, T2 / 14), e = k * k * (3 - 2 * k);                      // 0 → 1 en 14 s, suave
        const fx = (fede.g.position.x + laura.g.position.x) / 2, fz = fede.g.position.z - 1;
        const ex = BX - 30 - 25 * e, ey = 1.7 + 62 * e, ez = fz + 12 + 120 * e;        // sube y se aleja hacia atrás
        cam.x += (ex - cam.x) * Math.min(1, dt * 3); cam.y += (ey - cam.y) * Math.min(1, dt * 3); cam.z += (ez - cam.z) * Math.min(1, dt * 3);
        cam.tx += ((fx * (1 - e) + BX * e) - cam.tx) * Math.min(1, dt * 3);
        cam.ty += (((1.4 * (1 - e)) + 6 * e) - cam.ty) * Math.min(1, dt * 3);
        cam.tz += (((fz) * (1 - e) + (BZ - 110) * e) - cam.tz) * Math.min(1, dt * 3);
        cam.fov += ((46 - 12 * e) - cam.fov) * Math.min(1, dt * 2);                      // zoom: el lente se cierra mientras se abre el paisaje
        G.camera.fov = cam.fov; G.camera.updateProjectionMatrix();
        G.camera.position.set(cam.x, cam.y, cam.z); G.camera.lookAt(cam.tx, cam.ty, cam.tz);
        player.pos.set(cam.x, 0, cam.z); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
        if (BRG.fill) BRG.fill.position.set(fx - 1, 5, fz);
      };
      cam.tx = fede.g.position.x; cam.ty = 1.4; cam.tz = fede.g.position.z;
      setPhase('c2_end', 0.99);
      await sleep(2.2);
      await talk('LAURA', 'Agarrá fuerte a Benja… y no soltés la linterna.', 3000);
      await sleep(5.2);
      // ---- fin: el río, el bosque y las montañas, oscuros ----
      fade(1, 3.0); await sleep(3.4);
      S.cam = null;
      engineLevel(0); radioLevel(0);
      window.STORY_PROGRESS = 1; window.__ENDING = true;
      objectiveSet('FIN DEL CAPÍTULO 2');   // el menú detecta este texto y muestra la pantalla de fin
    }
