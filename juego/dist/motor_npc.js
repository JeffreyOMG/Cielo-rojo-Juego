// npc.js — personajes NPC al estilo de la referencia: cabeza grande, cuerpo redondeado de
// brazos largos, ojos grandes con contorno grueso, pelo/accesorios variados y cara expresiva.
// NPC.onSay(nombre, texto, ms, color) lo define main.js para mostrar subtítulos.
const wrapAngle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// Geometrías compartidas por todos los NPC (se crean una sola vez)
const NPCGeo = (() => {
  let G = null;
  return () => G || (G = {
    torso: Toon.lathe([[0, 0], [0.19, 0], [0.235, 0.05], [0.235, 0.28], [0.26, 0.45], [0.235, 0.57], [0.14, 0.63], [0.07, 0.655], [0, 0.66]], 20),
    upperArm: Toon.capsule(0.078, 0.07, 0.3, 12),
    lowerArm: Toon.capsule(0.066, 0.058, 0.3, 12),
    sleeve: Toon.capsule(0.078, 0.066, 0.52, 12),
    leg: Toon.capsule(0.095, 0.085, 0.64, 12),
    hand: new THREE.SphereGeometry(0.078, 12, 8),
    thumb: new THREE.SphereGeometry(0.036, 8, 6),
    shoe: new THREE.SphereGeometry(0.1, 10, 8),
    skirt: new THREE.CylinderGeometry(0.25, 0.35, 0.5, 18),
    head: new THREE.SphereGeometry(0.33, 24, 18),
    ear: new THREE.SphereGeometry(0.06, 10, 8),
    eye: new THREE.SphereGeometry(0.085, 14, 12),
    pupil: new THREE.SphereGeometry(0.04, 10, 8),
    glint: new THREE.SphereGeometry(0.014, 6, 5),
    nose: new THREE.SphereGeometry(0.048, 10, 8),
    brow: new THREE.BoxGeometry(0.15, 0.036, 0.03),
    mouth: new THREE.TorusGeometry(0.065, 0.015, 6, 14, Math.PI),
    mouthO: new THREE.SphereGeometry(0.06, 10, 8),
    cheek: new THREE.CircleGeometry(0.05, 10),
    collar: new THREE.TorusGeometry(0.11, 0.032, 6, 14),
    sphere: new THREE.SphereGeometry(1, 12, 9),
  });
})();

const NPC_COLORS = ['#cfe6ff', '#e6d3ff', '#fff1a8', '#ffd0d0', '#c9f7d6', '#ffe0b3'];

