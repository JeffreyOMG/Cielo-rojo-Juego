// prueba_escaleras_y_baldosa.js (v160) — comprueba la geometría de mallEscalera (las 6 escaleras de los 2 núcleos + las 2 rampas al nivel 4) y del piso de baldosa,
// con un THREE simulado que GUARDA lo que se crea. Uso: node docs/herramientas/prueba_escaleras_y_baldosa.js   (antes: python3 build.py)
// Qué mira:
//  1) ninguna pieza inclinada queda boca abajo (el bug del video: en las escaleras que suben hacia −X la baranda y las estrías quedaban debajo de la losa);
//  2) el vidrio, el pasamanos y los zócalos están ARRIBA de la losa inferior, a la altura esperada sobre la rampa, en las dos direcciones;
//  3) cada huella (escalón fusionado) queda a ±11 cm de la rampa por la que se camina (mallPhysics/mallNivel4 no cambian);
//  4) los descansos, las galerías y el atrio usan baldosa con UV en metros (6 m por dibujo).
const fs = require('fs'), vm = require('vm'), path = require('path');
const rec = { meshes: [], merged: [], planes: [] };
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Geo { constructor(kind, a) { this.kind = kind; this.a = a; const [w, , d] = a; this.attributes = kind === 'Plane' ? makeAttrs(a[0], a[1]) : undefined; }
  rotateX() { if (this.attributes) { const p = this.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.y[i]; p.y[i] = 0; p.z[i] = -y; } } return this; } }
function makeAttrs(w, d) {   // PlaneGeometry(w, d): 4 vértices (x, y, 0)
  const px = [-w / 2, w / 2, -w / 2, w / 2], py = [d / 2, d / 2, -d / 2, -d / 2];
  return { position: { count: 4, x: px, y: py, z: [0, 0, 0, 0], getX(i) { return this.x[i]; }, getZ(i) { return this.z[i]; } }, uv: { u: [], v: [], setXY(i, u, v) { this.u[i] = u; this.v[i] = v; } } };
}
class Mesh { constructor(geo, mat) { this.geometry = geo; this.material = mat; this.position = new V3(); this.rotation = new V3(); this.children = []; this.userData = {}; rec.meshes.push(this); } add(c) { this.children.push(c); return this; } }
const THREE = { Mesh, BoxGeometry: class extends Geo { constructor(...a) { super('Box', a); } }, PlaneGeometry: class extends Geo { constructor(...a) { super('Plane', a); } }, RepeatWrapping: 1, Vector3: V3 };
let uuid = 0;
const toon = { mat: (c, m) => ({ c, m, id: ++uuid }), box: (w, h, d, c, t) => { const m = new Mesh(new Geo('Box', [w, h, d]), { c }); m.tag = 'toonbox'; return m; } };
const canvasTex = () => ({ repeat: { set() {} } });
const flat = (geo, tex, color, x, y, z, o = {}) => { const m = new Mesh(geo, { color, tex }); m.position.set(x, y, z); m.isFlat = true; if (tex && tex.repeat) tex.repeat.set(1, 1); return m; };
const scene = { add() {} };
const MALL = { x: -1000, z: 300 };
const ctx = { THREE, Toon: toon, canvasTex, flat, scene, MALL, console, Math };
vm.createContext(ctx);
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'historias', 'refugio', 'cap2_la_plaza', 'mundo', '06_interior', '00_escalones_y_baldosa.js'), 'utf8').replace(/^\/\/ ═══.*\n/, '');
vm.runInContext(src + ';this.mallEscalera=mallEscalera;this.mallTilePlane=mallTilePlane;this.mallBaldosaTex=mallBaldosaTex;', ctx);
// canvas 2D simulado para que la textura de baldosa se dibuje sin errores
ctx.canvasTex = (w, h, fn) => { const g = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] === 'function' ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); fn(g, w, h); return { repeat: { set() {} } }; };

