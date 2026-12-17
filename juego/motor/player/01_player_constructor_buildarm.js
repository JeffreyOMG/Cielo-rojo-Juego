// ═══ MOTOR · player · 01/04 ═══ contiene: Player, constructor, d, buildArm, SKIN, G, sleeveGeo, cuffGeo ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// player.js — Fede: movimiento, cámara en primera persona y brazos con dedos animados.
class Player {
  constructor(camera, armsScene, world, dom) {
    this.cam = camera;
    this.world = world;
    this.pos = new THREE.Vector3(0, 0, 2.2); // detrás de la caja 3
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.keys = {};
    this.phase = 0;
    this.t = 0;
    this.act = 0;
    this.queued = false;
    this.held = null;
    this.target = null;
    this.npcTarget = null;
    this.armsScene = armsScene;
    this.doorTarget = null;
    this.usingPad = false;       // true cuando el último control usado fue el mando
    this.padPrev = {};
    this.isActive = () => document.pointerLockElement === dom;   // main.js lo reemplaza (mouse o mando)

    // Los brazos viven en su propia escena para que nunca atraviesen paredes
    this.armsAmb = new THREE.AmbientLight(0xffffff, 0.5);   // v63: antes 0,85 (con la luz direccional sumaba 1,55 y la piel salía crema pálido)
    const d = new THREE.DirectionalLight(0xffffff, 0.55);
    d.position.set(1, 2, 1);
    armsScene.add(this.armsAmb, d);
    this.R = this.buildArm(1);
    this.L = this.buildArm(-1);

    this.bind(dom);
  }

  // ---------- brazo + mano con 4 dedos y pulgar ----------
  buildArm(s) {
    const SKIN = 0xe0a074;
    const G = new THREE.Group();
    G.userData = { s, g: 0, fingers: [], thumb: null };

    const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.3, 14);   // v62: más fino hacia la muñeca
    sleeveGeo.rotateX(Math.PI / 2);
    sleeveGeo.translate(0, 0, -0.37);
    G.add(Toon.make(sleeveGeo, 0x1f8f4e, 0.012));

