// toon.js — materiales de caricatura y contornos negros gruesos.
// Se usa en TODO el juego: Toon.make(geometria, color, grosor) o Toon.box(w,h,d,color,grosor)
const Toon = (() => {
  // Gradiente de 3 tonos => sombras "planas" tipo dibujo animado
  const grad = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.LuminanceFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;

  const ink = new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide });
  const mats = {};
  const geos = {};

  // Materiales cacheados (por color, o por color + textura)
  function mat(color, map) {
    const k = map ? color + '_' + map.uuid : color;
    return mats[k] || (mats[k] = new THREE.MeshToonMaterial(map ? { color, map, gradientMap: grad } : { color, gradientMap: grad }));
  }

  // Contorno: copia de la malla, un poco más grande, dibujada por dentro (BackSide).
  function outline(mesh, t = 0.03) {
    if (!t) return mesh;
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    const size = geo.boundingBox.getSize(new THREE.Vector3());
    const c = geo.boundingBox.getCenter(new THREE.Vector3());
    const sx = 1 + (2 * t) / Math.max(size.x, 0.001);
    const sy = 1 + (2 * t) / Math.max(size.y, 0.001);
    const sz = 1 + (2 * t) / Math.max(size.z, 0.001);
    const o = new THREE.Mesh(geo, ink);
    o.scale.set(sx, sy, sz);
    o.position.set(c.x * (1 - sx), c.y * (1 - sy), c.z * (1 - sz));
    mesh.add(o);
    return mesh;
  }

  function make(geo, color, t) {
    return outline(new THREE.Mesh(geo, mat(color)), t === undefined ? 0.03 : t);
  }

  // Malla con varios materiales (p. ej. una caja con la etiqueta solo en una cara)
  function makeMulti(geo, materials, t) {
    return outline(new THREE.Mesh(geo, materials), t === undefined ? 0.03 : t);
  }

  function box(w, h, d, color, t) {
    const k = w + ',' + h + ',' + d;
    const geo = geos[k] || (geos[k] = new THREE.BoxGeometry(w, h, d));
    return outline(new THREE.Mesh(geo, mat(color)), t === undefined ? 0.03 : t);
  }

  // Sólido de revolución a partir de [[radio, y], ...] (de abajo hacia arriba)
  function lathe(pts, seg = 16) {
    return new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  }

  // Cápsula que "cuelga" desde y=0 hasta y=-len (para brazos y piernas)
  function capsule(r0, r1, len, seg = 14) {
    const p = [], n = 5;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([r1 * Math.sin(a), -len + r1 - r1 * Math.cos(a)]); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([r0 * Math.cos(a), -r0 + r0 * Math.sin(a)]); }
    return lathe(p, seg);
  }

  // v37: UN solo material toon con colores por vértice. Al fusionar, todo lo que es "toon de un solo color"
  // (sin textura ni transparencia) cae en la misma malla en vez de una por color. Se ve idéntico.
  const vcMat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad });
  const vcOK = (m) => !!m && m.isMeshToonMaterial === true && !m.map && !m.transparent && m.side === THREE.FrontSide && !m.polygonOffset &&
    m.fog !== false && m.opacity === 1 && !m.alphaTest && m.gradientMap === grad && m.emissive.getHex() === 0 && !(m.userData && m.userData.noVC);

  // v36: fusiona en UNA malla por material todo lo rígido de un grupo (hijos incluidos, con sus contornos).
  // `skip` = Set de objetos (con todo lo que cuelga de ellos) que NO se tocan: partes que se animan.
  // Las geometrías se copian con la transformación ya aplicada, relativa a `root`.
  function mergeRigid(root, skip) {
    const meshes = [];
    const walk = (o) => {
      if (skip && skip.has(o)) return;
      if (o.isMesh && o.visible && !Array.isArray(o.material) && !o.material.transparent && o.geometry.attributes.position) meshes.push(o);
      o.children.forEach(walk);
    };
    root.children.forEach(walk);
    if (meshes.length < 2) return;
    const buckets = new Map(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    meshes.forEach((o) => {
      m.identity();
      for (let q = o; q && q !== root; q = q.parent) { q.updateMatrix(); m.premultiply(q.matrix); }
      nm.getNormalMatrix(m);
      const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index;
      const useVC = vcOK(o.material), key = useVC ? vcMat : o.material, col = useVC ? o.material.color : null;
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { p: [], n: [], u: [], i: [], c: [], vc: useVC, base: 0 }));
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z);
        if (useVC) { const ca = geo.attributes.color; if (o.material === vcMat && ca) b.c.push(ca.getX(i), ca.getY(i), ca.getZ(i)); else b.c.push(col.r, col.g, col.b); }
        if (nor) { v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); } else b.n.push(0, 1, 0);
        if (uv) b.u.push(uv.getX(i), uv.getY(i)); else b.u.push(0, 0);
      }
      if (idx) for (let i = 0; i < idx.count; i++) b.i.push(idx.getX(i) + b.base);
      else for (let i = 0; i < pos.count; i++) b.i.push(i + b.base);
      b.base += pos.count;
    });
    meshes.forEach((o) => { if (o.parent) o.parent.remove(o); });
    buckets.forEach((b, mat) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      if (b.vc) geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      geo.setIndex(b.base > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
      root.add(new THREE.Mesh(geo, mat));
    });
  }

  const setRamp = (r) => { grad.image.data.set(r); grad.needsUpdate = true; };   // v97: contraste de sombras (sombra, medio, luz)
  const setOutlines = (v) => { ink.visible = !!v; };   // contornos negros: apagarlos rinde más
  return { mat, outline, make, makeMulti, box, lathe, capsule, grad, ink, setOutlines, setRamp, mergeRigid, vcMat, vcOK };
})();
