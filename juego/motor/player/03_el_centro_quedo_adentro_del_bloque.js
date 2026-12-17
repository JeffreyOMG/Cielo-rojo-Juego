// ═══ MOTOR · player · 03/04 ═══ contiene: collide, r, bx, cx, cz, dx, dist, th ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // v76: colisión en 3 etapas: muebles/paredes → autos y NPC → muebles/paredes otra vez (si un NPC o un auto empuja a Fede
  // contra una pared, ya no queda metido adentro del bloque). Los seguidores (nonBlocking) no cuentan.
  _collideStatic(r) {
    const b = this.world.bound;
    const bx = (this.pos.z > 38 && b.xCity) ? b.xCity : (this.pos.z < -9.5 && b.xFront) ? b.xFront : b.x; this.pos.x = Math.max(-bx, Math.min(bx, this.pos.x));
    this.pos.z = Math.max(-b.z, Math.min(b.zMax || b.z, this.pos.z));
    // v189: si el mundo ofrece `colNear` (rejilla de colisiones, cap. 2), solo se revisan las cajas cercanas, en el mismo orden que en `colliders` → mismo resultado.
    //       Si en algún momento un empujón se aleja más de 0,8 m del punto de partida (caso raro: el centro quedó adentro de un bloque grande, ya podrían
    //       tocarse cajas que la rejilla no trajo) se descarta y se repite ESA MISMA pasada recorriendo todo, como siempre. Así el resultado es idéntico.
    const near = this.world.colNear ? this.world.colNear(this.pos.x, this.pos.z, r) : null, x0 = this.pos.x, z0 = this.pos.z;
    if (near && this._collideRun(r, near, x0, z0)) { this.pos.x = x0; this.pos.z = z0; this._collideRun(r, null, x0, z0); }
  }
  _collideRun(r, near, x0, z0) {
    const py = this.pos.y || 0, cols = this.world.colliders, N = near ? near.length : cols.length;
    for (let k = 0; k < N; k++) {
      const c = cols[near ? near[k] : k];
      // v129: colisionadores con altura (muebles y paredes de un piso no frenan a quien está en otro piso)
      if ((c.y1 !== undefined && py >= c.y1 - 0.25) || (c.y0 !== undefined && py + 1.7 <= c.y0 + 0.25)) continue;
      const cx = Math.max(c.minX, Math.min(this.pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(this.pos.z, c.maxZ));
      const dx = this.pos.x - cx, dz = this.pos.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < r) {
        if (dist > 0.0001) { this.pos.x += (dx / dist) * (r - dist); this.pos.z += (dz / dist) * (r - dist); }
        else {
          // el centro quedó adentro del bloque: salimos por el lado más cercano
          const l = this.pos.x - c.minX, rr = c.maxX - this.pos.x, t = this.pos.z - c.minZ, bt = c.maxZ - this.pos.z;
          const m = Math.min(l, rr, t, bt);
          if (m === l) this.pos.x = c.minX - r; else if (m === rr) this.pos.x = c.maxX + r;
          else if (m === t) this.pos.z = c.minZ - r; else this.pos.z = c.maxZ + r;
        }
        if (near && (Math.abs(this.pos.x - x0) > 0.8 || Math.abs(this.pos.z - z0) > 0.8)) return true;   // empujón largo: que repita la pasada completa
      }
    }
    return false;
  }
  _collideDynamic(r) {
    // los autos en movimiento son sólidos (caja alrededor de cada uno)
    for (const m of (this.world.movers || [])) {
      const th = m.g.rotation.y, hx = Math.abs(Math.cos(th)) * m.hl + Math.abs(Math.sin(th)) * m.hw, hz = Math.abs(Math.sin(th)) * m.hl + Math.abs(Math.cos(th)) * m.hw;
      const px = m.g.position.x, pz = m.g.position.z;
      const cx = Math.max(px - hx, Math.min(this.pos.x, px + hx)), cz = Math.max(pz - hz, Math.min(this.pos.z, pz + hz));
      const dx = this.pos.x - cx, dz = this.pos.z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 0.0001) { this.pos.x += (dx / d) * (r - d); this.pos.z += (dz / d) * (r - d); }
        else { const sx = this.pos.x < px ? -1 : 1; this.pos.x = px + sx * (hx + r); }
      }
    }
    // los NPC son sólidos (círculo alrededor de cada uno)
    for (const n of (this.world.npcs || [])) {
      if (n.nonBlocking || !n.g.visible) continue;   // seguidores (Rosa, Beto) e invisibles no frenan a Fede
      const dx = this.pos.x - n.g.position.x, dz = this.pos.z - n.g.position.z;
      const min = r + 0.3 * n.g.scale.x + 0.22, d = Math.hypot(dx, dz);   // +0.22: espacio personal, para que las manos y la cámara no se metan en el NPC
      if (d < min && d > 0.0001) { this.pos.x += (dx / d) * (min - d); this.pos.z += (dz / d) * (min - d); }
    }
  }
  collide() {
    const r = 0.38;
    this._collideStatic(r); this._collideStatic(r);
    this._collideDynamic(r);
    this._collideStatic(r);
  }

  findTarget() {
    this.target = null;
    this.npcTarget = null;
    this.doorTarget = null;
    const f = this.forward();
    for (const d of (this.world.doors || [])) {
      const dx = d.x - this.pos.x, dz = d.z - this.pos.z, dist = Math.hypot(dx, dz);
      if (dist > 0.95 && dist < 2.6 && (dx / dist) * f.x + (dz / dist) * f.z > 0.7 && Math.abs((d.y || 0) - (this.pos.y || 0)) < 1.8) this.doorTarget = d;
    }
    // NPC con quien se puede hablar (los de la vereda no)
    let bn = 2.8;
    for (const n of (this.world.npcs || [])) {
      if (n.g.position.z < -10.5 || !n.lines.length || !NPC.TALKERS.includes(n.name)) continue;
      const to = new THREE.Vector3(n.g.position.x - this.pos.x, 0, n.g.position.z - this.pos.z);
      const d = to.length();
      if (d < bn && to.normalize().dot(f) > 0.75) { bn = d; this.npcTarget = n; }
    }
    if (this.held) return;
    let best = 2.4;
    for (const it of this.world.items) {
      const to = new THREE.Vector3(it.position.x - this.pos.x, 0, it.position.z - this.pos.z);
      const d = to.length();
      if (d < best && to.normalize().dot(f) > 0.6) { best = d; this.target = it; }
    }
  }

  setMood(m) { this.armsAmb.intensity = (0.5 - 0.27 * m) * (typeof Lighting !== 'undefined' ? Lighting.ambK : 1); }

  update(dt, pad) {
    if (window.CAM_ZOOM && window.CAM_ZOOM(dt, this.cam)) return;   // v46: zoom a la pantalla de la caja
    if (window.PHONE_IS_OPEN) return; // el teléfono pausa movimiento y cámara del jugador
    const k = this.keys;
    pad = pad || { lx: 0, ly: 0, rx: 0, ry: 0, run: false, aPressed: false };
    const I = window.INPUT;
    const runWanted = !!(I.down('run', k) || pad.run);
    let f = (I.down('forward', k) ? 1 : 0) - (I.down('back', k) ? 1 : 0) - pad.ly;
    let r = (I.down('right', k) ? 1 : 0) - (I.down('left', k) ? 1 : 0) + pad.lx;
    const mag = Math.hypot(f, r);
    if (mag > 1) { f /= mag; r /= mag; }
    const run = window.VITALS ? window.VITALS.run(runWanted && f > 0.3, dt) : runWanted;   // energía: correr se agota
    const speedMax = run && f > 0.3 ? 5.8 : 3.3;
    // mirar con el stick derecho
    this.yaw -= pad.rx * 2.8 * dt;
    this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch - pad.ry * 2.8 * dt * 0.75));
    if (pad.aPressed && this.isActive()) this.interact();

    const fw = this.forward();
    const rt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const dir = fw.multiplyScalar(f).add(rt.multiplyScalar(r));
    dir.multiplyScalar(speedMax);
    this.vel.lerp(dir, 1 - Math.exp(-12 * dt));
    this.pos.addScaledVector(this.vel, dt);
    this.collide();
    // v129: altura del piso bajo los pies (escaleras y pisos altos de las casas); sin pisos altos queda en 0
    { const gy = this.world.groundAt ? this.world.groundAt(this.pos.x, this.pos.z, this.pos.y || 0) : 0; this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 16); if (Math.abs(gy - this.pos.y) < 0.002) this.pos.y = gy; }
    const speed = this.vel.length();
    const running = run && speed > 4;
    const mv = Math.min(1, speed / 3.3);

    // Cámara con balanceo al caminar
    this.t += dt;
    this.phase += dt * (running ? 11 : 8) * mv;
    const bob = Math.sin(this.phase * 2) * 0.035 * mv * (running ? 1.4 : 1);
    this.cam.position.set(this.pos.x, (this.pos.y || 0) + 1.65 + bob, this.pos.z);
    this.cam.rotation.order = 'YXZ';
    this.cam.rotation.set(this.pitch, this.yaw, 0);

