// ═══ CAP 1 · TRAMA · alerta_panico_y_sombras · 04/04 ═══ contiene: streetProps, calmStreet, spawnStreetPeople (la calle de afuera: callejón + avenida) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v109 · REPARTO NUEVO: menos muertos (5 cuerpos), más gente viva en grupos (ayudando, abrazados, discutiendo, mirando el fuego, llamando),
    //         los sentados/arrodillados/tirados se pegan al piso con ground() (antes flotaban) y toda la gente de la calle se dibuja desde el callejón (n.cullR, ver motor/main/03_loop.js).
    //  v107 · LA CALLE DE AFUERA (callejón de atrás + avenida hasta la farmacia)
    //  Antes la calle estaba vacía (spawnStreetPeople existía pero nadie la llamaba). Ahora se pobló así:
    //   · GENTE CORRIENDO: cruzan la avenida de lado a lado, bajan por ella hacia las calles laterales y una familia (2 adultos + niño) huye junta.
    //   · HERIDOS: tirados con el brazo en alto pidiendo ayuda, sentados contra un auto o el muro, y uno que se arrastra dejando un rastro de sangre.
    //   · MUERTOS: tirados boca arriba / boca abajo con su charco de sangre, y otros cubiertos con una sábana; alguien se arrodilla junto a uno.
    //   · OBJETOS TIRADOS: bolsas, compras, zapatos, celulares, mochilas, papeles.
    //  Se llama desde finishEscape() (al salir de la bodega, así ya está cuando Fede cruza el callejón) y desde STORY_RESUME.
    //  calmStreet() (al entrar a la farmacia) retira a los que corren/caminan para que no choquen con el bus; heridos y muertos se quedan.
    //  Zonas libres a propósito: carril del bus (x -13..-5, z 48..75), ruta de la persecución (z 45.5..51, x > 0) y los autos abandonados.
    // ============================================================
    const streetProps = [];
    function calmStreet() {
      streetPeople.filter(n => n.mover).forEach(n => { n._gone = true; vanish(n); });
      streetPeople = streetPeople.filter(n => !n.mover);
    }
    function spawnStreetPeople(onlyStill) {
      if (streetPeople.length) return;
      const S = G.scene;
      const SKIN = [0xf0b090, 0xc98a62, 0xe0a074, 0xb9805a, 0x9a6a48], SHIRT = [0xc45a3a, 0x3a6aa8, 0x7a8a3a, 0xb89a3a, 0x8a4a8a, 0x4a8a7a, 0x555a66, 0xa8554a];
      const PANTS = [0x2b3a67, 0x2f3440, 0x4a4033, 0x3a3a48, 0x55504a], HAIR = [0x2a1c12, 0x4a3a2a, 0x1a1410, 0x6b4a2b, 0x8a8a8a];
      const pick = (a, i) => a[((i % a.length) + a.length) % a.length];
      let ambK = 0;
      // ---- frases al hablarles ([E]) ----
      const ASK = {
        run: ['¡No sé! ¡Solo corré!', '¡Algo explotó! ¡No me preguntes!', '¡Salí de acá! ¡Vienen por todos lados!', '¡No te quedes parado! ¡CORRÉ!'],
        lost: ['No sé… había humo y de pronto todos gritaban.', 'Nadie sabe nada. Dicen que la radio no responde.', '¿Tenés señal? Yo no puedo llamar a nadie.'],
        hurt: ['Me caí… no vi qué pasó… ayuda…', 'Me duele la pierna… no sé qué fue.', 'No… no recuerdo. Estaba comprando pan…', 'No siento la pierna… por favor, no me dejes acá.', 'Se llevaron a mi hija… ¿la viste? Tenía una campera roja…'],
        stare: ['Estalló todo de golpe. Nadie sabe qué fue.', 'Yo solo miro… no entiendo nada.'],
        mourn: ['No… no se mueve… despertate, por favor…', 'Déjenme. No me voy a ir sin él.', 'Estábamos cruzando… y de golpe… ay, Dios…'],
        family: ['¡Mi hijo! ¡Pegate a mí! ¡No lo sueltes!', '¡Al sur, dicen que al sur hay camiones!'],
        help: ['Quedate conmigo… ya viene alguien, ya viene…', 'No lo muevas, tiene la pierna mal. Quedate quieto.', 'Pedí ayuda a todos y nadie para… ¿vos sabés algo de primeros auxilios?'],
        sit: ['Dejame un rato… solo necesito sentarme.', 'No puedo… no puedo respirar bien.', 'Mi casa está del otro lado… no sé cómo volver.'],
        talk: ['Dicen que cortaron todos los accesos.', 'Escuché que los militares están en la plaza.', 'Yo no me muevo de acá hasta que alguien nos diga qué pasa.'],
        hug: ['Estamos bien… estamos bien… ya pasó.', 'Shhh… no mires. No mires.'],
        phone: ['¡No hay señal! ¡Nada! ¡Intento y intento!', '¡Atendé… atendé, por favor!']
      };
      const DEAD = ['No respira…', 'Está muerto… no hay nada que hacer.', 'Ya no… ya no se puede hacer nada.', 'Dios… ¿qué les pasó a todos?'];
      // ---- NPC ----
      const mk = (o) => {
        const n = new NPC(S, Object.assign({ speed: 1.0, name: 'Vecino' }, o));
        n.ambI = ambK++;   // decorativo: el juego lo oculta/actualiza menos cuando está lejos (rendimiento)
        n.cullR = 1;       // v109: gente de la calle = escenografía: se dibuja hasta donde llega la niebla (+ margen), no con el radio corto de los peatones comunes
        npcs.push(n); streetPeople.push(n); return n;
      };
      const person = (i, o) => Object.assign({ skin: pick(SKIN, i), shirt: pick(SHIRT, i * 2 + 1), hairColor: pick(HAIR, i + 2), hair: i % 3 === 0 ? pick(['long', 'bun', 'ponytail'], i) : pick(['short', 'flat', 'curly', 'bald'], i) }, i % 3 === 0 ? { skirt: pick(PANTS, i) } : { pants: pick(PANTS, i + 1) }, o || {});
      const animate = (n, fn) => { const bu = n.update.bind(n); n.update = function (dt, t, pl) { bu(dt, t, pl); fn(this, dt, t); }; };   // el update original sale solo si está congelado; esto sigue animando
      // ---- sangre (charcos planos, estilo caricatura) ----
      const gBlood = new THREE.CircleGeometry(1, 16); gBlood.rotateX(-Math.PI / 2);
      const mBlood = new THREE.MeshBasicMaterial({ color: 0x7a1417, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const mBlood2 = new THREE.MeshBasicMaterial({ color: 0x4d0b0e, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const blood = (x, z, r, sx, sz, rot) => {
        const a = new THREE.Mesh(gBlood, mBlood); a.position.set(x, 0.02, z); a.scale.set(r * (sx || 1), 1, r * (sz || 1)); a.rotation.y = rot || 0; S.add(a); streetProps.push(a);
        const b = new THREE.Mesh(gBlood, mBlood2); b.position.set(x, 0.024, z); b.scale.set(r * (sx || 1) * 0.55, 1, r * (sz || 1) * 0.55); b.rotation.y = rot || 0; S.add(b); streetProps.push(b);
      };
      // ---- objetos tirados ----
      const prop = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry || 0; S.add(m); streetProps.push(m); return m; };
      const bag = (x, z, col, ry) => {
        prop(Toon.box(0.36, 0.3, 0.2, col, 0.02), x, 0.15, z, ry);
        [[0.3, 0.1, 0.1], [-0.28, 0.12, 0.14], [0.1, 0.08, -0.3]].forEach((q, k) => prop(Toon.make(new THREE.SphereGeometry(0.075, 8, 6), k % 2 ? 0xc0392b : 0xe8b030, 0.015), x + q[0], q[1] - 0.02, z + q[2], 0));   // compras desparramadas
      };
      const shoe = (x, z, ry) => { const m = Toon.make(new THREE.SphereGeometry(0.1, 10, 8), 0x2a2a2a, 0.02); m.scale.set(1, 0.6, 1.55); prop(m, x, 0.06, z, ry); };
      const phone = (x, z, ry) => { prop(Toon.box(0.1, 0.02, 0.19, 0x15191f, 0.004), x, 0.012, z, ry); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.15), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); s.rotation.x = -Math.PI / 2; prop(s, x, 0.024, z, ry); };   // pantalla encendida
      const pack = (x, z, col, ry) => { prop(Toon.box(0.34, 0.14, 0.46, col, 0.02), x, 0.07, z, ry); };
      const papers = (x, z) => { const mp = new THREE.MeshBasicMaterial({ color: 0xe8e6da, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), mp); p.rotation.x = -Math.PI / 2; prop(p, x + (Math.random() - 0.5) * 1.6, 0.03 + k * 0.001, z + (Math.random() - 0.5) * 1.6, Math.random() * 6); } };
      // ---- cuerpos cubiertos con una sábana (sin NPC: casi no cuestan) ----
      const sheet = (x, z, ry, stained) => {
        const g = new THREE.Group(), col = 0xe6e2d4, put = (m, px, py, pz) => { m.position.set(px, py, pz); g.add(m); return m; };
        put(Toon.box(0.74, 0.36, 0.86, col, 0.03), 0, 0.18, 0);                                         // torso
        put(Toon.box(0.52, 0.22, 0.9, col, 0.03), 0, 0.11, -0.84);                                       // piernas
        put(Toon.make(new THREE.SphereGeometry(0.34, 12, 9), col, 0.03), 0, 0.2, 0.62).scale.set(1, 0.7, 1);   // cabeza
        [-0.14, 0.14].forEach(sx => { const f = Toon.make(new THREE.SphereGeometry(0.1, 10, 8), 0x2a2a2a, 0.02); f.scale.set(1, 0.6, 1.5); put(f, sx, 0.07, -1.42); });   // zapatos
        if (stained) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.34), new THREE.MeshBasicMaterial({ color: 0x8a1c1c, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; put(m, 0.08, 0.372, 0.05); }
        prop(g, x, 0, z, ry); blood(x + Math.sin(ry) * -0.2, z + Math.cos(ry) * -0.2, 0.75, 1.1, 0.9, ry);
      };
      // ---- v109 · pegar al piso: mide la pose ya armada (con el contorno) y sube/baja el grupo hasta que lo más bajo toque el suelo.
      //      Así nadie sentado, arrodillado o tirado queda flotando, sin depender de números a ojo que se rompen si cambia el modelo.
      const _bb = new THREE.Box3(), _tb = new THREE.Box3();
      const ground = (n, base) => {
        const g = n.g; g.position.y = 0; g.updateMatrixWorld(true); _bb.makeEmpty();
        g.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _bb.union(_tb); } });
        if (!isFinite(_bb.min.y)) return;
        g.position.y = (base || 0) - 0.03 - _bb.min.y; n._y0 = g.position.y;   // -0.03: el contorno negro mide ~2 cm más que el cuerpo
      };
      // ---- poses ----
      // acostado: arriba = boca arriba, si no boca abajo. «heading» gira el cuerpo sobre el piso.
      const lay = (n, x, z, heading, up) => {
        const g = n.g; g.rotation.set(up ? -Math.PI / 2 : Math.PI / 2, heading, 0, 'YXZ'); g.position.set(x, 0.36, z);
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true;
      };
      const headDir = (heading, up) => up ? [-Math.sin(heading), -Math.cos(heading)] : [Math.sin(heading), Math.cos(heading)];
      const dead = (i, x, z, heading, up) => {
        const n = mk(person(i, { name: 'Cuerpo', x, z, expr: 'neutral' })); n.dead = true; n.ask = DEAD;
        lay(n, x, z, heading, up); n.setExpression('neutral');
        const d = headDir(heading, up); blood(x + d[0] * -0.9, z + d[1] * -0.9, 0.85, 1.15, 0.8, heading);   // el charco queda bajo el torso
        n.legs.forEach((l, k) => { l.rotation.x = k ? 0.1 : -0.12; l.rotation.z = k ? 0.1 : -0.18; });
        n.arms.forEach((a, k) => { a.rotation.x = k ? -0.5 : 0.15; a.rotation.z = k ? 0.7 : -0.55; });
        ground(n);   // v109: apoyado en el piso (antes flotaba unos cm)
        return n;
      };
      // herido tirado: respira, mueve la cabeza y levanta un brazo pidiendo ayuda
      const hurtLying = (i, x, z, heading, up) => {
        const n = mk(person(i, { name: 'Herido', x, z, expr: 'worried' })); n.ask = ASK.hurt;
        lay(n, x, z, heading, up); n.setExpression('worried');
        const d = headDir(heading, up); blood(x + d[0] * -0.85, z + d[1] * -0.85, 0.7, 1.1, 0.8, heading);
        ground(n);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[0].rotation.x = -1.35 + Math.sin(t * 2.1 + k) * 0.32; m.arms[0].rotation.z = -0.35;
          m.arms[1].rotation.x = -0.55; m.arms[1].rotation.z = 0.5;
          m.legs[0].rotation.x = Math.sin(t * 1.3 + k) * 0.16; m.legs[1].rotation.x = Math.sin(t * 1.1 + k + 1) * 0.1;
          m.head.rotation.z = Math.sin(t * 1.5 + k) * 0.18; m.head.rotation.x = Math.sin(t * 0.9 + k) * 0.08;
          m.g.position.y = m._y0 + Math.sin(t * 2.6 + k) * 0.012;   // respira
        });
        return n;
      };
      // sentado en el piso sosteniéndose la pierna, mirando hacia «yaw»
      const hurtSitting = (i, x, z, yaw) => {
        const n = mk(person(i, { name: 'Herido', x, z, yaw, expr: 'worried' })); n.ask = ASK.hurt;
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.g.rotation.set(-0.12, yaw, 0, 'YXZ');
        n.legs.forEach((l, k) => { l.rotation.x = -1.45; l.rotation.z = k ? 0.18 : -0.18; });
        blood(x + Math.sin(yaw) * 0.55, z + Math.cos(yaw) * 0.55, 0.62, 1.1, 0.8, yaw);
        ground(n);   // v109: sentado DE VERDAD en el piso (antes la cadera quedaba ~20 cm en el aire)
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[1].rotation.x = -1.0; m.arms[1].rotation.z = 0.25;                                  // la mano en la herida
          m.arms[0].rotation.x = -1.5 + Math.sin(t * 2.0 + k) * 0.3; m.arms[0].rotation.z = -0.4;      // el otro brazo pide ayuda
          m.head.rotation.x = 0.25 + Math.sin(t * 1.2 + k) * 0.07; m.g.position.y = m._y0 + Math.sin(t * 2.4 + k) * 0.01;
        });
        return n;
      };
      // se arrastra boca abajo hacia donde mira, dejando un rastro de sangre (4 m en total)
      const crawler = (i, x, z, heading) => {
        const n = mk(person(i, { name: 'Herido', x, z, expr: 'scared' })); n.ask = ASK.hurt;
        lay(n, x, z, heading, false); n.setExpression('scared'); n._crawled = 0; n._smear = 0; ground(n);
        const d = headDir(heading, false); blood(x - d[0] * 0.9, z - d[1] * 0.9, 0.6, 1.0, 0.8, heading);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[0].rotation.x = -2.5 + Math.sin(t * 2.4) * 0.55; m.arms[1].rotation.x = -2.5 - Math.sin(t * 2.4) * 0.55; m.arms[0].rotation.z = -0.3; m.arms[1].rotation.z = 0.3;
          m.legs[0].rotation.x = Math.sin(t * 2.4) * 0.12; m.legs[1].rotation.x = -Math.sin(t * 2.4) * 0.12;
          m.head.rotation.x = -0.35 + Math.sin(t * 1.6 + k) * 0.06;
          if (m._crawled < 4.2) {
            const st = 0.2 * Math.min(dt, 0.12); m.g.position.x += d[0] * st; m.g.position.z += d[1] * st; m._crawled += st; m._smear += st;
            if (m._smear > 0.9) { m._smear = 0; blood(m.g.position.x - d[0] * 1.5, m.g.position.z - d[1] * 1.5, 0.34, 1.5, 0.7, heading); }
          }
        });
        return n;
      };
      // arrodillado (sentado sobre los talones): piernas hacia atrás, torso apenas inclinado, pegado al piso con ground()
      const kneel = (n, yaw, lean) => {
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.g.rotation.set(lean === undefined ? 0.1 : lean, yaw, 0, 'YXZ');
        n.legs.forEach((l, k) => { l.rotation.x = 1.3; l.rotation.z = k ? 0.1 : -0.1; });
        ground(n);
      };
      // arrodillado junto a un cuerpo, llorando
      const mourner = (i, x, z, faceX, faceZ) => {
        const yaw = Math.atan2(faceX - x, faceZ - z);
        const n = mk(person(i, { name: 'Vecino', x, z, yaw, expr: 'scared' })); n.ask = ASK.mourn; n.setExpression('scared');
        kneel(n, yaw, 0.18);
        n.arms.forEach((a, k) => { a.rotation.x = -1.15; a.rotation.z = k ? 0.2 : -0.2; });
        n.head.rotation.x = 0.4;
        return n;
      };
      // v109 · arrodillado ayudando a un herido: una mano en su hombro, la otra extendida; mira hacia él
      const helper = (i, x, z, faceX, faceZ) => {
        const yaw = Math.atan2(faceX - x, faceZ - z);
        const n = mk(person(i, { name: 'Vecino', x, z, yaw, expr: 'worried' })); n.ask = ASK.help; n.setExpression('worried');
        kneel(n, yaw, 0.2);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[0].rotation.x = -1.25 + Math.sin(t * 1.6 + k) * 0.06; m.arms[0].rotation.z = -0.15;
          m.arms[1].rotation.x = -0.9; m.arms[1].rotation.z = 0.3;
          m.head.rotation.x = 0.28 + Math.sin(t * 1.1 + k) * 0.05;
        });
        return n;
      };
      // v109 · sentado en el piso o en el cordón con la cabeza entre las manos (sin herida, solo en shock)
      const sitter = (i, x, z, yaw) => {
        const n = mk(person(i, { name: 'Vecino', x, z, yaw, expr: 'scared' })); n.ask = ASK.sit; n.setExpression('scared');
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.g.rotation.set(0.1, yaw, 0, 'YXZ');
        n.legs.forEach((l, k) => { l.rotation.x = -1.45; l.rotation.z = k ? 0.22 : -0.22; });
        ground(n);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms.forEach((a, j) => { a.rotation.x = -2.3; a.rotation.z = j ? 0.28 : -0.28; });
          m.head.rotation.x = 0.55 + Math.sin(t * 1.9 + k) * 0.04; m.g.position.y = m._y0 + Math.sin(t * 2.2 + k) * 0.008;   // sacude apenas los hombros: llora
        });
        return n;
      };
      // v109 · parado y quieto con una actitud (pose «what»): mirar el fuego, mano en la boca, manos en la cabeza, llamar por celular, señalar
      const standing = (i, x, z, faceX, faceZ, what, ask, o) => {
        const yaw = Math.atan2(faceX - x, faceZ - z);
        const n = mk(person(i, Object.assign({ name: 'Vecino', x, z, yaw, expr: what === 'phone' ? 'worried' : 'scared' }, o || {}))); n.ask = ask || ASK.stare;
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.setExpression(what === 'phone' ? 'worried' : 'scared');
        animate(n, (m, dt, t) => {
          const k = m.seed, sw = Math.sin(t * 1.3 + k) * 0.04;
          if (what === 'mouth') { m.arms[0].rotation.x = -2.25 + sw; m.arms[0].rotation.z = -0.35; m.arms[1].rotation.x = -2.25 - sw; m.arms[1].rotation.z = 0.35; }
          else if (what === 'head') { m.arms[0].rotation.x = -2.7 + sw; m.arms[0].rotation.z = -0.4; m.arms[1].rotation.x = -2.7 - sw; m.arms[1].rotation.z = 0.4; }
          else if (what === 'phone') { m.arms[1].rotation.x = -2.15 + sw; m.arms[1].rotation.z = 0.4; m.arms[0].rotation.x = -0.85; m.arms[0].rotation.z = -0.1; m.head.rotation.z = 0.12; }
          else if (what === 'point') { m.arms[0].rotation.x = -1.55 + sw; m.arms[0].rotation.z = -0.12; m.arms[1].rotation.x = 0.1; }
          else if (what === 'hug') { m.arms[0].rotation.x = -1.3; m.arms[0].rotation.z = -0.55; m.arms[1].rotation.x = -1.3; m.arms[1].rotation.z = 0.55; }
          else { m.arms[0].rotation.x = 0.05 + sw; m.arms[1].rotation.x = 0.05 - sw; }   // 'stare': brazos caídos
          m.head.rotation.x = (what === 'stare' ? -0.08 : 0.05) + Math.sin(t * 0.8 + k) * 0.03;
        });
        return n;
      };
      // ---- gente corriendo: ruta en bucle (se reinicia en un extremo lejano y tapado por la niebla) ----
      const runner = (i, route, speed, startIdx, delay, ask, o) => {
        const first = route[startIdx || 0];
        const n = mk(person(i, Object.assign({ x: first[0], z: first[1], expr: 'scared' }, o || {})));
        n.mover = true; n.ask = ask || ASK.run; n.setExpression('scared'); n.turn = false; n.nonBlocking = true;
        let k = (startIdx || 0) + 1;
        const next = () => {
          if (n._gone || !n.g.parent) return;
          if (k >= route.length) { k = 0; n.g.position.set(route[0][0], 0, route[0][1]); }
          const p = route[k++]; n.goTo(p[0], p[1], speed, () => setTimeout(next, 30));
        };
        setTimeout(next, delay || 0);
        return n;
      };

      // =====================================================================
      //  v109 · REPARTO DE LA GENTE. Antes: ~14 cuerpos (8 con NPC + 6 sábanas) casi todos sobre el carril central, por donde además corre la gente.
      //  Ahora: 5 cuerpos en total (1 en el callejón; 2 + 2 sábanas en la avenida) y mucha más gente VIVA en grupos chicos, repartida por tramos y lados:
      //   · carril central x≈-1.8..1.2 = ruta de los que corren (nadie tirado ahí) · lado izq. z 48..75 = carril del bus (libre)
      //   · tramo A (z 40..52) primer vistazo desde el callejón · B (52..76) lado derecho · C (76..100) ambos lados · D (100..122) fondo
      //   · los heridos tienen a alguien al lado (ayudando, llorando o mirando); a los muertos les queda un solo doliente
      // =====================================================================

      // ---------- 1) EL CALLEJÓN (x 2.4..7.6, z 22..40): volquetes en x≈3 y x≈7, centro libre ----------
      dead(11, 3.5, 29.6, 0.35, false);                    // contra la pared izquierda, boca abajo
      bag(4.0, 28.6, 0xc45a3a, 0.6); shoe(3.9, 31.2, 1.2); shoe(3.6, 31.9, 0.2);
      hurtSitting(12, 7.18, 31.9, -Math.PI / 2);           // sentado contra la pared derecha
      phone(6.3, 31.0, 0.7); pack(6.1, 36.4, 0x3a6aa8, 0.5);
      hurtLying(13, 6.7, 38.8, 3.4, true);                 // en la boca del callejón, pidiendo ayuda

      // ---------- 2) LA AVENIDA ----------
      // -- tramo A (z 40..52): lo primero que se ve al salir del callejón --
      shoe(8.4, 42.2, 0.9); bag(8.9, 40.8, 0x7a8a3a, 0.3);   // (sin cuerpo aquí: en la boca del callejón ya está el herido de arriba y se amontonaba)
      crawler(19, -3.0, 49.6, 0);                           // se arrastra hacia el norte (la farmacia), lejos del carril del bus
      pack(9.3, 44.4, 0x55504a, 0.3); bag(2.8, 50.4, 0xb89a3a, 0.9); papers(0, 50);
      // -- tramo B (z 52..76), lado derecho --
      standing(40, 8.6, 52.6, 10.2, 56.0, 'stare', ASK.stare);       // dos vecinos mirando el fuego
      standing(41, 7.6, 54.0, 10.2, 56.0, 'mouth', ASK.stare);
      sheet(3.8, 54.4, 1.4, true);
      hurtSitting(21, 5.7, 58.0, -Math.PI / 2);             // apoyado en la furgoneta abandonada…
      helper(42, 5.5, 56.3, 5.7, 58.0);                     // …y alguien arrodillado a su lado
      dead(16, 4.6, 63.4, 1.1, true);                       // el único muerto del tramo, con su doliente y alguien que lo consuela
      mourner(18, 5.0, 62.4, 4.6, 63.4);
      standing(43, 6.3, 62.3, 5.0, 62.4, 'mouth', ASK.lost);
      hurtLying(20, 4.2, 70.2, 0.6, false); phone(6.0, 69.2, 2.1); shoe(4.9, 68.6, 0.4);
      sitter(44, 10.35, 68.2, -Math.PI / 2);                // sentado en el cordón, en shock
      bag(-2.2, 68.0, 0xc45a3a, 2.2); papers(-4, 74);
      // -- tramo C (z 76..100), los dos lados --
      standing(45, -6.3, 78.4, -5.7, 79.7, 'head', ASK.talk);        // tres personas discutiendo qué hacer
      standing(46, -4.9, 80.1, -5.7, 79.7, 'point', ASK.talk);
      standing(47, -6.6, 80.6, -5.7, 79.7, 'stare', ASK.talk);
      standing(48, 5.0, 80.6, 5.55, 80.95, 'hug', ASK.hug);          // una pareja abrazada
      standing(49, 5.55, 80.95, 5.0, 80.6, 'hug', ASK.hug, { shirt: 0x8a4a8a });
      hurtLying(22, -4.4, 83.6, 2.6, true); shoe(7.4, 83.5, 0.8); papers(2, 79);
      hurtSitting(23, 10.35, 78.0, -Math.PI / 2);           // recostado en el poste de luz
      phone(-2.0, 89.4, 1.2);
      dead(17, -3.6, 92.0, 0.5, false); pack(-2.4, 93.6, 0xa8554a, 1.1);
      sheet(6.2, 96.0, 2.6, true); papers(0.5, 97);
      // -- tramo D (z 100..122): fondo --
      standing(50, 6.4, 100.8, 10.2, 99.0, 'stare', ASK.stare);      // mirando el otro fuego
      standing(51, 7.5, 102.0, 10.2, 99.0, 'mouth', ASK.stare);
      standing(52, -4.6, 100.6, -7.0, 104.0, 'phone', ASK.phone);    // intentando llamar
      sitter(53, 4.2, 111.5, Math.PI);

      // ---------- v117 · MÁS GENTE AFUERA (callejón de atrás y avenida): grupos chicos, pegados a las paredes y a las veredas, sin tapar el centro ----------
      // -- el callejón (x 2.4..7.6): volquetes en x≈3 y x≈7, centro libre --
      standing(54, 3.8, 24.6, 4.35, 25.1, 'hug', ASK.hug);                  // una pareja abrazada junto a la primera pared
      standing(55, 4.35, 25.1, 3.8, 24.6, 'hug', ASK.hug, { shirt: 0x4a8a7a });
      mourner(56, 4.3, 30.7, 3.5, 29.6);                                     // arrodillada junto al cuerpo de la pared izquierda
      helper(57, 6.45, 32.7, 7.18, 31.9);                                    // ayudando al herido sentado contra la pared derecha
      standing(58, 6.9, 26.4, 5.2, 39.0, 'head', ASK.lost);                  // mirando hacia la avenida, con las manos en la cabeza
      sitter(59, 3.45, 35.2, 0);                                             // sentado contra la pared, en shock
      standing(60, 3.7, 37.6, 5.0, 42.0, 'point', ASK.talk);                 // dos vecinos en la boca del callejón, mirando el humo
      standing(61, 6.9, 36.6, 5.0, 42.0, 'stare', ASK.stare);
      // -- avenida: lado izquierdo (casi vacío antes) --
      standing(62, -8.2, 55.6, -9.7, 58.2, 'stare', ASK.stare);              // dos mirando el fuego
      standing(63, -9.4, 56.8, -9.7, 58.2, 'mouth', ASK.stare);
      sitter(64, -10.35, 66.6, Math.PI / 2);                                 // sentado en el cordón
      standing(65, -7.4, 71.0, -7.95, 71.4, 'hug', ASK.hug, { shirt: 0xa8554a });   // otra pareja abrazada
      standing(66, -7.95, 71.4, -7.4, 71.0, 'hug', ASK.hug);
      sheet(-8.6, 87.2, 0.9, true); mourner(67, -7.6, 86.2, -8.6, 87.2);     // un cuerpo cubierto y quien lo vela
      hurtLying(68, -9.2, 96.6, 1.0, false); helper(69, -8.2, 95.3, -9.2, 96.6);   // herido con alguien a su lado
      standing(70, -8.4, 108.0, -10.2, 112.0, 'phone', ASK.phone);           // intentando llamar
      standing(71, -9.6, 109.2, -10.2, 112.0, 'point', ASK.talk);
      // -- avenida: fondo, antes de la farmacia (z 118..132; el bus pasa por x≈-3 y la persecución dobla en z≥134) --
      standing(72, 9.4, 124.0, 10.6, 128.0, 'stare', ASK.stare);
      standing(73, 8.6, 125.4, 10.6, 128.0, 'mouth', ASK.stare);
      standing(74, -9.0, 122.0, -10.4, 126.0, 'head', ASK.lost);
      sitter(75, 10.3, 131.4, -Math.PI / 2);

      if (!onlyStill) {
        // -- gente corriendo --
        // cruzan la avenida de lado a lado por la calle transversal sur (z≈44), delante de la boca del callejón
        runner(1, [[70, 44.4], [-70, 44.4]], 6.6, 0, 1800);
        runner(2, [[-70, 43.6], [70, 43.6]], 6.0, 0, 5200);
        runner(3, [[70, 45.0], [-70, 45.0]], 7.0, 0, 9500, null, { scale: 0.96 });
        // bajan por el carril central (x≈-1.8..1.2: sin cuerpos ni gente quieta) y doblan hacia las calles laterales
        runner(4, [[-1.8, 112], [-1.4, 70], [-1.0, 47.2], [-70, 46.4]], 6.3, 1, 0);
        runner(5, [[1.2, 114], [1.0, 80], [0.8, 56], [4.0, 47.6], [60, 47.0]], 5.9, 1, 3200);
        runner(6, [[0.2, 116], [-0.6, 90], [-1.2, 70], [-1.6, 50], [-60, 45.8]], 6.8, 1, 7000);
        // v117 · salen corriendo del callejón hacia la avenida y doblan por la calle transversal (el callejón vuelve a quedar con gente quieta)
        runner(10, [[5.3, 23.5], [5.0, 40.0], [1.0, 46.4], [-70, 45.6]], 6.0, 0, 3600);
        runner(11, [[4.4, 24.5], [5.4, 40.0], [3.0, 46.9], [70, 46.2]], 6.4, 0, 8200, null, { scale: 0.97 });
        runner(12, [[-2.0, 120], [-1.4, 76], [-0.6, 50], [-60, 44.8]], 6.6, 1, 5200);
        runner(13, [[1.6, 118], [1.0, 84], [0.4, 58], [58, 46.0]], 6.2, 1, 10400);
        // una familia que huye junta: 2 adultos y un niño de la mano
        const FR = (dx) => [[0.3 + dx, 111], [0.2 + dx, 85], [-0.2 + dx, 62], [0.2 + dx, 49], [60, 46.6 + dx * 0.5]];
        runner(7, FR(-0.7), 4.9, 1, 600, ASK.family, { shirt: 0x3a6aa8 });
        runner(8, FR(0.0), 4.9, 1, 600, ASK.family, { scale: 0.62, shirt: 0xe8b030, hair: 'short' });
        runner(9, FR(0.7), 4.9, 1, 600, ASK.family, { shirt: 0xc45a3a });
        // desorientados: uno por tramo (cada uno anda solo dentro del suyo, así no se juntan), caminan despacio, se detienen y miran alrededor
        [[0.4, 51.0, 49, 57], [-0.8, 86.0, 77, 92], [1.0, 106.0, 98, 112]].forEach((r, i) => {
          const n = mk(person(i + 30, { x: r[0], z: r[1], expr: 'worried' })); n.mover = true; n.nonBlocking = true; n.ask = ASK.lost; n.setExpression('worried');
          const wander = () => { if (n._gone || !n.g.parent) return; n.goTo(-1.6 + Math.random() * 3.2, r[2] + Math.random() * (r[3] - r[2]), 0.9, () => setTimeout(wander, 1200 + Math.random() * 2800)); };
          setTimeout(wander, Math.random() * 1500);
        });
      }
    }

    // ============================================================
    //  v157 · LOS DEL CALLEJÓN VEN LA PUERTA ABIERTA Y HUYEN
    //  La gente de la calle ya existe desde que se abre la puerta del callejón (revealExit llama a spawnStreetPeople), así que desde la bodega
    //  se ve el callejón poblado. Al abrirse la puerta, y otra vez cuando entran las sombras (shadowsBurst), algunos vecinos del callejón
    //  ven lo que pasa adentro, gritan y salen corriendo hacia la avenida y las calles laterales: el callejón se vacía de gente que corre
    //  (quedan los heridos, los muertos y quienes los cuidan). Cada ola se dispara una sola vez.
    // ============================================================
    const _alleyWave = {};
    function alleyPanic(wave) {
        if (_alleyWave[wave] || !streetPeople.length) return; _alleyWave[wave] = true;
        const FLEE = ['¡CORRAN! ¡Se los están llevando!', '¡Las sombras! ¡Están adentro!', '¡No mires! ¡CORRÉ!', '¡AAAH! ¡Salgan de ahí!'];
        // [x, z] de cada vecino del callejón (tal como los pone spawnStreetPeople) y su ruta de escape: al centro del callejón, boca, avenida y calle transversal
        const SPEC = {
            1: [[3.8, 24.6, 5.0, [[5.2, 24.8], [5.1, 40.0], [1.0, 46.4], [-70, 45.6]], 6.6], [4.35, 25.1, 5.0, [[5.6, 25.4], [5.2, 40.0], [3.0, 46.9], [70, 46.2]], 6.8], [6.9, 26.4, 5.0, [[5.6, 27.0], [5.1, 40.0], [0.4, 47.4], [-70, 44.9]], 6.2]],
            2: [[3.45, 35.2, 5.0, [[5.0, 36.0], [5.2, 40.5], [-1.0, 47.0], [-70, 46.0]], 6.0], [3.7, 37.6, 5.0, [[5.0, 38.4], [2.0, 46.5], [-70, 45.2]], 6.5], [6.9, 36.6, 5.0, [[5.6, 38.0], [4.0, 47.2], [70, 46.6]], 6.4]]
        }[wave] || [];
        const quien = [];
        SPEC.forEach((sp, j) => {
            const n = streetPeople.find(q => !q.mover && !q.dead && Math.abs(q.g.position.x - sp[0]) < 0.12 && Math.abs(q.g.position.z - sp[1]) < 0.12);
            if (!n || !n.g.parent) return;
            quien.push(n);
            setTimeout(() => {
                if (n._gone || !n.g.parent) return;
                delete n.update;                                        // quita el animate() de la pose quieta (parado, sentado, abrazado…)
                n.frozen = false; n.script = null; n.path = null; n.turn = false; n.nonBlocking = true; n.mover = true; n.armPose = null; n._pose = null;
                n.g.rotation.x = 0; n.g.rotation.z = 0; n.g.position.y = 0;
                n.legs.forEach(l => { l.rotation.x = 0; l.rotation.z = 0; }); n.arms.forEach(a => { a.rotation.x = 0; a.rotation.z = 0; }); if (n.head) { n.head.rotation.x = 0; n.head.rotation.y = 0; }
                n.ask = FLEE; n.setExpression('scared'); n.speed = sp[4];
                const pts = sp[3]; let k = 0;
                const next = () => {
                    if (n._gone || !n.g.parent) return;
                    if (k >= pts.length) { n._gone = true; vanish(n); streetPeople = streetPeople.filter(m => m !== n); return; }   // sale por la calle transversal, ya lejos y tapado por la niebla
                    const p = pts[k++]; n.goTo(p[0], p[1], sp[4], () => setTimeout(next, 10));
                };
                next();
            }, 120 + j * 380 + Math.random() * 250);                   // no arrancan todos juntos: primero el que más cerca ve la puerta
        });
        if (quien.length) { scream(); setTimeout(() => { if (quien[0].g.parent) tone(300, .25, .1, 'sawtooth'); }, 500); say('VECINA', FLEE[wave === 1 ? 1 : 0], 2200, '#ffb4a8'); }
    }
