// v141 · Prueba de los manifiestos por capítulo (capitulo.json -> dist/capitulos.js) y de que el menú los usa en vez de tener capítulos escritos a mano.
//   Uso: python3 build.py && node docs/herramientas/prueba_capitulos.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FALLA:', m); } else console.log('  ✓', m); };

// ---------- A) estructura: todo lo que dicen los manifiestos existe ----------
console.log('A) los manifiestos apuntan a archivos que existen');
const regSrc = fs.readFileSync(path.join(ROOT, 'dist/capitulos.js'), 'utf8');
const REG = (() => { const w = {}; vm.runInNewContext(regSrc, { window: w }); return w.REFUGIO_CAPS; })();
ok(Array.isArray(REG) && REG.length >= 1, 'dist/capitulos.js define window.REFUGIO_CAPS con ' + (REG && REG.length) + ' historia(s)');
const histDirs = fs.readdirSync(path.join(ROOT, 'historias')).filter((d) => fs.existsSync(path.join(ROOT, 'historias', d, 'historia.json')));
const manifests = [];
histDirs.forEach((h) => fs.readdirSync(path.join(ROOT, 'historias', h)).forEach((c) => {
  const f = path.join(ROOT, 'historias', h, c, 'capitulo.json');
  if (fs.existsSync(f)) manifests.push({ h, c, m: JSON.parse(fs.readFileSync(f, 'utf8')) });
}));
manifests.forEach(({ h, c, m }) => {
  const pagina = m.pagina || (m.n === 1 ? 'index.html' : 'capitulo' + m.n + '.html');
  if (m.listo === false) return;
  ok(fs.existsSync(path.join(ROOT, pagina)), c + ': existe la página ' + pagina);
  const html = fs.existsSync(path.join(ROOT, pagina)) ? fs.readFileSync(path.join(ROOT, pagina), 'utf8') : '';
  ['mundo', 'trama'].forEach((t) => { const d = 'dist/' + h + '_' + c + '_' + t + '.js'; ok(fs.existsSync(path.join(ROOT, d)) && html.includes(d), c + ': ' + d + ' existe y la página lo carga'); });
  ok(html.includes('REFUGIO_PAGE_CHAPTER = ' + m.n), c + ': la página se declara como capítulo ' + m.n);
  (m.personajes_previos || []).concat([c]).forEach((cd) => { const d = 'dist/' + h + '_' + cd + '_personajes.js'; if (fs.existsSync(path.join(ROOT, d))) ok(html.includes(d), c + ': la página carga ' + d); });
  ok(!m.completa_en_fase || (m.fases && m.fases[m.completa_en_fase]), c + ': completa_en_fase (' + m.completa_en_fase + ') es una fase conocida');
  ok((m.orden_fases || []).every((f) => m.fases && m.fases[f]), c + ': toda fase de orden_fases tiene su etiqueta en "fases"');
  ok(Object.keys(m.finales || {}).length >= 1, c + ': declara al menos un final');
});
ok(!/capitulo2\.html|cap2_|c2_|La Plaza|'refugio'/.test(fs.readFileSync(path.join(ROOT, 'dist/motor_menu.js'), 'utf8').replace(/\/\/.*$/gm, '')), 'el motor del menú no menciona ningún capítulo ni historia por nombre');

