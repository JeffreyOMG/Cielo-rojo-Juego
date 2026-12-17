// ═══ MOTOR · main · 02/03 ═══ contiene: padToast, still, mood, nearSwitch, _swD, aimSwitch, sw, switchFree ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // Mando conectado / desconectado: aviso, y si se desconecta jugando con él, pausa para no quedar sin control
    const padToast = (m) => { try { window.MENU_API && window.MENU_API.toast && window.MENU_API.toast(m, 2400); } catch (e) {} };
    window.addEventListener('gamepadconnected', () => { if (window.INPUT) window.INPUT.decorate(); padToast('🎮 Mando conectado'); });
    window.addEventListener('gamepaddisconnected', () => {
      const still = window.INPUT && window.INPUT.connectedPad();
      if (!still && started && padActive && !window.__CUTSCENE) pauseGame();
      padToast('🎮 Mando desconectado' + (!still && started ? ' · reconectalo para seguir' : ''));
    });

    // Interruptor de la bodega: tecla asignada (F por defecto) o botón del mando
    let mood = 0, moodTarget = 0, scared = false;
    Lighting.onChange(() => player.setMood(mood));   // v97: los brazos también siguen la intensidad de luz
    const nearSwitch = () => { const sw = window.WAREHOUSE_SWITCH; return !!sw && player.pos.z > 11.25 && Math.hypot(player.pos.x - sw.x, player.pos.z - sw.z) < 1.9; };   // del lado de la bodega
    // v53: el cartel/acción con «interactuar» solo si Fede está cerca Y apuntando al interruptor (la palanca de la pared)
    const _swD = new THREE.Vector3(), _swF = new THREE.Vector3();
    const aimSwitch = () => {
      if (!nearSwitch()) return false;
      const sw = window.WAREHOUSE_SWITCH;
      _swD.set(sw.x - camera.position.x, 1.5 - camera.position.y, 11.27 - camera.position.z).normalize();
      camera.getWorldDirection(_swF);
      return _swD.dot(_swF) > 0.8;                      // ~25° de margen alrededor de la palanca
    };
    const switchFree = () => aimSwitch() && !player.target && !player.doorTarget && !player.held;
    const toggleSwitch = () => {
      const sw = window.WAREHOUSE_SWITCH; if (!sw) return;
      if (nearSwitch() && !sw.on && window.__POWER_OUT) { sw.set(true); if (NPC.onSay) NPC.onSay('FEDE', 'No hay luz. Se cortó la corriente.', 2200, '#ffffff'); return; }   // v100
      if (nearSwitch()) { sw.toggle(); if (NPC.onSay) NPC.onSay('FEDE', sw.on ? 'Encontré el interruptor. La luz funciona.' : 'Apagué la luz.', 2300, '#ffffff'); }
    };
    document.addEventListener('keydown', (e) => {
      if (window.INPUT.capturing || window.INPUT.uiKey(e)) return;
      if (window.INPUT.matches(e, 'switch') && !e.repeat) toggleSwitch();
      else if (window.INPUT.matches(e, 'interact') && !e.repeat && switchFree()) toggleSwitch();   // también con la tecla de interactuar
    });

    // Mensaje "[E] ..." (o "[A] ..." con mando) sobre lo que Fede puede hacer
    const prompt = document.getElementById('prompt'), darkVeil = document.getElementById('darkVeil'); let darkV = 0;
    function updatePrompt() {
      const K = window.INPUT.keyHtmlFor('interact'), sp = (t) => K + ' ' + t;   // v80: dispositivo único
      let msg = '';
      if (player.held) msg = sp('Soltar ' + player.held.userData.name);
      else if (player.target) msg = sp('Agarrar ' + player.target.userData.name);
      else if (player.doorTarget) msg = sp((player.doorTarget.open ? 'Cerrar ' : 'Abrir ') + player.doorTarget.name);
      else if (aimSwitch()) msg = sp(window.WAREHOUSE_SWITCH.on ? 'Apagar la luz' : (window.__POWER_OUT ? 'Probar el interruptor' : 'Encender la luz'));
      if (window.INV_PROMPT && !window.STORY_PROMPT) msg = window.INV_PROMPT.replace(/\[E\]/g, K);   // v118: cajas de comida de la bodega
      if (window.STORY_PROMPT) { const both = window.INPUT.device() === 'touch' ? K : window.INPUT.keyHtmlFor('interact', 'kb') + ' o ' + window.INPUT.keyHtmlFor('interact', 'pad'); msg = window.STORY_PROMPT.replace(/\[E\/A\]/g, both).replace(/\[E\]/g, K); }   // v159: «[E/A]» muestra la tecla Y el botón del mando («E o A»)
      if (window.__CUTSCENE) msg = '';   // v90: en cinemáticas no se muestra «Cerrar la puerta…» aunque el CSS no llegue a ocultarlo
      if (prompt.dataset.m !== msg) { prompt.dataset.m = msg; prompt.innerHTML = msg; }
      prompt.style.display = msg ? 'block' : 'none';
    }

    window.addEventListener('resize', () => {
      const a = window.innerWidth / window.innerHeight;
      camera.aspect = armsCam.aspect = a;
      camera.updateProjectionMatrix();
      armsCam.updateProjectionMatrix();
      applyQuality(GFX.q, GFX.scale);   // v139: recalcula la resolución (incluye setSize); con 1080p/1440p/4K elegidos depende del alto de la ventana
    });

    // Los NPC no atraviesan muebles: se los empuja fuera de los bloques sólidos
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let storeCols = [], storeColsN = -1;           // v32: solo los muebles del interior (se recalcula si cambia la lista)
    function npcAvoid(n) {
      const p = n.g.position;
      if (n._ax === p.x && n._az === p.z) return;  // quieto: no hay nada que corregir
      n._ax = p.x; n._az = p.z;
      if (n.name !== 'Sombra' && !n.frozen) {      // v78: separación entre NPC (ya no se superponen al caminar o seguir a Fede); solo se mueve el que camina
        for (const o of (world.npcs || [])) {
          if (o === n || o.name === 'Sombra' || !o.g.parent || o.g.position.x > 500) continue;
          const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z, d2 = dx * dx + dz * dz;
          if (d2 < 0.3 && d2 > 1e-6) { const d = Math.sqrt(d2), push = (0.55 - d) * 0.5; p.x += dx / d * push; p.z += dz / d * push; }
        }
      }
      if (p.z < -10.5) return;                     // los de la vereda no (contra muebles)
      if (storeColsN !== world.colliders.length) { storeColsN = world.colliders.length; storeCols = world.colliders.filter((c) => !c.end && c.maxZ > -10.8 && c.minZ < 22 && c.maxX < 13 && c.minX > -13); }
      const r = 0.3 * n.g.scale.x;
      for (const c of storeCols) {
        const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ);
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d < r && d > 0.0001) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); }
      }
    }

    // Charla ambiente: de vez en cuando alguien cercano dice algo
    let chatter = 8;

    // v36: cuántas mallas dibujables tienen los NPC visibles (aprox. de cuántas llamadas se llevan)
    const npcMeshCount = () => { let c = 0; chars.list.forEach((n) => { if (!n.g.visible) return; n.g.traverse((o) => { if (o.isMesh && o.visible) c++; }); }); return c; };
    const NPC_KEEP = { 'Lucho': 1, 'Marta': 1, 'Doña Rosa': 1, 'Don Ramón': 1, 'Joaquín': 1, 'Doña Elena': 1, 'Don Beto': 1, 'Sombra': 1, 'Herido': 1 };
    const LOD_OUT = 15, LOD_IN = 12;   // metros (con histéresis para que no parpadee)
    let ambK = 0; chars.list.forEach((n) => { if (n.name === 'Transeúnte' || n.name === 'Peatón lejano') n.ambI = ambK++; });   // los decorativos se pueden reducir a la mitad
