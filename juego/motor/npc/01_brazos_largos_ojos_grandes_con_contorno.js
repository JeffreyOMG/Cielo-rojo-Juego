// ═══ MOTOR · npc · 01/04 ═══ contiene: wrapAngle, NPCGeo, G, NPC_COLORS, NPC, constructor, SK, SH ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

