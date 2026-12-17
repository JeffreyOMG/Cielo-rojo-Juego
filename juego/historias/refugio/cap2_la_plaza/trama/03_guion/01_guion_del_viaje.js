// ═══ CAP 2 · TRAMA · guion · 03/05 ═══ contiene: S, sleep, until, talk, spawnShadow, chapterScript ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Guion: la avenida muerta → las sombras → la radio → el cruce. Cada paso espera su tiempo (se detiene con la pausa).
    // ============================================================
    const S = { clock: 0, sleepers: [], conds: [], approach: false, vcruise: 6, decided: false };
    const sleep = (s) => new Promise((res) => S.sleepers.push({ t: S.clock + s, res }));
    const until = (fn) => new Promise((res) => S.conds.push({ fn, res }));
    const WHO = { LAURA: COL.E, FEDE: COL.F, BENJA: COL.B, RADIO: COL.R, 'OTRA VOZ': '#ffb4a8', SOLDADO: '#c9e6a0', SOLDADA: '#c9e6a0', SARGENTO: '#e6f0a8', VOLUNTARIA: '#ffd6a0', 'MÉDICA': '#e6f4ff' };
    // look: giro de cabeza de Fede (0 adelante · +1.35 hacia su esposa · -2.8 hacia Benja · -0.9 a la derecha · +0.9 a la izquierda)
    const talk = async (who, text, ms, look) => { if (look !== undefined) R.look = look; say(who, text, ms, WHO[who] || '#cfe6ff'); await sleep(ms / 1000 + 0.45); };
    const shadows = [];
    function spawnShadow(x, z, yaw, walking) {
      const s = Characters.makeShadow(G.scene, npcs, x, z); s.g.rotation.y = yaw; s.frozen = !walking; s.turn = !walking; shadows.push(s); return s;
    }
    function dropShadows(maxX) {   // saca de la escena las que quedaron atrás (menos mallas, menos trabajo)
      for (let i = shadows.length - 1; i >= 0; i--) { const s = shadows[i]; if (s.g.position.x > maxX) { if (s.g.parent) s.g.parent.remove(s.g); const k = npcs.indexOf(s); if (k >= 0) npcs.splice(k, 1); shadows.splice(i, 1); } }
    }
    const radioBurst = (ms) => { radioLevel(1); R.radio = true; setTimeout(() => radioLevel(0.35), ms); };

    async function chapterScript() {
      const Z = L.z0;
      // ---- 0 · título y arranque ----
      objectiveSet('Seguí por la avenida. No te detengas.');
      await sleep(0.4); titleCard(); fade(1, 0); await sleep(4.2);
      fade(0, 1.6); setBars(true); setPhase('c2_ride', 0.04); R.vt = S.vcruise; tone(180, .5, .07, 'sawtooth'); await sleep(2.2);
      // ---- 1 · la avenida muerta ----
      await talk('LAURA', 'Ni una luz prendida… Es como si se hubieran llevado a toda la ciudad.', 3400, 1.35);
      await talk('FEDE', 'Seguí despacio. No mires las esquinas.', 2300, 0);
      await talk('BENJA', 'Papá… tengo frío. Me duele la cabeza.', 2600, -2.8);
      await talk('FEDE', 'Ya falta poco, campeón. Tomá un poco de agua.', 2700, -2.8);
      R.fuel = true; setPhase('c2_ride', 0.14); tone(1100, .12, .05, 'square'); setTimeout(() => tone(1100, .12, .05, 'square'), 220);
      await talk('LAURA', 'Fede… fijate el tanque.', 2000, 1.35);
      await talk('FEDE', '¿Cuánto nos queda?', 1800, 1.35);
      await talk('LAURA', 'Para unos pocos kilómetros. Nada más.', 2600, 0);
      await until(() => car.position.x <= -30);
      // ---- 2 · primera sombra, quieta, entre dos edificios ----
      setPhase('c2_ride', 0.24);
      const sA = spawnShadow(car.position.x - 24, Z - 12.4, 0); R.look = -0.9;
      await talk('LAURA', '¿Viste eso? En la vereda… parada.', 2400, -0.9);
      await talk('FEDE', 'Sí. No frenes. No les des tiempo.', 2400, -0.6);
      R.look = 0;
      await until(() => car.position.x <= -50);
      // ---- 3 · el grupo junto al carro incendiado ----
      setPhase('c2_ride', 0.36);
      [[-92, -12.0, 0], [-97, -12.8, 0], [-103, -11.6, 0]].forEach(([x, dz, yw]) => spawnShadow(x, Z + dz, yw));
      [[-84, 12.2, Math.PI], [-90, 11.6, Math.PI]].forEach(([x, dz, yw]) => spawnShadow(x, Z + dz, yw));
      await until(() => car.position.x <= -78);
      await talk('LAURA', 'Nos están mirando… Todos giran la cabeza.', 2700, 0.9);
      await talk('FEDE', 'No los mires a los ojos.', 2000, 0);
      await talk('BENJA', 'Papá… ¿son los que se llevaron a la gente?', 2900, -2.8);
      await talk('FEDE', 'Shhh… cerrá los ojos, Benja. Contá hasta cien.', 3000, -2.8);
      R.look = 0;
      await until(() => car.position.x <= -126);
      dropShadows(car.position.x + 70);
      // ---- 4 · una sombra cruza la calle justo adelante ----
      setPhase('c2_ride', 0.5);
      const sC = spawnShadow(car.position.x - 26, Z - 12.0, 0, true); sC.setExpression('scared');
      R.vt = 0; tone(90, .6, .08, 'sawtooth');
      await talk('LAURA', '¡CUIDADO!', 1200, 0);
      await new Promise((res) => sC.goTo(car.position.x - 26, Z - 1.2, 3.2, res));
      sC.script = null; sC.g.rotation.y = Math.atan2(car.position.x - sC.g.position.x, car.position.z - sC.g.position.z);   // se queda en el medio y los mira
      await talk('LAURA', 'No te muevas… no hagas ruido.', 2600, 0);
      await sleep(2.4);
      await new Promise((res) => sC.goTo(car.position.x - 26, Z + 13, 3.2, res));
      sC.script = null; dropShadows(car.position.x + 1);
      R.vt = 1.9; await sleep(1.5);   // la radio dura ~45 s: el carro avanza muy despacio para llegar al cruce justo al terminar
      // ---- 5 · la radio ----
      setPhase('c2_radio', 0.62); objectiveSet('Escuchá la radio.');
      await talk('LAURA', 'Fede… la radio, por favor. Necesito escuchar a alguien.', 3000, 1.35);
      R.look = 0.05; radioBurst(900); tone(900, .05, .05, 'square'); await sleep(2.2);
      await talk('RADIO', '…atención… sobrevivientes… transmite… Defensa Civil…', 3000);
      radioBurst(500); await sleep(0.8);
      await talk('RADIO', 'Repetimos: refugio habilitado en la Plaza Central, frente al Palacio Municipal. Perímetro iluminado las veinticuatro horas. Hay agua, comida y atención médica.', 7000);
      await talk('RADIO', 'Las sombras no cruzan la luz. Si pueden llegar a la plaza… vengan. No se detengan en el camino.', 5400);
      radioBurst(1200); await sleep(0.5);
      await talk('OTRA VOZ', '…no vayan… no vayan a la plaza… no es… ellos están ad—', 3600);
      radioBurst(1400); tone(70, .6, .06, 'sawtooth'); await sleep(1.4);
      await talk('RADIO', '…interferencia. Repetimos: Plaza Central. Los estamos esperando.', 4200);
      radioLevel(0.12); R.radio = false;
      await talk('LAURA', '¿Escuchaste la otra voz?', 2200, 1.35);
      await talk('FEDE', 'Dijo que no fuéramos.', 2000, 1.35);
      await talk('LAURA', '¿Y si la que miente es la otra?', 2600, 0);
      await talk('FEDE', '…O la primera.', 1900, 0);
      await talk('BENJA', '¿Papá? ¿Vamos a la plaza?', 2300, -2.8);
      await talk('FEDE', 'Todavía no sé, hijo.', 2200, -2.8);
      // ---- 6 · el cruce ----
      R.look = 0; setPhase('c2_ride', 0.8); objectiveSet('Llegá al cruce.');
      S.approach = true; S.vcruise = 5.2; R.vt = S.vcruise;
      await until(() => car.position.x <= L.stopX + 40);
      await until(() => R.v < 0.15 && car.position.x <= L.stopX + 0.6);
      await decisionScene();
    }
