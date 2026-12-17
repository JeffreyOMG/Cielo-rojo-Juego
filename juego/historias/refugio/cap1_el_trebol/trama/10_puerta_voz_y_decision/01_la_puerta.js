// ═══ CAP 1 · TRAMA · puerta_voz_y_decision · 01/01 ═══ contiene: decisionEl, voiceTimer, betoTalk, decLabelT, decLabels, I, showDecision, lines ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  La puerta: la voz que imita a Doña Rosa y la decisión
    // ============================================================
    const decisionEl = $('decision');
    let voiceTimer = null;
    async function betoTalk() {
      if (phase !== 'insideChaos') return; phase = 'beto';
      await dialogue([
        ['DON BETO', 'Fede… eso que vimos afuera no era gente.', 3400, '#ffd6a5'],
        ['LUCHO', 'Don Beto… Rosa se quedó afuera. Se cayó y no la esperamos.', 3600, '#c9f7d6'],
        ['DON BETO', 'Lo sé. No había tiempo. No se abre nada: nos quedamos acá hasta que nos digan qué hacer.', 4200, '#ffd6a5']
      ]);
      await delay(1200);
      knock(); await delay(900); knock(); await delay(1100);
      await dialogue([
        ['VOZ EN LA PUERTA', '¡Fede… querido! Soy yo, Rosa. Me caí… ¡abrime la puerta de la bodega, por favor!', 3800, '#ffb4a8'],
        ['LUCHO', '¡Es ella! ¡Se quedó afuera, Fede! ¡Hay que abrirle!', 3200, '#c9f7d6'],
        ['DON BETO', 'Puede ser ella… o puede no serlo. La alerta dice que no abramos ni confiemos en voces.', 4000, '#ffd6a5'],
        ['FEDE', 'La dejamos tirada ahí… ¿y si de verdad es ella?', 3200, '#e6d3ff']
      ]);
      showDecision();
    }
    let decLabelT = null;
    function decLabels() {   // v59: E / N con teclado, A / B con mando
      const I = window.INPUT, tch = !!(window.TOUCH && window.TOUCH.enabled), up = !!player.usingPad;
      $('decOpen').innerHTML = I.keyHtml('interact', up, tch) + ' ABRIR LA PERSIANA';
      $('decKeep').innerHTML = I.keyHtml('cancel', up, false) + ' NO ABRIR';
    }
    function showDecision() {
      phase = 'decide'; decisionEl.classList.remove('hidden');
      decLabels(); clearInterval(decLabelT); decLabelT = setInterval(decLabels, 600);
      objectiveSet('DECISIÓN · ¿Abrir la puerta de la bodega o no? Doña Rosa se cayó afuera… ¿es ella o no?');
      const lines = ['¡Fede, por favor! ¡Tengo frío!', 'Abrime, querido… soy Rosa… me torcí el pie.', '¡Ábranme! ¡Algo me persigue!'];
      let k = 0;
      voiceTimer = setInterval(() => { knock(); say('VOZ EN LA PUERTA', lines[k++ % lines.length], 3000, '#ffb4a8'); }, 9000);
    }
    $('decOpen').addEventListener('click', () => choose('open'));
    $('decKeep').addEventListener('click', () => choose('keep'));
    function choose(kind) {
      if (phase !== 'decide') return;
      clearInterval(voiceTimer); clearInterval(decLabelT); decisionEl.classList.add('hidden'); phase = 'ending';
      window.GAME.decision = kind;
      if (kind === 'open') openDoor(); else keepClosed();
    }
    document.addEventListener('keydown', e => { if (window.INPUT.capturing || window.INPUT.uiKey(e)) return; if (phase === 'decide' && !e.repeat && window.INPUT.matches(e, 'cancel')) choose('keep'); });

    async function keepClosed() {
      await dialogue([
        ['FEDE', 'No. No voy a abrir.', 2400, '#e6d3ff'],
        ['LUCHO', 'Fede… ¡está pidiendo ayuda!', 2600, '#c9f7d6'],
        ['DON BETO', 'Puede que sí… o puede que no. No lo sabemos, Lucho. No lo sabemos.', 3600, '#ffd6a5']
      ]);
      knock(); await delay(500); knock();
      await delay(1500);
      say('VOZ EN LA PUERTA', '…Fede…', 3000, '#ffb4a8');   // v114: sin gruñido ni nada que delate quién era: la duda queda
      await delay(3400);
      say('FEDE', '¿Y si era ella…?', 3200, '#e6d3ff');
      await delay(3600);
      say('DON BETO', 'Ya no golpea. Aguantemos juntos.', 3200, '#ffd6a5');
      await delay(3400);
      objectiveSet('CONTINUACIÓN · Salí de la bodega y buscá medicamentos para Benja.');
      notify('EL TRÉBOL · Algo afuera está pasando. La historia continúa.', 5000);
      setTimeout(startStreetContinuation, 5200);
    }

    async function openDoor() {
      await dialogue([
        ['FEDE', 'Tengo que abrirle… no puedo dejarla afuera.', 2600, '#e6d3ff'],
        ['DON BETO', '¡NO, FEDE!', 1800, '#ffb4a8']
      ]);
      if (window.BODEGA_FX && window.BODEGA_FX.blockSuper) {   // v101: hay que sacar las cajas que tapan la puerta
        say('LUCHO', '¡Ayudame a sacar las cajas!', 2200, '#c9f7d6'); window.BODEGA_FX.blockSuper(false, true); await delay(1800);
      }
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && !door.open) world.toggleDoor(door);
      creak(); notify('La puerta de la bodega se abre…', 2600);
      await delay(1800);
      const lucho = npcByName('Lucho');
      const sh = Characters.makeShadow(G.scene, npcs, 0, 4.5);
      say('LUCHO', '¿Señora…? ¿Rosa…?', 2400, '#c9f7d6');
      walkTo(sh, lucho.g.position.x, lucho.g.position.z - 0.9, 4.2, () => {
        lucho.frozen = true; lucho.script = null; lucho.setExpression('scared'); poseWrap(lucho); lucho._pose = 'struggle';
        sh.speed = 0; sh.attacking = true;
        shadows.push({ sh, v: lucho, state: 'grab' });   // v102: la sombra lo levanta del piso y lo lleva colgando
        scream(); $('fearVignette').style.opacity = '1';
        say('LUCHO', '¡¡FEDE!! ¡¡AYUDAAA!!', 2400, '#c9f7d6');
        setTimeout(() => { sh.attacking = false; walkTo(sh, -3, 4, 3.2, () => { vanish(sh); vanish(lucho); closeAgain(); }); }, 1300);
      });
    }
    function closeAgain() {
      const beto = npcByName('Don Beto');
      say('DON BETO', '¡CIERRO! ¡CIERREN LA PUERTA!', 2600, '#ffb4a8');
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      setTimeout(() => { if (door && door.open) world.toggleDoor(door); if (door) { door.locked = true; door.lockMsg = 'La puerta de la bodega está cerrada. No se abre.'; } slam(); finishOpenEnding(); }, 1500);   // v157: tras la decisión vuelve a quedar trabada
    }
    async function finishOpenEnding() {
      await delay(3000);
      await dialogue([
        ['DON BETO', 'Lucho… Lucho ya no está.', 3200, '#ffd6a5'],
        ['FEDE', 'Yo abrí… fue mi culpa.', 3000, '#e6d3ff'],
        ['DON BETO', 'Eso usó la voz de Rosa… o Rosa ya no estaba cuando eso llegó. No lo vamos a saber.', 3800, '#ffd6a5']
      ]);
      objectiveSet('CONTINUACIÓN · Salí de la bodega y buscá medicamentos para Benja.');
      notify('EL TRÉBOL · Lucho desapareció. La historia continúa.', 5000);
      setTimeout(startStreetContinuation, 5200);
    }

