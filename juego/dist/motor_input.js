// input.js — controles centralizados de REFUGIO YA.
// Guarda en el dispositivo qué tecla / botón hace cada acción y la sensibilidad del mando.
// Lo usan player.js (movimiento), main.js (mando), story.js (teléfono, caja, decisión), touch.js y el menú de ajustes.
(() => {
  'use strict';
  const KEY = 'refugio.input.v1';

  // ---------------- acciones que se pueden reasignar ----------------
  // kb: hasta 2 teclas · pad: hasta 2 botones (índices del mando estándar)
  const ACTIONS = [
    { id: 'forward',  name: 'Avanzar',                 desc: 'Camina hacia adelante.' },
    { id: 'back',     name: 'Retroceder',              desc: 'Camina hacia atrás.' },
    { id: 'left',     name: 'Moverse a la izquierda',  desc: 'Paso lateral hacia la izquierda.' },
    { id: 'right',    name: 'Moverse a la derecha',    desc: 'Paso lateral hacia la derecha.' },
    { id: 'run',      name: 'Correr',                  desc: 'Mantenelo apretado mientras avanzás para correr.' },
    { id: 'interact', name: 'Interactuar',             desc: 'Agarrar y soltar objetos, abrir puertas, cobrar en la caja y confirmar en el teléfono.' },
    { id: 'phone',    name: 'Teléfono',                desc: 'Saca o guarda el teléfono de Fede. Con la alarma activa muestra la alerta.' },
    { id: 'cancel',   name: 'No abrir / Volver',       desc: 'Rechaza la decisión de la puerta y vuelve atrás dentro del teléfono.' },
    { id: 'switch',   name: 'Interruptor de la bodega', desc: 'Prende y apaga la luz cuando estás cerca del interruptor.' },
    { id: 'reload',   name: 'Recargar',                desc: 'Recarga la pistola. (Disparar y apuntar son fijos: clic izquierdo / derecho o RT / LT.)' },
  ];
  const MOVE = ['forward', 'back', 'left', 'right'];

  const KB_SCHEMES = [
    { id: 'wasd', name: 'WASD', kb: { forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], run: ['ShiftLeft', 'ShiftRight'], interact: ['KeyE', null], reload: ['KeyR', null], phone: ['KeyQ', null], cancel: ['KeyN', null], switch: ['KeyF', null] } },
    { id: 'arrows', name: 'Flechas', kb: { forward: ['ArrowUp', null], back: ['ArrowDown', null], left: ['ArrowLeft', null], right: ['ArrowRight', null], run: ['ShiftRight', 'ShiftLeft'], interact: ['KeyZ', null], reload: ['KeyR', null], phone: ['KeyX', null], cancel: ['KeyC', null], switch: ['KeyV', null] } },
    { id: 'esdf', name: 'ESDF', kb: { forward: ['KeyE', null], back: ['KeyD', null], left: ['KeyS', null], right: ['KeyF', null], run: ['ShiftLeft', null], interact: ['KeyR', null], reload: ['KeyT', null], phone: ['KeyW', null], cancel: ['KeyN', null], switch: ['KeyG', null] } },
  ];
  // índices del mando estándar: 0 A · 1 B · 2 X · 3 Y · 4 LB · 5 RB · 6 LT · 7 RT · 8 Vista · 9 Menú · 10 L3 · 11 R3
  const PAD_SCHEMES = [
    { id: 'classic', name: 'Clásico',     swap: false, pad: { interact: [0, null], phone: [2, null], run: [10, null], cancel: [1, null], switch: [3, null], reload: [5, null] } },
    { id: 'alt',     name: 'Alternativo', swap: false, pad: { interact: [5, null], phone: [3, null], run: [10, null], cancel: [1, null], switch: [2, null], reload: [11, null] } },
    { id: 'lefty',   name: 'Zurdo',       swap: true,  pad: { interact: [0, null], phone: [2, null], run: [11, null], cancel: [1, null], switch: [3, null], reload: [5, null] } },
  ];
  const PAD_FIXED = [4, 6, 7, 9, 12, 13, 14, 15];      // v119: LB = rueda de inventario (mantener). LT/RT (apuntar/disparar), Menú y cruceta: reservados (v80: antes RT también era «correr» y disparaba y corría a la vez)
  const CURVES = ['Lineal', 'Dinámica', 'Suave', 'Rápida'];

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const defaults = () => ({
    kscheme: 'wasd', scheme: 'classic',
    kb: clone(KB_SCHEMES[0].kb), pad: clone(PAD_SCHEMES[0].pad), swap: false,
    padH: 8, padV: 6, accel: 4, dead: 15, mdead: 20, autoRun: false, curve: 1, invY: false, invX: false, mouseInvY: false, icons: 'auto',
  });

  let S = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    const hadReloadKb = !!(raw && raw.kb && raw.kb.reload), hadReloadPad = !!(raw && raw.pad && raw.pad.reload);   // v80: antes de mezclar (raw.kb y S.kb pueden ser el mismo objeto)
    if (raw && typeof raw === 'object') {
      const d = defaults();
      S = Object.assign(d, raw);
      S.kb = Object.assign(d.kb, raw.kb || {});
      S.pad = Object.assign(clone(defaults().pad), raw.pad || {});
      ACTIONS.forEach((a) => {
        if (!Array.isArray(S.kb[a.id])) S.kb[a.id] = clone(KB_SCHEMES[0].kb[a.id]);
        if (a.id in PAD_SCHEMES[0].pad && !Array.isArray(S.pad[a.id])) S.pad[a.id] = clone(PAD_SCHEMES[0].pad[a.id]);
      });
      // v80: migración de ajustes guardados (RT/LT ya no se pueden usar para otras acciones; nueva acción «recargar» sin pisar teclas ya usadas)
      Object.keys(S.pad).forEach((a) => { if (Array.isArray(S.pad[a])) S.pad[a] = S.pad[a].map((v) => (v === 6 || v === 7) ? null : v); });
      if (S.pad.run && !S.pad.run.some((v) => v != null)) S.pad.run = [10, null];
      if (!hadReloadKb) { const used = new Set(); Object.keys(S.kb).forEach((a) => { if (a !== 'reload') (S.kb[a] || []).forEach((c) => c && used.add(c)); }); S.kb.reload = [!used.has('KeyR') ? 'KeyR' : !used.has('KeyT') ? 'KeyT' : null, null]; }
      if (!hadReloadPad) { const usedP = new Set(); Object.keys(S.pad).forEach((a) => { if (a !== 'reload') (S.pad[a] || []).forEach((b) => b != null && usedP.add(b)); }); S.pad.reload = [!usedP.has(4) ? 4 : null, null]; }
      // v119: LB abre la rueda de inventario. Si una acción usaba LB (antes «recargar» por defecto) se le busca otro botón libre, sin dejar a nadie sin controles
      { const defP = PAD_SCHEMES[0].pad;
        Object.keys(S.pad).forEach((a) => { if (Array.isArray(S.pad[a])) S.pad[a] = S.pad[a].map((v) => v === 4 ? null : v); });
        Object.keys(defP).forEach((a) => {
          if (S.pad[a] && S.pad[a].some((v) => v != null)) return;
          const used = new Set(); Object.keys(S.pad).forEach((o) => { if (o !== a) (S.pad[o] || []).forEach((b) => b != null && used.add(b)); });
          const pick = [defP[a][0], 5, 11, 10, 8].find((b) => b != null && !used.has(b) && !PAD_FIXED.includes(b));
          S.pad[a] = [pick == null ? null : pick, null];
        }); }
    }
  } catch (e) { S = defaults(); }

  const listeners = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const emit = () => { save(); decorate(); listeners.forEach((f) => { try { f(S); } catch (e) {} }); window.dispatchEvent(new CustomEvent('refugio:input', { detail: S })); };

  // ---------------- nombres de teclas y botones ----------------
  const KN = { ShiftLeft: 'Shift izq.', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl izq.', ControlRight: 'Ctrl der.', AltLeft: 'Alt', AltRight: 'Alt Gr', Space: 'Espacio', Enter: 'Enter', NumpadEnter: 'Intro (num.)', Tab: 'Tab',
    Backquote: 'º', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: '\'', Backslash: '\\', Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backspace: 'Retroceso', Delete: 'Supr', Insert: 'Insert', Home: 'Inicio', End: 'Fin', PageUp: 'Re Pág', PageDown: 'Av Pág',
    CapsLock: 'Bloq Mayús', MetaLeft: 'Win', MetaRight: 'Win', ContextMenu: 'Menú', Escape: 'Esc' };
  const label = (code) => {
    if (!code) return '—';
    if (KN[code]) return KN[code];
    return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
  };
  const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
  const PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'];
  const PS_RE = /playstation|dualshock|dualsense|054c|wireless controller|ps4|ps5/i;
  // «Xbox Wireless Controller» también contiene «wireless controller»: se mira primero si es Xbox para no confundirlo con PlayStation
  const XBOX_RE = /xbox|xinput|045e/i;
  // Mando activo: el último que se tocó; si no, uno con mapeo «standard» (Xbox primero); si no, el primero conectado.
  let lastPadIdx = -1;
  const connectedPad = () => {
    let list = [];
    try { list = Array.prototype.filter.call(navigator.getGamepads ? navigator.getGamepads() : [], (p) => p && p.connected); } catch (e) {}
    if (!list.length) return null;
    list.forEach((p) => { if (p.buttons.some((b) => b && b.pressed) || p.axes.some((v) => Math.abs(v) > 0.6)) lastPadIdx = p.index; });
    return list.find((p) => p.index === lastPadIdx) || list.find((p) => p.mapping === 'standard' && XBOX_RE.test(p.id || '')) || list.find((p) => p.mapping === 'standard') || list[0];
  };
  const padStyle = () => {
    if (S.icons === 'xbox' || S.icons === 'ps') return S.icons;
    const p = connectedPad(), id = p ? (p.id || '') : '';
    return p && !XBOX_RE.test(id) && PS_RE.test(id) ? 'ps' : 'xbox';
  };
  const padName = (i) => (i == null || i < 0) ? '—' : ((padStyle() === 'ps' ? PS : XB)[i] || ('B' + i));
  // glifo en HTML (círculo de color, estilo mando)
  const glyph = (i) => (i == null || i < 0) ? '<i class="pg none">—</i>' : '<i class="pg ' + padStyle() + ' b' + i + '">' + padName(i) + '</i>';
  const keycap = (code) => '<kbd class="kc">' + label(code) + '</kbd>';
  const stickGlyph = (side) => '<i class="pg stick">' + side + '</i>';

  // ---------------- consulta ----------------
  const kbOf = (a) => S.kb[a] || [];
  const padOf = (a) => S.pad[a] || [];
  const first = (a) => kbOf(a).find((c) => c) || null;
  const matches = (e, a) => !!e && (e.refugioAction === a || kbOf(a).includes(e.code));
  const down = (a, keys) => kbOf(a).some((c) => c && keys[c]);
  // dirección de navegación (teléfono, caja): flechas + teclas de movimiento + Tab
  const navDir = (e) => {
    if (e.code === 'ArrowUp' || matches(e, 'forward')) return 'up';
    if (e.code === 'ArrowDown' || matches(e, 'back') || e.code === 'Tab') return 'down';
    if (e.code === 'ArrowLeft' || matches(e, 'left')) return 'left';
    if (e.code === 'ArrowRight' || matches(e, 'right')) return 'right';
    return null;
  };
  // curva de respuesta del stick (v entre 0 y 1)
  const shape = (v) => {
    const a = Math.abs(v), s = v < 0 ? -1 : 1;
    switch (S.curve) {
      case 0: return v;
      case 2: return s * a * a * a * 1.25;
      case 3: return s * Math.sqrt(a);
      default: return s * a * a * 1.15;
    }
  };

  // ---------------- navegación por dirección (menús y celu con mando) ----------------
  // rects = getBoundingClientRect() de los controles, cur = índice del enfocado, dir = up|down|left|right.
  // Devuelve el índice del vecino en esa dirección (comparando bordes: un botón ancho no es «a la derecha» de sí mismo)
  // o -1 si no hay ninguno (quien llama sigue en orden). Arriba/abajo piden solaparse en columna; hacia arriba, sin vecino directo, se llega al encabezado.
  function pickDir(rects, cur, dir) {
    const c = rects[cur], cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    const run = (strict) => {
      // v80: primero la FILA/COLUMNA más cercana en esa dirección, y dentro de ella el control más alineado
      // (antes un botón ancho de abajo le ganaba a los dos botones de la fila siguiente, que quedan corridos a los lados)
      const cand = [];
      rects.forEach((r, k) => {
        if (k === cur || !r.width) return;
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        let along, across;
        if (dir === 'down' || dir === 'up') {
          if (dir === 'down' ? r.top < c.bottom - 8 : r.bottom > c.top + 8) return;
          if (strict && !(r.left < c.right && r.right > c.left)) return;
          along = dir === 'down' ? r.top - c.bottom : c.top - r.bottom; across = Math.abs(x - cx);
        } else {
          if (dir === 'right' ? r.left < c.right - 8 : r.right > c.left + 8) return;
          along = dir === 'right' ? r.left - c.right : c.left - r.right; across = Math.abs(y - cy);
        }
        cand.push({ k, along: Math.max(0, along), across });
      });
      if (!cand.length) return -1;
      const near = Math.min(...cand.map((o) => o.along));
      let best = -1, bestAcross = Infinity;
      // empate (±6 px): gana el primero, o sea el de la izquierda
      cand.forEach((o) => {
        if (o.along <= near + 24 && o.across < bestAcross - 6) { bestAcross = o.across; best = o.k; }
      });
      return best;
    };
    const s = run(true);
    return s >= 0 ? s : (dir === 'up' ? run(false) : -1);
  }

  // ---------------- cambios ----------------
  // asigna una tecla (kind 'kb') o un botón (kind 'pad'). Si ya estaba en otra acción, se intercambian.
  function setSlot(kind, action, slot, value) {
    const map = kind === 'kb' ? S.kb : S.pad;
    if (!map[action]) map[action] = [null, null];
    const old = map[action][slot] == null ? null : map[action][slot];
    let swapped = null;
    if (value != null) {
      Object.keys(map).forEach((o) => map[o].forEach((v, j) => {
        if (v === value && !(o === action && j === slot)) { map[o][j] = old; swapped = o; }
      }));
    }
    map[action][slot] = value;
    if (kind === 'kb') S.kscheme = 'custom'; else S.scheme = 'custom';
    emit();
    return swapped;
  }
  function resetAction(kind, action) {
    const src = kind === 'kb' ? (KB_SCHEMES[0].kb) : (PAD_SCHEMES[0].pad);
    if (!src[action]) return;
    const map = kind === 'kb' ? S.kb : S.pad;
    map[action] = clone(src[action]);
    // evita duplicados con el resto
    map[action].forEach((v, j) => { if (v != null) Object.keys(map).forEach((o) => map[o].forEach((w, k) => { if (w === v && !(o === action && k === j)) map[o][k] = null; })); });
    if (kind === 'kb') S.kscheme = 'custom'; else S.scheme = 'custom';
    emit();
  }
  function applyKbScheme(id) { const s = KB_SCHEMES.find((x) => x.id === id) || KB_SCHEMES[0]; S.kb = clone(s.kb); S.kscheme = s.id; emit(); }
  function applyPadScheme(id) { const s = PAD_SCHEMES.find((x) => x.id === id) || PAD_SCHEMES[0]; S.pad = clone(s.pad); S.swap = s.swap; S.scheme = s.id; emit(); }
  function set(key, value) { S[key] = value; if (key === 'swap') S.scheme = 'custom'; emit(); }
  function resetPadLook() { const d = defaults(); ['padH', 'padV', 'accel', 'dead', 'mdead', 'autoRun', 'curve', 'invY', 'invX'].forEach((k) => { S[k] = d[k]; }); emit(); }
  function resetAll() { S = defaults(); emit(); }

  // ---------------- captura de la próxima tecla / botón ----------------
  let capCancel = null;
  const api = {};
  function capture(kind, cb) {
    cancelCapture();
    api.capturing = true;
    let raf = 0, done = false;
    const finish = (v) => {
      if (done) return; done = true;
      window.removeEventListener('keydown', onKey, true); cancelAnimationFrame(raf);
      capCancel = null;
      setTimeout(() => { api.capturing = false; }, 120);
      if (api.consumePad) api.consumePad();            // v81: el botón recién asignado no cuenta como pulsación nueva
      cb(v);
    };
    const onKey = (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') return finish(undefined);
      if (e.code === 'Backspace' || e.code === 'Delete') return finish(null);       // borra ese hueco
      if (kind === 'key') finish(e.code);
    };
    window.addEventListener('keydown', onKey, true);
    if (kind === 'pad') {
      let armed = false;
      const tick = () => {
        raf = requestAnimationFrame(tick);
        const gp = connectedPad(); if (!gp) return;
        const pressed = []; gp.buttons.forEach((b, i) => { if (b && (b.pressed || b.value > 0.5)) pressed.push(i); });
        if (!armed) { if (!pressed.length) armed = true; return; }       // primero esperamos que suelte todo
        if (pressed.length) { const i = pressed[0]; finish(PAD_FIXED.includes(i) ? undefined : i); }
      };
      tick();
    }
    capCancel = () => finish(undefined);
  }
  function cancelCapture() { if (capCancel) capCancel(); }

  // ---------------- textos que dependen de los controles ----------------
  function decorate() {
    document.querySelectorAll('[data-bind]').forEach((el) => { el.textContent = label(first(el.dataset.bind)); });
    document.querySelectorAll('[data-padbind]').forEach((el) => { const b = padOf(el.dataset.padbind).find((x) => x != null); el.textContent = padName(b == null ? -1 : b); });
  }
  document.addEventListener('DOMContentLoaded', decorate);
  if (document.readyState !== 'loading') decorate();
  window.addEventListener('gamepadconnected', decorate);

  // ---------------- v80 · dispositivo activo: UNA sola fuente de verdad (teclado+ratón / mando / táctil) ----------------
  // body recibe dev-key | dev-pad | dev-touch (el CSS oculta las pistas del otro dispositivo) y se emite «refugio:device».
  let device = (window.matchMedia && matchMedia('(pointer: coarse)').matches && ('ontouchstart' in window)) ? 'touch' : 'key';
  const applyDeviceClass = () => { const b = document.body; if (!b) return; b.classList.remove('dev-key', 'dev-pad', 'dev-touch'); b.classList.add('dev-' + device); };
  const setDevice = (d) => {
    if (d === device) { applyDeviceClass(); return; }
    device = d; applyDeviceClass(); decorate();
    window.dispatchEvent(new CustomEvent('refugio:device', { detail: d }));
  };
  document.addEventListener('DOMContentLoaded', applyDeviceClass); if (document.body) applyDeviceClass();
  window.addEventListener('keydown', (e) => { if (e.isTrusted) setDevice('key'); }, true);      // las teclas sintéticas del mando (isTrusted=false) no cuentan
  window.addEventListener('pointerdown', (e) => setDevice(e.pointerType === 'touch' ? 'touch' : 'key'), true);
  let mvSum = 0, mvAt = 0;
  window.addEventListener('mousemove', (e) => { const n = performance.now(); if (n - mvAt > 300) mvSum = 0; mvAt = n; mvSum += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (mvSum > 14) { mvSum = 0; setDevice('key'); } }, true);
  let padRaf = 0;
  const padPoll = () => { const gp = connectedPad(); if (gp && (gp.buttons.some((b) => b && b.pressed) || gp.axes.some((v) => Math.abs(v) > 0.6))) setDevice('pad'); };
  const padLoop = () => { padPoll(); padRaf = requestAnimationFrame(padLoop); };      // solo corre mientras haya un mando conectado
  window.addEventListener('gamepadconnected', () => { if (!padRaf) padLoop(); });
  window.addEventListener('gamepaddisconnected', () => { if (!connectedPad()) { cancelAnimationFrame(padRaf); padRaf = 0; if (device === 'pad') setDevice('key'); } });
  if (connectedPad()) padLoop();

  // controles fijos (no reasignables) y su texto por dispositivo
  const FIXED = {
    fire: { kb: 'Clic izq.', pad: 7 }, aim: { kb: 'Clic der.', pad: 6 }, pause: { kb: 'Esc', pad: 9 },
    confirm: { kb: 'Enter', pad: 0 }, look: { kb: 'Ratón', pad: 'R' }, menuBack: { kb: 'Esc', pad: 'cancel' },
    resume: { kb: 'P', pad: 9 }, restart: { kb: 'Enter', pad: 0 }, skip: { kb: 'Esc', pad: 'cancel' },   // v83
  };
  const knownAct = (a) => !!FIXED[a] || ACTIONS.some((x) => x.id === a);
  // texto plano de una acción para el dispositivo activo (o el indicado): «E», «A», «Esc», «✋»…
  function keyText(act, d) {
    d = d || device; const f = FIXED[act];
    if (d === 'touch') return act === 'interact' ? '✋' : act === 'phone' ? '📱' : (f ? '' : label(first(act)));
    if (d === 'pad') {
      if (f) { if (f.pad === 'cancel') return padName(padOf('cancel').find((x) => x != null) ?? 1); return typeof f.pad === 'number' ? padName(f.pad) : 'Stick der.'; }
      const b = padOf(act).find((x) => x != null); return b == null ? '—' : padName(b);
    }
    return f ? f.kb : label(first(act));
  }
  // HTML (keycap o glifo de mando) de una acción para el dispositivo activo
  function keyHtmlFor(act, d) {
    d = d || device; const f = FIXED[act];
    if (d === 'touch') return f ? '' : (act === 'interact' ? '<span class="kc">✋</span>' : '<span class="kc">' + keyText(act, 'touch') + '</span>');
    if (d === 'pad') {
      if (f && f.pad === 'R') return stickGlyph('R');
      if (f && f.pad === 'cancel') return glyph(padOf('cancel').find((x) => x != null) ?? 1);
      if (f) return glyph(f.pad);
      const b = padOf(act).find((x) => x != null); return glyph(b == null ? -1 : b);
    }
    return f ? '<kbd class="kc">' + f.kb + '</kbd>' : keycap(first(act));
  }
  // «Mantené {run} para correr» → texto del dispositivo activo; fillHtml → con keycaps/glifos
  const fill = (s) => String(s).replace(/\{(\w+)\}/g, (m, a) => knownAct(a) ? keyText(a) : m);
  const fillHtml = (s) => String(s).replace(/\{(\w+)\}/g, (m, a) => knownAct(a) ? keyHtmlFor(a) : m);

  // v83 · bindTpl(el, '{interact} Abrir'): el texto se redibuja solo al cambiar de dispositivo o de asignación
  const tplEls = new Set();
  const renderTpl = () => tplEls.forEach((el) => { if (!el.isConnected) { tplEls.delete(el); return; } const h = fillHtml(el.dataset.tpl); if (el.__t !== h) { el.__t = h; el.innerHTML = h; } });
  const bindTpl = (el, tpl) => { if (!el) return; el.dataset.tpl = tpl; tplEls.add(el); el.__t = undefined; renderTpl(); };
  window.addEventListener('refugio:device', renderTpl); window.addEventListener('refugio:input', renderTpl);

  Object.assign(api, {
    bindTpl, renderTpl, ACTIONS, MOVE, KB_SCHEMES, PAD_SCHEMES, PAD_FIXED, CURVES, XB, PS,
    get state() { return S; }, capturing: api.capturing || false,
    defaults, label, padName, padStyle, glyph, keycap, stickGlyph,
    kbOf, padOf, first, matches, down, navDir, shape,
    setSlot, resetAction, applyKbScheme, applyPadScheme, set, resetPadLook, resetAll,
    capture, cancelCapture, decorate, on: (f) => listeners.push(f), connectedPad, pickDir,
    device: () => device, setDevice, keyText, keyHtmlFor, fill, fillHtml, FIXED,
    // texto corto para los carteles «[E] Agarrar»: tecla, botón del mando o ✋ en el celular
    // HTML de la tecla (o del botón del mando) que corresponde a una acción: keycap, glifo de mando o ✋ en el celular
    keyHtml(act, usingPad, touch) {
      if (touch && act === 'interact') return '<span class="kc">✋</span>';
      if (usingPad) { const b = (padOf(act) || []).find((x) => x != null); return glyph(b == null ? -1 : b); }
      return keycap(first(act));
    },
    promptKey(usingPad, touch) { if (touch) return '✋'; if (usingPad) return padName((padOf('interact').find((x) => x != null) ?? 0)); return label(first('interact')); },
  });
  window.INPUT = api;
})();
// v81 · CONSUMO CENTRALIZADO DE ENTRADA — una pulsación la atiende UNA sola capa.
// Mando: al abrir o cerrar el menú (o terminar de reasignar un botón) lo que esté apretado en ese instante queda «consumido»:
//        nadie lo ve (ni el menú ni el juego) hasta que se suelte. Todos los lectores del mando usan INPUT.padOn().
// Teclado: la capa dueña de la tecla se decide UNA vez, al empezar el evento (fase de captura de window); mientras el menú
//        esté abierto, los oyentes del juego (INPUT.uiKey(e)) ignoran esa tecla, aunque el propio menú se cierre durante el evento.
(() => {
  'use strict';
  const I = window.INPUT; if (!I) return;
  const held = new Set();                                         // botones del mando consumidos hasta que se suelten
  const isOn = (gp, i) => !!(gp && gp.buttons && gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  I.consumePad = () => { const gp = I.connectedPad(); if (!gp) return; gp.buttons.forEach((b, i) => { if (isOn(gp, i)) held.add(i); }); };
  I.padOn = (gp, i) => {                                          // ¿está apretado Y nadie lo consumió?
    if (i == null || i < 0) return false;
    if (!isOn(gp, i)) { held.delete(i); return false; }
    return !held.has(i);
  };
  (function prune() {                                             // un botón consumido se libera apenas se suelta
    requestAnimationFrame(prune);
    if (!held.size) return;
    const gp = I.connectedPad(); held.forEach((i) => { if (!isOn(gp, i)) held.delete(i); });
  })();

  const uiOwner = () => {
    const m = document.getElementById('menu'); if (m && !m.classList.contains('closed')) return 'menu';
    const n = document.getElementById('intro'); if (n && !n.hidden) return 'intro';
    return '';
  };
  window.addEventListener('keydown', (e) => { if (e.__ui === undefined) e.__ui = uiOwner(); }, true);
  I.uiKey = (e) => !!(e && (e.__ui !== undefined ? e.__ui : uiOwner()));
})();
