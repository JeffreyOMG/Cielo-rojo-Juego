// ═══ CAP 2 · TRAMA · decision · 09 (parte 9) ═══ contiene: createBasementAct (v194: LOS DEL SÓTANO — los sobrevivientes escondidos de «la otra voz», bajo la Galería Suroeste) ══
    // ============================================================
    //  LOS DEL SÓTANO (v194). Misión OPCIONAL (no cuenta para cerrar el capítulo ni para el «MISIONES x/7»). Se abre al terminar «La otra voz».
    //   0 · cerrado hasta que el hilo de la radio termina (MS.state.radio === 99).
    //   1 · la radio dijo «no abran la puerta del sótano»: Fede baja por la escalera OESTE y oye golpes en la barricada de la esquina suroeste.
    //   2 · habla con quien está detrás: son 4 personas; la que transmitía por radio es Marta. La barricada tiene candado: la llave quedó cerca del vigilante.
    //   3 · con la llave abre la barricada: conversación (el sargento los mandó a bajar y los dejó; «esto no es un refugio, es un cebo de luz»). Fin.
    //  Todo se crea DESPUÉS del StaticBatch (mallas `dyn`, nunca se funden). Sin luces puntuales nuevas (lámpara = malla emisiva) para no tocar el pool de luces.
    //  Geometría (relativa a MX/MZ, sótano de 30_sotano.js): franja libre pegada al muro oeste x −203,2…−199,4 · z −58,8…−41,6; la barricada la cierra con 2 tramos.
    //  Colisiones propias del sótano (y0/y1) → no frenan en la planta baja. Al abrir, se quitan y la malla se oculta.
    // ============================================================
    function createBasementAct(c) {
      const { MX, MZ, useable, sayAs, setBusy, MS, sgt, getReg } = c, scene = G.scene, FB = -4.6;
      const B = { st: 0, ran: false, done: false, open: false, up: false, ev: 0, evN: 0, saved: false, wait: 0, gathered: false, returned: false, finale: false }, YB = FB;
      const hooks = MS.hooks, inv = MS.inv;
      const mat = (color) => new THREE.MeshBasicMaterial({ color });
      const bx = (w, h, d, color, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(MX + x, YB + y, MZ + z); if (ry) m.rotation.y = ry; m.userData.dyn = true; scene.add(m); return m; };
      // ---- barricada: tramo A sobre el borde de las bahías (x −199,5) y tramo B cruzando la franja (z −41,5) ----
      const barr = [];
      const cA = { minX: MX - 199.9, maxX: MX - 199.1, minZ: MZ - 58.8, maxZ: MZ - 41.2, y0: YB - 0.2, y1: YB + 2.4 };
      const cB = { minX: MX - 203.3, maxX: MX - 199.1, minZ: MZ - 41.9, maxZ: MZ - 41.1, y0: YB - 0.2, y1: YB + 2.4 };
      for (let z = -58; z <= -42; z += 2.0) { const k = ((z * 7) | 0) % 3; barr.push(bx(0.8, 1.0 + (k ? 0.5 : 0), 1.7, k === 1 ? 0x6b4a2a : k === 0 ? 0x555a60 : 0x7a5a36, -199.5, 0.5 + (k ? 0.25 : 0), z)); if (k !== 2) barr.push(bx(0.7, 0.9, 1.5, 0x4a4f55, -199.5, 1.5 + (k ? 0.25 : 0), z + 0.2, 0.15)); }
      for (let x = -202.6; x <= -199.8; x += 1.4) { barr.push(bx(1.2, 1.1, 0.8, 0x6b4a2a, x, 0.55, -41.5)); barr.push(bx(1.0, 0.8, 0.7, 0x555a60, x + 0.1, 1.5, -41.5, 0.2)); }
      barr.push(bx(0.5, 0.06, 18.0, 0xb3261e, -199.5, 2.05, -50.0));   // cinta roja a lo largo
      const chain = bx(0.2, 0.2, 0.2, 0xe6b422, -199.2, 1.1, -45.0);        // candado
      (world.colliders || []).push(cA, cB); if (world.colTouch) world.colTouch();
      // ---- los 4 sobrevivientes (ocultos hasta abrir) y su lámpara de mano ----
      const mk = (o) => { const n = new NPC(scene, Object.assign({ expr: 'neutral' }, o)); n.g.position.set(MX + o.x, YB, MZ + o.z); n.g.visible = false; n.frozen = false; n.turn = false; n.farBake = true; npcs.push(n); return n; };
      const marta = mk({ name: 'Marta', x: -201.4, z: -48.0, yaw: Math.PI / 2, shirt: 0x2f8a8a, pants: 0x2b2b33, skin: 0xe0a074, hair: 'bun', hairColor: 0x2a1c12 });
      const tomas = mk({ name: 'Tomás', x: -201.0, z: -52.5, yaw: Math.PI / 2, shirt: 0x8a4a22, pants: 0x3a3a48, skin: 0xb9805a, hair: 'short', hairColor: 0x111111 });
      const lucia = mk({ name: 'Lucía', x: -202.0, z: -45.0, yaw: Math.PI / 2, shirt: 0xd05a8a, pants: 0x3a5a7a, skin: 0xf0b090, hair: 'long', hairColor: 0x6a3a1a });
      const gil = mk({ name: 'Don Gilberto', x: -201.6, z: -55.5, yaw: Math.PI / 2, shirt: 0x6a6a6a, pants: 0x2b2b33, skin: 0xd9a07a, hair: 'bald', hairColor: 0x8a8a8a });
      const crew = [marta, tomas, lucia, gil];
      const lamp = bx(0.3, 0.3, 0.3, 0xffcf7a, -202.4, 0.2, -50.4); lamp.visible = false;
      // ---- llave del candado (cerca del vigilante) ----
      const key = MS.mkItem('sotkey', 'llave del candado', 0xe6b422, { x: MX - 171.5, z: MZ - 33.4, y: YB, h: 0.9 }, () => { sayAs('FEDE', 'Una llave pequeña con una etiqueta: «SÓTANO · SERVICIO». Debe ser del candado de la barricada.', 3800); MS.refresh(); });
      // ---- interacciones ----
      const knock = () => { [0, 160, 320].forEach((d) => setTimeout(() => tone(110, 0.09, 0.12, 'square'), d)); };
      const door = useable({ pos: () => ({ x: MX - 199.5, z: MZ - 47.0, y: YB }), r: 3.4, face: 0.25, bias: 0.8, off: true, text: '[E] Escuchar la barricada', async fn() {
        if (B.st === 1) {
          setBusy(true); B.ran = true; knock(); await sleep(0.9);
          await MS.talk(null, [['OTRA VOZ', '…¿quién es? ¿Bajó alguien de arriba?', 2.8], ['FEDE', 'Me llamo Fede. Oí una voz por la radio del refugio. ¿Son ustedes?', 3.2], ['OTRA VOZ', 'Soy Marta. Éramos once cuando bajamos la primera noche. Quedamos cuatro.', 3.8], ['OTRA VOZ', 'El sargento nos dijo «esperen abajo». Hace tres días que no baja nadie.', 3.6], ['OTRA VOZ', 'Nos pusieron un candado por fuera. La llave la tiene alguien de arriba… o la dejaron cerca del vigilante.', 4.6], ['FEDE', 'Busco la llave. Aguanten.', 2.4]]);
          B.st = 2; reveal(); setBusy(false); MS.refresh(); return;
        }
        if (B.st === 2) { if (!inv.sotkey) { await MS.talk(null, [['OTRA VOZ', 'La llave… cerca del vigilante. Por favor.', 2.8]]); return; } await openIt(); return; }
      } });
      const reveal = () => MS.reveal(key);
      async function openIt() {
        setBusy(true); inv.sotkey = 0; tone(220, 0.18, 0.08, 'square'); await sleep(0.5); tone(160, 0.3, 0.08, 'square');
        B.open = true; cA.maxX = cA.minX; cA.maxZ = cA.minZ; cB.maxX = cB.minX; cB.maxZ = cB.minZ; if (world.colTouch) world.colTouch();
        barr.forEach((m) => { m.visible = false; }); chain.visible = false; crew.forEach((n) => { n.g.visible = true; }); lamp.visible = true;
        const p = player.pos; marta.g.rotation.y = Math.atan2(p.x - marta.g.position.x, p.z - marta.g.position.z);
        await MS.talk(marta, [['MARTA', 'Gracias a Dios. Pensé que ya no iba a venir nadie.', 3], ['FEDE', '¿Eras vos la de la radio?', 2], ['MARTA', 'Tenía el aparato de mi marido, el del taller. Cuando se me fue la batería, no pude más.', 4], ['MARTA', 'Lo que dije es verdad: la luz las atrae. La plaza, los reflectores, todo este mall.', 4.4], ['MARTA', 'El sargento nos mandó a bajar a los que dijimos que algo andaba mal. Y nos dejó acá, cerrados, «por nuestra seguridad».', 5.2], ['FEDE', 'Entonces esto no es un refugio.', 2.4], ['MARTA', 'Es un cebo, Fede. Con gente adentro.', 3]]);
        await MS.talk(marta, [['FEDE', 'Voy a hablar con mi esposa. Después vemos cómo sacarlos de aquí.', 3.2], ['MARTA', 'No le cuentes todavía al sargento. Por favor.', 3], ['MARTA', 'Dejá la llave. Si vuelven a cerrarnos… preferimos tener la barricada abierta.', 3.6]]);
        B.st = 3; B.done = true; door.off = true; MS.chime(); MS.refresh();
        setBusy(false); setTimeout(() => sayAs('MISIÓN', '✓ Los del sótano · (opcional)', 3000), 400);
      }
      // ---- v194 · el sargento responde por los del sótano; ellos suben a la galería ----
      const spot = (x, z) => { const cols = world.colliders || []; const hit = (px, pz) => cols.some((q) => px > q.minX - 0.6 && px < q.maxX + 0.6 && pz > q.minZ - 0.6 && pz < q.maxZ + 0.6 && (q.y0 === undefined || (q.y0 <= 1.6 && q.y1 >= 0.2)));
        for (let r = 0; r < 6; r += 0.6) for (let a = 0; a < 6.3; a += 0.7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!hit(px, pz)) return { x: px, z: pz }; } return { x, z }; };
      const HOME = [[-186, -31.5], [-184, -38], [-181, -31.5], [-179, -38]], RED = [[-122, 8], [-118, 4], [-121, 3], [-117, 9]];   // galería · bajo la luz roja de emergencia (MX−120, MZ+6)
      const placeCrew = (pts) => crew.forEach((n, i) => { const q = spot(MX + pts[i][0], MZ + pts[i][1]); n.g.position.set(q.x, 0, q.z); });
      const prevSgt = hooks.sgt;
      hooks.sgt = async () => {
        if (B.done && !B.up && sgt && getReg()) {
          await MS.talk(sgt, [['FEDE', 'Sargento. Abrí la barricada del sótano. Hay cuatro personas ahí abajo.', 3.4], ['SARGENTO', '…Entonces la radio sí llegó a alguien.', 2.8], ['SARGENTO', 'Dijeron que la luz las atraía. Si eso se sabía, arriba habría pánico. Elegí a once para que callaran. Siete no volvieron a hablar.', 5.6], ['FEDE', 'Los dejó en la oscuridad con un candado.', 3], ['SARGENTO', 'Con agua, y vivos. Arriba no lo hubieran estado.', 3.4], ['SARGENTO', 'Que suban. Pero que nadie hable de la luz delante de los soldados.', 4]]);
          setBusy(true); fade(1, 0.5); await sleep(0.9);
          crew.forEach((n, i) => { const q = spot(MX + HOME[i][0], MZ + HOME[i][1]); n.g.position.set(q.x, 0, q.z); n.g.rotation.y = Math.PI / 2; }); lamp.visible = false;
          LINES.Marta = ['Respirar sin techo de cemento… no sabía cuánto lo extrañaba.', 'Cuando las luces se pongan fuertes, no me quedo cerca de las ventanas.'];
          LINES['Don Gilberto'] = ['Arriba hace menos frío. Pero igual no me fío de la luz.'];
          B.up = true; fade(0, 0.7); await sleep(0.9); setBusy(false); MS.chime(); MS.refresh();
          sayAs('MARTA', 'Gracias, Fede. Ahora al menos sabemos que alguien más lo sabe.', 3600); return true;
        }
        return prevSgt ? prevSgt() : false;
      };
      // ---- v196 · Sombras en la galería: la luz del mall las trae hacia los sobrevivientes. Hay que alumbrarlas con la linterna ([E]) 3 veces cerca del grupo.
      //      Sin muertes ni castigo: las Sombras se acercan hasta ~3 m del grupo y esperan; cada [E] las empuja hacia atrás; a la 3ª se disuelven. ----
      const SH = []; const gc = () => ({ x: marta.g.position.x, z: marta.g.position.z });
      const startEvent = () => {
        if (B.ev || !B.up) return; B.ev = 1; B.evN = 0; const g = gc();
        [[18, -4], [20, 5]].forEach(([dx, dz]) => { const sh = Characters.makeShadow(scene, npcs, g.x + dx, g.z + dz); sh.g.position.y = 0; sh.frozen = false; sh.turn = true; sh.speed = 1.1; sh.dis = 0; SH.push(sh); });
        alum.off = false; MS.refresh();
        sayAs('LUCÍA', '¡Ahí vienen! ¡Vienen por la luz!', 2600); setTimeout(() => sayAs('MARTA', 'Fede, la linterna. ¡Mirálas de frente!', 3000), 2800);
      };
      const alum = useable({ pos: () => { const g = gc(); return { x: g.x, z: g.z, y: 0 }; }, r: 7, bias: 1.5, off: true, text: '[E] Alumbrar a las Sombras con la linterna', async fn() {
        if (B.ev !== 1) return; B.evN++; tone(900, 0.2, 0.06, 'sawtooth'); const g = gc();
        SH.forEach((sh) => { const dx = sh.g.position.x - g.x, dz = sh.g.position.z - g.z, d = Math.hypot(dx, dz) || 1, push = 5; sh.g.position.x += dx / d * push; sh.g.position.z += dz / d * push; sh.stun = 2; });
        if (B.evN < 3) { sayAs(['MARTA', 'TOMÁS'][B.evN % 2], B.evN === 1 ? '¡Retroceden! ¡Otra vez!' : '¡Una más! ¡Que no se acerquen!', 2400); MS.refresh(); return; }
        B.ev = 2; alum.off = true; SH.forEach((sh) => { sh.dis = 1.6; sh.speed = 0; sh.script = null; });
        sayAs('FEDE', 'Se deshacen con la luz de frente. Hay que seguir así.', 3000); setTimeout(() => { sayAs('DON GILBERTO', 'Veinte años de vigilante y nunca vi algo así. Gracias, muchacho.', 3600); B.saved = true; MS.chime(); MS.refresh(); LINES['Don Gilberto'] = ['Quedate cerca de la luz. Pero de frente, no de espaldas.']; LINES.Marta = ['Si te llega la voz de nuevo por la radio, avisanos.']; }, 3200);
      } });
      // ---- v198 · en el apagón se juntan bajo la luz roja; al volver la luz regresan a la galería ----
      let lastA = 0;
      const aTick = () => {
        const a = window.__APAGON ? window.__APAGON.st() : 0;
        if (B.up) {
          if (lastA < 2 && a >= 2 && a < 99) {
            if (B.ev === 1) { SH.forEach((sh) => { sh.dis = 1.2; sh.speed = 0; sh.script = null; }); alum.off = true; B.ev = 2; B.saved = true; }
            placeCrew(RED); B.gathered = true; LINES.Marta = ['Quedate cerca de la luz roja, Fede. Y con la linterna de frente se alejan.', 'Nosotros nos quedamos aquí, juntos.']; LINES['Don Gilberto'] = ['Sin luz arriba y sin luz abajo… yo ya viví esto.']; LINES.Lucía = ['¡No te vayas lejos de la luz roja!']; LINES.Tomás = ['Cuídate afuera. Nosotros aguantamos.'];
            setTimeout(() => sayAs('MARTA', 'Aquí abajo ya aprendimos algo: la luz roja las frena. ¡Quédense en ella!', 3600), 1800);
          }
          if (lastA < 99 && a >= 99 && B.gathered && !B.returned) {
            placeCrew(HOME); B.returned = true; LINES.Marta = ['Volvió la luz. Pero ya sé lo que cuesta.', 'Si la radio vuelve a hablar, te aviso.']; LINES['Don Gilberto'] = ['Menos mal que alguien arregló lo del generador.'];
          }
        }
        lastA = a;
      };
      const evTick = (dt) => {
        aTick();
        if (B.ev === 0 && B.up) { const p = player.pos, g = gc(); B.wait += dt; if (B.wait > 25 && Math.hypot(p.x - g.x, p.z - g.z) < 40 && !window.__CUTSCENE && !(window.__APAGON && window.__APAGON.st() >= 1 && window.__APAGON.st() < 99)) startEvent(); }
        if (B.ev === 1) { const g = gc(); SH.forEach((sh) => { const d = Math.hypot(sh.g.position.x - g.x, sh.g.position.z - g.z); if (sh.stun > 0) { sh.stun -= dt; sh.script = null; } else if (d > 3.2) { sh.goTo(g.x, g.z, 1.1); } else sh.script = null; }); }
        for (let i = SH.length - 1; i >= 0; i--) { const sh = SH[i]; if (sh.dis > 0) { sh.dis -= dt; sh.g.scale.setScalar(Math.max(0.01, sh.dis / 1.6) * 1.2); if (sh.dis <= 0) { sh.g.visible = false; const q = npcs.indexOf(sh); if (q >= 0) npcs.splice(q, 1); if (sh.g.parent) sh.g.parent.remove(sh.g); SH.splice(i, 1); } } }
      };
      const lines = {
        'Marta': ['Hay agua en el tanque del fondo. Con eso aguantamos.', 'Tené cuidado arriba. Cuando las luces se pongan fuertes, ellas se acercan.', 'Mi marido arreglaba radios. Yo solo giraba la perilla.'],
        'Tomás': ['Me torcí el tobillo en la escalera. No me quejo.', 'Dos días sin ver a ningún soldado.'],
        'Lucía': ['¿Vas a volver? ¿Nos vas a sacar de acá?', 'No me gusta la oscuridad, pero la luz tampoco.'],
        'Don Gilberto': ['Yo fui vigilante veinte años. Este sótano nunca me gustó.', 'Escuchá: cuando los carros no arrancan, es porque están cerca.'],
      };
      const LINES = lines;
      crew.forEach((n) => { let i = 0; useable({ pos: () => ({ x: n.g.position.x, z: n.g.position.z, y: n.g.position.y }), r: 2.6, face: 0.5, bias: 0.6, text: '[E] Hablar con ' + n.name, fn() { if (!B.open) return; const p = player.pos; n.g.rotation.y = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z); sayAs(n.name.toUpperCase(), LINES[n.name][i++ % LINES[n.name].length], 3400); } }); });
      // ---- apertura: al terminar «La otra voz» ----
      const unlock = () => { B.st = 1; door.off = false; MS.refresh(); setTimeout(() => { sayAs('FEDE', 'La radio dijo «no abran la puerta del sótano». Bajo a mirar, sin abrir nada todavía.', 4200); if (typeof notify === 'function') notify('Misión opcional: LOS DEL SÓTANO (escalera oeste de la Galería Suroeste)'); }, 3800); };
      // ---- objetivo y guía (los lee createMissions en refresh() y guideTargets()) ----
      hooks.lines = () => {
        if (B.st === 1) return ['▸ (Opcional) Sótano: la radio avisó del sótano. Bajá por la escalera OESTE de la Galería Suroeste y buscá los golpes en la esquina suroeste.'];
        if (B.st === 2) return [inv.sotkey ? '▸ (Opcional) Sótano: abrí la barricada de la esquina suroeste.' : '▸ (Opcional) Sótano: buscá la llave del candado cerca del vigilante.'];
        if (B.ev === 1) return ['▸ ¡Sombras en la galería! Alumbrá con la linterna ([E]) cerca de los sobrevivientes (' + B.evN + '/3).'];
        if (B.st === 3 && !B.up) return ['▸ (Opcional) Sótano: enfrentá al sargento por haberlos encerrado.'];
        return [];
      };
      hooks.guideExtra = () => {
        if (B.st === 1) return [{ label: 'sótano · barricada (esquina suroeste) · bajá por la escalera oeste', prio: 2, p: { x: MX - 199.5, z: MZ - 47.0, y: YB } }];
        if (B.st === 2) return [inv.sotkey ? { label: 'barricada · abrí con la llave', prio: 2, p: { x: MX - 199.5, z: MZ - 47.0, y: YB } } : (key.got ? null : { label: 'llave del candado · cerca del vigilante (sótano)', prio: 2, p: { x: key.g.position.x, z: key.g.position.z, y: YB } })];
        if (B.ev === 1) { const g = gc(); return [{ label: 'sobrevivientes · alumbrá a las Sombras (' + B.evN + '/3)', prio: 0, p: { x: g.x, z: g.z, y: 0 } }]; }
        if (B.st === 3 && !B.up && sgt) return [{ label: 'sargento · pedile cuentas por los del sótano', prio: 2, p: { x: sgt.g.position.x, z: sgt.g.position.z, y: sgt.g.position.y || 0 } }];
        return [];
      };
      async function finale(laura) {
        if (!B.up || B.finale || !laura) return false; B.finale = true;
        fade(1, 0.5); await sleep(0.8); const lp = laura.g.position; marta.g.position.set(lp.x + 2.0, lp.y, lp.z + 0.6); marta.g.rotation.y = -Math.PI / 2; fade(0, 0.6); await sleep(0.9);
        sayAs('MARTA', 'Fede… vine a darte las gracias. Y a decirte algo: anoche la radio volvió a hablar.', 4000); await sleep(4.4);
        sayAs('FEDE', '¿Quién era?', 1800); await sleep(2.2);
        sayAs('MARTA', 'No lo sé. Pero no éramos los únicos escondidos en este mall.', 3600); await sleep(4.0); return true;
      }
      return { finale, phase: () => ({ gathered: B.gathered, returned: B.returned, finale: B.finale }), force: () => startEvent(), saved: () => B.saved, tick(dt) { evTick(dt || 0); if (B.st === 0 && MS.state.radio === 99) unlock(); }, done: () => B.done, up: () => B.up, ran: () => B.ran, state: () => B.st, crew };
    }
