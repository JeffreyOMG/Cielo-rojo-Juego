// ═══ CAP 1 · TRAMA · clientes_y_cajeros · 01/01 ═══ contiene: LINE2, INSIDE, ensureBag, prepareCustomer, c, n, sp, goP ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  (v47) Clientes ya dentro del súper + cajeros que atienden de verdad + gente que entra y sale
    // ============================================================
    const LINE2 = { x: -0.8, z: -2.6 };                        // segundo en la fila de la caja 3
    const INSIDE = [[-3.5, -6.5], [3.5, -5.5], [-1.5, -4.6]];  // dónde esperan/aparecen los clientes (adentro)
    function ensureBag(n, c, idx) { if (!n._bag) n._bag = makeBag(n, c, idx); return n._bag; }
    function prepareCustomer(i) {
      const c = SERVE_LIST[i]; if (!c) return null;
      let n = npcByName(c.name);
      if (!n) {
        const sp = INSIDE[i % INSIDE.length];
        n = new NPC(G.scene, Object.assign({ name: c.name, x: sp[0], z: sp[1], yaw: 0, turn: true }, c.look)); npcs.push(n);
      }
      ensureBag(n, c, i);
      if (!n._prep) { n._prep = true; const sp = i === 0 ? QUEUE : LINE2; walkTo(n, sp.x, sp.z, 1.5, () => { n.g.rotation.y = 0; }); }
      return n;
    }
    const goP = (n, x, z, speed) => new Promise((res) => {
      let d = false; const go = () => { if (!d) { d = true; res(); } };
      walkTo(n, x, z, speed || 1.4, go);
      setTimeout(() => { if (!d) { n.script = null; n.g.position.set(x, n.g.position.y, z); go(); } }, 16000);
    });
    const AMB = { n: 0, shoppers: 0 };
    const AMB_LOOKS = [
      { skin: 0xd9a07a, shirt: 0xe05a5a, pants: 0x2a2f3a, hair: 'short', hairColor: 0x2a1c12, sub: '#ffd0d0' },
      { skin: 0xf0b090, shirt: 0x39c5bb, skirt: 0x3a3a48, hair: 'long', hairColor: 0x7a4a22, sub: '#c9f7d6' },
      { skin: 0xb9805a, shirt: 0xf2c230, pants: 0x1f2a44, hair: 'curly', hairColor: 0x2a1a0e, sub: '#fff1a8' },
      { skin: 0xe0a074, shirt: 0x6b4fc7, pants: 0x2a2a35, hair: 'flat', hairColor: 0x151515, sub: '#e6d3ff' },
      { skin: 0xc68a5c, shirt: 0x4a78c2, skirt: 0x2b3a67, hair: 'ponytail', hairColor: 0x3a2414, sub: '#cfe6ff' },
      { skin: 0xf0b090, shirt: 0x8a8f98, pants: 0x4a4a55, hair: 'bald', hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0xbdbdbd, sub: '#e0e0e0' }
    ];
    const AMB_LINES = ['Buen día.', 'Qué fila, ¿no?', 'Solo llevo esto.', '¿Aceptan tarjeta?', 'Qué calor hoy.'];
    function spawnAtDoor() {
      const look = AMB_LOOKS[AMB.n % AMB_LOOKS.length];
      const n = new NPC(G.scene, Object.assign({ name: 'Cliente ' + (++AMB.n), x: 0.2 + Math.random() * 0.8, z: -10.3, yaw: 0, turn: true, lines: AMB_LINES }, look));
      npcs.push(n); return n;
    }
    const DOOR_OUT = { x: 0.4, z: -11.6 };
    const leaveStore = (n) => { n.setExpression && n.setExpression('happy'); walkTo(n, DOOR_OUT.x, DOOR_OUT.z, 1.5, () => despawn(n)); };
    const laneSpot = (L, k) => ({ x: L.x - 0.8, z: -1.3 - k * 1.25 });
    // Cada cajero (Lucho en la caja 1, Marta en la caja 2): cliente al frente → escanea → se va; el siguiente avanza; entra uno nuevo.
    async function runLane(L) {
      if (L.running) return; L.running = true;
      while (!alarmStarted) {
        const cash = npcByName(L.cashier);
        if (!cash || cash.frozen) { await delay(1500); continue; }
        while (L.line.length < 3) {                         // entra gente nueva por la puerta y se suma a la fila
          const n = spawnAtDoor(); L.line.push(n);
          const sp = laneSpot(L, L.line.length - 1); walkTo(n, sp.x, sp.z, 1.5, () => { n.g.rotation.y = 0; });
          await delay(900);
        }
        const front = L.line[0], s0 = laneSpot(L, 0);
        await goP(front, s0.x, s0.z, 1.4);
        if (alarmStarted) break;
        front.g.rotation.y = 0;
        cash.scanning = true; await delay(3500 + Math.random() * 2800); cash.scanning = false;
        if (alarmStarted) break;
        L.line.shift(); leaveStore(front);
        L.line.forEach((n, k) => { const sp = laneSpot(L, k); walkTo(n, sp.x, sp.z, 1.3, () => { n.g.rotation.y = 0; }); });
        await delay(1500 + Math.random() * 2000);
      }
      const c = npcByName(L.cashier); if (c) c.scanning = false;
      L.running = false;
    }
    const LANE_L = { cashier: 'Lucho', x: -7.5, line: ['Julián', 'Tomás'].map(npcByName).filter(Boolean), running: false };
    const LANE_M = { cashier: 'Marta', x: 7.5, line: ['Brenda', 'Camila'].map(npcByName).filter(Boolean), running: false };
    // compradores sueltos: entran, recorren un par de lugares y se van
    const BROWSE = [[-3, -7], [3, -7], [-2.5, -4.5], [2.5, -4.5], [5, -6], [-5, -6]];
    async function runShoppers() {
      while (!alarmStarted) {
        await delay(16000 + Math.random() * 14000);
        if (alarmStarted) break;
        if (AMB.shoppers >= 2) continue;
        AMB.shoppers++;
        const n = spawnAtDoor();
        for (let k = 0; k < 2 && !alarmStarted; k++) {
          const p = BROWSE[Math.floor(Math.random() * BROWSE.length)];
          await goP(n, p[0], p[1], 1.2); await delay(2200 + Math.random() * 2500);
        }
        leaveStore(n); AMB.shoppers--;
      }
    }
    setTimeout(() => runLane(LANE_M), 3500);
    setTimeout(runShoppers, 6000);
    function luchoBackToWork() {                                // después de hablar con Fede, Lucho vuelve a su caja y atiende como Marta
      const lu = npcByName('Lucho'); if (!lu || alarmStarted) return;
      lu.turn = false;
      goP(lu, -7.5, 1.9, 1.8).then(() => { lu.g.rotation.y = Math.PI; if (!alarmStarted) runLane(LANE_L); });
    }

    function startServing() {
      if (phase !== 'register') return;
      phase = 'serve'; window.STORY_PROMPT = '';
      startCustomer(0);
    }

