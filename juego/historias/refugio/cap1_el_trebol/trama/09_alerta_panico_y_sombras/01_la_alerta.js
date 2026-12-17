// ═══ CAP 1 · TRAMA · alerta_panico_y_sombras · 01/03 ═══ contiene: STAY, BODEGA_CREW, NO_VICTIM, crowd, shadows, triggerAlert, ab, start ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  La alerta: pánico, personal a la bodega, persiana, sombras
    // ============================================================
    // En la bodega terminan: los compañeros (Beto, Lucho, Marta, Nico, Guardia, Doña Carmen) y un cliente (Don Héctor). v114: Doña Rosa sale hacia la bodega pero se tropieza y NO llega (ver rosaTrips).
    const STAY = ['Don Beto', 'Lucho', 'Doña Rosa'];
    const BODEGA_CREW = ['Marta', 'Nico', 'Guardia Pérez', 'Doña Carmen', 'Don Héctor'];
    const NO_VICTIM = ['Valeria', 'Tomi'];                // la mamá y el nene huyen lejos, no los atrapan
    let crowd = [], victims = [], chaosDone = false;
    const shadows = []; let lastT = performance.now();

    async function triggerAlert() {
      if (alarmStarted) return;
      alarmStarted = true; phase = 'alert'; renderList();
      if (player.pos.z < -11.2) rescueInside();   // v128: si justo estaba en la vereda, vuelve adentro antes de que cierren
      npcs.forEach(n => { n.scanning = false; });
      startAlarm();
      npcs.forEach(n => { if (n.raisePhone && n.name !== 'Doña Rosa' && n.name !== 'Sombra') n.raisePhone(true); });
      objectiveSet('Mirá a tu alrededor. Algo pasa. No te acerques a las ventanas.');
      notify('⚠ ALERTA DE EMERGENCIA NACIONAL · TODOS RECIBEN LA NOTIFICACIÓN', 4500);
      say('SISTEMA DE EMERGENCIA', 'REFUGIO YA. NO SALGA DE SU UBICACIÓN.', 4800, '#ffb4a8');
      const ab = $('alertBanner');
      ab.innerHTML = '<b>⚠ ALERTA DE EMERGENCIA NACIONAL · REFUGIO YA</b><br>No salga de su ubicación. Busque un lugar cerrado. No abra a desconocidos.';
      ab.style.display = 'block'; ab.classList.add('alertOpen'); setTimeout(() => { ab.style.display = 'none'; ab.classList.remove('alertOpen'); }, 12000);
      // v106: el accidente de la calle arranca con la alerta (choque frontal + auto que embiste por atrás); los sonidos salen de world.onCrash
      world.onCrash = crashSfx; const crashT = world.startCrash ? world.startCrash() : 0;
      const start = performance.now();
      const fade = () => { const k = Math.min(1, (performance.now() - start) / 9000); world.setMood(k * 0.52); if (k < 1) requestAnimationFrame(fade); };
      fade();
      // la gente que pasaba por la vereda sale corriendo
      // v92: solo huyen (se dibujan y animan) los que están cerca; el resto desaparece ya mismo (cada NPC son cientos de mallas)
      const nearP = (n) => Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z) < 26;
      npcs.filter(n => n.name === 'Transeúnte' && !nearP(n)).forEach(n => vanish(n));
      npcs.filter(n => n.name === 'Transeúnte' && !n.frozen).forEach(n => {
        n.path = null; n.setExpression('scared');
        const dir = n.g.position.x < 0 ? -1 : 1;
        n.goTo(dir * 40, n.g.position.z, 5, () => vanish(n));
      });
      npcs.filter(n => n.name === 'Peatón lejano').forEach(n => vanish(n));   // v92: a 50–120 m, no se ven: fuera
      await delay(900);
      say('DON BETO', '¡¿Todos recibieron eso?! ¡Aléjense de las ventanas!', 3500, '#ffd6a5');
      await delay(Math.max(1800, crashT * 1000 - 500));   // el cliente avisa justo después del golpe (≈ crashT s desde que empezó la alerta)
      say('CLIENTE', '¡Hay un choque afuera! ¡Miren la calle!', 3000, '#ffd6a5');
      await delay(1800);
      say('DON BETO', '¡NO SALGAN! ¡Personal, a la bodega! ¡Yo cierro la entrada!', 3600, '#ffb4a8');
      notify('Los clientes entran en pánico. El personal corre a la bodega.', 3800);
      startStampede(); startStaffRun();
      setTimeout(() => {
        const r = npcByName('Doña Rosa'); if (r) r.setExpression('worried');
        say('DOÑA ROSA', '¿Qué pasa, querido? ¿Por qué se van todos corriendo?', 3600, '#e6d3ff');
      }, 3900);
      objectiveSet('Doña Rosa no entiende qué pasa. Quedate adentro, lejos de las ventanas.');
      waitCrowdOut(closeEntrance);
    }

    // Clientes: corren a la calle por la puerta, uno tras otro. Los tres últimos se quedan en la vereda; el resto huye lejos y desaparece.
    function startStampede() {
      const doorDist = (n) => Math.hypot(n.g.position.x, n.g.position.z + 10.9);
      crowd = npcs.filter(n => !STAY.includes(n.name) && !BODEGA_CREW.includes(n.name) && n.name !== 'Transeúnte' && n.name !== 'Sombra' && n.g.position.z > -10.5 && !n.frozen);
      crowd.sort((a, b) => doorDist(a) - doorDist(b));
      NO_VICTIM.forEach(nm => { const k = crowd.findIndex(c => c.name === nm); if (k > -1 && k >= crowd.length - 3) { const [c] = crowd.splice(k, 1); crowd.splice(Math.max(0, crowd.length - 4), 0, c); } });
      crowd.forEach((n, i) => {
        const isVictim = i >= crowd.length - 3 && !NO_VICTIM.includes(n.name);
        n.path = null;
        setTimeout(() => {
          if (n.frozen) return;
          n.setPanic(true);
          const side = n.g.position.x < 0 ? -0.5 : 0.5;
          walkTo(n, side, -9.8, 5.2, () => n.goTo(side, -12.4, 5.2, () => {
            if (isVictim) {
              n.goTo(side * 5 + (Math.random() - 0.5), -14.8, 4.6, () => { n.panic = false; n.setExpression('scared'); victims.push(n); });
            } else {
              const far = (side < 0 ? -1 : 1) * 30;
              n.goTo(far, -14 - Math.random() * 3, 5.6, () => vanish(n));
            }
          }));
        }, 700 + i * 380 + Math.random() * 250);
      });
    }

    // Personal y familias: corren a la bodega por el camino libre y cierran la puerta
    const BODEGA_SPOTS = { 'Marta': [-3.2, 16.6], 'Nico': [-5.9, 15.0], 'Guardia Pérez': [3.0, 18.2], 'Doña Carmen': [-6.1, 17.2], 'Don Héctor': [5.6, 16.0] };
    const BODEGA_IN = { 'Lucho': [1.8, 15.2], 'Doña Rosa': [-1.0, 15.6], 'Don Beto': [-2.6, 13.8] };
    function startStaffRun() {
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && !door.open) { world.toggleDoor(door); creak(); }
      const sw = window.WAREHOUSE_SWITCH; if (sw && !sw.on) sw.toggle();      // se enciende la luz de la bodega
      world.lockBackDoor && world.lockBackDoor(true);                          // la puerta del callejón queda trabada con la barra
      const crew = BODEGA_CREW.map(npcByName).filter(Boolean);
      let arrived = 0, closed = false;
      const closeBodega = () => {                 // la puerta queda ABIERTA: Fede, Lucho, Beto y Rosa todavía tienen que entrar
        if (closed) return; closed = true;
        crew.forEach(n => { const sp = BODEGA_SPOTS[n.name]; if (sp && (n.script || n.g.position.z < 11.3)) { n.script = null; n.g.position.set(sp[0], 0, sp[1]); } });
        say('MARTA', '¡Adentro, adentro! ¡Acá estamos seguros!', 2800, '#c9f7d6');
      };
      say('MARTA', '¡Vamos, vamos! ¡A la bodega, rápido!', 2800, '#c9f7d6');
      crew.forEach((n, i) => {
        n.path = null; n.setExpression('scared');
        setTimeout(() => {
          if (n.frozen) return;
          const sp = BODEGA_SPOTS[n.name];
          walkTo(n, sp[0], sp[1], 4.8, () => { if (++arrived >= crew.length) setTimeout(closeBodega, 500); });
        }, i * 280);
      });
      setTimeout(closeBodega, 17000);
    }

