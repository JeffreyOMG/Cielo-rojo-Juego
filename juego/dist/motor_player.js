// player.js — Fede: movimiento, cámara en primera persona y brazos con dedos animados.
class Player {
  constructor(camera, armsScene, world, dom) {
    this.cam = camera;
    this.world = world;
    this.pos = new THREE.Vector3(0, 0, 2.2); // detrás de la caja 3
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.keys = {};
    this.phase = 0;
    this.t = 0;
    this.act = 0;
    this.queued = false;
    this.held = null;
    this.target = null;
    this.npcTarget = null;
    this.armsScene = armsScene;
    this.doorTarget = null;
    this.usingPad = false;       // true cuando el último control usado fue el mando
    this.padPrev = {};
    this.isActive = () => document.pointerLockElement === dom;   // main.js lo reemplaza (mouse o mando)

    // Los brazos viven en su propia escena para que nunca atraviesen paredes
    this.armsAmb = new THREE.AmbientLight(0xffffff, 0.5);   // v63: antes 0,85 (con la luz direccional sumaba 1,55 y la piel salía crema pálido)
    const d = new THREE.DirectionalLight(0xffffff, 0.55);
    d.position.set(1, 2, 1);
    armsScene.add(this.armsAmb, d);
    this.R = this.buildArm(1);
    this.L = this.buildArm(-1);

    this.bind(dom);
  }

  // ---------- brazo + mano con 4 dedos y pulgar ----------
  buildArm(s) {
    const SKIN = 0xe0a074;
    const G = new THREE.Group();
    G.userData = { s, g: 0, fingers: [], thumb: null };

    const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.3, 14);   // v62: más fino hacia la muñeca
    sleeveGeo.rotateX(Math.PI / 2);
    sleeveGeo.translate(0, 0, -0.37);
    G.add(Toon.make(sleeveGeo, 0x1f8f4e, 0.012));

