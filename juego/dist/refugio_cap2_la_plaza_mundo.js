// ============================================================
//  StaticBatch · v166 — de ~2.500 mallas sueltas a unas decenas de «bloques» por zona.
//  Qué hace: toma las mallas que ya no se van a mover, les aplica su transformación y las junta en UNA malla por (material · zona).
//    · Las que son de un solo color (Toon/Lambert/Basic lisos) pasan a un material con COLOR POR VÉRTICE: se ve idéntico y 70 colores caen en 1 dibujo.
//    · Las zonas son cajas de ~36 × 40 m × 2 pisos: three.js sigue descartando (frustum culling) lo que no está en pantalla.
//    · Lo transparente (vidrios) se junta solo si es el MISMO material, en zonas más chicas, para no romper el orden de mezcla.
//  Qué NO toca (se queda como estaba): lo marcado `userData.dyn` o `userData.noBatch` (puertas, hojas de la puerta de vidrio, llaves…), todo lo que cuelga de eso,
//    mallas instanciadas (escaleras eléctricas), materiales con varias caras, `renderOrder` ≠ 0, `frustumCulled = false` y materiales marcados `userData.dyn` (titilan).
//  Seguridad: si algo falla, deja la escena exactamente como estaba (`run` devuelve null).
// ============================================================
const StaticBatch = (() => {
  const CELL = { x: 36, z: 40, y: 9.4 }, CELL_T = { x: 12, z: 14, y: 4.7 };   // tamaño de zona (opaco / transparente)
  const CELL_A = { x: 72, z: 80, y: 18.8 };   // v206: carteles de atlas (miles de píxeles pero ~2.000 triángulos en todo el mall): zonas el doble de grandes → la mitad de dibujos (opts.atlasBig)
  const DETAIL_SIZE = 2.4;   // m: lo más chico que esto es «detalle»
  const vcCache = new Map();

  // material «sin color propio + color por vértice» equivalente al original (null si no se puede)
  // v206 · Toon de DOBLE CARA lisos (follaje, cartelería, cielorrasos…): mismo material de color por vértice pero con side = DoubleSide (se ve igual; antes cada color era un bloque aparte)
  let vcToon2 = null;
  function toon2OK(m) {
    return m.isMeshToonMaterial === true && m.side === THREE.DoubleSide && !m.map && !m.transparent && !m.polygonOffset && m.fog !== false && m.opacity === 1 && !m.alphaTest &&
      typeof Toon !== 'undefined' && Toon.grad && m.gradientMap === Toon.grad && m.emissive.getHex() === 0 && !(m.userData && m.userData.noVC);
  }
  function vcMaterialFor(m, opts) {
    if (!m || Array.isArray(m) || m.map || m.transparent || m.alphaTest > 0 || m.opacity !== 1 || m.polygonOffset || m.vertexColors || m.envMap || m.lightMap || m.aoMap || m.alphaMap || m.bumpMap || m.normalMap) return null;
    if (m.userData && (m.userData.noVC || m.userData.dyn)) return null;
    if (m.isMeshToonMaterial) {
      if (typeof Toon !== 'undefined' && Toon.vcOK && Toon.vcOK(m)) return Toon.vcMat;
      if (opts && opts.toon2 && Toon.vcMat && toon2OK(m)) { if (!vcToon2) { vcToon2 = Toon.vcMat.clone(); vcToon2.side = THREE.DoubleSide; vcToon2.userData.batched = true; } return vcToon2; }
      return null;
    }
    if (!(m.isMeshLambertMaterial || m.isMeshBasicMaterial)) return null;
    if (m.isMeshLambertMaterial && m.emissive && m.emissive.getHex() !== 0) return null;
    const key = [m.type, m.side, m.fog, m.depthWrite, m.depthTest, m.wireframe].join('|');
    let v = vcCache.get(key);
    if (!v) { v = new m.constructor({ color: 0xffffff, vertexColors: true, side: m.side, fog: m.fog, depthWrite: m.depthWrite, depthTest: m.depthTest, wireframe: m.wireframe }); v.userData.batched = true; vcCache.set(key, v); }
    return v;
  }

  // firma de un material: dos materiales con la misma firma se dibujan igual → comparten bloque (los carteles creaban un material por malla aunque la textura fuera la misma)
  const sigCache = new Map();
  function sigOf(m) {
    if (m.userData && m.userData.noSig) return m;
    if (m.userData && m.userData.dyn) return m;
    if (!(m.isMeshBasicMaterial || m.isMeshToonMaterial || m.isMeshLambertMaterial)) return m;
    if (m.envMap || m.lightMap || m.aoMap || m.alphaMap || m.bumpMap || m.normalMap || m.vertexColors) return m;
    const k = [m.type, m.map ? m.map.uuid : '-', m.color.getHex(), m.side, m.fog, m.transparent, m.opacity, m.alphaTest, m.depthWrite, m.depthTest, m.blending, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.emissive ? m.emissive.getHex() : 0, m.gradientMap ? m.gradientMap.uuid : '-', m.wireframe].join('|');
    const old = sigCache.get(k);
    if (old && old.type === m.type) return old;
    sigCache.set(k, m); return m;
  }

  // ---- ATLAS de carteles: muchas texturas pequeñas (canvas, sin repetir) → pocas páginas de 2048². Cada malla remapea su UV; se ve igual (con un borde de seguridad de 6 px). ----
  const ATLAS = 2048, GUT = 6;
  function atlasable(m, geo) {
    if (!m || !m.map || m.userData && m.userData.noAtlas) return false;
    const t = m.map, im = t.image;
    if (!im || typeof im.getContext !== 'function' || !(im.width > 0)) return false;
    if (t.wrapS !== THREE.ClampToEdgeWrapping || t.wrapT !== THREE.ClampToEdgeWrapping || t.repeat.x !== 1 || t.repeat.y !== 1 || t.offset.x !== 0 || t.offset.y !== 0 || t.rotation !== 0 || t.userData && t.userData.noAtlas) return false;
    if (im.width + 2 * GUT > ATLAS || im.height + 2 * GUT > ATLAS || im.width * im.height > 600 * 200) return false;
    const uv = geo.attributes.uv; if (!uv) return false;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); if (u < -0.001 || u > 1.001 || v < -0.001 || v > 1.001) return false; }
    return true;
  }
  // v189 · RENDIMIENTO DE CARGA: antes cada bloque acumulaba sus vértices en arreglos de JS (`push` de ~10 millones de números) que three.js copiaba al final a
  //   Float32Array (≈ 2/3 del tiempo de fusión + mucha basura). Ahora `run` cuenta primero (fase 1) y escribe después directo en arreglos tipados del
  //   tamaño exacto (fase 2). El resultado es bit a bit el mismo (prueba: docs/herramientas/prueba_agrupar_estatico.js).
  class AtlasSet {
    constructor() { this.pages = []; this.slots = new Map(); }
    // devuelve {page, x, y, w, h} (en píxeles de canvas, y desde arriba) para la textura
    slot(tex, groupKey) {
      const k = groupKey + '|' + tex.uuid; let s = this.slots.get(k); if (s) return s;
      const w = tex.image.width, h = tex.image.height, pw = w + 2 * GUT, ph = h + 2 * GUT;
      let pg = null;
      for (const q of this.pages) { if (q.key !== groupKey) continue; if (q.x + pw > ATLAS) { q.x = 0; q.y += q.rowH; q.rowH = 0; } if (q.y + ph <= ATLAS) { pg = q; break; } }
      if (!pg) { const c = document.createElement('canvas'); c.width = c.height = ATLAS; pg = { key: groupKey, canvas: c, ctx: c.getContext('2d'), x: 0, y: 0, rowH: 0, tex: null }; this.pages.push(pg); }
      const x = pg.x + GUT, y = pg.y + GUT, g = pg.ctx, im = tex.image;
      g.drawImage(im, x, y);
      g.drawImage(im, 0, 0, 1, h, x - GUT, y, GUT, h); g.drawImage(im, w - 1, 0, 1, h, x + w, y, GUT, h);   // bordes extendidos (sin sangrado entre carteles al alejarse)
      g.drawImage(im, 0, 0, w, 1, x, y - GUT, w, GUT); g.drawImage(im, 0, h - 1, w, 1, x, y + h, w, GUT);
      g.drawImage(im, 0, 0, 1, 1, x - GUT, y - GUT, GUT, GUT); g.drawImage(im, w - 1, 0, 1, 1, x + w, y - GUT, GUT, GUT); g.drawImage(im, 0, h - 1, 1, 1, x - GUT, y + h, GUT, GUT); g.drawImage(im, w - 1, h - 1, 1, 1, x + w, y + h, GUT, GUT);
      pg.x += pw; pg.rowH = Math.max(pg.rowH, ph);
      s = { pg, x, y, w, h }; this.slots.set(k, s); return s;
    }
    finish() {
      this.pages.forEach((pg) => { const t = new THREE.CanvasTexture(pg.canvas); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.name = 'atlas_carteles'; pg.tex = t; });
    }
  }

  const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _bb = new THREE.Box3();

  // roots: objetos (hijos de la escena) a procesar. opts.dyn: función extra (obj) → true si es dinámico
  function run(scene, roots, opts) {
    opts = opts || {};
    const t0 = (typeof performance !== 'undefined') ? performance.now() : 0;
    const removed = [], buckets = new Map(), info = { in: 0, out: 0, skipped: 0, dynKept: 0, meshes: 0, atlasPages: 0 };
    try {
      scene.updateMatrixWorld(true);
      const cand = [];
      const walk = (o, dynAbove) => {
        if (!o.visible) return;                                                           // oculto de entrada: no se toca (alguien lo mostrará después)
        const dyn = dynAbove || (o.userData && (o.userData.dyn || o.userData.noBatch)) || (opts.dyn && opts.dyn(o));
        if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) {
          if (dyn) { info.dynKept++; }
          else if (o.renderOrder !== 0 || o.frustumCulled === false || Array.isArray(o.material) || !o.geometry || !o.geometry.attributes.position || (o.material.userData && o.material.userData.dyn) || o.material.visible === false || (o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length)) info.skipped++;
          else cand.push(o);
        }
        const ch = o.children; for (let i = 0; i < ch.length; i++) walk(ch[i], dyn);
      };
      roots.forEach((r) => walk(r, false));
      info.in = cand.length;

      const atlas = new AtlasSet(), atlasUse = !opts.noAtlas && typeof document !== 'undefined';
      cand.forEach((o) => {
        const mat0 = o.material, mat = sigOf(mat0), tr = !!mat.transparent, vc = tr ? null : vcMaterialFor(mat, opts), geo = o.geometry;
        // textura de cartel → atlas (la clave del bloque pasa a ser el «tipo de material» + página)
        let slot = null, key = vc || mat;
        if (atlasUse && !vc && atlasable(mat, geo)) {
          const gk = [mat.type, mat.side, mat.fog, mat.transparent, mat.opacity, mat.color.getHex(), mat.depthWrite, mat.blending, mat.alphaTest].join('|');
          slot = atlas.slot(mat.map, gk); key = 'atlas|' + gk + '|' + atlas.pages.indexOf(slot.pg); }
        o.updateMatrixWorld(true); _m.copy(o.matrixWorld);
        if (!geo.boundingBox) geo.computeBoundingBox();
        _bb.copy(geo.boundingBox).applyMatrix4(_m);
        const cx = (_bb.min.x + _bb.max.x) / 2, cy = (_bb.min.y + _bb.max.y) / 2, cz = (_bb.min.z + _bb.max.z) / 2;
        const C = tr ? (opts.cellT || CELL_T) : (slot && opts.atlasBig ? CELL_A : CELL), big = (_bb.max.x - _bb.min.x) > C.x * 1.2 || (_bb.max.z - _bb.min.z) > C.z * 1.2 || (_bb.max.y - _bb.min.y) > C.y * 1.2;
        if (tr && big) { info.skipped++; return; }          // vidrio/techo translúcido grande: se deja tal cual (su orden de mezcla con el resto ya está bien)
        const small = !tr && !big && Math.max(_bb.max.x - _bb.min.x, _bb.max.y - _bb.min.y, _bb.max.z - _bb.min.z) < DETAIL_SIZE;   // v167: «detalle» (carteles, muebles, adornos) → bloques aparte que se esconden a lo lejos
        const cell = big ? 'big' : Math.floor(cx / C.x) + '_' + Math.floor(cz / C.z) + '_' + Math.floor(cy / C.y) + (small ? '_d' : '');
        const org = tr ? [(Math.floor(cx / C.x) + 0.5) * C.x, (Math.floor(cy / C.y) + 0.5) * C.y, (Math.floor(cz / C.z) + 0.5) * C.z] : null;   // transparentes: el bloque se ubica en el centro de su zona (three.js ordena por esa posición)
        let byMat = buckets.get(cell); if (!byMat) buckets.set(cell, (byMat = new Map()));
        let b = byMat.get(key); if (!b) byMat.set(key, (b = { mat: slot ? mat : key, vc: !!vc, tr, items: [], np: 0, ni: 0, P: null, N: null, U: null, C: null, I: null, base: 0, hasUV: false, pg: slot ? slot.pg : null, org }));
        // v189 · fase 1: solo se cuenta (vértices e índices por bloque) y se anota qué malla va a cuál; la fase 2 escribe en arreglos tipados del tamaño exacto
        const nV = geo.attributes.position.count; b.items.push({ o, slot, col: mat.color }); b.np += nV; b.ni += geo.index ? geo.index.count : nV; if (geo.attributes.uv) b.hasUV = true;
        removed.push(o);
      });

      // v207 · bloques CHICOS (pocos triángulos: el costo es la llamada de dibujo, no los triángulos) se juntan con los de la misma clave (material · página) de la zona vecina, en zonas 2×2×2 más grandes.
      //   Opaco solamente; los bloques con muchos triángulos siguen en su zona fina para que el recorte por frustum siga siendo bueno. opts.mergeSmall = triángulos máximos por bloque.
      if (opts.mergeSmall) {
        const T = opts.mergeSmall;
        buckets.forEach((byMat, cell) => {
          const m = /^(-?\d+)_(-?\d+)_(-?\d+)(_d)?$/.exec(String(cell)); if (!m) return;
          byMat.forEach((b, key) => {
            if (b.tr || b.ni / 3 >= T) return;
            const cc = 'c' + Math.floor(+m[1] / 2) + '_' + Math.floor(+m[2] / 2) + '_' + Math.floor(+m[3] / 2) + (m[4] || '');
            let cm = buckets.get(cc); if (!cm) buckets.set(cc, (cm = new Map()));
            const t = cm.get(key);
            if (!t) cm.set(key, b); else { for (let i = 0; i < b.items.length; i++) t.items.push(b.items[i]); t.np += b.np; t.ni += b.ni; t.hasUV = t.hasUV || b.hasUV; }
            byMat.delete(key);
          });
        });
      }

      // v189 · fase 2: se rellenan arreglos tipados del tamaño exacto (sin crecer, sin copias ni basura). Mismo orden, mismas cuentas → mismo resultado bit a bit.
      buckets.forEach((byMat) => byMat.forEach((b) => {
        const nv = b.np; if (!nv) { b.items = null; return; }
        const P = b.P = new Float32Array(nv * 3), N = b.N = new Float32Array(nv * 3), U = b.U = new Float32Array(nv * 2), C = b.vc ? (b.C = new Float32Array(nv * 3)) : null, I = b.I = new (nv > 65535 ? Uint32Array : Uint16Array)(b.ni);
        let vp = 0, vn = 0, vu = 0, vcI = 0, ii = 0, base = 0; const org = b.org, vc = b.vc;
        for (let k = 0; k < b.items.length; k++) {
          const it = b.items[k], o = it.o, slot = it.slot, col = it.col, geo = o.geometry; _m.copy(o.matrixWorld);
          const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, ca = geo.attributes.color, idx = geo.index;
          _n.getNormalMatrix(_m); const flip = _m.determinant() < 0;
          for (let i = 0; i < pos.count; i++) {
            _v.fromBufferAttribute(pos, i).applyMatrix4(_m); if (org) _v.set(_v.x - org[0], _v.y - org[1], _v.z - org[2]); P[vp++] = _v.x; P[vp++] = _v.y; P[vp++] = _v.z;
            if (nor) { _v.fromBufferAttribute(nor, i).applyMatrix3(_n).normalize(); if (flip) _v.negate(); N[vn++] = _v.x; N[vn++] = _v.y; N[vn++] = _v.z; } else { N[vn++] = 0; N[vn++] = 1; N[vn++] = 0; }
            if (uv) {
              if (slot) { U[vu++] = (slot.x + uv.getX(i) * slot.w) / ATLAS; U[vu++] = 1 - (slot.y + (1 - uv.getY(i)) * slot.h) / ATLAS; }
              else { U[vu++] = uv.getX(i); U[vu++] = uv.getY(i); }
            } else { U[vu++] = 0; U[vu++] = 0; }
            if (vc) { if (ca) { C[vcI++] = ca.getX(i); C[vcI++] = ca.getY(i); C[vcI++] = ca.getZ(i); } else { C[vcI++] = col.r; C[vcI++] = col.g; C[vcI++] = col.b; } }
          }
          const nI = idx ? idx.count : pos.count;
          for (let i = 0; i < nI; i += 3) {
            const a = idx ? idx.getX(i) : i, c1 = idx ? idx.getX(i + 1) : i + 1, c2 = idx ? idx.getX(i + 2) : i + 2;
            if (flip) { I[ii++] = a + base; I[ii++] = c2 + base; I[ii++] = c1 + base; } else { I[ii++] = a + base; I[ii++] = c1 + base; I[ii++] = c2 + base; }
          }
          base += pos.count;
        }
        b.base = base; b.items = null;
      }));

      // se crean las mallas fusionadas y recién entonces se retiran las originales (si algo falla antes, no se pierde nada)
      const made = [], atlasMat = new Map();
      if (atlas.pages.length) atlas.finish();
      buckets.forEach((byMat, cell) => byMat.forEach((b) => {
        if (b.pg) {   // material del atlas: copia del original con la textura de la página (una por página y tipo)
          const mk = b.pg.canvas.__id || (b.pg.canvas.__id = Math.random().toString(36).slice(2)), kk = mk + '|' + b.mat.uuid;
          let am = atlasMat.get(kk); if (!am) { am = b.mat.clone(); am.map = b.pg.tex; am.userData = Object.assign({}, b.mat.userData, { batched: true }); atlasMat.set(kk, am); }
          b.mat = am;
        }
        if (!b.np) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(b.U, 2));
        if (b.vc) g.setAttribute('color', new THREE.BufferAttribute(b.C, 3));
        g.setIndex(new THREE.BufferAttribute(b.I, 1));
        g.computeBoundingSphere(); g.computeBoundingBox();
        const mesh = new THREE.Mesh(g, b.mat); if (b.org) mesh.position.set(b.org[0], b.org[1], b.org[2]); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.userData.batch = cell; if (/_d$/.test(String(cell))) mesh.userData.detail = true; mesh.userData.noZone = true; made.push(mesh);
      }));
      made.forEach((m) => scene.add(m));
      const parents = new Set();
      {   // v189: se retiran por padre de una sola vez (antes `remove` uno por uno hacía un indexOf sobre miles de hijos: cuadrático)
        const byParent = new Map();
        removed.forEach((o) => { const p = o.parent; if (!p) return; parents.add(p); let st = byParent.get(p); if (!st) byParent.set(p, (st = new Set())); st.add(o); });
        byParent.forEach((st, p) => { p.children = p.children.filter((c) => !st.has(c)); st.forEach((o) => { o.parent = null; o.dispatchEvent({ type: 'removed' }); }); });
      }
      // grupos que quedaron vacíos (sin luces ni nada colgando) se retiran para que three.js no los recorra
      let pass = 0, changed = true;
      while (changed && pass++ < 6) {
        changed = false;
        parents.forEach((p) => { if (p !== scene && p.parent && p.children.length === 0 && !p.isLight && !(p.userData && (p.userData.dyn || p.userData.noBatch || p.userData.keep))) { const pp = p.parent; pp.remove(p); parents.delete(p); parents.add(pp); changed = true; } });
      }
      info.out = made.length; info.meshes = made.length; info.atlasPages = atlas.pages.length;
      info.ms = ((typeof performance !== 'undefined') ? performance.now() : 0) - t0;
      return info;
    } catch (e) {
      console.warn('[StaticBatch] se deja la escena como estaba:', e);
      return null;
    }
  }
  return { run, vcMaterialFor };
})();
// world.js del Capítulo 2 «La Plaza».
// Una avenida larga, de noche y con el cielo rojo, que termina en un CRUCE:
//   · al frente (oeste)  → la PLAZA CENTRAL con el refugio iluminado por reflectores
//   · a la derecha (norte) → la AUTOPISTA NORTE, a oscuras, con carros incendiados
//   · a la izquierda (sur) → calle cortada por un camión volcado
// Tiene la misma API que el mundo del capítulo 1 (colliders, items, surfaces, bound, doors, movers, setMood, update…), así el motor no nota la diferencia.
// Todo queda lejos del súper del capítulo 1 (z ≈ 300). La avenida corre a lo largo de X y el carro avanza hacia -X (oeste).
const LAYOUT2 = {
  z0: 300,            // eje de la avenida
  laneZ: 297,         // carril por el que va el carro (derecha, yendo al oeste)
  xStart: 70,         // principio de la avenida
  xCar0: 34,          // donde arranca el carro
  stopX: -289,        // donde frena frente al cruce
  xAveEnd: -303,      // fin de la avenida = borde este de la calle transversal
  xJ: -312,           // eje de la calle transversal (autopista al norte / calle cortada al sur)
  plazaX0: -321, plazaX1: -396,   // la plaza ocupa x de -321 a -396
  refugeX: -397,      // fachada del refugio (mira al este)
};
const World = (() => {
  function build(scene) {
    const LAY = LAYOUT2;
    const colliders = [], items = [], surfaces = [], movers = [], doors = [];
    const bound = { x: 700, z: 700, zMax: 900, xCity: 700, xFront: 700 };   // límites enormes: en este capítulo Fede va dentro del carro
    let seed = 23;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const range = (a, b) => a + (b - a) * rnd();
    const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
    const SKY = 0x3a0a12;                     // rojo muy oscuro (más tarde que en el capítulo 1)

    scene.background = new THREE.Color(SKY);
    const amb = new THREE.AmbientLight(0xffffff, 0.3);
    const sun = new THREE.DirectionalLight(0xff8a70, 0.26);
    sun.position.set(-30, 40, 20);
    scene.add(amb, sun);
    window.__BLOOM_MUL = 0.45; window.__BLOOM_THR = 0.07;   // v148: la plaza se veía quemada (blanco); menos resplandor
    let interiorK = 1;                        // v148: dentro del mall baja la luz ambiente y se apaga el «sol» (ver showMall)
    Lighting.attach(scene);                   // halos y rayos de luz (motor/lighting.js)
    const moodFog = new THREE.Fog(SKY, 22, 160); scene.fog = moodFog;   // UNA sola niebla (ver nota v91 del cap. 1: nunca crear una nueva)

    // ---------- ayudas de construcción ----------
    const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
    const mat = (color, map) => Toon.mat(color, map);
    const solid = (x0, x1, z0, z1) => { colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }); };
    // caja de caricatura (sin contorno por defecto: t = 0). o.solid agrega colisión.
    const box = (w, h, d, color, x, y, z, o = {}) => {
      const m = Toon.box(w, h, d, color, o.t === undefined ? 0 : o.t);
      m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; scene.add(m);
      if (o.solid) solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
      return m;
    };
    const cyl = (r0, r1, h, color, x, y, z, seg = 10, t = 0) => { const m = Toon.make(new THREE.CylinderGeometry(r0, r1, h, seg), color, t); m.position.set(x, y, z); scene.add(m); return m; };
    const flat = (geo, tex, color, x, y, z, o = {}) => {   // plano acostado (calzada, plaza…) con textura repetida
      if (tex) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; if (o.rep) tex.repeat.set(o.rep[0], o.rep[1]); }
      const m = new THREE.Mesh(geo, mat(color === undefined ? 0xffffff : color, tex)); m.position.set(x, y, z); scene.add(m); return m;
    };
    const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const animated = [];                      // cosas que se mueven o titilan en update()
    const fires = [];                         // fuegos {fx, x, z}
    const lampLights = [];                    // luces de farolas que titilan
    // ============================================================
    //  v189 · REJILLA DE COLISIONES. El mall tiene ~11.100 cajas de colisión y el jugador las recorría TODAS, 3 veces por cuadro (≈ 1,6 ms por cuadro).
    //  Ahora el mundo ofrece `colNear(x, z, r)`: los ÍNDICES (ordenados, sin repetir) de las cajas cercanas a ese punto. Se revisan en el mismo orden en que
    //  estaban en `colliders`, así que el resultado es idéntico al de recorrer todas (prueba: docs/herramientas/prueba_rejilla_colisiones.js).
    //  La rejilla se rearma sola cuando cambia el largo de `colliders` o alguien llama `world.colTouch()` (puertas que se abren, muros que se mueven).
    //  Las cajas marcadas `dyn = true` (se mueven cada cuadro: puertas de los ascensores) y las enormes se revisan siempre.
    // ============================================================
    let colRev = 0;
    const colTouch = () => { colRev++; };
    const ColGrid = (() => {
      const CS = 8, MARGIN = 1.6, OFF = 4096, W = 8192;
      let cells = new Map(), n = -1, rev = -1, always = [];
      const buf = [];
      function build() {
        cells = new Map(); always = [];
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          if (c.dyn || !(Math.abs(c.minX) < 3e4 && Math.abs(c.maxX) < 3e4 && Math.abs(c.minZ) < 3e4 && Math.abs(c.maxZ) < 3e4)) { always.push(i); continue; }
          const x0 = Math.floor(c.minX / CS), x1 = Math.floor(c.maxX / CS), z0 = Math.floor(c.minZ / CS), z1 = Math.floor(c.maxZ / CS);
          if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) { always.push(i); continue; }
          for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const k = (ix + OFF) * W + (iz + OFF); let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(i); }
        }
        n = colliders.length; rev = colRev;
      }
      // índices de las cajas que pueden tocar a un círculo de radio r en (x, z) (con margen para los empujones en cadena). El arreglo se reutiliza.
      function near(x, z, r) {
        if (n !== colliders.length || rev !== colRev) build();
        const m = r + MARGIN, ix0 = Math.floor((x - m) / CS), ix1 = Math.floor((x + m) / CS), iz0 = Math.floor((z - m) / CS), iz1 = Math.floor((z + m) / CS);
        let len = 0;
        for (let k = 0; k < always.length; k++) buf[len++] = always[k];
        for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) { const a = cells.get((ix + OFF) * W + (iz + OFF)); if (a) for (let k = 0; k < a.length; k++) buf[len++] = a[k]; }
        buf.length = len; buf.sort((p, q) => p - q);
        let w = 0; for (let k = 0; k < len; k++) if (k === 0 || buf[k] !== buf[k - 1]) buf[w++] = buf[k];
        buf.length = w; return buf;
      }
      return { near, build };
    })();
    // ============================================================
    //  Calzadas: avenida (a lo largo de X) y calle transversal (a lo largo de Z)
    // ============================================================
    const asphaltTex = () => canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#25252b'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = 28 + ((rnd() * 28) | 0); g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 5) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
      g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 7; i++) g.fillRect(rnd() * w, h * (0.25 + rnd() * 0.5), 60 + rnd() * 140, 5 + rnd() * 7);   // manchas y marcas de goma
      g.fillStyle = '#d6b022'; g.fillRect(0, h / 2 - 8, w, 3); g.fillRect(0, h / 2 + 5, w, 3);                                                     // doble línea amarilla
      g.fillStyle = '#cfcfc6'; [h * 0.25, h * 0.75].forEach((yy) => { g.fillRect(36, yy - 2, 170, 4); g.fillRect(300, yy - 2, 170, 4); });         // rayas de carril discontinuas
      g.fillRect(0, 10, w, 3); g.fillRect(0, h - 13, w, 3);                                                                                        // bordes
    });
    const ROAD_W = 18;
    const roadMesh = (len, cx, cz, alongZ) => {
      const geo = new THREE.PlaneGeometry(len, ROAD_W); geo.rotateX(-Math.PI / 2); if (alongZ) geo.rotateY(Math.PI / 2);
      return flat(geo, asphaltTex(), 0xffffff, cx, 0.02, cz, { rep: [len / 12, 1] });
    };
    // suelo oscuro de toda la zona (tierra / cemento)
    flat(new THREE.PlaneGeometry(1400, 900).rotateX(-Math.PI / 2), null, 0x1b1517, -150, -0.04, LAY.z0, {});
    // avenida: desde xStart hasta el borde de la calle transversal
    roadMesh(LAY.xStart - LAY.xAveEnd, (LAY.xStart + LAY.xAveEnd) / 2, LAY.z0, false);
    // calle transversal (a lo largo de Z): al norte la AUTOPISTA (260 m), al sur la calle cortada (80 m); cubre también el cruce
    roadMesh(340, LAY.xJ, LAY.z0 - 90, true);
    // veredas de la avenida (bloque bajo con cordón)
    const curb = 0x6a645f;
    [-1, 1].forEach((s) => {
      const xe = LAY.xAveEnd + 3.6, L = LAY.xStart - xe;   // termina donde empieza la vereda de la calle transversal
      box(L, 0.18, 3.6, curb, (LAY.xStart + xe) / 2, 0.09, LAY.z0 + s * (ROAD_W / 2 + 1.8));
    });
    // veredas de la calle transversal
    [-1, 1].forEach((s) => {
      box(3.6, 0.18, 250, curb, LAY.xJ + s * (ROAD_W / 2 + 1.8), 0.09, LAY.z0 - ROAD_W / 2 - 125);          // a lo largo de la autopista
      box(3.6, 0.18, 70, curb, LAY.xJ + s * (ROAD_W / 2 + 1.8), 0.09, LAY.z0 + ROAD_W / 2 + 35);            // calle cortada
    });
    // alcantarillas con vapor tenue y basura en la calzada (detalles bajos y baratos)
    for (let i = 0; i < 26; i++) {
      const x = range(LAY.xAveEnd + 12, LAY.xStart - 6), z = LAY.z0 + (rnd() < 0.5 ? -1 : 1) * range(4.2, 8.0);
      if (rnd() < 0.5) box(range(0.4, 1.1), 0.12, range(0.3, 0.8), pick([0x2b2b30, 0x3a3328, 0x2c3a2c, 0x4a2b2b]), x, 0.1, z, { ry: range(0, 3) });   // bolsas / cajas tiradas
      else { const m = cyl(0.42, 0.42, 0.03, 0x111114, x, 0.04, z, 12); m.rotation.y = 0; }                                                                // tapa de alcantarilla
    }
    // ============================================================
    //  Edificios a los dos lados de la avenida (con ventanas que brillan y locales cerrados)
    // ============================================================
    const WALLS = [0x8a7468, 0x6d7885, 0x927f68, 0x66766c, 0x84646f, 0x7b7b86, 0x9a7a6a, 0x70685f];
    // fachada: 4×4 celdas de ventana (la textura base es clara y se tiñe con el color del edificio; las ventanas encendidas van en un mapa emisivo aparte)
    const facadeVariants = [];
    for (let v = 0; v < 4; v++) {
      const lit = [];
      const diff = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#e6e2dc'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { const q = 200 + ((rnd() * 40) | 0); g.fillStyle = 'rgb(' + q + ',' + q + ',' + (q - 6) + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
        g.fillStyle = 'rgba(0,0,0,.10)'; for (let r = 0; r < 4; r++) g.fillRect(0, r * 64, w, 2);                       // cornisas
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const x = c * 64 + 14, y = r * 64 + 14, on = rnd() < 0.09, broken = !on && rnd() < 0.16;
          g.fillStyle = on ? '#fff0c0' : broken ? '#050507' : '#1c2430'; g.fillRect(x, y, 36, 36);
          g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, y, 36, 5);
          g.fillStyle = '#9d968d'; g.fillRect(x - 3, y + 36, 42, 4);                                                   // alféizar
          if (on) lit.push([x, y]);
        }
      });
      const emi = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb25a'; lit.forEach(([x, y]) => g.fillRect(x, y, 36, 36)); });
      facadeVariants.push({ diff, emi });
    }
    // locales de planta baja: persiana, vidrio roto, cartel (el cartel a veces brilla)
    const shopVariants = [];
    for (let v = 0; v < 6; v++) {
      const neon = pick(['#35e08a', '#ff4a4a', '#52b8ff', '#ffc23a']), neonOn = rnd() < 0.5;
      const shut = rnd() < 0.5;
      const diff = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#4a4540'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1b1f26'; g.fillRect(14, 36, w - 28, h - 44);                                                  // vidriera
        if (shut) { g.fillStyle = '#7d7b78'; g.fillRect(14, 36, w - 28, 60); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(14, 38 + i * 5, w - 28, 1.5); } }
        if (shut) {   // graffiti de pinceladas sobre la persiana
          g.lineCap = 'round'; g.lineJoin = 'round';
          for (let k = 0; k < 3; k++) {
            g.strokeStyle = pick(['#ff5c9a', '#f2f2f2', '#4fd0e8', '#f2d04a', '#15151a']); g.lineWidth = 4 + rnd() * 4; g.beginPath();
            let gx = 20 + rnd() * 60, gy = 44 + rnd() * 40; g.moveTo(gx, gy);
            for (let q = 0; q < 5; q++) { gx += 22 + rnd() * 24; gy += (q % 2 ? 1 : -1) * (8 + rnd() * 14); g.lineTo(gx, Math.max(40, Math.min(96, gy))); }
            g.stroke();
          }
        }
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 100); g.lineTo(70, 60); g.lineTo(54, 50); g.moveTo(70, 60); g.lineTo(96, 84); g.stroke();   // vidrio roto
        g.fillStyle = '#26211d'; g.fillRect(14, 6, w - 28, 24);
        g.fillStyle = neon; g.globalAlpha = neonOn ? 1 : 0.35; g.fillRect(24, 12, w - 48, 12); g.globalAlpha = 1;      // cartel
        g.fillStyle = '#1a1a1a'; g.fillRect(w / 2 - 14, 40, 28, h - 48);                                              // puerta
      });
      const emi = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); if (neonOn) { g.fillStyle = neon; g.fillRect(24, 12, w - 48, 12); } });
      shopVariants.push({ diff, emi });
    }
    const litMat = (color, V, rx, ry) => {   // material toon con mapa emisivo (ventanas encendidas), una copia por edificio por la repetición
      const d = V.diff.clone(), e = V.emi.clone();
      [d, e].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; });
      const m = mat(color, d).clone(); m.emissiveMap = e; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0.95; return m;
    };
    const roofMat = mat(0x2a2527);
    // carteles de local con nombre (una textura por nombre, se reutiliza). [texto, fondo, letras]
    const SHOPS2 = [['LIBRERÍA', '#1f2a44', '#ffd27a'], ['FARMACIA', '#0f5a3a', '#eafff2'], ['PANADERÍA', '#6a3b1a', '#ffe3b0'], ['KIOSCO', '#7a1c24', '#fff1c8'], ['FERRETERÍA', '#8a5a12', '#1a1208'],
      ['CAFÉ', '#2b1d17', '#ffb86a'], ['BANCO', '#16365e', '#e8f0ff'], ['HOTEL', '#3a1f4a', '#ffd0f0'], ['PIZZERÍA', '#a52a22', '#ffe9a0'], ['BAR', '#1c1730', '#ff7ad8'], ['CLÍNICA', '#e8f1f5', '#1f6fa8'],
      ['ZAPATERÍA', '#4a2a1a', '#f6d8b0'], ['SUPERMERCADO', '#1a5a2a', '#ffffff'], ['SE ALQUILA', '#d8d4c8', '#7a1c1c'], ['GIMNASIO', '#222831', '#7dffb0'], ['ÓPTICA', '#23405a', '#bfe9ff']];
    const signTex = SHOPS2.map(([txt, bg, fg]) => canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 64; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif';
      while (g.measureText(txt).width > w - 56 && fs > 24) { fs -= 4; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif'; }
      g.fillText(txt, w / 2, h / 2 + 4);
      g.globalAlpha = 0.25; g.fillStyle = '#000'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2); g.globalAlpha = 1;   // mugre
    }));
    const faces = [];   // fachadas hacia la avenida: las usa 04_mobiliario para pegar afiches
    let signN = 0;
    const SHOP_H = 4.2;
    // un edificio: planta baja (local) + torre de ventanas + techo con detalles. (cx, cz) = centro de la base. side: -1 norte / +1 sur
    function building(cx, cz, w, h, d, side) {
      const color = pick(WALLS), V = facadeVariants[(rnd() * 4) | 0], S = shopVariants[(rnd() * shopVariants.length) | 0];
      const up = h - SHOP_H;
      const upper = Toon.makeMulti(new THREE.BoxGeometry(w, up, d), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 || i === 3) ? roofMat : litMat(color, V, Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(up / 3.4)))), 0);
      upper.position.set(cx, SHOP_H + up / 2, cz); scene.add(upper);
      const shop = Toon.makeMulti(new THREE.BoxGeometry(w, SHOP_H, d), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 || i === 3) ? roofMat : litMat(0xffffff, S, Math.max(1, Math.round(w / 8)), 1)), 0);
      shop.position.set(cx, SHOP_H / 2, cz); scene.add(shop);
      solid(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
      // detalles del techo: tanque, antena o caja de ascensor
      const r = rnd();
      if (r < 0.3) cyl(1.1, 1.1, 2.0, 0x4a423c, cx + range(-w / 3, w / 3), h + 1.0, cz + range(-d / 4, d / 4), 10);
      else if (r < 0.6) cyl(0.05, 0.05, 6, 0x222222, cx + range(-w / 3, w / 3), h + 3, cz + range(-d / 4, d / 4), 4);
      else if (r < 0.8) box(3, 2.4, 3, 0x3b3532, cx + range(-w / 3, w / 3), h + 1.2, cz + range(-d / 4, d / 4));
      // cartel con el nombre del local, sobre la marquesina, mirando a la avenida
      { const k = (signN++ * 5 + ((rnd() * 3) | 0)) % SHOPS2.length, sw = Math.min(w - 2, 8.2), dim = 0.55 + rnd() * 0.4;
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 4), new THREE.MeshBasicMaterial({ map: signTex[k], color: new THREE.Color(dim, dim, dim) }));
        const zf = side * faceZ; sg.position.set(cx, SHOP_H + 1.5, LAY.z0 + zf - side * 0.07); if (side === 1) sg.rotation.y = Math.PI; scene.add(sg);
        if (rnd() < 0.3) { const dk = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 4), new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, opacity: 0.55 })); dk.position.copy(sg.position); dk.position.z -= side * 0.01; dk.rotation.y = sg.rotation.y; scene.add(dk); }   // cartel apagado / sucio
        faces.push({ cx, w, h, side }); }
      // marquesina oscura sobre el local (sobresale hacia la calle)
      const fz = side === -1 ? d / 2 + 0.5 : -(d / 2 + 0.5);
      box(w, 0.25, 1.1, 0x1f1b19, cx, SHOP_H + 0.05, cz + fz);
    }
    // fila de edificios a un lado de la avenida
    const faceZ = ROAD_W / 2 + 3.6 + 0.3;
    function row(side) {
      let x = LAY.xStart;
      const xEnd = LAY.xAveEnd + 4;
      while (x > xEnd + 14) {
        if (rnd() < 0.1) { x -= range(7, 9); continue; }                       // callejón entre edificios
        const w = range(11, 19), h = range(11, 30), d = range(16, 24);
        const cx = x - w / 2; if (cx - w / 2 < xEnd) break;
        building(cx, LAY.z0 + side * (faceZ + d / 2), w, h, d, side);
        x -= w + 0.5;
      }
    }
    row(-1); row(1);
    // edificios que enmarcan la plaza (norte y sur) y fondo del refugio a los lados
    for (let i = 0; i < 4; i++) {
      const w = range(14, 18), cx = LAY.plazaX0 - 6 - i * 19;
      building(cx, LAY.z0 - 56 - 10, w, range(12, 24), 20, -1);
      building(cx, LAY.z0 + 56 + 10, w, range(12, 24), 20, 1);
    }
    // ---- horizonte: siluetas oscuras a lo lejos (no les afecta la niebla; son más oscuras que el cielo) ----
    const sky = new THREE.MeshBasicMaterial({ color: 0x1a060b, fog: false });
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2, R = range(330, 430), w = range(18, 40), h = range(26, 90);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, range(14, 30)), sky);
      m.position.set(-190 + Math.cos(ang) * R, h / 2 - 2, LAY.z0 + Math.sin(ang) * R); m.rotation.y = ang; m.userData.noZone = true; scene.add(m);
    }
    // ============================================================
    //  Farolas (casi todas muertas), carros abandonados, fuegos y carteles
    // ============================================================
    function lamp(x, side, lit) {
      const z = LAY.z0 + side * 10.4, hz = z - side * 2.1;
      cyl(0.09, 0.12, 7.4, 0x1c1c20, x, 3.7, z, 6);                                  // poste
      box(0.12, 0.12, 2.2, 0x1c1c20, x, 7.35, z - side * 1.0);                       // brazo sobre la calzada
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.3), lit ? new THREE.MeshBasicMaterial({ color: 0xfff2cc }) : mat(0x2a2a2e));
      head.position.set(x, 7.25, hz); scene.add(head);
      if (!lit) return;
      const L = new THREE.PointLight(0xffd7a0, 1.3, 22, 2); L.position.set(x, 6.9, hz); scene.add(L);
      lampLights.push({ l: L, base: 1.3, ph: rnd() * 50, flick: rnd() < 0.5 });
      Lighting.halo(x, 7.2, hz, { color: 0xffd9a0, size: 7, power: 0.6, flick: 'lamp', tag: 'lamp' });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(6.5, 20), glowMat(0xffc27a, 0.14)); pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.06, hz); scene.add(pool);   // charco de luz en la calzada
    }
    for (let x = LAY.xStart - 8; x > LAY.xAveEnd + 8; x -= 26) {
      lamp(x, -1, rnd() < 0.34);
      lamp(x - 13, 1, rnd() < 0.34);
    }
    // fuego con luz propia (Fire.make de motor/fire.js). Se anima en update() solo cerca de la cámara.
    function addFire(x, z, s, o = {}) {
      const L = new THREE.PointLight(0xff7a30, 2.4, 26, 2); L.position.set(x, 1.6 * s, z); scene.add(L);
      const fx = Fire.make(scene, { x, y: o.y || 0, z, s, detail: o.detail || 'low', smoke: true, light: L, lightBase: 2.4 });
      fires.push({ fx, x, z, nr: true });
      return fx;
    }
    // carro abandonado. Frente del modelo = +X; ry = π → mira al oeste.
    function wreck(type, color, x, z, ry, o = {}) {
      const v = Vehicles.build(type, color, { rust: o.rust === undefined ? 0.7 : o.rust });
      v.position.set(x, o.y || 0, z); v.rotation.y = ry; if (o.roll) v.rotation.z = o.roll; scene.add(v);
      const hl = Vehicles.halfLength(type), c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), ex = hl * c + 1.0 * s, ez = hl * s + 1.0 * c;
      solid(x - ex, x + ex, z - ez, z + ez);
      if (o.fire) addFire(x, z, o.fire, { y: o.fireY });
      return v;
    }
    // estacionados (vacíos, a los costados) y chocados (en el carril izquierdo, lejos del camino del carro)
    [[44, -1, 'sedan', 0x2f6fd6], [10, 1, 'hatch', 0xd98a3a], [-18, -1, 'van', 0xe9e9e4], [-56, 1, 'sedan', 0x8a8f99], [-110, -1, 'hatch', 0x3f9b6a],
     [-150, 1, 'sedan', 0x9c2b25], [-176, -1, 'pickup', 0x444b57], [-214, 1, 'hatch', 0xf2c230], [-236, -1, 'sedan', 0x6b3f1d]].forEach(([x, side, type, col]) => {
      wreck(type, col, x, LAY.z0 + side * 7.5, rnd() < 0.5 ? Math.PI : 0, { rust: 0.4 });
    });
    wreck('sedan', 0x2b3a67, -90, LAY.z0 + 3.4, 0.55, { fire: 1.15 });                    // chocado y ardiendo (junto a donde esperan las sombras)
    wreck('van', 0xb9b9b0, -88.5, LAY.z0 + 7.4, 2.2, { rust: 0.9 });
    wreck('hatch', 0x1f8f4e, -196, LAY.z0 + 4.2, -0.35, { fire: 0.9 });
    wreck('van', 0xf2f2ee, LAY.xJ + 1, LAY.z0 + 34, 1.15, { roll: Math.PI / 2, y: 1.0, fire: 1.5, fireY: 0.6, rust: 1 });   // camión volcado: corta la calle del sur
    wreck('sedan', 0x8a3b30, LAY.xJ - 4, LAY.z0 + 24, 0.2, { fire: 1.0 });
    // ---- carteles de la avenida (miran al este: los ve el carro que viene hacia el oeste) ----
    function signBoard(x, z, w, h, tex, y0 = 3.6) {
      const post = (dz) => cyl(0.07, 0.07, y0 + h / 2, 0x2a2a2e, x, (y0 + h / 2) / 2, z + dz, 6);
      post(-w / 2 + 0.4); post(w / 2 - 0.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 }));
      m.position.set(x + 0.08, y0 + h / 2, z); m.rotation.y = Math.PI / 2; scene.add(m);
      return m;
    }
    const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const arrowRight = (g, x, y, s) => { g.beginPath(); g.moveTo(x - s, y - s * 0.28); g.lineTo(x + s * 0.3, y - s * 0.28); g.lineTo(x + s * 0.3, y - s * 0.7); g.lineTo(x + s, y); g.lineTo(x + s * 0.3, y + s * 0.7); g.lineTo(x + s * 0.3, y + s * 0.28); g.lineTo(x - s, y + s * 0.28); g.closePath(); g.fill(); };
    const arrowUp = (g, x, y, s) => { g.beginPath(); g.moveTo(x - s * 0.28, y + s); g.lineTo(x - s * 0.28, y - s * 0.3); g.lineTo(x - s * 0.7, y - s * 0.3); g.lineTo(x, y - s); g.lineTo(x + s * 0.7, y - s * 0.3); g.lineTo(x + s * 0.28, y - s * 0.3); g.lineTo(x + s * 0.28, y + s); g.closePath(); g.fill(); };
    const texAutopista = canvasTex(512, 220, (g, w, h) => {
      g.fillStyle = '#0d5a34'; roundRect(g, 4, 4, w - 8, h - 8, 18); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 12); g.stroke();
      g.fillStyle = '#f4f4ee'; g.font = '900 54px Arial Black, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('AUTOPISTA', 34, 78); g.fillText('NORTE', 34, 138);
      g.font = '700 34px Arial, sans-serif'; g.fillText('PUENTE · 38 km', 34, 186); arrowRight(g, 410, 110, 70);
    });
    const texPlaza = canvasTex(512, 220, (g, w, h) => {
      g.fillStyle = '#134a8a'; roundRect(g, 4, 4, w - 8, h - 8, 18); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 12); g.stroke();
      g.fillStyle = '#f4f4ee'; g.font = '900 52px Arial Black, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('PLAZA', 34, 80); g.fillText('CENTRAL', 34, 140);
      g.font = '700 32px Arial, sans-serif'; g.fillText('REFUGIO · 100 m', 34, 186); arrowUp(g, 420, 112, 66);
    });
    signBoard(LAY.xAveEnd + 46, LAY.z0 - 11.4, 5.4, 2.3, texAutopista);   // a la derecha (norte), antes del cruce
    signBoard(LAY.xAveEnd + 66, LAY.z0 + 11.4, 5.4, 2.3, texPlaza);       // a la izquierda (sur)
    // ============================================================
    //  Más ciudad y más carteles (v142): todo barato (cajas, planos, sin luces nuevas)
    //  Usa: box, cyl, canvasTex, roundRect, animated, faces (de 03_edificios), SHOP_H, ROAD_W
    // ============================================================
    const basic = (color) => new THREE.MeshBasicMaterial({ color });
    const plane = (w, h, tex, x, y, z, ry, o = {}) => {   // cartel plano (normal hacia +X con ry = π/2)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: o.tint || 0xdcdcdc, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.alpha, opacity: o.alpha || 1 }));
      m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
    };

    // ---- pórtico sobre la avenida: panel LED ámbar que titila ----
    {
      const gx = LAY.xAveEnd + 92, zA = LAY.z0 - 11.8, zB = LAY.z0 + 11.8;
      [zA, zB].forEach((z) => cyl(0.16, 0.2, 7.2, 0x2a2a30, gx, 3.6, z, 8));
      box(0.35, 0.4, zB - zA, 0x2a2a30, gx, 7.1, LAY.z0);
      const led = canvasTex(1024, 160, (g, w, h) => {
        g.fillStyle = '#0a0705'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2a12'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = '#ffb21e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 64px Arial Black, Arial, sans-serif';
        g.fillText('EVACUACIÓN · PLAZA CENTRAL', w / 2, 56); g.font = '900 44px Arial Black, Arial, sans-serif'; g.fillStyle = '#ff6a3a'; g.fillText('NO USE LA AUTOPISTA', w / 2, 122);
        g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);   // líneas de puntos LED
      });
      const pan = plane(14, 2.2, led, gx + 0.25, 6.0, LAY.z0, Math.PI / 2, { tint: 0xffffff });
      animated.push((dt, t) => { const n = Math.sin(t * 37) * Math.sin(t * 11.3); const k = n > 0.9 ? 0.15 : 0.8 + 0.2 * Math.sin(t * 5); pan.material.color.setRGB(k, k, k); });
    }

    // ---- paso de cebra antes del cruce y semáforos (uno parpadea ámbar, el otro muerto) ----
    for (let z = LAY.z0 - 8; z <= LAY.z0 + 8.01; z += 1.5) box(3.0, 0.03, 0.75, 0xcfcfc4, LAY.xAveEnd + 4.5, 0.045, z);
    [-1, 1].forEach((s, i) => {
      const x = LAY.xAveEnd + 2.0, z = LAY.z0 + s * 9.7;
      cyl(0.08, 0.1, 5.0, 0x1c1c20, x, 2.5, z, 6);
      box(0.4, 1.15, 0.4, 0x15151a, x + 0.05, 4.6, z);
      const cols = [[0x6a1212, 0xff2a2a], [0x6a4a0a, 0xffb020], [0x0f3a1c, 0x2fd070]];
      const lamps = cols.map(([off], k) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.26), basic(off)); l.position.set(x + 0.27, 4.95 - k * 0.36, z); scene.add(l); return l; });
      if (i === 0) animated.push((dt, t) => { lamps[1].material.color.setHex(Math.sin(t * 4) > 0 ? 0xffb020 : 0x3a2406); });
      else animated.push((dt, t) => { lamps[0].material.color.setHex(Math.sin(t * 29) * Math.sin(t * 7.1) > 0.92 ? 0xff2a2a : 0x6a1212); });
    });

    // ---- banderines (cartel perpendicular a la fachada) en algunos locales ----
    const bladeTex = [['FARMACIA', '24 H', '#0f5a3a'], ['HOTEL', '★★', '#3a1f4a'], ['CAFÉ', '☕', '#2b1d17'], ['REFUGIO', '▶ PLAZA', '#134a8a']].map(([a, b, bg]) => canvasTex(160, 256, (g, w, h) => {
      g.fillStyle = bg; roundRect(g, 4, 4, w - 8, h - 8, 14); g.fill(); g.strokeStyle = '#f2efe6'; g.lineWidth = 5; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
      g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 40; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif';
      while (g.measureText(a).width > w - 40 && fs > 16) { fs -= 2; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif'; }
      g.fillText(a, w / 2, h * 0.38); g.font = '700 34px Arial, sans-serif'; g.fillText(b, w / 2, h * 0.68);
    }));
    let bn = 0;
    faces.forEach((f) => {
      if (rnd() > 0.45) return;
      const x = f.cx + f.w / 2 - 0.5, z = LAY.z0 + f.side * (ROAD_W / 2 + 3.9 - 1.15);
      plane(1.1, 1.7, bladeTex[bn++ % bladeTex.length], x, SHOP_H + 1.4, z, Math.PI / 2, { double: true, tint: 0xc8c8c8 });
      box(0.06, 0.06, 1.2, 0x222226, x, SHOP_H + 2.3, z + f.side * 0.55);   // brazo que lo sostiene
    });

    // ---- paradas de bus con afiche ----
    const texBus = canvasTex(256, 160, (g, w, h) => {
      g.fillStyle = '#1b2a3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd24a'; g.fillRect(0, 0, w, 34); g.fillStyle = '#1a1a1a'; g.font = '900 24px Arial Black, Arial'; g.textAlign = 'left'; g.fillText('LÍNEA 14 · SUSPENDIDA', 10, 25);
      g.fillStyle = '#e8e8e8'; g.font = '700 22px Arial'; g.fillText('Hasta nuevo aviso', 12, 76); g.fillText('permanezca en refugio', 12, 104); g.fillStyle = '#ff5a4a'; g.fillRect(12, 124, w - 24, 4);
    });
    [[-80, -1], [-125, 1], [24, -1]].forEach(([x, s]) => {
      const z = LAY.z0 + s * 11.6;
      box(3.2, 0.12, 1.7, 0x2a2a30, x, 2.6, z);                                      // techo
      [-1.5, 1.5].forEach((dx) => box(0.1, 2.6, 0.1, 0x2a2a30, x + dx, 1.3, z));
      box(3.1, 1.9, 0.05, 0x1a2a30, x, 1.5, z + s * 0.8).material.transparent = true;   // vidrio de fondo
      box(3.0, 0.1, 0.55, 0x4a3f36, x, 0.55, z + s * 0.45);                           // banca
      plane(1.3, 0.82, texBus, x + 0.4, 1.6, z + s * 0.77, s === -1 ? 0 : Math.PI);
    });

    // ---- afiches pegados en los postes de las farolas ----
    const flyerTex = [['DESAPARECIDO', '#f2efe6', '#7a1c1c'], ['NO SALGAS', '#1a1a1a', '#ffd24a'], ['REFUGIO', '#134a8a', '#f2efe6']].map(([t, bg, fg]) => canvasTex(128, 176, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 17px Arial Black, Arial'; g.fillText(t, w / 2, 26);
      g.fillRect(34, 40, 60, 70); g.fillStyle = bg; g.beginPath(); g.arc(64, 66, 13, 0, 7); g.fill(); g.fillRect(48, 82, 32, 22);   // retrato
      g.fillStyle = fg; g.fillRect(20, 126, 88, 4); g.fillRect(28, 140, 72, 4); g.fillRect(36, 154, 56, 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }));
    for (let x = LAY.xStart - 8, i = 0; x > LAY.xAveEnd + 8; x -= 26, i++) {
      if (rnd() < 0.6) plane(0.42, 0.58, flyerTex[i % 3], x + 0.11, 1.7 + rnd() * 0.3, LAY.z0 - 10.4, Math.PI / 2, { tint: 0xb8b8b8 });
      if (rnd() < 0.6) plane(0.42, 0.58, flyerTex[(i + 1) % 3], x - 13 + 0.11, 1.7 + rnd() * 0.3, LAY.z0 + 10.4, Math.PI / 2, { tint: 0xb8b8b8 });
    }

    // ---- conos y barricada junto al camión volcado, contenedores y tambores con fuego ----
    for (let i = 0; i < 8; i++) {
      const x = LAY.xJ + 10 - i * 1.7, z = LAY.z0 + 10.2 + (i % 2) * 0.5;
      cyl(0.03, 0.2, 0.62, 0xff6a1a, x, 0.31, z, 8); box(0.42, 0.04, 0.42, 0x222222, x, 0.02, z);
    }
    box(3.2, 0.9, 0.18, 0xd8d2c0, LAY.xAveEnd + 12, 0.65, LAY.z0 + 9.2, { ry: 0.25 }); box(3.2, 0.12, 0.2, 0xd23a2a, LAY.xAveEnd + 12, 1.0, LAY.z0 + 9.2, { ry: 0.25 });   // valla de la policía
    [[-34, 1], [-100, -1], [-205, 1]].forEach(([x, s]) => { const z = LAY.z0 + s * 9.9; box(2.3, 1.25, 1.15, 0x24402e, x, 0.78, z, { solid: true }); box(2.4, 0.1, 1.25, 0x1a2e22, x, 1.45, z); });
    [[-60, -1], [-190, 1], [-250, -1]].forEach(([x, s]) => {
      const z = LAY.z0 + s * 9.6; cyl(0.34, 0.34, 0.95, 0x3a3430, x, 0.48, z, 10);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), basic(0xff8a1e)); top.rotation.x = -Math.PI / 2; top.position.set(x, 0.97, z); scene.add(top);
      animated.push((dt, t) => { const k = 0.75 + 0.25 * Math.sin(t * 17 + x); top.material.color.setRGB(1, 0.5 * k, 0.1 * k); });
    });
    // ============================================================
    //  La PLAZA CENTRAL con el refugio iluminado al fondo (oeste del cruce)
    // ============================================================
    const PX0 = LAY.plazaX0, PX1 = LAY.plazaX1, PZ = LAY.z0, PCX = (PX0 + PX1) / 2, PW = PX0 - PX1;
    // suelo de baldosas terracota (v145 · borrador según la foto: plaza rojiza con losas grises y cuadros azules)
    { const tiles = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#8c4a3e'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { const q = 110 + ((rnd() * 55) | 0); g.fillStyle = 'rgb(' + (q + 30) + ',' + (q - 30) + ',' + (q - 34) + ')'; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
        g.strokeStyle = 'rgba(30,14,12,.55)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
      });
      flat(new THREE.PlaneGeometry(PW, 100).rotateX(-Math.PI / 2), tiles, 0xffffff, PCX, 0.03, PZ, { rep: [PW / 8, 100 / 8] });
      // losas grises grandes (los rectángulos de concreto de la foto) y cuadros azules cerca de la avenida
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const sx = PCX - 4 - i * 21, sz = PZ - 36 + k * 24; if (Math.abs(sz - PZ) < 7 && i === 0) continue; box(15, 0.03, 16, 0x6f6a66, sx, 0.05, sz); }
      [[PX0 - 6, PZ - 30], [PX0 - 6, PZ - 18], [PX0 - 6, PZ + 18], [PX0 - 6, PZ + 30]].forEach(([x, z]) => box(5, 0.03, 8, 0x2b5f9a, x, 0.06, z)); }
    // cercas verdes bajas en los bordes de la plaza (como las de la foto)
    for (let z = -48; z < 48; z += 8) { if (Math.abs(z + 4) < 5) continue; box(0.15, 0.9, 7.4, 0x2f7a3a, PX0 - 1.2, 0.5, PZ + z); }
    for (let x = 0; x < 3; x++) { box(7.4, 0.9, 0.15, 0x2f7a3a, PX0 - 6 - x * 8, 0.5, PZ - 49); box(7.4, 0.9, 0.15, 0x2f7a3a, PX0 - 6 - x * 8, 0.5, PZ + 49); }
    // kiosco naranja con sombrillas de colores
    { const kx = PCX + 24, kz = PZ - 20;
      cyl(2.0, 2.2, 2.6, 0xd9622a, kx, 1.3, kz, 12, 0.03); cyl(0.2, 2.9, 1.5, 0xf08a3a, kx, 3.3, kz, 12, 0.03); solid(kx - 2.3, kx + 2.3, kz - 2.3, kz + 2.3);
      [0xd23a3a, 0xf2f2ee, 0x2fa05a, 0xe86aa0, 0xf2c230, 0x3a7ad6].forEach((c, i) => { const a = i * 1.05, ux = kx + Math.cos(a) * 5.2, uz = kz + Math.sin(a) * 5.2;
        cyl(0.05, 0.05, 2.3, 0x333333, ux, 1.15, uz, 5); const um = Toon.make(new THREE.ConeGeometry(1.5, 0.55, 8), c, 0); um.position.set(ux, 2.45, uz); scene.add(um); box(0.9, 0.05, 0.9, 0x4a3b2e, ux, 0.78, uz); }); }
    // fuente seca con columna central (corrida al sur para que el carro pase de largo por el eje de la plaza)
    const FZ = PZ + 14;
    cyl(5.2, 5.4, 0.8, 0x857e75, PCX + 6, 0.4, FZ, 20, 0.04);
    cyl(4.4, 4.4, 0.06, 0x120508, PCX + 6, 0.8, FZ, 20);
    cyl(0.7, 0.95, 4.2, 0x8c857b, PCX + 6, 2.9, FZ, 10, 0.04);
    cyl(1.6, 0.9, 0.7, 0x857e75, PCX + 6, 5.2, FZ, 12, 0.04);
    solid(PCX + 6 - 5.4, PCX + 6 + 5.4, FZ - 5.4, FZ + 5.4);
    // palmeras (v145): hileras sobre los ejes de la plaza, como en la foto
    function palm(x, z) {
      const h = range(5.2, 7.4), lean = range(-0.12, 0.12);
      const tr = cyl(0.2, 0.34, h, 0x6b4a32, x, h / 2, z, 7); tr.rotation.z = lean; tr.position.x += lean * -h / 2 * 0.4;
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2, fr = Toon.box(0.28, 0.05, range(2.6, 3.4), k % 2 ? 0x1d4a2a : 0x265a33, 0);
        fr.position.set(x + Math.sin(a) * 1.3, h + 0.15 - (k % 3) * 0.12, z + Math.cos(a) * 1.3); fr.rotation.set(0.5, a, 0); scene.add(fr);   // hojas caídas
      }
      cyl(0.32, 0.32, 0.3, 0x4a331f, x, h - 0.1, z, 6);
      solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
    }
    for (let i = 0; i < 7; i++) { const x = PCX + 18 - i * 11; [-7, 7].forEach((dz) => palm(x + range(-0.6, 0.6), PZ + dz)); }
    [[PX0 - 12, PZ - 40], [PX0 - 12, PZ + 40], [PCX - 30, PZ - 38], [PCX - 30, PZ + 38], [PCX + 10, PZ + 40], [PCX + 10, PZ - 40]].forEach(([x, z]) => palm(x, z));
    // bancos
    for (let i = 0; i < 8; i++) { const x = PCX + 14 - (i % 4) * 11, z = PZ + (i < 4 ? -15 : 15); box(2.2, 0.45, 0.6, 0x4a3b2e, x, 0.4, z, { solid: true }); box(2.2, 0.5, 0.12, 0x4a3b2e, x, 0.78, z + (i < 4 ? -0.28 : 0.28)); }

    // ---------- el refugio (v145 · borrador según la foto: bloque de ladrillo claro, atrio de vidrio y techos de bóveda) ----------
    const RX = LAY.refugeX, RW = 62, RH = 15;
    box(26, RH, RW, 0xb59b74, RX - 13, RH / 2, PZ, { solid: true });                              // cuerpo
    box(22, 5, 40, 0xa88f6c, RX - 16, RH + 2.5, PZ);                                              // segundo cuerpo más atrás
    // techos: bóveda blanca al centro y dos faldones rojos a los lados
    { const vg = new THREE.CylinderGeometry(7, 7, 22, 14, 1, true, 0, Math.PI); vg.rotateZ(Math.PI / 2);
      const vault = new THREE.Mesh(vg, new THREE.MeshLambertMaterial({ color: 0xd9d4ca, side: THREE.DoubleSide })); vault.rotation.y = Math.PI / 2; vault.position.set(RX - 14, RH + 5, PZ); scene.add(vault); }
    [-1, 1].forEach((s2) => { for (const k of [-1, 1]) { const rf = Toon.box(22, 0.5, 9, 0x7a2a2a, 0); rf.position.set(RX - 14, RH + 2.6, PZ + s2 * 17 + k * 3.8); rf.rotation.x = -k * 0.42; scene.add(rf); } });
    const facade = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#c9ae84'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const q = 150 + ((rnd() * 50) | 0); g.fillStyle = 'rgba(' + q + ',' + (q - 24) + ',' + (q - 60) + ',.28)'; g.fillRect(rnd() * w, rnd() * h, 6, 2); }   // ladrillo
      g.fillStyle = '#efe9db'; g.fillRect(0, 0, w, 14); g.fillRect(0, h * 0.48, w, 8); g.fillStyle = '#9a8660'; g.fillRect(0, h - 22, w, 22);   // cornisas y zócalo
      for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const x = 40 + i * 78; if (Math.abs(x - w / 2) < 150) continue; const on = rnd() < 0.55;
        g.fillStyle = on ? '#ffe3a0' : '#1b222c'; g.fillRect(x, 30 + r * 100, 46, 56); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, 30 + r * 100, 46, 8); g.fillStyle = '#3a3128'; g.fillRect(x + 22, 30 + r * 100, 3, 56); }   // ventanas
      g.fillStyle = '#b4d6df'; g.fillRect(w / 2 - 140, 22, 280, h - 44);                                                                       // atrio de vidrio iluminado
      g.fillStyle = 'rgba(70,90,110,.7)'; for (let i = 1; i < 7; i++) g.fillRect(w / 2 - 140 + i * 40, 22, 3, h - 44); for (let r = 1; r < 4; r++) g.fillRect(w / 2 - 140, 22 + r * 50, 280, 3);   // parteluces
      g.fillStyle = '#d23a3a'; g.fillRect(w / 2 - 148, 14, 296, 10);                                                                           // marco rojo del atrio
      g.fillStyle = '#ffd9a0'; g.fillRect(w / 2 - 36, h - 92, 72, 70); g.fillStyle = '#1a1612'; g.fillRect(w / 2 - 2, h - 92, 4, 70);          // puerta
      for (let i = 0; i < 7; i++) { g.fillStyle = '#e03a30'; g.beginPath(); g.arc(w / 2 - 190, 36 + i * 28, 9, 0, 7); g.fill(); g.fillStyle = '#ffb0a0'; g.beginPath(); g.arc(w / 2 - 192, 33 + i * 28, 3, 0, 7); g.fill(); }   // farolitos rojos
      g.fillStyle = '#b3121f'; g.fillRect(w / 2 + 172, 30, 56, 170); g.fillStyle = '#ffe9e0'; g.fillRect(w / 2 + 184, 44, 32, 22); g.fillStyle = '#ffcf6a'; g.fillRect(w / 2 + 184, 80, 32, 100);   // afiche rojo vertical
    });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(RW - 2, RH - 1.5), new THREE.MeshBasicMaterial({ map: facade, color: 0xb9b2aa })); m.position.set(RX + 0.06, (RH - 1.5) / 2 + 0.2, PZ); m.rotation.y = Math.PI / 2; scene.add(m); }
    // escalones
    [0, 1, 2].forEach((i) => box(3.2, 0.2, 14 - i, 0xcfc7b8, RX + 1.6 + (2 - i) * 0.9, 0.1 + i * 0.2 - 0.2 + 0.2, PZ));
    // cartel sobre el techo (brilla y no le afecta la niebla)
    const refSign = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#071a12'; roundRect(g, 4, 4, w - 8, h - 8, 26); g.fill();
      g.strokeStyle = '#7dffb0'; g.lineWidth = 8; roundRect(g, 14, 14, w - 28, h - 28, 20); g.stroke();
      g.fillStyle = '#e8fff0'; g.font = '900 120px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('REFUGIO', w / 2, 128);
      g.font = '700 40px Arial, sans-serif'; g.fillStyle = '#7dffb0'; g.fillText('PLAZA CENTRAL · LUZ · AGUA · AYUDA MÉDICA', w / 2, 200);
    });
    const signM = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: refSign, fog: false }));
    signM.position.set(RX + 0.3, RH + 3.4, PZ); signM.rotation.y = Math.PI / 2; scene.add(signM);
    box(0.5, 3.2, 0.5, 0x2a2a2e, RX, RH + 1.4, PZ - 8); box(0.5, 3.2, 0.5, 0x2a2a2e, RX, RH + 1.4, PZ + 8);
    Lighting.halo(RX + 3, 10, PZ, { color: 0xfff2d0, size: 26, power: 0.42, flick: 'neon', tag: 'refugio' });   // resplandor del portal
    Lighting.halo(RX + 2, RH + 3.4, PZ, { color: 0x7dffb0, size: 24, power: 0.32, flick: 'neon', tag: 'refugio' });
    { const L = new THREE.PointLight(0xfff0cf, 1.5, 55, 2); L.position.set(RX + 8, 6, PZ); scene.add(L); }

    // ---------- reflectores (torres con haces de luz) ----------
    const beamMat = glowMat(0xdff2ff, 0.04);
    function floodTower(x, z, real) {
      cyl(0.28, 0.4, 16, 0x2a2e33, x, 8, z, 8, 0.03);
      box(4.2, 1.6, 0.6, 0x1d2024, x, 16.4, z);
      for (let k = 0; k < 6; k++) { const lm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); lm.position.set(x + 0.9 + (k % 3 - 1) * 1.15, 16.6 + (k < 3 ? 0.35 : -0.3), z + 0.34); scene.add(lm); }
      Lighting.halo(x + 1, 16.6, z + 0.6, { color: 0xdff4ff, size: 18, power: 0.42, flick: 'neon', tag: 'flood' });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(8, 16, 18, 1, true), beamMat); cone.position.set(x + 0.8, 8, z + 0.5); cone.userData.noZone = true; cone.renderOrder = 4; scene.add(cone);   // haz hacia el piso
      const pool = new THREE.Mesh(new THREE.CircleGeometry(15, 24), glowMat(0xcfe8ff, 0.09)); pool.rotation.x = -Math.PI / 2; pool.position.set(x + 0.8, 0.07, z + 0.5); scene.add(pool);              // luz sobre las baldosas
      if (real) { const L = new THREE.PointLight(0xdff2ff, 1.25, 60, 2); L.position.set(x + 1, 14, z + 1); scene.add(L); }
      solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5);
    }
    [[RX + 9, PZ - 25, true], [RX + 9, PZ + 25, false], [PCX + 4, PZ - 44, false], [PCX + 4, PZ + 44, true], [PX0 - 6, PZ - 30, false], [PX0 - 6, PZ + 30, false]].forEach(([x, z, r]) => floodTower(x, z, r));
    // reflectores giratorios en el techo: dos haces largos que barren el cielo
    const searchGeo = new THREE.CylinderGeometry(7, 0.35, 170, 14, 1, true); searchGeo.translate(0, 85, 0);
    [-1, 1].forEach((s, i) => {
      const pivot = new THREE.Group(), tilt = new THREE.Group(), m = new THREE.Mesh(searchGeo, glowMat(0xeaf6ff, 0.04));
      pivot.position.set(RX - 4, RH + 0.5, PZ + s * 20); tilt.rotation.z = 0.42 * (i ? -1 : 1); tilt.rotation.x = 0.2; tilt.add(m); pivot.add(tilt); scene.add(pivot);
      m.frustumCulled = false; m.userData.noZone = true; m.renderOrder = 4; animated.push((dt, t) => { pivot.rotation.y = t * 0.32 * (i ? -1 : 1) + i * 2; });
    });
    // ---------- barricadas, bolsas de arena y carpas delante del refugio ----------
    for (let i = -4; i <= 4; i++) { if (Math.abs(i) < 1) continue; box(1.0, 1.0, 2.8, 0x8d8d86, RX + 22 + Math.abs(i) * 0.5, 0.5, PZ + i * 3.2, { solid: true, ry: i * 0.06 }); }   // barreras de hormigón en V
    for (let i = 0; i < 28; i++) box(0.9, 0.34, 0.5, 0x8a7a55, RX + 5.5 + (i % 7) * 0.9, 0.17 + Math.floor(i / 14) * 0.34, PZ + (i < 14 ? -9.5 : 9.5) + ((i % 14) > 6 ? 0.1 : 0), { ry: (i % 3) * 0.05 });
    [[PCX + 8, PZ - 36], [PCX - 4, PZ + 38], [PCX + 20, PZ + 30]].forEach(([x, z]) => {
      box(5, 2.2, 6, 0xcfd5c4, x, 1.1, z, { solid: true });
      const roof = Toon.make(new THREE.ConeGeometry(4.7, 1.8, 4), 0xe7ecdc, 0); roof.position.set(x, 3.1, z); roof.rotation.y = Math.PI / 4; scene.add(roof);
      box(1.6, 1.6, 0.1, 0xf4efe0, x + 2.55, 0.9, z);                                                              // entrada de la carpa
    });
    // ============================================================
    //  AUTOPISTA NORTE (a oscuras, con fuegos a lo lejos) y el cruce
    // ============================================================
    const HX = LAY.xJ;
    // pórtico sobre la autopista con el cartel verde (mira al sur: lo ve quien llega desde el cruce)
    { const gz = LAY.z0 - 44;
      cyl(0.35, 0.35, 8, 0x3a3d42, HX - 10.5, 4, gz, 8, 0.03); cyl(0.35, 0.35, 8, 0x3a3d42, HX + 10.5, 4, gz, 8, 0.03);
      box(22, 0.7, 0.7, 0x3a3d42, HX, 8, gz);
      const tex = canvasTex(1024, 320, (g, w, h) => {
        g.fillStyle = '#0d5a34'; roundRect(g, 4, 4, w - 8, h - 8, 22); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 8; roundRect(g, 16, 16, w - 32, h - 32, 14); g.stroke();
        g.fillStyle = '#f4f4ee'; g.font = '900 96px Arial Black, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('AUTOPISTA NORTE', 56, 130);
        g.font = '700 64px Arial, sans-serif'; g.fillText('PUENTE  38 km', 56, 230); arrowUp(g, 880, 170, 92);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.4), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b8b8 })); m.position.set(HX, 10.6, gz + 0.45); scene.add(m);   // normal +Z (hacia el cruce)
      box(0.4, 2.6, 0.4, 0x3a3d42, HX - 5, 9.0, gz + 0.1); box(0.4, 2.6, 0.4, 0x3a3d42, HX + 5, 9.0, gz + 0.1);
      Lighting.halo(HX, 10.6, gz + 1.2, { color: 0xbfffd8, size: 10, power: 0.22, flick: 'neon', tag: 'autopista' });
    }
    // carros incendiados y abandonados a lo largo de la autopista: lo único que ilumina
    [[-80, 4.0, 'sedan', 0x8a3b30, 1.3, 1.45], [-98, -4.5, 'van', 0xcfcfc6, 1.5, 1.6], [-132, 3.2, 'hatch', 0x2b3a67, 1.25, 1.55], [-170, -2.0, 'pickup', 0x444b57, 1.7, 1.55], [-214, 5.0, 'sedan', 0x6b3f1d, 1.3, 1.6]].forEach(([dz, dx, type, col, fire, ry]) => {
      wreck(type, col, HX + dx, LAY.z0 + dz, ry + (dx > 0 ? 0 : Math.PI), { fire, rust: 0.9 });
    });
    // farolas de la autopista (todas muertas)
    for (let k = 0; k < 9; k++) { const z = LAY.z0 - 28 - k * 28; [-1, 1].forEach((s) => { cyl(0.09, 0.12, 7.4, 0x1c1c20, HX + s * 10.4, 3.7, z, 6); box(2.2, 0.12, 0.12, 0x1c1c20, HX + s * 9.3, 7.35, z); }); }
    // semáforo muerto colgado en el cruce
    { const zz = LAY.z0 - 9.8; cyl(0.1, 0.12, 6, 0x222226, LAY.xAveEnd + 1.2, 3, zz, 6); box(0.12, 0.12, 5, 0x222226, LAY.xAveEnd + 1.2, 6, zz + 0.0); box(0.4, 1.1, 0.4, 0x1a1a1d, LAY.xAveEnd + 1.2, 5.4, zz + 2.2);
      const dead = [0x2a1010, 0x2a2410, 0x0f2414]; dead.forEach((c, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: c })); l.position.set(LAY.xAveEnd + 1.5, 5.75 - i * 0.32, zz + 2.2); scene.add(l); }); }
    // escombros y bolsas en el cruce
    for (let i = 0; i < 14; i++) box(range(0.4, 1.4), range(0.15, 0.5), range(0.4, 1.2), pick([0x2b2b30, 0x3a3328, 0x4a2b2b, 0x555049]), LAY.xJ + range(-8, 8), 0.2, LAY.z0 + range(-8, 8), { ry: range(0, 3) });
    // ============================================================
    //  Final «salir de la ciudad» (v144): el puente al norte, trabado de carros, con el río, el bosque y las montañas oscuras.
    //  Se construye UNA vez cuando la trama lo pide (detrás del negro), lejos de la avenida: centro en (BR.x, BR.z). Coche avanza hacia -Z.
    // ============================================================
    const BR = { x: 600, z: -900, built: false, laneX: 0, startZ: 0, stopZ: 0, bridgeZ: 0, fill: null };
    function showBridge() {
      if (BR.built) return BR;
      BR.built = true;
      const BX = BR.x, BZ = BR.z, ROAD = 18, STEEL = 0x4a3f3c;
      const bm = (c) => new THREE.MeshBasicMaterial({ color: c });
      BR.laneX = BX + 4.5; BR.startZ = BZ + 200; BR.stopZ = BZ + 77.8; BR.bridgeZ = BZ - 90;

      // ---- tierra a las dos orillas, barranco y río ----
      flat(new THREE.PlaneGeometry(1100, 720).rotateX(-Math.PI / 2), null, 0x101a14, BX, -0.04, BZ + 354, {});     // orilla sur
      flat(new THREE.PlaneGeometry(1100, 640).rotateX(-Math.PI / 2), null, 0x0d1612, BX, -0.04, BZ - 496, {});     // orilla norte
      box(1100, 6, 2, 0x0c0a0b, BX, -3.04, BZ - 6); box(1100, 6, 2, 0x0c0a0b, BX, -3.04, BZ - 176);                // paredes del barranco
      const riverTex = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#08121f'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (120 + ((rnd() * 80) | 0)) + ',' + (50 + ((rnd() * 30) | 0)) + ',' + (60 + ((rnd() * 30) | 0)) + ',' + (0.12 + rnd() * 0.25) + ')'; g.fillRect(rnd() * w, rnd() * h, 18 + rnd() * 60, 1.5 + rnd() * 2); }   // destellos rojizos de la luna
      });
      riverTex.wrapS = riverTex.wrapT = THREE.RepeatWrapping; riverTex.repeat.set(30, 4);
      const river = new THREE.Mesh(new THREE.PlaneGeometry(1100, 170).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: riverTex, color: 0xbfc8d8 })); river.position.set(BX, -5.5, BZ - 91); scene.add(river);
      animated.push((dt) => { riverTex.offset.x += dt * 0.012; riverTex.offset.y += dt * 0.004; });
      const mistTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(190,150,160,.55)'); gr.addColorStop(1, 'rgba(190,150,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.4, depthWrite: false })); m.position.set(BX - 420 + i * 140, -2.6, BZ - 91 + range(-30, 30)); scene.add(m); }   // niebla sobre el agua

      // ---- calzada larga y tablero del puente ----
      { const geo = new THREE.PlaneGeometry(640, ROAD); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI / 2);
        flat(geo, asphaltTex(), 0xffffff, BX, 0.02, BZ - 20, { rep: [640 / 12, 1] }); }
      box(ROAD + 2.2, 1.4, 172, 0x303036, BX, -0.72, BZ - 91);
      [BZ - 45, BZ - 91, BZ - 137].forEach((z) => box(12, 6.5, 3, 0x2a2a2e, BX, -3.3, z));                          // pilares dentro del río
      // armadura de acero a los dos lados
      [-1, 1].forEach((s) => {
        const x = BX + s * 9.8;
        box(0.25, 0.9, 172, STEEL, x, 0.5, BZ - 91);                                                               // baranda
        for (let k = 0; k < 14; k++) {
          const zA = BZ - 6 - k * 12, zM = zA - 6;
          cyl(0.22, 0.22, 7.2, STEEL, x, 3.6, zA, 6);                                                              // poste
          box(0.5, 0.5, 12.2, STEEL, x, 7.3, zM);                                                                  // cordón superior
          const dg = box(0.25, 0.25, Math.hypot(12, 7), STEEL, x, 3.6, zM); dg.rotation.x = Math.atan2(7, 12) * (k % 2 ? 1 : -1);   // diagonal
        }
        cyl(0.22, 0.22, 7.2, STEEL, x, 3.6, BZ - 6 - 14 * 12, 6);
      });
      for (let k = 0; k <= 14; k += 2) box(ROAD + 1.6, 0.35, 0.35, STEEL, BX, 7.3, BZ - 6 - k * 12);              // arriostres de arriba
      // cartel de la entrada
      { const tex = canvasTex(1024, 300, (g, w, h) => {
          g.fillStyle = '#0d5a34'; roundRect(g, 4, 4, w - 8, h - 8, 22); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 8; roundRect(g, 16, 16, w - 32, h - 32, 14); g.stroke();
          g.fillStyle = '#f4f4ee'; g.font = '900 100px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('PUENTE NORTE', w / 2, 140); g.font = '700 62px Arial, sans-serif'; g.fillText('SALIDA DE LA CIUDAD', w / 2, 232); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.8), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b8b8 })); m.position.set(BX, 10.2, BZ - 6); scene.add(m);
        [-5.5, 5.5].forEach((dx) => box(0.3, 3.2, 0.3, STEEL, BX + dx, 8.9, BZ - 6)); }

      // ---- embotellamiento: carros dejados que traban toda la salida ----
      const mk = (type, col, x, z, ry, o = {}) => { const v = Vehicles.build(type, col, { rust: o.rust === undefined ? 0.6 : o.rust }); v.position.set(x, o.y || 0, z); v.rotation.y = ry; if (o.roll) v.rotation.z = o.roll; scene.add(v); if (o.fire) addFire(x, z, o.fire, { y: o.fireY }); return v; };
      const TYPES = ['sedan', 'hatch', 'van', 'pickup', 'sedan', 'hatch'], COLS = [0x2f6fd6, 0xd98a3a, 0xe9e9e4, 0x8a8f99, 0x3f9b6a, 0x9c2b25, 0x444b57, 0xf2c230, 0x6b3f1d, 0x2b3a67];
      mk('sedan', 0x8a8f99, BR.laneX, BZ + 70, Math.PI / 2, { rust: 0.8 });                                         // el que le tapa el carril a la camioneta
      for (let i = 1; i < 12; i++) {
        const z = BZ + 70 - i * 7.6 + range(-1, 1);
        mk(pick(TYPES), pick(COLS), BR.laneX + range(-0.5, 0.5), z, Math.PI / 2 + range(-0.2, 0.2), { fire: (i === 4) ? 1.1 : 0 });
        if (rnd() < 0.85) mk(pick(TYPES), pick(COLS), BX - 4.5 + range(-0.5, 0.5), z + range(-2, 2), (rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2) + range(-0.25, 0.25));
      }
      mk('van', 0xcfcfc6, BX + 0.5, BZ + 36, Math.PI / 2 + 1.05, { rust: 0.9 }); mk('pickup', 0x444b57, BX - 1.5, BZ + 12, 0.35);   // cruzados en la calzada
      for (let i = 0; i < 12; i++) mk(pick(TYPES), pick(COLS), BX + (i % 2 ? 4.5 : -4.5) + range(-0.5, 0.5), BZ - 6 - i * 13 - range(0, 5), Math.PI / 2 + (i % 3 === 0 ? Math.PI : 0) + range(-0.15, 0.15), { fire: i === 5 ? 1.3 : 0 });   // sobre el puente
      [[BX + 8.3, BZ + 118], [BX - 8.3, BZ + 150], [BX + 8.2, BZ + 176], [BX - 8.4, BZ + 98]].forEach(([x, z]) => mk(pick(TYPES), pick(COLS), x, z, Math.PI / 2 + range(-0.5, 0.5), { rust: 0.9 }));   // antes del atasco, en la banquina

      // ---- bosque: pinos oscuros con instancias (muy barato) ----
      { const NT = 380, dummy = new THREE.Object3D();
        const crownA = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 8.5, 7).translate(0, 5.2, 0), bm(0x0b1d13), NT);
        const crownB = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 6.2, 7).translate(0, 9.4, 0), bm(0x0e2a1b), NT);
        for (let i = 0; i < NT; i++) {
          const north = rnd() < 0.45, side = rnd() < 0.5 ? -1 : 1, dx = 15 + Math.pow(rnd(), 1.6) * 360;
          const z = north ? BZ - 182 - rnd() * 360 : BZ - 2 + rnd() * 420 + (rnd() < 0.3 ? 0 : 0);
          const sc = range(0.8, 2.0); dummy.position.set(BX + side * dx, -0.04, z); dummy.scale.set(sc, sc * range(0.9, 1.35), sc); dummy.rotation.y = rnd() * 6; dummy.updateMatrix();
          crownA.setMatrixAt(i, dummy.matrix); crownB.setMatrixAt(i, dummy.matrix);
        }
        crownA.frustumCulled = false; crownB.frustumCulled = false; scene.add(crownA, crownB); }
      for (let i = 0; i < 12; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), bm(0x0a130f)); h.scale.set(range(50, 90), range(18, 32), range(50, 90)); h.position.set(BX + (i % 2 ? 1 : -1) * range(90, 300), -6, BZ + range(-200, 330)); scene.add(h); }   // lomas bajas

      // ---- montañas lejanas (sin niebla: se recortan contra el cielo rojo) ----
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + range(-0.12, 0.12), R = range(250, 340), h = range(95, 200), r = range(110, 200);
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6, 1), new THREE.MeshBasicMaterial({ color: pick([0x1d0a12, 0x240c14, 0x16070d]), fog: false }));
        m.position.set(BX + Math.cos(a) * R * 1.25, h / 2 - 8, BZ - 60 + Math.sin(a) * R); m.rotation.y = rnd() * 6; m.userData.noZone = true; scene.add(m);
      }
      // luz tenue para ver a la familia cuando baja
      BR.fill = new THREE.PointLight(0xffd2a8, 1.1, 24, 2); BR.fill.position.set(BR.laneX - 3, 5, BR.stopZ); scene.add(BR.fill);
      return BR;
    }
    // ============================================================
    //  v160 · PISO Y ESCALERAS DEL MALL (cap. 2).
    //  Solo cambia lo que se VE: las colisiones, las rampas (`floors`) y los costados de vidrio (`solidY`) siguen siendo los de mallPhysics / mallNivel4,
    //  así que se camina igual que antes. Estas funciones se llaman desde showMall (01_), mallBogota (03_) y mallNivel4 (06_).
    //  Usan su propio generador de azar (mallLcg) para NO mover la semilla `rnd()` del mundo (lo que se arma después sigue igual).
    // ============================================================
    // v164 · cada tramo de escalera va al LADO del anterior (zigzag real), ya no uno encima del otro: los tramos pares (0 y 2) por el lado −Z y el impar (1) por el lado +Z.
    //        El descanso de arriba de un tramo es el de salida del siguiente, así que se cruza de lado a lado por el descanso. Lo usan mallEscalera (01_), mallPhysics (02_) y las barandas.
    const MALL_ESC_Z = 3.4;
    function mallEscZ(k) { return k % 2 === 0 ? -MALL_ESC_Z : MALL_ESC_Z; }
    function mallLcg(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

    // ---- porcelanato: 8 × 8 baldosas de 0,75 m por dibujo (6 m); tono distinto por baldosa, vetas, bisel, junta gris, y en cada unión de 2 × 2 baldosas un inserto terracota con un punto de latón ----
    let mallBaldosaCache = null;
    function mallBaldosaTex() {
      if (mallBaldosaCache) return mallBaldosaCache;
      const R = mallLcg(160), N = 8, S = 1024, T = S / N;
      mallBaldosaCache = canvasTex(S, S, (g, w, h) => {
        g.fillStyle = '#8d8e92'; g.fillRect(0, 0, w, h);                                             // junta gris
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const x = i * T, y = j * T, k = (R() * 22) | 0, wm = (R() * 8) | 0;                      // tono propio: un poco más oscuro que la v159 para que no se queme con la luz
          const r = 205 - k, gg = 192 - k - (wm >> 1), b = 166 - k - wm;
          g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(x + 3, y + 3, T - 6, T - 6);
          for (let q = 0, nv = 3 + ((R() * 3) | 0); q < nv; q++) {                                           // vetas finas, más claras o más oscuras
            g.strokeStyle = R() < 0.5 ? 'rgba(120,98,70,.20)' : 'rgba(255,248,232,.26)'; g.lineWidth = 1 + R() * 1.6;
            g.beginPath(); let px = x + 6 + R() * (T - 12), py = y + 4; g.moveTo(px, py);
            for (let s = 1; s <= 4; s++) { px += (R() - 0.5) * 34; px = Math.max(x + 5, Math.min(x + T - 5, px)); py = y + 4 + s * (T - 8) / 4; g.lineTo(px, py); }
            g.stroke();
          }
          g.fillStyle = 'rgba(255,250,236,.55)'; g.fillRect(x + 3, y + 3, T - 6, 3); g.fillRect(x + 3, y + 3, 3, T - 6);       // bisel: luz arriba e izquierda
          g.fillStyle = 'rgba(70,56,40,.38)'; g.fillRect(x + 3, y + T - 6, T - 6, 3); g.fillRect(x + T - 6, y + 3, 3, T - 6);     // sombra abajo y derecha
        }
        for (let a = 0; a <= S; a += 2 * T) for (let c = 0; c <= S; c += 2 * T) {                   // insertos en las uniones (también en el borde: al repetirse cierran el rombo)
          g.save(); g.translate(a, c); g.rotate(Math.PI / 4);
          g.fillStyle = '#5a2e22'; g.fillRect(-15, -15, 30, 30); g.fillStyle = '#a8553a'; g.fillRect(-12, -12, 24, 24); g.fillStyle = 'rgba(255,200,160,.22)'; g.fillRect(-12, -12, 24, 4);
          g.restore();
          g.fillStyle = '#6b5420'; g.beginPath(); g.arc(a, c, 5.2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d3ad55'; g.beginPath(); g.arc(a, c, 3.8, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,244,190,.8)'; g.beginPath(); g.arc(a - 1.2, c - 1.2, 1.3, 0, Math.PI * 2); g.fill();
        }
        const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,248,230,.10)'); sh.addColorStop(0.5, 'rgba(255,248,230,0)'); sh.addColorStop(1, 'rgba(255,248,230,.07)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
      });
      mallBaldosaCache.wrapS = mallBaldosaCache.wrapT = THREE.RepeatWrapping; mallBaldosaCache.repeat.set(1, 1);
      mallBaldosaCache.anisotropy = 16;   // v164: con 4 los puntos de latón y los rombos terracota se estiraban en rayas doradas vistos desde arriba / en ángulo rasante
      return mallBaldosaCache;
    }
    // plano de baldosa: las UV salen de la posición (en metros del mall, 6 m por dibujo), así todos los pisos comparten la misma textura y la misma cuadrícula
    function mallTilePlane(cx, y, cz, w, d) {
      const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv;
      if (pos && uv && uv.setXY) for (let i = 0; i < pos.count; i++) uv.setXY(i, (cx + pos.getX(i)) / 6, -(cz + pos.getZ(i)) / 6);
      const m = flat(geo, mallBaldosaTex(), 0xffffff, MALL.x + cx, y, MALL.z + cz, { rep: [1, 1] });
      return m;
    }

    // ---- senderos de adoquín con bisel (dos largos + un rombo en el centro de cada ala): filete de latón por dentro y filete del color del ala por fuera ----
    function mallSenderos(c) {
      const { MX, MZ, L2, XC, WING, put } = c, ZP = [-7.6, 7.6], HW = 0.75, R = mallLcg(161);
      const stone = canvasTex(256, 256, (g, w, h) => {
        const N = 8, T = w / N; g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const q = 62 + ((R() * 30) | 0), x = i * T, y = j * T;
          g.fillStyle = 'rgb(' + q + ',' + (q + 2) + ',' + (q + 9) + ')'; g.fillRect(x + 2, y + 2, T - 4, T - 4);
          g.fillStyle = 'rgba(205,210,222,.34)'; g.fillRect(x + 2, y + 2, T - 4, 3); g.fillRect(x + 2, y + 2, 3, T - 4);     // bisel
          g.fillStyle = 'rgba(8,8,12,.40)'; g.fillRect(x + 2, y + T - 5, T - 4, 3); g.fillRect(x + T - 5, y + 2, 3, T - 4);
        }
      });
      stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(1, 1);
      const lay = (w, d, cx, cz, y, tex, col, rot) => {               // plano horizontal con UV en metros (1,5 m por dibujo de adoquín)
        const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv;
        if (tex && pos && uv && uv.setXY) for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 1.5, -pos.getZ(i) / 1.5);
        const m = flat(geo, tex, col === undefined ? 0xffffff : col, MX + cx, y, MZ + cz, { rep: [1, 1] }); if (rot) m.rotation.y = rot; return m;
      };
      ZP.forEach((z) => {
        lay(L2 - 2, HW * 2, XC, z, 0.028, stone);
        [-1, 1].forEach((q) => lay(L2 - 2, 0.06, XC, z + q * (HW - 0.11), 0.032, null, 0xc9a24a));                                  // filete de latón (por dentro)
        WING.forEach((w) => { const a = Math.max(w.x0, XC - (L2 - 2) / 2), b = Math.min(w.x1, XC + (L2 - 2) / 2); if (b <= a) return;
          [-1, 1].forEach((q) => lay(b - a, 0.07, (a + b) / 2, z + q * (HW + 0.045), 0.026, null, w.col)); });                      // filete del color del ala (por fuera)
      });
      [[30, 0, 0], [-68, 15.2, 1], [-151, 0, 2]].forEach(([x, z, wi]) => {                                                         // rombos: anillo del ala, latón, adoquín, latón, adoquín
        const col = WING[wi].col;
        [[3.78, 0.025, null, col], [3.62, 0.027, null, 0xc9a24a], [3.4, 0.03, stone, 0xffffff], [3.0, 0.032, null, 0xc9a24a], [2.84, 0.034, stone, 0xffffff]].forEach(([s, y, tex, cc]) => lay(s, s, x, z, y, tex, cc, Math.PI / 4));
      });
    }

    // ---- escalera eléctrica con escalones de verdad (v160) ----
    //  o = { x0, y0, x1, y1 (la rampa, en x/y del mall; x1 < x0 si baja hacia −X), zc (centro en z), halfW (mitad del ancho hasta el vidrio), lanes, ctx: { MX, MZ, pm, PQ, glass } }
    //  Fix del bug del video: el viejo código giraba un grupo con atan2(dy, dx); cuando la escalera sube hacia −X el ángulo pasaba de 90° y el grupo quedaba boca abajo
    //  (baranda y estrías debajo de la losa). Acá el ángulo es atan(dy / dx), siempre entre −90° y 90°: la cara de arriba queda arriba en las dos direcciones.
    let mallStepMats = null;
    function mallEscalera(o) {
      const { MX, MZ, pm, PQ, glass } = o.ctx, sx = Math.sign(o.x1 - o.x0) || 1, runX = Math.abs(o.x1 - o.x0), rise = o.y1 - o.y0;
      const ang = Math.atan(rise / (o.x1 - o.x0)), ca = Math.cos(ang), sa = Math.sin(ang), L = Math.hypot(o.x1 - o.x0, rise);
      const yAt = (x) => o.y0 + rise * (x - o.x0) / (o.x1 - o.x0);
      if (!mallStepMats) {
        const tt = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#5b5c63'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.fillStyle = '#202125'; g.fillRect(0, i * 9 + 1, w, 4); g.fillStyle = 'rgba(210,214,224,.28)'; g.fillRect(0, i * 9 + 5, w, 1.5); } });   // huella estriada (surcos en el sentido de la marcha)
        tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
        mallStepMats = { tread: Toon.mat(0xffffff, tt), riser: PQ(0x1d1f24), edge: PQ(0xf2c230), steel: PQ(0x9ba1a9), black: PQ(0x15161a), post: PQ(0xc3c8d0) };
      }
      const M = mallStepMats, nSteps = Math.max(2, Math.round(rise / 0.2)), dx = runX / nSteps;
      const inner = 2 * (o.halfW - 0.18), DIV = 0.28, nl = o.lanes || 1, laneW = (inner - (nl - 1) * DIV) / nl;
      const laneZ = (i) => -inner / 2 + laneW / 2 + i * (laneW + DIV);
      // 1 · escalones: cuerpo oscuro (la contrahuella), huella estriada encima y borde amarillo al frente de cada peldaño; todo fusionado por material
      //     v163: con o.moving (y THREE.InstancedMesh) cada carril es una escalera ELÉCTRICA: los escalones se mueven (un InstancedMesh por pieza) y llevan a quien se para encima.
      //     o.dirs[l] = +1 sube (va de x0 a x1) · −1 baja (va de x1 a x0). Los escalones se hunden bajo el descanso en las puntas (placa del peine) y reaparecen del otro lado.
      const movingOK = !!(o.moving && THREE.InstancedMesh && THREE.Matrix4);
      if (movingOK) mallEscMover(o, { M, MX, MZ, sx, runX, rise, dx, nSteps, nl, laneW, laneZ, yAt, scene });
      else for (let i = 0; i < nSteps; i++) {
        const xm = o.x0 + sx * (i + 0.5) * dx, top = yAt(xm), xf = o.x0 + sx * i * dx;
        for (let l = 0; l < nl; l++) {
          const z = o.zc + laneZ(l);
          pm.add(M.riser, dx, 0.38, laneW, MX + xm, top - 0.04 - 0.19, MZ + z);
          pm.add(M.tread, dx - 0.01, 0.04, laneW, MX + xm, top - 0.02, MZ + z);
          pm.add(M.edge, 0.06, 0.05, laneW, MX + xf + sx * 0.035, top - 0.021, MZ + z);
        }
      }
      // 2 · piezas largas inclinadas (sobre la rampa; u = distancia hacia "arriba" de la rampa, w = ancho)
      const slab = (w, h, d, color, u, z, t, mesh) => {
        const m = mesh || Toon.box(w, h, d, color, t === undefined ? 0.012 : t);
        m.position.set(MX + (o.x0 + o.x1) / 2 - u * sa, (o.y0 + o.y1) / 2 + u * ca, MZ + o.zc + z); m.rotation.z = ang; scene.add(m); return m;
      };
      slab(L + 0.3, 0.32, 2 * o.halfW + 0.04, 0x5d6068, -0.46, 0, 0.01);                                      // losa inferior (por debajo se ve la panza)
      for (let l = 1; l < nl; l++) { const z = (laneZ(l - 1) + laneZ(l)) / 2; slab(L, 0.5, DIV - 0.02, 0x9ba1a9, 0.0, z); slab(L, 0.03, 0.1, 0x15161a, 0.255, z, 0.0); }   // divisorias de acero con tira negra
      [-1, 1].forEach((q) => {
        slab(L, 0.5, 0.18, 0x9ba1a9, 0.0, q * (o.halfW - 0.09));                                                // zócalo de acero a cada lado
        const gp = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, 0.04), glass); slab(0, 0, 0, 0, 0.75, q * (o.halfW - 0.1), 0, gp);   // baranda de vidrio
        slab(L, 0.08, 0.12, 0x15161a, 1.29, q * (o.halfW - 0.1), 0.012);                                         // pasamanos negro
        const np = Math.max(2, Math.round(runX / 2.0));                                                       // montantes cada ~2 m (verticales, fusionados)
        for (let p = 0; p <= np; p++) { const xp = o.x0 + sx * runX * p / np; pm.add(M.post, 0.07, 1.14, 0.07, MX + xp, yAt(xp) + 0.25 + 0.57, MZ + o.zc + q * (o.halfW - 0.1)); }
      });
      // 3 · v163: letrero pintado en el piso, justo antes de la entrada de cada carril (verde SUBE · rojo BAJA), con la flecha hacia donde va la escalera
      if (movingOK && o.ctx.signTex && o.ctx.basic) for (let l = 0; l < nl; l++) {
        const d = (o.dirs || [-1, 1])[l], xe = d > 0 ? o.x0 : o.x1, out = d > 0 ? -sx : sx, tx = d > 0 ? sx : -sx;   // xe = donde se sube a ese carril · out = hacia afuera de la rampa · tx = sentido de la marcha
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), o.ctx.basic(0xffffff, { map: o.ctx.signTex(d > 0 ? 'SUBE ↑' : 'BAJA ↓', false, d > 0 ? '#1f7a3a' : '#a42a2a'), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        pl.rotation.x = -Math.PI / 2; pl.rotation.z = -tx * Math.PI / 2;
        pl.position.set(MX + xe + out * 1.3, yAt(xe) + 0.05, MZ + o.zc + laneZ(l)); scene.add(pl);
      }
    }
    // ---- v163 · escalones móviles + transporte del jugador ----
    const mallEscLanes = [];                                    // carriles eléctricos: { xlo, xhi, zlo, zhi, vx (m/s hacia +X), y(x) } en coordenadas del mundo
    const MALL_ESC_SPEED = 0.9;                                 // m/s en horizontal (≈ 0,5 m/s por la pendiente: velocidad real de una escalera de centro comercial, un poco más viva)
    let mallEscHooked = false;
    function mallEscMover(o, k) {
      const { M, MX, MZ, sx, runX, rise, dx, nSteps, nl, laneW, laneZ, yAt, scene } = k, dirs = o.dirs || [-1, 1], mt = new THREE.Matrix4();
      const gR = new THREE.BoxGeometry(dx, 0.38, laneW), gT = new THREE.BoxGeometry(dx - 0.01, 0.04, laneW), gE = new THREE.BoxGeometry(0.06, 0.05, laneW);
      for (let l = 0; l < nl; l++) {
        const dir = dirs[l] || 1, z = MZ + o.zc + laneZ(l);
        const mk = (g, m) => { const im = new THREE.InstancedMesh(g, m, nSteps); im.frustumCulled = false; scene.add(im); return im; };
        const lane = { dir, imR: mk(gR, M.riser), imT: mk(gT, M.tread), imE: mk(gE, M.edge), cx: MX + (o.x0 + o.x1) / 2, z, xlo: MX + Math.min(o.x0, o.x1), xhi: MX + Math.max(o.x0, o.x1), zlo: z - laneW / 2, zhi: z + laneW / 2, vx: sx * dir * MALL_ESC_SPEED, ya: o.y0, yb: o.y1, xa: MX + o.x0, xb: MX + o.x1, t0: -1 };
        lane.pos = (t) => {                                   // acomoda todos los escalones en el instante t (las 3 piezas por escalón)
          const off = MALL_ESC_SPEED * t * dir;
          for (let i = 0; i < nSteps; i++) {
            const c = ((((i + 0.5) * dx + off) % runX) + runX) % runX, xm = o.x0 + sx * c, top = yAt(xm), ed = Math.min(c, runX - c), hide = ed < dx * 0.5 ? (1 - ed / (dx * 0.5)) * 0.62 : 0;
            mt.makeTranslation(MX + xm, top - 0.04 - 0.19 - hide, z); lane.imR.setMatrixAt(i, mt);
            mt.makeTranslation(MX + xm, top - 0.02 - hide, z); lane.imT.setMatrixAt(i, mt);
            mt.makeTranslation(MX + xm - sx * (dx / 2 - 0.035), top - 0.021 - hide, z); lane.imE.setMatrixAt(i, mt);   // borde amarillo al frente (lado x0) de cada escalón
          }
          lane.imR.instanceMatrix.needsUpdate = lane.imT.instanceMatrix.needsUpdate = lane.imE.instanceMatrix.needsUpdate = true;
        };
        lane.pos(0); mallEscLanes.push(lane);
      }
      if (!mallEscHooked && typeof animated !== 'undefined') {   // un solo gancho para todas: mueve los escalones cercanos y lleva al jugador que está parado en un carril
        mallEscHooked = true;
        let ride = null;                                        // carril en el que va Fede (hasta que se baje: así no lo agarran los tramos apilados del empalme)
        animated.push((dt, t) => {
          const w = (typeof API !== 'undefined') ? API.watch : null;
          for (let i = 0; i < mallEscLanes.length; i++) {
            const L = mallEscLanes[i];
            if (w && Math.abs(w.x - L.cx) < 40 && Math.abs(w.z - L.z) < 40 && Math.abs((w.y || 0) - (L.ya + L.yb) / 2) < 12) L.pos(t);   // lejos no se anima (ahorra CPU)
          }
          if (!w) return;
          const inL = (L) => w.x >= L.xlo && w.x <= L.xhi && w.z >= L.zlo && w.z <= L.zhi, hAt = (L) => L.ya + (L.yb - L.ya) * (w.x - L.xa) / (L.xb - L.xa), py = w.y || 0;
          if (ride && (!inL(ride) || Math.abs(py - hAt(ride)) > 0.5)) ride = null;
          if (!ride) { const gy = (typeof groundAt === 'function') ? groundAt(w.x, w.z, py) : py;   // sube al carril cuyo escalón es el piso que tiene bajo los pies
            if (Math.abs(py - gy) < 0.2) for (let i = 0; i < mallEscLanes.length; i++) { const L = mallEscLanes[i]; if (inL(L) && Math.abs(hAt(L) - gy) < 0.06) { ride = L; break; } } }
          if (ride) w.x += ride.vx * dt;                           // parado sobre el carril: la escalera lo lleva (si camina, se suma)
        });
      }
    }
    // ============================================================
    //  El refugio por dentro (v147), según las fotos de referencia: un mall de 4 pisos (planta baja + 3), atrio largo con arcos de ladrillo,
    //  balcones con jardineras moradas, palmeras, quioscos, zona de juegos y escaleras eléctricas en zigzag.
    //  Se construye UNA vez cuando la trama lo pide (detrás del negro), lejos de todo lo demás. Eje largo = X; la entrada está al este (+X) y se camina hacia -X.
    //  Lado sur (z < 0) = servicios del refugio (carteles escritos a mano); lado norte (z > 0) = los negocios de antes, casi todos apagados.
    // ============================================================
    // v150 · EL MALL TRIPLE: la entrada (este, x = +34), la escena del sargento y todo lo de v149 quedan donde estaban; el atrio se alarga 136 m hacia el oeste (x de −34 a −170 = 204 m en total, 25 locales por lado y piso)
    // y se ensancha (VZ 8 → 12, WZ 12,6 → 16,6). Hay 2 núcleos de escaleras eléctricas (cores: uno cerca de la entrada y otro en el ala oeste) y la PLAZA CENTRAL en x = PX.
    const MALL = { x: -1000, z: 300, built: false, FY: [0, 4.6, 9.2, 13.8], LEN: 34, XE: 34, XW: -170, NB: 25, BX0: -164, VZ: 12, WZ: 16.6, DZ: 4, TOP: 18.4, cores: [0, -96], PX: -68, GATE: [-15.8, -12.8], PORTAL: { hw: 8, h: 7.4 }, L4: { YD: 18.93, RX0: -104, RX1: -88, RZ0: 13.25, RZ1: 14.85, X0: -88, X1: -36, BR: [-84, -44] } };   // L4 = nivel 4 (v153): cubierta de servicios sobre el centro, rampas de subida, 2 puentes sobre el atrio   // GATE = z de la puerta a la terraza oeste (v151)
    MALL.zm = (z) => Math.abs(z) > 8 ? z + Math.sign(z) * MALL.DZ : z;   // z de la escena original (atrio de ±8) → z del atrio ensanchado (lo que estaba bajo las galerías se corre DZ)
    MALL.W = (x, z) => ({ x: MALL.x + x, z: MALL.z + MALL.zm(z) });
    function showMall() {
      if (MALL.built) return MALL;
      MALL.built = true;
      const MX = MALL.x, MZ = MALL.z, FY = MALL.FY, LEN = MALL.LEN, VZ = MALL.VZ, WZ = MALL.WZ, TOP = MALL.TOP, XW = MALL.XW, XC = (MALL.XE + MALL.XW) / 2, L2 = MALL.XE - MALL.XW, NB = MALL.NB, BX0 = MALL.BX0;
      const B = (w, h, d, c, x, y, z, o) => box(w, h, d, c, MX + x, y, MZ + z, o);
      const BRICK = 0xb8643e, CONC = 0xd9cdb8, WALL = 0xcbb89a;
      const put = (m, x, y, z) => { m.position.set(MX + x, y, MZ + z); scene.add(m); return m; };
      const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));

      // ---- suelo del atrio: porcelanato de 0,75 m (v160: tono por baldosa, vetas, bisel, junta gris e insertos terracota con punto de latón; ver 00_escalones_y_baldosa.js) ----
      for (let i = 0; i < 1260; i++) rnd();   // v160: la textura vieja gastaba 1260 rnd() (3 por punto × 420); se gastan igual para que lo que se arma después (ladrillos, edificios de afuera) salga idéntico
      mallTilePlane(XC, 0.02, 0, L2 + 1, 2 * WZ + 1);   // v160 · antes: damero crema de 1,5 m con junta marrón (los senderos de adoquín van aparte, mallSenderos)
      // ---- ladrillo (un dibujo con cada ladrillo de un tono, junta oscura) y yeso con zócalo (v148) ----
      const brickTexture = (rx, ry) => { const t = canvasTex(128, 128, (g, w, h) => {
        g.fillStyle = '#5e4a3e'; g.fillRect(0, 0, w, h);
        for (let r = 0; r < 8; r++) { const off = r % 2 ? 16 : 0; for (let c = -1; c < 4; c++) { const q = (rnd() * 46) | 0; g.fillStyle = 'rgb(' + (178 - q) + ',' + (92 - q * 0.7) + ',' + (60 - q * 0.5) + ')'; g.fillRect(off + c * 32 + 1.5, r * 16 + 1.5, 29, 13); g.fillStyle = 'rgba(255,200,150,.10)'; g.fillRect(off + c * 32 + 1.5, r * 16 + 1.5, 29, 3); } }
      }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
      const brickMat = mat(0xffffff, brickTexture(1, TOP / 1.6));
      const steelMat = new THREE.MeshLambertMaterial({ color: 0x1d2024 });   // v151 · columnas de estructura metálica negra
      const brickWide = mat(0xffffff, brickTexture(WZ * 2 / 1.3, (TOP + 1.2) / 1.6));
      const brickHead = mat(0xffffff, brickTexture(WZ * 2 / 1.3, (TOP + 1.2 - 7.4) / 1.6));
      const plasterTex = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#efe8d8'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 380; i++) { const q = (rnd() * 26) | 0; g.fillStyle = 'rgba(' + (226 - q) + ',' + (214 - q) + ',' + (192 - q) + ',.22)'; g.fillRect(rnd() * w, rnd() * h, 7, 5); }
        g.fillStyle = '#cdbd9f'; g.fillRect(0, h * 0.66, w, h * 0.34);                     // zócalo pintado (más oscuro)
        g.fillStyle = '#faf5e8'; g.fillRect(0, h * 0.64, w, 7); g.fillStyle = 'rgba(40,26,14,.35)'; g.fillRect(0, h * 0.64 + 7, w, 3); g.fillRect(0, h - 5, w, 5);   // moldura y rodapié
        g.fillStyle = 'rgba(40,26,14,.12)'; g.fillRect(126, 0, 3, h * 0.64);
      });
      plasterTex.wrapS = plasterTex.wrapT = THREE.RepeatWrapping; plasterTex.repeat.set(LEN / 3, (TOP + 1.2) / 4.6);
      const plasterMat = mat(0xffffff, plasterTex);
      const BM = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); return put(q, x, y, z); };
      // ---- cáscara: muros del fondo (yeso), cabeceras de ladrillo y la puerta de vidrio del este ----
      // (v149) las paredes norte y sur con las puertas de los locales las arma mallShops (06_interior/02_mall_recorrible.js)
      { const H = TOP + 1.2, ZA = -WZ - 0.7, ZB = WZ + 0.7, G0 = MALL.GATE[0], G1 = MALL.GATE[1], GH = FY[3] + 3.4;   // v151: cabecera oeste con la PUERTA a la terraza (piso 3, por la galería sur)
        const wp = (z0, z1, y0, y1) => BM(0.6, y1 - y0, z1 - z0, mat(0xffffff, brickTexture((z1 - z0) / 1.3, (y1 - y0) / 1.6)), XW - 0.3, (y0 + y1) / 2, (z0 + z1) / 2);
        const PW = MALL.PORTAL.hw, PH = MALL.PORTAL.h;   // v191: PORTAL de la plaza grande (z ±8, alto 7,4 m) en la planta baja: el atrio ya no tiene la cabecera ciega
        wp(ZA, G0, 0, H); wp(G1, -PW, 0, H); wp(G0, G1, 0, FY[3]); wp(G0, G1, GH, H); wp(-PW, PW, PH, H); wp(PW, ZB, 0, H);   // cabecera oeste (con el cartel grande)
        const brass = mat(0xb08a3c); [-PW, PW].forEach((z) => BM(0.9, PH, 0.7, brass, XW - 0.25, PH / 2, z)); BM(1.0, 0.5, 2 * PW + 1.4, brass, XW - 0.3, PH + 0.05, 0); }   // jambas y cornisa de latón del portal
      BM(0.6, TOP + 1.2 - 7.4, 2 * WZ + 1.4, brickHead, LEN + 0.3, 7.4 + (TOP + 1.2 - 7.4) / 2, 0);            // cabecera este: dintel sobre la puerta
      [-1, 1].forEach((s) => BM(0.6, 7.4, WZ - 5.5, brickMat, LEN + 0.3, 3.7, s * (5.5 + (WZ - 5.5) / 2)));      // y los dos paños al lado de la puerta
      // ---- puerta de vidrio corrediza (v148): 4 hojas, las 2 del centro se abren hacia los lados; vidrio casi transparente con reflejos ----
      { const ALU = 0x3b4048, DX = LEN + 0.15;
        const glassTex = canvasTex(64, 256, (g, w, h) => {
          g.fillStyle = 'rgba(160,205,225,.12)'; g.fillRect(0, 0, w, h);
          g.fillStyle = 'rgba(255,255,255,.20)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(28, 0); g.lineTo(2, h); g.lineTo(-16, h); g.fill();
          g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(42, 0); g.lineTo(50, 0); g.lineTo(26, h); g.lineTo(18, h); g.fill();
        });
        const leafMat = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
        const leaves = [];
        const leaf = (zc, xo, slide) => {
          const lg = new THREE.Group(); lg.userData.dyn = true; lg.position.set(MX + DX + xo, 0, MZ + zc); scene.add(lg); const w = 2.72;
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, 6.15), leafMat); pane.rotation.y = -Math.PI / 2; pane.position.set(0, 3.625, 0); lg.add(pane);
          const part = (bx, by, bz, c, px, py, pz) => { const m = Toon.box(bx, by, bz, c, 0); m.position.set(px, py, pz); lg.add(m); };
          part(0.12, 0.55, w, ALU, 0, 0.275, 0); part(0.12, 0.2, w, ALU, 0, 6.8, 0); part(0.12, 6.9, 0.12, ALU, 0, 3.45, w / 2 - 0.06); part(0.12, 6.9, 0.12, ALU, 0, 3.45, -w / 2 + 0.06);
          part(0.08, 1.1, 0.07, 0xc4c8d0, -0.1, 3.3, (zc < 0 ? 1 : -1) * 0.25 * (slide ? 1 : -1)); part(0.04, 0.12, w - 0.3, 0x2a2e33, 0, 0.55, 0);
          leaves.push({ g: lg, z0: zc, dir: slide ? Math.sign(zc) : 0 }); return lg;
        };
        leaf(-4.125, 0, false); leaf(4.125, 0, false); leaf(-1.375, 0.14, true); leaf(1.375, 0.14, true);
        B(0.35, 0.5, 11.6, ALU, LEN + 0.12, 7.15, 0); [-1, 1].forEach((q) => B(0.35, 7.4, 0.35, ALU, LEN + 0.12, 3.7, q * 5.75)); B(0.1, 0.1, 11.0, 0x5a6068, LEN + 0.12, 6.9, 0);
        let doorK = 0, doorT = 0;
        animated.push((dt) => { doorK += (doorT - doorK) * Math.min(1, dt * 2.2); leaves.forEach((q) => { if (q.dir) q.g.position.z = MZ + q.z0 + q.dir * doorK * 2.6; }); });
        MALL.door = { open: (v) => { doorT = v ? 1 : 0; }, get k() { return doorK; } };
        // marquesina con cartel y el exterior que se ve por la puerta: baldosa, barreras, bolsas de arena, farolas, luz cálida y el perfil de la ciudad
        B(10, 0.35, 13.4, 0x33383f, LEN + 5.4, 7.7, 0); [-1, 1].forEach((q) => B(0.3, 7.5, 0.3, 0x2a2e33, LEN + 10.2, 3.75, q * 6.4));
        { const es = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), basic(0xdedede, { map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0c2a1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffb0'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#e8fff0'; g.font = '900 54px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REFUGIO · ENTRADA', w / 2, h / 2 + 3); }), fog: false })); es.rotation.y = Math.PI / 2; put(es, LEN + 10.4, 7.2, 0); }
        const extTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a3632'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (84 + ((rnd() * 24) | 0)) + ',60,52,.4)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } g.strokeStyle = 'rgba(24,14,12,.6)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
        flat(new THREE.PlaneGeometry(76, 50).rotateX(-Math.PI / 2), extTex, 0xffffff, MX + LEN + 38.5, 0.01, MZ, { rep: [19, 12.5] });
        for (let i = -3; i <= 3; i++) B(1.0, 0.9, 2.6, 0x8d8d86, LEN + 17 + Math.abs(i) * 0.6, 0.45, i * 4.6, { ry: i * 0.05 });
        for (let i = 0; i < 16; i++) B(0.9, 0.34, 0.5, 0x8a7a55, LEN + 13 + (i % 8) * 0.9, 0.17 + Math.floor(i / 8) * 0.34, i < 8 ? -8.6 : 8.6);
        [-1, 1].forEach((q) => { cyl(0.14, 0.2, 8.5, 0x2a2e33, MX + LEN + 13, 4.25, MZ + q * 9, 8); try { Lighting.halo(MX + LEN + 13, 8.4, MZ + q * 9, { color: 0xfff0d0, size: 12, power: 0.4, tag: 'mallout' }); } catch (e) {} });
        { const el = new THREE.PointLight(0xffe8c8, 0.9, 34, 2); el.position.set(MX + LEN + 8, 6, MZ); scene.add(el); }
        for (let i = 0; i < 12; i++) B(7 + rnd() * 7, 14 + rnd() * 18, 8 + rnd() * 6, 0x3a1218, LEN + 80 + rnd() * 34, 0, -66 + i * 12 + rnd() * 4).position.y = 7 + rnd() * 9;
      }
      // ---- galerías de los pisos 1 a 3 (losas a los dos lados, barandas de vidrio y jardineras moradas) ----
      const glassMat = basic(0xbfe6f2, { transparent: true, opacity: 0.22, depthWrite: false });
      const pm = makeMerger(), pmat = {}, PQ = (c) => pmat[c] || (pmat[c] = Toon.mat(c));   // v150: jardineras, mesas y bancas se funden por material (son cientos)
      for (let k = 1; k <= 3; k++) {
        [-1, 1].forEach((s) => {
          B(L2, 0.5, WZ - VZ, CONC, XC, FY[k] - 0.25, s * (VZ + (WZ - VZ) / 2));
          mallTilePlane(XC, FY[k] + 0.015, s * (VZ + (WZ - VZ) / 2), L2, WZ - VZ);   // v160: galería con la misma baldosa del atrio (antes losa lisa)
          mallSegs(k).forEach(([a, b]) => {   // v149: tramos que se saltean los descansos (por ahí se pasa de la escalera a la galería)
            const gm = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1.0, 0.06), glassMat); put(gm, (a + b) / 2, FY[k] + 0.5, s * VZ);
            B(b - a, 0.07, 0.12, 0xcfd4da, (a + b) / 2, FY[k] + 1.02, s * VZ);
          });
          for (let g = 0; g < NB; g++) {                                                                       // jardineras moradas (la foto 2), una por local, salteando los descansos de las escaleras
            const x = BX0 + g * 8; if (mallOnLanding(k, x)) continue;
            pm.add(PQ(0xa4502e), 6.2, 0.85, 0.9, MX + x, FY[k] + 0.43, MZ + s * (VZ + 0.7)); pm.add(PQ(0x2f7a3e), 6.0, 0.55, 0.8, MX + x, FY[k] + 1.05, MZ + s * (VZ + 0.7)); pm.add(PQ((g + k) % 3 === 0 ? 0xe0557f : (g + k) % 3 === 1 ? 0xf2c230 : 0xf4f0e6), 4.6, 0.3, 0.6, MX + x + 0.2, FY[k] + 1.4, MZ + s * (VZ + 0.7));
          }
        });
      }
      { const L4 = MALL.L4, zc = (a, b) => (a + b) / 2;   // techo de la galería del piso 3 (v153: con el hueco de las rampas al nivel 4)
        [-1, 1].forEach((s) => { const seg = (xa, xb, z0, z1) => B(xb - xa, 0.5, z1 - z0, 0x8a7a68, (xa + xb) / 2, TOP + 0.25, s * zc(z0, z1));
          seg(XW, L4.RX0, VZ, WZ); seg(L4.RX1, LEN, VZ, WZ); seg(L4.RX0, L4.RX1, VZ, L4.RZ0 - 0.1); seg(L4.RX0, L4.RX1, L4.RZ1 + 0.1, WZ); }); }
      // ---- pilares de ladrillo y arcos que cruzan el atrio ----
      for (let i = 0; i <= 25; i++) {
        const x = XW + 2 + i * 8;
        [-1, 1].forEach((s) => put(new THREE.Mesh(new THREE.BoxGeometry(0.9, TOP, 0.9), steelMat), x, TOP / 2, s * VZ));
        const arc = Toon.make(new THREE.TorusGeometry(VZ, 0.32, 6, 26, Math.PI), 0x1b1d21, 0.02); arc.scale.y = 0.9; arc.rotation.y = Math.PI / 2; put(arc, x, TOP, 0);   // arco de medio punto de pilar a pilar
        B(0.3, 0.3, 2 * VZ, 0x24272c, x, TOP + 0.1, 0);
        if (x % 16 === 0 && x > XW + 4 && x < LEN - 4) {                                                                // banderolas colgando de los pilares (foto 4)
          const bn = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 5.2), basic(x % 32 === 0 ? 0x7a2a2a : 0x2f4f6f)); bn.rotation.y = Math.PI / 2; put(bn, x + 0.7, 13.6, -VZ + 0.0);
        }
      }
      // ---- bóveda del techo + bandas de luz (claraboyas) ----
      { const vg = new THREE.CylinderGeometry(VZ, VZ, L2, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
        const vault = new THREE.Mesh(vg, new THREE.MeshLambertMaterial({ color: 0xdfe6e4, side: THREE.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false })); vault.scale.y = 0.9; put(vault, XC, TOP, 0);
        [XW - 0.05, LEN + 0.05].forEach((ex, q) => { const cap = new THREE.Mesh(new THREE.CircleGeometry(VZ, 24, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0xcbb89a, side: THREE.DoubleSide })); cap.scale.y = 0.9; cap.rotation.y = q ? -Math.PI / 2 : Math.PI / 2; put(cap, ex, TOP, 0); });   // v150: tapas de media luna en las dos cabeceras (con VZ más grande se veía el cielo por encima)
        [-0.32, 0, 0.32].forEach((a) => { const bg = new THREE.CylinderGeometry(VZ - 0.08, VZ - 0.08, L2 - 3, 6, 1, true, Math.PI / 2 + a - 0.07, 0.14).rotateZ(Math.PI / 2);
          const band = new THREE.Mesh(bg, basic(0xf2d9a4, { side: THREE.DoubleSide, fog: false })); band.scale.y = 0.9; put(band, XC, TOP - 0.05, 0); }); }
      // ---- carteles de los locales (sur = servicios hechos a mano; norte = los negocios de antes) ----
      const SERV = [['REGISTRO', 'AGUA', 'COMEDOR', 'COMEDOR', 'RACIONES', 'OBJETOS PERDIDOS', 'DUCHAS', 'BAÑOS'], ['DORMITORIO A', 'DORMITORIO A', 'DORMITORIO B', 'DORMITORIO B', 'FAMILIAS', 'FAMILIAS', 'NIÑOS', 'NIÑOS'],
        ['ENFERMERÍA', 'ENFERMERÍA', 'URGENCIAS', 'URGENCIAS', 'PEDIATRÍA', 'LABORATORIO', 'FARMACIA', 'AISLAMIENTO'], ['RADIO', 'COMUNICACIONES', 'GENERADORES', 'GENERADORES', 'DEPÓSITO', 'DEPÓSITO', 'MANDO', 'SOLO PERSONAL']];
      const OLD = ['MODA 24', 'ZAPATERÍA LUNA', 'TECNO PLAZA', 'JUGUETES', 'HELADOS', 'LIBRERÍA', 'ÓPTICA', 'CELULARES', 'CAFÉ DEL ATRIO', 'DEPORTES', 'BANCO', 'FARMACIA 24H', 'CINE', 'ARCADE', 'GIMNASIO', 'BOLERA', 'HOGAR Y DECO', 'TIENDA DE CONVENIENCIA'];
      const OLDC = ['#c2342d', '#2f6fd6', '#1f8f4e', '#e08a1e', '#7a3aa8', '#222a33'];
      const signCache = {}, shopCache = {};
      // letrero: el texto se achica solo hasta entrar (antes se cortaba); locales = cartel de color con borde; servicios = papel con cinta y marcador (v148)
      const signTex = (txt, hand, col) => signCache[txt + hand] || (signCache[txt + hand] = canvasTex(512, 96, (g, w, h) => {
        if (hand) {
          g.fillStyle = '#ecdfc0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,98,60,.18)'; for (let i = 0; i < 90; i++) g.fillRect(rnd() * w, rnd() * h, 6, 2);
          g.strokeStyle = '#8a7c5a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = 'rgba(240,226,150,.85)'; g.fillRect(14, -4, 70, 20); g.fillRect(w - 84, h - 16, 70, 20);   // cintas
        } else {
          const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
        }
        let fs = hand ? 58 : 62; const fam = hand ? '"Segoe Print","Bradley Hand","Comic Sans MS",Arial,sans-serif' : '"Arial Black",Impact,Arial,sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = (hand ? '700 ' : '900 ') + fs + 'px ' + fam; fs -= 2; } while (g.measureText(txt).width > w - 56 && fs > 18);
        if (!hand) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(txt, w / 2 + 3, h / 2 + 5); }
        g.fillStyle = hand ? '#1d1a16' : '#ffffff'; g.fillText(txt, w / 2, h / 2 + 2); }));
      // vidriera + puerta de cada local en una sola textura: abiertos con interior de color, cerrados con cortina metálica
      const shopTex = (kind) => shopCache[kind] || (shopCache[kind] = canvasTex(512, 256, (g, w, h) => {
        g.fillStyle = '#2b2d33'; g.fillRect(0, 0, w, h);
        const pane = (x, y, pw, ph) => {
          if (kind === 'shut') {
            g.fillStyle = '#5b5f68'; g.fillRect(x, y, pw, ph); g.fillStyle = 'rgba(20,22,26,.45)'; for (let q = 0; q < ph; q += 9) g.fillRect(x, y + q, pw, 2);
            g.fillStyle = 'rgba(70,40,30,.25)'; for (let q = 0; q < 14; q++) g.fillRect(x + rnd() * pw, y, 4, ph * (0.3 + rnd() * 0.7));
            g.fillStyle = '#222'; g.fillRect(x + pw / 2 - 7, y + ph - 22, 14, 11); return;
          }
          const C = { serv: ['#e2b072', '#8d5b30'], pink: ['#c35a93', '#5d2146'], blue: ['#4796c4', '#1a3e57'] }[kind];
          const gr = g.createLinearGradient(0, y, 0, y + ph); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(x, y, pw, ph);
          g.fillStyle = 'rgba(0,0,0,.30)'; for (let q = 0; q < 3; q++) g.fillRect(x + 10, y + 34 + q * 52, pw - 20, 5);                      // repisas
          g.fillStyle = 'rgba(0,0,0,.22)'; for (let q = 0; q < 5; q++) g.fillRect(x + 20 + q * (pw / 5.4), y + ph * 0.45, 20, ph * 0.5);       // siluetas de estantes y mostrador
        };
        pane(16, 16, 336, 224); pane(372, 16, 124, 224);
        g.fillStyle = 'rgba(255,255,255,.14)'; [[16, 336], [372, 124]].forEach(([x, pw]) => { g.beginPath(); g.moveTo(x + pw * 0.15, 16); g.lineTo(x + pw * 0.42, 16); g.lineTo(x + pw * 0.05, 240); g.lineTo(x - pw * 0.22, 240); g.fill(); });   // reflejo
        g.fillStyle = '#2b2d33'; g.fillRect(184, 16, 8, 224); g.fillRect(362, 16, 10, 224); g.fillRect(372, 16, 124, 6);                           // parteluces y marco de la puerta
        g.fillStyle = '#c4c8d0'; g.fillRect(380, 100, 6, 62); g.fillRect(482, 100, 6, 62);                                                       // manijas
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(16, 214, 336, 26); g.fillRect(372, 214, 124, 26);                                            // zócalo
      }));
      // ---- locales (v149): pared con puerta, vidriera transparente, cuarto amueblado, puertas con llave, llaves y gente (06_interior/02_mall_recorrible.js) ----
      MALL.data = mallShops({ B, put, basic, signTex, SERV, OLD, OLDC, plasterMat, MX, MZ, FY, LEN, WZ, TOP, XW, NB, BX0 });
      // ---- cartel grande de la cabecera oeste ----
      { const big = new THREE.Mesh(new THREE.PlaneGeometry(22, 4.4), basic(0xffffff, { map: canvasTex(1024, 200, (g, w, h) => {
          g.fillStyle = '#071a12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffb0'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
          g.fillStyle = '#e8fff0'; g.font = '900 104px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REFUGIO', w / 2, h / 2 + 6); }), fog: false })); big.rotation.y = Math.PI / 2; put(big, XW + 0.1, 10, 0); }
      // ---- escaleras eléctricas en zigzag (planta baja → piso 3) con sus descansos ----
      MALL.cores.forEach((eo) => { B(10, 0.5, 2 * VZ, CONC, eo - 29, FY[1] - 0.25, 0); B(8, 0.5, 2 * VZ, CONC, eo - 4, FY[2] - 0.25, 0); B(10, 0.5, 2 * VZ, CONC, eo - 29, FY[3] - 0.25, 0);
        mallTilePlane(eo - 29, FY[1] + 0.015, 0, 10, 2 * VZ); mallTilePlane(eo - 4, FY[2] + 0.015, 0, 8, 2 * VZ); mallTilePlane(eo - 29, FY[3] + 0.015, 0, 10, 2 * VZ); });   // v160: los descansos llevan la misma baldosa del atrio
      // v160 · escalones de verdad (huella estriada, contrahuella oscura, borde amarillo), zócalos de acero, divisorias, baranda de vidrio con montantes y pasamanos (00_escalones_y_baldosa.js)
      for (const eo of MALL.cores) for (let k = 0; k < 3; k++)
        mallEscalera({ x0: eo + (k % 2 === 0 ? -8 : -24), x1: eo + (k % 2 === 0 ? -24 : -8), y0: FY[k], y1: FY[k + 1], zc: mallEscZ(k), halfW: 2.28, lanes: 2, moving: true, dirs: [-1, 1], ctx: { MX, MZ, pm, PQ, glass: glassMat, signTex, basic } });   // v163: 2 escaleras ELÉCTRICAS por tramo (z<0 baja · z>0 sube), con escalones que se mueven
      // ---- jardín del atrio: lecho con palmeras (la foto 2) ----
      cyl(3.6, 3.8, 0.5, 0x6b5a45, MX + 2, 0.25, MZ, 18, 0.03); cyl(3.3, 3.3, 0.06, 0x2a1d14, MX + 2, 0.52, MZ, 18);
      const mallPalm = (x, z, h) => {
        const lean = range(-0.1, 0.1), tr = cyl(0.22, 0.36, h, 0x6b4a32, MX + x, h / 2 + 0.5, MZ + z, 7); tr.rotation.z = lean;
        for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2, fr = Toon.box(0.34, 0.06, range(3.2, 4.2), q % 2 ? 0x1d4a2a : 0x2a6a38, 0); fr.position.set(MX + x + Math.sin(a) * 1.7, h + 0.4 - (q % 3) * 0.2, MZ + z + Math.cos(a) * 1.7); fr.rotation.set(0.55, a, 0); scene.add(fr); }
        cyl(0.4, 0.4, 0.4, 0x4a331f, MX + x, h + 0.35, MZ + z, 6);
      };
      [[0.2, -1.2, 8.4], [3.2, 1.4, 9.6], [5, -1.8, 7.4], [1.4, 2.2, 6.8], [-0.8, 0.4, 7.8]].forEach(([x, z, h]) => mallPalm(x, z, h));
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(0.5, 0.6, 0.5, 0x2f6a3a, MX + 2 + Math.cos(a) * 2.6, 0.75, MZ + Math.sin(a) * 2.6, 6); }   // arbustos del borde
      // ---- quioscos beige con techo (la foto 2): agua e información ----
      [[12, -7.3, 'AGUA'], [-12, 6.4, 'INFORMACIÓN']].forEach(([x, z, t]) => {
        B(2.8, 1.1, 1.7, 0xe3c47a, x, 0.55, z); B(3.2, 0.15, 2.1, 0xcfd0c8, x, 2.6, z); [-1, 1].forEach((q) => { B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z + 0.9); B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z - 0.9); });
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), basic(0xffffff, { map: signTex(t, true, '#222') })); put(ks, x, 2.9, z + (z < 0 ? 1.12 : -1.12)).rotation.y = z < 0 ? 0 : Math.PI;
      });
      for (let i = 0; i < 6; i++) cyl(0.45, 0.45, 0.9, 0x2f6fd6, MX + 14 + (i % 3) * 1.0, 0.45 + Math.floor(i / 3) * 0.9, MZ - 6.6, 10, 0.02);   // bidones de agua
      // ---- comedor: mesas largas (oeste) y zona de juegos con pasto sintético (este) ----
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { B(5.2, 0.78, 1.3, 0x9a7a52, -27 + c * 7, 0.39, -4.4 + r * 4.4); B(5.2, 0.4, 0.4, 0x6a4a2a, -27 + c * 7, 0.2, -4.4 + r * 4.4 - 1.1); B(5.2, 0.4, 0.4, 0x6a4a2a, -27 + c * 7, 0.2, -4.4 + r * 4.4 + 1.1); }
      B(9, 0.05, 6, 0x2f8f4a, 21, 0.06, 4.4);
      [[0xe0553a, 0, 0], [0x3a7ad6, 2.4, -1], [0xf2c230, -2.4, 1.2], [0x2fa05a, 0.8, 1.8]].forEach(([c, dx, dz], i) => { B(1.1, 0.9 + (i % 2) * 0.4, 1.1, c, 21 + dx, 0.5, 4.4 + dz); B(0.4, 0.15, 1.2, 0xffffff, 21 + dx, 1.0 + (i % 2) * 0.4, 4.4 + dz); });
      for (let i = 0; i < 7; i++) B(0.12, 0.9, 0.12, i % 2 ? 0xe0553a : 0x3a7ad6, 16.6 + i * 0.95, 0.5, 7.3);                    // la valla de colores (foto 2)
      // ---- luces: cálidas, repartidas por el atrio (el pool las reparte; no recompila shaders) ----
      [[28, 9], [10, 9], [-8, 9], [-26, 9], [-44, 9], [-62, 9], [-68, 8], [-80, 9], [-98, 9], [-116, 9], [-134, 9], [-152, 9]].forEach(([x, y], i) => { const l = new THREE.PointLight(0xffe3b8, 1.05, 42, 2); l.position.set(MX + x, y, MZ); scene.add(l); });
      [[18, -14.5, 2.6], [-18, 14.5, 2.6], [-60, 14.5, 2.6], [-100, -14.5, 2.6], [-140, 14.5, 2.6]].forEach(([x, z, y]) => { const l = new THREE.PointLight(0xfff0d0, 0.6, 22, 2); l.position.set(MX + x, y, MZ + z); scene.add(l); });
      interiorK = 0.55; setMood(currentMood);                                                              // v148: menos ambiente y sin «sol» adentro
      if (typeof window !== 'undefined') { window.__BLOOM_MUL = 0.3; window.__BLOOM_THR = 0.12; }        // y menos resplandor
      mallPhysics({ B, put, MX, MZ, FY, LEN, VZ, WZ, XW });
      mallPlaza({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP });                           // v150: la plaza central (fuente, plazoleta de comidas, quioscos, bancas)
      mallBogota({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP, XW, L2, XC });   // v151 · identidad del documento: senderos de piedra, jardines verticales, lámparas, códigos de color, Plaza de las Flores
      mallTerraza({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP, XW });
      mallExterior({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, XW });   // v154 · paso 4: parqueadero con puente peatonal, metro elevado y avenidas
      mallNivel4({ B, put, basic, signTex, PQ, pm, MX, MZ, FY, VZ, WZ, TOP, XW });   // v153 · paso 3: nivel 4 (anillo de consultorios y oficinas)
      mallTemas({ B, put, basic, signTex, MX, MZ, FY, WZ });   // v152 · paso 2: carteles y neón del cine, arcade, plazoleta de comidas e hipermercado   // v151 · paso 1: terraza occidental al aire libre (pádel, food trucks, murales, bar)
      mallAnexo({ B, put, basic, MX, MZ, pm, PQ, glassMat, signTex });   // v172 · anexo «Plaza de las Américas» (parte 1: rotonda con domo, entrada monumental, 4 alas en su primer tramo)
      mallGalerias({ B, put, basic, MX, MZ, signTex });   // v178 · galerías en anillo que salen del atrio (el mall deja de ser un tubo recto)
      pm.flush();                                                  // v149: pisos, rampas, barandas y colisiones (se camina por todo el mall)
      return MALL;
    }
    // ============================================================
    //  v149 · EL MALL SE RECORRE. Después de la presentación Fede toma el control y puede ir a casi todo el mall (planta baja + 3 pisos por las escaleras eléctricas).
    //  Locales: 'o' abierto (cuarto amueblado, a veces con gente) · 'c' mostrador (se ve adentro, no se entra) · 'LA/LB/LC' puerta con llave (A/B/C) · 'G' guardia en la puerta · 'S' cortina baja.
    //  Pisos y rampas: world.floors/groundAt (misma idea que las casas del cap. 1). Colisiones con altura (y0/y1) para que cada piso tenga las suyas.
    // ============================================================
    const floors = [];     // {minX,maxX,minZ,maxZ,y} o con ramp:{axis,a,b,ya,yb}
    function groundAt(x, z, y) {
      // v163: entre los tramos de ESCALERA ELÉCTRICA (f.esc) ya no se elige siempre «el más alto que alcanza». En el empalme de dos tramos (el pie de uno y la cabeza del otro están en el mismo punto,
      //       uno encima del otro) eso hacía imposible BAJAR desde el descanso: te subía al tramo de arriba. Ahora, entre las escaleras a ±0,45 m de los pies, se queda la MÁS CERCANA (uno no cambia
      //       de tramo solo); si empatan (recién entrando desde el descanso) manda el carril: z>0 = el que sube (el más alto) · z<0 = el que baja (el más bajo). Todo lo demás (pisos, rampas al nivel 4) sigue igual.
      let best = 0, near = null, nd = 1e9, sub = null;   // v193: sub = pisos del SÓTANO (sub:'ramp' = escalera que baja, siempre vale en su rectángulo · sub:'deep' = el piso del sótano, solo vale si ya estás abajo, y < −1) y mandan sobre el suelo y = 0
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
        // v174 (anexo, parte 3): piso en ANILLO { ring: { cx, cz, r0, r1, a0, a1 (grados, 0 = +X, 90 = +Z) } } y huecos rectangulares (holes) para los pozos de los ascensores
        if (f.ring) { const q = f.ring, dx = x - q.cx, dz = z - q.cz, rr = dx * dx + dz * dz; if (rr < q.r0 * q.r0 || rr > q.r1 * q.r1) continue; let an = Math.atan2(dz, dx) * 57.29577951308232; if (an < 0) an += 360; if (an < q.a0 || an > q.a1) continue; }
        if (f.holes) { let inH = false; for (let j = 0; j < f.holes.length; j++) { const hq = f.holes[j]; if (x > hq.minX && x < hq.maxX && z > hq.minZ && z < hq.maxZ) { inH = true; break; } } if (inH) continue; }
        let h = f.y;
        if (f.ramp) { const r = f.ramp, t = r.axis === 'x' ? x : z, k = Math.max(0, Math.min(1, (t - r.a) / (r.b - r.a))); h = r.ya + (r.yb - r.ya) * k; }
        if (f.sub) { if ((f.sub === 'deep' && y > -1.0) || h > y + 0.6) continue; if (sub === null || h > sub) sub = h; continue; }
        if (h > y + 0.6) continue;
        if (!f.esc || h < y - 0.45) { if (h > best) best = h; continue; }
        const d = Math.abs(h - y);
        if (d < nd - 0.02 || (d <= nd + 0.02 && near !== null && (z < MALL.z ? h < near : h > near))) { near = h; nd = Math.min(d, nd); }
      }
      if (sub !== null) return sub;
      return near !== null ? Math.max(near, best) : best;
    }
    const solidY = (x0, x1, z0, z1, y0, y1) => { const c = { minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }; if (y0 !== undefined) c.y0 = y0; if (y1 !== undefined) c.y1 = y1; colliders.push(c); return c; };
    // ---- v150 · núcleos de escaleras eléctricas (MALL.cores: uno cerca de la entrada y otro en el ala oeste): descansos y tramos de baranda que los esquivan ----
    function mallLandings(k) { return MALL.cores.map((eo) => k === 2 ? [eo - 8, eo] : [eo - 34, eo - 24]); }
    function mallOnLanding(k, x) { return mallLandings(k).some(([a, b]) => x + 3.1 > a && x - 3.1 < b); }
    function mallSegs(k) { const out = []; let cur = MALL.XW; mallLandings(k).sort((p, q) => p[0] - q[0]).forEach(([a, b]) => { if (a > cur) out.push([cur, a]); cur = b; }); if (cur < MALL.XE) out.push([cur, MALL.XE]); return out; }
    const mallDoors = [];
    function mallToggleDoor(d) {
      if (!d || !d.col) return;
      d.open = !d.open;
      const i = colliders.indexOf(d.col);
      if (d.open) { if (i >= 0) colliders.splice(i, 1); } else if (i < 0) colliders.push(d.col);
      colTouch();
    }
    animated.push((dt) => { mallDoors.forEach((d) => { d.k += ((d.open ? 1 : 0) - d.k) * Math.min(1, dt * 5); d.g.rotation.y = d.sgn * d.k * Math.PI * 0.48; }); });

    // fusiona cajas por material (un solo dibujo por material en vez de miles de mallas)
    function makeMerger() {
      const groups = new Map();
      const FACES = [   // normal, 4 esquinas (CCW visto de afuera), eje u/v del tamaño para las UV
        [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], 'd', 'h'],
        [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], 'd', 'h'],
        [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], 'w', 'd'],
        [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], 'w', 'd'],
        [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], 'w', 'h'],
        [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], 'w', 'h'],
      ];
      const add = (material, w, h, d, x, y, z, tile) => {
        let g = groups.get(material); if (!g) { g = { p: [], n: [], u: [], i: [] }; groups.set(material, g); }
        const hx = w / 2, hy = h / 2, hz = d / 2, S = { w, h, d };
        FACES.forEach((F) => {
          const base = g.p.length / 3;
          F[1].forEach((c, q) => {
            g.p.push(x + c[0] * hx, y + c[1] * hy, z + c[2] * hz); g.n.push(F[0][0], F[0][1], F[0][2]);
            const uu = q === 1 || q === 2 ? 1 : 0, vv = q >= 2 ? 1 : 0;
            g.u.push(tile ? uu * S[F[2]] / tile[0] : uu, tile ? vv * S[F[3]] / tile[1] : vv);
          });
          g.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
        });
      };
      const flush = () => {
        groups.forEach((g, material) => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setIndex(g.i);
          const m = new THREE.Mesh(geo, material); m.userData.noZone = true; scene.add(m);
        });
        groups.clear();
      };
      return { add, flush };
    }

    // ---- tabla de locales: o abierto · c mostrador · LA/LB/LC llave · G guardia · S cortina ----
    const RD = 5.4;     // fondo de cada local (hacia afuera de la pared del atrio)
    const SLOT_S = [['c', 'c', 'c', 'c', 'o', 'o', 'o', 'o'], ['o', 'o', 'o', 'o', 'o', 'o', 'o', 'o'], ['o', 'o', 'o', 'o', 'o', 'LA', 'LA', 'G'], ['o', 'o', 'LC', 'o', 'LB', 'o', 'LC', 'G']];
    const SLOT_N = [['o', 'o', 'S', 'o', 'o', 'S', 'o', 'o'], ['S', 'o', 'o', 'S', 'o', 'o', 'S', 'o'], ['o', 'S', 'o', 'o', 'S', 'o', 'o', 'S'], ['o', 'o', 'S', 'o', 'o', 'S', 'o', 'LC']];
    // v150 · ala oeste: 17 locales más por lado y piso (los 8 de v149 quedan al este, en los índices 17 a 24). Sin llaves ni guardias; casi todo dormitorios, baños, talleres y comercios viejos.
    const NWING = 17;
    const WSERV = [['LAVANDERÍA', 'BAÑOS', 'DUCHAS', 'RACIONES', 'TALLER', 'DORMITORIO C', 'BAÑOS', 'BODEGA'], ['DORMITORIO C', 'DORMITORIO D', 'FAMILIAS', 'NIÑOS', 'DORMITORIO E', 'FAMILIAS', 'NIÑOS', 'DORMITORIO F'],
      ['DORMITORIO G', 'FAMILIAS', 'BODEGA', 'TALLER', 'DORMITORIO H', 'NIÑOS', 'LAVANDERÍA', 'DORMITORIO C'], ['BODEGA', 'TALLER', 'DORMITORIO C', 'FAMILIAS', 'LAVANDERÍA', 'BAÑOS', 'NIÑOS', 'DORMITORIO D']];
    const wingSlot = (south, k, g) => south ? (((g * 2 + k) % 7 === 3) ? 'S' : 'o') : (((g + k) % 3 === 1) ? 'S' : 'o');
    const KEYS_INFO = { A: { name: 'LABORATORIO / FARMACIA', color: 0x3a8fd6 }, B: { name: 'DEPÓSITO', color: 0x3fb06a }, C: { name: 'MANDO / GENERADORES', color: 0xd64a3a } };
    const SK = [0xe0a074, 0xb9805a, 0xd9a07a, 0xc68a5c, 0xf0b090, 0xc98f7a], HR = ['short', 'long', 'bun', 'ponytail', 'bald'], HC = [0x2a1c12, 0x4a2a1c, 0x111111, 0x7b4a2e, 0x8a8a8a], SHC = [0x8b4fc7, 0x2f6fd6, 0x4a8a4a, 0xc86a3a, 0x7a7f88, 0x6a8ac8, 0xc8a05a, 0x8aa88a];
    const LINES = {
      cots: [['Shh… el nene recién se durmió.', 'Hace tres noches que no apagan las luces. Uno se acostumbra.'], ['Dicen que a la mañana reparten cobijas.', '¿Vos también venís de la avenida? Yo no puedo dejar de pensar en eso.'], ['Acá se duerme. Por favor.', 'Mi hermana salió a buscar agua… hace dos días. No volvió.']],
      shop: [['Este era mi local. Ahora duermo adentro.', 'No toques nada, ¿sí?'], ['Vendía zapatillas. Ahora trueque: una por una lata.', 'El sargento dice que mañana abren el piso de arriba.'], ['Todo bien acá. Todo demasiado bien, ¿no?', 'No mires la puerta de la entrada. Está cerrada. Siempre.']],
      nurse: [['Un voluntario por cama. Más de eso no puedo.', 'Si te sentís mal, avisá antes de que empiece.'], ['Hoy llegaron treinta personas. Ayer, cuarenta y dos.', 'Nadie pregunta de dónde vienen. Tampoco nadie dice a dónde van.']],
      radio: [['Solo estática. A veces una voz que repite coordenadas.', 'Si escucho algo, el sargento es el primero en enterarse.']],
      guard: [['Zona restringida. Solo personal autorizado.', 'Volvé a la luz, por favor.']],
      isol: [['Acá no se entra. Nadie entra.', 'Si preguntás por qué… ya sabés la respuesta.']],
      cook: [['Sopa de lata. Hay para todos, tranquilo.', 'Nadie pasa hambre acá. Eso es lo raro.']],
      water: [['Un litro por persona. Es lo que hay.', 'El agua es buena. La revisan los médicos.']],
    };

    // ---- los locales: paredes con puerta, cuartos amueblados, puertas con llave, llaves, vidrieras y gente ----
    function mallShops(c) {
      const { B, put, basic, signTex, SERV, OLD, OLDC, plasterMat, MX, MZ, FY, LEN, WZ, TOP, XW, NB, BX0 } = c;
      const mg = makeMerger(), PL = [2 * LEN + 1.4, TOP + 1.2], RDB = WZ + 0.6;
      const QC = {}, Q = (col) => QC[col] || (QC[col] = Toon.mat(col));   const LIFE_GLOW = {};   // v150: un material por color (son 200 locales)
      const RW = 32.6 - (XW + 1.4), RC = (32.6 + XW + 1.4) / 2;
      const ALU = 0x3b4048;
      const DATA = { doors: [], keys: [], npcSpecs: [], rooms: [], lights: 0, themed: { cinema: 0, arcade: 0, food: 0, market: 0, tech: 0 }, stats: { open: 0, counter: 0, locked: 0, guard: 0, shut: 0 } };
      const glassCache = {};
      const glassMat = (kind) => glassCache[kind] || (glassCache[kind] = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, map: canvasTex(256, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = kind === 'old' ? 'rgba(150,190,220,.10)' : 'rgba(255,214,150,.10)'; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,.20)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(70, 0); g.lineTo(20, h); g.lineTo(-10, h); g.fill();
        g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(134, 0); g.lineTo(84, h); g.lineTo(70, h); g.fill();
        g.strokeStyle = 'rgba(30,32,38,.85)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h); g.stroke();
      }) }));
      const shutTex = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#585c66'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,22,26,.45)'; for (let q = 0; q < h; q += 8) g.fillRect(0, q, w, 2);
        g.fillStyle = 'rgba(70,40,30,.25)'; for (let q = 0; q < 12; q++) g.fillRect(rnd() * w, 0, 4, h * (0.3 + rnd() * 0.7)); g.fillStyle = '#222'; g.fillRect(w / 2 - 8, h - 22, 16, 11);
      });
      const shutMat = new THREE.MeshBasicMaterial({ map: shutTex, fog: false });
      const kindOf = (name) => /^CINE · SALA|GRAN FORMATO/.test(name) ? 'cinema' : /^ARCADE/.test(name) ? 'arcade' : /^COMIDAS/.test(name) ? 'food' : /^HIPER/.test(name) ? 'market' : /^TECNO/.test(name) ? 'tech' : /DORMITORIO|FAMILIAS|NIÑOS/.test(name) ? 'cots' : /ENFERMER|URGENC|PEDIATR|AISLAM/.test(name) ? 'beds' : /LABORAT/.test(name) ? 'lab' : /FARMAC/.test(name) ? 'pharm' : /RADIO|COMUNIC|MANDO/.test(name) ? 'desk' : /GENERAD/.test(name) ? 'gens' : /DUCHAS|BAÑOS/.test(name) ? 'stalls' : /DEPÓSITO|RACIONES|OBJETOS|AGUA|SOLO PERSONAL|REGISTRO|COMEDOR/.test(name) ? 'shelves' : 'shop';
      const npcSpec = (o) => { DATA.npcSpecs.push(o); return o; };

      // ---- estructura común: pisos y techos de los cuartos, divisorias, fondo ----
      [-1, 1].forEach((s) => {
        const zc = MZ + s * (WZ + (RDB - WZ + RD) / 2 + 0.1), zd = RDB - WZ + RD + 0.2;
        for (let k = 0; k <= 3; k++) mg.add(Q(0x7d6a58), RW, 0.3, zd, MX + RC, FY[k] - 0.15, zc);   // piso de los cuartos de cada nivel (también el cielorraso del de abajo)
        mg.add(Q(0x6a5e52), RW, 0.3, zd, MX + RC, FY[3] + 4.75, zc);                                  // techo del piso 3
        const zb = MZ + s * (RDB + RD + 0.15);
        galeriaFondo(s, mg, Q, zb, MX, FY, TOP, XW, BX0);                                                  // fondo de los cuartos (v178: partido donde las galerías salen del atrio)
        for (let j = 0; j <= NB; j++) {                                                                   // divisorias entre locales
          const x = BX0 - 4 + 8 * j, zm = MZ + s * (RDB + RD / 2);
          mg.add(Q(0xc2b196), 0.3, TOP + 1.2, RD, MX + x, (TOP + 1.2) / 2, zm); solidY(MX + x - 0.2, MX + x + 0.2, zm - RD / 2, zm + RD / 2);
        }
        [[XW - 0.7, XW + 2], [32, 34.7]].forEach(([a, b]) => {                                                 // remates de la pared a los costados
          mg.add(plasterMat, b - a, TOP + 1.2, 0.6, MX + (a + b) / 2, (TOP + 1.2) / 2, MZ + s * (WZ + 0.3), PL);
          solidY(MX + a, MX + b, MZ + s * (WZ + 0.3) - 0.35, MZ + s * (WZ + 0.3) + 0.35);
        });
        floors.push({ minX: MX + XW - 0.7, maxX: MX + 34.7, minZ: Math.min(MZ + s * WZ, MZ + s * (RDB + RD)), maxZ: Math.max(MZ + s * WZ, MZ + s * (RDB + RD)), y: FY[1] }, { minX: MX + XW - 0.7, maxX: MX + 34.7, minZ: Math.min(MZ + s * WZ, MZ + s * (RDB + RD)), maxZ: Math.max(MZ + s * WZ, MZ + s * (RDB + RD)), y: FY[2] }, { minX: MX + XW - 0.7, maxX: MX + 34.7, minZ: Math.min(MZ + s * WZ, MZ + s * (RDB + RD)), maxZ: Math.max(MZ + s * WZ, MZ + s * (RDB + RD)), y: FY[3] });
      });

      for (let k = 0; k <= 3; k++) [-1, 1].forEach((s) => {
        for (let g = 0; g < NB; g++) {
          const wing = g < NWING, i = wing ? 100 + g : g - NWING;   // i = índice del local como en v149 (0 a 7); en el ala oeste i ≥ 100 (nunca coincide con los casos especiales)
          if (galeriaAbre(s, g)) { galeriaPortal(c, mg, s, g, PL, k); continue; }   // v178: este «local» es el vano de una galería · v184: en los 4 niveles (antes solo la planta baja)
          const th = wing ? mallTheme(k, s, g) : null, st0 = wing ? wingSlot(s < 0, k, g) : (s < 0 ? SLOT_S : SLOT_N)[k][i], st = (th && st0 === 'S') ? 'o' : st0, xi = BX0 + 8 * g, yb = FY[k], yt = k === 3 ? TOP + 1.2 : yb + 4.6, band = [yb - 0.3, k === 3 ? yb + 5.0 : yb + 4.6];   // v153: el muro del piso 3 ya no frena a quien camina por la cubierta del nivel 4 (YD = 18,93)
          const name = th ? th.name : s < 0 ? (wing ? WSERV[k][g % 8] : SERV[k][i]) : OLD[(i + k * 3) % OLD.length], serv = s < 0 && !th, col = th ? th.col : OLDC[(i + k) % OLDC.length];
          const dirA = s < 0 ? 1 : -1, A2X = (a) => xi + a * dirA, zW = MZ + s * (WZ + 0.3);
          const wall = (a0, a1, y0, y1) => { if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return; const x0 = A2X(a0), x1 = A2X(a1); mg.add(plasterMat, Math.abs(x1 - x0), y1 - y0, 0.6, MX + (x0 + x1) / 2, (y0 + y1) / 2, zW, PL); };
          const wsolid = (a0, a1) => { const x0 = A2X(a0), x1 = A2X(a1); solidY(MX + Math.min(x0, x1), MX + Math.max(x0, x1), zW - 0.35, zW + 0.35, band[0], band[1]); };
          const zf = MZ + s * (WZ - 0.1), zl = s * (WZ - 0.1), zWl = s * (WZ + 0.3), ry = s < 0 ? 0 : Math.PI;
          // cartel arriba de cada local (todos)
          B(5.8, 1.15, 0.2, 0x34363e, xi, yb + 3.85, zl);
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), basic(0xdedede, { map: signTex(name, serv, col) })); sg.rotation.y = ry; put(sg, xi, yb + 3.85, zf - MZ + (s < 0 ? 0.13 : -0.13));
          if (st === 'S') {                                                                     // cortina metálica bajada: no se entra
            DATA.stats.shut++; wall(-4, 4, yb, yt); wsolid(-4, 4);
            const sh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.0), shutMat); sh.rotation.y = ry; put(sh, xi, yb + 1.6, zf - MZ + (s < 0 ? 0.12 : -0.12));
            continue;
          }
          const kind = kindOf(name); if (DATA.themed[kind] !== undefined) DATA.themed[kind]++;
          const look = kind === 'shop' ? mallLookOf(name) : null;   // v199: cuarto propio para los locales que eran «genéricos» (31_mall_locales_propios.js)
          DATA.rooms.push({ name, kind, st, s, k, g, i, wing, xi, yb, dirA, RDB });   // v170: la trama de las misiones elige locales por nombre/tipo y calcula posiciones adentro
          const P = (w, h, d, color, a, y, v, solid) => {   // a = lado (la puerta está en a = +2,15) · v = fondo desde la pared · y = altura del piso del nivel
            const x = A2X(a), z = s * (RDB + v);
            mg.add(Q(color), w, h, d, MX + x, yb + y, MZ + z);
            if (solid) solidY(MX + x - w / 2, MX + x + w / 2, MZ + z - d / 2, MZ + z + d / 2, band[0], yb + y + h / 2);
          };
          const spot = (a, v) => ({ x: MX + A2X(a), z: MZ + s * (RDB + v), y: yb });
          if (st === 'c') {                                                                     // mostrador de servicio: se ve el cuarto, no se entra
            DATA.stats.counter++;
            wall(-4, -2.9, yb, yt); wall(2.9, 4, yb, yt); wall(-2.9, 2.9, yb, yb + 1.0); wall(-2.9, 2.9, yb + 3.3, yt); wsolid(-4, 4);
            B(5.4, 0.9, 0.9, 0x8a6a3a, xi, yb + 0.45, zl - s * 0.8); solidY(MX + xi - 2.7, MX + xi + 2.7, zf - s * 0.8 - 0.45, zf - s * 0.8 + 0.45, band[0], yb + 0.9);
            B(5.4, 0.08, 1.0, 0xcdbd9a, xi, yb + 0.94, zl - s * 0.8);
            P(5.2, 0.9, 0.7, 0x6e5a40, 0, 0.45, 4.6, true); P(0.9, 1.5, 0.5, 0x9a7a52, -2.6, 0.75, 1.0); P(0.9, 1.5, 0.5, 0x9a7a52, 2.6, 0.75, 1.0);
            P(1.6, 0.14, 0.9, 0xd9d2c0, -1.4, 0.8, 1.0); P(1.0, 0.5, 0.6, 0x2f6fd6, 1.4, 1.0, 0.9);
            const role = i === 0 ? 'registro' : i === 1 ? 'water' : 'cook';
            const sp = spot(i === 0 ? 0 : (i % 2 ? -1 : 1), 1.8);
            npcSpec(Object.assign({ name: role === 'registro' ? 'Voluntaria del registro' : role === 'water' ? 'Voluntario del agua' : 'Cocinero ' + i, label: role === 'registro' ? 'VOLUNTARIA' : 'VOLUNTARIO', role, yaw: s < 0 ? 0 : Math.PI, shirt: 0xe0702a, pants: 0x2b3a67, skin: SK[i % 6], hair: i === 0 ? 'ponytail' : HR[(i + 1) % 5], hairColor: HC[i % 5], lines: LINES[role === 'registro' ? 'water' : role][0] }, sp));
            const l = new THREE.PointLight(0xffe0b0, 0.7, 9, 2); l.position.set(MX + A2X(0), yb + 3.4, MZ + s * (RDB + 2.6)); scene.add(l); DATA.lights++;
            const gw = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.06), basic(0x34363e)); gw.rotation.y = ry; put(gw, xi, yb + 1.07, zf - MZ + (s < 0 ? 0.1 : -0.1));
            continue;
          }
          // ---- local con puerta (abierto, con llave o con guardia) ----
          DATA.stats[st === 'o' ? 'open' : st === 'G' ? 'guard' : 'locked']++;
          wall(-4, -2.9, yb, yt); wall(2.95, 4, yb, yt); wall(1.35, 2.95, yb + 2.7, yt); wall(-2.9, 1.35, yb, yb + 0.6); wall(-2.9, 1.35, yb + 3.3, yt);
          wsolid(-4, 1.35); wsolid(2.95, 4);
          const gl = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 2.7), glassMat(serv ? 'serv' : 'old')); gl.rotation.y = ry; put(gl, A2X(-0.775), yb + 1.95, zf - MZ + (s < 0 ? 0.05 : -0.05));   // vidriera transparente: se ve el cuarto
          [1.35, 2.95].forEach((a) => B(0.12, 2.75, 0.7, ALU, A2X(a), yb + 1.375, zWl)); B(1.7, 0.14, 0.7, ALU, A2X(2.15), yb + 2.74, zWl);
          // piso de color, cuarto y luz
          const rk = serv ? 0xa08a6e : 0x6e5a4e; mg.add(Q(rk), 8, 0.04, RD + 0.4, MX + xi, yb + 0.02, MZ + s * (WZ + (RD + 0.6) / 2 + 0.1));
          if (!wing || (th ? (g + k) % 2 === 0 : (g + k) % 4 === 0)) { const lc = new THREE.PointLight(serv ? 0xffe3b8 : 0xd8e6ff, serv ? 0.75 : 0.5, 9, 2); lc.position.set(MX + xi, yb + 3.4, MZ + s * (RDB + 2.4)); scene.add(lc); DATA.lights++; }   // v150: en el ala oeste solo 1 de cada 4 cuartos lleva luz propia
          // muebles según el tipo
          const GLo = (w, h, d, color, a, y, v) => mg.add(LIFE_GLOW[color] || (LIFE_GLOW[color] = new THREE.MeshBasicMaterial({ color })), w, h, d, MX + A2X(a), yb + y, MZ + s * (RDB + v));
          const put3 = (m, a, y, v) => { m.position.set(MX + A2X(a), yb + y, MZ + s * (RDB + v)); scene.add(m); return m; };
          const SPH = (r, color, a, y, v) => put3(Toon.make(new THREE.SphereGeometry(r, 8, 6), color, 0), a, y, v);
          const CYL = (rt, rb, hh, color, a, y, v) => put3(Toon.make(new THREE.CylinderGeometry(rt, rb, hh, 10), color, 0), a, y, v);
          const SOL = (w, d, a, v, hh) => { const x = A2X(a), z = s * (RDB + v); solidY(MX + x - w / 2, MX + x + w / 2, MZ + z - d / 2, MZ + z + d / 2, band[0], yb + hh); };
          if (kind === 'cots') { for (let q = 0; q < 4; q++) { P(0.9, 0.25, 2.0, 0x4a4e57, -3.2 + q * 1.2, 0.2, 3.7, true); P(0.84, 0.14, 1.5, [0x8b4fc7, 0x2f6fd6, 0xc86a3a, 0x4a8a4a][(q + i + k) % 4], -3.2 + q * 1.2, 0.4, 3.9); P(0.6, 0.12, 0.35, 0xe8e4da, -3.2 + q * 1.2, 0.45, 2.85); } P(0.9, 0.9, 0.9, 0x8a6a3a, 3.4, 0.45, 4.7, true); P(0.7, 0.6, 0.7, 0x6a8a52, 3.4, 1.2, 4.7); }
          else if (kind === 'beds') { for (let q = 0; q < 3; q++) { P(0.95, 0.3, 2.1, 0x9aa3ad, -3.0 + q * 1.3, 0.3, 3.8, true); P(0.88, 0.14, 1.9, 0xf2f4f6, -3.0 + q * 1.3, 0.52, 3.8); P(0.55, 0.12, 0.35, 0xdfe6ee, -3.0 + q * 1.3, 0.6, 4.65); } P(1.0, 1.9, 0.5, 0xd9dde2, 3.4, 0.95, 4.9, true); P(0.9, 0.9, 0.06, 0xc83030, -0.4, 2.4, 5.28); P(0.7, 0.2, 0.07, 0xffffff, -0.4, 2.4, 5.24); P(0.2, 0.7, 0.07, 0xffffff, -0.4, 2.4, 5.24); }
          else if (kind === 'lab' || kind === 'pharm') { P(3.8, 0.9, 0.9, 0xdfe3e8, -1.2, 0.45, 3.2, true); for (let q = 0; q < 6; q++) P(0.18, 0.4, 0.18, [0x3a8fd6, 0xd64a3a, 0x3fb06a, 0xe0b020][q % 4], -2.6 + q * 0.5, 1.15, 3.2); P(3.8, 2.2, 0.45, 0xb8bcc4, -1.0, 1.1, 5.1, true); for (let q = 0; q < 8; q++) P(0.4, 0.3, 0.3, [0xf2f4f6, 0xe0a030, 0x3a8fd6, 0xc83030][q % 4], -2.6 + q * 0.5, 1.2 + (q % 3) * 0.55, 4.9); }
          else if (kind === 'desk') { P(3.4, 0.8, 1.0, 0x5a5f68, -1.2, 0.4, 3.0, true); for (let q = 0; q < 2; q++) { P(0.8, 0.5, 0.08, 0x1a1c20, -2.0 + q * 1.5, 1.15, 3.3); P(0.7, 0.4, 0.03, 0x2fd070, -2.0 + q * 1.5, 1.15, 3.26); } P(0.5, 0.3, 0.4, 0x3a3f48, -0.4, 0.95, 2.8); P(0.08, 2.6, 0.08, 0x888c94, 1.0, 1.3, 4.9); P(1.0, 0.08, 0.08, 0x888c94, 1.0, 2.4, 4.9); P(2.0, 1.2, 0.5, 0x3a3f48, -2.6, 0.6, 5.0, true); }
          else if (kind === 'gens') { P(1.7, 1.3, 1.1, 0xd9a21c, -2.4, 0.65, 3.6, true); P(1.7, 0.2, 1.1, 0x333333, -2.4, 1.4, 3.6); P(1.7, 1.3, 1.1, 0xd9a21c, -0.4, 0.65, 3.6, true); for (let q = 0; q < 3; q++) P(0.5, 0.8, 0.5, 0x4a5a3a, 1.6 - q * 0.0, 0.4 + q * 0.0, 4.9 - q * 0.55, true); P(0.15, 2.2, 0.15, 0x666a72, -1.4, 1.1, 4.8); }
          else if (kind === 'stalls') { for (let q = 0; q < 3; q++) { P(0.12, 2.1, 1.6, 0xc9d4d6, -3.6 + q * 1.3, 1.05, 4.2, true); } P(3.4, 0.9, 0.12, 0xc9d4d6, -2.0, 0.45, 5.3, true); }
          else if (kind === 'cinema') { P(5.6, 2.6, 0.1, 0xdfe8f4, -0.2, 1.7, 5.25); P(5.9, 0.14, 0.3, 0x2a1418, -0.2, 3.05, 5.2); for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { if (q === 3) continue; P(0.62, 0.5, 0.6, 0x9a1f2f, -3.0 + q * 0.95, 0.3 + r * 0.14, 1.2 + r * 1.2, true); P(0.62, 0.55, 0.12, 0x7a1626, -3.0 + q * 0.95, 0.75 + r * 0.14, 1.45 + r * 1.2); } }
          else if (kind === 'arcade') { for (let q = 0; q < 5; q++) { const cc = [0x2f6fd6, 0xc2342d, 0x7a3aa8, 0x1f8f4e, 0xe08a1e][q]; P(0.85, 1.7, 0.8, 0x23262c, -3.2 + q * 1.4, 0.85, 4.9, true); P(0.65, 0.5, 0.06, cc, -3.2 + q * 1.4, 1.25, 4.5); P(0.85, 0.12, 0.8, cc, -3.2 + q * 1.4, 1.75, 4.9); } for (let q = 0; q < 3; q++) P(0.8, 1.6, 0.85, 0x23262c, -3.4 + q * 1.5, 0.8, 2.2, true); P(1.2, 0.4, 1.0, 0xe0553a, 2.8, 0.2, 3.2, true); }
          else if (kind === 'food') { P(3.6, 1.0, 0.8, 0x8a6a3a, -1.4, 0.5, 2.6, true); P(3.6, 0.08, 0.95, 0xcdbd9a, -1.4, 1.02, 2.6); P(3.2, 0.9, 0.06, 0x1a1c20, -1.4, 2.5, 5.2); for (let q = 0; q < 5; q++) P(2.8, 0.1, 0.07, [0xe0553a, 0xf2c230, 0x7dff6a, 0x34e0ff, 0xf4f0e6][q], -1.4, 2.2 + q * 0.17, 5.15); P(1.4, 1.1, 0.8, 0xb8bcc4, -1.4, 0.55, 4.6, true); P(1.1, 0.9, 0.9, 0x8a6a3a, 2.7, 0.45, 2.6, true); }
          else if (kind === 'market') { for (let q = 0; q < 4; q++) { P(3.6, 1.7, 0.5, 0x9aa3ad, -1.6, 0.85, 1.2 + q * 1.15, true); for (let r = 0; r < 5; r++) P(0.5, 0.4, 0.38, [0xd64a3a, 0x6a8a52, 0xe0b020, 0x3a6ea8, 0xf4f0e6][(r + q + i) % 5], -3.0 + r * 0.7, 0.55 + (q % 3) * 0.45, 1.2 + q * 1.15); } P(0.8, 0.3, 0.5, 0x9aa3ad, 3.2, 0.5, 2.2, true); }
          else if (kind === 'tech') { P(3.8, 0.9, 0.9, 0xdfe3e8, -1.6, 0.45, 3.0, true); for (let q = 0; q < 4; q++) { P(1.1, 0.7, 0.08, 0x101216, -3.0 + q * 1.15, 1.9, 5.2); P(0.95, 0.55, 0.03, [0x3a8fd6, 0x34e0ff, 0xff4fd8, 0x7dff6a][q], -3.0 + q * 1.15, 1.9, 5.15); } P(3.8, 0.1, 0.5, 0xb8bcc4, -1.6, 1.2, 5.0); }
          else if (kind === 'shelves') { for (let q = 0; q < 3; q++) { P(3.6, 2.0, 0.45, 0x8a7a68, -1.6, 1.0, 1.4 + q * 1.4, true); for (let r = 0; r < 5; r++) P(0.5, 0.4, 0.35, [0xb08a5a, 0x6a8a52, 0x3a6ea8, 0xd9d2c0][(r + q) % 4], -3.0 + r * 0.7, 0.7 + (r % 3) * 0.55, 1.4 + q * 1.4); } }
          else if (look) mallLookRoom(look, { P, GL: GLo, SPH, CYL, SOL, pk: (arr, n) => arr[Math.abs(n) % arr.length], i, k });
          else { P(3.8, 1.9, 0.5, serv ? 0x9a7a52 : (col === '#c2342d' ? 0xa83a35 : 0x4a6a8a), -1.6, 0.95, 5.0, true); P(2.2, 0.95, 0.9, 0x6e5a40, -2.2, 0.48, 2.6, true); for (let q = 0; q < 4; q++) P(0.4, 0.5, 0.4, [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][(q + i) % 4], -3.2 + q * 0.7, 1.1, 5.0); P(0.5, 1.6, 0.4, 0xd9cdb8, -0.2, 0.8, 4.4); P(0.35, 0.35, 0.35, 0xd9a07a, -0.2, 1.75, 4.4); }
          // ---- v169 · VIDA: objetos personales en cada cuarto abierto (ropa tendida, mochilas, faroles, plantas, cajas, carteles…). Todo estático: se funde en el StaticBatch, no suma llamadas de dibujo ----
          {
            const hh = i * 7 + k * 13 + g * 5 + (s < 0 ? 3 : 0), rr = (n) => Math.abs(Math.sin((hh + 1) * 12.9898 + n * 78.233) * 43758.5453) % 1;
            const pk = (arr, n) => arr[Math.floor(rr(n) * arr.length) % arr.length];
            const GM = (c) => LIFE_GLOW[c] || (LIFE_GLOW[c] = new THREE.MeshBasicMaterial({ color: c }));
            const GL = (w, h, d, color, a, y, v) => mg.add(GM(color), w, h, d, MX + A2X(a), yb + y, MZ + s * (RDB + v));   // luz «encendida» (no recibe sombra: se ve prendida)
            const COL = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0x8b4fc7, 0xe8e4da, 0xc8a05a];
            const screens = kind === 'cinema' || kind === 'arcade' || kind === 'tech';
            // foco colgado con su cable (en todos)
            const ba = -2.4 + rr(1) * 3.4, bv = 2.2 + rr(2) * 2.4;
            P(0.02, 0.8, 0.02, 0x1a1a1a, ba, 4.2, bv); GL(0.17, 0.22, 0.17, serv ? 0xffe2a8 : 0xdfeaff, ba, 3.72, bv);
            // alfombra
            if (kind === 'cots' || (kind === 'shop' && !look) || kind === 'desk' || kind === 'beds') P(2.4 + rr(3), 0.03, 1.5, pk([0x7a3a3a, 0x3a5a7a, 0x5a6a3a, 0x8a6a3a], 4), -1 + rr(5) * 0.4, 0.05, 1.4, false);   // v200: antes los argumentos estaban cambiados (lado 0,06 · altura 0,8…1,8) y la alfombra flotaba a la altura del pecho
            // carteles de pared (fondo del cuarto), nunca donde hay pantallas
            if (!screens && !look) { const pa = -2.8 + rr(6) * 3.2; P(0.9 + rr(7) * 0.5, 1.1 + rr(8) * 0.4, 0.03, pk(COL, 9), pa, 2.55, 5.27); P(0.7, 0.9, 0.035, 0xf2efe6, pa, 2.55, 5.25); P(0.5, 0.18, 0.04, pk(COL, 10), pa, 2.8, 5.23); }
            if (kind === 'cots') {
              // tendedero con ropa, mochilas, bidón de agua, faroles y juguetes
              P(7.0, 0.03, 0.03, 0xd8d0c0, -0.1, 3.35, 1.7);
              for (let q = 0; q < 6; q++) P(0.32 + rr(11 + q) * 0.2, 0.5 + rr(21 + q) * 0.25, 0.04, pk(COL, 30 + q), -3.2 + q * 1.15, 3.05, 1.7);
              P(0.42, 0.55, 0.28, pk(COL, 40), 1.3, 0.3, 4.8); P(0.42, 0.55, 0.28, pk(COL, 41), 1.9, 0.3, 5.0); P(0.3, 0.45, 0.3, 0x3a8fd6, 3.5, 0.26, 4.9); P(0.12, 0.08, 0.12, 0xe8e4da, 3.5, 0.52, 4.9);
              P(0.9, 0.22, 0.6, pk(COL, 42), 3.0, 0.15, 3.4); P(0.8, 0.1, 0.5, pk(COL, 43), 3.0, 0.3, 3.4);
              GL(0.16, 0.24, 0.16, 0xffc766, 0.4, 0.36, 1.3); P(0.2, 0.12, 0.2, 0x3a3f48, 0.4, 0.06, 1.3);
              for (let q = 0; q < 3; q++) P(0.18, 0.18, 0.18, pk(COL, 50 + q), -0.4 + q * 0.28, 0.1, 1.3 + rr(55 + q) * 0.5);
            } else if (kind === 'beds') {
              // suero en soportes, monitor verde y carrito con insumos
              for (let q = 0; q < 3; q++) { P(0.03, 1.8, 0.03, 0xcfd4da, -2.45 + q * 1.3, 0.9, 3.0); P(0.14, 0.24, 0.06, 0xbfe6ff, -2.45 + q * 1.3, 1.75, 3.0); P(0.3, 0.03, 0.3, 0x8a9096, -2.45 + q * 1.3, 0.03, 3.0); }
              GL(0.34, 0.22, 0.05, 0x35f08a, -3.55, 1.6, 4.3); P(0.42, 0.3, 0.1, 0x14181c, -3.55, 1.6, 4.4);
              P(0.8, 0.8, 0.5, 0xdfe3e8, 2.9, 0.4, 4.7); for (let q = 0; q < 4; q++) P(0.16, 0.14, 0.16, pk([0x3a8fd6, 0xd64a3a, 0x3fb06a, 0xe0b020], 60 + q), 2.6 + q * 0.2, 0.87, 4.7);
            } else if (look) { /* v199: el cuarto propio ya trae su vida */ } else if (kind === 'shop' || kind === 'shelves' || kind === 'stalls' || kind === 'market') {
              // mercadería, cajas, maceta y pizarra de trueque
              P(0.7, 0.5, 0.6, 0xa07a4a, 3.2, 0.25, 4.9); P(0.6, 0.45, 0.55, 0xb08a5a, 3.2 + rr(70) * 0.2, 0.72, 4.9); P(0.5, 0.4, 0.5, 0x9a7444, 2.6, 0.2, 5.0);
              P(0.36, 0.3, 0.36, 0x7a4a30, -3.7, 0.15, 0.7); P(0.3, 0.4, 0.3, 0x2e7a3a, -3.7, 0.5, 0.7); P(0.2, 0.3, 0.2, 0x3a9a4a, -3.65, 0.8, 0.72);
              P(1.0, 0.7, 0.05, 0x2a3a2a, 3.55, 1.4, 0.35); P(0.8, 0.04, 0.06, 0xf2efe6, 3.55, 1.55, 0.33); P(0.5, 0.04, 0.06, 0xf2efe6, 3.55, 1.38, 0.33); P(0.1, 0.5, 0.1, 0x6a4a30, 3.1, 0.25, 0.4); P(0.1, 0.5, 0.1, 0x6a4a30, 3.98, 0.25, 0.4);
            } else if (!screens) {
              // genérico: planta, caja, farol y bandera
              P(0.36, 0.3, 0.36, 0x7a4a30, -3.7, 0.15, 0.7); P(0.3, 0.4, 0.3, 0x2e7a3a, -3.7, 0.5, 0.7); P(0.2, 0.3, 0.2, 0x3a9a4a, -3.65, 0.8, 0.72);
              P(0.55, 0.4, 0.5, 0xa07a4a, 3.3, 0.2, 4.9); GL(0.14, 0.2, 0.14, 0xffc766, 3.3, 0.5, 4.9);
            } else {
              // salas con pantallas: lucecitas de ambiente en el piso y un par de bidones
              GL(5.2, 0.03, 0.05, kind === 'arcade' ? 0xff4fd8 : 0x34e0ff, -0.2, 0.06, 1.0); P(0.4, 0.55, 0.4, 0x2a2e36, 3.5, 0.28, 1.0);
            }
          }
          // puerta con llave
          if (st === 'LA' || st === 'LB' || st === 'LC') {
            const kid = st.charAt(1), xd = A2X(2.15), hs = 1, px = MX + xd + hs * 0.75;
            const gp = new THREE.Group(); gp.userData.dyn = true; gp.position.set(px, yb, zW); scene.add(gp);
            const lf = Toon.box(1.5, 2.6, 0.09, KEYS_INFO[kid].color, 0.012); lf.position.set(-hs * 0.75, 1.3, 0); gp.add(lf);
            const hd = Toon.box(0.06, 0.06, 0.2, 0xc4c8d0, 0); hd.position.set(-hs * 1.35, 1.05, 0); gp.add(hd);
            const col2 = solidY(MX + xd - 0.8, MX + xd + 0.8, zW - 0.35, zW + 0.35, band[0], yb + 2.8);
            const d = { g: gp, x: MX + xd, z: zW, y: yb, open: false, k: 0, sgn: s, col: col2, name: 'la puerta de ' + name, locked: true, keyId: kid, lockMsg: 'Cerrada con llave. Dice «' + name + '»… tiene que estar la llave por algún lado.' };
            doors.push(d); mallDoors.push(d); DATA.doors.push(d);
          }
          // gente
          const dd = (i + k * 2) % 3;
          if (wing && (g + k) % 2 !== 0) { /* v169: ala oeste, 1 de cada 2 locales con gente (antes 1 de cada 3) */ }
          else if (kind === 'cots') { const sp1 = spot(-2.2, 1.6); npcSpec(Object.assign({ name: 'Refugiado ' + k + i, label: 'REFUGIADO', role: 'cots', yaw: s < 0 ? 0 : Math.PI, shirt: SHC[(i + k) % 8], pants: 0x3a3a48, skin: SK[(i + k) % 6], hair: HR[(i + k) % 5], hairColor: HC[(i + 2 * k) % 5], lines: LINES.cots[(i + k) % 3] }, sp1)); if (dd === 0) { const sp2 = spot(0.0, 1.7); npcSpec(Object.assign({ name: 'Refugiada ' + k + i, label: 'REFUGIADA', role: 'cots', yaw: s < 0 ? 0.6 : Math.PI + 0.6, shirt: SHC[(i + k + 3) % 8], pants: 0x444b57, skin: SK[(i + 2) % 6], hair: 'long', hairColor: HC[(i + 1) % 5], lines: LINES.cots[(i + k + 1) % 3] }, sp2)); } }
          else if (kind === 'beds' && st !== 'G' && !(k === 2 && i === 0)) { const dr = i === 1 || i === 3; npcSpec(Object.assign({ name: (dr ? 'Médico ' : 'Enfermera ') + k + i, label: dr ? 'MÉDICO' : 'ENFERMERA', role: 'nurse', yaw: s < 0 ? 0 : Math.PI, shirt: 0xf4f6f8, pants: 0x3a5a7a, skin: SK[(i + 3) % 6], hair: dr ? 'short' : 'bun', hairColor: HC[i % 5], glasses: dr, lines: LINES.nurse[i % 2] }, spot(-0.6, 1.8))); }
          else if (kind === 'desk' && i === 0) npcSpec(Object.assign({ name: 'Operador de radio', label: 'OPERADOR', role: 'radio', yaw: s < 0 ? 0 : Math.PI, shirt: 0x5a6a4a, pants: 0x2d3526, skin: SK[2], hair: 'short', hairColor: 0x2a1c12, lines: LINES.radio[0] }, spot(-1.2, 1.9)));
          else if (kind === 'shop' && dd === 0) npcSpec(Object.assign({ name: 'Vecino ' + k + i, label: 'VECINO', role: 'shop', yaw: s < 0 ? 0 : Math.PI, shirt: SHC[(i + 2 * k) % 8], pants: 0x3a3a48, skin: SK[(i + k + 1) % 6], hair: HR[(i + 1) % 5], hairColor: HC[(i + k) % 5], lines: LINES.shop[(i + k) % 3] }, spot(-1.8, 1.8)));
          if (st === 'G') {                                                                      // guardia parado en la puerta: nadie pasa
            const med = kind === 'beds';
            npcSpec(Object.assign({ name: med ? 'Guardia de aislamiento' : 'Guardia del mando', label: med ? 'MÉDICO' : 'SOLDADO', role: 'guard', yaw: s < 0 ? 0 : Math.PI, shirt: med ? 0xf4f6f8 : 0x4d5b43, pants: med ? 0x3a5a7a : 0x2d3526, skin: SK[1], hair: med ? 'short' : 'helmet', hairColor: 0x1a1410, glasses: med, gear: med ? undefined : 'baton', capColor: 0x3b4836, lines: med ? LINES.isol[0] : LINES.guard[0] }, spot(2.15, 0.65)));
          }
        }
      });

      // ---- llaves: A en OBJETOS PERDIDOS (planta baja), B en el quiosco de INFORMACIÓN, C dentro del DEPÓSITO del piso 3 ----
      const keyAt = (id, x, y, z) => {
        const g = new THREE.Group(); g.userData.dyn = true; g.position.set(x, y, z); scene.add(g);
        const ring = Toon.make(new THREE.TorusGeometry(0.1, 0.03, 6, 12), KEYS_INFO[id].color, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
        const shaft = Toon.box(0.04, 0.04, 0.26, KEYS_INFO[id].color, 0); shaft.position.z = 0.17; g.add(shaft);
        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.09), basic(0xffffff)); tag.position.set(0.0, 0.0, -0.17); g.add(tag);
        const hl = new THREE.PointLight(KEYS_INFO[id].color, 0.35, 3.2, 2); hl.position.set(0, 0.3, 0); g.add(hl);
        animated.push((dt, t) => { if (g.visible) { g.rotation.y = t * 1.4; g.position.y = y + Math.sin(t * 2.2 + x) * 0.03; } });
        DATA.keys.push({ id, name: KEYS_INFO[id].name, g, x, y, z }); return g;
      };
      keyAt('A', MX + 9.0, FY[0] + 1.06, MZ - (RDB + 1.4));                  // OBJETOS PERDIDOS (piso 0, 6.º local del sur): sobre el estante del fondo
      keyAt('B', MX - 12.7, 1.22, MZ + 5.75);                                // mostrador del quiosco INFORMACIÓN
      keyAt('C', MX + 1.0, FY[3] + 0.95, MZ - (RDB + 4.1));                  // DEPÓSITO (piso 3): sobre las cajas del fondo
      mg.flush();
      return DATA;
    }

    // ---- pisos caminables, escaleras, barandas y colisiones del atrio ----
    function mallPhysics(c) {
      const { B, put, MX, MZ, FY, LEN, VZ, WZ, XW } = c;
      const glass = new THREE.MeshBasicMaterial({ color: 0xbfe6f2, transparent: true, opacity: 0.22, depthWrite: false });
      // galerías de los pisos 1 a 3 y descansos de las escaleras
      for (let k = 1; k <= 3; k++) [-1, 1].forEach((s) => floors.push({ minX: MX + XW, maxX: MX + LEN, minZ: MZ + (s < 0 ? -WZ : VZ), maxZ: MZ + (s < 0 ? -VZ : WZ), y: FY[k] }));
      MALL.cores.forEach((eo) => floors.push({ minX: MX + eo - 34, maxX: MX + eo - 24, minZ: MZ - VZ, maxZ: MZ + VZ, y: FY[1] }, { minX: MX + eo - 8, maxX: MX + eo, minZ: MZ - VZ, maxZ: MZ + VZ, y: FY[2] }, { minX: MX + eo - 34, maxX: MX + eo - 24, minZ: MZ - VZ, maxZ: MZ + VZ, y: FY[3] }));
      // rampas de las escaleras eléctricas (zigzag): 0: x −8→−24 (piso 0→1) · 1: −24→−8 (1→2) · 2: −8→−24 (2→3)
      for (const eo of MALL.cores) for (let k = 0; k < 3; k++) {
        const x0 = eo + (k % 2 === 0 ? -8 : -24), x1 = eo + (k % 2 === 0 ? -24 : -8), y0 = FY[k], y1 = FY[k + 1];
        const zc = mallEscZ(k);
        floors.push({ minX: MX + eo - 24, maxX: MX + eo - 8, minZ: MZ + zc - 2.3, maxZ: MZ + zc + 2.3, ramp: { axis: 'x', a: MX + x0, b: MX + x1, ya: y0, yb: y1 }, esc: true });
        for (let j = 0; j < 8; j++) {                                                                      // costados de la escalera (vidrio): solo frenan a quien va por esa rampa
          const xa = eo - 24 + j * 2, xc = xa + 1, t = (xc - x0) / (x1 - x0), h = y0 + (y1 - y0) * t;
          [-1, 1].forEach((q) => solidY(MX + xa, MX + xa + 2, MZ + zc + q * 2.28 - 0.12, MZ + zc + q * 2.28 + 0.12, h - 0.3, h + 1.2));
          solidY(MX + xa, MX + xa + 2, MZ + zc - 0.14, MZ + zc + 0.14, h - 0.3, h + 0.9);                          // v163: divisoria entre la que sube y la que baja
        }
      }
      MALL.cores.forEach((eo) => solidY(MX + eo - 24, MX + eo - 11.5, MZ + mallEscZ(0) - 2.3, MZ + mallEscZ(0) + 2.3, -0.3, 1.0));   // debajo de la primera escalera no se pasa a pie (la rampa queda arriba de la cabeza)
      // barandas de los bordes de los descansos que dan al vacío
      const rail = (x0, x1, z0, z1, k, h) => {
        const gm = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.08, Math.abs(x1 - x0)), 1.0, Math.max(0.08, Math.abs(z1 - z0))), glass); put(gm, (x0 + x1) / 2, FY[k] + 0.5, (z0 + z1) / 2);
        B(Math.max(0.12, Math.abs(x1 - x0)), 0.07, Math.max(0.12, Math.abs(z1 - z0)), 0x3a3a40, (x0 + x1) / 2, FY[k] + 1.02, (z0 + z1) / 2);
        solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, FY[k], FY[k] + 1.1);
      };
      MALL.cores.forEach((eo) => {
        // v164: el borde que da al vacío lleva un hueco por cada escalera que llega o sale de ese descanso (piso 1: sale la 0→1 y arranca la 1→2 · piso 2: llega la 1→2 y arranca la 2→3 · piso 3: llega la 2→3)
        const railGaps = (x, k, zs) => { let cur = -VZ; zs.slice().sort((a, b) => a - b).forEach((z) => { if (z - 2.4 > cur) rail(x, x, cur, z - 2.4, k); cur = z + 2.4; }); if (cur < VZ) rail(x, x, cur, VZ, k); };
        railGaps(eo - 24, 1, [mallEscZ(0), mallEscZ(1)]); railGaps(eo - 24, 3, [mallEscZ(2)]); [1, 3].forEach((k) => rail(eo - 34, eo - 34, -VZ, VZ, k));   // v150: el borde oeste del descanso ya no es la pared del fondo
        railGaps(eo - 8, 2, [mallEscZ(1), mallEscZ(2)]); rail(eo, eo, -VZ, VZ, 2);
      });
      // barandas largas de las galerías (a los lados del atrio), salteando los descansos
      const segs = mallSegs;
      for (let k = 1; k <= 3; k++) [-1, 1].forEach((s) => segs(k).forEach(([a, b]) => solidY(MX + a, MX + b, MZ + s * VZ - 0.15, MZ + s * VZ + 0.15, FY[k], FY[k] + 1.1)));
      // jardineras moradas de las galerías
      for (let k = 1; k <= 3; k++) [-1, 1].forEach((s) => { for (let g = 0; g < MALL.NB; g++) { const x = MALL.BX0 + g * 8; if (mallOnLanding(k, x)) continue; solidY(MX + x - 3.1, MX + x + 3.1, MZ + s * (VZ + 0.7) - 0.45, MZ + s * (VZ + 0.7) + 0.45, FY[k], FY[k] + 1.4); } });
      // pilares de ladrillo (todos los pisos)
      for (let i = 0; i <= 25; i++) [-1, 1].forEach((s) => solidY(MX + XW + 2 + i * 8 - 0.65, MX + XW + 2 + i * 8 + 0.65, MZ + s * VZ - 0.65, MZ + s * VZ + 0.65, -1, MALL.TOP));
      // cabeceras: oeste (cartel REFUGIO) y este (vidrio de la entrada: los soldados no dejan salir de noche)
      { const G0 = MALL.GATE[0], G1 = MALL.GATE[1], PW = MALL.PORTAL.hw, PH = MALL.PORTAL.h; solidY(MX + XW - 1.0, MX + XW + 0.15, MZ - WZ - 0.7, MZ + G0); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ + G1, MZ - PW); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ + PW, MZ + WZ + 0.7); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ + G0, MZ + G1, -1, FY[3]); solidY(MX + XW - 1.0, MX + XW + 0.15, MZ - PW, MZ + PW, PH, MALL.TOP + 2); }   // v151: hueco de la puerta a la terraza (solo se pasa desde el piso 3)
      solidY(MX + LEN - 0.15, MX + LEN + 1.0, MZ - WZ - 0.7, MZ + WZ + 0.7);
      // planta baja: jardín con palmeras, quioscos, bidones, mesas del comedor, zona de juegos y valla
      solidY(MX - 1.2, MX + 5.2, MZ - 3.2, MZ + 3.2);
      [[12, -7.3], [-12, 6.4]].forEach(([x, z]) => solidY(MX + x - 1.5, MX + x + 1.5, MZ + z - 0.95, MZ + z + 0.95, -0.3, 2.7));
      solidY(MX + 13.5, MX + 16.5, MZ - 7.1, MZ - 6.1);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) solidY(MX - 27 + q * 7 - 2.6, MX - 27 + q * 7 + 2.6, MZ - 4.4 + r * 4.4 - 0.65, MZ - 4.4 + r * 4.4 + 0.65, -0.3, 1.0);
      [[0, 0], [2.4, -1], [-2.4, 1.2], [0.8, 1.8]].forEach(([dx, dz], i) => solidY(MX + 21 + dx - 0.55, MX + 21 + dx + 0.55, MZ + 4.4 + dz - 0.55, MZ + 4.4 + dz + 0.55, -0.3, 1.0 + (i % 2) * 0.4));
      solidY(MX + 16.5, MX + 22.8, MZ + 7.2, MZ + 7.4, -0.3, 1.0);
    }

    // ---- v150 · PLAZA CENTRAL (el centro del mall, x = MALL.PX): mosaico, fuente con palmeras, plazoleta de comidas, quioscos de sopa/pan/raciones, bancas y un cartel colgante ----
    function mallPlaza(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, VZ } = c, PX = MALL.PX;
      // piso: mosaico circular de anillos
      const mosaic = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#c9b08c'; g.fillRect(0, 0, w, h);
        [[120, '#8a6a4c'], [100, '#d9c4a0'], [76, '#a8805a'], [52, '#e6d3b0']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.fill(); });
        g.strokeStyle = 'rgba(60,40,28,.5)'; g.lineWidth = 3; for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a * Math.PI / 8) * 124, h / 2 + Math.sin(a * Math.PI / 8) * 124); g.stroke(); }
      });
      flat(new THREE.CircleGeometry(11, 40).rotateX(-Math.PI / 2), mosaic, 0xffffff, MX + PX, 0.035, MZ, { rep: [1, 1] });
      // fuente central
      cyl(5.2, 5.4, 0.8, 0xb9bec4, MX + PX, 0.4, MZ, 28, 0.03); cyl(4.7, 4.7, 0.06, 0x2f7fb0, MX + PX, 0.79, MZ, 28);
      cyl(0.55, 0.85, 2.6, 0xcfd3d8, MX + PX, 1.9, MZ, 12, 0.02); cyl(1.7, 1.0, 0.45, 0xcfd3d8, MX + PX, 3.35, MZ, 16, 0.02);
      solidY(MX + PX - 5.4, MX + PX + 5.4, MZ - 5.4, MZ + 5.4, -0.3, 4.0);
      // seis palmeras en jardineras alrededor de la fuente
      const palm = (x, z, h) => {
        cyl(1.5, 1.7, 0.6, 0x6b5a45, MX + x, 0.3, MZ + z, 12, 0.03); cyl(1.3, 1.3, 0.05, 0x2a1d14, MX + x, 0.62, MZ + z, 12);
        const tr = cyl(0.24, 0.38, h, 0x6b4a32, MX + x, h / 2 + 0.6, MZ + z, 7); tr.rotation.z = range(-0.08, 0.08);
        for (let q = 0; q < 9; q++) { const a = q / 9 * Math.PI * 2, fr = Toon.box(0.34, 0.06, range(3.2, 4.4), q % 2 ? 0x1d4a2a : 0x2a6a38, 0); fr.position.set(MX + x + Math.sin(a) * 1.7, h + 0.5 - (q % 3) * 0.2, MZ + z + Math.cos(a) * 1.7); fr.rotation.set(0.55, a, 0); scene.add(fr); }
        cyl(0.42, 0.42, 0.4, 0x4a331f, MX + x, h + 0.45, MZ + z, 6);
        solidY(MX + x - 1.6, MX + x + 1.6, MZ + z - 1.6, MZ + z + 1.6, -0.3, 2.5);
      };
      for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + Math.PI / 6; palm(PX + Math.cos(a) * 9.5, Math.sin(a) * 9.5, 8.5 + (q % 3) * 1.3); }
      // plazoleta de comidas: dos bloques de mesas con taburetes (oeste y este de la fuente)
      const table = (x, z) => {
        pm.add(PQ(0xcdbd9a), 1.9, 0.08, 1.9, MX + x, 0.78, MZ + z); pm.add(PQ(0x6a4a2a), 0.22, 0.76, 0.22, MX + x, 0.38, MZ + z);
        [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]].forEach(([dx, dz]) => { pm.add(PQ(0x9a7a52), 0.45, 0.1, 0.45, MX + x + dx, 0.5, MZ + z + dz); pm.add(PQ(0x6a4a2a), 0.12, 0.45, 0.12, MX + x + dx, 0.23, MZ + z + dz); });
        solidY(MX + x - 1.5, MX + x + 1.5, MZ + z - 1.5, MZ + z + 1.5, -0.3, 1.0);
      };
      [-86, -50].forEach((bx) => [-3.4, 3.4].forEach((cx) => [-8, -3, 3, 8].forEach((rz) => table(bx + cx, rz))));
      // quioscos de la plazoleta (a los lados de la fuente, mirando al centro)
      [[-74, -10, 'SOPA CALIENTE'], [-62, -10, 'PAN Y CAFÉ'], [-74, 10, 'RACIONES NIÑOS'], [-62, 10, 'PUNTO DE ENCUENTRO']].forEach(([x, z, t]) => {
        B(2.8, 1.1, 1.7, 0xe3c47a, x, 0.55, z); B(3.2, 0.15, 2.1, 0xcfd0c8, x, 2.6, z);
        [-1, 1].forEach((q) => { B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z + 0.9); B(0.12, 2.0, 0.12, 0x6a6a70, x + q * 1.4, 1.6, z - 0.9); });
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), basic(0xffffff, { map: signTex(t, true, '#222') })); put(ks, x, 2.9, z + (z < 0 ? 1.12 : -1.12)).rotation.y = z < 0 ? 0 : Math.PI;
        solidY(MX + x - 1.5, MX + x + 1.5, MZ + z - 0.95, MZ + z + 0.95, -0.3, 2.7);
      });
      // bancas y macetas a lo largo de los costados del ala oeste (con la espalda contra los pilares)
      const bench = (x, z) => {
        const f = z < 0 ? -1 : 1;
        pm.add(PQ(0x8a6a3a), 2.6, 0.12, 0.7, MX + x, 0.5, MZ + z); pm.add(PQ(0x6a4a2a), 2.6, 0.55, 0.1, MX + x, 0.85, MZ + z + f * 0.3);
        [-1, 1].forEach((q) => pm.add(PQ(0x3a3a40), 0.12, 0.5, 0.6, MX + x + q * 1.1, 0.25, MZ + z));
        solidY(MX + x - 1.4, MX + x + 1.4, MZ + z - 0.4, MZ + z + 0.4, -0.3, 1.0);
      };
      const pot = (x, z) => { pm.add(PQ(0x6b4a32), 0.8, 0.6, 0.8, MX + x, 0.3, MZ + z); pm.add(PQ(0x2f6a3a), 1.2, 1.2, 1.2, MX + x, 1.2, MZ + z); solidY(MX + x - 0.6, MX + x + 0.6, MZ + z - 0.6, MZ + z + 0.6, -0.3, 1.8); };
      [-166, -156, -146, -136, -126, -116, -106, -40].forEach((x, i) => { bench(x, i % 2 ? 10.4 : -10.4); bench(x - 3, i % 2 ? -10.4 : 10.4); pot(x + 4.5, i % 2 ? 10.6 : -10.6); });
      // cartel colgante de la plaza, de un arco (x = −72) a media altura
      { const hs = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), basic(0xffffff, { side: THREE.DoubleSide, fog: false, map: canvasTex(1024, 190, (g, w, h) => {
          g.fillStyle = '#0c2a1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffb0'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#e8fff0'; g.font = '900 92px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PLAZA CENTRAL', w / 2, h / 2 + 4); }) }));
        hs.rotation.y = Math.PI / 2; put(hs, -72.3, 16, 0); [-5, 5].forEach((q) => B(0.06, 11.0, 0.06, 0x2a2e33, -72.3, 22.6, q)); }
    }
    // ============================================================
    //  v151 · «Megacentro semiabierto latinoamericano» (documento de diseño):
    //   · suelo crema con senderos geométricos de adoquín gris oscuro · columnas negras con jardín vertical · lámparas colgantes geométricas
    //   · wayfinding: 3 alas por color (AZUL = entrada · NARANJA = centro/plaza central · VERDE = Plaza de las Flores), en pilares y carteles colgantes
    //   · PLAZA DE LAS FLORES (ala oeste, x ≈ −151): patio de ladrillo terracota, tarima circular de madera, 2 quioscos de postres/café con toldos rojo y blanco,
    //     sombrillas grandes, esculturas luminosas de colores y un pórtico alto de tres arcos
    // ============================================================
    function mallBogota(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, VZ, TOP, XW, L2, XC } = c, LEN = MALL.LEN;
      const WING = [{ x0: -34, x1: LEN, col: 0x2f6fd6, css: '#2f6fd6', t: 'ALA AZUL · ENTRADA' }, { x0: -106, x1: -34, col: 0xe08a1e, css: '#e08a1e', t: 'ALA NARANJA · CENTRO' }, { x0: XW, x1: -106, col: 0x1f9a54, css: '#1f9a54', t: 'ALA VERDE · PLAZA DE LAS FLORES' }];
      const wingAt = (x) => WING.find((w) => x >= w.x0 && x < w.x1) || WING[0];
      const PXF = -151;   // centro de la Plaza de las Flores (entre el 2.º núcleo de escaleras y el pórtico del fondo)

      // ---- senderos de adoquín con bisel (dos largos + rombos en el centro de cada ala), con filete de latón por dentro y filete del color del ala por fuera (v160; 00_escalones_y_baldosa.js) ----
      for (let i = 0; i < 90; i++) rnd();   // v160: el adoquín viejo gastaba 90 rnd(); se gastan igual para que el resto del mundo salga idéntico
      mallSenderos({ MX, MZ, L2, XC, WING, put });

      // ---- columnas: jardín vertical (arbusto + parches claros) y banda del color del ala ----
      for (let i = 0; i <= 25; i++) {
        const x = XW + 2 + i * 8, w = wingAt(x);
        [-1, 1].forEach((s) => {
          pm.add(PQ(0x2f7a3e), 1.25, 5.2, 1.25, MX + x, 2.9, MZ + s * VZ);
          for (let q = 0; q < 5; q++) pm.add(PQ(q % 2 ? 0x56a64a : 0x1f5a2e), 0.5, 0.5, 1.32, MX + x, 1.0 + q * 0.95 + ((i + q) % 3) * 0.12, MZ + s * VZ + ((q % 2) ? 0.04 : -0.04));
          pm.add(PQ(w.col), 1.1, 0.5, 1.1, MX + x, 5.75, MZ + s * VZ);            // banda de color del ala (orientación sin minimapa)
        });
      }
      // ---- carteles colgantes de cada ala + lámparas colgantes geométricas (octaedros cálidos) ----
      WING.forEach((w) => { const cx = w === WING[2] ? -126 : (w.x0 + w.x1) / 2 + (w === WING[0] ? 12 : 0);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.6), basic(0xffffff, { map: signTex(w.t, false, w.css), side: THREE.DoubleSide, fog: false })); sg.rotation.y = Math.PI / 2; put(sg, cx, 19.5, 0);
        [-4.5, 4.5].forEach((q) => B(0.05, 9, 0.05, 0x2a2e33, cx, 24.0, q)); });
      { const lg = new THREE.OctahedronGeometry(0.85), lm = basic(0xffe2a0, { fog: false });
        for (let x = XW + 12; x < LEN - 4; x += 16) [-5, 5].forEach((z) => { const l = new THREE.Mesh(lg, lm); l.scale.y = 1.5; put(l, x, 21.5, z); B(0.04, 7.5, 0.04, 0x2a2e33, x, 25.4, z); }); }

      // ---- PLAZA DE LAS FLORES ----
      const brickPave = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6a3a2a'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let q = -1; q < 4; q++) { const k = (rnd() * 40) | 0; g.fillStyle = 'rgb(' + (190 - k) + ',' + (92 - k * 0.6) + ',' + (58 - k * 0.4) + ')'; g.fillRect((r % 2 ? 16 : 0) + q * 32 + 1.5, r * 16 + 1.5, 29, 13); } });
      flat(new THREE.PlaneGeometry(28, 2 * VZ - 0.6).rotateX(-Math.PI / 2), brickPave, 0xffffff, MX + PXF + 1, 0.032, MZ, { rep: [28 / 2.4, (2 * VZ - 0.6) / 2.4] });
      // tarima circular de madera (con un anillo más claro)
      cyl(4.6, 4.8, 0.5, 0x6b4426, MX + PXF, 0.25, MZ, 40, 0.03);   // v168: borde de la tarima (madera oscura)
      { const plank = canvasTex(256, 256, (g, w, h) => { const n = 12, pw = w / n; for (let i = 0; i < n; i++) { const k = (rnd() * 34) | 0; g.fillStyle = 'rgb(' + (176 - k) + ',' + (124 - k * 0.8) + ',' + (78 - k * 0.6) + ')'; g.fillRect(i * pw, 0, pw, h);
          g.fillStyle = 'rgba(70,40,20,0.35)'; g.fillRect(i * pw, 0, 2, h); for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(90,55,28,0.22)'; g.fillRect(i * pw + 3 + rnd() * (pw - 7), 0, 1, h); }
          const cut = (rnd() * h) | 0; g.fillStyle = 'rgba(70,40,20,0.35)'; g.fillRect(i * pw, cut, pw, 2); } });   // tablones con vetas y juntas
        flat(new THREE.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), plank, 0xffffff, MX + PXF, 0.52, MZ, { rep: [1, 1] });
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.35, 4.6, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd9b36a })); ring.position.set(MX + PXF, 0.525, MZ); scene.add(ring); }   // aro claro en el borde
      for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; cyl(0.12, 0.12, 4.2, 0x2a2e33, MX + PXF + Math.cos(a) * 4.9, 2.1, MZ + Math.sin(a) * 4.9, 6); }
      B(10.2, 0.1, 0.1, 0xfff0c8, PXF, 4.25, 0); B(0.1, 0.1, 10.2, 0xfff0c8, PXF, 4.25, 0);   // cuerdas de luces sobre la tarima
      solidY(MX + PXF - 4.9, MX + PXF + 4.9, MZ - 4.9, MZ + 4.9, -0.3, 0.6);
      // jardineras de flores en anillo alrededor de la tarima
      const FL = [0xe0557f, 0xf2c230, 0xf4f0e6, 0xb06ad6, 0xff8a3a];
      for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2 + 0.3, x = PXF + Math.cos(a) * 7.6, z = Math.sin(a) * 7.6;
        pm.add(PQ(0xa4502e), 1.7, 0.55, 1.7, MX + x, 0.3, MZ + z); pm.add(PQ(0x2f7a3e), 1.45, 0.3, 1.45, MX + x, 0.7, MZ + z);
        for (let f = 0; f < 4; f++) pm.add(PQ(FL[(q + f) % 5]), 0.34, 0.34, 0.34, MX + x - 0.5 + (f % 2) * 1.0, 0.98, MZ + z - 0.5 + ((f / 2) | 0) * 1.0);
        solidY(MX + x - 0.9, MX + x + 0.9, MZ + z - 0.9, MZ + z + 0.9, -0.3, 1.2); }
      // quioscos de postres/café con toldo rojo y blanco
      [[-141, -8, 'POSTRES'], [-141, 8, 'CAFÉ Y TINTO'], [-161, -8.2, 'HELADOS'], [-161, 8.2, 'FLORES']].forEach(([x, z, t]) => {
        B(3.6, 1.15, 1.9, 0xefe3c8, x, 0.58, z); B(3.8, 0.14, 2.1, 0x7a4a2a, x, 1.2, z);
        for (let q = 0; q < 7; q++) B(0.55, 0.1, 2.7, q % 2 ? 0xf6f1e6 : 0xd13a30, x - 1.65 + q * 0.55, 2.75 - 0.0, z).rotation.x = (z < 0 ? 1 : -1) * 0.12;
        [-1, 1].forEach((q) => { B(0.1, 2.2, 0.1, 0x2a2e33, x + q * 1.8, 1.7, z - 1.0); B(0.1, 2.2, 0.1, 0x2a2e33, x + q * 1.8, 1.7, z + 1.0); });
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), basic(0xffffff, { map: signTex(t, true, '#222') })); put(ks, x, 3.05, z + (z < 0 ? 1.4 : -1.4)).rotation.y = z < 0 ? 0 : Math.PI;
        solidY(MX + x - 1.9, MX + x + 1.9, MZ + z - 1.0, MZ + z + 1.0, -0.3, 2.9); });
      // sombrillas grandes con mesita
      [[-146, 5.4, 0xd13a30], [-156, 5.4, 0xf6f1e6], [-146, -5.4, 0xf2c230], [-156, -5.4, 0xd13a30], [-159, 0, 0xf6f1e6]].forEach(([x, z, col]) => {
        cyl(0.06, 0.06, 3.1, 0x66686e, MX + x, 1.55, MZ + z, 6); cyl(0.05, 2.3, 0.7, col, MX + x, 3.3, MZ + z, 14); pm.add(PQ(0xcdbd9a), 1.3, 0.07, 1.3, MX + x, 0.78, MZ + z); solidY(MX + x - 0.7, MX + x + 0.7, MZ + z - 0.7, MZ + z + 0.7, -0.3, 1.0); });
      // esculturas luminosas de colores
      [[-139, 0, 0x34e0ff], [-163, 0, 0xff4fd8], [-151, -10.6, 0x9dff4a], [-151, 10.6, 0xffa12e]].forEach(([x, z, col]) => {
        cyl(0.5, 0.7, 1.0, 0x2a2e33, MX + x, 0.5, MZ + z, 8); const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), basic(col, { fog: false })); put(m1, x, 1.9, z);
        const m2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 6, 18), basic(col, { fog: false })); m2.rotation.x = Math.PI / 2.4; put(m2, x, 1.9, z);
        try { Lighting.halo(MX + x, 2.0, MZ + z, { color: col, size: 7, power: 0.5, tag: 'mallflor' }); } catch (e) {}
        solidY(MX + x - 0.8, MX + x + 0.8, MZ + z - 0.8, MZ + z + 0.8, -0.3, 2.8); });
      // pórtico alto de tres arcos de ladrillo (cierra la plaza por el oeste)
      { const PXA = -166.2; [-9, -3, 3, 9].forEach((z) => { B(1.1, 7.2, 1.1, 0xb8643e, PXA, 3.6, z); solidY(MX + PXA - 0.55, MX + PXA + 0.55, MZ + z - 0.55, MZ + z + 0.55, -0.3, 8); });
        [-6, 0, 6].forEach((z) => { const arc = Toon.make(new THREE.TorusGeometry(3, 0.42, 6, 20, Math.PI), 0xb8643e, 0.02); arc.rotation.y = Math.PI / 2; put(arc, PXA, 7.2, z); });
        B(1.3, 0.5, 20.6, 0xa0522d, PXA, 7.9, 0); }
      // cartel colgante de la plaza
      { const hs = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), basic(0xffffff, { side: THREE.DoubleSide, fog: false, map: canvasTex(1024, 190, (g, w, h) => {
          g.fillStyle = '#12301c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd24a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#fff3d0'; g.font = '900 78px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PLAZA DE LAS FLORES', w / 2, h / 2 + 4); }) }));
        hs.rotation.y = Math.PI / 2; put(hs, PXF + 0.2, 16, 0); [-5, 5].forEach((q) => B(0.06, 12, 0.06, 0x2a2e33, PXF + 0.2, 22.2, q)); }
    }
    function mallTerraza(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, FY, XW } = c, Y = FY[3], X0 = XW - 0.6, X1 = -214, ZN = 24, ZS = -24;   // plataforma: x de −170,6 a −214 · z ±24 · a la altura del piso 3
      const XC = (X0 + X1) / 2, LX = X0 - X1, LZ = ZN - ZS;
      // v161: todo lo que es caja se funde por material con el fusionador del mall (pm): Bm = caja de color, Gm = caja con un material dado (vidrio, malla, bombillos). Antes eran ~230 mallas sueltas.
      const Bm = (w, h, d, col, x, y, z) => { pm.add(PQ(col), w, h, d, MX + x, y, MZ + z); }, Gm = (mt, w, h, d, x, y, z) => { pm.add(mt, w, h, d, MX + x, y, MZ + z); };
      floors.push({ minX: MX + X1, maxX: MX + XW + 0.6, minZ: MZ + ZS, maxZ: MZ + ZN, y: Y });   // se solapa 0,6 m con la galería (el espesor del muro): sin hueco al pasar la puerta
      // ---- losa (v191: el techo del salón de la plaza grande) y el suelo de la calle ----
      const deck = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c9bca6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const q = 170 + ((rnd() * 40) | 0); g.fillStyle = 'rgba(' + q + ',' + (q - 10) + ',' + (q - 30) + ',.35)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } g.strokeStyle = 'rgba(90,76,58,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
      flat(new THREE.PlaneGeometry(LX, LZ).rotateX(-Math.PI / 2), deck, 0xffffff, MX + XC, Y + 0.02, MZ, { rep: [LX / 2.5, LZ / 2.5] });
      Bm(LX, 0.6, LZ, 0x8a7a68, XC, Y - 0.3, 0); /* v191: se quita el volumen macizo de abajo: ahora es el salón cubierto de la plaza grande (13_anexo_entrada.js) */
      { const asph = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2d2a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(' + (60 + ((rnd() * 30) | 0)) + ',56,58,.5)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } });
        flat(new THREE.PlaneGeometry(190, 150).rotateX(-Math.PI / 2), asph, 0xffffff, MX + XW - 105, 0.01, MZ, { rep: [38, 30] }); }
      // ---- barandas de vidrio con pasamanos (el borde de la terraza no se cruza) ----
      const gl = basic(0xbfe6f2, { transparent: true, opacity: 0.25, depthWrite: false });
      const rail = (x0, x1, z0, z1) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); Gm(gl, w, 1.1, d, (x0 + x1) / 2, Y + 0.55, (z0 + z1) / 2); Bm(w + 0.04, 0.07, d + 0.04, 0xcfd4da, (x0 + x1) / 2, Y + 1.12, (z0 + z1) / 2); solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, Y, Y + 1.2); };
      rail(X0, X0, ZS, -MALL.WZ - 0.7); rail(X0, X0, MALL.WZ + 0.7, ZN);   // a los costados del muro (el muro cubre el resto)
      // ---- murales: muro norte y muro del fondo (arte urbano generado) ----
      const mural = (w, h, seed) => canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => {
        g.fillStyle = '#23242b'; g.fillRect(0, 0, W, H); const pal = ['#ff4fa3', '#34e0ff', '#ffd24a', '#7dff6a', '#ff7a2e', '#9a5cff', '#f4f0e6'];
        for (let i = 0; i < 26; i++) { g.fillStyle = pal[(i * 3 + seed) % 7]; g.globalAlpha = 0.85; const x = rnd() * W, y = rnd() * H, r = 30 + rnd() * 120; if (i % 3 === 0) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } else if (i % 3 === 1) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y + r); g.lineTo(x - r, y + r); g.fill(); } else g.fillRect(x - r, y - r / 3, r * 2, r * 0.7); }
        g.globalAlpha = 1; g.fillStyle = '#12131a'; for (let i = 0; i < 5; i++) { const x = (i + 0.5) * W / 5; g.beginPath(); g.arc(x, H * 0.38, H * 0.12, 0, 6.3); g.fill(); g.fillRect(x - H * 0.1, H * 0.5, H * 0.2, H * 0.4); }
        g.fillStyle = '#fff'; g.font = '900 ' + Math.round(H * 0.16) + 'px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(seed ? 'BOGOTÁ VIVE' : 'REFUGIO', W / 2, H * 0.97); });
      { const w1 = new THREE.Mesh(new THREE.BoxGeometry(LX, 4.4, 0.4), new THREE.MeshLambertMaterial({ map: mural(LX, 4.4, 1) })); put(w1, XC, Y + 2.2, ZN - 0.2); solidY(MX + X1, MX + X0, MZ + ZN - 0.45, MZ + ZN + 0.1, Y, Y + 4.5);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, LZ), new THREE.MeshLambertMaterial({ map: mural(LZ, 4.4, 2) })); put(w2, X1 + 0.2, Y + 2.2, 0); solidY(MX + X1 - 0.1, MX + X1 + 0.45, MZ + ZS, MZ + ZN, Y, Y + 4.5);
        [[X1, -182], [-178, X0]].forEach(([a, b]) => { const w3 = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x3a3d45 })); put(w3, (a + b) / 2, Y + 0.6, ZS + 0.15); }); }
      rail(X1 + 0.4, -182, ZS, ZS); rail(-178, X0, ZS, ZS);   // costado sur: baranda, con el hueco (x −182…−178) del puente peatonal al parqueadero (v154)
      // ---- 6 canchas de pádel (2 columnas × 3 filas) con vidrio y malla, red al centro, entrada de costado ----
      const lineTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#1f5f9a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f0'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.moveTo(w * 0.22, 6); g.lineTo(w * 0.22, h - 6); g.moveTo(w * 0.78, 6); g.lineTo(w * 0.78, h - 6); g.moveTo(w * 0.22, h / 2); g.lineTo(w * 0.78, h / 2); g.stroke(); });
      const CL = 13, CW = 7, meshM = basic(0x20242a, { transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
      [-184, -199].forEach((cx) => [-9.2, 0, 9.2].forEach((cz) => {
        flat(new THREE.PlaneGeometry(CL, CW).rotateX(-Math.PI / 2), lineTex, 0xffffff, MX + cx, Y + 0.04, MZ + cz, { rep: [1, 1] });
        [-1, 1].forEach((q) => { Gm(gl, 0.1, 3.0, CW, cx + q * CL / 2, Y + 1.5, cz);                // vidrio de los fondos
          Gm(meshM, CL, 2.0, 0.04, cx, Y + 1.0, cz + q * CW / 2);      // malla de los costados
          Bm(CL, 0.1, 0.1, 0x2a2e33, cx, Y + 2.05, cz + q * CW / 2); Bm(0.12, 3.1, 0.12, 0x2a2e33, cx + q * CL / 2, Y + 1.55, cz + q * CW / 2); Bm(0.12, 3.1, 0.12, 0x2a2e33, cx - q * CL / 2, Y + 1.55, cz + q * CW / 2); });
        Bm(0.06, 0.95, CW, 0xf4f4f0, cx, Y + 0.5, cz);                                                                                           // red
        solidY(MX + cx - CL / 2 - 0.15, MX + cx - CL / 2 + 0.1, MZ + cz - CW / 2, MZ + cz + CW / 2, Y, Y + 3); solidY(MX + cx + CL / 2 - 0.1, MX + cx + CL / 2 + 0.15, MZ + cz - CW / 2, MZ + cz + CW / 2, Y, Y + 3);
        [-1, 1].forEach((q) => { const zz = cz + q * CW / 2; solidY(MX + cx - CL / 2, MX + cx + 2.2, MZ + zz - 0.1, MZ + zz + 0.1, Y, Y + 2.1); solidY(MX + cx + 4.0, MX + cx + CL / 2, MZ + zz - 0.1, MZ + zz + 0.1, Y, Y + 2.1); });   // entrada de 1,8 m a cada costado
        solidY(MX + cx - 0.05, MX + cx + 0.05, MZ + cz - CW / 2, MZ + cz + CW / 2, Y, Y + 1.0);
      }));
      // ---- food trucks (a lo largo del borde norte, con ventanilla, toldo y letrero) ----
      const awnTex = canvasTex(140, 16, (g, w, h) => { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#f6f1e6' : '#d13a30'; g.fillRect(i * 20, 0, 20, h); } });
      [[-178, 'TACOS', 0xd9482b], [-190, 'AREPAS', 0xe8b030], [-202, 'HAMBURGUESAS', 0x2f8f6a]].forEach(([x, t, col]) => { const z = 21.2;
        Bm(6.2, 2.5, 2.6, col, x, Y + 1.55, z); Bm(1.8, 1.8, 2.5, 0x2a2e33, x + 4.0, Y + 1.15, z); Bm(5.0, 0.9, 0.06, 0x14161a, x - 0.2, Y + 1.7, z - 1.33);
        { const aw = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.08, 1.2), mat(0xffffff, awnTex)); aw.rotation.x = 0.2; put(aw, x - 0.02, Y + 2.65, z - 1.8); }   // toldo a rayas: 1 malla (antes 7 listones)
        [-2, 2].forEach((q) => [-1.35, 1.35].forEach((dz) => cyl(0.5, 0.5, 0.3, 0x111114, MX + x + q, Y + 0.5, MZ + z + dz, 10).rotation.x = Math.PI / 2));
        const ks = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), basic(0xffffff, { map: signTex(t, false, '#' + col.toString(16).padStart(6, '0')) })); put(ks, x - 0.2, Y + 3.15, z - 1.34).rotation.y = Math.PI;
        solidY(MX + x - 3.2, MX + x + 4.9, MZ + z - 1.4, MZ + z + 1.4, Y, Y + 3.2);
        [0, 1, 2].forEach((i) => { pm.add(PQ(0xcdbd9a), 1.2, 0.07, 1.2, MX + x - 2 + i * 1.8, Y + 0.78, MZ + z - 3.4); cyl(0.05, 0.05, 0.76, 0x66686e, MX + x - 2 + i * 1.8, Y + 0.4, MZ + z - 3.4, 6); solidY(MX + x - 2.6 + i * 1.8, MX + x - 1.4 + i * 1.8, MZ + z - 4.0, MZ + z - 2.8, Y, Y + 1); }); });
      // ---- bar de la terraza (fondo oeste), banquetas, sombrillas y cuerdas de luces ----
      Bm(2.4, 1.2, 12, 0x6a4a2a, X1 + 3.4, Y + 0.6, -2); Bm(2.8, 0.12, 12.4, 0x2a2e33, X1 + 3.4, Y + 1.25, -2); Bm(1.0, 2.6, 12, 0x2a2e33, X1 + 1.2, Y + 1.3, -2); Bm(12.4, 0.12, 3.2, 0x1d1f23, X1 + 3.4, Y + 3.9, -2);
      [-6, -2, 2].forEach((z) => { cyl(0.3, 0.3, 0.1, 0xd13a30, MX + X1 + 5.3, Y + 0.85, MZ + z, 8); cyl(0.05, 0.05, 0.8, 0x66686e, MX + X1 + 5.3, Y + 0.42, MZ + z, 6); });
      solidY(MX + X1 + 2.1, MX + X1 + 4.7, MZ - 8.2, MZ + 4.2, Y, Y + 1.4);
      { const bs = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.0), basic(0xffffff, { map: signTex('BAR · TERRAZA', false, '#7a2a6a') })); bs.rotation.y = Math.PI / 2; put(bs, X1 + 0.5, Y + 4.1, -2); }
      const bulbM = basic(0xffe2a0, { fog: false });
      for (let i = 0; i < 6; i++) { const x = -176 - i * 6.6; Bm(0.04, 0.04, LZ - 3, 0x1d1f23, x, Y + 5.3, 0); for (let q = -3; q <= 3; q++) Gm(bulbM, 0.2, 0.2, 0.2, x, Y + 5.2, q * 7); }
      [[-176, 15.5, 0xd13a30], [-176, -15.5, 0xf6f1e6], [-207, 14, 0xf2c230], [-207, -12, 0xd13a30]].forEach(([x, z, col]) => { cyl(0.06, 0.06, 3.1, 0x66686e, MX + x, Y + 1.55, MZ + z, 6); cyl(0.05, 2.3, 0.7, col, MX + x, Y + 3.3, MZ + z, 14); pm.add(PQ(0xcdbd9a), 1.3, 0.07, 1.3, MX + x, Y + 0.78, MZ + z); solidY(MX + x - 0.7, MX + x + 0.7, MZ + z - 0.7, MZ + z + 0.7, Y, Y + 1.0); });
      // ---- bancas de madera (v161): 5 a lo largo del costado sur, mirando a las canchas; fusionadas, con colisión ----
      [-188, -193, -198, -203, -208].forEach((x) => { const z = -21.9;
        Bm(1.9, 0.08, 0.46, 0x8a5a34, x, Y + 0.46, z); Bm(1.9, 0.5, 0.06, 0x8a5a34, x, Y + 0.82, z - 0.22);
        [-0.8, 0.8].forEach((q) => Bm(0.08, 0.44, 0.4, 0x2a2e33, x + q, Y + 0.22, z));
        solidY(MX + x - 0.95, MX + x + 0.95, MZ + z - 0.3, MZ + z + 0.3, Y, Y + 0.95); });
      // ---- puerta de la galería (marco negro y cartel) ----
      { const G0 = MALL.GATE[0], G1 = MALL.GATE[1], zc = (G0 + G1) / 2; [G0, G1].forEach((z) => Bm(0.5, 3.4, 0.3, 0x1d2024, XW - 0.3, Y + 1.7, z)); Bm(0.5, 0.4, G1 - G0 + 0.6, 0x1d2024, XW - 0.3, Y + 3.5, zc);
        const ds = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), basic(0xffffff, { map: signTex('TERRAZA OESTE · PÁDEL', false, '#1f5f9a'), side: THREE.DoubleSide, fog: false })); ds.rotation.y = Math.PI / 2; put(ds, XW + 0.1, Y + 4.1, zc); }
      // ---- luz propia de la terraza (3 luces cálidas) y perfil de la ciudad detrás ----
      [[-182, 6, 0], [-196, 6, 12], [-196, 6, -12]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffe3b8, 1.0, 46, 2); l.position.set(MX + x, Y + y, MZ + z); scene.add(l); });
      for (let i = 0; i < 14; i++) { const w = 8 + rnd() * 8, h = 20 + rnd() * 26, d = 9 + rnd() * 6, x = X1 - 40 - rnd() * 60, z = -80 + i * 12 + rnd() * 4, y = 10 + rnd() * 12; Bm(w, h, d, 0x3a1218, x, y, z); }
    }
    // El ala oeste son los locales g = 0…16 (x de −164 a −36). mallTheme(k, s, g) devuelve {name, col} para los locales temáticos o null (el resto sigue como en v150).
    //   piso 1 («nivel 2»): CINE g 0–5 · ARCADE g 6–8 · COMIDAS g 9–16 (los dos lados)  ·  planta baja, lado norte: TECNO g 0–4 (junto a la Plaza de las Flores) · HIPER g 9–16
    function mallTheme(k, s, g) {
      const N = s > 0;
      if (k === 1) {
        if (g <= 5) { const S = ['CINE · TAQUILLA', 'CINE · DULCERÍA', 'CINE · SALA 1', 'CINE · SALA 2', 'CINE · SALA 3', 'CINE · SALA 4'], Nn = ['CINE · GRAN FORMATO', 'CINE · GRAN FORMATO', 'CINE · SALA 5', 'CINE · SALA 6', 'CINE · LOBBY', 'CINE · SALA 7']; return { name: (N ? Nn : S)[g], col: '#7a1f2a' }; }
        if (g <= 8) { const S = ['ARCADE · CARRERAS', 'ARCADE · BAILE', 'ARCADE · PREMIOS'], Nn = ['ARCADE · MÁQUINAS', 'ARCADE · INFANTIL', 'ARCADE · LUCES']; return { name: (N ? Nn : S)[g - 6], col: '#5a2a9a' }; }
        if (g <= 16) { const F = ['PIZZA', 'POLLO FRITO', 'SUSHI', 'HAMBURGUESAS', 'EMPANADAS', 'JUGOS', 'HELADOS', 'CAFÉ'], q = (g - 9 + (N ? 3 : 0)) % 8; return { name: 'COMIDAS · ' + F[q], col: ['#d9482b', '#e8a020', '#1f8f6a', '#c2342d'][q % 4] }; }
      }
      if (k === 0 && N) {
        if (g <= 4) return { name: ['TECNO · TV', 'TECNO · CELULARES', 'TECNO · ELECTRODOMÉSTICOS', 'TECNO · COMPUTADORES', 'TECNO · SONIDO'][g], col: '#1f5f9a' };
        if (g >= 9 && g <= 16) return { name: 'HIPER · ' + ['FRUTAS', 'CARNES', 'LÁCTEOS', 'PANADERÍA', 'ABARROTES', 'ASEO', 'HOGAR', 'CAJAS'][g - 9], col: g % 2 ? '#1f8f4e' : '#c2342d' };
      }
      return null;
    }
    function mallTemas(c) {
      const { B, put, basic, signTex, MX, MZ, FY } = c;
      // carteles colgantes (de la bóveda, sobre el atrio): hipermercado, plazoleta de comidas, cine y arcade (arrancan al lado de cada zona)
      [['HIPERMERCADO · LADO NORTE ▶', -64, 16.5, '#1f8f4e', 15.5], ['PLAZOLETA DE COMIDAS · NIVEL 2', -64, 0, '#c2342d', 18.5], ['CINE · NIVEL 2 ▶', -148, 0, '#7a1f2a', 17.5], ['ARCADE · NIVEL 2', -112, 0, '#5a2a9a', 17.5]].forEach(([t, x, z, col, y]) => {
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.5), basic(0xffffff, { map: signTex(t, false, col), side: THREE.DoubleSide, fog: false })); sg.rotation.y = Math.PI / 2; put(sg, x, y, z === 16.5 ? 0 : z);
        [-4.5, 4.5].forEach((q) => B(0.05, 29 - y, 0.05, 0x2a2e33, x, (29 + y) / 2, q)); });
      // neón del cine (marquesina) y del arcade, sobre las vidrieras del piso 1 (cara al atrio)
      [[-164, -132, 0xff3a4a], [-116, -92, 0xb06aff]].forEach(([a, b, col]) => [-1, 1].forEach((s) => B(b - a, 0.12, 0.1, col, (a + b) / 2, FY[1] + 4.35, s * (c.WZ - 0.25)).material = basic(col, { fog: false })));
    }
    function mallNivel4(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, FY, TOP } = c, L4 = MALL.L4, YD = L4.YD, Y3 = FY[3];
      const CONC = 0xd9cdb8, DX0 = L4.X0, DX1 = L4.X1, ZIN = 12.0, ZOUT = 22.6;
      const gl = basic(0xbfe6f2, { transparent: true, opacity: 0.25, depthWrite: false });
      const rail = (x0, x1, z0, z1, y) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); put(new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), gl), (x0 + x1) / 2, y + 0.55, (z0 + z1) / 2); B(w + 0.04, 0.07, d + 0.04, 0xcfd4da, (x0 + x1) / 2, y + 1.12, (z0 + z1) / 2); solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, y, y + 1.2); };
      const NAMES = [['MEDICINA GENERAL', 'ODONTOLOGÍA', 'DERMATOLOGÍA', 'OFTALMOLOGÍA', 'PEDIATRÍA', 'FISIOTERAPIA'], ['ESTÉTICA Y SPA', 'ADMINISTRACIÓN', 'OFICINAS', 'NOTARÍA', 'PSICOLOGÍA', 'SERVICIOS TÉCNICOS']];
      const medical = (n) => /MEDICINA|ODONTO|DERMATO|OFTALMO|PEDIATR|FISIO|ESTÉTICA|PSICO/.test(n);
      const HR2 = Math.abs(DX1 - DX0);
      [-1, 1].forEach((s, si) => {
        const zz = (a) => s * a;
        // ---- rampa de subida del piso 3 al nivel 4 (por la galería, junto a las jardineras) ----
        const x0 = L4.RX0, x1 = L4.RX1, zc = s * (L4.RZ0 + L4.RZ1) / 2;
        floors.push({ minX: MX + x0, maxX: MX + x1, minZ: MZ + Math.min(zz(L4.RZ0), zz(L4.RZ1)), maxZ: MZ + Math.max(zz(L4.RZ0), zz(L4.RZ1)), ramp: { axis: 'x', a: MX + x0, b: MX + x1, ya: Y3, yb: YD } });
        mallEscalera({ x0, x1, y0: Y3, y1: YD, zc, halfW: (L4.RZ1 - L4.RZ0) / 2 + 0.05, lanes: 1, ctx: { MX, MZ, pm, PQ, glass: gl } });   // v160: escalones de verdad, zócalos y baranda con pasamanos (00_escalones_y_baldosa.js)
        for (let j = 0; j < 8; j++) { const xa = x0 + j * 2, ha = Y3 + (YD - Y3) * (j * 2) / (x1 - x0), hb = Y3 + (YD - Y3) * (j * 2 + 2) / (x1 - x0);
          solidY(MX + xa, MX + xa + 2, MZ + Math.min(zz(L4.RZ0), zz(L4.RZ1)), MZ + Math.max(zz(L4.RZ0), zz(L4.RZ1)), Y3 - 0.3, ha);                                  // no se pasa a pie por debajo de la rampa
          [L4.RZ0 - 0.05, L4.RZ1 + 0.05].forEach((zr) => solidY(MX + xa, MX + xa + 2, MZ + s * zr - 0.1, MZ + s * zr + 0.1, ha - 0.3, hb + 1.2)); }                    // barandas de la rampa
        // ---- cubierta de servicios (la azotea de las galerías y los cuartos del piso 3) ----
        B(HR2, 0.3, ZOUT - ZIN, CONC, (DX0 + DX1) / 2, YD - 0.15, s * (ZIN + ZOUT) / 2);
        floors.push({ minX: MX + DX0, maxX: MX + DX1, minZ: MZ + Math.min(zz(ZIN), zz(ZOUT)), maxZ: MZ + Math.max(zz(ZIN), zz(ZOUT)), y: YD });
        const br = L4.BR; let xa = DX0;   // baranda del borde del atrio, salteando los puentes
        [...br.map((b) => [b - 1.5, b + 1.5]), [DX1, DX1]].forEach(([a, b]) => { if (a > xa) rail(xa, a, s * 12.45, s * 12.45, YD); xa = b; });
        rail(DX1, DX1, s * 12.45, s * ZOUT, YD);
        // ---- consultorios y oficinas (5 por lado, centros en x = −76…−44; las divisorias de los cuartos del piso 3 caen entre uno y otro) ----
        const sj = s < 0 ? 0 : 1;
        for (let n = 0; n < 5; n++) {
          const xm = -76 + 8 * n, name = NAMES[sj][n], med = medical(name), zf = 15.6, zb = 21.6, front = s * zf, back = s * zb;
          const W = (w, h, d, col, x, y, z) => pm.add(PQ(col), w, h, d, MX + x, y, MZ + z);
          W(7.2, 0.04, zb - zf, med ? 0xe4e9ee : 0xcdbd9a, xm, YD + 0.02, s * (zf + zb) / 2);                                                          // piso del consultorio
          W(7.2, 3.6, 0.2, 0xefe8d8, xm, YD + 1.8, back); W(0.2, 3.6, zb - zf, 0xe4dcc8, xm - 3.6, YD + 1.8, s * (zf + zb) / 2); W(0.2, 3.6, zb - zf, 0xe4dcc8, xm + 3.6, YD + 1.8, s * (zf + zb) / 2);
          W(7.4, 0.3, zb - zf + 0.3, 0x6a5e52, xm, YD + 3.75, s * (zf + zb) / 2);                                                                        // techo
          W(1.2, 3.6, 0.2, 0xefe8d8, xm - 3.0, YD + 1.8, front); W(1.2, 3.6, 0.2, 0xefe8d8, xm + 3.0, YD + 1.8, front); W(1.6, 1.0, 0.2, 0xefe8d8, xm + 1.6, YD + 3.1, front);   // frente con la puerta de 1,6 m en xm+0,8…xm+2,4
          W(3.2, 0.9, 0.2, 0xefe8d8, xm - 0.8, YD + 0.45, front); W(3.2, 0.6, 0.2, 0xefe8d8, xm - 0.8, YD + 3.3, front);                                    // y la vidriera (transparente) a la izquierda
          const vid = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), basic(0xbfe6f2, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })); put(vid, xm - 0.8, YD + 1.95, front);
          solidY(MX + xm - 3.7, MX + xm - 2.4, MZ + front - 0.15, MZ + front + 0.15, YD - 0.2, YD + 3.8); solidY(MX + xm + 2.4, MX + xm + 3.7, MZ + front - 0.15, MZ + front + 0.15, YD - 0.2, YD + 3.8); solidY(MX + xm - 2.4, MX + xm + 0.8, MZ + front - 0.15, MZ + front + 0.15, YD - 0.2, YD + 3.8);
          solidY(MX + xm - 3.7, MX + xm + 3.7, MZ + back - 0.15, MZ + back + 0.15, YD - 0.2, YD + 3.8); [-3.6, 3.6].forEach((dx) => solidY(MX + xm + dx - 0.15, MX + xm + dx + 0.15, MZ + Math.min(front, back), MZ + Math.max(front, back), YD - 0.2, YD + 3.8));
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.75), basic(0xffffff, { map: signTex(name, false, med ? '#1f6f8a' : '#4a5a6a') })); put(sg, xm, YD + 4.25, s * (zf - 0.12)).rotation.y = s < 0 ? 0 : Math.PI;
          const fz = (v) => s * (zf + v);   // v = fondo desde el frente
          if (med) { W(2.0, 0.5, 0.9, 0xdfe6ee, xm - 2.2, YD + 0.4, fz(3.8)); W(2.1, 0.18, 1.0, 0xf4f6f8, xm - 2.2, YD + 0.7, fz(3.8)); W(0.5, 1.9, 0.5, 0xb8bcc4, xm + 2.6, YD + 1.05, fz(5.5)); W(1.6, 0.8, 0.8, 0x8a6a3a, xm - 0.6, YD + 0.4, fz(1.8)); W(0.5, 0.5, 0.5, 0x2f6fd6, xm - 0.6, YD + 0.5, fz(2.8)); solidY(MX + xm - 3.3, MX + xm - 1.1, MZ + Math.min(fz(3.3), fz(4.3)), MZ + Math.max(fz(3.3), fz(4.3)), YD, YD + 0.9); solidY(MX + xm - 1.4, MX + xm + 0.2, MZ + Math.min(fz(1.4), fz(2.2)), MZ + Math.max(fz(1.4), fz(2.2)), YD, YD + 0.9); }
          else { W(2.4, 0.75, 1.0, 0x8a6a3a, xm - 0.8, YD + 0.4, fz(2.2)); W(0.7, 0.9, 0.7, 0x3a3f48, xm - 0.8, YD + 0.5, fz(3.2)); W(2.6, 1.9, 0.5, 0xb8bcc4, xm - 1.6, YD + 1.05, fz(5.6)); W(0.8, 0.6, 0.06, 0x1a1c20, xm - 0.8, YD + 1.3, fz(2.2)); solidY(MX + xm - 2.0, MX + xm + 0.4, MZ + Math.min(fz(1.7), fz(2.7)), MZ + Math.max(fz(1.7), fz(2.7)), YD, YD + 0.9); }
          if (n % 2 === 0) { const l = new THREE.PointLight(0xffe8d0, 0.7, 11, 2); l.position.set(MX + xm, YD + 3.2, MZ + fz(3)); scene.add(l); }
          if (n === 1 && MALL.data) MALL.data.npcSpecs.push(Object.assign({ name: med ? 'Doctor del nivel 4' : 'Administrador del nivel 4', label: med ? 'MÉDICO' : 'ADMINISTRADOR', role: med ? 'nurse' : 'shop', yaw: s < 0 ? 0 : Math.PI, shirt: med ? 0xf4f6f8 : 0x5a6a8a, pants: 0x3a3a48, skin: SK[(n + si) % 6], hair: 'short', hairColor: HC[n % 5], lines: med ? LINES.nurse[0] : LINES.shop[1] }, { x: MX + xm + 1.6, z: MZ + fz(1.1), y: YD }));
        }
        { const l = new THREE.PointLight(0xffe3b8, 0.9, 30, 2); l.position.set(MX - 60, YD + 5, MZ + s * 14); scene.add(l); }
      });
      // ---- 2 puentes sobre el atrio (cierran el anillo alrededor del vacío de la plaza central) ----
      L4.BR.forEach((bx) => {
        B(3, 0.3, 2 * ZIN, CONC, bx, YD - 0.15, 0); floors.push({ minX: MX + bx - 1.5, maxX: MX + bx + 1.5, minZ: MZ - ZIN, maxZ: MZ + ZIN, y: YD });
        [-1.5, 1.5].forEach((dx) => rail(bx + dx, bx + dx, -ZIN, ZIN, YD));
        [-1.5, 1.5].forEach((dx) => B(0.2, 3.4, 0.2, 0x1d2024, bx + dx, YD + 1.7, 0)); B(3.4, 0.2, 0.2, 0x1d2024, bx, YD + 3.5, 0);
        const bs = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.5), basic(0xffffff, { map: signTex('NIVEL 4 · SERVICIOS', false, '#1f6f8a'), side: THREE.DoubleSide, fog: false })); put(bs, bx, YD + 3.0, 0);
      });
      { const hs = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.4), basic(0xffffff, { map: signTex('NIVEL 4 · CONSULTORIOS Y OFICINAS', false, '#1f6f8a'), side: THREE.DoubleSide, fog: false })); hs.rotation.y = Math.PI / 2; put(hs, L4.RX0 - 1.2, Y3 + 3.2, 0); [-4.6, 4.6].forEach((q) => B(0.05, 15, 0.05, 0x2a2e33, L4.RX0 - 1.2, Y3 + 10.7, q)); }
    }
    function mallExterior(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, XW } = c, Y = MALL.FY[3], CONC = 0xcfc6b4, DARK = 0x1d2024;
      const gl = basic(0xbfe6f2, { transparent: true, opacity: 0.25, depthWrite: false });
      const rail = (x0, x1, z0, z1, y) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); put(new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), gl), (x0 + x1) / 2, y + 0.55, (z0 + z1) / 2); B(w + 0.04, 0.07, d + 0.04, 0xcfd4da, (x0 + x1) / 2, y + 1.12, (z0 + z1) / 2); solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, y, y + 1.2); };
      // ---- avenidas de alto flujo: norte, sur y oeste (carriles, línea central amarilla, andén) ----
      const lane = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#2d2a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (62 + ((rnd() * 28) | 0)) + ',58,60,.5)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
        g.fillStyle = '#d9b830'; g.fillRect(0, h / 2 - 5, w, 3); g.fillRect(0, h / 2 + 2, w, 3); g.fillStyle = '#e8e8e0'; [h * 0.25, h * 0.75].forEach((y) => { for (let x = 0; x < w; x += 64) g.fillRect(x, y - 2, 32, 4); }); });
      const avenue = (len, wid, x, z, alongZ) => { const geo = new THREE.PlaneGeometry(len, wid).rotateX(-Math.PI / 2); if (alongZ) geo.rotateY(Math.PI / 2); flat(geo, lane, 0xffffff, MX + x, 0.02, MZ + z, { rep: [len / 16, 1] });
        [-1, 1].forEach((q) => B(alongZ ? 3 : len, 0.18, alongZ ? len : 3, 0xa89e8c, alongZ ? x + q * (wid / 2 + 1.5) : x, 0.09, alongZ ? z : z + q * (wid / 2 + 1.5))); };
      const AVX0 = -386, XE_AVE = 70;   // borde oeste de la avenida oeste · extremo este de las avenidas norte y sur
      // v191: la avenida oeste (y el metro) se corren AFUERA del complejo: el anexo (x −345 …) queda pegado al atrio y la avenida pasa por su costado oeste.
      const AVX = -374, VX = -400, VY = 12.0;   // eje de la avenida oeste · eje del viaducto del metro (en el borde exterior, no en el medio)
      avenue(XE_AVE - AVX0, 24, (AVX0 + XE_AVE) / 2, 112, false); avenue(XE_AVE - AVX0, 24, (AVX0 + XE_AVE) / 2, -112, false);   // v178: las avenidas norte y sur van a ±112 m (galerías hasta z ≈ ±75) · v191: arrancan en la avenida oeste
      avenue(300, 24, AVX, 0, true);   // v191: la avenida oeste ahora sí se dibuja (antes quedaba dentro de un comentario)
      // ---- metro elevado (v191: en el borde exterior, al oeste de la avenida oeste, no en el medio): pilares, tablero, estación y tren detenido ----
      for (let z = -140; z <= 140; z += 20) { pm.add(PQ(0x8a8a86), 2.2, VY, 2.2, MX + VX, VY / 2, MZ + z); pm.add(PQ(0x8a8a86), 5.0, 1.0, 2.6, MX + VX, VY - 0.4, MZ + z); }
      B(7, 1.1, 300, 0x76767a, VX, VY + 0.55, 0); [-1, 1].forEach((q) => B(0.25, 1.2, 300, 0x5a5a60, VX + q * 3.4, VY + 1.7, 0));
      B(12, 0.3, 44, DARK, VX, VY + 6.4, 0); [-1, 1].forEach((q) => [-18, -6, 6, 18].forEach((z) => B(0.3, 5.4, 0.3, DARK, VX + q * 5.6, VY + 3.9, z)));
      B(10, 0.3, 40, 0x76767a, VX, VY + 0.7, 0);                                                           // andén de la estación
      { const st = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.4), basic(0xffffff, { map: signTex('ESTACIÓN · REFUGIO', false, '#c2342d'), side: THREE.DoubleSide, fog: false })); put(st, VX, VY + 7.4, 21); }
      [[-30, 0xb8bcc4], [-12, 0xb8bcc4], [6, 0xb8bcc4]].forEach(([z, col]) => { B(3.0, 3.3, 17, col, VX + 1.6, VY + 2.8, z); B(3.05, 0.5, 17.05, 0xc2342d, VX + 1.6, VY + 2.5, z); for (let q = 0; q < 6; q++) B(3.05, 0.9, 1.6, 0x14161a, VX + 1.6, VY + 3.4, z - 7 + q * 2.8); });
      // ---- edificio de parqueaderos (4 niveles) al sur, a la altura de la terraza (nivel 3 = y 13,8) ----
      const PX0 = -202, PX1 = -122, PZ0 = -142, PZ1 = -62, PCX = (PX0 + PX1) / 2, PCZ = (PZ0 + PZ1) / 2, LV = [0, 4.6, 9.2, Y, 18.4];
      LV.slice(1).forEach((y) => { B(PX1 - PX0, 0.4, PZ1 - PZ0, CONC, PCX, y - 0.2, PCZ); [[PX1 - PX0, 0.3, PCX, PZ0], [PX1 - PX0, 0.3, PCX, PZ1]].forEach(([w, d, x, z]) => pm.add(PQ(0xb8ad98), w, 0.9, d, MX + x, y + 0.45, MZ + z)); [PX0, PX1].forEach((x) => pm.add(PQ(0xb8ad98), 0.3, 0.9, PZ1 - PZ0, MX + x, y + 0.45, MZ + PCZ)); });
      for (let xi = 0; xi < 6; xi++) for (let zi = 0; zi < 5; zi++) pm.add(PQ(0x8f877a), 1.1, 18.4, 1.1, MX + PX0 + 2 + xi * 15.2, 9.2, MZ + PZ0 + 2 + zi * 19.2);
      { const bay = (x, y, z, col, alongZ) => pm.add(PQ(col), alongZ ? 1.9 : 4.4, 0.7, alongZ ? 4.4 : 1.9, MX + x, y + 0.55, MZ + z) && pm.add(PQ(0x1d2024), alongZ ? 1.6 : 2.2, 0.55, alongZ ? 2.2 : 1.6, MX + x, y + 1.15, MZ + z);
        const COL = [0xb8bcc4, 0x2f3a56, 0x7a2a2a, 0xe8e4da, 0x2a2e33, 0x3a6a4a, 0x8a7a55];
        LV.slice(0, 4).forEach((y, li) => [-70, -86, -112, -128].forEach((z, ri) => { for (let q = 0; q < 24; q++) { const x = PX0 + 4 + q * 3.2; if ((q * 7 + ri * 5 + li * 3) % 5 < (li === 3 ? 2 : 3)) { if (li === 3 && x > -186 && x < -174) continue; bay(x, y, z, COL[(q + ri + li) % 7], true); if (li === 3) solidY(MX + x - 1.0, MX + x + 1.0, MZ + z - 2.3, MZ + z + 2.3, Y, Y + 1.7); } } })); }
      floors.push({ minX: MX + PX0, maxX: MX + PX1, minZ: MZ + PZ0, maxZ: MZ + PZ1, y: Y });
      rail(PX0, PX0, PZ0, PZ1, Y); rail(PX1, PX1, PZ0, PZ1, Y); rail(PX0, PX1, PZ0, PZ0, Y); rail(PX0, -182, PZ1, PZ1, Y); rail(-178, PX1, PZ1, PZ1, Y);   // barandas del nivel 3 (con el hueco del puente)
      [-210, -194, -162, -146].forEach((x) => { solidY(MX + x - 0.55, MX + x + 0.55, MZ - 100.55, MZ - 99.45, Y, 22); solidY(MX + x - 0.55, MX + x + 0.55, MZ - 70.55, MZ - 69.45, Y, 22); });
      B(7, 5, 7, CONC, PX1 - 4.5, Y + 2.5, PZ0 + 4.5); solidY(MX + PX1 - 8, MX + PX1 - 1, MZ + PZ0 + 1, MZ + PZ0 + 8, Y, Y + 5.2);
      { const sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.8), basic(0xffffff, { map: signTex('ESCALERAS', false, '#1f5f9a'), side: THREE.DoubleSide })); put(sg, PX1 - 4.5, Y + 3.2, PZ0 + 8.1); }
      { const ps = new THREE.Mesh(new THREE.PlaneGeometry(26, 3), basic(0xffffff, { side: THREE.DoubleSide, fog: false, map: canvasTex(1024, 120, (g, w, h) => { g.fillStyle = '#12304a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff'; g.font = '900 78px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARQUEADERO · NIVEL 3', w / 2, h / 2 + 4); }) })); put(ps, -180, 21.2, PZ1 + 0.2); }
      [[-182, -90], [-142, -90], [-162, -125]].forEach(([x, z]) => { const l = new THREE.PointLight(0xffe0b0, 0.9, 40, 2); l.position.set(MX + x, Y + 3.6, MZ + z); scene.add(l); });
      // ---- puente peatonal cubierto: terraza (z −24) → parqueadero (z −62), sobre la avenida sur ----
      { const bx = -180, z0 = -23.6, z1 = -62.2, zc = (z0 + z1) / 2, ln = z0 - z1;
        B(4, 0.4, ln, CONC, bx, Y - 0.2, zc); floors.push({ minX: MX + bx - 2, maxX: MX + bx + 2, minZ: MZ + z1, maxZ: MZ + z0, y: Y });
        [-2, 2].forEach((q) => { rail(bx + q, bx + q, z1, z0, Y); B(0.1, 3.4, ln, 0x2a2e33, bx + q, Y + 3.3, zc); put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, ln), gl), bx + q, Y + 2.3, zc); });
        B(4.6, 0.25, ln, DARK, bx, Y + 4.1, zc); for (let z = z1 + 3; z < z0; z += 6) { B(0.2, 4.0, 0.2, DARK, bx - 2.2, Y + 2.1, z); B(0.2, 4.0, 0.2, DARK, bx + 2.2, Y + 2.1, z); B(4.6, 0.2, 0.2, DARK, bx, Y + 4.0, z); }
        // v191: sin apoyos: el puente cruza por encima del techo de la Galería Suroeste
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.5), basic(0xffffff, { map: signTex('PUENTE · PARQUEADERO', false, '#12304a'), side: THREE.DoubleSide, fog: false })); put(sg, bx, Y + 3.5, z0 - 2); }
      // ---- carros detenidos en las avenidas y el perfil de la ciudad al norte y sur ----
      [[-120, 106], [-60, 118], [20, 106], [-150, -106], [-90, -118], [-20, -106], [-380, 60], [-368, -70], [-380, 110]].forEach(([x, z], i) => { const al = Math.abs(x + 374) < 15; pm.add(PQ([0x7a2a2a, 0xb8bcc4, 0x2f3a56, 0xe8e4da][i % 4]), al ? 1.9 : 4.4, 0.8, al ? 4.4 : 1.9, MX + x, 0.55, MZ + z); pm.add(PQ(0x1d2024), al ? 1.6 : 2.2, 0.55, al ? 2.2 : 1.6, MX + x, 1.2, MZ + z); });
      for (let i = 0; i < 16; i++) { [1, -1].forEach((q) => { const w = 9 + rnd() * 8, h = 22 + rnd() * 30, d = 9 + rnd() * 6, x = -190 + i * 18 + rnd() * 4, z = q * (q > 0 ? 95 : 175) + rnd() * 8;
        if (q > 0 && ENTRADAS_NORTE.some((xc) => Math.abs(x - xc) < w / 2 + 12)) return;   // v192: las torres del perfil no tapan las dos Entradas Norte (se siguen consumiendo los rnd() para no mover las demás)
        B(w, h, d, 0x3a1218, x, h / 2, z); }); }
    }
    // ============================================================
    //  v172 · PARTE 1 del ANEXO «PLAZA DE LAS AMÉRICAS» (rediseño tipo megacentro: rotonda con domo, alas diagonales, entrada monumental).
    //  Se construye UNA vez (mallAnexo, al final de showMall), al OESTE de la avenida del metro: todo en coordenadas del mall (MX, MZ).
    //  Ángulos: a = 0 → +X (hacia la avenida y la entrada) · a = 90° → +Z. Una dirección es (cos a, sin a) en (x, z).
    //  Las 4 alas salen en diagonal (±45°, ±135°); la entrada monumental sale a 0° y desemboca en la rotonda.
    // ============================================================
    const ANEXO = {
      built: false, cx: -275, cz: 0,                 // centro de la rotonda (v191: −349 → −290: el anexo queda pegado al atrio, sin avenida ni plaza exterior de por medio)
      R: 33, RC: 24, H: 14.6, YT: 14, RISE: 11,      // muro exterior · anillo de columnas · alto del muro · altura del cielorraso del anillo · flecha del domo
      W: 12, STUB: 18,                                // ancho de los corredores · largo de cada ala en esta parte (la parte 2 las alarga)
      PLAZA_X0: -253, PLAZA_X1: -170, PLAZA_ZN: 12, PLAZA_XH: -214, GSO: { x0: -204, x1: -104, z0: -62, z1: -18 },   // v191 · PLAZA GRANDE: de la rotonda (x −268, donde su muro corta z = ±24) al muro oeste del atrio (x −170) · media anchura 24 m · desde x −214 queda cubierta por la losa de la terraza (salón)
      alas: [
        { id: 'norte', nombre: 'ALA NORTE', ang: 45, css: '#2f6fd6', col: 0x2f6fd6 },
        { id: 'oeste', nombre: 'ALA OESTE', ang: 135, css: '#e08a1e', col: 0xe08a1e },
        { id: 'sur', nombre: 'ALA SUR', ang: 225, css: '#1f8f4e', col: 0x1f8f4e },
        { id: 'este', nombre: 'ALA ESTE', ang: 315, css: '#c2342d', col: 0xc2342d },
      ],
      stats: {}, lights: 0, MAXL: 14, colls: 0, pieces: {},
    };
    ANEXO.rad = (d) => d * Math.PI / 180;
    ANEXO.P = (angDeg, r) => [ANEXO.cx + r * Math.cos(ANEXO.rad(angDeg)), ANEXO.cz + r * Math.sin(ANEXO.rad(angDeg))];   // punto a ángulo y radio de la rotonda (coordenadas del mall)
    // ángulos de todas las bocas de la rotonda (entrada + 4 alas)
    ANEXO.bocas = () => [0].concat(ANEXO.alas.map((a) => a.ang));

    // ---- T: ayudas con coordenadas del MALL (x, z); suman MX / MZ al mundo. Lo usan nxLocal / nxMueble (11_) y las partes del anexo ----
    function nxBase(c) {
      const { put, basic, MX, MZ } = c;
      const T = { MX, MZ, cache: {}, basic, put: (m, x, y, z) => { m.position.set(MX + x, y, MZ + z); scene.add(m); return m; } };
      T.count = (k) => { ANEXO.stats[k] = (ANEXO.stats[k] || 0) + 1; };
      // colisión (coordenadas del mall); y0/y1 opcionales
      T.solid = (x0, x1, z0, z1, y0, y1) => { ANEXO.colls++; return solidY(MX + x0, MX + x1, MZ + z0, MZ + z1, y0, y1); };
      // caja de caricatura; o.ry gira; o.solid agrega colisión (con giro: el rectángulo que la envuelve)
      T.box = (w, h, d, col, x, y, z, o) => {
        o = o || {}; const m = box(w, h, d, col, MX + x, y, MZ + z, { ry: o.ry });
        if (o.solid) { const cs = Math.abs(Math.cos(o.ry || 0)), sn = Math.abs(Math.sin(o.ry || 0)), ex = (cs * w + sn * d) / 2, ez = (sn * w + cs * d) / 2; T.solid(x - ex, x + ex, z - ez, z + ez, o.y0, o.y1); }
        return m;
      };
      T.B = T.box;
      T.glass = (op) => { const k = 'g' + op; return T.cache[k] || (T.cache[k] = new THREE.MeshBasicMaterial({ color: 0xbfe6f2, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false })); };
      // letrero luminoso (plano con texto): css = color de fondo; ry = giro (la normal del plano es +Z girada ry)
      T.sign = (txt, w, h, css, x, y, z, ry) => {
        const k = 's' + txt + css, tx = T.cache[k] || (T.cache[k] = canvasTex(512, Math.max(64, Math.round(512 * h / w)), (g, cw, ch) => {
          const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, css); gr.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = css; g.fillRect(0, 0, cw, ch); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
          g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.strokeRect(5, 5, cw - 10, ch - 10);
          let fs = Math.round(ch * 0.62); g.font = '900 ' + fs + 'px "Arial Black",Impact,Arial,sans-serif'; while (g.measureText && g.measureText(txt).width > cw - 36 && fs > 14) { fs -= 2; g.font = '900 ' + fs + 'px "Arial Black",Impact,Arial,sans-serif'; }
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(txt, cw / 2 + 3, ch / 2 + 4); g.fillStyle = '#fff'; g.fillText(txt, cw / 2, ch / 2 + 1);
        }));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(0xffffff, { map: tx, side: THREE.DoubleSide, fog: false })); m.rotation.y = ry || 0; return T.put(m, x, y, z);
      };
      // luz puntual (tope ANEXO.MAXL para no pasarse: el «pool» las reparte, pero cada una cuesta)
      T.light = (x, y, z, col, inten, dist) => { if (ANEXO.lights >= ANEXO.MAXL) return null; ANEXO.lights++; const l = new THREE.PointLight(col, inten, dist || 20, 2); l.position.set(MX + x, y, MZ + z); scene.add(l); return l; };
      // gente: se suma a las del mundo (MALL.data.npcSpecs), que la trama crea al empezar a explorar
      T.npc = (sp, x, z) => {
        const SKc = [0xe0a074, 0xb9805a, 0xd9a07a, 0xc68a5c, 0xf0b090, 0xc98f7a], HRc = ['short', 'long', 'bun', 'ponytail', 'bald'], k = ANEXO.stats.gente = (ANEXO.stats.gente || 0) + 1;
        const o = Object.assign({ label: 'DEPENDIENTE', role: 'shop', shirt: [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][k % 4], pants: 0x2b2f3a, skin: SKc[k % 6], hair: HRc[k % 5], hairColor: 0x2a1c12 }, sp, { x: MX + x, z: MZ + z, y: sp.y || 0 });
        if (MALL.data) MALL.data.npcSpecs.push(o); return o;
      };
      // muro recto de (x0,z0) a (x1,z1): una caja girada; colisión = 1 caja si va alineado a un eje, o una hilera de bloques si es diagonal
      T.wall = (x0, z0, x1, z1, h, thick, col, o) => {
        o = o || {}; const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ang = -Math.atan2(dz, dx), y0 = o.y0 || 0;
        if (len < 0.05) return null;
        const m = box(len, h, thick, col, MX + (x0 + x1) / 2, y0 + h / 2, MZ + (z0 + z1) / 2, { ry: Math.abs(dz) < 1e-6 ? 0 : ang });
        if (o.solid === false) return m;
        const yb = o.y0 !== undefined ? { y0: o.y0, y1: o.y0 + h } : {};
        if (Math.abs(dz) < 1e-6 || Math.abs(dx) < 1e-6) T.solid(Math.min(x0, x1) - thick / 2, Math.max(x0, x1) + thick / 2, Math.min(z0, z1) - thick / 2, Math.max(z0, z1) + thick / 2, yb.y0, yb.y1);
        else { const n = Math.ceil(len / 0.8), s = thick / 2 + 0.35; for (let i = 0; i <= n; i++) { const x = x0 + dx * i / n, z = z0 + dz * i / n; T.solid(x - s, x + s, z - s, z + s, yb.y0, yb.y1); } }
        return m;
      };
      // 4 muros de un rectángulo con huecos: gaps = { s|n|w|e: [[a,b],...] } (s = lado de z menor, n = z mayor, w = x menor, e = x mayor; a,b a lo largo del lado) · no = lados que se omiten
      T.rectWalls = (x0, x1, z0, z1, o) => {
        o = o || {}; const h = o.h || 4.2, col = o.col || 0xdce6e6, gp = o.gaps || {}, no = o.no || [], th = 0.25;
        const side = (id, a0, a1, fixed, alongX) => { if (no.indexOf(id) >= 0) return; const gs = (gp[id] || []).slice().sort((p, q) => p[0] - q[0]); let cur = a0;
          const seg = (s, e) => { if (e - s > 0.05) alongX ? T.wall(s, fixed, e, fixed, h, th, col) : T.wall(fixed, s, fixed, e, h, th, col); };
          gs.forEach(([ga, gb]) => { seg(cur, Math.max(cur, ga)); cur = Math.max(cur, gb); }); seg(cur, a1); };
        side('s', x0, x1, z0, true); side('n', x0, x1, z1, true); side('w', z0, z1, x0, false); side('e', z0, z1, x1, false);
      };
      return T;
    }

    // arco de muro cilíndrico (una sola malla) entre dos ángulos, con colisión por bloques. a0 < a1 (grados). y0..y0+h. Devuelve la malla.
    function nxArcoMuro(T, cx, cz, r, a0, a1, h, thick, mt, o) {
      o = o || {}; const y0 = o.y0 || 0, len = ANEXO.rad(a1 - a0);
      if (len <= 0.001) return null;
      const g = new THREE.CylinderGeometry(r, r, h, Math.max(4, Math.ceil(len * r / 1.5)), 1, true, Math.PI / 2 - ANEXO.rad(a1), len);
      const m = new THREE.Mesh(g, mt); m.position.set(T.MX + cx, y0 + h / 2, T.MZ + cz); scene.add(m);
      if (o.solid !== false) { const n = Math.max(1, Math.ceil(len * r / 0.9)), s = thick / 2 + 0.35; for (let i = 0; i <= n; i++) { const a = ANEXO.rad(a0) + len * i / n; T.solid(cx + r * Math.cos(a) - s, cx + r * Math.cos(a) + s, cz + r * Math.sin(a) - s, cz + r * Math.sin(a) + s, o.y0, o.y0 !== undefined ? o.y0 + h : undefined); } }
      return m;
    }

    // palmera de plaza (tronco + 8 hojas caídas). Colisión pequeña en el tronco.
    function nxPalma(T, x, z, h) {
      h = h || 7.5; const tr = Toon.make(new THREE.CylinderGeometry(0.2, 0.32, h, 7), 0x7a5a3a, 0); tr.position.set(T.MX + x, h / 2, T.MZ + z); scene.add(tr);
      const g = new THREE.Group(); g.position.set(T.MX + x, h, T.MZ + z); scene.add(g);
      for (let k = 0; k < 8; k++) { const arm = new THREE.Group(); arm.rotation.y = k * Math.PI / 4 + (x * 0.7); const f = Toon.box(3.4, 0.07, 0.6, k % 2 ? 0x2f7a3a : 0x3f8f45, 0); f.position.set(1.6, -0.15, 0); f.rotation.z = -0.42; arm.add(f); g.add(arm); }
      const co = Toon.make(new THREE.SphereGeometry(0.34, 6, 5), 0x6a4a2a, 0); co.position.set(T.MX + x, h - 0.2, T.MZ + z); scene.add(co);
      T.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 3); T.count('palmeras');
    }
    // ============================================================
    //  v183 · «mejorar los objetos de los locales de planta baja».
    //  Antes: casi todo eran cajas (estante = 1 caja + cajitas, maniquí = 2 cilindros y una esfera, mesa = 1 tabla + 1 poste).
    //  Ahora cada objeto está armado con piezas con forma (tornos para botellas y jarrones, toros para anteojos y anillos, cilindros ahusados
    //  para patas, esferas achatadas para frutas/peluches, planos con textura para pantallas y menús…), pero con pocas mallas por objeto y
    //  con geometrías COMPARTIDAS (una sola BoxGeometry unitaria que se escala; un cilindro por cada relación radio-superior/radio-inferior),
    //  así el fusionador estático (StaticBatch) las junta igual que antes.
    //  Ejes del marco: u = a lo largo del frente (positivo hacia l = [dir.z, −dir.x]) · v = hacia el fondo (la pared de atrás está en v = D) · y = altura.
    //  Todo objeto «mira» hacia −v (hacia la puerta / el pasillo) salvo que se gire con ry.
    // ============================================================
    const NXP = { acero: 0xb8bcc4, aceroOsc: 0x5a5f68, negro: 0x14161a, blanco: 0xf4f0e6, madera: 0x8a5a32, maderaOsc: 0x5a3a1f, maderaCl: 0xc9a46a, crema: 0xe8dcc8, piel: 0xe0b894, oro: 0xe0b020, verde: 0x2a6a38, rosa: 0xd94a8a, azul: 0x2f6fd6 };
    const NXC6 = (i) => [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0xf4f0e6, 0x7a3aa8][((i % 6) + 6) % 6];
    const NXC8 = (i) => [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe0b020, 0xf4f0e6, 0x7a3aa8, 0x2a2a34, 0xd94a8a][((i % 8) + 8) % 8];

    // textura de canvas con caché → material sin luz (como los letreros). draw(g, w, h)
    function nxTex(T, key, w, h, draw) {
      const k = 'tx' + key; if (T.cache[k]) return T.cache[k];
      const tex = canvasTex(w, h, draw);
      return (T.cache[k] = T.basic(0xffffff, { map: tex, fog: false }));
    }

    // Marco de un local: (x, z) = punto del frente (coordenadas del mall) · dir = hacia dónde se interna. Devuelve B con las primitivas.
    function nxFrame(T, x, z, dir) {
      const alongZ = dir[1] !== 0, l = [dir[1], -dir[0]], G = T.cache.G || (T.cache.G = {});
      const geo = (k, f) => G[k] || (G[k] = f());
      const mt = (c) => Toon.mat(c), em = (c) => G['m' + c] || (G['m' + c] = T.basic(c, { fog: false }));
      const matOf = (c, o) => (o && o.em) ? em(c) : mt(c);
      const root = new THREE.Group(); root.position.set(T.MX + x, 0, T.MZ + z); root.rotation.y = Math.atan2(dir[0], dir[1]); scene.add(root);
      const rootSolid = (u, v, wu, dv, y0, y1) => { const px = x + l[0] * u + dir[0] * v, pz = z + l[1] * u + dir[1] * v, ex = (alongZ ? wu : dv) / 2, ez = (alongZ ? dv : wu) / 2; return T.solid(px - ex, px + ex, pz - ez, pz + ez, y0, y1); };
      const mk = (grp, solidFn) => {
        const B = {};
        const put = (m, u, y, v, o) => { m.position.set(u, y, v); if (o && (o.rx || o.ry || o.rz)) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); grp.add(m); return m; };
        // y = BASE (caja, cilindro, torno) · esfera y toro: y = CENTRO
        B.box = (w, h, d, col, u, yb, v, o) => { const m = new THREE.Mesh(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), matOf(col, o)); m.scale.set(w, h, d); return put(m, u, yb + h / 2, v, o); };
        B.glow = (w, h, d, col, u, yb, v, o) => B.box(w, h, d, col, u, yb, v, Object.assign({ em: true }, o));   // caja emisiva (sin luz real)
        B.cyl = (rt, rb, h, col, u, yb, v, o) => { const sg = (o && o.seg) || 8, k = 'c' + sg + '_' + (rt / rb).toFixed(3); const m = new THREE.Mesh(geo(k, () => new THREE.CylinderGeometry(rt / rb, 1, 1, sg)), matOf(col, o)); m.scale.set(rb, h, rb); return put(m, u, yb + h / 2, v, o); };
        B.sph = (r, col, u, yc, v, o) => { const sg = (o && o.seg) || 8, m = new THREE.Mesh(geo('s' + sg, () => new THREE.SphereGeometry(1, sg, Math.max(4, sg - 2))), matOf(col, o)), s = (o && o.s) || [1, 1, 1]; m.scale.set(r * s[0], r * s[1], r * s[2]); return put(m, u, yc, v, o); };
        B.lathe = (pts, col, u, yb, v, o) => { const sg = (o && o.seg) || 10, k = 'l' + sg + JSON.stringify(pts); const m = new THREE.Mesh(geo(k, () => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), sg)), matOf(col, o)); return put(m, u, yb, v, o); };
        B.tor = (R, r, col, u, yc, v, o) => { const k = 't' + (r / R).toFixed(3); const m = new THREE.Mesh(geo(k, () => new THREE.TorusGeometry(1, r / R, 6, 14)), matOf(col, o)); m.scale.set(R, R, R); return put(m, u, yc, v, o); };
        B.plane = (w, h, mat, u, yc, v, o) => { const m = new THREE.Mesh(geo('p', () => new THREE.PlaneGeometry(1, 1)), mat); m.scale.set(w, h, 1); return put(m, u, yc, v, o); };
        B.glass = (w, h, d, u, yb, v, op) => { const m = new THREE.Mesh(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), T.glass(op || 0.22)); m.scale.set(w, h, d); return put(m, u, yb + h / 2, v); };
        B.sub = (u, v, ry) => { const g = new THREE.Group(); g.position.set(u, 0, v); g.rotation.y = ry || 0; grp.add(g); const c = Math.cos(ry || 0), s = Math.sin(ry || 0), sw = Math.abs(s) > 0.5; return mk(g, (a, b, wa, db, y0, y1) => solidFn(u + a * c + b * s, v - a * s + b * c, sw ? db : wa, sw ? wa : db, y0, y1)); };
        B.solid = solidFn; B.add = (m) => grp.add(m);
        return B;
      };
      const B = mk(root, rootSolid);
      B.at = (u, v) => [x + l[0] * u + dir[0] * v, z + l[1] * u + dir[1] * v];
      B.T = T;
      return B;
    }

    const NXO = {};

    // ---------- gente de plástico ----------
    // maniquí de vitrina: base, poste, piernas (pantalón) o falda, torso con camisa, hombros, brazos, cuello y cabeza. h ≈ 1,75 m. o.falda = falda en vez de pantalón; o.ry = giro
    NXO.maniqui = (B, u, v, o) => {
      o = o || {}; const S = B.sub(u, v, o.ry === undefined ? 0 : o.ry), top = o.top || 0xc2342d, bot = o.bot || 0x2a2e3a, pel = o.pelo || 0x2a1c12, piel = 0xe6d8c4;
      S.cyl(0.3, 0.34, 0.04, 0x222226, 0, 0, 0, { seg: 12 });
      if (o.falda) { S.cyl(0.14, 0.26, 0.5, bot, 0, 0.72, 0, { seg: 10 }); S.cyl(0.035, 0.04, 0.72, piel, -0.07, 0.04, 0); S.cyl(0.035, 0.04, 0.72, piel, 0.07, 0.04, 0); }
      else { S.cyl(0.07, 0.085, 0.84, bot, -0.1, 0.04, 0, { seg: 6 }); S.cyl(0.07, 0.085, 0.84, bot, 0.1, 0.04, 0, { seg: 6 }); S.cyl(0.19, 0.2, 0.16, bot, 0, 0.8, 0, { seg: 10 }); }
      S.cyl(0.2, 0.15, 0.5, top, 0, 0.94, 0, { seg: 10 });                                   // torso (más ancho arriba)
      S.sph(0.2, top, 0, 1.44, 0, { s: [1.05, 0.3, 0.55], seg: 8 });                       // hombros
      S.cyl(0.045, 0.045, 0.1, piel, 0, 1.46, 0); S.sph(0.115, piel, 0, 1.68, 0, { s: [0.88, 1.1, 0.95] });   // cuello y cabeza
      if (o.pelo !== false) S.sph(0.12, pel, 0, 1.72, 0.025, { s: [0.96, 0.8, 1.0] });     // pelo
      S.cyl(0.04, 0.035, 0.5, top, -0.25, 0.94, 0, { rz: 0.1 }); S.cyl(0.04, 0.035, 0.5, top, 0.25, 0.94, 0, { rz: -0.1 });   // brazos (mangas)
      S.sph(0.04, piel, -0.285, 0.9, 0); S.sph(0.04, piel, 0.285, 0.9, 0);                    // manos
      if (!o.libre) B.solid(u, v, 0.6, 0.6);
    };

    // prenda en gancho: y = altura del gancho. Camiseta (cuerpo + 2 mangas + cuello); o.largo para vestido/abrigo; o.manga=false chaleco
    NXO.prenda = (S, u, y, v, col, o) => {
      o = o || {}; const w = o.w || 0.46, h = o.h || 0.6, ry = o.ry || 0;
      S.box(w, h, 0.055, col, u, y - h - 0.03, v, { ry });
      if (o.manga !== false) { const dx = (w / 2 + 0.07) * Math.cos(ry), dz = -(w / 2 + 0.07) * Math.sin(ry); S.box(0.2, 0.15, 0.055, col, u - dx, y - 0.2, v - dz, { rz: 0.7, ry }); S.box(0.2, 0.15, 0.055, col, u + dx, y - 0.2, v + dz, { rz: -0.7, ry }); }
    };

    // perchero redondo: poste, base en estrella (disco), aro y n prendas colgadas alrededor
    NXO.perchero = (B, u, v, n, c0, o) => {
      o = o || {}; const S = B.sub(u, v, 0), R = 0.46;
      S.cyl(0.02, 0.025, 1.5, NXP.acero, 0, 0, 0); S.cyl(0.26, 0.3, 0.04, NXP.aceroOsc, 0, 0, 0, { seg: 10 });
      S.tor(R, 0.014, NXP.acero, 0, 1.5, 0, { rx: Math.PI / 2 }); S.cyl(0.035, 0.035, 0.06, NXP.acero, 0, 1.5, 0);
      for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n; NXO.prenda(S.sub(Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), -a), 0, 1.5, 0, NXC8(c0 + k * 3 + (k % 2)), { w: 0.34, h: o.h || 0.55, ry: 0 }); }
      B.solid(u, v, 1.1, 1.1);
    };
    // riel de pared con prendas colgadas (largo w a lo largo de u, contra la pared del fondo)
    NXO.rielPared = (B, u, v, w, c0, o) => {
      o = o || {}; const n = Math.max(2, Math.floor(w / 0.42)), y = o.y || 1.75;
      B.cyl(0.015, 0.015, w, NXP.acero, u, y - w / 2, v, { rz: Math.PI / 2 });                // varilla (horizontal: la giramos sobre el eje z)
      B.box(0.04, 0.04, 0.35, NXP.aceroOsc, u - w / 2 + 0.05, y - 0.02, v + 0.15); B.box(0.04, 0.04, 0.35, NXP.aceroOsc, u + w / 2 - 0.05, y - 0.02, v + 0.15);
      for (let k = 0; k < n; k++) NXO.prenda(B, u - w / 2 + 0.2 + k * (w - 0.4) / Math.max(1, n - 1), y, v, NXC8(c0 + k + (k >> 2)), { w: 0.36, h: o.h || 0.62, ry: 0.0 });
    };

    // ---------- mostrador, caja, muebles ----------
    // caja registradora / punto de venta sobre una tapa a altura yb: pantalla táctil con brillo, lector de tarjeta, impresora de recibos
    NXO.pos = (B, u, yb, v, ry) => {
      const S = B.sub(u, v, ry || 0), pan = nxTex(B.T, 'pos', 128, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#12332a'); gr.addColorStop(1, '#1f7a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#9dffc8'; g.font = '700 16px Arial'; g.textAlign = 'left'; g.fillText('TOTAL', 8, 22); g.font = '900 30px Arial'; g.fillText('$ 0', 8, 58); g.fillStyle = 'rgba(255,255,255,.35)'; for (let q = 0; q < 4; q++) g.fillRect(8 + q * 29, 72, 24, 14); });
      S.box(0.36, 0.03, 0.3, NXP.negro, 0, yb, 0); S.cyl(0.03, 0.04, 0.2, NXP.aceroOsc, 0, yb + 0.03, 0.06);
      S.box(0.34, 0.24, 0.035, NXP.negro, 0, yb + 0.22, 0.06, { rx: -0.2 }); S.plane(0.3, 0.2, pan, 0, yb + 0.235, 0.0815, { rx: -0.2 });
      S.box(0.12, 0.03, 0.18, NXP.aceroOsc, 0.3, yb, -0.05, { rx: 0.35 }); S.box(0.14, 0.14, 0.14, 0xe8e8ec, -0.32, yb, 0.0);
    };
    // mostrador con tapa, zócalo, panel frontal de color y voladizo. u,v = centro · w a lo largo de u · d de fondo. o.col cuerpo, o.top tapa, o.acc panel
    NXO.mostrador = (B, u, v, w, d, o) => {
      o = o || {}; const col = o.col || NXP.maderaOsc, top = o.top || 0xe8dcc8, acc = o.acc || col;
      B.box(w, 0.1, d, 0x222226, u, 0, v);                                                  // zócalo oscuro
      B.box(w - 0.04, 0.9, d - 0.04, col, u, 0.1, v);
      B.box(w - 0.5, 0.5, 0.025, acc, u, 0.3, v - d / 2 - 0.0, { }); B.box(w - 0.4, 0.04, 0.03, NXP.oro, u, 0.8, v - d / 2 - 0.005);   // panel y moldura
      B.box(w + 0.08, 0.05, d + 0.16, top, u, 1.0, v - 0.04);                               // tapa con voladizo hacia el cliente
      if (o.solid !== false) B.solid(u, v, w + 0.08, d + 0.16);
    };
    // silla de local: asiento, respaldo, 4 patas. ry = giro (mira hacia −v)
    NXO.silla = (B, u, v, ry, col, o) => {
      o = o || {}; const S = B.sub(u, v, ry || 0), h = o.h || 0.45;
      S.box(0.42, 0.05, 0.42, col, 0, h, 0); S.box(0.42, 0.42, 0.04, col, 0, h + 0.05, 0.2);
      [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach((q) => S.cyl(0.016, 0.02, h, NXP.aceroOsc, q[0], 0, q[1], { seg: 5 }));
    };
    // taburete alto con asiento redondo, aro para los pies y 3 patas
    NXO.taburete = (B, u, v, col, h) => {
      h = h || 0.7; B.cyl(0.2, 0.2, 0.06, col, u, h - 0.06, v, { seg: 10 }); B.cyl(0.03, 0.03, h - 0.06, NXP.aceroOsc, u, 0, v, { seg: 6 });
      B.cyl(0.19, 0.19, 0.03, NXP.aceroOsc, u, 0, v, { seg: 10 }); B.tor(0.15, 0.012, NXP.acero, u, h * 0.4, v, { rx: Math.PI / 2 });
    };
    // mesa redonda de café: tapa, pie y base
    NXO.mesaRedonda = (B, u, v, r, col, h) => {
      h = h || 0.74; B.cyl(r, r, 0.04, col, u, h - 0.04, v, { seg: 14 }); B.cyl(0.04, 0.05, h - 0.04, NXP.aceroOsc, u, 0.03, v, { seg: 6 }); B.cyl(0.26, 0.3, 0.03, NXP.aceroOsc, u, 0, v, { seg: 10 });
      B.solid(u, v, r * 2, r * 2);
    };
    // mesa rectangular con 4 patas (o.h altura, o.col tapa). Con colisión.
    NXO.mesa = (B, u, v, w, d, col, o) => {
      o = o || {}; const h = o.h || 0.8;
      B.box(w, 0.05, d, col, u, h - 0.05, v); B.box(w - 0.12, 0.08, d - 0.12, NXP.maderaOsc, u, h - 0.13, v);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => B.cyl(0.03, 0.04, h - 0.05, NXP.maderaOsc, u + q[0] * (w / 2 - 0.08), 0, v + q[1] * (d / 2 - 0.08), { seg: 5 }));
      if (o.solid !== false) B.solid(u, v, w, d);
    };
    // banco / puf redondo tapizado
    NXO.puf = (B, u, v, col) => { B.cyl(0.26, 0.29, 0.38, col, u, 0.04, v, { seg: 10 }); B.cyl(0.27, 0.27, 0.04, 0xe8dcc8, u, 0.42, v, { seg: 10 }); B.cyl(0.3, 0.3, 0.04, 0x222226, u, 0, v, { seg: 10 }); B.solid(u, v, 0.6, 0.6, 0, 0.6); };
    // sillón: asiento, respaldo y brazos (mira hacia −v por defecto)
    NXO.sillon = (B, u, v, ry, col) => {
      const S = B.sub(u, v, ry || 0);
      S.box(0.9, 0.2, 0.85, col, 0, 0.14, 0); S.box(0.9, 0.55, 0.2, col, 0, 0.3, 0.33); S.box(0.16, 0.34, 0.85, col, -0.43, 0.14, 0); S.box(0.16, 0.34, 0.85, col, 0.43, 0.14, 0);
      S.box(0.62, 0.1, 0.55, 0xe8dcc8, 0, 0.34, -0.05); [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]].forEach((q) => S.cyl(0.03, 0.04, 0.14, NXP.maderaOsc, q[0], 0, q[1], { seg: 5 }));
      B.solid(u, v, 1.0, 1.0, 0, 1.0);
    };
    // planta en maceta: maceta de torno, tierra, hojas (esferas aplastadas) y flores; h = alto total aprox.
    NXO.planta = (B, u, v, h, o) => {
      o = o || {}; h = h || 1.1; const S = B.sub(u, v, 0), n = 6;
      S.lathe([[0.001, 0], [0.15, 0], [0.2, 0.32], [0.23, 0.35], [0.2, 0.35], [0.001, 0.3]], o.pot || 0xa4502e, 0, 0, 0, { seg: 9 }); S.cyl(0.19, 0.19, 0.02, 0x3a2a1a, 0, 0.33, 0, { seg: 9 });
      S.cyl(0.012, 0.02, h - 0.3, 0x4a6a32, 0, 0.34, 0, { seg: 5 });
      for (let k = 0; k < n; k++) { const a = k * 2.4; S.sph(0.2, k % 2 ? 0x2f7a3a : 0x3f8f45, Math.cos(a) * 0.18, h - 0.2 + (k % 3) * 0.1 - 0.15, Math.sin(a) * 0.18, { s: [0.7, 1.0, 0.5], ry: -a, rz: 0.5 }); }
      S.sph(0.17, 0x2a6a38, 0, h, 0, { s: [1, 0.8, 1] });
      if (o.flores) for (let k = 0; k < 3; k++) S.sph(0.05, [0xd94a8a, 0xf2c230, 0xf4f0e6][k], Math.cos(k * 2.1) * 0.14, h + 0.1 + (k % 2) * 0.06, Math.sin(k * 2.1) * 0.14);
      if (o.solid !== false) B.solid(u, v, 0.5, 0.5);
    };
    // lámpara colgante: cable, pantalla cónica y foco emisivo (no suma luz real)
    NXO.colgante = (B, u, y, v, H, col) => {
      B.cyl(0.006, 0.006, H - y, 0x222226, u, y, v, { seg: 4 }); B.cyl(0.06, 0.24, 0.22, col, u, y - 0.22, v, { seg: 10 }); B.sph(0.07, 0xfff1c8, u, y - 0.2, v, { em: true });
    };
    // riel de luces en el techo con focos orientables (H = altura del techo; w a lo largo de u)
    NXO.riel = (B, u, v, w, H, n) => {
      n = n || Math.max(2, Math.floor(w / 1.2)); B.box(w, 0.04, 0.07, 0x222226, u, H - 0.2, v);
      for (let k = 0; k < n; k++) { const uu = u - w / 2 + (k + 0.5) * w / n; B.cyl(0.04, 0.06, 0.16, NXP.negro, uu, H - 0.4, v, { rx: 0.5, seg: 6 }); B.cyl(0.035, 0.035, 0.012, 0xfff1c8, uu, H - 0.485, v - 0.05, { rx: 0.5, seg: 6, em: true }); }
    };
    // cuadro / póster en la pared: marco + lámina de color con una figura simple. kind = tema del dibujo
    NXO.cuadro = (B, u, y, v, w, h, mat, ry) => {
      B.box(w + 0.08, h + 0.08, 0.04, 0x2a2a30, u, y - 0.04, v - 0.0, { ry: ry || 0 }); B.plane(w, h, mat, u, y + h / 2, v - 0.025, { ry: Math.PI + (ry || 0) });
    };
    // espejo de pared con marco
    NXO.espejo = (B, u, y, v, w, h) => { B.box(w + 0.1, h + 0.1, 0.05, NXP.maderaCl, u, y, v); B.box(w, h, 0.02, 0xcfe4ee, u, y + 0.05, v - 0.026, { em: true }); B.box(w * 0.3, h * 0.9, 0.01, 0xf4fbff, u - w * 0.22, y + 0.05 + h * 0.05, v - 0.04, { em: true, rz: 0.3 }); };
    // alfombra con borde
    NXO.alfombra = (B, u, v, w, d, col, bor) => { B.box(w, 0.012, d, bor || 0x2a2a34, u, 0.04, v); B.box(w - 0.2, 0.016, d - 0.2, col, u, 0.04, v); };
    // canasta de compras (cesta con asa) y pila
    NXO.canasta = (B, u, yb, v, col) => { B.box(0.4, 0.2, 0.28, col, u, yb, v); B.box(0.36, 0.02, 0.24, NXP.negro, u, yb + 0.2, v); B.tor(0.17, 0.012, NXP.aceroOsc, u, yb + 0.26, v, { s: 1 }); };
    // etiqueta de precio (cartelito) frente a un producto
    NXO.precio = (B, u, y, v, ry) => { B.box(0.1, 0.06, 0.012, 0xffe14a, u, y, v, { ry: ry || 0 }); };

    // ---------- productos (S = marco o sub-marco; x, y = tope del estante, z = profundidad) ----------
    const NXBOT = [[0.0001, 0], [0.045, 0], [0.05, 0.02], [0.05, 0.16], [0.03, 0.21], [0.026, 0.25], [0.0001, 0.25]];
    const NXJAR = [[0.0001, 0], [0.055, 0], [0.06, 0.01], [0.06, 0.1], [0.05, 0.11], [0.0001, 0.11]];
    const NXVASO = [[0.0001, 0], [0.09, 0], [0.13, 0.12], [0.14, 0.26], [0.1, 0.32], [0.05, 0.36], [0.06, 0.4], [0.0001, 0.4]];
    NXO.botella = (S, x, y, z, k) => { S.lathe(NXBOT, [0x7a4a1a, 0xd9a02a, 0xf4f6f8, 0x3a8fd6, 0x3fb06a][k % 5], x, y, z, { seg: 7 }); S.cyl(0.026, 0.026, 0.04, k % 2 ? 0xf4f6f8 : 0x1f6f3a, x, y + 0.25, z, { seg: 7 }); };
    NXO.tarro = (S, x, y, z, k) => { S.lathe(NXJAR, NXC8(k + 1), x, y, z, { seg: 7 }); };
    NXO.caja = (S, x, y, z, k) => { S.box(0.16, 0.22, 0.1, NXC8(k), x, y, z); };
    NXO.lata = (S, x, y, z, k) => { S.cyl(0.04, 0.04, 0.12, NXC8(k), x, y, z, { seg: 7 }); };
    NXO.libro = (S, x, y, z, k, w) => { const c = [0x2f6fd6, 0x8a2a1a, 0x1f8f4e, 0xe0b020, 0x3a2a4a, 0xd9482b, 0x1f4f7a, 0xe8dcc8][k % 8]; w = w || (0.035 + 0.01 * (k % 4)); S.box(w, 0.2 + 0.03 * ((k * 5) % 4), 0.15, c, x, y, z); };
    // zapato deportivo (suela blanca, capellada de color, puntera, lengüeta, cordones, talón). ry = giro; (x, y, z) = apoyo
    NXO.zapatilla = (S, x, y, z, col, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.3, 0.04, 0.11, 0xf4f0e6, 0, y, 0); T2.box(0.16, 0.1, 0.1, col, 0.06, y + 0.04, 0); T2.sph(0.06, col, -0.07, y + 0.07, 0, { s: [1.4, 0.7, 0.95], seg: 6 });
    };
    // zapato de vestir / tacón (suela fina, cuerpo, taco)
    NXO.tacon = (S, x, y, z, col, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.24, 0.02, 0.075, col, 0, y + 0.07, 0); T2.box(0.12, 0.07, 0.07, col, 0.05, y + 0.09, 0, { rz: -0.2 }); T2.cyl(0.012, 0.016, 0.08, 0x222226, 0.1, y, 0, { seg: 5 });
    };
    // caja de zapatos con tapa y franja
    NXO.cajaZapatos = (S, x, y, z, col, ry) => { S.box(0.34, 0.12, 0.2, col, x, y, z, { ry: ry || 0 }); S.box(0.35, 0.03, 0.21, 0xf4f0e6, x, y + 0.12, z, { ry: ry || 0 }); };
    // oso de peluche (esferas): cuerpo, cabeza, hocico, nariz, orejas, brazos y patas. s = escala
    NXO.oso = (B, u, v, s, col, ry, solid) => {
      s = s || 1; const S = B.sub(u, v, ry || 0), cl = 0xe8d4b0;
      S.sph(0.2 * s, col, 0, 0.3 * s, 0, { s: [1, 1.1, 0.9] }); S.sph(0.13 * s, cl, 0, 0.28 * s, -0.1 * s, { s: [1, 1.1, 0.5] });
      S.sph(0.16 * s, col, 0, 0.68 * s, 0, {}); S.sph(0.07 * s, cl, 0, 0.64 * s, -0.12 * s, { s: [1, 0.8, 0.8] }); S.sph(0.025 * s, 0x14161a, 0, 0.66 * s, -0.19 * s);
      S.sph(0.06 * s, col, -0.12 * s, 0.82 * s, 0); S.sph(0.06 * s, col, 0.12 * s, 0.82 * s, 0); S.sph(0.018 * s, 0x14161a, -0.06 * s, 0.72 * s, -0.14 * s); S.sph(0.018 * s, 0x14161a, 0.06 * s, 0.72 * s, -0.14 * s);
      S.sph(0.075 * s, col, -0.24 * s, 0.3 * s, -0.04 * s, { s: [0.8, 1.3, 0.9] }); S.sph(0.075 * s, col, 0.24 * s, 0.3 * s, -0.04 * s, { s: [0.8, 1.3, 0.9] });
      S.sph(0.09 * s, col, -0.12 * s, 0.07 * s, -0.08 * s, { s: [1, 0.8, 1.3] }); S.sph(0.09 * s, col, 0.12 * s, 0.07 * s, -0.08 * s, { s: [1, 0.8, 1.3] });
      if (solid) B.solid(u, v, 0.5 * s, 0.5 * s, 0, 1);
    };
    // osito simple (4 mallas) para estantes: cuerpo, cabeza y 2 orejas
    NXO.osito = (S, x, y, z, col) => { S.sph(0.1, col, x, y + 0.1, z, { s: [1, 1.1, 0.9], seg: 6 }); S.sph(0.075, col, x, y + 0.26, z, { seg: 6 }); S.sph(0.03, col, x - 0.06, y + 0.32, z, { seg: 5 }); S.sph(0.03, col, x + 0.06, y + 0.32, z, { seg: 5 }); };
    // laptop abierta: base, teclado, pantalla inclinada con brillo
    NXO.laptop = (S, x, y, z, mat, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.34, 0.016, 0.24, NXP.acero, 0, y, 0); T2.box(0.28, 0.004, 0.1, 0x2a2e36, 0, y + 0.016, -0.03); T2.box(0.12, 0.002, 0.06, 0x8a8f98, 0, y + 0.016, 0.07);
      T2.box(0.34, 0.23, 0.012, NXP.acero, 0, y + 0.01, 0.11, { rx: 0.3 }); T2.plane(0.3, 0.2, mat, 0, y + 0.12, 0.0935, { ry: Math.PI, rx: 0.3 });
    };
    // teléfono sobre soporte inclinado (varios tamaños de pantalla brillante)
    NXO.telefono = (S, x, y, z, mat, ry) => {
      const T2 = S.sub(x, z, ry || 0); T2.box(0.1, 0.012, 0.1, NXP.aceroOsc, 0, y, 0); T2.box(0.075, 0.15, 0.01, NXP.negro, 0, y + 0.02, 0.01, { rx: 0.35 }); T2.plane(0.065, 0.13, mat, 0, y + 0.095, -0.0095, { ry: Math.PI, rx: 0.35 });
    };
    // televisor de pared/soporte: marco negro, pantalla con textura, pie
    NXO.tv = (B, u, yb, v, w, h, mat, pie) => {
      B.box(w + 0.06, h + 0.06, 0.06, NXP.negro, u, yb, v); B.plane(w, h, mat, u, yb + h / 2 + 0.03, v - 0.032, { ry: Math.PI });
      if (pie) { B.box(0.5, 0.03, 0.28, NXP.negro, u, 0, v); B.cyl(0.03, 0.04, yb, NXP.aceroOsc, u, 0.03, v + 0.0); }
    };
    // pantalla de fondo (degradado con onda) — dos variantes cacheadas
    NXO.matPantalla = (T, k) => nxTex(T, 'scr' + (k % 3), 128, 80, (g, w, h) => {
      const c = [['#0a1a4a', '#2fd0ff', '#ff4fd8'], ['#2a0a3a', '#ff8a3a', '#ffe14a'], ['#06281a', '#34e0a0', '#7dff6a']][k % 3], gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = c[2]; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h * 0.6 + Math.sin(x / 14 + k) * h * 0.14; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(w * 0.78, h * 0.25, h * 0.1, 0, 7); g.fill();
    });
    // anteojos de frente: 2 aros (toro), puente; col del armazón; sol = lentes oscuros llenos
    NXO.anteojos = (S, x, y, z, col, sol) => {
      if (sol) { S.cyl(0.05, 0.05, 0.01, col, x - 0.07, y - 0.05, z, { rx: Math.PI / 2, seg: 7 }); S.cyl(0.05, 0.05, 0.01, col, x + 0.07, y - 0.05, z, { rx: Math.PI / 2, seg: 7 }); }
      else { S.tor(0.05, 0.008, col, x - 0.07, y, z, {}); S.tor(0.05, 0.008, col, x + 0.07, y, z, {}); }
    };
    // helado: cucurucho (cono) + 1 a 3 bolas de colores
    NXO.cono = (S, x, y, z, cols) => {
      S.cyl(0.001, 0.035, 0.12, 0xd9a24a, x, y, z, { seg: 8 }); S.cyl(0.036, 0.036, 0.006, 0xb8803a, x, y + 0.112, z, { seg: 8 });
      cols.forEach((c, k) => S.sph(0.04 - k * 0.004, c, x, y + 0.16 + k * 0.065, z, { s: [1, 0.95, 1] }));
    };
    // taza con plato y café
    NXO.taza = (S, x, y, z, col) => { S.cyl(0.05, 0.05, 0.012, 0xf4f0e6, x, y, z, { seg: 7 }); S.cyl(0.032, 0.026, 0.06, col || 0xf4f0e6, x, y + 0.012, z, { seg: 7 }); };
    // pastel con cobertura y cereza; dona: toro de colores
    NXO.pastel = (S, x, y, z, col, top) => { S.cyl(0.085, 0.09, 0.07, col, x, y, z, { seg: 10 }); S.cyl(0.087, 0.087, 0.012, top, x, y + 0.07, z, { seg: 10 }); };
    NXO.dona = (S, x, y, z, col) => { S.tor(0.04, 0.02, col, x, y + 0.022, z, { rx: Math.PI / 2 }); };
    NXO.croissant = (S, x, y, z, ry) => { S.sph(0.05, 0xd9a24a, x, y + 0.035, z, { s: [1.5, 0.7, 0.8], ry: ry || 0 }); };
    // jarrón de torno con flores
    NXO.jarron = (S, x, y, z, col, flores) => { S.lathe(NXVASO, col, x, y, z, { seg: 9 }); for (let k = 0; k < Math.min(3, flores || 3); k++) { const a = k * 2.1; S.sph(0.045, [0xd94a8a, 0xf2c230, 0xf4f0e6, 0xc2342d][k % 4], x + Math.cos(a) * 0.1, y + 0.68, z + Math.sin(a) * 0.1); } };
    // caja de regalo con moño en cruz
    NXO.regalo = (S, x, y, z, col, cinta, s) => { s = s || 1; S.box(0.22 * s, 0.18 * s, 0.22 * s, col, x, y, z); S.box(0.226 * s, 0.18 * s, 0.04 * s, cinta, x, y, z); S.box(0.04 * s, 0.182 * s, 0.226 * s, cinta, x, y, z); if (s >= 1.2) S.sph(0.04 * s, cinta, x, y + 0.2 * s, z, { s: [1.4, 0.7, 0.7] }); };
    // vela en vaso con llama emisiva
    NXO.vela = (S, x, y, z, col) => { S.cyl(0.04, 0.036, 0.09, col, x, y, z, { seg: 8 }); S.sph(0.012, 0xffd25a, x, y + 0.125, z, { em: true, s: [0.8, 1.6, 0.8] }); };
    // globo terráqueo con aro y pie
    NXO.globo = (B, u, yb, v) => { B.cyl(0.1, 0.12, 0.03, NXP.maderaOsc, u, yb, v, { seg: 8 }); B.cyl(0.012, 0.012, 0.22, NXP.oro, u, yb + 0.03, v, { seg: 5 }); B.sph(0.16, 0x2f6fd6, u, yb + 0.31, v, { seg: 10 }); B.sph(0.162, 0x3f8f45, u - 0.03, yb + 0.33, v - 0.02, { s: [0.6, 0.7, 0.4], seg: 7 }); B.tor(0.19, 0.008, NXP.oro, u, yb + 0.31, v, { ry: 1.2 }); };
    // banco de entrenamiento/par de mancuernas
    NXO.mancuerna = (S, x, y, z, kg) => { const r = 0.05 + kg * 0.004; S.cyl(0.014, 0.014, 0.24, NXP.aceroOsc, x, y - 0.12, z, { rz: Math.PI / 2, seg: 5 }); S.cyl(r, r, 0.04, NXP.negro, x - 0.1, y - 0.02, z, { rz: Math.PI / 2, seg: 8 }); S.cyl(r, r, 0.04, NXP.negro, x + 0.1, y - 0.02, z, { rz: Math.PI / 2, seg: 8 }); };
    NXO.pelota = (S, x, y, z, k) => { const c = [0xe8dcc8, 0xe08a1e, 0xc2342d, 0x2f6fd6][k % 4]; S.sph(0.11, c, x, y + 0.11, z, { seg: 8 }); if (k % 4 === 1) { S.tor(0.11, 0.004, 0x222226, x, y + 0.11, z, {}); S.tor(0.11, 0.004, 0x222226, x, y + 0.11, z, { ry: Math.PI / 2 }); } else if (k % 4 === 0) { S.sph(0.04, 0x14161a, x, y + 0.2, z - 0.05, { s: [1, 0.4, 1] }); } };
    // rollo de yoga (cilindro acostado)
    NXO.yoga = (S, x, y, z, col) => S.cyl(0.075, 0.075, 0.6, col, x, y, z, { rx: Math.PI / 2, seg: 8 });
    // ============================================================
    //  v183 · nxLocal (11_) hace la estructura (piso, techo, paredes, vitrina, puerta, letrero) y llama a nxInterior(T, o) para lo de adentro.
    //  Reglas de espacio que respeta cada rubro (las pruebas del anexo las comprueban caminando):
    //   · la puerta y el pasillo del medio quedan libres: |u − du| < 1,15 m hasta el fondo (los muebles se reparten a los lados: c.spots)
    //   · la caja (mostrador + dependiente detrás) ocupa una esquina sobre el lado c.side; c.inCash(u, v) dice si un punto cae en esa zona
    //   · estantes de pared: c.back (fondo), c.sides (laterales; solo si W ≥ 7 y fuera de la zona de caja)
    //  Costo: ~70-170 mallas por local (geometrías compartidas; el fusionador las junta por material). Colisión: solo mostradores, estantes, mesas y muebles grandes.
    // ============================================================
    const NXSLOGAN = { cloth: 'NUEVA COLECCIÓN', sport: 'RENDIMIENTO', tech: 'LO ÚLTIMO EN TECNOLOGÍA', books: 'LEER ES VIVIR', toys: 'DIVERSIÓN GARANTIZADA', cafe: 'CAFÉ DE ORIGEN · COLOMBIA', ice: 'HELADOS ARTESANALES', pharm: 'SALUD Y BIENESTAR', jewel: 'ORO 18 K · PLATA 925', optics: 'CUIDAMOS TU VISTA', shoes: 'CALZADO PARA TODOS', shop: 'REGALOS Y DETALLES' };

    // ---------- objetos de rubro ----------
    // estante de pared o góndola: fondo, laterales, zócalo, tapa y n baldas con productos. (u, v) = centro · w a lo largo · h alto · d fondo · ry giro (el frente mira a −z local)
    NXO.estante = (B, u, v, w, h, d, ry, rows, prod, o) => {
      o = o || {}; const S = B.sub(u, v, ry), fr = o.col || 0x8a7a68, bk = o.back || 0xc9bfa8, pit = (o.pitch || 0.22) * 1.3, per = Math.max(1, Math.floor((w - 0.2) / pit));
      S.box(w, h, 0.03, bk, 0, 0, d / 2 - 0.015); S.box(0.05, h, d, fr, -w / 2 + 0.025, 0, 0); S.box(0.05, h, d, fr, w / 2 - 0.025, 0, 0);
      S.box(w, 0.1, d, 0x2a2a30, 0, 0, 0); S.box(w, 0.05, d, fr, 0, h - 0.05, 0);
      for (let r = 0; r < rows; r++) {
        const y = 0.1 + r * (h - 0.15) / rows; if (r) S.box(w - 0.1, 0.03, d - 0.04, fr, 0, y, 0);
        if (prod) for (let k = 0; k < per; k++) prod(S, -w / 2 + 0.1 + (k + 0.5) * (w - 0.2) / per, y + (r ? 0.03 : 0), 0.0, k + r * 5 + (o.seed || 0), r, (w - 0.2) / per);
      }
      S.solid(0, 0, w, d, 0, o.solidH || undefined); return S;
    };
    // góndola de dos caras al centro (productos por los dos lados)
    NXO.gondola = (B, u, v, w, h, ry, rows, prod, o) => {
      o = o || {}; const S = B.sub(u, v, ry), fr = o.col || 0xcfd4da, pit = (o.pitch || 0.22) * 1.3, per = Math.max(1, Math.floor((w - 0.2) / pit));
      S.box(w, h, 0.04, 0xe8e0d0, 0, 0, 0); S.box(0.05, h, 0.6, fr, -w / 2 + 0.025, 0, 0); S.box(0.05, h, 0.6, fr, w / 2 - 0.025, 0, 0); S.box(w, 0.1, 0.6, 0x2a2a30, 0, 0, 0); S.box(w, 0.04, 0.6, fr, 0, h - 0.04, 0);
      for (let r = 0; r < rows; r++) {
        const y = 0.1 + r * (h - 0.14) / rows; if (r) { S.box(w - 0.1, 0.03, 0.28, fr, 0, y, -0.16); S.box(w - 0.1, 0.03, 0.28, fr, 0, y, 0.16); }
        if (prod) for (let k = 0; k < per; k++) { const x = -w / 2 + 0.1 + (k + 0.5) * (w - 0.2) / per; prod(S, x, y + (r ? 0.03 : 0), -0.16, k + r * 5, r); prod(S.sub(0, 0, Math.PI), -x, y + (r ? 0.03 : 0), -0.16, k + r * 5 + 2, r); }
      }
      S.solid(0, 0, w, 0.6); return S;
    };
    // pila de ropa doblada (3-4 cajas finas de colores) · cesta de bolsas
    NXO.pila = (S, x, y, z, k) => { const n = 3 + (k % 2); for (let q = 0; q < n; q++) S.box(0.3, 0.055, 0.26, NXC8(k + q * 2 + (q > 1 ? 1 : 0)), x + ((q % 2) ? 0.006 : -0.006), y + q * 0.056, z); };
    // autito de juguete: carrocería, cabina de vidrio y 4 ruedas
    NXO.coche = (S, x, y, z, col, ry) => { const T2 = S.sub(x, z, ry || 0); T2.box(0.2, 0.05, 0.1, col, 0, y + 0.03, 0); T2.box(0.1, 0.045, 0.085, 0xbfe6f2, -0.01, y + 0.08, 0); [[-0.065, -0.05], [0.065, -0.05], [-0.065, 0.05], [0.065, 0.05]].forEach((q) => T2.cyl(0.026, 0.026, 0.02, 0x14161a, q[0], y + 0.02, q[1] * 1.05, { rx: Math.PI / 2, seg: 6 })); };
    // cubo de letras (juguete) y pirámide de cubos
    NXO.cubo = (S, x, y, z, k, s) => { s = s || 0.16; S.box(s, s, s, NXC8(k + 1), x, y, z, { ry: (k % 3) * 0.3 }); S.box(s * 0.55, s * 0.55, 0.004 + s, 0xf4f0e6, x, y + s * 0.22, z, { ry: (k % 3) * 0.3 }); };
    // casita de muñecas: cuerpo, techo a dos aguas (2 tablas), puerta y ventanas
    NXO.casita = (B, u, v, ry) => {
      const S = B.sub(u, v, ry || 0);
      S.box(0.9, 0.55, 0.5, 0xf2c230, 0, 0.0, 0); S.box(0.54, 0.05, 0.56, 0xc2342d, -0.22, 0.58, 0, { rz: 0.55 }); S.box(0.54, 0.05, 0.56, 0xc2342d, 0.22, 0.58, 0, { rz: -0.55 });
      S.box(0.14, 0.26, 0.02, 0x6a3a1a, 0, 0, -0.26); S.box(0.14, 0.14, 0.02, 0xbfe6f2, -0.3, 0.28, -0.26); S.box(0.14, 0.14, 0.02, 0xbfe6f2, 0.3, 0.28, -0.26); S.box(0.04, 0.14, 0.04, 0x6a3a1a, 0.3, 0.74, 0);
      B.solid(u, v, 1.0, 0.6, 0, 1.2);
    };
    // manojo de globos atados a un pesito (n globos de colores, cuerdas finas)
    NXO.globos = (B, u, v, n, h) => {
      h = h || 2.2; B.cyl(0.07, 0.08, 0.06, 0x2a2a34, u, 0, v, { seg: 8 });
      for (let k = 0; k < n; k++) { const a = k * 2.4, r = 0.12 + (k % 3) * 0.1, hh = h + (k % 3) * 0.2; B.cyl(0.003, 0.003, hh - 0.2, 0xf4f0e6, u + Math.cos(a) * r * 0.5, 0.06, v + Math.sin(a) * r * 0.5, { seg: 3, rz: Math.cos(a) * 0.06, rx: Math.sin(a) * 0.06 }); B.sph(0.17, NXC8(k * 3 + 1), u + Math.cos(a) * r, hh, v + Math.sin(a) * r, { s: [1, 1.2, 1] }); }
    };
    // busto de terciopelo con collar (arco de oro + dije)
    NXO.busto = (S, x, y, z, col) => { S.lathe([[0.0001, 0], [0.07, 0], [0.07, 0.02], [0.03, 0.04], [0.035, 0.08], [0.085, 0.14], [0.1, 0.19], [0.0001, 0.2]], col || 0x14161a, x, y, z, { seg: 8 }); S.tor(0.06, 0.004, NXP.oro, x, y + 0.14, z - 0.01, { rx: 1.2 }); S.sph(0.014, 0xc2342d, x, y + 0.095, z - 0.058); };
    // reloj sobre almohadilla: correa (toro), esfera, corona
    NXO.reloj = (S, x, y, z, col) => { S.cyl(0.035, 0.035, 0.05, 0x2a2030, x, y, z, { seg: 8 }); S.tor(0.028, 0.008, col || 0x5a3a1f, x, y + 0.06, z, { rx: Math.PI / 2 }); S.cyl(0.026, 0.026, 0.012, NXP.oro, x, y + 0.05, z - 0.0, { seg: 8 }); S.cyl(0.02, 0.02, 0.004, 0xf4f0e6, x, y + 0.062, z, { seg: 8 }); };
    // anillo sobre cojín con piedra
    NXO.anillo = (S, x, y, z, gem) => { S.cyl(0.04, 0.045, 0.04, 0x7a1f2a, x, y, z, { seg: 8 }); S.tor(0.016, 0.003, NXP.oro, x, y + 0.055, z, { }); S.sph(0.009, gem || 0x7dd6ff, x, y + 0.075, z, { seg: 6 }); };
    // vitrina-mostrador de vidrio: base, tapa de vidrio y marco; fn(S, ytop) pone la mercadería dentro
    NXO.vitrina = (B, u, v, w, d, ry, col, fn, hgl) => {
      hgl = hgl || 0.24; const S = B.sub(u, v, ry || 0);
      S.box(w, 0.1, d, 0x222226, 0, 0, 0); S.box(w - 0.04, 0.82, d - 0.04, col, 0, 0.1, 0); S.box(w, 0.04, d, NXP.oro, 0, 0.92, 0);
      S.box(w - 0.1, 0.02, d - 0.1, 0x14161a, 0, 0.96, 0);                                   // terciopelo
      if (fn) fn(S, 0.98, w, d); S.glass(w - 0.04, hgl, d - 0.04, 0, 0.96, 0, 0.2);
      S.box(0.03, hgl, 0.03, NXP.oro, -w / 2 + 0.02, 0.96, -d / 2 + 0.02); S.box(0.03, hgl, 0.03, NXP.oro, w / 2 - 0.02, 0.96, -d / 2 + 0.02); S.box(0.03, hgl, 0.03, NXP.oro, -w / 2 + 0.02, 0.96, d / 2 - 0.02); S.box(0.03, hgl, 0.03, NXP.oro, w / 2 - 0.02, 0.96, d / 2 - 0.02);
      S.solid(0, 0, w, d); return S;
    };
    // probador: 3 paneles, cortina de color, espejo y banquito. (u, v) centro · mira a −v
    NXO.probador = (B, u, v, col, ry) => {
      const S = B.sub(u, v, ry || 0);
      S.box(0.04, 2.1, 1.2, 0xe3d8c2, -0.6, 0, 0); S.box(0.04, 2.1, 1.2, 0xe3d8c2, 0.6, 0, 0); S.box(1.24, 2.1, 0.04, 0xe3d8c2, 0, 0, 0.58); S.box(1.28, 0.08, 1.24, 0x2a2a34, 0, 2.1, 0);
      S.box(0.6, 1.9, 0.03, col, -0.3, 0.1, -0.58, { ry: 0.0 }); S.box(0.04, 1.9, 0.04, NXP.acero, 0, 0.1, -0.58); S.box(0.5, 0.04, 0.03, NXP.acero, -0.3, 2.0, -0.58);   // cortina entreabierta
      NXO.espejo(S, 0, 0.7, 0.55, 0.5, 1.0); S.box(0.4, 0.04, 0.3, NXP.maderaCl, 0.3, 0.42, 0.38); S.box(0.04, 0.4, 0.04, NXP.maderaOsc, 0.3, 0, 0.38);
      B.solid(u, v, 1.3, 1.3);
    };
    // máquina de espresso: cuerpo de acero, 2 grupos con portafiltros, bandeja de goteo, varilla de vapor, manómetro y tazas encima
    NXO.cafetera = (B, u, yb, v) => {
      const S = B.sub(u, v, 0);
      S.box(0.75, 0.04, 0.5, 0x222226, 0, yb, 0); S.box(0.7, 0.36, 0.46, NXP.acero, 0, yb + 0.04, 0); S.box(0.72, 0.03, 0.48, NXP.aceroOsc, 0, yb + 0.4, 0);
      for (let k = 0; k < 2; k++) { const x = -0.17 + k * 0.34; S.cyl(0.05, 0.055, 0.06, NXP.aceroOsc, x, yb + 0.06, -0.26, { seg: 8 }); S.cyl(0.012, 0.012, 0.16, NXP.negro, x, yb + 0.1, -0.35, { rx: Math.PI / 2, seg: 5 }); S.box(0.09, 0.012, 0.09, NXP.aceroOsc, x, yb + 0.04, -0.22); S.sph(0.04, 0xf4f0e6, x, yb + 0.1, -0.26, { s: [1, 0.5, 1] }); }
      S.cyl(0.008, 0.008, 0.3, NXP.acero, 0.33, yb + 0.1, -0.2, { rx: 0.0, seg: 4 }); S.sph(0.04, 0xf4f0e6, 0, yb + 0.3, -0.24, { s: [1, 1, 0.3] }); S.sph(0.02, 0xc2342d, 0.25, yb + 0.3, -0.24, { s: [1, 1, 0.4] });
      for (let k = 0; k < 4; k++) NXO.taza(S, -0.24 + k * 0.16, yb + 0.43, 0.0, k % 2 ? 0xc2342d : 0xf4f0e6);
    };
    // molinillo de café: tolva cónica de vidrio, cuerpo y palanca
    NXO.molino = (B, u, yb, v) => { B.box(0.18, 0.34, 0.2, NXP.negro, u, yb, v); B.cyl(0.11, 0.05, 0.22, 0x6a4a2a, u, yb + 0.34, v, { seg: 8 }); B.cyl(0.04, 0.04, 0.03, NXP.acero, u, yb + 0.56, v, { seg: 8 }); };
    // pastelera: vitrina con 3 baldas y pasteles, donas y croissants
    NXO.pastelera = (B, u, v, w, d) => {
      NXO.vitrina(B, u, v, w, d, 0, 0x5a3a1f, (S, yt, ww, dd) => {
        for (let r = 0; r < 3; r++) {
          const y = yt + 0.0 + r * 0.0; if (r > 0) break; for (let k = 0; k < Math.floor((ww - 0.3) / 0.28); k++) { const x = -ww / 2 + 0.25 + k * 0.28; if (k % 3 === 0) NXO.pastel(S, x, y, 0, [0xf4d0d0, 0xe8dcc8, 0x7a4a2a][k % 3], [0xf4f0e6, 0xd94a8a, 0x3a2418][(k + 1) % 3]); else if (k % 3 === 1) NXO.dona(S, x, y, 0, NXC8(k + 3)); else NXO.croissant(S, x, y, 0, 0.3); }
        }
      }, 0.3);
    };
    // tarro de helado con bola de color (tina) y cuchara
    NXO.tina = (S, x, y, z, col) => { S.cyl(0.1, 0.085, 0.14, 0xf4f0e6, x, y, z, { seg: 8 }); S.sph(0.1, col, x, y + 0.14, z, { s: [1, 0.45, 1], seg: 8 }); S.sph(0.026, col, x + 0.03, y + 0.2, z - 0.02, { seg: 6 }); };
    // heladera: base rosada, 2 filas de tinas de colores, vidrio curvo (caja inclinada), protector de estornudos
    NXO.heladera = (B, u, v, w, d, cols) => {
      const S = B.sub(u, v, 0); S.box(w, 0.1, d, 0x222226, 0, 0, 0); S.box(w - 0.04, 0.8, d - 0.04, 0xfff0f6, 0, 0.1, 0); S.box(w - 0.5, 0.4, 0.02, 0xd94a8a, 0, 0.28, -d / 2 - 0.0); S.box(w, 0.05, d, 0x2a2a34, 0, 0.9, 0);
      const n = Math.max(2, Math.floor((w - 0.3) / 0.24));
      for (let k = 0; k < n; k++) { const x = -w / 2 + 0.2 + k * (w - 0.4) / Math.max(1, n - 1); NXO.tina(S, x, 0.95, -0.12, cols[k % cols.length]); NXO.tina(S, x, 0.95, 0.12, cols[(k + 2) % cols.length]); }
      S.glass(w - 0.04, 0.26, d - 0.04, 0, 0.95, 0, 0.2); S.box(w, 0.015, 0.02, NXP.oro, 0, 1.21, -d / 2 + 0.01); S.solid(0, 0, w, d);
    };
    // pizarra con textura (menú). Pegada a la pared del fondo (mira a −v)
    NXO.menu = (B, u, y, v, w, h, titulo, filas, bg, fg, key) => {
      const m = nxTex(B.T, 'menu' + key, 256, Math.round(256 * h / w), (g, cw, ch) => {
        g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(6, 6, cw - 12, ch - 12);
        g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 ' + Math.round(ch * 0.11) + 'px "Arial Black",Arial'; g.fillText(titulo, cw / 2, ch * 0.17);
        g.textAlign = 'left'; g.font = '700 ' + Math.round(ch * 0.075) + 'px Arial'; filas.forEach((f, k) => { const yy = ch * 0.3 + k * ch * 0.14; g.fillText(f[0], 16, yy); g.textAlign = 'right'; g.fillText(f[1], cw - 16, yy); g.textAlign = 'left'; g.globalAlpha = 0.35; g.fillRect(16, yy + 6, cw - 32, 1); g.globalAlpha = 1; });
      });
      B.box(w + 0.12, h + 0.12, 0.05, NXP.maderaOsc, u, y - 0.06, v); B.plane(w, h, m, u, y + h / 2, v - 0.03, { ry: Math.PI });
    };
    // cartel/póster de pared con figura simple y texto (mira a −v)
    NXO.poster = (B, u, y, v, w, h, txt, col, k) => {
      const m = nxTex(B.T, 'post' + txt + col + k, 128, Math.round(128 * h / w), (g, cw, ch) => {
        const css = '#' + ('000000' + col.toString(16)).slice(-6), gr = g.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, css); gr.addColorStop(1, '#14161a'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
        g.fillStyle = 'rgba(255,255,255,.85)'; if (k % 3 === 0) { g.beginPath(); g.arc(cw * 0.5, ch * 0.4, cw * 0.28, 0, 7); g.fill(); } else if (k % 3 === 1) { g.beginPath(); g.moveTo(0, ch * 0.7); g.lineTo(cw, ch * 0.25); g.lineTo(cw, ch * 0.5); g.lineTo(0, ch); g.fill(); } else { for (let q = 0; q < 6; q++) g.fillRect(cw * 0.12 + q * cw * 0.13, ch * 0.2, cw * 0.07, ch * (0.2 + (q % 3) * 0.12)); }
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 ' + Math.round(cw * 0.15) + 'px "Arial Black",Arial'; g.fillText(txt, cw / 2, ch * 0.9);
      });
      NXO.cuadro(B, u, y, v, w, h, m);
    };

    // ---------- los rubros ----------
    const NXK = {};
    // ROPA: riel de prendas sobre pilas dobladas, percheros redondos, maniquíes en la vitrina, probador, espejo y puf
    NXK.cloth = (c) => {
      const { B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(3.2, (u, v, w, k) => { NXO.rielPared(B, u, bv - 0.35, w - 0.3, i + k * 3, { y: 1.85 }); NXO.estante(B, u, bv - 0.22, w, 0.95, 0.44, 0, 1, NXO.pila, { col: 0xc9bfa8, seed: i + k, pitch: 0.4 }); });
      c.sides(1.6, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.44, ry, 3, NXO.pila, { col: 0xb8a888, pitch: 0.4, seed: k + i }));
      c.spots(2.0, 2.6).forEach((p, k) => NXO.perchero(B, p[0], p[1], 7, i + k * 2, {}));
      const win = (W / 2 - (c.door / 2 + c.du)), wl = (W / 2 + (c.du - c.door / 2));
      [[-1, wl], [1, win]].forEach(([q, ww]) => { if (ww < 0.9) return; const uu = c.du + q * (c.door / 2 + Math.min(0.75, ww / 2)); B.cyl(0.4, 0.4, 0.08, 0x2a2a34, uu, 0, 0.9, { seg: 10 }); NXO.maniqui(B, uu, 0.9, { top: NXC8(i + q + 2), bot: q > 0 ? 0x2a2e3a : 0x5a4a3a, falda: q < 0, ry: Math.PI + q * 0.25 }); });
      if (W >= 8) NXO.probador(B, side * (hw - 0.8), bv - 0.95, NXC8(i + 5), 0);
      NXO.espejo(B, -side * (hw - 0.08), 0.5, c.cashes[0].v + 0.2, 0.7, 1.5);
      if (W >= 6) NXO.puf(B, -side * 1.5, 2.2, NXC8(i + 1));
      NXO.alfombra(B, c.du, 3.4, Math.min(W - 3, 4.0), 2.2, 0x6a3a4a, 0x2a1a22);
    };
    // DEPORTES: pared de zapatillas, camisetas colgadas, mancuernas, pelotas, rollos de yoga, saco de boxeo y maniquíes deportivos
    NXK.sport = (c) => {
      const { B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.46, 0, 4, (S, x, y, z, q, r) => NXO.zapatilla(S, x, y, z, NXC8(q + k * 2 + i), 0), { col: 0x2a2f3a, back: 0x1f2a44, pitch: 0.55 }));
      c.sides(2.0, (u, v, w, k, ry) => { const S = B.sub(u, v, ry); NXO.rielPared(S, 0, 0.3, w - 0.2, i + k, { y: 1.75 }); });
      c.spots(2.4, 2.8).forEach((p, k) => { if (k % 3 === 0) { NXO.perchero(B, p[0], p[1], 6, i + k, { h: 0.5 }); } else if (k % 3 === 1) { const S = B.sub(p[0], p[1], 0); S.box(1.1, 0.04, 0.5, NXP.aceroOsc, 0, 0.4, 0); S.box(1.1, 0.04, 0.5, NXP.aceroOsc, 0, 0.9, 0); [-0.52, 0.52].forEach((q) => S.box(0.05, 0.95, 0.5, NXP.aceroOsc, q, 0, 0)); for (let q = 0; q < 5; q++) { NXO.mancuerna(S, -0.4 + q * 0.2, 0.52 + 0.0, 0.0, 4 + q * 2); NXO.mancuerna(S, -0.4 + q * 0.2, 1.02, 0.0, 3 + q * 2); } S.solid(0, 0, 1.1, 0.5); } else { const S = B.sub(p[0], p[1], 0); S.tor(0.5, 0.02, NXP.acero, 0, 0.45, 0, { rx: Math.PI / 2 }); S.tor(0.5, 0.02, NXP.acero, 0, 0.9, 0, { rx: Math.PI / 2 }); for (let q = 0; q < 4; q++) S.cyl(0.015, 0.015, 0.95, NXP.acero, Math.cos(q * 1.57 + 0.78) * 0.5, 0, Math.sin(q * 1.57 + 0.78) * 0.5, { seg: 4 }); for (let q = 0; q < 5; q++) NXO.pelota(S, Math.cos(q * 0.9) * 0.22 * (q ? 1 : 0), 0.05 + (q > 3 ? 0.35 : 0), Math.sin(q * 0.9) * 0.22 * (q ? 1 : 0), q); S.solid(0, 0, 1.1, 1.1); } });
      const win = (W / 2 - (c.door / 2 + c.du)), wl = (W / 2 + (c.du - c.door / 2));
      [[-1, wl], [1, win]].forEach(([q, ww]) => { if (ww < 0.9) return; const uu = c.du + q * (c.door / 2 + Math.min(0.75, ww / 2)); B.cyl(0.4, 0.4, 0.08, 0x1f2a44, uu, 0, 0.9, { seg: 10 }); NXO.maniqui(B, uu, 0.9, { top: NXC8(i + q + 3), bot: 0x14161a, ry: Math.PI + q * 0.3, pelo: 0x14161a }); });
      for (let q = 0; q < 4; q++) NXO.yoga(B, side * (hw - 0.6) + 0, 0.0 + (q > 2 ? 0.15 : 0), c.bv - 1.4 + 0, NXC8(q + 2));   // pilón de rollos de yoga (se ve apilado)
      if (W >= 8) { B.cyl(0.003, 0.003, H - 2.6, NXP.acero, -side * 2.0, 2.4, 4.4, { seg: 3 }); B.cyl(0.17, 0.17, 0.9, 0xc2342d, -side * 2.0, 1.5, 4.4, { seg: 10 }); B.solid(-side * 2.0, 4.4, 0.6, 0.6); }
      NXO.alfombra(B, c.du, 3.3, Math.min(W - 3, 3.6), 2.0, 0x1f2a44, 0x0e1424);
    };
    // CALZADO: paredes de zapatos (zapatillas, tacones), isla redonda con pedestal, banca de prueba con medidor de pie y cajas apiladas
    NXK.shoes = (c) => {
      const { B, W, D, hw, bv, i } = c, side = c.side;
      const pz = (S, x, y, z, q, r) => { if (q % 3 === 2) NXO.tacon(S, x, y, z, NXC8(q + i), 0); else NXO.zapatilla(S, x, y, z, NXC8(q + 1 + i), 0); };
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.46, 0, 4, pz, { col: 0x6a4a2a, back: 0xe8dcc8, pitch: 0.55, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.44, ry, 3, pz, { col: 0x6a4a2a, back: 0xe8dcc8, pitch: 0.55, seed: k + 2 }));
      c.spots(2.4, 2.8).forEach((p, k) => { const S = B.sub(p[0], p[1], 0); if (k % 2 === 0) { S.cyl(0.55, 0.6, 0.3, 0xe8dcc8, 0, 0, 0, { seg: 12 }); S.cyl(0.4, 0.4, 0.3, 0xe8dcc8, 0, 0.3, 0, { seg: 12 }); for (let q = 0; q < 3; q++) { NXO.zapatilla(S, Math.cos(q * 2.1) * 0.25, 0.3, Math.sin(q * 2.1) * 0.25, NXC8(q + k + i), q * 2.1); } for (let q = 0; q < 3; q++) NXO.tacon(S, Math.cos(q * 2.1 + 0.3) * 0.42, 0.3 - 0.0, Math.sin(q * 2.1 + 0.3) * 0.42, NXC8(q + 3), q * 2.1 + 0.3); S.solid(0, 0, 1.2, 1.2); } else { S.box(1.4, 0.4, 0.45, 0x6a3a1a, 0, 0.0, 0); S.box(1.4, 0.06, 0.45, NXC8(i + 3), 0, 0.4, 0); S.box(0.34, 0.03, 0.12, NXP.aceroOsc, -0.5, 0.46, -0.0); S.cyl(0.05, 0.05, 0.04, NXP.negro, 0.1, 0.46, 0, { seg: 8 }); NXO.zapatilla(S, 0.4, 0.46, 0.0, 0xc2342d, 0.0); S.solid(0, 0, 1.4, 0.45); } });
      for (let q = 0; q < 3; q++) { NXO.cajaZapatos(B, -side * (hw - 0.4), 0.0 + q * 0.15, c.cashes[0].v + 1.8 + 0.0, NXC8(q + i), 1.57); } B.solid(-side * (hw - 0.4), c.cashes[0].v + 1.8, 0.4, 0.4);
      NXO.espejo(B, -side * (hw - 0.08), 0.2, c.cashes[0].v + 1.6, 0.5, 0.8);
      NXO.alfombra(B, c.du, 3.2, Math.min(W - 3, 3.6), 2.0, 0x8a6a4a, 0x4a3420);
    };
    // TECNOLOGÍA: pared de televisores, mesas de exhibición con laptops y teléfonos en soportes, pared de audífonos, parlantes y bancos
    NXK.tech = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(3.0, (u, v, w, k) => { const n = Math.max(1, Math.floor((w - 0.3) / 1.25)); for (let q = 0; q < n; q++) NXO.tv(B, u - (n - 1) * 0.625 + q * 1.25, 1.55, bv - 0.1, 1.1, 0.62, NXO.matPantalla(T, i + k + q), false); NXO.estante(B, u, bv - 0.22, w, 1.2, 0.44, 0, 2, NXO.caja, { col: 0xdfe3e8, back: 0x2a2e36, pitch: 0.4, seed: k }); });
      c.sides(2.0, (u, v, w, k, ry) => { const S = B.sub(u, v, ry); S.box(w, 1.6, 0.04, 0x1a1c22, 0, 0.5, 0.2); for (let q = 0; q < Math.floor(w / 0.65); q++) { const x = -w / 2 + 0.3 + q * 0.65; S.tor(0.09, 0.012, NXP.negro, x, 1.4, 0.12, { }); S.cyl(0.04, 0.04, 0.035, NXC8(q + i), x - 0.09, 1.38, 0.12, { rz: Math.PI / 2, seg: 8 }); S.cyl(0.04, 0.04, 0.035, NXC8(q + i), x + 0.09, 1.38, 0.12, { rz: Math.PI / 2, seg: 8 }); } S.box(w, 0.9, 0.4, 0xdfe3e8, 0, 0, 0.0); S.solid(0, 0.0, w, 0.45); });
      c.spots(2.6, 2.8).forEach((p, k) => { const S = B.sub(p[0], p[1], 0); S.box(1.5, 0.05, 0.8, 0xdfe3e8, 0, 0.85, 0); S.box(1.4, 0.8, 0.7, 0x2a2e36, 0, 0.05, 0); if (k % 2 === 0) { for (let q = 0; q < 3; q++) NXO.laptop(S, -0.45 + q * 0.45, 0.9, 0.0, NXO.matPantalla(T, i + q + k), 0); } else { S.box(1.2, 0.09, 0.6, NXP.negro, 0, 0.9, 0.0); S.box(1.0, 0.09, 0.4, NXP.negro, 0, 0.99, 0.05); for (let q = 0; q < 4; q++) NXO.telefono(S, -0.45 + q * 0.3, 1.08, 0.12, NXO.matPantalla(T, q + k + i), 0); for (let q = 0; q < 3; q++) NXO.telefono(S, -0.3 + q * 0.3, 0.99, -0.12, NXO.matPantalla(T, q + 1), 0); } S.solid(0, 0, 1.5, 0.8); });
      // parlantes torre al lado de los televisores y una consola de juegos con pantalla
      [-1, 1].forEach((q) => { if (W < 6) return; const uu = q * (hw - 0.4); B.box(0.4, 1.3, 0.35, 0x14161a, uu, 0, bv - 0.5); B.cyl(0.12, 0.12, 0.03, 0x3a3f48, uu, 0.85, bv - 0.68, { rx: Math.PI / 2, seg: 10 }); B.cyl(0.07, 0.07, 0.03, 0x3a3f48, uu, 1.1, bv - 0.68, { rx: Math.PI / 2, seg: 8 }); B.solid(uu, bv - 0.5, 0.45, 0.4); });
      for (let q = 0; q < 2; q++) NXO.taburete(B, -side * 1.3 + q * 0.0, 2.7 + q * 0.0 + (q ? 0.7 : 0), q ? 0x2f6fd6 : 0xc2342d, 0.55);
    };
    // LIBRERÍA: estantes altos con libros de lomos distintos, mesa de novedades con pilas, rincón de lectura con sillón y lámpara, globo terráqueo y escalera
    NXK.books = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, lib = (S, x, y, z, q, r, pit) => NXO.libro(S, x, y, z, q + r * 3, 0.07 + 0.012 * ((q * 7 + r) % 5));
      c.back(2.4, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.4, 0, 4, lib, { col: 0x6a4a2a, back: 0x3a2a1a, pitch: 0.17, seed: k * 2 + i }));
      c.sides(2.4, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.38, ry, 3, lib, { col: 0x6a4a2a, back: 0x3a2a1a, pitch: 0.17, seed: k * 3 + i }));
      c.spots(2.4, 3.0).forEach((p, k) => { if (k % 2 === 0) { const S = B.sub(p[0], p[1], 0); NXO.mesa(S, 0, 0, 1.3, 0.9, 0x8a5a32, { solid: false, h: 0.82 }); for (let q = 0; q < 3; q++) { for (let t = 0; t < 3; t++) NXO.libro(S, -0.45 + q * 0.45, 0.82 + t * 0.045, 0.0, q * 4 + t, 0.28); } S.solid(0, 0, 1.3, 0.9); } else { NXO.sillon(B, p[0], p[1], 0.3 * (p[0] > 0 ? -1 : 1), 0x8a2a1a); const S = B.sub(p[0] + (p[0] > 0 ? 0.9 : -0.9), p[1] - 0.2, 0); S.cyl(0.03, 0.04, 1.5, NXP.aceroOsc, 0, 0, 0, { seg: 6 }); S.cyl(0.07, 0.18, 0.22, 0xf2e3b0, 0, 1.5, 0, { seg: 10 }); S.sph(0.05, 0xfff1c8, 0, 1.56, 0, { em: true }); S.cyl(0.14, 0.15, 0.03, NXP.aceroOsc, 0, 0, 0, { seg: 8 }); } });
      NXO.globo(B, -side * (hw - 0.9), 0.0, bv - 1.3); B.solid(-side * (hw - 0.9), bv - 1.3, 0.4, 0.4);
      NXO.alfombra(B, c.du, 3.4, Math.min(W - 3, 3.8), 2.4, 0x5a2a2a, 0x2a1414);
    };
    // JUGUETERÍA: oso gigante, casita de muñecas, estantes con cajas y autitos, bloques, globos y alfombra de colores
    NXK.toys = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      const pt = (S, x, y, z, q, r) => { if (r % 2) NXO.coche(S, x, y, z, NXC8(q + i), 0); else NXO.caja(S, x, y, z, q); };
      c.back(2.4, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.2, 0.44, 0, 3, pt, { col: 0x2f6fd6, back: 0xf2c230, pitch: 0.36, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 1.7, 0.4, ry, 3, (S, x, y, z, q) => { if (q % 3 === 0) NXO.osito(S, x, y, z, NXC8(q + 3)); else NXO.caja(S, x, y, z, q + 2); }, { col: 0xd9482b, back: 0xf4e6b0, pitch: 0.44 }));
      c.spots(2.6, 3.0).forEach((p, k) => { if (k % 3 === 0) NXO.oso(B, p[0], p[1], 1.7, 0xb07a4a, 0, true); else if (k % 3 === 1) NXO.casita(B, p[0], p[1], 0); else { const S = B.sub(p[0], p[1], 0); for (let q = 0; q < 3; q++) for (let t = 0; t < 3 - q; t++) NXO.cubo(S, -0.2 + t * 0.2 + q * 0.1, 0.0 + q * 0.16, 0, q * 3 + t); S.solid(0, 0, 0.7, 0.4); } });
      NXO.globos(B, -side * (hw - 0.5), 3.2, 6, 2.6); NXO.globos(B, c.du + (side > 0 ? -1 : 1) * (c.door / 2 + 0.3), 1.2, 4, 2.3);
      for (let q = 0; q < 4; q++) B.box(0.8, 0.014, 0.8, NXC8(q + 3), c.du + (q % 2 ? 0.4 : -0.4), 0.04, 3.3 + (q > 1 ? 0.8 : 0), {});
    };
    // CAFÉ: barra al fondo con máquina de espresso, molino, vitrina de pasteles y tazas; pizarra con menú, estante con frascos y bolsas, lámparas colgantes, mesas redondas con sillas
    NXK.cafe = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, cv = Math.min(bv - 1.6, 4.3), left = -hw + 0.2, w = W - 0.4;
      B.box(w, 0.1, 0.75, 0x222226, 0, 0, cv); B.box(w - 0.04, 0.9, 0.71, 0x5a3a1f, 0, 0.1, cv); B.box(w - 0.4, 0.5, 0.025, 0xc2342d, 0, 0.3, cv - 0.375); B.box(w + 0.08, 0.05, 0.9, 0xe8dcc8, 0, 1.0, cv - 0.04); B.solid(0, cv, w + 0.1, 0.9);
      const cu = side * (hw - 1.4); NXO.pos(B, cu, 1.05, cv, 0); NXO.cafetera(B, -side * 1.6, 1.05, cv + 0.12); NXO.molino(B, -side * 0.55, 1.05, cv + 0.12);
      NXO.pastelera(B, side * 0.35 > 0 ? -0.3 : 0.3, cv - 0.0, 1.5, 0.6);
      B.box(0.9, 0.012, 0.2, 0xe8dcc8, 0, 1.05, cv);
      for (let q = 0; q < 6; q++) NXO.taza(B, 0.6 * (q % 3) - 1.2, 1.05, cv - 0.25 + (q > 2 ? 0.0 : 0.0), NXC8(q + 3));
      // trasbarra: estante con frascos de café, bolsas y tazas · pizarra con menú
      NXO.estante(B, 0, bv - 0.17, w - 0.6, 1.6, 0.3, 0, 3, (S, x, y, z, q, r) => { if (r === 0) NXO.taza(S, x, y, z, NXC8(q + 3)); else if (r === 1) NXO.tarro(S, x, y, z, q); else S.box(0.12, 0.2, 0.08, [0x5a3a1f, 0xc2342d, 0x2a6a38][q % 3], x, y, z); }, { col: 0x5a3a1f, back: 0x3a2a1a, pitch: 0.26 });
      NXO.menu(B, -1.7 * 0 + 0, 1.8, bv - 0.06, Math.min(2.6, W - 3), 1.1, 'MENÚ', [['Tinto', '$2.500'], ['Capuchino', '$5.000'], ['Chocolate', '$4.500'], ['Pan de bono', '$2.000']], '#1b2a22', '#f4f0e6', 'cafe');
      [-1, 1].forEach((q) => { if (Math.abs(q * 2.0) < hw - 0.5) NXO.colgante(B, q * 2.0, 3.2, 2.3, H, [0xc2342d, 0x2a6a38][(q + 1) >> 1]); });
      c.spots(2.2, 1.9, 1.5, 0.6).forEach((p, k) => { if (p[1] > cv - 1.2) return; NXO.mesaRedonda(B, p[0], p[1], 0.42, NXP.maderaCl); NXO.taza(B, p[0] - 0.1, 0.74, p[1], NXC8(k + 3)); NXO.silla(B, p[0] - 0.62, p[1], -Math.PI / 2, 0xc2342d); NXO.silla(B, p[0] + 0.62, p[1], Math.PI / 2, 0xc2342d); });
      NXO.planta(B, -side * (hw - 0.4), 1.2, 1.3, { flores: true });
    };
    NXK.cafe.cash = (c) => { const cv = Math.min(c.bv - 1.6, 4.3); c.cashes.push({ u: 0, v: cv, w: c.W - 0.8, custom: true, clerk: [c.side * (c.hw - 1.4), cv + 0.75] }); };
    // HELADERÍA: heladera con tinas de sabores, cucuruchos en el mostrador, menú, cono gigante decorativo, taburetes y piso ajedrezado
    NXK.ice = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, cv = Math.min(bv - 1.6, 4.2), cols = [0xf4d0d0, 0xc8903a, 0x7a4a2a, 0xf2e04a, 0x7dd6a0, 0xd94a8a, 0xf4f0e6, 0x8a5acc];
      NXO.heladera(B, side * 0.6 * 0, cv, Math.min(W - 1.6, 4.2), 0.85, cols);
      for (let q = 0; q < 3; q++) NXO.cono(B, -0.6 + q * 0.6 + 0.0, 1.0, cv + 0.45, [cols[(q + i) % 8], cols[(q + 3 + i) % 8], cols[(q + 5) % 8]].slice(0, 1 + (q % 3)));
      NXO.menu(B, 0, 1.7, bv - 0.06, Math.min(2.6, W - 3), 1.2, 'SABORES', [['Vainilla', '$3.500'], ['Chocolate', '$3.500'], ['Mora', '$4.000'], ['Lulo', '$4.000'], ['Arequipe', '$4.500']], '#fff0f6', '#d94a8a', 'ice');
      { const cu0 = -side * (hw - 0.6), cz0 = bv - 0.7; B.cyl(0.001, 0.38, 0.9, 0xd9a24a, cu0, 0.1, cz0, { seg: 10 }); B.sph(0.4, 0xf4d0d0, cu0, 1.2, cz0, { seg: 9 }); B.sph(0.34, 0x7a4a2a, cu0, 1.7, cz0, { seg: 9 }); B.sph(0.07, 0xc2342d, cu0, 2.08, cz0, { seg: 6 }); B.solid(cu0, cz0, 0.8, 0.8); }
      c.spots(2.0, 1.8, 1.5, 0.45).forEach((p, k) => { if (p[1] > cv - 1.0) return; B.cyl(0.4, 0.4, 0.04, 0xf4f0e6, p[0], 0.7, p[1], { seg: 12 }); B.cyl(0.04, 0.05, 0.7, NXP.aceroOsc, p[0], 0, p[1], { seg: 6 }); B.cyl(0.24, 0.26, 0.03, NXP.aceroOsc, p[0], 0, p[1], { seg: 10 }); B.solid(p[0], p[1], 0.8, 0.8); for (let q = 0; q < 2; q++) NXO.taburete(B, p[0] + (q ? 0.65 : -0.65), p[1], q ? 0xd94a8a : 0x3a8fd6, 0.52); NXO.cono(B, p[0], 0.74, p[1], [cols[(k + 1) % 8], cols[(k + 4) % 8]]); });
      NXO.pos(B, side * (hw - 0.8), 1.05, cv + 0.0, 0);
      NXO.planta(B, -side * (hw - 0.4), 1.2, 1.3, { pot: 0xf4b6cf });
    };
    NXK.ice.cash = (c) => { const cv = Math.min(c.bv - 1.6, 4.2); c.cashes.push({ u: 0, v: cv, w: Math.min(c.W - 1.6, 4.2), custom: true, clerk: [0, cv + 0.95] }); };
    // FARMACIA: estantes altos con frascos y cajas, góndolas de dos caras, mostrador con vitrina y cruz verde, balanza, tensiómetro y sillas de espera
    NXK.pharm = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side, pp = (S, x, y, z, q, r) => { [NXO.botella, NXO.caja, NXO.tarro][(q + r) % 3](S, x, y, z, q + r); };
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.3, 0.44, 0, 4, pp, { col: 0xf4f6f8, back: 0xdfe8ee, pitch: 0.32, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 2.0, 0.42, ry, 3, pp, { col: 0xf4f6f8, back: 0xdfe8ee, pitch: 0.32, seed: k + 2 }));
      c.spots(2.6, 2.9).forEach((p, k) => NXO.gondola(B, p[0], p[1], 1.6, 1.4, 0, 3, pp, { col: 0xdfe3e8, pitch: 0.34 }));
      B.glow(0.9, 0.26, 0.06, 0x2fd070, 0, 3.0, bv - 0.1); B.glow(0.26, 0.9, 0.06, 0x2fd070, 0, 2.68, bv - 0.1);
      NXO.vitrina(B, side * (hw - 1.1) * 0 + (side > 0 ? -1.2 : 1.2), bv - 1.5, 1.6, 0.6, 0, 0xdfe3e8, (S, yt) => { for (let q = 0; q < 5; q++) NXO.caja(S, -0.6 + q * 0.3, yt, 0, q + i); }, 0.3);
      const bs = B.sub(side * (hw - 0.45), bv - 1.6, 0); bs.box(0.4, 0.06, 0.4, 0xdfe3e8, 0, 0.0, 0); bs.cyl(0.02, 0.03, 0.9, NXP.aceroOsc, 0, 0.06, 0, { seg: 5 }); bs.box(0.34, 0.2, 0.1, 0xf4f6f8, 0, 0.96, 0.0, { rx: -0.5 }); bs.sph(0.07, 0xf4f0e6, 0, 1.08, -0.04, { s: [1, 1, 0.2] }); bs.solid(0, 0, 0.45, 0.45);
      NXO.silla(B, side * (hw - 1.2), 1.9, 3.14, 0x2a6a38); NXO.silla(B, side * (hw - 2.0), 1.9, 3.14, 0x2a6a38);
    };
    // JOYERÍA: vitrinas con bustos, relojes y anillos, torres de vidrio, sillones, caja fuerte y araña de luces
    NXK.jewel = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      c.back(3.0, (u, v, w, k) => NXO.vitrina(B, u, bv - 0.3, Math.min(w - 0.2, 2.6), 0.55, 0, 0x2a2030, (S, yt, ww) => { for (let q = 0; q < 3; q++) NXO.busto(S, -ww / 2 + 0.45 + q * (ww - 0.7) / 2, yt, 0, q % 2 ? 0x2a2030 : 0x14161a); }, 1.1));
      c.spots(2.2, 3.0).forEach((p, k) => NXO.vitrina(B, p[0], p[1], 1.6, 0.7, 0, 0x3a2a4a, (S, yt, ww) => { for (let q = 0; q < 5; q++) { if (k % 2) NXO.reloj(S, -0.62 + q * 0.31, yt, 0, q % 2 ? 0x5a3a1f : 0x14161a); else NXO.anillo(S, -0.62 + q * 0.31, yt, 0, [0x7dd6ff, 0xc2342d, 0x34e0a0, 0xf4f0e6, 0xd94a8a][q]); } }, 0.25));
      NXO.sillon(B, -side * 1.8, 2.3, 0.4 * side, 0x3a2a4a); NXO.mesaRedonda(B, -side * (hw - 0.8), 2.3, 0.3, NXP.oro, 0.5);
      NXO.alfombra(B, c.du, 3.2, Math.min(W - 3, 3.4), 2.0, 0x4a2a5a, 0xc8a040);
      B.box(0.7, 0.7, 0.6, 0x3a3f48, side * (hw - 0.6), 0, bv - 0.6, {}); B.cyl(0.1, 0.1, 0.04, NXP.oro, side * (hw - 0.6), 0.35, bv - 0.93, { rx: Math.PI / 2, seg: 10 }); B.solid(side * (hw - 0.6), bv - 0.6, 0.7, 0.6);
      if (W >= 6) { B.tor(0.35, 0.012, NXP.oro, 0, H - 1.9, 3.0, { rx: Math.PI / 2 }); for (let q = 0; q < 6; q++) B.sph(0.05, 0xfff1c8, Math.cos(q * 1.047) * 0.35, H - 1.9, 3.0 + Math.sin(q * 1.047) * 0.35, { em: true }); B.cyl(0.006, 0.006, 1.6, NXP.oro, 0, H - 1.7, 3.0, { seg: 3 }); }
    };
    // ÓPTICA: pared de anteojos en 3 filas, vitrinas bajas con armazones, sillón de examen con foróptero, tabla de letras, espejos de mesa
    NXK.optics = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      const wl = (S, w0, w1, y0, rows) => { for (let r = 0; r < rows; r++) { const n = Math.floor((w1 - w0) / 0.3); for (let q = 0; q < n; q++) NXO.anteojos(S, w0 + 0.11 + q * (w1 - w0) / n + 0.0, y0 + r * 0.5, 0.0, [0x14161a, 0xc2342d, 0x2f6fd6, 0x8a5a32, 0xe0b020][(q + r * 2 + i) % 5], (q + r) % 3 === 0); } };
      c.back(100, (u, v, w) => { B.box(W - 0.4, 2.0, 0.06, 0xeef2f6, u, 0.2, bv - 0.05); for (let r = 0; r < 2; r++) { B.box(W - 0.6, 0.025, 0.12, NXP.acero, u, 0.72 + r * 0.5, bv - 0.14); } const S = B.sub(0, bv - 0.14, 0); wl(S, -(W - 0.8) / 2, (W - 0.8) / 2, 0.75, 2); });
      c.sides(2.2, (u, v, w, k, ry) => { const S = B.sub(u, v, ry); S.box(w, 1.7, 0.05, 0xeef2f6, 0, 0.2, 0.2); S.box(w, 0.025, 0.12, NXP.acero, 0, 0.9, 0.14); wl(S, -w / 2, w / 2, 0.93, 1); S.box(w, 0.8, 0.4, 0xdfe3e8, 0, 0, 0.0); S.solid(0, 0.0, w, 0.45); });
      c.spots(2.4, 2.9).forEach((p, k) => NXO.vitrina(B, p[0], p[1], 1.5, 0.7, 0, 0x1f4f7a, (S, yt) => { for (let q = 0; q < 5; q++) NXO.anteojos(S, -0.55 + q * 0.28, yt + 0.04, 0, NXC8(q + k), q % 2 === 0); }, 0.22));
      NXO.poster(B, -side * (hw - 0.1) * 0 + 0, 2.2, bv - 0.07, 0.9, 1.0, 'E F P T O Z', 0x1f4f7a, 0);
      const ex = B.sub(-side * (hw - 0.9), bv - 1.4, side > 0 ? 0.5 : -0.5); ex.box(0.8, 0.2, 0.8, 0x2a4a6a, 0, 0.14, 0); ex.box(0.7, 0.5, 0.15, 0x2a4a6a, 0, 0.34, 0.3); ex.cyl(0.05, 0.08, 0.14, NXP.aceroOsc, 0, 0, 0, { seg: 6 }); ex.cyl(0.02, 0.02, 1.0, NXP.aceroOsc, 0.4, 0.2, -0.3, { seg: 5 }); ex.box(0.3, 0.05, 0.05, NXP.aceroOsc, 0.28, 1.2, -0.3); ex.cyl(0.07, 0.07, 0.1, NXP.negro, 0.1, 1.15, -0.3, { rx: Math.PI / 2, seg: 8 }); ex.cyl(0.07, 0.07, 0.1, NXP.negro, 0.1, 1.15, -0.1, { rx: Math.PI / 2, seg: 8 }); B.solid(-side * (hw - 0.9), bv - 1.4, 1.1, 1.0);
    };
    // REGALOS / TIENDA GENERAL: estantes con jarrones, velas y cajas de regalo, mesa central con ramos y peluches, globos y cestas
    NXK.shop = (c) => {
      const { T, B, W, D, H, hw, bv, i } = c, side = c.side;
      const pg = (S, x, y, z, q, r) => { const m = (q + r) % 4; if (m === 0) NXO.jarron(S, x, y, z, NXC8(q + 2), 3); else if (m === 1) NXO.regalo(S, x, y, z, NXC8(q), NXC8(q + 3), 1); else if (m === 2) NXO.vela(S, x, y, z, NXC8(q + 1)); else NXO.osito(S, x, y, z, NXC8(q + 4)); };
      c.back(2.6, (u, v, w, k) => NXO.estante(B, u, bv - 0.22, w, 2.2, 0.44, 0, 3, pg, { col: 0x6a5a4a, back: 0xe8dcc8, pitch: 0.45, seed: k }));
      c.sides(2.0, (u, v, w, k, ry) => NXO.estante(B, u, v, w, 1.9, 0.42, ry, 3, pg, { col: 0x6a5a4a, back: 0xe8dcc8, pitch: 0.45, seed: k + 3 }));
      c.spots(2.5, 3.0).forEach((p, k) => { const S = B.sub(p[0], p[1], 0); NXO.mesa(S, 0, 0, 1.2, 0.9, 0xe8dcc8, { h: 0.8 }); if (k % 2) { NXO.regalo(S, -0.3, 0.8, 0, 0xc2342d, 0xf4f0e6, 1.3); NXO.regalo(S, 0.2, 0.8, 0.1, 0x2f6fd6, 0xe0b020, 1.0); NXO.vela(S, 0.45, 0.8, -0.2, 0xf4f0e6); } else { NXO.jarron(S, 0, 0.8, 0, 0xd94a8a, 5); NXO.osito(S, 0.35, 0.8, 0.0, 0xb07a4a); } });
      NXO.globos(B, -side * (hw - 0.5), 3.4, 5, 2.5);
      NXO.canasta(B, side * (hw - 0.5), 0.0, bv - 1.6, 0xc8a040); NXO.canasta(B, side * (hw - 0.5), 0.2, bv - 1.6, 0xb08a30);
      NXO.alfombra(B, c.du, 3.4, Math.min(W - 3, 3.6), 2.2, 0x6a3a4a, 0x2a1a22);
    };

    // ---------- piso con textura por rubro (plano con UV a escala real, encima del piso liso del local) ----------
    const NXPISO = { cloth: ['wood', 2.0], books: ['wood', 2.0], shoes: ['wood', 2.0], shop: ['wood', 2.0], sport: ['rubber', 1.5], tech: ['tile', 1.2], optics: ['tile', 1.2], pharm: ['tileg', 1.2], jewel: ['marble', 1.6], cafe: ['checkb', 1.8], ice: ['checkp', 1.8] };
    function nxPiso(T, B, kind, W, D) {
      const st = NXPISO[kind]; if (!st) return;
      const mat = nxTex(T, 'piso' + st[0], 128, 128, (g, w, h) => {
        if (st[0] === 'wood') { g.fillStyle = '#b08455'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { g.fillStyle = ['#a67a4c', '#bb9062', '#9c7144', '#b58a5a'][r % 4]; g.fillRect(0, r * 16, w, 15); g.fillStyle = 'rgba(60,35,15,.5)'; g.fillRect(0, r * 16 + 15, w, 1); g.fillRect(((r * 53) % 100) + 10, r * 16, 1, 15); } }
        else if (st[0] === 'rubber') { g.fillStyle = '#2a3550'; g.fillRect(0, 0, w, h); g.strokeStyle = '#46577e'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = '#34425f'; g.fillRect(w / 2 - 1, 0, 2, h); }
        else if (st[0] === 'tile' || st[0] === 'tileg') { g.fillStyle = st[0] === 'tile' ? '#d6dbe0' : '#e6efe8'; g.fillRect(0, 0, w, h); g.strokeStyle = st[0] === 'tile' ? '#a9b1ba' : '#7fb88f'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(8, 8, w * 0.35, 4); }
        else if (st[0] === 'marble') { g.fillStyle = '#2c2434'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(220,200,255,.22)'; g.lineWidth = 2; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(q * 30, 0); g.lineTo(q * 30 + 40 + (q % 2) * 20, h); g.stroke(); } g.strokeStyle = '#c8a040'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }
        else { const a = st[0] === 'checkb' ? ['#6a4a2a', '#e8dcc8'] : ['#f4b6cf', '#fff0f6']; g.fillStyle = a[1]; g.fillRect(0, 0, w, h); g.fillStyle = a[0]; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); }
      });
      if (mat.map && !mat.userData.rep) { mat.userData.rep = 1; mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; }
      const w = W - 0.3, d = D - 0.3, g = new THREE.PlaneGeometry(w, d), uv = g.attributes && g.attributes.uv;
      if (uv) for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w / st[1], uv.getY(q) * d / st[1]);
      const m = new THREE.Mesh(g, mat); m.position.set(0, 0.05, D / 2); m.rotation.x = -Math.PI / 2; B.add(m);
    }

    // ---------- el armado completo ----------
    function nxInterior(T, o) {
      const W = o.W, D = o.D, H = o.H, du = o.du, door = o.door, i = o.i || 0, kind = NXK[o.kind] ? o.kind : 'shop';
      const B = nxFrame(T, o.x, o.z, o.dir), hw = W / 2 - 0.1, bv = D - 0.125, side = (i % 2) ? 1 : -1;
      const c = { T, B, W, D, H, hw, bv, du, door, i, side, kind, name: o.name, pal: o.pal, cashes: [] };
      const big = W >= 14 && D >= 10;
      if (NXK[kind].cash) NXK[kind].cash(c); else if (big) [-1, 1].forEach((q) => c.cashes.push({ u: q * W / 4, v: 3.2, w: 2.2 })); else { const cw = W >= 7 ? 2.0 : 1.5; c.cashes.push({ u: side * (hw - cw / 2 - 0.05), v: Math.min(D - 2.6, 2.7), w: cw }); }
      const inCash = (u, v, m) => c.cashes.some((q) => Math.abs(u - q.u) < q.w / 2 + m && v > q.v - 0.7 - m && v < q.v + 1.8 + m);
      c.inCash = inCash;
      c.spots = (dx, dv, v0, m) => {
        m = m || 0.55; const out = [], lim = hw - (W >= 7 ? 0.8 : 0.15) - m, vmax = bv - 1.6 - m;
        for (let v = v0 || 3.5; v <= vmax + 0.01; v += dv) for (let k = 0; ; k++) { const off = 1.15 + m + k * dx; if (off > lim) break; [-1, 1].forEach((q) => { const u = du + q * off; if (!inCash(u, v, m)) out.push([u, v]); }); }
        return out.slice(0, 4);
      };
      c.back = (uw, make) => { const n = Math.min(6, Math.max(1, Math.round((W - 0.4) / uw))), w = (W - 0.4) / n; for (let k = 0; k < n; k++) make(-W / 2 + 0.2 + w * (k + 0.5), bv - 0.25, w, k); };
      c.side = side;
      const sideWall = (sgn, v0, v1, uw, make) => { const n = Math.min(4, Math.floor((v1 - v0) / uw)); if (n < 1) return; const l = (v1 - v0) / n; for (let k = 0; k < n; k++) make(sgn * (hw - 0.23), v0 + l * (k + 0.5), l, k, sgn > 0 ? Math.PI / 2 : -Math.PI / 2); };
      c.sides = (uw, make) => { if (W < 9) return; [-1, 1].forEach((q) => { let v0 = 1.9; c.cashes.forEach((k) => { if (Math.abs(k.u - q * hw) < k.w / 2 + 1.0) v0 = Math.max(v0, k.v + 1.8); }); sideWall(q, v0, bv - 0.6 - (big ? 0 : 0.4), uw, make); }); };
      // ---- decoración común: zócalo, franja de color, rieles de luces, cartel del fondo, cuadros ----
      B.box(W - 0.3, 0.1, 0.04, 0x2a2a30, 0, 0.0, bv - 0.02); B.box(0.04, 0.1, D - 0.4, 0x2a2a30, -hw + 0.02, 0.0, D / 2); B.box(0.04, 0.1, D - 0.4, 0x2a2a30, hw - 0.02, 0.0, D / 2);
      B.box(W - 0.3, 0.26, 0.03, o.pal[1], 0, Math.min(H - 1.3, 3.2), bv - 0.015); B.box(W - 0.3, 0.03, 0.035, NXP.oro, 0, Math.min(H - 1.3, 3.2) + 0.26, bv - 0.017);
      NXO.riel(B, 0, Math.max(2.2, D * 0.35), W - 1.8, H, Math.max(2, Math.floor((W - 1.8) / 1.5)));
      if (D >= 9) NXO.riel(B, 0, D * 0.7, W - 1.8, H, Math.max(2, Math.floor((W - 1.8) / 1.5)));
      { const ph = B.at(0, bv - 0.1); T.sign(NXSLOGAN[kind], Math.min(W - 2.2, 5.4), 0.6, o.col, ph[0], Math.min(H - 0.7, 4.1), ph[1], o.RY); }
      nxPiso(T, B, kind, W, D);
      NXK[kind](c);
      // ---- la caja: mostrador, terminal de cobro, bolsas ---- (los rubros con caja propia, café y heladería, ya la armaron)
      c.cashes.forEach((q) => {
        if (q.custom) return;
        NXO.mostrador(B, q.u, q.v, q.w, 0.65, { col: o.pal[1], top: 0xe8dcc8, acc: o.pal[1] });
        NXO.pos(B, q.u + q.w / 2 - 0.45, 1.05, q.v, 0);
        NXO.regalo(B, q.u - q.w / 2 + 0.35, 1.05, q.v - 0.0, 0xf4f0e6, o.pal[1], 0.9); B.box(0.22, 0.3, 0.14, 0xe8dcc8, q.u - 0.1, 1.05, q.v - 0.05); B.box(0.2, 0.01, 0.12, o.pal[1], q.u - 0.1, 1.2, q.v - 0.05);
      });
      // ---- dependiente detrás de la caja (primer puesto) ----
      if (o.npc !== false && i % 3 === 0) {
        const q = c.cashes[0], cl = q.clerk || [q.u, q.v + 0.95], p = B.at(cl[0], cl[1]);
        T.npc({ name: 'Dependiente', label: 'DEPENDIENTE', yaw: Math.atan2(o.dir[0], o.dir[1]) + Math.PI, lines: [['Ya nada se vende, pero el local sigue en pie.', 'Si te sirve algo, llevalo. Ya no importa.'], ['Prefiero estar acá que afuera.', 'Con las luces prendidas se siente como antes.']][i % 2] }, p[0], p[1]);
      }
    }
    function nxManiqui(T, x, z, col, h) {
      const b = Toon.make(new THREE.CylinderGeometry(0.17, 0.24, (h || 1.2), 8), col, 0); b.position.set(T.MX + x, (h || 1.2) / 2 + 0.12, T.MZ + z); scene.add(b);
      const hd = Toon.make(new THREE.SphereGeometry(0.14, 8, 6), 0xe8dcc8, 0); hd.position.set(T.MX + x, (h || 1.2) + 0.32, T.MZ + z); scene.add(hd);
      const ba = Toon.make(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10), 0x222222, 0); ba.position.set(T.MX + x, 0.06, T.MZ + z); scene.add(ba);
    }
    // Local con frente sobre la línea (x, z), que se interna hacia dir = [dx, dz]. W = ancho a lo largo del pasillo · D = fondo. kind: sport cloth tech books toys cafe ice pharm jewel optics shoes shop
    function nxLocal(T, o) {
      const dir = o.dir, W = o.W, D = o.D, H = o.H || 5.4, kind = o.kind || 'shop', alongZ = dir[1] !== 0, l = [dir[1], -dir[0]];
      const M = (u, v) => [o.x + l[0] * u + dir[0] * v, o.z + l[1] * u + dir[1] * v];
      const Bf = (w, h, d, col, u, y, v, solid) => { const p = M(u, v); return T.box(alongZ ? w : d, h, alongZ ? d : w, col, p[0], y, p[1], { solid }); };
      const P = (w, h, d, col, u, yb, v, solid) => Bf(w, h, d, col, u, yb + h / 2, v, solid);   // yb = base
      const pal = { sport: [0xf4f0e6, 0x1f2a44], cloth: [0xe8e0d0, 0x3a3a48], tech: [0xdfe3e8, 0x14161a], books: [0xa88a5a, 0x4a3a2a], toys: [0xf2c230, 0x2f6fd6], cafe: [0xd9c9a8, 0x5a3a1f], ice: [0xfff0f6, 0xd94a8a], pharm: [0xf4f6f8, 0x1f6f3a], jewel: [0x2a2030, 0x6a5a2a], optics: [0xeef2f6, 0x1f4f7a], shoes: [0xe8dcc8, 0x6a3a1a], shop: [0xe8e0d0, 0x6a5a4a] }[kind] || [0xe8e0d0, 0x6a5a4a];
      const RY = Math.atan2(-dir[0], -dir[1]); const col = o.col || '#2b2f3a', door = Math.min(3.2, W - 2.4), du = (o.doorU || 0);
      // piso y techo del local
      P(W, 0.04, D, pal[1], 0, 0, D / 2); P(W, 0.2, D, 0xf2efe6, 0, H, D / 2);
      // paredes: laterales y fondo con colisión; frente = zócalo + puerta + vitrina de vidrio + dintel con letrero luminoso
      Bf(0.2, H, D, 0xe3d8c2, -W / 2, H / 2, D / 2, true); Bf(0.2, H, D, 0xe3d8c2, W / 2, H / 2, D / 2, true); Bf(W, H, 0.25, pal[0], 0, H / 2, D, true);
      const a0 = -W / 2, a1 = du - door / 2, b0 = du + door / 2, b1 = W / 2;
      [[a0, a1], [b0, b1]].forEach(([s, e]) => { if (e - s > 0.05) { Bf(e - s, 0.7, 0.25, 0x3a3f48, (s + e) / 2, 0.35, 0, true); const p = M((s + e) / 2, 0.0), gm = new THREE.Mesh(new THREE.PlaneGeometry(e - s, 2.7), T.glass(0.22)); gm.rotation.y = RY; T.put(gm, p[0], 2.05, p[1]); Bf(0.1, 3.4, 0.2, 0x2b2d33, s, 1.7, 0); Bf(0.1, 3.4, 0.2, 0x2b2d33, e, 1.7, 0); } });
      Bf(W, 1.0, 0.25, 0xe3d8c2, 0, H - 0.5, 0); Bf(door, 0.08, 0.3, 0x2b2d33, du, 3.45, 0);
      { const p = M(0, -0.14), ry = RY; T.sign(o.name, Math.min(W - 0.4, 6.2), 0.9, col, p[0], H - 0.5, p[1], ry); }
      // interior según el rubro (v183: objetos con forma real; ver 10_anexo_objetos.js y 10_anexo_rubros.js)
      nxInterior(T, { x: o.x, z: o.z, dir, W, D, H, kind, name: o.name, i: o.i || 0, du, door, pal, col, RY, npc: o.npc });
      if ((o.i || 0) % 2 === 0) { const p = M(0, D * 0.45); T.light(p[0], 3.6, p[1], kind === 'tech' ? 0xd8e6ff : 0xffe8c8, 0.45, 10); }
      T.count('locales'); T.count('k_' + kind);
    }

    // ---- mobiliario urbano ----
    function nxMueble(T, tipo, x, z, ry, o) {
      const { B } = T; o = o || {}; const c = Math.cos(ry || 0), s = Math.sin(ry || 0), rot = (u, v) => [x + c * u + s * v, z - s * u + c * v];
      if (tipo === 'banca') { T.box(2.0, 0.45, 0.55, 0x8a6a3a, x, 0.45, z, { ry, solid: true }); T.box(2.0, 0.45, 0.1, 0x6a4a2a, ...(() => { const p = rot(0, -0.25); return [p[0], 0.85, p[1]]; })(), { ry }); [-0.8, 0.8].forEach((u) => { const p = rot(u, 0); B(0.08, 0.4, 0.45, 0x2a2e33, p[0], 0.2, p[1], { ry }); }); }
      else if (tipo === 'matera') { const r = o.r || 0.9; const pt = Toon.make(new THREE.CylinderGeometry(r, r * 0.85, 0.8, 12), 0xa4502e, 0.02); pt.position.set(T.MX + x, 0.4, T.MZ + z); scene.add(pt); const sl = Toon.make(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.06, 12), 0x3a2a1a, 0); sl.position.set(T.MX + x, 0.8, T.MZ + z); scene.add(sl);
        const h = o.h || 3.2, tr = Toon.make(new THREE.CylinderGeometry(0.09, 0.13, h, 6), 0x6b4a32, 0); tr.position.set(T.MX + x, 0.8 + h / 2, T.MZ + z); scene.add(tr);
        for (let q = 0; q < 3; q++) { const f = Toon.make(new THREE.SphereGeometry(r * (1.05 - q * 0.2), 8, 6), q % 2 ? 0x2a6a38 : 0x1d4a2a, 0); f.position.set(T.MX + x + (q - 1) * 0.15, 0.8 + h - 0.2 + q * 0.5, T.MZ + z); scene.add(f); } T.solid(x - r, x + r, z - r, z + r, 0, 1.0); }
      else if (tipo === 'basurero') { const b = Toon.make(new THREE.CylinderGeometry(0.28, 0.24, 0.9, 10), 0x4a5a6a, 0); b.position.set(T.MX + x, 0.45, T.MZ + z); scene.add(b); const t = Toon.make(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), 0x2a2e33, 0); t.position.set(T.MX + x, 0.92, T.MZ + z); scene.add(t); T.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 1); }
      else if (tipo === 'directorio') { T.box(1.5, 2.3, 0.2, 0x2a2e33, x, 1.15, z, { ry, solid: true }); const p = rot(0, 0.12), m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.9), T.basic(0xffffff, { map: T.cache.dir || (T.cache.dir = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#0c1c2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dd0ff'; g.font = '900 26px Arial'; g.textAlign = 'center'; g.fillText('DIRECTORIO', w / 2, 34); g.strokeStyle = '#4aa0d0'; g.lineWidth = 3; g.beginPath(); g.arc(128, 170, 70, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 170, 30, 0, 7); g.stroke(); [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]].forEach(([a, b]) => { g.beginPath(); g.moveTo(128 + a * 30, 170 + b * 30); g.lineTo(128 + a * 110, 170 + b * 110); g.stroke(); }); g.fillStyle = '#e8fff0'; g.font = '700 18px Arial'; g.fillText('TOQUE PARA BUSCAR', w / 2, 340); })), fog: true })); m.rotation.y = ry || 0; T.put(m, p[0], 1.3, p[1]); }
      else if (tipo === 'cajero') { T.box(1.0, 2.2, 0.7, 0x1f4f3a, x, 1.1, z, { ry, solid: true }); const p = rot(0, 0.37), m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), T.basic(0x7dffb0, { fog: false })); m.rotation.y = ry || 0; T.put(m, p[0], 1.55, p[1]); T.box(0.7, 0.08, 0.3, 0x14161a, ...(() => { const q = rot(0, 0.5); return [q[0], 1.15, q[1]]; })(), { ry }); const q2 = rot(0, 0.36); T.sign('CAJERO ATM', 0.9, 0.22, '#1f6f3a', q2[0], 2.0, q2[1], ry || 0); }
      else if (tipo === 'bano') { const w = o.w || 8, d = o.d || 6; T.rectWalls(x - w / 2, x + w / 2, z, z + d, { h: 4.0, gaps: { s: [[x - 1.3, x + 1.3]] }, no: [], col: 0xdce6e6 }); [-1, 1].forEach((q) => { for (let i = 0; i < 3; i++) T.box(0.1, 2.1, 1.3, 0xc9d4d6, x + q * (w / 2 - 1.2) - q * 0 , 1.05, z + 1.4 + i * 1.5, {}); }); for (let i = 0; i < 3; i++) T.box(0.8, 0.14, 0.5, 0xf4f6f8, x, 0.9, z + d - 0.5 - i * 0.0 + 0 * i, {}); T.sign('BAÑOS ♂ ♀', 3.2, 0.7, '#1f5f9a', x, 3.6, z - 0.2, Math.PI); T.light(x, 3.4, z + d / 2, 0xe8f4ff, 0.5, 9); }
      T.count('mobiliario');
    }
    function nxRotonda(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, R = A.R, RC = A.RC, H = A.H, YT = A.YT, RISE = A.RISE, HW = A.W / 2;
      const bocas = A.bocas(), half = Math.asin(HW / R) * 180 / Math.PI, halfC = Math.asin(HW / RC) * 180 / Math.PI;
      const faceC = (a) => Math.atan2(-Math.cos(A.rad(a)), -Math.sin(A.rad(a)));       // giro para mirar hacia el centro desde el ángulo a
      const rep = (tex, rx, ry) => { const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
      // ---- materiales: yeso con zócalo y moldura (muros), nervaduras de vidrio (domo) ----
      const plasterTex = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) { const q = (rnd() * 24) | 0; g.fillStyle = 'rgba(' + (226 - q) + ',' + (214 - q) + ',' + (190 - q) + ',.25)'; g.fillRect(rnd() * w, rnd() * h, 7, 5); }
        g.fillStyle = '#cdbd9f'; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = '#b08a3c'; g.fillRect(0, h * 0.855, w, 4);      // zócalo + filete de latón
        g.fillStyle = '#d8cbb0'; g.fillRect(0, 0, w, h * 0.06); g.fillStyle = '#b08a3c'; g.fillRect(0, h * 0.06, w, 3);           // cornisa
        g.fillStyle = 'rgba(40,26,14,.10)'; g.fillRect(126, h * 0.07, 3, h * 0.78);
      });
      const wallMat = mat(0xffffff, rep(plasterTex, 1, 1)); wallMat.side = THREE.DoubleSide;
      const domeTex = canvasTex(1024, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(150,205,235,.16)'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(230,240,248,.85)'; g.lineWidth = 5; for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(i * w / 24, 0); g.lineTo(i * w / 24, h); g.stroke(); }
        g.lineWidth = 4; for (let j = 1; j <= 5; j++) { g.beginPath(); g.moveTo(0, j * h / 6); g.lineTo(w, j * h / 6); g.stroke(); }
      });
      const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
      // ---- suelo: círculo con rosetón (estrella de 12 puntas, anillos de latón y un rayo del color de cada boca) ----
      { const RF = R + 1, floorTex = canvasTex(1024, 1024, (g, w, h) => {
          const C = w / 2, sc = C / RF; g.fillStyle = '#eadfc8'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#d9cdb0'; g.beginPath(); g.arc(C, C, RC * sc, 0, 7); g.fill(); g.fillStyle = '#eadfc8'; g.beginPath(); g.arc(C, C, 15 * sc, 0, 7); g.fill();   // corona + centro
          bocas.forEach((a) => { const col = a === 0 ? '#e0b020' : A.alas.filter((q) => q.ang === a)[0].css; g.strokeStyle = col; g.lineWidth = 7 * sc; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(C + Math.cos(A.rad(a)) * 6 * sc, C + Math.sin(A.rad(a)) * 6 * sc); g.lineTo(C + Math.cos(A.rad(a)) * RF * sc, C + Math.sin(A.rad(a)) * RF * sc); g.stroke(); g.globalAlpha = 1; });
          g.fillStyle = '#b08a3c'; g.beginPath(); for (let k = 0; k < 24; k++) { const rr = (k % 2 ? 5 : 10.5) * sc, an = k * Math.PI / 12; g[k ? 'lineTo' : 'moveTo'](C + Math.cos(an) * rr, C + Math.sin(an) * rr); } g.fill();   // estrella central
          g.strokeStyle = '#b08a3c'; [6.5, 11.5, 15, RC, R].forEach((r, i) => { g.lineWidth = (i === 3 ? 6 : 3) * sc * 0.6; g.beginPath(); g.arc(C, C, r * sc, 0, 7); g.stroke(); });
          g.strokeStyle = 'rgba(120,100,70,.30)'; g.lineWidth = 2; for (let k = 0; k < 36; k++) { const an = k * Math.PI / 18; g.beginPath(); g.moveTo(C + Math.cos(an) * 15 * sc, C + Math.sin(an) * 15 * sc); g.lineTo(C + Math.cos(an) * RC * sc, C + Math.sin(an) * RC * sc); g.stroke(); }
        });
        flat(new THREE.CircleGeometry(RF, 72).rotateX(-Math.PI / 2), floorTex, 0xffffff, T.MX + cx, 0.03, T.MZ + cz); }
      // ---- muro exterior de la rotonda: 5 arcos entre las bocas (entrada + 4 alas) y un dintel sobre cada boca ----
      const bs = bocas.map((a) => a).sort((p, q) => p - q);
      bs.forEach((a, i) => { const next = i + 1 < bs.length ? bs[i + 1] : bs[0] + 360, a0 = a + half, a1 = next - half;
        const mt = mat(0xffffff, rep(plasterTex, Math.max(1, Math.round(A.rad(a1 - a0) * R / 6)), 1)); mt.side = THREE.DoubleSide;
        nxArcoMuro(T, cx, cz, R, a0, a1, H, 1.0, mt);
        nxArcoMuro(T, cx, cz, R, a - half, a + half, H - 7.6, 1.0, wallMat, { y0: 7.6, solid: false }); });
      // ---- cielorraso del anillo (entre las columnas y el muro) + tambor y domo de vidrio ----
      { const rg = new THREE.Mesh(new THREE.RingGeometry(RC - 0.4, R + 1.2, 72).rotateX(Math.PI / 2), mat(0xf2efe6)); rg.material.side = THREE.DoubleSide; T.put(rg, cx, YT, cz);
        const Rs = (RC * RC + RISE * RISE) / (2 * RISE), tm = Math.asin(RC / Rs), dome = new THREE.Mesh(new THREE.SphereGeometry(Rs, 56, 18, 0, Math.PI * 2, 0, tm), domeMat);
        T.put(dome, cx, YT + RISE - Rs, cz);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(RC + 0.1, RC + 0.1, 1.2, 48, 1, true), domeMat); T.put(drum, cx, YT + 0.6, cz);
        const cap = Toon.make(new THREE.CylinderGeometry(1.6, 2.0, 0.9, 16), 0x3a3f48, 0); T.put(cap, cx, YT + RISE + 0.1, cz); }
      // ---- anillo de columnas (cada 12°; se omiten las que taparían una boca) ----
      for (let k = 0; k < 30; k++) { const a = k * 12; if (bocas.some((b) => { const d = Math.abs(((a - b + 540) % 360) - 180); return d < halfC + 1.5; })) continue;
        const p = A.P(a, RC); const sh = Toon.make(new THREE.CylinderGeometry(0.55, 0.62, YT - 0.7, 10), 0xe6dcc6, 0); T.put(sh, p[0], (YT - 0.7) / 2 + 0.35, p[1]);
        const bs2 = Toon.make(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 10), 0xb08a3c, 0); T.put(bs2, p[0], 0.18, p[1]); const cp = Toon.make(new THREE.CylinderGeometry(0.9, 0.7, 0.5, 10), 0xb08a3c, 0); T.put(cp, p[0], YT - 0.25, p[1]);
        T.solid(p[0] - 0.62, p[0] + 0.62, p[1] - 0.62, p[1] + 0.62); T.count('columnas'); }
      // ---- fuente central + araña de luz bajo el domo ----
      { const basin = Toon.make(new THREE.CylinderGeometry(4.3, 4.5, 0.7, 28), 0x9a9486, 0); T.put(basin, cx, 0.35, cz);
        const water = new THREE.Mesh(new THREE.CircleGeometry(3.9, 28).rotateX(-Math.PI / 2), T.basic(0x4aa8d8, { transparent: true, opacity: 0.85 })); T.put(water, cx, 0.74, cz);
        const ped = Toon.make(new THREE.CylinderGeometry(0.7, 1.0, 2.2, 12), 0xcfc6b0, 0); T.put(ped, cx, 1.8, cz); const bowl = Toon.make(new THREE.CylinderGeometry(1.9, 0.9, 0.6, 16), 0xcfc6b0, 0); T.put(bowl, cx, 3.0, cz);
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 2.6, 8), T.basic(0xbfe6f2, { transparent: true, opacity: 0.55 })); T.put(jet, cx, 4.5, cz);
        T.solid(cx - 4.5, cx + 4.5, cz - 4.5, cz + 4.5, 0, 1.0);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 6, 40).rotateX(Math.PI / 2), T.basic(0xfff0c0, { fog: false })); T.put(ring, cx, YT + RISE - 5.2, cz);
        for (let k = 0; k < 12; k++) { const p = [cx + Math.cos(k * Math.PI / 6) * 3.6, cz + Math.sin(k * Math.PI / 6) * 3.6]; const bl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), T.basic(0xffe9a8, { fog: false })); T.put(bl, p[0], YT + RISE - 5.5, p[1]); }
        [0, 120, 240].forEach((a) => { const p = [cx + Math.cos(A.rad(a)) * 3.6, cz + Math.sin(A.rad(a)) * 3.6], rod = Toon.make(new THREE.CylinderGeometry(0.04, 0.04, 5.0, 4), 0x3a3f48, 0); T.put(rod, p[0], YT + RISE - 2.6, p[1]); });
        T.light(cx, YT - 3, cz, 0xffe3b8, 1.5, 75); T.light(cx, 2.4, cz, 0x9fd8ff, 0.8, 22); T.count('fuente'); }
      // ---- mobiliario de la plazoleta: bancas mirando a la fuente, materas con árbol, directorios ----
      [22.5, 90, 112.5, 157.5, 202.5, 247.5, 270, 337.5].forEach((a) => { const p = A.P(a, 13); nxMueble(T, 'banca', p[0], p[1], faceC(a)); });
      [22.5, 90, 180, 270, 337.5].forEach((a) => { const p = A.P(a, 19); nxMueble(T, 'matera', p[0], p[1], 0, { r: 1.1, h: 4.4 }); });
      [22.5, 90, 180, 270].forEach((a) => { const p = A.P(a, 22.2); nxMueble(T, 'directorio', p[0], p[1], faceC(a)); });
      [67, 157, 247, 292].forEach((a) => { const p = A.P(a, 22.4); nxMueble(T, 'basurero', p[0], p[1]); });
      // ---- las 4 alas (primer tramo) con su letrero sobre la boca ----
      A.alas.forEach((al) => nxAla(T, al));
      // letrero de la entrada (arriba de la boca a 0°)
      { const p = A.P(0, R - 0.3); T.sign('SALIDA ▸ PLAZA GRANDE Y ATRIO', 11, 1.3, '#12304a', p[0], 10.6, p[1], faceC(0)); }
      T.count('rotonda');
    }

    // Una ala en su primer tramo: corredor de A.W de ancho y A.STUB de largo en diagonal, piso del color del ala, techo con luminarias, letrero sobre la boca (v173: sin valla; la parte 2 la continúa hasta el corredor perimetral en 15_anexo_alas.js).
    function nxAla(T, al) {
      const A = ANEXO, a = al.ang, d = [Math.cos(A.rad(a)), Math.sin(A.rad(a))], n = [-d[1], d[0]], HW = A.W / 2, r0 = A.R - 0.6, r1 = A.R + A.STUB, HT = 7.2;
      const pt = (r, u) => [A.cx + d[0] * r + n[0] * u, A.cz + d[1] * r + n[1] * u];
      const L0 = pt(r0, HW), L1 = pt(r1, HW), R0 = pt(r0, -HW), R1 = pt(r1, -HW), M = pt((r0 + r1) / 2, 0), len = r1 - r0;
      T.wall(L0[0], L0[1], L1[0], L1[1], HT, 0.5, 0xd9cdb8); T.wall(R0[0], R0[1], R1[0], R1[1], HT, 0.5, 0xd9cdb8);
      T.box(len, 0.04, A.W, al.col, M[0], 0.04, M[1], { ry: -A.rad(a) });                                // piso del color del ala
      T.box(len, 0.3, A.W + 1, 0xf2efe6, M[0], HT + 0.15, M[1], { ry: -A.rad(a) });                      // techo
      for (let k = 0; k < 3; k++) { const q = pt(r0 + 3 + k * 6, 0), lm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, A.W - 3), T.basic(0xfff1c8, { fog: false })); lm.rotation.y = -A.rad(a); T.put(lm, q[0], HT - 0.05, q[1]); }
      T.light(M[0], HT - 1.2, M[1], 0xffe8c8, 0.8, 24);
      const ry = Math.atan2(-d[0], -d[1]);                                                                // giro de los letreros (miran hacia el centro); la valla de obra de la parte 1 ya no está: el tramo sigue en 15_anexo_alas.js
      { const q = pt(A.R - 0.5, 0); T.sign(al.nombre, 8.2, 1.3, al.css, q[0], 10.4, q[1], ry); }          // sobre la boca, mirando hacia el centro
      T.count('alas');
    }
    // ============================================================
    //  v191 · ENTRADA OESTE. Plano del cliente: la rotonda desemboca en un salón rectangular de 24 m de ancho (z ±12) que llega al portal del muro oeste del atrio (Plaza de las Flores).
    //  Antes: rotonda → corredor abovedado → fachada → plaza exterior → avenida con metro → terraza/atrio (116 m de por medio).
    //  Coordenadas del mall (x, z). Salón: de la rotonda (x ≈ −245) al muro oeste del atrio (x −170), z = ±PLAZA_ZN (12). Todo bajo techo: desde x −214 lo cubre la losa de la terraza (13,2 m) y de ahí a la rotonda una losa igual.
    //  · v191b: es un PASILLO GRANDE INTERIOR (no exterior): paredes macizas a los dos lados con 11 LOCALES de 11-12 m (norte: 6; sur: 4 al oeste de la abertura y 1 al este), 12 columnas delante de los locales y calle central de 20 m con palmeras, bancas y directorios. El costado SUR tiene una abertura de 14 m (x −197 … −183) a la Galería Suroeste (28_galeria_suroeste.js).
    //  · Las alas diagonales (45° y 315°) de la rotonda salen por detrás de las paredes (sus paredes cruzan z = ±19 en x ≈ −247).
    //  El portal del atrio (z ±8, alto 7,4 m) está en 01_mall_cuatro_pisos.js (muro) y 02_mall_recorrible.js (colisión).
    // ============================================================
    function nxEntrada(T) {
      const A = ANEXO, X0 = A.PLAZA_X0, XH = A.PLAZA_XH, ZN = A.PLAZA_ZN, cx = A.cx, XW = MALL.XW, TOPH = MALL.FY[3] - 0.6, XA = cx + 29.5;   // XA: donde arranca el vidrio (dentro del muro de la rotonda)
      const STONE = 0x8a7a68, BRASS = 0xb08a3c, DARK = 0x2a2e33, SD = A.GSO, DX0 = -197, DX1 = -183;   // abertura sur a la Galería Suroeste
      // ---- piso: una sola losa de baldosa de la rotonda al atrio ----
      mallTilePlane((X0 + XW + 0.6) / 2, 0.02, 0, XW + 0.6 - X0, 2 * ZN);
      // ---- alfombra de acceso por el eje (franja dorada con dos filetes azules) ----
      { const a = cx + 33, b = XW - 0.5, xm = (a + b) / 2, L = b - a; T.box(L, 0.06, 5, 0xe0b020, xm, 0.07, 0); [-1, 1].forEach((s) => T.box(L, 0.06, 0.4, 0x1f4f7a, xm, 0.08, s * 3.2)); }
      // ---- techo: la losa de la terraza llega hasta x −214; de ahí a la rotonda se prolonga una losa igual ----
      { const xa = XA - 0.6, L = XH - xa + 0.4; T.box(L, 0.6, 2 * ZN + 0.8, STONE, (xa + XH + 0.4) / 2, TOPH + 0.3, 0); T.box(L, 0.15, 2 * ZN + 0.8, 0xd9cdb8, (xa + XH + 0.4) / 2, TOPH - 0.07, 0); }
      // ---- columnas (12) delante de los locales, paredes macizas con zócalo y cornisa, y los LOCALES de las dos bandas ----
      const xs = [-238, -226, XH, -202, -190, -178], WC = 0xdcd2bc, DEP = 1.7;
      [-1, 1].forEach((s) => { const z = s * 9.6; xs.forEach((x) => { if (s < 0 && x > DX0 - 1 && x < DX1 + 1) return; T.box(1.1, TOPH, 1.1, 0xd9c9a8, x, TOPH / 2, z, { solid: true, y0: 0, y1: TOPH }); }); });
      [-1, 1].forEach((s) => { const zz = s * ZN, segs = s < 0 ? [[XA, DX0], [DX1, XW]] : [[XA, XW]];
        segs.forEach(([a, b]) => { T.wall(a, zz, b, zz, TOPH, 0.5, WC, { y0: 0 }); T.box(b - a, 0.5, 0.7, BRASS, (a + b) / 2, TOPH - 0.25, zz - s * 0.1); T.box(b - a, 0.4, 0.6, STONE, (a + b) / 2, 0.2, zz - s * 0.1); }); });
      T.box(0.5, 0.5, 0.6, BRASS, DX0, TOPH - 0.25, -ZN); T.box(0.5, 0.5, 0.6, BRASS, DX1, TOPH - 0.25, -ZN);
      T.box(0.5, TOPH, 0.7, BRASS, DX0, TOPH / 2, -ZN, { solid: true, y0: 0, y1: TOPH }); T.box(0.5, TOPH, 0.7, BRASS, DX1, TOPH / 2, -ZN, { solid: true, y0: 0, y1: TOPH });   // jambas de la abertura a la galería
      { const loc = (nom, col, xa, xb, zw, f) => { const w = xb - xa, xm = (xa + xb) / 2;   // f: hacia dónde mira el local (+1 al norte, −1 al sur); zw: la pared donde se apoya
          T.box(w - 0.5, 3.4, DEP, col, xm, 1.7, zw + f * DEP / 2, { solid: true, y0: 0, y1: TOPH }); T.box(w - 1.6, 1.6, 0.1, 0xcfe8f2, xm, 1.75, zw + f * (DEP + 0.03));
          T.box(w - 0.5, 0.3, DEP + 0.3, BRASS, xm, 3.55, zw + f * DEP / 2); T.sign(nom, Math.min(w - 1.0, 10.5), 1.1, '#14161a', xm, 4.35, zw + f * (DEP + 0.1), f > 0 ? 0 : Math.PI); };
        // norte (z = +12, miran al sur): de x −243 a −171 en 6 locales de 12 m
        [['JUGUETERÍA ARCO IRIS', 0xb99be0], ['CAFÉ DEL SALÓN', 0xe8c14a], ['HELADOS LUNA', 0xe8c14a], ['LIBRERÍA LA ESQUINA', 0xe8a060], ['JOYERÍA ORO', 0xe8c14a], ['MODA URBANA', 0xe58fc0]].forEach(([n, c], i) => loc(n, c, -243 + i * 12, -243 + (i + 1) * 12, ZN, -1));
        // sur (z = −12, miran al norte): 4 al oeste de la abertura y 1 al este
        [['ZAPATERÍA ANDINA', 0xe8c14a], ['TECNOPLAZA', 0xb99be0], ['DROGUERÍA SALUD', 0xe58fc0], ['ÓPTICA VISTA', 0xe8a060]].forEach(([n, c], i) => loc(n, c, -243 + i * 11.5, -243 + (i + 1) * 11.5, -ZN, 1));
        loc('CELULARES YA', 0xe8c14a, DX1, XW - 0.5, -ZN, 1); }
      // ---- luminarias emisivas, palmeras, bancas, materas, directorios ----
      { const lm = T.basic(0xfff1c8, { fog: false }); for (let x = -236; x < XW - 4; x += 12) [-5, 5].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(5, 0.12, 3.2), lm); T.put(p, x + 4, TOPH - 0.06, z); }); }
      [[-234, -7], [-234, 7], [-220, -7], [-220, 7], [-206, 7], [-176, 7]].forEach(([x, z]) => nxPalma(T, x, z, 7));
      [-232, -218, -206, -194, -180].forEach((x) => nxMueble(T, 'banca', x, 6.2, Math.PI)); [-232, -218, -206, -176].forEach((x) => nxMueble(T, 'banca', x, -6.2, 0));
      [[-226, -7], [-212, 7], [-198, 7], [-188, -7]].forEach(([x, z]) => nxMueble(T, 'matera', x, z, 0, { r: 0.9, h: 3.6 }));
      [[-210, -5, 0], [-210, 5, Math.PI]].forEach(([x, z, ry]) => nxMueble(T, 'directorio', x, z, ry));
      // ---- letreros: de cara a quien viene de la rotonda (hacia +X) y a quien viene del atrio (hacia −X) ----
      T.sign('ENTRADA OESTE ▸ PLAZA DE LAS FLORES · ATRIO', 15, 1.4, '#12304a', XH - 0.3, 10.6, 0, -Math.PI / 2); T.sign('◂ ROTONDA · PLAZA DE LAS AMÉRICAS', 14, 1.3, '#a8231c', XH + 0.3, 10.6, 0, Math.PI / 2);
      T.sign('PLAZA DE LAS FLORES · ATRIO DEL REFUGIO', 13, 1.4, '#12304a', XW - 0.72, 9.0, 0, -Math.PI / 2);
      T.sign('GALERÍA SUROESTE ▸ ZAPATOS · HOGAR · LIBRERÍA', 13, 1.0, '#6a3fa0', (DX0 + DX1) / 2, 11.2, -ZN + 0.5, 0);
      T.count('salon');
      // ---- gente del salón ----
      T.npc({ name: 'Guardia del salón', label: 'GUARDIA', shirt: 0x1f2a44, yaw: -Math.PI / 2, lines: [['Esta es la Entrada Oeste: de aquí se va a la rotonda, al cine y a las comidas.', 'Y por el portal del fondo, a la Plaza de las Flores y al atrio.']] }, -224, -6.5);
      T.npc({ name: 'Guardia del portal', label: 'GUARDIA', shirt: 0x1f2a44, yaw: Math.PI / 2, lines: [['Antes había que dar la vuelta por la avenida.', 'Ahora el salón llega hasta el atrio: no hay que salir.']] }, XW - 5, 6.5);
      T.npc({ name: 'Vecina del salón', label: 'VECINA', yaw: 0, lines: [['El metro lo pasaron a la avenida de afuera, ya no pasa por el medio.', 'Se oye más lejos, y se respira mejor.']] }, -212, 3);
      T.npc({ name: 'Cliente de la galería', label: 'CLIENTE', yaw: Math.PI, lines: [['Por esa abertura se pasa a la Galería Suroeste: zapatos, hogar y libros, todo bajo la terraza.']] }, DX0 - 3, -7.5);
      T.count('entrada');
    }
    function mallAnexo(c) {
      if (ANEXO.built) return ANEXO;
      ANEXO.built = true;
      const T = nxBase(c);
      nxRotonda(T);      // plazoleta central, domo, columnas, fuente, mobiliario, 4 alas (primer tramo)
      nxNiveles(T, c);   // v174 · PARTE 3: balcones en anillo (niveles 2 y 3), escaleras eléctricas, ascensores panorámicos y puentes
      nxCircuito(T);
      nxLocales(T);
      nxComidas(T);
      nxCine(T);         // v177 · PARTE 6: cine · PARTE 7: servicios, mobiliario, gente (fachada, lobby, control de boletos, pasillo de salas, 8 salas escalonadas)      // v176 · PARTE 5: zona de comidas · PARTE 6: cine · PARTE 7: servicios, mobiliario, gente (salón, 8 puestos, mesas, baños)      // v175 · PARTE 4: 21 locales, 3 anclas y 10 islas     // v173 · PARTE 2: alas en L y T + corredor perimetral (circuito)
      nxLocalesNiveles(T); // v182 · PARTE 9: locales en los niveles 2 y 3 de la rotonda
      nxBanosRotonda(T); // v190 · PARTE 11: baños HOMBRES / MUJERES en la rotonda (planta baja y niveles 2 y 3)
      nxServicios(T);    // v180 · PARTE 7: cajeros, baños del pasillo oeste, letreros, mobiliario y gente
      nxVida(T);         // v186 · PARTE 10: proyección y público en el cine, comensales sentados en la zona de comidas
      nxEntrada(T);      // v191 · salón «Entrada Oeste» de 24 m de la rotonda al atrio
      MALL.anexo = ANEXO;
      return ANEXO;
    }
    // ============================================================
    //  v173 · PARTE 2 del ANEXO. Geometría (u, v) = (x − cx, z − cz), en metros desde el centro de la rotonda.
    //  Corredor perimetral: 3 lados de A.SW = 10 m de ancho, ejes en u = −Q, v = +Q, v = −Q (Q = 45,3). El lado este (u = +Q) NO existe: lo cruzaría el corredor de entrada.
    //  Esquinas: 45° (norte) y 315° (este) = L (el ala desemboca de costado en el pasillo, que sigue solo hacia el oeste) · 135° (oeste) y 225° (sur) = T (el ala llega a la esquina y el pasillo sigue por dos lados).
    //  Con Q = 45,3 el tramo de la parte 1 (r = 51) termina justo en la boca de las esquinas en T, y en la mitad de la boca de las esquinas en L (le falta la pared derecha, 12 m en diagonal).
    //  Circuitos: rotonda → ala norte → pasillo norte → ala oeste → rotonda · rotonda → ala oeste → pasillo oeste → ala sur → rotonda · rotonda → ala sur → pasillo sur → ala este → rotonda.
    // ============================================================
    // piso o techo triangular (3 puntos en coordenadas del mall) a la altura y
    function nxTriangulo(T, p0, p1, p2, y, col) {
      const g = new THREE.BufferGeometry(), up = y > 1 ? -1 : 1;      // el techo mira hacia abajo, el piso hacia arriba
      g.setAttribute('position', new THREE.Float32BufferAttribute([p0[0], 0, p0[1], p1[0], 0, p1[1], p2[0], 0, p2[1]], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, up, 0, 0, up, 0, 0, up, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); g.setIndex([0, 1, 2]);
      const m = mat(col); m.side = THREE.DoubleSide;
      const me = new THREE.Mesh(g, m); me.position.set(T.MX, y, T.MZ); me.userData.noZone = true; scene.add(me); return me;
    }

    function nxCircuito(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, Q = 45.3, SW = 10, hs = SW / 2, HT = 7.2, WC = 0xd9cdb8, e = Q + hs, i = Q - hs, m = Q - 13.5, l = Q + 3.5;
      A.Q = Q; A.SW = SW; A.HT = HT; A.circuito = { e: e, i: i, m: m, l: l };
      const W = (u0, v0, u1, v1) => T.wall(cx + u0, cz + v0, cx + u1, cz + v1, HT, 0.5, WC);          // pared del corredor (coordenadas relativas a la rotonda)
      const col = (id) => A.alas.filter((q) => q.id === id)[0];
      // ---- paredes exteriores y tapas del lado este ----
      // v175: las paredes exteriores tienen un hueco donde salen las 3 anclas de 22 m (norte y sur en u −23…−1, oeste en v −11…11); ahí el frente es el del local
      W(-e, e, -23, e); W(-1, e, 0, e); W(35, e, 35.4, e); W(50.1, e, e, e);     // v176: el salón de comidas (u 0…35) y los 2 baños (u 35,4…50,1) hacen el resto de la pared norte
       W(-e, -e, -23, -e); W(-1, -e, 0, -e); W(35, -e, e, -e);     // v177: la fachada y la entrada del cine (u 0…35) hacen el resto de la pared sur
       W(-e, -e, -e, -11); W(-e, 11, -e, 18); W(-e, 25.5, -e, 26); W(-e, 33.5, -e, e);     // v180: los 2 baños del pasillo oeste (v 18…25,5 y 26…33,5) hacen su tramo de la pared exterior oeste
       W(e, i, e, i + 1); W(e, e - 1, e, e); W(e, -e, e, -e + 1); W(e, -i - 1, e, -i);     // v191: vanos de 8 m en las tapas este del pasillo norte (a NOROESTE) y del sur (a la Galería Suroeste): salen las pasarelas cortas (23_anexo_conexion.js)
      // ---- paredes interiores (dejan las bocas de las 4 alas) ----
      // v175: entre −25,5 y +25,5 m el frente es el de los 7 locales de cada lado (17_anexo_locales_alas.js); quedan macizos los extremos hasta las bocas
      W(-m, i, -25.5, i); W(25.5, i, m, i); W(l, i, e, i);          // lado norte, de la boca del ala oeste a la boca del ala norte
      W(-m, -i, -25.5, -i); W(25.5, -i, m, -i); W(l, -i, e, -i);    // lado sur
      W(-i, -m, -i, -25.5); W(-i, 25.5, -i, m);                       // lado oeste, entre las dos bocas en T
      // ---- esquinas en L (45° y 315°): la pared derecha del ala sigue 12 m en diagonal hasta el pasillo ----
      W(i, m, l, i); W(i, -m, l, -i);
      // ---- pisos: base de baldosa clara + franja de 0,8 m con el color de cada ala (guía de recorrido) ----
      T.box(2 * e, 0.04, SW, 0xe6dcc6, cx, 0.04, cz + Q); T.box(2 * e, 0.04, SW, 0xe6dcc6, cx, 0.04, cz - Q); T.box(SW, 0.04, 2 * i, 0xe6dcc6, cx - Q, 0.04, cz);
      T.box(Q, 0.06, 0.8, col('oeste').col, cx - Q / 2, 0.07, cz + Q); T.box(Q, 0.06, 0.8, col('norte').col, cx + Q / 2, 0.07, cz + Q);      // pasillo norte: mitad oeste naranja · mitad este azul
      T.box(0.8, 0.06, Q, col('oeste').col, cx - Q, 0.07, cz + Q / 2); T.box(0.8, 0.06, Q, col('sur').col, cx - Q, 0.07, cz - Q / 2);          // pasillo oeste: mitad norte naranja · mitad sur verde
      T.box(Q, 0.06, 0.8, col('sur').col, cx - Q / 2, 0.07, cz - Q); T.box(Q, 0.06, 0.8, col('este').col, cx + Q / 2, 0.07, cz - Q);          // pasillo sur: mitad oeste verde · mitad este rojo
      // triángulos de las bocas: L (el ala desemboca de costado) en 45° y 315°, T (el rincón interior) en 135° y 225°
      const tri = (a, b, c, al) => { nxTriangulo(T, [cx + a[0], cz + a[1]], [cx + b[0], cz + b[1]], [cx + c[0], cz + c[1]], 0.045, col(al).col); nxTriangulo(T, [cx + a[0], cz + a[1]], [cx + b[0], cz + b[1]], [cx + c[0], cz + c[1]], HT + 0.02, 0xf2efe6); };
      tri([m, i], [i, m], [l, i], 'norte'); tri([m, -i], [i, -m], [l, -i], 'este'); tri([-i, m], [-m, i], [-i, i], 'oeste'); tri([-i, -m], [-m, -i], [-i, -i], 'sur');
      // ---- techos del corredor ----
      T.box(2 * e + 0.6, 0.3, SW + 0.6, 0xf2efe6, cx, HT + 0.15, cz + Q); T.box(2 * e + 0.6, 0.3, SW + 0.6, 0xf2efe6, cx, HT + 0.15, cz - Q); T.box(SW + 0.6, 0.3, 2 * i, 0xf2efe6, cx - Q, HT + 0.15, cz);
      // ---- luminarias a lo largo de los tres pasillos y una luz cálida por lado ----
      const lamp = (x, z, ry) => { const lm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, SW - 4), T.basic(0xfff1c8, { fog: false })); lm.rotation.y = ry; T.put(lm, x, HT - 0.05, z); };
      for (let u = -Q + 4; u <= Q + 1; u += 9) { lamp(cx + u, cz + Q, 0); lamp(cx + u, cz - Q, 0); }
      for (let v = -Q + 13; v <= Q - 13; v += 9) lamp(cx - Q, cz + v, Math.PI / 2);
      T.light(cx, HT - 1.2, cz + Q, 0xffe8c8, 0.8, 42); T.light(cx, HT - 1.2, cz - Q, 0xffe8c8, 0.8, 42); T.light(cx - Q, HT - 1.2, cz, 0xffe8c8, 0.8, 42);
      // ---- letreros de las 4 esquinas (sobre la pared exterior, mirando al pasillo) ----
      T.sign('ALA NORTE', 8, 1.1, col('norte').css, cx + (i + l) / 2, 4.4, cz + e - 0.3, Math.PI);
      T.sign('ALA OESTE', 8, 1.1, col('oeste').css, cx - Q + 1, 4.4, cz + e - 0.3, Math.PI);
      T.sign('ALA SUR', 8, 1.1, col('sur').css, cx - Q + 1, 4.4, cz - e + 0.3, 0);
      T.sign('ALA ESTE', 8, 1.1, col('este').css, cx + (i + l) / 2, 4.4, cz - e + 0.3, 0);
      T.sign('◂ ALA OESTE  ·  ALA NORTE ▸', 11, 0.9, '#12304a', cx, 5.6, cz + i + 0.3, 0);       // sobre la pared interior del pasillo norte (la cara que mira al norte; se lee de oeste a este)
      T.sign('◂ ALA ESTE  ·  ALA SUR ▸', 11, 0.9, '#12304a', cx, 5.6, cz - i - 0.3, Math.PI);        // pasillo sur (cara que mira al sur: el que camina hacia ella tiene el este a su izquierda)
      T.count('circuito');
    }
    // ============================================================
    //  v174 · PARTE 3 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz). Niveles: YL = [0, 4.6, 9.2] (los mismos del mall).
    //  · Balcón en ANILLO (r 24,6 → 32,5) en el nivel 2 y en el 3, cerrado en forma de C: queda abierto frente a la entrada (0°, ±13°) para no tapar el domo al entrar. Cruza las bocas de las 4 alas (a 45°, 135°, 225° y 315°) como un mirador sobre cada ala; allí lleva baranda.
  //      El piso del anillo es un `floors` con `ring` y `holes` (groundAt en 02_mall_recorrible.js); la baranda interior (r = 24,6) deja huecos donde llegan los puentes y las escaleras.
    //  · Escaleras eléctricas (mallEscalera, con escalones que se mueven) en el oeste: tramo A (suelo → nivel 2) de u = −7,5 a −15 · descanso P1 (nivel 2) · tramo B (nivel 2 → 3) de u = −18 a −25, que termina sobre el anillo del nivel 3. v = +2,75 (entre dos columnas del anillo).
    //  · Un puente corto del descanso P1 al anillo del nivel 2 (v = −2,5) y 2 puentes largos sobre el vacío: nivel 2 en u = −9 y nivel 3 en u = +9, de lado a lado de la rotonda.
    //  · 2 ascensores panorámicos (a 90° y a 270°, pegados al muro): una cabina de vidrio que sube y baja 0 → 4,6 → 9,2 → 4,6 → 0 y se detiene 5 s en cada nivel; la puerta de cada piso solo se abre cuando la cabina está ahí.
    // ============================================================
    function nxNiveles(T, c) {
      const A = ANEXO, cx = A.cx, cz = A.cz, MX = T.MX, MZ = T.MZ, YL = [0, 4.6, 9.2], R0 = 24.6, R1 = 32.5, AE = 13, SX = 1.6, rad = A.rad;
      A.YL = YL; A.R0 = R0; A.R1 = R1; A.AE = AE; A.niveles = { escaleras: [], puentes: [], ascensores: [] };
      const slabMat = mat(0xd8cfba); slabMat.side = THREE.DoubleSide;
      const steel = new THREE.MeshBasicMaterial({ color: 0x3a3a40, side: THREE.DoubleSide });
      // ---- piso en anillo con ventanas para los pozos de los ascensores (a 90° y 270°) ----
      const ringArc = (a0, a1, y) => { const g = new THREE.RingGeometry(R0, R1, Math.max(8, Math.ceil((a1 - a0) / 3.5)), 1, rad(a0), rad(a1 - a0)).rotateX(Math.PI / 2); const me = new THREE.Mesh(g, slabMat); me.position.set(MX + cx, y - 0.02, MZ + cz); scene.add(me); return me; };
      const hole = (s) => ({ minX: MX + cx - SX, maxX: MX + cx + SX, minZ: MZ + cz + Math.min(s * 29.0, s * 32.5), maxZ: MZ + cz + Math.max(s * 29.0, s * 32.5) });
      [1, 2].forEach((k) => {
        const y = YL[k];
        ringArc(AE, 82, y); ringArc(98, 262, y); ringArc(278, 360 - AE, y);
        [1, -1].forEach((s) => {                                                                              // relleno de la ventana (el pozo queda abierto)
          T.box(9, 0.05, 5, 0xd8cfba, cx, y - 0.04, cz + s * 26.5); T.box(2.9, 0.05, 3.5, 0xd8cfba, cx - 3.05, y - 0.04, cz + s * 30.75); T.box(2.9, 0.05, 3.5, 0xd8cfba, cx + 3.05, y - 0.04, cz + s * 30.75);
        });
        nxArcoMuro(T, cx, cz, R0, AE, 360 - AE, 0.4, 0.3, steel, { solid: false, y0: y - 0.4 });             // canto de la losa
        floors.push({ minX: MX + cx - R1, maxX: MX + cx + R1, minZ: MZ + cz - R1, maxZ: MZ + cz + R1, y, ring: { cx: MX + cx, cz: MZ + cz, r0: R0, r1: R1, a0: AE, a1: 360 - AE }, holes: [hole(1), hole(-1)] });
        // tapas de la C (frente a la entrada) y barandas sobre las bocas de las alas
        [AE, 360 - AE].forEach((a) => { const p0 = A.P(a, R0), p1 = A.P(a, R1); T.wall(p0[0], p0[1], p1[0], p1[1], 1.1, 0.12, 0xbfc8cf, { y0: y }); });
        [45, 135, 225, 315].forEach((a) => { nxArcoMuro(T, cx, cz, R1 + 0.15, a - 11, a + 11, 1.0, 0.15, T.glass(0.3), { y0: y }); nxArcoMuro(T, cx, cz, R1 + 0.15, a - 11, a + 11, 0.07, 0.15, steel, { y0: y + 1.0, solid: false }); });
      });
      // ---- baranda interior del anillo (r = 24,6) con huecos para los puentes y las escaleras ----
      const railArcs = (y, gaps) => { let cur = AE + 2; gaps.slice().sort((p, q) => p[0] - q[0]).concat([[360 - AE - 2, 400]]).forEach((g) => { if (g[0] - cur > 0.5) { nxArcoMuro(T, cx, cz, R0 + 0.05, cur, g[0], 1.0, 0.1, T.glass(0.3), { y0: y }); nxArcoMuro(T, cx, cz, R0 + 0.05, cur, g[0], 0.07, 0.12, steel, { y0: y + 1.0, solid: false }); } cur = Math.max(cur, g[1]); }); };
      railArcs(YL[1], [[107, 116], [244, 253], [182, 190]]);                    // nivel 2: puente en u = −9 (a 111° y 249°) y puente corto del descanso (a 186°)
      railArcs(YL[2], [[64, 73], [287, 296], [169, 178.5]]);                     // nivel 3: puente en u = +9 (a 68° y 292°) y la llegada del tramo B (a 174°)
      // baranda de vidrio recta alineada a un eje (coordenadas relativas al centro)
      const rail = (x0, z0, x1, z1, y) => {
        const w = Math.max(0.06, Math.abs(x1 - x0)), d = Math.max(0.06, Math.abs(z1 - z0)), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
        T.put(new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, d), T.glass(0.3)), xm, y + 0.55, zm);
        T.box(Math.max(0.12, w), 0.07, Math.max(0.12, d), 0x3a3a40, xm, y + 1.07, zm);
        T.solid(Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1, Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1, y, y + 1.1);
      };
      // ---- puentes sobre el vacío: losa de 3 m, viga de acero por debajo y baranda de vidrio ----
      const puente = (u, y, nivel) => {
        const len = 47.6;
        T.box(3, 0.2, len, 0xd8cfba, cx + u, y - 0.12, cz); T.box(1.2, 0.35, len, 0x6d6a63, cx + u, y - 0.4, cz);
        floors.push({ minX: MX + cx + u - 1.5, maxX: MX + cx + u + 1.5, minZ: MZ + cz - len / 2, maxZ: MZ + cz + len / 2, y });
        [-1.5, 1.5].forEach((q) => rail(cx + u + q, cz - 23.4, cx + u + q, cz + 23.4, y));
        A.niveles.puentes.push({ u, y, nivel }); T.count('niveles');
      };
      puente(-9, YL[1], 2); puente(9, YL[2], 3);
      // ---- torre de escaleras eléctricas (oeste) ----
      const ctxE = { MX, MZ, pm: c.pm, PQ: c.PQ, glass: c.glassMat, signTex: c.signTex, basic: c.basic };
      const VC = 2.75, HW = 1.5;
      const tramo = (x0, y0, x1, y1) => {
        mallEscalera({ x0: cx + x0, y0, x1: cx + x1, y1, zc: cz + VC, halfW: HW, lanes: 2, moving: true, dirs: [-1, 1], ctx: ctxE });   // z<0 baja · z>0 sube (como las del mall)
        floors.push({ minX: MX + cx + Math.min(x0, x1), maxX: MX + cx + Math.max(x0, x1), minZ: MZ + cz + VC - HW, maxZ: MZ + cz + VC + HW, ramp: { axis: 'x', a: MX + cx + x0, b: MX + cx + x1, ya: y0, yb: y1 } });
        const run = Math.abs(x1 - x0), sx = Math.sign(x1 - x0), n = Math.ceil(run / 2);
        for (let j = 0; j < n; j++) {                                                                          // costados de vidrio y divisoria: solo frenan a quien va por la rampa
          const xa = x0 + sx * j * 2, xb = x0 + sx * Math.min(run, (j + 1) * 2), xc = (xa + xb) / 2, h = y0 + (y1 - y0) * (xc - x0) / (x1 - x0);
          [-1, 1].forEach((q) => T.solid(Math.min(xa, xb) + cx, Math.max(xa, xb) + cx, cz + VC + q * (HW - 0.02) - 0.12, cz + VC + q * (HW - 0.02) + 0.12, h - 0.3, h + 1.2));
          T.solid(Math.min(xa, xb) + cx, Math.max(xa, xb) + cx, cz + VC - 0.14, cz + VC + 0.14, h - 0.3, h + 0.9);
        }
        A.niveles.escaleras.push({ x0, y0, x1, y1, v: VC }); T.count('niveles');
      };
      tramo(-7.5, YL[0], -15, YL[1]);                                                                         // A: suelo → nivel 2
      tramo(-18, YL[1], -25, YL[2]);                                                                          // B: nivel 2 → nivel 3 (termina sobre el anillo del nivel 3)
      T.solid(cx - 15, cx - 11.5, cz + VC - HW, cz + VC + HW, -0.3, 1.0);                                    // bajo el tramo A no se pasa a pie
      // descanso P1 (nivel 2) entre los dos tramos, con baranda; el puente corto lo une al anillo
      T.box(3, 0.2, 8.3, 0xd8cfba, cx - 16.5, YL[1] - 0.12, cz + 0.25); T.box(2.2, 0.3, 8.3, 0x6d6a63, cx - 16.5, YL[1] - 0.36, cz + 0.25);
      floors.push({ minX: MX + cx - 18, maxX: MX + cx - 15, minZ: MZ + cz - 3.9, maxZ: MZ + cz + 4.4, y: YL[1] });
      rail(cx - 18, cz + 4.4, cx - 15, cz + 4.4, YL[1]); rail(cx - 18, cz - 3.9, cx - 15, cz - 3.9, YL[1]); rail(cx - 15, cz - 3.9, cx - 15, cz + VC - HW - 0.05, YL[1]); rail(cx - 18, cz - 1.3, cx - 18, cz + VC - HW - 0.05, YL[1]);
      T.box(6.6, 0.2, 2.4, 0xd8cfba, cx - 21.3, YL[1] - 0.12, cz - 2.5); T.box(2.0, 0.3, 6.6, 0x6d6a63, cx - 21.3, YL[1] - 0.36, cz - 2.5, { ry: Math.PI / 2 });
      floors.push({ minX: MX + cx - 24.8, maxX: MX + cx - 18, minZ: MZ + cz - 3.7, maxZ: MZ + cz - 1.3, y: YL[1] });
      rail(cx - 24.8, cz - 3.7, cx - 18, cz - 3.7, YL[1]); rail(cx - 24.8, cz - 1.3, cx - 18, cz - 1.3, YL[1]);
      // ---- ascensores panorámicos ----
      const ctrl = [];
      const ascensor = (s, off) => {
        const zA = s * 29.0, zB = s * 32.5, zc = (zA + zB) / 2, zmin = Math.min(zA, zB), zmax = Math.max(zA, zB);
        [-1, 1].forEach((q) => { T.put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 11.4, 3.5), T.glass(0.25)), cx + q * SX, 5.7, cz + zc); T.solid(cx + q * SX - 0.1, cx + q * SX + 0.1, cz + zmin, cz + zmax, -0.3, 11.2);
          [zA, zB].forEach((z) => T.box(0.16, 11.4, 0.16, 0x9ba1a9, cx + q * SX, 5.7, cz + z)); });
        T.box(3.6, 0.2, 3.9, 0x9ba1a9, cx, 11.4, cz + zc);
        // cabina (piezas sueltas que suben y bajan juntas) y su piso, que es el que lleva al jugador (groundAt)
        const parts = [], addP = (m, dy) => { m.userData.dyn = true; parts.push([m, dy]); return m; };
        addP(T.box(2.8, 0.15, 3.0, 0x8d939c, cx, 0, cz + zc), -0.075);
        [-1, 1].forEach((q) => addP(T.put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 3.0), T.glass(0.3)), cx + q * 1.4, 0, cz + zc), 1.2));
        addP(T.put(new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.3, 0.05), T.glass(0.3)), cx, 0, cz + zB - s * 0.1), 1.2);
        addP(T.box(2.8, 0.1, 3.0, 0x9ba1a9, cx, 0, cz + zc), 2.4);
        addP(T.put(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 2.0), T.basic(0xfff1c8, { fog: false })), cx, 0, cz + zc), 2.33);
        const f0 = zA - s * 0.1, f1 = zB - s * 0.05, cf = { minX: MX + cx - 1.4, maxX: MX + cx + 1.4, minZ: MZ + cz + Math.min(f0, f1), maxZ: MZ + cz + Math.max(f0, f1), y: 0 }; floors.push(cf);   // el borde de la puerta se mete 10 cm bajo el piso del anillo: sin rendija
        // puertas de cada piso: cristal + colisión que solo se quita cuando la cabina está parada ahí
        const gz = zA - s * 0.25, gates = [];
        [0, 1, 2].forEach((k) => {
          const gm = T.put(new THREE.Mesh(new THREE.BoxGeometry(2 * SX - 0.2, 2.3, 0.06), T.glass(0.4)), cx, YL[k] + 1.15, cz + gz); gm.userData.dyn = true;
          const col = T.solid(cx - SX + 0.1, cx + SX - 0.1, cz + gz - 0.1, cz + gz + 0.1, YL[k] - 0.2, YL[k] + 2.4);
          col.dyn = true; gates.push({ gm, col, o: { minX: col.minX, maxX: col.maxX, minZ: col.minZ, maxZ: col.maxZ } });
          T.box(2 * SX - 0.2, 0.12, 0.12, 0x3a3a40, cx, YL[k] + 2.35, cz + gz);
          if (k < 2) T.sign('ASCENSOR PANORÁMICO', 5, 0.7, '#12304a', cx, YL[k] + 2.8, cz + gz - s * 0.1, s > 0 ? Math.PI : 0);
        });
        const seq = [0, 1, 2, 1]; let lastY = -99;
        animated.push((dt, t) => {
          const tt = (((t + off) % 28) + 28) % 28, idx = Math.floor(tt / 7), wi = tt - idx * 7, a = seq[idx], b = seq[(idx + 1) % 4];
          let y, lvl = -1; if (wi < 5) { y = YL[a]; lvl = a; } else { const k = (wi - 5) / 2; y = YL[a] + (YL[b] - YL[a]) * k * k * (3 - 2 * k); }
          if (Math.abs(y - lastY) > 1e-4) { lastY = y; cf.y = y; parts.forEach((q) => { q[0].position.y = y + q[1]; }); }
          const wch = (typeof API !== 'undefined') ? API.watch : null;
          const near = wch && Math.abs(wch.x - (MX + cx)) < SX + 0.3 && Math.abs(wch.z - (MZ + cz + gz)) < 0.9;     // si alguien está parado en la puerta, no se cierra encima de él
          gates.forEach((g, k) => { const open = (lvl === k && wi > 0.6 && wi < 4.6) || (near && lvl === k); g.gm.visible = !open; const o = g.o, c2 = g.col; if (open) { c2.minX = c2.maxX = c2.minZ = c2.maxZ = 1e9; } else { c2.minX = o.minX; c2.maxX = o.maxX; c2.minZ = o.minZ; c2.maxZ = o.maxZ; } });
        });
        ctrl.push({ s, cf, hole: hole(s) }); A.niveles.ascensores.push({ s, off, zA, zB, SX }); T.count('niveles');
      };
      ascensor(1, 0); ascensor(-1, 14);
      A.niveles.cabinas = ctrl;
      // ---- letreros de nivel en el muro oeste ----
      T.sign('NIVEL 2  ·  ESCALERAS Y ASCENSORES', 9, 1.0, '#12304a', cx - 32.35, YL[1] + 2.3, cz, Math.PI / 2);
      T.sign('NIVEL 3  ·  MIRADOR', 9, 1.0, '#12304a', cx - 32.35, YL[2] + 2.3, cz, Math.PI / 2);
    }
    // ============================================================
    //  v175 · PARTE 4 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz).
    //  · Frentes interiores (D = 6 m): sobre las paredes interiores del corredor (v = +40,3 · v = −40,3 · u = −40,3) van 7 locales por lado entre −25,5 y +25,5 m (el resto de la pared queda maciza: ahí empiezan las paredes en diagonal de las alas).
    //    Miran al pasillo y se internan hacia la rotonda; el fondo (a 34,3 m del centro) deja 0,8 m libres hasta el muro de la rotonda (33,5 m).
    //  · Anclas (22 × 16 m, altura 7): salen hacia AFUERA del anillo, donde antes había pared exterior: «ALMACENES PLAZA» (norte, u −23…−1) · «ELECTRO AMÉRICAS» (sur, u −23…−1) · «DEPORTES AMÉRICAS» (oeste, v −11…11).
    //  · Islas: quioscos de 2,6 m con techo de color, mostrador, letrero por los dos lados y a veces vendedor. Van corridas al costado de la línea central de cada pasillo y de cada ala (el eje queda libre).
    //  nxLocal (fragmento 11, de Sebas) no se modificó: nxPonLocal lo llama, anota el local en ANEXO.locales y le suma un panel de luz en el techo (emisivo, sin costo de luz real).
    // ============================================================
    function nxPonLocal(T, o) {
      const A = ANEXO, dir = o.dir, W = o.W, D = o.D, H = o.H || 5.4, alongZ = dir[1] !== 0;
      nxLocal(T, o);
      const p = [o.x + dir[0] * D * 0.5, o.z + dir[1] * D * 0.5];                                                  // panel de luz del techo (emisivo)
      const lm = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? W - 1.4 : 0.9, 0.05, alongZ ? 0.9 : W - 1.4), T.basic(0xfff1c8, { fog: false })); T.put(lm, p[0], H - 0.12, p[1]);
      const x0 = alongZ ? o.x - W / 2 : Math.min(o.x, o.x + dir[0] * D), x1 = alongZ ? o.x + W / 2 : Math.max(o.x, o.x + dir[0] * D), z0 = alongZ ? Math.min(o.z, o.z + dir[1] * D) : o.z - W / 2, z1 = alongZ ? Math.max(o.z, o.z + dir[1] * D) : o.z + W / 2;
      const du = o.doorU || 0, l = [dir[1], -dir[0]], door = [o.x + l[0] * du, o.z + l[1] * du];
      A.locales.push({ name: o.name, kind: o.kind, W, D, ancla: !!o.ancla, rect: [x0, x1, z0, z1], front: [door[0] - dir[0] * 2.6, door[1] - dir[1] * 2.6], inside: [door[0] + dir[0] * 0.9, door[1] + dir[1] * 0.9] });
    }

    // isla / quiosco: mostrador sólido, techo de color sobre 4 postes y letrero por los dos lados (ry = giro del quiosco)
    function nxIsla(T, x, z, ry, name, col, css, vendedor) {
      const c = Math.cos(ry), s = Math.sin(ry), R = (u, v) => [x + c * u + s * v, z - s * u + c * v];
      T.box(2.6, 1.0, 1.1, 0x5a3a1f, x, 0.5, z, { ry, solid: true }); T.box(2.8, 0.08, 1.3, 0xe8dcc8, x, 1.04, z, { ry });
      T.box(3.0, 0.14, 2.0, col, x, 3.0, z, { ry });
      [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]].forEach((q) => { const p = R(q[0], q[1]); T.box(0.1, 3.0, 0.1, 0x3a3a40, p[0], 1.5, p[1]); });
      [1, -1].forEach((q) => { const p = R(0, q * 1.05); T.sign(name, 2.6, 0.5, css, p[0], 3.45, p[1], q > 0 ? ry : ry + Math.PI); });
      const p2 = R(0, 0.95); T.box(0.9, 0.3, 0.4, 0x14161a, p2[0], 1.2, p2[1], { ry });
      if (vendedor) { const p = R(0, 1.05); T.npc({ name: 'Vendedor', label: 'VENDEDOR', yaw: Math.atan2(-s, -c), lines: [['Todavía tengo existencias, llevá lo que quieras.', 'Nadie viene a pagar, pero yo sigo abriendo.'], ['Antes esto era un hormiguero.', 'Ahora hasta el eco me hace compañía.']][(A_N.isla++) % 2] }, p[0], p[1]); }
      T.count('islas');
    }
    const A_N = { isla: 0 };

    function nxLocales(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, i = A.circuito.i, SH = 25.5, D = 6;
      A.locales = []; A_N.isla = 0; let n = 0;
      // ---- frentes interiores: [ancho, rubro, nombre, color del letrero] ----
      const lado = (dir, x0, z0, fila, alongX) => {
        let u = -SH; fila.forEach((f) => { const W = f[0], uc = u + W / 2, p = alongX ? [x0 + uc, z0] : [x0, z0 + uc]; nxPonLocal(T, { x: p[0], z: p[1], dir, W, D, kind: f[1], name: f[2], col: f[3], i: n++ }); u += W; });
      };
      lado([0, -1], cx, cz + i, [[10, 'books', 'LIBRERÍA PÁGINAS', '#6a3a1a'], [5, 'jewel', 'JOYERÍA ORO', '#3a2a4a'], [8, 'optics', 'ÓPTICA VISIÓN', '#1f4f7a'], [5, 'ice', 'HELADOS POLO', '#d94a8a'], [8, 'shoes', 'ZAPATOS RUTA', '#6a3a1a'], [5, 'toys', 'JUGUETES SOL', '#2f6fd6'], [10, 'pharm', 'DROGUERÍA VIDA', '#1f6f3a']], true);       // norte
      lado([0, 1], cx, cz - i, [[8, 'cafe', 'CAFÉ ANDES', '#5a3a1f'], [6, 'cloth', 'MODA JOVEN', '#3a3a48'], [5, 'tech', 'CELULARES YA', '#14161a'], [10, 'sport', 'SPORT 90', '#1f2a44'], [5, 'jewel', 'RELOJES', '#3a2a4a'], [8, 'shop', 'REGALOS', '#6a5a4a'], [9, 'books', 'PAPELERÍA', '#4a3a2a']], true);                          // sur
      lado([1, 0], cx - i, cz, [[6, 'toys', 'JUEGOS', '#d9482b'], [10, 'cloth', 'BOUTIQUE LUNA', '#3a3a48'], [5, 'optics', 'LENTES', '#1f4f7a'], [8, 'cafe', 'PANADERÍA', '#5a3a1f'], [5, 'ice', 'FRUTAS Y JUGOS', '#d94a8a'], [8, 'tech', 'COMPUTADORES', '#14161a'], [9, 'shoes', 'CALZADO', '#6a3a1a']], false);                                      // oeste
      // ---- 3 anclas (hacia afuera del anillo) ----
      const e = A.circuito.e;
      nxPonLocal(T, { x: cx - 12, z: cz + e, dir: [0, 1], W: 22, D: 16, H: 7, kind: 'cloth', name: 'ALMACENES PLAZA', col: '#7a1f1f', i: n++, ancla: true, npc: false });
      nxPonLocal(T, { x: cx - 12, z: cz - e, dir: [0, -1], W: 22, D: 16, H: 7, kind: 'tech', name: 'ELECTRO AMÉRICAS', col: '#14161a', i: n++, ancla: true, npc: false });
      nxPonLocal(T, { x: cx - e, z: cz, dir: [-1, 0], W: 22, D: 16, H: 7, kind: 'sport', name: 'DEPORTES AMÉRICAS', col: '#1f2a44', i: n++, ancla: true, npc: false });
      // ---- islas: corridas del eje (el eje del pasillo queda libre) ----
      const Q = A.Q, isl0 = A.stats.islas || 0;
      [[10, 'FLORES', 0xd94a8a, '#8a2a5a', true], [24, 'CELULARES', 0x2f6fd6, '#14161a', false]].forEach((q) => nxIsla(T, cx + q[0], cz + Q + 2.0, 0, q[1], q[2], q[3], q[4]));
      [[-12, 'HELADOS', 0x7dd6e0, '#d94a8a', true], [12, 'GAFAS', 0xf2c230, '#1f4f7a', false]].forEach((q) => nxIsla(T, cx + q[0], cz - Q - 2.0, 0, q[1], q[2], q[3], q[4]));
      [[-16, 'JUGOS', 0x7dff6a, '#1f6f3a', true], [16, 'RELOJES', 0xb9805a, '#3a2a4a', false]].forEach((q) => nxIsla(T, cx - Q - 2.0, cz + q[0], Math.PI / 2, q[1], q[2], q[3], q[4]));
      [[45, 'INFORMACIÓN', 0x3a8fd6, '#1f4f7a'], [135, 'RECARGAS', 0xe08a1e, '#14161a'], [225, 'PASTELERÍA', 0xf4a0b0, '#6a3a1a'], [315, 'CAFÉ EXPRESO', 0x8a5a3a, '#5a3a1f']].forEach((q, k) => {
        const a = A.rad(q[0]), ax = [Math.cos(a), Math.sin(a)], nn = [-ax[1], ax[0]], p = [cx + ax[0] * 44 + nn[0] * 3.0, cz + ax[1] * 44 + nn[1] * 3.0];     // 44 m del centro, 3 m al costado del eje
        nxIsla(T, p[0], p[1], -a, q[1], q[2], q[3], k % 2 === 0);
      });
      A.stats.anclas = 3; A.cantIslas = (A.stats.islas || 0) - isl0;       // v180: las islas de las galerías del atrio también suman a stats.islas; esta cuenta es solo la del anexo
    }
    // ============================================================
    //  v176 · PARTE 5 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz).
    //  · Salón: u 0…35, v 50,3…70 (HT = 7,2). Abierto al pasillo norte en todo su frente (35 m, sin pared: el pasillo de entrada mide 35 m); paredes oeste, este y norte; techo con paneles de luz emisivos; letrero «ZONA DE COMIDAS» sobre el frente.
    //  · 8 puestos: 7 sobre la pared norte (u centros 2,5 + 5·k, de 5 m de ancho) y 1 sobre la pared oeste (v = 58). Cada uno: mostrador sólido, vitrina de vidrio, cocina de acero, campana, menú y letrero colgante, cocinero.
    //  · Comedor: 12 mesas redondas con 4 sillas (filas v = 54,5 y 62,5; u = 8 + 5·k) y 3 mesas largas con bancas (v = 58,5; u = 10,5 · 20,5 · 30,5). Pasillos libres en u = 15,5 y u = 25,5 y en las franjas v ≈ 52, 56,5 y 65,2.
  //      Las mesas tienen colisión; las sillas y bancas no (son de adorno, para no cerrar los pasillos).
    //  · Estación de bandejas y reciclaje en la pared oeste (v 62…66) con 3 basureros.
    //  · Baños (al este del salón, sobre la pared exterior norte, u 35,4…50,1): HOMBRES y MUJERES, 7,2 × 7,5 m, puerta de 2,6 m al pasillo (frente a la boca del ala norte), cubículos, lavamanos y espejos.
    //  La pared exterior norte (15_anexo_alas.js) se parte: queda 1 m en u −1…0 y el resto lo hacen el salón y los baños.
    // ============================================================
    function nxMesaRedonda(T, x, z, k) {
      const A = ANEXO, top = Toon.make(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 16), k % 2 ? 0xe8dcc8 : 0xcfa66a, 0); top.position.set(T.MX + x, 0.78, T.MZ + z); scene.add(top);
      const ped = Toon.make(new THREE.CylinderGeometry(0.07, 0.16, 0.76, 8), 0x3a3a40, 0); ped.position.set(T.MX + x, 0.38, T.MZ + z); scene.add(ped);
      T.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 0.9);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((q, j) => {
        const sx = x + q[0] * 0.95, sz = z + q[1] * 0.95, col = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][(k + j) % 4];
        T.box(0.42, 0.06, 0.42, col, sx, 0.46, sz); T.box(q[0] ? 0.05 : 0.42, 0.42, q[0] ? 0.42 : 0.05, col, sx + q[0] * 0.2, 0.7, sz + q[1] * 0.2);
        A.comidas.sillas++;
      });
      A.comidas.mesas++; A.comidas.redondas.push([x, z]);
    }
    function nxMesaLarga(T, x, z, k) {
      const A = ANEXO;
      T.box(3.0, 0.06, 0.9, 0x8a6a3a, x, 0.78, z); [-1.3, 1.3].forEach((q) => T.box(0.1, 0.76, 0.8, 0x3a3a40, x + q, 0.38, z));
      T.solid(x - 1.5, x + 1.5, z - 0.45, z + 0.45, 0, 0.9);
      [-1, 1].forEach((q) => { T.box(3.0, 0.06, 0.32, 0xc2342d, x, 0.46, z + q * 0.82); [-1.3, 1.3].forEach((p) => T.box(0.08, 0.44, 0.28, 0x3a3a40, x + p, 0.22, z + q * 0.82)); A.comidas.sillas += 6; });
      A.comidas.mesas++; A.comidas.largas.push([x, z]);
    }

    // puesto de comida: (x, z) = centro del puesto sobre la pared; f = vector unitario hacia los clientes; 5 m de frente × 3,5 m de fondo
    function nxPuesto(T, x, z, f, name, css, menu, k) {
      const A = ANEXO, th = Math.atan2(f[0], f[1]), c = Math.cos(th), s = Math.sin(th), P = (a, d) => [x + c * a + s * d, z - s * a + c * d], o = { ry: th };
      [-2.5, 2.5].forEach((a) => { const p = P(a, 1.75); T.box(0.12, 2.6, 3.5, 0xe8dcc8, p[0], 1.3, p[1], { ry: th, solid: true }); });                  // costados del puesto
      let p = P(0, 2.7); T.box(4.6, 1.0, 0.8, 0x6a4a2a, p[0], 0.5, p[1], { ry: th, solid: true }); T.box(4.8, 0.06, 1.0, 0xe8dcc8, p[0], 1.03, p[1], o);             // mostrador
      p = P(0, 3.1); T.put(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 0.04), T.glass(0.3)), {}), p[0], 1.32, p[1]).rotation.y = th;              // vitrina
      [-1.4, 1.4].forEach((a) => { const q = P(a, 1.0); T.box(1.6, 0.9, 0.7, 0xb9bec4, q[0], 0.45, q[1], { ry: th, solid: true }); });                                  // cocina de acero
      p = P(0, 1.0); T.box(3.6, 0.5, 1.4, 0x9ba1a9, p[0], 2.45, p[1], o);                                                                                            // campana
      p = P(0, 0.15); T.sign(menu, 4.0, 1.0, '#14161a', p[0], 2.0, p[1], th);                                                                                         // menú contra la pared
      p = P(0, 3.3); T.sign(name, 4.4, 0.8, css, p[0], 3.5, p[1], th);                                                                                                 // letrero colgante
      p = P(0.4, 1.85); T.npc({ name: 'Cocinero', label: 'COCINERO', yaw: th, shirt: 0xf4f6f8, lines: [['Hoy no hay fila, pero la plancha sigue caliente.', 'Pedí lo que quieras: igual me sobra todo.'], ['Cocino por costumbre.', 'Si el olor te dio hambre, el puesto funciona.']][k % 2] }, p[0], p[1]);
      const fr = P(0, 3.9); A.comidas.puestos.push({ name, front: fr, rect: [Math.min(P(-2.5, 0)[0], P(2.5, 3.5)[0]), Math.max(P(-2.5, 0)[0], P(2.5, 3.5)[0]), Math.min(P(-2.5, 0)[1], P(2.5, 3.5)[1]), Math.max(P(-2.5, 0)[1], P(2.5, 3.5)[1])] });
      T.count('puestos');
    }

    // baño: bloque con la puerta de 2,6 m sobre el lado sur (el del pasillo); xc = centro, w ancho, d fondo; tipo 'H' u 'M'; vBase = v de la pared de la puerta (por defecto la pared exterior norte) y lista = dónde anotarlo (v177: el cine lo usa con vBase = −64)
    function nxBano(T, xc, w, d, tipo, vBase, lista) {
      const A = ANEXO, e = A.circuito.e, cx = A.cx, cz = A.cz, x0 = cx + xc - w / 2, x1 = cx + xc + w / 2, z0 = cz + (vBase === undefined ? e : vBase), z1 = z0 + d, X = cx + xc;
      T.rectWalls(x0, x1, z0, z1, { h: 7.2, gaps: { s: [[X - 1.3, X + 1.3]] }, col: 0xdce6e6 });
      T.box(w, 0.04, d, tipo === 'H' ? 0xb9d2e6 : 0xe6c1d6, X, 0.04, (z0 + z1) / 2); T.box(w + 0.3, 0.2, d + 0.3, 0xf2efe6, X, 3.7, (z0 + z1) / 2);        // piso y cielo raso a 3,6 m
      T.put(new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.05, 1.0), T.basic(0xfff1c8, { fog: false })), X, 3.55, (z0 + z1) / 2 + 0.5);
      for (let k = 0; k < 5; k++) { const z = z0 + 2.5 + k * 1.0; T.box(1.5, 2.0, 0.06, 0xc9d4d6, x0 + 0.95, 1.0, z, { solid: true }); if (k < 4) T.box(0.06, 1.7, 0.8, tipo === 'H' ? 0x7fa6c8 : 0xc87fa6, x0 + 1.7, 0.9, z + 0.5); }   // cubículos con sus puertas
      for (let k = 0; k < 3; k++) { const z = z0 + 3.0 + k * 1.5; T.box(0.55, 0.85, 0.8, 0xf4f6f8, x1 - 0.5, 0.43, z, { solid: true }); T.put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.9), T.basic(0xdff4ff, { fog: false })), x1 - 0.18, 1.7, z); }   // lavamanos y espejos
      const nm = tipo === 'H' ? 'HOMBRES ♂' : 'MUJERES ♀';
      T.sign(nm, 3.0, 0.7, tipo === 'H' ? '#1f5f9a' : '#9a1f6a', X, 3.9, z0 - 0.2, Math.PI); T.sign('♿  ACCESIBLE', 1.6, 0.4, '#1f5f9a', X + 1.9, 2.6, z0 - 0.2, Math.PI);
      (lista || A.comidas.banos).push({ tipo, nombre: nm, door: [X, z0 - 2.0], inside: [X, z0 + 1.2], rect: [x0, x1, z0, z1] });
      T.count('banos');
    }

    function nxComidas(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, HT = 7.2, V1 = 70, WC = 0xd9cdb8;
      A.comidas = { rect: [cx, cx + 35, cz + e, cz + V1], puestos: [], banos: [], redondas: [], largas: [], mesas: 0, sillas: 0, diners: 0 };
      // ---- envolvente: paredes oeste, este y norte; piso, techo y paneles de luz; el frente (v = e) queda abierto al pasillo ----
      T.wall(cx, cz + e, cx, cz + V1, HT, 0.5, WC); T.wall(cx + 35, cz + e, cx + 35, cz + V1, HT, 0.5, WC); T.wall(cx, cz + V1, cx + 35, cz + V1, HT, 0.5, WC);
      T.box(35, 0.04, V1 - e, 0xcdb68c, cx + 17.5, 0.04, cz + (e + V1) / 2); [15.5, 25.5].forEach((u) => T.box(1.6, 0.06, V1 - e - 1, 0xa97c50, cx + u, 0.07, cz + (e + V1) / 2));    // franjas hacia los pasillos libres
      T.box(35.6, 0.3, V1 - e + 0.3, 0xf2efe6, cx + 17.5, HT + 0.15, cz + (e + V1) / 2);
      [54, 60, 65.5].forEach((v) => [5, 12, 19, 26, 33].forEach((u) => T.put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 1.2), T.basic(0xfff1c8, { fog: false })), cx + u, HT - 0.1, cz + v)));
      T.box(35, 1.0, 0.5, 0xb8322a, cx + 17.5, HT - 0.5, cz + e + 0.1);                                                                          // viga del frente
      T.sign('ZONA DE COMIDAS', 12, 1.4, '#b8322a', cx + 17.5, 5.6, cz + e + 0.4, Math.PI);                                                       // se lee desde el pasillo
      // ---- 8 puestos ----
      const N = [['PIZZA NÁPOLES', '#c2342d', 'PIZZA · PASTA · LASAÑA'], ['BURGER PLAZA', '#e08a1e', 'HAMBURGUESAS · PAPAS'], ['SUSHI KAI', '#1f3f6f', 'SUSHI · RAMEN'], ['POLLO DORADO', '#a8741a', 'POLLO ASADO · ALITAS'], ['TACOS EL PASO', '#2f7a3a', 'TACOS · BURRITOS'], ['CAFÉ & PAN', '#5a3a1f', 'CAFÉ · PAN · TORTAS'], ['HELADERÍA LUNA', '#d94a8a', 'HELADOS · POSTRES']];
      N.forEach((q, k) => nxPuesto(T, cx + 2.5 + 5 * k, cz + V1, [0, -1], q[0], q[1], q[2], k));
      nxPuesto(T, cx, cz + 58, [1, 0], 'JUGOS TROPICAL', '#1f8f4e', 'JUGOS · BATIDOS · FRUTA', 7);
      // ---- comedor ----
      [54.5, 62.5].forEach((v, r) => [8, 13, 18, 23, 28, 33].forEach((u, k) => nxMesaRedonda(T, cx + u, cz + v, k + r)));
      [10.5, 20.5, 30.5].forEach((u, k) => nxMesaLarga(T, cx + u, cz + 58.5, k));
      // ---- estación de bandejas y reciclaje (pared oeste) ----
      T.box(0.8, 1.0, 2.6, 0x8d939c, cx + 0.6, 0.5, cz + 64, { solid: true }); T.box(0.5, 0.12, 0.4, 0xc2342d, cx + 0.6, 1.08, cz + 63.2); T.box(0.5, 0.12, 0.4, 0x2f6fd6, cx + 0.6, 1.08, cz + 64.8);
      [62.2, 66.0, 66.7].forEach((v) => nxMueble(T, 'basurero', cx + 0.7, cz + v, 0));
      T.sign('BANDEJAS Y RECICLAJE', 3.0, 0.6, '#1f6f3a', cx + 0.35, 2.4, cz + 64, Math.PI / 2);
      // ---- baños ----
      nxBano(T, 39.0, 7.2, 7.5, 'H'); nxBano(T, 46.6, 7.0, 7.5, 'M');
      // ---- comensales (de pie junto a las sillas, mirando a la mesa) ----
      [[18, 54.5, 1, 0], [28, 62.5, -1, 0], [13, 62.5, 0, -1], [20.5, 58.5, 0, 1], [33, 54.5, -1, 0], [8, 54.5, 0, 1]].forEach((q, k) => {
        const sx = q[0] + q[2] * 0.95 + (q[3] ? 0 : 0), sz = q[1] + q[3] * 0.95; A.comidas.diners++;
        T.npc({ name: 'Comensal', label: 'COMENSAL', yaw: Math.atan2(-q[2], -q[3]), lines: [['Vine por costumbre. La comida sigue igual de buena.', 'Qué silencio hay. Antes no se escuchaba ni pensar.'], ['Este es mi lugar. Siempre me siento acá.', 'Si buscás a alguien, miralo aquí: todos pasan por la plaza de comidas.']][k % 2] }, cx + (q[3] ? q[0] : sx), cz + (q[3] ? sz : q[1]));
      });
      A.stats.comidas = 1;
    }
    // ============================================================
    //  v177 · PARTE 6 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz).
    //  · Fachada (v = −50,3, la pared exterior sur): entrada de 14 m (u 10…24) con marquesina y carteles de estreno; el resto de la pared es la fachada (u 0…10 y 24…35) y la pared exterior de siempre (u 35…50,3).
    //  · Lobby u 0…36, v −50,3 … −64: boletería (pared oeste, 3 ventanillas + 8 carteles de cartelera), dulcería (pared este) y la puerta del CONTROL DE BOLETOS en v = −64 (u 16,5…19,5): es la única forma de pasar a las salas.
    //  · Pasillo de salas: u 0…68, v −64 … −70. Al norte: el control (u 0…36), 2 baños (u 38…45,2 y 45,7…52,7; puerta de 2,6 m al pasillo) y pared. Al sur: las 8 salas de 8,5 m (u = 8,5·i), cada una con su puerta de 1,6 m en el extremo oeste (20_anexo_cine_salas.js).
    // ============================================================
    function nxCine(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, HT = 7.2, WC = 0xd9cdb8;
      A.cine = { salas: [], banos: [], lobby: [cx, cx + 36, cz - 64, cz - e], pasillo: [cx, cx + 68, cz - 70, cz - 64], boleteria: [], dulceria: null, control: null };
      const TIT = ['LA ÚLTIMA FUNCIÓN', 'NOCHE DE COMETAS', 'EL FARO', 'ASTRO PATRULLA', 'ECOS DEL MERCADO', 'DETECTIVE LUNA', 'COSTA DORADA', 'VIAJE AL CENTRO'], COL = ['#7a1f1f', '#1f2a5a', '#2a4a3a', '#1f4f7a', '#5a3a1f', '#3a2a4a', '#8a5a1a', '#1f5f6a'];
      // ---- fachada y marquesina ----
      T.wall(cx, cz - e, cx + 10, cz - e, HT, 0.5, WC); T.wall(cx + 24, cz - e, cx + 35, cz - e, HT, 0.5, WC);
      T.box(14.6, 1.2, 0.6, 0x14161a, cx + 17, 6.6, cz - e); T.sign('CINE PLAZA', 13, 1.6, '#8a1f1f', cx + 17, 5.4, cz - e + 0.4, 0);
      [2, 5, 8].forEach((u, k) => T.sign(TIT[k], 2.2, 3.0, COL[k], cx + u, 3.0, cz - e + 0.3, 0)); [26.5, 29.5, 32.5].forEach((u, k) => T.sign(TIT[k + 3], 2.2, 3.0, COL[k + 3], cx + u, 3.0, cz - e + 0.3, 0));
      // ---- lobby: paredes, piso con alfombra al control, techo y luces ----
      T.wall(cx, cz - e, cx, cz - 64, HT, 0.5, WC); T.wall(cx + 36, cz - e, cx + 36, cz - 64, HT, 0.5, WC);
      T.box(36, 0.04, 13.7, 0xd8d0c0, cx + 18, 0.04, cz - 57.15); T.box(3.6, 0.06, 13.7, 0x8a1f1f, cx + 18, 0.07, cz - 57.15);
      T.box(36.6, 0.3, 14.2, 0xf2efe6, cx + 18, HT + 0.15, cz - 57.15);
      [-53, -57, -61].forEach((v) => [5, 12, 18, 24, 31].forEach((u) => T.put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 1.2), T.basic(0xfff1c8, { fog: false })), cx + u, HT - 0.1, cz + v)));
      // boletería (pared oeste): mostrador, ventanillas con vidrio, letreros, vendedores y 8 carteles de cartelera
      T.box(0.9, 1.1, 8.5, 0x14161a, cx + 2.2, 0.55, cz - 56.5, { solid: true }); T.box(1.1, 0.06, 8.7, 0xe8dcc8, cx + 2.2, 1.13, cz - 56.5);
      [-54, -56.5, -59].forEach((v, k) => { T.put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 1.6), T.glass(0.3)), cx + 1.8, 1.65, cz + v); T.sign('TAQUILLA ' + (k + 1), 1.8, 0.5, '#8a1f1f', cx + 2.0, 2.9, cz + v, Math.PI / 2); });
      TIT.forEach((t, k) => T.sign(t, 1.6, 2.2, COL[k], cx + 0.3, 4.6, cz - 51.4 - 1.55 * k, Math.PI / 2));
      [[1.0, -54], [1.0, -59]].forEach((q, k) => T.npc({ name: 'Boletera', label: 'BOLETERA', yaw: Math.PI / 2, lines: [['Hoy todas las funciones están vacías.', 'Si querés una entrada, es gratis: nadie cobra ya.'], ['La cartelera la cambio por costumbre.', 'La sala que prefieras, elegí tranquilo.']][k] }, cx + q[0], cz + q[1]));
      A.cine.boleteria = [[cx + 3.4, cz - 54], [cx + 3.4, cz - 56.5], [cx + 3.4, cz - 59]];
      // dulcería (pared este): mostrador, canchita, vitrinas, menú y vendedores
      T.box(1.0, 1.1, 9, 0x6a1f1f, cx + 33.8, 0.55, cz - 57, { solid: true }); T.box(1.2, 0.06, 9.2, 0xe8dcc8, cx + 33.8, 1.13, cz - 57);
      [-54, -60].forEach((v) => { T.box(0.8, 1.6, 0.8, 0xf2c230, cx + 35.2, 0.8, cz + v, { solid: true }); T.put(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), T.glass(0.35)), cx + 35.2, 2.05, cz + v); });
      T.sign('CANCHITA · BEBIDAS · COMBOS', 6, 0.9, '#14161a', cx + 35.85, 3.9, cz - 57, -Math.PI / 2); T.sign('DULCERÍA', 4, 0.8, '#d9482b', cx + 33.2, 3.5, cz - 57, -Math.PI / 2);
      [[35.1, -55.5], [35.1, -58.5]].forEach((q, k) => T.npc({ name: 'Vendedor de dulcería', label: 'DULCERÍA', yaw: -Math.PI / 2, lines: [['Canchita recién hecha, aunque no venga nadie.', 'Llevate un combo, que se pierde si no.'], ['Esto huele a cine desde hace años.', 'Todavía tengo gaseosas heladas.']][k] }, cx + q[0], cz + q[1]));
      A.cine.dulceria = [cx + 31.9, cz - 57];
      // control de boletos: pared con la puerta de 3 m, cintas que forman la fila y el acomodador
      T.wall(cx, cz - 64, cx + 16.5, cz - 64, HT, 0.4, WC); T.wall(cx + 19.5, cz - 64, cx + 36, cz - 64, HT, 0.4, WC);
      T.box(0.7, 1.1, 0.7, 0x14161a, cx + 15.4, 0.55, cz - 63.2, { solid: true }); T.sign('CONTROL DE BOLETOS · SALAS 1 A 8', 6, 0.8, '#14161a', cx + 18, 4.4, cz - 63.7, 0);
      [16.0, 20.0].forEach((u) => { for (let k = 0; k < 4; k++) T.box(0.08, 1.0, 0.08, 0xb9bec4, cx + u, 0.5, cz - 62 + k * 2); T.box(0.03, 0.03, 6.0, 0x8a1f1f, cx + u, 0.9, cz - 59); });
      T.npc({ name: 'Acomodador', label: 'ACOMODADOR', yaw: 0, shirt: 0x1f2a5a, lines: [['Las funciones empezaron hace rato.', 'Pasá, que ya cortaron los boletos.'], ['Sala 1 a 8, siempre vacías.', 'Si te quedás dormido, no pasa nada.']][0] }, cx + 14.5, cz - 62.8);
      A.cine.control = { door: [cx + 18, cz - 64], before: [cx + 18, cz - 61], after: [cx + 18, cz - 66.5] };
      // ---- pasillo de salas: piso, techo, extremos, pared norte (baños y pared) y luces ----
      T.box(68, 0.04, 6, 0xcfc8b8, cx + 34, 0.04, cz - 67); T.box(68.6, 0.3, 6.6, 0xf2efe6, cx + 34, HT + 0.15, cz - 67);
      T.wall(cx, cz - 64, cx, cz - 70, HT, 0.5, WC); T.wall(cx + 68, cz - 64, cx + 68, cz - 70, HT, 0.5, WC);
      T.wall(cx + 36, cz - 64, cx + 38, cz - 64, HT, 0.4, WC); T.wall(cx + 52.7, cz - 64, cx + 68, cz - 64, HT, 0.4, WC);
      for (let u = 4; u < 68; u += 8) T.put(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 1.0), T.basic(0xfff1c8, { fog: false })), cx + u, HT - 0.1, cz - 67);
      T.sign('SALAS 1 A 8  ▸', 4, 0.7, '#8a1f1f', cx + 22, 5.0, cz - 64.3, Math.PI);
      nxBano(T, 41.6, 7.2, 7.0, 'H', -64, A.cine.banos); nxBano(T, 49.2, 7.0, 7.0, 'M', -64, A.cine.banos);
      // ---- las 8 salas ----
      TIT.forEach((t, i) => nxSala(T, { i, u0: 8.5 * i, w: 8.5, title: t, col: COL[i] }));
      A.stats.cine = 1;
    }
    // ============================================================
    //  v177 · Sala de cine. Coordenadas relativas al centro de la rotonda. La sala se interna hacia el sur desde el pasillo de salas (v = −70 → −90): la PANTALLA está contra la pared del pasillo (v = −70) y el público mira hacia el norte; las filas SUBEN hacia el fondo (la puerta queda a nivel del suelo, al lado de la pantalla; no hace falta bajar bajo el suelo).
    //  Filas: k = 0…11 a v = −74 − 1,1·k, altura y_k = 0,25·(k + 1) (de 0,25 a 3,0 m); cada fila es un `floors` plano (peldaños de 0,25 m: caben en el alcance de 0,6 m de groundAt). Bloques de butacas A (u 1,1…3,75) y B (4,7…7,35) con colisión acotada en altura (solo frena al que anda por esa fila); pasillos: izquierdo (0,15…1,1), central (3,75…4,7) y derecho (7,35…8,35) libres.
    // ============================================================
    function nxSala(T, o) {
      const A = ANEXO, cx = A.cx, cz = A.cz, w = o.w || 8.5, u0 = o.u0, x0 = cx + u0, x1 = x0 + w, X = x0 + w / 2, MX = T.MX, MZ = T.MZ, WCol = 0x3a2f3f, V0 = -70, V1 = -90, ROWS = 12, RISE = 0.25;
      // paredes: este de cada sala (la oeste solo la primera), fondo y pared del pasillo con la puerta de 1,6 m junto al oeste
      if (o.i === 0) T.wall(x0, cz + V0, x0, cz + V1, 7.2, 0.3, WCol);
      T.wall(x1, cz + V0, x1, cz + V1, 7.2, 0.3, WCol); T.wall(x0, cz + V1, x1, cz + V1, 7.2, 0.3, WCol);
      T.wall(x0, cz + V0, x0 + 0.4, cz + V0, 7.2, 0.3, 0xd9cdb8); T.wall(x0 + 2.0, cz + V0, x1, cz + V0, 7.2, 0.3, 0xd9cdb8);
      T.box(1.6, 0.4, 0.3, 0x14161a, x0 + 1.2, 2.5, cz + V0); T.box(1.6, 4.4, 0.3, 0xd9cdb8, x0 + 1.2, 5.0, cz + V0);                 // dintel de la puerta
      // piso y filas escalonadas
      T.box(w - 0.3, 0.04, 20, 0x2a2024, X, 0.04, cz - 80);
      for (let k = 0; k < ROWS; k++) {
        const vc = -74 - 1.1 * k, y = RISE * (k + 1), ext = k === ROWS - 1 ? 3.2 : 0;                            // la última fila se prolonga hasta la pared del fondo (v = −89,85): detrás de las butacas hay un descanso a 3,0 m
        T.box(w - 0.3, y, 1.1 + ext, k % 2 ? 0x5a1f2a : 0x6a2a35, X, y / 2, cz + vc - ext / 2);
        floors.push({ minX: MX + x0 + 0.15, maxX: MX + x1 - 0.15, minZ: MZ + cz + vc - 0.55 - ext, maxZ: MZ + cz + vc + 0.55, y });
        [[1.1, 3.75], [4.7, 7.35]].forEach((b) => {
          const xa = x0 + (b[0] + b[1]) / 2, len = b[1] - b[0], col = [0xc2342d, 0x7a1f1f][k % 2];
          T.box(len, 0.5, 0.6, col, xa, y + 0.25, cz + vc); T.box(len, 0.55, 0.12, col, xa, y + 0.75, cz + vc - 0.25);
          T.solid(x0 + b[0], x0 + b[1], cz + vc - 0.4, cz + vc + 0.3, y, y + 0.95);
        });
      }
      // pantalla (con el título), marco, cortinas y cielo raso
      T.box(6.9, 3.7, 0.1, 0x14161a, X, 3.1, cz + V0 - 0.1); T.sign(o.title, 6.4, 3.2, o.col || '#14161a', X, 3.1, cz + V0 - 0.18, Math.PI);
      [-3.7, 3.7].forEach((q) => T.box(0.7, 4.8, 0.25, 0x8a1f1f, X + q, 2.6, cz + V0 - 0.2)); T.box(8.2, 0.8, 0.3, 0x8a1f1f, X, 5.1, cz + V0 - 0.25);
      T.box(w + 0.2, 0.3, 20.2, 0x2a2e33, X, 5.95, cz - 80); T.put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 12), T.basic(0x4a4f7a, { fog: false })), X, 5.75, cz - 80);
      T.sign('SALIDA', 1.4, 0.35, '#1f8f4e', X, 5.0, cz + V1 + 0.2, 0);
      // letreros en el pasillo, sobre la puerta
      T.sign('SALA ' + (o.i + 1), 2.0, 0.55, '#8a1f1f', x0 + 1.2, 3.6, cz + V0 + 0.25, 0); T.sign(o.title, 2.0, 0.45, '#14161a', x0 + 1.2, 3.0, cz + V0 + 0.25, 0);
      A.cine.salas.push({ n: o.i + 1, title: o.title, rect: [x0, x1, cz + V1, cz + V0], door: [x0 + 1.2, cz - 67.0], front: [x0 + 1.2, cz - 71.8], aisleL: x0 + 0.625, aisleC: X, aisleR: x0 + 7.85, rows: ROWS, topY: RISE * ROWS, blockA: [x0 + 1.1, x0 + 3.75], blockB: [x0 + 4.7, x0 + 7.35] });
      T.count('salas');
    }
    // ============================================================
    //  v180 · PARTE 7 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz). Todo va sobre lo ya construido y deja libre el eje de los pasillos, de las alas y de la rotonda.
    //  · Cajeros (nxMueble 'cajero', de frente al público): en los 3 tramos macizos de pared interior del corredor (norte u 30,4 · sur u 30,4 · oeste v 30,4), 2 bancos de 2 contra el muro de la rotonda (22,5° y 337,5°), 1 en el lobby del cine y 1 en la zona de comidas. Letrero «CAJEROS 24 H» sobre cada uno.
  //      El cajero mira hacia su +z local: la cara es (sen ry, cos ry).
    //  · Baños del pasillo oeste (H y M, u −57,5…−50,3, v 18…25,5 y 26…33,5): puerta de 2,6 m al pasillo oeste (la pared exterior oeste se parte en 15_anexo_alas.js), cubículos, lavamanos, espejos y letreros.
    //  · Letreros de orientación sobre los tramos macizos de pared: «◂ COMIDAS» y «BAÑOS ▸» (norte), «CINE ▸» (sur).
    //  · Mobiliario: bancas, materas y papeleras en los extremos macizos de los 3 pasillos; materas, bancas y papeleras junto a las paredes de las 4 alas; 4 bancas por nivel en el anillo (sentadas contra el muro, de cara al vacío); 1 banca en cada puente.
    //  · Gente (17): guardias, clientes y espectadores en la rotonda, alas, pasillos, niveles, lobby del cine, zona de comidas y salas.
    // ============================================================
    function nxBancaY(T, x, y, z, ry) {                                                                       // banca a la altura y de un nivel (colisión acotada: solo frena a quien camina en ese nivel)
      const A = ANEXO, c = Math.cos(ry), s = Math.sin(ry), hx = Math.abs(c) * 1.0 + Math.abs(s) * 0.3, hz = Math.abs(s) * 1.0 + Math.abs(c) * 0.3, p = [x - 0.25 * s, z - 0.25 * c];
      T.box(2.0, 0.45, 0.55, 0x8a6a3a, x, y + 0.45, z, { ry }); T.box(2.0, 0.45, 0.1, 0x6a4a2a, p[0], y + 0.85, p[1], { ry });
      T.solid(x - hx, x + hx, z - hz, z + hz, y, y + 0.95); A.servicios.bancas++;
    }

    // baño en el pasillo oeste: puerta de 2,6 m sobre la pared este (la del pasillo); (vs, ve) = v de las paredes sur y norte; tipo 'H' o 'M'
    function nxBanoOeste(T, vs, ve, tipo) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, x1 = cx - e, x0 = x1 - 7.2, z0 = cz + vs, z1 = cz + ve, zc = (z0 + z1) / 2, X = (x0 + x1) / 2;
      T.rectWalls(x0, x1, z0, z1, { h: 7.2, gaps: { e: [[zc - 1.3, zc + 1.3]] }, col: 0xdce6e6 });
      T.box(7.2, 0.04, ve - vs, tipo === 'H' ? 0xb9d2e6 : 0xe6c1d6, X, 0.04, zc); T.box(7.5, 0.2, ve - vs + 0.3, 0xf2efe6, X, 3.7, zc);                    // piso y cielo raso a 3,6 m
      T.put(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 5.8), T.basic(0xfff1c8, { fog: false })), X + 0.8, 3.55, zc);
      for (let k = 0; k < 5; k++) { const z = z0 + 1.0 + k * 1.2; T.box(1.5, 2.0, 0.06, 0xc9d4d6, x0 + 0.95, 1.0, z, { solid: true }); if (k < 4) T.box(1.1, 1.7, 0.06, tipo === 'H' ? 0x7fa6c8 : 0xc87fa6, x0 + 1.75, 0.9, z + 0.6, { ry: Math.PI / 2 }); }   // cubículos con sus puertas
      for (let k = 0; k < 3; k++) { const x = x0 + 3.2 + k * 1.3; T.box(0.8, 0.85, 0.55, 0xf4f6f8, x, 0.43, z1 - 0.5, { solid: true }); T.put(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.05), T.basic(0xdff4ff, { fog: false })), x, 1.7, z1 - 0.18); }       // lavamanos y espejos sobre la pared norte (la puerta está en la este)
      const nm = tipo === 'H' ? 'HOMBRES ♂' : 'MUJERES ♀';
      T.sign(nm, 3.0, 0.7, tipo === 'H' ? '#1f5f9a' : '#9a1f6a', x1 + 0.3, 3.9, zc, Math.PI / 2); T.sign('♿  ACCESIBLE', 1.6, 0.4, '#1f5f9a', x1 + 0.3, 2.6, zc + 1.9, Math.PI / 2);
      A.servicios.banos.push({ tipo, nombre: nm, door: [x1 + 2.0, zc], inside: [x1 - 1.2, zc], rect: [x0, x1, z0, z1] });
      T.count('banos');
    }

    function nxServicios(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, YL = A.YL, rad = A.rad, pol = (a, r) => [cx + Math.cos(rad(a)) * r, cz + Math.sin(rad(a)) * r];
      A.servicios = { cajeros: [], banos: [], bancas: 0, materas: 0, papeleras: 0, letreros: 0, gente: 0 };
      const npc0 = MALL.data ? MALL.data.npcSpecs.length : 0;
      // ---- cajeros: (x, z) en coordenadas del mall, ry = giro (cara = (sen ry, cos ry)) ----
      const cajero = (x, z, ry, sign) => {
        nxMueble(T, 'cajero', x, z, ry); const f = [Math.sin(ry), Math.cos(ry)];
        if (sign) { T.sign('CAJEROS 24 H', 2.4, 0.5, '#1f4f3a', x + f[0] * 0.45, 3.05, z + f[1] * 0.45, ry); A.servicios.letreros++; }
        A.servicios.cajeros.push({ x, z, ry, front: [x + f[0] * 1.2, z + f[1] * 1.2] });
      };
      cajero(cx + 30.4, cz + 40.95, 0, true);                      // pasillo norte (tramo macizo de la pared interior)
      cajero(cx + 30.4, cz - 40.95, Math.PI, true);                // pasillo sur
      cajero(cx - 40.95, cz + 30.4, -Math.PI / 2, true);           // pasillo oeste
      [22.5, 337.5].forEach((a, k) => { const p = pol(a, 31.9), ry = Math.atan2(-Math.cos(rad(a)), -Math.sin(rad(a))), t = [-Math.sin(rad(a)), Math.cos(rad(a))];    // 2 bancos de 2 contra el muro de la rotonda, de cara al centro
        cajero(p[0] + t[0] * 0.65, p[1] + t[1] * 0.65, ry, false); cajero(p[0] - t[0] * 0.65, p[1] - t[1] * 0.65, ry, false);
        const q = pol(a, 31.2); T.sign('CAJEROS 24 H', 2.4, 0.5, '#1f4f3a', q[0], 3.05, q[1], ry); A.servicios.letreros++; });
      cajero(cx + 0.6, cz - 62.6, Math.PI / 2, true);              // lobby del cine (pared oeste, junto al control)
      cajero(cx + 0.6, cz + 52.6, Math.PI / 2, true);              // zona de comidas (pared oeste, junto a la entrada)
      // ---- baños del pasillo oeste ----
      nxBanoOeste(T, 18, 25.5, 'H'); nxBanoOeste(T, 26, 33.5, 'M');
      // ---- letreros de orientación (sobre los tramos macizos, a 5,6 m) ----
      T.sign('◂ COMIDAS', 3.2, 0.7, '#b8322a', cx + 26.9, 5.6, cz + 40.6, 0); T.sign('BAÑOS ▸', 3.2, 0.7, '#1f5f9a', cx + 30.5, 5.6, cz + 40.6, 0);     // norte: el salón queda a la izquierda y los baños a la derecha
      T.sign('CINE ▸', 3.2, 0.7, '#8a1f1f', cx + 28.5, 5.6, cz - 40.6, Math.PI);                                                                       // sur: desde el pasillo, el cine queda a la derecha
      A.servicios.letreros += 3;
      // ---- mobiliario de los pasillos: en los extremos macizos de la pared interior (no en el eje) ----
      const banca = (x, z, ry) => { nxMueble(T, 'banca', x, z, ry); A.servicios.bancas++; }, matera = (x, z) => { nxMueble(T, 'matera', x, z, 0, { r: 0.7, h: 2.6 }); A.servicios.materas++; }, papelera = (x, z) => { nxMueble(T, 'basurero', x, z, 0); A.servicios.papeleras++; };
      banca(cx + 27.0, cz + 41.1, 0); banca(cx - 27.2, cz + 41.1, 0); matera(cx - 30.4, cz + 41.6); papelera(cx - 31.2, cz + 41.2); papelera(cx + 25.9, cz + 41.0);
      banca(cx + 27.0, cz - 41.1, Math.PI); banca(cx - 27.2, cz - 41.1, Math.PI); matera(cx - 30.4, cz - 41.6); papelera(cx - 31.2, cz - 41.2); papelera(cx + 25.9, cz - 41.0);
      banca(cx - 41.1, cz + 27.0, -Math.PI / 2); banca(cx - 41.1, cz - 27.2, -Math.PI / 2); matera(cx - 41.6, cz - 30.4); papelera(cx - 41.2, cz - 31.2); papelera(cx - 41.0, cz + 25.9);
      // ---- alas: 2 materas, 1 banca y 1 papelera por ala, pegadas a las paredes (a 4,8 m del eje) ----
      A.alas.forEach((al) => {
        const a = rad(al.ang), ax = [Math.cos(a), Math.sin(a)], nn = [-ax[1], ax[0]], at = (r, lat) => [cx + ax[0] * r + nn[0] * lat, cz + ax[1] * r + nn[1] * lat];
        let p = at(37, 4.8); matera(p[0], p[1]); p = at(37, -4.8); matera(p[0], p[1]);
        p = at(40.6, -4.6); nxMueble(T, 'banca', p[0], p[1], -a); A.servicios.bancas++;                         // la banca queda a lo largo de la pared (eje de la banca = eje del ala)
        p = at(48, -4.8); papelera(p[0], p[1]);
      });
      // ---- niveles 2 y 3: 4 bancas por anillo, contra el muro, de cara al vacío, y 1 en cada puente ----
      [[YL[1], [101, 172, 250, 301]], [YL[2], [78, 153, 185, 281]]].forEach((q) => q[1].forEach((ang) => { const p = pol(ang, 31.2); nxBancaY(T, p[0], q[0], p[1], Math.atan2(-Math.cos(rad(ang)), -Math.sin(rad(ang)))); }));
      nxBancaY(T, cx - 9 + 1.0, YL[1], cz, -Math.PI / 2); nxBancaY(T, cx + 9 - 1.0, YL[2], cz, Math.PI / 2);
      // ---- gente (17): guardias, clientes, espectadores ----
      const LN = [['Qué tranquilo está todo hoy.', 'No pasa nadie, pero la ronda es la ronda.'], ['Vine a dar una vuelta. Esto sigue siendo lo mejor del barrio.', 'Antes costaba caminar entre tanta gente.'], ['Me quedo un rato en la banca y sigo.', 'Todavía se siente como antes, con las luces prendidas.']];
      const gente = (name, label, x, z, face, o) => { o = o || {}; T.npc(Object.assign({ name, label, yaw: Math.atan2(face[0] - x, face[1] - z), lines: LN[A.servicios.gente % 3] }, o), x, z); A.servicios.gente++; };
      gente('Guardia', 'GUARDIA', cx + 21, cz + 4, [cx, cz], { shirt: 0x1f2a44 }); gente('Cliente', 'CLIENTE', cx - 9, cz - 9, [cx, cz]); gente('Cliente', 'CLIENTE', cx + 8, cz + 11, [cx, cz]); gente('Cliente', 'CLIENTE', cx - 7, cz + 9, [cx, cz]);
      A.alas.forEach((al) => { const a = rad(al.ang), p = [cx + Math.cos(a) * 32 + Math.sin(a) * 3.2, cz + Math.sin(a) * 32 - Math.cos(a) * 3.2]; gente('Cliente', 'CLIENTE', p[0], p[1], [cx, cz]); });
      gente('Cliente', 'CLIENTE', cx - 12, cz + 44, [cx + 40, cz + 44]); gente('Cliente', 'CLIENTE', cx - 5, cz - 44.5, [cx + 40, cz - 44.5]); gente('Cliente', 'CLIENTE', cx - 44.2, cz - 6, [cx - 44.2, cz + 40]);
      gente('Guardia', 'GUARDIA', cx + 8, cz - 55, [cx + 8, cz - 40], { shirt: 0x1f2a44 }); gente('Guardia', 'GUARDIA', cx + 4, cz + 51.8, [cx + 30, cz + 51.8], { shirt: 0x1f2a44 });
      const s3 = A.cine.salas[2], s6 = A.cine.salas[5];
      gente('Espectador', 'ESPECTADOR', s3.aisleL, cz - 79.5, [s3.aisleL, cz - 70], { y: 1.5 }); gente('Espectador', 'ESPECTADOR', s6.aisleL, cz - 83.9, [s6.aisleL, cz - 70], { y: 2.5 });
      const l1 = pol(168, 26.5), l2 = pol(157, 28.2);   // v182: las bancas y estas 2 personas se movieron para dejar sitio a los locales de los niveles 2 y 3 · v190: la del nivel 2 pasó de 177° a 168° (paseo) para dejar sitio al baño de hombres
      gente('Cliente', 'CLIENTE', l1[0], l1[1], [cx, cz], { y: YL[1] }); gente('Cliente', 'CLIENTE', l2[0], l2[1], [cx, cz], { y: YL[2] });
      A.servicios.npc = [npc0, MALL.data ? MALL.data.npcSpecs.length : 0]; A.stats.servicios = 1;
    }
    // ============================================================
    //  v178 · «UN CENTRO COMERCIAL NO ES RECTO». Hasta v177 el atrio era un rectángulo de 204 × 33 m. Ahora, de la planta baja salen DOS GALERÍAS (norte y sur):
    //  cada una entra por 2 vanos de 8 m (los locales g = 5 y 8 del norte, g = 11 y 14 del sur dejan de ser local en la planta baja), el pasillo sale de la pared del fondo,
    //  se abre en DIAGONAL a 45°, sigue recto con locales a ambos lados, vuelve a cerrarse en diagonal y regresa al atrio por el otro vano: un ANILLO (circuito, nunca un callejón sin salida).
    //  Dentro del anillo queda una manzana con una tienda ANCLA. Pasillo de 8 m, cielo raso a 5,6 m, una sola malla de piso y de techo (barato).
    //  Coordenadas relativas al mall (x = x − MALL.x, z = z − MALL.z). Los pisos de arriba no cambian: sus locales siguen sobre el vano (el cielorraso del vano es el piso del nivel 1).
    // ============================================================
    const GALERIAS = {
      built: false, Z0: 22.75, HW: 4, HC: 4.6, ZB: 29.5, niveles: [],   // v184: HC = 4,6 = alto de un piso del mall (FY[k+1] − FY[k]): el cielo raso de cada nivel es el piso del siguiente (antes 5,6: chocaba con la losa del piso 1)
     
      // v179: 5 rotondas. Las 2 de v178 (NORTE y SUR) siguen donde estaban; se suma GALERÍA NORESTE (sale del atrio por 2 vanos más) y 2 rotondas sin salida al atrio
      // (hall:false: NOROESTE y SURESTE), a las que se llega por una PASARELA desde la rotonda vecina. links = pasarelas: side E/W = lado del anillo, u = distancia al atrio donde se abre.
      def: [
        { s: 1, ga: 5, gb: 8, zt: 66, entN: 1, name: 'GALERÍA NORTE', css: '#7a3aa8', anchor: { name: 'ALMACENES PLAZA', css: '#9a1f2f' }, links: [{ side: 'E', u: 47, to: 'GALERÍA NORESTE' }, { side: 'W', u: 49, to: 'GALERÍA NOROESTE' }] },
        { s: -1, ga: 11, gb: 14, zt: 64, name: 'GALERÍA SUR', css: '#1f6f8a', anchor: { name: 'GRAN SURTIDO', css: '#1f6a3a' }, links: [{ side: 'E', u: 47, to: 'GALERÍA SURESTE' }] },
        { s: 1, ga: 15, gb: 18, zt: 66, entN: 2, name: 'GALERÍA NORESTE', css: '#c2681f', anchor: { name: 'HIPERMERCADO ANDINO', css: '#1f7a3a', kind: 'market' }, links: [{ side: 'W', u: 47, to: 'GALERÍA NORTE' }] },
        { s: 1, hall: false, xa: -188, xb: -172, zt: 68, name: 'GALERÍA NOROESTE', css: '#1f8a7a', anchor: { name: 'GIMNASIO TITÁN', css: '#1f2a44', kind: 'gym' }, links: [{ side: 'E', u: 49, to: 'GALERÍA NORTE' }, { side: 'W', u: 45.3, to: 'PLAZA DE LAS AMÉRICAS' }] },   // v181/v191: vano oeste a la pasarela del anexo (v191: de 20 m, ya sin plaza exterior)
        { s: -1, hall: false, xa: -6, xb: 10, zt: 66, name: 'GALERÍA SURESTE', css: '#b8431f', anchor: { name: 'PLAZA DE COMIDAS', css: '#c2342d', kind: 'food' }, links: [{ side: 'W', u: 47, to: 'GALERÍA SUR' }] }
      ],
      data: { anillos: [], puentes: [] }
    };
    // ¿el local g del lado s (planta baja) es en realidad el vano de una galería?
    function galeriaAbre(s, g) { return GALERIAS.def.some((r) => r.hall !== false && r.s === s && (r.ga === g || r.gb === g)); }
    // pared del fondo de los cuartos (lado s) partida donde hay vanos: abajo queda el hueco, arriba (desde el piso 1) sigue la pared con su colisión
    function galeriaFondo(s, mg, Q, zb, MX, FY, TOP, XW, BX0) {
      const HT = TOP + 1.2, col = Q(0xb8a78c), END = 34.7;
      const cs = []; GALERIAS.def.forEach((r) => { if (r.hall !== false && r.s === s) cs.push(BX0 + 8 * r.ga, BX0 + 8 * r.gb); }); cs.sort((p, q) => p - q);
      let cur = XW - 0.7;
      const seg = (a, b) => { if (b - a < 0.01) return; mg.add(col, b - a, HT, 0.3, MX + (a + b) / 2, HT / 2, zb); solidY(MX + a, MX + b, zb - 0.2, zb + 0.2); };
      cs.forEach((xc) => {
        seg(cur, xc - 4);
        // v184: el vano se abre en los 4 niveles (antes solo en la planta baja): sobre cada hueco queda el canto de la losa y, en el piso 3, el muro hasta el techo
        for (let k = 0; k <= 3; k++) { const yb = k < 3 ? FY[k + 1] - 0.3 : FY[3] + 4.4, h = k < 3 ? 0.3 : HT - yb; mg.add(col, 8, h, 0.3, MX + xc, yb + h / 2, zb); }
        solidY(MX + xc - 4, MX + xc + 4, zb - 0.2, zb + 0.2, FY[3] + 4.4);
        cur = xc + 4;
      });
      seg(cur, END);
    }
    // el vano en la fachada de la planta baja: dintel + cartel de la galería (el resto de la pared del frente son los locales vecinos)
    function galeriaPortal(c, mg, s, g, PL, k) {
      k = k || 0;
      const { put, basic, signTex, plasterMat, MX, MZ, WZ, BX0, FY, TOP } = c, xi = BX0 + 8 * g, zW = MZ + s * (WZ + 0.3), zf = s * (WZ - 0.1), yb = FY[k];
      const r = GALERIAS.def.find((q) => q.hall !== false && q.s === s && (q.ga === g || q.gb === g));
      mg.add(plasterMat, 8, 1.2, 0.6, MX + xi, yb + 4.0, zW, PL);
      if (k === 3) { const h = TOP + 1.2 - (yb + 4.6); if (h > 0.05) mg.add(plasterMat, 8, h, 0.6, MX + xi, yb + 4.6 + h / 2, zW, PL); }   // v184: sobre el dintel del piso 3 sigue el muro hasta el techo
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), basic(0xdedede, { map: signTex(r.name + (r.ga === g ? ' ▶' : ' ◀') + (k ? ' · NIVEL ' + (k + 1) : ''), false, r.css) }));
      sg.rotation.y = s < 0 ? 0 : Math.PI; put(sg, xi, yb + 3.85, zf + (s < 0 ? 0.13 : -0.13));
    }
    // desplaza una poligonal d metros a la izquierda de la marcha (d < 0: a la derecha), con esquinas a inglete
    function galeriaOffs(P, d) {
      const n = P.length, out = [], nr = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
      for (let i = 0; i < n; i++) {
        if (i === 0 || i === n - 1) { const q = i === 0 ? nr(P[0], P[1]) : nr(P[n - 2], P[n - 1]); out.push([P[i][0] + q[0] * d, P[i][1] + q[1] * d]); }
        else { const a = nr(P[i - 1], P[i]), b = nr(P[i], P[i + 1]), k = d / (1 + a[0] * b[0] + a[1] * b[1]); out.push([P[i][0] + (a[0] + b[0]) * k, P[i][1] + (a[1] + b[1]) * k]); }
      }
      return out;
    }
    const GAL_CAT = [['cloth', 'MODA URBANA', '#7a3aa8'], ['shoes', 'ZAPATERÍA ANDINA', '#8a4a1a'], ['tech', 'TECNOPLAZA', '#1f5f9a'], ['books', 'LIBRERÍA LA ESQUINA', '#5a3a1a'], ['toys', 'JUGUETERÍA ARCO IRIS', '#c2342d'], ['cafe', 'CAFÉ DE LA GALERÍA', '#4a2f18'], ['ice', 'HELADOS LUNA', '#d94a8a'], ['pharm', 'DROGUERÍA SALUD', '#1f6f3a'], ['jewel', 'JOYERÍA ORO', '#6a5a2a'], ['optics', 'ÓPTICA VISTA', '#1f4f7a'], ['sport', 'DEPORTES ALTURA', '#1f2a44'], ['shop', 'VARIEDADES EL PASAJE', '#6a3a2a']];
    function mallGalerias(c) {
      if (GALERIAS.built) return GALERIAS;
      GALERIAS.built = true;
      const T = nxBase(c);
      // v184: toda la planta baja se arma dentro de nxNivel(0, …) para que sus colisiones queden acotadas en altura (antes eran infinitas y habrían tapado los pisos de arriba)
      nxNivel(0, () => {
        GALERIAS.def.forEach((r, ri) => nxGaleria(T, r, ri));
        galeriaPasarelas(T);          // v179: une las rotondas entre sí (parte 22)
        nxConexionAtrio(T);           // v181/v191 · pasarelas cortas del anexo «Plaza de las Américas» a NOROESTE y a la Galería Suroeste (parte 23)
        nxSotano(T);                  // v193 · parqueadero subterráneo bajo la Galería Suroeste (parte 30; antes que la galería: sus huecos recortan la baldosa)
        nxGaleriaSuroeste(T);         // v191 · Galería Suroeste: sala de planta baja bajo la terraza, al sur del salón (parte 28)
      });
      nxRotondasNiveles(T, c);      // v184: las mismas rotondas en los pisos 1, 2 y 3 (parte 25)
      MALL.galerias = GALERIAS;
      return GALERIAS;
    }
    function nxGaleria(T, r, ri, lvl) {
      lvl = lvl || 0; const up = lvl > 0;   // v184: lvl = 0 planta baja · 1 a 3 = pisos de arriba (se arman con la misma geometría; nxNivel los sube a su altura)
      const G = GALERIAS, s = r.s, Z0 = G.Z0, HW = G.HW, HC = G.HC, BX0 = MALL.BX0, B = 12, hall = r.hall !== false;
      const xa = hall ? BX0 + 8 * r.ga : r.xa, xb = hall ? BX0 + 8 * r.gb : r.xb, zt = r.zt;
      // v179: las rotondas sin salida al atrio (hall:false) arrancan fuera del volumen del mall (u = 29,5) y quedan cerradas por un muro en esa línea
      const U0 = hall ? Z0 : G.ZB, U1 = hall ? 28 : U0 + 1.5, U2 = hall ? 40 : U1 + 12;
      // eje del pasillo en (x, u): u = distancia hacia afuera del atrio (z = s·u). Sentido: entra por el vano A, rodea y sale por el vano B (en sentido horario visto desde el norte)
      const P = [[xa, U0], [xa, U1], [xa - B, U2], [xa - B, zt - 12], [xa, zt], [xb, zt], [xb + B, zt - 12], [xb + B, U2], [xb, U1], [xb, U0]];
      const O = galeriaOffs(P, HW), I = galeriaOffs(P, -HW);     // O = borde exterior (izquierda de la marcha) · I = borde interior (hacia la manzana)
      const Zs = (u) => s * u, Hn = HC;
      const hasShops = [false, false, true, false, true, false, true, false, false];   // tramos rectos largos: los cierran los locales; el resto, muros
      const wallCol = 0xdcd2bc, rec = { def: r.name, s, hall, css: r.css, eje: P.map((p) => [p[0], Zs(p[1])]), exterior: O.map((p) => [p[0], Zs(p[1])]), interior: I.map((p) => [p[0], Zs(p[1])]), locales: [], vanos: hall ? [{ x: xa, z: Zs(Z0) }, { x: xb, z: Zs(Z0) }] : [], puertas: [], links: [] };
      // ---- piso y techo: una sola malla cada uno (el polígono del borde exterior, cerrado contra la pared del fondo) ----
      const poly = O.map((p) => new THREE.Vector2(p[0], -s * p[1]));
      const flat = (y, col) => { const m = new THREE.MeshToonMaterial({ color: col, gradientMap: Toon.grad, side: THREE.DoubleSide }); const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly)).rotateX(-Math.PI / 2), m); q.position.set(T.MX, y, T.MZ); scene.add(q); return q; };
      galeriaTilePoly(poly, 0.03); flat(Hn, 0xeee8da); if (lvl === 3) flat(Hn + 0.25, 0x6a6258);   // v184: piso = el porcelanato del atrio; techo exterior solo en el último piso (en los demás es el piso del siguiente)
      // franja central del piso (guía) por cada tramo, de color de la galería
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(Zs(b[1]) - Zs(a[1]), b[0] - a[0]);
        T.box(len + 0.4, 0.02, 0.5, parseInt(r.css.slice(1), 16), (a[0] + b[0]) / 2, 0.045, Zs((a[1] + b[1]) / 2), { ry: -ang });
      }
      // ---- muros de los tramos que no llevan locales: borde exterior e interior ----
      for (let i = 0; i < P.length - 1; i++) {
        if (hasShops[i]) continue;
        T.wall(O[i][0], Zs(O[i][1]), O[i + 1][0], Zs(O[i + 1][1]), Hn, 0.3, wallCol);
        T.wall(I[i][0], Zs(I[i][1]), I[i + 1][0], Zs(I[i + 1][1]), Hn, 0.3, wallCol);
      }
      if (!hall) T.wall(O[0][0], Zs(O[0][1]), O[9][0], Zs(O[9][1]), Hn, 0.3, wallCol);   // el muro de cierre (contra el volumen del mall)
      // ---- pasarelas: en qué tramo (2 = oeste, 6 = este) y a qué distancia del arranque de la hilera de locales se abre cada una ----
      const holeOf = (i) => { if (i === 4 && r.entN && !up) return (O[5][0] - O[4][0]) / 2;   /* v192: ENTRADA NORTE: la hilera de locales del tramo de arriba se abre 8 m en el centro */
        const l = (r.links || []).find((q) => (q.side === 'W' && i === 2) || (q.side === 'E' && i === 6)); if (!l) return undefined; return i === 2 ? l.u - O[2][1] : O[6][1] - l.u; };
      (r.links || []).forEach((l) => { const i = l.side === 'W' ? 2 : 6; rec.links.push({ side: l.side, to: l.to, u: l.u, x: O[i][0], z: Zs(l.u) }); });
      // ---- locales sobre los tramos rectos (afuera y adentro) ----
      let k = ri * 5 + lvl * 4;
      const rowOf = (E0, E1, outer, i0, hole) => {
        const dx = E1[0] - E0[0], du = E1[1] - E0[1], len = Math.hypot(dx, du), h = [dx / len, du / len], nl = [-h[1], h[0]], d = outer ? nl : [-nl[0], -nl[1]];
        const seg = (a0, a1, base) => {
          const L = a1 - a0; if (L < 0.5) return;
          if (L < 5) { T.wall(E0[0] + h[0] * a0, Zs(E0[1] + h[1] * a0), E0[0] + h[0] * a1, Zs(E0[1] + h[1] * a1), Hn, 0.3, wallCol); return; }   // sobra poco: pared (con la matera de la pasarela)
          const n = Math.max(1, Math.round(L / 7)), W = L / n;
          for (let j = 0; j < n; j++) {
            const t = a0 + (j + 0.5) * W, cx = E0[0] + h[0] * t, cu = E0[1] + h[1] * t, cat = GAL_CAT[(k++) % GAL_CAT.length];
            nxLocal(T, { kind: cat[0], name: cat[1], col: cat[2], W, D: 6, H: 4.4, dir: [d[0], s * d[1]], x: cx, z: Zs(cu), i: base + j, npc: !up });
            rec.locales.push({ name: cat[1], kind: cat[0], x: cx, z: Zs(cu), dir: [d[0], s * d[1]], W, D: 6, lado: outer ? 'exterior' : 'interior' });
            rec.puertas.push({ x: cx + d[0] * 0.8, z: Zs(cu + d[1] * 0.8) });
          }
        };
        if (hole === undefined) seg(0, len, i0); else { seg(0, Math.max(0, hole - 4), i0); seg(Math.min(len, hole + 4), len, i0 + 50); }
      };
      [2, 4, 6].forEach((i) => rowOf(O[i], O[i + 1], true, i * 10, holeOf(i)));
      [2, 6].forEach((i) => rowOf(I[i], I[i + 1], false, i * 10 + 5));
      if (r.entN && !up) rec.entrada = nxEntradaNorte(T, r, O);   // v192 · ENTRADA NORTE 1 y 2: túnel por la hilera de locales, vestíbulo con fachada de vidrio al norte (parte 29)
      // ---- la manzana del centro: una tienda ANCLA con el frente sobre el pasillo de arriba ----
      {   // ancla de la manzana central: v187 la tienda ancla ocupa también los pisos 1 a 3 (cada piso es «NIVEL n» de la misma tienda, con su interior y su puerta al anillo)
        const E0 = I[4], E1 = I[5], W = E1[0] - E0[0], D = 24, cx = (E0[0] + E1[0]) / 2, cu = E0[1], H = 4.4, ak = r.anchor.kind || 'cloth', nom = r.anchor.name + (up ? ' · NIVEL ' + (lvl + 1) : '');
        nxLocal(T, { kind: { market: 'shop', gym: 'sport', food: 'shop' }[ak] || 'cloth', name: nom, col: r.anchor.css, W, D, H, dir: [0, -s], x: cx, z: Zs(cu), i: 1, npc: false, doorU: 0 });
        galeriaAncla(T, r, ri, ak, cx, cu, W, D, up);   // interior del ancla según su rubro (parte 22)
        rec.ancla = { name: nom, kind: ak, x: cx, z: Zs(cu), W, D, puerta: { x: cx, z: Zs(cu - 0.8) } };
      }
      // v184: el vano oeste de NOROESTE (a la pasarela del anexo) solo existe en la planta baja: arriba se cierra
      if (up) (r.links || []).forEach((l) => { if (l.to !== 'PLAZA DE LAS AMÉRICAS') return; const x = O[2][0] + 0.15; T.wall(x, Zs(l.u - 4), x, Zs(l.u + 4), Hn, 0.3, wallCol); T.sign('SOLO PLANTA BAJA', 4.6, 0.7, '#14161a', x + 0.25, 3.0, Zs(l.u), Math.PI / 2); });
      // ---- lámparas (paneles emisivos, no cuestan luz) y 3 luces cálidas por anillo ----
      const lamp = new THREE.BoxGeometry(1.6, 0.08, 0.9);
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(len / 5)), ang = Math.atan2(Zs(b[1]) - Zs(a[1]), b[0] - a[0]);
        for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, m = new THREE.Mesh(lamp, T.basic(0xfff1c8)); m.rotation.y = -ang; T.put(m, a[0] + (b[0] - a[0]) * t, Hn - 0.06, Zs(a[1] + (b[1] - a[1]) * t)); }
      }
      const uS = (U2 + zt - 12) / 2;
      if (!up) [[xa - B, uS], [(xa + xb) / 2, zt], [xb + B, uS]].forEach(([x, u]) => { const l = new THREE.PointLight(0xffe6bd, 0.9, 24, 2); l.position.set(T.MX + x, Hn - 1.2, T.MZ + Zs(u)); scene.add(l); });
      // ---- rótulos, bancas, materas y directorios en las diagonales y en los vanos ----
      const diag = [1, 3, 5, 7];
      diag.forEach((i, q) => {
        const a = I[i], b = I[i + 1], mx = (a[0] + b[0]) / 2, mu = (a[1] + b[1]) / 2, dx = b[0] - a[0], du = b[1] - a[1], l = Math.hypot(dx, du), h = [dx / l, du / l], nl = [-h[1], h[0]];   // nl = hacia el eje del pasillo (la izquierda de la marcha)
        const ry = Math.atan2(nl[0], s * nl[1]);
        const txt = up ? r.name + ' · NIVEL ' + (lvl + 1) : hall ? ['ATRIO', 'LOCALES', 'ANCLA', 'ATRIO'][q] + (q === 0 || q === 3 ? ' · BAÑOS Y ESCALERAS' : ' · ' + r.name) : ['PASARELA', 'LOCALES', 'ANCLA', 'PASARELA'][q] + ' · ' + r.name;
        T.sign(txt, 5.2, 0.8, r.css, mx + nl[0] * 0.25, 3.3, Zs(mu + nl[1] * 0.25), ry);
        [-4.5, 4.5].forEach((o, w) => { const px = mx + h[0] * o + nl[0] * 0.8, pu = mu + h[1] * o + nl[1] * 0.8; w === 0 ? nxMueble(T, 'banca', px, Zs(pu), ry) : nxMueble(T, 'matera', px, Zs(pu), 0, { r: 0.8, h: 2.8 }); });
      });
      if (hall && !up) {
        [[xa - 3.2, 25.5, Math.PI / 2], [xb + 3.2, 25.5, -Math.PI / 2]].forEach(([x, u, ry]) => nxMueble(T, 'directorio', x, Zs(u), s > 0 ? ry : Math.PI - ry));
        nxMueble(T, 'cajero', xa + 3.4, Zs(25.2), s > 0 ? -Math.PI / 2 : Math.PI + Math.PI / 2);
        (G.data.cajeros = G.data.cajeros || []).push({ x: xa + 3.4, z: Zs(25.2) });   // v190: el cajero del atrio también se puede usar ([E])
      }
      if (!up) { galeriaExtras(T, r, ri, { P, O, I, Zs, Hn, hall, xa, xb, zt, U2 });   // fuente, quioscos, banderines, medallones y gente (parte 22)
        G.data.anillos.push(rec); }
      return rec;
    }
    // ============================================================
    //  v179 · MÁS ROTONDAS, UNIDAS ENTRE SÍ. Parte 21 define 5 anillos (GALERIAS.def): NORTE y SUR (v178), NORESTE (sale del atrio) y NOROESTE / SURESTE (sin salida al atrio: se entra por una pasarela).
    //  Cada anillo lleva ahora fuente central, quioscos, banderines, medallones de piso, gente y un ancla con rubro propio. Las pasarelas son corredores cubiertos de 8 m de ancho
    //  entre el lado este de un anillo y el lado oeste del vecino (NOROESTE ⇄ NORTE ⇄ NORESTE y SUR ⇄ SURESTE).
    // ============================================================
    // polígono plano (x, z en coordenadas del mall) a la altura y; una sola malla
    function galeriaFlat(T, pts, y, col) {
      const poly = pts.map((p) => new THREE.Vector2(p[0], -p[1]));
      const m = new THREE.MeshToonMaterial({ color: col, gradientMap: Toon.grad, side: THREE.DoubleSide });
      const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly)).rotateX(-Math.PI / 2), m); q.position.set(T.MX, y, T.MZ); scene.add(q); return q;
    }
    const galeriaHex = (css) => parseInt(css.slice(1), 16);
    // quiosco de venta (isla): mostrador, toldo sobre 4 postes, letrero y mercadería. ry = 0 → largo a lo largo de x; π/2 → a lo largo de z
    function galeriaIsla(T, x, z, ry, name, css, k) {
      const c = Math.cos(ry), s = Math.sin(ry), rot = (u, v) => [x + c * u + s * v, z - s * u + c * v], col = galeriaHex(css), P6 = [0xe0b020, 0xc2342d, 0x1f8f4e, 0xf4f0e6, 0x2f6fd6, 0x7a3aa8];
      T.box(2.8, 1.0, 1.0, 0x6a4a2a, x, 0.5, z, { ry, solid: true }); T.box(3.0, 0.06, 1.2, 0xe8dcc8, x, 1.03, z, { ry });
      [[-1.4, -0.55], [1.4, -0.55], [-1.4, 0.55], [1.4, 0.55]].forEach(([u, v]) => { const p = rot(u, v); T.box(0.08, 2.3, 0.08, 0x2a2e33, p[0], 1.15 + 0.1, p[1], { ry }); });
      T.box(3.2, 0.1, 1.7, col, x, 2.5, z, { ry }); T.box(3.2, 0.14, 0.12, 0xf4f0e6, ...(() => { const p = rot(0, 0.82); return [p[0], 2.42, p[1]]; })(), { ry });
      for (let q = 0; q < 6; q++) { const p = rot(-1.15 + q * 0.46, 0); T.box(0.34, 0.2 + (q % 3) * 0.1, 0.4, P6[(q + (k || 0)) % 6], p[0], 1.16 + (q % 3) * 0.05, p[1], { ry }); }
      const p2 = rot(0, 0.9); T.sign(name, 2.8, 0.5, css, p2[0], 2.12, p2[1], ry); const p3 = rot(0, -0.9); T.sign(name, 2.8, 0.5, css, p3[0], 2.12, p3[1], ry);
      T.count('islas');
    }
    function galeriaMesa(T, x, z, k) {
      const top = Toon.make(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 14), k % 2 ? 0xe8dcc8 : 0xcfa66a, 0); top.position.set(T.MX + x, 0.78, T.MZ + z); scene.add(top);
      const ped = Toon.make(new THREE.CylinderGeometry(0.07, 0.16, 0.76, 8), 0x3a3a40, 0); ped.position.set(T.MX + x, 0.38, T.MZ + z); scene.add(ped);
      T.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 0.9);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((q, j) => { const col = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e][(k + j) % 4]; T.box(0.42, 0.06, 0.42, col, x + q[0] * 0.95, 0.46, z + q[1] * 0.95); T.box(q[0] ? 0.05 : 0.42, 0.42, q[0] ? 0.42 : 0.05, col, x + q[0] * 1.15, 0.7, z + q[1] * 1.15); });
    }
    // interior de la tienda ANCLA (D = 24 m de fondo; el pasillo central de x = cx queda libre para entrar hasta el fondo)
    function galeriaAncla(T, r, ri, ak, cx, cu, W, D, up) {   // v187: up = piso de arriba (sin dependientes)
      const s = r.s, Zs = (u) => s * u, C6 = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0xf4f0e6, 0x7a3aa8], FOOD = [0xe0b020, 0xc2342d, 0x1f8f4e, 0xf4f0e6, 0x2f6fd6];
      const FX = [-0.34, -0.16, 0.16, 0.34].map((f) => f * W), yaw = s > 0 ? 0 : Math.PI;
      if (ak === 'cloth' || ak === 'market') {
        const pal = ak === 'market' ? FOOD : C6;
        for (let row = 0; row < 3; row++) for (let q = 0; q < 4; q++) {
          const x = cx - W / 2 + 3 + q * ((W - 6) / 3), u = cu - 10 - row * 4.2;
          T.box(0.5, 1.8, 3.0, 0x9ba1a9, x, 0.9, Zs(u), { solid: true });
          for (let t = 0; t < 5; t++) T.box(0.34, 0.9, 0.5, pal[(q + t + row) % pal.length], x, 1.0, Zs(u - 1.2 + t * 0.6));
        }
      }
      if (ak === 'cloth') {
        for (let q = 0; q < 3; q++) nxManiqui(T, cx - 5 + q * 5, Zs(cu - 6.5), C6[(q + ri) % 6], 1.4);
        (!up) && T.npc({ name: 'Dependiente del ancla', label: 'DEPENDIENTE', yaw: s > 0 ? 0 : Math.PI, lines: [['Esta es la tienda grande de la galería.', 'Hay de todo… menos clientes.']] }, cx + 2, Zs(cu - 3.5));
      } else if (ak === 'market') {
        FX.forEach((x, q) => { T.box(1.6, 0.95, 0.7, 0x6a5a4a, cx + x, 0.475, Zs(cu - 3.6), { solid: true }); T.box(0.45, 0.3, 0.4, 0x14161a, cx + x + 0.3, 1.1, Zs(cu - 3.6)); T.box(0.3, 0.26, 0.05, 0x2fd070, cx + x + 0.3, 1.43, Zs(cu - 3.75)); });
        T.sign('CAJAS 1 · 4', 3.6, 0.6, r.anchor.css, cx, 3.7, Zs(cu - 3.6), 0);
        for (let q = 0; q < 5; q++) { const x = cx + (q % 2 ? 1 : -1) * (W / 2 - 1.2), u = cu - 1.6 - q * 0.9; T.box(0.6, 0.12, 0.9, 0xb8bcc4, x, 0.6, Zs(u)); T.box(0.6, 0.5, 0.06, 0x8a8f96, x, 0.85, Zs(u + 0.42)); T.box(0.05, 0.05, 0.9, 0x2a2e33, x + 0.3, 1.1, Zs(u)); }
        T.sign('FRUTAS · VERDURAS · LÁCTEOS', 6.0, 0.7, '#1f7a3a', cx - W / 4, 3.7, Zs(cu - 10), 0); T.sign('ABARROTES · ASEO', 6.0, 0.7, '#9a1f2f', cx + W / 4, 3.7, Zs(cu - 14.2), 0);
        (!up) && T.npc({ name: 'Cajera', label: 'CAJERA', yaw: yaw, shirt: 0x1f7a3a, lines: [['Las cajas siguen abiertas por costumbre.', 'Llevá lo que necesites: ya nadie cobra.']] }, cx + FX[2], Zs(cu - 5.0));
      } else if (ak === 'gym') {
        T.box(W - 3, 0.03, 4.0, 0x2f3a56, cx, 0.04, Zs(cu - 9.5)); T.box(W - 3, 0.03, 4.0, 0x7a2a2a, cx, 0.04, Zs(cu - 15.5));
        for (let row = 0; row < 3; row++) FX.forEach((x, q) => {
          const u = cu - 8 - row * 3.6 + (row === 2 ? -1.5 : 0);
          if (row < 2) { T.box(0.8, 1.1, 1.8, 0x2a2e33, cx + x, 0.55, Zs(u), { solid: true }); T.box(0.62, 0.42, 0.06, [0x3ad6ff, 0x7dff6a][(q + row) % 2], cx + x, 1.42, Zs(u + (s > 0 ? 0.75 : -0.75))); T.box(0.9, 0.06, 0.6, 0x14161a, cx + x, 0.12, Zs(u - 0.2)); }
          else { T.box(0.5, 0.45, 1.5, 0x1a1a1a, cx + x, 0.38, Zs(u), { solid: true }); T.box(1.9, 0.07, 0.07, 0xb8bcc4, cx + x, 1.25, Zs(u - 0.4)); [-0.85, 0.85].forEach((o) => T.box(0.1, 0.45, 0.45, 0x3a3a40, cx + x + o, 1.25, Zs(u - 0.4))); T.box(0.1, 1.2, 0.1, 0x2a2e33, cx + x - 0.4, 0.6, Zs(u - 0.4)); T.box(0.1, 1.2, 0.1, 0x2a2e33, cx + x + 0.4, 0.6, Zs(u - 0.4)); }
        });
        T.box(W - 2, 2.4, 0.06, 0xbfe6f2, cx, 1.5, Zs(cu - D + 0.25));
        T.sign('PESAS · CARDIO · FUNCIONAL', 6.0, 0.7, '#1f2a44', cx, 4.0, Zs(cu - 6), 0);
        (!up) && T.npc({ name: 'Entrenador', label: 'ENTRENADOR', yaw: yaw, shirt: 0xc2342d, lines: [['Mientras haya luz, yo entreno.', 'Si te sobra tiempo, tomá una colchoneta.']] }, cx + 2, Zs(cu - 5.5));
      } else if (ak === 'food') {
        for (let row = 0; row < 3; row++) FX.forEach((x, q) => galeriaMesa(T, cx + x, Zs(cu - 8 - row * 4.5), q + row));
        [-1, 1].forEach((q, w) => {
          const x = cx + q * W * 0.3, u = cu - D + 2.2;
          T.box(4.6, 1.0, 0.8, 0x6a4a2a, x, 0.5, Zs(u), { solid: true }); T.box(4.8, 0.06, 1.0, 0xe8dcc8, x, 1.03, Zs(u)); T.box(3.6, 0.5, 1.4, 0x9ba1a9, x, 2.7, Zs(u - 0.9)); T.box(1.6, 0.9, 0.7, 0xb9bec4, x - 1.2, 0.45, Zs(u - 1.3), { solid: true });
          T.sign(['PARRILLA · AREPAS', 'SOPAS · ARROCES'][w], 4.4, 0.8, ['#c2342d', '#e08a1e'][w], x, 3.7, Zs(u + 0.3), 0);
          (!up) && T.npc({ name: 'Cocinero', label: 'COCINERO', yaw: yaw, shirt: 0xf4f6f8, lines: [['Hoy no hay fila, pero la plancha sigue caliente.', 'Pedí lo que quieras: igual me sobra todo.'], ['Cocino por costumbre.', 'Si el olor te dio hambre, el puesto funciona.']][w] }, x, Zs(u - 1.3));
        });
        T.sign('PLAZA DE COMIDAS', 7.0, 0.8, r.anchor.css, cx, 4.0, Zs(cu - 6), 0);
      }
    }
    // fuente central, quioscos, banderines, medallones de piso y gente de cada rotonda
    function galeriaExtras(T, r, ri, c) {
      const { P, I, Zs, Hn, xa, xb, zt, U2 } = c, s = r.s, B = 12, css = r.css, col = galeriaHex(css), uS = (U2 + zt - 12) / 2, xm = (xa + xb) / 2;
      const links = r.links || [], hasLink = (side) => links.some((l) => l.side === side);
      // medallón de piso y fuente en el centro del tramo de arriba
      const disc = (x, z, rad, cc, h) => { const d = Toon.make(new THREE.CylinderGeometry(rad, rad, h || 0.03, 28), cc, 0); d.position.set(T.MX + x, 0.05 + (h || 0.03) / 2, T.MZ + z); scene.add(d); return d; };
      disc(xm, Zs(zt), 3.4, 0xe8dcc8); disc(xm, Zs(zt), 2.7, col); disc(xm, Zs(zt), 2.2, 0xe8dcc8);
      { const bs = disc(xm, Zs(zt), 1.35, 0xcfd4da, 0.55); bs.position.y = 0.3; const wt = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.04, 20), T.basic(0x6fc8ec, { fog: false })); T.put(wt, xm, 0.56, Zs(zt));
        const sp = Toon.make(new THREE.CylinderGeometry(0.1, 0.18, 1.5, 8), 0xb8bcc4, 0); sp.position.set(T.MX + xm, 1.2, T.MZ + Zs(zt)); scene.add(sp);
        const tp = Toon.make(new THREE.SphereGeometry(0.34, 8, 6), 0x6fc8ec, 0); tp.position.set(T.MX + xm, 2.0, T.MZ + Zs(zt)); scene.add(tp);
        T.solid(xm - 1.45, xm + 1.45, Zs(zt) - 1.45, Zs(zt) + 1.45, 0, 1.0); }
      // medallones en las esquinas de arriba
      [P[4], P[5]].forEach((p, q) => { const dx = q ? 1.2 : -1.2, du = -1.6; disc(p[0] + dx * 0 + (q ? -2.2 : 2.2), Zs(p[1] - 1.0), 1.7, 0xe8dcc8); disc(p[0] + (q ? -2.2 : 2.2), Zs(p[1] - 1.0), 1.35, col); });
      // quioscos al centro de los tramos laterales (si no hay pasarela ahí)
      const kioscos = [['CAFÉ DE ALTURA', '#4a2f18'], ['JUGOS NATURALES', '#e08a1e'], ['RECARGAS · SIM', '#1f5f9a'], ['FLORES DEL VALLE', '#d94a8a'], ['ARTESANÍAS', '#6a3a2a'], ['DULCES Y BEBIDAS', '#c2342d']];
      [['W', xa - B], ['E', xb + B]].forEach(([side, x], q) => { if (hasLink(side)) return; const k = kioscos[(ri * 2 + q) % kioscos.length]; galeriaIsla(T, x, Zs(uS), Math.PI / 2, k[0], k[1], ri + q); });
      // banderines colgados a lo largo de los tramos rectos
      for (const i of [2, 4, 6]) {
        const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.floor(len / 5)), ang = Math.atan2(Zs(b[1]) - Zs(a[1]), b[0] - a[0]), cc = [col, 0xf4f0e6, 0xe0b020, 0x2f6fd6];
        for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, u = a[1] + (b[1] - a[1]) * t; T.box(0.05, 1.5, 0.8, cc[j % 4], x, Hn - 1.0, Zs(u), { ry: -ang + Math.PI / 2 }); }
      }
      // gente: 3 por rotonda
      const sk = (ri % 2) * 0.5, yaw = s > 0 ? Math.PI : 0;
      [{ n: 'Vecina', l: [['Aquí se respira mejor que en los pisos de arriba.', 'La fuente suena y casi parece normal.']], x: xm + 3.2, u: zt - 2.2 }, { n: 'Joven con mochila', l: [['Me quedo en la galería: hay luz y nadie grita.', 'Si buscás algo, mirá los locales del fondo.']], x: xa - B + 1.6, u: uS + 5 }, { n: 'Señor de la banca', l: [['Llevo horas aquí sentado. Las sombras no entran a la luz.', 'Nunca te alejes de las lámparas.']], x: xb + B - 1.6, u: uS - 5 }].forEach((g, q) => {
        T.npc({ name: g.n, label: g.n.toUpperCase(), yaw: yaw + sk, lines: g.l }, g.x, Zs(g.u));
      });
    }
    // pasarelas cubiertas: del lado este de un anillo al lado oeste del vecino (8 m de ancho, cielo raso a la misma altura)
    function galeriaPasarelas(T, lvl) {
      lvl = lvl || 0; const up = lvl > 0;   // v184: lvl 1 a 3 = la misma pasarela en los pisos de arriba (sin luces, café, gente ni registro de datos)
      const G = GALERIAS, Hn = G.HC, HW = G.HW, wallCol = 0xdcd2bc;
      G.data.anillos.forEach((A) => (A.links || []).forEach((l) => {
        if (l.side !== 'E') return;
        const Bn = G.data.anillos.find((q) => q.def === l.to), lb = Bn && Bn.links.find((q) => q.side === 'W' && q.to === A.def);
        if (!lb) return;
        const x0 = l.x, x1 = lb.x, zc = l.z, len = x1 - x0, xm = (x0 + x1) / 2, s = A.s, nm = 'PASARELA ' + A.def.replace('GALERÍA ', '') + ' ⇄ ' + Bn.def.replace('GALERÍA ', '');
        const quad = [[x0, zc - HW], [x1, zc - HW], [x1, zc + HW], [x0, zc + HW]];
        galeriaTilePoly(quad.map((p) => new THREE.Vector2(p[0], -p[1])), 0.034); galeriaFlat(T, quad, Hn, 0xeee8da); if (lvl === 3) galeriaFlat(T, quad, Hn + 0.25, 0x6a6258);   // v184: piso = porcelanato del atrio
        T.wall(x0, zc - HW, x1, zc - HW, Hn, 0.3, wallCol); T.wall(x0, zc + HW, x1, zc + HW, Hn, 0.3, wallCol);
        T.box(len, 0.02, 0.5, galeriaHex(A.css), (x0 + xm) / 2, 0.05, zc); T.box(len, 0.02, 0.5, galeriaHex(Bn.css), (xm + x1) / 2, 0.05, zc);   // la franja cambia de color a mitad de camino
        const lamp = new THREE.BoxGeometry(1.6, 0.08, 0.9), nL = Math.max(2, Math.floor(len / 5));
        for (let j = 0; j < nL; j++) { const m = new THREE.Mesh(lamp, T.basic(0xfff1c8)); T.put(m, x0 + len * (j + 0.5) / nL, Hn - 0.06, zc); }
        if (!up) { const li = new THREE.PointLight(0xffe6bd, 0.8, 22, 2); li.position.set(T.MX + xm, Hn - 1.2, T.MZ + zc); scene.add(li); }
        // letreros colgantes en las dos bocas (cada uno anuncia a dónde se va)
        T.sign('▶ ' + Bn.def, 5.4, 0.8, Bn.css, x0 + 1.4, 3.5, zc, Math.PI / 2); T.sign('◀ ' + A.def, 5.4, 0.8, A.css, x1 - 1.4, 3.5, zc, Math.PI / 2);
        T.sign(up ? nm + ' · NIVEL ' + (lvl + 1) : nm, Math.min(len - 2, 9), 0.7, '#14161a', xm, 3.9, zc - 2.6, 0);
        // bancas y materas alternadas contra las paredes, directorio, quiosco al medio (si es larga) y gente
        const nP = Math.max(1, Math.floor((len - 6) / 6));
        for (let j = 0; j < nP; j++) {
          const x = x0 + 3 + (len - 6) * (nP === 1 ? 0.5 : j / (nP - 1)), sd = j % 2 ? 1 : -1;
          if (len >= 20 && Math.abs(x - xm) < 2.4) continue;
          j % 3 === 1 ? nxMueble(T, 'matera', x, zc + sd * 3.3, 0, { r: 0.7, h: 2.6 }) : nxMueble(T, 'banca', x, zc + sd * 3.35, sd > 0 ? Math.PI : 0);
        }
        nxMueble(T, 'directorio', xm + 2.2, zc + HW - 0.5, Math.PI);
        nxMueble(T, 'basurero', x0 + 1.2, zc - HW + 0.6, 0); nxMueble(T, 'basurero', x1 - 1.2, zc + HW - 0.6, 0);
        if (len >= 20 && !up) galeriaIsla(T, xm, zc, 0, 'CAFÉ DE LA PASARELA', '#4a2f18', 3);
        if (!up) T.npc({ name: 'Viajero de la pasarela', label: 'VECINO', yaw: Math.PI / 2, lines: [['Las rotondas se comunican por aquí: no hace falta volver al atrio.', 'Norte, sur… todo queda a unos pasos.']] }, xm - 3, zc + 2.4 * (s > 0 ? 1 : -1));
        if (!up) G.data.puentes.push({ a: A.def, b: Bn.def, s, x0, x1, z: zc, hw: HW, eje: [[x0, zc], [x1, zc]], largo: len });
      }));
    }
    // ============================================================
    //  v181 · pasarela anexo ⇄ NOROESTE (95 m, cruzaba la plaza exterior). v191: el anexo está 74 m más al este y las dos pasarelas miden ~20 m:
    //  · NORTE: eje z = cz + Q (45,3) de x = cx + e (−224,7) a la pared oeste de NOROESTE (x −204).
    //  · SUR:   eje z = cz − Q (−45,3) de x = cx + e a la pared oeste de la Galería Suroeste (x −204): vano de 8 m (z −49,3 … −41,3).
    //  Mismos criterios que las pasarelas de v179: 8 m de ancho, cielo raso a 5,6 m, lámparas emisivas, bancas y materas contra las paredes y gente.
    // ============================================================
    const CONEXION_NOMBRE = 'PLAZA DE LAS AMÉRICAS';
    function nxConexionAtrio(T) {
      const A = ANEXO, G = GALERIAS, Hn = G.HC, HW = G.HW, wallCol = 0xdcd2bc;
      const nr = G.data.anillos.find((q) => q.def === 'GALERÍA NOROESTE'), lk = nr && nr.links.find((l) => l.side === 'W' && l.to === CONEXION_NOMBRE);
      const x0 = A.cx + A.circuito.e, recs = [];
      const una = (zc, x1, colA, nombreA, dirTxt) => {
        const len = x1 - x0, xm = (x0 + x1) / 2;
        T.box(len + 0.4, 0.04, 2 * HW, 0xd9d0bc, xm, 0.08, zc); mallTilePlane(xm, 0.105, zc, len + 0.4, 2 * HW);
        T.wall(x0, zc - HW, x1, zc - HW, Hn, 0.3, wallCol); T.wall(x0, zc + HW, x1, zc + HW, Hn, 0.3, wallCol);
        T.box(len / 2, 0.02, 0.5, 0x12304a, (x0 + xm) / 2, 0.11, zc); T.box(len / 2, 0.02, 0.5, colA, (xm + x1) / 2, 0.11, zc);
        T.box(len + 0.4, 0.3, 2 * HW + 0.6, 0xeee8da, xm, Hn + 0.15, zc); T.box(len, 0.12, 2 * HW + 0.8, 0x6a6258, xm, Hn + 0.36, zc);
        const lamp = new THREE.BoxGeometry(1.6, 0.08, 0.9), nL = Math.max(2, Math.floor(len / 8));
        for (let j = 0; j < nL; j++) { const m = new THREE.Mesh(lamp, T.basic(0xfff1c8)); T.put(m, x0 + len * (j + 0.5) / nL, Hn - 0.06, zc); }
        const col = '#' + colA.toString(16).padStart(6, '0');
        T.sign(dirTxt + ' ▶', 6.4, 0.8, col, x0 + 1.6, 3.5, zc, -Math.PI / 2);
        T.sign('◀ ' + CONEXION_NOMBRE + ' · CINE · COMIDAS', 6.8, 0.8, '#12304a', x1 - 1.6, 3.5, zc, Math.PI / 2);
        nxMueble(T, 'banca', xm - 3, zc + 3.35, Math.PI); nxMueble(T, 'matera', xm + 3, zc - 3.0, 0, { r: 0.7, h: 2.6 });
        nxMueble(T, 'directorio', x0 + 3.2, zc + HW - 0.5, Math.PI); nxMueble(T, 'basurero', x1 - 1.2, zc + HW - 0.6, 0);
        const rec = { x0, x1, z: zc, hw: HW, largo: len, desde: 'PASILLO ' + (zc > 0 ? 'NORTE' : 'SUR') + ' · ANEXO', hasta: nombreA, eje: [[x0, zc], [x1, zc]] };
        return rec;
      };
      if (lk) { const r = una(A.cz + A.Q, lk.x, parseInt(nr.css.slice(1), 16), 'GALERÍA NOROESTE', 'ATRIO · GALERÍAS · TIENDAS'); A.conexion = r; G.data.conexion = r; recs.push(r); T.count('conexion');
        T.npc({ name: 'Guardia de la pasarela', label: 'GUARDIA', shirt: 0x1f2a44, yaw: Math.PI / 2, lines: [['Esta pasarela une el anexo con la galería NOROESTE, sin salir a la calle.', 'De ahí se sigue por las pasarelas al atrio.']] }, x0 + 10, A.cz + A.Q - 2.6); }
      { const so = A.GSO, r = una(A.cz - A.Q, so.x0, 0x6a3fa0, 'GALERÍA SUROESTE', 'GALERÍA SUROESTE · TIENDAS'); A.conexionSur = r; recs.push(r); T.count('conexion_sur');
        T.npc({ name: 'Cliente de la pasarela', label: 'CLIENTE', yaw: -Math.PI / 2, lines: [['Por aquí llego a la galería de zapatos y hogar sin dar la vuelta.']] }, x0 + 10, A.cz - A.Q + 2.4); }
      return recs;
    }
    // ============================================================
    //  v182 · PARTE 9 del ANEXO. Coordenadas del mall (x, z); un local se arma en su propio marco: t = a lo largo del frente (tangente al anillo) · v = fondo, desde el frente hacia el muro exterior.
    //  · Cada local ocupa el borde exterior del anillo (r ≈ 28,7 → 32,1), de 9 m de frente y 3,4 m de fondo, con el frente mirando al centro de la rotonda. El resto del anillo (r 24,6 → 28,6) queda libre como paseo.
    //  · Frente: zócalo + vitrina de vidrio + dintel con letrero + puerta de 3 m al anillo. Paredes laterales y fondo con colisión; cielo raso a 3,8 m (cabe bajo la losa del nivel de arriba, que está a 4,6 m).
    //  · Colisión solo en su nivel (y0 = nivel − 0,1 · y1 = nivel + 4,0): bajo el anillo se sigue caminando a nivel del suelo y desde el nivel 3 se pasa por encima de los locales del 2.
    //  · Sin luces nuevas (el tope ANEXO.MAXL = 14 ya está lleno): solo paneles emisivos (MeshBasic).
    //  · Ángulos elegidos entre los obstáculos de cada nivel (bocas de las alas a 45/135/225/315 ± 11°, ascensores a 90 y 270°, puentes y llegada de la escalera).
    // ============================================================
    function nxLocalNivel(T, o) {
      const A = ANEXO, cx = A.cx, cz = A.cz, ph = A.rad(o.ang), Y = o.y, W = o.W || 9, D = o.D || 3.4, H = 3.8, kind = o.kind;
      const er = [Math.cos(ph), Math.sin(ph)], et = [-Math.sin(ph), Math.cos(ph)], RY = Math.atan2(-Math.cos(ph), -Math.sin(ph));   // er = hacia el muro · et = a lo largo del frente · RY: la cara de un plano mira al centro
      const rb = Math.sqrt(A.R1 * A.R1 - (W / 2) * (W / 2)) - 0.05, rf = rb - D;                                                         // cara de afuera del muro del fondo y línea del frente (las esquinas del fondo no pasan del borde de la losa)
      const Pt = (t, v) => [cx + er[0] * (rf + v) + et[0] * t, cz + er[1] * (rf + v) + et[1] * t];
      // colisión: una hilera de bloques cuadrados a lo largo del lado largo de la pieza (sm = medio lado mínimo)
      const blk = (t, v, w, d, sm) => {
        const lg = Math.max(w, d), sh = Math.min(w, d), s = Math.max(sm || 0.18, sh / 2 + 0.06), step = Math.max(0.3, 2 * s - 0.04), n = lg <= 2 * s ? 1 : Math.ceil((lg - 2 * s) / step) + 1, along = w >= d;
        for (let k = 0; k < n; k++) { const f = n === 1 ? 0 : -(lg / 2 - s) + (lg - 2 * s) * k / (n - 1), p = along ? Pt(t + f, v) : Pt(t, v + f); T.solid(p[0] - s, p[0] + s, p[1] - s, p[1] + s, Y - 0.1, Y + H + 0.2); }
      };
      // caja en el marco del local: w a lo largo del frente, d a lo largo del fondo, yb = base sobre el piso; sol = true o el medio lado mínimo de su colisión
      const Bx = (w, h, d, col, t, yb, v, sol) => { const p = Pt(t, v), m = T.box(w, h, d, col, p[0], Y + yb + h / 2, p[1], { ry: RY }); if (sol) blk(t, v, w, d, typeof sol === 'number' ? sol : 0); return m; };
      const Em = (w, h, col, t, yc, v) => { const p = Pt(t, v), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T.basic(col, { side: THREE.DoubleSide, fog: false })); m.rotation.y = RY; return T.put(m, p[0], Y + yc, p[1]); };   // panel emisivo que mira a la puerta
      const Gl = (w, h, d, t, yc, v, op) => { const p = Pt(t, v), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), T.glass(op || 0.3)); m.rotation.y = RY; return T.put(m, p[0], Y + yc, p[1]); };
      const Sg = (txt, w, h, cs, t, yc, v) => { const p = Pt(t, v); return T.sign(txt, w, h, cs, p[0], Y + yc, p[1], RY); };   // letrero en el marco del local
      const C6 = (i) => [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0xf4f0e6, 0x7a3aa8][((i % 6) + 6) % 6];
      const pal = { gym: [0x2a2e33, 0xe8e0d0], academy: [0xc9b98a, 0xe8e0d0], clinic: [0xdfe6ee, 0xf4f6f8], bank: [0x1f2a44, 0xe8e0d0], travel: [0xd9c9a8, 0xe8e0d0], toys: [0xf2c230, 0xe8e0d0], tech: [0x14161a, 0xdfe3e8], optics: [0xeef2f6, 0xdfe3e8], jewel: [0x2a2030, 0xe3d8c2], salon: [0xe6c1d6, 0xf4e8ee], phones: [0x14161a, 0xdfe3e8] }[kind] || [0x6a5a4a, 0xe8e0d0];
      const door = 3.0, css = o.css || '#2b2f3a';
      // ---- cascarón: piso, cielo raso, paredes y frente ----
      Bx(W, 0.04, D, pal[0], 0, 0, D / 2); Bx(W, 0.2, D, 0xf2efe6, 0, H, D / 2);
      Bx(W, H, 0.25, pal[1], 0, 0, D - 0.125, 0.3); [-1, 1].forEach((q) => Bx(0.2, H, D - 0.25, 0xe3d8c2, q * (W / 2 - 0.1), 0, D / 2, 0.3));
      [[-W / 2, -door / 2], [door / 2, W / 2]].forEach(([s, e]) => {
        const tc = (s + e) / 2, ln = e - s; Bx(ln, 0.7, 0.25, 0x3a3f48, tc, 0, 0, 0.3); Gl(ln, 2.2, 0.04, tc, 1.8, 0, 0.22);
        Bx(0.1, 2.9, 0.2, 0x2b2d33, s, 0, 0); Bx(0.1, 2.9, 0.2, 0x2b2d33, e, 0, 0);
      });
      Bx(W, 0.9, 0.25, 0xe3d8c2, 0, 2.9, 0); Bx(door, 0.08, 0.3, 0x2b2d33, 0, 2.82, 0);
      { const p = Pt(0, -0.14); T.sign(o.name, Math.min(W - 0.4, 6.0), 0.7, css, p[0], Y + 3.35, p[1], RY); }
      { const p = Pt(0, D / 2), m = new THREE.Mesh(new THREE.BoxGeometry(W - 3, 0.04, 0.5), T.basic(0xfff1c8, { fog: false })); m.rotation.y = RY; T.put(m, p[0], Y + H - 0.03, p[1]); }   // panel de luz del cielo raso (sin luz real)
      // ---- interior según el rubro (el pasillo central, |t| < 1,5, queda libre hasta v = 2,1) ----
      let npc = [2.6, 1.2];
      if (kind === 'gym') {
        [-3.7, -2.5].forEach((t, q) => { Bx(0.8, 0.3, 1.5, 0x2a2e33, t, 0, 2.3, true); Bx(0.6, 0.4, 0.1, 0x14161a, t, 1.0, 1.55); Em(0.4, 0.22, [0x34e0ff, 0x7dff6a][q], t, 1.2, 1.49); });
        Bx(0.5, 1.3, 2.2, 0x3a3f48, 4.05, 0, 2.2, true); for (let q = 0; q < 4; q++) { Bx(0.3, 0.16, 0.16, 0x14161a, 4.05, 0.6 + (q % 2) * 0.5, 1.4 + q * 0.5); }
        Bx(0.5, 0.45, 1.5, 0x14161a, 2.8, 0, 2.3, true); Bx(1.8, 0.06, 0.06, 0xb8bcc4, 2.8, 1.05, 1.95); Bx(0.1, 0.5, 0.5, 0x14161a, 1.95, 0.8, 1.95); Bx(0.1, 0.5, 0.5, 0x14161a, 3.65, 0.8, 1.95);
        Bx(1.6, 0.03, 0.7, 0xc2342d, -3.0, 0, 0.8); Em(5.2, 1.3, 0xbfd8e4, 0, 1.5, D - 0.3); Sg('SIN EXCUSAS', 3, 0.5, '#c2342d', 0, 2.6, D - 0.3);
        npc = [3.2, 0.9];
      } else if (kind === 'academy') {
        Bx(5.2, 1.3, 0.06, 0x1f3a2a, 0, 1.0, D - 0.3); Em(2.2, 0.06, 0xe8fff0, -1.0, 1.9, D - 0.34); Em(1.4, 0.06, 0xe8fff0, 0.9, 1.6, D - 0.34);
        Bx(1.6, 0.78, 0.7, 0x8a6a3a, 2.2, 0, 2.7, true); Bx(0.6, 0.1, 0.4, 0xc2342d, 2.2, 0.78, 2.6);
        [[-3.7, 1.9], [-2.5, 1.9], [-3.7, 2.7], [-2.5, 2.7]].forEach(([t, v], q) => { Bx(0.9, 0.74, 0.55, 0xc9a46a, t, 0, v, true); Bx(0.4, 0.1, 0.3, C6(q), t, 0.74, v); });
        npc = [2.6, 1.2];
      } else if (kind === 'clinic') {
        Bx(2.6, 1.05, 0.7, 0xf4f6f8, -2.9, 0, 1.5, true); Bx(2.7, 0.06, 0.8, 0x2f6fd6, -2.9, 1.05, 1.5); Bx(0.5, 0.35, 0.06, 0x14161a, -3.3, 1.15, 1.6); Em(0.4, 0.25, 0x7dffb0, -3.3, 1.33, 1.56);
        Em(0.3, 1.1, 0x2fd070, 0, 2.15, D - 0.3); Em(1.1, 0.3, 0x2fd070, 0, 2.15, D - 0.31);
        [2.0, 3.5].forEach((t) => { Bx(0.95, 0.5, 1.9, 0xdfe6ee, t, 0, 2.2, true); Bx(0.6, 0.12, 0.3, 0xffffff, t, 0.5, 1.5); });
        Bx(0.04, 1.9, 1.8, 0x9ad0e0, 2.75, 0.2, 2.2); Sg('CLÍNICA · URGENCIAS', 3.2, 0.5, '#1f7a5a', 0, 2.9, D - 0.3);
        npc = [-2.9, 2.5];
      } else if (kind === 'bank') {
        [-3.0, 3.0].forEach((t) => { Bx(2.8, 1.1, 0.6, 0x2a3a5a, t, 0, 1.7, true); Bx(2.9, 0.06, 0.7, 0xd8cfba, t, 1.1, 1.7); Gl(2.8, 0.9, 0.04, t, 1.65, 1.55, 0.3); });
        Bx(2.0, 2.3, 0.25, 0x6a6f78, 0, 0, D - 0.3, true); Bx(0.7, 0.7, 0.06, 0xb8bcc4, 0, 1.0, D - 0.45); Em(0.2, 0.2, 0xff4040, 0.6, 1.9, D - 0.5);
        Sg('SERVICIO AL CLIENTE', 3.2, 0.45, '#14305a', -2.6, 2.6, D - 0.3);
        npc = [-3.0, 2.55];
      } else if (kind === 'travel') {
        [-2.9, 2.9].forEach((t) => { Bx(1.8, 0.75, 0.8, 0xe8dcc8, t, 0, 2.5, true); Bx(0.5, 0.04, 0.35, 0x14161a, t + 0.4, 0.75, 2.4); });
        { const p = Pt(-2.9, 2.5), g = Toon.make(new THREE.SphereGeometry(0.3, 10, 8), 0x2f6fd6, 0); T.put(g, p[0], Y + 1.1, p[1]); }
        Sg('✈  DESTINOS · SAN ANDRÉS · CARTAGENA', 6.2, 1.0, '#1f6f8a', 0, 2.4, D - 0.3);
        for (let q = 0; q < 3; q++) Bx(0.55, 0.75, 0.28, C6(q + 1), -3.9 + q * 0.7, 0, 3.0);
        npc = [2.9, 1.3];
      } else if (kind === 'toys') {
        Bx(7.6, 1.9, 0.3, 0x8a7a68, 0, 0, D - 0.4, 0.3); for (let r = 0; r < 2; r++) for (let q = 0; q < 6; q++) Bx(0.7, 0.4, 0.2, C6(q + r * 2), -3.0 + q * 1.2, 0.5 + r * 0.7, D - 0.62);
        [-2.8, 2.8].forEach((t, k) => { Bx(1.2, 0.6, 1.0, C6(k + 3), t, 0, 1.9, true); Bx(0.4, 0.4, 0.4, 0xf2c230, t - 0.25, 0.6, 1.9); Bx(0.3, 0.3, 0.3, 0xd94a8a, t + 0.25, 0.6, 1.9); });
        npc = [3.6, 0.9];
      } else if (kind === 'tech') {
        [-3.3, -1.1, 1.1, 3.3].forEach((t, q) => { Bx(1.5, 0.95, 0.08, 0x101216, t, 1.4, D - 0.25); Em(1.3, 0.78, [0x3a8fd6, 0x34e0ff, 0xff4fd8, 0x7dff6a][q], t, 1.875, D - 0.31); });
        [-3.0, 3.0].forEach((t) => { Bx(2.4, 0.95, 0.8, 0xdfe3e8, t, 0, 2.1, true); for (let q = 0; q < 2; q++) { Bx(0.5, 0.04, 0.35, 0x14161a, t - 0.5 + q * 1.0, 0.95, 2.1); Em(0.46, 0.3, 0x3a8fd6, t - 0.5 + q * 1.0, 1.15, 2.0); } });
        npc = [-3.0, 1.1];
      } else if (kind === 'optics') {
        Bx(7.6, 1.9, 0.3, 0xeef2f6, 0, 0, D - 0.4, 0.3); for (let r = 0; r < 2; r++) for (let q = 0; q < 6; q++) Bx(0.35, 0.1, 0.05, [0x111111, 0xc2342d, 0x2f6fd6][(q + r) % 3], -3.0 + q * 1.2, 0.8 + r * 0.6, D - 0.6);
        Bx(3.0, 1.0, 0.7, 0xdfe3e8, -2.8, 0, 2.2, true); Bx(0.7, 0.04, 0.5, 0xbfe6f2, -2.8, 1.0, 2.2);
        Bx(0.6, 0.5, 0.6, 0x1f4f7a, 3.2, 0, 2.2, true); Bx(0.6, 0.9, 0.15, 0x1f4f7a, 3.2, 0.5, 2.55); Bx(0.5, 0.25, 0.3, 0x14161a, 3.2, 1.3, 1.8);
        npc = [3.2, 1.0];
      } else if (kind === 'jewel') {
        Bx(7.6, 2.0, 0.25, 0x3a2a4a, 0, 0, D - 0.3, 0.3); Em(5.0, 0.12, 0xe0b020, 0, 2.3, D - 0.46);
        [-2.6, 2.6].forEach((t) => { Bx(2.6, 1.0, 0.8, 0x2a2030, t, 0, 2.0, true); Gl(2.6, 0.35, 0.8, t, 1.17, 2.0, 0.35); for (let q = 0; q < 4; q++) Bx(0.12, 0.08, 0.12, 0xe0b020, t - 0.9 + q * 0.6, 1.0, 2.0); });
        npc = [-2.6, 1.0];
      } else if (kind === 'salon') {
        [-3.8, -2.4, 2.4, 3.8].forEach((t, q) => { Bx(0.6, 0.5, 0.6, 0x14161a, t, 0, 2.5, true); Bx(0.6, 0.7, 0.12, 0x14161a, t, 0.5, 2.15); Bx(0.4, 0.1, 0.3, 0xb8bcc4, t, 0.1, 2.95); Em(1.2, 1.4, 0xdff4ff, t, 1.5, D - 0.3); });
        Bx(7.0, 0.1, 0.3, 0xdfe3e8, 0, 2.2, D - 0.4); for (let q = 0; q < 5; q++) Bx(0.2, 0.4, 0.2, C6(q + 2), -3.0 + q * 1.5, 2.3, D - 0.4);
        npc = [2.6, 1.0];
      } else if (kind === 'phones') {
        [-2.8, 2.8].forEach((t) => { Bx(2.3, 0.95, 0.9, 0xdfe3e8, t, 0, 2.0, true); for (let q = 0; q < 4; q++) Bx(0.14, 0.03, 0.26, 0x14161a, t - 0.7 + q * 0.47, 0.95, 2.0); });
        [-3.3, -1.1, 1.1, 3.3].forEach((t, q) => Em(1.2, 0.7, [0x34e0ff, 0xff4fd8, 0x7dff6a, 0xf2c230][q], t, 1.9, D - 0.3));
        npc = [2.8, 0.8];
      } else { Bx(2.2, 0.9, 0.9, 0x6e5a40, -2.8, 0, 2.2, true); }
      // ---- dependiente dentro del local (si el rubro lo lleva) ----
      if (o.npc) { const p = Pt(npc[0], npc[1]); T.npc({ name: o.npc[0], label: o.npc[0].toUpperCase(), yaw: RY, y: Y, role: 'shop', lines: o.npc[1] }, p[0], p[1]); }
      T.count('locales_niveles');
      const a = Pt(-W / 2, 0), b = Pt(W / 2, 0), c = Pt(W / 2, D), d = Pt(-W / 2, D), xs = [a[0], b[0], c[0], d[0]], zs = [a[1], b[1], c[1], d[1]];
      return { nivel: o.nivel, y: Y, ang: o.ang, kind, name: o.name, W, D, rf, rb, corners: [a, b, c, d], rect: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], front: Pt(0, -1.8), door: Pt(0, 0), inside: Pt(0, 1.2), deep: Pt(0, D - 1.3), npc: o.npc ? Pt(npc[0], npc[1]) : null, er, et };
    }

    function nxLocalesNiveles(T) {
      const A = ANEXO, YL = A.YL, L = [];
      const NP = {
        gym: ['Entrenador', ['Cerraron las inscripciones hace meses.', 'Igual vengo a abrir: las máquinas no se oxidan solas.']],
        clinic: ['Enfermera', ['Aquí ya no se atiende: no quedan turnos ni medicinas.', 'Si estás herido, busca la farmacia de la planta baja.']],
        travel: ['Agente', ['Vendía viajes a San Andrés. Ahora nadie sale de la ciudad.', 'Todos los vuelos están cancelados desde hace rato.']],
        tech: ['Técnico', ['Ninguno enciende. Sin corriente son puro vidrio.', 'Si encuentras una batería, avísame.']],
        jewel: ['Joyero', ['El oro ya no vale lo que valía, y aun así lo cuido.', 'Mira lo que quieras, no se cobra.']],
        phones: ['Vendedor', ['Sin señal no sirven ni de linterna.', 'Antes aquí se hacía fila. Imagínate.']],
      };
      const def = [
        [1, 24, 'gym', 'GIMNASIO TITÁN', '#c2342d'], [1, 70, 'academy', 'ACADEMIA SABER', '#1f4f8a'], [1, 160, 'clinic', 'CLÍNICA DEL PARQUE', '#1f7a5a'],
        [1, 200, 'bank', 'BANCO PLAZA', '#14305a'], [1, 290, 'travel', 'VIAJES CÓNDOR', '#d9822b'], [1, 336, 'toys', 'JUGUETERÍA LA CHISPA', '#2f6fd6'],
        [2, 24, 'tech', 'ELECTRO ANDES', '#1a2a4a'], [2, 110, 'optics', 'ÓPTICA VISIÓN', '#1f4f7a'], [2, 201, 'jewel', 'JOYERÍA EL ORO', '#5a2a6a'],
        [2, 250, 'salon', 'PELUQUERÍA ESTILO', '#a8326a'], [2, 336, 'phones', 'CELULARES YA', '#0f6a8a'],
      ];
      def.forEach(([k, ang, kind, name, css], i) => { L.push(nxLocalNivel(T, { nivel: k + 1, y: YL[k], ang, kind, name, css, i, npc: NP[kind] })); });
      A.localesNiveles = L; A.stats.localesNiveles = L.length;
      return L;
    }
    // ============================================================
    //  v184 · LAS ROTONDAS EN LOS 4 NIVELES. Hasta v183 las 5 rotondas (y sus pasarelas) existían solo en la planta baja, con piso liso beige.
    //  Ahora cada rotonda se repite en los pisos 1, 2 y 3 (y = FY[1..3]) con la misma forma, locales a los dos lados, manzana central cerrada, pasarelas entre ellas
    //  y su vano al atrio en cada nivel. Todas llevan el PORCELANATO del atrio (mallTilePlane / mallBaldosaTex).
    //  · Alto de piso = 4,6 m (GALERIAS.HC): el cielo raso de un nivel es el piso del siguiente. El techo exterior solo va en el piso 3.
    //  · Sin luces puntuales arriba (paneles emisivos) y sin gente ni fuentes: solo estructura, locales y letreros (el tope de luces del anexo ya está lleno).
    //  · La planta baja también pasa por nxNivel(0, …): sus colisiones, que eran infinitas en altura, quedan acotadas a su piso.
    // ============================================================
    // construye con fn() lo que haga falta a nivel del suelo y lo sube Y metros: mallas y luces nuevas, personas nuevas y colisiones nuevas (sin altura → de Y−0,3 a Y+alto de piso)
    function nxNivel(Y, fn) {
      const n0 = scene.children.length, c0 = colliders.length, p0 = MALL.data ? MALL.data.npcSpecs.length : 0;
      fn();
      for (let i = n0; i < scene.children.length; i++) scene.children[i].position.y += Y;
      for (let i = c0; i < colliders.length; i++) { const q = colliders[i]; q.y0 = q.y0 === undefined ? Y - 0.3 : q.y0 + Y; q.y1 = q.y1 === undefined ? Y + GALERIAS.HC : q.y1 + Y; }
      if (MALL.data) for (let i = p0; i < MALL.data.npcSpecs.length; i++) MALL.data.npcSpecs[i].y = (MALL.data.npcSpecs[i].y || 0) + Y;
    }
    // piso de baldosa (la del atrio) sobre un polígono: poly = Vector2(x, −z) en coordenadas del mall, como el resto de los pisos de las galerías
    function galeriaTilePoly(poly, y) {
      const geo = new THREE.ShapeGeometry(new THREE.Shape(poly)).rotateX(-Math.PI / 2), pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv;
      if (pos && uv && uv.setXY) for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 6, -pos.getZ(i) / 6);   // mismas UV que mallTilePlane: 6 m por dibujo, en metros del mall
      return flat(geo, mallBaldosaTex(), 0xffffff, MALL.x, y, MALL.z, { rep: [1, 1] });
    }
    function nxRotondasNiveles(T, c) {
      const G = GALERIAS, FY = MALL.FY, WZ = MALL.WZ;
      // piso del vano (de la galería del atrio hasta la rotonda) en los 4 niveles: la losa de los cuartos era marrón liso
      G.def.forEach((r) => { if (r.hall === false) return; [r.ga, r.gb].forEach((g) => { const xc = MALL.BX0 + 8 * g;
        for (let k = 0; k <= 3; k++) { const z0 = k === 0 ? 17.1 : WZ, z1 = G.Z0 + 0.1; mallTilePlane(xc, FY[k] + (k ? 0.015 : 0.02), r.s * (z0 + z1) / 2, 8, z1 - z0); } }); });
      G.niveles = [];
      for (let k = 1; k <= 3; k++) {
        const Y = FY[k], recs = [];
        nxNivel(Y, () => { G.def.forEach((r, ri) => recs.push(nxGaleria(T, r, ri, k))); galeriaPasarelas(T, k); });
        // pisos caminables (groundAt): caja de cada anillo (los muros mantienen a Fede en el pasillo) y rectángulo de cada pasarela; el anillo arranca un poco antes del vano para no dejar rendija
        recs.forEach((rec) => {
          const xs = rec.exterior.map((p) => p[0]), zs = rec.exterior.map((p) => p[1]);
          let z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
          if (rec.hall) { if (rec.s > 0) z0 = Math.min(z0, 22.4); else z1 = Math.max(z1, -22.4); }
          floors.push({ minX: T.MX + Math.min.apply(null, xs), maxX: T.MX + Math.max.apply(null, xs), minZ: T.MZ + z0, maxZ: T.MZ + z1, y: Y });
        });
        G.data.puentes.forEach((p) => floors.push({ minX: T.MX + p.x0 - 0.2, maxX: T.MX + p.x1 + 0.2, minZ: T.MZ + p.z - p.hw, maxZ: T.MZ + p.z + p.hw, y: Y }));
        G.niveles.push({ k, y: Y, anillos: recs });
      }
    }
    // ============================================================
    //  v186 · PARTE 10. Los personajes del motor no tienen pose sentada, así que la gente sentada es el modelo simplificado «torso + cabeza + pelo» (3 cajas) puesto sobre la butaca/silla/banca.
    //  Sin colisión propia (la butaca y la mesa ya la tienen), sin luces nuevas (la proyección es material emisivo, el haz es una malla translúcida) y con tope de objetos: ~220 en total.
    //  Cine: por sala, proyección (cielo + colina + sol + título), 1 haz cónico desde el fondo y 5 espectadores de espaldas, siempre dentro de un bloque de butacas (nunca en pasillos).
    //  Comidas: 15 comensales (8 mesas redondas y las 3 largas) mirando a la mesa, con su bandeja.
    // ============================================================
    // persona sentada: (x, z) = centro del asiento, ySeat = altura del asiento, (fx, fz) = hacia dónde mira
    function nxSentado(T, x, z, ySeat, fx, fz, shirt, hair) {
      const A = ANEXO, ry = Math.atan2(fx, fz), skin = [0xe8b894, 0xc98f66, 0x8a5a3a][(Math.abs(Math.round(x * 7 + z * 3))) % 3];
      T.box(0.42, 0.6, 0.26, shirt, x - fx * 0.07, ySeat + 0.3, z - fz * 0.07, { ry });
      T.box(0.22, 0.24, 0.22, skin, x - fx * 0.04, ySeat + 0.72, z - fz * 0.04, { ry });
      T.box(0.25, 0.14, 0.25, hair, x - fx * 0.06, ySeat + 0.83, z - fz * 0.06, { ry });
      A.vida.sentados++;
    }
    function nxVida(T) {
      const A = ANEXO, V = A.vida = { sentados: 0, pantallas: 0, haces: 0, bandejas: 0, publico: [], comensales: [] };
      const SH = [0x2f6fd6, 0xc2342d, 0x1f8f4e, 0xe08a1e, 0x7a4fb5, 0x3a3f46, 0xd9d0bc, 0x2a8f96], HR = [0x2a1d14, 0x14110e, 0x6b4423, 0xb98a3c, 0x3a3a3a];
      const SKY = [0x2a3f7a, 0x5a2a6a, 0x1f5a6a, 0x7a3a2a, 0x2a5a3a, 0x3a3f6a, 0x7a5a2a, 0x2a4a7a], HIL = [0x14223d, 0x2a1236, 0x0f2f38, 0x3a1a14, 0x14301e, 0x1a1f38, 0x3a2a12, 0x14233d];
      // ---- cine ----
      (A.cine.salas || []).forEach((s) => {
        const i = s.n - 1, X = (s.rect[0] + s.rect[1]) / 2, zS = s.rect[3], zProj = s.rect[2] + 0.6;                // zS = pared de la pantalla (v = −70), zProj = fondo de la sala
        const plane = (w, h, col, x, y, dz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T.basic(col, { fog: false })); m.rotation.y = Math.PI; return T.put(m, x, y, zS - 0.2 - dz); };
        plane(6.4, 3.2, SKY[i], X, 3.1, 0); plane(6.4, 1.0, HIL[i], X, 1.85, 0.01);                                                      // cielo y colina de la película
        const sun = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), T.basic([0xf2d27a, 0xe8e0c8, 0xf29a6a][i % 3], { fog: false })); sun.rotation.y = Math.PI; T.put(sun, X + (i % 2 ? -1.7 : 1.7), 3.95, zS - 0.22);
        T.sign(s.title, 3.6, 0.42, '#14161a', X, 1.55, zS - 0.23, Math.PI);                                                              // título abajo
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 3.3, zS - zProj, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfd8ff, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        beam.rotation.x = -Math.PI / 2; beam.scale.z = 0.36; T.put(beam, X, 4.4, (zS + zProj) / 2); V.haces++; V.pantallas++;               // haz del proyector (cono aplastado: más ancho que alto)
        // 5 espectadores, repartidos en filas 3…11 y dentro de los bloques A/B (butacas de 0,55 m)
        let seed = (i + 3) * 7919; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
        const usados = {};
        for (let n = 0; n < 5; n++) {
          let k, b, c, key, tries = 0; do { k = 3 + Math.floor(rnd() * 9); b = rnd() < 0.5 ? s.blockA : s.blockB; c = Math.floor(rnd() * 4); key = k + ':' + b[0] + ':' + c; } while (usados[key] && ++tries < 30);
          usados[key] = 1; const y = 0.25 * (k + 1), x = b[0] + 0.33 + 0.55 * c, z = s.rect[3] - 4 - 1.1 * k;
          nxSentado(T, x, z, y + 0.5, 0, 1, SH[Math.floor(rnd() * SH.length)], HR[Math.floor(rnd() * HR.length)]);
          V.publico.push({ sala: s.n, fila: k, x, z, y: y + 0.5 });
        }
      });
      // ---- zona de comidas ----
      const C = A.comidas, tray = (x, z, dx, dz) => { T.box(0.4, 0.03, 0.28, [0xc2342d, 0x2f6fd6, 0xe08a1e][V.bandejas % 3], x + dx, 0.84, z + dz, { ry: Math.atan2(dx, dz) }); V.bandejas++; };
      (C.redondas || []).forEach(([x, z], k) => {
        const m = k % 3; if (m === 2) return; const sillas = m === 0 ? [[1, 0], [-1, 0]] : [[0, 1]];
        sillas.forEach((q, j) => { const sx = x + q[0] * 0.95, sz = z + q[1] * 0.95; nxSentado(T, sx, sz, 0.49, -q[0], -q[1], SH[(k + j * 3) % SH.length], HR[(k + j) % HR.length]); tray(x, z, q[0] * 0.3, q[1] * 0.3); V.comensales.push({ mesa: 'redonda', x: sx, z: sz }); });
      });
      (C.largas || []).forEach(([x, z], k) => {
        const q = k % 2 ? 1 : -1, sx = x + (k - 1) * 0.7, sz = z + q * 0.82; nxSentado(T, sx, sz, 0.49, 0, -q, SH[(k + 4) % SH.length], HR[k % HR.length]); tray(sx, z, 0, q * 0.25); V.comensales.push({ mesa: 'larga', x: sx, z: sz });
      });
    }
    // ============================================================
    //  v190 · PARTE 11 del ANEXO · baños en la rotonda. Mismo marco que los locales de los niveles (24_anexo_locales_niveles.js): t = a lo largo del frente (tangente al anillo) · v = fondo, desde el frente hacia el muro exterior.
    //  · Cada baño: 5 m de frente × 3,4 m de fondo, puerta de 1,6 m al paseo, 3 cubículos al fondo, lavamanos con espejo en la pared izquierda, orinales (H) o cambiador (M) en la derecha, letrero «HOMBRES ♂» / «MUJERES ♀» y «♿ ACCESIBLE».
    //  · Dónde (ángulos medidos sobre el mundo ya armado, solo en huecos libres: sin tapar escaleras, ascensores, puentes, bocas de las alas, mirador ni locales):
    //      planta baja → H 77,5° y M 102,5° (a los dos lados del ascensor del norte)
    //      nivel 2     → H 182° (junto a la llegada de la escalera) y M 259° (junto al ascensor del sur, 4,8 m de frente)
    //      nivel 3     → H 165,9° y M 175,8° (pegados, uno al lado del otro)
    //  · Colisión solo en su nivel (y0 = nivel − 0,1 · y1 = nivel + 4,0). Sin luces nuevas (ANEXO.MAXL = 14 ya está lleno): solo paneles emisivos.
    //  · Se anotan en ANEXO.banosRotonda (no en ANEXO.servicios.banos, que sigue siendo el par del pasillo oeste).
    // ============================================================
    function nxBanoRotonda(T, o) {
      const A = ANEXO, cx = A.cx, cz = A.cz, ph = A.rad(o.ang), Y = o.y, W = o.W || 5.0, D = 3.4, H = 3.8, door = 1.6, tipo = o.tipo, esH = tipo === 'H';
      const er = [Math.cos(ph), Math.sin(ph)], et = [-Math.sin(ph), Math.cos(ph)], RY = Math.atan2(-Math.cos(ph), -Math.sin(ph)), RT = Math.atan2(et[0], et[1]);   // er = hacia el muro · et = a lo largo del frente · RY: la cara de un plano mira al centro · RT: la cara mira hacia +t
      const rb = Math.sqrt(A.R1 * A.R1 - (W / 2) * (W / 2)) - 0.05, rf = rb - D;
      const Pt = (t, v) => [cx + er[0] * (rf + v) + et[0] * t, cz + er[1] * (rf + v) + et[1] * t];
      const blk = (t, v, w, d, sm) => {   // colisión: hilera de bloques cuadrados a lo largo del lado largo (igual que nxLocalNivel)
        const lg = Math.max(w, d), sh = Math.min(w, d), s = Math.max(sm || 0.18, sh / 2 + 0.06), step = Math.max(0.3, 2 * s - 0.04), n = lg <= 2 * s ? 1 : Math.ceil((lg - 2 * s) / step) + 1, along = w >= d;
        for (let k = 0; k < n; k++) { const f = n === 1 ? 0 : -(lg / 2 - s) + (lg - 2 * s) * k / (n - 1), p = along ? Pt(t + f, v) : Pt(t, v + f); T.solid(p[0] - s, p[0] + s, p[1] - s, p[1] + s, Y - 0.1, Y + H + 0.2); }
      };
      const Bx = (w, h, d, col, t, yb, v, sol) => { const p = Pt(t, v), m = T.box(w, h, d, col, p[0], Y + yb + h / 2, p[1], { ry: RY }); if (sol) blk(t, v, w, d, typeof sol === 'number' ? sol : 0); return m; };
      const Pl = (w, h, col, t, yc, v, ry) => { const p = Pt(t, v), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T.basic(col, { side: THREE.DoubleSide, fog: false })); m.rotation.y = ry === undefined ? RY : ry; return T.put(m, p[0], Y + yc, p[1]); };   // panel emisivo
      const tint = esH ? 0x7fa6c8 : 0xc87fa6, WC = 0xdce6e6, nm = esH ? 'HOMBRES ♂' : 'MUJERES ♀', css = esH ? '#1f5f9a' : '#9a1f6a';
      // ---- cascarón: piso, cielo raso, fondo, costados y frente con la puerta ----
      Bx(W, 0.04, D, esH ? 0xb9d2e6 : 0xe6c1d6, 0, 0, D / 2); Bx(W, 0.2, D, 0xf2efe6, 0, H, D / 2);
      Bx(W, H, 0.25, WC, 0, 0, D - 0.125, 0.3); [-1, 1].forEach((q) => Bx(0.2, H, D - 0.25, WC, q * (W / 2 - 0.1), 0, D / 2, 0.3));
      [[-W / 2, -door / 2], [door / 2, W / 2]].forEach(([s, e]) => { const tc = (s + e) / 2, ln = e - s; Bx(ln, 2.9, 0.25, WC, tc, 0, 0, 0.3); Bx(ln, 0.5, 0.27, tint, tc, 1.0, 0); });
      Bx(W, 0.9, 0.25, 0xe3d8c2, 0, 2.9, 0); Bx(door, 0.08, 0.3, 0x2b2d33, 0, 2.82, 0);
      { const p = Pt(0, -0.14); T.sign(nm, Math.min(W - 0.4, 3.0), 0.7, css, p[0], Y + 3.35, p[1], RY); T.sign('♿  ACCESIBLE', 1.6, 0.4, '#1f5f9a', Pt(W / 2 - 0.9, -0.14)[0], Y + 2.55, Pt(W / 2 - 0.9, -0.14)[1], RY); }
      { const p = Pt(0, D / 2), m = new THREE.Mesh(new THREE.BoxGeometry(W - 1.6, 0.04, 0.5), T.basic(0xfff1c8, { fog: false })); m.rotation.y = RY; T.put(m, p[0], Y + H - 0.03, p[1]); }   // panel de luz del cielo raso (sin luz real)
      // ---- 3 cubículos contra el fondo (macizos: no se entra), con su puerta de color ----
      [-1.95, -0.65, 0.65, 1.95].forEach((t) => Bx(0.05, 2.0, 1.4, 0xc9d4d6, t, 0, D - 0.95, 0.35));
      [-1.3, 0, 1.3].forEach((t, q) => { Bx(1.1, 1.7, 0.05, tint, t, 0.15, D - 1.65, 0.35); Bx(0.2, 0.05, 0.05, 0xb8bcc4, t + 0.35, 0.95, D - 1.69); Bx(0.4, 0.4, 0.5, 0xf4f6f8, t, 0, D - 0.55); });
      // ---- pared izquierda (t < 0): 2 lavamanos con espejo ----
      [0.7, 1.45].forEach((v) => { Bx(0.5, 0.85, 0.6, 0xf4f6f8, -W / 2 + 0.45, 0, v, true); Pl(0.7, 0.9, 0xdff4ff, -W / 2 + 0.12, 1.7, v, RT); });
      // ---- pared derecha (t > 0): orinales (H) o cambiador de bebés y dispensador (M) ----
      if (esH) { [0.7, 1.45].forEach((v) => { Bx(0.3, 0.6, 0.35, 0xf4f6f8, W / 2 - 0.35, 0.55, v); Bx(0.04, 1.0, 0.6, 0xc9d4d6, W / 2 - 0.2, 0.3, v + 0.4 * (v < 1 ? -1 : 1)); }); }
      else { Bx(0.5, 0.08, 0.9, 0xd8cfba, W / 2 - 0.4, 0.8, 1.0, true); Bx(0.06, 0.7, 0.08, 0x8d939c, W / 2 - 0.2, 0.1, 0.6); Bx(0.2, 0.25, 0.15, 0xe6c1d6, W / 2 - 0.15, 1.2, 1.7); }
      T.count('banos_rotonda');
      const a = Pt(-W / 2, 0), b = Pt(W / 2, 0), c = Pt(W / 2, D), d = Pt(-W / 2, D), xs = [a[0], b[0], c[0], d[0]], zs = [a[1], b[1], c[1], d[1]];
      return { nivel: o.nivel, y: Y, ang: o.ang, tipo, nombre: nm, name: nm, kind: 'bano', W, D, rf, rb, corners: [a, b, c, d], rect: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], front: Pt(0, -1.8), door: Pt(0, 0), inside: Pt(0, 0.9), deep: Pt(0, 1.05), er, et };
    }

    function nxBanosRotonda(T) {
      const A = ANEXO, YL = A.YL, L = [];
      const def = [[1, 0, 77.5, 'H', 5.4], [1, 0, 102.5, 'M', 5.4], [2, 1, 182, 'H', 5.0], [2, 1, 259, 'M', 4.8], [3, 2, 165.9, 'H', 5.0], [3, 2, 175.8, 'M', 5.0]];
      def.forEach(([nivel, k, ang, tipo, W]) => { L.push(nxBanoRotonda(T, { nivel, y: YL[k], ang, tipo, W })); });
      A.banosRotonda = L; A.stats.banosRotonda = L.length;
      return L;
    }
    // ============================================================
    //  v191 · GALERÍA SUROESTE (plano del cliente: «nueva · solo planta baja»). x −204 … −104, z −62 … −22,8 (el fondo de los locales del atrio llega a z −22,6) (+ vestíbulo x −204 … −170, z −22,8 … −12 pegado al vidrio sur del salón).
    //  · Entradas: abertura de 14 m del salón (x −197 … −183) · vano de 8 m de la pasarela del anexo (pared oeste, z −49,3 … −41,3) · puerta de 12 m al parqueadero (pared sur, x −156 … −144).
    //  · Locales: fila norte contra la fachada del atrio (MODA CASUAL, DEPORTES, FARMACIA, BELLEZA, ACCESORIOS) y fila sur (ZAPATERÍA, TIENDA INFANTIL, HOGAR | LIBRERÍA, ÓPTICA). 3 jardineras de 60 m al centro.
    //  · Techo plano a 5 m: el puente de la terraza (y = 13,8) lo cruza por encima.
    // ============================================================
    function nxGaleriaSuroeste(T) {
      const S = ANEXO.GSO, x0 = S.x0, x1 = S.x1, z0 = S.z0, z1 = -22.8, zf = -12, XW = MALL.XW, H = 5.0, wallCol = 0xdcd2bc, STONE = 0x8a7a68, GREEN = 0x2f7a3e;
      // ---- piso (baldosa) y techo ----
      sotanoTilePlane(x0, x1, z0, z1); mallTilePlane((x0 + XW) / 2, 0.02, (z1 + zf) / 2, XW - x0, zf - z1);
      T.box(x1 - x0 + 0.8, 0.4, z1 - z0 + 0.4, 0xeee8da, (x0 + x1) / 2, H + 0.2, (z0 + z1) / 2); T.box(XW - x0 + 0.8, 0.4, zf - z1 + 0.4, 0xeee8da, (x0 + XW) / 2, H + 0.2, (z1 + zf) / 2);
      T.box(x1 - x0 + 1.2, 0.3, 0.5, 0x6a6258, (x0 + x1) / 2, H + 0.55, z0); T.box(0.5, 0.3, z1 - z0 + 0.4, 0x6a6258, x1, H + 0.55, (z0 + z1) / 2); T.box(0.5, 0.3, z1 - zf + 6.4, 0x6a6258, x0, H + 0.55, (z0 + zf) / 2);
      // ---- paredes con sus vanos ----
      T.wall(x0, zf, x0, -41.3, H, 0.4, wallCol, { y0: 0 }); T.wall(x0, -49.3, x0, z0, H, 0.4, wallCol, { y0: 0 });                 // oeste · vano de la pasarela (z −49,3 … −41,3)
      T.wall(x0, z0, -156, z0, H, 0.4, wallCol, { y0: 0 }); T.wall(-144, z0, x1, z0, H, 0.4, wallCol, { y0: 0 });                   // sur · puerta de 12 m al parqueadero
      T.wall(x1, z0, x1, z1, H, 0.4, wallCol, { y0: 0 });                                                               // este
      T.wall(-170, z1 - 0.15, x1, z1 - 0.15, H, 0.3, wallCol, { y0: 0 });                                       // norte: cierra contra el fondo de los locales del atrio (z −22,6)
      T.box(12.8, 0.7, 0.6, 0xb08a3c, -150, H - 0.35, z0);                                                    // dintel de la puerta sur
      T.sign('ENTRADA PRINCIPAL ▸ GALERÍA SUROESTE', 12, 1.0, '#12304a', -150, 4.0, z0 - 0.35, Math.PI);
      T.sign('◂ PARQUEADERO · PUENTE A LA TERRAZA', 10, 0.8, '#14161a', -150, 3.0, z0 + 0.35, 0);
      // ---- 3 jardineras largas al centro (z −33, −41, −49) con seto y flores ----
      [-33, -41, -49].forEach((z, k) => { const a = -185, b = -125, xm = (a + b) / 2; T.box(b - a, 0.7, 2.2, STONE, xm, 0.35, z, { solid: true, y0: 0, y1: H }); T.box(b - a - 0.6, 0.55, 1.7, GREEN, xm, 0.95, z);
        for (let x = a + 3; x < b; x += 6) T.box(0.5, 0.45, 0.5, (x + k) % 12 ? 0xe0553a : 0xf2c230, x, 1.4, z); });
      // ---- locales: color de fachada + vitrina + letrero ----
      const loc = (nom, col, xa, xb, zw, ry, txt) => { const w = xb - xa, xm = (xa + xb) / 2, f = ry === 0 ? 1 : -1;   // f: hacia dónde mira el local (+1 al norte, −1 al sur); zw: la pared donde se apoya
        T.box(w - 0.4, 3.4, 1.0, col, xm, 1.7, zw + f * 0.5, { solid: true, y0: 0, y1: H }); T.box(w - 1.4, 1.5, 0.1, 0xcfe8f2, xm, 1.7, zw + f * 1.03);
        T.sign(nom, Math.min(w - 0.8, 11), 1.1, txt || '#14161a', xm, 3.9, zw + f * 1.1, ry); };
      const N = [['MODA CASUAL', 0xe8c14a], ['DEPORTES', 0xb99be0], ['FARMACIA', 0xe8c14a], ['BELLEZA', 0xe58fc0], ['ACCESORIOS', 0xe8c14a]];
      N.forEach(([n, c], i) => loc(n, c, -170 + i * 13.2, -170 + (i + 1) * 13.2, z1, Math.PI));
      const Sd = [['ZAPATERÍA', 0xe8c14a, -203, -187], ['TIENDA INFANTIL', 0xe58fc0, -187, -171], ['HOGAR', 0xe8c14a, -171, -157], ['LIBRERÍA', 0xe8a060, -143, -125], ['ÓPTICA', 0xe58fc0, -125, -105]];
      Sd.forEach(([n, c, a, b]) => loc(n, c, a, b, z0, 0));
      // ---- luminarias emisivas, bancas, materas, directorio, gente ----
      { const lm = T.basic(0xfff1c8, { fog: false }); for (let x = -196; x < x1 - 4; x += 14) [-26, -39, -52].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 2.4), lm); T.put(p, x, H - 0.05, z); }); }
      [-175, -158, -142, -128].forEach((x) => { nxMueble(T, 'banca', x, -36.8, Math.PI); nxMueble(T, 'banca', x, -44.8, 0); });
      [[-195, -26], [-112, -26], [-195, -56], [-112, -56]].forEach(([x, z]) => nxMueble(T, 'matera', x, z, 0, { r: 0.8, h: 2.8 }));
      nxMueble(T, 'directorio', -176, -20.5, Math.PI); nxMueble(T, 'directorio', -202.4, -45.3 + 7, Math.PI / 2);
      T.sign('GALERÍA SUROESTE · SOLO PLANTA BAJA', 12, 1.0, '#6a3fa0', (DX0c() + DX1c()) / 2, 4.2, zf - 0.4, 0);
      T.npc({ name: 'Vendedora de zapatos', label: 'VENDEDORA', yaw: Math.PI, lines: [['Estrenamos galería: zapatería, hogar, librería y óptica, todo bajo la terraza.', 'Y por el puente de arriba se pasa al parqueadero.']] }, -195, -57);
      T.npc({ name: 'Lector de la librería', label: 'CLIENTE', yaw: 0, lines: [['Aquí huele a libro nuevo y no hay que cruzar la calle.']] }, -134, -57.5);
      T.npc({ name: 'Mamá con coche', label: 'CLIENTE', yaw: Math.PI / 2, lines: [['Con la tienda infantil aquí al lado, ya no me pierdo por el atrio.']] }, -168, -30);
      T.count('galeria_suroeste');
      function DX0c() { return -197; } function DX1c() { return -183; }
    }
    // ============================================================
    //  v192 · ENTRADAS NORTE (plano del cliente: «2 entradas al norte»). Se abren en el centro del tramo norte de GALERÍA NORTE (1) y GALERÍA NORESTE (2).
    //  Cada una: túnel de 8 m (z 70 … 76, la hilera de locales se abre) → vestíbulo de 20 × 14 m (z 76 … 90, techo a 6,4 m) → fachada de vidrio al norte con puertas selladas
    //  («cerrado por seguridad», como el resto del mall: no se sale a la avenida) → acera, marquesina, bolardos y jardineras afuera.
    //  Solo planta baja (arriba la hilera de locales sigue cerrada). Se llama desde nxGaleria (21_mall_galerias.js) con el borde exterior O del anillo.
    // ============================================================
    const ENTRADAS_NORTE = [-112, -32];   // x del centro de cada entrada (el centro del tramo norte de su rotonda); la usa también el perfil de torres de 07_exterior_bogota.js
    function nxEntradaNorte(T, r, O) {
      const n = r.entN, xc = (O[4][0] + O[5][0]) / 2, uO = O[4][1], zS = uO + 6, zF = 90, zA = 98, H = 6.4, HX = 10, DX = 4, wallCol = 0xdcd2bc, BRASS = 0xb08a3c, DARK = 0x2a2e33, CONC = 0xcfc6b4, STONE = 0x8a7a68, GREEN = 0x2f7a3e;
      const css = r.css, col = parseInt(css.slice(1), 16), nombre = 'ENTRADA NORTE ' + n;
      // ---- piso (baldosa del mall) y franja de guía del color de la galería ----
      mallTilePlane(xc, 0.02, (uO + zS) / 2, 2 * DX, zS - uO); mallTilePlane(xc, 0.02, (zS + zF) / 2, 2 * HX, zF - zS);
      T.box(0.6, 0.02, zF - uO, col, xc, 0.05, (uO + zF) / 2);
      // ---- túnel por la hilera de locales: paredes a los dos lados, cielo raso, rótulo colgante hacia el pasillo ----
      [-DX, DX].forEach((q) => T.wall(xc + q, uO, xc + q, zS, 4.4, 0.3, wallCol));
      T.box(2 * DX + 0.6, 0.3, zS - uO + 0.2, 0xeee8da, xc, 4.55, (uO + zS) / 2);
      T.sign(nombre + ' ▸ SALÓN DE ENTRADA', 7.2, 0.8, css, xc, 3.9, uO + 0.25, Math.PI);
      // ---- vestíbulo: paredes laterales, pared del fondo con el vano del túnel y dintel, techo con luminarias emisivas ----
      [-HX, HX].forEach((q) => T.wall(xc + q, zS, xc + q, zF, H, 0.4, wallCol));
      [[xc - HX, xc - DX], [xc + DX, xc + HX]].forEach(([a, b]) => T.wall(a, zS + 0.15, b, zS + 0.15, H, 0.3, wallCol));
      T.box(2 * DX, H - 4.4, 0.3, wallCol, xc, (H + 4.4) / 2, zS + 0.15);
      T.box(2 * HX + 0.8, 0.4, zF - zS + 0.6, 0xeee8da, xc, H + 0.2, (zS + zF) / 2);
      { const lm = T.basic(0xfff1c8, { fog: false }); [-6, 0, 6].forEach((dx) => [80, 86].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.8), lm); T.put(p, xc + dx, H - 0.05, z); })); }
      // ---- fachada norte: dos paños de vidrio con parteluces, y en el centro el vano de 8 m con las puertas selladas ----
      [[xc - HX, xc - DX], [xc + DX, xc + HX]].forEach(([a, b]) => {
        const xm = (a + b) / 2, w = b - a;
        T.put(new THREE.Mesh(new THREE.BoxGeometry(w, H - 1.0, 0.1), T.glass(0.3)), xm, 0.3 + (H - 1.0) / 2, zF);
        T.box(w + 0.2, 0.7, 0.4, DARK, xm, H - 0.35, zF); T.box(w + 0.2, 0.3, 0.4, DARK, xm, 0.15, zF);
        for (let k = 0; k <= 3; k++) T.box(0.14, H - 0.7, 0.14, DARK, a + (w * k) / 3, 0.3 + (H - 1.0) / 2, zF);
        T.solid(a - 0.1, b + 0.1, zF - 0.25, zF + 0.25, 0, H);
      });
      T.box(2 * DX + 0.6, 0.8, 0.5, BRASS, xc, H - 0.4, zF);                                            // dintel de latón sobre las puertas
      [-DX, 0, DX].forEach((q) => T.box(0.25, H - 0.8, 0.3, BRASS, xc + q, (H - 0.8) / 2, zF));         // jambas y poste central
      [-DX / 2, DX / 2].forEach((q) => { T.put(new THREE.Mesh(new THREE.BoxGeometry(DX - 0.4, 3.6, 0.08), T.glass(0.4)), xc + q, 1.9, zF); T.box(0.06, 0.9, 0.08, BRASS, xc + q + (q < 0 ? 0.35 : -0.35), 1.2, zF - 0.1); });
      T.box(2 * DX, 0.06, 0.06, DARK, xc, 1.05, zF - 0.4); T.box(2 * DX, 0.06, 0.06, DARK, xc, 0.7, zF - 0.4);   // cadenas puestas por la guardia
      T.solid(xc - DX, xc + DX, zF - 0.3, zF + 0.3, 0, H);                                                     // puertas selladas: de aquí no se sale
      T.sign('CERRADO POR SEGURIDAD · NO SALIR', 6.4, 0.7, '#b3261e', xc, 2.7, zF - 0.45, Math.PI);
      T.sign(nombre + ' · SALIDA CERRADA', 11, 1.1, '#12304a', xc, H - 1.5, zF - 0.4, Math.PI);
      // ---- afuera: pretil con el letrero grande, acera, marquesina, bolardos y jardineras (vista desde la avenida, no se puede llegar) ----
      T.box(2 * HX + 0.8, 2.2, 0.5, wallCol, xc, H + 1.1, zF);
      T.sign(nombre, 13, 1.6, '#c2342d', xc, H + 1.1, zF + 0.3, 0); T.sign('CENTRO COMERCIAL · PLAZA DE LAS AMÉRICAS', 9, 0.6, '#14161a', xc, H + 2.6, zF + 0.3, 0);
      T.box(28, 0.12, zA - zF + 1, CONC, xc, 0.06, (zF + zA) / 2 + 0.5);
      T.box(2 * HX + 4, 0.3, 5.2, DARK, xc, 5.4, zF + 2.7); [-HX - 1.5, HX + 1.5].forEach((q) => T.box(0.4, 5.4, 0.4, DARK, xc + q, 2.7, zF + 5.1));
      for (let q = -9; q <= 9; q += 3) T.box(0.35, 0.9, 0.35, 0xe0b020, xc + q, 0.45, zA - 1.2);
      [-12, 12].forEach((q) => { T.box(3.2, 0.7, 1.4, STONE, xc + q, 0.35, zF + 2); T.box(2.8, 0.55, 1.0, GREEN, xc + q, 0.95, zF + 2); });
      // ---- adentro: bancas, materas, directorio, cajero, guardia ----
      [[-7.2, 0], [7.2, Math.PI]].forEach(([dx, ry]) => nxMueble(T, 'banca', xc + dx, 83, ry));
      [[-8.6, zS + 1.6], [8.6, zS + 1.6], [-8.6, zF - 1.6], [8.6, zF - 1.6]].forEach(([dx, z]) => nxMueble(T, 'matera', xc + dx, z, 0, { r: 0.8, h: 2.8 }));
      nxMueble(T, 'directorio', xc - HX + 0.6, 80.5, Math.PI / 2);
      nxMueble(T, 'cajero', xc + HX - 0.6, 80.5, -Math.PI / 2);
      (GALERIAS.data.cajeros = GALERIAS.data.cajeros || []).push({ x: xc + HX - 0.6, z: 80.5 });
      T.npc({ name: 'Guardia de la ' + nombre.toLowerCase(), label: 'GUARDIA', yaw: Math.PI, lines: [['Esta entrada la cerramos desde que empezó todo. Por aquí no sale nadie.', 'Si buscas la salida, sigue por el atrio: el portón del este es el único con puesto de control.']] }, xc + 2.6, zF - 3);
      T.count('entrada_norte');
      return { n, nombre, xc, x0: xc - HX, x1: xc + HX, z0: uO, z1: zF, hueco: { x0: xc - DX, x1: xc + DX, z0: uO, z1: zS }, puerta: { x: xc, z: zF - 0.8 } };
    }
    // ============================================================
    //  v193 · PARQUEADERO SUBTERRÁNEO (plano del cliente). Sótano 1 bajo la Galería Suroeste: x −203,2 … −105,2 · z −59 … −25,9 · piso a y = −4,6 · techo (losa) a −0,3.
    //  · Entradas: 2 escaleras (de 9,2 m, pendiente 0,5) en el pasillo central de la galería: ESCALERA OESTE (arriba en x −191,8, baja hacia el oeste) y ESCALERA ESTE (arriba en x −121, baja hacia el este); z −37 … −33,8.
    //  · Física (groundAt, 02_mall_recorrible.js): `sub:'ramp'` = la parte alta de la escalera (siempre vale en su rectángulo, y manda sobre el suelo y = 0), `sub:'deep'` = el piso del sótano y la parte baja de la escalera (solo valen si ya estás abajo, y < −1).
    //  · La parte alta de cada escalera (6,4 m, hasta −3,2) tiene pared a los dos lados (baranda de 1,1 m arriba) y un hueco en el piso y en la losa; la parte baja (2,8 m) queda bajo la losa con los costados abiertos.
    //  · Todas las colisiones del sótano llevan y0/y1 propios (−4,8 … −0,2): no frenan en la planta baja, y las de la planta baja no frenan abajo.
    // ============================================================
    const SOTANO = { x0: -203.2, x1: -105.2, z0: -59, z1: -25.9, FB: -4.6, zc: -35.4, ancho: 3.2,
      tubos: [ { n: 'OESTE', xt: -191.8, xb: -201, xs: -198.2 }, { n: 'ESTE', xt: -121, xb: -111.8, xs: -114.6 } ] };
    // rectángulos (x0,x1,z0,z1) de un área menos los huecos de las escaleras
    function sotanoRestar(x0, x1, z0, z1) {
      const zc = SOTANO.zc, hw = SOTANO.ancho / 2, hz0 = zc - hw, hz1 = zc + hw, hs = SOTANO.tubos.map((t) => [Math.min(t.xt, t.xs), Math.max(t.xt, t.xs)]).sort((a, b) => a[0] - b[0]), out = [];
      const zA = Math.max(z0, hz0), zB = Math.min(z1, hz1);
      if (z0 < hz0) out.push([x0, x1, z0, Math.min(z1, hz0)]);
      if (zB > zA) { let cur = x0; hs.forEach(([a, b]) => { if (b <= cur || a >= x1) return; if (a > cur) out.push([cur, a, zA, zB]); cur = Math.max(cur, b); }); if (cur < x1) out.push([cur, x1, zA, zB]); }
      if (z1 > hz1) out.push([x0, x1, Math.max(z0, hz1), z1]);
      return out.filter((r) => r[1] - r[0] > 0.01 && r[3] - r[2] > 0.01);
    }
    function sotanoTilePlane(x0, x1, z0, z1) { sotanoRestar(x0, x1, z0, z1).forEach(([a, b, c, d]) => mallTilePlane((a + b) / 2, 0.02, (c + d) / 2, b - a, d - c)); }
    function nxSotano(T) {
      const MX = T.MX, MZ = T.MZ, S = SOTANO, { x0, x1, z0, z1, FB, zc } = S, W = x1 - x0, D = z1 - z0, WALL = 0x8c8a86, DARK = 0x2a2e33, YB = 0xe6b422, HW = S.ancho / 2, H = 4.3;
      const hy = { y0: FB - 0.2, y1: -0.2 };
      // ---- paredes perimetrales (contención) ----
      const RP = { xa: -118.6, xb: -111.4, zTop: -97, zFlat: -64, zSlab: -75 }, rxc = (RP.xa + RP.xb) / 2, rW = RP.xb - RP.xa;   // v197 · RAMPA DE CARROS: boca en el muro sur, 7,2 m (2 carriles) · sube al sur hasta la avenida (y = 0 en z −97) · techada hasta z −75
      [[x0, z0, RP.xa, z0], [RP.xb, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach(([a, b, c, d]) => T.wall(a, b, c, d, H + 0.3, 0.4, WALL, { y0: FB }));
      // ---- losa del techo (con el hueco de cada escalera) y luminarias ----
      sotanoRestar(x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2).forEach(([a, b, c, d]) => T.box(b - a, 0.4, d - c, 0x9a968e, (a + b) / 2, -0.5, (c + d) / 2));
      { const lm = T.basic(0xfff1c8, { fog: false }); for (let x = x0 + 6; x < x1 - 3; x += 8) [-34.4, -50.4].forEach((z) => { if (S.tubos.some((t) => x > Math.min(t.xt, t.xs) - 2 && x < Math.max(t.xt, t.xs) + 2 && z === -34.4)) return; T.put(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.5), lm), x, -0.76, z); }); }
      // ---- piso pintado: asfalto, bahías (4 hileras), flechas de la vía ----
      const tx = canvasTex(2048, 704, (g, cw, ch) => {
        const sx = cw / W, sz = ch / D; g.fillStyle = '#5b5853'; g.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '255,255,255') + ',.045)'; g.fillRect(Math.random() * cw, Math.random() * ch, 2 + Math.random() * 5, 2); }
        g.strokeStyle = '#f2f2ea'; g.lineWidth = 3; g.font = '900 20px Arial'; g.fillStyle = '#f2f2ea'; g.textAlign = 'center';
        [[-31.6, -26.4, 'A'], [-42.4, -37.2, 'B'], [-47.6, -42.4, 'C'], [-58.4, -53.2, 'D']].forEach(([za, zb, L]) => {
          for (let k = 0; k <= 33; k++) { const px = (-199.2 + 2.8 * k - x0) * sx; g.beginPath(); g.moveTo(px, (za - z0) * sz); g.lineTo(px, (zb - z0) * sz); g.stroke(); }
          for (let k = 0; k < 33; k += 4) g.fillText(L + (k / 4 + 1), (-199.2 + 2.8 * k + 1.4 - x0) * sx, ((za + zb) / 2 - z0) * sz + 7);
        });
        g.fillStyle = '#e6b422'; [-34.4, -50.4].forEach((z) => { for (let x = -190; x < -112; x += 18) { const px = (x - x0) * sx, pz = (z - z0) * sz; g.beginPath(); g.moveTo(px - 24, pz - 8); g.lineTo(px + 24, pz - 8); g.lineTo(px + 24, pz - 18); g.lineTo(px + 54, pz); g.lineTo(px + 24, pz + 18); g.lineTo(px + 24, pz + 8); g.lineTo(px - 24, pz + 8); g.closePath(); g.fill(); } });
      });
      { const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), T.basic(0xffffff, { map: tx, fog: false })); T.put(fl, (x0 + x1) / 2, FB + 0.02, (z0 + z1) / 2); }
      T.box(W, 0.3, D, 0x4a4743, (x0 + x1) / 2, FB - 0.15, (z0 + z1) / 2);
      // ---- columnas con franja amarilla y negra ----
      for (let k = 2; k <= 32; k += 6) [-31.6, -42.4, -53.2].forEach((z) => { const x = -199.2 + 2.8 * k; T.box(0.8, H, 0.8, 0xb9b5ac, x, FB + H / 2, z, { solid: true, y0: FB, y1: -0.3 }); T.box(0.86, 0.5, 0.86, YB, x, FB + 0.45, z); T.box(0.86, 0.5, 0.86, DARK, x, FB + 0.95, z); });
      // ---- carros estacionados (cuerpo + cabina; cada uno es una colisión baja) ----
      const COLS = [0xb3262d, 0x1f4f9c, 0xd9d9d4, 0x2a2e33, 0x6b7077, 0x2f7a3e, 0xe0b020, 0x8a4a22];
      [[-29, 0], [-39.8, 1], [-45, 2], [-55.8, 3]].forEach(([z, r]) => { for (let k = 0; k < 33; k++) { if ((k * 7 + r * 13) % 10 > 2) continue; const x = -199.2 + 1.4 + 2.8 * k, c = COLS[(k + r * 3) % 8]; if (r === 3 && x > RP.xa - 1.2 && x < RP.xb + 1.2) continue;
        T.box(1.8, 0.8, 4.3, c, x, FB + 0.65, z); T.box(1.6, 0.6, 2.2, 0x23303a, x, FB + 1.35, z + (r % 2 ? 0.3 : -0.3)); T.solid(x - 0.95, x + 0.95, z - 2.15, z + 2.15, FB, FB + 1.8); } });
      // ---- escaleras: peldaños, parte alta con paredes/barandas y tapas, rótulos ----
      S.tubos.forEach((t) => {
        const N = 20, run = (t.xb - t.xt) / N, sgnu = t.xt < t.xb ? 1 : -1, hAt = (x) => -4.6 * Math.abs((x - t.xt) / (t.xb - t.xt));
        for (let i = 0; i < N; i++) { const xm = t.xt + run * (i + 0.5); T.box(Math.abs(run) + 0.02, 0.14, S.ancho - 0.2, 0xb8b2a6, xm, hAt(xm) - 0.07, zc); }
        const xa = Math.min(t.xt, t.xs), xz = Math.max(t.xt, t.xs), xm = (xa + xz) / 2;
        [-1, 1].forEach((q) => T.box(xz - xa, 5.7, 0.3, 0xcfc8b8, xm, -1.75, zc + q * (HW + 0.15), { solid: true, y0: FB - 0.2, y1: 1.3 }));
        T.box(0.3, 1.2, S.ancho + 0.6, 0xcfc8b8, t.xs, 0.6, zc, { solid: true, y0: -0.2, y1: 1.3 });                                  // tapa del extremo de abajo (arriba del suelo)
        T.box(xz - xa + 0.3, 0.1, 0.2, 0xb08a3c, xm, 1.15, zc - HW - 0.15); T.box(xz - xa + 0.3, 0.1, 0.2, 0xb08a3c, xm, 1.15, zc + HW + 0.15);   // pasamanos de latón
        const xTop = t.xt + (-sgnu) * 0.5, ryTop = t.xt > t.xb ? Math.PI / 2 : -Math.PI / 2;                                         // el rótulo de arriba mira hacia quien llega
        T.sign('PARQUEADERO ▾ SÓTANO 1', 3.4, 0.9, '#14161a', xTop, 3.6, zc, ryTop);
        const xW = t.xb < t.xt ? x0 + 0.27 : x1 - 0.27; if (Math.abs(xW - t.xb) < 4) T.sign('◂ ESCALERA OESTE · GALERÍA' .replace('OESTE', t.n), 3.6, 0.8, '#12304a', xW, -2.0, zc, t.xb < t.xt ? Math.PI / 2 : -Math.PI / 2);
        floors.push({ minX: MX + xa, maxX: MX + xz, minZ: MZ + zc - HW, maxZ: MZ + zc + HW, y: 0, sub: 'ramp', ramp: { axis: 'x', a: MX + t.xt, b: MX + t.xs, ya: 0, yb: -3.2 } });                // parte alta
        floors.push({ minX: MX + Math.min(t.xs, t.xb), maxX: MX + Math.max(t.xs, t.xb), minZ: MZ + zc - HW, maxZ: MZ + zc + HW, y: -4.6, sub: 'deep', ramp: { axis: 'x', a: MX + t.xs, b: MX + t.xb, ya: -3.2, yb: -4.6 } });   // parte baja
      });
      floors.push({ minX: MX + x0 + 0.2, maxX: MX + x1 - 0.2, minZ: MZ + z0 + 0.2, maxZ: MZ + z1 - 0.2, y: FB, sub: 'deep' });
      // ---- v197 · RAMPA DE CARROS a la avenida sur ----
      {
        const ZT = RP.zTop, ZF = RP.zFlat, L = ZF - ZT, rise = -FB, yR = (z) => (z >= ZF ? FB : FB * ((z - ZT) / (ZF - ZT)));
        const al = Math.atan2(rise, L), Ls = Math.hypot(L, rise), zm = (ZT + ZF) / 2;
        // piso de la rampa (textura de asfalto con línea central) inclinado
        const rtx = canvasTex(256, 1024, (g, cw, ch) => { g.fillStyle = '#4b4843'; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '255,255,255') + ',.05)'; g.fillRect(Math.random() * cw, Math.random() * ch, 2 + Math.random() * 4, 2); }
          g.fillStyle = '#e6b422'; for (let y = 0; y < ch; y += 90) g.fillRect(cw / 2 - 3, y, 6, 46); g.fillStyle = '#f2f2ea'; g.fillRect(6, 0, 5, ch); g.fillRect(cw - 11, 0, 5, ch);
          g.fillStyle = '#f2f2ea'; for (let y = 140; y < ch; y += 300) { g.beginPath(); g.moveTo(cw * 0.27, y + 34); g.lineTo(cw * 0.27 - 26, y + 34); g.lineTo(cw * 0.27, y); g.lineTo(cw * 0.27 + 26, y + 34); g.closePath(); g.fill(); } });
        { const geo = new THREE.PlaneGeometry(rW, Ls).rotateX(-Math.PI / 2).rotateX(al); T.put(new THREE.Mesh(geo, T.basic(0xffffff, { map: rtx, fog: false })), rxc, FB / 2 + 0.02, zm); }
        // base de concreto bajo la rampa (cierra el hueco visual desde abajo) y losa del techo hasta z −75
        T.box(rW + 0.8, 0.3, z0 - ZF + 0.4, 0x4a4743, rxc, FB - 0.15, (ZF + z0) / 2);
        T.box(rW + 0.8, 0.4, z0 - 0.2 - RP.zSlab, 0x9a968e, rxc, -0.5, (RP.zSlab + z0 - 0.2) / 2);
        // muros laterales (segmentos que siguen la pendiente, con un borde de 0,35 m sobre la calle) + colisión continua
        for (let z = ZT; z < z0 - 0.2; z += 2) { const z2 = Math.min(z + 2, z0 - 0.2), zc2 = (z + z2) / 2, top = zc2 > -62.4 ? -0.35 : 0.35, bot = Math.min(yR(z), yR(z2)) - 0.3;
          [RP.xa - 0.2, RP.xb + 0.2].forEach((x) => T.box(0.4, top - bot, z2 - z + 0.02, 0x8c8a86, x, (top + bot) / 2, zc2)); }
        T.solid(RP.xa - 0.4, RP.xa, ZT, z0, FB - 0.2, 0.35); T.solid(RP.xb, RP.xb + 0.4, ZT, z0, FB - 0.2, 0.35);
        // luminarias bajo la losa y portal en la calle
        { const lm2 = T.basic(0xfff1c8, { fog: false }); [-61, -66, -71].forEach((z) => T.put(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.5), lm2), rxc, -0.76, z)); }
        [RP.xa - 0.2, RP.xb + 0.2].forEach((x) => { T.box(0.4, 3.6, 0.4, DARK, x, 1.8, ZT - 0.4); T.box(0.5, 0.5, 0.5, YB, x, 0.25, ZT - 0.4); });
        T.box(rW + 0.8, 0.7, 0.4, DARK, rxc, 3.55, ZT - 0.4);
        T.sign('SALIDA VEHICULAR · AVENIDA SUR', 6.4, 0.55, '#12304a', rxc, 3.55, ZT - 0.65, Math.PI); T.sign('RAMPA ▾ SÓTANO 1 · ALTURA MÁXIMA 2,1 m', 6.4, 0.55, '#b3261e', rxc, 3.55, ZT - 0.15, 0);
        // pisos para la física: tramo alto (siempre vale, manda sobre y = 0), tramo bajo y descanso (solo valen si ya estás abajo)
        const zH = ZT + L * (3.2 / rise);
        floors.push({ minX: MX + RP.xa, maxX: MX + RP.xb, minZ: MZ + ZT, maxZ: MZ + zH, y: 0, sub: 'ramp', ramp: { axis: 'z', a: MZ + ZT, b: MZ + zH, ya: 0, yb: -3.2 } });
        floors.push({ minX: MX + RP.xa, maxX: MX + RP.xb, minZ: MZ + zH, maxZ: MZ + ZF, y: -4.6, sub: 'deep', ramp: { axis: 'z', a: MZ + zH, b: MZ + ZF, ya: -3.2, yb: -4.6 } });
        floors.push({ minX: MX + RP.xa, maxX: MX + RP.xb, minZ: MZ + ZF, maxZ: MZ + z0 + 0.4, y: FB, sub: 'deep' });
        S.rampa = { xa: RP.xa, xb: RP.xb, zTop: ZT, zFlat: ZF, zH };
      }
      // ---- rótulos del sótano y vigilante ----
      T.sign('SÓTANO 1 · PARQUEADERO', 10, 1.0, '#12304a', -154, -1.9, z1 - 0.27, Math.PI); T.sign('SÓTANO 1 · PARQUEADERO', 10, 1.0, '#12304a', -154, -1.9, z0 + 0.27, 0);
      T.sign('PISO SÓTANO 1 · ALTURA MÁXIMA 2,1 m', 6, 0.6, '#b3261e', -128, -2.7, z0 + 0.27, 0);
      T.npc({ name: 'Vigilante del sótano', label: 'VIGILANTE', yaw: Math.PI, lines: [['Aquí abajo guardamos los carros de los que trabajan en el mall.', 'La rampa de los carros sale a la avenida sur, al fondo a la derecha. Pero desde que la cortaron, nadie la usa: afuera no hay a dónde ir.']] }, -176, -34.4);
      (GALERIAS.data.sotano = { x0, x1, z0, z1, FB, zc, ancho: S.ancho, tubos: S.tubos.map((t) => Object.assign({}, t)), rampa: S.rampa });
      T.count('sotano');
    }
    // ============================================================
    //  v199 · LOCALES PROPIOS. mallShops (02_) sigue clasificando estos cuartos como kind 'shop' (gente, misiones y pruebas no cambian); lo único que cambia es el amoblado.
    //  Marco del cuarto: a = lado (−4…4; la puerta está en a = +2,15 y el carril a 1,2…3,0 queda libre) · v = fondo (0…5,3) · y = altura del CENTRO de la pieza.
    //  Zonas que se respetan: el vecino de los locales «shop» está en (a −1,8 · v 1,8) · las misiones dejan fusibles, cobijas, latas y la batería en TALLER, LAVANDERÍA y BODEGA
    //  en a 2,1…3,7 · v 2,0…3,8: ahí no va ningún mueble sólido.
    //  h = { P, GL, SPH, CYL, SOL, pk, i, k }: P(w,h,d,color,a,y,v,sólido) · GL = igual pero emisivo (luz «encendida») · SPH(r,color,a,y,v) · CYL(rArriba,rAbajo,alto,color,a,y,v) · SOL(w,d,a,v,alto) = colisión.
    // ============================================================
    function mallLookOf(name) {
      const T = [[/^MODA/, 'moda'], [/^ZAPATER/, 'zapatos'], [/^JUGUETES/, 'juguetes'], [/^HELADOS/, 'helados'], [/^LIBRER/, 'libros'], [/^ÓPTICA/, 'optica'], [/^CELULARES/, 'celulares'], [/^CAFÉ/, 'cafe'], [/^DEPORTES/, 'deportes'], [/^BANCO/, 'banco'],
        [/^CINE · TAQUILLA/, 'taquilla'], [/^CINE · DULCER/, 'dulceria'], [/^CINE/, 'cinelobby'], [/^GIMNASIO/, 'gimnasio'], [/^BOLERA/, 'bolera'], [/^HOGAR/, 'hogar'], [/^TIENDA DE CONV/, 'conveniencia'], [/^LAVANDER/, 'lavanderia'], [/^BODEGA/, 'bodega'], [/^TALLER/, 'taller']];
      for (let q = 0; q < T.length; q++) if (T[q][0].test(name)) return T[q][1];
      return null;
    }
    function mallLookRoom(look, h) {
      const { P, GL, SPH, CYL, SOL, pk, i, k } = h;
      const COL = [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0x8b4fc7, 0xe8e4da, 0xc8a05a], WOOD = 0x8a6a3a, STEEL = 0xb8bcc4, DARK = 0x23262c, CREAM = 0xe8dcc8;
      const cc = (n) => COL[(((n + i + k) % 7) + 7) % 7];
      // mostrador con tapa; estante de pared con mercadería en filas; riel de ropa; maniquí; banquito; alfombra
      const counter = (a, v, w, body, top, d) => { d = d || 0.7; P(w, 0.9, d, body, a, 0.45, v, true); P(w + 0.1, 0.07, d + 0.1, top, a, 0.94, v); };
      const shelf = (a, v, w, hh, items, rows, frame) => { P(w, hh, 0.5, frame || 0x7a6a58, a, hh / 2, v, true); const n = Math.max(2, Math.floor(w / 0.45)); for (let r = 0; r < rows; r++) for (let q = 0; q < n; q++) P(0.32, 0.28, 0.28, pk(items, r * 9 + q + i), a - w / 2 + 0.3 + q * (w - 0.6) / (n - 1), 0.4 + r * (hh - 0.4) / rows, v - 0.2); };
      const rack = (a, v, n, cols) => { P(1.5, 0.04, 0.04, STEEL, a, 1.55, v); [-0.7, 0.7].forEach((x) => P(0.04, 1.55, 0.04, STEEL, a + x, 0.78, v)); for (let q = 0; q < n; q++) P(0.16, 0.85, 0.05, pk(cols || COL, q * 3 + i), a - 0.6 + q * 1.2 / (n - 1), 1.08, v); SOL(1.5, 0.45, a, v, 1.6); };
      const mann = (a, v, c, c2) => { CYL(0.15, 0.19, 0.7, c, a, 0.85, v); CYL(0.15, 0.11, 0.35, c2 || 0x2a2e3a, a, 0.33, v); SPH(0.11, CREAM, a, 1.38, v); CYL(0.25, 0.25, 0.04, 0x222222, a, 0.03, v); SOL(0.5, 0.5, a, v, 1.5); };
      const stool = (a, v, c) => { CYL(0.18, 0.18, 0.06, c, a, 0.66, v); CYL(0.03, 0.03, 0.62, STEEL, a, 0.32, v); SOL(0.4, 0.4, a, v, 0.7); };
      const rug = (a, v, w, d, c) => P(w, 0.03, d, c, a, 0.05, v);
      const reg = (a, v) => { P(0.34, 0.22, 0.3, DARK, a, 1.08, v); GL(0.24, 0.12, 0.02, 0x7dffb0, a, 1.22, v - 0.12); };
      const box = (a, v, c, n) => { for (let q = 0; q < (n || 1); q++) P(0.5, 0.32, 0.4, c, a, 0.16 + q * 0.32, v); SOL(0.55, 0.45, a, v, 0.35 * (n || 1)); };
      const barrel = (a, v, c) => { CYL(0.3, 0.3, 0.9, c, a, 0.45, v); CYL(0.31, 0.31, 0.05, 0x14161a, a, 0.7, v); SOL(0.65, 0.65, a, v, 0.95); };
      const lamp = (a, v, c) => { CYL(0.03, 0.04, 1.5, STEEL, a, 0.75, v); CYL(0.16, 0.2, 0.22, c, a, 1.55, v); GL(0.14, 0.05, 0.14, 0xfff1c8, a, 1.43, v); };

      if (look === 'moda') {
        shelf(-1.0, 5.0, 5.6, 2.0, COL, 4); rack(-2.9, 3.7, 6); rack(-0.7, 3.7, 6); mann(-3.4, 0.7, cc(1)); mann(-3.5, 2.3, cc(4), 0x5a4a3a);
        counter(3.4, 4.4, 0.8, WOOD, CREAM, 1.3); reg(3.4, 4.1); rug(-1.5, 2.8, 2.6, 1.6, 0x6a3a4a); GL(0.04, 1.5, 0.8, 0x9fb8c8, -3.92, 1.2, 2.6);
      } else if (look === 'zapatos') {
        shelf(-1.0, 5.0, 5.6, 2.2, [0xc2342d, 0x1f2a44, 0xe8e4da, 0x2a2a30, 0xe08a1e, 0x6a3a1a], 5); CYL(0.6, 0.65, 0.35, CREAM, -2.8, 0.18, 3.4); SOL(1.3, 1.3, -2.8, 3.4, 0.4);
        for (let q = 0; q < 3; q++) P(0.3, 0.12, 0.13, cc(q * 2), -2.8 + Math.cos(q * 2.1) * 0.3, 0.42, 3.4 + Math.sin(q * 2.1) * 0.3);
        P(1.8, 0.45, 0.5, WOOD, -0.6, 0.23, 3.0, true); P(0.34, 0.03, 0.14, STEEL, -0.2, 0.47, 3.0); box(3.4, 4.8, 0x6a3a1a, 3); box(3.4, 4.3, 0x8a5a2a, 2); rug(-1.2, 2.6, 2.6, 1.4, 0x8a6a4a);
      } else if (look === 'juguetes') {
        shelf(-1.2, 5.0, 5.2, 2.0, COL, 4, 0x2f6fd6); SPH(0.5, 0xb07a4a, -3.0, 0.6, 3.9); SPH(0.34, 0xb07a4a, -3.0, 1.35, 3.9); SPH(0.12, 0xb07a4a, -3.22, 1.62, 3.9); SPH(0.12, 0xb07a4a, -2.78, 1.62, 3.9); SOL(1.0, 1.0, -3.0, 3.9, 1.7);
        for (let q = 0; q < 3; q++) for (let t = 0; t < 3 - q; t++) P(0.28, 0.28, 0.28, cc(q * 3 + t), -1.2 + t * 0.3 + q * 0.15, 0.14 + q * 0.28, 3.6);
        SOL(0.9, 0.3, -1.0, 3.6, 0.9); [0xf2c230, 0xc2342d, 0x2f6fd6, 0x1f8f4e].forEach((c, q) => P(0.8, 0.03, 0.8, c, -2.4 + (q % 2) * 0.8 + 0.4, 0.04, 1.0 + (q > 1 ? 0.8 : 0)));
        [-3.5, 0.2].forEach((a, q) => { P(0.01, 1.3, 0.01, 0xf4f0e6, a, 2.3, 4.2); SPH(0.17, cc(q + 2), a, 3.0, 4.2); });
      } else if (look === 'helados') {
        counter(-0.9, 3.7, 3.6, 0xfff0f6, 0xd94a8a); P(3.5, 0.28, 0.55, 0xbfe6f2, -0.9, 1.1, 3.7); for (let q = 0; q < 6; q++) CYL(0.12, 0.1, 0.16, [0xf4d0d0, 0xc8903a, 0x7a4a2a, 0xf2e04a, 0x7dd6a0, 0x8a5acc][q], -2.4 + q * 0.3, 1.18, 3.7);
        GL(2.4, 1.0, 0.05, 0xff8fbf, -0.9, 2.4, 5.25); P(2.6, 1.2, 0.04, 0xffffff, -0.9, 2.4, 5.27); [-3.0, -2.0].forEach((a) => stool(a, 2.7, 0xd94a8a));
        CYL(0.02, 0.3, 0.8, 0xd9a24a, -3.4, 0.5, 4.8); SPH(0.32, 0xf4d0d0, -3.4, 1.05, 4.8); SPH(0.07, 0xc2342d, -3.4, 1.4, 4.8); SOL(0.7, 0.7, -3.4, 4.8, 1.3); P(4.0, 0.03, 1.2, 0xf4b6cf, -0.9, 0.04, 2.5);
      } else if (look === 'libros') {
        shelf(-2.2, 5.0, 3.4, 2.3, [0x6a2a2a, 0x2a4a6a, 0x3a5a3a, 0xc8a05a, 0x4a3a2a, 0x8a4a2a], 5, 0x5a3a1a); shelf(0.6, 5.0, 1.6, 2.3, [0x2a4a6a, 0x6a2a2a, 0xe8e4da], 5, 0x5a3a1a);
        shelf(-3.5, 3.0, 2.2, 1.7, [0x3a5a3a, 0xc8a05a, 0x6a2a2a, 0x2a4a6a], 3, 0x5a3a1a); P(1.4, 0.8, 0.9, 0x8a5a32, 0.1, 0.4, 3.3, true); for (let q = 0; q < 3; q++) for (let t = 0; t < 3; t++) P(0.3, 0.05, 0.22, cc(q + t * 2), -0.3 + q * 0.4, 0.83 + t * 0.05, 3.3);
        P(0.9, 0.45, 0.9, 0x8a2a1a, -2.6, 0.23, 2.5, true); P(0.9, 0.55, 0.2, 0x8a2a1a, -2.6, 0.7, 2.95); SOL(0.9, 0.9, -2.6, 2.5, 0.8); lamp(-3.6, 2.6, 0xf2e3b0);
      } else if (look === 'optica') {
        P(5.6, 1.6, 0.06, 0xeef2f6, -0.8, 1.3, 5.25); for (let r = 0; r < 2; r++) for (let q = 0; q < 8; q++) P(0.3, 0.09, 0.04, [0x14161a, 0xc2342d, 0x2f6fd6, 0x8a5a32][(q + r + i) % 4], -3.2 + q * 0.62, 0.9 + r * 0.55, 5.18);
        [-2.8, -1.1].forEach((a) => { P(1.4, 0.9, 0.6, 0x1f4f7a, a, 0.45, 3.3, true); P(1.4, 0.06, 0.6, 0xbfe6f2, a, 0.93, 3.3); for (let q = 0; q < 4; q++) P(0.26, 0.07, 0.04, cc(q), a - 0.5 + q * 0.33, 1.0, 3.3); });
        P(0.8, 0.2, 0.8, 0x2a4a6a, -3.2, 0.3, 4.4); P(0.7, 0.5, 0.15, 0x2a4a6a, -3.2, 0.65, 4.8); P(0.3, 0.05, 0.05, STEEL, -3.0, 1.3, 4.4); SOL(0.9, 0.9, -3.2, 4.5, 0.9); GL(0.7, 1.0, 0.03, 0xf4f4f4, 0.8, 2.0, 5.2); for (let q = 0; q < 5; q++) P(0.5 - q * 0.07, 0.06, 0.02, 0x14161a, 0.8, 2.35 - q * 0.17, 5.17);
      } else if (look === 'celulares') {
        for (let q = 0; q < 5; q++) { P(0.9, 0.7, 0.05, 0x101216, -3.0 + q * 1.25, 1.9, 5.2); GL(0.8, 0.6, 0.02, [0x3a8fd6, 0x34e0ff, 0xff4fd8, 0x7dff6a, 0xf2c230][q], -3.0 + q * 1.25, 1.9, 5.16); }
        [[-2.4, 3.2, 2.6], [-1.6, 4.3, 2.8]].forEach(([a, v, w]) => { counter(a, v, w, 0xdfe3e8, 0xbfe6f2, 0.8); for (let q = 0; q < Math.floor(w / 0.5); q++) P(0.14, 0.03, 0.26, DARK, a - w / 2 + 0.3 + q * 0.5, 1.0, v); });
        P(0.6, 1.5, 0.5, DARK, 3.45, 0.75, 4.8, true); GL(0.4, 0.3, 0.02, 0x34e0ff, 3.45, 1.2, 4.54); SOL(0.6, 0.5, 3.45, 4.8, 1.5);
      } else if (look === 'cafe') {
        counter(-1.4, 4.1, 4.6, 0x5a3a1f, 0xe8dcc8, 0.8); P(0.6, 0.4, 0.4, STEEL, -0.6, 1.2, 4.1); P(0.7, 0.05, 0.5, DARK, -0.6, 1.0, 4.1); for (let q = 0; q < 5; q++) P(0.1, 0.1, 0.1, q % 2 ? 0xc2342d : 0xf4f0e6, -2.9 + q * 0.3, 1.03, 4.0); reg(-3.2, 4.1);
        P(5.2, 1.5, 0.3, 0x3a2a1a, -1.0, 1.6, 5.15); for (let q = 0; q < 8; q++) P(0.2, 0.3, 0.15, [0x5a3a1f, 0xc2342d, 0x2a6a38][q % 3], -3.1 + q * 0.62, 1.4 + (q % 2) * 0.55, 5.0); GL(2.2, 0.9, 0.04, 0x1b2a22, -1.4, 2.65, 5.2); GL(1.6, 0.05, 0.02, 0xf4f0e6, -1.4, 2.95, 5.17);
        [[-3.1, 2.6], [0.3, 2.1]].forEach(([a, v], q) => { CYL(0.4, 0.4, 0.05, 0xe8dcc8, a, 0.75, v); CYL(0.04, 0.05, 0.72, STEEL, a, 0.36, v); SOL(0.8, 0.8, a, v, 0.8); stool(a - 0.7, v, 0xc2342d); stool(a + 0.7, v, 0xc2342d); });
        [-2.6, -0.4].forEach((a, q) => { P(0.01, 0.9, 0.01, STEEL, a, 3.0, 3.0); CYL(0.16, 0.22, 0.2, [0xc2342d, 0x2a6a38][q], a, 2.5, 3.0); });
      } else if (look === 'deportes') {
        shelf(-1.0, 5.0, 5.6, 2.2, [0xc2342d, 0x1f2a44, 0xf4f0e6, 0xe08a1e, 0x2a2a30], 4, 0x2a2f3a); rack(-3.0, 3.2, 6, [0xc2342d, 0x2f6fd6, 0xf2c230, 0x1f8f4e]);
        P(1.4, 0.9, 0.5, 0x2a2f3a, -0.4, 0.45, 3.6, true); for (let q = 0; q < 6; q++) P(0.15, 0.1, 0.1, 0x14161a, -0.9 + q * 0.2, 1.0, 3.6); for (let q = 0; q < 6; q++) P(0.15, 0.1, 0.1, 0x14161a, -0.9 + q * 0.2, 0.62, 3.6);
        CYL(0.45, 0.4, 0.6, 0x2a2e36, -3.3, 0.3, 1.0); SOL(0.9, 0.9, -3.3, 1.0, 0.6); [0xc2342d, 0xe08a1e, 0xf4f0e6, 0x2f6fd6].forEach((c, q) => SPH(0.18, c, -3.3 + (q % 2) * 0.2 - 0.1, 0.65, 1.0 + (q > 1 ? 0.2 : -0.1)));
        P(0.01, 1.4, 0.01, STEEL, 3.4, 3.0, 4.3); CYL(0.17, 0.17, 0.9, 0xc2342d, 3.4, 1.5, 4.3); P(1.6, 0.04, 0.7, 0x1f2a44, -1.8, 0.05, 2.3);
      } else if (look === 'banco') {
        P(4.4, 1.1, 0.6, 0x2a3a5a, -1.6, 0.55, 3.6, true); P(4.5, 0.06, 0.7, 0xd8cfba, -1.6, 1.13, 3.6); P(4.4, 0.8, 0.04, 0xbfe6f2, -1.6, 1.6, 3.5); [-2.6, -0.8].forEach((a) => { P(0.5, 0.03, 0.04, DARK, a, 1.1, 3.35); GL(0.3, 0.2, 0.02, 0x7dffb0, a, 1.35, 3.8); });
        P(1.8, 2.2, 0.3, 0x6a6f78, -2.0, 1.1, 5.1, true); P(0.6, 0.6, 0.06, STEEL, -2.0, 1.1, 4.92); P(0.05, 0.5, 0.05, 0xe0b020, -2.0, 1.1, 4.88); P(0.7, 1.9, 0.5, 0x1f4f3a, 3.4, 0.95, 4.7, true); GL(0.45, 0.35, 0.02, 0x7dffb0, 3.4, 1.4, 4.44);
        [[0.0, 1.0], [0.0, 2.4]].forEach(([a, v]) => P(0.06, 0.9, 0.06, 0xe0b020, a, 0.45, v)); P(0.02, 0.02, 1.4, 0xc2342d, 0.0, 0.85, 1.7); rug(-1.6, 2.2, 3.4, 1.0, 0x1f2a44);
      } else if (look === 'taquilla') {
        P(3.2, 1.1, 0.7, 0x7a1f2a, -1.6, 0.55, 3.5, true); P(3.3, 0.07, 0.8, 0xe0b020, -1.6, 1.14, 3.5); P(3.2, 0.9, 0.04, 0xbfe6f2, -1.6, 1.65, 3.4); GL(1.4, 0.3, 0.03, 0xff4040, -1.6, 2.3, 3.35); reg(-0.6, 3.6);
        [0xe0553a, 0x3a8fd6, 0xb06aff, 0x7dff6a].forEach((c, q) => { P(0.96, 1.36, 0.04, 0x14161a, -3.0 + q * 1.1, 1.9, 5.26); GL(0.86, 1.26, 0.02, c, -3.0 + q * 1.1, 1.9, 5.23); });
        [[-3.3, 2.0], [-3.3, 1.0]].forEach(([a, v]) => P(0.06, 0.9, 0.06, 0xe0b020, a, 0.45, v)); P(0.02, 0.02, 1.0, 0xc2342d, -3.3, 0.85, 1.5); P(4.4, 0.03, 2.2, 0x5a1220, -1.7, 0.05, 1.9);
      } else if (look === 'dulceria') {
        counter(-1.4, 3.9, 4.2, 0x7a1f2a, 0xe0b020, 0.8); P(4.0, 0.3, 0.6, 0xbfe6f2, -1.4, 1.1, 3.9); for (let q = 0; q < 10; q++) P(0.16, 0.12, 0.16, cc(q * 2), -3.0 + q * 0.34, 1.02, 3.9);
        P(0.8, 1.9, 0.7, 0xc2342d, -3.3, 0.95, 4.9, true); P(0.6, 0.9, 0.04, 0xf2e04a, -3.3, 1.3, 4.52); GL(0.5, 0.3, 0.02, 0xfff1c8, -3.3, 1.75, 4.5); P(0.6, 1.5, 0.5, DARK, 0.3, 0.75, 5.0, true); GL(0.4, 0.5, 0.02, 0xff4040, 0.3, 1.2, 4.74);
        GL(3.4, 0.7, 0.04, 0xf2c230, -1.4, 2.4, 5.25); for (let q = 0; q < 3; q++) P(0.9, 0.08, 0.02, 0x7a1f2a, -2.5 + q * 1.1, 2.4, 5.22);
      } else if (look === 'cinelobby') {
        P(1.9, 0.45, 0.55, 0x7a1626, -2.8, 0.23, 3.0, true); P(1.9, 0.5, 0.15, 0x7a1626, -2.8, 0.7, 3.3); P(1.9, 0.45, 0.55, 0x7a1626, -2.8, 0.23, 4.3, true); P(1.9, 0.5, 0.15, 0x7a1626, -2.8, 0.7, 4.6);
        [0xe0553a, 0x3a8fd6, 0xb06aff].forEach((c, q) => { P(1.0, 1.4, 0.04, 0x14161a, -3.0 + q * 1.5, 2.0, 5.26); GL(0.9, 1.3, 0.02, c, -3.0 + q * 1.5, 2.0, 5.23); });
        P(0.9, 1.8, 0.8, 0xe0553a, -0.4, 0.9, 4.8, true); P(0.7, 0.8, 0.04, 0xbfe6f2, -0.4, 1.3, 4.38); GL(0.6, 0.12, 0.02, 0xfff1c8, -0.4, 1.9, 4.38); rug(-1.6, 3.2, 3.4, 3.4, 0x5a1220); [[-0.3, 1.2], [-0.3, 2.4]].forEach(([a, v]) => P(0.06, 0.9, 0.06, 0xe0b020, a, 0.45, v));
      } else if (look === 'gimnasio') {
        GL(5.8, 1.8, 0.04, 0xbfd8e4, -0.6, 1.7, 5.27); for (let q = 0; q < 3; q++) { const a = -3.3 + q * 1.1; P(0.8, 0.2, 1.7, DARK, a, 0.2, 4.2, true); P(0.06, 1.1, 0.06, STEEL, a - 0.3, 0.8, 3.45); P(0.06, 1.1, 0.06, STEEL, a + 0.3, 0.8, 3.45); P(0.7, 0.3, 0.1, 0x14161a, a, 1.3, 3.42); GL(0.5, 0.2, 0.02, [0x34e0ff, 0x7dff6a, 0xff4fd8][q], a, 1.3, 3.36); }
        P(0.5, 0.45, 1.5, DARK, -2.4, 0.23, 2.9, true); P(1.8, 0.06, 0.06, STEEL, -2.4, 1.05, 2.4); P(0.1, 0.5, 0.5, DARK, -3.2, 0.8, 2.4); P(0.1, 0.5, 0.5, DARK, -1.6, 0.8, 2.4);
        P(1.6, 0.9, 0.5, 0x3a3f48, 0.2, 0.45, 4.9, true); for (let q = 0; q < 6; q++) P(0.15, 0.1, 0.1, 0x14161a, -0.4 + q * 0.2, 1.0, 4.9); P(1.6, 0.04, 0.7, 0xc2342d, -3.0, 0.05, 1.0);
      } else if (look === 'bolera') {
        [-3.0, -1.5].forEach((a, q) => { P(1.1, 0.03, 3.9, 0xc8a050, a, 0.05, 3.2); P(0.14, 0.05, 3.9, DARK, a - 0.62, 0.05, 3.2); P(0.14, 0.05, 3.9, DARK, a + 0.62, 0.05, 3.2); for (let r = 0; r < 4; r++) for (let t = 0; t <= r; t++) { P(0.1, 0.36, 0.1, 0xf4f0e6, a - r * 0.1 + t * 0.2, 0.25, 4.9 - r * 0.2); P(0.11, 0.05, 0.11, 0xc2342d, a - r * 0.1 + t * 0.2, 0.36, 4.9 - r * 0.2); } });
        GL(2.8, 0.6, 0.05, 0x34e0ff, -2.25, 2.6, 5.25); counter(3.45, 4.5, 0.8, WOOD, CREAM, 1.3); [0xc2342d, 0x2f6fd6, 0x7a3aa8].forEach((c, q) => SPH(0.11, c, 3.45, 1.06, 4.1 + q * 0.4)); for (let q = 0; q < 4; q++) P(0.14, 0.1, 0.3, cc(q), 3.9 - 0.9, 0.5, 4.8);
      } else if (look === 'hogar') {
        P(2.2, 0.45, 0.9, 0x6a8ac8, -2.4, 0.23, 4.0, true); P(2.2, 0.55, 0.2, 0x6a8ac8, -2.4, 0.72, 4.45); P(0.2, 0.3, 0.9, 0x5a7ab8, -3.4, 0.55, 4.0); P(0.2, 0.3, 0.9, 0x5a7ab8, -1.4, 0.55, 4.0); [-2.9, -1.9].forEach((a, q) => P(0.4, 0.4, 0.14, cc(q + 2), a, 0.7, 4.2));
        P(1.0, 0.4, 0.6, WOOD, -2.4, 0.2, 3.0, true); rug(-2.4, 3.2, 3.0, 2.2, 0x7a3a3a); P(1.6, 2.0, 0.4, 0x7a5a3a, -0.1, 1.0, 5.0, true); for (let q = 0; q < 3; q++) P(1.4, 0.04, 0.38, 0x5a3a1a, -0.1, 0.5 + q * 0.55, 4.98); lamp(-3.6, 2.8, 0xf2e3b0);
        [-3.0, -1.8].forEach((a, q) => { P(0.7, 0.9, 0.04, [0x2f6fd6, 0xc2342d][q], a, 2.1, 5.26); P(0.55, 0.75, 0.02, [0xf4d0d0, 0xf2e04a][q], a, 2.1, 5.23); }); P(1.2, 0.9, 0.5, 0x7a5a3a, 3.2, 0.45, 5.0, true);
      } else if (look === 'conveniencia') {
        P(5.4, 2.0, 0.6, 0x2a3a4a, -0.8, 1.0, 5.0, true); for (let q = 0; q < 5; q++) { GL(0.8, 1.6, 0.02, 0xbfeaff, -2.8 + q * 1.0, 1.0, 4.68); for (let r = 0; r < 3; r++) P(0.6, 0.18, 0.04, cc(q + r * 2), -2.8 + q * 1.0, 0.5 + r * 0.5, 4.64); }
        [-3.0, -1.5].forEach((a, q) => { P(0.5, 1.4, 2.2, 0x9aa3ad, a, 0.7, 3.5, true); for (let r = 0; r < 4; r++) for (let t = 0; t < 5; t++) P(0.12, 0.22, 0.28, cc(q + r + t), a - 0.28, 0.35 + r * 0.32, 2.7 + t * 0.4); });
        counter(-3.0, 0.9, 1.8, 0xdfe3e8, 0x2a2e36, 0.6); reg(-2.4, 0.9); P(0.4, 1.4, 0.5, 0xd64a3a, 3.55, 0.7, 1.0, true); for (let q = 0; q < 4; q++) P(0.05, 0.1, 0.4, cc(q), 3.3, 0.4 + q * 0.3, 1.0);
      } else if (look === 'lavanderia') {
        for (let q = 0; q < 5; q++) { const a = -3.2 + q * 0.95, c = q < 3 ? 0xe8e8ee : 0x9aa3ad; P(0.8, 1.0, 0.7, c, a, 0.5, 4.9, true); P(0.5, 0.5, 0.05, 0x2a3a4a, a, 0.6, 4.52); P(0.36, 0.36, 0.04, 0x8ac8e8, a, 0.6, 4.49); P(0.6, 0.06, 0.03, 0x34e0ff, a, 0.93, 4.52); }
        P(1.8, 0.85, 0.9, WOOD, -2.5, 0.43, 3.0, true); for (let q = 0; q < 3; q++) P(0.4, 0.06, 0.3, cc(q * 2), -3.0 + q * 0.5, 0.88 + (q % 2) * 0.06, 3.0); [-3.45, -0.9].forEach((a, q) => { P(0.5, 0.4, 0.45, cc(q + 3), a, 0.2, 1.4); SOL(0.5, 0.45, a, 1.4, 0.4); });
        P(0.7, 0.9, 0.5, 0x9aa3ad, -0.1, 0.45, 3.7, true); P(5.5, 0.02, 0.02, 0xd8d0c0, -0.5, 2.5, 1.3); for (let q = 0; q < 5; q++) P(0.28, 0.5, 0.03, cc(q * 2 + 1), -3.0 + q * 0.95, 2.2, 1.3);
      } else if (look === 'bodega') {
        shelf(-1.0, 5.0, 4.6, 2.2, [0xa07a4a, 0xb08a5a, 0x6a8a52, 0x3a6ea8], 4, 0x4a5a6a); [-3.2, -2.1].forEach((a, q) => { P(1.1, 0.12, 1.1, WOOD, a, 0.06, 3.6, true); P(0.6, 0.4, 0.5, 0xa07a4a, a, 0.32, 3.6); P(0.5, 0.35, 0.45, 0xb08a5a, a + 0.1, 0.7, 3.6); if (q) P(0.5, 0.4, 0.4, 0x9a7444, a, 1.1, 3.6); });
        barrel(-3.4, 2.3, 0x2a6a8a); barrel(-3.4, 1.6, 0xc2342d); box(3.5, 4.6, 0xa07a4a, 3); box(2.9, 4.8, 0xb08a5a, 2); P(0.5, 1.2, 0.04, STEEL, -0.2, 0.6, 1.5, true); P(0.5, 0.04, 0.4, STEEL, -0.2, 0.05, 1.7);
      } else if (look === 'taller') {
        P(2.6, 0.9, 0.8, 0x5a5f68, -2.4, 0.45, 4.8, true); P(2.7, 0.07, 0.9, STEEL, -2.4, 0.94, 4.8); P(0.2, 0.25, 0.3, DARK, -3.3, 1.1, 4.8); for (let q = 0; q < 5; q++) P(0.3, 0.05, 0.08, cc(q), -2.8 + q * 0.35, 1.0, 4.7);
        P(2.8, 1.5, 0.05, 0x8a7a58, -2.4, 1.95, 5.27); for (let q = 0; q < 7; q++) P(0.07, 0.4 + (q % 3) * 0.12, 0.04, [STEEL, 0xc2342d, 0x2f6fd6][q % 3], -3.5 + q * 0.38, 1.9, 5.22);
        P(0.9, 1.1, 0.6, 0xc2342d, 0.0, 0.55, 4.9, true); P(0.9, 0.04, 0.6, DARK, 0.0, 1.12, 4.9); [0, 1, 2].forEach((q) => CYL(0.35, 0.35, 0.2, 0x1a1a1e, -3.4, 0.1 + q * 0.2, 3.0)); SOL(0.8, 0.8, -3.4, 3.0, 0.6); GL(0.3, 0.05, 0.3, 0x6aa8ff, -1.0, 0.96, 4.7);
        barrel(3.5, 4.8, 0x2a2e36); P(0.12, 1.4, 0.12, 0x666a72, 0.9, 0.7, 4.9, true);
      }
    }
    // ============================================================
    //  Cielo (domo con degradado y luna roja que sigue a la cámara), ambiente y API del mundo
    // ============================================================
    const skyTex = canvasTex(16, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#12040a'); gr.addColorStop(0.55, '#3a0a14'); gr.addColorStop(0.82, '#7a1c1c'); gr.addColorStop(1, '#a8402c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(450, 24, 14), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -10; dome.frustumCulled = false; dome.userData.noZone = true; scene.add(dome);
    // luna roja sobre la plaza (hija del domo → siempre a la misma dirección)
    { const moon = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xff7048, fog: false, depthWrite: false }));
      moon.position.set(-330, 150, 150); moon.lookAt(0, 0, 0); dome.add(moon);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(90, 32), glowMat(0xff3a22, 0.22)); halo.position.copy(moon.position).multiplyScalar(0.995); halo.lookAt(0, 0, 0); dome.add(halo); }
    let currentMood = 1;
    function setMood(m) {   // 0 claro → 1 cielo rojo. En este capítulo siempre es 1; se respeta la intensidad configurable (AJUSTES > ILUMINACIÓN)
      currentMood = m;
      amb.intensity = (0.62 - 0.34 * m) * Lighting.ambK * interiorK;
      sun.intensity = (0.5 - 0.26 * m) * Lighting.sunK * (interiorK < 1 ? 0 : 1);
      amb.color.copy(Lighting.tintAmb); sun.color.setHex(0xff8a70).multiply(Lighting.tintSun);
      Lighting.setMood(m);
      if (scene.fog !== moodFog) scene.fog = moodFog;
    }
    Lighting.onChange(() => setMood(currentMood));
    setMood(1);
    // v166 · RENDIMIENTO DEL MALL: (1) al entrar se esconde TODO el exterior (calles, carros, edificios: están a 600-1.300 m y la niebla del mall ya los tapa, pero se dibujaban igual: ~3.000 mallas);
    //   (2) lo estático del mall se funde en pocos dibujos por material y zona (StaticBatch, ver 00_rendimiento). Nada se quita ni se simplifica: se ve igual.
    let mallFast = false; const extHidden = [];
    function setExterior(v) {   // v = false → esconde; true → vuelve a mostrar (lo que ya estaba oculto de antes no se toca)
      if (v) { extHidden.forEach((o) => { o.visible = true; }); extHidden.length = 0; return; }
      scene.children.forEach((o) => { if (o.isLight || o === dome || o.visible === false || (o.userData && (o.userData.keepVisible || o.userData.batch))) return; o.visible = false; extHidden.push(o); });
    }
    function showMallFast() {
      if (mallFast || MALL.built) return showMall();
      mallFast = true;
      setExterior(false);                                  // primero el exterior (solo lo que ya existía), después se arma el mall
      const n0 = scene.children.length, r = showMall();
      try { if (window.REFUGIO_NOBATCH) return r;   // (solo para pruebas A/B: sin fusionar)
        const info = StaticBatch.run(scene, scene.children.slice(n0), { toon2: true, atlasBig: true, mergeSmall: 3000, cellT: { x: 24, z: 28, y: 9.4 } } /* v206: Toon de doble cara a color por vértice + vidrios en zonas el doble de grandes */); API.batchInfo = info; if (info && window.REFUGIO_DEBUG) console.log('[StaticBatch]', info); } catch (e) { console.warn('[cap2] StaticBatch', e); }
      return r;
    }
    const API = { colliders, colNear: ColGrid.near, colTouch, items, surfaces, floors, groundAt, bound, doors, movers, mapInfo: { ns: 0, gaps: [], fgap: [], trees: [], buildings: [], frontAve: { x0: 0, x1: 0 } },
      toggleDoor: mallToggleDoor, setMood, watch: null, npcs: [], farObjs: [], cloudG: null, zoneInfo: { total: 0, hidden: 0 }, layout: LAY, fog: moodFog, dome, bridge: { show: showBridge }, mall: { show: showMallFast }, exterior: { show: () => setExterior(true), hide: () => setExterior(false) } };   // v144: bridge.show() arma el puente del final «salir»
    API.update = function update(dt) {
      const t = performance.now() * 0.001, w = API.watch;
      if (w) dome.position.set(w.x, 0, w.z);
      // v167 · como en los juegos: a lo lejos se esconde primero el DETALLE (carteles, muebles) y, más lejos, todo lo que la niebla ya tapó por completo
      if (mallFast && w && (API._cd = (API._cd || 0) - dt) <= 0) {
        API._cd = 0.2; const fr = moodFog.far, dd = API.detailDist || 150;
        scene.children.forEach((o) => { const u = o.userData; if (!u || u.batch === undefined || !o.visible && !u.cullHid) return; const g = o.geometry, bs = g.boundingSphere; if (!bs || u.batch === 'big') return;
          const d = Math.hypot(bs.center.x + o.position.x - w.x, bs.center.y + o.position.y - w.y, bs.center.z + o.position.z - w.z) - bs.radius;
          const hide = d > fr || (u.detail && d > dd); if (hide !== !!u.cullHid) { u.cullHid = hide; o.visible = !hide; } });
      }
      animated.forEach((f) => f(dt, t));
      lampLights.forEach((q) => { const n = Math.sin(t * 41 + q.ph) * Math.sin(t * 13.3 + q.ph * 1.7); q.l.intensity = q.base * (q.flick ? (n > 0.85 ? 0.15 : 0.82 + 0.18 * Math.sin(t * 9 + q.ph)) : 1); });
      fires.forEach((f) => {                  // los fuegos lejanos no se dibujan ni se animan
        const dd = w ? Math.hypot(f.x - w.x, f.z - w.z) : 0, nr = dd < 130;
        if (nr !== f.nr) { f.nr = nr; f.fx.inner.visible = nr; }
        if (nr) f.fx.update(t + f.fx.phase);
      });
    };
    // v171 · APAGÓN: API.blackout(true/false) apaga el mall de a poco (luces virtuales, ambiente y niebla casi negra → solo se ve lo que ilumina la linterna y las luces de emergencia).
    //   Las luces con userData.keepLit (linterna, emergencia, reflectores) no se apagan.
    let darkK = 0, darkT = 0, fogBase = null; const dimmed = [], FOGDARK = new THREE.Color(0x040203);
    API.darkK = () => darkK;
    API.blackout = (on, fast) => {
      darkT = on ? 1 : 0; if (fast) darkK = darkT;
      if (on && !dimmed.length) {
        scene.traverse((o) => { if (o.isLight && o.userData.vlight && !o.userData.keepLit) dimmed.push({ l: o, i: o.intensity, anim: lampLights.some((q) => q.l === o) }); });
        fogBase = fogBase || { n: moodFog.near, f: moodFog.far, c: moodFog.color.clone() };
      }
    };
    const baseUpdate = API.update;
    API.update = function update(dt) {
      baseUpdate(dt);
      if (!dimmed.length && darkK === 0 && darkT === 0) return;
      if (darkK !== darkT) { const st = dt / 2.5; darkK = Math.abs(darkT - darkK) <= st ? darkT : darkK + Math.sign(darkT - darkK) * st; }
      const k = 1 - 0.94 * darkK;
      dimmed.forEach((d) => { d.l.intensity = d.anim ? d.l.intensity * k : d.i * k; });
      if (fogBase) { moodFog.near = fogBase.n + (2 - fogBase.n) * darkK; moodFog.far = fogBase.f + (30 - fogBase.f) * darkK; moodFog.color.copy(fogBase.c).lerp(FOGDARK, darkK); }
      amb.intensity = (0.62 - 0.34 * currentMood) * Lighting.ambK * interiorK * (1 - 0.8 * darkK);
      if (darkK === 0 && darkT === 0) { dimmed.forEach((d) => { if (!d.anim) d.l.intensity = d.i; }); dimmed.length = 0; if (fogBase) { moodFog.near = fogBase.n; moodFog.far = fogBase.f; moodFog.color.copy(fogBase.c); } setMood(currentMood); }
    };
    return API;
  }
  return { build };
})();
