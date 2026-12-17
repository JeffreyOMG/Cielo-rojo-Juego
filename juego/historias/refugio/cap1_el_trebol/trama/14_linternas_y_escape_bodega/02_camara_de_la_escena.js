// ═══ CAP 1 · TRAMA · linternas_y_escape_bodega · 02/05 ═══ contiene: setBars, b, RC, UPV, raidCam, w, makeHeldPistol, p ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function setBars(on) {                        // barras de cine
      document.body.classList.toggle('cine', !!on);   // v76: los subtítulos se colocan sobre la franja (css/refugio-ui.css)
      ['cutBarT', 'cutBarB'].forEach((id, i) => {
        let b = document.getElementById(id);
        if (on && !b) { b = document.createElement('div'); b.id = id;
          b.style.cssText = 'position:fixed;left:0;right:0;' + (i ? 'bottom' : 'top') + ':0;height:0;background:#000;z-index:9990;pointer-events:none;transition:height .6s'; document.body.appendChild(b); }
        if (b) { requestAnimationFrame(() => { b.style.height = on ? '9vh' : '0'; }); if (!on) setTimeout(() => { if (!document.body.classList.contains('cine')) b.remove(); }, 700); }   // v78: no borrar la franja si se volvió a encender
      });
    }
    // Cámara de la escena (primera persona de Fede corriendo y agachándose para esconderse)
    const RC = { on: false, p: new THREE.Vector3(), look: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), way: [], onArrive: null, spd: 3.6, y: 1.65, yT: 1.65, bob: 0, t: 0 };
    const UPV = new THREE.Vector3(0, 1, 0);
    // v85 · ningún personaje tapa la lente en una cinemática: los que quedan a <1 m de la cámara se ocultan mientras estén ahí
    const CAMHID = new Set();
    function camClearNpcs(x, z, r) {
      for (const n of (world.npcs || [])) {
        if (!n || !n.g || !n.g.parent) continue;
        const near = Math.hypot(n.g.position.x - x, n.g.position.z - z) < r;
        if (near && n.g.visible && !CAMHID.has(n)) { CAMHID.add(n); n.g.visible = false; }
        else if (!near && CAMHID.has(n)) { CAMHID.delete(n); n.g.visible = !n.culled; }
      }
    }
    function camRestoreNpcs() { CAMHID.forEach((n) => { if (n.g) n.g.visible = !n.culled; }); CAMHID.clear(); }
    function raidCam(dt, cam) {
      if (!RC.on) { if (CAMHID.size) camRestoreNpcs(); return false; }
      RC.t += dt; let moving = false;
      if (RC.way.length) {
        const w = RC.way[0], dx = w[0] - RC.p.x, dz = w[1] - RC.p.z, d = Math.hypot(dx, dz), st = RC.spd * dt;
        if (d <= st) { RC.p.x = w[0]; RC.p.z = w[1]; RC.way.shift(); if (!RC.way.length && RC.onArrive) { const f = RC.onArrive; RC.onArrive = null; f(); } }
        else { RC.p.x += dx / d * st; RC.p.z += dz / d * st; moving = true; RC.look.set(RC.p.x + dx / d * 4, 1.2, RC.p.z + dz / d * 4); }
        RC.bob += dt * 11;
      }
      RC.y += (RC.yT - RC.y) * Math.min(1, dt * 3.2);
      cam.position.set(RC.p.x, RC.y + (moving ? Math.sin(RC.bob) * 0.04 : Math.sin(RC.t * 1.7) * 0.006), RC.p.z);
      camClearNpcs(RC.p.x, RC.p.z, 1.0);
      RC.m.lookAt(cam.position, RC.look, UPV); RC.q.setFromRotationMatrix(RC.m);
      cam.quaternion.slerp(RC.q, Math.min(1, dt * 5));
      return true;
    }
    function makeHeldPistol() {                   // v55: la pistola nueva en la mano; el caño apunta por el eje −y del brazo
      const p = Pistol.build({ scale: 1.55 }), w = new THREE.Group();
      w.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 1).normalize(), Math.PI);   // pistola (−Z adelante, +Y arriba) → brazo (−Y adelante, +Z arriba)
      w.add(p); w.position.set(0, -0.8, 0.0);
      w.userData.muzzle = p.userData.flash; w.userData.tip = p.userData.muzzle;
      return w;
    }
    // v55 · efectos de disparo: trazadora, chispas + humo de impacto, casquillo. Un solo bucle que se apaga solo cuando no queda nada.
    const fxList = []; let fxRun = false, fxLast = 0;
    const fxMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false });
    const fxBoxG = new THREE.BoxGeometry(1, 1, 1), fxSphG = new THREE.SphereGeometry(1, 6, 5);
    function fxAdd(m, life, vel, grav, grow) {
      m.userData.fx = { t: 0, life, vel, grav: grav || 0, grow: grow || 0, o0: m.material.opacity };
      G.scene.add(m); fxList.push(m);
      if (!fxRun) { fxRun = true; fxLast = performance.now(); requestAnimationFrame(fxTick); }
    }
    function fxTick(now) {
      const dt = Math.min(0.05, (now - fxLast) / 1000); fxLast = now;
      for (let i = fxList.length - 1; i >= 0; i--) {
        const m = fxList[i], f = m.userData.fx; f.t += dt;
        if (f.t >= f.life) { G.scene.remove(m); m.material.dispose(); fxList.splice(i, 1); continue; }
        if (f.vel) { f.vel.y -= f.grav * dt; m.position.addScaledVector(f.vel, dt); if (f.grav && m.position.y < 0.02) { m.position.y = 0.02; f.vel.set(0, 0, 0); } }
        if (f.grow) m.scale.multiplyScalar(1 + f.grow * dt);
        m.material.opacity = f.o0 * Math.min(1, 2 * (1 - f.t / f.life));
      }
      if (fxList.length) requestAnimationFrame(fxTick); else fxRun = false;
    }
    function fxTracer(a, b) {                     // línea amarilla del disparo, de la boca del arma al blanco
      const m = new THREE.Mesh(fxBoxG, fxMat(0xfff1a8, 1)), len = a.distanceTo(b);
      m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.scale.set(0.035, 0.035, len); fxAdd(m, 0.13);
    }
    function fxImpact(p) {                        // destello + chispas + humo donde pega la bala
      const fl = new THREE.Mesh(fxSphG, fxMat(0xfff4c8, 1)); fl.position.copy(p); fl.scale.setScalar(0.22); fxAdd(fl, 0.09, null, 0, 1.5);
      for (let k = 0; k < 7; k++) {
        const sp = new THREE.Mesh(fxBoxG, fxMat(k % 2 ? 0xffd36b : 0xffffff, 1)); sp.position.copy(p); sp.scale.set(0.035, 0.035, 0.07);
        sp.rotation.set(Math.random() * 6, Math.random() * 6, 0);
        fxAdd(sp, 0.35 + Math.random() * 0.2, new THREE.Vector3((Math.random() - 0.5) * 3, 0.8 + Math.random() * 2.2, (Math.random() - 0.5) * 3), 8);
      }
      for (let k = 0; k < 2; k++) { const sm = new THREE.Mesh(fxSphG, fxMat(0x8a8a92, 0.55)); sm.position.copy(p); sm.scale.setScalar(0.12); fxAdd(sm, 0.55, new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6), 0, 1.6); }
    }
    function fxCasing(a, yaw) {                   // casquillo dorado que sale volando de la pistola
      const c = new THREE.Mesh(fxBoxG, fxMat(0xe0b84a, 1)); c.position.copy(a); c.scale.set(0.014, 0.014, 0.034);
      const side = yaw + Math.PI / 2; fxAdd(c, 1.4, new THREE.Vector3(Math.sin(side) * (1.2 + Math.random()), 1.6 + Math.random(), Math.cos(side) * (1.2 + Math.random())), 9);
    }
