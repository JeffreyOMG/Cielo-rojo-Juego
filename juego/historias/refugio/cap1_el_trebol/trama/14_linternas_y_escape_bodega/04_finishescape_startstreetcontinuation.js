// ═══ CAP 1 · TRAMA · linternas_y_escape_bodega · 04/05 ═══ contiene: guard, tgt, focus, crew, all, t0, finishEscape, hd ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      const guard = npcByName('Guardia Pérez');
      const tgt = new THREE.Vector3();
      const focus = setInterval(() => {            // la cámara sigue la acción
        if (NIGHT.fightOn && guard && guard.g.parent) tgt.set(guard.g.position.x, 1.4, guard.g.position.z);
        else if (dragList.length && dragList[0].sh.g.parent) tgt.set(dragList[0].sh.g.position.x, 1.5, dragList[0].sh.g.position.z);
        else tgt.set(0, 1.4, 14.5);
        RC.look.lerp(tgt, 0.16); RC.look.x += (Math.random() - 0.5) * 0.03; RC.look.y += (Math.random() - 0.5) * 0.02;   // temblor
      }, 100);
      await delay(1600);
      say('DON BETO', 'Dios mío…', 1800, '#ffd6a5');
      const crew = ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor'].map(npcByName).filter(n => n && n.g.parent);
      crew.forEach((n, i) => takeVictim(n, 400 + i * 1500));
      NIGHT.guardDone = false; setTimeout(() => guardFight(guard), 2600);
      const all = crew;   // v115: el guardia no se lo llevan; queda herido y muere en el piso
      const t0 = performance.now();
      while (performance.now() - t0 < 32000 && (all.some(n => n.g.parent) || (guard && guard.g.parent && !NIGHT.guardDone))) await delay(300);
      clearInterval(focus);
      // v85 · si algún cautivo/guardia/sombra quedó trabado, se retira para que la escena avance
      dragList.slice().forEach((d) => { vanish(d.sh); vanish(d.v); }); dragList.length = 0;
      all.forEach((n) => { if (n && n.g.parent) vanish(n); });
      await delay(1200);
      say('FEDE', 'Se los llevaron… y a Pérez… no pudo contra eso.', 2800, '#e6d3ff'); await delay(2600);
      say('DON BETO', '¡Ahora! ¡La pistola y la puerta del callejón! ¡Corran!', 2800, '#ffb4a8');
      RC.yT = 1.65; if (NIGHT.gun) RC.look.set(NIGHT.gun.position.x, 0.4, NIGHT.gun.position.z); await delay(1500);
      // fin de la escena: Fede se levanta y vuelve el control
      player.pos.x = RC.p.x; player.pos.z = RC.p.z; player.yaw = 0; player.pitch = -0.1; if (player.vel) player.vel.set(0, 0, 0);
      [beto, rosa].forEach((n) => { if (n && n.g.parent) { n.nonBlocking = true; n.frozen = false; } });   // v85: Beto y Rosa no encierran a Fede en el rincón de los pallets
      RC.on = false; camRestoreNpcs(); try { player.collide && player.collide(); } catch (e) {} setBars(false); window.__CUTSCENE = false; window.__VEIL_MUL = undefined; setFlash(true);
      phase = 'shadowsIn'; NIGHT.t0 = performance.now();
      objectiveSet(NIGHT.gun && !NIGHT.gunTaken ? 'Tomá la pistola del guardia ({interact}) y salí por la puerta del callejón.' : '¡Salí por la puerta del callejón!');
      if (NIGHT.gun && !NIGHT.gunTaken) notify('🔫 Tomá la pistola de Guardia Pérez ({interact})', 5200);   // v115: aviso en pantalla
      [beto, rosa].forEach((n, j) => {
        if (!n || !n.g.parent) return;
        n._pose = null;   // se levantan con transición
        n.setExpression('scared');
        setTimeout(() => startFollow(n, j ? 0.9 : 0), 700 + j * 400);   // v67: salen pegados a Fede (antes corrían solos y Doña se iba sola)
      });
    }
    async function finishEscape() {
      if (phase !== 'shadowsIn') return; phase = 'exitAlley';
      try { spawnStreetPeople(); } catch (e) { console.error('Calle de afuera:', e); }   // v107: el callejón y la avenida ya están llenos de gente corriendo, heridos y muertos cuando Fede sale
      if (NIGHT.gun && !NIGHT.gunTaken) { NIGHT.gunTaken = true; G.scene.remove(NIGHT.gun); window.__HAS_PISTOL = true; window.GAME.hasPistol = true; showGunHUD(); notify('Tomaste la pistola de Guardia Pérez.', 3200); }
      fadeEl.style.opacity = 0; window.STORY_PROMPT = ''; if (NIGHT.hunter) { vanish(NIGHT.hunter); NIGHT.hunter = null; }
      const hd = (world.doors || []).find(d => d.name === 'la puerta del callejón'); if (hd && hd.open) { world.toggleDoor(hd); slam(); }
      setNoSignal(false); setFlash(false); streetFireAtmosphere();
      ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez'].map(npcByName).forEach(n => { if (n && n.g.parent) vanish(n); });
      const beto = npcByName('Don Beto');
      startFollow(beto, 0);   // v114: se escapan solo Fede y Don Beto (Doña Rosa quedó afuera, en el súper)
      notify('SOLO ESCAPARON FEDE Y DON BETO', 4200);
      objectiveSet('Cruzá el callejón con Don Beto. Benja necesita medicamentos.');
      await dialogue([
        ['FEDE', 'Los dejamos… a todos adentro. Y a Rosa afuera…', 3200, '#e6d3ff'],
        ['DON BETO', 'No había forma, Fede. Seguí. Por el callejón, sin separarte.', 3200, '#ffd6a5'],
        ['FEDE', 'Tenemos que salir. Mi esposa escribió… Benja está enfermo.', 3000, '#e6d3ff']
      ]);
      window.__STORY_MED_MESSAGE = 'Benja está peor y tiene fiebre. ¿Podés conseguir medicamentos? No encuentro los que tenemos. ❤️';
      window.PHONE_CHAT_RECEIVE && window.PHONE_CHAT_RECEIVE(window.__STORY_MED_MESSAGE, { reply: 'Tranquila, ya voy a conseguir los medicamentos. Aguantá un poco.', answer: 'Por favor apurate… Benja tiene mucha fiebre. Te quiero ❤️', t: '09:04', tAns: '09:05' }, '09:03');
      phoneAlert(); phoneNotification('Amor', 'Benja está enfermo, tiene fiebre. Necesita medicamentos. Por favor…');
      objectiveSet('Benja está enfermo: cruzá el callejón, salí a la calle y conseguí medicamentos para él.');
    }
    // v156 · SALTAR LA CINEMÁTICA: durante «cajas contra la puerta → varias horas después → se cortó la luz → linternas» cualquier tecla, clic, toque
    //        o botón del mando salta lo que falta de las esperas y los diálogos (los efectos —luz apagada, sin señal, linternas— sí se hacen).
    //        Escape no salta (abre la pausa) y las teclas que ya estaban apretadas al empezar tampoco (solo cuenta una pulsación nueva).
    function cineSkip() {
      const S = { skipped: false, _res: [], _off: [] };
      const fire = () => { if (S.skipped) return; S.skipped = true; S._res.splice(0).forEach((r) => r()); if (S.hint) S.hint.style.opacity = 0; };
      const onKey = (e) => { if (e.repeat || e.code === 'Escape' || /^(Shift|Control|Alt|Meta|F\d+)/.test(e.code) || e.code === 'Tab') return; fire(); };
      const onPtr = () => fire();
      window.addEventListener('keydown', onKey, true); window.addEventListener('mousedown', onPtr, true); window.addEventListener('touchstart', onPtr, true);
      S._off.push(() => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('mousedown', onPtr, true); window.removeEventListener('touchstart', onPtr, true); });
      const padNow = () => { const o = []; try { (navigator.getGamepads ? navigator.getGamepads() : []).forEach((p, i) => { if (p) o[i] = p.buttons.map((b) => b.pressed); }); } catch (e) {} return o; };
      let prev = padNow();
      const iv = setInterval(() => { const now = padNow(); now.forEach((b, i) => { if (b && b.some((v, k) => v && !(prev[i] && prev[i][k]))) fire(); }); prev = now; }, 80);
      S._off.push(() => clearInterval(iv));
      const h = document.createElement('div');
      h.textContent = 'Tecla, clic o botón: saltar  ›';
      h.style.cssText = 'position:fixed;right:18px;bottom:16px;z-index:10000;color:#fff;font:600 13px Arial,sans-serif;letter-spacing:1px;background:rgba(0,0,0,.45);padding:6px 12px;border-radius:14px;pointer-events:none;transition:opacity .4s;opacity:.85';
      document.body.appendChild(h); S.hint = h;
      S.wait = (ms) => S.skipped ? Promise.resolve() : Promise.race([delay(ms), new Promise((r) => S._res.push(r))]);
      S.say = async (items) => { for (const it of items) { if (S.skipped) break; const dms = vozMs(it[0], it[1], it[2] || 3000); say(it[0], it[1], dms, it[3]); await S.wait(dms); } };
      S.end = () => { S._off.splice(0).forEach((f) => f()); if (S.hint) { S.hint.remove(); S.hint = null; } };
      setTimeout(S.end, 90000);   // red de seguridad
      return S;
    }
    async function startStreetContinuation() {
      if (streetContinuationStarted) return; streetContinuationStarted = true;
      const CS = cineSkip();
      phase = 'bodegaBlocked'; window.STORY_PROMPT = '';
      const guardia = npcByName('Guardia Pérez');
      // 1) la salida principal (callejón) queda tapada por cajas
      world.lockBackDoor(false);
      const bd0 = (world.doors || []).find(d => d.name === 'la puerta del callejón'); if (bd0 && bd0.open) world.toggleDoor(bd0);
      window.BODEGA_FX.blockMain(true); slam();
      await CS.say([
        ['DON BETO', 'Apilamos cajas contra la puerta del callejón. Por ahí no entra nada.', 2800, '#ffd6a5'],
        ['GUARDIA PÉREZ', 'La salida principal quedó tapada. Esperemos acá hasta que pase.', 2600, '#c9f7d6']
      ]);
      objectiveSet('Esperá en la bodega con los demás. Por ahora no se puede salir.');
      await CS.wait(1200);   // v155: antes 4500 (la espera entre el diálogo y «varias horas después» se hacía eterna)
      // 2) pasan varias horas: se apagan las luces y los celulares pierden la señal
      fadeEl.style.transition = 'opacity 1.4s'; fadeEl.innerHTML = '<div style="font-size:26px;letter-spacing:3px;font-weight:700">VARIAS HORAS DESPUÉS…</div>'; fadeEl.style.opacity = 1;
      await CS.wait(1300);   // v155: antes 2000
