// ═══ MOTOR · input · 03/03 ═══ contiene: resetAction, src, map, applyKbScheme, applyPadScheme, set, resetPadLook, resetAll ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
