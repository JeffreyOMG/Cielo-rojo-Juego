// ═══ CAP 1 · TRAMA · alerta_panico_y_sombras · 03/03 ═══ contiene: nearStreetNpc, best, askStreetNpc, n, line, betoJoinsStreet, b, route ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function nearStreetNpc(p) {
      let best = null, bd = 2.4;
      streetPeople.forEach(n => { if (!n.g.parent) return; const d = Math.hypot(n.g.position.x - p.x, n.g.position.z - p.z); if (d < bd) { bd = d; best = n; } });
      return best;
    }
    function askStreetNpc() {
      if (phase !== 'street') return false;
      const n = nearStreetNpc(player.pos); if (!n || !n.ask) return false;
      window.STORY_PROMPT = '';
      const line = n.ask[(n.li = (n.li || 0) + 1) % n.ask.length];
      if (n.dead) { say('FEDE', line, 2600, '#e6d3ff'); return true; }   // v107: los muertos no contestan; Fede solo los mira
      say('FEDE', n.name === 'Herido' ? '¿Estás bien? ¿Qué te pasó?' : '¿Qué está pasando? ¿Sabés algo?', 1800, '#e6d3ff');
      setTimeout(() => say(n.name === 'Herido' ? 'PERSONA HERIDA' : 'VECINO', line, 3200, '#ffb4a8'), 1900);
      return true;
    }
    function betoJoinsStreet() {
      const b = npcByName('Don Beto'); if (!b || !b.g.parent) return; if (NIGHT.follow) return;
      b.frozen = false; b.script = null; b.path = null; b.panic = false; b.turn = true; b.setExpression('worried');
      walkTo(b, 5.0, 19.6, 2.2, () => {
        const route = [[5.0,22.4],[5.0,30.0],[5.0,38.0],[3.0,46.0],[1.0,52.0]]; let i = 0;
        const st = () => { if (i >= route.length) { b.speed = 1.0; return; } const p = route[i++]; b.goTo(p[0], p[1], 2.2, st); };
        st();
      });
    }

    // v114 · Doña Rosa se tropieza camino a la bodega y NO la esperan: nunca llega (queda la duda de la voz en la puerta)
    function rosaTrips(rosa) {
      if (!rosa || !rosa.g.parent) return;
      const t0 = performance.now(), x0 = rosa.g.position.x, z0 = rosa.g.position.z;
      let said = false;
      const iv = setInterval(() => {
        if (window.__PAUSED) return;
        if (!rosa.g.parent || phase !== 'toBodega') { clearInterval(iv); return; }
        if (!NIGHT.rosaDown) {                                         // todavía corre con todos…
          const el = performance.now() - t0, moved = Math.hypot(rosa.g.position.x - x0, rosa.g.position.z - z0);
          if (el < 1600 || (moved < 5.5 && rosa.g.position.z < 2.5 && el < 6500)) return;
          // …y se tropieza: cae de cara al piso y ya no se levanta
          NIGHT.rosaDown = true; rosa._downT = performance.now();
          rosa.script = null; rosa.path = null; rosa.speed = 1.1; rosa.turn = false; rosa.frozen = true;
          poseWrap(rosa); rosa._pose = 'fall'; rosa.setExpression('scared');
          tone(150, .25, .1, 'square'); setTimeout(() => tone(90, .3, .08, 'sine'), 90);
          say('DOÑA ROSA', '¡Ay! ¡Mi pie! ¡Fede… esperame!', 2600, '#e6d3ff');
          setTimeout(() => say('DON BETO', '¡No podemos esperar! ¡A la bodega, YA!', 2800, '#ffd6a5'), 2700);
          setTimeout(() => say('LUCHO', '¡Vamos, Fede! ¡Que se levante y nos siga!', 2800, '#c9f7d6'), 5600);
          objectiveSet('Doña Rosa se cayó. No hay tiempo: corré a la BODEGA con Don Beto y Lucho.');
          return;
        }
        if (!said && performance.now() - rosa._downT > 6200 && Math.hypot(rosa.g.position.x - player.pos.x, rosa.g.position.z - player.pos.z) < 3) {   // si Fede se acerca igual, ella lo manda adelante
          said = true;
          say('DOÑA ROSA', '¡Andá, querido, andá! ¡Ya los alcanzo!', 2600, '#e6d3ff');
          setTimeout(() => say('DON BETO', '¡FEDE! ¡LA PUERTA!', 1800, '#ffb4a8'), 2000);
        }
      }, 150);
    }
    function placeInBodega(n) { const sp = BODEGA_IN[n.name]; if (sp) { n.script = null; n.g.position.set(sp[0], 0, sp[1]); n.g.rotation.y = Math.PI; } }
    async function finishChaos() {
      if (chaosDone) return; chaosDone = true;
      const lucho = npcByName('Lucho'), rosa = npcByName('Doña Rosa'), beto = npcByName('Don Beto');
      phase = 'toBodega'; window.__toBodegaT0 = performance.now();
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && !door.open) { world.toggleDoor(door); creak(); }
      say('LUCHO', '¡Fede! ¡A la bodega, ahí está todo el personal! ¡Rápido, vamos todos!', 3600, '#c9f7d6');
      objectiveSet('Seguí a todos a la BODEGA (puerta del fondo). Seguí la flecha amarilla.');
      notify('Todos van a la bodega. Seguilos.', 3500);
      const go = (n, speed, then) => { n.turn = false; walkTo(n, BODEGA_IN[n.name][0], BODEGA_IN[n.name][1], speed, () => { n.g.rotation.y = Math.PI; if (then) then(); }); };
      go(lucho, 3.8);
      setTimeout(() => say('DOÑA ROSA', '¿A la bodega? ¿Pero por qué…? Bueno, querido, voy con ustedes.', 3600, '#e6d3ff'), 1800);
      go(rosa, 4.2); rosaTrips(rosa);   // v114: se tropieza antes de llegar
      go(beto, 4.2, () => beto.setExpression('worried'));
      setTimeout(() => [lucho, beto].forEach(n => { if (n.script || n.g.position.z < 11.6) placeInBodega(n); }), 12000);   // v114: Rosa no
    }
    const inBodega = (n) => n.g.position.z > 11.7 && n.g.position.z < 21;
    function enterBodega() {
      phase = 'insideChaos';
      if (window.BODEGA_FX) window.BODEGA_FX.blockMain(true);   // v50: la salida del callejón queda tapada con cajas desde que entramos
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && door.open) { world.toggleDoor(door); slam(); }
      if (door) { door.locked = true; door.lockMsg = 'La puerta de la bodega está cerrada. Don Beto dijo que no se abre nada.'; }   // v157: trabada desde que entramos (antes se podía abrir hasta que las cajas la tapaban); solo se abre en la decisión (BODEGA_FX.blockSuper(false) la destraba)
      { const sw = window.WAREHOUSE_SWITCH; if (sw && !sw.on && !window.__POWER_OUT) sw.set(true); }   // v157: la luz está prendida al entrar
      window.__bodegaT0 = performance.now();
      objectiveSet('Estás en la bodega con el personal. Doña Rosa quedó afuera. Acercate a Don Beto y escuchalo.');
      notify('La puerta de la bodega se cierra. Doña Rosa quedó afuera.', 3500);
      const ro = npcByName('Doña Rosa');   // v114: se oye su voz tras la puerta y ya no se la ve más (¿qué le pasó?)
      setTimeout(() => say('DOÑA ROSA', '¡Fede…! ¡No me dejen acá…!', 2600, '#e6d3ff'), 1200);
      setTimeout(() => { if (ro && ro.g.parent) vanish(ro); }, 1800);
      barricadeSuperDoor();
    }
    // v101: el Guardia y Nico arrastran cajas y tapan la puerta que da al súper (la salida del callejón ya está tapada desde el principio)
    async function barricadeSuperDoor() {
      const FX = window.BODEGA_FX; if (!FX || !FX.blockSuper || window.__SUPER_BLOCKED) return; window.__SUPER_BLOCKED = true;
      await delay(2600);
      const crew = ['Guardia Pérez', 'Nico'].map(npcByName).filter(n => n && n.g.parent && !n.frozen);
      if (!crew.length) { FX.blockSuper(true, true); return; }
      say('GUARDIA PÉREZ', '¡Nico, ayudame! Tapemos la puerta del súper con lo que haya.', 3400, '#c9f7d6');
      const home = crew.map(n => [n.g.position.x, n.g.position.z]);
      let done = 0, placed = false;
      const place = () => {
        if (placed) return; placed = true;
        crew.forEach(n => { n.holdBox(false); n.g.rotation.y = Math.PI; });
        FX.blockSuper(true, true);
        [0, 450, 900, 1350, 1800].forEach(ms => setTimeout(() => tone(95 - ms * 0.01, .18, .09, 'square'), ms + 200));
        setTimeout(() => notify('Taparon la puerta del súper con cajas.', 2600), 1900);
        setTimeout(() => crew.forEach((n, i) => { n.turn = true; walkTo(n, home[i][0], home[i][1], 2.2, () => { n.g.rotation.y = Math.PI; }); }), 2600);
      };
      crew.forEach((n, i) => {
        n.script = null; n.path = null; n.turn = false; n.setExpression('worried'); n.holdBox(true);
        walkTo(n, i ? 0.7 : -0.7, 13.7, 2.4, () => { n.g.rotation.y = Math.PI; setTimeout(() => { if (++done >= crew.length) place(); }, 700); });
      });
      setTimeout(place, 16000);   // respaldo: si alguno se traba en el camino, las cajas igual se ponen
    }

