// ═══ CAP 2 · TRAMA · decision · 04/06 (parte 6) ═══ contiene: createMissions (v170: misiones del refugio para alargar el capítulo a ~45 min; se usa desde exploreMall) ══
    // ============================================================
    //  MISIONES DEL REFUGIO (v170). Tres hilos principales (hay que cerrarlos para poder terminar el capítulo) y cuatro favores (hay que hacer al menos 2):
    //    · LA FIEBRE DE BENJA (principal): antipiréticos de la FARMACIA (puerta azul, piso 2) + agua del mostrador AGUA → doctora Paz.
    //    · LUZ PARA EL REFUGIO (principal): el sargento pide 3 fusibles (locales de los pisos 1, 2 y 3) → generador del cuarto de GENERADORES (piso 3, puerta roja) → sargento.
    //    · LA OTRA VOZ (principal): el operador de radio necesita una batería (TALLER) → sintonizar la radio (3 veces) → se oye «la otra voz».
    //    · Favores: peluche de la nieta de Rosa (plaza de las Flores) · cobijas para don Aurelio (lavanderías) · latas para el cocinero (bodegas) · carta de Mariela a Julián y la respuesta.
    //  Los objetos son mallas pequeñas con columna de luz, creadas DESPUÉS del StaticBatch (nunca se funden). Todo se coloca con DATA.rooms (locales reales del mundo).
    //  Tiempo estimado (por distancias y diálogos, sin haberlo jugado): principales ≈ 25 min + favores ≈ 15 min + registro/recorrido ≈ 5 min.
    // ============================================================
    function createMissions(c) {
      const { M, D, FY, MX, MZ, WZ, laura, benja, medica, sgt, have, getReg, setBusy, sayAs } = c, useable = c.useable;
      const scene = G.scene, rooms = D.rooms || [], RDB = WZ + 0.6, FLOOR = ['la planta baja', 'el piso 1', 'el piso 2', 'el piso 3'];
      const rpos = (r, a, v, y) => ({ x: MX + r.xi + a * r.dirA, z: MZ + r.s * (RDB + v), y: r.yb, h: (y === undefined ? 0.9 : y) });
      const used = new Set(), inv = {}, st = { fever: 0, power: 0, radio: 0, teddy: 0, blanket: 0, cans: 0, letter: 0, tune: 0 };
      const MAINS = ['fever', 'power', 'radio'], SIDES = ['teddy', 'blanket', 'cans', 'letter'];
      const doneN = () => MAINS.concat(SIDES).filter((k) => st[k] === 99).length, sidesDone = () => SIDES.filter((k) => st[k] === 99).length;
      const canEnd = () => MAINS.every((k) => st[k] === 99) && sidesDone() >= 2;
      const oe = document.getElementById('objectiveText'); if (oe) oe.style.whiteSpace = 'pre-line';
      const oh = document.getElementById('objectiveHint');
      // ---- elegir locales (abiertos, distintos, repartidos por piso) ----
      const pickRooms = (re, n, extra) => {
        let cand = rooms.filter((r) => r.st === 'o' && re.test(r.name) && !used.has(r)); const out = [], floors = new Set();
        cand.sort((a, b) => (floors.has(a.k) ? 1 : 0) - (floors.has(b.k) ? 1 : 0) || a.k - b.k || a.g - b.g);
        while (out.length < n && cand.length) { cand.sort((a, b) => (floors.has(a.k) ? 1 : 0) - (floors.has(b.k) ? 1 : 0)); const r = cand.shift(); out.push(r); used.add(r); floors.add(r.k); }
        if (out.length < n && extra) out.push(...pickRooms(extra, n - out.length));
        return out;
      };
      const one = (re, st2) => rooms.find((r) => re.test(r.name) && (!st2 || r.st === st2)) || rooms.find((r) => re.test(r.name));
      // ---- objetos que se agarran ----
      const items = [], hooks = {};
      const mkItem = (id, label, color, p, take) => {
        const g = new THREE.Group(); g.userData.dyn = true; g.visible = false;
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshBasicMaterial({ color })));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })));
        // v201 · baliza: haz fino + haz ancho tenue (3,2 m: se ve de lejos sin atravesar el cielorraso) y un aro pulsante en el piso
        const bm = (op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8, 1, true), bm(0.42)); beam.position.y = 1.6; g.add(beam);
        const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.2, 12, 1, true), bm(0.13)); beam2.position.y = 1.6; g.add(beam2);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.52, 28), bm(0.6)); ring.rotation.x = -Math.PI / 2; ring.position.y = -p.h + 0.05; g.add(ring);
        g.position.set(p.x, p.y + p.h, p.z); scene.add(g);
        const it = { id, g, ring, y0: p.y + p.h, ph: Math.random() * 6, got: false };
        it.u = useable({ pos: () => ({ x: p.x, z: p.z, y: p.y }), r: 2.4, face: 0.25, bias: -0.2, text: '[E] Agarrar · ' + label, off: true, fn() {
          it.got = true; it.u.off = true; g.visible = false; inv[id] = (inv[id] || 0) + 1; tone(990, 0.1, 0.05, 'triangle'); setTimeout(() => tone(1480, 0.14, 0.04, 'triangle'), 90);
          if (take) take(inv[id]); refresh();
        } });
        items.push(it); return it;
      };
      const reveal = (it) => { if (it.got) return; it.g.visible = true; it.u.off = false; };
      const hideAll = (id) => items.forEach((it) => { if (it.id === id) { it.g.visible = false; it.u.off = true; } });
      // ---- gente nueva (dadores de favores) ----
      const free = (x, z, yb) => {   // primer punto libre alrededor de (x,z) según los colisionadores reales
        const cols = world.colliders || [], hit = (px, pz) => cols.some((q) => px > q.minX - 0.6 && px < q.maxX + 0.6 && pz > q.minZ - 0.6 && pz < q.maxZ + 0.6 && (q.y0 === undefined || (q.y0 <= yb + 1.6 && q.y1 >= yb + 0.2)));
        for (let r = 0; r < 7; r += 0.7) for (let a = 0; a < 6.3; a += 0.7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!hit(px, pz)) return { x: px, z: pz }; }
        return { x, z };
      };
      const mkNpc = (o, yb) => { const q = free(o.x, o.z, yb); const n = new NPC(G.scene, Object.assign({ expr: 'neutral' }, o, q)); n.g.position.y = yb; n.frozen = false; n.turn = false; n.farBake = true; npcs.push(n); return n; };
      const VZ2 = M.VZ + 2.9;
      const rosa = mkNpc({ name: 'Rosa', x: MX - 143, z: MZ - 3, yaw: Math.PI / 2, shirt: 0xc86a3a, pants: 0x3a3a48, skin: 0xd9a07a, hair: 'bun', hairColor: 0x8a8a8a }, 0);
      const aurelio = mkNpc({ name: 'Don Aurelio', x: MX - 48, z: MZ + VZ2, yaw: Math.PI, shirt: 0x4a8a4a, pants: 0x2b2b33, skin: 0xb9805a, hair: 'bald', hairColor: 0x8a8a8a }, FY[1]);
      const mariela = mkNpc({ name: 'Mariela', x: MX - 95, z: MZ - VZ2, yaw: 0, shirt: 0x8b4fc7, pants: 0x3a5a7a, skin: 0xf0b090, hair: 'long', hairColor: 0x2a1c12 }, FY[3]);
      const julian = mkNpc({ name: 'Julián', x: MX - 18, z: MZ + 7, yaw: -Math.PI / 2, shirt: 0x2f6fd6, pants: 0x2b2b33, skin: 0xe0a074, hair: 'short', hairColor: 0x111111, glasses: true }, 0);
      const cook = npcs.find((n) => /^Cocinero/.test(n.name)) || mkNpc({ name: 'Cocinero', x: MX - 8, z: MZ - 7, yaw: Math.PI, shirt: 0xe0702a, pants: 0x2b3a67, skin: 0xd9a07a, hair: 'short', hairColor: 0x2a1c12 }, 0);
      const opRadio = npcs.find((n) => n.name === 'Operador de radio');
      // ---- objetivo en pantalla ----
      const roomK = (re) => { const r = one(re); return r ? FLOOR[r.k] : 'el refugio'; };
      function refresh() {
        window.STORY_PROGRESS = Math.min(0.985, 0.55 + 0.43 * (doneN() + (hooks.extra ? hooks.extra() : 0)) / 10);
        if (hooks.obj) { const o = hooks.obj(); if (o) { objectiveSet(o); if (oh) oh.textContent = ''; return; } }
        if (st.fever === 0 && !doneN()) return;
        const L = ['MISIONES ' + doneN() + '/7'];
        if (canEnd()) L.push('▸ Volvé con Laura y Benja · enfermería, piso 2.');
        else {
          if (st.fever === 1) L.push('▸ Fiebre de Benja: antipiréticos ' + (inv.pill ? '✓' : '(FARMACIA, piso 2, puerta azul · la llave azul está en OBJETOS PERDIDOS)') + ' + agua ' + (inv.water ? '✓' : '(mostrador AGUA, planta baja)') + ' → doctora Paz.');
          if (st.power === 1) L.push('▸ Luz: fusibles ' + Math.min(3, inv.fuse || 0) + '/3 → generador (GENERADORES, piso 3, puerta roja · llave verde en INFORMACIÓN → DEPÓSITO → llave roja).');
          if (st.power === 2) L.push('▸ Luz: el generador ya anda. Avisale al sargento.');
          if (st.radio === 1) L.push('▸ Radio: buscá una batería ' + (inv.bat ? '✓ → llevásela al operador' : '(TALLER, ' + roomK(/TALLER/) + ')'));
          if (st.radio === 2) L.push('▸ Radio: sintonizá la radio con el operador (' + (3 - st.tune) + ' veces más).');
          if (st.teddy === 1) L.push('▸ Rosa: encontrá el peluche de su nieta (plaza central, cerca de la fuente).');
          if (st.blanket === 1) L.push('▸ Don Aurelio: cobijas ' + Math.min(2, inv.blanket || 0) + '/2 (LAVANDERÍAS).');
          if (st.cans === 1) L.push('▸ Cocinero: latas ' + Math.min(3, inv.can || 0) + '/3 (BODEGAS).');
          if (st.letter === 1) L.push('▸ Mariela: llevá su carta a Julián (planta baja, cerca de la entrada).');
          if (st.letter === 2) L.push('▸ Julián te dio una respuesta: llevásela a Mariela (piso 3).');
          if (hooks.lines) hooks.lines().forEach((x) => L.push(x));   // v194: líneas opcionales (Los del sótano)
          if (L.length === 1) L.push('▸ Hablá con el sargento, el operador de radio y la gente que necesita ayuda.');
          if (st.fever === 99 && L.length > 1 && !MAINS.every((k) => st[k] === 99)) { /* seguir */ }
        }
        if (oe) objectiveSet(L.join('\n'));
        const av = []; if (st.teddy === 0) av.push('Rosa (plaza de las Flores)'); if (st.blanket === 0) av.push('don Aurelio (piso 1)'); if (st.cans === 0) av.push('el cocinero (comedor)'); if (st.letter === 0) av.push('Mariela (piso 3)');
        if (oh) oh.textContent = av.length && !canEnd() ? 'Favores: ' + av.join(' · ') + ' · hacé al menos 2 (' + sidesDone() + '/2)' : '';
      }
      const any = (...a) => a[Math.floor(Math.random() * a.length)];   // v204: variedad en lo que dicen cuando ya no hay nada que hacer
      const asks = {}; const nudge = (k, who) => ((asks[k] = (asks[k] || 0) + 1) >= 3 ? [[who, 'Si te perdés, abrí el mapa (M): los puntos amarillos marcan dónde está.', 3.6]] : []);   // v204: a la 3.ª vez que vuelves sin avanzar, te dicen cómo ubicarlo
      const talk = async (n, lines) => {
        setBusy(true); if (n) { const p = player.pos; n.g.rotation.y = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z); }
        for (const [who, t, s] of lines) { const d = Math.max(s || 3, Math.min(7.5, 0.8 + String(t).length / 24)); sayAs(who, t, d * 1000 + 300); await sleep(d); }
        setBusy(false);
      };
      const chime = () => { tone(660, 0.12, 0.05, 'triangle'); setTimeout(() => tone(880, 0.12, 0.05, 'triangle'), 120); setTimeout(() => tone(1320, 0.22, 0.05, 'triangle'), 250); };
      const finish = (k, label) => { st[k] = 99; chime(); refresh(); if (oh && canEnd()) oh.textContent = ''; setTimeout(() => sayAs('MISIÓN', '✓ ' + label + ' · ' + doneN() + '/7', 3000), 400); };
      const giver = (n, label, bias, fn) => useable({ pos: () => ({ x: n.g.position.x, z: n.g.position.z, y: n.g.position.y || 0 }), r: 2.8, face: 0.55, bias: bias || 1.0, text: '[E] Hablar con ' + label, fn });
      const R = c.rooms2 = {};
      // ===== LA FIEBRE DE BENJA =====
      const pharm = one(/FARMACIA/, 'LA') || one(/LABORAT/), aguaR = one(/^AGUA$/);
      R.pill = mkItem('pill', 'antipiréticos', 0x7fe8ff, pharm ? rpos(pharm, 2.9, 2.6) : { x: MX - 20, z: MZ - 20, y: FY[2], h: 0.9 }, () => sayAs('FEDE', 'Antipiréticos infantiles. Con esto le baja la fiebre. Falta el agua.', 3400));
      R.water = mkItem('water', 'agua potable', 0x4aa8ff, aguaR ? rpos(aguaR, 0, -1.5, 1.35) : { x: MX - 20, z: MZ - 9, y: 0, h: 1.35 }, () => sayAs('FEDE', 'Una botella de agua potable, cerrada. Se la llevo a la doctora.', 3200));
      const paz = giver(medica, 'la doctora Paz', 1.2, async () => {
        if (st.fever === 0) { await talk(medica, [['MÉDICA', 'Benja tiene fiebre y no me quedan antipiréticos. Hablá primero con Laura.', 3.4]]); return; }
        if (st.fever === 99) { await talk(medica, [['MÉDICA', any('Ya está durmiendo. Gracias por el medicamento, Fede.', 'Benja descansa. Si cambia algo, te aviso enseguida.', 'La fiebre bajó. Ahora lo que necesita es sueño.'), 3]]); return; }
        if (!(inv.pill && inv.water)) { await talk(medica, [['MÉDICA', 'Necesito dos cosas: antipiréticos (la farmacia del piso 2 está cerrada con llave azul) y agua potable para dárselos.', 4.4], ['MÉDICA', 'Falta: ' + [!inv.pill ? 'los antipiréticos' : '', !inv.water ? 'el agua' : ''].filter(Boolean).join(' y ') + '.', 2.6], ...nudge('fever', 'MÉDICA')]); return; }
        inv.pill = 0; inv.water = 0;
        await talk(medica, [['MÉDICA', 'Esto es justo lo que necesitaba. Dame un minuto…', 3], ['FEDE', '¿Va a estar bien?', 1.8], ['MÉDICA', 'La fiebre va a ceder esta noche. Te lo prometo.', 3], ['BENJA', 'Papá… ya no me duele la cabeza.', 2.6]]);
        finish('fever', 'La fiebre de Benja');
      });
      // ===== LUZ PARA EL REFUGIO =====
      const fuseRooms = pickRooms(/DORMITORIO|FAMILIAS|NIÑOS|BAÑOS|DUCHAS|TALLER|BODEGA|LAVANDER/, 3);
      const FUSE_FLOORS = [1, 2, 3]; const fr = []; FUSE_FLOORS.forEach((k) => { const r = rooms.find((q) => q.k === k && q.st === 'o' && q.wing && !used.has(q) && /DORMITORIO|FAMILIAS|NIÑOS|BAÑOS|DUCHAS|TALLER|BODEGA|LAVANDER|URGENC/.test(q.name)) || fuseRooms.find((q) => q.k === k); if (r) { used.add(r); fr.push(r); } });
      while (fr.length < 3 && fuseRooms.length) fr.push(fuseRooms.pop());
      R.fuses = fr.map((r, q) => mkItem('fuse', 'fusible ' + (q + 1) + '/3', 0xffd23a, rpos(r, 3.1 - q * 0.4, 2.4 + q * 0.5), () => sayAs('FEDE', 'Un fusible grande, de los industriales. Van ' + Math.min(3, inv.fuse) + ' de 3.', 3000)));
      const genR = one(/GENERAD/, 'LC') || one(/MANDO/, 'LC') || one(/GENERAD/);
      const gen = genR ? rpos(genR, 0, 3.4) : { x: MX - 30, z: MZ - 20, y: FY[3], h: 0 };
      const genU = useable({ pos: () => ({ x: gen.x, z: gen.z, y: gen.y }), r: 3.0, bias: 0.4, text: '[E] Generador de respaldo', async fn() {
        if (st.power === 0) { await talk(null, [['FEDE', 'El generador de respaldo. Está apagado. Mejor pregunto al sargento antes de tocar nada.', 3.4]]); return; }
        if (st.power >= 2) { await talk(null, [['FEDE', 'Ya está andando. Se siente la vibración en el piso.', 2.8]]); return; }
        if ((inv.fuse || 0) < 3) { await talk(null, [['FEDE', 'Tiene tres portafusibles vacíos. Me faltan ' + (3 - (inv.fuse || 0)) + ' fusibles.', 3.2]]); return; }
        setBusy(true); inv.fuse = 0; tone(80, 1.2, 0.08, 'sawtooth'); sayAs('FEDE', 'Uno… dos… tres. Ahora la palanca.', 2400); await sleep(2.6);
        fade(0.9, 0.1); tone(60, 1.6, 0.1, 'sawtooth'); await sleep(1.4); fade(0, 0.5); tone(220, 0.5, 0.06, 'triangle'); setTimeout(() => tone(330, 0.5, 0.05, 'triangle'), 250); await sleep(1.0);
        sayAs('FEDE', 'Las luces parpadean… y se quedan firmes. Listo.', 3000); await sleep(3.2);
        st.power = 2; setBusy(false); refresh();
      } });
      const sg = giver(sgt, 'el sargento', 1.2, async () => {
        if (hooks.sgt && await hooks.sgt()) return;
        if (!getReg()) { await talk(sgt, [['SARGENTO', 'Primero anotate en el registro. Después hablamos.', 2.8]]); return; }
        if (st.power === 0) {
          await talk(sgt, [['SARGENTO', 'Fede, ¿verdad? Tengo un problema. El generador de respaldo del piso 3 se apagó y sin él, la mitad de las luces cae de noche.', 5], ['SARGENTO', 'Hacen falta tres fusibles industriales. Hay de sobra en los locales, pero nadie sube a buscarlos.', 4.2], ['SARGENTO', 'El cuarto de generadores tiene puerta roja. La llave… está en el DEPÓSITO. Y la del depósito, en el mostrador de INFORMACIÓN.', 5], ['FEDE', 'Me encargo.', 1.6]]);
          st.power = 1; R.fuses.forEach(reveal); refresh();
        } else if (st.power === 1) await talk(sgt, [['SARGENTO', 'Fusibles: ' + Math.min(3, inv.fuse || 0) + ' de 3. Tienen que estar en dormitorios, baños o talleres, en los pisos de arriba.', 4], ...nudge('power', 'SARGENTO')]);
        else if (st.power === 2) { await talk(sgt, [['SARGENTO', 'Se ve la diferencia. Hace una hora que no había tanta luz.', 3.2], ['SARGENTO', 'Tenés crédito conmigo, Fede. Si querés ayudar más, la gente de abajo necesita manos.', 4]]); finish('power', 'Luz para el refugio'); }
        else await talk(sgt, [['SARGENTO', any('Una sola regla: de noche, nadie sale de la luz.', 'Con luz se duerme mejor. Aprovechala.', 'Los turnos de guardia ya están armados. Descansá cuando puedas.'), 3]]);
      });
      // ===== LA OTRA VOZ =====
      const tallR = pickRooms(/TALLER/, 1)[0];
      R.bat = mkItem('bat', 'batería de radio', 0x7dff6a, tallR ? rpos(tallR, 3.1, 2.6) : { x: MX - 40, z: MZ - 20, y: FY[1], h: 0.9 }, () => sayAs('FEDE', 'Una batería de camión, pesada, todavía con carga. Para la radio.', 3200));
      const op = opRadio ? giver(opRadio, 'el operador de radio', 1.3, async () => {
        if (!getReg()) { await talk(opRadio, [['OPERADOR', 'Solo estática. Anotate primero en el registro.', 2.6]]); return; }
        if (st.radio === 0) { await talk(opRadio, [['OPERADOR', 'Esta radio capta algo a veces. Una voz que repite coordenadas. Pero la batería se está muriendo.', 4.6], ['OPERADOR', 'En los talleres debe haber una de repuesto. ¿Me la traés?', 3]]); st.radio = 1; reveal(R.bat); refresh(); return; }
        if (st.radio === 1) { if (!inv.bat) { await talk(opRadio, [['OPERADOR', 'Una batería, en alguno de los TALLERES. Sin eso no sintonizo nada.', 3.4], ...nudge('radio', 'OPERADOR')]); return; }
          inv.bat = 0; await talk(opRadio, [['OPERADOR', 'Esa sirve. Dame un segundo…', 2.4], ['OPERADOR', 'Listo. Ahora girá la perilla vos: tenés mejor oído que yo. Está en el escritorio.', 3.6]]); st.radio = 2; tuneU.off = false; refresh(); return; }
        if (st.radio === 2) { await talk(opRadio, [['OPERADOR', 'Probá la perilla del escritorio. Despacito.', 2.6]]); return; }
        await talk(opRadio, [['OPERADOR', 'No se lo cuentes a nadie todavía. El sargento no quiere pánico.', 3.4]]);
      }) : null;
      const rr = one(/RADIO|COMUNIC/), tp = rr ? rpos(rr, -1.2, 2.5) : { x: opRadio ? opRadio.g.position.x : MX, z: opRadio ? opRadio.g.position.z : MZ, y: 0 };
      const TUNE = [
        [['RADIO', '…kksshh… …sector norte… …kkshh… …repito, sector…', 2.6], ['FEDE', 'Solo estática. Más despacio.', 1.8]],
        [['RADIO', '…coordenadas… tres, siete, cuatro… …el mall no es un refugio…', 3.4], ['FEDE', '¿Escuchaste eso?', 1.6]],
        [['RADIO', '«No entren a la luz. Ellos no se apagan. La plaza los atrae.»', 4.2], ['RADIO', '…kkshhh… …si me oyen… no abran la puerta del sótano…', 3.4], ['FEDE', 'Tengo que contárselo a Laura. Esto no es lo que nos dijeron.', 3.2]],
      ];
      const tuneU = useable({ pos: () => ({ x: tp.x, z: tp.z, y: tp.y }), r: 3.0, bias: 1.6, text: '[E] Girar la perilla de la radio', off: true, async fn() {
        if (st.radio !== 2) return;
        const q = st.tune++; await talk(null, TUNE[Math.min(q, 2)]); tone(300 + q * 150, 0.3, 0.05, 'sawtooth');
        if (st.tune >= 3) { tuneU.off = true; finish('radio', 'La otra voz'); } else refresh();
      } });
      // ===== FAVORES =====
      R.teddy = mkItem('teddy', 'peluche', 0xff7ac8, { x: MX + (M.PX || -68) + 4.2, z: MZ + 2.6, y: 0, h: 0.8 }, () => sayAs('FEDE', 'Un osito de peluche sin una oreja. Seguro es el de la nieta de Rosa.', 3200));
      giver(rosa, 'Rosa', 1.0, async () => {
        if (!getReg()) { await talk(rosa, [['ROSA', 'Bienvenido, hijo. Anotate en el registro y volvé.', 2.8]]); return; }
        if (st.teddy === 0) { await talk(rosa, [['ROSA', 'Mi nieta no duerme sin su osito. Se le cayó cerca de la fuente, en la plaza central, cuando corrió a ver las palmeras.', 5], ['ROSA', 'Yo ya no llego caminando hasta allá. ¿Me lo buscás?', 2.6]]); st.teddy = 1; reveal(R.teddy); refresh(); }
        else if (st.teddy === 1) { if (!inv.teddy) { await talk(rosa, [['ROSA', 'Un osito marrón, sin una oreja. Cerca de la fuente.', 3], ...nudge('teddy', 'ROSA')]); return; }
          inv.teddy = 0; await talk(rosa, [['ROSA', '¡Es él! Dios te bendiga, hijo. Esta noche duerme tranquila.', 3.6]]); finish('teddy', 'El osito de la nieta de Rosa'); }
        else await talk(rosa, [['ROSA', any('Que Dios te cuide, hijo.', 'Mi nieta ya duerme abrazada al osito.', 'Pasá por acá cuando quieras, hijo. Siempre hay un café.'), 2.6]]);
      });
      const lav = pickRooms(/LAVANDER/, 2, /DORMITORIO|FAMILIAS|BAÑOS/);
      R.blank = lav.map((r, q) => mkItem('blanket', 'cobija ' + (q + 1) + '/2', 0xc88aff, rpos(r, 3.1, 2.6 + q * 0.4), () => sayAs('FEDE', 'Una cobija limpia, doblada. Van ' + Math.min(2, inv.blanket) + ' de 2.', 2800)));
      giver(aurelio, 'don Aurelio', 1.0, async () => {
        if (!getReg()) { await talk(aurelio, [['AURELIO', 'Anotate primero, muchacho.', 2.4]]); return; }
        if (st.blanket === 0) { await talk(aurelio, [['AURELIO', 'Mi señora y yo dormimos con frío. Hay cobijas limpias en las LAVANDERÍAS, pero con estas piernas…', 4.6], ['AURELIO', 'Con dos nos alcanza. ¿Me hacés el favor?', 2.4]]); st.blanket = 1; R.blank.forEach(reveal); refresh(); }
        else if (st.blanket === 1) { if ((inv.blanket || 0) < 2) { await talk(aurelio, [['AURELIO', 'Dos cobijas, de las lavanderías. Llevás ' + (inv.blanket || 0) + '.', 3], ...nudge('blanket', 'AURELIO')]); return; }
          inv.blanket = 0; await talk(aurelio, [['AURELIO', 'Qué calor de cobija. Mi señora te lo va a agradecer toda la vida.', 3.6]]); finish('blanket', 'Cobijas para don Aurelio'); }
        else await talk(aurelio, [['AURELIO', any('Dormimos como reyes, gracias a vos.', 'Mi señora pregunta por vos todas las mañanas.', 'Con esas cobijas ya ni se siente el frío del piso.'), 2.8]]);
      });
      const bod = pickRooms(/BODEGA|DEPÓSITO/, 3, /TALLER|BAÑOS|DUCHAS|LAVANDER/);
      R.cans = bod.map((r, q) => mkItem('can', 'lata ' + (q + 1) + '/3', 0xff9a3a, rpos(r, 3.2 - q * 0.3, 2.3 + q * 0.5), () => sayAs('FEDE', 'Una lata de conserva sin abollar. Van ' + Math.min(3, inv.can) + ' de 3.', 2800)));
      giver(cook, 'el cocinero', 1.2, async () => {
        if (!getReg()) { await talk(cook, [['COCINERO', 'La ración la da la voluntaria del mostrador. Primero el registro.', 3]]); return; }
        if (st.cans === 0) { await talk(cook, [['COCINERO', 'Se me terminan las latas. En las BODEGAS de los pisos de arriba quedó mucha conserva de los locales.', 4.4], ['COCINERO', 'Con tres latas hago sopa para toda la noche. ¿Podés?', 2.8]]); st.cans = 1; R.cans.forEach(reveal); refresh(); }
        else if (st.cans === 1) { if ((inv.can || 0) < 3) { await talk(cook, [['COCINERO', 'Tres latas de las bodegas. Llevás ' + (inv.can || 0) + '.', 2.8], ...nudge('cans', 'COCINERO')]); return; }
          inv.can = 0; await talk(cook, [['COCINERO', 'Esto es oro. Mañana hay sopa con sabor, ya vas a ver.', 3.4]]); finish('cans', 'Latas para el comedor'); }
        else await talk(cook, [['COCINERO', any('Gracias por las latas. Hoy hay sopa de verdad.', 'Probá la sopa antes de que se acabe.', 'Con lo que trajiste alcanza para dos noches más.'), 3]]);
      });
      giver(mariela, 'Mariela', 1.0, async () => {
        if (!getReg()) { await talk(mariela, [['MARIELA', 'Anotate en el registro y después hablamos.', 2.6]]); return; }
        if (st.letter === 0) { await talk(mariela, [['MARIELA', 'Tengo una carta para Julián, el de los anteojos, que anda por la planta baja cerca de la entrada. Es mi hermano.', 4.8], ['MARIELA', 'Yo no bajo: los soldados me miran raro. ¿Se la llevás? Y si te contesta, traeme la respuesta.', 4.4]]); st.letter = 1; inv.letter = 1; chime(); refresh(); }
        else if (st.letter === 1) await talk(mariela, [['MARIELA', 'Julián, el de los anteojos, planta baja, cerca de la entrada.', 3], ...nudge('letter', 'MARIELA')]);
        else if (st.letter === 2) { if (!inv.reply) { await talk(mariela, [['MARIELA', 'Julián te tiene que dar una respuesta.', 2.6]]); return; }
          inv.reply = 0; await talk(mariela, [['MARIELA', '… … Está bien. Está vivo y está bien. Gracias, de verdad.', 3.8]]); finish('letter', 'La carta de Mariela'); }
        else await talk(mariela, [['MARIELA', any('Gracias por todo, Fede.', 'Leí la respuesta de Julián cien veces. Está bien. Está vivo.', 'Cuando esto termine, te debo una cena.'), 2.8]]);
      });
      giver(julian, 'Julián', 1.0, async () => {
        if (!getReg()) { await talk(julian, [['JULIÁN', 'Anotate primero en el registro.', 2.4]]); return; }
        if (st.letter === 1 && inv.letter) { inv.letter = 0; await talk(julian, [['JULIÁN', '¿De Mariela? ¡Mi hermana! Pensé que no había salido de la avenida.', 3.4], ['JULIÁN', 'Dame un minuto… Listo. Llevale esto. Decile que estoy bien, que no se preocupe.', 4]]); inv.reply = 1; st.letter = 2; chime(); refresh(); }
        else if (st.letter === 2) await talk(julian, [['JULIÁN', 'Llevale la respuesta a Mariela, piso 3.', 2.8]]);
        else await talk(julian, [['JULIÁN', any('Acá nadie sale de noche. Pero mientras haya luz…', 'Mi hermana siempre fue la más terca. Gracias por llevarle la carta.', 'Si ves a Mariela, decile que me cuide el abrigo.'), 3]]);
      });
      // ---- Laura: abre y cierra el hilo de la fiebre ----
      async function lauraTalk() {
        if (st.fever === 0) {
          await talk(laura, [['LAURA', 'Fede… Benja sigue con fiebre. La doctora dice que no le quedan antipiréticos.', 3.8], ['FEDE', '¿Dónde puedo conseguirlos?', 2], ['LAURA', 'La farmacia del piso 2 está cerrada con llave azul. La llave la tienen en OBJETOS PERDIDOS, abajo. Y necesita agua para tomarlos: hay un mostrador de AGUA en la planta baja.', 6.4], ['LAURA', 'Llevale todo a la doctora Paz. Yo me quedo con él.', 3]]);
          st.fever = 1; reveal(R.pill); reveal(R.water); refresh();
        } else if (st.fever === 1) await talk(laura, [['LAURA', 'Antipiréticos de la farmacia (puerta azul, piso 2) y agua del mostrador AGUA. Después, a la doctora.', 4.4], ...nudge('laura', 'LAURA')]);
        else await talk(laura, [['LAURA', 'Benja duerme mejor. ' + (MAINS.every((k) => st[k] === 99) ? 'Ayudá a un par de personas más y volvé. Acá todos necesitan algo.' : 'El sargento te anda buscando, y el operador de radio también. Ayudalos mientras puedas.'), 4.6]]);
      }
      // ---- v191 · GUÍA DE OBJETIVO: flecha + distancia + piso hacia lo que toca hacer (debajo del objetivo, se actualiza 4 veces por segundo) ----
      let og = document.getElementById('objectiveGuide');
      if (!og && oh && oh.parentNode) { og = document.createElement('div'); og.id = 'objectiveGuide'; og.style.cssText = 'margin-top:6px;font:700 12px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#9fe3ff;white-space:pre-line;text-shadow:0 1px 2px #000'; oh.parentNode.insertBefore(og, oh.nextSibling); }
      const npcT = (n, label, prio) => (n && n.g ? { label, prio: prio || 0, n, h: 2.5, p: { x: n.g.position.x, z: n.g.position.z, y: n.g.position.y || 0 } } : null);
      const itT = (it, label) => (it && !it.got && it.g.visible ? { label, prio: 0, h: 1.1, p: { x: it.g.position.x, z: it.g.position.z, y: Math.max(0, it.y0 - 1) } } : null);
      const posT = (p, label) => ({ label, prio: 0, h: 1.6, p: { x: p.x, z: p.z, y: p.y || 0 } });
      const itemsT = (arr, label) => (arr || []).map((it) => itT(it, label));
      const guideTargets = () => {
        if (hooks.guide) { const g = hooks.guide(); if (g) return g.filter(Boolean); }
        if (!getReg()) return [posT({ x: MX - 28, z: MZ - (WZ - 2.0), y: 0 }, 'registro · mostrador REGISTRO, planta baja, al fondo a la izquierda')];   // v203: el primer paso también lleva punto (mismo sitio que el [E] de 05_explorar_el_mall.js)
        const T = [], fin = canEnd();
        if (st.fever === 0) T.push(npcT(laura, 'Laura · empieza «La fiebre de Benja»'));
        if (st.fever === 1) { if (!inv.pill) T.push(itT(R.pill, 'antipiréticos · FARMACIA (llave azul en OBJETOS PERDIDOS)')); if (!inv.water) T.push(itT(R.water, 'agua potable · mostrador AGUA')); if (inv.pill && inv.water) T.push(npcT(medica, 'doctora Paz')); }
        if (st.power === 0) T.push(npcT(sgt, 'sargento · «Luz para el refugio»'));
        if (st.power === 1) { if ((inv.fuse || 0) < 3) T.push(...itemsT(R.fuses, 'fusible (' + Math.min(3, inv.fuse || 0) + '/3)')); else T.push(posT(gen, 'generador · cuarto de GENERADORES, piso 3')); }
        if (st.power === 2) T.push(npcT(sgt, 'sargento · contale que anda el generador'));
        if (st.radio === 0) T.push(npcT(opRadio, 'operador de radio · «La otra voz»'));
        if (st.radio === 1) T.push(inv.bat ? npcT(opRadio, 'operador de radio · llevale la batería') : itT(R.bat, 'batería · TALLER'));
        if (st.radio === 2) T.push(posT(tp, 'perilla de la radio (' + (3 - st.tune) + ' veces)'));
        const side = (k, giverN, label, cur) => { if (st[k] === 99) return; if (st[k] === 0) { const t = npcT(giverN, label + ' · favor', 1); if (t) T.push(t); return; } T.push(...[].concat(cur())); };
        side('teddy', rosa, 'Rosa', () => (inv.teddy ? npcT(rosa, 'Rosa · llevale el peluche') : itT(R.teddy, 'peluche · plaza central, cerca de la fuente')));
        side('blanket', aurelio, 'don Aurelio', () => ((inv.blanket || 0) < 2 ? itemsT(R.blank, 'cobija · LAVANDERÍA') : npcT(aurelio, 'don Aurelio · llevale las cobijas')));
        side('cans', cook, 'cocinero', () => ((inv.can || 0) < 3 ? itemsT(R.cans, 'lata · BODEGA') : npcT(cook, 'cocinero · llevale las latas')));
        side('letter', mariela, 'Mariela', () => (st.letter === 1 ? npcT(julian, 'Julián · entregale la carta') : (inv.reply ? npcT(mariela, 'Mariela · llevale la respuesta') : npcT(julian, 'Julián · pedile la respuesta'))));
        if (fin) { T.forEach((t) => { if (t) t.prio = 1; }); T.unshift(npcT(laura, 'Laura y Benja · enfermería (piso 2) · podés cerrar el capítulo')); }   // con todo lo obligatorio hecho, Laura va primero y los favores que sigan abiertos quedan como opcionales
        if (hooks.guideExtra) { const ge = hooks.guideExtra(); if (ge) T.push(...ge.filter(Boolean)); }   // v194
        return T.filter(Boolean);
      };
      const ARW = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'], FL = ['planta baja', 'piso 1', 'piso 2', 'piso 3'];
      const tPos = (t) => (t.n && t.n.g ? { x: t.n.g.position.x, z: t.n.g.position.z, y: t.n.g.position.y || 0 } : t.p);
      const guideRows = () => {
        const T = guideTargets(); if (!T.length) return [];
        const pp = player.pos, f = player.forward(), rx = -f.z, rz = f.x, myF = Math.max(0, Math.round((pp.y || 0) / 4.6));
        const rows = T.map((t) => { const q = tPos(t), dx = q.x - pp.x, dz = q.z - pp.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx * rx + dz * rz, dx * f.x + dz * f.z), tf = Math.max(0, Math.min(3, Math.round(q.y / 4.6)));
          return { t, d, tf, myF, arrow: ARW[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8], key: (t.prio || 0) * 1000 + d + Math.abs(tf - myF) * 25 }; });
        rows.sort((a, b) => a.key - b.key);
        return rows;
      };
      const floorTxt = (r) => (r.tf === r.myF ? 'este piso' : r.tf > r.myF ? '▲ sube al ' + FL[r.tf] : '▼ baja a ' + FL[r.tf]);
      const guideText = () => { const rows = guideRows(); return rows.length ? 'GUÍA\n' + rows.slice(0, 3).map((r) => r.arrow + ' ' + Math.round(r.d) + ' m · ' + floorTxt(r) + ' · ' + r.t.label).join('\n') : ''; };

      // ---- v201 · PUNTOS EN PANTALLA: un rombo sobre cada objetivo (se ve por encima de paredes y pisos); si está fuera de la vista, una flecha en el borde de la pantalla con la distancia ----
      //      + un rombo flotante sobre la cabeza de la gente con la que hay que hablar. Tecla H (o el botón «PUNTOS») los prende y apaga.
      const LSK = 'refugio_puntos_objetivo'; let marksOn = true; try { marksOn = localStorage.getItem(LSK) !== '0'; } catch (e) { /* sin almacenamiento */ }
      if (!document.getElementById('goalMarkStyle')) {
        const st2 = document.createElement('style'); st2.id = 'goalMarkStyle';
        st2.textContent = '#goalMarks{position:fixed;inset:0;z-index:11;pointer-events:none;overflow:hidden}#goalMarks.hid{display:none}'
          + '#goalMarks .gm{position:absolute;left:0;top:0;display:none;flex-direction:column;align-items:center;gap:1px;will-change:transform;font-family:Arial,Helvetica,sans-serif}'
          + '#goalMarks .gmI{font-size:24px;line-height:1;color:#ffd23a;text-shadow:0 0 6px #000,0 0 12px #ffb300;animation:gmPulse 1.1s ease-in-out infinite}'
          + '#goalMarks .gm.sec .gmI{font-size:17px;color:#9fe3ff;text-shadow:0 0 6px #000,0 0 10px #2a9df4;animation:none;opacity:.85}'
          + '#goalMarks .gmT{font:700 12px/1.25 Arial,Helvetica,sans-serif;color:#fff;background:rgba(0,0,0,.5);padding:1px 7px;border-radius:9px;white-space:nowrap;text-align:center;text-shadow:0 1px 2px #000}'
          + '#goalMarks .gm.sec .gmT{font-size:11px;opacity:.85}'
          + '@keyframes gmPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.22)}}'
          + '#goalToggle{display:inline-block;margin-top:6px;pointer-events:auto;cursor:pointer;font:700 11px Arial,sans-serif;color:#111;background:#9fe3ff;border:2px solid #000;border-radius:8px;padding:1px 8px;letter-spacing:.04em}'
          + 'body.cutscene #goalMarks,body.cutscene #goalToggle{display:none!important}';
        document.head.appendChild(st2);
      }
      let gm = document.getElementById('goalMarks'); if (gm) gm.remove();
      gm = document.createElement('div'); gm.id = 'goalMarks'; document.body.appendChild(gm);
      const gmEls = []; for (let i = 0; i < 3; i++) { const e = document.createElement('div'); e.className = 'gm'; const ic = document.createElement('span'), tx = document.createElement('span'); ic.className = 'gmI'; ic.textContent = '◆'; tx.className = 'gmT'; e.appendChild(ic); e.appendChild(tx); gm.appendChild(e); gmEls.push({ e, ic, tx, txt: '' }); }
      let gt = document.getElementById('goalToggle'); if (gt) gt.remove();
      if (oh && oh.parentNode) { gt = document.createElement('div'); gt.id = 'goalToggle'; oh.parentNode.insertBefore(gt, og ? og.nextSibling : oh); }
      const paintToggle = () => { if (gt) gt.textContent = 'PUNTOS ' + (marksOn ? 'SÍ' : 'NO') + ' · H / Vista'; };
      const setMarks = (v) => { marksOn = v; try { localStorage.setItem(LSK, v ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } paintToggle(); if (!v) gmEls.forEach((x) => { x.disp = 0; x.e.style.display = 'none'; }); };
      paintToggle();
      if (gt) gt.addEventListener('click', () => setMarks(!marksOn));
      const onMarkKey = (ev) => { if (ev.code !== 'KeyH' || ev.repeat || window.__PAUSED || window.__MAPA_ABIERTO || (window.INPUT && window.INPUT.capturing)) return; setMarks(!marksOn); };
      document.addEventListener('keydown', onMarkKey);
      // rombos 3D sobre la cabeza de los NPC que son objetivo
      const npcMarks = new Map();
      const npcMark = (n) => { let m = npcMarks.get(n); if (!m) { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.95, depthWrite: false })); m.scale.y = 1.5; m.userData.dyn = true; m.visible = false; scene.add(m); npcMarks.set(n, m); } return m; };
      const _v = new THREE.Vector3();
      let rowsC = [], gAcc = 0, gFrame = 0, hinted = false, padWas8 = false;
      const guideTick = (dt, t) => {
        gAcc += dt;
        if (gAcc >= 0.25) {
          gAcc = 0;
          try { if (og) og.textContent = guideText(); rowsC = guideRows(); } catch (e) { if (og) og.textContent = ''; rowsC = []; }
          if (!hinted && marksOn && rowsC.length) { hinted = true; if (typeof notify === 'function') notify('Los puntos amarillos marcan tu objetivo · H (o Vista en el mando) los oculta · M abre el mapa'); }
          // texto de cada punto (4 veces por segundo)
          gmEls.forEach((x, i) => { const r = rowsC[i]; if (!r) { x.txt = ''; return; } const nt = r.t.label.split(' · ')[0] + ' · ' + Math.round(r.d) + ' m' + (r.tf === r.myF ? '' : ' · ' + (r.tf > r.myF ? '▲ ' : '▼ ') + FL[r.tf]); if (nt !== x.txt) { x.txt = nt; x.tx.textContent = nt; } });
        }
        const hide = !marksOn || window.__PAUSED || window.__MAPA_ABIERTO || window.__CUTSCENE || window.__ENDING || document.body.classList.contains('cutscene');
        const cam = G.camera, W = window.innerWidth, H = window.innerHeight;
        // rombos 3D de los NPC (siguen a la persona)
        gFrame++;
        try {   // v205: botón Vista (8) del mando prende/apaga los puntos (ninguna otra acción lo usa)
          const I = window.INPUT, gp = I && I.connectedPad && I.connectedPad(), on8 = !!(gp && I.padOn && I.padOn(gp, 8));
          if (on8 && !padWas8 && !window.__PAUSED && !window.__MAPA_ABIERTO) setMarks(!marksOn); padWas8 = on8;
        } catch (e) { /* sin mando */ }
        if (!hide) for (let i = 0; i < rowsC.length; i++) { const n = rowsC[i].t.n; if (!n) continue; const m = npcMark(n); m.userData.fr = gFrame; m.visible = true; m.position.set(n.g.position.x, (n.g.position.y || 0) + 2.45 + Math.sin(t * 3 + n.g.position.x) * 0.08, n.g.position.z); m.rotation.y += dt * 2; }
        npcMarks.forEach((m) => { if (m.visible && m.userData.fr !== gFrame) m.visible = false; });
        // anillos pulsantes de los objetos (solo los visibles)
        for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.g.visible && it.ring) it.ring.scale.setScalar(1 + 0.28 * Math.sin(t * 3 + it.ph)); }
        gmEls.forEach((x, i) => {
          const r = rowsC[i];
          if (hide || !r || !x.txt || !cam) { if (x.disp !== 0) { x.disp = 0; x.e.style.display = 'none'; } return; }
          const q = tPos(r.t); _v.set(q.x, q.y + (r.t.h || 1.6), q.z).applyMatrix4(cam.matrixWorldInverse);
          const behind = _v.z > -0.05; _v.applyMatrix4(cam.projectionMatrix);
          let nx = _v.x, ny = _v.y; if (behind) { nx = -nx; ny = -ny; }
          let sx = (nx * 0.5 + 0.5) * W, sy = (-ny * 0.5 + 0.5) * H;
          const m = 46, onScreen = !behind && sx > m && sx < W - m && sy > m + 6 && sy < H - m - 40;
          let rot = 0;
          if (!onScreen) {
            let dx = sx - W / 2, dy = sy - H / 2; if (behind && Math.abs(dx) < 1 && Math.abs(dy) < 1) dy = H;
            const k = Math.min((W / 2 - m) / Math.max(1, Math.abs(dx)), (H / 2 - m - 20) / Math.max(1, Math.abs(dy)));
            sx = W / 2 + dx * k; sy = H / 2 + dy * k; rot = Math.atan2(dy, dx) * 180 / Math.PI;
          }
          const cls = 'gm' + (i === 0 ? '' : ' sec'); if (x.cls !== cls) { x.cls = cls; x.e.className = cls; }
          const icon = onScreen ? '◆' : '➤'; if (x.icon !== icon) { x.icon = icon; x.ic.textContent = icon; }
          const rt = onScreen ? 0 : Math.round(rot / 3) * 3; if (x.rt !== rt) { x.rt = rt; x.ic.style.transform = rt ? 'rotate(' + rt + 'deg)' : ''; }
          if (x.disp !== 1) { x.disp = 1; x.e.style.display = 'flex'; }
          if (Math.abs(sx - x.sx) > 0.5 || Math.abs(sy - x.sy) > 0.5 || x.sx === undefined) { x.sx = sx; x.sy = sy; x.e.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)'; }
        });
      };
      const guideOff = () => { document.removeEventListener('keydown', onMarkKey); gm.remove(); if (gt) gt.remove(); npcMarks.forEach((m) => { scene.remove(m); }); npcMarks.clear(); };
      // ---- final ----
      refresh();
      return { mkItem, reveal, talk, chime, hooks, inv, tick(dt, t) { guideTick(dt, t); items.forEach((it) => { if (!it.g.visible) return; it.g.position.y = it.y0 + Math.sin(t * 2.2 + it.ph) * 0.07; it.g.rotation.y += dt * 1.6; }); }, canEnd, lauraTalk, guideText, guideTargets, guideRows, guideOff, state: st, inv, refresh, doneN };
    }
