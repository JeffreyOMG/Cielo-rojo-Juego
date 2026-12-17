// ═══ CAP 1 · TRAMA · bucle_y_cierre · 01/01 ═══ contiene: update, p, I, nowT, lu, bt, trio, waited ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---- bucle de la historia ----
    function update() {
      if (!window.GAME || window.__PAUSED) return requestAnimationFrame(update);   // v76: en pausa la historia no avanza
      const p = player.pos; const target = tutorialTick(p);
      if (lastPadMode !== PADMODE()) { lastPadMode = PADMODE(); renderList(); }
      if (!decisionEl.classList.contains('hidden')) {   // botones de la decisión: tecla o botón del mando según lo último usado
        const I = window.INPUT, key = (act) => I.keyHtml(act, PADMODE(), false) + ' ';
        [['decOpen', 'interact'], ['decKeep', 'cancel']].forEach(([id, act]) => { const b = $(id), m = (PADMODE() ? 'p' : 'k') + act; if (b.dataset.m !== m) { b.dataset.m = m; b.querySelectorAll('kbd,.kc,.pg').forEach(x => x.remove()); b.insertAdjacentHTML('afterbegin', key(act)); } });
      }
      const nowT = performance.now(); shadowTick(); lastT = nowT; checkStreetProgress(p); nightTick(p); checkPharmacyProgress(p, nowT); guardStoreExit(p, nowT);
      window.STORY_PHASE = phase;
      window.STORY_AMBIENT = ['arrive', 'greet', 'phone', 'register'].includes(phase);
      if (!entered && p.z > -10.1) {
        entered = true; phase = 'greet'; tick('enter');
        notify('PUERTA AUTOMÁTICA · Bienvenido a El Trébol', 3200);
        objectiveSet('Lucho (camisa verde) viene a tu encuentro. Acercate para escucharlo.');
        const lu = npcByName('Lucho'); lu.turn = true;
        walkTo(lu, -2.6, -6.4, 2.8);
        setTimeout(() => { say('LUCHO', '¡Fede! ¡Acá, che! ¡Vení!', 2800, '#c9f7d6'); tone(780, .12, .06); setTimeout(() => tone(980, .14, .06), 140); }, 700);
      }
      if (phase === 'insideChaos') {
        const bt = npcByName('Don Beto');
        if (bt && (Math.hypot(bt.g.position.x - p.x, bt.g.position.z - p.z) < 3.6 || performance.now() - (window.__bodegaT0 || 0) > 9000)) betoTalk();
      }
      if (phase === 'toBodega' && p.z > 12.3) {
        const trio = ['Lucho', 'Don Beto'].map(npcByName);   // v114: Doña Rosa no llega a la bodega
        const waited = performance.now() - (window.__toBodegaT0 || 0);
        if (trio.every(inBodega)) enterBodega();
        else if (waited > 14000) { trio.forEach(n => { if (!inBodega(n)) placeInBodega(n); }); enterBodega(); }
      }
      if (phase === 'register' && nearSpot(1.4)) startServing();
      if (phase === 'greet') { const lu = npcByName('Lucho'); if (lu && Math.hypot(lu.g.position.x - p.x, lu.g.position.z - p.z) < 3.4) startLucho(); }
      ring.visible = phase === 'register' && !modal;
      if (ring.visible) { const s = 1 + 0.12 * Math.sin(nowT / 220); ring.scale.set(s, s, s); }
      let sp = '';
      if (phase === 'serve' && !modal) {
        if (SV.state === 'scan' && player.held && player.held.userData.order && scanReach()) sp = '[E] Pasar por el escáner';
        else if (SV.state === 'charge' && !player.held && nearSpot(2.6)) sp = '[E] Cobrar ' + fmt(SV.total);
      }
      if (phase === 'pharmacy' && nearMed(p)) sp = '[E] Tomar el medicamento';
      window.STORY_PROMPT = (phoneOpen || modal) ? '' : (phase === 'street' && nearBrokenCar(p) ? '[E] Intentar encender el carro' : sp);
      nameTags(target);
      requestAnimationFrame(update);
    }
    requestAnimationFrame(update);

    // Ayuda contextual en pantalla.
    const hint = document.createElement('div');
    hint.className = 'phoneHint';
    hint.textContent = '';
    hint.style.display = 'none';
    document.body.appendChild(hint);
    const hintLoop = () => {
      const dv = window.INPUT.device(), show = phase === 'phone' && !phoneOpen && dv !== 'touch';
      if (show && hint.dataset.d !== dv) { hint.dataset.d = dv; hint.innerHTML = window.INPUT.keyHtmlFor('phone') + ' Teléfono'; }   // v80: tecla o botón real
      hint.style.display = show ? 'block' : 'none';
      requestAnimationFrame(hintLoop);
    };
    hintLoop();
  }
  waitForGame();
})();
