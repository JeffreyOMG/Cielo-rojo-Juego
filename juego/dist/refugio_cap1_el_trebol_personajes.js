const Characters = (() => {
  function spawn(scene) {
    const list = [];
    const add = (o) => { const n = new NPC(scene, o); list.push(n); return n; };

    // Clienta de la caja 3 (la de la referencia)
    const rosa = add({
      name: 'Doña Rosa', x: 3.2, z: -6.2, yaw: Math.PI * 0.8, scale: 0.93, turn: true, expr: 'worried',
      skin: 0xf0b090, shirt: 0x8b4fc7, skirt: 0x6b6b78, hair: 'bun', hairColor: 0xf4f4f4, bigNose: true, sub: '#e6d3ff',
      lines: ['Querido, ¿esta yerba no estaba en oferta?', 'Mirá que yo vengo todos los días, ¿eh?', 'Ay, qué barbaridad cómo suben los precios.'],
    });
    // Clientes de la fila de la caja 3
    add({
      name: 'Don Ramón', x: -5.2, z: -4.2, yaw: Math.PI * 0.3, turn: true, skin: 0xd9a07a, shirt: 0x8a6a3a, pants: 0x3a3a48,
      hair: 'bald', hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0x9a9a9a, carry: 'basket', sub: '#ffe0b3',
      lines: ['¿Falta mucho, señora?', 'Se está haciendo tarde, che.'],
    });
    // Cajeros
    add({
      name: 'Lucho', x: -7.5, z: 1.9, yaw: Math.PI, expr: 'happy', skin: 0xd9a07a, shortSleeves: true, badge: 'LUCHO',
      shirt: 0x1f8f4e, pants: 0x2b3a67, hair: 'short', hairColor: 0x2a1c12, sub: '#c9f7d6',
      lines: ['Fede, ¿me cubrís diez minutos?', 'Hoy está tranquilo el día, ¿no?', 'Che, ¿viste el cielo? Qué raro…'],
    });
    add({
      name: 'Marta', x: 7.5, z: 1.9, yaw: Math.PI, skin: 0xc68a5c, shirt: 0x1f8f4e, shortSleeves: true, badge: 'MARTA',
      skirt: 0x2b3a67, hair: 'ponytail', hairColor: 0x4a2f20, blush: true, sub: '#c9f7d6',
      lines: ['Buen día, Fede.', 'Si necesitás bolsas, hay en el cajón.', 'Hoy me duele la espalda de tanto escanear.'],
    });
    // Clientes en fila (cajas 1 y 2)
    add({
      name: 'Julián', x: -7.5, z: -1.5, yaw: 0, turn: true, expr: 'neutral', skin: 0xf0b090,
      shirt: 0x2f6fd6, pants: 0x1f2a44, hair: 'flat', hairColor: 0x111111, sub: '#cfe6ff',
      lines: ['Estoy apurado, ¿falta mucho?', 'Solo llevo esto, lo prometo.'],
    });
    add({
      name: 'Tomás', x: -7.5, z: -2.9, yaw: 0, turn: true, skin: 0xe0a074, shirt: 0x444b57, pants: 0x1a1a1a,
      hair: 'beanie', capColor: 0xd94a4a, glasses: true, carry: 'bag', sub: '#ffd0d0',
      lines: ['Qué fila, ¿no?', 'Yo solo vine por una gaseosa.'],
    });
    add({
      name: 'Brenda', x: 7.5, z: -1.5, yaw: 0, turn: true, expr: 'happy', skin: 0xb9805a, blush: true,
      shirt: 0xd94a4a, pants: 0x3a3a48, hair: 'curly', hairColor: 0x4a2a14, sub: '#ffd0d0',
      lines: ['¿Aceptan tarjeta? Por las dudas.', 'Qué lindo día para hacer las compras.'],
    });
    add({
      name: 'Camila', x: 7.5, z: -2.9, yaw: 0, turn: true, expr: 'happy', skin: 0xf0b090, blush: true,
      shirt: 0xf2c230, skirt: 0x2f6fd6, hair: 'long', hairColor: 0xb5651d, carry: 'bag', sub: '#fff1a8',
      lines: ['Me olvidé la billetera… ¡ah, no, acá está!', '¿Tienen bolsas de tela?'],
    });
    // Don Héctor: recorre el pasillo de las góndolas
    add({
      name: 'Don Héctor', x: -5, z: 6.9, yaw: Math.PI / 2, scale: 0.97, speed: 0.8, skin: 0xe8b898,
      shirt: 0x8a8f98, pants: 0x4a4a55, hair: 'cap', capColor: 0x2f6fd6, hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0xbdbdbd,
      path: [[-8, 6.9], [8, 6.9]], sub: '#cfe6ff',
      lines: ['Estoy buscando yerba, ¿sabés dónde está?', 'Mi madre vive acá cerca, ¿sabés?', 'Los jóvenes de hoy, siempre apurados.'],
    });
    // Mamá con carrito en el mismo pasillo (en sentido contrario)
    add({
      name: 'Valeria', x: 8, z: 6.1, yaw: -Math.PI / 2, speed: 0.9, expr: 'happy', skin: 0xc68a5c, blush: true,
      shirt: 0x39c5bb, pants: 0x3a3a48, hair: 'ponytail', hairColor: 0x2a1c12, carry: 'cart',
      path: [[8, 6.1], [-8, 6.1]], sub: '#c9f7d6',
      lines: ['Permiso, que paso con el carrito.', '¿Viste el pan recién hecho?'],
    });
    // Reponedor con una caja
    add({
      name: 'Nico', x: -8, z: 3.2, yaw: Math.PI / 2, speed: 0.9, skin: 0xe0a074, shortSleeves: true,
      shirt: 0x1f8f4e, pants: 0x2b3a67, hair: 'cap', capColor: 0x1f8f4e, hairColor: 0x2a1c12, carry: 'box',
      path: [[-8, 3.2], [-3, 3.2]], sub: '#c9f7d6',
      lines: ['Permiso, che, que paso con las cajas.', 'Tengo que reponer las góndolas.', 'No te choques con las cajas, Fede.'],
    });
    // Cliente mirando el estante de bebidas
    add({
      name: 'Tito', x: 3.9, z: 9.25, yaw: 0, skin: 0xf0b090, shirt: 0xe8a33d, pants: 0x2b3a67,
      hair: 'short', hairColor: 0x6b3f1d, glasses: true, sub: '#fff1a8',
      lines: ['A ver si encuentro algo en oferta…', '¿Cuánto cuesta esto? No tiene precio…'],
    });
    // Doña Elba eligiendo frutas
    add({
      name: 'Doña Elba', x: 8.3, z: -5.4, yaw: Math.PI / 2, scale: 0.92, skin: 0xe8b898, shirt: 0xd94a8a,
      skirt: 0x4a4a55, hair: 'bun', hairColor: 0xdcdcdc, glasses: true, carry: 'basket', sub: '#ffd0d0',
      lines: ['¿Estas manzanas están frescas?', 'Antes todo era más barato, querido.'],
    });
    // Fiambrera detrás del mostrador (mira hacia los clientes, eje +X)
    add({
      name: 'Doña Carmen', x: -11.4, z: 6.2, yaw: Math.PI / 2, scale: 0.88, turn: true, expr: 'happy', skin: 0xd9a07a,
      shirt: 0xffffff, apron: 0xffffff, hair: 'chef', hairColor: 0x4a2f20, blush: true, sub: '#ffe0b3',
      lines: ['¿Le corto fiambre fresco?', 'Hoy hay jamón cocido de oferta.', 'Un cuarto de queso, ¿sí?'],
    });
    // Guardia de seguridad en la entrada
    add({
      name: 'Guardia Pérez', x: 3.2, z: -8.3, yaw: Math.PI, turn: true, scale: 1.03, skin: 0xd9a07a, build: 1.12, badge: 'SEGURIDAD',
      shirt: 0x1d2a4d, pants: 0x14192b, hair: 'guard', capColor: 0x1d2a4d, hairColor: 0x1a1a1a, mustache: true, tie: 0x111111,
      sub: '#cfe6ff',
      lines: ['Cualquier cosa me avisa, joven.', 'Todo tranquilo por acá.', 'Qué cielo más raro, ¿no?'],
    });
    // Encargado de la bodega (se ve al abrir la puerta de personal autorizado)
    const donBeto = add({
      name: 'Don Beto', x: -9.1, z: -7.8, yaw: Math.PI / 4, turn: true, expr: 'neutral', skin: 0xe0a074, badge: 'ENCARGADO',
      shirt: 0xf4f4f4, pants: 0x2b3a67, tie: 0x1f8f4e, hair: 'flat', hairColor: 0x666666, glasses: true, sub: '#c9f7d6',
      lines: ['Buen día, Fede. Hoy hay mucha gente, ojo con las cajas.', 'Tengo el control de cierre de emergencia en el bolsillo. No lo saco salvo que sea necesario.', 'Cualquier cosa me avisás, ¿sí?'],
    });
    const remote = new THREE.Group();
    const remoteBody = Toon.box(.12,.18,.08,0x25292d,.015); remoteBody.position.y=.96; remote.add(remoteBody);
    const remoteButton = Toon.make(new THREE.SphereGeometry(.055,10,8),0xd42a2a,.01); remoteButton.position.set(0,1.06,.045); remote.add(remoteButton);
    remote.position.set(.18,0,.22); donBeto.g.add(remote); donBeto.emergencyRemote=remote;
    // Hombre mirando la calle
    add({
      name: 'Marcos', x: -3, z: -8.4, yaw: Math.PI, expr: 'worried', skin: 0xe0a074,
      shirt: 0xf4f4f4, pants: 0x111111, hair: 'flat', hairColor: 0x1a1a1a, mustache: true, sub: '#cfe6ff',
      lines: ['Mirá esos nubarrones… qué raro.', 'No me gusta cómo se ve el cielo.'],
    });
    // Clienta que camina por la entrada
    add({
      name: 'Sofía', x: -6, z: -6, speed: 1.1, expr: 'happy', skin: 0xf0b090, blush: true,
      shirt: 0xf28c28, pants: 0x3a3a48, hair: 'bun', hairColor: 0x1a1a1a,
      path: [[-6, -6], [6, -6], [6, -3.5], [-6, -3.5]], sub: '#ffe0b3',
      lines: ['Permiso, querido.', 'Estoy buscando el aceite en oferta.'],
    });
    // Nene corriendo cerca de las frutas
    add({
      name: 'Tomi', x: 7.8, z: -8, scale: 0.62, head: 1.28, speed: 1.6, expr: 'happy', skin: 0xf0b090, blush: true,
      shirt: 0xd94a4a, pants: 0x2f6fd6, hair: 'short', hairColor: 0x6b3f1d, shoes: 0xffffff,
      path: [[7.8, -8], [7.8, -4.3]], sub: '#ffd0d0',
      lines: ['¡Mamá, quiero eso!', '¿Me comprás un chocolate?', '¡Mirá, un auto rojo!'],
    });
    // Gente que pasa por la vereda (se ve a través del vidrio)
    add({
      name: 'Transeúnte', x: -10, z: -12.9, speed: 1.0, skin: 0xe0a074, shirt: 0x2b3a67, pants: 0x444b57,
      hair: 'flat', hairColor: 0x222222, path: [[-10, -12.9], [10, -12.9]],
    });
    add({
      name: 'Transeúnte', x: 10, z: -12.4, speed: 0.8, skin: 0xb9805a, blush: true, shirt: 0xe05a5a,
      skirt: 0x3a3a48, hair: 'long', hairColor: 0x2a1c12, path: [[10, -12.4], [-10, -12.4]],
    });
    // Más gente en las veredas, cruzando por las cebras y a lo lejos en la avenida ancha (los autos frenan por ellos)
    const SK = [0xe0a074, 0xb9805a, 0xf0b090, 0xc68a5c, 0xd9a07a], SH = [0x2b3a67, 0xe05a5a, 0x3f9b6a, 0xf2c230, 0x8a4fc7, 0x2f6fd6, 0xd98a3a, 0x444b57];
    const HR = ['flat', 'short', 'long', 'bun', 'ponytail'], HC = [0x222222, 0x2a1c12, 0x6b3f1d, 0x111111, 0x8a6a3a];
    let pi = 0;
    const walker = (name, path, speed) => {
      const i = pi++, fem = i % 2 === 1;
      add({ name, x: path[0][0], z: path[0][1], speed, skin: SK[i % 5], shirt: SH[(i * 3) % 8], pants: 0x3a3f4c, skirt: fem ? 0x3a3a48 : undefined,
        hair: HR[(fem ? 2 + (i % 3) : i % 2) % 5], hairColor: HC[i % 5], path });
    };
    [[[-42, -13.6], [-14, -13.6]], [[14, -13.0], [44, -13.0]], [[-40, -23.2 - NS], [-12, -23.2 - NS]], [[44, -23.4 - NS], [16, -23.4 - NS]],
     [[-10, -14.6], [-10, -22.4 - NS]]]   // NS: la calle de inicio se ensanchó hacia el norte (ver world.js)
      .forEach((pt, k) => walker('Transeúnte', pt, 0.8 + (k % 3) * 0.25));
    // v32: la calle de inicio tiene menos autos, así que sumamos algo de gente en las veredas y en el cruce (barato: se ocultan/aligeran con la distancia)
    [[[-44, -14.3], [-22, -14.3]], [[22, -14.3], [42, -14.3]], [[38, -23.0 - NS], [8, -23.0 - NS]], [[-8, -22.8 - NS], [-36, -22.8 - NS]], [[32, -14.6], [32, -22.4 - NS]], [[-32, -22.4 - NS], [-32, -14.6]]]
      .forEach((pt, k) => walker('Transeúnte', pt, 0.7 + (k % 3) * 0.2));
    [-1, 1].forEach((sd) => {
      [[[52, -23 - NS], [110, -23 - NS]], [[56, -13.2], [118, -13.2]], [[95, -22.4 - NS], [95, -14.4]]]
        .forEach((pt, k) => walker('Peatón lejano', pt.map(([x, z]) => [sd * x, z]), 0.8 + (k % 3) * 0.25));
    });
    return { list, rosa };
  }
  // Sombra: figura altísima y flaca, toda negra, de brazos larguísimos que arrastran las manos y ojos que brillan (rojos o blancos)
  // v52 · LA SOMBRA: ~2,3 m, cuerpo de humo negro, ojos blancos brillantes sin boca, brazos larguísimos con garras,
  //        anda encorvada, estira los brazos al atacar y cambia la mirada (normal / alerta / amenazante).
  let CLAW = null, WISP = null, HALO = null, HALO2 = null;
  // v102 · SOMBRAS DE HUMO: ya no son sólidas. Cuerpo translúcido que se deshace (piernas), bordes carcomidos, jirones que cuelgan y se arrastran,
  //        humo que sube, sonrisa de dientes al atacar y ojos que parpadean con "fallas". Todo lo compartido se crea una sola vez.
  const SU = { uT: { value: 0 } };                      // reloj compartido del humo
  let BODY_MAT = null, TATTER_MAT = null, SMOKE_TEX = null, TATTERS = null, GRIN = null;
  const NOISE_GLSL = 'float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }' +
    'float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);' +
    ' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y),' +
    '            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }';
  function bodyMat() {
    return BODY_MAT = BODY_MAT || new THREE.ShaderMaterial({
      uniforms: SU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vW;' +
        'void main(){ vec3 p = position; vec4 w0 = modelMatrix * vec4(p, 1.0);' +
        ' float lo = 1.0 - clamp(w0.y / 1.6, 0.0, 1.0);' +
        ' p += normal * (sin(w0.y*5.0 + uT*2.2 + w0.x*1.7) * 0.014 + sin(w0.y*11.0 - uT*3.1 + w0.z*2.3) * 0.007) * (1.0 + lo*2.5);' +   // el contorno "hierve"
        ' vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz);' +
        ' gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vW;' + NOISE_GLSL +
        'void main(){ float ndv = abs(dot(normalize(vN), normalize(vV)));' +
        ' float n = n3(vec3(vW.x*2.4, vW.y*1.7 - uT*0.9, vW.z*2.4) + uT*0.12);' +
        ' float fade = smoothstep(0.0, 1.3, vW.y);' +                                  // de la cintura para abajo se deshace en humo
        ' if (n + fade*0.30 < 0.30) discard;' +                                          // bordes carcomidos
        ' float a = (0.42 + 0.50*pow(ndv, 0.6)) * (0.55 + 0.6*n) * mix(0.22, 1.0, fade);' +
        ' vec3 col = mix(vec3(0.0, 0.0, 0.008), vec3(0.24, 0.0, 0.06), pow(1.0 - ndv, 2.4) * (0.4 + n));' +   // el borde tiene un resplandor rojo morado muy tenue
        ' gl_FragColor = vec4(col, clamp(a, 0.0, 0.93)); }'
    });
  }
  function tatterMat() {
    return TATTER_MAT = TATTER_MAT || new THREE.ShaderMaterial({
      uniforms: SU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float uT; attribute float ph; varying float vA; varying float vX;' +
        'void main(){ float d = 1.0 - uv.y; vec3 p = position;' +
        ' p.x *= 1.0 + sin(d * 3.1416) * 0.7;' +
        ' p.x += sin(uT*2.4 + d*6.0 + ph) * d * 0.20;' +
        ' p.z -= d*d*0.50 + (0.5 + 0.5*sin(uT*1.6 + ph*1.3)) * d * 0.22;' +             // se arrastran hacia atrás, como una capa rota
        ' vA = smoothstep(0.0, 0.12, d) * pow(1.0 - d, 1.25); vX = uv.x;' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'varying float vA; varying float vX;' +
        'void main(){ float e = 1.0 - pow(abs(vX - 0.5) * 2.0, 2.0); gl_FragColor = vec4(0.0, 0.0, 0.01, vA * e * 0.85); }'
    });
  }
  function tatterGeo(w, len, ph) {
    const g = new THREE.PlaneGeometry(w, len, 1, 9); g.translate(0, -len / 2, 0);
    g.setAttribute('ph', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(ph), 1)); return g;
  }
  function smokeTex() {
    if (SMOKE_TEX) return SMOKE_TEX;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return SMOKE_TEX = new THREE.CanvasTexture(c);
  }
  function smokeSprite(op, col) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), color: col === undefined ? 0x020203 : col, transparent: true, opacity: op, depthWrite: false, fog: false }));
    return sp;
  }
  // sonrisa de dientes: una media luna blanca con el borde de arriba aserrado
  function grinGeo() {
    if (GRIN) return GRIN;
    const sh = new THREE.Shape(), N = 11; sh.moveTo(-0.17, 0.012);
    for (let i = 1; i <= N; i++) sh.lineTo(-0.17 + 0.34 * i / N, i % 2 ? 0.085 : 0.012);
    sh.quadraticCurveTo(0, -0.17, -0.17, 0.012);
    return GRIN = new THREE.ShapeGeometry(sh);
  }
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // nube de humo que se abre y se disuelve (cuando una sombra o su víctima desaparecen)
  function puff(scene, pos, size) {
    size = size || 1; const parts = [];
    for (let i = 0; i < 14; i++) {
      const sp = smokeSprite(0.8, i % 4 === 0 ? 0x1a0206 : 0x020203); const a = Math.random() * Math.PI * 2, r = 0.2 + Math.random() * 0.5;
      sp.position.set(pos.x + Math.cos(a) * 0.2 * size, 0.2 + Math.random() * 1.7 * size, pos.z + Math.sin(a) * 0.2 * size); sp.scale.setScalar(0.5 * size);
      scene.add(sp); parts.push({ sp, vx: Math.cos(a) * r * size, vz: Math.sin(a) * r * size, vy: 0.2 + Math.random() * 0.9, s0: (0.5 + Math.random() * 0.5) * size });
    }
    const t0 = performance.now();
    (function tick() {
      const u = (performance.now() - t0) / 1300;
      if (u >= 1) { parts.forEach((q) => { scene.remove(q.sp); q.sp.material.dispose(); }); return; }
      parts.forEach((q) => { q.sp.position.x += q.vx * 0.016; q.sp.position.z += q.vz * 0.016; q.sp.position.y += q.vy * 0.016; q.sp.scale.setScalar(q.s0 * (1 + u * 2.4)); q.sp.material.opacity = 0.8 * (1 - u) * (1 - u); });
      requestAnimationFrame(tick);
    })();
  }
  // el humo negro va envolviendo a la víctima mientras la sombra se la lleva
  function engulf(v) {
    if (v._eng) return; const E = v._eng = { t0: performance.now(), sprites: [], strips: [] };
    for (let i = 0; i < 8; i++) { const sp = smokeSprite(0, 0x020203); sp.scale.setScalar(0.55 + (i % 3) * 0.18); v.g.add(sp); E.sprites.push(sp); }
    [[-0.16, 0.95, 0.9, 0.2], [0.16, 0.95, 0.8, 1.7], [0, 1.2, 0.7, 3.1], [-0.1, 0.6, 0.6, 4.4]].forEach(([x, y, len, ph]) => {
      const m = new THREE.Mesh(tatterGeo(0.2, len, ph), tatterMat()); m.position.set(x, y, 0); m.frustumCulled = false; v.g.add(m); E.strips.push(m);
    });
  }
  // La sombra levanta a la víctima con un brazo estirado, la deja colgando con los pies en el aire (patalea) y la lleva así.
  // Se llama cada cuadro desde la historia (shadowTick).
  const _hp = new THREE.Vector3();
  function carry(sh, v) {
    if (!sh || !v || !v.g.parent || !sh.g.parent) return;
    const now = performance.now(), dt = Math.min(0.1, (now - (v._ct || now)) / 1000); v._ct = now;
    engulf(v); sh.hold = v; v.hold = sh;
    const arm = sh.arms[1]; arm.updateWorldMatrix(true, false); arm.getWorldPosition(_hp);
    let ox = _hp.x - sh.g.position.x, oz = _hp.z - sh.g.position.z; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
    const tx = _hp.x + ox * 0.62, tz = _hp.z + oz * 0.62, k = Math.min(1, dt * 8);
    v.g.rotation.order = 'YXZ';
    v.g.position.x += (tx - v.g.position.x) * k; v.g.position.z += (tz - v.g.position.z) * k;
    v.g.position.y += (0.62 + Math.sin(now * 0.006) * 0.05 - v.g.position.y) * Math.min(1, dt * 5);   // pies en el aire
    v.g.rotation.y += wrapA(Math.atan2(sh.g.position.x - v.g.position.x, sh.g.position.z - v.g.position.z) - v.g.rotation.y) * Math.min(1, dt * 6);   // la mira de frente
    v.g.rotation.z += (Math.sin(now * 0.011) * 0.22 - v.g.rotation.z) * Math.min(1, dt * 9);
    const E = v._eng, u = Math.min(1, (now - E.t0) / 1900);
    E.sprites.forEach((sp, i) => { const a = now * 0.0034 * (i % 2 ? 1 : -1) + i * 0.8; sp.position.set(Math.cos(a) * 0.32, 0.25 + (i / 8) * 1.35 + Math.sin(now * 0.004 + i) * 0.06, Math.sin(a) * 0.32); sp.material.opacity = u * 0.7; });
    E.strips.forEach((m) => { m.visible = u > 0.15; });
  }
  const EYE_MODES = { normal: [1.45, 1.05, 0.22], alert: [1.6, 1.55, 0.04], threat: [2.1, 0.55, 0.68] };   // v53: normal / alerta / amenazante (hoja de diseño)
  function makeShadow(scene, list, x, z) {
    CLAW = CLAW || new THREE.ConeGeometry(0.02, 0.4, 5); WISP = WISP || new THREE.SphereGeometry(0.17, 6, 5); HALO = HALO || new THREE.CircleGeometry(0.2, 14); HALO2 = HALO2 || new THREE.CircleGeometry(0.34, 14);
    const s = new NPC(scene, { name: 'Sombra', x, z, scale: 1.2, build: 0.55, speed: 3.0, expr: 'neutral', hair: 'bald', slim: false });   // ≈ 1.36 × la altura de Fede (2.30 m vs 1.70 m de la hoja de diseño)
    const blk = bodyMat();                                                   // v102: cuerpo de humo translúcido (antes: negro sólido)
    s.g.traverse((o) => { if (o.isMesh) { o.material = blk; o.renderOrder = 2; } });
    s.g.rotation.order = 'YXZ';                                              // para poder encorvarse hacia adelante
    s.arms.forEach((a) => {                                                   // brazos larguísimos y flacos + manos de 5 dedos largos
      a.scale.set(0.55, 1.15, 0.55);
      for (let k = 0; k < 5; k++) {
        const c = new THREE.Mesh(CLAW, blk), th = k === 4;                      // k=4: el pulgar
        c.position.set(th ? 0.06 : (k - 1.5) * 0.04, th ? -0.58 : -0.66, 0.012 * (k % 2));
        c.rotation.set(Math.PI + (k % 2 ? 0.2 : -0.1), 0, th ? -0.7 : (k - 1.5) * 0.24);
        c.scale.set(1 / 0.55, (th ? 0.7 : 1) / 1.15, 1 / 0.55); a.add(c);
      }
      for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(tatterGeo(0.3, 0.7 + k * 0.35, k * 2.3 + a.position.x * 3), tatterMat()); m.position.set(0, -0.05 - k * 0.2, 0); m.scale.set(1 / 0.55, 1 / 1.15, 1 / 0.55); m.frustumCulled = false; m.renderOrder = 1; a.add(m); }   // jirones colgando de los brazos
    });
    s.legs.forEach((l) => l.scale.set(0.68, 1.04, 0.68));
    s.head.scale.set(s.head.scale.x * 0.8, s.head.scale.y * 1.2, s.head.scale.z * 0.8);   // cabeza ovalada, sin rasgos
    // capa rota: jirones largos que cuelgan de los hombros y la espalda y se arrastran detrás
    [[-0.3, 1.5, 0.30, 1.35, 0.4], [0.3, 1.5, 0.30, 1.45, 1.9], [-0.14, 1.42, 0.26, 1.6, 3.3], [0.14, 1.42, 0.26, 1.2, 4.6], [0, 1.5, 0.34, 1.75, 5.9], [-0.22, 1.2, 0.22, 1.0, 7.2], [0.22, 1.2, 0.22, 1.1, 8.4]]
      .forEach(([x, y, w, len, ph]) => { const m = new THREE.Mesh(tatterGeo(w, len, ph), tatterMat()); m.position.set(x, y, -0.16); m.frustumCulled = false; m.renderOrder = 1; s.g.add(m); });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const halo = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false, fog: false });
    const halo2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false, fog: false });
    s.eyes.forEach((e) => { e.material = glow; e.renderOrder = 3; const h = new THREE.Mesh(HALO, halo); h.position.z = 0.06; e.add(h); const h2 = new THREE.Mesh(HALO2, halo2); h2.position.z = 0.055; e.add(h2); });
    s.pupils.forEach((p) => { p.visible = false; });
    s.brows && s.brows.forEach((b) => { b.visible = false; });
    s.mouth.visible = false; s.mouthO.visible = false;
    // sonrisa de dientes: solo aparece cuando ataca o está cerca
    const grinMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const grin = new THREE.Mesh(grinGeo(), grinMat); grin.position.set(0, -0.1, 0.285); grin.scale.set(1.15, 1.25, 1); grin.renderOrder = 3; grin.visible = false; s.head.add(grin);
    s.eyeMode = function (m) { if (this._em === m) return; this._em = m; const v = EYE_MODES[m]; this.eyes.forEach((e, i) => { e.scale.set(0.9 * v[0], 1.2 * v[1], 0.5); e.rotation.z = (i ? 1 : -1) * v[2]; }); };
    s.setExpression = function (ex) { this.mouth.visible = false; this.mouthO.visible = false; if (ex === 'angry') this.eyeMode('threat'); else if (ex === 'scared') this.eyeMode('alert'); };
    s.eyeMode('normal');
    // humo que sube alrededor del cuerpo y deja una mancha oscura en el piso
    const wisps = []; for (let k = 0; k < 14; k++) { const w = smokeSprite(0.4, k % 5 === 0 ? 0x16020a : 0x020203); w.renderOrder = 0; s.g.add(w); wisps.push(w); }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), new THREE.MeshBasicMaterial({ map: smokeTex(), color: 0x000000, transparent: true, opacity: 0.8, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.025; pool.renderOrder = 0; s.g.add(pool);
    s._atk = 0; s._hk = 0; s._gl = 0; const baseUpdate = s.update.bind(s);
    s.update = function (dt, t, pl) {
      baseUpdate(dt, t, pl);
      SU.uT.value = t;
      { const ev = EYE_MODES[this._em]; if (ev) this.eyes.forEach((e) => { e.scale.y = 1.2 * ev[1]; }); }   // sin parpadeo normal: la forma del ojo es la expresión
      for (let k = 0; k < wisps.length; k++) { const ph = (t * 0.22 + k / wisps.length) % 1, w = wisps[k];
        w.position.set(Math.sin(t * 1.3 + k * 2.1) * 0.34, 0.05 + ph * 2.1, -ph * 0.35 + Math.cos(t * 1.1 + k * 1.7) * 0.22);
        w.scale.setScalar(0.45 + 1.0 * Math.sin(ph * Math.PI)); w.material.opacity = 0.5 * Math.sin(ph * Math.PI); }
      const P = pl && (pl.pos || pl), near = P && P.x !== undefined ? Math.hypot(P.x - this.g.position.x, P.z - this.g.position.z) : 99;
      const tgt = (this.attacking || near < 2.6) ? 1 : 0; this._atk += (tgt - this._atk) * Math.min(1, dt * 7);
      const k = this._atk;
      if (this.hold && !this.hold.g.parent) this.hold = null;
      this._hk += ((this.hold ? 1 : 0) - this._hk) * Math.min(1, dt * 6); const hk = this._hk;
      this.arms.forEach((a) => { a.scale.y = 1.15 + 0.9 * k + 0.5 * hk; a.rotation.x += (-1.45 - a.rotation.x) * k; });     // se alarga y se estira al atacar
      if (hk > 0.01) {                                                                                                  // lleva a alguien: un brazo en alto, el otro hacia atrás
        const A1 = this.arms[1], A0 = this.arms[0];
        A1.rotation.z += (2.0 - A1.rotation.z) * hk; A1.rotation.x += (-0.35 + Math.sin(t * 9) * 0.08 - A1.rotation.x) * hk;
        A0.rotation.x += (0.7 - A0.rotation.x) * hk; A0.rotation.z += (-0.5 - A0.rotation.z) * hk;
      }
      this.g.rotation.x = 0.1 + 0.22 * (this.walk || 0) + 0.22 * k;                                             // anda encorvada
      // "fallas": de golpe tiembla y los ojos parpadean (más seguido cerca de Fede)
      this._gl -= dt; if (this._gl <= -0.1 && Math.random() < dt * (0.45 + 1.6 * k)) this._gl = 0.1 + Math.random() * 0.12;
      const gl = this._gl > 0;
      this.g.rotation.z = gl ? (Math.random() - 0.5) * 0.14 : (hk > 0.5 ? 0 : this.g.rotation.z * 0.8);
      this.eyes.forEach((e) => { e.visible = !(gl && Math.random() < 0.45); });
      this.eyeMode(k > 0.5 ? 'threat' : (near < 9 ? 'alert' : 'normal'));
      const gk = Math.max(k, hk); grin.visible = gk > 0.05; grinMat.opacity = gk * (gl ? 0.5 : 1);
      if (this._hit > 0) { this.g.rotation.x -= 0.42 * this._hit; this.g.position.y = 0.04 * this._hit; this._hit = Math.max(0, this._hit - dt * 4.5); } else if (this.g.position.y) this.g.position.y = 0;   // v55: sacudida al recibir una bala
    };
    s.hit = function () { this._hit = 1; };
    list.push(s);
    return s;
  }
  return { spawn, makeShadow, carry, puff, engulf };
})();
// Fede NO puede hablar con los NPC (lista vacía): solo los escucha cuando está cerca.
NPC.TALKERS = [];
NPC.HEAR_RADIUS = 5.5;
