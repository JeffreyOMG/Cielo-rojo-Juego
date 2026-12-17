// Prueba del inventario (trama/17_inventario) con un entorno simulado. Uso: node docs/herramientas/prueba_inventario.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const frag = fs.readFileSync(path.join(ROOT, 'historias/refugio/cap1_el_trebol/trama/17_inventario/01_inventario.js'), 'utf8');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FALLA:', m); } else console.log('  ✓', m); };

function make(opts) {
  const log = { flash: [], tones: 0, colliders: 0 };
  const els = {};
  const mkEl = () => { const e = { children: [], style: { setProperty() {} }, dataset: {}, className: '', innerHTML: '', textContent: '', appendChild(c) { this.children.push(c); }, removeChild(c) { this.children = this.children.filter((x) => x !== c); }, addEventListener() {}, querySelector(sel) { return els[sel] || (els[sel] = mkEl()); } }; return e; };
  const doc = { head: mkEl(), body: mkEl(), createElement: () => mkEl(), getElementById: (id) => (id === 'gunHud' ? els.gunHud : null), addEventListener(t, f) { (doc._l[t] = doc._l[t] || []).push(f); }, _l: {} };
  const win = { _l: {}, addEventListener(t, f) { (win._l[t] = win._l[t] || []).push(f); }, INPUT: { uiKey: () => false, device: () => 'key', connectedPad: () => null, padOn: () => false }, GAME_CTL: { isStarted: () => true }, VITALS: { hp: 40, st: 20, san: 50, exhausted: true } };
  win.window = win; if (opts && opts.pre) opts.pre(win);
  const raf = { cb: null };
  class V3 { }
  const THREE = {
    Group: class { constructor() { this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; this.rotation = { x: 0, y: 0, z: 0 }; this.children = []; this.visible = true; } add(c) { this.children.push(c); } remove(c) { this.children = this.children.filter((x) => x !== c); } },
    Mesh: class { constructor() { this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; this.rotation = { x: 0, y: 0, z: 0 }; this.visible = true; } },
    OctahedronGeometry: class { }, MeshBasicMaterial: class { },
  };
  const Toon = { box: () => new THREE.Group() };
  const player = { pos: { x: 0, y: 0, z: 12 }, yaw: 0, held: null, target: null, doorTarget: null, isActive: () => true, doAction() { log.base = (log.base || 0) + 1; } };
  const world = { colliders: [] };
  const G = { scene: new THREE.Group() };
  const src = `(function(){
    const setFlash = (v) => { window.__FLASHLIGHT = !!v; if (v) window.__TORCH_OWNED = true; LOG.flash.push(!!v); };
    const tone = () => { LOG.tones++; };
    const say = (a, b) => { (LOG.say = LOG.say || []).push([a, b]); };
    const GUN = { mag: 12, magMax: 12, reserve: 24 };
    ${frag}
    return { INV, foodCrates, FOOD_CRATES, GUN, invTick: () => 0 };
  })()`;
  const ctx = { window: win, document: doc, LOG: log, THREE, Toon, player, world, G, performance: { now: () => 5000 }, requestAnimationFrame: (f) => { raf.cb = f; }, setTimeout: (f) => 0, clearTimeout() {}, Math, Object, console };
  const api = vm.runInNewContext(src, ctx);
  const key = (code) => (win._l.keydown || []).forEach((f) => f({ code, repeat: false }));
  return { api, win, log, player, world, raf, key, els };
}

