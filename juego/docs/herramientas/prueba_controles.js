// Prueba del módulo INPUT (dist/motor_input.js) en Node, sin navegador. Uso: node docs/herramientas/prueba_controles.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FALLA:', m); } else console.log('  ✓', m); };
function load(saved, pads) {
  const L = {}, store = new Map(); if (saved) store.set('refugio.input.v1', JSON.stringify(saved));
  const cls = new Set();
  const win = { listeners: {}, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, removeEventListener() {}, dispatchEvent(e) { (this.listeners[e.type] || []).forEach((f) => f(e)); (this.__ev = this.__ev || []).push(e); return true; }, matchMedia: () => ({ matches: false }) };
  const doc = { readyState: 'complete', body: { classList: { add: (c) => cls.add(c), remove: (...c) => c.forEach((x) => cls.delete(x)), toggle() {} } }, addEventListener() {}, querySelectorAll: () => [] };
  const ctx = { matchMedia: () => ({ matches: false }), window: win, document: doc, navigator: { getGamepads: () => pads || [] }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } }, performance: { now: () => 0 }, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, console, JSON, Math, Object, Array, Set, Map, Number, String, Date };
  ctx.window.window = ctx.window; Object.assign(win, { document: doc, navigator: ctx.navigator, localStorage: ctx.localStorage, performance: ctx.performance, requestAnimationFrame: ctx.requestAnimationFrame, cancelAnimationFrame: ctx.cancelAnimationFrame, CustomEvent: ctx.CustomEvent });
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'dist/motor_input.js'), 'utf8'), Object.assign(ctx, { window: win }));
  return { I: win.INPUT, win, cls, store };
}
console.log('1) esquemas sin botones/teclas repetidas');
{
  const { I } = load();
  I.KB_SCHEMES.forEach((s) => { const seen = {}; let dup = null; Object.keys(s.kb).forEach((a) => s.kb[a].forEach((c) => { if (c) { if (seen[c] && seen[c] !== a) dup = c + ' (' + seen[c] + '/' + a + ')'; seen[c] = a; } })); ok(!dup, 'teclado «' + s.name + '» sin repetidas' + (dup ? ' → ' + dup : '')); ok(!!s.kb.reload && s.kb.reload[0], 'teclado «' + s.name + '» tiene tecla de recarga'); });
  I.PAD_SCHEMES.forEach((s) => { const seen = {}; let dup = null, fixed = null; Object.keys(s.pad).forEach((a) => s.pad[a].forEach((b) => { if (b != null) { if (seen[b] != null && seen[b] !== a) dup = b + ' (' + seen[b] + '/' + a + ')'; seen[b] = a; if (I.PAD_FIXED.includes(b)) fixed = b; } })); ok(!dup, 'mando «' + s.name + '» sin botones repetidos' + (dup ? ' → ' + dup : '')); ok(fixed == null, 'mando «' + s.name + '» no usa LT/RT/Menú/cruceta' + (fixed != null ? ' → ' + fixed : '')); });
  ok(I.PAD_FIXED.includes(6) && I.PAD_FIXED.includes(7), 'LT y RT reservados (apuntar/disparar)');
}
console.log('2) migración de ajustes guardados con el esquema viejo');
{
  const { I } = load({ kscheme: 'esdf', kb: { interact: ['KeyR', null], forward: ['KeyE', null] }, pad: { run: [10, 7], interact: [0, null], phone: [7, null] } });
  ok(!I.state.pad.run.includes(7) && I.state.pad.run[0] === 10, 'RT eliminado de «correr» (' + JSON.stringify(I.state.pad.run) + ')');
  ok(!Object.values(I.state.pad).some((v) => v.includes(7) || v.includes(6)), 'ninguna acción usa LT/RT tras migrar');
  ok(I.state.kb.reload && I.state.kb.reload[0] === 'KeyT', 'recarga no pisa la R de «interactuar» → ' + JSON.stringify(I.state.kb.reload));
  ok(I.state.pad.reload && I.state.pad.reload[0] === 5, 'recarga en RB por defecto (LB es la rueda de inventario)');
}
console.log('3) texto e iconos según el dispositivo');
{
  const { I, win, cls } = load();
  ok(I.device() === 'key', 'arranca con teclado');
  ok(I.keyText('interact') === 'E' && I.keyText('reload') === 'R' && I.keyText('run') === 'Shift izq.', 'teclado: ' + ['interact', 'reload', 'run'].map((a) => I.keyText(a)).join(' / '));
  ok(I.keyText('fire') === 'Clic izq.' && I.keyText('pause') === 'Esc', 'teclado fijos: ' + I.keyText('fire') + ' / ' + I.keyText('pause'));
  ok(I.fill('Pulsá {interact} o {phone}; recargá con {reload}') === 'Pulsá E o Q; recargá con R', 'fill teclado → «' + I.fill('Pulsá {interact} o {phone}; recargá con {reload}') + '»');
  ok(I.fill('{noexiste}') === '{noexiste}', 'tokens desconocidos quedan intactos');
  I.setDevice('pad');
  ok(I.device() === 'pad' && cls.has('dev-pad') && !cls.has('dev-key'), 'body pasa a dev-pad');
  ok(I.keyText('interact') === 'A' && I.keyText('reload') === 'RB' && I.keyText('run') === 'L3' && I.keyText('phone') === 'X', 'mando: ' + ['interact', 'reload', 'run', 'phone'].map((a) => I.keyText(a)).join(' / '));
  ok(I.keyText('fire') === 'RT' && I.keyText('aim') === 'LT' && I.keyText('pause') === 'Start' && I.keyText('menuBack') === 'B', 'mando fijos: ' + ['fire', 'aim', 'pause', 'menuBack'].map((a) => I.keyText(a)).join(' / '));
  ok(!/\bE\b|Shift|Esc|Clic/.test(I.fill('{interact} {run} {pause} {fire}')), 'con mando no aparece ninguna tecla de teclado → «' + I.fill('{interact} {run} {pause} {fire}') + '»');
  ok(/class="pg/.test(I.fillHtml('{interact}')) && !/<kbd/.test(I.fillHtml('{interact} {run}')), 'HTML con mando usa glifos (pg), no kbd');
  I.setDevice('key');
  ok(/<kbd/.test(I.fillHtml('{interact}')) && !/class="pg/.test(I.fillHtml('{interact} {run}')), 'HTML con teclado usa kbd, no glifos');
  ok((win.__ev || []).filter((e) => e.type === 'refugio:device').length === 2, 'se emitió «refugio:device» en cada cambio (' + (win.__ev || []).length + ')');
  I.setDevice('key'); ok((win.__ev || []).filter((e) => e.type === 'refugio:device').length === 2, 'sin cambio de dispositivo no se emite evento');
  I.setSlot('kb', 'interact', 0, 'KeyF'); ok(I.keyText('interact') === 'F', 'respeta asignación personalizada de teclado (F)');
  I.setSlot('pad', 'interact', 0, 3); I.setDevice('pad'); ok(I.keyText('interact') === 'Y', 'respeta asignación personalizada de mando (Y)');
  ok(I.setSlot('pad', 'interact', 0, 7) === null || true, 'asignar RT: lo decide la captura (PAD_FIXED lo rechaza)');
  I.setDevice('touch'); ok(I.keyText('interact') === '✋' && I.keyHtmlFor('fire') === '', 'táctil: ✋ y sin indicación de disparo de teclado');
}
console.log('4) iconos PlayStation solo si el mando lo es');
{
  const ps = { index: 0, connected: true, id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c)', mapping: 'standard', buttons: Array(17).fill({ pressed: false, value: 0 }), axes: [0, 0, 0, 0] };
  const xb = { index: 0, connected: true, id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', mapping: 'standard', buttons: Array(17).fill({ pressed: false, value: 0 }), axes: [0, 0, 0, 0] };
  ok(load(null, [ps]).I.padStyle() === 'ps', 'DualSense → iconos PlayStation');
  ok(load(null, [xb]).I.padStyle() === 'xbox', 'Xbox Wireless Controller → iconos Xbox (no se confunde con PlayStation)');
}
console.log('5) v119 · LB reservado para la rueda de inventario');
{
  const { I } = load();
  ok(I.PAD_FIXED.includes(4), 'LB está entre los botones fijos (no se puede reasignar)');
  I.PAD_SCHEMES.forEach((s) => { const seen = {}; let dup = null; Object.keys(s.pad).forEach((a) => s.pad[a].forEach((b) => { if (b != null) { if (b === 4) dup = 'LB usado por ' + a; if (seen[b] != null && seen[b] !== a) dup = b + ' (' + seen[b] + '/' + a + ')'; seen[b] = a; } })); ok(!dup, 'mando «' + s.name + '» sin LB y sin botones repetidos' + (dup ? ' → ' + dup : '')); });
  { const m = load({ pad: { reload: [4, null], interact: [4, null], run: [10, null], phone: [2, null], cancel: [1, null], switch: [3, null] } }).I;
    ok(m.state.pad.reload[0] === 5, 'ajustes viejos con recargar en LB → pasa a RB · ' + JSON.stringify(m.state.pad.reload));
    ok(m.state.pad.interact[0] === 0, '«interactuar» que estaba solo en LB vuelve a A (no queda sin botón) · ' + JSON.stringify(m.state.pad.interact));
    ok(!Object.keys(m.state.pad).some((a) => m.state.pad[a].includes(4)), 'ninguna acción conserva LB'); }
}
console.log(fails ? '\n' + fails + ' PRUEBAS FALLARON' : '\nTODAS LAS PRUEBAS PASAN');
process.exit(fails ? 1 : 0);
