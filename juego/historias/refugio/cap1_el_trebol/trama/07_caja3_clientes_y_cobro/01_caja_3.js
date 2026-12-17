// ═══ CAP 1 · TRAMA · caja3_clientes_y_cobro · 01/03 ═══ contiene: regEl, regCust, scanHud, fmt, SCAN, QUEUE, BELT_X0, ik ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Caja 3 (v45): 3 clientes normales + Doña Rosa.
    //  Cada cliente: llega → pone sus productos en la cinta → Fede agarra cada uno [E]
    //  y lo pasa por el escáner [E] → cobra [E] → elige efectivo/tarjeta → el cliente se va.
    // ============================================================
    const regEl = registerScreen;
    const regCust = $('regCust'), regTotal = $('regTotal'), regPay = $('regPay'), regTxt = $('regPayTxt');
    const scanHud = $('scanHud'), scanWho = $('scanWho'), scanCount = $('scanCount'), scanList = $('scanList'), scanSub = $('scanSub');
    const fmt = (n) => '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const SCAN = { x: 0.85, z: 0.05 };           // escáner (luz roja) de la caja 3
    const QUEUE = { x: -0.8, z: -1.3 };          // donde se para el cliente, frente a la cinta
    const BELT_X0 = -1.75, BELT_DX = 0.42;       // productos sobre la cinta (x de -1.75 a -0.5)
    const ik = () => window.INPUT.promptKey(!!player.usingPad, !!(window.TOUCH && window.TOUCH.enabled));   // v59: A / ✋ / tecla según lo que se use
    const ck = () => (player.usingPad ? window.INPUT.padName((window.INPUT.padOf('cancel').find(x => x != null) ?? 1)) : 'Esc');
    const scanReach = () => Math.hypot(player.pos.x - SCAN.x, player.pos.z - SCAN.z) < 2.3;
    const SERVE_LIST = [
      { name: 'Joaquín', look: { skin: 0xd9a07a, shirt: 0x2f6fd6, pants: 0x3a3f4c, hair: 'short', hairColor: 0x2a1c12, sub: '#bfe0ff' },
        items: [['gaseosa', 'Gaseosa', 1800], ['galletitas', 'Galletitas', 1350]], pay: 'tarjeta',
        hi: 'Buen día. Solo esto, gracias.', bye: '¡Gracias, che! ¡Buen día!' },
      { name: 'Doña Elena', look: { skin: 0xf0b090, shirt: 0xe05a5a, skirt: 0x3a3a48, hair: 'long', hairColor: 0x6b3f1d, sub: '#ffd0d0' },
        items: [['leche', 'Leche', 1450], ['fideos', 'Fideos', 1290], ['aceite', 'Aceite', 2900]], pay: 'efectivo',
        hi: 'Hola, querido. Esto es lo de hoy.', bye: 'Muchas gracias, hasta luego.' },
      { name: 'Don Ramón', existing: true,
        items: [['arroz', 'Arroz', 1700], ['atun', 'Atún', 2100], ['agua', 'Agua', 900], ['cereal', 'Cereal', 3100]], pay: 'efectivo',
        hi: 'Buenas. Ya me estaba cansando de esperar, ¿eh?', bye: 'Gracias. Que andes bien.' },
      { name: 'Doña Rosa', existing: true, rosa: true,
        items: [['yerba', 'Yerba mate', 2450]], pay: 'efectivo' }
    ];
    const SV = { i: -1, order: null, cust: null, state: 'idle', items: [], bagged: [], lines: [], scanned: 0, total: 0 };
    // state: idle → arriving → scan → charge → pay → done

    function screen3D(extra) {
      const sc = world.registerScreen; if (!sc) return;
      const st = { idle: ['LIBRE', '#1f8f4e'], arriving: ['LLEGA CLIENTE', '#1f8f4e'], scan: ['ESCANEANDO', '#2f6fd6'], charge: ['LISTO PARA COBRAR', '#d98a1a'], pay: ['COBRANDO', '#d98a1a'], done: ['COBRADO ✓', '#1f8f4e'] }[SV.state] || ['LIBRE', '#1f8f4e'];
      const btn = (SV.lines.length || SV.state === 'charge') ? ({ scan: 'off', charge: 'ready', pay: 'ready', done: 'down' }[SV.state]) : undefined;
      sc.draw(Object.assign({ lines: SV.lines, total: fmt(SV.total), status: st[0], color: st[1], btn }, extra || {}));
    }
    function scanHudRender() {
      if (!SV.order || SV.state === 'idle' || SV.state === 'arriving') { scanHud.classList.add('hidden'); return; }
      scanHud.classList.remove('hidden');
      scanWho.textContent = SV.order.name;
      scanCount.textContent = SV.scanned + '/' + SV.order.items.length;
      scanSub.textContent = fmt(SV.total);
      scanList.innerHTML = SV.order.items.map((it, k) => '<li class="' + (k < SV.scanned ? 'ok' : '') + '"><span>' + it[1] + '</span><b>' + (k < SV.scanned ? fmt(it[2]) : '') + '</b></li>').join('');
    }
    // los productos que ya se escanearon quedan en este orden (el HUD los marca en el orden en que se pasan)
    // (v46) el cliente trae una bolsa y saca sus productos uno por uno sobre la cinta (animación simple)
    function makeBag(n, c, idx) {
      const col = [0xd9b27c, 0x3f8f5a, 0xe9962e, 0x4a78c2][Math.max(0, idx || 0) % 4];
      const g = new THREE.Group();
      if (n._holder) n._holder.visible = false;   // v87: Don Ramón ya traía una canasta en la mano: no se dibuja junto con la bolsa (se veían dos bolsas)
      const put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
      if (c && c.rosa) {                                                      // Doña Rosa: trae la yerba en la mano, sin bolsa
        put(Products.item('yerba', 'Yerba mate'), 0, 0, 0);
        g.position.set(0.08, 1.02, 0.46); g.userData.simple = true;
        n.g.add(g); g.userData.prevCarry = n.carry; n.carry = 'box';
        return g;
      }
      put(Toon.box(0.36, 0.34, 0.2, col, 0.014), 0, 0.17, 0);                 // cuerpo
      put(Toon.box(0.3, 0.012, 0.14, 0x2b2118, 0.004), 0, 0.343, 0);          // boca abierta
      put(Toon.box(0.016, 0.16, 0.016, col, 0.006), -0.09, 0.42, 0);          // manijas
      put(Toon.box(0.016, 0.16, 0.016, col, 0.006), 0.09, 0.42, 0);
      put(Toon.box(0.2, 0.016, 0.016, col, 0.006), 0, 0.5, 0);
      g.position.set(0, 0.78, 0.5);                                           // en brazos, frente al cliente
      n.g.add(g);
      g.userData.prevCarry = n.carry; n.carry = 'box';                        // brazos al frente
      return g;
    }
