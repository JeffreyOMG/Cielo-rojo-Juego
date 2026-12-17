// ═══ MOTOR · npc · 03/04 ═══ contiene: holder, b, h, p, c, setExpression, T, say ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---- objetos que lleva ----
    if (this.carry === 'basket' || this.carry === 'bag') {
      const holder = new THREE.Group();
      holder.position.set(0, -0.6, 0.04);
      if (this.carry === 'basket') {
        const b = Toon.box(0.36, 0.17, 0.24, 0xe05a5a, 0.015); b.position.y = -0.07;
        holder.add(b);
        const h = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 5, 12, Math.PI), Toon.mat(0x333333));
        h.position.y = 0.02; h.rotation.y = Math.PI / 2;
        holder.add(h);
        ['yerba', 'leche'].forEach((t, i) => { const p = Products.create(t); p.position.set(-0.08 + i * 0.14, -0.14, 0); holder.add(p); });
      } else {
        const b = Toon.box(0.22, 0.34, 0.14, 0xc9a06a, 0.015); b.position.y = -0.14;
        holder.add(b);
        const p = Products.create('cereal'); p.position.set(0.0, -0.01, 0); p.scale.setScalar(0.7); holder.add(p);
      }
      this.arms[1].add(holder); this._holder = holder;   // v87: se guarda para poder ocultarlo cuando el cliente trae su bolsa de compras
    }
    if (this.carry === 'box') {
      const b = Toon.box(0.44, 0.32, 0.34, 0xc9a06a, 0.015);
      b.position.set(0, 1.0, 0.58);
      g.add(b);
      put(g, Toon.box(0.46, 0.04, 0.08, 0x8a6a3a, 0.008), 0, 1.0, 0.58);
    }
    if (this.carry === 'cart') {
      const c = Products.cart(1);
      c.position.set(0, 0, 1.0);
      g.add(c);
    }

    if (o.gear === 'baton') {                         // v146: bastón negro cruzado sobre el pecho, de la cadera izquierda al hombro derecho
      const bt = new THREE.Group(); bt.position.set(0, 0.98, 0.27 * build); bt.rotation.z = -0.82; bt.rotation.y = 0.08;
      bt.add(Toon.box(0.075, 1.0, 0.075, 0x1d1e24, 0.014));
      const grip = Toon.box(0.085, 0.26, 0.085, 0x0e0e12, 0.012); grip.position.y = -0.36; bt.add(grip);
      g.add(bt); this._baton = bt;
    }
    this.setExpression(this.defExpr);
    scene.add(g);
  }

  // neutral | happy | worried | angry | scared
  setExpression(e) {
    this.expr = e;
    const T = {
      neutral: { rz: 0, sy: 0.15, b: 0, by: 0, open: false },
      happy: { rz: Math.PI, sy: 1, b: 0, by: 0.015, open: false },
      worried: { rz: 0, sy: 0.8, b: 0.35, by: 0.03, open: false },
      angry: { rz: 0, sy: 0.7, b: -0.45, by: -0.02, open: false },
      scared: { rz: 0, sy: 1, b: 0.5, by: 0.05, open: true },
    }[e] || { rz: 0, sy: 0.15, b: 0, by: 0, open: false };
    this.mouth.rotation.z = T.rz;
    this.mouth.scale.set(1, T.sy, 1);
    this.mouth.position.y = T.rz ? -0.12 : (T.sy < 0.3 ? -0.15 : -0.18);
    this.mouth.visible = !T.open;
    this.mouthO.visible = T.open;
    this.mouthO.scale.y = 1.1;
    this.brows[0].rotation.z = T.b;
    this.brows[1].rotation.z = -T.b;
    this.brows.forEach((b) => { b.position.y = 0.16 + T.by; });
  }

  say(text, ms = 3800) {
    this.speakT = Math.min(2.8, ms / 1000);
    if (NPC.onSay) NPC.onSay(this.name, text, ms, this.color);
  }

  talk() {
    if (!this.lines.length) return;
    this.say(this.lines[this.li++ % this.lines.length]);
    this.wait = Math.max(this.wait, 4.5);
  }

  // v98: raisePhone(true, retraso, lectura): lo sacan del bolsillo, lo leen `lectura` segundos (por defecto 3,5–6,5 s; Infinity = no lo guardan solos) y lo GUARDAN.
  //      raisePhone(false) lo guarda ya. También lo guardan solos si entran en pánico o salen corriendo (ver _phoneAnim).
  raisePhone(v = true, delay, hold) {
    this.checkingPhone = v; this.phoneWant = v ? 1 : 0; this.phoneDelay = v ? (delay !== undefined ? delay : 0.15 + Math.random() * 1.1) : 0;   // cada uno reacciona en un momento distinto
    this.phoneHold = v ? (hold !== undefined ? hold : 3.5 + Math.random() * 3) : 0; this._phoneHeld = 0;
    if (v && !this.phoneProp) {
      const p = new THREE.Group();
      const body = Toon.box(0.1, 0.19, 0.022, 0x20252b, 0.008);
      const screenMat = new THREE.MeshBasicMaterial({ color: 0x9fdcff, fog: false });
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.16, 0.004), screenMat); screen.position.set(0, 0, 0.0125);
      p.add(body, screen);
      const bars = [];                                             // renglones que suben por la pantalla (como leer / deslizar)
      for (let i = 0; i < 3; i++) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.002), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); br.position.z = 0.016; p.add(br); bars.push(br); }
      // v89: la pantalla mira hacia la cara del NPC (antes miraba al techo)
      // v92: en v89 este comentario se «comió» las dos instrucciones siguientes (p.visible / p.userData) y _phoneAnim lanzaba un error en cada fotograma al sacar el celular
      p.position.set(0, -0.5, 0.05); p.rotation.x = -1.45; p.visible = false; p.userData = { screenMat, bars };
      this.arms[1].add(p); this.phoneProp = p;
    }
  }

  // v101: holdBox(true) → el NPC lleva una caja con los brazos al frente; holdBox(false) → la suelta
  holdBox(v = true) {
    this.carry = v ? 'box' : null;
    if (v && !this._boxProp) {
      const grp = new THREE.Group(); grp.position.set(0, 1.0, 0.58);
      grp.add(Toon.box(0.44, 0.32, 0.34, 0xc9a06a, 0.015));
      const st = Toon.box(0.46, 0.04, 0.08, 0x8a6a3a, 0.008); grp.add(st);
      this.g.add(grp); this._boxProp = grp;
    }
    if (this._boxProp) this._boxProp.visible = !!v;
  }

  goTo(x, z, speed, cb) { this.script = { x, z, cb }; this.speed = speed; }

  setPanic(v = true) { this.panic = v; if (v) { this.setExpression('scared'); this.wait = 0; } }

  turnTo(target, dt, k) {
    const g = this.g;
    g.rotation.y += wrapAngle(target - g.rotation.y) * Math.min(1, dt * k);
  }

  update(dt, t, pl) {
    if (this.frozen) return;
    const g = this.g;
    const px = g.position.x, pz = g.position.z;
    const pdx = pl.x - px, pdz = pl.z - pz;
    const pd = Math.hypot(pdx, pdz);
    let moving = false;

    if (this.script) {
      const s = this.script, dx = s.x - px, dz = s.z - pz, d = Math.hypot(dx, dz);
      if (d < 0.16) { this.script = null; if (s.cb) s.cb(); }
      else { const st = Math.min(d, this.speed * dt); g.position.x += dx / d * st; g.position.z += dz / d * st; moving = true; this.turnTo(Math.atan2(dx, dz), dt, 10); }
    } else if (this.panic && this.g.position.z <= -10.2) {
      const dz = -16 - pz;                       // los que lograron salir siguen corriendo por la calle
      if (Math.abs(dz) > 0.3) { g.position.z += Math.sign(dz) * this.speed * 2.6 * dt; moving = true; this.turnTo(Math.atan2(0, dz), dt, 8); }
    } else if (this.panic && this.g.position.z > -10.2) {
      const dx = (this.g.position.x < 0 ? -1 : 1) * 0.25 - px;
      const dz = -12.2 - pz;
      const d = Math.hypot(dx, dz) || 1;
      g.position.x += dx / d * this.speed * 2.6 * dt;
      g.position.z += dz / d * this.speed * 2.6 * dt;
      moving = true; this.turnTo(Math.atan2(dx, dz), dt, 8);
    } else if (this.path) {
      if (this.wait > 0) this.wait -= dt;
      else {
        const [tx, tz] = this.path[this.wp];
        const dx = tx - px, dz = tz - pz, d = Math.hypot(dx, dz);
        if (d < 0.12) { this.wp = (this.wp + 1) % this.path.length; this.wait = 1 + Math.random() * 2.5; }
        else if (pd > 1.3 || pdx * dx + pdz * dz < 0) {
          g.position.x += (dx / d) * this.speed * dt;
          g.position.z += (dz / d) * this.speed * dt;
          moving = true;
          this.turnTo(Math.atan2(dx, dz), dt, 6);
        }
      }
    }
    // v49: los NPC marcados (solidWalk) no atraviesan paredes ni cajas; y si llevan >1.4 s sin avanzar, saltan al siguiente punto
    if (moving && this.solidWalk && NPC.colliders) {
      const cols = NPC.colliders, r = 0.3; let x = g.position.x, z = g.position.z;
      for (let k = 0; k < cols.length; k++) { const c = cols[k];
        if (x < c.minX - r || x > c.maxX + r || z < c.minZ - r || z > c.maxZ + r) continue;
        const cx = x < c.minX ? c.minX : x > c.maxX ? c.maxX : x, cz = z < c.minZ ? c.minZ : z > c.maxZ ? c.maxZ : z;
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-4) { x += dx / d * (r - d); z += dz / d * (r - d); }
        else { const l = x - c.minX, rr = c.maxX - x, t2 = z - c.minZ, b = c.maxZ - z, m = Math.min(l, rr, t2, b);
          if (m === l) x = c.minX - r; else if (m === rr) x = c.maxX + r; else if (m === t2) z = c.minZ - r; else z = c.maxZ + r; }
      }
      g.position.x = x; g.position.z = z;
    }
    if (this.script) {
      const mv = Math.hypot(g.position.x - px, g.position.z - pz); this._stk = (mv < this.speed * dt * 0.25) ? (this._stk || 0) + dt : 0;
      if (this._stk > 1.4) { this._stk = 0; const s = this.script; this.script = null; if (Math.hypot(s.x - px, s.z - pz) < 2.2) { g.position.x = s.x; g.position.z = s.z; } if (s.cb) s.cb(); }
    }
    // si el jugador queda pegado (acorralado contra algo), el NPC cede un poco en vez de meterse en él
    if (!this.script && pd < 0.72 && pd > 0.0001) { const k = (0.72 - pd) * Math.min(1, dt * 8) / pd; g.position.x -= pdx * k; g.position.z -= pdz * k; }
    if (!moving && pd < 4 && (this.turn || this.wait > 0)) this.turnTo(Math.atan2(pdx, pdz), dt, 3);

    // miedo (cielo rojo): suben los brazos y tiemblan
    this.fear += ((this.expr === 'scared' ? 1 : 0) - this.fear) * Math.min(1, dt * 4);

    // caminar: piernas y brazos
    this.walk += ((moving ? 1 : 0) - this.walk) * Math.min(1, dt * 8);
    if (moving) this.phase += dt * this.speed * 5.5;
