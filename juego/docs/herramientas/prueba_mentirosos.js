// Prueba de los NPC que mienten (trama/17_escena_del_bus/07_mentirosos.js) con un entorno simulado. Uso: node docs/herramientas/prueba_mentirosos.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const frag = fs.readFileSync(path.join(ROOT, 'historias/refugio/cap1_el_trebol/trama/17_escena_del_bus/07_mentirosos.js'), 'utf8');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FALLA:', m); } else console.log('  ✓', m); };
function make() {
  const log = { say: [], vanished: [], scream: 0 };
  const pos = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } });
  class NPC { constructor(scene, o) { Object.assign(this, o); this.g = { position: Object.assign(pos(), { x: o.x, z: o.z }), rotation: { x: 0, y: 0 }, visible: true, parent: {} }; this.arms = [{ rotation: { x: 0 } }, { rotation: { x: 0 } }]; } }
  const npcs = [];
  const Characters = { makeShadow(scene, list, x, z) { const s = new NPC(scene, { name: 'Sombra', x, z }); list.push(s); return s; } };
  const player = { pos: { x: -5, y: 0, z: 146 }, yaw: 0 };
  const src = `(function(){
    const G = { scene: {} }; let cut = { rt: 0, wp: 0, carState: 0, shadows: [] };
    const say = (n, t) => LOG.say.push(n + ':' + t), tone = () => {}, scream = () => { LOG.scream++; };
    const vanish = (n) => { LOG.vanished.push(n.name); n.frozen = true; n.g.position.set(999, 0, 999); n.g.parent = null; };
    ${frag}
    return { cut, tick: (p, dt) => { cut.rt += dt; liarsTick(p, dt); }, reset: liarsReset, clear: liarsClear };
  })()`;
  const ctx = { NPC, npcs, Characters, player, LOG: log, SHOT: { aimK: 0 }, window: { __GUN_OUT: false }, performance: { now: () => 1000 }, Math, Object };
  ctx.window.window = ctx.window;
  const api = vm.runInNewContext(src, ctx);
  return { api, log, player, ctx, npcs };
}
console.log('1) aparecen según el avance por la ruta');
{
  const { api, npcs, player } = make();
  api.tick(player.pos, 0.1); ok(npcs.length === 0, 'al arrancar no hay vecinos');
  api.cut.wp = 1; api.tick(player.pos, 0.1); ok(npcs.length === 1 && npcs[0].name === 'Vecina', 'en el tramo 1 aparece la Vecina');
  api.cut.wp = 3; api.tick(player.pos, 0.1); ok(npcs.length === 2 && npcs[1].name === 'Vecino', 'en el tramo 3 aparece el Vecino');
  ok(api.cut.carState === 0, 'sin carro todavía'); api.cut.carState = 2; api.cut.liars = null; npcs.length = 0; api.cut.wp = 3; api.tick(player.pos, 0.1); ok(npcs.length === 0, 'con el carro ya llegado no aparecen más');
}
console.log('2) se revelan: cerca, de largo, por tiempo o apuntándoles');
{
  const { api, npcs, log } = make();
  api.cut.wp = 1; const p = { x: -2, y: 0, z: 141.0 }; api.tick(p, 0.1);   // a 2,4 m de la Vecina (-2,138.6)
  api.tick(p, 0.1);
  ok(api.cut.shadows.length === 1 && api.cut.shadows[0].liar === true, 'a menos de 3 m: se revela como sombra (marcada liar)');
  ok(log.vanished.includes('Vecina') && log.scream > 0, 'la «vecina» se deshace y se oye el grito');
}
{
  const { api } = make(); api.cut.wp = 1; api.tick({ x: 8, y: 0, z: 146 }, 0.1);   // lejos (≈11 m)
  api.tick({ x: 3, y: 0, z: 144 }, 0.1); api.tick({ x: 3.0, y: 0, z: 143.5 }, 0.1);   // mínima ≈ 7,6 m
  ok(api.cut.shadows.length === 0, 'pasando a 7 m no se revela todavía');
  api.tick({ x: 12, y: 0, z: 142 }, 0.1); ok(api.cut.shadows.length === 1, 'al alejarse después de pasar, se revela y lo sigue por la espalda');
}
{
  const { api } = make(); api.cut.wp = 1; const far = { x: 40, y: 0, z: 146 };
  for (let i = 0; i < 40; i++) api.tick(far, 0.5);
  ok(api.cut.shadows.length === 1, 'a los 14 s se revela aunque Fede no se acerque');
}
{
  const { api, ctx, player, npcs } = make(); api.cut.wp = 1; ctx.window.__GUN_OUT = true; ctx.SHOT.aimK = 0.9;
  const p = { x: -2, y: 0, z: 152 }; player.pos = p; player.yaw = 0;   // mira hacia -z, la vecina está en z=138.6
  api.tick(p, 0.2); ok(api.cut.shadows.length === 0, 'apuntando 0,2 s todavía no');
  for (let i = 0; i < 6; i++) api.tick(p, 0.2);
  ok(api.cut.shadows.length === 1 && api.cut.shadows[0]._stunUntil > 1000, 'apuntando ~0,7 s con la pistola la delata y queda aturdida');
}
{
  const { api, ctx, player } = make(); api.cut.wp = 1; ctx.window.__GUN_OUT = false; ctx.SHOT.aimK = 0.9;
  const p = { x: -2, y: 0, z: 152 }; player.pos = p; player.yaw = 0; for (let i = 0; i < 6; i++) api.tick(p, 0.2);
  ok(api.cut.shadows.length === 0, 'sin la pistola en la mano apuntar no delata');
}
console.log('3) reinicio y fin');
{
  const { api, npcs, log } = make(); api.cut.wp = 3; api.tick({ x: -5, y: 0, z: 146 }, 0.1);
  api.reset(); ok(api.cut.liars === null && log.vanished.length === 2, 'tras «te alcanzaron» los no revelados desaparecen y se reinicia');
  api.cut.wp = 1; api.tick({ x: -5, y: 0, z: 146 }, 0.1); ok(npcs.filter((n) => n.name === 'Vecina' && n.g.parent).length === 1, 'y vuelven a esperar en su lugar');
}
console.log(fails ? '\n' + fails + ' FALLAS' : '\nTODO OK'); process.exit(fails ? 1 : 0);
