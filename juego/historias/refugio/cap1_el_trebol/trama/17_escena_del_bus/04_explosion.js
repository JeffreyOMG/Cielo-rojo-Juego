// ═══ CAP 1 · TRAMA · escena_del_bus · 04/05 ═══ contiene: age, s1, s2, lt, life, ws, k, u ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      // ---------- explosión ----------
      if (cut.boom >= 0) {
        const age = t - cut.boom;
        const s1 = 1 + 14 * Math.min(1, age / 0.9); A.fireball.scale.set(s1, s1 * 0.85, s1); A.fireball.material.opacity = Math.max(0, 0.95 - age / 1.5);   // v157: más grande y dura más
        const s2 = 0.6 + 6 * Math.min(1, age / 0.55); A.core.scale.set(s2, s2, s2); A.core.material.opacity = Math.max(0, 1 - age / 0.45);
        if (age > 1.6) A.fireball.visible = A.core.visible = false;
        A.debris.forEach((d) => { if (d.m.position.y > 0.1 || d.v.y > 0) { d.v.y -= 22 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 5; d.m.rotation.z += dt * 4; if (d.m.position.y < 0.1) { d.m.position.y = 0.1; d.v.set(0, 0, 0); } } });
      }
      cut.shake = Math.max(0, cut.shake - dt * 1.1);
      colTick(t, dt);   // v157: escombros, polvo y chispas
      // ---------- Beto: flota, se abre y se deshace; nace una sombra ----------
      if (cut.ringOn && !cut.burst) cut.shadows.forEach((sd) => { if (sd.ringAng === undefined) return; sd.ringAng += dt * 0.45; const sx = BETO_SPOT.x + Math.cos(sd.ringAng) * 2.0, sz = BETO_SPOT.z + Math.sin(sd.ringAng) * 2.0; sd.g.position.x = sx; sd.g.position.z = sz; sd.g.rotation.y = Math.atan2(BETO_SPOT.x - sx, BETO_SPOT.z - sz); });
      if (cut.jumpDone && b && b.g.visible && !cut.lev && !cut.burst) {   // v76: Don Beto herido: encorvado, apoyado en la pierna lastimada
        b.g.rotation.order = 'YXZ'; b.g.rotation.x = 0.4 + Math.sin(t * 7) * 0.02; b.g.position.y = -0.14;
        b.legs[0].rotation.x = -0.55; b.legs[1].rotation.x = 0.25;
        b.arms[0].rotation.x = -0.75; b.arms[0].rotation.z = -0.25; b.arms[1].rotation.x = -0.35; b.arms[1].rotation.z = 0.3;
      }
      if (cut.lev && !cut.burst) {
        if (b && !cut.levInit) { cut.levInit = 1; b.g.rotation.x = 0; b.legs.forEach((l) => { l.rotation.x = 0; }); }
        const lt = Math.min(1, (t - cut.levT) / 2.6), e = lt * lt * (3 - 2 * lt), hh = 3.3 * e;
        if (b) { b.frozen = true; b.g.position.set(BETO_SPOT.x, hh, BETO_SPOT.z); b.g.rotation.y += dt * (1 + 3 * e); b.arms.forEach((a) => { a.rotation.x = -2.7; }); const jit = t > cut.levT + 1.4 ? (t - cut.levT - 1.4) * 0.12 : 0; b.g.scale.set(1 + (Math.random() - 0.5) * jit, 1 + (Math.random() - 0.5) * jit * 1.6, 1 + (Math.random() - 0.5) * jit); }
        A.beam.visible = true; A.beam.position.set(BETO_SPOT.x, 6, BETO_SPOT.z); const pu = 1 + 0.3 * Math.sin(t * 14); A.beam.scale.set(pu, 1, pu);
        A.bLight.position.set(BETO_SPOT.x, 1.5, BETO_SPOT.z); A.bLight.intensity = 2 + 5 * e + Math.sin(t * 20);
        if (t > cut.levT + 1.4) { const rs = 0.3 + (t - cut.levT - 1.4) * 1.8; A.rays.visible = true; A.rays.position.set(BETO_SPOT.x, hh + 1.2, BETO_SPOT.z); A.rays.scale.set(rs, rs, rs); A.rays.rotation.y += dt * 6; A.rays.rotation.z += dt * 3; }
      }
      if (cut.burst) {
        const life = t - cut.burstT;
        A.burst.forEach((q) => { if (!q.m.visible) return; q.v.y -= 6 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 6; const sc = Math.max(0, 1 - life / 1.9); q.m.scale.setScalar(sc); if (sc <= 0) q.m.visible = false; });
        const ws = 1 + 11 * Math.min(1, life / 1.2); A.wave.scale.set(ws, ws, ws); A.wave.material.opacity = Math.max(0, 0.8 - life / 1.3); if (life > 1.4) A.wave.visible = false;
        A.bLight.intensity = Math.max(0, 9 - life * 7);
      }
      if (cut.born) {
        const k = Math.min(1, (t - cut.bornT) / 1.8), sc = cut.bornFull * (k * (2 - k));
        cut.born.g.scale.setScalar(Math.max(0.02, sc)); cut.born.g.position.y = -(1 - k) * 1.2;
        if (k >= 1) { cut.born.g.position.y = 0; cut.born.frozen = false; cut.born = null; }
      }

      // ---------- vidrios de la vitrina ----------
      if (cut.shardsOn) A.shards.forEach((q) => { if (!q.m.visible || q.v.lengthSq() === 0) return; q.v.y -= 14 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 6; q.m.rotation.z += dt * 4; if (q.m.position.y < 0.12) { q.m.position.y = 0.12; q.v.set(0, 0, 0); } });
      // ---------- Beto salta al otro lado del bus ----------
      if (cut.jump && !cut.jumpDone && b) {
        const u = Math.min(1, (t - cut.jumpT) / 1.0);
        b.g.position.set(cut.bs.x + (BETO_SPOT.x - cut.bs.x) * u, 8.8 * u * (1 - u), cut.bs.z + (BETO_SPOT.z - cut.bs.z) * u);
        b.g.rotation.y = Math.atan2(BETO_SPOT.x - cut.bs.x, BETO_SPOT.z - cut.bs.z); b.arms.forEach((a) => { a.rotation.x = -2.4; });
        if (u >= 1) { cut.jumpDone = true; b.g.position.set(BETO_SPOT.x, 0, BETO_SPOT.z); b.g.rotation.y = Math.PI; b.arms.forEach((a) => { a.rotation.x = 0; }); b.speed = 0; b.setExpression('scared'); tone(70, .3, .12, 'square'); }
      }
      if (phase === 'busCut') {
        // ---------- guion ----------
        if (t < 3.8 && (nowT - (cut.engT || 0)) > 120) { cut.engT = nowT; tone(65 + t * 22, .16, .045, 'sawtooth'); }
        // v117 · guion nuevo: el bus nos tumba · negro · despertamos · Beto atrapado · fuego · las sombras matan a todos · persecución
        ev('l1', 0.2, () => say('DON BETO', '¿Escuchás eso…? Viene algo, y muy rápido.', 2400, '#ffd6a5'));
        ev('bus', 0.5, () => { A.bus.visible = true; });
        ev('l2', 1.9, () => say('FEDE', '¡CUIDADO! ¡Un bus!', 1500, '#e6d3ff'));
        ev('skid', 2.5, () => { tone(1150, .9, .07, 'sawtooth'); setTimeout(() => tone(820, .7, .06, 'sawtooth'), 220); say('DON BETO', '¡NO FRENA! ¡AGACHATE!', 1500, '#ffb4a8'); });
        ev('crash', 4.1, () => {
          tone(60, .6, .22, 'square'); setTimeout(() => tone(180, .3, .12, 'sawtooth'), 60); setTimeout(() => tone(90, .5, .1, 'square'), 200);
          cut.shake = 2.6; cut.knock = t;                                                // la onda del choque nos tumba
          world.colliders.push({ minX: -13.6, maxX: -4.6, minZ: 161.9, maxZ: 164.3 });     // el bus clavado en la farmacia
          world.colliders.push({ minX: -4.6, maxX: 14.0, minZ: 163.4, maxZ: 165.4 });      // muro de fuego: la avenida queda partida en dos
          (window.PHARM_GLASS || []).forEach((g) => { g.visible = false; });             // la vitrina estalla
          A.shards.forEach((q) => { q.m.visible = true; q.m.position.set(-13.3, 0.7 + Math.random() * 1.8, 161.9 + Math.random() * 2.2); q.v.set((Math.random() - 0.35) * 9, 2 + Math.random() * 5, (Math.random() - 0.5) * 6); });
          colCrash();   // v157: la fachada revienta
          cut.shardsOn = true; flashEl.style.transition = 'opacity .05s'; flashEl.style.opacity = 0.8; setTimeout(() => { flashEl.style.transition = 'opacity .5s'; flashEl.style.opacity = 0; }, 120);
        });
        ev('fire', 4.4, () => { cut.fireOn = true; });
        ev('col1', 4.5, () => colCollapse(1));    // v157: se cae un pedazo de la fachada y el cartel
        ev('col2', 8.4, () => colCollapse(2));    // …y otro más cuando despertamos
        ev('black', 4.75, () => {            // nos desmayamos: pantalla en negro, zumbido en los oídos
          fadeEl.style.transition = 'opacity .3s'; fadeEl.style.opacity = 1;
          try { const c = G.renderer.domElement; c.style.transition = 'none'; c.style.filter = 'blur(9px)'; } catch (e) {}
          tone(2900, 2.6, .03, 'sine'); setTimeout(() => tone(2400, 2.0, .02, 'sine'), 500);
        });
        ev('rig', 5.3, () => { rigWreck(); objectiveSet('…'); });
        ev('wake', 7.6, () => {              // despertamos aturdidos: vista borrosa que se aclara de a poco
          fadeEl.style.transition = 'opacity 3.2s'; fadeEl.style.opacity = 0;
          try { const c = G.renderer.domElement; c.style.transition = 'filter 5s ease-out'; c.style.filter = 'blur(0px)'; } catch (e) {}
          tone(55, .2, .13, 'sine'); setTimeout(() => tone(55, .2, .12, 'sine'), 420); setTimeout(() => tone(55, .2, .1, 'sine'), 840);
          say('DON BETO', '¡Fede…! ¡FEDE! ¿Estás… bien…?', 2600, '#ffd6a5');
          objectiveSet('Beto está atrapado bajo los escombros. ¡Ayudalo!');
        });
        ev('w2', 9.0, () => say('FEDE', 'Ugh… ¿qué…? ¡Beto!', 1800, '#e6d3ff'));
        ev('up', 10.0, () => {               // nos incorporamos y vamos hasta Beto
          cut.up = true;
          const B = BETO_SPOT, dx = player.pos.x - B.x, dz = player.pos.z - B.z, dl = Math.hypot(dx, dz) || 1;
          cut.mv = { t0: t, dur: 1.7, fx: player.pos.x, fz: player.pos.z, tx: B.x + dx / dl * 1.7, tz: B.z + dz / dl * 1.7 };
        });
        ev('l3', 11.6, () => say('DON BETO', '¡Mi pierna! ¡Está atrapada! ¡No puedo moverla!', 2400, '#ffb4a8'));
        ev('pull1', 13.4, () => { cut.pull = true; say('FEDE', '¡Aguantá! ¡Yo te saco!', 1700, '#e6d3ff'); });
        ev('pull2', 15.0, () => say('FEDE', '¡Vamos… vamos…!', 1500, '#e6d3ff'));
        ev('pull3', 17.0, () => say('FEDE', '¡NO SE MUEVE!', 1500, '#e6d3ff'));
        ev('pullEnd', 17.4, () => { cut.pull = false; tone(150, .5, .1, 'square'); });
        ev('l4', 17.8, () => say('DON BETO', 'Es inútil, Fede… pesa una tonelada.', 2200, '#ffd6a5'));
        ev('l5', 19.8, () => say('DON BETO', 'Escuchame… andate. Salvate vos.', 2200, '#ffd6a5'));
        ev('l6', 21.8, () => say('FEDE', 'No… ¡no te voy a dejar acá!', 1900, '#e6d3ff'));
        ev('l7', 23.5, () => { say('DON BETO', '¡Llevale la medicina a Benja! ¡ANDATE, FEDE!', 2400, '#ffb4a8'); tone(500, .15, .08, 'square'); });
        ev('boom', 25.6, () => {             // el bus explota
          cut.boom = t; cut.shake = 3.4; cut.roll = 0.26; colBoom(); colCollapse(3);   // v157: onda de choque, chispas y más derrumbe
          A.fireball.visible = A.core.visible = true; A.fireball.position.set(WRECK.x, 2, WRECK.z); A.core.position.set(WRECK.x, 2, WRECK.z);
          A.debris.forEach((d, i) => { d.m.visible = true; d.m.position.set(WRECK.x + (i % 4 - 1.5), 1.6, WRECK.z + ((i >> 2) - 1.5)); d.v.set((Math.random() - 0.5) * 16, 6 + Math.random() * 7, (Math.random() - 0.5) * 16); });
          A.charred.forEach((m) => { m.material = Toon.mat(0x1b1613); });
          tone(40, 1.3, .26, 'sawtooth'); setTimeout(() => tone(75, .9, .2, 'square'), 40); setTimeout(() => tone(130, .6, .14, 'sawtooth'), 120);
          flashEl.style.transition = 'opacity .05s'; flashEl.style.opacity = 1;
          setTimeout(() => { flashEl.style.transition = 'opacity 1.2s'; flashEl.style.opacity = 0; }, 140);
          scream();
        });
        ev('pop1', 26.5, () => { tone(70, .7, .2, 'sawtooth'); cut.shake = Math.max(cut.shake, 1.6); colSparks(WRECK.x + 1, 2.0, WRECK.z, 18, 8); colDust(WRECK.x, 1.0, WRECK.z, 3, true); });   // v157: explosiones secundarias (el tanque)
        ev('pop2', 27.4, () => { tone(55, .9, .22, 'square'); cut.shake = Math.max(cut.shake, 1.9); colSparks(WRECK.x - 1, 2.4, WRECK.z + 1, 24, 9); });
        ev('l8', 26.8, () => say('FEDE', '¡Dios mío…! ¡Todo se está quemando!', 2200, '#e6d3ff'));
        ev('l9', 29.5, () => { say('FEDE', 'La farmacia… quedó destruida…', 2200, '#e6d3ff'); objectiveSet('Todo está en llamas y la farmacia quedó destruida. Algo se acerca entre el humo…'); });
        ev('vic', 28.8, () => spawnVictims());
        ev('shadows', 31.0, () => {
          say('DON BETO', 'Fede… hay algo en el humo… ¡SOMBRAS!', 2600, '#ffb4a8');
          startMassacre([[-4, 196], [-8.5, 198], [-12, 194], [-1.5, 193], [-10, 200]]);
          if (b) b.setExpression('scared');
        });
        ev('l10', 33.2, () => say('FEDE', '¡Están matando a todos…! ¡Corran!', 2000, '#e6d3ff'));
        ev('wave2', 34.2, () => startMassacre([[-15.5, 190], [-6, 189], [-13, 192]]));
        ev('l11', 37.8, () => say('FEDE', '¡No… no…!', 1500, '#e6d3ff'));
        ev('back', 39.0, () => {             // Fede retrocede, empujado por el miedo (se aleja de Beto)
          const B = BETO_SPOT; cut.mv = { t0: t, dur: 1.6, fx: player.pos.x, fz: player.pos.z, tx: B.x + 1.8, tz: B.z - 5.9 };
          say('DON BETO', '¡CORRÉ, FEDE! ¡NO ME ESPERES!', 2200, '#ffb4a8'); scream(); toBeto();
        });
        ev('ring', 41.0, () => { cut.ringOn = true; });
        ev('lev', 42.0, () => { cut.trap = false; cut.lev = true; cut.levT = t; if (b) b.g.rotation.set(0, cut.trapH, 0, 'YXZ'); tone(120, 2.6, .09, 'sine'); setTimeout(() => tone(240, 2.2, .07, 'sine'), 400); });
        ev('l12', 42.9, () => { say('DON BETO', '¡AAAH! ¡FEDE…! ¡ALGO ME…!', 1900, '#ffb4a8'); scream(); });
        ev('l13', 43.5, () => say('FEDE', '¡NOOO! ¡BETOOO!', 1900, '#e6d3ff'));
        ev('burst', 44.7, () => {          // Beto se abre y se deshace
          cut.burst = true; cut.burstT = t; cut.ringOn = false; cut.shake = 1.6;
          if (b) { b.g.visible = false; b.g.position.y = -60; b.g.scale.set(1, 1, 1); }
          A.beam.visible = false; A.rays.visible = false; A.bLight.intensity = 9;
          A.burst.forEach((q) => { q.m.visible = true; q.m.scale.setScalar(1); q.m.position.set(BETO_SPOT.x, 3.5, BETO_SPOT.z); q.v.set((Math.random() - 0.5) * 10, 2 + Math.random() * 7, (Math.random() - 0.5) * 10); });
          A.wave.visible = true; A.wave.position.set(BETO_SPOT.x, 0.08, BETO_SPOT.z);
          tone(50, 1.0, .22, 'sawtooth'); setTimeout(() => tone(900, .5, .08, 'sawtooth'), 80); scream();
          flashEl.style.transition = 'opacity .05s'; flashEl.style.opacity = 0.7;
          setTimeout(() => { flashEl.style.transition = 'opacity .9s'; flashEl.style.opacity = 0; }, 120);
        });
        ev('born', 45.5, () => {           // de Beto nace una sombra
          const sh = Characters.makeShadow(G.scene, npcs, BETO_SPOT.x, BETO_SPOT.z); cut.shadows.push(sh);
          cut.bornFull = sh.g.scale.x || 1.62; sh.g.scale.setScalar(0.02); sh.frozen = true; cut.born = sh; cut.betoShadow = sh; cut.bornT = t;
          tone(90, 1.8, .1, 'sine'); notify('De Don Beto nace una sombra…', 3500);
        });
        ev('l14', 46.5, () => say('FEDE', '…Beto…', 1600, '#e6d3ff'));
        ev('l15', 48.0, () => say('FEDE', 'Esa sombra… tiene la forma de Beto.', 2600, '#e6d3ff'));
        ev('run', 50.0, () => { clearBlur(); startRun(); });
        wreckTick(t, dt, b); massTick(t, nowT);

        // ---------- bus en movimiento ----------
        if (t >= 0.5) {
          const pose = busPose(Math.min(t - 0.5, 3.6));
          A.bus.position.set(pose.x, 0, pose.z); A.bus.rotation.y = pose.yaw; A.body.rotation.z = pose.roll; A.body.position.y = pose.y;
          if (cut.boom >= 0) { A.body.scale.x = 0.45; A.body.position.y = 0.7; }   // tras la explosión queda bajo: se ve a Beto por encima
        }
        // ---------- cámara ----------
        let look = [-3, 1.6, 130];
        const B = BETO_SPOT, alive = (cut.vic || []).filter((v) => !v.dead);
        if (t >= 0.9 && t < 2.9) { const pose = busPose(Math.min(t - 0.5, 3.6)); look = [pose.x, 1.5, pose.z]; }
        else if (t >= 2.9 && t < 3.8 && b) look = [b.g.position.x, b.g.position.y + 1.2, b.g.position.z];
        else if (t >= 3.8 && t < 7.6) look = [WRECK.x, 1.7, WRECK.z];
        else if (t >= 7.6 && t < 9.0) look = [WRECK.x, 5.0, WRECK.z];                                   // despertamos mirando el cielo y el humo
        else if (t >= 9.0 && t < 25.0) look = [B.x, cut.up ? 0.55 : 0.3, B.z];                          // Beto atrapado
        else if (t >= 25.0 && t < 27.0) look = [WRECK.x, 2.4, WRECK.z];                                 // explota el bus
        else if (t >= 27.0 && t < 29.8) look = [-12.5, 2.6, 163.5];                                     // la farmacia destruida
        else if (t >= 29.8 && t < 39.0) {                                                              // los vecinos y las sombras, del otro lado del fuego
          const m = alive.length ? alive.reduce((a, v) => [a[0] + v.g.position.x / alive.length, a[1] + v.g.position.z / alive.length], [0, 0]) : [-3, 177];
          look = [m[0], 1.4, m[1]];
        }
        else if (t >= 39.0) look = [B.x, 1.6 + (cut.lev && b && b.g.visible ? Math.max(0, b.g.position.y) * 0.85 : 0), B.z];
        const tgtY = t < 4.1 ? 1.65 : (t < 10.0 ? 0.32 : 1.62);                                        // en el piso hasta que nos levantamos
        const rate = (t >= 4.1 && t < 4.7) ? 9 : (t >= 10.0 && t < 12 ? 1.8 : 1.5);
        cut.camY += (tgtY - cut.camY) * Math.min(1, dt * rate);
        camLook(look[0], look[1], look[2], t < 0.9 ? 2.5 : (t >= 4.1 && t < 9 ? 1.6 : 5), dt);
        cut.roll *= Math.max(0, 1 - dt * 2.2);
        if (t >= 4.1 && t < 10.0) cut.roll = (t < 4.7 ? Math.min(0.55, (t - 4.1) * 1.4) : 0.55) + Math.sin(t * 1.3) * 0.04;     // tirados de costado
        applyCam();
      }
      if (phase === 'runCar') runTick(nowT, p, dt);
      if (phase === 'busEnd') endTick(nowT, dt);
    }

