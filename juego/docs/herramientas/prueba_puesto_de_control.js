// prueba_puesto_de_control.js (v146) — corre la trama del cap. 2 con un THREE/DOM simulados, tiempo simulado,
// elige «ir a la plaza», pulsa «confiar» y comprueba que el puesto de control llega al final sin errores.
// Uso: python3 build.py && node docs/herramientas/prueba_puesto_de_control.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..', '..');
const sim = { t: 0 }, timers = [], rafs = [], errors = [], logs = [];
const num = (v) => (typeof v === 'number' ? v : 0);
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this; }
  distanceTo(o) { return Math.hypot(this.x - o.x, this.y - o.y, this.z - o.z); } multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this; } setScalar(k) { this.x = this.y = this.z = k; return this; } }
class O3 { constructor() { this.position = new V3(); this.rotation = new V3(); this.scale = new V3(1, 1, 1); this.children = []; this.visible = true; this.userData = {}; this.parent = null; this.material = { color: { setHex() {} }, opacity: 1 }; this.intensity = 1; this.fov = 50; }
  add(...c) { c.forEach((k) => { k.parent = this; this.children.push(k); }); return this; } remove(k) { this.children = this.children.filter((x) => x !== k); k.parent = null; }
  traverse(f) { f(this); this.children.forEach((c) => c.traverse && c.traverse(f)); } getWorldPosition(v) { return v.copy(this.position); } lookAt() {} updateProjectionMatrix() {}
  rotateX() { return this; } rotateZ() { return this; } translate() { return this; } clone() { return this; } }
const anyCls = class extends O3 { constructor(...a) { super(); this.args = a; } };
const THREE = { Vector3: V3, Group: O3, Object3D: O3, Mesh: anyCls, PointLight: anyCls, SpotLight: anyCls, Color: anyCls, Scene: O3, BoxGeometry: anyCls, CylinderGeometry: anyCls, SphereGeometry: anyCls, PlaneGeometry: anyCls, ConeGeometry: anyCls,
  MeshBasicMaterial: anyCls, MeshLambertMaterial: anyCls, CanvasTexture: anyCls, AdditiveBlending: 2, DoubleSide: 2, BackSide: 1, RepeatWrapping: 1 };
const el0 = () => { const e = { style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, innerHTML: '', textContent: '', children: [], _h: {}, appendChild() {}, remove() {}, querySelector: () => el(), addEventListener(t, f) { (e._h[t] = e._h[t] || []).push(f); }, removeEventListener(t, f) { e._h[t] = (e._h[t] || []).filter((x) => x !== f); }, dataset: {}, isConnected: true }; return e; };
const el = () => Object.assign(el0(), { setAttribute() {}, getAttribute: () => null, removeAttribute() {}, insertBefore() {}, contains: () => false, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), focus() {}, blur() {} });   // v189: lo que usa el mapa del mall (v188)
const els = {}; const doc = { body: el(), head: el(), querySelector: () => el(), querySelectorAll: () => [], getElementById: (id) => els[id] || (els[id] = el()), createElement: () => Object.assign(el(), { getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }), addEventListener(t, f) { (doc._h[t] = doc._h[t] || []).push(f); }, removeEventListener(t, f) { doc._h[t] = (doc._h[t] || []).filter((x) => x !== f); }, _h: {} };
class NPC { constructor(scene, o) { Object.assign(this, o); this.g = new O3(); this.g.position.set(o.x, 0, o.z); this.arms = [new O3(), new O3()]; this.script = null; this.speed = 1; scene.add(this.g); NPC.all.push(this); }
  goTo(x, z, sp, cb) { this.script = { x, z, cb }; this.speed = sp; } setExpression() {} say(t) { NPC.onSay(this.name, t, 2000, '#fff'); }
  step(dt) { if (!this.script) return; const s = this.script, dx = s.x - this.g.position.x, dz = s.z - this.g.position.z, d = Math.hypot(dx, dz); if (d < 0.16) { this.script = null; if (s.cb) s.cb(); } else { const st = Math.min(d, this.speed * dt); this.g.position.x += dx / d * st; this.g.position.z += dz / d * st; } } }
