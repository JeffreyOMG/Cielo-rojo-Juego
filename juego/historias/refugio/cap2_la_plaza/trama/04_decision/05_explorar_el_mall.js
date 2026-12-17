// ═══ CAP 2 · TRAMA · decision · 04/05 (parte 5) ═══ contiene: exploreMall (v149: después de la presentación Fede toma el control y recorre el mall: llaves, registro, gente, reencuentro con Laura) ══
    // ============================================================
    //  Exploración libre del refugio. El movimiento lo lleva el motor (player.update); acá solo se prepara todo y se atienden las interacciones [E]
    //  (llaves, registro, hablar con la gente, salir). Las puertas de los locales usan world.doors (el motor ya muestra «[E] Abrir…» y «cerrada con llave»).
    //  Termina al hablar con Laura (ya registrado): devuelve el control a mallScene, que funde a negro y sigue con el cierre del capítulo.
    // ============================================================
    async function exploreMall(cx) {
      const { M, FY, MX, MZ, fede, benja, laura, medica, sgt, volu, extras } = cx, D = M.data, WZ = M.WZ;
      const WHO2 = Object.assign({ VOLUNTARIO: '#ffd6a0', MÉDICO: '#e6f4ff', ENFERMERA: '#e6f4ff', SOLDADO: '#c9e6a0', OPERADOR: '#cfe6ff', REFUGIADO: '#e8e0d0', REFUGIADA: '#e8e0d0', VECINO: '#e8e0d0', CAJERO: '#9fe6b8' }, WHO);
      const sayAs = (who, text, ms) => say(who, text, ms || 3200, WHO2[who] || '#e8e0d0');
      engineLevel(0); radioLevel(0);
      // ---- 1 · a negro y preparar todo detrás ----
      fade(1, 0.8); await sleep(1.1);
      const drop = (n) => { n.g.visible = false; const q = npcs.indexOf(n); if (q >= 0) npcs.splice(q, 1); if (n.g.parent) n.g.parent.remove(n.g); };
      drop(fede);                                                                     // el Fede de la escena pasa a ser el jugador
      const put = (n, x, y, z, yaw) => { n.script = null; n.g.position.set(x, y, z); n.g.rotation.y = yaw; n.frozen = false; n.turn = false; n.cullR = false; };
      // enfermería (piso 2, primer local del sur): Laura, Benja y la doctora
      const enf = (a, v) => ({ x: MX - 28 + a, z: MZ - (WZ + 0.6 + v), y: FY[2] });
      let e = enf(-1.0, 1.6); put(laura, e.x, e.y, e.z, 0); e = enf(-2.5, 2.2); put(benja, e.x, e.y, e.z, 0); e = enf(0.7, 4.5); put(medica, e.x, e.y, e.z, Math.PI);
      put(sgt, MX + 29.8, 0, MZ - 0.6, Math.PI / 2);
      extras.forEach((n) => { n.cullR = false; n.frozen = false; });
      extras.forEach((n) => { if (n === fede) return; const p = n.g.position;
        if (n.name === 'Voluntario') p.set(MX - 12, 0, MZ - 9.8 - M.DZ);                                                             // delante del mostrador, no adentro
        else if ((p.y || 0) > 1) p.z = MZ + Math.sign(p.z - MZ) * (M.VZ + 2.9);                                                       // los de las galerías, en el pasillo libre
      });
      const talkers = [];   // {n, label, lines, i}
      const addT = (n, label, lines) => talkers.push({ n, label, lines, i: 0 });
      addT(volu, 'VOLUNTARIA', ['Agua y una ración por persona. Después pasan por el registro.', 'Hoy hay sopa. Mañana, quién sabe.']);
      addT(sgt, 'SARGENTO', ['Una sola regla: de noche, nadie sale de la luz.', 'Podés recorrer todo. Menos donde dice «solo personal».', 'Las llaves de los depósitos… las tiene alguien. O las perdieron.']);
      extras.forEach((n) => {
        if (n === fede || n === laura || n === benja || n === medica || n === sgt || n === volu) return;
        if (n.name === 'Voluntario') addT(n, 'VOLUNTARIO', ['Si necesitás algo, preguntá. Pero de noche nadie sale.', 'Si buscás una llave, preguntale a Objetos Perdidos. Allá guardamos de todo.']);
        else if (/^Soldad/.test(n.name)) addT(n, 'SOLDADO', ['Circulá tranquilo.', 'Todo el refugio está bajo control.']);
        else addT(n, 'REFUGIADO', [['No hay mucho que ver. Es tranquilo.', 'Dicen que acá estamos a salvo.'], ['Yo vine hace dos días. Todavía no entiendo qué pasó.', 'Mejor no preguntar.']][talkers.length % 2]);
      });
      // gente de los locales (la define el mundo: showMall → data.npcSpecs)
      D.npcSpecs.forEach((sp) => {
        const o = { name: sp.name, x: sp.x, z: sp.z, yaw: sp.yaw, expr: 'neutral', shirt: sp.shirt, pants: sp.pants, skin: sp.skin, hair: sp.hair, hairColor: sp.hairColor };
        if (sp.glasses) o.glasses = true; if (sp.gear) o.gear = sp.gear; if (sp.capColor) o.capColor = sp.capColor;
        const n = new NPC(G.scene, o); n.frozen = false; n.turn = false; n.farBake = true; n.g.position.y = sp.y; npcs.push(n);
        addT(n, sp.label, sp.lines);
      });
      addT(medica, 'MÉDICA', ['Soy la doctora Paz. Al nene lo estoy revisando.', 'Tiene fiebre, pero está estable. Por ahora.']);
      addT(benja, 'BENJA', ['Papá, ¿hay chocolate acá?', 'La doctora me puso un cuento en la tele. No, mentira, no hay tele.']);
      // ---- 2 · límites del mundo y control de Fede ----
      world.bound.x = world.bound.xCity = world.bound.xFront = 1700;                 // el mall está lejos de la avenida (x ≈ −1000): sin esto el jugador quedaba pegado al borde
      player.pos.set(MX + 15.5, 0, MZ - 1.0); player.vel.set(0, 0, 0); player.yaw = Math.PI / 2; player.pitch = 0;
      const have = {}; let registered = false, busy = false, finishing = false, exploring = true, wantUse = false, padWas = false;
      let resolveDone; const done = new Promise((r) => { resolveDone = r; });
      // ---- 3 · cosas con las que se puede interactuar ([E]) ----
      const useables = [];
      const useable = (o) => { useables.push(o); return o; };
      D.keys.forEach((k) => {
        const u = useable({ pos: () => ({ x: k.x, z: k.z, y: k.y - 1.1 }), r: 2.3, face: 0.55, text: '[E] Agarrar la llave · ' + k.name, fn() {
          u.off = true; have[k.id] = true; k.g.visible = false; k.g.traverse((o) => { if (o.isLight) o.intensity = 0; });
          D.doors.forEach((d) => { if (d.keyId === k.id) { d.locked = false; d.lockMsg = ''; } });
          tone(880, 0.12, 0.06, 'triangle'); setTimeout(() => tone(1320, 0.18, 0.05, 'triangle'), 110);
          sayAs('FEDE', k.id === 'A' ? 'Una llave con etiqueta azul: «Laboratorio / Farmacia». Piso 2.' : k.id === 'B' ? 'Llave verde: «Depósito». Eso queda arriba, en el piso 3.' : 'Llave roja: «Mando / Generadores». Piso 3.', 3600);
        } });
      });
      useable({ pos: () => ({ x: MX - 28, z: MZ - (WZ - 2.0), y: 0 }), r: 2.4, text: '[E] Anotarte en el registro', async fn() {
        if (registered) { sayAs('VOLUNTARIA', 'Ya estás anotado, Fede. Andá con tu familia.', 3000); return; }
        busy = true;
        sayAs('VOLUNTARIA', 'Nombre y cuántos son.', 2200); await sleep(2.7);
        sayAs('FEDE', 'Federico. Somos tres: mi esposa Laura y mi hijo Benja.', 3200); await sleep(3.7);
        sayAs('VOLUNTARIA', 'Tomá la pulsera. No te la saques: con eso hay cama y comida.', 3400); await sleep(3.9);
        sayAs('VOLUNTARIA', 'Tu familia está en la enfermería, segundo piso. Escaleras eléctricas al fondo.', 3800); await sleep(4.2);
        registered = true; busy = false; objectiveSet('Encontrá a Laura y a Benja · enfermería, piso 2 (escaleras eléctricas al fondo). Podés explorar todo el refugio.');
      } });
      useable({ pos: () => ({ x: MX + 33, z: MZ, y: 0 }), r: 3.2, text: '[E] Salir', fn() { if (typeof BO !== 'undefined' && BO.onExit()) return; sayAs('SOLDADO', 'Nadie sale de noche. Es la regla.', 3000); } });
      talkers.forEach((t) => {
        const isL = false;
        useable({ pos: () => ({ x: t.n.g.position.x, z: t.n.g.position.z, y: t.n.g.position.y || 0 }), r: 2.7, face: 0.6, text: '[E] Hablar con ' + t.label.toLowerCase(), fn() {
          const p = player.pos, n = t.n; n.g.rotation.y = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z);
          sayAs(t.label, t.lines[t.i++ % t.lines.length], 3400);
        } });
      });
      useable({ pos: () => ({ x: laura.g.position.x, z: laura.g.position.z, y: laura.g.position.y || 0 }), r: 2.9, face: 0.55, bias: 1.2, text: '[E] Hablar con Laura', async fn() {
        const p = player.pos; laura.g.rotation.y = Math.atan2(p.x - laura.g.position.x, p.z - laura.g.position.z);
        if (!registered) { sayAs('LAURA', 'Fede… andá a registrarte primero, así nos dan la cama. Yo me quedo con Benja.', 3800); return; }
        if (finishing) return;
        if (!MS.canEnd()) { await MS.lauraTalk(); return; }
        if (!BO.finished()) { if (!BO.ran()) await BO.start(); else sayAs('LAURA', 'Fede, el sargento te necesita afuera. ¡Cuidate de las sombras!', 3000); return; }   // v171 · antes de cerrar: el apagón   // v170: antes de cerrar el capítulo hay que ayudar al refugio (misiones)
        finishing = true; busy = true;
        if (BA.done()) { sayAs('LAURA', 'Fede, estás pálido. ¿Qué pasó abajo?', 2800); await sleep(3.2); sayAs('FEDE', 'Hay gente en el sótano. La voz de la radio era de ellos. El sargento los dejó encerrados.', 3800); await sleep(4.2); sayAs('LAURA', 'Entonces la luz de este lugar… no es para protegernos.', 3400); await sleep(3.8); }   // v194
        if (BA.up()) await BA.finale(laura);   // v198 · Marta sube a agradecerle y avisa de la radio
        if (BO.ran()) { sayAs('LAURA', 'Esas cosas… entraron por la luz, Fede. Y la radio lo había dicho.', 3400); await sleep(3.8); sayAs('FEDE', 'El sargento lo sabía. Este lugar es un cebo.', 3000); await sleep(3.4); }
        sayAs('LAURA', 'Ya está mejor. La doctora le dio algo para la fiebre.', 3200); await sleep(3.6);
        sayAs('FEDE', 'Gracias a Dios.', 1800); await sleep(2.2);
        sayAs('LAURA', 'Fede… ¿no te parece raro que nadie pregunte nada?', 3000); await sleep(3.4);
        sayAs('FEDE', 'Mañana lo hablamos. Hoy… hoy durmamos bajo una luz.', 3200); await sleep(3.6);
        sayAs('BENJA', 'Papá, acá la luz no se apaga.', 2400); await sleep(3.0);
        exploring = false; resolveDone();
      } });
      // ---- v170 · misiones del refugio (06_misiones_del_refugio.js) ----
      const MS = createMissions({ M, D, FY, MX, MZ, WZ, laura, benja, medica, sgt, have, useable, talkers, getReg: () => registered, setBusy: (v) => { busy = v; }, sayAs });
      const BO = createBlackoutAct({ M, FY, MX, MZ, WZ, laura, sgt, talkers, setBusy: (v) => { busy = v; }, sayAs, useable, MS });   // v171 · El apagón
      window.__APAGON = BO;
      const BA = createBasementAct({ MX, MZ, sgt, getReg: () => registered, useable, sayAs, setBusy: (v) => { busy = v; }, MS });   // v194 · Los del sótano (opcional)
      window.__SOTANO = BA;
      window.__MISIONES = MS; window.__USEABLES = useables;   // (para las pruebas automáticas)
      // ---- v190 · cajeros automáticos ([E]): los 9 del anexo (M.anexo.servicios.cajeros) y los del atrio (M.galerias.data.cajeros). Solo muestran un aviso: no entregan nada, no tocan misiones ni el apagón ----
      const ATM_MSG = ['SIN SERVICIO · SIN ENERGÍA EN LA RED', 'ERROR 51 · SIN CONEXIÓN CON EL BANCO'];
      const cajeros = [].concat((M.anexo && M.anexo.servicios && M.anexo.servicios.cajeros) || [], (M.galerias && M.galerias.data && M.galerias.data.cajeros) || []);
      cajeros.forEach((c) => {
        let used = 0;
        useable({ pos: () => ({ x: MX + c.x, z: MZ + c.z, y: 0 }), r: 2.3, face: 0.35, text: '[E] Usar el cajero', fn() {
          tone(180, 0.16, 0.05, 'square'); setTimeout(() => tone(140, 0.22, 0.05, 'square'), 170);
          if (used < 2) sayAs('CAJERO', ATM_MSG[used], 2600); else sayAs('FEDE', 'Nada. Sin luz en la red, esto es un cajón con pantalla.', 2800);
          used++;
        } });
      });
      window.__CAJEROS = cajeros.length;   // (para las pruebas automáticas)
      // ---- v188 · mapa del refugio (08_mapa_del_mall.js): botón «MAPA», tecla M (o Q / X del mando / botón del celular), un plano por piso ----
      const MAP = createMallMap({ M, MX, MZ, player, goals: () => MS.guideRows(), allowed: () => exploring && !finishing && !window.__CUTSCENE && !window.__PAUSED && !window.__ENDING });
      window.__MAPA = MAP;
      // ---- 4 · entrada de teclado y mando ----
      const onKey = (ev) => { if (!exploring || ev.repeat || window.__PAUSED || window.__MAPA_ABIERTO || window.INPUT.capturing || window.INPUT.uiKey(ev)) return; if (window.INPUT.matches(ev, 'interact')) wantUse = true; };
      document.addEventListener('keydown', onKey);
      S.explore = (dt) => {
        if (!exploring) return;
        MS.tick(dt, performance.now() * 0.001);
        BO.tick(dt, performance.now() * 0.001);
        BA.tick(dt);
        const gp = window.INPUT.connectedPad && window.INPUT.connectedPad();
        const padNow = !!(gp && window.INPUT.padOf('interact').some((b) => b != null && b >= 0 && window.INPUT.padOn(gp, b)));
        if (padNow && !padWas && !window.__MAPA_ABIERTO) wantUse = true; padWas = padNow;   // v188: con el mapa abierto, A no usa lo que hay detrás
        const px = player.pos.x, pz = player.pos.z, py = player.pos.y || 0, f = player.forward();
        let best = null, bd = 1e9;
        for (const u of useables) {
          if (u.off) continue;
          const q = u.pos(), dx = q.x - px, dz = q.z - pz, d = Math.hypot(dx, dz);
          if (d > u.r || Math.abs(q.y - py) > 1.9) continue;
          if (u.face && d > 0.5 && (dx / d) * f.x + (dz / d) * f.z < u.face) continue;
          if (d - (u.bias || 0) < bd) { bd = d - (u.bias || 0); best = u; }
        }
        window.STORY_PROMPT = best && !busy ? best.text : '';
        if (wantUse) { wantUse = false; if (best && !busy) Promise.resolve(best.fn()).catch((err) => console.error('[cap2] interacción', err)); }
      };
      // ---- 5 · arrancar ----
      S.cam = null; setBars(false); window.__CUTSCENE = false; window.PHONE_IS_OPEN = false; window.STORY_PROMPT = '';
      objectiveSet('Registrate: mostrador REGISTRO, planta baja, al fondo a la izquierda. Podés recorrer el refugio.');
      fade(0, 1.4); await sleep(1.6);
      sayAs('FEDE', 'Primero el registro. Después busco a Laura y a Benja.', 3800);
      if (typeof notify === 'function') notify('Tocá MAPA (o la tecla M) para ver el refugio por piso');
      await done;
      // ---- 6 · cierre: se congela el control y vuelve a mallScene ----
      MAP.destroy(); window.__MAPA = null; MS.guideOff();   // v188 · v201: quita los puntos en pantalla
      document.removeEventListener('keydown', onKey); S.explore = null; window.STORY_PROMPT = '';
      window.__CUTSCENE = true; window.PHONE_IS_OPEN = true; setBars(true);
    }
