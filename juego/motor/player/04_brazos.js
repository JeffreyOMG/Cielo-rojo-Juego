// ═══ MOTOR · player · 04/04 ═══ contiene: gunOn, torchOn, tg, tb, th, tl, tgl, roll ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
