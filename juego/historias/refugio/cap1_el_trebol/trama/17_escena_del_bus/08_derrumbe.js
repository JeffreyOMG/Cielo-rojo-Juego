// ═══ CAP 1 · TRAMA · escena_del_bus · 08/08 ═══ contiene: COL, colInit, colPick, colThrow, colDust, colCrash, colCollapse, colBoom, colTick ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v157 · CHOQUE DEL BSU CONTRA LA FARMACIA + DERRUMBE + EXPLOSIÓN MEJORADA
    //  colCrash   → el bus revienta la fachada: escombros disparados, polvo, estruendo.
    //  colCollapse→ se cae un pedazo de la fachada y del cartel verde (1 = justo después del choque, 2 = tras despertar, 3 = con la explosión).
    //  colBoom    → onda de choque en el piso, chispas, más polvo y escombros del bus.
    //  Todo se crea una sola vez (colInit, al empezar la escena) y se reutiliza; colTick lo anima por cuadro.
    // ============================================================
    const COL = { ready: false, parts: [], dust: [], sparks: [], ring: null, ringT: -1 };
    const colR = (a, b) => a + Math.random() * (b - a);
    function colInit() {
      if (COL.ready) return; COL.ready = true;
      const S = G.scene, cols = [0x8f8b84, 0x9a948b, 0xa4503c, 0x7a3b2e, 0x6f747b, 0x0f4d33, 0x5b4733];   // concreto, ladrillo, viga, y trozos del cartel verde (índices 5, 12, 19…)
      for (let i = 0; i < 46; i++) {
        const sz = 0.18 + (i % 5) * 0.11, w = sz * (1 + (i % 3) * 0.5), h = sz * (0.8 + (i % 2) * 0.4), d = sz;
        const m = Toon.box(w, h, d, cols[i % cols.length], 0.012); m.visible = false; S.add(m);
        COL.parts.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), on: false, land: false, h: h / 2 });
      }
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x8d8780 : 0x5e5a55, transparent: true, opacity: 0, depthWrite: false }));
        m.visible = false; S.add(m); COL.dust.push({ m, on: false, t: 0, life: 1, v: new THREE.Vector3(), s0: 1, s1: 3, o: 0.5 });
      }
      for (let i = 0; i < 44; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffc040 : 0xff6a1a }));
        m.visible = false; S.add(m); COL.sparks.push({ m, on: false, t: 0, life: 1, v: new THREE.Vector3() });
      }
      const rg = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.25, 44), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      rg.rotation.x = -Math.PI / 2; rg.visible = false; S.add(rg); COL.ring = rg;
    }
    function colPick() {
      let q = COL.parts.find((p) => !p.on); if (q) return q;
      q = COL.parts.find((p) => p.land); return q || COL.parts[0];
    }
    // lanza n trozos desde una caja (x0..x1, y0..y1, z0..z1) con velocidades en rangos
    function colThrow(n, bx, by, bz, vx, vy, vz) {
      colInit();
      for (let i = 0; i < n; i++) {
        const q = colPick(), m = q.m; q.on = true; q.land = false; m.visible = true; m.scale.set(1, 1, 1);
        m.position.set(colR(bx[0], bx[1]), colR(by[0], by[1]), colR(bz[0], bz[1])); m.rotation.set(colR(0, 6), colR(0, 6), colR(0, 6));
        q.v.set(colR(vx[0], vx[1]), colR(vy[0], vy[1]), colR(vz[0], vz[1])); q.w.set(colR(-7, 7), colR(-7, 7), colR(-7, 7));
      }
    }
    function colDust(x, y, z, n, big) {
      colInit();
      for (let i = 0; i < n; i++) {
        const d = COL.dust.find((q) => !q.on); if (!d) return;
        d.on = true; d.t = 0; d.life = colR(1.5, 2.6) * (big ? 1.3 : 1); d.o = big ? 0.6 : 0.45; d.s0 = (big ? 0.9 : 0.5) * colR(0.8, 1.3); d.s1 = (big ? 4.2 : 2.4) * colR(0.8, 1.3);
        d.m.position.set(x + colR(-0.9, 0.9), y + colR(0, 0.6), z + colR(-1.2, 1.2)); d.v.set(colR(-0.4, 1.4), colR(0.5, 1.4), colR(-0.8, 0.8)); d.m.visible = true;
      }
    }
    function colSparks(x, y, z, n, sp) {
      colInit();
      for (let i = 0; i < n; i++) {
        const s = COL.sparks.find((q) => !q.on); if (!s) return;
        s.on = true; s.t = 0; s.life = colR(0.7, 1.6); s.m.visible = true; s.m.position.set(x, y, z);
        s.v.set(colR(-1, 1) * sp, colR(0.4, 1.3) * sp, colR(-1, 1) * sp);
      }
    }
    // el bus revienta la fachada de la farmacia
    function colCrash() {
      colInit();
      colThrow(18, [-13.6, -13.0], [0.5, 2.8], [160.6, 164.4], [0.8, 5.5], [1.5, 5.8], [-3.2, 3.2]);   // ladrillo y concreto salen disparados a la calle
      colThrow(6, [-14.4, -13.8], [0.5, 2.2], [160.6, 164.0], [-3.5, -0.5], [1.0, 4.0], [-2.5, 2.5]);    // y otros hacia adentro de la farmacia
      colDust(-13.2, 0.8, 162.4, 8, true); colSparks(-13.4, 1.2, 162.4, 22, 6);
      tone(46, 1.5, .22, 'sawtooth'); setTimeout(() => tone(110, .5, .14, 'square'), 90); setTimeout(() => tone(260, .25, .08, 'sawtooth'), 220);
    }
    // se cae un pedazo de la fachada y del cartel verde (k = 1, 2 o 3)
    function colCollapse(k) {
      colInit();
      const n = k === 1 ? 12 : (k === 2 ? 9 : 14);
      colThrow(n, [-13.8, -12.7], [3.3, 7.6], [158.4, 166.2], [0.2, 1.8], [-1.2, 0.4], [-1.2, 1.2]);
      if (k === 1) {   // el cartel verde se viene abajo en dos tablas grandes
        [5, 12].forEach((ix, j) => { const q = COL.parts[ix]; q.on = true; q.land = false; q.m.visible = true; q.m.scale.set(1.2, 0.5, 11); q.m.position.set(-13.0 + j * 0.3, 4.6 + j * 0.8, 160.8 + j * 3.2); q.m.rotation.set(0, 0, colR(-0.4, 0.4)); q.v.set(colR(0.6, 1.6), -0.5, colR(-0.6, 0.6)); q.w.set(colR(-0.6, 0.6), 0, colR(-1.4, 1.4)); });
      }
      setTimeout(() => { colDust(-13.0, 0.4, 160.2, 4, true); colDust(-13.0, 0.4, 164.2, 4, true); tone(40, 1.2, .2, 'sawtooth'); }, k === 1 ? 650 : 520);
      cut.shake = Math.max(cut.shake || 0, k === 1 ? 1.5 : 0.9);
      tone(55, 1.4, .17, 'sawtooth'); setTimeout(() => tone(140, .3, .1, 'square'), 180); setTimeout(() => tone(95, .35, .09, 'square'), 420);
    }
    // explosión del bus: onda de choque, chispas, polvo y trozos de chapa
    function colBoom() {
      colInit();
      COL.ringT = 0; COL.ring.visible = true; COL.ring.position.set(WRECK.x, 0.06, WRECK.z); COL.ring.scale.setScalar(1);
      colSparks(WRECK.x, 2.4, WRECK.z, 44, 11);
      colDust(WRECK.x, 0.8, WRECK.z, 10, true);
      colThrow(12, [WRECK.x - 3, WRECK.x + 3], [1.6, 2.6], [WRECK.z - 1.5, WRECK.z + 1.5], [-6, 6], [5, 12], [-8, 8]);
    }
    function colTick(t, dt) {
      if (!COL.ready) return;
      COL.parts.forEach((q) => {
        if (!q.on || q.land) return; const m = q.m;
        q.v.y -= 20 * dt; m.position.addScaledVector(q.v, dt); m.rotation.x += q.w.x * dt; m.rotation.y += q.w.y * dt; m.rotation.z += q.w.z * dt;
        const fl = 0.1 + q.h * m.scale.y;
        if (m.position.y <= fl && q.v.y < 0) {
          m.position.y = fl;
          if (q.v.y < -4) { q.v.y *= -0.26; q.v.x *= 0.55; q.v.z *= 0.55; q.w.multiplyScalar(0.5); colDust(m.position.x, 0.3, m.position.z, 1, false); }
          else { q.land = true; q.v.set(0, 0, 0); m.rotation.x = 0; m.rotation.z = 0; }
        }
      });
      COL.dust.forEach((d) => {
        if (!d.on) return; d.t += dt; const u = d.t / d.life;
        if (u >= 1) { d.on = false; d.m.visible = false; return; }
        d.m.position.addScaledVector(d.v, dt); d.m.scale.setScalar(d.s0 + (d.s1 - d.s0) * u); d.m.material.opacity = d.o * (1 - u) * Math.min(1, u * 9);
      });
      COL.sparks.forEach((s) => {
        if (!s.on) return; s.t += dt;
        if (s.t >= s.life) { s.on = false; s.m.visible = false; return; }
        s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.y < 0.05) { s.m.position.y = 0.05; s.v.set(0, 0, 0); }
        s.m.lookAt(s.m.position.x + s.v.x, s.m.position.y + s.v.y, s.m.position.z + s.v.z); s.m.scale.setScalar(1 - s.t / s.life * 0.7);
      });
      if (COL.ringT >= 0) {
        COL.ringT += dt; const u = Math.min(1, COL.ringT / 0.9);
        COL.ring.scale.setScalar(1 + 17 * (1 - Math.pow(1 - u, 2))); COL.ring.material.opacity = 0.75 * (1 - u);
        if (u >= 1) { COL.ring.visible = false; COL.ringT = -1; }
      }
    }
