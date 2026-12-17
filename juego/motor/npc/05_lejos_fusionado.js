// ═══ MOTOR · NPC · 05 ═══ contiene: setFar (v166: un NPC quieto y lejano se dibuja como 1-3 mallas fusionadas con su pose actual) ══
// Solo actúa si la trama marca n.farBake = true (cap 2: la gente del mall). Al acercarse, moverse o hablar vuelve a su cuerpo normal (nada se pierde).
NPC.prototype.setFar = function (on) {
  if (!!this._far === !!on) return;
  const g = this.g;
  if (!on) {
    (this._farMeshes || []).forEach((m) => { g.remove(m); m.geometry.dispose(); });
    (this._farHid || []).forEach((r) => { r.o.visible = r.v; });
    this._farMeshes = null; this._farHid = null; this._far = false; return;
  }
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map(), tmp = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const walk = (o) => {
    if (!o.visible) return;
    if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.geometry.attributes.position) {
      const mat = o.material, vc = (typeof Toon !== 'undefined' && Toon.vcOK && Toon.vcOK(mat)) ? Toon.vcMat : null, key = vc || mat;
      let b = buckets.get(key); if (!b) buckets.set(key, (b = { mat: key, vc: !!vc, p: [], n: [], u: [], c: [], i: [], base: 0 }));
      tmp.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(tmp); const flip = tmp.determinant() < 0;
      const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, ca = geo.attributes.color, idx = geo.index;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(tmp); b.p.push(v.x, v.y, v.z);
        if (nor) { v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); if (flip) v.negate(); b.n.push(v.x, v.y, v.z); } else b.n.push(0, 1, 0);
        if (uv) b.u.push(uv.getX(i), uv.getY(i)); else b.u.push(0, 0);
        if (vc) { if (ca) b.c.push(ca.getX(i), ca.getY(i), ca.getZ(i)); else b.c.push(mat.color.r, mat.color.g, mat.color.b); }
      }
      const nI = idx ? idx.count : pos.count;
      for (let i = 0; i < nI; i += 3) { const a = idx ? idx.getX(i) : i, c1 = idx ? idx.getX(i + 1) : i + 1, c2 = idx ? idx.getX(i + 2) : i + 2; if (flip) b.i.push(a + b.base, c2 + b.base, c1 + b.base); else b.i.push(a + b.base, c1 + b.base, c2 + b.base); }
      b.base += pos.count;
    }
    o.children.forEach(walk);
  };
  g.children.forEach(walk);
  const made = [];
  buckets.forEach((b) => {
    if (!b.p.length) return;
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    if (b.vc) bg.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    bg.setIndex(new THREE.Uint16BufferAttribute(b.i, 1)); bg.computeBoundingSphere();
    const m = new THREE.Mesh(bg, b.mat); made.push(m);
  });
  if (!made.length) return;
  this._farHid = g.children.map((o) => ({ o, v: o.visible }));
  this._farHid.forEach((r) => { r.o.visible = false; });
  made.forEach((m) => g.add(m)); this._farMeshes = made; this._far = true;
};