let fails = 0;
const ok = (c, m) => { if (c) console.log('OK  ' + m); else { fails++; console.log('FALLA ' + m); } };
const FY = [0, 4.6, 9.2, 13.8], eos = [0, -96], MX = -1000, MZ = 300;
const flights = [];
for (const eo of eos) for (let k = 0; k < 3; k++) flights.push({ name: 'núcleo ' + (eo === 0 ? 'este' : 'oeste') + ' tramo ' + k, x0: eo + (k % 2 === 0 ? -8 : -24), x1: eo + (k % 2 === 0 ? -24 : -8), y0: FY[k], y1: FY[k + 1], zc: 0, halfW: 2.28, lanes: 3 });
for (const s of [-1, 1]) flights.push({ name: 'rampa nivel 4 (' + (s < 0 ? 'sur' : 'norte') + ')', x0: -104, x1: -88, y0: 13.8, y1: 18.93, zc: s * 14.05, halfW: 0.85, lanes: 1 });
const glass = { glass: true };
for (const f of flights) {
  rec.meshes.length = 0; const merged = [];
  const pm = { add: (m, w, h, d, x, y, z) => merged.push({ m, w, h, d, x, y, z }) };
  ctx.mallEscalera(Object.assign({}, f, { ctx: { MX, MZ, pm, PQ: (c) => ({ c }), glass } }));
  const rampY = (x) => f.y0 + (f.y1 - f.y0) * (x - f.x0) / (f.x1 - f.x0);
  const inclined = rec.meshes.filter((m) => m.rotation.z !== 0);
  const sinRz = Math.sin(inclined[0].rotation.z), cosRz = Math.cos(inclined[0].rotation.z);
  ok(inclined.length > 0 && inclined.every((m) => Math.cos(m.rotation.z) > 0.5), f.name + ': ninguna pieza queda boca abajo (cos del giro > 0)');
  // la dirección de la rampa en el mundo debe coincidir con la real: tan(giro) = dy/dx con el signo de x1−x0
  const wantTan = (f.y1 - f.y0) / (f.x1 - f.x0);
  ok(Math.abs(Math.tan(inclined[0].rotation.z) - wantTan) < 1e-6, f.name + ': pendiente igual a la rampa (' + (f.x1 < f.x0 ? 'sube hacia −X' : 'sube hacia +X') + ')');
  // alturas relativas a la rampa: u = (centro − punto de la rampa en x) · normal, normal = (−sin, cos)
  const mx = MX + (f.x0 + f.x1) / 2, my = (f.y0 + f.y1) / 2;
  const U = (m) => (m.position.x - mx) * (-sinRz) + (m.position.y - my) * cosRz;
  const glassM = rec.meshes.filter((m) => m.material === glass), rails = rec.meshes.filter((m) => m.tag === 'toonbox' && m.geometry.a[1] === 0.08), skirts = rec.meshes.filter((m) => m.tag === 'toonbox' && m.geometry.a[1] === 0.5 && m.geometry.a[2] === 0.18);
  const slab = rec.meshes.find((m) => m.tag === 'toonbox' && m.geometry.a[1] === 0.32);
  ok(glassM.length === 2 && glassM.every((g) => U(g) > U(slab) + 0.6), f.name + ': el vidrio está ARRIBA de la losa (u vidrio ' + glassM.map((g) => U(g).toFixed(2)).join('/') + ' · u losa ' + U(slab).toFixed(2) + ')');
  ok(rails.length === 2 && rails.every((r) => Math.abs(U(r) - 1.29) < 1e-6 && U(r) > U(glassM[0])), f.name + ': el pasamanos corona el vidrio (u = 1,29)');
  ok(skirts.length === 2 && skirts.every((r) => Math.abs(U(r)) < 1e-6), f.name + ': zócalos de acero a ras de la rampa');
  // los costados (z) coinciden con los colisionadores de vidrio de mallPhysics (±2,28) / mallNivel4 (RZ0−0,05 y RZ1+0,05)
  ok(glassM.every((g) => Math.abs(Math.abs(g.position.z - (MZ + f.zc)) - (f.halfW - 0.1)) < 1e-6), f.name + ': el vidrio queda dentro del costado que frena (halfW ' + f.halfW + ')');
  // huellas
  const treads = merged.filter((q) => q.h === 0.04), edges = merged.filter((q) => q.w === 0.06);
  const maxErr = Math.max(...treads.map((q) => Math.abs((q.y + 0.02) - rampY(q.x - MX))));
  ok(treads.length === Math.max(2, Math.round((f.y1 - f.y0) / 0.2)) * f.lanes, f.name + ': ' + treads.length + ' huellas (' + Math.round((f.y1 - f.y0) / 0.2) + ' peldaños × ' + f.lanes + ' carril/es)');
  ok(maxErr < 0.11, f.name + ': huellas a ≤ ' + maxErr.toFixed(3) + ' m de la rampa que se camina');
  ok(edges.length === treads.length, f.name + ': un borde amarillo por peldaño');
  const xs = treads.map((q) => q.x - MX), lo = Math.min(...xs), hi = Math.max(...xs);
  ok(lo >= Math.min(f.x0, f.x1) && hi <= Math.max(f.x0, f.x1), f.name + ': los peldaños caen dentro del tramo (x ' + lo.toFixed(1) + '…' + hi.toFixed(1) + ')');
}
// baldosa: UV en metros
rec.meshes.length = 0;
const t = ctx.mallTilePlane(10, 0.02, 0, 12, 6);
const uv = t.geometry.attributes.uv;
ok(Math.abs((uv.u[1] - uv.u[0]) - 12 / 6) < 1e-9 && Math.abs(Math.abs(uv.v[2] - uv.v[0]) - 6 / 6) < 1e-9, 'baldosa: el plano de 12 × 6 m repite el dibujo (6 m) 2 × 1 veces');
const t2 = ctx.mallTilePlane(13, 0.02, 0, 12, 6);
const dx = t2.geometry.attributes.uv.u[0] - uv.u[0];
ok(Math.abs(dx - 3 / 6) < 1e-9, 'baldosa: planos corridos 3 m en x quedan corridos 0,5 dibujos (misma cuadrícula, sin saltos)');
console.log(fails ? '\n' + fails + ' FALLA(S)' : '\nTODO OK');
process.exit(fails ? 1 : 0);
