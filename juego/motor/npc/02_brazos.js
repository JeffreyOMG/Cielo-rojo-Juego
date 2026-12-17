// ═══ MOTOR · npc · 02/04 ═══ contiene: p, low, h, th, head, hs, skull, cap ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---- brazos: hombro, manga y mano redonda con pulgar ----
    this.arms = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.3 * build, 1.15, 0);
      p.rotation.z = s * 0.12;
      if (o.shortSleeves) {
        p.add(mk(G.upperArm, SH, 0.02));
        const low = mk(G.lowerArm, SK, 0.018);
        low.position.y = -0.24;
        p.add(low);
      } else {
        p.add(mk(G.sleeve, SH, 0.02));
      }
      const h = mk(G.hand, SK, 0.016);
      h.position.y = -0.57;
      h.scale.set(1, 1.1, 0.8);
      p.add(h);
      const th = mk(G.thumb, SK, 0.01);
      th.position.set(-s * 0.06, -0.52, 0.02);
      p.add(th);
      Toon.mergeRigid(p);                         // v36: manga + mano + pulgar + contornos
      p.scale.set(SLIM * 1.05, 1, SLIM * 1.05);   // brazos más finos
      g.add(p);
      return p;
    });

    // ---- cabeza grande ----
    const head = (this.head = new THREE.Group());
    const hs = (o.head || 1) * 0.8;                   // cabeza más chica y proporcionada (los chicos mantienen la suya algo más grande)
    this.headY = 1.47 + ((o.head || 1) - 1) * 0.2;
    head.position.y = this.headY;
    head.scale.set(hs, hs / TALL, hs);                // compensa el estiramiento del cuerpo: la cabeza no se alarga
    g.add(head);
    const skull = mk(G.head, SK, 0.032);
    skull.scale.set(1.04, 1, 1);
    head.add(skull);
    [-1, 1].forEach((s) => put(head, mk(G.ear, SK, 0.015), s * 0.34, -0.02, 0).scale.set(0.6, 1, 0.8));

    // ---- pelo y sombreros ----
    const cap = (col, ang = 1.05, ps = 0, pl = Math.PI * 2, r = 0.35, ts = 0) => {
      const c = mk(new THREE.SphereGeometry(r, 20, 12, ps, pl, ts, ang), col, 0.025);
      c.position.set(0, 0.01, -0.02);
      head.add(c);
      return c;
    };
    const ball = (r, x, y, z, col, sx = 1, sy = 1, sz = 1) => {
      const b = mk(G.sphere, col, 0.02 / r);
      b.scale.set(r * sx, r * sy, r * sz);
      b.position.set(x, y, z);
      head.add(b);
      return b;
    };
    const fringe = (col) => {                         // flequillo de costado
      ball(0.16, 0.1, 0.28, 0.2, col, 1.5, 0.55, 0.8).rotation.z = -0.35;
    };
    const sideburns = (col) => [-1, 1].forEach((s) => put(head, mk(new THREE.BoxGeometry(0.05, 0.12, 0.07), col, 0.01), s * 0.31, 0.04, 0.1));
    const H = o.hair;
    if (H === 'short') { cap(HC, 1.1); fringe(HC); sideburns(HC); }
    if (H === 'flat') { cap(HC, 1.02); sideburns(HC); ball(0.22, 0, 0.3, 0.05, HC, 1.3, 0.35, 1.0); }
    if (H === 'bald') cap(HC, 0.55, Math.PI * 0.9, Math.PI * 1.2, 0.35, 1.15);   // solo pelo a los costados
    if (H === 'bun') { cap(HC); ball(0.14, 0, 0.4, -0.1, HC); ball(0.3, 0, 0.04, -0.14, HC, 1, 1, 0.8); sideburns(HC); }
    if (H === 'long') {
      cap(HC, 1.12); fringe(HC);
      ball(0.3, 0, -0.12, -0.16, HC, 1.05, 1.5, 0.7);
      [-1, 1].forEach((s) => ball(0.1, s * 0.3, -0.05, 0.02, HC, 0.8, 2.0, 1));
    }
    if (H === 'ponytail') {
      cap(HC, 1.1); fringe(HC);
      ball(0.1, 0, 0.2, -0.34, HC);
      const t = ball(0.09, 0, -0.05, -0.42, HC, 1, 2.3, 1); t.rotation.x = 0.35;
    }
    if (H === 'curly') {
      cap(HC, 0.9);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ball(0.11, Math.sin(a) * 0.3, 0.2, Math.cos(a) * 0.27 - 0.06, HC);
      }
      ball(0.13, 0, 0.36, -0.02, HC); ball(0.12, 0.14, 0.33, -0.06, HC); ball(0.12, -0.14, 0.33, -0.06, HC);
      ball(0.12, 0.2, 0.28, 0.12, HC); ball(0.12, -0.2, 0.28, 0.12, HC);
    }
    if (H === 'cap' || H === 'guard') {
      const col = o.capColor || 0x2f6fd6;
      cap(col, 1.0);
      put(head, mk(new THREE.BoxGeometry(0.38, 0.035, 0.22), col, 0.015), 0, 0.17, 0.36);
      if (H === 'guard') {
        put(head, mk(new THREE.BoxGeometry(0.1, 0.07, 0.03), 0xf2c230, 0.008), 0, 0.28, 0.33);
      }
      sideburns(HC);
    }
    if (H === 'chef') {
      put(head, mk(new THREE.CylinderGeometry(0.22, 0.24, 0.16, 16), 0xffffff, 0.02), 0, 0.31, 0);
      ball(0.2, 0, 0.5, 0, 0xffffff, 1.2, 0.85, 1.2);
      ball(0.13, 0.15, 0.4, 0.05, 0xffffff); ball(0.13, -0.15, 0.4, 0.05, 0xffffff);
      ball(0.3, 0, -0.02, -0.14, HC, 1, 0.9, 0.7);
    }
    if (H === 'beanie') {
      cap(o.capColor || 0xd94a4a, 1.15, 0, Math.PI * 2, 0.36);
      ball(0.08, 0, 0.4, -0.02, 0xffffff);
    }
    if (H === 'helmet') {                              // v146: casco militar (cúpula verde oscuro + aro y visera corta), como el soldado de la referencia
      const hc = o.capColor || 0x3b4836;
      cap(hc, 1.12, 0, Math.PI * 2, 0.385);
      put(head, mk(new THREE.CylinderGeometry(0.372, 0.372, 0.04, 22), hc, 0.02), 0, 0.17, -0.005);
      put(head, mk(new THREE.BoxGeometry(0.34, 0.03, 0.1), hc, 0.015), 0, 0.17, 0.35);
      [-1, 1].forEach((s) => put(head, mk(new THREE.BoxGeometry(0.03, 0.2, 0.06), hc, 0.01), s * 0.345, 0.04, 0.02));   // cubre-orejas
    }

    // ---- cara: ojos grandes con contorno, cejas, nariz, boca ----
    this.eyes = [];
    this.pupils = [];
    [-1, 1].forEach((s) => {
      const w = mk(G.eye, 0xffffff, 0.017);
      w.scale.set(1.12, 1.25, 0.5);                 // ojos un poco más grandes para que la cara se lea
      w.position.set(s * 0.108, 0.04, 0.295);
      const p = new THREE.Mesh(G.pupil, Toon.mat(0x111111));
      p.position.set(0, 0, 0.065);
      const gl = new THREE.Mesh(G.glint, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      gl.position.set(0.014, 0.016, 0.034);
      p.add(gl);
      w.add(p);
      head.add(w);
      this.eyes.push(w);
      this.pupils.push(p);
    });
    this.brows = [-1, 1].map((s) => {
      const b = new THREE.Mesh(G.brow, Toon.mat(browCol));
      b.position.set(s * 0.112, 0.16, 0.3);
      head.add(b);
      return b;
    });
    const noseCol = new THREE.Color(SK).multiplyScalar(0.86).getHex();
    put(head, mk(G.nose, noseCol, 0.013), 0, -0.05, 0.325).scale.set(1, 1, o.bigNose ? 1.5 : 1.1);
    if (o.blush) [-1, 1].forEach((s) => {
      const c = new THREE.Mesh(G.cheek, new THREE.MeshBasicMaterial({ color: 0xff9a9a, transparent: true, opacity: 0.55 }));
      c.position.set(s * 0.2, -0.06, 0.27);
      c.rotation.y = s * 0.55;
      head.add(c);
    });
    this.mouth = new THREE.Mesh(G.mouth, Toon.mat(0x3a1a1a));
    this.mouth.position.z = 0.29;
    head.add(this.mouth);
    this.mouthO = new THREE.Mesh(G.mouthO, Toon.mat(0x3a1010));
    this.mouthO.scale.set(1, 1.1, 0.4);
    this.mouthO.position.set(0, -0.15, 0.29);
    head.add(this.mouthO);
    if (o.mustache) [-1, 1].forEach((s) => {
      const m = mk(G.sphere, o.mustacheColor || 0x1a1a1a, 0.02 / 0.05);
      m.scale.set(0.075, 0.032, 0.04);
      m.position.set(s * 0.058, -0.105, 0.318);
      m.rotation.z = s * -0.25;
      head.add(m);
    });
    if (o.beard) {
      const b = mk(new THREE.SphereGeometry(0.345, 18, 10, 0, Math.PI * 2, 2.35, 0.8), o.beardColor || HC, 0.015);
      b.position.set(0, 0, 0.01);
      head.add(b);
    }
    if (o.glasses) {
      [-1, 1].forEach((s) => put(head, new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 6, 18), Toon.mat(0x222222)), s * 0.108, 0.04, 0.34));
      put(head, new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.015), Toon.mat(0x222222)), 0, 0.05, 0.345);
      [-1, 1].forEach((s) => put(head, new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.3), Toon.mat(0x222222)), s * 0.205, 0.05, 0.19));
    }

    Toon.mergeRigid(head, new Set([...this.eyes, ...this.brows, this.mouth, this.mouthO]));   // v36: lo rígido de la cabeza

