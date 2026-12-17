// ═══ CAP 1 · TRAMA · tutorial_y_objetivos · 01/02 ═══ contiene: TCH, PADMODE, kc, stick, hintFor, steps, hintEl, lastPadMode ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Tutorial: tildes, flecha, flecha guía sobre el objetivo
    // ============================================================
    const TCH = !!(window.TOUCH && window.TOUCH.enabled);
    // Controles explicados a medida que avanza el juego: una sola pista a la vez, debajo del OBJETIVO.
    const PADMODE = () => !!player.usingPad && !TCH;
    const kc = (act) => { const I = window.INPUT; return I && I.keyHtml ? I.keyHtml(act, PADMODE(), false) : ''; };
    const stick = (side) => window.INPUT && window.INPUT.stickGlyph ? window.INPUT.stickGlyph(side) : side;
    const hintFor = {
      look: () => TCH ? 'Arrastrá el dedo por la pantalla para <b>mirar</b>' : PADMODE() ? stick('R') + ' stick derecho para <b>mirar</b> alrededor' : 'Mové el <b>ratón</b> para <b>mirar</b> alrededor',
      move: () => TCH ? 'Usá el joystick de la izquierda para <b>caminar</b>' : PADMODE() ? stick('L') + ' stick izquierdo para <b>caminar</b>' : kc('forward') + kc('left') + kc('back') + kc('right') + ' <b>caminar</b>',
      run: () => TCH ? 'Empujá el joystick al máximo para <b>correr</b>' : 'Mantené ' + kc('run') + ' para <b>correr</b> (gasta ENERGÍA)',
      enter: () => 'La puerta se abre sola: <b>entrá</b> al súper',
      lucho: () => 'Acercate a <b>Lucho</b> y escuchalo',
      phone: () => TCH ? 'Tocá el botón 📱 para <b>abrir el teléfono</b>' : kc('phone') + ' <b>abrir el teléfono</b> · ' + kc('cancel') + ' cerrarlo',
      rosa: () => 'En la <b>caja 3</b>: ' + (TCH ? '✋' : kc('interact')) + ' agarrá cada producto y pasalo por el <b>escáner</b>, después <b>cobrá</b>'
    };
    const steps = Object.keys(hintFor).map(id => ({ id, done: false }));
    const hintEl = $('objectiveHint');
    let lastPadMode = false;
    function renderList() {
      const cur = steps.find(t => !t.done);
      if (alarmStarted || !cur) { hintEl.style.display = 'none'; return; }
      hintEl.style.display = 'block';
      hintEl.innerHTML = '<i>CONTROLES</i> ' + hintFor[cur.id]();
    }
    function tick(id) {
      const t = steps.find(x => x.id === id);
      if (id === 'enter') { const r = steps.find(x => x.id === 'run'); if (r) r.done = true; }
      if (t && !t.done) { t.done = true; renderList(); tone(1000, .1, .06); setTimeout(() => tone(1400, .12, .05), 110); }
    }
    renderList();
        let lastYaw = player.yaw, yawSum = 0; const startPos = player.pos.clone();

    // Objetivo actual: { x, z, label, npc }
    function guideTarget() {
      const at = (nm, label) => { const n = npcByName(nm); return n ? { x: n.g.position.x, z: n.g.position.z, label, npc: true } : null; };
      if (phase === 'arrive') return { x: 0, z: -10, label: 'ENTRADA' };
      if (phase === 'greet') return at('Lucho', 'LUCHO');
      if (phase === 'register' || phase === 'pay') return { x: SPOT.x, z: SPOT.z, label: 'TU CAJA 3' };
      if (phase === 'serve') return { x: SPOT.x, z: SPOT.z, label: 'TU CAJA 3' };
      if (phase === 'toBodega') return { x: 0, z: 10.8, label: 'BODEGA' };
      if (phase === 'searchExit') return { x: 5.0, z: 19.5, label: 'CAJAS' };
      if (phase === 'shadowsIn') return (NIGHT.gun && !NIGHT.gunTaken) ? { x: NIGHT.gun.position.x, z: NIGHT.gun.position.z, label: 'PISTOLA' } : { x: 5.0, z: 22.5, label: 'PUERTA DEL CALLEJÓN' };
      if (phase === 'insideChaos') return at('Don Beto', 'DON BETO');
      if (phase === 'exitAlley') return { x: 5, z: 40.5, label: 'SALIDA DEL CALLEJÓN' };
      if (phase === 'street') return { x: PH_DOOR.x, z: PH_DOOR.z, label: 'FARMACIA' };
      if (phase === 'decide') return { x: 0, z: 11.2, label: 'LA PUERTA · ¿ES ELLA?' };   // v114: Rosa ya no está en la bodega
      if (phase === 'toPharmacy') return { x: PH_DOOR.x, z: PH_DOOR.z, label: 'FARMACIA' };
      if (phase === 'pharmacy') return { x: MED.x, z: MED.z, label: 'MEDICAMENTO' };
      if (phase === 'leavePharmacy') return { x: -9.5, z: PH_DOOR.z, label: 'SALIDA' };
      if (phase === 'runCar') return window.__CHASE_GUIDE || { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };   // v81: flecha por el recorrido
      return null;
    }
    const wm = $('worldMarker'), wmt = $('worldMarkerTxt'), ea = $('edgeArrow'), eaIcon = $('edgeArrowIcon'), eat = $('edgeArrowTxt'), v3 = new THREE.Vector3(), vc = new THREE.Vector3();
    function tutorialTick(p) {
      yawSum += Math.abs(player.yaw - lastYaw); lastYaw = player.yaw;
      if (yawSum > 1.2) tick('look');
      if (Math.hypot(p.x - startPos.x, p.z - startPos.z) > 2.5) tick('move');
      if (window.VITALS && window.VITALS.st < 88) tick('run');
      const t = guideTarget();
      if (!t || phoneOpen || modal) { wm.style.display = 'none'; ea.style.display = 'none'; return t; }
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), txt = t.label + ' · ' + Math.round(d) + ' m';
      if (d < (t.npc ? 2.3 : 1.2)) { wm.style.display = 'none'; ea.style.display = 'none'; return t; }
      const W = window.innerWidth, H = window.innerHeight;
      v3.set(t.x, t.npc ? 2.55 : 1.2, t.z).project(G.camera);
      if (v3.z < 1 && Math.abs(v3.x) < 1.0 && Math.abs(v3.y) < 1.0) {
        // objetivo a la vista: ▼ grande que rebota sobre él
        ea.style.display = 'none'; wm.style.display = 'flex';
        wm.style.left = ((v3.x * 0.5 + 0.5) * W) + 'px';
        wm.style.top = ((-v3.y * 0.5 + 0.5) * H) + 'px';
        wmt.textContent = txt;
      } else {
        // fuera de pantalla (o a la espalda): flecha pegada al borde que apunta hacia donde girar
        wm.style.display = 'none';
        vc.set(t.x, t.npc ? 1.6 : 1.0, t.z).applyMatrix4(G.camera.matrixWorldInverse);
        let cx = vc.x, cy = vc.y;
        if (Math.hypot(cx, cy) < 1e-4) { cx = 1; cy = 0; }
        const sx = cx, sy = -cy, mx = Math.min(110, W * 0.14), my = Math.min(140, H * 0.2);
        const k = Math.min((W / 2 - mx) / (Math.abs(sx) || 1e-6), (H / 2 - my) / (Math.abs(sy) || 1e-6));
        ea.style.display = 'flex';
        ea.style.left = (W / 2 + sx * k) + 'px'; ea.style.top = (H / 2 + sy * k) + 'px';
        eaIcon.style.transform = 'rotate(' + Math.atan2(sy, sx) + 'rad)';
        eat.textContent = txt;
      }
      return t;
    }

