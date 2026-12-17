// ═══ CAP 1 · TRAMA · disparar · 03/03 ═══ contiene: TRAIL, startFollow, iv, dx, moved, gx, p, nightTick ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    const TRAIL = []; setInterval(() => { if (player && player.pos) { TRAIL.push([player.pos.x, player.pos.z]); if (TRAIL.length > 14) TRAIL.shift(); } }, 400);   // por dónde pasó Fede (siempre transitable)
    // v76 · seguidores (Doña Rosa, Don Beto): corren para alcanzar a Fede, no bloquean su camino (nonBlocking: el jugador los atraviesa
    // y ellos se apartan solos) y, si se traban, reaparecen por donde pasó Fede. (v114: Rosa ya no llega: se cae camino a la bodega; esto queda solo por si reaparece.)
    const FOLLOW_OLD = ['shadowsIn', 'exitAlley', 'street', 'toPharmacy'];
    const FOLLOW_ROSA = FOLLOW_OLD.concat(['pharmacyTalk', 'pharmacy', 'medTaken', 'leavePharmacy', 'medDone', 'runCar']);
    function startFollow(n, off) {
      if (!n || !n.g.parent || n._followOn) return; n._followOn = true; NPC.colliders = world.colliders;
      n.path = null; n.script = null; n.frozen = false; n.turn = true; n.solidWalk = true; n.nonBlocking = true; NIGHT.follow = true;
      n.panic = false; if (n.setPanic) n.setPanic(false); n.setExpression('worried'); n.speed = 1.1; n._st = 0; n._far = 0; n._lp = null;
      const list = n.name === 'Doña Rosa' ? FOLLOW_ROSA : FOLLOW_OLD;
      const iv = setInterval(() => {
        if (!n.g.parent || !list.includes(phase)) { clearInterval(iv); n.speed = 1.1; n._followOn = false; n.nonBlocking = false; return; }
        if (window.__PAUSED) return;
        const dx = player.pos.x - n.g.position.x, dz = player.pos.z - n.g.position.z, d = Math.hypot(dx, dz) || 1;
        const moved = n._lp ? Math.hypot(n.g.position.x - n._lp[0], n.g.position.z - n._lp[1]) : 9; n._lp = [n.g.position.x, n.g.position.z];
        if (d < 1.25) {   // demasiado pegada: se hace a un lado (nunca tapa el paso)
          const sx = -dz / d * (off % 2 ? 1 : -1), sz = dx / d * (off % 2 ? 1 : -1);
          n.speed = 2.6; n.script = { x: n.g.position.x - dx / d * 0.9 + sx * 0.9, z: n.g.position.z - dz / d * 0.9 + sz * 0.9, cb: null }; n._st = 0; return;
        }
        if (d < 2.6) { n.script = null; n.speed = 1.1; n._st = 0; n._far = 0; return; }
        n._st = (d > 3 && moved < 0.06) ? (n._st || 0) + 0.25 : 0; n._far = d > 7 ? (n._far || 0) + 0.25 : 0;
        if ((n._st > 1.25 || n._far > 2.5) && TRAIL.length > 6) { const q = TRAIL[TRAIL.length - 6]; n.g.position.set(q[0] + off * 0.3, 0, q[1]); n.script = null; n._st = 0; n._far = 0; return; }   // si se traba, reaparece por donde pasó Fede
        const gx = player.pos.x - dx / d * (2.0 + off), gz = player.pos.z - dz / d * (2.0 + off);
        let p = [gx, gz];
        if (player.pos.z < 62) { const pts = findPath(n.g.position.x, n.g.position.z, gx, gz); p = pts[Math.min(2, pts.length - 1)] || p; }
        n.speed = d > 8 ? 6.2 : d > 4.5 ? 5.0 : 3.4;   // corre cuando Fede se aleja
        n.script = { x: p[0], z: p[1], cb: null };
      }, 250);
    }
    function nightTick(p) {
      if (phase === 'searchExit') window.STORY_PROMPT = (!NIGHT.pileReady && Math.hypot(p.x - 5.0, p.z - 19.2) < 2.6) ? '[E] Mover las cajas' : '';
      if (phase === 'shadowsIn') {
        const near = NIGHT.gun && !NIGHT.gunTaken && Math.hypot(p.x - NIGHT.gun.position.x, p.z - NIGHT.gun.position.z) < 1.7;
        window.STORY_PROMPT = near ? '[E/A] Tomar la pistola' : '';   // v159: aviso con las dos entradas: «E o A»
        const el = performance.now() - NIGHT.t0;
        if (p.z > 22.3 && (NIGHT.gunTaken || el > 30000)) finishEscape();
        else {
          if (p.z < 21.6) {
            if (el > 13000 && !NIGHT.hunter && performance.now() - (NIGHT.hunterT || 0) > 6000) { NIGHT.hunter = Characters.makeShadow(G.scene, npcs, 0, 11.8); say('DON BETO', '¡Fede, salí de ahí! ¡Te alcanza!', 2200, '#ffd6a5'); }
            if (NIGHT.hunter) {   // acecha de lejos, se acerca despacio, rodea y salta
              const h = NIGHT.hunter, d = Math.hypot(p.x - h.g.position.x, p.z - h.g.position.z), ang = Math.atan2(p.z - h.g.position.z, p.x - h.g.position.x), side = d > 3.5 ? 1.8 : 0;
              h.attacking = d < 3; if (performance.now() > (h._stunUntil || 0)) h.goTo(p.x - Math.sin(ang) * side, p.z + Math.cos(ang) * side, d > 8 ? 1.7 : d > 3.5 ? 2.3 : 4.6);
            }
          } else if (NIGHT.hunter) { vanish(NIGHT.hunter); NIGHT.hunter = null; }
          for (const s of npcs) if (s.name === 'Sombra' && !s.carry && s.g.parent && Math.hypot(s.g.position.x - p.x, s.g.position.z - p.z) < 0.95) { showWasted('Las sombras te atraparon'); break; }
        }
      }
    }
    // v66 · poses con transición suave (se aplican después de la animación base del NPC)
    function poseWrap(n) {
      if (!n || n._poseWrap) return; n._poseWrap = true; n._pk = 0; const bu = n.update.bind(n);
      n.update = function (dt, t, pl) {
        bu(dt, t, pl);
        const want = this._pose === 'duck' ? 1 : (this._pose === 'struggle' ? 2 : ((this._pose === 'fall' || this._pose === 'dead') ? 3 : 0));   // v114: 3 = tendido de cara al piso ('dead' = sin temblor)
        this._pk += ((want ? 1 : 0) - this._pk) * Math.min(1, dt * 8); const k = this._pk;
        if (k < 0.01 && !want) { if (this._posed) { this._posed = false; this.g.rotation.x = 0; this.g.position.y = 0; this.legs.forEach(l => { l.scale.y = 1; }); } return; }
        this._posed = true; this.g.rotation.order = 'YXZ';
        if (want === 1) {   // agachado: torso inclinado, rodillas dobladas, brazos sobre la cabeza y un leve temblor de miedo
          const sh = Math.sin(t * 23 + (this.g.position.x * 3)) * 0.012;
          this.g.rotation.x = 0.5 * k + sh; this.g.position.y = -0.17 * k;
          this.legs.forEach(l => { l.rotation.x = -0.5 * k; l.scale.y = 1 - 0.2 * k; });
          this.arms.forEach((a, i) => { a.rotation.x = -2.4 * k; a.rotation.z = (i ? -1 : 1) * 0.3 * k; });
        } else if (want === 3) {   // v114 · tropezón: cae de cara al piso, brazos estirados hacia adelante, se estremece
          const tr = this._pose === 'dead' ? 0 : Math.sin(t * 9) * 0.03 * k;
          this.g.rotation.x = 1.5 * k + tr; this.g.position.y = 0.2 * k;
          this.legs.forEach((l, i) => { l.rotation.x = (i ? 0.18 : -0.12) * k + Math.sin(t * 6 + i) * 0.08 * k; l.scale.y = 1; });
          this.arms.forEach((a, i) => { a.rotation.x = -2.9 * k; a.rotation.z = (i ? -1 : 1) * 0.25 * k; });
        } else {            // atrapado: patalea, agita los brazos y se echa hacia atrás
          this.g.rotation.x = -0.45 * k;
          this.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 14 + i * Math.PI) * 0.9 * k; });
          this.arms.forEach((a, i) => { a.rotation.x = (-2.0 + Math.sin(t * 17 + i * 1.7) * 0.55) * k; a.rotation.z = (i ? -1 : 1) * (0.35 + Math.cos(t * 13 + i) * 0.2) * k; });
        }
      };
    }
    function takeVictim(n, t) {
      setTimeout(() => {
        if (!n || !n.g.parent) return;
        const sh = Characters.makeShadow(G.scene, npcs, 0, 10.3); sh.scripted = true; sh.solidWalk = true; NPC.colliders = world.colliders;   // v104: nacen del lado del súper y entran por la puerta (antes nacían en z 11,6: dentro de la pila de cajas)
        n.script = null; n.path = null; n.turn = false; n.frozen = false; n.panic = false; n.setExpression('scared'); poseWrap(n);
        NPC.colliders = world.colliders; n.solidWalk = true; walkTo(n, Math.max(-6, Math.min(6, n.g.position.x + (Math.random() - 0.5) * 6)), 13.5 + Math.random() * 5, 4.2);   // intenta huir
        let tries = 0;
        const chase = setInterval(() => {
          const d = Math.hypot(n.g.position.x - sh.g.position.x, n.g.position.z - sh.g.position.z);
          sh.attacking = d < 2.4;
          if (d < 1.1 || ++tries > 70) {
            clearInterval(chase); n.frozen = true; n.script = null; n._pose = 'struggle'; sh.script = null; sh.carry = 'box'; scream();
            say(n.name.toUpperCase(), '¡¡AAAH!! ¡¡AYUDA!!', 1600, '#ffb4a8');
            const drag = { sh, v: n }; dragList.push(drag);
            dragOut(sh, () => { vanish(sh); vanish(n); const k = dragList.indexOf(drag); if (k >= 0) dragList.splice(k, 1); });
          } else if (sh.g.position.z < 11.9) sh.goTo(0, 12.4, 5.0);   // v104: primero cruza el hueco de la puerta (si no, patinaba contra la pared)
          else sh.goTo(n.g.position.x, n.g.position.z, 5.0);
        }, 120);
      }, t);
    }