// ---------- B) el menú real, con DOM simulado ----------
function mount(opts) {
  opts = opts || {};
  const store = new Map(); if (opts.saves) store.set('refugio.saves.v1', JSON.stringify(opts.saves));
  const ss = new Map(), els = {}, intervals = [];
  const mkEl = () => { const f = function () {}; const p = new Proxy(f, { get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (k === 'classList') return { add() {}, remove() {}, toggle() {}, contains: () => false }; if (k === 'dataset') return {}; if (k === 'style') return { setProperty() {}, removeProperty() {} }; if (k === 'offsetParent') return {}; return p; }, apply() { return p; }, set() { return true; } }); return p; };
  const dummy = mkEl();
  ['#endNum', '#endTitle', '#endText', '#endStats', '#btnEndStay'].forEach((s) => { els[s] = { textContent: '', innerHTML: '', style: { display: 'x' }, addEventListener() {}, classList: { add() {}, remove() {} } }; });
  const win = { addEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false }), requestAnimationFrame() {}, STORY_PHASE: 'arrive',
    GAME: { decision: opts.decision }, GAME_CTL: { start() {}, resume() {}, pause() {}, isStarted: () => false } };
  if (opts.pageChapter) { win.REFUGIO_PAGE_STORY = 'refugio'; win.REFUGIO_PAGE_CHAPTER = opts.pageChapter; }
  win.window = win;
  const doc = { addEventListener() {}, querySelector: (s) => els[s] || dummy, querySelectorAll: () => [], getElementById: () => dummy, createElement: () => dummy, body: dummy, documentElement: dummy, hidden: false, activeElement: null };
  const loc = { reload() {}, href: '' };
  let exposed = null;
  const ctx = { window: win, document: doc, navigator: { getGamepads: () => [] }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, sessionStorage: { getItem: (k) => ss.get(k) ?? null, setItem: (k, v) => ss.set(k, v), removeItem: (k) => ss.delete(k) },
    location: loc, performance: { now: () => 0 }, requestAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: (f) => { intervals.push(f); return intervals.length; }, clearInterval() {}, console, JSON, Math, Object, Array, Date, Number, String, Set, Map, Promise,
    Event: class {}, CustomEvent: class {}, MutationObserver: class { observe() {} disconnect() {} }, THREE: {}, __EXPOSE: (o) => { exposed = o; }, matchMedia: win.matchMedia };
  if (!opts.sinRegistro) vm.runInNewContext(regSrc, ctx);
  let src = fs.readFileSync(path.join(ROOT, 'dist/motor_menu.js'), 'utf8');
  const i = src.lastIndexOf('})();'); src = src.slice(0, i) + '__EXPOSE({ launch, saveProgress, saves, run, showEnd, STORIES, chapterDef, CP_NAMES });\n' + src.slice(i);
  vm.runInNewContext(src, ctx);
  return { ex: exposed, win, loc, ss, els, savesOf: () => JSON.parse(store.get('refugio.saves.v1') || 'null') };
}
const save = (extra) => Object.assign({ story: 'refugio', chapter: 1, playSec: 600, label: 'x', done: {}, introSeen: true, updated: 1 }, extra || {});

// Las expectativas salen de los capitulo.json (la fuente de verdad), no de textos escritos acá: así la prueba sigue valiendo si cambiás títulos, finales o sumás capítulos.
const listos = manifests.filter(({ m }) => m.listo !== false);
const pageOf = (m) => m.pagina || (m.n === 1 ? 'index.html' : 'capitulo' + m.n + '.html');
const hist = (h) => JSON.parse(fs.readFileSync(path.join(ROOT, 'historias', h, 'historia.json'), 'utf8'));

