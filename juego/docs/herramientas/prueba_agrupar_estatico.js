// prueba_agrupar_estatico.js (v189) — el fusionador estático (StaticBatch) de la v189 (arreglos tipados, dos fases) da el MISMO resultado, bit a bit,
// que el de la v188 (ref/agrupar_estatico_v188.js), sobre una escena sintética con three.js REAL (mallas con/sin índice, escala negativa, color por vértice,
// transparentes, varias zonas). Necesita three r128: `npm i three@0.128.0` en esta carpeta (o THREE_PATH=ruta/a/three.js). Si no está, se salta.
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
let THREE; try { THREE = require(process.env.THREE_PATH || 'three'); } catch (e) { console.log('SALTADA: no se encontró three (npm i three@0.128.0 en docs/herramientas, o THREE_PATH=...)'); process.exit(0); }
const load = (f) => { const ctx = { THREE, console, Math, performance, window: {} }; vm.createContext(ctx); return vm.runInContext(fs.readFileSync(f, 'utf8') + '\n;StaticBatch', ctx); };
const NEW = load(path.join(__dirname, '..', '..', 'historias/refugio/cap2_la_plaza/mundo/00_rendimiento/01_agrupar_estatico.js')), OLD = load(path.join(__dirname, 'ref/agrupar_estatico_v188.js'));
function escena(seed) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const sc = new THREE.Scene();
  const mats = [new THREE.MeshLambertMaterial({ color: 0xaa3322 }), new THREE.MeshLambertMaterial({ color: 0x2255aa }), new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }),
    new THREE.MeshLambertMaterial({ color: 0x88ccff, transparent: true, opacity: 0.3 }), new THREE.MeshBasicMaterial({ color: 0x00ff88, side: THREE.DoubleSide })];
  const geos = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(0.5, 1, 1, 8), new THREE.SphereGeometry(1, 8, 6), new THREE.TorusGeometry(1, 0.2, 6, 14), new THREE.PlaneGeometry(1, 1), new THREE.BoxGeometry(1, 1, 1).toNonIndexed()];
  const g3 = geos[2].clone(); const n = g3.attributes.position.count, col = new Float32Array(n * 3).map(() => rnd()); g3.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g3);
  const grp = new THREE.Group(); sc.add(grp);
  for (let i = 0; i < 2500; i++) { const m = new THREE.Mesh(geos[(rnd() * geos.length) | 0], mats[(rnd() * mats.length) | 0]); m.position.set((rnd() - 0.5) * 300, rnd() * 20, (rnd() - 0.5) * 300);
    m.scale.set(0.05 + rnd() * 3 * (rnd() < 0.02 ? 30 : 1), 0.05 + rnd() * 3, 0.05 + rnd() * 3); if (rnd() < 0.15) m.scale.x *= -1; m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    if (rnd() < 0.03) m.userData.dyn = true; (rnd() < 0.3 ? grp : sc).add(m); }
  return sc; }
function hash(sc) { const h = crypto.createHash('sha1'); let n = 0, vs = 0; const up = (a) => h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  sc.traverse((o) => { if (!o.isMesh || o.userData.batch === undefined) return; n++; const g = o.geometry, m = o.material; h.update(o.userData.batch + '|' + m.type + '|' + m.color.getHex() + '|' + m.side + '|' + (m.vertexColors ? 1 : 0) + '|' + o.position.toArray().join(','));
    ['position', 'normal', 'uv', 'color'].forEach((k) => { const a = g.attributes[k]; if (a) up(new Float32Array(a.array)); }); up(Uint32Array.from(g.index.array)); vs += g.attributes.position.count; });
  let rest = 0; sc.traverse((o) => { if (o.isMesh && o.userData.batch === undefined) rest++; }); return { n, vs, rest, hash: h.digest('hex') }; }
let ok = true;
for (const seed of [7, 99, 2024]) {
  const a = escena(seed), b = escena(seed); const t0 = Date.now(); OLD.run(a, a.children.slice()); const t1 = Date.now(); NEW.run(b, b.children.slice()); const t2 = Date.now();
  const ha = hash(a), hb = hash(b), same = ha.hash === hb.hash && ha.n === hb.n && ha.rest === hb.rest && ha.n > 0;
  console.log((same ? 'OK  ' : 'MAL ') + 'semilla ' + seed + ': ' + hb.n + ' bloques, ' + hb.vs + ' vértices, ' + hb.rest + ' mallas sin fusionar · v188 ' + (t1 - t0) + ' ms → v189 ' + (t2 - t1) + ' ms'); ok = ok && same;
}
console.log(ok ? '\nTODO OK' : '\nHAY FALLAS'); process.exit(ok ? 0 : 1);
