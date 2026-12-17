// ═══ MOTOR · player · 02/04 ═══ contiene: bind, inv, forward, readPad, I, out, gp, dz ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  bind(dom) {
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== dom) return;
      this.usingPad = false;
      const inv = (window.INPUT && window.INPUT.state.mouseInvY) ? -1 : 1;
      this.yaw -= e.movementX * 0.0022 * (this.mouseSensitivity || 1) * (1 - 0.45 * (this.aimK || 0));
      this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch - inv * e.movementY * 0.0022 * (this.mouseSensitivity || 1) * (1 - 0.45 * (this.aimK || 0))));
    });
    document.addEventListener('keydown', (e) => {
      if (window.INPUT && window.INPUT.uiKey(e)) return;   // v81: con el menú abierto la tecla es del menú: no mueve ni interactúa
      this.keys[e.code] = true;
      this.usingPad = false;
      if (window.INPUT && window.INPUT.capturing) return;
      if (window.INPUT && window.INPUT.matches(e, 'interact') && !e.repeat && this.isActive() && !window.PHONE_IS_OPEN) this.interact();   // v82: nada en cola mientras el celu/caja está abierto
    });
    document.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
  }

  forward() {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  // ---------- mando (Xbox / estándar) ----------
  // Stick izq: moverse · Stick der: mirar · A: interactuar · L3 o RT: correr · Y: cielo rojo · Menú: pausa
  readPad(dt) {
    const I = window.INPUT, C = I.state;
    const out = { connected: false, lx: 0, ly: 0, rx: 0, ry: 0, run: false, aPressed: false, bPressed: false, xPressed: false, yPressed: false, startPressed: false, upPressed: false, downPressed: false, leftPressed: false, rightPressed: false,
      interactPressed: false, phonePressed: false, cancelPressed: false, switchPressed: false };
    const gp = I.connectedPad();                       // mando activo (el último que se usó)
    if (!gp || I.capturing) { this.padPrev = {}; this.lookHold = 0; return out; }
    out.connected = true;
    const dz = (x, y, d) => {
      const m = Math.hypot(x, y);
      if (m < d) return [0, 0];
      const k = (Math.min(1, m) - d) / (1 - d) / m;
      return [x * k, y * k];
    };
    // «Zurdo»: se intercambian los sticks (izquierdo mira, derecho mueve)
    const mi = C.swap ? 2 : 0, li = C.swap ? 0 : 2;
    const [lx, ly] = dz(gp.axes[mi] || 0, gp.axes[mi + 1] || 0, Math.max(0.05, Math.min(0.4, (C.mdead == null ? 20 : C.mdead) / 100)));
    const [rx0, ry0] = dz(gp.axes[li] || 0, gp.axes[li + 1] || 0, Math.max(0.02, Math.min(0.4, (C.dead || 0) / 100)));
    out.lx = lx; out.ly = ly;
    // curva elegida + velocidad (sensibilidad horizontal/vertical) + aceleración al mantener el stick al fondo
    const mag = Math.hypot(rx0, ry0);
    this.lookHold = mag > 0.85 ? Math.min(1, (this.lookHold || 0) + (dt || 0.016) / 0.5) : Math.max(0, (this.lookHold || 0) - (dt || 0.016) * 3);
    const boost = 1 + (C.accel / 14) * this.lookHold * 1.2;
    out.rx = I.shape(rx0) * (C.padH / 8) * boost * (C.invX ? -1 : 1);
    out.ry = I.shape(ry0) * (C.padV / 6) * boost * (C.invY ? -1 : 1);
    { const aimS = 1 - 0.45 * (this.aimK || 0); out.rx *= aimS; out.ry *= aimS; }   // apuntando se gira más despacio
    const btn = (i) => i != null && i >= 0 && I.padOn(gp, i);   // v81: respeta los botones consumidos por el menú
    const act = (a) => I.padOf(a).some(btn);
    const now = { interact: act('interact'), phone: act('phone'), cancel: act('cancel'), sw: act('switch'), run: I.padOf('run').some((b) => !(window.__HAS_PISTOL && !this.held && b === 7) && btn(b)), up: btn(12), down: btn(13), left: btn(14), right: btn(15), start: btn(9) || btn(8) };   // Menú/Start (o Select) = pausa
    // «Correr con el stick»: con el stick de moverse al fondo se corre sin apretar nada
    out.run = now.run || (!!C.autoRun && Math.hypot(lx, ly) > 0.94);
    const edge = (k) => now[k] && !this.padPrev[k];
    out.interactPressed = edge('interact'); out.phonePressed = edge('phone'); out.cancelPressed = edge('cancel'); out.switchPressed = edge('sw');
    // alias por compatibilidad con el resto del código (A = interactuar, B = cancelar, X = teléfono, Y = interruptor)
    out.aPressed = out.interactPressed; out.bPressed = out.cancelPressed; out.xPressed = out.phonePressed; out.yPressed = out.switchPressed;
    out.upPressed = edge('up'); out.downPressed = edge('down'); out.leftPressed = edge('left'); out.rightPressed = edge('right');
    out.startPressed = edge('start');
    if (window.__INV_WHEEL) { out.lx = out.ly = out.rx = out.ry = 0; out.run = false; out.interactPressed = out.phonePressed = out.cancelPressed = out.switchPressed = out.aPressed = out.bPressed = out.xPressed = out.yPressed = false; }   // v119: rueda de inventario abierta
    this.padPrev = now;
    if (lx || ly || rx0 || ry0 || now.interact || now.phone || now.cancel || now.sw || now.run) this.usingPad = true;
    return out;
  }

  rumble(ms, mag) {
    if (window.REFUGIO_SETTINGS && window.REFUGIO_SETTINGS.vib === false) return;
    try {
      const p = window.INPUT && window.INPUT.connectedPad();
      if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: mag, weakMagnitude: mag * 0.8 });
    } catch (e) { /* sin vibración, no pasa nada */ }
  }

  interact() {
    if (this.act > 0) return;
    this.act = 0.45;
    this.queued = true;
  }

  doAction() {
    if (this.held) {
      // Soltar: sobre la cinta si hay superficie delante, si no en el piso
      const it = this.held;
      this.R.remove(it);
      it.scale.set(1, 1, 1);
      it.rotation.set(0, 0, 0);
      const b = this.world.bound;
      const p = this.pos.clone().add(this.forward().multiplyScalar(1.5));
      const inB = this.pos.z > 11 && this.pos.z < 21;      // bodega
      const inA = this.pos.z >= 21;                         // callejón
      if (inB) { p.x = Math.max(-7.3, Math.min(7.3, p.x)); p.z = Math.max(11.7, Math.min(20.5, p.z)); }
      else if (inA) { const al = this.pos.z < 40; p.x = al ? Math.max(2.9, Math.min(7.1, p.x)) : Math.max(-11, Math.min(11, p.x)); p.z = Math.max(21.6, Math.min(117, p.z)); }
      else { const bx2 = (p.z < -9.5 && b.xFront) ? b.xFront : b.x; p.x = Math.max(-bx2, Math.min(bx2, p.x)); p.z = Math.max(-b.z, Math.min(10.4, p.z)); }
      let y = (this.pos.y || 0) + it.userData.half;
      for (const s of this.world.surfaces) {
        if (p.x > s.minX && p.x < s.maxX && p.z > s.minZ && p.z < s.maxZ) y = s.y + it.userData.half;
      }
      it.position.set(p.x, y, p.z);
      this.world.scene.add(it);
      this.world.items.push(it);
      this.held = null;
    } else if (this.target) {
      // Agarrar con la mano derecha
      const it = this.target;
      this.world.scene.remove(it);
      this.world.items.splice(this.world.items.indexOf(it), 1);
      it.position.set(0, 0.05, -0.7);
      it.rotation.set(0.05, 0.3, 0);
      it.scale.setScalar(1.15);
      this.R.add(it);
      this.held = it;
      this.rumble(70, 0.25);
    } else if (this.doorTarget) {
      if (this.doorTarget.locked) { if (typeof NPC !== 'undefined' && NPC.onSay) NPC.onSay('FEDE', this.doorTarget.lockMsg || 'Está trabada.', 2800, '#ffffff'); this.rumble(60, 0.2); return; }
      this.world.toggleDoor(this.doorTarget);
      this.rumble(90, 0.3);
    }
  }