class NPC {
  constructor(scene, o) {
    const G = NPCGeo();
    this.name = o.name;
    this.lines = o.lines || [];
    this.li = 0;
    this.defExpr = o.expr || 'neutral';
    this.expr = this.defExpr;
    this.turn = !!o.turn;
    this.path = o.path || null;
    this.wp = 0;
    this.wait = 0;
    this.speed = o.speed || 1.1;
    this.panic = false;
    this.phase = Math.random() * 6;
    this.walk = 0;
    this.speakT = 0;
    this.fear = 0;
    this.blinkT = 2 + Math.random() * 3;
    this.blink = 0;
    this.seed = Math.random() * 10;
    this.carry = o.carry || null;
    this.color = o.sub || NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)];

    const SK = o.skin || 0xf0b090;
    const SH = o.shirt || 0x4ea8de;
    const HC = o.hairColor || 0x3a2a1a;
    const browCol = new THREE.Color(HC).getHex() > 0xaaaaaa ? 0x777777 : new THREE.Color(HC).multiplyScalar(0.7).getHex();
    const g = (this.g = new THREE.Group());
    g.position.set(o.x, 0, o.z);
    g.rotation.y = o.yaw || 0;
    // v58: NPC más delgados y más altos (la sombra, con slim:false, conserva su propio diseño)
    const SLIM = o.slim === false ? 1 : 0.8, TALL = o.slim === false ? 1 : 1.12;
    this.tallK = TALL;                                // quien reescale a mano (story.js) debe usar scale.y = s * tallK
    { const sc0 = (o.scale || 1) * 0.94;   // v133: antes 1.08 (los NPC eran ~13 % más altos y parecían gigantes: ojos a 1,78 m contra 1,65 del jugador; ahora ~1,54 m)
    g.scale.set(sc0, sc0 * TALL, sc0); }
    const mk = (geo, color, t = 0.025) => Toon.make(geo, color, t);
    const put = (parent, m, x, y, z) => { m.position.set(x, y, z); parent.add(m); return m; };
    const build = (o.build || 1) * SLIM;              // ancho del cuerpo

    // ---- piernas y zapatos ----
    this.legs = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.115 * SLIM * 1.1, 0.64, 0);
      p.add(mk(G.leg, o.skirt ? SK : (o.pants || 0x2b3a67), 0.02));
      const shoe = mk(G.shoe, o.shoes || 0x2a2a2a, 0.02);
      shoe.scale.set(1, 0.6, 1.55);
      put(p, shoe, 0, -0.62, 0.05);
      Toon.mergeRigid(p);                         // v36: pierna + zapato + contornos = 3 mallas (antes 4)
      p.scale.set(SLIM * 1.05, 1, SLIM * 1.05);   // piernas más finas
      g.add(p);
      return p;
    });

    // ---- torso (y falda si corresponde) ----
    const torso = mk(G.torso, SH, 0.025);
    torso.position.y = 0.6;
    torso.scale.set(build, 1, build * 0.92);
    g.add(torso);
    if (o.skirt) {
      const sk = mk(G.skirt, o.skirt, 0.025);
      sk.position.y = 0.62;
      g.add(sk);
    }
    if (o.collar !== false && !o.apron) {
      const c = mk(G.collar, o.collarColor || new THREE.Color(SH).multiplyScalar(0.8).getHex(), 0.01);
      c.rotation.x = Math.PI / 2;
      c.scale.set(1, 1.1, 1);
      put(g, c, 0, 1.25, 0.02);
    }
    if (o.tie) {
      put(g, mk(new THREE.BoxGeometry(0.07, 0.3, 0.025), o.tie, 0.01), 0, 1.07, 0.245 * build);
      put(g, mk(new THREE.BoxGeometry(0.1, 0.07, 0.03), o.tie, 0.01), 0, 1.22, 0.24 * build);
    }
    if (o.apron) {
      put(g, mk(new THREE.BoxGeometry(0.36, 0.52, 0.03), o.apron, 0.012), 0, 0.97, 0.245 * build);
      put(g, mk(new THREE.BoxGeometry(0.5, 0.04, 0.5), o.apron, 0.008), 0, 1.14, 0.0).scale.set(1, 1, 0.98);
    }
    if (o.badge) {
      const tex = (() => {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 64;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64);
        x.fillStyle = '#1f8f4e'; x.fillRect(0, 0, 128, 18);
        x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(0, 0, 128, 64);
        x.fillStyle = '#111'; x.font = '26px "Lilita One", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(o.badge, 64, 42);
        return new THREE.CanvasTexture(c);
      })();
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.065), new THREE.MeshBasicMaterial({ map: tex }));
      b.position.set(-0.1, 1.08, 0.252 * build);
      b.rotation.y = -0.2;
      g.add(b);
    }

    Toon.mergeRigid(g, new Set(this.legs));       // v36: torso, falda, cuello, corbata, delantal y chapita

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

    // ---- objetos que lleva ----
    if (this.carry === 'basket' || this.carry === 'bag') {
      const holder = new THREE.Group();
      holder.position.set(0, -0.6, 0.04);
      if (this.carry === 'basket') {
        const b = Toon.box(0.36, 0.17, 0.24, 0xe05a5a, 0.015); b.position.y = -0.07;
        holder.add(b);
        const h = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 5, 12, Math.PI), Toon.mat(0x333333));
        h.position.y = 0.02; h.rotation.y = Math.PI / 2;
        holder.add(h);
        ['yerba', 'leche'].forEach((t, i) => { const p = Products.create(t); p.position.set(-0.08 + i * 0.14, -0.14, 0); holder.add(p); });
      } else {
        const b = Toon.box(0.22, 0.34, 0.14, 0xc9a06a, 0.015); b.position.y = -0.14;
        holder.add(b);
        const p = Products.create('cereal'); p.position.set(0.0, -0.01, 0); p.scale.setScalar(0.7); holder.add(p);
      }
      this.arms[1].add(holder); this._holder = holder;   // v87: se guarda para poder ocultarlo cuando el cliente trae su bolsa de compras
    }
    if (this.carry === 'box') {
      const b = Toon.box(0.44, 0.32, 0.34, 0xc9a06a, 0.015);
      b.position.set(0, 1.0, 0.58);
      g.add(b);
      put(g, Toon.box(0.46, 0.04, 0.08, 0x8a6a3a, 0.008), 0, 1.0, 0.58);
    }
    if (this.carry === 'cart') {
      const c = Products.cart(1);
      c.position.set(0, 0, 1.0);
      g.add(c);
    }

    if (o.gear === 'baton') {                         // v146: bastón negro cruzado sobre el pecho, de la cadera izquierda al hombro derecho
      const bt = new THREE.Group(); bt.position.set(0, 0.98, 0.27 * build); bt.rotation.z = -0.82; bt.rotation.y = 0.08;
      bt.add(Toon.box(0.075, 1.0, 0.075, 0x1d1e24, 0.014));
      const grip = Toon.box(0.085, 0.26, 0.085, 0x0e0e12, 0.012); grip.position.y = -0.36; bt.add(grip);
      g.add(bt); this._baton = bt;
    }
    this.setExpression(this.defExpr);
    scene.add(g);
  }

  // neutral | happy | worried | angry | scared
  setExpression(e) {
    this.expr = e;
    const T = {
      neutral: { rz: 0, sy: 0.15, b: 0, by: 0, open: false },
      happy: { rz: Math.PI, sy: 1, b: 0, by: 0.015, open: false },
      worried: { rz: 0, sy: 0.8, b: 0.35, by: 0.03, open: false },
      angry: { rz: 0, sy: 0.7, b: -0.45, by: -0.02, open: false },
      scared: { rz: 0, sy: 1, b: 0.5, by: 0.05, open: true },
    }[e] || { rz: 0, sy: 0.15, b: 0, by: 0, open: false };
    this.mouth.rotation.z = T.rz;
    this.mouth.scale.set(1, T.sy, 1);
    this.mouth.position.y = T.rz ? -0.12 : (T.sy < 0.3 ? -0.15 : -0.18);
    this.mouth.visible = !T.open;
    this.mouthO.visible = T.open;
    this.mouthO.scale.y = 1.1;
    this.brows[0].rotation.z = T.b;
    this.brows[1].rotation.z = -T.b;
    this.brows.forEach((b) => { b.position.y = 0.16 + T.by; });
  }

  say(text, ms = 3800) {
    this.speakT = Math.min(2.8, ms / 1000);
    if (NPC.onSay) NPC.onSay(this.name, text, ms, this.color);
  }

  talk() {
    if (!this.lines.length) return;
    this.say(this.lines[this.li++ % this.lines.length]);
    this.wait = Math.max(this.wait, 4.5);
  }

  // v98: raisePhone(true, retraso, lectura): lo sacan del bolsillo, lo leen `lectura` segundos (por defecto 3,5–6,5 s; Infinity = no lo guardan solos) y lo GUARDAN.
  //      raisePhone(false) lo guarda ya. También lo guardan solos si entran en pánico o salen corriendo (ver _phoneAnim).
  raisePhone(v = true, delay, hold) {
    this.checkingPhone = v; this.phoneWant = v ? 1 : 0; this.phoneDelay = v ? (delay !== undefined ? delay : 0.15 + Math.random() * 1.1) : 0;   // cada uno reacciona en un momento distinto
    this.phoneHold = v ? (hold !== undefined ? hold : 3.5 + Math.random() * 3) : 0; this._phoneHeld = 0;
    if (v && !this.phoneProp) {
      const p = new THREE.Group();
      const body = Toon.box(0.1, 0.19, 0.022, 0x20252b, 0.008);
      const screenMat = new THREE.MeshBasicMaterial({ color: 0x9fdcff, fog: false });
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.16, 0.004), screenMat); screen.position.set(0, 0, 0.0125);
      p.add(body, screen);
      const bars = [];                                             // renglones que suben por la pantalla (como leer / deslizar)
      for (let i = 0; i < 3; i++) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.002), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); br.position.z = 0.016; p.add(br); bars.push(br); }
      // v89: la pantalla mira hacia la cara del NPC (antes miraba al techo)
      // v92: en v89 este comentario se «comió» las dos instrucciones siguientes (p.visible / p.userData) y _phoneAnim lanzaba un error en cada fotograma al sacar el celular
      p.position.set(0, -0.5, 0.05); p.rotation.x = -1.45; p.visible = false; p.userData = { screenMat, bars };
      this.arms[1].add(p); this.phoneProp = p;
    }
  }

  // v101: holdBox(true) → el NPC lleva una caja con los brazos al frente; holdBox(false) → la suelta
  holdBox(v = true) {
    this.carry = v ? 'box' : null;
    if (v && !this._boxProp) {
      const grp = new THREE.Group(); grp.position.set(0, 1.0, 0.58);
      grp.add(Toon.box(0.44, 0.32, 0.34, 0xc9a06a, 0.015));
      const st = Toon.box(0.46, 0.04, 0.08, 0x8a6a3a, 0.008); grp.add(st);
      this.g.add(grp); this._boxProp = grp;
    }
    if (this._boxProp) this._boxProp.visible = !!v;
  }

  goTo(x, z, speed, cb) { this.script = { x, z, cb }; this.speed = speed; }

  setPanic(v = true) { this.panic = v; if (v) { this.setExpression('scared'); this.wait = 0; } }

  turnTo(target, dt, k) {
    const g = this.g;
    g.rotation.y += wrapAngle(target - g.rotation.y) * Math.min(1, dt * k);
  }

  update(dt, t, pl) {
    if (this.frozen) return;
    const g = this.g;
    const px = g.position.x, pz = g.position.z;
    const pdx = pl.x - px, pdz = pl.z - pz;
    const pd = Math.hypot(pdx, pdz);
    let moving = false;

    if (this.script) {
      const s = this.script, dx = s.x - px, dz = s.z - pz, d = Math.hypot(dx, dz);
      if (d < 0.16) { this.script = null; if (s.cb) s.cb(); }
      else { const st = Math.min(d, this.speed * dt); g.position.x += dx / d * st; g.position.z += dz / d * st; moving = true; this.turnTo(Math.atan2(dx, dz), dt, 10); }
    } else if (this.panic && this.g.position.z <= -10.2) {
      const dz = -16 - pz;                       // los que lograron salir siguen corriendo por la calle
      if (Math.abs(dz) > 0.3) { g.position.z += Math.sign(dz) * this.speed * 2.6 * dt; moving = true; this.turnTo(Math.atan2(0, dz), dt, 8); }
    } else if (this.panic && this.g.position.z > -10.2) {
      const dx = (this.g.position.x < 0 ? -1 : 1) * 0.25 - px;
      const dz = -12.2 - pz;
      const d = Math.hypot(dx, dz) || 1;
      g.position.x += dx / d * this.speed * 2.6 * dt;
      g.position.z += dz / d * this.speed * 2.6 * dt;
      moving = true; this.turnTo(Math.atan2(dx, dz), dt, 8);
    } else if (this.path) {
      if (this.wait > 0) this.wait -= dt;
      else {
        const [tx, tz] = this.path[this.wp];
        const dx = tx - px, dz = tz - pz, d = Math.hypot(dx, dz);
        if (d < 0.12) { this.wp = (this.wp + 1) % this.path.length; this.wait = 1 + Math.random() * 2.5; }
        else if (pd > 1.3 || pdx * dx + pdz * dz < 0) {
          g.position.x += (dx / d) * this.speed * dt;
          g.position.z += (dz / d) * this.speed * dt;
          moving = true;
          this.turnTo(Math.atan2(dx, dz), dt, 6);
        }
      }
    }
    // v49: los NPC marcados (solidWalk) no atraviesan paredes ni cajas; y si llevan >1.4 s sin avanzar, saltan al siguiente punto
    if (moving && this.solidWalk && NPC.colliders) {
      const cols = NPC.colliders, r = 0.3; let x = g.position.x, z = g.position.z;
      for (let k = 0; k < cols.length; k++) { const c = cols[k];
        if (x < c.minX - r || x > c.maxX + r || z < c.minZ - r || z > c.maxZ + r) continue;
        const cx = x < c.minX ? c.minX : x > c.maxX ? c.maxX : x, cz = z < c.minZ ? c.minZ : z > c.maxZ ? c.maxZ : z;
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-4) { x += dx / d * (r - d); z += dz / d * (r - d); }
        else { const l = x - c.minX, rr = c.maxX - x, t2 = z - c.minZ, b = c.maxZ - z, m = Math.min(l, rr, t2, b);
          if (m === l) x = c.minX - r; else if (m === rr) x = c.maxX + r; else if (m === t2) z = c.minZ - r; else z = c.maxZ + r; }
      }
      g.position.x = x; g.position.z = z;
    }
    if (this.script) {
      const mv = Math.hypot(g.position.x - px, g.position.z - pz); this._stk = (mv < this.speed * dt * 0.25) ? (this._stk || 0) + dt : 0;
      if (this._stk > 1.4) { this._stk = 0; const s = this.script; this.script = null; if (Math.hypot(s.x - px, s.z - pz) < 2.2) { g.position.x = s.x; g.position.z = s.z; } if (s.cb) s.cb(); }
    }
    // si el jugador queda pegado (acorralado contra algo), el NPC cede un poco en vez de meterse en él
    if (!this.script && pd < 0.72 && pd > 0.0001) { const k = (0.72 - pd) * Math.min(1, dt * 8) / pd; g.position.x -= pdx * k; g.position.z -= pdz * k; }
    if (!moving && pd < 4 && (this.turn || this.wait > 0)) this.turnTo(Math.atan2(pdx, pdz), dt, 3);

    // miedo (cielo rojo): suben los brazos y tiemblan
    this.fear += ((this.expr === 'scared' ? 1 : 0) - this.fear) * Math.min(1, dt * 4);

    // caminar: piernas y brazos
    this.walk += ((moving ? 1 : 0) - this.walk) * Math.min(1, dt * 8);
    if (moving) this.phase += dt * this.speed * 5.5;
    const sw = Math.sin(this.phase) * (0.6 + Math.min(0.5, Math.max(0, (this.speed - 2.2) * 0.14))) * this.walk;   // v77: al correr (speed>2.2) braceo y zancada más amplios
    this.legs[0].rotation.x = sw;
    this.legs[1].rotation.x = -sw;
    const L = this.arms[0], R = this.arms[1];
    const idle = Math.sin(t * 1.6 + this.seed) * 0.03;
    if (this.carry === 'box' || this.carry === 'cart') {
      const a = this.carry === 'box' ? -1.25 : -1.04, z = this.carry === 'box' ? -0.2 : 0.04;
      L.rotation.x = R.rotation.x = a;
      L.rotation.z = -z; R.rotation.z = z;
    } else {
      L.rotation.x = -sw * 0.8 + idle;
      R.rotation.x = this.carry ? -0.1 + idle : sw * 0.8 - idle;
      L.rotation.z = -(0.12 + 0.6 * this.fear);
      R.rotation.z = 0.12 + 0.6 * this.fear;
      if (this.fear > 0.05) { L.rotation.x -= this.fear * 0.7; R.rotation.x -= this.fear * 0.7 * (this.carry ? 0 : 1); }
      // gesticula con la mano derecha al hablar
      if (this.speakT > 0 && !this.carry && this.fear < 0.5) {
        R.rotation.x = -0.9 + Math.sin(t * 7) * 0.25;
        R.rotation.z = 0.35;
      }
    }

    if (this.handsUp !== undefined) {                  // v146: manos arriba (se rinde / se entrega); handsUp = true los sube, false los baja suave
      const tgt = this.handsUp ? 1 : 0; this._hu = (this._hu || 0) + (tgt - (this._hu || 0)) * Math.min(1, dt * 4);
      if (this._hu > 0.002) { const k = this._hu;
        L.rotation.x += (-2.85 - L.rotation.x) * k; R.rotation.x += (-2.85 - R.rotation.x) * k;
        L.rotation.z += (-0.3 - L.rotation.z) * k; R.rotation.z += (0.3 - R.rotation.z) * k; }
    }
    if (this.armPose != null) { R.rotation.x = this.armPose; R.rotation.z = 0.12; }   // v54: brazo derecho fijo (linterna / apuntando)
    if (this.scanning) {                              // v47: cajero escaneando (brazos al frente, vaivén)
      L.rotation.x = -0.85 + Math.sin(t * 5.5) * 0.18; R.rotation.x = -0.85 + Math.sin(t * 5.5 + Math.PI) * 0.18;
      L.rotation.z = -0.22; R.rotation.z = 0.22;
    }
    // v70: el celular lo anima NPC.prototype._phoneAnim (transición suave, cabeza gacha, pantalla viva)

    // cuerpo y cabeza: respira, mira al jugador, asiente al hablar
    const head = this.head;
    head.position.y = this.headY + Math.abs(Math.sin(this.phase)) * 0.03 * this.walk + Math.sin(t * 1.8 + this.seed) * 0.008;
    const rel = wrapAngle(Math.atan2(pdx, pdz) - g.rotation.y);
    const look = pd < 7 && Math.abs(rel) < 1.7 ? Math.max(-0.45, Math.min(0.45, rel)) : 0;   // v89: la cabeza gira como mucho ~26° (antes hasta 57°: la cara quedaba de costado y deformada); si Fede está atrás no se tuerce
    head.rotation.y += (look - head.rotation.y) * Math.min(1, dt * 5);
    head.rotation.x = this.speakT > 0 ? Math.sin(t * 9) * 0.05 : 0;
    head.rotation.z = Math.sin(t * 31 + this.seed) * 0.03 * this.fear;
    const gx = Math.max(-0.6, Math.min(0.6, rel)) * 0.04;
    this.pupils.forEach((p) => { p.position.x += (gx - p.position.x) * Math.min(1, dt * 8); });

    // parpadeo
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 2.5 + Math.random() * 3; this.blink = 0.12; }
    if (this.blink > 0) this.blink -= dt;
    this.eyes.forEach((e) => { e.scale.y = this.blink > 0 ? 0.15 : 1.25; });

    // boca al hablar
    if (this.speakT > 0) {
      this.speakT -= dt;
      this.mouth.visible = false;
      this.mouthO.visible = true;
      this.mouthO.scale.y = 0.3 + 0.8 * Math.abs(Math.sin(t * 14));
      if (this.speakT <= 0) this.setExpression(this.expr);
    }
  }
}

