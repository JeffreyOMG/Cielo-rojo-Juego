// ═══ CAP 1 · TRAMA · guardado_y_reanudar · 01/01 ═══ contiene: CP_OF_PHASE, CP_RANK, STORY_CP, STORY_RESUME ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v82 · PUNTOS DE CONTROL (guardar / continuar)
    //  El menú guarda cada 5 s y al pausar `window.STORY_CP` (punto + munición). «CONTINUAR» llama a `window.STORY_RESUME(cp)`, que deja el
    //  mundo como estaba en ese punto. Puntos: calle (salió de la bodega) → farmacia (rumbo a la farmacia) → medicina (jarabe conseguido).
    //  Antes de la calle no hay punto: se retoma desde el inicio del capítulo. Si el estado no se puede reconstruir, devuelve false y el
    //  juego sigue desde el inicio (nunca queda bloqueado).
    // ============================================================
    const CP_OF_PHASE = { street: 'calle', toPharmacy: 'farmacia', pharmacyTalk: 'farmacia', pharmacy: 'farmacia', medTaken: 'medicina', leavePharmacy: 'medicina', medDone: 'medicina', busCut: 'medicina', runCar: 'medicina', busEnd: 'medicina' };
    const CP_RANK = { calle: 1, farmacia: 2, medicina: 3 };
    let lastCp = null;
    Object.defineProperty(window, 'STORY_CP', {
      configurable: true,
      get: () => {
        const id = CP_OF_PHASE[phase];
        if (id && (!lastCp || CP_RANK[id] > CP_RANK[lastCp.id])) lastCp = { id, mag: GUN.mag, reserve: GUN.reserve };
        else if (id && lastCp) { lastCp.mag = GUN.mag; lastCp.reserve = GUN.reserve; }   // la munición se conserva
        return lastCp;
      },
    });
    function resumePlace(x, z, lookX, lookZ) {
      player.pos.set(x, 0, z); if (player.vel) player.vel.set(0, 0, 0);
      player.yaw = Math.atan2(-(lookX - x), -(lookZ - z)); player.pitch = 0;
    }
    window.STORY_RESUME = (cp) => {
      try {
        if (!cp || !CP_RANK[cp.id]) return false;
        // ---- base: el mundo tal como queda al salir de la bodega ----
        entered = true; chaosDone = true; streetContinuationStarted = true; alarmStarted = true;
        if (alarmTimer) { clearInterval(alarmTimer); alarmTimer = null; }
        if (NIGHT.pound) { clearInterval(NIGHT.pound); NIGHT.pound = 0; }
        NIGHT.fightOn = false; NIGHT.follow = true;
        window.__CUTSCENE = false; window.PHONE_IS_OPEN = false; phoneOpen = false; modal = null; window.STORY_PROMPT = '';
        RC.on = false; setBars(false); fadeEl.innerHTML = ''; fadeEl.style.opacity = 0; window.__VEIL_MUL = undefined;
        ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez', 'Doña Rosa'].map(npcByName).forEach((n) => { if (n && n.g.parent) vanish(n); });   // v114: Doña Rosa tampoco
        if (NIGHT.gun) { G.scene.remove(NIGHT.gun); NIGHT.gun = null; }
        NIGHT.gunTaken = true; window.__HAS_PISTOL = true; window.GAME.hasPistol = true; showGunHUD();
        if (typeof cp.mag === 'number') GUN.mag = Math.max(0, Math.min(GUN.magMax, cp.mag));
        if (typeof cp.reserve === 'number') GUN.reserve = Math.max(0, cp.reserve);
        gunHudSet(GUN.mag, GUN.reserve);
        setNoSignal(false); setFlash(false); streetFireAtmosphere();
        window.__STORY_MED_MESSAGE = 'Benja está peor y tiene fiebre. ¿Podés conseguir medicamentos? No encuentro los que tenemos. ❤️';
        if (window.PHONE_CHAT_RECEIVE) window.PHONE_CHAT_RECEIVE(window.__STORY_MED_MESSAGE, { reply: 'Tranquila, ya voy a conseguir los medicamentos. Aguantá un poco.', answer: 'Por favor apurate… Benja tiene mucha fiebre. Te quiero ❤️', t: '09:04', tAns: '09:05' }, '09:03');
        const beto = npcByName('Don Beto'), rosa = npcByName('Doña Rosa');
        const near = (n, dx, dz) => { if (n && n.g.parent) { n.script = null; n.path = null; n.frozen = false; n._pose = null; n.g.rotation.x = 0; n.g.position.set(player.pos.x + dx, 0, player.pos.z + dz); n.setExpression('worried'); } };
        // ---- según el punto ----
        if (cp.id === 'calle') {
          resumePlace(2.5, 44.0, 0, 160);
          near(beto, 1.4, -1.6); near(rosa, -1.2, -2.2);
          phase = 'street';
          objectiveSet('Andá a la FARMACIA (cartel verde) con Don Beto. Necesitamos medicamentos para Benja.');
          startFollow(beto, 0); startFollow(rosa, 0.9);
          spawnStreetPeople();
        } else if (cp.id === 'farmacia') {
          resumePlace(-3.0, 149.0, PH_DOOR.x, PH_DOOR.z);
          spawnStreetPeople();
          near(beto, 1.4, -1.6); near(rosa, -1.2, -2.2);
          phase = 'street'; startToPharmacy();                 // → 'toPharmacy' con su objetivo y el diálogo de Beto
          startFollow(beto, 0); startFollow(rosa, 0.9);
        } else {                                               // medicina: ya tiene el jarabe, está por salir de la farmacia
          resumePlace(-16.8, 159.6, -9, 159.6);
          near(beto, 1.3, 0.9); near(rosa, 1.1, -1.0);
          spawnStreetPeople(true);   // v107: solo heridos y muertos (los que corrían ya se fueron)
          hasMed = true; window.__HAS_MEDICINE = true; if (medBottle) medBottle.visible = false; if (medHalo) medHalo.visible = false;
          phase = 'leavePharmacy'; leaveT0 = performance.now();
          objectiveSet('Salí de la farmacia con Don Beto.');
          startFollow(rosa, 0.9);
        }
        lastCp = { id: cp.id, mag: GUN.mag, reserve: GUN.reserve };
        return true;
      } catch (err) { console.error('STORY_RESUME falló; se sigue desde el inicio', err); return false; }
    };
