// ═══ CAP 2 · TRAMA · decision · 04/05 ═══ contiene: decisionScene, showDecisionUI, choose, ending ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  La decisión: ir a la plaza (E / A) o salir de la ciudad (N / B)
    // ============================================================
    const decEl = $('decision');
    let decLabelT = null, decPadT = null, decArmed = 0;
    function decLabels() {
      const I = window.INPUT, tch = !!(window.TOUCH && window.TOUCH.enabled), up = !!player.usingPad;
      $('decOpen').innerHTML = I.keyHtml('interact', up, tch) + ' IR A LA PLAZA';
      $('decKeep').innerHTML = I.keyHtml('cancel', up, false) + ' SALIR DE LA CIUDAD';
    }
    function showDecisionUI() {
      decEl.querySelector('.decTitle').textContent = '¿A DÓNDE VAN?';
      decEl.querySelector('.decSub').textContent = 'Adelante, la luz del refugio en la plaza… pero una voz pidió que no vayan. A la derecha, la autopista al puente: horas de camino con el tanque casi vacío.';
      decEl.classList.remove('hidden'); decLabels(); clearInterval(decLabelT); decLabelT = setInterval(decLabels, 600);
      decArmed = performance.now() + 700;
      clearInterval(decPadT);
      decPadT = setInterval(() => {                         // mando: A = plaza · B = salir de la ciudad
        const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad(); if (!gp || performance.now() < decArmed) return;
        if (window.INPUT.padOn(gp, 0)) choose('plaza'); else if (window.INPUT.padOn(gp, 1)) choose('salir');
      }, 100);
    }
    $('decOpen').addEventListener('click', () => choose('plaza'));
    $('decKeep').addEventListener('click', () => choose('salir'));
    document.addEventListener('keydown', (e) => {
      if (phase !== 'c2_decide' || e.repeat || performance.now() < decArmed || window.INPUT.capturing || window.INPUT.uiKey(e)) return;
      if (window.INPUT.matches(e, 'interact')) choose('plaza'); else if (window.INPUT.matches(e, 'cancel')) choose('salir');
    });
    async function decisionScene() {
      setPhase('c2_decide', 0.9); S.approach = false; R.vt = 0; objectiveSet('DECISIÓN · ¿A la plaza o fuera de la ciudad?');
      await talk('LAURA', 'La autopista, ahí al norte… Dicen que el puente está a horas. Y el tanque ya no da.', 4400, -1.0);
      R.pitchT = -0.02; await talk('FEDE', 'Y allá… esa luz. Gente. Pero esa voz…', 3000, 0.1);
      // control: Fede puede mirar alrededor dentro de la cabina mientras decide
      R.free = true; player.yaw = R.yaw; player.pitch = R.pitch; setBars(false); window.__CUTSCENE = false; window.PHONE_IS_OPEN = true; window.STORY_PROMPT = '';
      showDecisionUI();
      const t0 = S.clock;
      (async () => {                                          // la presión sube si Fede no decide
        await sleep(22); if (!S.decided) await talk('BENJA', 'Papá… ¿qué hacemos?', 2400);
        await sleep(18); if (!S.decided) await talk('LAURA', 'Fede, decidí. No podemos quedarnos parados.', 3000);
      })();
    }
    function choose(kind) {
      if (phase !== 'c2_decide' || S.decided) return;
      S.decided = true; clearInterval(decLabelT); clearInterval(decPadT); decEl.classList.add('hidden');
      R.free = false; R.look = 0; window.__CUTSCENE = true; setBars(true); window.GAME.decision = kind;
      ending(kind);
    }
    async function ending(kind) {
      setPhase('c2_end', 0.97);
      if (kind === 'plaza') {
        await talk('FEDE', 'Vamos a la plaza. Necesitamos luz… y alguien que ayude a Benja.', 3400, 0);
        await talk('LAURA', 'Está bien. Agarrate, Benja.', 2200, 1.35);
        S.cruise = 5.4; R.vt = 5.4; R.look = 0;
        setTimeout(() => { radioBurst(600); say('RADIO', '…los estamos esperando…', 2400, COL.R); }, 2800);
        await checkpointScene();   // v146: entran a la plaza, el ejército los frena (¡alto!, manos arriba), comprueban que son humanos y pasan a la luz del refugio
      } else {
        await talk('FEDE', 'No. Seguimos al puente. Si una sola voz dice que no… no vamos.', 3600, 0);
        await talk('LAURA', '…Vamos entonces.', 2000, 1.35);
        R.vt = 4.4; await until(() => car.position.x <= -297.5);                 // sigue derecho hasta la calle transversal y recién ahí gira a la derecha (norte)
        S.turning = { t: 0, from: R.th }; R.look = -0.5;
        await sleep(3.4); R.look = 0; await sleep(2.8); fade(1, 2.4); await sleep(2.8);
        await bridgeScene();   // v144: «después de 40 minutos…» llegada al puente
      }
      engineLevel(0); radioLevel(0);
      window.STORY_PROGRESS = 1; window.__ENDING = true;
      objectiveSet('FIN DEL CAPÍTULO 2');   // el menú detecta este texto: guarda el capítulo y muestra la pantalla de fin (CONTINUARÁ…)
    }
