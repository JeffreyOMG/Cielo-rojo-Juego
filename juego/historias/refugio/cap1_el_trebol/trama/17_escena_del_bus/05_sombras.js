// ═══ CAP 1 · TRAMA · escena_del_bus · 05/05 ═══ contiene: startRun, runTick, A, d, endBusScene ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v76 · FINAL DE LA FARMACIA
    //  Beto herido → sombras → una sombra nace de Beto → PERSECUCIÓN JUGABLE hasta el carro de Benja → giro y huida → «CONTINUARÁ».
    //  Si una sombra alcanza a Fede no hay pantalla de derrota con recarga: se reinicia la carrera desde la farmacia (sin límite).
    // ============================================================
    function shadowHome(s, i) { s.g.position.set(-12 + (i % 6) * 2.4, 0, 172 + (i % 3) * 3); s.script = null; s.speed = 0; }
    function faceTo(x, z) {
      const dx = x - player.pos.x, dz = z - player.pos.z;
      player.yaw = Math.atan2(-dx, -dz); player.pitch = 0; if (cut) { cut.yaw = player.yaw; cut.pitch = 0; }
      G.camera.rotation.set(0, player.yaw, 0); G.camera.rotation.order = 'YXZ';
    }
    function startRun() {
      if (phase !== 'busCut') return; phase = 'runCar'; window.__CUTSCENE = false; window.PHONE_IS_OPEN = false;
      setBars(false); G.camera.rotation.z = 0; cut.roll = 0; camRestoreNpcs();
      cut.rt = 0; cut.carState = 0; cut.lastChase = 0; cut.chaseOn = false; cut.caught = false; cut.chaser = (cut.betoShadow && cut.betoShadow.g.parent) ? cut.betoShadow : null;   // v156: la sombra que nació de Beto es la que persigue a Fede
      cut.lastScream = 0; cut.wp = 0; cut.pack2 = false; cut.pack3 = false; cut.liars = null;
      if (window.INV && window.INV.state.hasGun) window.INV.select('gun');   // v118: en la huida Fede ya lleva la pistola en la mano
      window.__CHASE_GUIDE = { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };   // v154: la flecha marca directo el carro (sin «bajá», «doblá», «seguí»)
      faceTo(CHASE_ROUTE[0].x, CHASE_ROUTE[0].z);
      const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) { ro.frozen = false; ro.nonBlocking = true; ro.setExpression('scared'); startFollow(ro, 0.9); }   // Rosa corre detrás de Fede (v85: nunca tapa el paso)
      objectiveSet('¡Corré al carro de Benja! Está marcado en pantalla. Mantené {run} (podés disparar). Desconfiá de quien te llame.');
    }
    // una sombra alcanzó a Fede: corte a negro y se vuelve a empezar la carrera (sin recargar el juego)
    function chaseCaught() {
      if (cut.caught || phase !== 'runCar') return; cut.caught = true;
      tone(80, 1.0, .12, 'sawtooth'); scream();
      window.__CUTSCENE = true; window.PHONE_IS_OPEN = true;
      fadeEl.style.transition = 'opacity .6s'; fadeEl.style.opacity = 1;
      setTimeout(() => {
        if (phase !== 'runCar') return;
        player.pos.set(-11.4, 0, 159.8); player.vel.set(0, 0, 0); faceTo(CHASE_ROUTE[0].x, CHASE_ROUTE[0].z);
        liarsReset();
        cut.shadows.forEach((s, i) => { s.fakeBeto = false; s._tg = null; s._side = undefined; s.detourGone = 0; s.rear = false; s.detourT = 0; if (s.liar) { s.g.position.set(999, 0, 0); s.script = null; s.frozen = true; } else if (s.pack2) { s.g.position.set(999, 0, 0); s.script = null; s.frozen = true; } else shadowHome(s, i); });
        const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) { ro.script = null; ro.g.position.set(-10.2, 0, 158.9); }
        if (cut.fake) { cut.fake.g.visible = false; vanish(cut.fake); cut.fake = null; }   // «Beto?» vuelve a esperar en la esquina
        if (window.VITALS) { VITALS.hp = 100; VITALS.st = 100; VITALS.exhausted = false; }
        cut.rt = 0; cut.chaseOn = false; cut.lastChase = 0; cut.chaser = null; cut.wp = 0; cut.pack2 = false; cut.pack3 = false; cut.fakeRevealed = false; cut.carState = 0;
        busAssets.car.visible = false;
        window.__CHASE_GUIDE = { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };
        objectiveSet('Te alcanzaron… ¡otra vez! Corré al carro de Benja (está marcado en pantalla).');
        fadeEl.style.transition = 'opacity .8s'; fadeEl.style.opacity = 0;
        window.__CUTSCENE = false; window.PHONE_IS_OPEN = false; cut.caught = false;
      }, 900);
    }
    // una sombra toma la apariencia de Don Beto (con su mismo aspecto, herido, pidiendo ayuda) para engañar a Fede.
    // Se llama «Beto?» (no «Don Beto»): no se confunde con el original, que ya se llevaron. Espera a un lado del recorrido:
    // si Fede pasa de largo, se revela y lo persigue por detrás; si se acerca a menos de 3 m para ayudarlo, se abalanza (ese es el engaño).
    function spawnFakeBeto(p) {
      const x = FAKE_POS.x, z = FAKE_POS.z;
      const f = new NPC(G.scene, { name: 'Beto?', x, z, yaw: 0, turn: false, expr: 'worried', skin: 0xe0a074, badge: 'ENCARGADO', shirt: 0xf4f4f4, pants: 0x2b3a67, tie: 0x1f8f4e, hair: 'flat', hairColor: 0x666666, glasses: true, sub: '#c9f7d6', lines: [] });
      npcs.push(f); f.frozen = true; f.nonBlocking = true; f.g.rotation.order = 'YXZ';
      f.g.rotation.y = Math.atan2(p.x - x, p.z - z);
      cut.fake = f; cut.fakeT = cut.rt; cut.fakeRevealed = false;
      say('DON BETO', '¡FEDE! ¡Acá! ¡Estoy bien! ¡Ayudame!', 2600, '#ffd6a5'); tone(330, .3, .06, 'sine');
    }
    function revealFakeBeto(p) {
      const f = cut.fake; if (!f || cut.fakeRevealed) return; cut.fakeRevealed = true; cut.revealT = cut.rt;
      const x = f.g.position.x, z = f.g.position.z;
      f.g.visible = false; vanish(f);
      const sh = Characters.makeShadow(G.scene, npcs, x, z); sh.fakeBeto = true; sh.frozen = false; cut.shadows.push(sh);
      tone(90, 1.2, .12, 'sawtooth'); scream();
      say('FEDE', '¡Ese NO es Beto! ¡Es una sombra!', 2400, '#e6d3ff');
      objectiveSet('¡Esa sombra tomó la forma de Beto! ¡No pares: seguí corriendo hacia el carro!');
    }
    // segundo grupo de sombras: salen de la avenida cuando Fede ya dobló por la calle
    function spawnPack2() {
      cut.pack2 = true; tone(70, 1.4, .1, 'sawtooth'); scream();
      say('FEDE', '¡Más sombras! ¡No mires atrás!', 2000, '#e6d3ff');
      if (!cut.pack2List) {
        cut.pack2List = [];
        for (let i = 0; i < 4; i++) { const s = Characters.makeShadow(G.scene, npcs, -6 + i * 1.2, 148 + (i % 2) * 1.5); s.pack2 = true; cut.pack2List.push(s); cut.shadows.push(s); }
      }
      cut.pack2List.forEach((s, i) => { s.g.position.set(-6 + i * 1.2, 0, 148 + (i % 2) * 1.5); s.frozen = false; s.script = null; });
    }
    // v119 · tercera manada: salen de la oscuridad de la calle, por detrás, cuando Fede ya va por la mitad del recorrido
    function spawnPack3(p) {
      cut.pack3 = true; tone(60, 1.6, .1, 'sawtooth'); scream();
      say('FEDE', '¡Otra manada! ¡No pares, no pares!', 2400, '#e6d3ff');
      if (!cut.pack3List) { cut.pack3List = []; for (let i = 0; i < 5; i++) { const s = Characters.makeShadow(G.scene, npcs, 999, 0); s.pack2 = true; cut.pack3List.push(s); cut.shadows.push(s); } }
      cut.pack3List.forEach((s, i) => { s.g.position.set(Math.max(-60, p.x - 26 - i * 1.4), 0, 139.5 + ((i % 3) - 1) * 1.6); s.frozen = false; s.script = null; });
    }
    // v155 · SOLO UNA SOMBRA persigue a Fede (cut.chaser); las demás van por los NPC (vecinos) que haya cerca y los matan
    const HUNT_SKIP = ['Sombra', 'Cuerpo', 'Beto?', 'Doña Rosa', 'Don Beto', 'Desconocido'];
    function huntNpc(s, i) {
      let tg = s._tg && !s._tg.dead && s._tg.g.parent && s._tg.g.position.x < 500 ? s._tg : null;
      if (!tg) {
        let bd = 70;
        npcs.forEach((n) => {
          if (!n.g.parent || n.dead || n._eng || n._gone || n.g.visible === false || n.g.position.x > 500 || HUNT_SKIP.includes(n.name)) return;
          const d = Math.hypot(n.g.position.x - s.g.position.x, n.g.position.z - s.g.position.z); if (d < bd) { bd = d; tg = n; }
        });
        s._tg = tg;
      }
      s.frozen = false;
      if (!tg) { s.attacking = false; return; }
      const d = Math.hypot(tg.g.position.x - s.g.position.x, tg.g.position.z - s.g.position.z);
      s.attacking = d < 2.6;
      if (d < 1.15) { if (tg.vi === undefined) tg.vi = i; killVictim(tg, s); s._tg = null; }
      else s.goTo(tg.g.position.x, tg.g.position.z, 4.6);
    }
    function runTick(nowT, p, dt) {
      const A = busAssets, car = A.car;
      cut.shake = 0; if (cut.caught) return;
      cut.rt += dt;   // reloj propio: se detiene con la pausa
      if (window.VITALS) { VITALS.st = 100; VITALS.exhausted = false; }   // adrenalina: sin límite de energía durante la huida (el recorrido es largo)
      // --- avance por el recorrido (la flecha guía apunta al siguiente punto) ---
      while (cut.wp < CHASE_ROUTE.length - 1 && Math.hypot(p.x - CHASE_ROUTE[cut.wp].x, p.z - CHASE_ROUTE[cut.wp].z) < 4.5) cut.wp++;
      const w = CHASE_ROUTE[cut.wp];
      window.__CHASE_GUIDE = { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };   // v154: siempre el punto exacto del carro (CHASE_ROUTE solo sirve para saber cuánto avanzó Fede)
      // --- sombras (v154): LE TIENEN MIEDO AL FUEGO, no cruzan el muro de llamas: se quedan del otro lado, rodean por otra calle (desaparecen en la oscuridad) y salen más tarde por detrás de Fede ---
      if (cut.rt > 1.8 && !cut.chaseOn) {
        cut.chaseOn = true; scream();
        say('FEDE', '¡Vienen! ¡CORRÉ!', 2200, '#e6d3ff');
      }
      if (nowT - cut.lastChase > 250) {
        cut.lastChase = nowT;
        const canChase = (s) => s.g.parent && s.g.position.x < 500 && !s.stay && !s.detourGone && (s.fakeBeto || s.pack2 || s.rear || s.liar || s._side === 'S');
        if (!cut.chaser || !canChase(cut.chaser)) {   // la que ya salió del otro lado del fuego y está más cerca de Fede
          let bd = 1e9, nc = null;
          cut.shadows.forEach((s) => { if (!canChase(s)) return; const d = Math.hypot(p.x - s.g.position.x, p.z - s.g.position.z); if (d < bd) { bd = d; nc = s; } });
          cut.chaser = nc;
        }
        cut.shadows.forEach((s, i) => {
          if (s.detourGone) {   // v154: rodeando por otra calle; vuelve a salir por la avenida, detrás de Fede
            if (cut.wp >= 2 && cut.rt - s.detourGone > 5 + (i % 6) * 0.5) { s.detourGone = 0; s.rear = true; s.detourT = 0; s.g.position.set(-8 + (i % 6) * 1.6, 0, 150 + (i % 3) * 1.4); s.script = null; s.frozen = false; }
            return;
          }
          if (!s.g.parent || s.g.position.x > 500 || s.stay) return; if (performance.now() < (s._stunUntil || 0)) return;   // v118: aturdida (la delataron apuntándole)   // las abatidas a tiros (vanish → x=999) no se reviven · v117: las que se quedan con los cuerpos no persiguen
          if (!s.fakeBeto && !s.pack2 && !s.liar && !s.rear && s !== cut.chaser) {
            if (s._side === undefined) s._side = s.g.position.z > 164.4 ? 'N' : 'S';   // v156: de qué lado del fuego está
            s.frozen = false; s.attacking = false;
            if (s._side === 'S') {   // los que rodeaban a Beto (del lado de Fede): van por los NPC; si no hay ninguno se esfuman y rodean por otra calle
              if (!cut.chaseOn) return;
              huntNpc(s, i);
              if (!s._tg) { s.script = null; s.speed = 0; s.g.position.set(999, 0, 0); s.frozen = true; s.detourGone = cut.rt; }
              return;
            }
            if (!cut.chaseOn || cut.rt < 1.8 + i * 0.22) { s.goTo(Math.max(-11, Math.min(12, p.x + (i % 4 - 1.5) * 2.2)), 169.8 + (i % 3) * 1.1, 2.2); }   // miran a Fede desde el borde del fuego
            else {   // no cruzan: se van por el costado (otra calle) y desaparecen en la oscuridad
              const ex = (i % 2 ? 1 : -1) * 13.2;
              if (!s.detourT) s.detourT = cut.rt;
              if (cut.rt - s.detourT > 3.5 || Math.hypot(ex - s.g.position.x, s.g.position.z - 176) < 2.2) { s.script = null; s.speed = 0; s.g.position.set(999, 0, 0); s.frozen = true; s.detourGone = cut.rt; }
              else s.goTo(ex, 176, 4.4);
            }
            if (s.g.position.z < 166.6 && s.g.position.x > -14 && s.g.position.x < 14.6) s.g.position.z = 166.6;   // el muro de fuego no se cruza
            return;
          }
          if (s !== cut.chaser) { huntNpc(s, i); return; }   // v155: solo una persigue a Fede
          if (!cut.chaseOn) { s.frozen = false; return; }
          s.frozen = false;
          const d = Math.hypot(p.x - s.g.position.x, p.z - s.g.position.z);
          const sp = s.liar ? Math.min(4.8, 4.2 + (cut.rt - (s.revealAt || cut.rt)) * 0.1) : s.fakeBeto ? Math.min(5.2, 4.4 + (cut.rt - cut.revealT) * 0.1) : (s.pack2 || s.rear) ? 4.8 : Math.min(4.9, 3.7 + (cut.rt - 1.8) * 0.12) * (0.92 + (i % 4) * 0.04);
          s.attacking = d < 3; s.goTo(p.x + ((i % 3) - 1) * 0.6, p.z + ((i % 2) ? 0.5 : -0.5), sp);
        });
        for (const s of cut.shadows) if (s === cut.chaser && s.g.parent && s.g.position.x < 500 && !s.stay && !s.frozen && performance.now() >= (s._stunUntil || 0) && cut.chaseOn && Math.hypot(s.g.position.x - p.x, s.g.position.z - p.z) < 0.95) { chaseCaught(); return; }
      }
      if (cut.chaseOn && cut.rt - cut.lastScream > 6) { cut.lastScream = cut.rt; scream(); }
      // --- «Beto?» aparece cuando Fede dobla la esquina; se revela al pasar de largo o si Fede se acerca a menos de 3 m ---
      if (!cut.fake && !cut.fakeRevealed && cut.wp >= 2) spawnFakeBeto(p);
      if (cut.fake && !cut.fakeRevealed) {
        const f = cut.fake; f.arms[1].rotation.x = -2.5 + Math.sin(cut.rt * 6) * 0.3; f.arms[0].rotation.x = -0.6; f.g.rotation.x = 0.25; f.g.position.y = -0.08;
        f.g.rotation.y = Math.atan2(p.x - f.g.position.x, p.z - f.g.position.z);
        if (Math.hypot(p.x - f.g.position.x, p.z - f.g.position.z) < 3.0 || p.x > f.g.position.x + 1.5 || cut.rt - cut.fakeT > 12) revealFakeBeto(p);
      }
      if (!cut.pack2 && cut.wp >= 3) spawnPack2();
      if (!cut.pack3 && cut.wp >= 6) spawnPack3(p);
      liarsTick(p, dt);   // v118: vecinos que mienten (son sombras)
      // --- el carro de Benja entra por el extremo este de la calle y frena de cara a Fede ---
      if (cut.carState === 0 && cut.fakeRevealed && (p.x > 64 || cut.rt - cut.revealT > 16)) { cut.carState = 1; car.visible = true; car.position.set(CAR_FROM.x, 0, CAR_FROM.z); car.rotation.y = -Math.PI / 2; cut.carWarn = false; tone(440, .18, .1, 'square'); setTimeout(() => tone(440, .18, .1, 'square'), 260); }
      if (cut.carState === 1) {
        const d = car.position.x - CAR_STOP.x;
        if (d > 0.05) {
          const sp = Math.min(14, Math.sqrt(2 * 7 * d) + 0.8); car.position.x -= sp * dt;
          if (!cut.carWarn) {
            cut.carWarn = true;
            say('LAURA', '¡FEDE! ¡Acá! ¡Subí!', 2000, '#ffc2e0');
            setTimeout(() => { if (phase === 'runCar') say('BENJA', '¡PAPÁ! ¡CORRÉ!', 1800, '#bfe3ff'); }, 1500);
          }
        } else {
          cut.carState = 2; car.position.x = CAR_STOP.x; tone(300, .25, .08, 'sawtooth');
          objectiveSet('¡Llegó el carro de Benja! ¡Subí antes de que te alcancen!');
        }
      }
      // --- subir al carro ---
      if (cut.carState === 2 && Math.hypot(p.x - CAR_STOP.x, p.z - CAR_STOP.z) < 3.6) endBusScene();
    }
    function endBusScene() {
      if (phase !== 'runCar') return; phase = 'busEnd'; window.__CUTSCENE = true; window.PHONE_IS_OPEN = true; window.__ENDING = true;
      window.__CHASE_GUIDE = null; setBars(true); window.STORY_PROMPT = '';
      cut.endT = -0.5; cut.endEv = {}; cut.ride = false; cut.rideV = 0; cut.yawOff = 0; cut.lean = 0; cut.radio = false; cut.sndE = 0; cut.sndR = 0; cut.hidden = [];
      cut.shadows.forEach((s) => { s.script = null; s.speed = 0; s.attacking = false; }); liarsClear();
      objectiveSet('FIN');
      // corte a negro: Fede sube al asiento del acompañante y la cámara pasa a primera persona DENTRO del carro
      fadeEl.style.transition = 'opacity .35s'; fadeEl.style.opacity = 1;
      setTimeout(() => {
        if (phase !== 'busEnd') return;
        const car = busAssets.car; car.position.set(CAR_STOP.x, 0, CAR_STOP.z); car.rotation.y = -Math.PI / 2;
        car.traverse((o) => { const m = o.isMesh && o.material; if (m && (Array.isArray(m) ? m.some((q) => q.side === THREE.BackSide) : m.side === THREE.BackSide)) { o.visible = false; cut.hidden.push(o); } });   // los contornos negros se ven desde adentro: se ocultan
        G.camera.near = 0.05; G.camera.updateProjectionMatrix();
        // v125 · luz de cabina + faros: antes de noche no se veía el interior ni la calle
        if (!car.__endLights) {
          const dome = new THREE.PointLight(0xffe2b0, 1.15, 7, 2); dome.position.set(0, 1.75, 0.35); car.add(dome);
          const dash = new THREE.PointLight(0x9fe8ff, 0.5, 3, 2); dash.position.set(-0.2, 1.25, 0.95); car.add(dash);
          const hl = new THREE.SpotLight(0xfff0c8, 2.6, 48, 0.6, 0.65, 1); hl.position.set(0, 1.05, 2.7);
          const tg = new THREE.Object3D(); tg.position.set(0, 0.15, 28); car.add(hl); car.add(tg); hl.target = tg;
          const scr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.02), new THREE.MeshBasicMaterial({ color: 0x123a22 })); scr.position.set(-0.15, 1.17, 0.78); car.add(scr);   // pantalla verde de la radio (como la referencia)
          car.__endLights = [dome, dash, hl, tg, scr];
        }
        cut.ride = true; cut.yaw = Math.PI / 2; cut.pitch = -0.05; cut.camY = 1.55;
        fadeEl.style.transition = 'opacity .9s'; fadeEl.style.opacity = 0;
      }, 450);
    }
    function showFin() {
      fadeEl.style.pointerEvents = 'auto';
      fadeEl.innerHTML = '<div style="font:900 clamp(64px,16vw,200px) Impact,Arial Black,sans-serif;letter-spacing:.14em;color:#f4efe2;text-shadow:0 5px 0 #000">FIN</div>' +
        '<div style="margin-top:16px;font:700 clamp(12px,1.6vw,18px) Arial,sans-serif;opacity:.65;letter-spacing:.32em">REFUGIO YA · CAPÍTULO 1 · EL TRÉBOL</div>' +
        '<div style="margin-top:10px;font:600 clamp(11px,1.3vw,15px) Arial,sans-serif;opacity:.45;letter-spacing:.24em">GRACIAS POR JUGAR</div>';
    }
    function showEndButton() {
      const btn = document.createElement('button'); btn.textContent = 'VOLVER AL MENÚ';
      btn.style.cssText = 'margin-top:36px;pointer-events:auto;font:700 18px Arial,sans-serif;letter-spacing:3px;padding:12px 36px;background:#f4efe2;color:#000;border:3px solid #000;border-radius:6px;cursor:pointer;outline:3px solid #ffd84a;outline-offset:3px';
      fadeEl.appendChild(btn); try { btn.focus(); } catch (e) {}
      let done = false, iv = 0;
      const go = () => { if (done) return; done = true; clearInterval(iv); document.removeEventListener('keydown', onKey); location.reload(); };
      const onKey = (e) => { if (window.INPUT.uiKey(e)) return; if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); go(); } };
      btn.addEventListener('click', go); document.addEventListener('keydown', onKey);
      iv = setInterval(() => {   // mando: A / Menú (se limpia solo al salir)
        const gp = window.INPUT && window.INPUT.connectedPad(); if (!gp) return;
        const on = (i) => window.INPUT.padOn(gp, i);
        if (on(0) || on(9)) go();
      }, 120);
    }
    // cinemática final: Fede y Rosa suben, el carro gira y arranca; fundido a negro y «CONTINUARÁ»
    function endTick(nowT, dt) {
      // v119 · FINAL DEFINITIVO: Fede va de acompañante, primera persona, el carro recorre la calle despacio, hablan, suena la radio y se acaba (≈ 45 s)
      const car = busAssets.car, e = (cut.endT += dt), ev = (k, at, fn) => { if (e >= at && !cut.endEv[k]) { cut.endEv[k] = 1; fn(); } };
      const R = (txt, ms) => say('RADIO', txt, ms, '#9fe8ff');
      ev('rosa', 0.2, () => { const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) vanish(ro); });   // Rosa sube con Fede
      ev('go', 1.0, () => { cut.rideGo = true; tone(180, .5, .09, 'sawtooth'); setTimeout(() => tone(300, .9, .08, 'sawtooth'), 250); });
      ev('s1', 1.3, () => say('LAURA', '¡Cerrá la puerta! ¡Cerrala, Fede!', 1900, '#ffc2e0'));
      ev('s2', 3.3, () => say('FEDE', '¡Arranquen, arranquen! ¿Benja, estás bien?', 2300, '#e6d3ff'));
      ev('s3', 5.8, () => say('BENJA', 'Papá… tengo miedo.', 1800, '#bfe3ff'));
      ev('s4', 7.8, () => say('FEDE', 'Ya pasó, hijo. Ya pasó. Estamos juntos.', 2400, '#e6d3ff'));
      ev('s5', 10.6, () => say('LAURA', 'Fede… prendé la radio. A ver si dicen algo.', 2600, '#ffc2e0'));
      ev('on', 13.4, () => { cut.radio = true; tone(900, .05, .05, 'square'); });
      ev('r1', 14.6, () => R('…a todos los que puedan escucharnos… transmisión de emergencia…', 2800));
      ev('r2', 17.8, () => R('…las sombras no soportan la luz intensa. Manténganse en lugares iluminados. No salgan de noche…', 3600));
      ev('r3', 21.8, () => R('…El Trébol ha sido declarado zona perdida. Repetimos: zona perdida. Evacúen hacia el puente del norte…', 3600));
      ev('s6', 25.8, () => say('LAURA', '¿El puente? Eso queda a horas de acá…', 2200, '#ffc2e0'));
      ev('s7', 28.3, () => say('FEDE', 'Vamos a llegar. Te lo prometo.', 2000, '#e6d3ff'));
      ev('r4', 30.6, () => R('…si alguien nos escucha… no se detengan. No abran… no abr—', 2200));
      ev('off', 32.8, () => { cut.radio = false; tone(70, .8, .06, 'sawtooth'); });   // se corta la radio: silencio
      ev('s8', 33.6, () => say('BENJA', '¿Papá…? Se cortó.', 1800, '#bfe3ff'));
      ev('s9', 35.8, () => say('FEDE', '…Sí. Pero nos tenemos a nosotros.', 2600, '#e6d3ff'));
      ev('fade', 39.0, () => { fadeEl.style.transition = 'opacity 2.2s'; fadeEl.style.opacity = 1; });
      ev('fin', 42.0, () => showFin());
      ev('btn', 46.0, () => showEndButton());
      if (!cut.ride) return;
      const scr = car.__endLights && car.__endLights[4]; if (scr) scr.material.color.setHex(cut.radio ? (Math.random() < 0.3 ? 0x7dffb0 : 0x2fd070) : 0x123a22);   // la pantalla titila con la estática
      // --- marcha: arranca, va por la calle hacia el oeste y al final casi se detiene ---
      const tv = cut.rideGo ? (car.position.x > -150 ? 8.5 : 8.5 * Math.max(0.04, Math.min(1, (car.position.x + 192) / 42))) : 0;   // v131: la calle del carro mide ~300 m (antes ~150): frena al final de un tramo más largo
      cut.rideV += (tv - cut.rideV) * Math.min(1, dt * 1.4);
      const th = car.rotation.y; car.position.x = Math.max(-193, car.position.x + Math.sin(th) * cut.rideV * dt); car.position.z += Math.cos(th) * cut.rideV * dt;
      // --- cámara: asiento del acompañante (derecha), mira hacia adelante y gira la cabeza hacia quien habla ---
      cut.lean = (cut.lean || 0) + ((cut.yawOff < -1.5 ? 1 : 0) - (cut.lean || 0)) * Math.min(1, dt * 3);   // al mirar atrás se inclina hacia el pasillo para ver a Benja por encima del respaldo
      const lx = -0.42 + 0.30 * cut.lean, lz = 0.64, c = Math.cos(th), s = Math.sin(th), v = cut.rideV;
      player.pos.set(car.position.x + lx * c + lz * s, 0, car.position.z - lx * s + lz * c); player.vel.set(0, 0, 0);
      const look = e < 3.2 ? 0 : e < 7.6 ? -2.8 : e < 10.2 ? 0 : e < 13.2 ? 1.35 : e < 24.5 ? 0.05 : e < 27.5 ? 1.35 : e < 33 ? 0 : e < 34 ? -2.8 : 0;
      cut.yawOff += (look - cut.yawOff) * Math.min(1, dt * 2.6);
      const base = th + Math.PI + cut.yawOff + Math.sin(e * 0.7) * 0.012;
      cut.yaw += wrapA(base - cut.yaw) * Math.min(1, dt * 9);
      cut.pitch += ((Math.abs(cut.yawOff) > 1 ? -0.12 : -0.05) - cut.pitch) * Math.min(1, dt * 3);
      // v132: marcha SUAVE. Antes había ruido aleatorio en cada fotograma (shake) y un temblor rápido (sin 11 Hz): la cámara vibraba como con interferencias.
      // Ahora solo hay un balanceo lento de suspensión, proporcional a la velocidad, y nada de ruido.
      const vf = Math.min(1, v / 8.5);
      cut.camY = 1.55 + (Math.sin(e * 1.9) * 0.005 + Math.sin(e * 3.1 + 1.3) * 0.0025) * vf;
      cut.roll = Math.sin(e * 1.3) * 0.005 + Math.sin(e * 2.3 + 0.7) * 0.0025 * vf; cut.shake = 0;
      applyCam();
      // --- sonido: motor y estática de la radio ---
      cut.sndE -= dt; if (cut.sndE <= 0 && v > 0.3) { cut.sndE = 0.13; tone(52 + v * 5, 0.16, 0.03, 'sawtooth'); }
      cut.sndR -= dt; if (cut.sndR <= 0 && cut.radio) { cut.sndR = 0.06; tone(260 + Math.random() * 2600, 0.05, 0.016, 'square'); }
    }
