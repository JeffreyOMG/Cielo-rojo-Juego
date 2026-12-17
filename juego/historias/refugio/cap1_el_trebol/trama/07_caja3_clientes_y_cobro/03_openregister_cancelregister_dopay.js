// ═══ CAP 1 · TRAMA · caja3_clientes_y_cobro · 03/03 ═══ contiene: openRegister, cancelRegister, doPay, finishCustomer, o, startCustomer, c, n ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function openRegister() {
      if (modal || SV.state !== 'charge') return;
      modal = 'register'; SV.state = 'pay'; window.PHONE_IS_OPEN = true; window.STORY_PROMPT = '';
      regCust.textContent = SV.order.name;
      regTotal.textContent = fmt(SV.total);
      regTxt.textContent = 'COBRAR'; regPay.disabled = false; regPay.classList.remove('done');
      Zoom.fov0 = G.camera.fov; Zoom.want = true;
      scanHud.classList.add('hidden');
      regEl.classList.remove('hidden'); document.exitPointerLock?.();
      objectiveSet(window.INPUT.device() === 'pad' ? 'CAJA · Apretá {interact} para COBRAR. Volver: {menuBack}.' : 'CAJA · Tocá COBRAR ({interact} o Enter). Volver: {menuBack}.');
      setTimeout(() => regPay.focus(), 0);
      screen3D();
    }
    function cancelRegister() {
      if (modal !== 'register' || SV.state !== 'pay') return;
      modal = null; SV.state = 'charge'; Zoom.want = false;
      regEl.classList.add('hidden'); window.PHONE_IS_OPEN = false;
      relock();
      objectiveSet('Todo escaneado. Pulsá {interact} en tu puesto (caja 3) para COBRAR ' + fmt(SV.total) + '.');
      scanHudRender(); screen3D();
    }
    function doPay() {
      if (modal !== 'register' || SV.state !== 'pay' || Zoom.k < 0.85) return;
      SV.state = 'done'; regPay.disabled = true; regPay.classList.add('done'); regTxt.textContent = '✓ COBRADO';
      tone(1050, .12, .08, 'sine'); setTimeout(() => tone(1320, .14, .07, 'sine'), 150);
      player.rumble && player.rumble(80, 0.3);
      screen3D();
      setTimeout(finishCustomer, 1200);
    }
    regPay.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); doPay(); });

    function finishCustomer() {
      if (SV.state !== 'done') return;
      regEl.classList.add('hidden'); modal = null; window.PHONE_IS_OPEN = false; Zoom.want = false;
      relock();
      const o = SV.order, n = SV.cust, bag = SV.bagged.slice(), total = SV.total, last = !!o.rosa;
      scanHudRender(); scanHud.classList.add('hidden');
      if (window.SFX) SFX.cash(); notify('COBRADO · ' + fmt(total), 2200);
      setTimeout(() => bag.forEach(removeFromWorld), 700);          // se lleva sus bolsas
      if (last) {                                                    // Doña Rosa: sigue la historia
        phase = 'paid'; ring.visible = false;
        objectiveSet('Doña Rosa se despide.');
        say('FEDE', 'Listo, señora. Acá tiene su factura. ¡Que tenga buen día!', 2600, '#ffffff');
        setTimeout(() => say('DOÑA ROSA', 'Gracias, querido. Hasta mañana.', 2400, '#e6d3ff'), 2700);
        SV.state = 'idle'; screen3D();
        setTimeout(() => triggerAlert(), 3600);
        return;
      }
      say(o.name.toUpperCase(), o.bye, 2400, (o.look && o.look.sub) || '#e6d3ff');
      objectiveSet('Bien hecho. Viene el próximo cliente…');
      SV.state = 'idle'; SV.lines = []; SV.total = 0; SV.scanned = 0;
      screen3D({ hint: 'GRACIAS · BUEN DÍA' });
      if (n) { n.setExpression && n.setExpression('happy'); walkTo(n, 0.4, -11.6, 1.7, () => despawn(n)); }
      setTimeout(() => startCustomer(SV.i + 1), 1400);
    }

    async function startCustomer(i) {
      if (phase !== 'serve') return;
      const c = SERVE_LIST[i]; if (!c) return;
      SV.i = i; SV.order = c; SV.state = 'arriving'; SV.items = []; SV.bagged = []; SV.lines = []; SV.scanned = 0; SV.total = 0;
      const n = prepareCustomer(i);
      SV.cust = n;
      const bag = ensureBag(n, c, i);
      prepareCustomer(i + 1);                                  // el que sigue ya espera detrás, dentro del súper
      objectiveSet('OBJETIVO 3 · Atendé a los clientes de la caja 3 (' + (i + 1) + '/' + SERVE_LIST.length + ').');
      scanHudRender(); screen3D({ hint: 'SIGUIENTE CLIENTE…' });
      await new Promise((res) => {
        let done = false; const go = () => { if (!done) { done = true; res(); } };
        walkTo(n, QUEUE.x, QUEUE.z, 1.7, go);
        setTimeout(() => { if (!done) { n.script = null; n.g.position.set(QUEUE.x, n.g.position.y, QUEUE.z); go(); } }, 15000);   // por si se atasca
      });
      if (phase !== 'serve') return;
      n.g.rotation.y = 0; n.speed = 1.1;
      if (c.rosa) {
        await dialogue([
          ['DOÑA ROSA', 'Disculpame, querido… ¿me cobrás esta yerba?', 3000, '#e6d3ff'],
          ['FEDE', 'Sí, señora, ahora se la facturo.', 2400, '#ffffff'],
          ['DOÑA ROSA', 'Ay, cada vez está todo más caro…', 2800, '#e6d3ff']
        ]);
      } else {
        say(c.name.toUpperCase(), c.hi, 2600, c.look ? c.look.sub : '#cfe6ff');
        await delay(1500);
      }
      if (phase !== 'serve') return;
      objectiveSet('OBJETIVO 3 · ' + c.name + ' saca sus cosas de la bolsa…');
      await unpackBag(n, bag);
      if (phase !== 'serve') return;
      SV.state = 'scan';
      objectiveSet('Escaneá los productos: mirá uno y pulsá ' + ik() + ' para agarrarlo; cerca del escáner (luz roja) pulsá ' + ik() + ' para pasarlo.');
      scanHudRender(); screen3D({ hint: 'PASÁ LOS PRODUCTOS' });
    }
