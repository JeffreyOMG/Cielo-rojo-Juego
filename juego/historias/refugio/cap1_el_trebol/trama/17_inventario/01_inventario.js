// ═══ CAP 1 · TRAMA · inventario · 01/01 ═══ contiene: INV, INV_ITEMS, FOOD_CRATES, invCan, invRender, foodCrates, nearCrate, invW (rueda GTA), invTick ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v118 · INVENTARIO (en este capítulo Fede NO tiene mochila)
    //  Barra abajo al centro con 5 espacios:  1 MANO LIBRE · 2 LINTERNA · 3 PISTOLA · 4 y 5 BOLSILLOS (solo 2 cosas).
    //  Solo se lleva UNA cosa en la mano: elegir la pistola guarda la linterna y al revés.
    //  Teclas: 1-5 elegir · mantener TAB (o LB en el mando) = rueda estilo GTA V con pestañas ARMAS / OBJETOS (v119) · rueda del mouse o ◀ ▶ del mando cambiar · L linterna (enciende/apaga) · H, clic o RT comer.
    //  Cajas de comida en la bodega: [E] abrir y [E] tomar. Cada bolsillo guarda 1 cosa; hay más comida que bolsillos.
    // ============================================================
    const INV_ITEMS = {
      atun:     { name: 'Lata de atún',    ico: '🥫', prod: 'atun', col: 0x3b7dd8, hp: 20, st: 10, san: 0 },
      agua:     { name: 'Botella de agua', ico: '💧', prod: 'agua', col: 0x7fd0ff, hp: 0,  st: 45, san: 5 },
      galletas: { name: 'Galletas',        ico: '🍪', prod: 'galletitas', col: 0xd9a441, hp: 8,  st: 25, san: 8 },
      cereal:   { name: 'Barra de cereal', ico: '🍫', prod: 'cereal', col: 0x8e5a2b, hp: 5,  st: 30, san: 5 },
      botiquin: { name: 'Botiquín',        ico: '🩹', prod: '', col: 0xe8edf0, hp: 45, st: 5,  san: 5 },   // v121: se guarda en un bolsillo y se usa como la comida
      municion: { name: 'Munición 9 mm',   ico: '🔸', prod: '', col: 0xc9a227, ammo: 12 },                     // v121: va directo a la reserva de la pistola (no ocupa bolsillo)
      nota_mercado: { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'mercado' },
      nota_casa:    { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'casa' },
      nota_abuela:  { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'abuela' },
      nota_vieja:   { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'vieja' },
      pan:      { name: 'Pan de molde',    ico: '🍞', prod: 'pan', col: 0xf0d9a0, hp: 15, st: 15, san: 0 },
    };
    const INV_SLOTS = ['hand', 'torch', 'gun', 'p0', 'p1'];
    const INV = { sel: 'hand', pockets: [null, null], hasTorch: false, hasGun: false, show: false };
    // cajas de comida pegadas a los estantes de la bodega (no estorban el paso)
    const FOOD_CRATES = [
      { x: -6.85, z: 14.1, items: ['atun', 'galletas'] },
      { x: -6.85, z: 17.6, items: ['agua', 'cereal', 'pan'] },
      { x:  6.85, z: 15.0, items: ['agua', 'galletas'] },
      { x:  6.85, z: 18.0, items: ['atun', 'cereal'] },
    ];
    window.__GUN_OUT = false;

    // ---------- estado: qué lleva en la mano ----------
    function invCan(needActive) {
      if (!window.GAME_CTL || !window.GAME_CTL.isStarted() || window.__CUTSCENE || window.PHONE_IS_OPEN || window.__PAUSED) return false;
      if (window.MENU && window.MENU.isOpen && window.MENU.isOpen()) return false;
      return needActive === false ? true : !!player.isActive();
    }
    function invSelect(k) {
      INV.sel = k;
      window.__GUN_OUT = k === 'gun';
      { const pid = (k === 'p0' || k === 'p1') ? INV.pockets[+k[1]] : null; window.__INV_HOLD = pid ? INV_ITEMS[pid].prod : ''; }   // v119: el producto se ve en la mano de Fede
      if (k === 'torch') { if (!window.__FLASHLIGHT) setFlash(true); }
      else if (window.__FLASHLIGHT) setFlash(false);
      invRender();
    }
    function invPick(i) {
      const k = INV_SLOTS[i]; if (!k) return;
      if (k === 'torch' && !INV.hasTorch) return invMsg('Todavía no tenés linterna');
      if (k === 'gun' && !INV.hasGun) return invMsg('Todavía no tenés pistola');
      if ((k === 'p0' || k === 'p1') && !INV.pockets[+k[1]]) return invMsg('Bolsillo vacío · no hay mochila en este capítulo');
      invSelect(k); tone(1100, .03, .04, 'square');
    }
    function invAvail() { return INV_SLOTS.filter((k) => k === 'hand' || (k === 'torch' && INV.hasTorch) || (k === 'gun' && INV.hasGun) || ((k === 'p0' || k === 'p1') && INV.pockets[+k[1]])); }
    function invCycle(dir) { const a = invAvail(), i = a.indexOf(INV.sel); invSelect(a[(i + dir + a.length * 2) % a.length]); tone(1100, .03, .04, 'square'); }
    function invTorchKey() {   // L: con la linterna en la mano enciende/apaga; si no, la saca
      if (!INV.hasTorch) return;
      if (INV.sel === 'torch') { setFlash(!window.__FLASHLIGHT); invRender(); } else invSelect('torch');
    }

    // ---------- comer ----------
    function invUse() {
      const k = INV.sel; if (k !== 'p0' && k !== 'p1') return false;
      const id = INV.pockets[+k[1]]; if (!id) return false;
      const it = INV_ITEMS[id], V = window.VITALS;
      if (V && V.hp >= 99 && V.st >= 99 && V.san >= 99) { invMsg('No hace falta ahora'); return true; }
      if (V) { V.hp = Math.min(100, V.hp + it.hp); V.st = Math.min(100, V.st + it.st); V.san = Math.min(100, V.san + it.san); V.exhausted = V.exhausted && V.st <= 25; }
      INV.pockets[+k[1]] = null; tone(420, .09, .08, 'sine'); setTimeout(() => tone(520, .09, .07, 'sine'), 120);
      invMsg(it.ico + ' ' + it.name + ' · recuperaste fuerzas'); invSelect('hand'); return true;
    }

    // ---------- barra en pantalla ----------
    const invEl = (() => {
      const st = document.createElement('style');
      st.textContent = '#invBar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:44;display:none;flex-direction:column;align-items:center;gap:6px;pointer-events:none;font-family:Arial,sans-serif}' +
        '#invRow{display:flex;gap:8px}' +
        '.invSlot{position:relative;width:66px;height:66px;background:linear-gradient(160deg,rgba(18,20,26,.88),rgba(8,9,12,.88));border:2px solid #000;border-radius:10px;box-shadow:0 0 0 2px rgba(255,255,255,.12);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;transition:transform .12s}' +
        '.invSlot.off{opacity:.38}.invSlot.sel{border-color:#ffd84a;box-shadow:0 0 0 2px #ffd84a,0 0 14px rgba(255,216,74,.55);transform:translateY(-5px) scale(1.06)}' +
        '.invSlot.pk{border-style:dashed;border-color:#5b6272}.invSlot.pk.sel{border-style:solid;border-color:#ffd84a}' +
        '.invSlot b{position:absolute;top:3px;left:6px;font:800 11px Arial,sans-serif;color:#9aa0ac}.invSlot i{font-style:normal;font-size:26px;line-height:1}.invSlot span{font:700 9px Arial,sans-serif;letter-spacing:.5px;margin-top:4px;color:#d7dbe3;text-align:center;max-width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}' +
        '#invInfo{font:700 11px Arial,sans-serif;letter-spacing:2px;color:#c7ccd6;text-shadow:0 1px 2px #000}#invMsg{font:700 13px Arial,sans-serif;color:#ffe9a0;text-shadow:0 1px 3px #000;min-height:16px;opacity:0;transition:opacity .2s}';
      document.head.appendChild(st);
      const bar = document.createElement('div'); bar.id = 'invBar';
      bar.innerHTML = '<div id="invMsg"></div><div id="invRow"></div><div id="invInfo"></div>';
      document.body.appendChild(bar);
      const row = bar.querySelector('#invRow');
      INV_SLOTS.forEach((k, i) => { const d = document.createElement('div'); d.className = 'invSlot' + (i > 2 ? ' pk' : ''); d.addEventListener('click', () => { if (invCan(false)) invPick(i); }); row.appendChild(d); });
      return { bar, row, msg: bar.querySelector('#invMsg'), info: bar.querySelector('#invInfo'), sig: '' };
    })();
    let invMsgT = 0;
    function invMsg(t) { if (typeof notify === 'function') { try { notify(t, 2600); } catch (e) {} } invEl.msg.textContent = t; invEl.msg.style.opacity = 1; clearTimeout(invMsgT); invMsgT = setTimeout(() => { invEl.msg.style.opacity = 0; }, 2600); }
    function invRender() {
      const pad = window.INPUT && window.INPUT.device && window.INPUT.device() === 'pad';
      const sig = [INV.sel, INV.hasTorch, INV.hasGun, INV.pockets.join(','), window.__FLASHLIGHT ? 1 : 0, pad ? 1 : 0].join('|');
      if (sig === invEl.sig) return; invEl.sig = sig;
      const used = INV.pockets.filter(Boolean).length;
      [...invEl.row.children].forEach((d, i) => {
        const k = INV_SLOTS[i]; let ico = '', lab = '', off = false;
        if (k === 'hand') { ico = '✋'; lab = 'MANO LIBRE'; }
        else if (k === 'torch') { ico = '🔦'; lab = INV.hasTorch ? (INV.sel === 'torch' ? (window.__FLASHLIGHT ? 'ENCENDIDA' : 'APAGADA') : 'LINTERNA') : 'LINTERNA'; off = !INV.hasTorch; }
        else if (k === 'gun') { ico = '🔫'; lab = 'PISTOLA'; off = !INV.hasGun; }
        else { const id = INV.pockets[+k[1]]; if (id) { ico = INV_ITEMS[id].ico; lab = INV_ITEMS[id].name.toUpperCase(); } else { ico = '·'; lab = 'BOLSILLO'; off = true; } }
        d.className = 'invSlot' + (i > 2 ? ' pk' : '') + (off ? ' off' : '') + (INV.sel === k ? ' sel' : '');
        d.innerHTML = '<b>' + (i + 1) + '</b><i>' + ico + '</i><span>' + lab + '</span>';
      });
      const hold = (INV.sel === 'p0' || INV.sel === 'p1') ? (pad ? 'RT / ' : 'CLIC · H ') + 'COMER' : (pad ? '◀ ▶ CAMBIAR · ' + window.INPUT.padName(4) + ' RUEDA' : '1-5 · TAB RUEDA · L LINTERNA');
      invEl.info.textContent = 'BOLSILLOS ' + used + '/2 · SIN MOCHILA  ·  ' + hold;
    }

    // ---------- cajas de comida de la bodega ----------
    const foodCrates = FOOD_CRATES.concat(window.HOME_LOOT || []).map((c) => {
      const g = new THREE.Group(); g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.x < 0 ? Math.PI / 2 : -Math.PI / 2; G.scene.add(g);
      const body = Toon.box(0.62, 0.40, 0.46, 0xc9985a, 0.012); body.position.y = 0.2; g.add(body);
      const band = Toon.box(0.64, 0.11, 0.48, 0x1f8f4e, 0.008); band.position.y = 0.24; g.add(band);
      const flaps = [1, -1].map((sd) => {   // dos tapas con bisagra en los bordes largos
        const p = new THREE.Group(); p.position.set(0, 0.4, sd * 0.23);
        const f = Toon.box(0.62, 0.02, 0.23, 0xe8d3a6, 0.008); f.position.set(0, 0.01, -sd * 0.115); p.add(f); g.add(p); return { p, sd };
      });
      const inner = new THREE.Group(); inner.visible = false; g.add(inner);
      const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0x6cff9a, fog: false })); mark.position.y = 0.85; g.add(mark);   // rombo verde flotando: «acá hay algo»
      const crate = { c, g, flaps, inner, mark, items: c.items.slice(), opened: false, openK: 0 };
      world.colliders.push({ minX: c.x - 0.27, maxX: c.x + 0.27, minZ: c.z - 0.35, maxZ: c.z + 0.35, y0: c.y ? c.y - 0.1 : undefined, y1: (c.y || 0) + 0.9 });   // v129: con altura (cajas de pisos altos)
      return crate;
    });
    function crateFill(cr) {   // las cosas que quedan se ven adentro, en fila
      while (cr.inner.children.length) cr.inner.remove(cr.inner.children[0]);
      cr.items.forEach((id, i) => { const b = Toon.box(0.13, 0.15, 0.13, INV_ITEMS[id].col, 0.008); b.position.set(-0.17 + i * 0.17, 0.36, 0); cr.inner.add(b); });
    }
    function nearCrate() {
      const p = player.pos, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let best = null, bd = 1.7;
      foodCrates.forEach((cr) => { const dx = cr.c.x - p.x, dz = cr.c.z - p.z, d = Math.hypot(dx, dz); if (Math.abs((cr.c.y || 0) - (p.y || 0)) > 1.6) return; if (d < bd && (d < 0.9 || (dx * fx + dz * fz) / d > 0.3)) { best = cr; bd = d; } });
      return best;
    }
    function invFree() { return INV.pockets.findIndex((v) => !v); }
    function invInteract() {   // [E] sobre una caja de comida (la historia, el agarrar y las puertas tienen prioridad)
      if (!invCan() || window.STORY_PROMPT || player.held || player.target || player.doorTarget) return false;
      const cr = nearCrate(); if (!cr) return false;
      if (!cr.opened) { cr.opened = true; crateFill(cr); cr.inner.visible = true; INV.show = true; tone(240, .12, .1, 'square'); setTimeout(() => tone(320, .1, .06, 'square'), 90); invMsg('Caja abierta · ' + (cr.items.length ? 'hay ' + cr.items.length + ' cosas' : 'vacía')); invRender(); return true; }
      if (!cr.items.length) { invMsg('La caja está vacía'); return true; }
      { const nx = INV_ITEMS[cr.items[0]];   // v121: munición y notas no necesitan bolsillo
        if (nx.ammo) { cr.items.shift(); const g = (typeof GUN !== 'undefined') ? GUN : null; if (g) g.reserve += nx.ammo; crateFill(cr); tone(520, .06, .07, 'square'); setTimeout(() => tone(760, .06, .06, 'square'), 70); invMsg(nx.ico + ' +' + nx.ammo + ' balas' + (g ? ' · reserva ' + g.reserve : '')); return true; }
        if (nx.note) { cr.items.shift(); crateFill(cr); tone(380, .1, .05, 'sine'); const tx = (window.HOME_NOTES || {})[nx.note] || 'Una nota ilegible.'; say('NOTA', tx.replace(/^NOTA · /, ''), 7000, '#f0e6c8'); return true; } }
      const slot = invFree();
      if (slot < 0) { invMsg('Bolsillos llenos (2/2) · comé algo o dejá eso'); tone(300, .08, .06, 'sawtooth'); return true; }
      const id = cr.items.shift(); INV.pockets[slot] = id; crateFill(cr); INV.show = true; tone(700, .05, .07, 'square');
      invMsg(INV_ITEMS[id].ico + ' Guardaste: ' + INV_ITEMS[id].name + ' (bolsillo ' + (slot + 1) + ')'); invRender(); return true;
    }
    const _invPrevAction = player.doAction;
    player.doAction = function () { if (invInteract()) return; return _invPrevAction.apply(this, arguments); };

    // ---------- v119 · RUEDA DE INVENTARIO estilo GTA V (pestañas ARMAS / OBJETOS) ----------
    //  Mando:   mantener LB = abrir · stick (izq. o der.) = elegir · RB = cambiar de pestaña · soltar LB = equipar
    //  Teclado: mantener TAB = abrir · mouse = elegir · rueda del mouse = cambiar de pestaña · soltar TAB = equipar
    //  8 casillas alrededor del centro; las vacías (o lo que todavía no tenés) se ven grises y no se pueden elegir.
    const WHEEL_POS = [[0, -173], [145, -107], [182, 0], [145, 107], [0, 173], [-145, 107], [-182, 0], [-145, -107]];   // arriba, y en sentido horario
    const WHEEL_TABS = [
      { id: 'weapons', name: 'ARMAS',   tint: '#39e6d0', slots: ['gun', null, 'hand', null, null, null, null, 'torch'] },
      { id: 'items',   name: 'OBJETOS', tint: '#ff9a3c', slots: ['p0', 'p1', null, null, null, null, null, null] },
    ];
    const invW = (() => {
      const st = document.createElement('style');
      st.textContent = '#invWheel{position:fixed;inset:0;z-index:60;display:none;background:rgba(4,5,8,.66);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);pointer-events:none;font-family:Arial,sans-serif;color:#fff}' +
        '#invWheel .wt{position:absolute;left:50%;top:34px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:5px}' +
        '#invWheel .wk{font:800 12px Arial,sans-serif;letter-spacing:1px;padding:1px 7px;border:1px solid rgba(255,255,255,.7);border-radius:4px;color:#fff;background:rgba(0,0,0,.4)}' +
        '#invWheel .wr{display:flex;gap:4px}#invWheel .wtab{font:800 15px Arial,sans-serif;letter-spacing:1px;padding:5px 14px;color:#cfd3dc;background:rgba(0,0,0,.4);border-bottom:3px solid transparent}' +
        '#invWheel .wtab.on{background:#f2f2f2;color:#111;border-bottom-color:#f2f2f2}' +
        '#invWheel .wc{position:absolute;left:50%;top:50%;width:0;height:0;transform:scale(var(--k,1))}' +
        '#invWheel .ws{position:absolute;width:118px;height:76px;margin:-38px 0 0 -59px;box-sizing:border-box;background:rgba(24,26,32,.84);border:2px solid #000;display:flex;align-items:center;justify-content:center;overflow:hidden;transition:transform .08s}' +
        '#invWheel .ws.empty{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.07)}' +
        '#invWheel .ws i{font-style:normal;font-size:34px;line-height:1;margin-top:-8px}' +
        '#invWheel .ws u{position:absolute;left:0;right:0;bottom:0;height:30px;background:linear-gradient(0deg,var(--tint,#39e6d0),transparent);opacity:.5;text-decoration:none}' +
        '#invWheel .ws em{position:absolute;left:0;right:0;bottom:4px;text-align:center;font:700 14px Arial,sans-serif;font-style:normal;letter-spacing:1px;text-shadow:0 1px 2px #000}' +
        '#invWheel .ws.eq:after{content:"";position:absolute;top:6px;right:6px;width:9px;height:9px;border-radius:50%;background:#ffd84a;box-shadow:0 0 8px #ffd84a}' +
        '#invWheel .ws.cur{border-color:#fff;box-shadow:0 0 0 2px #fff,0 0 22px rgba(255,255,255,.5);transform:scale(1.08);z-index:2}' +
        '#invWheel .wm{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap}' +
        '#invWheel .wm b{display:block;font:800 19px Arial,sans-serif;letter-spacing:2px;text-shadow:0 2px 4px #000}#invWheel .wm span{display:block;margin-top:4px;font:700 12px Arial,sans-serif;letter-spacing:2px;color:#b9c0cc}' +
        '#invWheel .wh{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);font:700 12px Arial,sans-serif;letter-spacing:2px;color:#aab1be;text-shadow:0 1px 3px #000;white-space:nowrap}';
      document.head.appendChild(st);
      const root = document.createElement('div'); root.id = 'invWheel';
      root.innerHTML = '<div class="wt"><div class="wk"></div><div class="wr"></div></div><div class="wc"><div class="wm"><b></b><span></span></div></div><div class="wh"></div>';
      document.body.appendChild(root);
      const c = root.querySelector('.wc'), tabs = WHEEL_TABS.map((t) => { const d = document.createElement('div'); d.className = 'wtab'; d.textContent = t.name; root.querySelector('.wr').appendChild(d); return d; });
      const slots = WHEEL_POS.map((p) => { const d = document.createElement('div'); d.className = 'ws empty'; d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; c.appendChild(d); return d; });
      return { root, c, tabs, slots, key: root.querySelector('.wk'), title: root.querySelector('.wm b'), sub: root.querySelector('.wm span'), hint: root.querySelector('.wh'), on: false, src: '', tab: 0, vx: 0, vy: 0, hover: -1 };
    })();
    function invSlotInfo(k) {
      if (k === 'hand') return { ico: '✋', lab: 'MANO LIBRE', sub: 'GUARDAR LO QUE LLEVÁS', off: false };
      if (k === 'torch') return { ico: '🔦', lab: 'LINTERNA', sub: INV.hasTorch ? (window.__FLASHLIGHT ? 'ENCENDIDA' : 'APAGADA') : '', off: !INV.hasTorch };
      if (k === 'gun') { const g = (typeof GUN !== 'undefined') ? GUN : null; return { ico: '🔫', lab: 'PISTOLA 9 MM', sub: (INV.hasGun && g) ? 'CARGADOR ' + g.mag + ' · RESERVA ' + g.reserve : '', badge: (INV.hasGun && g) ? g.mag + ' ' + g.reserve : '', off: !INV.hasGun }; }
      const id = INV.pockets[+k[1]]; if (!id) return { ico: '', lab: 'BOLSILLO VACÍO', sub: '', off: true };
      const it = INV_ITEMS[id], fx = [it.hp ? '+' + it.hp + ' VIDA' : '', it.st ? '+' + it.st + ' ENERGÍA' : '', it.san ? '+' + it.san + ' CORDURA' : ''].filter(Boolean).join(' · ');
      return { ico: it.ico, lab: it.name.toUpperCase(), sub: fx, off: false };
    }
    function invHasAny() { return INV.hasTorch || INV.hasGun || INV.pockets.some(Boolean); }
    function invWheelOk(i) { const k = WHEEL_TABS[invW.tab].slots[i]; return !!k && !invSlotInfo(k).off; }
    function invWheelDraw() {
      const tab = WHEEL_TABS[invW.tab], pad = invW.src === 'pad', I = window.INPUT;
      invW.tabs.forEach((d, i) => { d.className = 'wtab' + (i === invW.tab ? ' on' : ''); });
      invW.key.textContent = pad ? (I && I.padName ? I.padName(5) : 'RB') : 'RUEDA';
      invW.hint.textContent = pad ? (I.padName(4) + ' SOLTAR: EQUIPAR  ·  STICK: ELEGIR  ·  ' + I.padName(5) + ': CAMBIAR PESTAÑA') : 'SOLTAR TAB: EQUIPAR  ·  MOUSE: ELEGIR  ·  RUEDA DEL MOUSE: CAMBIAR PESTAÑA';
      invW.slots.forEach((d, i) => {
        const k = tab.slots[i], s = k ? invSlotInfo(k) : null;
        if (!s || s.off) { d.className = 'ws empty'; d.innerHTML = ''; return; }
        d.className = 'ws' + (invW.hover === i ? ' cur' : '') + (INV.sel === k ? ' eq' : '');
        d.style.setProperty('--tint', tab.tint);
        d.innerHTML = '<u></u><i>' + s.ico + '</i>' + (s.badge ? '<em>' + s.badge + '</em>' : '');
      });
      const hk = invW.hover >= 0 ? tab.slots[invW.hover] : null;
      if (hk) { const s = invSlotInfo(hk), eq = INV.sel === hk; invW.title.textContent = s.lab; invW.sub.textContent = eq ? 'EN LA MANO' + ((hk !== 'hand' && s.sub) ? ' · ' + s.sub : '') : (s.sub || 'GUARDADO'); }
      else { invW.title.textContent = tab.id === 'items' ? 'SIN OBJETOS' : '—'; invW.sub.textContent = tab.id === 'items' ? 'ABRÍ CAJAS DE COMIDA EN LA BODEGA' : ''; }
    }
    function invWheelAngle(a) {   // a: 0 = arriba, sentido horario. Elige la casilla ocupada más cercana (hasta ~1,5 casillas de distancia); devuelve true si cambió
      const f = a / (Math.PI / 4); let best = -1, bd = 1.51;
      for (let i = 0; i < 8; i++) { if (!invWheelOk(i)) continue; let d = Math.abs(f - i) % 8; if (d > 4) d = 8 - d; if (d < bd) { bd = d; best = i; } }
      if (best < 0 || best === invW.hover) return false;
      invW.hover = best; tone(1250, .02, .025, 'square'); return true;
    }
    function invWheelVec(x, y) { let a = Math.atan2(x, -y); if (a < 0) a += 2 * Math.PI; return invWheelAngle(a); }
    function invWheelOpen(src) {
      if (invW.on || !invCan() || !invHasAny()) return;
      invW.on = true; invW.src = src; window.__INV_WHEEL = true; invW.vx = invW.vy = 0;
      const k = INV.sel; invW.tab = (k === 'p0' || k === 'p1') ? 1 : 0;
      invW.hover = WHEEL_TABS[invW.tab].slots.indexOf(k);
      invW.c.style.setProperty('--k', Math.min(1, window.innerHeight / 700, window.innerWidth / 760).toFixed(3));
      invW.root.style.display = 'block'; invWheelDraw(); tone(900, .03, .04, 'square');
    }
    function invWheelTab() {
      invW.tab = 1 - invW.tab; invW.vx = invW.vy = 0;
      const t = WHEEL_TABS[invW.tab], cur = t.slots.indexOf(INV.sel);
      invW.hover = cur >= 0 ? cur : t.slots.findIndex((k, i) => invWheelOk(i));
      invWheelDraw(); tone(1000, .03, .04, 'square');
    }
    function invWheelClose(apply) {
      if (!invW.on) return; invW.on = false; window.__INV_WHEEL = false; invW.root.style.display = 'none';
      const k = invW.hover >= 0 ? WHEEL_TABS[invW.tab].slots[invW.hover] : null;
      if (apply && k) invPick(INV_SLOTS.indexOf(k));
    }
    window.addEventListener('mousemove', (e) => {   // con la rueda abierta la cámara se queda quieta; si se abrió con TAB, el mouse elige
      if (!invW.on) return; e.stopImmediatePropagation();
      if (invW.src !== 'key') return;
      invW.vx += e.movementX || 0; invW.vy += e.movementY || 0;
      const L = Math.hypot(invW.vx, invW.vy); if (L > 100) { invW.vx *= 100 / L; invW.vy *= 100 / L; }
      if (L > 30 && invWheelVec(invW.vx, invW.vy)) invWheelDraw();
    }, true);
    window.addEventListener('keydown', (e) => { if (e.code !== 'Tab') return; if (window.INPUT.uiKey(e) || !invCan()) return; e.preventDefault(); if (!e.repeat) invWheelOpen('key'); });
    window.addEventListener('keyup', (e) => { if (e.code === 'Tab' && invW.on && invW.src === 'key') { e.preventDefault(); invWheelClose(true); } });
    window.addEventListener('blur', () => invWheelClose(false));

    // ---------- bucle: sincroniza lo que da la historia, avisos y dibujo ----------
    let invPadL = false, invPadR = false, invPadF = false, invPadLB = false, invPadRB = false, invHintT = 0;
    (function invTick() {
      requestAnimationFrame(invTick);
      const now = performance.now();
      if (window.__TORCH_OWNED && !INV.hasTorch) { INV.hasTorch = true; INV.show = true; if (INV.sel === 'hand' || INV.sel === 'gun') invSelect('torch'); invMsg('🔦 Linterna · tecla 2 (L enciende / apaga)'); }
      if (window.__HAS_PISTOL && !INV.hasGun) { INV.hasGun = true; INV.show = true; invMsg('🔫 Pistola guardada · tecla 3 para sacarla'); }
      if (window.__FLASHLIGHT && INV.sel !== 'torch') invSelect('torch');   // la historia prendió la linterna (reanudar, etc.)
      const gh = document.getElementById('gunHud'); if (gh) gh.style.display = INV.sel === 'gun' ? '' : 'none';
      if (invW.on && !invCan()) invWheelClose(false);
      const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad();
      {  // v119 · mando: mantener LB abre la rueda · stick elige · RB cambia de pestaña · soltar LB equipa
        const lb = gp ? window.INPUT.padOn(gp, 4) : false, rb = gp ? window.INPUT.padOn(gp, 5) : false;
        if (lb && !invPadLB && !invW.on) invWheelOpen('pad');
        if (invW.on && invW.src === 'pad') {
          if (!lb) invWheelClose(true);
          else {
            if (rb && !invPadRB) invWheelTab();
            const ax = gp.axes || []; let x = ax[0] || 0, y = ax[1] || 0; const x2 = ax[2] || 0, y2 = ax[3] || 0;
            if (Math.hypot(x2, y2) > Math.hypot(x, y)) { x = x2; y = y2; }
            if (Math.hypot(x, y) > 0.5 && invWheelVec(x, y)) invWheelDraw();
          }
        }
        invPadLB = lb; invPadRB = rb;
      }
      const vis = INV.show && invCan(false);
      invEl.bar.style.display = 'none';   // v119: la barra de abajo ya no se muestra (solo subtítulos); el inventario se maneja con la rueda y las teclas 1-5
      let pr = '';
      if (invCan()) {
        const cr = (!window.STORY_PROMPT && !player.held && !player.target && !player.doorTarget) ? nearCrate() : null;
        if (cr) pr = !cr.opened ? '[E] Revisar la caja' : !cr.items.length ? '' : (invFree() < 0 && !INV_ITEMS[cr.items[0]].ammo && !INV_ITEMS[cr.items[0]].note) ? 'Bolsillos llenos (2/2)' : '[E] Tomar: ' + INV_ITEMS[cr.items[0]].name + ' (bolsillos ' + INV.pockets.filter(Boolean).length + '/2)';
        if (gp && !invW.on) {   // ◀ ▶ cambian de objeto, RT come (no con la rueda abierta)
          const l = window.INPUT.padOn(gp, 14), r = window.INPUT.padOn(gp, 15), f = window.INPUT.padOn(gp, 7);
          if (l && !invPadL) invCycle(-1); if (r && !invPadR) invCycle(1); if (f && !invPadF) invUse();
          invPadL = l; invPadR = r; invPadF = f;
        }
      }
      window.INV_PROMPT = pr;
      foodCrates.forEach((cr) => {   // tapas que se abren y rombo que flota mientras quede algo por revisar
        if (cr.opened && cr.openK < 1) { cr.openK = Math.min(1, cr.openK + 0.08); cr.flaps.forEach((f) => { f.p.rotation.x = f.sd * 1.9 * cr.openK; }); }
        cr.mark.visible = (!cr.opened || cr.items.length > 0) && (!cr.c.hidden || (Math.hypot(cr.c.x - player.pos.x, cr.c.z - player.pos.z) < 3.4 && Math.abs((cr.c.y || 0) - (player.pos.y || 0)) < 1.6)); cr.mark.position.y = 0.85 + Math.sin(now * 0.004 + cr.c.z) * 0.05; cr.mark.rotation.y = now * 0.002;
      });
      if (vis) invRender();
    })();

    // ---------- entradas ----------
    window.addEventListener('keydown', (e) => {
      if (e.repeat || window.INPUT.uiKey(e) || !invCan()) return;
      const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
      if (m) { invPick(+m[1] - 1); return; }
      if (e.code === 'KeyH') invUse();
    });
    window.addEventListener('wheel', (e) => { if (invW.on) { if (invW.src === 'key' && Math.abs(e.deltaY) >= 4) invWheelTab(); return; } if (!invCan() || !INV.show || Math.abs(e.deltaY) < 4) return; invCycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || invW.on || !invCan() || performance.now() < (window.__MENU_CLOSED_AT || 0) + 250) return;
      if (invUse()) return;
      if (INV.hasGun && INV.sel !== 'gun' && performance.now() - invHintT > 3000) { invHintT = performance.now(); invMsg('Tenés la pistola guardada · tecla 3'); }
    });
    window.INV = { state: INV, select: invSelect, pick: invPick, torchKey: invTorchKey, use: invUse, interact: invInteract };
