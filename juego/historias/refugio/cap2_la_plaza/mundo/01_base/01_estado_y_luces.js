// ═══ CAP 2 · MUNDO · base · 01/07 ═══ contiene: LAYOUT2, World, build, colliders, rnd, canvasTex, box, luces y niebla ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// world.js del Capítulo 2 «La Plaza».
// Una avenida larga, de noche y con el cielo rojo, que termina en un CRUCE:
//   · al frente (oeste)  → la PLAZA CENTRAL con el refugio iluminado por reflectores
//   · a la derecha (norte) → la AUTOPISTA NORTE, a oscuras, con carros incendiados
//   · a la izquierda (sur) → calle cortada por un camión volcado
// Tiene la misma API que el mundo del capítulo 1 (colliders, items, surfaces, bound, doors, movers, setMood, update…), así el motor no nota la diferencia.
// Todo queda lejos del súper del capítulo 1 (z ≈ 300). La avenida corre a lo largo de X y el carro avanza hacia -X (oeste).
const LAYOUT2 = {
  z0: 300,            // eje de la avenida
  laneZ: 297,         // carril por el que va el carro (derecha, yendo al oeste)
  xStart: 70,         // principio de la avenida
  xCar0: 34,          // donde arranca el carro
  stopX: -289,        // donde frena frente al cruce
  xAveEnd: -303,      // fin de la avenida = borde este de la calle transversal
  xJ: -312,           // eje de la calle transversal (autopista al norte / calle cortada al sur)
  plazaX0: -321, plazaX1: -396,   // la plaza ocupa x de -321 a -396
  refugeX: -397,      // fachada del refugio (mira al este)
};
const World = (() => {
  function build(scene) {
    const LAY = LAYOUT2;
    const colliders = [], items = [], surfaces = [], movers = [], doors = [];
    const bound = { x: 700, z: 700, zMax: 900, xCity: 700, xFront: 700 };   // límites enormes: en este capítulo Fede va dentro del carro
    let seed = 23;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const range = (a, b) => a + (b - a) * rnd();
    const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
    const SKY = 0x3a0a12;                     // rojo muy oscuro (más tarde que en el capítulo 1)

    scene.background = new THREE.Color(SKY);
    const amb = new THREE.AmbientLight(0xffffff, 0.3);
    const sun = new THREE.DirectionalLight(0xff8a70, 0.26);
    sun.position.set(-30, 40, 20);
    scene.add(amb, sun);
    window.__BLOOM_MUL = 0.45; window.__BLOOM_THR = 0.07;   // v148: la plaza se veía quemada (blanco); menos resplandor
    let interiorK = 1;                        // v148: dentro del mall baja la luz ambiente y se apaga el «sol» (ver showMall)
    Lighting.attach(scene);                   // halos y rayos de luz (motor/lighting.js)
    const moodFog = new THREE.Fog(SKY, 22, 160); scene.fog = moodFog;   // UNA sola niebla (ver nota v91 del cap. 1: nunca crear una nueva)

    // ---------- ayudas de construcción ----------
    const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
    const mat = (color, map) => Toon.mat(color, map);
    const solid = (x0, x1, z0, z1) => { colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }); };
    // caja de caricatura (sin contorno por defecto: t = 0). o.solid agrega colisión.
    const box = (w, h, d, color, x, y, z, o = {}) => {
      const m = Toon.box(w, h, d, color, o.t === undefined ? 0 : o.t);
      m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; scene.add(m);
      if (o.solid) solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
      return m;
    };
    const cyl = (r0, r1, h, color, x, y, z, seg = 10, t = 0) => { const m = Toon.make(new THREE.CylinderGeometry(r0, r1, h, seg), color, t); m.position.set(x, y, z); scene.add(m); return m; };
    const flat = (geo, tex, color, x, y, z, o = {}) => {   // plano acostado (calzada, plaza…) con textura repetida
      if (tex) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; if (o.rep) tex.repeat.set(o.rep[0], o.rep[1]); }
      const m = new THREE.Mesh(geo, mat(color === undefined ? 0xffffff : color, tex)); m.position.set(x, y, z); scene.add(m); return m;
    };
    const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const animated = [];                      // cosas que se mueven o titilan en update()
    const fires = [];                         // fuegos {fx, x, z}
    const lampLights = [];                    // luces de farolas que titilan
