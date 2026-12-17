// ═══ CAP 2 · TRAMA · bucle · 05/05 ═══ contiene: frame, startNow, bucle de la historia ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Bucle: coloca la cámara en el carro desde el principio (detrás del negro) y arranca el guion al empezar a jugar
    // ============================================================
    window.GAME.story2 = { phase: () => phase, S, R, choose: (k) => choose(k) };   // (choose se expone para pruebas)
    window.__CUTSCENE = true; window.PHONE_IS_OPEN = true;                 // movimiento y cámara los lleva la trama, no el jugador
    objectiveSet('Seguí por la avenida. No te detengas.');
    let last = performance.now();
    function startNow() {
      started = true; startSound(); radioLevel(0); engineLevel(0);
      chapterScript().catch((err) => console.error('[cap2] el guion falló', err));
    }
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (window.__PAUSED) return;                                          // en pausa no avanza nada
      if (!started) {
        const menuOpen = window.MENU && window.MENU.isOpen && window.MENU.isOpen();
        if (!menuOpen && window.GAME_CTL && window.GAME_CTL.isStarted()) startNow();
        applyCam(dt); return;
      }
      S.clock += dt; R.t += dt;
      for (let i = S.sleepers.length - 1; i >= 0; i--) if (S.clock >= S.sleepers[i].t) { const q = S.sleepers.splice(i, 1)[0]; q.res(); }
      for (let i = S.conds.length - 1; i >= 0; i--) { let ok = false; try { ok = S.conds[i].fn(); } catch (e) {} if (ok) { const q = S.conds.splice(i, 1)[0]; q.res(); } }
      if (S.approach) {                                                     // frena suave para quedar parado en la línea del cruce
        const d = car.position.x - L.stopX;
        R.vt = d <= 0.25 ? 0 : Math.min(S.vcruise, Math.max(0.3, d * 0.5));   // v140: frena más suave al final (antes llegaba a 0,3 m/s y chocaba con el tope)
      }
      if (S.turning) {                                                      // giro a la derecha hacia la autopista (norte)
        S.turning.t += dt; const u = Math.min(1, S.turning.t / 3.4), e = u * u * (3 - 2 * u);
        R.th = S.turning.from - (Math.PI / 2) * e;
      }
      if (!S.decided && car.position.x < L.stopX) { car.position.x = L.stopX; R.v = 0; R.vt = 0; }   // nunca se pasa de la línea del cruce
      if (S.tick) S.tick(dt);                                               // v146: lo que anima el puesto de control (haces de linterna, barrera)
      if (S.explore) S.explore(dt);                                         // v149: Fede camina por el refugio (lo mueve el motor, no la camioneta)
      else { rideTick(dt); if (S.cam) S.cam(dt); else applyCam(dt); }   // v144: S.cam = cámara exterior de la escena del puente
    }
    requestAnimationFrame(frame);
  }
  waitForGame();
})();