    // v158: pliegues de la manga (dos arrugas suaves) para que no sea un tubo liso
    [-0.27, -0.43].forEach((zz, i) => { const fold = Toon.make(new THREE.TorusGeometry(0.05 - i * 0.003, 0.006, 6, 18), 0x187a43, 0.004); fold.position.z = zz; fold.scale.set(1, 0.92, 1); G.add(fold); });
    const cuffGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.05, 14);
    cuffGeo.rotateX(Math.PI / 2);
    cuffGeo.translate(0, 0, -0.52);
    G.add(Toon.make(cuffGeo, 0x166b3a, 0.012));

    // v62: muñeca fina que une la manga con la mano (antes la palma ancha salía directo del puño y parecía doblada)
    const wristGeo = new THREE.CylinderGeometry(0.029, 0.034, 0.09, 12);
    wristGeo.rotateX(Math.PI / 2);
    wristGeo.translate(0, 0, -0.575);
    const wrist = Toon.make(wristGeo, SKIN, 0.006);
    wrist.scale.y = 0.85;
    G.add(wrist);

    // v158: reloj de pulsera en la muñeca izquierda (correa + esfera con vidrio)
    if (s < 0) {
      const bandGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.026, 14); bandGeo.rotateX(Math.PI / 2); bandGeo.translate(0, 0, -0.572);
      G.add(Toon.make(bandGeo, 0x23262b, 0.004));
      const face = Toon.box(0.038, 0.01, 0.038, 0xc9ced6, 0.003); face.position.set(0, 0.037, -0.572); G.add(face);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 0.028), new THREE.MeshBasicMaterial({ color: 0x1b2a3a })); glass.rotation.x = -Math.PI / 2; glass.position.set(0, 0.0425, -0.572); G.add(glass);
    }

    // Palma redondeada
    const palm = Toon.make(new THREE.SphereGeometry(0.058, 16, 12), SKIN, 0.007);
    palm.scale.set(0.97, 0.56, 1.18);                  // v62: palma menos ancha (antes parecía una paleta)
    palm.position.set(0, 0, -0.605);
    G.add(palm);
    // v158: dorso de la mano (un poco más ancho y plano, da forma de mano y no de bola) y almohadilla del pulgar
    const dorsum = Toon.make(new THREE.SphereGeometry(0.055, 14, 10), SKIN, 0.006);
    dorsum.scale.set(1.02, 0.5, 1.12); dorsum.position.set(0, 0.011, -0.622); G.add(dorsum);
    const thenar = Toon.make(new THREE.SphereGeometry(0.03, 12, 9), SKIN, 0.005);
    thenar.scale.set(1.0, 0.8, 1.25); thenar.position.set(-s * 0.042, -0.012, -0.588); G.add(thenar);

    // Segmento de dedo: "frijol" alargado en Z que empieza en el origen
    const seg = (r, L, t) => {
      const g = new THREE.SphereGeometry(r, 10, 8);
      g.scale(1, 1, L / (2 * r));
      g.translate(0, 0, -L / 2);
      return Toon.make(g, SKIN, t);
    };
    // Dedo con dos falanges articuladas (P = nudillo, D = punta)
    const finger = (x, L1, L2, r, yaw, rest, grip) => {
      const P = new THREE.Group();
      P.position.set(x, 0.004, -0.652);
      P.rotation.y = yaw;
      P.add(seg(r, L1, 0.0045));
      const knuckle = Toon.make(new THREE.SphereGeometry(r * 1.08, 10, 8), SKIN, 0.004); knuckle.position.set(0, 0.002, 0.004); P.add(knuckle);   // v158: nudillo
      const D = new THREE.Group();
      D.position.z = -L1 * 0.9;
      D.add(seg(r * 0.9, L2, 0.004));
      const joint = Toon.make(new THREE.SphereGeometry(r * 0.95, 9, 7), SKIN, 0.003); D.add(joint);                                             // v158: articulación del medio
      const nail = Toon.make(new THREE.SphereGeometry(r * 0.62, 9, 7), 0xf2d6c4, 0.0015); nail.scale.set(1, 0.32, 1.25); nail.position.set(0, r * 0.62, -L2 * 0.82); D.add(nail);   // v158: uña
      P.add(D);
      G.add(P);
      G.userData.fingers.push({ P, D, rest, grip, yaw0: yaw });
    };
    // índice (el más cercano al pulgar), medio, anular, meñique
    const spec = [
      [0.058, 0.042, 0.0145, [0.22, 0.34], [1.0, 1.05]],
      [0.064, 0.046, 0.0150, [0.28, 0.40], [1.05, 1.10]],
      [0.058, 0.042, 0.0140, [0.34, 0.46], [1.1, 1.15]],
      [0.046, 0.034, 0.0128, [0.42, 0.54], [1.15, 1.2]],
    ];
    spec.forEach(([L1, L2, r, rest, grip], i) => {
      finger(s * (-0.039 + i * 0.026), L1, L2, r, s * (1.5 - i) * 0.05, rest, grip);
    });

    // Pulgar: sale del lado interior de la palma
    const TP = new THREE.Group();
    TP.position.set(-s * 0.054, -0.008, -0.575);
    TP.rotation.set(-0.15, s * 0.5, 0);
    TP.add(seg(0.0185, 0.046, 0.005));
    const TD = new THREE.Group();
    TD.position.z = -0.04;
    TD.add(seg(0.016, 0.038, 0.0045));
    const tnail = Toon.make(new THREE.SphereGeometry(0.0105, 9, 7), 0xf2d6c4, 0.0015); tnail.scale.set(1, 0.32, 1.3); tnail.position.set(0, 0.0105, -0.031); TD.add(tnail);   // v158: uña del pulgar
    TP.add(TD);
    G.add(TP);
    G.userData.thumb = { P: TP, D: TD };

    G.userData.base = new THREE.Vector3(s * 0.26, -0.5, -0.05);
    G.position.copy(G.userData.base);
    G.rotation.set(0.5, s * 0.14, 0);
    G.scale.setScalar(0.8);                       // v56: brazo y mano más chicos
    this.armsScene.add(G);
    return G;
  }

  // g: 0 = mano relajada, 1 = puño cerrado
  poseHand(G, g, t, gun) {
    const s = G.userData.s, k = gun || 0;     // k = 0..1: agarre de pistola (índice estirado sobre el guardamonte, los otros 3 cerrados alrededor de la empuñadura, pulgar a lo largo del marco)
    G.userData.fingers.forEach((f, i) => {
      const w = Math.sin(t * 1.3 + i * 0.8 + (s > 0 ? 0 : 2)) * 0.035 * (1 - k);
      let a0 = f.rest[0] + (f.grip[0] - f.rest[0]) * g + w, a1 = f.rest[1] + (f.grip[1] - f.rest[1]) * g + w;
      const g0 = i === 0 ? 0.12 : 1.3 + i * 0.04, g1 = i === 0 ? 0.08 : 1.15 + i * 0.05;
      a0 += (g0 - a0) * k; a1 += (g1 - a1) * k;
      f.P.rotation.x = -a0; f.D.rotation.x = -a1;
      f.P.rotation.y = f.yaw0 * (1 - k * (i === 0 ? 0.2 : 1));
    });
    const th = G.userData.thumb;
    th.P.rotation.y = s * ((0.5 + 0.3 * g) * (1 - k) + 0.12 * k);
    th.D.rotation.y = s * ((0.25 + 0.5 * g) * (1 - k) + 0.05 * k);
    th.P.rotation.x = -0.15 * (1 - k) + 0.1 * k;
  }

