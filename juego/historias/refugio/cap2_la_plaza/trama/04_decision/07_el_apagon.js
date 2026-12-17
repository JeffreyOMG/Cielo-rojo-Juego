// ═══ CAP 2 · TRAMA · decision · 04/07 (parte 7) ═══ contiene: createBlackoutAct (v171: EL APAGÓN — se cae la luz, entran las Sombras, hay que salir a la explanada por combustible y arrancar el camión generador) ══
    // ============================================================
    //  ACTO II DEL MALL · «EL APAGÓN» (se dispara cuando Laura te recibe con las 3 misiones principales y 2 favores hechos). Dura ≈ 10-14 min.
    //   1 · Se corta la luz (world.blackout): solo queda la linterna de Fede y unas luces de EMERGENCIA rojas (zonas seguras, las Sombras no entran). El sargento avisa por radio:
    //       el generador principal es un camión en la explanada de afuera y no tiene combustible. Abren la puerta para que salga uno.
    //   2 · Afuera: 3 bidones repartidos por la explanada (hay Sombras). 3 · Camión generador: se carga y se tira de la cuerda 3 veces; cada tirón trae otra oleada.
    //   4 · Arranca: reflectores, la luz vuelve y las Sombras se disuelven. Se vuelve adentro y el sargento confiesa lo que sabía. Recién entonces Laura cierra el capítulo.
    //  Reglas de las Sombras: persiguen en el atrio (no entran a los locales) y en la explanada; la linterna de frente las encandila (retroceden); no entran a las luces rojas;
    //  si te alcanzan te «arrastran» hasta la última luz segura (sin perder nada). Corriendo (5,8 m/s) las dejás atrás (ellas 2,2-2,7 m/s). Subir de piso también las pierde.
    // ============================================================
    function createBlackoutAct(c) {
      const { M, FY, MX, MZ, WZ, talkers, setBusy, sayAs, useable, MS } = c, scene = G.scene, EX = MX + 35;
      const A = { st: 0, busy: false }, shadows = [], safePts = [], fences = [];
      let flash = null, grabs = 0, lastSafe = null, exitOpen = false, truck = null, pulls = 0, fuel = 0, lamp = null, lampOn = 0, burn = [], truckU = null;
      const P = (x, z, y) => ({ x, z, y: y || 0 });
      // ---- objetivo / progreso ----
      MS.hooks.obj = () => {
        if (A.st < 1 || A.st >= 99) return null;
        const f = Math.min(3, fuel), L = ['APAGÓN · las Sombras entraron'];
        if (A.st <= 2) L.push('▸ Salí por la entrada principal (este) hacia la explanada y llegá al CAMIÓN GENERADOR (columna de luz ámbar). Mirá a las Sombras de frente con la linterna: retroceden.');
        else if (A.st === 3) L.push('▸ Combustible: ' + f + '/3 bidones por la explanada → llevalos al camión generador.');
        else if (A.st === 4) L.push('▸ Arrancá el generador: tirá de la cuerda (' + pulls + '/3). ¡Cuidado con las Sombras!');
        else if (A.st === 5) L.push('▸ La luz volvió. Entrá al refugio y hablá con el sargento.');
        L.push('Luces rojas = zona segura · corré o subí de piso para perderlas.');
        return L.join('\n');
      };
      MS.hooks.extra = () => (A.st >= 99 ? 3 : A.st >= 5 ? 2.5 : A.st >= 4 ? 2 : A.st >= 3 ? 1.5 : A.st >= 2 ? 1 : A.st >= 1 ? 0.5 : 0);
      // ---- luces de emergencia (zonas seguras) ----
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xff4a30 });
      const emergency = (x, z, y) => {
        const L = new THREE.PointLight(0xff5a3a, 1.3, 15, 2); L.position.set(x, y + 2.9, z); L.userData.keepLit = true; scene.add(L);
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), lampMat); m.position.set(x, y + 3.05, z); scene.add(m);
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3, 0.06), new THREE.MeshBasicMaterial({ color: 0x222222 })); pole.position.set(x, y + 1.5, z); scene.add(pole);
        safePts.push({ x, z, y, L, m, pole }); return L;
      };
      // ---- sombras ----
      const spawn = (x, z, y, out) => {
        const s = Characters.makeShadow(scene, npcs, x, z); s.g.position.y = y || 0; s.frozen = false; s.turn = true; s.speed = 1.2; s.out = !!out; s.home = { x, z }; shadows.push(s); return s;
      };
      const killShadow = (s) => { burn.push({ s, t: 1.6 }); };
      const grab = async () => {
        if (A.busy) return; A.busy = true; setBusy(true); grabs++; tone(70, 0.9, 0.1, 'sawtooth'); fade(1, 0.25); await sleep(0.9);
        const q = lastSafe || safePts[0]; player.pos.set(q.x + 1.4, q.y, q.z + 0.4); player.vel.set(0, 0, 0);
        shadows.forEach((s) => { s.script = null; s.stun = 3; const h = s.home; s.g.position.x = h.x; s.g.position.z = h.z; });
        fade(0, 0.7); await sleep(0.9);
        sayAs('FEDE', grabs < 2 ? 'Casi me agarran… ¡la linterna! Hay que mirarlas de frente.' : grabs < 4 ? 'Otra vez no. Corré, Fede, corré.' : 'No pueden entrar a la luz roja. Moverme de una a otra.', 3400);
        A.busy = false; setBusy(false);
      };
      // ---- fachada: abrir un hueco para salir ----
      const openExit = () => {
        if (exitOpen) return; exitOpen = true; M.door.open(true);
        const w = (world.colliders || []).find((q) => Math.abs(q.minX - (MX + 33.85)) < 0.05 && q.minZ < MZ - 10 && q.maxZ > MZ + 10);
        if (w) { A.wall = { q: w, a: w.minZ, b: w.maxZ }; w.minZ = MZ - 17.3; w.maxZ = MZ - 2.9; A.wall2 = { minX: w.minX, maxX: w.maxX, minZ: MZ + 2.9, maxZ: MZ + 17.3 }; world.colliders.push(A.wall2); if (world.colTouch) world.colTouch(); }
      };
      const closeExit = () => {
        if (!exitOpen) return; exitOpen = false; M.door.open(false);
        if (A.wall) { A.wall.q.minZ = A.wall.a; A.wall.q.maxZ = A.wall.b; const i = world.colliders.indexOf(A.wall2); if (i >= 0) world.colliders.splice(i, 1); A.wall = null; if (world.colTouch) world.colTouch(); }
      };
      const fence = () => { [{ minX: MX + 112, maxX: MX + 114, minZ: MZ - 30, maxZ: MZ + 30 }, { minX: EX - 1, maxX: MX + 114, minZ: MZ - 27.5, maxZ: MZ - 26 }, { minX: EX - 1, maxX: MX + 114, minZ: MZ + 26, maxZ: MZ + 27.5 }].forEach((q) => { world.colliders.push(q); fences.push(q); }); };
      // ---- camión generador ----
      const buildTruck = () => {
        const g = new THREE.Group(); g.position.set(MX + 92, 0, MZ - 10); scene.add(g);
        const bx = (w, h, d, col, x, y, z) => { const m = Toon.box(w, h, d, col, 0); m.position.set(x, y, z); g.add(m); return m; };
        bx(9, 0.5, 3.2, 0x23272e, 0, 1.0, 0); bx(2.4, 2.3, 3, 0x3a5f3a, -3.4, 2.4, 0); bx(0.1, 1.0, 2.5, 0x9fd8e8, -4.62, 2.9, 0); bx(5, 2.7, 2.9, 0xc9a21c, 1.3, 2.6, 0); bx(5.1, 0.25, 3, 0x111111, 1.3, 4.0, 0);
        bx(0.5, 1.6, 0.5, 0x333333, 3.4, 4.6, 0.9); bx(0.9, 0.9, 0.12, 0x2a2e33, 1.3, 2.8, 1.52);
        [-3.2, -0.2, 3.2].forEach((x) => [-1.6, 1.6].forEach((z) => { const w = Toon.make(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 12), 0x16181c, 0); w.rotation.x = Math.PI / 2; w.position.set(x, 0.62, z); g.add(w); }));
        for (let i = 0; i < 5; i++) bx(0.5, 0.2, 0.06, i % 2 ? 0x111111 : 0xffd23a, -0.7 + i * 0.55, 1.2, 1.54);
        lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: 0xff3b2a })); lamp.position.set(1.3, 3.0, 1.6); g.add(lamp);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(1.3, 32, 0); g.add(beam);
        const L = new THREE.PointLight(0xffa040, 1.5, 22, 2); L.position.set(1.3, 4.8, 0); L.userData.keepLit = true; g.add(L); g.userData.L = L;
        world.colliders.push({ minX: MX + 87, maxX: MX + 96.6, minZ: MZ - 11.8, maxZ: MZ - 8.2 });
        truck = g;
        truckU = useable({ pos: () => ({ x: MX + 92, z: MZ - 8.2, y: 0 }), r: 5.2, bias: 0.6, text: '[E] Camión generador', async fn() { await truckUse(); } });
      };
      const waveOut = (n) => { for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1; const s = spawn(MX + 108, MZ + e * (10 + i * 3), 0, true); s.speed = 2.7; s.stun = 0; } };
      async function truckUse() {
        if (A.st < 3) { await MS.talk(null, [['FEDE', 'El camión generador. Tiene el tanque vacío y la cuerda de arranque colgando.', 3.4]]); return; }
        if (A.st === 3) {
          if (fuel < 3) { await MS.talk(null, [['FEDE', 'Faltan bidones: ' + fuel + '/3. Tienen que estar tirados por la explanada.', 3]]); return; }
          await MS.talk(null, [['FEDE', 'Los tres bidones adentro. Ahora la cuerda.', 2.6]]); A.st = 4; MS.refresh(); return;
        }
        if (A.st === 4) {
          pulls++; tone(120 + pulls * 40, 0.5, 0.08, 'sawtooth');
          if (pulls < 3) {
            setBusy(true); sayAs('FEDE', pulls === 1 ? 'Tose y se apaga… otra vez.' : 'Casi… ¡una más!', 2400); await sleep(2.0);
            waveOut(pulls); sayAs('FEDE', '¡Vienen! Linterna al frente… ', 2400); setBusy(false); MS.refresh();
            return;
          }
          setBusy(true); sayAs('FEDE', '¡Dale, dale, dale!', 1800); tone(60, 2.2, 0.1, 'sawtooth'); await sleep(2.0);
          // ¡arranca!
          A.st = 5; lampOn = 1; if (lamp) lamp.material.color.setHex(0x3bff6a); fade(0.5, 0.05); await sleep(0.15); fade(0, 0.5);
          const fl = new THREE.PointLight(0xfff2d0, 2.4, 70, 1.6); fl.position.set(MX + 80, 12, MZ - 4); fl.userData.keepLit = true; scene.add(fl); A.flood = fl;
          world.blackout(false); tone(220, 0.6, 0.07, 'triangle'); setTimeout(() => tone(330, 0.6, 0.06, 'triangle'), 300); setTimeout(() => tone(440, 0.8, 0.06, 'triangle'), 600);
          shadows.slice().forEach(killShadow);
          await sleep(1.4); sayAs('FEDE', 'Las Sombras… se deshacen con la luz. Tengo que contárselo al sargento.', 3600); await sleep(3.8);
          setBusy(false); MS.refresh();
        }
      }
      // ---- entrada del acto ----
      async function start() {
        if (A.st) return; A.st = 1; setBusy(true);
        const lau = c.laura;
        sayAs('LAURA', 'Ya está mejor… Fede, ¿no te parece raro que—', 2600); await sleep(2.9);
        tone(90, 1.4, 0.1, 'sawtooth'); world.blackout(true); await sleep(1.2);
        sayAs('LAURA', '¡Fede! ¿Qué pasó con la luz?', 2000); await sleep(2.3);
        sayAs('BENJA', 'Papá… hay ojos en el atrio.', 2400); await sleep(2.8);
        // linterna, luces de emergencia y sombras
        flash = new THREE.PointLight(0xfff0d0, 1.7, 17, 2); flash.userData.keepLit = true; scene.add(flash);
        emergency(MX + 27, MZ - 2, 0); emergency(MX + (M.PX || -68), MZ, 0); emergency(MX - 28, MZ - (WZ - 3), 0); emergency(MX - 27, MZ + 6, FY[2]); emergency(MX - 70, MZ - 6, FY[1]); emergency(MX - 120, MZ + 6, 0);
        [[MX + 22, MZ - 5], [MX + 14, MZ + 6], [MX - 30, MZ + 4], [MX - 85, MZ - 4]].forEach(([x, z]) => spawn(x, z, 0, false));
        talkers.forEach((t) => { t.lines = ['No se ve nada… ¿viste esas cosas?', 'Dicen que las luces las atraen. Pero sin luces… peor.', 'Mi hijo juró que vio ojos en el atrio.', 'Quedate en la luz roja. Es lo único que las frena.'].slice(); t.i = 0; });
        sayAs('SARGENTO', '¡ATENCIÓN! Cayó el generador principal. Está afuera, en un camión, en la explanada. ¡Y no tiene combustible!', 4600); await sleep(4.9);
        sayAs('SARGENTO', 'Las luces rojas son zona segura. Con la linterna de frente se alejan. ¡Que salga un voluntario!', 4400); await sleep(4.7);
        sayAs('LAURA', 'Fede… andá vos. Yo me quedo con Benja, acá hay luz roja.', 3400); await sleep(3.6);
        sayAs('FEDE', 'Ya vuelvo. No se muevan de la luz.', 2600); await sleep(2.8);
        A.st = 2; openExit(); fence(); buildTruck(); setBusy(false); MS.refresh();
        sayAs('SOLDADO', '¡Abran la entrada! ¡Que salga uno, rápido!', 2800);
      }
      // ---- bidones (afuera) ----
      const CANS = [P(MX + 58, MZ + 17), P(MX + 101, MZ + 14), P(MX + 72, MZ - 19)];
      const cans = CANS.map((p, i) => MS.mkItem('fuel', 'bidón de combustible ' + (i + 1) + '/3', 0xff4a3a, { x: p.x, z: p.z, y: 0, h: 0.8 }, () => { fuel++; sayAs('FEDE', fuel < 3 ? 'Pesa. Hay combustible adentro. Van ' + fuel + ' de 3.' : 'Los tres bidones. ¡Al camión!', 2800); MS.refresh(); }));
      // ---- sargento: informe final ----
      MS.hooks.sgt = async () => {
        if (A.st >= 1 && A.st <= 4) { await MS.talk(c.sgt, [['SARGENTO', A.st < 3 ? '¡Salí por la entrada! El camión está al fondo de la explanada, seguí la luz ámbar.' : 'Bidones, camión, cuerda. ¡Rápido, Fede!', 3.4]]); return true; }
        if (A.st === 5) {
          await MS.talk(c.sgt, [['SARGENTO', 'Se prendió… se prendió todo. Fede, tengo que decirte algo.', 3.4], ['SARGENTO', 'Las Sombras no entraron por casualidad. Las luces las atraen. Siempre lo supimos.', 4.2], ['SARGENTO', 'Este refugio es la luz más grande de la ciudad. No es un refugio. Es un cebo.', 4.4], ['FEDE', '¿Quién ordenó esto?', 2], ['SARGENTO', 'Arriba. Los que mandan. Yo solo cumplo… y ya no sé si puedo cumplir más.', 4.2], ['SARGENTO', 'Cuidá a tu familia. Y no le cuentes a nadie lo de la radio. Todavía no.', 3.6]]);
          A.st = 99; talkers.forEach((t) => { t.lines = ['Se prendió la luz… gracias a vos.', 'Dicen que el sargento sabía algo.', 'No me preguntes. Prefiero no saber.'].slice(); t.i = 0; });
          closeExit(); MS.chime(); MS.refresh(); window.STORY_PROGRESS = 0.97; return true;
        }
        return false;
      };
      // v191 · guía de objetivo del apagón (la usa createMissions → guideTargets): salida, bidones, camión generador, sargento
      MS.hooks.guide = () => {
        if (A.st < 1 || A.st >= 99) return null;
        const T = [], pt = (x, z, label) => ({ label, prio: 0, p: { x, z, y: 0 } });
        if (A.st === 1) return [];
        if (A.st === 2) T.push(pt(MX + 31, MZ, 'salida · la entrada del mall (al fondo del atrio, al este)'));
        if (A.st === 3) { if (fuel < 3) cans.forEach((it, i) => { if (!it.got) T.push(pt(it.g.position.x, it.g.position.z, 'bidón de combustible (' + fuel + '/3)')); }); else T.push(pt(MX + 92, MZ - 8.2, 'camión generador · cargá los bidones')); }
        if (A.st === 4) T.push(pt(MX + 92, MZ - 8.2, 'camión generador · tirá de la cuerda (' + pulls + '/3)'));
        if (A.st === 5 && c.sgt) T.push({ label: 'sargento · adentro del mall', prio: 0, p: { x: c.sgt.g.position.x, z: c.sgt.g.position.z, y: c.sgt.g.position.y || 0 } });
        return T;
      };
      // ---- por fotograma ----
      const tick = (dt, t) => {
        if (A.st >= 1 && A.st < 99) { try { frame(dt, t); } catch (e) { console.error('[apagón]', e); } }
        // disolver sombras
        for (let i = burn.length - 1; i >= 0; i--) { const b = burn[i]; b.t -= dt; const k = Math.max(0.01, b.t / 1.6); b.s.g.scale.setScalar(k * 1.2); b.s.speed = 0; b.s.script = null;
          if (b.t <= 0) { const s = b.s; s.g.visible = false; const q = npcs.indexOf(s); if (q >= 0) npcs.splice(q, 1); if (s.g.parent) s.g.parent.remove(s.g); const j = shadows.indexOf(s); if (j >= 0) shadows.splice(j, 1); burn.splice(i, 1); } }
        if (lamp && !lampOn) lamp.visible = Math.sin(t * 5) > -0.2;
        if (A.st >= 99 && A.cleanup !== true) { A.cleanup = true; safePts.forEach((q) => { q.L.intensity = 0; q.m.visible = false; q.pole.visible = false; }); if (flash) flash.intensity = 0; fences.forEach((q) => { const i = world.colliders.indexOf(q); if (i >= 0) world.colliders.splice(i, 1); }); }
      };
      function frame(dt, t) {
        if (!flash) return;   // el apagón recién empieza (diálogo inicial): todavía no hay linterna ni sombras
        const p = player.pos, py = p.y || 0, f = player.forward();
        flash.position.set(p.x + f.x * 0.8, py + 1.5, p.z + f.z * 0.8);
        if (A.st >= 2 && A.st < 5 && p.x > EX + 1.5 && A.st === 2) { A.st = 3; cans.forEach(MS.reveal); [[MX + 70, MZ + 6], [MX + 96, MZ - 20]].forEach(([x, z]) => spawn(x, z, 0, true)); MS.refresh(); sayAs('FEDE', 'La explanada está oscura. Bidones por todos lados: los soldados los tiraron al huir.', 3600); }
        if (A.st >= 5 && exitOpen && p.x < MX + 30.5) closeExit();
        const inAtrium = Math.abs(p.z - MZ) < WZ - 1.3 && p.x < MX + 34.5 && p.x > MX - 178, outside = p.x > EX;
        const safe = safePts.some((q) => Math.abs(py - q.y) < 2.6 && Math.hypot(p.x - q.x, p.z - q.z) < 6.5);
        if (safe) lastSafe = { x: p.x, z: p.z, y: py };
        if (A.st >= 5) return;
        for (const s of shadows) {
          if (burn.some((b) => b.s === s)) continue;
          const sp = s.g.position, dx = p.x - sp.x, dz = p.z - sp.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, sameFloor = Math.abs(py - (sp.y || 0)) < 2.4;
          s.stun = Math.max(0, (s.stun || 0) - dt); s.think = (s.think || 0) - dt;
          if (d < 9 && sameFloor && !s.stun && f.x * ux + f.z * uz > 0.55) { s.stun = 2.4; s.speed = 3.4; s.script = { x: sp.x - ux * 9, z: sp.z - uz * 9 }; continue; }   // encandilada por la linterna
          for (const q of safePts) if (Math.abs((sp.y || 0) - q.y) < 2.6 && Math.hypot(sp.x - q.x, sp.z - q.z) < 6.2 && !s.stun) { s.stun = 1.2; s.speed = 2.6; s.script = { x: sp.x + (sp.x - q.x) * 0.9, z: sp.z + (sp.z - q.z) * 0.9 }; }
          if (s.think > 0 || s.stun > 0) { if (d < 1.35 && sameFloor && !safe && !s.stun && !A.busy) grab(); continue; }
          s.think = 0.3;
          const reach = s.out ? outside : inAtrium;
          if (d < 30 && reach && sameFloor && !safe) { s.speed = A.st >= 4 ? 2.7 : 2.2; s.script = { x: p.x, z: p.z }; }
          else if (!s.script) { s.speed = 1.1; const h = s.home, nx = h.x + (Math.random() - 0.5) * 16, nz = h.z + (Math.random() - 0.5) * 8; s.script = { x: nx, z: nz }; }
          if (d < 1.35 && sameFloor && !safe && !A.busy) grab();
        }
      }
      return { tick, start, st: () => A.st, finished: () => A.st >= 99, ran: () => A.st >= 1, onExit() { if (A.st >= 2 && A.st < 99) { openExit(); sayAs('SOLDADO', '¡Por acá, rápido! ¡No apagues la linterna!', 2800); return true; } return false; }, state: A };
    }
