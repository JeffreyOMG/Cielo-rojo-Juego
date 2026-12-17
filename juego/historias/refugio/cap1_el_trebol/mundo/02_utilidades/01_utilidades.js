// ═══ CAP 1 · MUNDO · utilidades · 01/01 ═══ contiene: box, m, solid, batch, stat, p, flushProducts, d ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- utilidades ----------
    const box = (w, h, d, color, x, y, z, o = {}) => {
      const m = Toon.box(w, h, d, color, o.t);
      m.position.set(x, y, z);
      if (o.ry) m.rotation.y = o.ry;
      (o.parent || scene).add(m);
      if (o.solid) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      return m;
    };
    const solid = (x0, x1, z0, z1) => colliders.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
    // Productos fijos: se agrupan por tipo en una sola malla instanciada (muchísimo más rápido)
    const batch = {};
    function stat(type) {
      const p = { position: new THREE.Vector3(), rotation: { y: 0 } };
      (batch[type] || (batch[type] = [])).push(p);
      return p;
    }
    function flushProducts() {
      const d = new THREE.Object3D();
      Object.keys(batch).forEach((type) => {
        const list = batch[type], parts = Products.parts(type);
        const im = new THREE.InstancedMesh(parts.geo, parts.mat, list.length);
        list.forEach((p, i) => {
          d.position.copy(p.position); d.rotation.set(0, p.rotation.y, 0); d.updateMatrix();
          im.setMatrixAt(i, d.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
        im.frustumCulled = false;
        scene.add(im);
      });
    }
    const canvasTex = (w, h, fn) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      fn(c.getContext('2d'), w, h);
      return new THREE.CanvasTexture(c);
    };
    const FONT = '"Lilita One", Impact, "Arial Black", sans-serif';
    // Los carteles/calcomanías se dibujan "un poquito adelante" para que nunca parpadeen contra la superficie
    const _decalCache = {};   // v71: las calcomanías iguales (mismo color/opacidad/textura) comparten material -> se fusionan en una sola malla
    const decal = (m) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
      const k = [m.type, m.color ? m.color.getHex() : '', m.opacity, m.transparent, m.side, m.map ? m.map.uuid : '', m.depthWrite].join('|');
      if (_decalCache[k]) { if (m.dispose) m.dispose(); return _decalCache[k]; } return (_decalCache[k] = m); };

    // Cartel con texto (se achica solo si no cabe)
    // v71: los carteles se dibujan en páginas compartidas (atlas de 2048 px) en vez de una textura por cartel:
    // comparten material y se fusionan en una sola malla por zona.
    const LATLAS = { S: 2048, pages: [] };
    function labelSlot(cw, ch) {
      const S = LATLAS.S, pad = 6;
      if (cw + pad > S || ch + pad > S) return null;
      for (const pg of LATLAS.pages) {
        let x = pg.x, y = pg.y, rh = pg.rh;
        if (x + cw > S) { x = 0; y += rh + pad; rh = 0; }
        if (y + ch <= S) { pg.x = x + cw + pad; pg.y = y; pg.rh = Math.max(rh, ch); return { pg, x, y }; }
      }
      const c = document.createElement('canvas'); c.width = c.height = S;
      const tex = new THREE.CanvasTexture(c);
      const pg = { g: c.getContext('2d'), tex, mat: decal(new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })), x: cw + pad, y: 0, rh: ch };
      LATLAS.pages.push(pg);
      return { pg, x: 0, y: 0 };
    }
    function label(text, w, h, bg, fg, fs, x, y, z, ry = 0) {
      const draw = (g, cw, ch) => {
        g.font = fs + 'px ' + FONT;
        const ls = text.split('\n');
        const widest = Math.max(...ls.map((l) => g.measureText(l).width));
        if (widest > cw - 50) fs *= (cw - 50) / widest;
        g.fillStyle = bg; g.strokeStyle = '#111'; g.lineWidth = 16; g.lineJoin = 'round';
        g.beginPath(); g.roundRect ? g.roundRect(8, 8, cw - 16, ch - 16, 28) : g.rect(8, 8, cw - 16, ch - 16);
        g.fill(); g.stroke();
        g.font = fs + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = fs * 0.2; g.strokeStyle = '#111';
        ls.forEach((l, i) => {
          const yy = ch / 2 + (i - (ls.length - 1) / 2) * fs * 1.1;
          g.strokeText(l, cw / 2, yy); g.fillStyle = fg; g.fillText(l, cw / 2, yy);
        });
      };
      const cw = Math.round(w * 256), ch = Math.round(h * 256), geo = new THREE.PlaneGeometry(w, h), slot = labelSlot(cw, ch);
      let mat;
      if (slot) {
        const g = slot.pg.g; g.save(); g.translate(slot.x, slot.y); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); draw(g, cw, ch); g.restore();
        slot.pg.tex.needsUpdate = true;
        const uv = geo.attributes.uv, S = LATLAS.S;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (slot.x + uv.getX(i) * cw) / S, 1 - (slot.y + (1 - uv.getY(i)) * ch) / S);
        mat = slot.pg.mat;
      } else mat = decal(new THREE.MeshBasicMaterial({ map: canvasTex(cw, ch, draw), transparent: true, side: THREE.DoubleSide }));
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.y = ry;
      scene.add(m);
      return m;
    }
    // Cartel colgante del techo (se lee de los dos lados)
    function hang(textFront, textBack, w, x, y, z, ry = 0, bg = '#f28c28', fg = '#fff') {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = ry;
      scene.add(g);
      [-1, 1].forEach((s) => {
        const r = Toon.make(new THREE.CylinderGeometry(0.02, 0.02, 5.55 - y, 6), 0x222222, 0.01);
        r.position.set(s * (w / 2 - 0.2), (5.55 - y) / 2, 0);
        g.add(r);
      });
      const tex = (t, ry2) => {
        const l = label(t, w, 0.5, bg, fg, 60, 0, 0, ry2 ? -0.03 : 0.03, ry2);
        scene.remove(l); g.add(l);
      };
      tex(textFront, 0);
      tex(textBack || textFront, Math.PI);
    }
    // Ceja de precios (etiquetitas amarillas) para los bordes de estante
    function tagTex(len) {
      const t = canvasTex(256, 32, (g) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 32);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = i % 2 ? '#ffe45c' : '#fff6a8';
          g.fillRect(i * 64 + 4, 3, 56, 26);
          g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(i * 64 + 4, 3, 56, 26);
          g.fillStyle = '#d42a2a'; g.font = '19px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('$' + (900 + Math.floor(rnd() * 90) * 50), i * 64 + 32, 17);
        }
      });
      t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 1.0, 1);
      return t;
    }

