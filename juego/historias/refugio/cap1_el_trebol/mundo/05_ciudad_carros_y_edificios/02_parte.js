// ═══ CAP 1 · MUNDO · ciudad_carros_y_edificios · 02/03 ═══ contiene: facTex, k, base, t, SHOP_NAMES, SHOP_BG, AWN, mergeStatic ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function facTex(si, bays, floors) {
      const k = si + '_' + bays + '_' + floors; if (facCache[k]) return facCache[k];
      const base = facBaseTex(si); base.wrapS = base.wrapT = THREE.RepeatWrapping;   // v71: la textura base se repite sola; al fusionar se escalan los UV en vez de usar una textura clonada por edificio
      const t = base.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(bays, Math.max(1, floors / 2));
      t.userData = t.userData || {};   // v73: three r128 no crea userData en las texturas (daba 'Cannot set properties of undefined (setting fac)')
      t.userData.fac = { base, rx: bays, ry: Math.max(1, floors / 2) };
      return (facCache[k] = t);
    }
    const SHOP_NAMES = ['PANADERÍA', 'KIOSCO', 'FERRETERÍA', 'CAFÉ', 'LIBRERÍA', 'ZAPATERÍA', 'FRUTERÍA', 'BAZAR'];
    const SHOP_BG = ['#2d7d52', '#b54b3d', '#2f5f9a', '#7a4a2a', '#8a3f7a', '#c28a1e'];
    const AWN = [0xb54b3d, 0x26764b, 0x2f5f9a, 0xc28a1e, 0x8a3f7a];
    // o: {x,z,ry,w,h,d,style,shop,name,far}  (el frente apunta a +z local; el cuerpo se extiende hacia -z local)
    // Junta en una sola malla por material todo lo estático de un edificio (de ~60 llamadas de dibujo a ~8).
    // Es lo que más ayuda al rendimiento: el cuello de botella de este juego es la cantidad de objetos, no la GPU.
    function mergeStatic(g) {
      g.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map(), v = new THREE.Vector3(), nv = new THREE.Vector3(), nm = new THREE.Matrix3(), m = new THREE.Matrix4();
      const facOf = (mat) => (mat && mat.map && mat.map.userData && mat.map.userData.fac) || null;   // v71: fachadas del mismo estilo comparten material (UV escalados al fusionar)
      const bucket = (mat) => { const vc = Toon.vcOK(mat), fc = facOf(mat), k = fc ? Toon.mat(mat.color.getHex(), fc.base) : vc ? Toon.vcMat : mat; let b = buckets.get(k); if (!b) buckets.set(k, (b = { p: [], n: [], u: [], c: [], vc })); return b; };   // v37: toon liso -> un solo material con color por vértice
      const meshes = []; const vis = (o) => { for (let q = o; q && q !== g; q = q.parent) if (!q.visible) return false; return true; };
      g.traverse((o) => { if (o.isMesh && vis(o)) meshes.push(o); });
      meshes.forEach((o) => {
        const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index;
        m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
        const parts = Array.isArray(o.material)
          ? geo.groups.map((q) => ({ mat: o.material[q.materialIndex], a: q.start, n: q.count }))
          : [{ mat: o.material, a: 0, n: idx ? idx.count : pos.count }];
        parts.forEach((q) => {
          const b = bucket(q.mat), qc = b.vc ? q.mat.color : null;
          for (let i = q.a; i < q.a + q.n; i++) {
            const vi = idx ? idx.getX(i) : i;
            v.fromBufferAttribute(pos, vi).applyMatrix4(m); b.p.push(v.x, v.y, v.z);
            if (b.vc) { if (q.mat === Toon.vcMat && geo.attributes.color) b.c.push(geo.attributes.color.getX(vi), geo.attributes.color.getY(vi), geo.attributes.color.getZ(vi)); else b.c.push(qc.r, qc.g, qc.b); }   // v40: si ya venía fusionada, conserva sus colores
            if (nor) { nv.fromBufferAttribute(nor, vi).applyMatrix3(nm).normalize(); b.n.push(nv.x, nv.y, nv.z); } else b.n.push(0, 1, 0);
            if (uv) { const fc = facOf(q.mat); b.u.push(uv.getX(vi) * (fc ? fc.rx : 1), uv.getY(vi) * (fc ? fc.ry : 1)); } else b.u.push(0, 0);
          }
        });
      });
      g.children.slice().forEach((k) => g.remove(k));
      buckets.forEach((b, mat) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
        if (b.vc) geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
        g.add(new THREE.Mesh(geo, mat));
      });
    }
    // v32: lotes por zona (60 m). Lo estático (edificios, autos estacionados, árboles) se fusiona por zona y material:
    // se mantiene el descarte de lo que no se ve (por zona) y las llamadas de dibujo bajan muchísimo.
    const batches = {};
    // v38: lotes de 30 m (antes 60): se descarta más lo que no se ve
    const addB = (obj, x, z) => { const k = Math.floor(x / 30) + '_' + Math.floor(z / 30); (batches[k] || (batches[k] = Object.assign(new THREE.Group(), { userData: { zz0: Math.floor(z / 30) * 30, zx0: Math.floor(x / 30) * 30 } }))).add(obj); return obj; };
    function flushBatches() { Object.keys(batches).forEach((k) => { mergeStatic(batches[k]); scene.add(batches[k]); delete batches[k]; }); }
    const skyTex = canvasTex(64, 64, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7f95ad'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(6 + i * 20, 8 + j * 20, 12, 12); });
    skyTex.wrapS = skyTex.wrapT = THREE.RepeatWrapping;
    const SKY_MATS = [0xaab8ca, 0xb8c4d4, 0xc2cad6].map((c) => Toon.mat(c, skyTex));
