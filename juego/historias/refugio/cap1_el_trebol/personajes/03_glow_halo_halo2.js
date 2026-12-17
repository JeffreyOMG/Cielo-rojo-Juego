// ═══ CAP 1 · PERSONAJES · 03/03 ═══ contiene: blk, c, glow, halo, halo2, wmat, wisps, P ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    const blk = bodyMat();                                                   // v102: cuerpo de humo translúcido (antes: negro sólido)
    s.g.traverse((o) => { if (o.isMesh) { o.material = blk; o.renderOrder = 2; } });
    s.g.rotation.order = 'YXZ';                                              // para poder encorvarse hacia adelante
    s.arms.forEach((a) => {                                                   // brazos larguísimos y flacos + manos de 5 dedos largos
      a.scale.set(0.55, 1.15, 0.55);
      for (let k = 0; k < 5; k++) {
        const c = new THREE.Mesh(CLAW, blk), th = k === 4;                      // k=4: el pulgar
        c.position.set(th ? 0.06 : (k - 1.5) * 0.04, th ? -0.58 : -0.66, 0.012 * (k % 2));
        c.rotation.set(Math.PI + (k % 2 ? 0.2 : -0.1), 0, th ? -0.7 : (k - 1.5) * 0.24);
        c.scale.set(1 / 0.55, (th ? 0.7 : 1) / 1.15, 1 / 0.55); a.add(c);
      }
      for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(tatterGeo(0.3, 0.7 + k * 0.35, k * 2.3 + a.position.x * 3), tatterMat()); m.position.set(0, -0.05 - k * 0.2, 0); m.scale.set(1 / 0.55, 1 / 1.15, 1 / 0.55); m.frustumCulled = false; m.renderOrder = 1; a.add(m); }   // jirones colgando de los brazos
    });
    s.legs.forEach((l) => l.scale.set(0.68, 1.04, 0.68));
    s.head.scale.set(s.head.scale.x * 0.8, s.head.scale.y * 1.2, s.head.scale.z * 0.8);   // cabeza ovalada, sin rasgos
    // capa rota: jirones largos que cuelgan de los hombros y la espalda y se arrastran detrás
    [[-0.3, 1.5, 0.30, 1.35, 0.4], [0.3, 1.5, 0.30, 1.45, 1.9], [-0.14, 1.42, 0.26, 1.6, 3.3], [0.14, 1.42, 0.26, 1.2, 4.6], [0, 1.5, 0.34, 1.75, 5.9], [-0.22, 1.2, 0.22, 1.0, 7.2], [0.22, 1.2, 0.22, 1.1, 8.4]]
      .forEach(([x, y, w, len, ph]) => { const m = new THREE.Mesh(tatterGeo(w, len, ph), tatterMat()); m.position.set(x, y, -0.16); m.frustumCulled = false; m.renderOrder = 1; s.g.add(m); });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const halo = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false, fog: false });
    const halo2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false, fog: false });
    s.eyes.forEach((e) => { e.material = glow; e.renderOrder = 3; const h = new THREE.Mesh(HALO, halo); h.position.z = 0.06; e.add(h); const h2 = new THREE.Mesh(HALO2, halo2); h2.position.z = 0.055; e.add(h2); });
    s.pupils.forEach((p) => { p.visible = false; });
    s.brows && s.brows.forEach((b) => { b.visible = false; });
    s.mouth.visible = false; s.mouthO.visible = false;
    // sonrisa de dientes: solo aparece cuando ataca o está cerca
    const grinMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const grin = new THREE.Mesh(grinGeo(), grinMat); grin.position.set(0, -0.1, 0.285); grin.scale.set(1.15, 1.25, 1); grin.renderOrder = 3; grin.visible = false; s.head.add(grin);
    s.eyeMode = function (m) { if (this._em === m) return; this._em = m; const v = EYE_MODES[m]; this.eyes.forEach((e, i) => { e.scale.set(0.9 * v[0], 1.2 * v[1], 0.5); e.rotation.z = (i ? 1 : -1) * v[2]; }); };
    s.setExpression = function (ex) { this.mouth.visible = false; this.mouthO.visible = false; if (ex === 'angry') this.eyeMode('threat'); else if (ex === 'scared') this.eyeMode('alert'); };
    s.eyeMode('normal');
    // humo que sube alrededor del cuerpo y deja una mancha oscura en el piso
    const wisps = []; for (let k = 0; k < 14; k++) { const w = smokeSprite(0.4, k % 5 === 0 ? 0x16020a : 0x020203); w.renderOrder = 0; s.g.add(w); wisps.push(w); }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), new THREE.MeshBasicMaterial({ map: smokeTex(), color: 0x000000, transparent: true, opacity: 0.8, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.025; pool.renderOrder = 0; s.g.add(pool);
    s._atk = 0; s._hk = 0; s._gl = 0; const baseUpdate = s.update.bind(s);
    s.update = function (dt, t, pl) {
      baseUpdate(dt, t, pl);
      SU.uT.value = t;
      { const ev = EYE_MODES[this._em]; if (ev) this.eyes.forEach((e) => { e.scale.y = 1.2 * ev[1]; }); }   // sin parpadeo normal: la forma del ojo es la expresión
      for (let k = 0; k < wisps.length; k++) { const ph = (t * 0.22 + k / wisps.length) % 1, w = wisps[k];
        w.position.set(Math.sin(t * 1.3 + k * 2.1) * 0.34, 0.05 + ph * 2.1, -ph * 0.35 + Math.cos(t * 1.1 + k * 1.7) * 0.22);
        w.scale.setScalar(0.45 + 1.0 * Math.sin(ph * Math.PI)); w.material.opacity = 0.5 * Math.sin(ph * Math.PI); }
      const P = pl && (pl.pos || pl), near = P && P.x !== undefined ? Math.hypot(P.x - this.g.position.x, P.z - this.g.position.z) : 99;
      const tgt = (this.attacking || near < 2.6) ? 1 : 0; this._atk += (tgt - this._atk) * Math.min(1, dt * 7);
      const k = this._atk;
      if (this.hold && !this.hold.g.parent) this.hold = null;
      this._hk += ((this.hold ? 1 : 0) - this._hk) * Math.min(1, dt * 6); const hk = this._hk;
      this.arms.forEach((a) => { a.scale.y = 1.15 + 0.9 * k + 0.5 * hk; a.rotation.x += (-1.45 - a.rotation.x) * k; });     // se alarga y se estira al atacar
      if (hk > 0.01) {                                                                                                  // lleva a alguien: un brazo en alto, el otro hacia atrás
        const A1 = this.arms[1], A0 = this.arms[0];
        A1.rotation.z += (2.0 - A1.rotation.z) * hk; A1.rotation.x += (-0.35 + Math.sin(t * 9) * 0.08 - A1.rotation.x) * hk;
        A0.rotation.x += (0.7 - A0.rotation.x) * hk; A0.rotation.z += (-0.5 - A0.rotation.z) * hk;
      }
      this.g.rotation.x = 0.1 + 0.22 * (this.walk || 0) + 0.22 * k;                                             // anda encorvada
      // "fallas": de golpe tiembla y los ojos parpadean (más seguido cerca de Fede)
      this._gl -= dt; if (this._gl <= -0.1 && Math.random() < dt * (0.45 + 1.6 * k)) this._gl = 0.1 + Math.random() * 0.12;
      const gl = this._gl > 0;
      this.g.rotation.z = gl ? (Math.random() - 0.5) * 0.14 : (hk > 0.5 ? 0 : this.g.rotation.z * 0.8);
      this.eyes.forEach((e) => { e.visible = !(gl && Math.random() < 0.45); });
      this.eyeMode(k > 0.5 ? 'threat' : (near < 9 ? 'alert' : 'normal'));
      const gk = Math.max(k, hk); grin.visible = gk > 0.05; grinMat.opacity = gk * (gl ? 0.5 : 1);
      if (this._hit > 0) { this.g.rotation.x -= 0.42 * this._hit; this.g.position.y = 0.04 * this._hit; this._hit = Math.max(0, this._hit - dt * 4.5); } else if (this.g.position.y) this.g.position.y = 0;   // v55: sacudida al recibir una bala
    };
    s.hit = function () { this._hit = 1; };
    list.push(s);
    return s;
  }
  return { spawn, makeShadow, carry, puff, engulf };
})();
// Fede NO puede hablar con los NPC (lista vacía): solo los escucha cuando está cerca.
NPC.TALKERS = [];
NPC.HEAR_RADIUS = 5.5;
