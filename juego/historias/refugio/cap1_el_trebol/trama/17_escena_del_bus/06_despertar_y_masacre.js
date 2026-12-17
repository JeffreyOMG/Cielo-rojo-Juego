// ═══ CAP 1 · TRAMA · escena_del_bus · 06/06 ═══ contiene: groundNpc, rigWreck, spawnVictims, startMassacre, massTick, killVictim, toBeto, wreckTick, clearBlur ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v117 · EL BUS NOS TUMBA · Beto atrapado · fuego · las sombras matan a todos
    //  Guion (tiempos en busTick, 04_explosion.js): choque → Fede y Beto salen volando → negro → Fede despierta aturdido (vista borrosa) →
    //  Beto está atrapado bajo un bloque de la farmacia → Fede intenta sacarlo y no puede → Beto le pide que se vaya → explota el bus →
    //  todo en llamas, la farmacia destruida → llegan las sombras y matan a los vecinos del otro lado del fuego → se llevan a Beto → algunas persiguen a Fede.
    // ============================================================
    const _gb = new THREE.Box3(), _gt = new THREE.Box3();
    // apoya en el piso una figura ya acostada (mide la pose armada y baja/sube hasta que lo más bajo toque y=0)
    function groundNpc(n) {
      const g = n.g; g.position.y = 0; g.updateMatrixWorld(true); _gb.makeEmpty();
      g.traverse((o) => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _gt.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _gb.union(_gt); } });
      if (isFinite(_gb.min.y)) g.position.y = -0.02 - _gb.min.y;
    }
    function clearBlur() { try { const c = G.renderer.domElement; c.style.transition = 'filter .3s'; c.style.filter = ''; } catch (e) {} }

    // Mientras la pantalla está en negro: Beto queda tirado bajo un bloque, aparecen los escombros y los focos de fuego de la farmacia destruida.
    function rigWreck() {
      const S = G.scene, B = BETO_SPOT, b = npcByName('Don Beto');
      const dx = player.pos.x - B.x, dz = player.pos.z - B.z, dl = Math.hypot(dx, dz) || 1, hx = dx / dl, hz = dz / dl;   // hacia dónde apunta su cabeza (hacia Fede)
      const heading = Math.atan2(-hx, -hz);
      cut.trapH = heading;
      const grp = new THREE.Group(); cut.wreck = grp; S.add(grp);
      const put = (m, x, y, z, rx, ry, rz) => { m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); grp.add(m); return m; };
      const cx = B.x - hx * 0.5, cz = B.z - hz * 0.5;                                               // sobre sus piernas
      put(Toon.box(1.35, 0.46, 1.2, 0x8f8b84, 0.02), cx, 0.32, cz, 0.02, heading + 0.18, 0.05);      // bloque de concreto
      put(Toon.box(0.28, 0.28, 2.7, 0x5b4733, 0.02), cx - hz * 0.45, 0.62, cz + hx * 0.45, 0.0, heading + 0.55, 0.28);   // viga caída
      put(Toon.box(2.1, 0.8, 0.12, 0x1b8a56, 0.02), cx + hx * 1.6 + hz * 0.9, 0.45, cz + hz * 1.6 - hx * 0.9, -0.9, heading + 1.1, 0.1);   // trozo del cartel de la farmacia
      put(Toon.box(0.1, 0.5, 0.16, 0xffffff, 0), cx + hx * 1.6 + hz * 0.9, 0.62, cz + hz * 1.6 - hx * 0.9, -0.9, heading + 1.1, 0.1);
      for (let i = 0; i < 14; i++) {                                                                  // escombros sueltos
        const a = i * 2.4, r = 0.9 + (i % 5) * 0.45;
        put(Toon.box(0.2 + (i % 3) * 0.14, 0.14 + (i % 2) * 0.1, 0.22 + (i % 4) * 0.08, i % 3 ? 0x9a948b : 0x8a4a3a, 0.01), B.x + Math.cos(a) * r, 0.1, B.z + Math.sin(a) * r, 0, a, 0);
      }
      for (let i = 0; i < 8; i++) put(Toon.box(0.5 + (i % 3) * 0.2, 0.25, 0.4, i % 2 ? 0x8f8b84 : 0x6b4a3a, 0.01), -12.3 + (i % 3) * 0.9, 0.12, 158.2 + i * 1.1, 0.1 * i, i, 0);   // montón al pie de la fachada
      // focos de fuego extra: fachada de la farmacia, escombros y borde de la calle
      cut.xf = [];
      [[-13.0, 0.3, 158.6, 0.95], [-13.0, 0.3, 162.2, 1.0], [-13.0, 0.3, 166.4, 0.95], [cx + hx * 1.2, 0.2, cz + hz * 1.2, 0.7], [-6.5, 0.2, 161.0, 0.9]]
        .forEach(([x, y, z, sc]) => cut.xf.push(busFire(x, y, z, sc, 'low')));   // v154: fachada, escombros y pegado al bus (fuego realista)
      if (b) {
        cut.trap = true; b.script = null; b.path = null; b.frozen = true; b.turn = false; b.panic = false; b.setExpression('scared');
        b.g.rotation.set(-Math.PI / 2, heading, 0, 'YXZ'); b.g.position.set(B.x - hx * 0.9, 0.36, B.z - hz * 0.9);
        groundNpc(b); cut.trapY = b.g.position.y; cut.trapPos = { x: b.g.position.x, z: b.g.position.z };
      }
      const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) ro.g.position.set(player.pos.x + 30, 0, player.pos.z - 30);   // Rosa no estorba la escena (ya no está con nosotros)
    }

    // Vecinos del otro lado del fuego (al norte del bus): son los que las sombras van a matar
    function spawnVictims() {
      const SKIN = [0xf0b090, 0xc98a62, 0xe0a074, 0xb9805a, 0x9a6a48], SHIRT = [0xc45a3a, 0x3a6aa8, 0x7a8a3a, 0xb89a3a, 0x8a4a8a, 0x4a8a7a, 0x555a66, 0xa8554a];
      const HAIR = ['short', 'long', 'bun', 'flat', 'ponytail', 'curly', 'short'];
      cut.vic = [];
      [[-9.2, 171.0], [-5.8, 174.2], [-2.2, 170.6], [2.6, 174.8], [6.4, 171.8], [9.0, 177.2], [-10.8, 178.4], [0.2, 181.0]].forEach(([x, z], i) => {
        const n = new NPC(G.scene, { name: 'Vecino', x, z, yaw: Math.PI, speed: 1.0, expr: 'scared', skin: SKIN[i % 5], shirt: SHIRT[(i * 3) % 8], pants: 0x3a3f4c, skirt: i % 3 === 0 ? 0x3a3a48 : undefined,
          hair: HAIR[i % 7], hairColor: [0x2a1c12, 0x1a1410, 0x6b4a2b, 0x4a3a2a][i % 4] });
        n.nonBlocking = true; n.turn = false; n.cullR = 1; n.setExpression('scared'); n.vi = i;
        const bu = n.update.bind(n);   // mientras esperan miran el fuego con las manos en la cabeza
        n.update = function (dt, t, pl) { bu(dt, t, pl); if (!this.dead && !this.script) { this.arms.forEach((a, j) => { a.rotation.x = -2.6 + Math.sin(t * 2 + this.vi + j) * 0.12; a.rotation.z = j ? 0.4 : -0.4; }); } };
        npcs.push(n); cut.vic.push(n);
      });
      cut.kills = 0;
    }
    const S_ADD = (m) => G.scene.add(m);
    const BLOOD_G = new THREE.CircleGeometry(1, 14); BLOOD_G.rotateX(-Math.PI / 2);
    function killVictim(v, s) {
      if (!v || v.dead) return; v.dead = true; v.name = 'Cuerpo'; cut.kills++;
      v.script = null; v.path = null; v.frozen = true; v.turn = false;
      scream(); tone(110, .35, .14, 'square'); setTimeout(() => tone(70, .5, .1, 'sawtooth'), 120);
      const up = v.vi % 2 === 0, hd = (v.vi * 1.7) % 6.28;
      v.g.rotation.set(up ? -Math.PI / 2 : Math.PI / 2, hd, 0, 'YXZ'); v.g.position.y = 0.36; v.setExpression('neutral');
      v.legs.forEach((l, k) => { l.rotation.x = k ? 0.1 : -0.12; l.rotation.z = k ? 0.12 : -0.2; });
      v.arms.forEach((a, k) => { a.rotation.x = k ? -0.6 : 0.2; a.rotation.z = k ? 0.8 : -0.6; });
      groundNpc(v);
      const m = new THREE.Mesh(BLOOD_G, new THREE.MeshBasicMaterial({ color: 0x7a1417, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.position.set(v.g.position.x, 0.02, v.g.position.z); m.scale.set(0.9, 1, 0.7); S_ADD(m);
      if (s) { s.attacking = true; s.script = null; s.speed = 0; s._feedT = cut.tt; }
    }

    // Llegan las sombras (desde el humo, al norte) y cazan a los vecinos uno por uno
    function startMassacre(list) {
      cut.hunters = cut.hunters || [];
      list.forEach(([x, z], i) => {
        const sh = Characters.makeShadow(G.scene, npcs, x, z); cut.shadows.push(sh); cut.hunters.push(sh); sh._gt = 0;
      });
      cut.mass = true; cut.massT0 = cut.tt; scream();
    }
    function massTick(t, nowT) {
      if (!cut.mass || !cut.vic) return;
      const alive = cut.vic.filter((v) => !v.dead);
      cut.hunters.forEach((s) => {
        if (s.stay || s.ringAng !== undefined) return;
        if (s._feedT && t - s._feedT < 1.4) return;               // se queda un instante sobre su víctima
        let tg = s._tg && !s._tg.dead ? s._tg : null;
        if (!tg) { let bd = 1e9; alive.forEach((v) => { const d = Math.hypot(v.g.position.x - s.g.position.x, v.g.position.z - s.g.position.z); if (d < bd) { bd = d; tg = v; } }); s._tg = tg; }
        if (!tg) { s.attacking = false; return; }
        const d = Math.hypot(tg.g.position.x - s.g.position.x, tg.g.position.z - s.g.position.z);
        s.attacking = d < 2.6;
        if (d < 1.15) killVictim(tg, s);
        else if (nowT - s._gt > 220) { s._gt = nowT; s.goTo(tg.g.position.x, tg.g.position.z, 5.6); }
      });
      // los vecinos huyen de la sombra más cercana (hasta que los alcanzan)
      if (nowT - (cut.vicT || 0) > 380) {
        cut.vicT = nowT;
        alive.forEach((v) => {
          let near = null, bd = 1e9; cut.hunters.forEach((s) => { const d = Math.hypot(v.g.position.x - s.g.position.x, v.g.position.z - s.g.position.z); if (d < bd) { bd = d; near = s; } });
          if (!near || bd > 16) return;
          const ax = v.g.position.x - near.g.position.x, az = v.g.position.z - near.g.position.z, al = Math.hypot(ax, az) || 1;
          v.frozen = false; v.setExpression('scared');
          v.goTo(Math.max(-11.5, Math.min(11.5, v.g.position.x + ax / al * 7)), Math.max(167, Math.min(190, v.g.position.z + az / al * 7)), 5.2);
        });
      }
      if (t > 38.0 && !cut.forceKill) { cut.forceKill = true; alive.forEach((v, i) => setTimeout(() => killVictim(v, cut.hunters[i % cut.hunters.length]), i * 260)); }   // los que quedan: no llegan
    }
    // pasada la matanza: dos sombras se quedan con los cuerpos y el resto va por Beto
    function toBeto() {
      let k = 0;
      cut.hunters.forEach((s, i) => {
        if (i < 2) { s.stay = true; s.script = null; s.attacking = false; return; }
        const ang = k * 2 * Math.PI / 6; k++; s.ringAng = ang; s.attacking = false;
        const tx = BETO_SPOT.x + Math.cos(ang) * 2.0, tz = BETO_SPOT.z + Math.sin(ang) * 2.0;
        setTimeout(() => { if (phase === 'busCut') s.goTo(tx, tz, 4.8, () => { s.speed = 0; }); }, i * 120);
      });
      cut.mass = false; scream();
    }
    // por cuadro: Beto tirado, llamas extra, caminata de Fede hasta Beto y retroceso, jadeo al tirar del bloque
    function wreckTick(t, dt, b) {
      if (cut.xf) cut.xf.forEach((f, i) => { const gr = Math.min(1, 0.3 + (t - 4.4) / 2.5); f.g.visible = true; f.g.scale.setScalar(gr); f.update(t + i * 0.9); });
      if (cut.trap && b) {
        b.g.rotation.set(-Math.PI / 2, cut.trapH, 0, 'YXZ'); b.g.position.set(cut.trapPos.x, cut.trapY + Math.sin(t * 2.4) * 0.012, cut.trapPos.z);
        b.legs[0].rotation.x = 0; b.legs[1].rotation.x = 0.05;
        b.arms[0].rotation.x = -1.4 + Math.sin(t * 3) * 0.25; b.arms[0].rotation.z = -0.3;     // estira el brazo pidiendo ayuda
        b.arms[1].rotation.x = -0.7 + Math.sin(t * 2.1) * 0.1; b.arms[1].rotation.z = 0.4;
        b.head.rotation.z = Math.sin(t * 1.6) * 0.18; b.head.rotation.x = Math.sin(t * 1.1) * 0.08;
      }
      const mv = cut.mv;   // movimiento de Fede { t0, dur, fx, fz, tx, tz }
      if (mv) { const u = Math.min(1, (t - mv.t0) / mv.dur), e = u * u * (3 - 2 * u); player.pos.x = mv.fx + (mv.tx - mv.fx) * e; player.pos.z = mv.fz + (mv.tz - mv.fz) * e; if (u >= 1) cut.mv = null; }
      if (cut.pull) {
        cut.shake = Math.max(cut.shake, 0.45 + 0.55 * Math.abs(Math.sin(t * 5.2)));
        if (t - (cut.pullTone || 0) > 0.55) { cut.pullTone = t; tone(95 + Math.random() * 40, .28, .06, 'sawtooth'); }
      }
    }