    // v158: pliegues de la manga (dos arrugas suaves) para que no sea un tubo liso
    [-0.27, -0.43].forEach((zz, i) => { const fold = Toon.make(new THREE.TorusGeometry(0.05 - i * 0.003, 0.006, 6, 18), 0x187a43, 0.004); fold.position.z = zz; fold.scale.set(1, 0.92, 1); G.add(fold); });
    const cuffGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.05, 14);
    cuffGeo.rotateX(Math.PI / 2);
    cuffGeo.translate(0, 0, -0.52);
    G.add(Toon.make(cuffGeo, 0x166b3a, 0.012));

    // v62: muñeca fina que une la manga con la mano (antes la palma ancha salía directo del puño y parecía doblada)
    const wristGeo = new THREE.CylinderGeometry(0.029, 0.034, 0.09, 12);
    wristGeo.rotateX(Math.PI / 2);
    wristGeo.translate(0, 0, -0.575);
    const wrist = Toon.make(wristGeo, SKIN, 0.006);
    wrist.scale.y = 0.85;
    G.add(wrist);

    // v158: reloj de pulsera en la muñeca izquierda (correa + esfera con vidrio)
    if (s < 0) {
      const bandGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.026, 14); bandGeo.rotateX(Math.PI / 2); bandGeo.translate(0, 0, -0.572);
      G.add(Toon.make(bandGeo, 0x23262b, 0.004));
      const face = Toon.box(0.038, 0.01, 0.038, 0xc9ced6, 0.003); face.position.set(0, 0.037, -0.572); G.add(face);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 0.028), new THREE.MeshBasicMaterial({ color: 0x1b2a3a })); glass.rotation.x = -Math.PI / 2; glass.position.set(0, 0.0425, -0.572); G.add(glass);
    }

    // Palma redondeada
    const palm = Toon.make(new THREE.SphereGeometry(0.058, 16, 12), SKIN, 0.007);
    palm.scale.set(0.97, 0.56, 1.18);                  // v62: palma menos ancha (antes parecía una paleta)
    palm.position.set(0, 0, -0.605);
    G.add(palm);
    // v158: dorso de la mano (un poco más ancho y plano, da forma de mano y no de bola) y almohadilla del pulgar
    const dorsum = Toon.make(new THREE.SphereGeometry(0.055, 14, 10), SKIN, 0.006);
    dorsum.scale.set(1.02, 0.5, 1.12); dorsum.position.set(0, 0.011, -0.622); G.add(dorsum);
    const thenar = Toon.make(new THREE.SphereGeometry(0.03, 12, 9), SKIN, 0.005);
    thenar.scale.set(1.0, 0.8, 1.25); thenar.position.set(-s * 0.042, -0.012, -0.588); G.add(thenar);

    // Segmento de dedo: "frijol" alargado en Z que empieza en el origen
    const seg = (r, L, t) => {
      const g = new THREE.SphereGeometry(r, 10, 8);
      g.scale(1, 1, L / (2 * r));
      g.translate(0, 0, -L / 2);
      return Toon.make(g, SKIN, t);
    };
    // Dedo con dos falanges articuladas (P = nudillo, D = punta)
    const finger = (x, L1, L2, r, yaw, rest, grip) => {
      const P = new THREE.Group();
      P.position.set(x, 0.004, -0.652);
      P.rotation.y = yaw;
      P.add(seg(r, L1, 0.0045));
      const knuckle = Toon.make(new THREE.SphereGeometry(r * 1.08, 10, 8), SKIN, 0.004); knuckle.position.set(0, 0.002, 0.004); P.add(knuckle);   // v158: nudillo
      const D = new THREE.Group();
      D.position.z = -L1 * 0.9;
      D.add(seg(r * 0.9, L2, 0.004));
      const joint = Toon.make(new THREE.SphereGeometry(r * 0.95, 9, 7), SKIN, 0.003); D.add(joint);                                             // v158: articulación del medio
      const nail = Toon.make(new THREE.SphereGeometry(r * 0.62, 9, 7), 0xf2d6c4, 0.0015); nail.scale.set(1, 0.32, 1.25); nail.position.set(0, r * 0.62, -L2 * 0.82); D.add(nail);   // v158: uña
      P.add(D);
      G.add(P);
      G.userData.fingers.push({ P, D, rest, grip, yaw0: yaw });
    };
    // índice (el más cercano al pulgar), medio, anular, meñique
    const spec = [
      [0.058, 0.042, 0.0145, [0.22, 0.34], [1.0, 1.05]],
      [0.064, 0.046, 0.0150, [0.28, 0.40], [1.05, 1.10]],
      [0.058, 0.042, 0.0140, [0.34, 0.46], [1.1, 1.15]],
      [0.046, 0.034, 0.0128, [0.42, 0.54], [1.15, 1.2]],
    ];
    spec.forEach(([L1, L2, r, rest, grip], i) => {
      finger(s * (-0.039 + i * 0.026), L1, L2, r, s * (1.5 - i) * 0.05, rest, grip);
    });

    // Pulgar: sale del lado interior de la palma
    const TP = new THREE.Group();
    TP.position.set(-s * 0.054, -0.008, -0.575);
    TP.rotation.set(-0.15, s * 0.5, 0);
    TP.add(seg(0.0185, 0.046, 0.005));
    const TD = new THREE.Group();
    TD.position.z = -0.04;
    TD.add(seg(0.016, 0.038, 0.0045));
    const tnail = Toon.make(new THREE.SphereGeometry(0.0105, 9, 7), 0xf2d6c4, 0.0015); tnail.scale.set(1, 0.32, 1.3); tnail.position.set(0, 0.0105, -0.031); TD.add(tnail);   // v158: uña del pulgar
    TP.add(TD);
    G.add(TP);
    G.userData.thumb = { P: TP, D: TD };

    G.userData.base = new THREE.Vector3(s * 0.26, -0.5, -0.05);
    G.position.copy(G.userData.base);
    G.rotation.set(0.5, s * 0.14, 0);
    G.scale.setScalar(0.8);                       // v56: brazo y mano más chicos
    this.armsScene.add(G);
    return G;
  }

  // g: 0 = mano relajada, 1 = puño cerrado
  poseHand(G, g, t, gun) {
    const s = G.userData.s, k = gun || 0;     // k = 0..1: agarre de pistola (índice estirado sobre el guardamonte, los otros 3 cerrados alrededor de la empuñadura, pulgar a lo largo del marco)
    G.userData.fingers.forEach((f, i) => {
      const w = Math.sin(t * 1.3 + i * 0.8 + (s > 0 ? 0 : 2)) * 0.035 * (1 - k);
      let a0 = f.rest[0] + (f.grip[0] - f.rest[0]) * g + w, a1 = f.rest[1] + (f.grip[1] - f.rest[1]) * g + w;
      const g0 = i === 0 ? 0.12 : 1.3 + i * 0.04, g1 = i === 0 ? 0.08 : 1.15 + i * 0.05;
      a0 += (g0 - a0) * k; a1 += (g1 - a1) * k;
      f.P.rotation.x = -a0; f.D.rotation.x = -a1;
      f.P.rotation.y = f.yaw0 * (1 - k * (i === 0 ? 0.2 : 1));
    });
    const th = G.userData.thumb;
    th.P.rotation.y = s * ((0.5 + 0.3 * g) * (1 - k) + 0.12 * k);
    th.D.rotation.y = s * ((0.25 + 0.5 * g) * (1 - k) + 0.05 * k);
    th.P.rotation.x = -0.15 * (1 - k) + 0.1 * k;
  }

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

    // Brazos: solo se ven cuando Fede tiene algo en la mano (v55: o la pistola 9 mm en la derecha)
    const gunOn = !!(window.__HAS_PISTOL && window.Pistol) && window.__GUN_OUT !== false && !this.held && !window.__CUTSCENE;   // v118: solo si la tiene en la mano (inventario)
    if (gunOn && !this.gun) {                      // la pistola se arma la primera vez que hace falta y vive en la mano derecha
      this.gun = Pistol.build({ scale: 1.3 }); this.gun.rotation.order = 'ZXY'; this.gun.rotation.set(-0.2, -0.1, 0); this.gun.userData.flash.visible = false; this.R.add(this.gun);
    }
    if (this.gun) this.gun.visible = gunOn;
    // v64: linterna en la mano (derecha; si ya lleva la pistola, en la izquierda)
    const torchOn = !!window.__FLASHLIGHT && !this.held && !window.__CUTSCENE;
    if (torchOn && !this.torch) {                  // v158: linterna de mano con empuñadura (como la pistola: la mano la agarra de verdad por el mango y el haz sale hacia adelante)
      const tg = new THREE.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); tg.add(m); return m; };
      const cylZ = (rt, rb, h) => { const g = new THREE.CylinderGeometry(rt, rb, h, 20); g.rotateX(-Math.PI / 2); return g; };   // eje z, la punta (rt) mira hacia adelante (-z)
      add(Toon.make(new THREE.CylinderGeometry(0.027, 0.03, 0.13, 18), 0x2a2d33, 0.006), 0, 0, 0);                              // mango
      [-0.04, -0.012, 0.016, 0.044].forEach((yy) => add(Toon.make(new THREE.CylinderGeometry(0.0318, 0.0318, 0.0075, 18), 0x14161a, 0.003), 0, yy, 0));   // aros de goma (agarre)
      add(Toon.make(new THREE.CylinderGeometry(0.033, 0.033, 0.016, 18), 0xf2c230, 0.005), 0, -0.073, 0);                       // tapa inferior amarilla
      const lan = add(Toon.make(new THREE.TorusGeometry(0.013, 0.0028, 6, 14), 0x8a8f99, 0.002), 0, -0.092, 0); lan.rotation.y = Math.PI / 2;   // argolla de la correa
      add(Toon.make(new THREE.CylinderGeometry(0.031, 0.029, 0.034, 16), 0x3a3f4a, 0.005), 0, 0.075, 0);                       // cuello
      add(Toon.make(cylZ(0.058, 0.041, 0.1), 0x2e3238, 0.006), 0, 0.118, -0.03);                                                 // cabezal (se ensancha hacia adelante)
      add(Toon.make(cylZ(0.063, 0.063, 0.014), 0xf2c230, 0.005), 0, 0.118, -0.083);                                              // aro amarillo del frente
      const rf = new THREE.Mesh(new THREE.CircleGeometry(0.054, 20), new THREE.MeshBasicMaterial({ color: 0xb9a35a, fog: false })); rf.rotation.y = Math.PI; add(rf, 0, 0.118, -0.0905);   // reflector
      const ln = new THREE.Mesh(new THREE.CircleGeometry(0.037, 20), new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false })); ln.rotation.y = Math.PI; add(ln, 0, 0.118, -0.0915);     // lente encendida
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.rotation.y = Math.PI; add(gl, 0, 0.118, -0.094);   // brillo
      add(Toon.box(0.026, 0.014, 0.034, 0xd42a2a, 0.004), 0, 0.182, -0.005);                                                     // botón rojo arriba del cabezal
      tg.rotation.order = 'ZXY'; this.torch = tg;
    }
    if (this.torch) {
      const th2 = gunOn ? this.L : this.R; if (this.torch.parent !== th2) th2.add(this.torch); this.torch.visible = torchOn;
      this.torchK = (this.torchK || 0) + ((torchOn ? 1 : 0) - (this.torchK || 0)) * (1 - Math.exp(-10 * dt));   // 0..1: cuánto agarra la linterna
      const sT = th2.userData.s, tk = this.torchK;
      this.torch.rotation.set(-0.22, 0, sT > 0 ? 1.15 * tk : -1.15 * tk);        // compensa el giro de la muñeca: el mango queda derecho y el haz mira adelante
      this.torch.position.set(0, -0.056, -0.645);
    }
    const propType = (typeof window.__INV_HOLD === 'string' && window.__INV_HOLD && typeof Products !== 'undefined') ? window.__INV_HOLD : '';   // v119: comida del bolsillo en la mano (botella de agua, lata, galletas...)
    const propOn = !!propType && !this.held && !gunOn && !torchOn && !window.__CUTSCENE;
    this.invProps = this.invProps || {};
    if (propOn && !this.invProps[propType]) {
      const g = Products.item(propType); g.position.set(0, 0.05, -0.7); g.rotation.set(0.05, 0.3, 0); g.scale.setScalar(1.15); this.R.add(g); this.invProps[propType] = g;
    }
    for (const k in this.invProps) this.invProps[k].visible = propOn && k === propType;
    this.gunK = (this.gunK || 0) + ((gunOn ? 1 : 0) - (this.gunK || 0)) * (1 - Math.exp(-10 * dt));   // 0..1: cuánto agarra la pistola (la mano gira la muñeca)
    if (this.gun && gunOn) {                        // la mano rueda hacia adentro y la pistola queda derecha, con la empuñadura contra la palma
      this.kick = Math.max(0, (this.kick || 0) - dt * 7); const rl = this.reloadK || 0, dip = Math.sin(Math.PI * rl);
      this.gun.rotation.x = -0.2 + 0.32 * this.kick + 0.55 * dip;   // v68: retroceso al disparar / la pistola baja al recargar
      const roll = -1.15 * this.gunK; this.gun.rotation.z = -roll;
      const c = new THREE.Vector3(0, -0.06, 0.045).multiplyScalar(1.3).applyEuler(this.gun.rotation);
      this.gun.position.set(0.0, -0.056, -0.645).sub(c); this.gun.position.z += 0.05 * this.kick; this.gun.position.y -= 0.13 * dip;
    }
    this.R.visible = !!this.held || gunOn || propOn || (torchOn && !gunOn); this.L.visible = !!this.held || (torchOn && gunOn);
    const amp = running ? 1.5 : 1;
    for (const G of [this.R, this.L]) {
      const s = G.userData.s, b = G.userData.base;
      const sw = Math.sin(this.phase + (s > 0 ? 0 : Math.PI));
      const tkHand = (gunOn ? this.L : this.R) === G ? (this.torchK || 0) : 0;   // v158: la mano que lleva la linterna también agarra el mango
      const gk = s > 0 ? Math.max(this.gunK || 0, tkHand) : tkHand;      // con la pistola (o la linterna) la mano sube y se acerca al centro
      G.position.set(
        b.x + Math.cos(this.phase) * 0.012 * mv + 0.03 * s * gk - (s > 0 ? 0.24 * (this.aimK || 0) : 0),   // apuntando, la pistola va al centro
        b.y + Math.abs(Math.sin(this.phase)) * 0.03 * mv * amp + Math.sin(this.t * 1.7) * 0.004 + 0.12 * gk + (s > 0 ? 0.045 * (this.aimK || 0) : 0),
        b.z + sw * 0.07 * mv * amp
      );
      G.rotation.set(0.4 - 0.15 * gk + sw * 0.1 * mv * amp, s * 0.14, -1.15 * s * gk);
    }
    let reach = 0;
    if (this.act > 0) {
      reach = Math.sin(Math.PI * (1 - this.act / 0.45));
      this.R.position.z -= reach * 0.12;
      this.R.position.y += reach * 0.06;
      this.R.rotation.x += reach * 0.25;
      this.act -= dt;
      if (this.queued && this.act < 0.28) { this.queued = false; this.findTarget(); this.doAction(); }
      if (this.act < 0) this.act = 0;
    }

    // Dedos: se abren al estirar la mano, se cierran al sostener algo
    const gTarget = { R: (this.held || gunOn || torchOn || propOn) ? 0.6 : (reach > 0 ? -0.25 + reach * 0.2 : 0), L: (torchOn && gunOn) ? 0.6 : (running ? 0.55 : 0.12) };
    for (const [key, G] of [['R', this.R], ['L', this.L]]) {
      G.userData.g += (gTarget[key] - G.userData.g) * (1 - Math.exp(-14 * dt));
      this.poseHand(G, Math.max(-0.3, G.userData.g), this.t, (key === 'R' ? Math.max(this.gunK || 0, (!gunOn && torchOn) ? (this.torchK || 0) : 0) : ((gunOn && torchOn) ? (this.torchK || 0) : 0)));
    }

    this.findTarget();
  }
}
