// ═══ CAP 1 · TRAMA · farmacia_mision · 02/02 ═══ contiene: takeMed, leaveT0, endPharmacy, checkPharmacyProgress, b, near ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function takeMed() {
      if (phase !== 'pharmacy' || !nearMed(player.pos)) return false;
      hasMed = true; window.__HAS_MEDICINE = true; window.STORY_PROMPT = ''; phase = 'medTaken';
      if (medBottle) medBottle.visible = false; if (medHalo) medHalo.visible = false;
      tone(880, .12, .06, 'sine'); setTimeout(() => tone(1320, .18, .05, 'sine'), 120);
      notify('💊 MEDICAMENTO OBTENIDO · Acetaminofén infantil (jarabe)', 4500);
      dialogue([
        ['FEDE', 'Lo tengo. Acetaminofén infantil. Esto le va a bajar la fiebre a Benja.', 3200, '#e6d3ff'],
        ['DON BETO', 'Bien. Ahora salgamos. Pegado a mí, Fede.', 3000, '#ffd6a5']
      ]).then(() => {
        phase = 'leavePharmacy'; leaveT0 = performance.now();
        objectiveSet('Salí de la farmacia con Don Beto.');
      });
      return true;
    }
    let leaveT0 = 0, leaveOut = 0;
    async function endPharmacy() {
      if (phase !== 'leavePharmacy') return; phase = 'medDone';
      await dialogue([
        ['DON BETO', 'Lo conseguimos. Ahora volvamos con Benja antes de que esto empeore.', 3600, '#ffd6a5'],
        ['FEDE', 'Sí. Vamos.', 1800, '#e6d3ff']
      ]);
      objectiveSet('PARTE COMPLETADA · Tenés el medicamento. Próximo paso: volver con Benja (próximamente).');
      notify('✔ MEDICAMENTO CONSEGUIDO · Fede y Don Beto siguen juntos', 6000);
    }
    function checkPharmacyProgress(p, nowT) {
      if (['toPharmacy', 'pharmacyTalk', 'pharmacy', 'medTaken', 'leavePharmacy', 'medDone'].includes(phase)) betoFollow(p, nowT);
      if (phase === 'toPharmacy' && p.x < -14.2 && Math.abs(p.z - PH_DOOR.z) < 3.0) enterPharmacy();
      if (phase === 'pharmacy' && medHalo) { const s = 1 + 0.18 * Math.sin(nowT / 260); medHalo.scale.set(s, s, s); medBottle.rotation.y = nowT / 900; }
      if (phase === 'leavePharmacy') {
        // v127 · muro suave: no se puede alejar de la puerta de la farmacia (antes, si corría a otro lado, la escena del bus lo teletransportaba de golpe y Beto «volaba» desde donde se había quedado)
        if (p.z < PH_DOOR.z - 7) p.z = PH_DOOR.z - 7; else if (p.z > PH_DOOR.z + 7) p.z = PH_DOOR.z + 7;
        if (p.x > -5.5) p.x = -5.5;
        if (p.x > -12.4) {
          if (!leaveOut) leaveOut = nowT;
          const b = npcByName('Don Beto');
          const near = b && Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z) < 7;
          if (near || nowT - leaveOut > 800 || nowT - leaveT0 > 15000) startBusScene();   // la escena arranca igual aunque Beto se haya quedado atrás
        } else leaveOut = 0;
      }
      busTick(nowT, p);
    }