NPC.all = []; NPC.onSay = (n, t) => logs.push(sim.t.toFixed(1) + 's ' + String(n).trim() + ': ' + t);
const scene = new O3(), camera = new O3(); camera.far = 500; camera.near = 0.05; camera.rotation.order = 'YXZ';
const LAY = { z0: 300, laneZ: 297, xStart: 70, xCar0: 34, stopX: -289, xAveEnd: -303, xJ: -312, plazaX0: -321, plazaX1: -396, refugeX: -397 };
const player = { pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, usingPad: false, forward() { return { x: -Math.sin(this.yaw), y: 0, z: -Math.cos(this.yaw) }; } };
const npcs = [];
const DOORLOG = [];
const KEYG = () => ({ visible: true, traverse() {} });
const MALL = { x: -1000, z: 300, WZ: 16.6, VZ: 12, DZ: 4, zm: (z) => Math.abs(z) > 8 ? z + Math.sign(z) * 4 : z, FY: [0, 4.6, 9.2, 13.8], data: { keys: [{ id: 'A', name: 'LABORATORIO', g: KEYG(), x: -991, z: 285, y: 1.06 }], doors: [{ keyId: 'A', locked: true, lockMsg: 'x' }], npcSpecs: [{ name: 'Refugiado 11', label: 'REFUGIADO', role: 'cots', x: -975, z: 290, y: 4.6, yaw: 0, shirt: 1, pants: 2, skin: 3, hair: 'short', hairColor: 4, lines: ['hola'] }] }, W: (x, z) => ({ x: -1000 + x, z: 300 + MALL.zm(z) }), door: { open: (v) => { const f = NPC.all.filter((n) => String(n.name).trim() === 'Fede').pop(); DOORLOG.push(v); console.log('puerta ' + (v ? 'ABRE' : 'CIERRA') + ' · Fede en x(mall) = ' + (f ? (f.g.position.x + 1000).toFixed(1) : '?') + '  (la puerta está en x = 34)'); } } };   // v148: puerta corrediza
const GAME = { player, npcs, scene, camera, world: { layout: LAY, fog: {}, bound: { x: 700 }, mall: { show: () => MALL }, bridge: { show: () => { throw new Error('no debería ir al puente'); } } } };
const win = { addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 720, GAME, GAME_CTL: { isStarted: () => true }, INPUT: { keyHtml: () => '[E]', matches: (e, a) => e.act === a, capturing: false, uiKey: () => false, connectedPad: () => null, padOn: () => false }, NPC };
const ctx = { window: win, document: doc, THREE, NPC, LAYOUT2: LAY, console: { log() {}, error: (...a) => errors.push(a.join(' ')) }, performance: { now: () => sim.t * 1000 }, Math, Date, Promise, Array, Object, Set, Map, JSON, Number, String, Symbol, Error,
  requestAnimationFrame: (f) => rafs.push(f), setTimeout: (f, ms) => timers.push({ t: sim.t * 1000 + (ms || 0), f }), setInterval: (f, ms) => { const o = { t: sim.t * 1000 + ms, f, every: ms }; timers.push(o); return o; }, clearInterval: (o) => { const i = timers.indexOf(o); if (i >= 0) timers.splice(i, 1); }, clearTimeout: () => {},
  Toon: new Proxy({}, { get: () => () => new O3() }), Vehicles: { build: () => { const g = new O3(); g.userData.people = [new O3(), new O3()]; return g; } }, Lighting: { halo() {} },
  Characters: { makeShadow: (sc, list, x, z) => { const s = new NPC(sc, { name: 'Sombra', x, z }); s.setExpression = () => {}; npcs.push(s); return s; } } };
