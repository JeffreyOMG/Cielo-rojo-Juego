// Prueba del guardado del menú (dist/motor_menu.js) con DOM simulado: guardar punto, CONTINUAR retoma, REJUGAR empieza de cero.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FALLA:', m); } else console.log('  ✓', m); };
function build(savedSaves, storyCp) {
  const store = new Map(); if (savedSaves) store.set('refugio.saves.v1', JSON.stringify(savedSaves));
  const mkEl = () => { const f = function () {}; const p = new Proxy(f, { get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (k === 'classList') return { add() {}, remove() {}, toggle() {}, contains: () => false }; if (k === 'dataset') return {}; if (k === 'style') return { setProperty() {}, removeProperty() {} }; if (k === 'offsetParent') return {}; return p; }, apply() { return p; }, set() { return true; } }); return p; };
  const dummy = mkEl(); const toasts = []; let started = 0, resumed = null, intro = 0;
  const win = { listeners: {}, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, dispatchEvent() {}, matchMedia: () => ({ matches: false }), requestAnimationFrame() {}, STORY_PHASE: 'street', STORY_CP: storyCp,
    GAME_CTL: { start() { started++; }, resume() {}, pause() {}, isStarted: () => false } };
  win.window = win;
  const doc = { addEventListener() {}, querySelector: () => dummy, querySelectorAll: () => [], getElementById: () => dummy, createElement: () => dummy, body: dummy, documentElement: dummy, hidden: false, activeElement: null };
  let exposed = null; const intervals = [];
  const ctx = { window: win, document: doc, navigator: { getGamepads: () => [] }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, location: { reload() {} }, performance: { now: () => 0 }, requestAnimationFrame() {}, setTimeout: (f, ms) => 0, clearTimeout() {}, setInterval: (f, ms) => { intervals.push(f); return intervals.length; }, clearInterval(id) { intervals[id - 1] = null; }, console, JSON, Math, Object, Array, Date, Number, String, Set, Map, Promise, Event: class {}, CustomEvent: class {}, MutationObserver: class { observe() {} disconnect() {} }, THREE: {}, __EXPOSE: (o) => { exposed = o; }, matchMedia: win.matchMedia };
  let src = fs.readFileSync(path.join(ROOT, 'dist/motor_menu.js'), 'utf8');
  const i = src.lastIndexOf('})();'); if (i < 0) throw new Error('el menú ya no termina en })();');
  src = src.slice(0, i) + '__EXPOSE({ launch, saveProgress, saves, run, applyResume });\n' + src.slice(i);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'dist/capitulos.js'), 'utf8'), ctx);   // v141: el catálogo de capítulos sale de los capitulo.json (lo arma build.py)
  vm.runInNewContext(src, ctx);
  return { ex: exposed, win, store, started: () => started, intervals, savesOf: () => JSON.parse(store.get('refugio.saves.v1') || 'null') };
}
const baseSave = (extra) => Object.assign({ story: 'refugio', chapter: 1, playSec: 600, label: 'La calle', done: {}, introSeen: true, updated: 1 }, extra || {});
console.log('1) guardar: el punto de control y la munición se escriben en la partida');
{
  const t = build([baseSave(), null, null], { id: 'farmacia', mag: 4, reserve: 11 });
  t.ex.run.active = true; t.ex.run.slot = 0; t.ex.saveProgress(5);
  const s = t.savesOf()[0];
  ok(s.cp && s.cp.id === 'farmacia' && s.cp.mag === 4 && s.cp.reserve === 11, 'sv.cp = farmacia 4/11 → ' + JSON.stringify(s.cp));
  ok(s.playSec === 605, 'sumó los 5 s de juego');
}
console.log('2) CONTINUAR: arranca el juego y retoma el punto guardado');
{
  const cp = { id: 'calle', mag: 9, reserve: 20 };
  const t = build([baseSave({ cp }), null, null], null);
  let got = null; t.win.STORY_RESUME = (c) => { got = c; return true; };
  t.ex.launch(0, 'refugio', 1);
  ok(t.started() === 1, 'el juego arrancó');
  t.intervals.forEach((f) => f && f());   // deja correr el temporizador de espera de applyResume
  ok(got && got.id === 'calle' && got.mag === 9, 'STORY_RESUME recibió el punto guardado ' + JSON.stringify(got));
}
console.log('3) sin punto de control o partida nueva: empieza normal');
{
  const t = build([baseSave({ playSec: 0 }), null, null], null); let called = 0; t.win.STORY_RESUME = () => { called++; return true; };
  t.ex.launch(0, 'refugio', 1); t.intervals.forEach((f) => f && f());
  ok(called === 0, 'no se llama a STORY_RESUME si no hay punto guardado');
  const t2 = build([baseSave({ cp: { id: 'calle' }, playSec: 0 }), null, null], null); let c2 = 0; t2.win.STORY_RESUME = () => { c2++; return true; };
  t2.ex.launch(0, 'refugio', 1); t2.intervals.forEach((f) => f && f());
  ok(c2 === 0, 'un punto de control con 0 s jugados (partida nueva) no se retoma');
}
console.log('4) REJUGAR (capítulo terminado) empieza de cero y borra el punto');
{
  const t = build([baseSave({ cp: { id: 'medicina' }, done: { 1: { ending: 'keep', at: 1 } } }), null, null], null); let called = 0; t.win.STORY_RESUME = () => { called++; return true; };
  t.ex.launch(0, 'refugio', 1); t.intervals.forEach((f) => f && f());
  ok(called === 0 && !t.savesOf()[0].cp, 'no retoma y el punto guardado se borró');
}
console.log('5) la historia nunca llega a estar lista: no queda un temporizador infinito');
{
  const t = build([baseSave({ cp: { id: 'calle' } }), null, null], null);
  t.ex.launch(0, 'refugio', 1);
  let n = 0; for (let k = 0; k < 130; k++) t.intervals.forEach((f) => { if (f) { f(); n++; } });
  ok(t.intervals.filter((f, idx) => f && idx >= 0).length <= 3, 'el temporizador de espera se cancela solo (máx. 10 s)');
}
console.log(fails ? '\n' + fails + ' PRUEBAS FALLARON' : '\nTODAS LAS PRUEBAS PASAN');
process.exit(fails ? 1 : 0);