// Crea a todos los personajes del supermercado
// v98 · CELULAR DE LOS NPC, en etapas (k va de 0 a 1 al sacarlo y de 1 a 0 al guardarlo):
//   0 → 0,38  la mano derecha baja al bolsillo (brazo un poco hacia atrás, el celular todavía no se ve)
//   0,38 → 1  saca el celular y lo sube hasta el pecho (el brazo se «dobla»: se acorta, y la mano izquierda viene a sostenerlo), baja la cabeza y lee
//   al guardarlo se hace el camino inverso: baja la mano, lo mete en el bolsillo (el celular desaparece) y el brazo vuelve a su pose normal.
// El brazo es una sola pieza rígida, así que el codo se simula acortando el brazo (scale.y) mientras sube.
NPC.prototype._phoneAnim = function (dt, t) {
  let want = this.phoneWant;
  const sm = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  if (want && this.phoneDelay > 0) { this.phoneDelay -= dt; if (this.phoneDelay < 0.4) this.arms[1].rotation.x += Math.sin(t * 55) * 0.05; if (this.phoneDelay > 0) return; }   // vibra el bolsillo antes de sacarlo
  // lo guardan solos: pasado el tiempo de lectura, o si entran en pánico / salen corriendo
  const running = this.panic || (this.walk > 0.4 && this.speed > 2.2);
  let quick = false;
  if (want && (running || (this.phoneK || 0) >= 0.999 && (this._phoneHeld += dt) > (this.phoneHold === undefined ? 5 : this.phoneHold))) {
    quick = running; want = 0; this.phoneWant = 0; this.checkingPhone = false;
  }
  const k0 = this.phoneK || 0;
  const dur = want ? 1.7 : (quick ? 0.7 : 1.3);                 // sacarlo tarda más que guardarlo; si corren, lo guardan rápido
  const k = Math.max(0, Math.min(1, k0 + (want ? dt / dur : -dt / dur))); this.phoneK = k;
  const p = this.phoneProp, R = this.arms[1], L = this.arms[0];
  if (k < 0.002 && !want) {
    if (this._phoneOn) { this._phoneOn = false; this._phoneRead = false; R.scale.y = 1; L.scale.y = 1; if (p) p.visible = false; }
    return;
  }
  this._phoneOn = true;
  const a = sm(k / 0.38), b = sm((k - 0.38) / 0.62), c = sm((k - 0.5) / 0.5);   // a: mano al bolsillo · b: sube con el celular · c: la otra mano ayuda
  // brazo derecho: bolsillo (x +0,3 hacia atrás) → pecho (x −1,2 hacia adelante, z −0,32 hacia el centro)
  const rx = 0.3 + (-1.2 - 0.3) * b + Math.sin(t * 2.3 + this.seed) * 0.03 * b, rz = 0.04 + (-0.32 - 0.04) * b;
  R.rotation.x += (rx - R.rotation.x) * a; R.rotation.z += (rz - R.rotation.z) * a;
  R.scale.y = 1 - 0.3 * b;                                          // codo doblado
  // brazo izquierdo: viene a sostener el celular
  L.rotation.x += (-1.0 - L.rotation.x) * c * 0.85; L.rotation.z += (0.3 - L.rotation.z) * c * 0.85;
  L.scale.y = 1 - 0.26 * c;
  this.head.rotation.x = 0.42 * b + 0.06 * a * (1 - b);             // mira al bolsillo y después a la pantalla
  if (p) {
    const out = k > 0.4;                                              // sale del bolsillo a partir de acá
    p.visible = out;
    const s = (0.55 + 0.45 * Math.min(1, (k - 0.4) / 0.25)) * 1.05;
    p.scale.set(s, s / Math.max(0.5, R.scale.y), s);                  // el celular no se achata con el brazo
    p.position.set(0, -0.58, 0.05 + 0.02 * (1 - b));
    p.rotation.x = -0.5 + (-1.45 + 0.5) * b;                          // de costado en la mano → pantalla mirando a la cara
    const u = p.userData; if (!u || !u.screenMat) return;
    u.screenMat.color.setHex(Math.sin(t * 9 + this.seed) > 0.97 ? 0xd8f2ff : 0x9fdcff);
    u.bars.forEach((br, i) => { br.position.y = ((t * 0.35 + i / 3) % 1) * 0.12 - 0.06; br.position.x = -0.01; br.scale.x = 0.7 + 0.3 * Math.sin(t * 2 + i * 2); });
  }
  if (b > 0.9 && !this._phoneRead) { this._phoneRead = true; this.setExpression('worried'); }
};
(function () { const u = NPC.prototype.update; NPC.prototype.update = function (dt, t, pl) { u.call(this, dt, t, pl); if (this.phoneWant !== undefined) this._phoneAnim(dt, t); }; })();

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