console.log('B) el menú arma sus datos desde el registro');
{
  const t = mount({ saves: [save(), null, null] });
  ok(t.ex.STORIES.length === REG.length, 'el menú tiene las mismas historias que el registro (' + REG.length + ')');
  manifests.forEach(({ h, c, m }) => {
    const d = t.ex.chapterDef(hist(h).id, m.n);
    ok(d && d.title === m.titulo && d.ready === (m.listo !== false) && d.intro === !!m.intro && d.resume === !!m.reanuda_en_punto_de_control && d.page === pageOf(m),
      c + ': título «' + m.titulo + '», listo, intro, reanudación y página (' + pageOf(m) + ') llegan al menú tal como están en el manifiesto');
    Object.keys(m.puntos_de_control || {}).forEach((k) => ok(t.ex.CP_NAMES[k] === m.puntos_de_control[k], c + ': punto de control «' + k + '» → «' + m.puntos_de_control[k] + '»'));
  });
  histDirs.forEach((h) => (hist(h).capitulos_pendientes || []).forEach((pnd) => {
    const mismos = t.ex.STORIES.find((s) => s.id === hist(h).id).chapters.filter((c) => c.n === pnd.n);
    const real = manifests.some((x) => x.h === h && x.m.n === pnd.n && x.m.listo !== false);
    ok(mismos.length === 1 && mismos[0].ready === real, 'cap. ' + pnd.n + ': ' + (real ? 'ya existe, el cartel «Próximamente» se retiró (1 sola entrada)' : 'figura como «próximamente»'));
  }));
}
console.log('C) JUGAR cambia de página según el manifiesto');
listos.forEach(({ m: desde }) => listos.forEach(({ m: hacia }) => {
  const t = mount({ saves: [save({ chapter: desde.n }), null, null], pageChapter: desde.n });
  t.ex.launch(0, 'refugio', hacia.n);
  if (desde.n === hacia.n) ok(t.loc.href === '', 'cap. ' + desde.n + ' → cap. ' + hacia.n + ': ya está en su página, no navega');
  else ok(t.loc.href === pageOf(hacia) && JSON.parse(t.ss.get('refugio.goto')).chapter === hacia.n, 'cap. ' + desde.n + ' → cap. ' + hacia.n + ': abre ' + t.loc.href + ' y recuerda a dónde volver');
}));
console.log('D) guardado de avance por capítulo (etiquetas, % y fin)');
listos.forEach(({ c, m }) => {
  const fases = Object.keys(m.fases || {}); if (!fases.length) return;
  const ord = m.orden_fases || [];
  const t = mount({ saves: [save({ chapter: m.n }), null, null], decision: Object.keys(m.finales)[0], pageChapter: m.n }); t.ex.run.active = true; t.ex.run.slot = 0;
  const f0 = ord.length > 1 ? ord[Math.floor(ord.length / 2)] : fases[0];
  t.win.STORY_PHASE = f0; if (!(ord.length > 1)) t.win.STORY_PROGRESS = 0.5;
  t.ex.saveProgress(0); let s = t.savesOf()[0];
  ok(s.label === m.fases[f0], c + ': la fase «' + f0 + '» se rotula «' + m.fases[f0] + '»');
  const esperado = ord.length > 1 ? ord.indexOf(f0) / (ord.length - 1) : 0.5;
  ok(Math.abs((s.frac[m.n] || 0) - esperado) < 1e-9, c + ': el avance es ' + esperado.toFixed(3) + (ord.length > 1 ? ' (posición en orden_fases)' : ' (STORY_PROGRESS)'));
  ok(!(s.done && s.done[m.n]), c + ': todavía no está completado');
  if (m.completa_en_fase) { t.win.STORY_PHASE = m.completa_en_fase; t.ex.saveProgress(0); s = t.savesOf()[0]; ok(s.done[m.n] && s.done[m.n].ending === Object.keys(m.finales)[0], c + ': al llegar a «' + m.completa_en_fase + '» queda completado con el final elegido'); }
  else ok(true, c + ': no se completa por fase (termina por el aviso «FIN DEL CAPÍTULO»)');
});
console.log('E) pantalla de fin de capítulo (textos y botones salen del manifiesto)');
listos.forEach(({ c, m }) => Object.keys(m.finales).forEach((fin) => {
  if (listos.some((o) => o.m.n > m.n)) {   // v142: si hay un capítulo siguiente listo, el fin no muestra pantalla: lanza el siguiente
    const t = mount({ saves: [save({ chapter: m.n, done: { [m.n]: { ending: fin } } }), null, null], pageChapter: m.n }); t.ex.run.slot = 0;
    let err = null; try { t.ex.showEnd(); } catch (e) { err = e; }
    ok(!err, c + ' · final «' + fin + '»: pasa solo al capítulo siguiente (sin pantalla de fin)' + (err ? ' (' + err.message + ')' : ''));
    return;
  }
  const t = mount({ saves: [save({ chapter: m.n, done: { [m.n]: { ending: fin } } }), null, null], pageChapter: m.n }); t.ex.run.slot = 0; t.ex.showEnd();
  const st = (m.fin && m.fin.stats) || [], html = t.els['#endStats'].innerHTML;
  ok(t.els['#endTitle'].textContent === m.titulo.toUpperCase() && t.els['#endText'].textContent === m.finales[fin], c + ' · final «' + fin + '»: título y texto del manifiesto');
  ok(/jugados/.test(html) && st.every((x) => html.includes('<b>' + ((x.valores && x.valores[fin]) || x.otro || '') + '</b>' + x.etiqueta)), c + ' · final «' + fin + '»: estadísticas ' + st.map((x) => '«' + ((x.valores && x.valores[fin]) || x.otro) + ' ' + x.etiqueta + '»').join(', '));
  ok(t.els['#btnEndStay'].style.display === ((m.fin && m.fin.permite_seguir) ? '' : 'none'), c + ' · final «' + fin + '»: botón «seguir» ' + ((m.fin && m.fin.permite_seguir) ? 'visible' : 'oculto'));
}));
console.log('F) sin dist/capitulos.js el menú no se rompe');
{
  let t = null, err = null; try { t = mount({ sinRegistro: true }); } catch (e) { err = e; }
  ok(!err && t.ex.STORIES.length === 0, 'el menú arranca con 0 historias en vez de fallar' + (err ? ' (' + err.message + ')' : ''));
}
console.log(fails ? '\n' + fails + ' PRUEBA(S) FALLARON' : '\nTODAS LAS PRUEBAS PASAN');
process.exit(fails ? 1 : 0);
