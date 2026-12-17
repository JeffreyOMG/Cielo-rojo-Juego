// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 9) ═══ contiene: ANEXO (v172 · constantes del complejo «Plaza de las Américas»: rotonda, alas, entrada), nxBase (objeto T de ayudas: caja, muro, arco de muro, letrero, luz, NPC, colisión), nxArcoMuro, nxPalma ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