console.log('1) estado inicial');
{
  const { api, win, raf, world } = make();
  ok(win.__GUN_OUT === false, 'la pistola empieza guardada (__GUN_OUT=false)');
  ok(api.INV.sel === 'hand' && api.INV.pockets.every((v) => !v), 'mano libre y bolsillos vacíos');
  ok(api.foodCrates.length === 4 && world.colliders.length === 4, '4 cajas de comida con su colisión');
  raf.cb();
  ok(win.INV_PROMPT === '', 'lejos de las cajas no hay aviso');
}
console.log('2) linterna y pistola entran al inventario');
{
  const { api, win, raf, key, log } = make();
  win.__TORCH_OWNED = true; win.__FLASHLIGHT = true; raf.cb();
  ok(api.INV.hasTorch && api.INV.sel === 'torch', 'al recibir la linterna queda en la mano');
  key('Digit1'); ok(api.INV.sel === 'hand' && win.__FLASHLIGHT === false, '1 = mano libre y apaga la linterna');
  win.INV.torchKey(); ok(api.INV.sel === 'torch' && win.__FLASHLIGHT === true, 'L saca la linterna encendida');
  win.INV.torchKey(); ok(api.INV.sel === 'torch' && win.__FLASHLIGHT === false, 'L otra vez la apaga sin guardarla');
  win.__HAS_PISTOL = true; raf.cb();
  ok(api.INV.hasGun && win.__GUN_OUT === false, 'la pistola se guarda sin sacarla sola');
  key('Digit3'); ok(win.__GUN_OUT === true && api.INV.sel === 'gun', '3 saca la pistola');
  win.__FLASHLIGHT = false; key('Digit2'); ok(win.__GUN_OUT === false && win.__FLASHLIGHT === true, '2 guarda la pistola y prende la linterna (una sola cosa en la mano)');
  key('Digit4'); ok(api.INV.sel === 'torch', 'bolsillo vacío no se puede elegir');
}
console.log('3) cajas de comida y bolsillos (límite 2)');
{
  const { api, win, raf, player, key } = make();
  player.pos.x = -6.0; player.pos.z = 17.6; player.yaw = Math.PI / 2;   // frente a la caja 2 (mira hacia -x)
  raf.cb(); ok(/Revisar la caja/.test(win.INV_PROMPT), 'cerca de la caja aparece «[E] Revisar la caja»');
  player.doAction(); ok(api.foodCrates[1].opened, 'E la abre');
  raf.cb(); ok(/Tomar: Botella de agua/.test(win.INV_PROMPT), 'aviso para tomar lo primero');
  player.doAction(); ok(api.INV.pockets[0] === 'agua', 'E guarda el agua en el bolsillo 1');
  player.doAction(); ok(api.INV.pockets[1] === 'cereal', 'E guarda el cereal en el bolsillo 2');
  player.doAction(); ok(api.foodCrates[1].items.length === 1 && api.INV.pockets.filter(Boolean).length === 2, 'con los bolsillos llenos NO se puede tomar más (queda 1 en la caja)');
  raf.cb(); ok(/Bolsillos llenos/.test(win.INV_PROMPT), 'aviso «Bolsillos llenos»');
  key('Digit4'); ok(api.INV.sel === 'p0', '4 elige el bolsillo 1');
  key('KeyH'); ok(api.INV.pockets[0] === null && win.VITALS.st === 65 && win.VITALS.hp === 40, 'H come el agua: +45 energía');
  ok(api.INV.sel === 'hand' && win.VITALS.exhausted === false, 'vuelve a la mano libre y ya no está agotado');
  player.doAction(); ok(api.INV.pockets[0] === 'pan', 'liberado el bolsillo se puede tomar el pan');
}
console.log('4) la historia y los objetos tienen prioridad sobre las cajas');
{
  const { api, win, player, raf } = make();
  player.pos.x = -6.0; player.pos.z = 14.1; player.yaw = Math.PI / 2; raf.cb();
  win.STORY_PROMPT = '[E] Tomar la pistola'; player.doAction();
  ok(!api.foodCrates[0].opened && player.held === null, 'con un aviso de la historia activo la caja no se abre');
  win.STORY_PROMPT = ''; player.target = {}; player.doAction(); ok(!api.foodCrates[0].opened, 'si está agarrando un objeto tampoco');
  player.target = null; win.__CUTSCENE = true; player.doAction(); ok(!api.foodCrates[0].opened, 'ni en cinemáticas');
}
console.log('5) rueda estilo GTA V · teclado (mantener TAB, 8 casillas: pistola arriba, mano a la derecha, linterna arriba-izquierda)');
{
  const { api, win, raf, key, log } = make();
  win.__TORCH_OWNED = true; win.__FLASHLIGHT = true; raf.cb();
  const fire = (t, e) => (win._l[t] || []).forEach((f) => f(e));
  fire('keydown', { code: 'Tab', repeat: false, preventDefault() {} });
  ok(win.__INV_WHEEL === true, 'al abrir la rueda se levanta __INV_WHEEL (el juego frena movimiento y disparo)');
  let moved = 0; fire('mousemove', { movementX: 80, movementY: 0, stopImmediatePropagation() { moved++; } });   // hacia la derecha = mano libre
  ok(moved === 1, 'con la rueda abierta el mouse no llega a la cámara');
  fire('keyup', { code: 'Tab', preventDefault() {} });
  ok(api.INV.sel === 'hand' && win.__FLASHLIGHT === false && win.__INV_WHEEL === false, 'soltar TAB equipa lo apuntado (mano libre, linterna apagada) y baja __INV_WHEEL');
  let moved2 = 0; fire('mousemove', { movementX: 50, movementY: 0, stopImmediatePropagation() { moved2++; } });
  ok(moved2 === 0, 'cerrada la rueda el mouse vuelve a la cámara');
}
console.log('6) rueda estilo GTA V · mando (LB abre, stick elige, RB cambia pestaña, soltar LB equipa)');
{
  const { api, win, raf } = make();
  const pad = { buttons: [], axes: [0, 0, 0, 0] };
  win.INPUT.connectedPad = () => pad; win.INPUT.padOn = (gp, i) => !!gp.buttons[i]; win.INPUT.padName = (i) => ['A', 'B', 'X', 'Y', 'LB', 'RB'][i] || ('B' + i);
  win.__TORCH_OWNED = true; win.__HAS_PISTOL = true; raf.cb();
  ok(api.INV.hasTorch && api.INV.hasGun, 'tiene linterna y pistola');
  pad.buttons[4] = true; raf.cb();
  ok(win.__INV_WHEEL === true, 'mantener LB abre la rueda');
  pad.axes[1] = -1; raf.cb();                       // stick arriba = pistola
  pad.axes[1] = 1; raf.cb();                        // stick abajo: casilla vacía, a más de 1,5 casillas de cualquier otra → no cambia
  pad.axes[1] = -1; raf.cb();
  pad.buttons[4] = false; raf.cb();
  ok(api.INV.sel === 'gun' && win.__GUN_OUT === true && win.__INV_WHEEL === false, 'soltar LB equipa la pistola y cierra la rueda');
  // pestaña OBJETOS con un bolsillo lleno
  api.INV.pockets[0] = 'atun';
  pad.axes[1] = 0; pad.buttons[4] = true; raf.cb();
  pad.buttons[5] = true; raf.cb(); pad.buttons[5] = false; raf.cb();   // RB: pestaña OBJETOS
  pad.axes[1] = -1; raf.cb();                       // arriba = bolsillo 1
  pad.buttons[4] = false; raf.cb();
  ok(api.INV.sel === 'p0', 'RB pasa a OBJETOS y se equipa el bolsillo 1 (lata de atún) · sel=' + api.INV.sel);
  ok(win.__INV_HOLD === 'atun', 'con el bolsillo en la mano se pide el producto «atun» para dibujarlo en la mano · ' + win.__INV_HOLD);
  // casillas vacías no se pueden elegir: con solo la mano libre/linterna/pistola, abajo-derecha no hace nada
  pad.axes[1] = 0; pad.buttons[4] = true; raf.cb();
  pad.axes[0] = 0.7; pad.axes[1] = 0.7; raf.cb();   // abajo-derecha = casilla vacía
  pad.buttons[4] = false; pad.axes[0] = pad.axes[1] = 0; raf.cb();
  ok(api.INV.sel === 'p0' || api.INV.sel === 'hand' || api.INV.sel === 'gun' || api.INV.sel === 'torch', 'una casilla vacía no rompe nada');
}
console.log('7) v121 · cajas escondidas de las casas: munición, botiquín y notas');
{
  const { api, win, raf, player, log } = make({ pre: (w) => { w.HOME_NOTES = { mercado: 'NOTA · «Cerramos a las 6.»' }; w.HOME_LOOT = [{ x: 22.1, z: 100, hidden: true, items: ['municion', 'nota_mercado', 'botiquin', 'agua'] }]; } });
  ok(api.foodCrates.length === api.FOOD_CRATES.length + 1, 'la caja de la casa se suma a las de la bodega');
  const cr = api.foodCrates[api.foodCrates.length - 1]; player.pos.x = 21.2; player.pos.z = 100; player.yaw = -Math.PI / 2;
  raf.cb(); ok(cr.mark.visible === true, 'el rombo de una caja escondida se ve de cerca');
  player.pos.x = 5; player.pos.z = 100; raf.cb(); ok(cr.mark.visible === false, 'y no se ve de lejos (está escondida)');
  player.pos.x = 21.2; player.pos.z = 100; raf.cb();
  player.doAction(); ok(cr.opened, 'E abre la caja');
  player.doAction(); ok(api.GUN.reserve === 36 && api.INV.pockets.filter(Boolean).length === 0, 'la munición va a la reserva (+12 → 36) y no ocupa bolsillo');
  player.doAction(); ok(log.say && /Cerramos/.test(log.say[0][1]) && api.INV.pockets.filter(Boolean).length === 0, 'la nota se lee en subtítulos y no ocupa bolsillo');
  player.doAction(); ok(api.INV.pockets[0] === 'botiquin', 'el botiquín va al bolsillo 1');
  player.doAction(); ok(api.INV.pockets[1] === 'agua', 'el agua al bolsillo 2');
  win.VITALS = { hp: 40, st: 50, san: 50 }; api.INV.sel = 'p0';
}
console.log(fails ? '\n' + fails + ' FALLAS' : '\nTODO OK');
process.exit(fails ? 1 : 0);
