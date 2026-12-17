// ═══ CAP 1 · TRAMA · linternas_y_escape_bodega · 03/05 ═══ contiene: guardFight, gun, sh, mp, fall, revealExit, HIDE, shadowsBurst ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    async function guardFight(g) {
      if (!g || !g.g.parent) return;
      g.script = null; g.path = null; g.turn = false; g.frozen = false; g.setExpression('angry');
      if (g._torch) g._torch.visible = false;
      const gun = makeHeldPistol(); g.arms[1].add(gun); g.armPose = -1.45; NIGHT.fightOn = true;   // saca la pistola y apunta
      const sh = Characters.makeShadow(G.scene, npcs, 0, 10.3); sh.scripted = true; sh.solidWalk = true; NPC.colliders = world.colliders;   // v104: entra por la puerta (antes nacía pegada a la pared del frente)
      g.g.rotation.y = Math.atan2(sh.g.position.x - g.g.position.x, sh.g.position.z - g.g.position.z);
      say('GUARDIA PÉREZ', '¡Atrás! ¡Alto o disparo!', 1800, '#c9f7d6'); await delay(1500);
      sh.goTo(0, 12.4, 3.4, () => sh.goTo(g.g.position.x, g.g.position.z - 1.3, 2.6));   // v104: entra por la puerta y recién ahí va hacia el guardia
      const mp = new THREE.Vector3(), tp = new THREE.Vector3();
      for (let k = 0; k < 6; k++) {                // v55 · 6 disparos DE VERDAD: fogonazo, trazadora, casquillo, impacto en el pecho de la sombra y la sombra se sacude
        g.g.rotation.y = Math.atan2(sh.g.position.x - g.g.position.x, sh.g.position.z - g.g.position.z);   // sigue apuntándole
        g.g.updateMatrixWorld(true);
        tone(520 - k * 25, .07, .2, 'square'); tone(110, .1, .24, 'sawtooth');
        g.armPose = -1.78; gun.userData.muzzle.visible = true; flashEl.style.opacity = .45;
        gun.userData.tip.getWorldPosition(mp);
        tp.set(sh.g.position.x + (Math.random() - 0.5) * 0.25, 1.15 + Math.random() * 0.7, sh.g.position.z + (Math.random() - 0.5) * 0.15);
        fxTracer(mp, tp); fxImpact(tp); fxCasing(mp.clone().setY(mp.y - 0.02), g.g.rotation.y);
        if (sh.hit) sh.hit();
        sh.speed = 1.2; setTimeout(() => { if (sh.g.parent && !sh.carry) sh.speed = 2.4; }, 220);   // cada bala la frena un instante
        setTimeout(() => { g.armPose = -1.45; gun.userData.muzzle.visible = false; flashEl.style.opacity = 0; }, 80);
        await delay(380);
      }
      say('GUARDIA PÉREZ', '¡Le pegué! ¡Le pegué y no se cae!', 2600, '#ffb4a8'); await delay(1500);
      g.setExpression('scared'); g.armPose = null; g.arms[1].remove(gun); g.frozen = true; scream();
      NIGHT.gun = makePistol(g.g.position.x + 0.55, g.g.position.z + 0.25);                 // suelta el arma: cae al piso
      { const gy0 = 1.0, y1 = NIGHT.gun.position.y, t0 = performance.now(), gn = NIGHT.gun; gn.position.y = gy0;
        const fall = () => { const u = Math.min(1, (performance.now() - t0) / 450); gn.position.y = y1 + (gy0 - y1) * (1 - u * u); if (u < 1) requestAnimationFrame(fall); else tone(260, .06, .1, 'square'); };
        requestAnimationFrame(fall); }
      say('GUARDIA PÉREZ', '¡AAAH! ¡Corran… corran!', 2200, '#ffb4a8');
      notify('Guardia Pérez soltó su pistola.', 3200); objectiveSet('Tomá la pistola del guardia ({interact}) y salí por la puerta del callejón.');
      // v115 · al guardia NO se lo llevan: la sombra lo hiere de un zarpazo, él queda tendido en el piso, avisa de la pistola y muere
      sh.script = null; sh.speed = 0; sh.attacking = true;
      await delay(700);
      sh.attacking = false; tone(70, .6, .12, 'sawtooth');
      g.frozen = true; poseWrap(g); g._pose = 'fall'; g.setExpression('scared');          // cae herido
      sh.goTo(0, 12.4, 3.4, () => sh.goTo(0, 6, 3.4, () => vanish(sh)));                  // la sombra lo deja y se va a buscar a otros
      setTimeout(() => { if (sh.g.parent) vanish(sh); }, 4500);
      await delay(900);
      say('GUARDIA PÉREZ', '…cof… La pistola… tomen mi pistola… y salgan…', 3200, '#ffb4a8'); await delay(3600);
      say('GUARDIA PÉREZ', '…díganle a mi familia…', 2200, '#ffb4a8'); await delay(2400);
      g._pose = 'dead'; tone(110, .9, .08, 'sine');                                       // deja de moverse: muerto
      NIGHT.fightOn = false; NIGHT.guardDone = true;
    }
    function revealExit() {
      if (NIGHT.pileReady) return; NIGHT.pileReady = true; window.STORY_PROMPT = '';
      window.BODEGA_FX.reveal(); creak(); tone(120, .4, .1, 'square');
      say('FEDE', '¡Cedieron las cajas! ¡La puerta del callejón está libre!', 2600, '#e6d3ff');
      world.lockBackDoor(false); const hd = (world.doors || []).find(d => d.name === 'la puerta del callejón'); if (hd && !hd.open) world.toggleDoor(hd);
      spawnStreetPeople(); setTimeout(() => alleyPanic(1), 900);   // v157: la calle de afuera existe desde que se abre la puerta (antes aparecía recién al salir) y los del callejón ven lo que hay adentro y huyen
      objectiveSet('¡CORRÉ! Salí por la puerta del callejón con Don Beto.');
      setTimeout(shadowsBurst, 2600);
    }
    // v54 · ESCENA: las sombras entran a la bodega; Fede, Beto y Rosa se esconden detrás de los pallets del fondo
    //        y miran cómo se llevan a los demás y cómo el guardia dispara y suelta el arma.
    const HIDE = { x: 1.0, z: 20.35 };
    async function shadowsBurst() {
      if (phase === 'hideCut' || phase === 'shadowsIn') return;
      phase = 'hideCut'; NIGHT.t0 = performance.now(); clearInterval(NIGHT.pound); setTimeout(() => alleyPanic(2), 700);   // v157: segunda ola de vecinos que huyen del callejón
      window.__CUTSCENE = true; window.STORY_PROMPT = ''; window.__VEIL_MUL = 0.55;
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      const smashed = !!(window.BODEGA_FX && window.BODEGA_FX.smashSuper && window.BODEGA_FX.smashSuper());   // v104: las sombras revientan la barricada de cajas del súper ANTES de que se abra la puerta
      if (smashed) { tone(80, .5, .22, 'sawtooth'); setTimeout(() => tone(55, .45, .2, 'square'), 140); }
      setTimeout(() => { if (door && !door.open) world.toggleDoor(door); }, smashed ? 180 : 0);
      slam(); scream(); $('fearVignette').style.opacity = '1';
      setBars(true); setFlash(false);              // Fede apaga su linterna
      const beto = npcByName('Don Beto'), rosa = npcByName('Doña Rosa');
      say('DON BETO', '¡Se abrió la puerta! ¡Apaguen las linternas y escóndanse!', 2800, '#ffb4a8');
      RC.on = true; RC.p.set(player.pos.x, 1.65, player.pos.z); RC.y = RC.yT = 1.65; RC.way = []; RC.t = 0; RC.look.set(player.pos.x - 3, 1.2, player.pos.z);
      if (!(player.pos.z > 19.9 && player.pos.x > 1.5)) {   // lejos del fondo: corte rápido a la salida del callejón y desde ahí corre
        fadeEl.style.transition = 'opacity .45s'; fadeEl.style.opacity = 1; await delay(520);
        RC.p.set(4.6, 1.65, 20.4); RC.look.set(1, 1.2, 20.4); fadeEl.style.opacity = 0;
      }
      const crouch = (n, x, z) => {                // Beto y Rosa: sin linterna, agachados detrás de los pallets
        if (!n || !n.g.parent) return;
        n.script = null; n.path = null; n.turn = false; n.frozen = false; n.panic = false; n.armPose = null;
        if (n._torch) n._torch.visible = false;
        n.g.position.set(x, 0, z); n.g.rotation.y = Math.PI;
        poseWrap(n); n._pose = 'duck'; n.setExpression('scared');
      };
      crouch(beto, -0.4, 20.4); crouch(rosa, 2.4, 20.4);
      // v78: la cámara rodea los pallets/muebles (antes iba en línea recta y los atravesaba)
      await new Promise((res) => { RC.way = findPath(RC.p.x, RC.p.z, HIDE.x, HIDE.z); RC.onArrive = res; setTimeout(res, 7000); });
      RC.yT = 1.3; RC.look.set(HIDE.x, 1.25, 13); tone(70, .5, .08, 'sine');   // se agacha y se asoma por encima de los pallets
      say('FEDE', '…no respires. No te muevas.', 2400, '#e6d3ff');
