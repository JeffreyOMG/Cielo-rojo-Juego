// ═══ MOTOR · input · 01/03 ═══ contiene: KEY, ACTIONS, MOVE, KB_SCHEMES, PAD_SCHEMES, PAD_FIXED, CURVES, clone ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
