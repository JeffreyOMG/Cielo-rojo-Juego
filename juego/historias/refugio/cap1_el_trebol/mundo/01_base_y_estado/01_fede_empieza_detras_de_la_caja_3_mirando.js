// ═══ CAP 1 · MUNDO · base_y_estado · 01/01 ═══ contiene: NS, STREET_ZC, World, build, colliders, streetExteriorFires, bound, MAPINFO ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// world.js — Supermercado El Trébol (versión mejorada).
// Fede empieza detrás de la caja 3, mirando hacia la entrada de vidrio (eje -Z).
// world.setMood(0..1): 0 = día claro, 1 = cielo rojo y oscuridad.
// world.update(dt, t): anima los autos de la calle.
// NS: metros que se ensancha hacia el NORTE la calle frente al súper. Con NS = 10.8 la calzada mide 18 m,
// IGUAL que la avenida de más allá (que ahora es la misma calle, sin cambio de ancho).
// Todo lo que está al norte (vereda, estacionados, árboles, farolas, afiches, edificios, callejones, colisiones, peatones y mapa) se corre NS metros.
const NS = 10.8;
const STREET_ZC = -18.5 - NS / 2;   // eje de la calzada compartida (z = -23.9): calle de inicio + avenida
const World = (() => {
  function build(scene) {
    const colliders = [], items = [], surfaces = [], movers = [];
    const floors = [];   // v129: pisos altos y escaleras {minX,maxX,minZ,maxZ,y} (plano) o con ramp:{axis,a,b,ya,yb} (rampa); ver groundAt
    let streetExteriorFires = [];   // fuegos de la calle exterior (se animan en update)
    const bound = { x: 11.3, z: 38.0, zMax: 241.0, xCity: 146, xFront: 45 };
    const MAPINFO = { ns: NS, gaps: [], fgap: [], trees: [], buildings: [], frontAve: { x0: 46, x1: 158 } };   // datos para el minimapa
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    scene.background = new THREE.Color(0x9fdcff);
    const amb = new THREE.AmbientLight(0xffffff, 0.6);
    const sun = new THREE.DirectionalLight(0xffffff, 0.55);
    sun.position.set(6, 12, 8);
    scene.add(amb, sun);
    Lighting.attach(scene);   // v97: halos y rayos de luz configurables (motor/lighting.js)
    // v32/33: mientras batchOn=true, todo lo que se agrega a la escena va a los lotes (se fusiona por zona y material al final).
    // Solo se activa en zonas 100% estáticas (góndolas, secciones, bodega, calle): lo animado o agarrable queda fuera.
    let batchOn = false;
    const _sceneAdd = scene.add.bind(scene);
    scene.add = function () { for (let i = 0; i < arguments.length; i++) { const o = arguments[i]; if (batchOn && o && o.isObject3D && !o.isLight) addB(o, o.position.x, o.position.z); else _sceneAdd(o); } return scene; };

