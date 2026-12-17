// ═══ CAP 2 · MUNDO · rendimiento · 00/01 ═══ contiene: StaticBatch (v166: fusiona lo ESTÁTICO del mall en pocos dibujos, por material/color y por zona) ══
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