win.window = win; Object.assign(win, { THREE, document: doc }); ctx.globalThis = ctx;
vm.createContext(ctx);
const code = fs.readFileSync(path.join(root, 'dist', 'refugio_cap2_la_plaza_trama.js'), 'utf8');
try { vm.runInContext(code, ctx, { filename: 'trama.js' }); } catch (e) { console.log('FALLÓ AL CARGAR:', e); process.exit(1); }
const story = () => win.GAME.story2; let chose = false, pressed = false, phaseSeen = {};
process.on('unhandledRejection', (e) => errors.push('promesa: ' + (e && e.stack)));
(async () => {
for (let i = 0; i < 30000 && sim.t < 520; i++) {
  await new Promise((r) => setImmediate(r));   // deja correr las promesas (el guion es async)
  sim.t += 1 / 30; const dt = 1 / 30;
  const q = rafs.splice(0); q.forEach((f) => { try { f(sim.t * 1000); } catch (e) { errors.push('frame: ' + e.stack.split('\n').slice(0, 3).join(' | ')); } });
  timers.slice().forEach((o) => { while (o.t <= sim.t * 1000) { try { o.f(); } catch (e) { errors.push('timer: ' + e.message); } if (o.every) o.t += o.every; else { const k = timers.indexOf(o); if (k >= 0) timers.splice(k, 1); break; } } });
  NPC.all.forEach((n) => n.step(dt));
  if (!story()) continue; phaseSeen[story().phase()] = true;
  if (!chose && story().phase() === 'c2_decide') { chose = true; story().choose('plaza'); }
  if (chose && !pressed && logs.some((l) => l.includes('Tenemos que saber que son humanos'))) { const L2 = logs.length; if (sim.t > 0 && (doc._h.keydown || []).length) { pressed = true; sim.pressAt = sim.t + 3; } }
  if (pressed && sim.pressAt && sim.t >= sim.pressAt) { sim.pressAt = 0; (doc._h.keydown || []).slice().forEach((f) => f({ act: 'interact', repeat: false })); pressed = 'done'; }
  // v149: exploración libre del mall (el motor mueve a Fede; acá se lo coloca y se aprieta [E])
  if (GAME.world.bound.x >= 1300 && !win.__ENDING) {
    const press = () => (doc._h.keydown || []).slice().forEach((f) => f({ act: 'interact', repeat: false }));
    if (!sim.ex) { sim.ex = { st: 0, t: sim.t }; console.log('control libre: Fede en (' + (player.pos.x + 1000).toFixed(1) + ',' + (player.pos.z - 300).toFixed(1) + ') · __CUTSCENE=' + win.__CUTSCENE + ' · PHONE_IS_OPEN=' + win.PHONE_IS_OPEN); }
    const ex = sim.ex, lau = NPC.all.filter((n) => n.name === 'Laura').pop();
    if (ex.st === 0 && sim.t > ex.t + 4) { player.pos.set(-1028, 0, 289.4); player.yaw = Math.PI / 2; ex.st = 1; ex.t = sim.t; }
    else if (ex.st === 1 && sim.t > ex.t + 0.5) { console.log('prompt registro:', win.STORY_PROMPT); press(); ex.st = 2; ex.t = sim.t; }
    else if (ex.st === 2 && sim.t > ex.t + 20) { console.log('objetivo:', els.objectiveText.textContent); player.pos.set(lau.g.position.x + 1.2, 9.2, lau.g.position.z + 1.6); player.yaw = Math.atan2(-(lau.g.position.x - player.pos.x), -(lau.g.position.z - player.pos.z)); ex.st = 3; ex.t = sim.t; }
    else if (ex.st === 3 && sim.t > ex.t + 0.5) { console.log('prompt Laura:', win.STORY_PROMPT); press(); ex.st = 4; }
  }
  if (win.__ENDING) break;
}
console.log(logs.filter((l) => /SOLDAD|SARGENTO|FEDE|LAURA|BENJA/.test(l)).slice(-26).join('\n'));
console.log('\nfase final:', story().phase(), '| ending:', !!win.__ENDING, '| t =', sim.t.toFixed(1), 's | pulsó confiar:', pressed === 'done', '| soldados:', NPC.all.filter((n) => /Sold|Sarg/.test(n.name)).length, '| familia:', NPC.all.filter((n) => /^(Fede|Laura|Benja)$/.test(n.name)).length);
console.log(errors.length ? 'ERRORES:\n' + errors.slice(0, 8).join('\n') : 'sin errores');
// v152: tras confiar, el cap. 2 sigue por dentro del refugio y el mall (ya no termina en __ENDING): vale haber llegado a la fase final sin errores
process.exit((win.__ENDING || story().phase() === 'c2_end') && !errors.length && pressed === 'done' ? 0 : 1);
})();
