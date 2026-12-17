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

    // ---------- v129 · PISOS ALTOS Y ESCALERAS ----------
    // floors = lista de superficies donde se puede caminar a distinta altura: {minX,maxX,minZ,maxZ,y} (plano) o
    // {minX,maxX,minZ,maxZ,ramp:{axis:'x'|'z',a,b,ya,yb}} (rampa de escalera: altura ya en la coordenada a, yb en b).
    // groundAt(x,z,y): altura del piso bajo los pies; solo cuenta lo que está a menos de 0,6 m por encima de y (se sube un escalón,
    // pero no se "salta" al piso de arriba desde abajo). El jugador la sigue en motor/player.
    function groundAt(x, z, y) {
      let best = 0;
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
        let h = f.y;
        if (f.ramp) { const r = f.ramp, t = r.axis === 'x' ? x : z, k = Math.max(0, Math.min(1, (t - r.a) / (r.b - r.a))); h = r.ya + (r.yb - r.ya) * k; }
        if (h <= y + 0.6 && h > best) best = h;
      }
      return best;
    }
    // colisionador con altura: y0 = desde dónde empieza (si no, desde el piso), y1 = hasta dónde llega (si no, infinito)
    const solidY = (x0, x1, z0, z1, y0, y1) => { const c = { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }; if (y0 !== undefined) c.y0 = y0; if (y1 !== undefined) c.y1 = y1; colliders.push(c); return c; };
    // ---------- piso, paredes y techo ----------
    // Piso de porcelanato: baldosas de 60 cm en damero suave, juntas grises y granito fino
    const floorTex = canvasTex(512, 512, (g) => {
      const tones = [['#f4f2e9', '#e6e3d7'], ['#dcd9cb', '#cfccbd']];
      for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
        const x0 = tx * 256, y0 = ty * 256, t = tones[(tx + ty) % 2];
        const gr = g.createLinearGradient(x0, y0, x0 + 256, y0 + 256);
        gr.addColorStop(0, t[0]); gr.addColorStop(1, t[1]);
        g.fillStyle = gr; g.fillRect(x0, y0, 256, 256);
        const cols = ['rgba(120,116,104,.30)', 'rgba(255,255,255,.60)', 'rgba(170,150,120,.25)'];
        for (let i = 0; i < 320; i++) {
          g.fillStyle = cols[i % 3];
          g.beginPath(); g.arc(x0 + Math.random() * 256, y0 + Math.random() * 256, 0.8 + Math.random() * 2, 0, 6.283); g.fill();
        }
        const sh = g.createRadialGradient(x0 + 80, y0 + 70, 4, x0 + 80, y0 + 70, 170);
        sh.addColorStop(0, 'rgba(255,255,255,.38)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sh; g.fillRect(x0, y0, 256, 256);
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(x0 + 6, y0 + 6, 244, 244);
        g.strokeStyle = '#8d939b'; g.lineWidth = 4; g.strokeRect(x0 + 2, y0 + 2, 252, 252);
      }
      g.strokeStyle = 'rgba(90,90,90,.14)'; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * 6.283, l = 10 + Math.random() * 26;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
    });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(24 / 1.2, 22 / 1.2);
    floorTex.anisotropy = 16;
    // Lambert (no Toon): conserva el dibujo de las baldosas en vez de quemarlo a blanco
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), new THREE.MeshLambertMaterial({ map: floorTex, color: 0xeaeaea }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Reflejos suaves de los tubos de luz sobre el piso brillante
    const sheenMats = [];
    const sheenTex = canvasTex(128, 32, (g, w, h) => {
      g.save(); g.scale(1, h / w);
      const gr = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w); g.restore();
    });
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const sm = new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true, opacity: 0.3, depthWrite: false });
      sheenMats.push(sm);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.5), sm);
      sp.rotation.x = -Math.PI / 2; sp.position.set(ix * 7, 0.006, iz * 6.5);
      scene.add(sp);
    }
    // Sombra de contacto suave bajo muebles y góndolas (los \"apoya\" en el piso)
    const aoTex = canvasTex(128, 128, (g) => {
      g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 20;
      g.fillStyle = '#000'; g.fillRect(34, 34, 60, 60);
    });
    const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.4, depthWrite: false });
    const ao = (cx, cz, w, d) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 128 / 60, d * 128 / 60), aoMat);
      m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.004, cz);
      scene.add(m);
    };

    // paredes crema con franja verde y zócalo
    const WALL = 0xf3efe2;
    box(0.4, 5.7, 22.8, WALL, -12, 2.85, 0, { t: 0.04 });
    box(0.4, 5.7, 22.8, WALL, 12, 2.85, 0, { t: 0.04 });
    box(11.6, 5.7, 0.4, WALL, -6.6, 2.85, 11, { t: 0.04 });          // fondo, con hueco para la puerta de la bodega
    box(11.6, 5.7, 0.4, WALL, 6.6, 2.85, 11, { t: 0.04 });
    box(1.6, 3.4, 0.4, WALL, 0, 4.0, 11, { t: 0 });   // v98: sin contorno negro sobre la puerta de la bodega
    solid(-12.4, -0.8, 10.8, 11.2); solid(0.8, 12.4, 10.8, 11.2);
    box(24.8, 0.3, 22.8, 0xeceff1, 0, 5.7, 0, { t: 0.03 });
    [-1, 1].forEach((s) => {
      box(0.06, 0.28, 21.45, 0x1f8f4e, s * 11.78, 2.35, 0.075, { t: 0.01 });
      box(0.08, 0.22, 21.45, 0x2b3a67, s * 11.78, 0.11, 0.075, { t: 0.01 });
    });
    box(23.6, 0.28, 0.06, 0x1f8f4e, 0, 2.35, 10.78, { t: 0.01 });
    box(10.9, 0.22, 0.08, 0x2b3a67, -6.35, 0.11, 10.78, { t: 0.01 });
    box(10.9, 0.22, 0.08, 0x2b3a67, 6.35, 0.11, 10.78, { t: 0.01 });

    // techo de placas con perforaciones
    const ceilTex = canvasTex(128, 128, (g) => {
      g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(140,145,150,0.5)';
      for (let i = 0; i < 40; i++) g.fillRect(8 + Math.random() * 110, 8 + Math.random() * 110, 2, 2);
      g.strokeStyle = '#b9bcc0'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128);
    });
    ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping;
    ceilTex.repeat.set(20, 18);
    const ceilMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: ceilTex, gradientMap: Toon.grad, emissive: 0x77766f }); ceilMat.userData.noVC = true;   // v98: techo más luminoso (el toon lo dejaba gris porque mira hacia abajo)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), ceilMat);
    ceil.rotation.x = Math.PI / 2; ceil.position.y = 5.64;
    scene.add(ceil);

    // tubos de luz y cámaras de seguridad
    const panelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const p = Toon.box(3, 0.08, 0.7, 0xffffff, 0.04);
      p.material = panelMat;
      p.position.set(ix * 7, 5.46, iz * 6.5);
      scene.add(p);
      Lighting.halo(ix * 7, 5.2, iz * 6.5, { color: 0xfff2d6, size: 6, power: 0.34, flick: 'fluo', tag: 'super' });   // v97: resplandor del tubo
    }
    [[-4, -2], [4, 3], [0, -8]].forEach(([x, z]) => {
      box(0.28, 0.045, 0.28, 0xdddddd, x, 5.43, z, { t: 0.015 });
      const d = Toon.make(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x2a2d35, 0.015);
      d.position.set(x, 5.33, z);
      scene.add(d);
    });

    // ---------- frente de vidrio, cartel verde y calle ----------
    box(11.1, 0.9, 0.5, 0x1f8f4e, -6.85, 0.45, -11, { t: 0.04 });
    box(11.1, 0.9, 0.5, 0x1f8f4e, 6.85, 0.45, -11, { t: 0.04 });
    solid(-12.4, -1.3, -11.3, -10.7); solid(1.3, 12.4, -11.3, -10.7);   // el frente ahora es una pared real (hueco = puerta)
    box(24.8, 2.6, 0.5, 0x1f8f4e, 0, 4.4, -11, { t: 0.04 });
    for (let x = -12; x <= 12; x += 4) { if (x === 0) continue; box(Math.abs(x) === 12 ? 0.5 : 0.4, 5.7, 0.6, 0x222222, x, 2.85, -11, { t: 0.03 }); }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(24, 2.1),
      new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
    glass.position.set(0, 1.95, -11);
    scene.add(glass);
    // v97: rayos de luz que entran por las ventanas del frente (se apagan con la persiana baja y con el cielo rojo)
    [-10, -6, -2, 2, 6, 10].forEach((x, i) => Lighting.shaft({ x, w: 2.6, y0: 3.0, z0: -10.9, z1: -4.2 - (i % 2) * 0.8, dx: 1.1, power: 0.15 }));
    // Persiana metálica: solo cubre las ventanas del frente (y 0.9 a 3.1) y se desenrolla desde arriba.
    const entranceGate = new THREE.Group();
    entranceGate.position.set(0, 3.1, -10.55); scene.add(entranceGate);
    const slatsG = new THREE.Group(); entranceGate.add(slatsG);
    // Cubre TODO el frente, del cartel al piso (incluido el hueco de la puerta), y baja hasta tocar el suelo.
    for (let k = 0; k < 30; k++) {
      const gy = k * 0.1033;
      const slat = Toon.box(23.4, 0.085, 0.075, k % 2 ? 0x969ba0 : 0xb9bdc1, 0.012);
      slat.position.set(0, -gy - 0.05, 0); slatsG.add(slat);
    }
    const bottomBar = Toon.box(23.5, 0.11, 0.13, 0x6e747b, 0.015); bottomBar.position.set(0, -3.06, 0.01); slatsG.add(bottomBar);
    [-11.75, 11.75].forEach((x) => { const gd = Toon.box(0.16, 3.2, 0.14, 0x555b62, 0.02); gd.position.set(x, -1.55, 0.015); entranceGate.add(gd); });
    const shutterBox = Toon.box(23.7, 0.26, 0.24, 0x777d83, 0.02);
    shutterBox.position.set(0, 0.1, 0); entranceGate.add(shutterBox);
    entranceGate.visible = false; slatsG.scale.y = 0.001;
    let shutterProg = 0, shutterTarget = 0, shutterSpeed = 0.3, doorsLocked = false, doorOpen = 0;
    const gapCol = { minX: -1.3, maxX: 1.3, minZ: -11.25, maxZ: -10.75 };
    // Puertas automáticas corredizas (entrada y salida): marco de aluminio grueso, zócalo de chapa,
    // franja de seguridad, reflejo en el vidrio y manijas verticales de acero.
    const ALU = 0xb8bec6, STEELH = 0xd3d8de, SHEET = 0x4f545b;
    const glassTexDoor = canvasTex(128, 256, (g, cw, ch) => {
      g.fillStyle = 'rgba(207,234,255,0.20)'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(255,255,255,0.30)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(46, 0); g.lineTo(cw - 10, ch); g.lineTo(cw - 46, ch); g.closePath(); g.fill();   // reflejo en diagonal
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(58, 0); g.lineTo(72, 0); g.lineTo(cw - 2, ch * 0.78); g.lineTo(cw - 16, ch * 0.78); g.closePath(); g.fill();
    });
    const hazardTexDoor = canvasTex(256, 24, (g, cw, ch) => {
      g.fillStyle = '#f2c230'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#111';
      for (let x = -ch; x < cw + ch; x += 32) { g.beginPath(); g.moveTo(x, ch); g.lineTo(x + 16, ch); g.lineTo(x + 16 + ch, 0); g.lineTo(x + ch, 0); g.closePath(); g.fill(); }
    });
    function doorPanel(s) {   // v95: zócalo y perfil entre los montantes (antes compartían plano con ellos) y montantes hasta el travesaño
      const g = new THREE.Group(); g.position.set(s * 0.65, 0, -10.92); scene.add(g);
      const bar = (ww, hh, x, y, dz, col) => { const m = Toon.box(ww, hh, 0.1 + (dz || 0), col || ALU, 0.014); m.position.set(x, y, 0); g.add(m); return m; };
      bar(1.3, 0.13, 0, 3.0);                                   // travesaño superior (grueso)
      bar(0.12, 2.935, -0.59, 1.4675); bar(0.12, 2.935, 0.59, 1.4675);   // montantes gruesos
      bar(1.06, 0.55, 0, 0.275, 0.01, SHEET);                    // zócalo de chapa
      bar(1.06, 0.07, 0, 0.58);                                  // perfil entre chapa y vidrio
      const rib = Toon.box(1.12, 0.03, 0.115, 0x3c4046, 0.006); rib.position.set(0, 0.3, 0); g.add(rib);   // pliegue de la chapa
      // vidrio con reflejo (se ve de los dos lados)
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 2.3), new THREE.MeshBasicMaterial({ map: glassTexDoor, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      gl.position.set(0, 1.77, 0); g.add(gl);
      // franja de seguridad: banda esmerilada + tira amarilla y negra
      const fb = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
      fb.position.set(0, 1.5, 0.003); g.add(fb);
      const hz = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.07), new THREE.MeshBasicMaterial({ map: hazardTexDoor, side: THREE.DoubleSide }));
      hz.position.set(0, 1.5, 0.004); g.add(hz);
      // manijas verticales de acero en el borde del encuentro, con soportes (a los dos lados)
      [-1, 1].forEach((f) => {
        const hg = new THREE.CylinderGeometry(0.024, 0.024, 0.85, 10);
        const hd = Toon.make(hg, STEELH, 0.008); hd.position.set(-s * 0.5, 1.1, f * 0.12); g.add(hd);
        [0.3, -0.3].forEach((dy) => { const po = Toon.box(0.04, 0.04, 0.08, 0x8e949b, 0.004); po.position.set(-s * 0.5, 1.1 + dy, f * 0.075); g.add(po); });
      });
      return g;
    }
    const doorL = doorPanel(-1), doorR = doorPanel(1);
    // ---- marco fijo de la entrada: dintel con sensor, jambas, umbral y vinilo ENTRADA · SALIDA ----
    const lintel = Toon.box(3.1, 0.34, 0.6, ALU, 0.02); lintel.position.set(0, 3.27, -11.0); scene.add(lintel);
    [-1, 1].forEach((s) => { const jb = Toon.box(0.13, 3.1, 0.13, ALU, 0.016); jb.position.set(s * 1.36, 1.55, -11.12); scene.add(jb); });
    const sill = Toon.box(2.85, 0.05, 0.5, ALU, 0.012); sill.position.set(0, 0.03, -11.0); scene.add(sill);
    [-0.2, 0.2].forEach((dz) => { const tr = Toon.box(2.7, 0.012, 0.03, 0x6e747b, 0); tr.position.set(0, 0.065, -11.0 + dz * 0.3); scene.add(tr); });   // rieles
    const vinylTex = canvasTex(1024, 96, (g, cw, ch) => {
      g.font = '64px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f4f4ee'; g.fillText('ENTRADA  ·  SALIDA', cw / 2, ch / 2 + 3);
    });
    const sensorLedMats = [];
    [-1, 1].forEach((f) => {   // f = -1: cara de la calle; f = 1: cara del súper
      const zf = -11.0 + f * 0.305;
      const vn = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.2), decal(new THREE.MeshBasicMaterial({ map: vinylTex, transparent: true })));
      vn.position.set(0, 3.36, zf + f * 0.002); vn.rotation.y = f < 0 ? Math.PI : 0; scene.add(vn);
      const sn = Toon.box(0.8, 0.1, 0.07, 0x1b1e22, 0.008); sn.position.set(0, 3.17, zf + f * 0.03); scene.add(sn);                       // caja del sensor
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), new THREE.MeshBasicMaterial({ color: 0x0b0d10 })); lens.position.set(-0.22, 3.17, zf + f * 0.067); lens.rotation.y = f < 0 ? Math.PI : 0; scene.add(lens);
      const ledM = new THREE.MeshBasicMaterial({ color: 0x39ff6a });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), ledM); led.position.set(0.22, 3.17, zf + f * 0.07); scene.add(led); sensorLedMats.push(ledM);   // LED verde
    });
    // ---- cartel de neón colgado de cadenas, al lado de la puerta (se ve de adentro y de afuera) ----
    const neonTex = (txt, col, glow) => canvasTex(512, 208, (g, cw, ch) => {
      g.fillStyle = '#0d0f12'; g.fillRect(0, 0, cw, ch);
      g.lineJoin = 'round'; g.shadowColor = glow; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = 9;
      const r = 34, x0 = 18, y0 = 18, x1 = cw - 18, y1 = ch - 18;
      g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath(); g.stroke();
      let fs = 112; g.font = fs + 'px ' + FONT; const tw = g.measureText(txt).width; if (tw > cw - 90) { fs *= (cw - 90) / tw; g.font = fs + 'px ' + FONT; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(txt, cw / 2, ch / 2 + 6); g.shadowBlur = 8; g.fillText(txt, cw / 2, ch / 2 + 6);
    });
    const neonOpenM = new THREE.MeshBasicMaterial({ map: neonTex('ABIERTO', '#6dff8e', '#2bd85c') });
    const neonClosedM = new THREE.MeshBasicMaterial({ map: neonTex('CERRADO', '#ff5a52', '#e0261c') });
    const NEON_X = 3.05, NEON_Y = 1.95;
    const neon = new THREE.Group(); neon.position.set(NEON_X, NEON_Y, -11.0); scene.add(neon);
    const nbody = Toon.box(1.2, 0.5, 0.05, 0x15171a, 0.012); neon.add(nbody);
    const neonFaces = [-1, 1].map((f) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.463), neonOpenM); p.position.z = f * 0.028; p.rotation.y = f < 0 ? Math.PI : 0; neon.add(p); return p; });
    [-0.46, 0.46].forEach((dx) => {
      const len = 3.1 - (NEON_Y + 0.25);
      const ch = Toon.make(new THREE.CylinderGeometry(0.014, 0.014, len, 6), 0x6e747b, 0.004); ch.position.set(dx, 0.25 + len / 2, 0); neon.add(ch);     // cadena
      const hk = Toon.box(0.06, 0.04, 0.06, 0x6e747b, 0.004); hk.position.set(dx, 0.25, 0); neon.add(hk);
    });
    const neonHalo = Lighting.halo(NEON_X, NEON_Y, -11.1, { color: 0x6dff8e, size: 2.6, power: 0.5, flick: 'neon', tag: 'neon' });   // v97: resplandor del cartel (verde abierto / rojo cerrado)
    let neonClosed = false;
    // Cierre de emergencia portátil: el control lo lleva Don Beto en el bolsillo.
    
    box(11, 1.15, 0.5, 0x1f8f4e, 0, 3.55, -10.7, { t: 0.05 });
    const signTex = canvasTex(2048, 256, (g) => {
      const T = 'SUPERMERCADO EL TRÉBOL';
      let fs = 190; g.font = fs + 'px ' + FONT;
      const tw = g.measureText(T).width;
      if (tw > 1880) fs *= 1880 / tw;                 // ahora el nombre entra completo en el cartel
      g.font = fs + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = fs * 0.2; g.lineJoin = 'round'; g.strokeStyle = '#111';
      g.strokeText(T, 1024, 136);
      g.fillStyle = '#f2c230'; g.fillText(T, 1024, 136);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1.3), decal(new THREE.MeshBasicMaterial({ map: signTex, transparent: true })));
    sign.position.set(0, 3.55, -10.39);   // v88: 4 cm delante del contorno de la caja de la persiana (antes su borde negro cruzaba las letras)
    scene.add(sign);
    // Identificación visible de la bodega donde espera Don Beto.
    label('BODEGA · PERSONAL', 3.0, 0.48, '#245b3a', '#fff', 48, 0, 2.75, 10.72, Math.PI);

    // felpudo de bienvenida
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.1), new THREE.MeshBasicMaterial({
      map: canvasTex(384, 140, (g, w, h) => {
        g.fillStyle = '#2b3a67'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
        g.font = '58px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#f2c230'; g.fillText('BIENVENIDOS', w / 2, h / 2 + 4);
      }),
    }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.012, -9.9);
    scene.add(mat);

    // ---------- exterior: calle, edificios, árboles, autos y nubes ----------
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 150), Toon.mat(0x6b7078));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -82);
    scene.add(ground);
    box(93, 0.12, 3.5, 0xe8dcc8, 0, 0.04, -13.2, { t: 0.01 });
    const winTex = canvasTex(64, 64, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#8fc5ee'; g.fillRect(12, 10, 40, 40);
      g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(12, 10, 40, 40);
    });
    winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping; winTex.repeat.set(2, 4);
    // =====================================================================
    //  CIUDAD: carros con carrocería curva y edificios con volumen
    // =====================================================================
    const sidewalkN = box(93, 0.12, 2.0, 0xd9cdb8, 0, 0.04, -23.0 - NS, { t: 0.01 });
    // ---------- CARROS ----------
    const shp = (cmds) => { const s = new THREE.Shape(); cmds.forEach((c) => { if (c[0] === 'm') s.moveTo(c[1], c[2]); else if (c[0] === 'l') s.lineTo(c[1], c[2]); else s.quadraticCurveTo(c[1], c[2], c[3], c[4]); }); return s; };
    const extr = (cmds, depth, bev) => { const g = new THREE.ExtrudeGeometry(shp(cmds), { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g; };
    // Diseño de todos los vehículos: js/vehicles.js (camioneta BSU, sedán, hatchback y furgoneta). Sin opts = estacionado y VACÍO.
    const CAR_COLORS = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e8e8, 0x30343a, 0x8a5cc2, 0xe58a2e];
    function buildCar(type, color, opts) { const g = Vehicles.build(type || 'sedan', color, opts); mergeStatic(g); return g; }   // v32: ~200 mallas -> ~15 llamadas por vehículo
    function car(x, z, color, dir, type, crash) {
      const g = buildCar(type || 'sedan', color, { driver: true }); g.position.set(x, 0, z); if (dir < 0) g.rotation.y = Math.PI;   // los que circulan llevan gente adentro
      _sceneAdd(g); const sp = 1.4 + rnd() * 1.2, vel = (dir || 1) > 0 ? 2.1 : 1.9; movers.push({ g, speed: vel, v: vel, dir: dir || 1, hl: Vehicles.halfLength(type), hw: 0.95, crash: crash !== false }); return g;
    }

    // ---------- EDIFICIOS ----------
    const FAC = [
      { wall: '#e8d2b0', trim: '#f6ead2', frame: '#5a4636', glass: '#6f98b8', kind: 'shutter' },
      { wall: '#b5654c', trim: '#ead9c4', frame: '#f1f1ea', glass: '#4d6d86', kind: 'brick' },
      { wall: '#7d98a8', trim: '#a9bcc6', frame: '#2a3238', glass: '#8fc0d8', kind: 'curtain' },
      { wall: '#f0dc9c', trim: '#fff5d6', frame: '#6a4f3a', glass: '#7aa4c2', kind: 'balcony' },
      { wall: '#a8a8a2', trim: '#d8d8d0', frame: '#30363c', glass: '#5f8099', kind: 'band' },
      { wall: '#d98a5b', trim: '#f4d9bf', frame: '#4a3328', glass: '#6d93b0', kind: 'arch' },
      { wall: '#c9c2f0', trim: '#efeaff', frame: '#4b4663', glass: '#7da2c4', kind: 'shutter' },
      { wall: '#b8e0c8', trim: '#eefaf1', frame: '#3f5a4b', glass: '#78a9bd', kind: 'balcony' },
      { wall: '#c7d6e8', trim: '#f2f6fb', frame: '#2f3a4a', glass: '#7fb0d0', kind: 'curtain' },
      { wall: '#8c5a4a', trim: '#d9c3b0', frame: '#efe6d8', glass: '#5a7a92', kind: 'brick' },
      { wall: '#e6c07a', trim: '#fff0cc', frame: '#5b4630', glass: '#86a9c0', kind: 'arch' },
      { wall: '#6f7f6a', trim: '#c8d4c4', frame: '#27302a', glass: '#6f95a8', kind: 'band' },
    ];
    const facBase = {}, facCache = {};
    function win(g, x, y, w, h, s, lit, arch) {
      g.fillStyle = s.frame;
      if (arch) { g.beginPath(); g.rect(x - 5, y + w / 2, w + 10, h - w / 2 + 5); g.arc(x + w / 2, y + w / 2, w / 2 + 5, Math.PI, 0); g.fill(); } else g.fillRect(x - 5, y - 5, w + 10, h + 10);
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      if (lit) { gr.addColorStop(0, '#ffe6a8'); gr.addColorStop(1, '#f2b960'); } else { gr.addColorStop(0, s.glass); gr.addColorStop(1, '#2f4a62'); }
      g.fillStyle = gr;
      if (arch) { g.beginPath(); g.rect(x, y + w / 2, w, h - w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.fill(); } else g.fillRect(x, y, w, h);
      if (!lit) { g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + 4, y + h - 4); g.lineTo(x + w * .45, y + 4); g.lineTo(x + w * .62, y + 4); g.lineTo(x + 14, y + h - 4); g.fill(); }
      g.fillStyle = s.frame; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * .4, w, 4);
      g.fillStyle = s.trim; g.fillRect(x - 10, y + h + 5, w + 20, 7); g.fillRect(x - 8, y - 13, w + 16, 6);
    }
    function facBaseTex(si) {
      if (facBase[si]) return facBase[si];
      const s = FAC[si];
      return (facBase[si] = canvasTex(128, 256, (g) => {
        g.fillStyle = s.wall; g.fillRect(0, 0, 128, 256);
        for (let f = 0; f < 2; f++) {
          const oy = f * 128, lit = (si % 2 === 0) ? f === 1 : f === 0;
          if (s.kind === 'brick') { g.fillStyle = 'rgba(70,25,15,.35)'; for (let r = 0; r < 16; r++) g.fillRect(0, oy + r * 8, 128, 1); for (let r = 0; r < 16; r++) for (let c = (r % 2) * 16; c < 128; c += 32) g.fillRect(c, oy + r * 8, 1, 8); }
          if (s.kind === 'curtain') {
            const gr = g.createLinearGradient(0, oy, 128, oy + 128); gr.addColorStop(0, s.glass); gr.addColorStop(1, '#3d5d74'); g.fillStyle = gr; g.fillRect(0, oy, 128, 100);
            g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(10, oy + 96); g.lineTo(60, oy + 4); g.lineTo(80, oy + 4); g.lineTo(30, oy + 96); g.fill();
            g.fillStyle = s.frame; g.fillRect(62, oy, 4, 100); g.fillRect(0, oy + 48, 128, 4); g.fillRect(0, oy, 128, 5);
            g.fillStyle = s.trim; g.fillRect(0, oy + 100, 128, 28);
          } else if (s.kind === 'band') {
            g.fillStyle = s.frame; g.fillRect(2, oy + 28, 124, 66); const gr = g.createLinearGradient(0, oy + 32, 0, oy + 90);
            if (lit) { gr.addColorStop(0, '#ffe6a8'); gr.addColorStop(1, '#f2b960'); } else { gr.addColorStop(0, s.glass); gr.addColorStop(1, '#2f4a62'); }
            g.fillStyle = gr; g.fillRect(6, oy + 32, 116, 58); g.fillStyle = s.frame; [34, 64, 94].forEach((x) => g.fillRect(x, oy + 32, 3, 58)); g.fillStyle = s.trim; g.fillRect(0, oy + 100, 128, 10);
          } else {
            if (s.kind === 'balcony') {
              win(g, 44, oy + 14, 40, 72, s, lit, false);
              g.fillStyle = s.frame; g.fillRect(14, oy + 92, 100, 4); g.fillRect(14, oy + 120, 100, 4); for (let b = 16; b < 114; b += 8) g.fillRect(b, oy + 96, 2, 24);
            } else if (s.kind === 'arch') win(g, 40, oy + 20, 48, 78, s, lit, true);
            else {
              win(g, 40, oy + 26, 48, 66, s, lit, false);
              if (s.kind === 'shutter') { g.fillStyle = '#3f6b4a'; g.fillRect(18, oy + 21, 14, 76); g.fillRect(96, oy + 21, 14, 76); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 24; y < 94; y += 6) { g.fillRect(18, oy + y, 14, 1); g.fillRect(96, oy + y, 14, 1); } }
            }
            g.fillStyle = s.trim; g.fillRect(0, oy + 124, 128, 4);
          }
        }
      }));
    }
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
    function building(o) {
      if (o.sky) {   // skyline lejano: una caja simple con ventanas repetidas y material compartido (sin contorno ni adornos)
        const h = Math.max(4, Math.round(o.h * 1.35 / 3.1)) * 3.1, geo = new THREE.BoxGeometry(o.w, h, o.d), uv = geo.attributes.uv, rx = Math.max(1, Math.round(o.w / 3.4)), ry = Math.max(1, Math.round(h / 3.4));
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry);
        const m = new THREE.Mesh(geo, SKY_MATS[Math.abs(Math.floor(o.style)) % 3]); m.position.set(o.x, h / 2, o.z - o.d / 2 * Math.cos(o.ry || 0));
        if (o.ry) { m.rotation.y = o.ry; m.position.set(o.x - Math.sin(o.ry) * o.d / 2, h / 2, o.z - Math.cos(o.ry) * o.d / 2); }
        if (!o.noMap) MAPINFO.buildings.push({ x: o.x, z: o.z, ry: o.ry || 0, w: o.w, d: o.d, far: true, ext: true });
        return addB(m, o.x, o.z);
      }
      if (!o.noMap) MAPINFO.buildings.push({ x: o.x, z: o.z, ry: o.ry || 0, w: o.w, d: o.d, far: !!o.far, ext: !!o.ext });   // ext: decorado, el jugador no llega (igual se dibuja en el mapa)
      const sty = ((Math.floor(o.style) % FAC.length) + FAC.length) % FAC.length, s = FAC[sty], bays = Math.max(2, Math.round(o.w / 3)), floors = Math.max(4, Math.round(o.h * 1.35 / 3.1)), h = floors * 3.1;
      const wallHex = new THREE.Color(s.wall).getHex(), trimHex = new THREE.Color(s.trim).getHex();
      const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0;
      const faceMat = Toon.mat(o.far ? 0xb8c4d4 : 0xffffff, facTex(sty, bays, floors));
      const sideMat = Toon.mat(o.far ? 0x9aa6b6 : new THREE.Color(s.wall).multiplyScalar(.82).getHex()), roofMat = Toon.mat(0x6d7075);
      const geo = new THREE.BoxGeometry(o.w, h, o.d);
      const main = new THREE.Mesh(geo, [sideMat, sideMat, roofMat, roofMat, faceMat, sideMat]); main.position.set(0, h / 2, -o.d / 2); g.add(main);
      if (!o.far) {
        const out = new THREE.Mesh(geo, Toon.mat(0x111111)); out.material = Toon.ink;
        out.scale.set((o.w + .16) / o.w, (h + .16) / h, (o.d + .16) / o.d); out.position.copy(main.position); g.add(out);
        [-1, 1].forEach((sx) => { const p = Toon.box(.5, h, .3, trimHex, .02); p.position.set(sx * (o.w / 2 - .12), h / 2, .08); g.add(p); });          // pilastras
        const cor = Toon.box(o.w + .6, .4, 1.0, trimHex, .03); cor.position.set(0, h + .1, .25); g.add(cor);                                            // cornisa
        const par = Toon.box(o.w + .1, .45, .3, wallHex, .02); par.position.set(0, h + .52, -.1); g.add(par);                                           // parapeto
        if (s.kind === 'balcony') for (let f = 2; f < floors; f++) { const sl = Toon.box(o.w * .72, .14, .8, 0x777b80, .02); sl.position.set(0, f * 3.1 + .08, .4); g.add(sl); }
        if (h > 16) { const top = Toon.box(o.w * .7, h * .16, o.d * .7, wallHex, .04); top.position.set(0, h + h * .08 + .3, -o.d / 2); g.add(top); }   // remate escalonado
        const tank = Toon.make(new THREE.CylinderGeometry(.7, .7, 1.2, 10), 0x8a8f95, .03); tank.position.set((rnd() - .5) * o.w * .5, h + 1.15, -o.d * .5); g.add(tank);
        const ac = Toon.box(1.1, .6, .8, 0xc9ced4, .02); ac.position.set((rnd() - .5) * o.w * .6, h + .75, -o.d * .3); g.add(ac);
        if (o.shop) {
          const ai = Math.floor(rnd() * AWN.length), base = Toon.box(o.w - .5, 3.3, .3, [0x3b4047, 0x4a3a30, 0x2f4a55][ai % 3], .03); base.position.set(0, 1.65, .2); g.add(base);
          const gl = Toon.box(o.w * .55, 2.1, .06, 0x9cc6d8, .02); gl.position.set(-o.w * .12, 1.5, .4); g.add(gl);                                    // vitrina
          const dr = Toon.box(.95, 2.2, .07, 0x433b34, .02); dr.position.set(o.w * .32, 1.1, .4); g.add(dr);                                          // puerta
          const aw = Toon.box(o.w - .3, .22, 1.2, AWN[ai], .035); aw.position.set(0, 3.5, .8); aw.rotation.x = .2; g.add(aw);                         // toldo
          if (o.name && !o.ry) label(o.name, Math.min(o.w - 1.6, 4.4), .6, SHOP_BG[ai % SHOP_BG.length], '#fff', 44, o.x, 4.15, o.z + .35, 0);
        }
      }
      addB(g, o.x, o.z); return g;   // se fusiona al final (flushBatches)
    }
    const pickStyle = (i, prev) => { let st = (i * 3 + Math.floor(rnd() * 3)) % FAC.length; if (st === prev) st = (st + 1) % FAC.length; return st; };
    const FGAP = [[-39, -34.5], [-19, -14.5], [16, 20.5], [35, 39.5]]; MAPINFO.fgap = FGAP;   // callejones chicos entre los edificios de la calle de inicio
    const frontAlley = (g) => {
      const cx = (g[0] + g[1]) / 2, fz = new THREE.Mesh(new THREE.PlaneGeometry(g[1] - g[0], 9), Toon.mat(0x4d5157)); fz.rotation.x = -Math.PI / 2; fz.position.set(cx, -0.01, -28.0 - NS); scene.add(fz);
      const dm = (x, z, c) => { box(1.0, 1.1, 2.0, c, x, 0.65, z, { t: 0.02, solid: true }); box(1.08, 0.1, 2.08, 0x22262b, x, 1.25, z, { t: 0.015 }); };
      dm(g[0] + 0.7, -26.5 - NS, 0x2e6b46); dm(g[1] - 0.7, -29.5 - NS, 0x2f4f8f); box(0.9, 0.9, 0.9, 0xc9985a, g[0] + 0.6, 0.45, -30.7 - NS, { t: 0.015, solid: true });
      [[0.3, -25.2], [0.6, -28.0], [-0.5, -31.0]].forEach(([dx, z]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(cx + dx, 0.3, z - NS); bag.scale.y = 0.85; scene.add(bag); });
      const br = Toon.make(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), 0x2f6fd6, 0.025); br.position.set(g[1] - 0.6, 0.48, -31.2 - NS); scene.add(br); solid(g[1] - 0.95, g[1] - 0.25, -31.55 - NS, -30.85 - NS);
    };
    // fila norte (frente de la calle principal): continua, sin huecos, alturas y estilos variados
    { let x = -46.6, i = 0, prev = -1; while (x < 46.4) { const ga = FGAP.find((q) => x >= q[0] - 0.01 && x < q[1]); if (ga) { frontAlley(ga); x = ga[1]; continue; } let w = Math.min(6 + rnd() * 4, 46.6 - x + 0.0001 > 5 ? 46.6 - x : 6 + rnd() * 4); const ng = FGAP.find((q) => q[0] > x); if (ng && x + w > ng[0]) w = ng[0] - x; if (w < 2.5) { x = ng[0]; continue; } const st = pickStyle(i++, prev); prev = st;
        building({ x: x + w / 2, z: -24 - NS + (rnd() - .5) * .7, w, h: 11 + rnd() * 14, d: 8, style: st, shop: true, name: SHOP_NAMES[(i * 3) % SHOP_NAMES.length] }); x += w; } }
    { const xs = [-48, ...FGAP.flat(), 48]; for (let k = 0; k < xs.length; k += 2) solid(xs[k], xs[k + 1], -40 - NS, -23.6 - NS); } FGAP.forEach((g) => solid(g[0], g[1], -40 - NS, -32.4 - NS));
    solid(11.9, 48, -9.9, 2.2); solid(-48, -11.9, -9.9, 2.2);   // vecinos del súper (ahora se puede caminar por toda la calle)
    // cierres del fondo de la calle (este y oeste): la calle termina en edificios
    [[46.8, -Math.PI / 2], [-46.8, Math.PI / 2]].forEach((e, k) => { let z = -40.5 - NS, i = 0, prev = -1; while (z < -8) { const w = 6.5, st = pickStyle(i++ + k * 2, prev); prev = st; building({ x: e[0], z: z + w / 2, ry: e[1], w, h: 14 + rnd() * 14, d: 8, style: st, shop: true, noMap: true }).visible = false; z += w; } });
    // vecinos del súper (lado sur de la calle), mirando a la calle
    [[1, 11.9], [-1, 11.9]].forEach((e, k) => { let a = e[1], i = 0, prev = -1; while (a < 46.8) { const w = Math.min(7.6, 46.8 - a), st = pickStyle(i++ + k * 3, prev); prev = st; building({ x: e[0] * (a + w / 2), z: -9.9, ry: Math.PI, w, h: 10 + rnd() * 14, d: 12, style: st, shop: true }); a += w; } });
    // segunda fila lejana (horizonte): edificios altos con tinte de distancia
    for (let x = -62, i = 0; x < 62; i++) { const w = 10 + rnd() * 5; building({ x: x + w / 2, z: -32.5 - NS, w, h: 26 + rnd() * 26, d: 14, style: i * 5 + 1, far: true }); x += w; }
    [[-1, Math.PI / 2], [1, -Math.PI / 2]].forEach((e) => { for (let z = -62; z < -8; ) { const w = 11 + rnd() * 4; building({ x: e[0] * 55.5, z: z + w / 2, ry: e[1], w, h: 26 + rnd() * 24, d: 14, style: Math.floor(z) + 3, far: true, noMap: true }).visible = false; z += w; } });
    // farolas
    batchOn = true;   // v33: props de la calle de inicio (farolas, mobiliario, árboles, carteles) estáticos
    const BULB_GEO = new THREE.SphereGeometry(.17, 8, 6), BULB_MAT = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });   // compartidos: se fusionan
    const lamp = (x, z, side) => { const pole = Toon.make(new THREE.CylinderGeometry(.07, .1, 5, 8), 0x30353b, .02); pole.position.set(x, 2.5, z); scene.add(pole);
      const arm = Toon.box(.9, .08, .08, 0x30353b, .01); arm.position.set(x + side * .45, 4.95, z); scene.add(arm);
      const bulb = new THREE.Mesh(BULB_GEO, BULB_MAT); bulb.position.set(x + side * .85, 4.85, z); scene.add(bulb); Lighting.halo(x + side * .85, 4.85, z, { color: 0xffd08a, size: 3.4, power: 0.55, flick: 'lamp', tag: 'farol' }); };
    [-42, -28, -14, 14, 28, 42].forEach((x) => lamp(x, -15.1, 1)); [-36, -22, -8, 8, 22, 36].forEach((x) => lamp(x, -22.3 - NS, -1));
    // ---------- v110 · EDIFICIOS DE CIUDAD VARIADOS ----------
    // Además de los edificios genéricos (building), la ciudad tiene: HOTELES (marquesina, alfombra, cartel en el techo y bandera),
    // CASAS GRANDES con jardín, techo a dos aguas y porche, CASITAS en hilera, TIENDAS con cartel (banco, café, óptica, bar...),
    // TORRES DE OFICINAS de vidrio con antena, EDIFICIOS DE DEPARTAMENTOS con balcones y una GASOLINERA.
    // Misma convención que building(): frente = +z local, el cuerpo se extiende hacia −z, ry gira el conjunto.
    // Usan su propio generador de azar (cr) para no alterar la semilla del mundo (rnd).
    let _cs = 1130201; const cr = () => (_cs = (_cs * 16807) % 2147483647) / 2147483647;
    const cpick = (a) => a[Math.floor(cr() * a.length)];
    const cwp = (o, lx, lz) => { const r = o.ry || 0, c = Math.cos(r), s = Math.sin(r); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };   // punto local -> mundo
    // texturas de fachada: una baldosa de 1 tramo x 2 pisos que se repite (se fusionan igual que las de facTex)
    const _TB = {}, _TC = {};
    function tileMat(key, draw, bays, floors) {
      const base = _TB[key] || (_TB[key] = canvasTex(128, 256, draw)); base.wrapS = base.wrapT = THREE.RepeatWrapping;
      const ry = Math.max(1, floors / 2), k = key + '|' + bays + '|' + floors; let t = _TC[k];
      if (!t) { t = base.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(bays, ry); t.userData = t.userData || {}; t.userData.fac = { base, rx: bays, ry }; _TC[k] = t; }
      return Toon.mat(0xffffff, t);
    }
    const WALLS = { cream: '#ecd9bb', rose: '#f0c9b6', mint: '#cfe3d2', sun: '#f3e2a2', sky: '#cdd9e8', sand: '#dcc7a2', terra: '#d98a5b', lilac: '#d8cdf0', white: '#f1efe8', ocre: '#e1b96b', teal: '#8fb5b0', brick: '#b5654c' };
    // paletas cortas a propósito: cada combinación nueva de textura es otra llamada de dibujo por manzana
    const WFRAME = { cream: '#4a3a30', rose: '#4a3a30', mint: '#2f3a4a', sand: '#4a3a30', terra: '#f1f1ea', teal: '#f1f1ea', sun: '#5a4636', sky: '#2f3a4a', white: '#4a3a30' };
    const WSHUT = { cream: '#3f6b4a', rose: '#7a3b2e', mint: '#2f5f9a', sand: '#5b4630', terra: '#2f5f9a', teal: '#7a3b2e', sun: '#3f6b4a', sky: '#8a3f7a', white: '#2f5f9a' };
    const glassFill = (g, x, y, w, h, lit, glass) => {
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      if (lit) { gr.addColorStop(0, '#ffe6a8'); gr.addColorStop(1, '#f2b960'); } else { gr.addColorStop(0, glass || '#6f98b8'); gr.addColorStop(1, '#2f4a62'); }
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (!lit) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(x + 3, y + h - 3); g.lineTo(x + w * .45, y + 3); g.lineTo(x + w * .62, y + 3); g.lineTo(x + 12, y + h - 3); g.fill(); }
    };
    const tHotel = (wall, v) => (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128, lit = ((v >> f) & 1) === 1;
        g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, oy, 7, 128); g.fillRect(121, oy, 7, 128);
        g.fillStyle = '#3a3330'; g.fillRect(26, oy + 22, 76, 74); glassFill(g, 30, oy + 26, 68, 66, lit); g.fillStyle = '#3a3330'; g.fillRect(62, oy + 26, 4, 66);
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(10, oy + 100, 108, 7);
        g.fillStyle = 'rgba(40,30,25,.85)'; for (let b = 14; b < 116; b += 7) g.fillRect(b, oy + 107, 2, 17); g.fillRect(10, oy + 106, 108, 3);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(10, oy + 124, 108, 4);
      }
    };
    const tGlass = (glass, v) => (g) => {
      g.fillStyle = '#26384a'; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        for (let c = 0; c < 4; c++) glassFill(g, c * 32 + 2, oy + 4, 28, 90, ((v * 7 + f * 5 + c * 3) % 9) === 0, glass);
        g.fillStyle = '#c9d2da'; g.fillRect(0, oy + 98, 128, 6); g.fillStyle = '#1a2530'; g.fillRect(0, oy + 104, 128, 24);
      }
    };
    const tApart = (wall, frame, v) => (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        [14, 82].forEach((x, i) => { g.fillStyle = frame; g.fillRect(x - 3, oy + 20, 38, 56); glassFill(g, x, oy + 23, 32, 50, ((v + f * 2 + i) % 5) === 0); g.fillStyle = frame; g.fillRect(x + 15, oy + 23, 2, 50); });
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(4, oy + 112, 120, 6);
        g.fillStyle = frame; g.fillRect(4, oy + 90, 120, 3); for (let b = 6; b < 124; b += 6) g.fillRect(b, oy + 93, 2, 19);
        if ((v + f) % 3 === 0) { g.fillStyle = '#c9ced4'; g.fillRect(92, oy + 80, 22, 11); g.fillStyle = '#7a7f86'; g.fillRect(95, oy + 83, 16, 2); }
      }
    };
    const tVilla = (wall, shut, v) => (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      g.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 128, 1);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        g.fillStyle = shut; g.fillRect(22, oy + 24, 15, 70); g.fillRect(91, oy + 24, 15, 70);
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 28; y < 92; y += 6) { g.fillRect(22, oy + y, 15, 1); g.fillRect(91, oy + y, 15, 1); }
        g.fillStyle = '#f4f1ea'; g.fillRect(38, oy + 22, 52, 76); glassFill(g, 42, oy + 26, 44, 66, ((v + f) % 3) === 0); g.fillStyle = '#f4f1ea'; g.fillRect(62, oy + 26, 4, 66); g.fillRect(34, oy + 98, 60, 6);
        g.fillStyle = '#4a7a3a'; g.fillRect(38, oy + 104, 52, 8);
        ['#e0457a', '#f2c230', '#ffffff'].forEach((c, i) => { g.fillStyle = c; for (let x = 42 + i * 3; x < 88; x += 10) { g.beginPath(); g.arc(x, oy + 103, 3, 0, 6.3); g.fill(); } });
      }
    };
    const tBand = (wall, v) => (g) => {   // ventanas en cinta (moderno)
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) { const oy = f * 128; g.fillStyle = '#2a2f36'; g.fillRect(0, oy + 30, 128, 56); for (let c = 0; c < 4; c++) glassFill(g, c * 32 + 2, oy + 33, 28, 50, ((v + f * 3 + c * 2) % 7) === 0); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, oy + 86, 128, 5); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, oy + 120, 128, 8); }
    };
    const tArch = (wall, v) => (g) => {   // ventanas con arco (clásico)
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256);
      for (let f = 0; f < 2; f++) {
        const oy = f * 128;
        [12, 72].forEach((x, i) => {
          const lit = ((v + f + i) % 3) === 0; g.fillStyle = '#f4f1ea'; g.fillRect(x - 3, oy + 38, 50, 64); g.beginPath(); g.arc(x + 22, oy + 38, 25, Math.PI, 0); g.fill();
          glassFill(g, x, oy + 40, 44, 58, lit); g.beginPath(); g.arc(x + 22, oy + 40, 22, Math.PI, 0); g.fillStyle = lit ? '#f2b960' : '#4a6c88'; g.fill();
          g.fillStyle = '#f4f1ea'; g.fillRect(x + 20, oy + 18, 4, 80); g.fillRect(x, oy + 62, 44, 3); g.fillRect(x - 5, oy + 102, 54, 5);
        });
      }
    };
    const tLoft = (wall, v) => (g) => {   // ladrillo con ventanal industrial
      g.fillStyle = wall; g.fillRect(0, 0, 128, 256); g.fillStyle = 'rgba(0,0,0,.1)'; for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 128, 1);
      for (let f = 0; f < 2; f++) { const oy = f * 128; g.fillStyle = '#2d2a28'; g.fillRect(12, oy + 18, 104, 90); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) glassFill(g, 15 + c * 25, oy + 21 + r * 29, 22, 26, ((v * 3 + f + r * 2 + c) % 8) === 0); }
    };
    const SHUF = (a) => a.map((x) => [cr(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    function pickFace(floors, bays) {   // estilo de fachada al azar (pocas combinaciones para no disparar las llamadas de dibujo)
      const r = cr(), v = Math.floor(cr() * 2);
      if (r < 0.2) { const wk = cpick(['white', 'sky', 'sand']); return { wk, mat: tileMat('band_' + wk + v, tBand(WALLS[wk], v), bays, floors) }; }
      if (r < 0.42) { const wk = cpick(['cream', 'ocre', 'rose']); return { wk, mat: tileMat('arch_' + wk + v, tArch(WALLS[wk], v), bays, floors) }; }
      if (r < 0.54) { const wk = cpick(['brick', 'terra']); return { wk, mat: tileMat('loft_' + wk + v, tLoft(WALLS[wk], v), bays, floors) }; }
      const wk = cpick(['cream', 'rose', 'mint', 'sand', 'terra', 'teal']); return { wk, mat: tileMat('apart_' + wk + v, tApart(WALLS[wk], WFRAME[wk], v), bays, floors) };
    }
    const ADS = ['OFERTAS', 'ALQUILO', 'SEGUROS', 'ABIERTO 24H', 'LIQUIDACIÓN', 'VENDO', 'CLÍNICA', 'COMIDA'];
    function extras(g, o, wallHex, w, h, d, floors, n) {   // rompen la silueta: no todos los edificios son una caja con tapa
      const wc = new THREE.Color(wallHex), light = wc.clone().multiplyScalar(1.06).getHex(), dark = wc.clone().multiplyScalar(0.9).getHex(), acc = cpick([0x7a1f2b, 0x1f4f6b, 0x2b5a3a, 0x5a3a7a, 0x9a6a1f]);
      SHUF(['step', 'mansard', 'turret', 'bay', 'fins', 'board']).slice(0, n).forEach((k) => {
        if (k === 'step' && w >= 7) { const bd = d * 0.6, hh = cpick([3.1, 6.2]); gb(g, w * 0.62, hh, bd, dark, 0, h + hh / 2, -bd / 2 - 1.2); gb(g, w * 0.5, 1.5, 0.05, 0x35566e, 0, h + hh * 0.55, -1.15, 0); gb(g, w * 0.66, 0.3, bd + 0.3, 0xe9e2d2, 0, h + hh, -bd / 2 - 1.2); }
        else if (k === 'mansard') { const r = Toon.make(prismGeo(d + 0.6, 2.6, w + 0.6), cpick(ROOFS), 0.03); r.rotation.y = Math.PI / 2; r.position.set(0, h, -d / 2); g.add(r); [-1, 1].forEach((s) => gb(g, 1.0, 1.0, 0.5, light, s * w * 0.25, h + 0.9, -d * 0.5 + d * 0.5 + 0.1 - d * 0.25, 0.02)); }
        else if (k === 'turret' && w >= 7) { const sx = cr() < 0.5 ? -1 : 1, x = sx * (w / 2 - 1.5), hh = h + 1.2; gc(g, 1.5, 1.5, hh, light, x, hh / 2, -1.2, 12); for (let y = 6.2; y < hh; y += 6.2) gc(g, 1.62, 1.62, 0.22, 0xd8d0c0, x, y, -1.2, 12); for (let y = 5; y < hh - 1; y += 3.1) gb(g, 0.7, 1.4, 0.06, 0x35566e, x, y, 0.3, 0); const cn = Toon.make(new THREE.ConeGeometry(1.9, 2.6, 12), cpick(ROOFS), 0.03); cn.position.set(x, hh + 1.3, -1.2); g.add(cn); }
        else if (k === 'bay' && w >= 8) { const H = Math.max(3.1, (floors - 2) * 3.1), x = (cr() - 0.5) * (w - 4.4); gb(g, 2.4, H, 0.9, light, x, 4.6 + H / 2, 0.45); for (let y = 6.0; y < 4.6 + H; y += 3.1) gb(g, 1.6, 1.5, 0.05, cr() < 0.3 ? 0xf3d9a0 : 0x35566e, x, y, 0.92, 0); gb(g, 2.6, 0.25, 1.1, 0xe9e2d2, x, 4.6 + H, 0.5); }
        else if (k === 'fins') { const nf = Math.max(3, Math.round(w / 2.2)); for (let i = 0; i < nf; i++) gb(g, 0.22, h, 0.4, acc, -w / 2 + 0.6 + i * (w - 1.2) / (nf - 1), h / 2, 0.22); }
        else if (k === 'board') { const p = cwp(o, 0, -d * 0.4), bw = Math.min(w * 0.7, 6); [-1, 1].forEach((s) => gb(g, 0.2, 2.6, 0.2, 0x30353b, s * bw * 0.4, h + 1.3, -d * 0.4)); slabel(cpick(ADS), bw, 1.6, cpick(['#d24a43', '#1f4f6b', '#2d7d52', '#f2c230']), cpick(['#fff', '#ffe28a']), 56, p[0], h + 3.2, p[1], o.ry || 0); }
      });
    }
    // ---- utilidades de armado ----
    const gb = (g, w, h, d, c, x, y, z, t) => { const m = Toon.box(w, h, d, c, t === undefined ? 0.02 : t); m.position.set(x, y, z); g.add(m); return m; };
    const gc = (g, r0, r1, h, c, x, y, z, seg) => { const m = Toon.make(new THREE.CylinderGeometry(r0, r1, h, seg || 10), c, 0.02); m.position.set(x, y, z); g.add(m); return m; };
    const gs = (g, r, c, x, y, z, sy) => { const m = Toon.make(new THREE.SphereGeometry(r, 10, 8), c, 0.03); m.position.set(x, y, z); if (sy) m.scale.y = sy; g.add(m); return m; };
    const slabel = (text, w, h, bg, fg, fs, x, y, z, ry) => { const m = label(text, w / 2, h / 2, bg, fg, fs / 2, x, y, z, ry); m.scale.set(2, 2, 1); return m; };   // carteles a media resolución (atlas más chico)
    const BEACON = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
    function prismGeo(w, h, d) {   // prisma triangular: base ancho w (eje x), cumbrera a lo largo de z (largo d)
      const a = w / 2, z = d / 2, P = [[-a, 0, -z], [a, 0, -z], [0, h, -z], [-a, 0, z], [a, 0, z], [0, h, z]];
      const T = [[0, 2, 1], [3, 4, 5], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4], [0, 1, 4], [0, 4, 3]], pos = [];
      T.forEach((t) => t.forEach((i) => pos.push(P[i][0], P[i][1], P[i][2])));
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(T.length * 6).fill(0), 2)); geo.computeVertexNormals(); return geo;
    }
    function cBody(g, w, h, d, faceMat, wallHex, parent) {
      const sideMat = Toon.mat(new THREE.Color(wallHex).multiplyScalar(0.82).getHex()), roofMat = Toon.mat(0x6d7075), geo = new THREE.BoxGeometry(w, h, d), P = parent || g;
      const main = new THREE.Mesh(geo, [sideMat, sideMat, roofMat, roofMat, faceMat, sideMat]); main.position.set(0, h / 2, -d / 2); P.add(main);
      const out = new THREE.Mesh(geo, Toon.ink); out.scale.set((w + 0.16) / w, (h + 0.16) / h, (d + 0.16) / d); out.position.copy(main.position); P.add(out);
      return main;
    }
    const mkGroup = (o) => { const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0; return g; };
    const evenFloors = (h, lo, hi) => Math.min(hi, Math.max(lo, 2 * Math.round(h * 1.35 / 3.1 / 2)));
    const roofGear = (g, w, h, d, n) => {   // tanque, aire acondicionado y antena en la azotea
      gc(g, 0.7, 0.7, 1.2, 0x8a8f95, (cr() - 0.5) * w * 0.5, h + 1.15, -d * 0.5, 10);
      for (let i = 0; i < n; i++) gb(g, 1.1, 0.6, 0.8, 0xc9ced4, (cr() - 0.5) * w * 0.7, h + 0.75, -d * (0.25 + cr() * 0.5));
    };
    // ---- HOTEL ----
    const HOTELS = ['GRAN HOTEL', 'HOTEL PLAZA', 'HOTEL ESTRELLA', 'HOTEL ORIENTE', 'HOTEL BELLAVISTA', 'HOTEL REAL', 'HOTEL CENTRAL', 'HOTEL MIRADOR', 'HOTEL ASTORIA'];
    function bHotel(o) {
      const w = Math.max(10, o.w), floors = evenFloors(Math.max(o.h, 26), 8, 16), h = floors * 3.1, d = Math.min(o.d, 12), bays = Math.max(3, Math.round(w / 4));
      const wk = cpick(['cream', 'rose', 'sky']), wall = WALLS[wk], v = 1 + Math.floor(cr() * 2), name = cpick(HOTELS), acc = cpick([0x7a1f2b, 0x1f4f6b, 0x2b5a3a, 0x5a3a7a]);
      const g = mkGroup(o), arch = cr() < 0.35; cBody(g, w, h, d, arch ? tileMat('arch_' + wk + v, tArch(wall, v), bays, floors) : tileMat('hotel_' + wk + v, tHotel(wall, v), bays, floors), wall);
      gb(g, w - 0.6, 4.4, 0.5, 0x4a3a34, 0, 2.2, 0.25);                                  // planta baja oscura
      gb(g, w * 0.62, 3.0, 0.08, 0x9cc6d8, 0, 1.7, 0.55, 0.01); gb(g, w * 0.62 - 0.4, 2.8, 0.05, 0xf3d9a0, 0, 1.7, 0.5, 0);   // vidrio + luz interior
      gc(g, 0.9, 0.9, 2.4, 0x6a8fa0, 0, 1.2, 0.95, 14); gc(g, 1.0, 1.0, 0.12, 0x30353b, 0, 2.45, 0.95, 14);   // puerta giratoria
      gb(g, w * 0.5, 0.3, 3.0, acc, 0, 4.6, 1.6); [-1, 1].forEach((s) => gb(g, 0.3, 4.5, 0.3, 0xd8c9a8, s * w * 0.25, 2.25, 2.9));   // marquesina y columnas
      gb(g, 2.2, 0.04, 3.4, 0x8d1c2c, 0, 0.06, 1.8, 0);                                    // alfombra roja
      [-1, 1].forEach((s) => { gc(g, 0.04, 0.04, 3.2, 0x30353b, s * w * 0.25, 6.4, 2.9, 6); gb(g, 0.04, 0.5, 0.85, s > 0 ? 0xc1272d : 0x2f5fb0, s * w * 0.25, 7.6, 3.35, 0); });   // banderas
      gb(g, w + 0.6, 0.45, 1.1, 0xf6ead2, 0, h + 0.15, 0.25); gb(g, w + 0.1, 0.5, 0.3, wall, 0, h + 0.55, -0.1);   // cornisa y parapeto
      [-1, 1].forEach((s) => gb(g, 0.2, 2.2, 0.2, 0x30353b, s * w * 0.3, h + 1.4, -0.5));
      const sw = Math.min(w * 0.8, 7); let p = cwp(o, 0, -0.4); slabel(name, sw, 1.5, '#16202e', '#ffd36b', 62, p[0], h + 2.6, p[1], o.ry || 0);   // cartel del techo
      p = cwp(o, 0, 3.15); slabel(name, Math.min(w * 0.46, 5), 0.7, '#1c1c28', '#ffd36b', 40, p[0], 4.6, p[1], o.ry || 0);   // cartel de la marquesina
      gb(g, 0.1, 0.1, 2.2, 0x30353b, -w / 2 + 0.3, 8.2, 1.1); p = cwp(o, -w / 2 + 0.3, 1.1); slabel('HOTEL', 2.0, 0.75, '#c1272d', '#fff', 52, p[0], 7.5, p[1], (o.ry || 0) + Math.PI / 2);   // cartel de bandera
      if (cr() < 0.5) extras(g, o, new THREE.Color(wall).getHex(), w, h, d, floors, 1);
      roofGear(g, w, h, d, 2); gc(g, 0.05, 0.05, 7, 0x30353b, w * 0.3, h + 4.0, -d * 0.5, 6); const bc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), BEACON); bc.position.set(w * 0.3, h + 7.5, -d * 0.5); g.add(bc);
      return g;
    }
    // ---- CASA GRANDE / CASITA ----
    const ROOFS = [0xa0452e, 0x4a4f58, 0x5b6f84, 0x6b4a3a, 0x7d3b32];
    function bVilla(o, small) {
      const w = small ? Math.min(o.w, 6.4) : Math.min(o.w, 14), W = w - (small ? 0.6 : 0.8), sb = small ? 1.5 : 3.2, d = Math.max(5.5, Math.min(o.d, 11) - sb), h = 6.2, bays = Math.max(2, Math.round(W / 3.2));
      const wk = cpick(small ? ['terra', 'mint', 'sun', 'rose', 'teal'] : ['cream', 'sand', 'sun', 'sky', 'mint', 'rose']), wall = WALLS[wk], v = cr() < 0.5 ? 0 : 2, shut = WSHUT[wk], roofC = cpick(ROOFS);
      const g = mkGroup(o), hg = new THREE.Group(); hg.position.z = -sb; g.add(hg);
      cBody(g, W, h, d, tileMat('villa_' + wk + shut + v, tVilla(wall, shut, v), bays, 2), wall, hg);
      const rh = small ? 2.4 : 2.9, front = small || cr() < 0.35;
      if (front) { const r = Toon.make(prismGeo(W + 1.2, rh, d + 1.2), roofC, 0.03); r.position.set(0, h, -d / 2); hg.add(r); const tri = Toon.make(prismGeo(W + 0.2, rh * 0.97, 0.08), new THREE.Color(wall).getHex(), 0.01); tri.position.set(0, h + 0.02, 0.64); hg.add(tri); [-1, 1].forEach((s) => gb(hg, 0.15, 0.15, d + 1.3, roofC, s * (W / 2 + 0.55), h + 0.05, -d / 2, 0)); }
      else { const r = Toon.make(prismGeo(d + 1.2, rh, W + 1.2), roofC, 0.03); r.rotation.y = Math.PI / 2; r.position.set(0, h, -d / 2); hg.add(r); }
      gb(hg, 0.8, 2.6, 0.8, 0x8a5a48, W * 0.28, h + rh - 0.2, -d * 0.55);                   // chimenea
      const dx = small ? -W * 0.22 : -W * 0.18;
      gb(hg, 1.5, 2.5, 0.06, 0xf4f1ea, dx, 1.25, 0.04, 0); gb(hg, 1.15, 2.3, 0.1, 0x5b3a24, dx, 1.15, 0.08, 0.01); gb(hg, 0.1, 0.1, 0.06, 0xf2c230, dx + 0.4, 1.1, 0.16, 0);   // puerta
      gb(hg, 2.2, 0.15, 0.9, 0xb8b4aa, dx, 0.08, 0.5, 0.01);                                 // escalón
      if (!small) { gb(hg, 3.2, 0.2, 2.0, roofC, dx, 3.05, 1.0); [-1, 1].forEach((s) => gc(hg, 0.1, 0.1, 3.0, 0xf4f1ea, dx + s * 1.4, 1.5, 1.95, 8)); }   // porche
      else gb(hg, 1.9, 0.14, 0.95, 0xb54b3d, dx, 2.75, 0.5);                                 // toldito
      // jardín y reja hacia la vereda
      gb(g, w - 0.6, 0.06, sb, 0x5c9a46, 0, 0.03, -sb / 2, 0); gb(g, 1.4, 0.05, sb - 0.1, 0xcfc7b8, dx, 0.06, -sb / 2, 0);
      const gate = dx; [[-w / 2, gate - 0.9], [gate + 0.9, w / 2]].forEach(([a, b]) => { if (b - a > 0.2) gb(g, b - a, small ? 0.9 : 0.8, 0.22, small ? 0xf4f1ea : 0xe9e2d2, (a + b) / 2, 0.4, 0.15); });
      [-w / 2 + 0.2, gate - 1.0, gate + 1.0, w / 2 - 0.2].forEach((x) => gb(g, 0.4, 1.3, 0.4, 0xd8d0c0, x, 0.65, 0.15));
      [[-w * 0.3, -sb * 0.5], [w * 0.3, -sb * 0.6]].forEach(([x, z], i) => { if (small && i) return; const hdg = Toon.make(new THREE.SphereGeometry(0.5, 8, 6), 0x4e8f3c, 0.03); hdg.scale.set(1.6, 0.8, 1); hdg.position.set(x, 0.4, z + sb * 0.35); g.add(hdg); });
      if (!small) [-1, 1].forEach((s) => { gc(g, 0.12, 0.17, 2.0, 0x6b4a2b, s * w * 0.36, 1.0, -1.3, 7); gs(g, 1.1, 0x3f9a4f, s * w * 0.36, 2.8, -1.3); gs(g, 0.7, 0x4aa85a, s * w * 0.36 + 0.5, 2.5, -1.1); });
      return g;
    }
    // ---- TIENDA ----
    const STORES = [['MINIMARKET', '#2d7d52', '#fff', 0x26764b], ['BANCO', '#1f3a5f', '#f2d27a', 0x1f3a5f], ['CAFÉ', '#7a4a2a', '#ffe9c4', 0xc28a1e], ['RESTAURANTE', '#a42d2d', '#fff', 0xb54b3d], ['ÓPTICA', '#2f5f9a', '#fff', 0x2f5f9a], ['CELULARES', '#222a38', '#7be0ff', 0x30363c],
      ['ROPA', '#8a3f7a', '#fff', 0x8a3f7a], ['JUGUETERÍA', '#f2c230', '#222', 0xc28a1e], ['HELADERÍA', '#e87aa6', '#fff', 0xe87aa6], ['LAVANDERÍA', '#4aa3c7', '#fff', 0x2f5f9a], ['BARBERÍA', '#20232a', '#ffd36b', 0x30363c], ['ELECTRO', '#d8501f', '#fff', 0xb54b3d],
      ['PIZZERÍA', '#b8322a', '#ffe28a', 0xb54b3d], ['BAR', '#2b2140', '#ff8ad8', 0x4a3a6a], ['CAMBIO', '#1d6b4a', '#ffe28a', 0x1d6b4a], ['CLÍNICA', '#e8f1f5', '#1f6fa8', 0x2f5f9a], ['GIMNASIO', '#30363c', '#9dff5a', 0x30363c], ['LIBRERÍA', '#6b3f2a', '#ffe9c4', 0x7a4a2a], ['FLORES', '#d0527a', '#fff', 0x26764b], ['TALLER', '#3c4047', '#f2c230', 0x30363c]];
    function shopFront(g, o, w, st) {   // planta baja de comercio: vitrinas, puerta, toldo y cartel
      gb(g, w - 0.5, 3.4, 0.4, 0x3b4047, 0, 1.7, 0.2);
      const nv = w > 8 ? 2 : 1, vw = (w - 3.2) / nv; for (let i = 0; i < nv; i++) { const x = -w / 2 + 0.9 + vw / 2 + i * (vw + 0.2); gb(g, vw, 2.2, 0.06, 0x9cc6d8, x, 1.6, 0.42, 0.01); gb(g, vw - 0.3, 2.0, 0.04, 0xf3d9a0, x, 1.6, 0.38, 0); }
      gb(g, 1.0, 2.3, 0.08, 0x433b34, w / 2 - 1.2, 1.15, 0.42, 0.01);
      const aw = gb(g, w - 0.3, 0.22, 1.3, st[3], 0, 3.5, 0.9, 0.03); aw.rotation.x = 0.2;
      const p = cwp(o, 0, 0.5); slabel(st[0], Math.min(w - 1.0, 6.4), 1.1, st[1], st[2], 56, p[0], 4.45, p[1], o.ry || 0);
    }
    function bTienda(o) {
      const w = Math.max(5, o.w), floors = Math.min(10, evenFloors(o.h, 4, 8) + (cr() < 0.3 ? 2 : 0)), h = floors * 3.1, d = Math.min(o.d, 10), bays = Math.max(2, Math.round(w / 3)), st = cpick(STORES);
      const fc = pickFace(floors, bays), wall = WALLS[fc.wk];
      const g = mkGroup(o); cBody(g, w, h, d, fc.mat, wall);
      gb(g, w + 0.6, 0.4, 1.0, 0xf6ead2, 0, h + 0.1, 0.25); gb(g, w + 0.1, 0.45, 0.3, wall, 0, h + 0.52, -0.1);
      shopFront(g, o, w, st);
      if (st[0] === 'BANCO' && w >= 7) { [-1, 1].forEach((s) => gc(g, 0.28, 0.3, 4.2, 0xe8e0d0, s * (w / 2 - 1.0), 2.1, 1.0, 12)); gb(g, w - 1.2, 0.5, 1.4, 0xd8d0c0, 0, 4.4, 0.8); gb(g, 4.0, 0.15, 1.0, 0xbdb6a8, 0, 0.08, 1.2, 0.01); }
      if (['CAFÉ', 'RESTAURANTE', 'HELADERÍA', 'PIZZERÍA', 'BAR'].includes(st[0])) [-w * 0.25, w * 0.05].forEach((x) => { gc(g, 0.4, 0.4, 0.05, 0xf4f1ea, x, 0.85, 0.85, 10); gc(g, 0.05, 0.05, 0.85, 0x30363c, x, 0.42, 0.85, 6); [-1, 1].forEach((s) => gb(g, 0.35, 0.5, 0.35, st[3], x + s * 0.6, 0.27, 0.85)); });
      if (['FLORES', 'MINIMARKET'].includes(st[0])) for (let i = 0; i < 3; i++) gb(g, 0.7, 0.5, 0.5, [0xd0527a, 0xf2c230, 0x4aa85a][i], -w / 2 + 1.0 + i * 0.9, 0.27, 0.8);
      if (cr() < 0.55) extras(g, o, new THREE.Color(wall).getHex(), w, h, d, floors, 1 + (cr() < 0.3 ? 1 : 0));
      roofGear(g, w, h, d, 1);
      return g;
    }
    // ---- DEPARTAMENTOS ----
    function bApart(o) {
      const w = Math.max(6, o.w), floors = Math.min(14, evenFloors(Math.max(o.h, 16), 6, 12) + (cr() < 0.3 ? 2 : 0) - (cr() < 0.2 ? 2 : 0)), h = floors * 3.1, d = Math.min(o.d, 12), bays = Math.max(2, Math.round(w / 3));
      const fc = pickFace(floors, bays), wall = WALLS[fc.wk];
      const g = mkGroup(o); cBody(g, w, h, d, fc.mat, wall);
      gb(g, w + 0.6, 0.4, 1.0, 0xe9e2d2, 0, h + 0.1, 0.25); gb(g, w + 0.1, 0.45, 0.3, wall, 0, h + 0.52, -0.1);
      if (cr() < 0.5 && w >= 7) shopFront(g, o, w, cpick(STORES));
      else { gb(g, w - 0.5, 3.4, 0.4, 0x4a4038, 0, 1.7, 0.2); gb(g, 1.8, 2.5, 0.08, 0x9cc6d8, 0, 1.3, 0.42, 0.01); gb(g, 2.6, 0.2, 1.4, 0x30363c, 0, 2.9, 0.9); [-1, 1].forEach((s) => { gb(g, 0.8, 0.6, 0.8, 0x6b4a2b, s * (w / 2 - 1.3), 0.3, 0.8); gs(g, 0.5, 0x4e8f3c, s * (w / 2 - 1.3), 0.95, 0.8); }); }
      if (cr() < 0.7) extras(g, o, new THREE.Color(wall).getHex(), w, h, d, floors, 1 + (cr() < 0.4 ? 1 : 0));
      roofGear(g, w, h, d, 2); const bc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), BEACON); bc.position.set(-w * 0.3, h + 1.3, -d * 0.5); g.add(bc);
      return g;
    }
    // ---- TORRE DE OFICINAS ----
    const CORPS = ['BANCO NACIONAL', 'TELCO', 'SEGUROS SOL', 'PETRO', 'GRUPO AURORA', 'INMOBILIARIA', 'CENTRAL ENERGÍA'];
    function bTorre(o) {
      const w = Math.max(8, o.w), floors = evenFloors(Math.max(o.h, 38), 14, 26), h = floors * 3.1, d = Math.min(o.d, 12), gk = cpick(['#6f98b8', '#5f8099']), v = Math.floor(cr() * 2), name = cpick(CORPS);
      const g = mkGroup(o), pf = 4, tw = w * 0.82, td = d * 0.8, bays = Math.max(2, Math.round(w / 3)), tb = Math.max(2, Math.round(tw / 3)), ph = pf * 3.1, th = h - ph;
      cBody(g, w, ph, d, tileMat('apart_podium', tApart('#c9c4b8', '#3a3a3a', 0), bays, pf), '#c9c4b8');
      gb(g, w - 0.5, 3.6, 0.4, 0x2a323a, 0, 1.8, 0.2); gb(g, w * 0.7, 3.0, 0.06, 0x7aa6bc, 0, 1.6, 0.44, 0.01); gb(g, w * 0.5, 0.25, 2.0, 0x30363c, 0, 3.7, 1.2); gb(g, w + 0.4, 0.35, 0.9, 0xd8d4c8, 0, ph + 0.05, 0.2);
      const tm = tileMat('glass_' + gk + v, tGlass(gk, v), tb, floors - pf), sideM = Toon.mat(0x5d6f80), roofM = Toon.mat(0x4a4f56), tg = new THREE.BoxGeometry(tw, th, td);
      const tower = new THREE.Mesh(tg, [sideM, sideM, roofM, roofM, tm, sideM]); tower.position.set(0, ph + th / 2, -1.2 - td / 2); g.add(tower);
      const to = new THREE.Mesh(tg, Toon.ink); to.scale.set((tw + 0.16) / tw, (th + 0.16) / th, (td + 0.16) / td); to.position.copy(tower.position); g.add(to);
      gb(g, tw * 0.6, 2.4, td * 0.6, 0x3d4650, 0, h + 1.2, -1.2 - td / 2); gc(g, 0.07, 0.07, 10, 0x30353b, tw * 0.2, h + 7.4, -1.2 - td / 2, 6);
      [[0.2, h + 12.4], [-0.25, h + 2.6]].forEach(([k, y]) => { const bc = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), BEACON); bc.position.set(k > 0 ? tw * 0.2 : -tw * 0.28, y, k > 0 ? -1.2 - td / 2 : -1.2 - td * 0.25); g.add(bc); });
      const p = cwp(o, 0, -1.2 + 0.08); slabel(name, Math.min(tw * 0.8, 6.4), 1.1, '#101820', '#7be0ff', 54, p[0], h - 2.2, p[1], o.ry || 0);
      return g;
    }
    // ---- GASOLINERA ----
    function bGas(o) {
      const w = Math.max(13, o.w), d = Math.min(o.d, 12), g = mkGroup(o);
      gb(g, w, 0.04, 6.5, 0x3c4046, 0, 0.02, -3.4, 0);                                       // piso de pista
      gb(g, w * 0.5, 4.0, 3.2, 0xe6e2d8, w * 0.1, 2.0, -d + 1.6); gb(g, w * 0.5 + 0.4, 0.3, 3.6, 0xd24a43, w * 0.1, 4.1, -d + 1.7);   // minimercado
      gb(g, w * 0.3, 2.0, 0.06, 0x9cc6d8, w * 0.1, 1.5, -d + 3.22, 0.01);
      gb(g, w * 0.82, 0.45, 4.8, 0xdcdcd8, 0, 5.1, -2.7); gb(g, w * 0.82, 0.12, 4.8, 0xd24a43, 0, 4.82, -2.7, 0);   // marquesina
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => gc(g, 0.18, 0.18, 5.0, 0xc9ced4, s * w * 0.38, 2.5, -2.7 + t * 1.9, 8)));
      [-w * 0.2, w * 0.2].forEach((x) => { gb(g, 0.7, 1.7, 0.55, 0xd8d4c8, x, 0.85, -2.7); gb(g, 0.74, 0.5, 0.6, 0xd24a43, x, 1.55, -2.7); });
      gc(g, 0.12, 0.12, 7.5, 0x30353b, w / 2 - 0.8, 3.75, -0.9, 8); const p = cwp(o, w / 2 - 0.8, -0.9); slabel('GAS\n$1.99', 1.6, 2.0, '#d24a43', '#fff', 60, p[0], 7.0, p[1], o.ry || 0);
      const p2 = cwp(o, 0, -2.7 + 2.5); slabel('ESTACIÓN DE SERVICIO', Math.min(w * 0.6, 6), 0.7, '#1f2a3a', '#ffe28a', 40, p2[0], 5.1, p2[1], o.ry || 0);
      return g;
    }
    // ---- selector ----
    let _lastK = '';
    function cityKind(o) {   // azar ponderado según el ancho del lote; no repite el tipo del vecino
      if (o.tall) { const r = cr(); return r < 0.4 ? 'torre' : r < 0.7 ? 'hotel' : 'apart'; }
      const W = o.w >= 10 ? { hotel: 2, tienda: 3, apart: 3, villa: 2, torre: 2, gas: o.w >= 13 ? 0.6 : 0 } : o.w >= 7 ? { tienda: 3, apart: 3, villa: 2, torre: o.w >= 8 ? 1.5 : 0, casita: 1 } : { casita: 3, tienda: 3, apart: 2 };
      const ks = Object.keys(W).filter((k) => k !== _lastK && W[k] > 0); let t = ks.reduce((q, k) => q + W[k], 0) * cr(), pick = ks[0];
      for (const k of ks) { t -= W[k]; if (t <= 0) { pick = k; break; } }
      return (_lastK = pick);
    }
    function cityBuilding(o) {
      const kind = o.kind || cityKind(o);
      if (!o.noMap) MAPINFO.buildings.push({ x: o.x, z: o.z, ry: o.ry || 0, w: o.w, d: o.d, far: false, ext: !!o.ext });
      const g = ({ hotel: bHotel, villa: (q) => bVilla(q, false), casita: (q) => bVilla(q, true), tienda: bTienda, apart: bApart, torre: bTorre, gas: bGas }[kind] || bTienda)(o);
      addB(g, o.x, o.z); return g;
    }
    const lotBuilding = (o, p) => (cr() < (p === undefined ? 0.78 : p) ? cityBuilding(o) : building(o));   // un lote: edificio nuevo (78 %) o genérico de siempre
    const tallBuilding = (o) => (cr() < 0.6 ? cityBuilding(Object.assign({}, o, { tall: true, ext: true })) : building(o));   // segunda fila: torres, hoteles altos
    // =====================================================================
    //  CALZADA COMPARTIDA (18 m): la calle de inicio y la avenida del frente son LA MISMA calle.
    //  Doble línea amarilla al centro, carriles con rayas, bordes blancos, cordones, cruces con líneas de pare,
    //  tapas de alcantarilla y rejillas. Se dibuja una vez para la calle de inicio y una vez a cada lado de la avenida.
    // =====================================================================
    const rdDashTex = canvasTex(64, 16, (g) => { g.fillStyle = '#e8e8e0'; g.fillRect(0, 5, 36, 6); });
    const rdZebraTex = canvasTex(32, 128, (g, gw, gh) => { g.fillStyle = '#e8e8e0'; for (let y = 0; y < gh; y += 32) g.fillRect(0, y, gw, 16); });
    function roadStrip(XC, LEN, crossXs) {
      const ZC = STREET_ZC;
      const fl = (pw, pd, m, x, y, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), m); q.rotation.x = -Math.PI / 2; if (ry) q.rotation.z = ry; q.position.set(x, y, z); scene.add(q); return q; };
      fl(LEN, 18, Toon.mat(0x353a40), XC, -0.012, ZC);
      const yel = decal(new THREE.MeshBasicMaterial({ color: 0xd9c24a }));
      fl(LEN, 0.2, yel, XC, 0.004, ZC - 0.3); fl(LEN, 0.2, yel, XC, 0.004, ZC + 0.3);
      [ZC - 4.7, ZC + 4.7].forEach((z) => { const t = rdDashTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(LEN / 6, 1); fl(LEN, 0.3, decal(new THREE.MeshBasicMaterial({ map: t, transparent: true })), XC, 0.005, z); });
      const wm = decal(new THREE.MeshBasicMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.85 }));
      [ZC - 8.6, ZC + 8.6].forEach((z) => fl(LEN, 0.15, wm, XC, 0.005, z));                                  // bordes blancos
      [ZC - 9.12, ZC + 9.12].forEach((z) => box(LEN, 0.16, 0.25, 0xcfc6b4, XC, 0.06, z, { t: 0.01 }));       // cordones
      crossXs.forEach((x) => {
        const t = rdZebraTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8);
        fl(3.2, 17.5, decal(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8 })), x, 0.006, ZC);
        fl(0.35, 8.2, wm, x - 2.4, 0.006, ZC + 4.6); fl(0.35, 8.2, wm, x + 2.4, 0.006, ZC - 4.6);            // líneas de pare (cada sentido frena antes del cruce)
      });
      const mhA = decal(new THREE.MeshBasicMaterial({ color: 0x4a4e55 })), mhB = decal(new THREE.MeshBasicMaterial({ color: 0x24272b }));
      for (let x = XC - LEN / 2 + 9, k = 0; x < XC + LEN / 2 - 4; x += 17, k++) {
        const z = ZC + (k % 2 ? 2.5 : -2.5);
        [[0.46, mhA, 0.007], [0.37, mhB, 0.008]].forEach(([r, m, y]) => { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 14), m); c.rotation.x = -Math.PI / 2; c.position.set(x, y, z); scene.add(c); });   // alcantarilla
        [-1, 1].forEach((s) => { const gr = fl(0.9, 0.3, mhB, x + 6, 0.007, ZC + s * 8.45); const bar = fl(0.9, 0.04, mhA, x + 6, 0.008, ZC + s * 8.45); });                                            // rejilla junto al cordón
      }
    }
    // =====================================================================
    //  CIUDAD AMPLIADA AL FRENTE: la calle se abre en una avenida ancha y viva.
    //  El jugador NO puede avanzar (bloque transparente en x = ±45,6); los autos y la gente SÍ siguen de largo.
    // =====================================================================
    {
      const seedKeep = seed;
      let s2 = 4242; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
      const HS = [24, 36, 48, 62], WS = [9, 12, 15], AVD = -(24 + NS) + 30;   // AVD: cuánto se corrió hacia el norte el frente de la avenida
      const PPX = [['SE BUSCA\nPERSONA\nDESAPARECIDA', '#f4f4ee', '#a01818'], ['NO SALGAS\nDE NOCHE', '#d42a2a', '#fff'], ['EVACUACIÓN\nPUNTO C', '#2b3a67', '#f2c230'], ['OFERTA\n2x1', '#2d7d52', '#fff'], ['CONCIERTO\nSÁBADO 9PM', '#ffd36b', '#222']];
      [-1, 1].forEach((sd) => {
        const XC = sd * 102, LEN = 112, FN = -24 - NS, FS = -9.9;   // FN/FS: frente de los edificios norte y sur (igual que en la calle de inicio)
        // la avenida es la MISMA calzada de 18 m de la calle de inicio, con las mismas veredas
        roadStrip(XC, LEN, [60, 95, 130].map((x) => sd * x));
        box(LEN, 0.12, 2.0, 0xd9cdb8, XC, 0.04, -23.0 - NS, { t: 0.01 }); box(LEN, 0.12, 3.5, 0xe8dcc8, XC, 0.04, -13.2, { t: 0.01 });
        // edificios a los dos lados (los cercanos con detalle y letreros, los lejanos más simples)
        for (let x = 47, i = 0; x < 158; i++) {
          const w = WS[Math.floor(r2() * 3)], st = (i * 3 + (sd > 0 ? 1 : 4)) % FAC.length, far = x >= 95;
          building({ x: sd * (x + w / 2), z: FN, w, h: 10 + Math.floor(r2() * 5) * 6, d: 8, style: st, shop: true, name: SHOP_NAMES[(i * 3 + 1) % SHOP_NAMES.length], far, ext: true });
          building({ x: sd * (x + w / 2), z: FS, ry: Math.PI, w, h: 10 + Math.floor(r2() * 5) * 6, d: 12, style: (st + 2) % FAC.length, shop: true, far, ext: true });
          x += w;
        }
        // vida de calle: autos estacionados, basura, árboles, farolas, afiches y bancas
        [[52, 'sedan', 3, 0], [86, 'hatch', 4, 0], [128, 'pickup', 5, 0]].forEach((c) => { const g = buildCar(c[1], CAR_COLORS[c[2]]); g.position.set(sd * c[0], 0, STREET_ZC - 7.9); g.rotation.y = c[3]; scene.add(g); });
        [[76, 'sedan', 0, 0], [118, 'hatch', 2, 0]].forEach((c) => { const g = buildCar(c[1], CAR_COLORS[c[2]]); g.position.set(sd * c[0], 0, STREET_ZC + 7.9); g.rotation.y = c[3]; scene.add(g); });
        [[56, 0x2e6b46], [90, 0x2f4f8f], [122, 0x7a3b2e]].forEach(([x, c]) => { box(2.0, 1.1, 1.0, c, sd * x, 0.65, FN + 0.7, { t: 0.02 }); box(2.08, 0.1, 1.08, 0x22262b, sd * x, 1.25, FN + 0.7, { t: 0.015 }); });
        [[62, FN + 0.8], [93, FN + 1.0], [101, FS - 0.8], [74, FS - 0.8], [125, FS - 0.8], [66, FN + 0.8]].forEach(([x, z]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(sd * x, 0.3, z); bag.scale.y = 0.85; scene.add(bag); solid(sd * x - 0.3, sd * x + 0.3, z - 0.3, z + 0.3); });   // v95: bolsas con colisión
        for (let x = 53, k = 0; x < 150; x += [27, 19, 33, 23][k % 4], k++) {   // v32: antes cada 12 m
          [[FN + 2.2, -1], [FS - 2.0, 1]].forEach(([z]) => { if (k % 2 && z > -12.5) return; const tr = Toon.make(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 8), 0x6b4a2b, 0.04); tr.position.set(sd * x, 1.1, z); addB(tr, sd * x, z); const c = Toon.make(new THREE.SphereGeometry(1.2, 12, 9), k % 5 === 4 ? 0x7d8a3a : 0x3f9a4f, 0.05); c.position.set(sd * x, 3.1, z); addB(c, sd * x, z); });
        }
        for (let x = 54; x < 150; x += 14) { lamp(sd * x, -22.3 - NS, -sd); lamp(sd * (x + 7), -15.1, sd); }
        [1, 2, 3, 4, 5, 6].forEach((k) => { const pp = PPX[k % 5]; label(pp[0], 0.8, 1.0, pp[1], pp[2], 34, sd * (49 + k * 13), 1.6, FN + 0.1, 0); label(pp[0], 0.8, 1.0, pp[1], pp[2], 34, sd * (52 + k * 14), 1.6, FS - 0.1, Math.PI); });
        [66, 100].forEach((x) => { box(1.6, 0.1, 0.5, 0x8a5a2e, sd * x, 0.5, FS - 1.4, { t: 0.015 }); box(1.6, 0.5, 0.08, 0x8a5a2e, sd * x, 0.8, FS - 1.1, { t: 0.015 }); });
        // bloque transparente: el jugador no pasa (los autos y los peatones no lo ven)
        colliders.push({ minX: sd > 0 ? 45.6 : -47.4, maxX: sd > 0 ? 47.4 : -45.6, minZ: -40 - NS, maxZ: -9.9, end: true });
      });
      // más filas de edificios altos al fondo: la ciudad se ve enorme
      [[-40, 14, 62, 190], [-52, 16, 0, 200], [-70, 18, 0, 210], [-92, 20, 0, 220]].forEach(([zr, dd, x0, x1], row) => {
        [-1, 1].forEach((sd) => {
          for (let x = x0, i = 0; x < x1; i++) {
            const w = WS[Math.floor(r2() * 3)] + 1, h = HS[Math.floor(r2() * 4)] + row * 10;
            building({ x: sd * (x + w / 2), z: zr + AVD, w, h, d: dd, style: (i * 5 + row * 2 + (sd > 0 ? 1 : 3)) % FAC.length, far: true, ext: true, sky: true });
            x += w;
          }
        });
      });
      // más tráfico: los autos recorren toda la avenida y siguen de largo
      [[-110, 1, 2, 'sedan'], [75, 1, 6, 'pickup'], [-85, -1, 1, 'hatch', 'C'], [100, -1, 4, 'hatch']].forEach((c) => { const cg = car(c[0], c[1] > 0 ? STREET_ZC + 2.5 : STREET_ZC - 2.5, CAR_COLORS[c[2]], c[1], c[3], !!c[4]); if (c[4]) cg.userData.crashRole = c[4]; });   // v106: el hatch azul 'C' participa del accidente (se clava por atrás)
      seed = seedKeep;
    }
    // v32: se quitaron los 4 árboles de la vereda del frente del súper (tapaban la entrada y la fachada)
    // ---- calle de inicio: calzada, líneas, cruces, árboles, arbustos y afiches ----
    {
      const fl = (pw, pd, m, x, y, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), m); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); scene.add(q); return q; };
      roadStrip(0, 94, [9, -10, 32, -32]);   // misma calzada de 18 m que la avenida del frente
      const ft = (x, z, dead) => {
        MAPINFO.trees.push([x, z, !!dead]);
        const tr = Toon.make(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), 0x6b4a2b, 0.04); tr.position.set(x, 1.1, z); addB(tr, x, z);
        if (!dead) { [[0, 3.1, 0, 1.2], [0.6, 2.7, 0.3, 0.8]].forEach(([dx, y, dz, r]) => { const c = Toon.make(new THREE.SphereGeometry(r, 12, 9), 0x3f9a4f, 0.05); c.position.set(x + dx, y, z + dz); addB(c, x, z); }); }
        else { [[0.5, 0.5], [-0.5, 0.4], [0, -0.6]].forEach(([dx, dz]) => { const br = Toon.make(new THREE.CylinderGeometry(0.04, 0.07, 1.4, 6), 0x4a3320, 0.02); br.position.set(x + dx * 0.6, 2.7, z + dz * 0.6); br.rotation.z = -dx * 0.9; br.rotation.x = dz * 0.9; addB(br, x, z); }); }
        solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35);
      };
      [-41, -27, 30, 43].forEach((x, k) => ft(x, -14.5, k === 1));                 // v32: 4 en vez de 10, irregulares y lejos de la entrada
      [-43, -34, -17.5, 3, 24, 38].forEach((x, k) => ft(x, -22.6 - NS + (k % 2) * 0.5, k === 2));   // v32: 6 en vez de 9, en grupos desparejos
      [-1, 1].forEach((s) => [14, 20, 26, 32, 38, 44].forEach((a, k) => { const b = Toon.make(new THREE.SphereGeometry(0.5, 10, 8), k % 2 ? 0x4e8f3c : 0x6a8f34, 0.04); b.position.set(s * a, 0.45, -12.1); b.scale.set(1.3, 0.8, 1); scene.add(b); solid(s * a - 0.55, s * a + 0.55, -12.5, -11.7); }));   // v95: arbustos con colisión
      const PP = [['SE BUSCA\nPERSONA\nDESAPARECIDA', '#f4f4ee', '#a01818'], ['NO SALGAS\nDE NOCHE', '#d42a2a', '#fff'], ['EVACUACIÓN\nPUNTO C', '#2b3a67', '#f2c230'], ['OFERTA\n2x1', '#2d7d52', '#fff'], ['CONCIERTO\nSÁBADO 9PM', '#ffd36b', '#222']];
      [-43, -29, -22, 14.5, 23, 30, 41].forEach((x, k) => label(PP[k % 5][0], 0.8, 1.0, PP[k % 5][1], PP[k % 5][2], 34, x, 1.6, -10.4, Math.PI));
      [-42, -30, -22, -9, 9, 25, 40].forEach((x, k) => label(PP[(k + 2) % 5][0], 0.8, 1.0, PP[(k + 2) % 5][1], PP[(k + 2) % 5][2], 34, x, 1.6, -23.6 - NS, 0));
    }
    // mobiliario frente al súper: bancas, basureros y parada de bus
    {
      [-5.5, 6].forEach((x) => { box(1.6, 0.1, 0.5, 0x8a5a2e, x, 0.5, -12.4, { t: 0.015 }); box(1.6, 0.5, 0.08, 0x8a5a2e, x, 0.8, -12.12, { t: 0.015 }); [-0.7, 0.7].forEach((dx) => box(0.08, 0.45, 0.45, 0x2b2f35, x + dx, 0.25, -12.4, { t: 0.01 })); solid(x - 0.8, x + 0.8, -12.7, -12.1); });
      [-3.6, 3.8].forEach((x) => { const bin = Toon.make(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 10), 0x2f6b4a, 0.03); bin.position.set(x, 0.4, -12.3); scene.add(bin); solid(x - 0.28, x + 0.28, -12.58, -12.02); });   // v95: cestos con colisión
      const bx0 = -27; box(3.2, 0.1, 1.5, 0x2b3a67, bx0, 2.6, -13.2, { t: 0.02 }); [-1.5, 1.5].forEach((dx) => box(0.08, 2.6, 0.08, 0x2b2f35, bx0 + dx, 1.3, -13.8, { t: 0.01 }));
      box(3.0, 1.6, 0.05, 0x9cc6d8, bx0, 1.5, -13.9, { t: 0.01 }); box(1.8, 0.08, 0.4, 0x8a5a2e, bx0, 0.5, -13.4, { t: 0.015 }); solid(bx0 - 0.9, bx0 + 0.9, -13.7, -13.1);
      label('PARADA\nLÍNEA 14', 0.9, 0.7, '#d42a2a', '#fff', 40, bx0 + 2.0, 2.2, -13.0, 0);
    }
    // tráfico (se mueve) y estacionados (fijos, con colisión) sobre el cordón norte
    car(-24, STREET_ZC + 2.5, CAR_COLORS[0], 1, 'sedan').userData.crashRole = 'A'; car(30, STREET_ZC - 2.5, CAR_COLORS[2], -1, 'van').userData.crashRole = 'B';   // v106: A (sedán rojo) y B (furgoneta amarilla) protagonizan el choque frontal;   // v32: solo 2 en la calle de inicio (antes 3, y pegados al jugador)
    [[-27, 'sedan', 3, 0], [-4.5, 'van', 6, 0], [29, 'hatch', 5, 0]].forEach((p) => {   // v32: 3 estacionados (antes 5)
      const c = buildCar(p[1], CAR_COLORS[p[2]]); c.position.set(p[0], 0, -21.0 - NS); c.rotation.y = p[3]; scene.add(c); solid(p[0] - 2.5, p[0] + 2.5, -22.0 - NS, -20.0 - NS); });
    // v35: nubes planas estilo Minecraft, bien arriba: losas blancas sin textura ni contorno, todas en UNA sola malla
    // (antes eran 9 esferas con contorno a 15-18 m que se veían entre los edificios). Se desplazan lento y el patrón es periódico.
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const cloudG = new THREE.Group(), CELL = 14, PER = 40;
    {
      const hsh = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
      const cg = new THREE.BoxGeometry(CELL, 3.5, CELL);
      for (let i = -50; i < 50; i++) for (let j = -26; j < 14; j++) {
        const ii = ((i % PER) + PER) % PER;
        if (hsh(ii >> 1, j >> 1) * 0.65 + hsh(ii, j) * 0.35 > 0.66) { const m = new THREE.Mesh(cg, cloudMat); m.position.set(i * CELL, 85, j * CELL); cloudG.add(m); }
      }
      mergeStatic(cloudG);
      _sceneAdd(cloudG);
    }

    batchOn = false;
    // ---------- cajas registradoras ----------
    let regScreen = null;   // pantalla de la caja 3 (la historia la actualiza en vivo)
    function pos(x, y, z, ry, num, lines, total) {
      const grp = new THREE.Group();
      // v46: monitor con base apoyada en el mostrador, cuello fino y marco delgado
      const base = Toon.box(0.34, 0.03, 0.24, 0x2b323a, 0.012); base.position.y = -0.61;
      const neck = Toon.box(0.07, 0.5, 0.06, 0x2b323a, 0.012); neck.position.set(0, -0.34, -0.03);
      const body = Toon.box(1, 0.64, 0.07, 0x161c28, 0.025);
      const led = Toon.box(0.05, 0.015, 0.01, 0x4cff7a, 0.004); led.position.set(0.42, -0.305, 0.04);
      const tex = canvasTex(768, 480, () => {});
      // draw({lines:[[nombre,precio]], total:'$ 0', status:'LIBRE', hint:'...', color:'#1f8f4e', btn:'off'|'ready'|'down'})
      const draw = (o) => {
        o = o || {};
        const g = tex.image.getContext('2d'), L = o.lines || [];
        g.setTransform(1.5, 0, 0, 1.5, 0, 0);
        g.fillStyle = '#0f1a30'; g.fillRect(0, 0, 512, 320);
        g.fillStyle = o.color || '#1f8f4e'; g.fillRect(0, 0, 512, 48);
        g.fillStyle = '#fff'; g.font = '36px ' + FONT; g.textAlign = 'left'; g.fillText('CAJA ' + num, 18, 37);
        g.font = '22px ' + FONT; g.textAlign = 'right'; g.fillText(o.status || 'LIBRE', 494, 34);
        if (!L.length) { g.fillStyle = '#7f93b8'; g.font = '26px ' + FONT; g.textAlign = 'center'; g.fillText(o.hint || 'ESPERANDO CLIENTE', 256, 134); }
        L.slice(-4).forEach((l, i) => {
          const yy = 86 + i * 34;
          g.font = '25px ' + FONT; g.fillStyle = '#e8eefc'; g.textAlign = 'left'; g.fillText(l[0], 22, yy);
          g.fillStyle = '#9bf0b8'; g.textAlign = 'right'; g.fillText(l[1], 490, yy);
          g.fillStyle = '#1c2a47'; g.fillRect(22, yy + 8, 468, 2);
        });
        g.fillStyle = '#0a1122'; g.fillRect(0, 214, 512, 106);
        g.fillStyle = '#8fa3c7'; g.font = '20px ' + FONT; g.textAlign = 'left'; g.fillText('TOTAL', 22, 244);
        g.fillStyle = '#ffe45c'; g.font = '46px ' + FONT; g.fillText(o.total || '$ 0', 22, 296);
        if (o.btn) {   // botón COBRAR dibujado en la pantalla
          const bx = 282, by = 230, bw = 214, bh = 76, r = 14;
          const st = { off: ['#2b3548', '#66758f', 'COBRAR'], ready: ['#22b35e', '#ffffff', 'COBRAR'], down: ['#14693a', '#c9ffd9', '✓ LISTO'] }[o.btn] || ['#2b3548', '#66758f', 'COBRAR'];
          g.beginPath(); g.moveTo(bx + r, by); g.lineTo(bx + bw - r, by); g.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
          g.lineTo(bx + bw, by + bh - r); g.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh); g.lineTo(bx + r, by + bh);
          g.quadraticCurveTo(bx, by + bh, bx, by + bh - r); g.lineTo(bx, by + r); g.quadraticCurveTo(bx, by, bx + r, by); g.closePath();
          g.fillStyle = st[0]; g.fill();
          if (o.btn === 'ready') { g.lineWidth = 5; g.strokeStyle = '#ffe45c'; g.stroke(); }
          g.fillStyle = st[1]; g.font = '40px ' + FONT; g.textAlign = 'center'; g.fillText(st[2], bx + bw / 2, by + 52);
        }
        tex.needsUpdate = true;
      };
      draw({ lines, total, status: 'LIBRE', color: '#4a5568' });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.575), new THREE.MeshBasicMaterial({ map: tex }));
      scr.position.set(0, 0.01, 0.038);
      grp.add(base, neck, body, led, scr);
      grp.position.set(x, y, z); grp.rotation.y = ry;
      scene.add(grp);
      return { draw };
    }
    const beltTex = canvasTex(64, 64, (g) => {
      g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#3a3a42';
      for (let i = 0; i < 64; i += 16) g.fillRect(i, 0, 8, 64);
    });
    beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(6, 1);

    function lane(x, num, main) {
      box(4.4, 0.9, 1.2, 0x1f8f4e, x, 0.45, 0, { solid: true, t: 0.04 });
      ao(x, 0, 4.5, 1.3);
      box(4.5, 0.05, 1.3, 0xf4f4f4, x, 0.9, 0, { t: 0.02 });                  // tapa blanca del mueble
      const belt = Toon.makeMulti(new THREE.BoxGeometry(2.6, 0.07, 0.9),
        [Toon.mat(0x1a1a1f), Toon.mat(0x1a1a1f), Toon.mat(0xffffff, beltTex), Toon.mat(0x1a1a1f), Toon.mat(0x1a1a1f), Toon.mat(0x1a1a1f)], 0.015);
      belt.position.set(x - 0.7, 0.93, 0); scene.add(belt);
      // v46 · puesto de caja rediseñado
      box(2.6, 0.045, 0.04, 0xaab3bd, x - 0.7, 0.99, 0.47, { t: 0.01 });        // guías de la cinta
      box(2.6, 0.045, 0.04, 0xaab3bd, x - 0.7, 0.99, -0.47, { t: 0.01 });
      box(0.06, 0.2, 0.92, 0xdfe3e8, x - 2.0, 1.02, 0, { t: 0.012 });           // tope de la cinta
      box(0.05, 0.1, 0.9, 0xf2c230, x - 0.2, 0.97, 0, { t: 0.008 });            // separador de compras
      box(4.5, 0.03, 0.05, 0xf2c230, x, 0.93, 0.65, { t: 0.006 });              // borde amarillo del mostrador
      box(0.52, 0.04, 0.46, 0x2c333b, x + 0.85, 0.955, 0.05, { t: 0.012 });     // escáner: base
      box(0.34, 0.012, 0.2, 0x1c4e73, x + 0.85, 0.979, 0.05, { t: 0.004 });     //   vidrio
      box(0.3, 0.006, 0.014, 0xff2e2e, x + 0.85, 0.987, 0.05, { t: 0.002 });    //   línea láser
      box(0.04, 0.02, 0.04, 0x4cff7a, x + 0.66, 0.985, 0.24, { t: 0.003 });     //   luz verde
      box(0.17, 0.045, 0.27, 0x20262d, x + 1.05, 0.95, 0.44, { t: 0.012 });     // posnet: cuerpo
      box(0.12, 0.008, 0.07, 0x6fe0a0, x + 1.05, 0.977, 0.37, { t: 0.003 });    //   pantallita
      box(0.1, 0.008, 0.1, 0x5b6672, x + 1.05, 0.977, 0.49, { t: 0.003 });      //   teclado
      box(0.42, 0.06, 0.32, 0x2d3540, x + 1.5, 0.955, 0.18, { t: 0.014 });      // cajón de dinero
      box(0.3, 0.012, 0.04, 0x9aa4ae, x + 1.5, 0.99, 0.34, { t: 0.004 });       //   manija
      // soporte con bolsa de papel (donde Fede embolsa lo cobrado)
      box(0.4, 0.02, 0.34, 0x3a4048, x + 2.0, 0.935, 0.15, { t: 0.008 });
      box(0.36, 0.34, 0.26, 0xd9b27c, x + 2.0, 1.105, 0.15, { t: 0.016 });
      box(0.3, 0.012, 0.2, 0x2b2118, x + 2.0, 1.277, 0.15, { t: 0.003 });
      box(0.02, 0.44, 0.02, 0x9aa4ae, x + 1.8, 1.15, 0.0, { t: 0.006 });
      box(0.02, 0.44, 0.02, 0x9aa4ae, x + 2.2, 1.15, 0.0, { t: 0.006 });
      box(0.42, 0.02, 0.02, 0x9aa4ae, x + 2.0, 1.37, 0.0, { t: 0.006 });
      // franja amarilla de espera en el piso
      box(4.2, 0.012, 0.12, 0xf2c230, x, 0.008, -1.0, { t: 0 });
      // caramelera frente a la caja
      // v78: exhibidor real (antes una caja maciza que tapaba los productos): fondo + laterales + 3 repisas donde apoyan (y = 0.1, 0.38, 0.62)
      solid(x + 1.2 - 0.5, x + 1.2 + 0.5, -1.04, -0.76);
      box(1.0, 0.9, 0.06, 0x2f6fd6, x + 1.2, 0.45, -0.79, { t: 0.02 });
      [-0.5, 0.5].forEach((dx) => box(0.03, 0.9, 0.28, 0x2f6fd6, x + 1.2 + dx, 0.45, -0.9, { t: 0.015 }));
      [0.1, 0.38, 0.62].forEach((yy) => box(0.97, 0.03, 0.26, 0x2f6fd6, x + 1.2, yy - 0.015, -0.9, { t: 0.015 }));
      const cand = ['jabon', 'manteca', 'galletitas'];
      [0.1, 0.38, 0.62].forEach((y, i) => {
        for (let k = 0; k < 4; k++) {
          const t = cand[(i + k) % 3], s = Products.size(t);
          if (s.h > 0.2) continue;
          const p = stat(t);
          p.position.set(x + 1.2 - 0.34 + k * 0.23, y, -0.9 - 0.14 + s.d / 2 + 0.01);
          p.rotation.y = Math.PI;
        }
      });
      hang('CAJA ' + num, 'CAJA ' + num, 1.5, x, 3.35, 0.4, 0, '#1f8f4e', '#f2c230');
      if (main) {
        regScreen = pos(x + 1.5, 1.55, -0.3, -0.35, 3, [], '$ 0');
        regScreen.draw({ status: 'LIBRE', color: '#1f8f4e' });
        surfaces.push({ minX: x - 2, maxX: x + 0.6, minZ: -0.45, maxZ: 0.45, y: 0.965 });
      } else {
        pos(x + 1.5, 1.55, -0.3, -0.35, num, [], '$ 0').draw({ status: 'CERRADA', color: '#4a5568', hint: 'CAJA CERRADA' });
        // compras de los clientes en la cinta
        const pool = ['galletitas', 'leche', 'cereal', 'yogur', 'aceite', 'jugo'];
        for (let k = 0; k < 3; k++) {
          const t = pool[Math.floor(rnd() * pool.length)];
          const p = stat(t);
          p.position.set(x - 1.6 + k * 0.6, 0.965, (rnd() - 0.5) * 0.3);
          p.rotation.y = (rnd() - 0.5) * 1.2;
        }
      }
    }
    lane(0, 3, true);
    lane(-7.5, 1, false);
    lane(7.5, 2, false);

    // productos agarrables sobre la cinta de la caja 3
    function item(type, name, px, ry) {
      const m = Products.item(type, name);
      m.position.set(px, 0.965 + m.userData.half, 0);
      m.rotation.y = ry;
      scene.add(m);
      items.push(m);
    }
    // (v45) la cinta de la caja 3 empieza vacía: cada cliente pone sus productos (ver story.js, fila de clientes)

    // ---------- góndolas con productos ----------
    batchOn = true;   // v33: desde acá hasta el reloj todo es estático (se fusiona)
    const TOPS = [0.18, 0.575, 1.125, 1.675];
    const LIM = [0.33, 0.49, 0.49, 0.49];            // altura máxima por nivel
    // llena un estante con tandas de productos del mismo tipo
    function stockShelf(cx, cz, len, side, top, lim, pool, front, gap) {   // gap: {a,b} tramo (relativo al centro) ocupado por un poste
      let cur = -len / 2 + 0.18, tries = 0;
      while (cur < len / 2 - 0.1) {
        const type = pool[Math.floor(rnd() * pool.length)];
        const sz = Products.size(type);
        if (sz.h > lim) { if (++tries > 60) return; continue; }
        const run = 1 + Math.floor(rnd() * 2);
        for (let i = 0; i < run; i++) {
          if (gap && cur + sz.w > gap.a && cur < gap.b) cur = gap.b;   // v76: salta el poste central
          if (cur + sz.w > len / 2 - 0.08) return;
          const p = stat(type);
          p.position.set(cx + cur + sz.w / 2, top, cz + side * (front - sz.d / 2 - 0.02));
          p.rotation.y = side > 0 ? 0 : Math.PI;
          cur += sz.w + 0.012;
        }
      }
    }
    function stockSide(cx, cz, len, side, pool, front, gap) {
      TOPS.forEach((top, i) => stockShelf(cx, cz, len, side, top, LIM[i], pool, front, gap));
      // Sin etiquetas de precio: góndolas limpias, solo productos y categorías.
    }
    // sides: { '1': [texto, pool], '-1': [texto, pool] }
    function gondola(cx, cz, len, sides) {
      const D = 0.9;
      ao(cx, cz, len + 0.1, D);
      box(len, 0.18, D, 0x2f6fd6, cx, 0.09, cz, { solid: true, t: 0.02 });             // zócalo
      box(len, 2.17, 0.06, 0xffe8b3, cx, 1.185, cz, { t: 0.015 });                      // panel trasero
      [0.55, 1.1, 1.65].forEach((y) => box(len, 0.05, D - 0.02, 0x2f6fd6, cx, y, cz, { t: 0.012 }));
      [-len / 2, len / 2].forEach((dx) => box(0.08, 2.27, D + 0.02, 0x2f6fd6, cx + dx, 1.135, cz, { t: 0.02 }));   // v95: llegan hasta 2.27, 2 cm dentro de la cabecera (2.25): sin rendija   // v76: 2.2 (antes 2.3) → no coincide con la cabecera
      box(len + 0.08, 0.3, D + 0.05, 0xf28c28, cx, 2.4, cz, { t: 0.03 });             // cabecera naranja
      [1, -1].forEach((s) => {
        const [txt, pool] = sides[s];
        stockSide(cx, cz, len, s, pool, D / 2 - 0.02);
        label(txt, 2.0, 0.25, '#fff3d6', '#c2410c', 42, cx, 2.4, cz + s * (D / 2 + 0.04), s > 0 ? 0 : Math.PI);
      });
      hang(sides[-1][0], sides[1][0], 1.9, cx, 3.35, cz, 0);
    }
    const LIMP = ['detergente', 'lavandina', 'jabon', 'papel'];
    const ALM = ['yerba', 'arroz', 'aceite', 'fideos', 'cereal'];
    const CONS = ['lata', 'atun', 'choclo', 'lata'];
    const DULCE = ['galletitas', 'cereal', 'jugo', 'galletitas'];
    const BEB = ['gaseosa', 'agua', 'jugo', 'gaseosa'];

    gondola(-5.75, 5.0, 5.7, { '-1': ['LIMPIEZA', LIMP], '1': ['CONSERVAS', CONS] });
    gondola(5.75, 5.0, 5.7, { '-1': ['ALMACÉN', ALM], '1': ['PASTAS Y ARROZ', ['fideos', 'arroz', 'fideos']] });
    gondola(-5.75, 8.0, 5.7, { '-1': ['GALLETITAS Y DULCES', DULCE], '1': ['CAFÉ Y CEREALES', ['yerba', 'cereal', 'galletitas']] });
    gondola(5.75, 8.0, 5.7, { '-1': ['JUGOS Y LÁCTEOS', ['jugo', 'leche', 'yogur']], '1': ['ACEITES Y LATAS', ['aceite', 'lata', 'atun', 'choclo']] });

    // cabeceras de góndola (promos) en los extremos que dan al pasillo central
    function endcap(x, z, type, rot) {
      box(0.95, 0.14, 0.95, 0xb5834a, x, 0.07, z, { solid: true, t: 0.02 });
      ao(x, z, 0.95, 0.95);
      const sz = Products.size(type), dir = rot > 0 ? 1 : -1;      // dir: hacia dónde mira el frente (±X)
      // El ancho del producto corre a lo largo de Z y su fondo a lo largo de X: se acomoda en grilla exacta
      const nz = Math.max(1, Math.floor(0.86 / (sz.w + 0.012)));
      const nx = Math.max(1, Math.min(3, Math.floor(0.86 / (sz.d + 0.012))));
      const nl = Math.max(1, Math.min(4, Math.floor(1.05 / sz.h)));
      const rowW = nz * (sz.w + 0.012);
      for (let lv = 0; lv < nl; lv++) for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
        const p = stat(type);
        p.position.set(x + dir * (0.43 - sz.d / 2 - ix * (sz.d + 0.012)), 0.14 + lv * sz.h, z - rowW / 2 + (iz + 0.5) * (sz.w + 0.012));
        p.rotation.y = rot;
      }
      // cartel de oferta sobre un palito, en el borde de atrás (no se mete entre los productos)
      box(0.04, 1.3, 0.04, 0x222222, x - dir * 0.43, 0.8, z, { t: 0.01 });
      label('¡OFERTA!', 0.9, 0.3, '#d42a2a', '#fff', 46, x - dir * 0.41, 1.5, z, rot);
    }
    endcap(-2.35, 5.0, 'cereal', Math.PI / 2);
    endcap(2.35, 5.0, 'yerba', -Math.PI / 2);
    endcap(-2.35, 8.0, 'aceite', Math.PI / 2);
    endcap(2.35, 8.0, 'gaseosa', -Math.PI / 2);

    // estantería contra la pared del fondo (bebidas): dos tramos y, en el medio, la puerta de la bodega
    const WD = 0.7;
    [-6.05, 6.05].forEach((cx) => {
      const len = 9.9;
      box(len, 0.18, WD, 0x2f6fd6, cx, 0.09, 10.45, { solid: true, t: 0.02 });
      ao(cx, 10.45, len, WD);
      box(len, 2.1, 0.06, 0xffe8b3, cx, 1.15, 10.765, { t: 0.015 });   // v78: 5 mm hacia adelante (coplanar con el zócalo de la pared)
      [0.55, 1.1, 1.65].forEach((y) => box(len, 0.05, WD - 0.02, 0x2f6fd6, cx, y, 10.45, { t: 0.012 }));
      [-len / 2, 0, len / 2].forEach((dx) => box(0.08, 2.2, WD + 0.02, 0x2f6fd6, cx + dx, 1.1, 10.45, { t: 0.02 }));
      box(len + 0.08, 0.3, WD + 0.05, 0xf28c28, cx, 2.4, 10.45, { t: 0.03 });
      stockSide(cx, 10.45, len - 0.1, -1, BEB, WD / 2 - 0.02, { a: -0.06, b: 0.06 });
      label('BEBIDAS', 3, 0.3, '#fff3d6', '#c2410c', 52, cx, 2.4, 10.45 - (WD + 0.05) / 2 - 0.02, Math.PI);
    });

    // v32: la isla de ofertas del centro del fondo se QUITÓ: tapaba el pasillo que lleva a la puerta de la bodega.
    // Ahora el pasillo central (x -1.9..1.9) llega libre hasta la puerta, con zona rayada en el piso y cartel colgante.
    (function bodegaAccess() {
      const tex = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1a1a1a';
        for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + 16, h); g.lineTo(i + 16 + h, 0); g.lineTo(i + h, 0); g.fill(); }
        g.clearRect(22, 22, w - 44, h - 44);
      });
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), decal(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85 })));
      fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.007, 9.45); scene.add(fl);
      hang('BODEGA ▲ SOLO PERSONAL', 'BODEGA ▲ SOLO PERSONAL', 2.4, 0, 3.3, 7.2, 0, '#2b3a67', '#f2c230');
    })();

    // pirámide de latas en la entrada
    (function pyramid() {
      const px = 0, pz = -4.9;
      box(2.4, 0.12, 1.1, 0xb5834a, px, 0.06, pz, { solid: true, t: 0.02 });
      ao(px, pz, 2.4, 1.1);
      const types = ['lata', 'choclo', 'atun'];
      // v85: tres pirámides repartidas sobre la tarima (antes una sola, chica, en el centro de una tarima enorme)
      [-0.75, 0, 0.75].forEach((ox, pi) => {
        for (let row = 0; row < 4; row++) {
          const n = 4 - row, t = types[(row + pi) % 3];
          for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
            const p = stat(t);
            p.position.set(px + ox + (i - (n - 1) / 2) * 0.095, 0.12 + row * 0.1, pz - 0.2 + j * 0.4);
          }
        }
      });
      // v85: cartel más chico y más bajo (ya no tapa la vista de las cajas) y el poste termina DEBAJO del cartel (antes lo cruzaba por delante del texto)
      label('LATAS\n2x1', 0.9, 0.55, '#f28c28', '#fff', 40, px, 1.0, pz + 0.02, 0);
      label('LATAS\n2x1', 0.9, 0.55, '#f28c28', '#fff', 40, px, 1.0, pz - 0.02, Math.PI);   // v87: separados 4 cm (coplanares: el de atrás se veía espejado encima)
      box(0.05, 0.62, 0.05, 0x222222, px, 0.43, pz, { t: 0.01 });
    })();

    // ---------- heladera de lácteos (pared izquierda) ----------
    (function fridge() {
      const x0 = -11.7, z0 = -8.4, z1 = -0.6, zc = (z0 + z1) / 2, L = z1 - z0;
      box(0.08, 2.4, L, 0xcfefff, x0, 1.2, zc, { t: 0.02 });                       // fondo
      box(0.98, 0.18, L, 0x2f6fd6, x0 + 0.5, 0.09, zc, { t: 0.02 });   // v77: 2 cm menos que los laterales (evita caras coplanares)
      box(1.05, 0.2, L + 0.1, 0x2f6fd6, x0 + 0.5, 2.5, zc, { t: 0.03 });
      [z0, z1].forEach((z) => box(1.0, 2.4, 0.08, 0xcfefff, x0 + 0.5, 1.2, z, { t: 0.02 }));
      const shelves = [0.5, 1.0, 1.5, 2.0];
      shelves.forEach((y) => box(0.9, 0.04, L, 0xe8f4ff, x0 + 0.5, y, zc, { t: 0.01 }));
      const pool = ['leche', 'yogur', 'queso', 'manteca', 'jugo', 'leche'];
      [0.2, ...shelves.map((y) => y + 0.02)].forEach((top, lv) => {
        let z = z0 + 0.15, tries = 0;
        while (z < z1 - 0.15 && tries < 80) {
          const t = pool[Math.floor(rnd() * pool.length)], sz = Products.size(t);
          if (sz.h > 0.44 || (lv === 0 && sz.h > 0.3)) { tries++; continue; }
          if (z + sz.w > z1 - 0.12) { tries += 20; continue; }     // no entra: probamos otro tipo (y cortamos pronto)
          for (let i = 0, run = 2 + Math.floor(rnd() * 4); i < run; i++) {
            if (z + sz.w > z1 - 0.12) break;
            const p = stat(t);
            p.position.set(x0 + 0.04 + 0.06 + sz.d / 2, top, z + sz.w / 2);
            p.rotation.y = Math.PI / 2;
            z += sz.w + 0.012;
          }
        }
      });
      // puertas de vidrio con manijas
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.2),
        new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide }));
      gl.rotation.y = Math.PI / 2; gl.position.set(x0 + 0.98, 1.2, zc);
      scene.add(gl);
      for (let z = z0; z <= z1 + 0.01; z += L / 4) {
        box(0.05, 2.3, 0.05, 0x333c4a, x0 + 0.98, 1.2, z, { t: 0.01 });
        if (z < z1 - 0.1) box(0.03, 0.5, 0.03, 0x888888, x0 + 0.99, 1.2, z + L / 8, { t: 0.008 });
      }
      solid(x0 - 0.05, x0 + 1.05, z0 - 0.05, z1 + 0.05);
      ao(x0 + 0.5, zc, 1.05, L + 0.1);
      label('LÁCTEOS', 2.2, 0.55, '#2f6fd6', '#fff', 66, x0 + 1.05, 2.5, zc, Math.PI / 2);
    })();

    // ---------- fiambrería y carnicería (mostrador contra la pared izquierda, al fondo) ----------
    (function deli() {
      const cx = -10.55, z0 = 3.4, z1 = 9.0, zc = (z0 + z1) / 2, L = z1 - z0, zm = 6.3;   // zm: divisoria fiambres | carnes
      const fx = cx + 0.12;                                                              // eje de la vitrina
      box(0.9, 1.0, L, 0xf4f4f4, cx, 0.5, zc, { solid: true, t: 0.03 });
      ao(cx, zc, 1.0, L + 0.1);
      solid(-11.9, -10.1, 3.3, 9.1);                                                    // nadie pasa detrás del mostrador
      box(0.95, 0.12, L + 0.05, 0x1f8f4e, cx, 0.06, zc, { t: 0.02 });
      box(1.0, 0.05, L + 0.1, 0xb5834a, cx, 1.025, zc, { t: 0.02 });

      // vitrina de vidrio: marcos + divisoria
      const vit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, L - 0.2),
        new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.16, depthWrite: false }));
      vit.position.set(fx, 1.26, zc); scene.add(vit);
      [z0 + 0.02, zm, z1 - 0.02].forEach((z) => box(0.64, 0.46, 0.04, 0x555555, fx, 1.26, z, { t: 0.01 }));   // v78: marcos de los extremos fuera de las bandejas (antes cortaban la bandeja y el pollo)
      box(0.64, 0.04, L - 0.1, 0x555555, fx, 1.49, zc, { t: 0.01 });

      // bandejas y comida
      const US = new THREE.SphereGeometry(1, 14, 10);
      const blob = (col, rx, ry, rz, x, y, z) => {
        const m = Toon.make(US, col, 0.012 / ((rx + ry + rz) / 3));
        m.scale.set(rx, ry, rz); m.position.set(x, y, z); scene.add(m); return m;
      };
      const cyl = (col, r, h, x, y, z, rx = 0, rz = 0, t = 0.012) => {
        const m = Toon.make(new THREE.CylinderGeometry(r, r, h, 16), col, t);
        m.rotation.set(rx, 0, rz); m.position.set(x, y, z); scene.add(m); return m;
      };
      const TY = 1.075;                                                                  // plano de las bandejas
      const slots = [3.9, 4.85, 5.8, 6.75, 7.65, 8.55];
      slots.forEach((z) => box(0.58, 0.025, 0.8, 0xe8eef5, fx, TY - 0.0125, z, { t: 0.01 }));
      // 1) jamón cocido: pieza grande rosada + fetas apiladas
      blob(0xf0a0a8, 0.2, 0.11, 0.3, fx, TY + 0.11, slots[0] - 0.05);
      blob(0xfff0e0, 0.18, 0.012, 0.28, fx, TY + 0.2, slots[0] - 0.05);
      for (let i = 0; i < 3; i++) box(0.22, 0.02, 0.16, 0xf6b5bb, fx + 0.12, TY + 0.012 + i * 0.022, slots[0] + 0.3, { t: 0.006 });
      // 2) quesos: dos ruedas con agujeros
      [[0.17, 0.12, -0.2], [0.12, 0.09, 0.22]].forEach(([r, h, dz]) => {
        cyl(0xffd84d, r, h, fx, TY + h / 2, slots[1] + dz);
        [[-0.05, 0.03], [0.06, -0.04], [0.02, 0.07]].forEach(([ox, oz]) => blob(0xe3b422, 0.022, 0.006, 0.022, fx + ox * r / 0.17, TY + h + 0.003, slots[1] + dz + oz * r / 0.17));
      });
      // 3) salames
      [[-0.07, 0.05], [0.07, 0.05], [0, 0.145]].forEach(([ox, oy]) => {
        cyl(0xa5392f, 0.05, 0.56, fx + ox, TY + oy, slots[2], Math.PI / 2, 0);
        cyl(0xf0e6d2, 0.052, 0.03, fx + ox, TY + oy, slots[2] - 0.12, Math.PI / 2, 0, 0.004);
      });
      // 4) bifes (carnicería)
      [[-0.06, -0.2], [0.08, -0.02], [-0.04, 0.2]].forEach(([ox, oz], i) => {
        blob(0xc8323c, 0.17, 0.03, 0.11, fx + ox, TY + 0.03 + (i === 1 ? 0.045 : 0), slots[3] + oz);
        blob(0xfff0e0, 0.17, 0.012, 0.022, fx + ox, TY + 0.052 + (i === 1 ? 0.045 : 0), slots[3] + oz - 0.085);
      });
      // 5) chorizos
      for (let i = 0; i < 5; i++) {   // v78: 3 abajo y 2 encima en los huecos (antes se atravesaban entre sí)
        cyl(0xb5452f, 0.035, 0.24, fx, TY + 0.035 + (i > 2 ? 0.062 : 0), slots[4] - 0.25 + (i % 3) * 0.25 + (i > 2 ? 0.125 : 0), 0, Math.PI / 2);
      }
      // 6) pollos
      [-0.2, 0.2].forEach((dz) => {
        blob(0xf1c27d, 0.14, 0.1, 0.17, fx, TY + 0.1, slots[5] + dz);
        [-1, 1].forEach((sd) => blob(0xe8b06a, 0.04, 0.045, 0.08, fx + sd * 0.14, TY + 0.1, slots[5] + dz));
      });

      // carteles de precio en el frente del mostrador
      const price = ['JAMÓN COCIDO\n$8.900 kg', 'QUESO BARRA\n$7.500 kg', 'SALAME\n$9.200 kg', 'BIFE CHORIZO\n$9.990 kg', 'CHORIZOS\n$5.500 kg', 'POLLO ENTERO\n$3.200 kg'];
      price.forEach((t, i) => label(t, 0.9, 0.42, '#fff6a8', '#d42a2a', 36, cx + 0.46, 0.62, slots[i], Math.PI / 2));

      // balanza y caja
      box(0.3, 0.1, 0.34, 0xdddddd, -10.92, 1.1, z0 + 0.3, { t: 0.015 });
      box(0.3, 0.28, 0.06, 0x16213a, -10.92, 1.3, z0 + 0.3, { t: 0.015 });

      // riel con jamones crudos, salames y chorizos colgando
      const RX = -11.2, RY = 3.2;
      box(0.05, 0.05, L - 0.3, 0x555b66, RX, RY, zc, { t: 0.01 });
      [z0 + 0.2, z1 - 0.2].forEach((z) => {
        const r = Toon.make(new THREE.CylinderGeometry(0.015, 0.015, 5.55 - RY, 6), 0x222222, 0.008);
        r.position.set(RX, RY + (5.55 - RY) / 2, z); scene.add(r);
      });
      const hamGeo = Toon.lathe([[0, 0], [0.025, 0.005], [0.03, 0.06], [0.05, 0.12], [0.085, 0.22], [0.125, 0.34], [0.15, 0.46], [0.15, 0.56], [0.12, 0.64], [0.06, 0.68], [0, 0.69]], 12);
      [3.95, 4.5, 5.05, 5.6, 6.1].forEach((z, i) => {
        const h = Toon.make(hamGeo, i % 2 ? 0x8e3b2c : 0x9d4733, 0.015);
        h.scale.set(1, 1, 0.82); h.rotation.y = 0.4 * i;
        h.position.set(RX, RY - 0.12 - 0.69, z); scene.add(h);
        box(0.012, 0.12, 0.012, 0x8a6a4a, RX, RY - 0.06, z, { t: 0 });
        box(0.07, 0.03, 0.07, 0x2a1c12, RX, RY - 0.12 - 0.69, z, { t: 0.005 });          // pezuña
      });
      [4.225, 4.775, 5.325, 5.85].forEach((z) => {
        cyl(0xa5392f, 0.045, 0.4, RX, RY - 0.25, z, 0, 0);
        box(0.012, 0.1, 0.012, 0x8a6a4a, RX, RY - 0.03, z, { t: 0 });
      });
      [6.8, 7.4, 8.0, 8.6].forEach((z) => {                                              // collares de chorizos
        for (let k = 0; k < 4; k++) cyl(0xb5452f, 0.036, 0.16, RX + (k % 2 ? 0.02 : -0.02), RY - 0.14 - k * 0.17, z, 0, 0, 0.01);
        box(0.012, 0.1, 0.012, 0x8a6a4a, RX, RY - 0.03, z, { t: 0 });
      });

      // carteles colgantes (un solo cartel con frente y dorso, ya no se pisan y ya no se ve espejado)
      hang('FIAMBRERÍA', 'FIAMBRERÍA', 2.6, cx + 0.2, 3.7, 4.9, Math.PI / 2, '#d42a2a', '#fff');
      hang('CARNICERÍA', 'CARNICERÍA', 2.4, cx + 0.2, 3.7, 7.7, Math.PI / 2, '#8b1a1a', '#fff');
      // pizarras de precios en la pared
      label('FIAMBRES x KG\nJAMÓN COCIDO $8.900\nQUESO BARRA $7.500\nSALAME $9.200\nMORTADELA $4.800', 1.5, 1.1, '#2b3a67', '#fff', 30, -11.73, 1.65, 4.3, Math.PI / 2);
      label('CARNES x KG\nBIFE CHORIZO $9.990\nASADO $7.900\nCHORIZO $5.500\nPOLLO $3.200', 1.5, 1.1, '#8b1a1a', '#fff', 30, -11.73, 1.65, 8.1, Math.PI / 2);
    })();

    // ---------- frutas y verduras (derecha) ----------
    (function produce() {
      const x = 9.7;
      const kinds = [
        { z: -7.0, col: 0xe05a5a, r: 0.13, name: 'MANZANAS', price: '$890' },
        { z: -5.4, col: 0xf28c28, r: 0.14, name: 'NARANJAS', price: '$650' },
        { z: -3.8, col: 0x4cc15c, r: 0.15, name: 'LECHUGA', price: '$490' },
      ];
      kinds.forEach((k) => {
        box(1.3, 0.5, 1.3, 0xb5651d, x, 0.25, k.z, { solid: true, t: 0.03 });
        ao(x, k.z, 1.36, 1.36);
        box(1.36, 0.06, 1.36, 0x8a4b12, x, 0.52, k.z, { t: 0.02 });
        // tablón inclinado de exhibición
        const board = box(1.2, 0.04, 1.2, 0x8a4b12, x, 0.57, k.z, { t: 0.015 });   // v77: apoyado sobre la tapa (antes flotaba 5 cm)
        board.rotation.z = 0;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
          const s = Toon.make(new THREE.SphereGeometry(Math.min(k.r, 0.14), 10, 8), k.col, 0.012);   // v95: radio <= 0.14 (separación 0.3): ya no se pisan
          const sy = k.name === 'LECHUGA' ? 0.8 : 1;   // v77: cada fruta apoya sobre el tablón (tope y=0.59), sin flotar
          s.position.set(x - 0.45 + a * 0.3 + (b % 2) * 0.05, 0.585 + Math.min(k.r, 0.14) * sy + (a + b) % 2 * 0.012, k.z - 0.45 + b * 0.3);
          if (k.name === 'LECHUGA') s.scale.set(1, 0.8, 1);
          scene.add(s);
        }
        label(k.name + '\n' + k.price, 1.0, 0.5, '#fff6a8', '#d42a2a', 44, x - 0.69, 0.9, k.z, -Math.PI / 2);
      });
      label('FRUTAS Y VERDURAS', 2.6, 0.55, '#4cc15c', '#fff', 56, x, 2.2, -5.4, -Math.PI / 2);
      box(0.06, 1.4, 0.06, 0x222222, x, 1.2, -6.2, { t: 0.01 });   // v77: entre dos cajones (antes atravesaba las naranjas); v88: termina debajo del cartel (y 1,9), ya no cruza el texto
    })();

    // ---------- v32: secciones nuevas del súper (todas contra las paredes: no tocan el pasillo central ni la puerta de la bodega) ----------
    // PANADERÍA (pared derecha, al fondo)
    (function bakery() {
      const x = 11.6, z0 = 4.3, z1 = 9.3, zc = (z0 + z1) / 2, L = z1 - z0;
      box(0.06, 2.3, L, 0xf3dfb2, 11.95, 1.2, zc, { t: 0.015 });
      ao(x, zc, 0.9, L + 0.1);
      box(0.8, 0.14, L, 0x8a5a2e, x, 0.07, zc, { solid: true, t: 0.02 });
      [0.5, 1.0, 1.5].forEach((y) => box(0.72, 0.05, L, 0x8a5a2e, x, y, zc, { t: 0.012 }));
      [z0, z1].forEach((z) => box(0.78, 2.3, 0.08, 0x6b4423, x, 1.15, z, { t: 0.02 }));   // v77: divisores girados 90° (antes cortaban los panes) y sin el del medio
      box(0.84, 0.3, L + 0.1, 0xd98a3a, x, 2.4, zc, { t: 0.03 });
      label('PANADERÍA', 2.2, 0.3, '#fff3d6', '#9a4a10', 52, x - 0.43, 2.4, zc, -Math.PI / 2);
      const BR = [0xd9a05a, 0xc2803a, 0xe8c27a];
      [0.525, 1.025, 1.525].forEach((y, r) => {
        for (let z = z0 + 0.35, k = 0; z < z1 - 0.2; z += 0.52, k++) {
          if ((k + r) % 3 === 2) { box(0.6, 0.1, 0.2, BR[(k + r) % 3], x, y + 0.075, z - 0.1, { t: 0.006 }); box(0.6, 0.1, 0.2, BR[(k + r + 1) % 3], x, y + 0.075, z + 0.14, { t: 0.006 }); }   // baguettes
          else box(0.42, 0.16, 0.38, BR[(k + r) % 3], x, y + 0.105, z, { t: 0.006 });                                                                                               // panes
        }
      });
      solid(11.15, 12.0, z0 - 0.1, z1 + 0.1);
    })();
    // CONGELADOS Y HIELO (pared derecha, junto a las cajas)
    (function freezers() {
      [[-1.8, 'HELADOS'], [0.2, 'CONGELADOS'], [2.2, 'HIELO']].forEach(([z, nm], i) => {
        box(1.0, 0.85, 1.8, 0xe8eef2, 11.3, 0.43, z, { solid: true, t: 0.025 });
        ao(11.3, z, 1.1, 1.9);
        box(1.02, 0.12, 1.82, 0x2f6fd6, 11.3, 0.06, z, { t: 0.02 });   // v77: un poco más grande que el cajón (antes caras coplanares: titilaba azul/blanco)
        box(0.9, 0.06, 1.7, 0xa9d4ea, 11.3, 0.88, z, { t: 0.015 });
        box(0.08, 0.1, 1.76, 0x2b2f35, 10.8, 0.92, z, { t: 0.01 });
        label(nm, 1.2, 0.3, '#2f6fd6', '#fff', 44, 10.795, 0.45, z, -Math.PI / 2);
        if (i === 2) [-0.5, 0, 0.5].forEach((dz) => box(0.5, 0.42, 0.34, 0xf4f8fb, 11.3, 1.12, z + dz, { t: 0.015 }));   // bolsas de hielo
      });
      label('CONGELADOS', 2.0, 0.45, '#2f6fd6', '#fff', 52, 11.72, 2.2, -0.8, -Math.PI / 2);   // v88: delante de la franja verde (x 11,75); antes quedaba metido en ella y la franja lo cortaba
    })();
    // MASCOTAS Y BAZAR (pared izquierda, entre la caja 1 y la fiambrería)
    (function pets() {
      const x = -11.55, z0 = 0.0, z1 = 3.0, zc = (z0 + z1) / 2, L = z1 - z0;
      box(0.06, 2.3, L, 0xdcecf7, -11.95, 1.2, zc, { t: 0.015 });
      ao(x, zc, 0.8, L + 0.1);
      box(0.7, 0.14, L, 0x2f6fd6, x, 0.07, zc, { solid: true, t: 0.02 });
      [0.55, 1.1, 1.65].forEach((y) => box(0.62, 0.05, L, 0x2f6fd6, x, y, zc, { t: 0.012 }));
      [z0, z1].forEach((z) => box(0.68, 2.3, 0.08, 0x2f6fd6, x, 1.15, z, { t: 0.02 }));   // v77: divisores girados 90° (la estantería corre a lo largo de z)
      box(0.74, 0.3, L + 0.1, 0x2b8a5a, x, 2.4, zc, { t: 0.03 });
      label('MASCOTAS Y BAZAR', 2.5, 0.28, '#e8fff0', '#17603a', 44, x + 0.38, 2.4, zc, Math.PI / 2);
      const PC = [0xd24a43, 0xf2c230, 0x3f9b6a, 0x2f6fd6, 0xe58a2e, 0x8a5cc2];
      [0.575, 1.125, 1.675].forEach((y, r) => {
        for (let z = z0 + 0.3, k = 0; z < z1 - 0.2; z += 0.46, k++) {
          const big = r === 0;                                   // abajo: bolsas grandes de alimento
          box(big ? 0.4 : 0.3, big ? 0.42 : 0.3 + (k % 2) * 0.08, big ? 0.34 : 0.26, PC[(k + r * 2) % 6], x + 0.02, y + (big ? 0.235 : 0.17 + (k % 2) * 0.04), z, { t: 0.008 });
        }
      });
      solid(-12.0, -11.2, z0 - 0.1, z1 + 0.1);
    })();

    // ---------- entrada: carritos, canastas y decoración ----------
    [-9.4, -9.4].forEach((x, i) => {
      const c = Products.cart(i ? 2 : 0);
      c.position.set(x + i * 0.0, 0, -9.2 + i * 0.68);   // v78: 0,68 m (el carrito mide 0,58: antes se pisaban)
      c.rotation.y = Math.PI / 2;
      scene.add(c);
    });
    solid(-10.2, -8.6, -9.9, -8.1);
    for (let i = 0; i < 4; i++) {
      const b = box(0.5, 0.2, 0.36, 0xe05a5a, -7.6, 0.1 + i * 0.2, -9.9, { t: 0.02 });
      b.rotation.y = i * 0.1 - 0.15;
    }
    solid(-7.9, -7.3, -10.1, -9.7);
    batchOn = false;
    // reloj de pared y carteles
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({
      map: canvasTex(128, 128, (g) => {
        g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 6.3); g.fill();
        g.strokeStyle = '#111'; g.lineWidth = 10; g.stroke();
        g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.stroke();
        g.beginPath(); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.lineWidth = 4; g.beginPath(); g.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); g.lineTo(64 + Math.sin(a) * 57, 64 - Math.cos(a) * 57); g.stroke(); }
      }),
    }));
    clock.rotation.y = Math.PI; clock.position.set(0, 3.5, 10.74);
    scene.add(clock);
    label('¡PRECIOS BAJOS TODOS\nLOS DÍAS!', 4.2, 0.9, '#d42a2a', '#ffe45c', 58, 7.5, 3.9, 10.74, Math.PI);
    label('SALIDA', 1.1, 0.35, '#4cc15c', '#fff', 46, 11.76, 3.3, -9.5, -Math.PI / 2);
    label('SE VENDE HIELO', 1.7, 0.4, '#2f6fd6', '#fff', 44, 11.76, 2.7, 1.6, -Math.PI / 2);

    // ---------- BODEGA / depósito: la mercadería de reserva, detrás de la puerta de "solo personal autorizado" ----------
    const doors = [];
    (function bodega() {
      const FRAME = 0x3a3f4a;
      [-0.85, 0.85].forEach((x) => box(0.12, 2.3, 0.6, FRAME, x, 1.15, 11, { t: 0.015 }));   // v78: 1 cm hacia la abertura (antes la jamba quedaba al ras de la pared y titilaba)
      // v98: se quitó el dintel oscuro con contorno negro que quedaba sobre la puerta (era la «línea negra»)
      box(1.84, 0.03, 0.5, 0x8d939b, 0, 0.015, 11, { t: 0 });                       // umbral
      label('BODEGA', 1.4, 0.36, '#2b3a67', '#f2c230', 54, 0, 2.78, 10.76, Math.PI);

      // hoja de la puerta (bisagra a la izquierda, se abre hacia adentro)
      const hinge = new THREE.Group();
      hinge.position.set(-0.8, 0, 11);
      scene.add(hinge);
      box(1.5, 2.12, 0.1, 0x7c8795, 0.8, 1.11, 0, { parent: hinge, t: 0.012 });   // v64: 5 cm de holgura a cada lado y 5 cm sobre el piso
      box(0.4, 0.42, 0.13, 0xbfe6ff, 0.8, 1.85, 0, { parent: hinge, t: 0.012 });
      box(0.06, 0.5, 0.16, 0x888f99, 1.38, 1.05, 0, { parent: hinge, t: 0.01 });
      [0.35, 1.1, 1.85].forEach((y) => box(0.08, 0.14, 0.14, 0x555b66, 0.02, y, 0, { parent: hinge, t: 0.008 }));
      // v95: puerta de acero limpia: chapa con panel en relieve, ventanita con rejilla corta, cartel con placa en AMBAS caras y zócalo de chapa.
      // (antes una reja de barrotes de punta a punta cruzaba el cartel y tapaba el texto)
      [-1, 1].forEach((f) => {
        box(1.3, 1.92, 0.012, 0x95a0ad, 0.8, 1.11, f * 0.056, { parent: hinge, t: 0.008 });            // panel en relieve
        box(1.2, 0.6, 0.016, 0x16181c, 0.8, 1.2, f * 0.066, { parent: hinge, t: 0.006 });               // placa negra del cartel
        const sg = label('SOLO PERSONAL\nAUTORIZADO', 1.1, 0.5, '#d42a2a', '#fff', 46, 0, 0, 0);
        scene.remove(sg); sg.position.set(0.8, 1.2, f * 0.0765); sg.rotation.y = f > 0 ? 0 : Math.PI; hinge.add(sg);
        [-0.12, 0, 0.12].forEach((dx) => box(0.03, 0.42, 0.02, 0x2b3037, 0.8 + dx, 1.85, f * 0.072, { parent: hinge, t: 0.006 }));   // rejilla de la ventanita
        box(1.4, 0.28, 0.116, 0x4a515b, 0.8, 0.2, 0, { parent: hinge, t: 0.008 });                       // zócalo de chapa
      });
      const col = { minX: -0.8, maxX: 0.8, minZ: 10.9, maxZ: 11.1 };
      colliders.push(col);
      doors.push({ g: hinge, x: 0, z: 11, open: false, ang: 0, col, name: 'la bodega' });

      // ---------- cuarto grande: 16 x 10 m (x -8..8, z 11..21) con puerta trasera al callejón ----------
      const RX = 8, RZ0 = 11, RZ1 = 21, RH = 5.0, RD = RZ1 - RZ0, RCZ = (RZ0 + RZ1) / 2;
      const BDX0 = 4.2, BDX1 = 5.8;                                   // hueco de la puerta trasera
      const WALLC = 0xd9d4c6;   // v103: paredes crema (antes 0xf1eee3: con la luz encendida se quemaban a blanco)
      box(0.2, RH, RD, WALLC, -RX, RH / 2, RCZ, { t: 0.03 });
      box(0.2, RH, RD, WALLC, RX, RH / 2, RCZ, { t: 0.03 });
      box(BDX0 + RX, RH, 0.2, WALLC, (BDX0 - RX) / 2, RH / 2, RZ1, { t: 0.03 });
      const HX0 = 6.5, HX1 = 7.5;   // v48: hueco de la puerta de servicio oculta (detrás de una pila de cajas)
      box(HX0 - BDX1, RH, 0.2, WALLC, (BDX1 + HX0) / 2, RH / 2, RZ1, { t: 0.03 });
      box(RX - HX1, RH, 0.2, WALLC, (HX1 + RX) / 2, RH / 2, RZ1, { t: 0.03 });
      box(HX1 - HX0, RH - 2.2, 0.2, WALLC, (HX0 + HX1) / 2, 2.2 + (RH - 2.2) / 2, RZ1, { t: 0 });
      box(BDX1 - BDX0, RH - 2.3, 0.2, WALLC, (BDX0 + BDX1) / 2, 2.3 + (RH - 2.3) / 2, RZ1, { t: 0 });
      [-RX + 0.13, RX - 0.13].forEach((x) => box(0.06, 0.25, RD - 0.4, 0x2b3a67, x, 0.125, RCZ, { t: 0.01 }));
      box(RX + BDX0 - 0.2, 0.25, 0.06, 0x2b3a67, (BDX0 - RX) / 2, 0.125, RZ1 - 0.13, { t: 0.01 });
      solid(-RX - 0.3, -RX + 0.1, 11.0, RZ1 + 0.3); solid(RX - 0.1, RX + 0.3, 11.0, RZ1 + 0.3);
      solid(-RX - 0.3, BDX0, RZ1 - 0.2, RZ1 + 0.2); solid(BDX1, HX0, RZ1 - 0.2, RZ1 + 0.2); solid(HX1, RX + 0.3, RZ1 - 0.2, RZ1 + 0.2);
      const hidCol = { minX: HX0, maxX: HX1, minZ: RZ1 - 0.2, maxZ: RZ1 + 0.2 }; colliders.push(hidCol);
      const cTex = canvasTex(256, 256, (g) => {
        g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 420; i++) { g.fillStyle = i % 2 ? 'rgba(80,85,92,.22)' : 'rgba(255,255,255,.28)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2); }
        g.strokeStyle = '#8b9097'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
      });
      cTex.wrapS = cTex.wrapT = THREE.RepeatWrapping; cTex.repeat.set(2 * RX / 1.6, RD / 1.6); cTex.anisotropy = 8;
      const bf = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX, RD), new THREE.MeshLambertMaterial({ map: cTex, color: 0xcfcfcf }));
      bf.rotation.x = -Math.PI / 2; bf.position.set(0, 0, RCZ);
      scene.add(bf);
      // v105 · LUZ DE LA BODEGA, rehecha. Calibrada con una simulación numérica del cálculo de luz de three r128 (MeshToon/Lambert: valor = color × (ambiente + Σ luz × caída × rampa)).
      // Objetivo (valor final de pantalla, 1.0 = blanco): paredes ≈ 0,6 · piso ≈ 0,4 · cartones ≈ 0,5 · NADA sobre 0,95 (la v102 daba 4–7 y la v103 aún 1,3: todo blanco).
      // Con luz encendida el ambiente baja a ambK y el sol casi desaparece (ver bodegaMix en 18_iluminacion). Todo escala con AJUSTES > ILUMINACIÓN.
      const BOD = window.BODEGA_LIGHT = { luz: 0.7, alcance: 11, caida: 2, alto: 3.6, ambK: 0.65, solK: 0.03, techoOn: 0.6, techoOff: 0.14 };
      const bcMat = new THREE.MeshBasicMaterial({ color: 0x232323 });   // techo: color fijo (no recibe luz: no se quema ni tiene manchas blancas junto a las lámparas)
      const bc = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX, RD), bcMat);
      bc.rotation.x = Math.PI / 2; bc.position.set(0, RH, RCZ);
      scene.add(bc);

      // Luces del depósito (apagadas hasta accionar el interruptor)
      const lightSpots = [[-4, 14.2], [4, 14.2], [-4, 18.4], [4, 18.4]];
      const wLights = lightSpots.map(([x, z]) => { const l = new THREE.PointLight(0xffefd2, 0, BOD.alcance, BOD.caida); l.position.set(x, BOD.alto, z); scene.add(l); return l; });   // v95: una luz por panel (antes 2 luces tenues): la bodega se ve bien iluminada
      const lampGlows = [], panelMatW = new THREE.MeshBasicMaterial({ color: 0x343434 });   // paneles del techo de la bodega: se apagan con el interruptor
      lightSpots.forEach(([x, z]) => {
        const lamp = Toon.box(1.25, 0.07, 0.42, 0x3b3d42, 0.025); lamp.position.set(x, RH - 0.06, z); scene.add(lamp);
        const glow = Toon.box(1.05, 0.025, 0.28, 0x343434, 0.008); glow.material = new THREE.MeshBasicMaterial({ color: 0x343434 });   // v105: material propio y sin sombreado (el toon compartido por color se podía alterar desde otros objetos) glow.position.set(x, RH - 0.11, z); scene.add(glow); lampGlows.push(glow);
        const hl = Lighting.halo(x, RH - 0.35, z, { color: 0xffe9c4, size: 3.4, power: 0.3, flick: 'fluo', tag: 'bodega' }); if (hl) hl.on = false;   // v97: solo con la luz encendida
      });
      // Interruptor físico junto a la puerta de la bodega (pared interior, a la izquierda de la puerta)
      box(0.18, 0.28, 0.055, 0x33383d, -1.7, 1.45, 11.23, { t: 0.012 });
      const swLed = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));   // LED: rojo = apagada, verde = encendida (se ve a oscuras)
      swLed.position.set(-1.7, 1.62, 11.264); scene.add(swLed);
      const switchLever = Toon.box(0.07, 0.13, 0.045, 0xd9d9d9, 0.01);
      const swHalo = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.28, depthWrite: false }));   // v95: halo que se ve a oscuras para encontrar el interruptor
      swHalo.position.set(-1.7, 1.52, 11.260); scene.add(swHalo);
      switchLever.position.set(-1.7, 1.45, 11.27); scene.add(switchLever);
      // API utilizada por la tecla F al estar cerca del interruptor.
      // v95: la luz se puede encender SIEMPRE (también después del corte de luz); al encender parpadea como un fluorescente.
      window.WAREHOUSE_SWITCH = { x: -1.7, z: 11.75, light: wLights[0], lever: switchLever, on: false, _t: [],
        apply(v) { Lighting.setHalosOn('bodega', v); const sc = Math.max(0.3, Math.min(1.5, (Lighting.ambK || 0.78) / 0.78));   // v105: sigue AJUSTES > ILUMINACIÓN
          wLights.forEach((l) => { l.intensity = v ? BOD.luz * sc : 0; });
          const c = v ? Math.min(0.85, BOD.techoOn * sc) : BOD.techoOff; bcMat.color.setRGB(c, c * 0.99, c * 0.95);
          lampGlows.forEach((g) => g.material.color.setHex(v ? 0xffe7a8 : 0x343434)); panelMatW.color.setHex(v ? 0xffffff : 0x343434); },
        set(v) {
          v = !!v;
          if (v && window.__POWER_OUT) { this.lever.rotation.x = 0.2; this._t.push(setTimeout(() => { this.lever.rotation.x = 0.55; }, 140)); return; }   // v100: sin corriente la palanca sube y baja, pero la luz no enciende
          this._t.forEach(clearTimeout); this._t = []; this.on = v;
          this.lever.rotation.x = v ? -0.55 : 0.55;
          swLed.material.color.setHex(v ? 0x37e66a : 0xff3b30); swHalo.material.color.setHex(v ? 0x37e66a : 0xff3b30);
          if (!v) { this.apply(false); return; }
          [0, 1, 0, 1, 1].forEach((s, i) => this._t.push(setTimeout(() => this.apply(!!s && this.on), i * 70)));   // parpadeo al encender
        },
        setPower(v) { swLed.material.color.setHex(v ? (this.on ? 0x37e66a : 0xff3b30) : 0x2a0d0b); swHalo.material.opacity = v ? 0.28 : 0; },   // v100: sin corriente el LED del interruptor también se apaga
        toggle() { this.set(!this.on); }
      };
      // v157 · la luz de la bodega ya está PRENDIDA al empezar (antes estaba apagada y al entrar la pantalla se oscurecía hasta encontrar el interruptor).
      //   Solo se apaga con el corte de luz de la historia (05_3_golpes…) o si el jugador la apaga. Sin parpadeo inicial: se aplica directo.
      { const w0 = window.WAREHOUSE_SWITCH; w0.on = true; w0.lever.rotation.x = -0.55; swLed.material.color.setHex(0x37e66a); swHalo.material.color.setHex(0x37e66a); try { w0.apply(true); } catch (e) {} }
      Lighting.onChange(() => { const w = window.WAREHOUSE_SWITCH; if (w && w.on) w.apply(true); });   // v105: si el jugador cambia la luz en AJUSTES con la bodega encendida, se actualiza al instante
      lightSpots.forEach(([x, z]) => {
        const lp = Toon.box(1.8, 0.06, 0.5, 0xffffff, 0.03);
        lp.material = panelMatW; lp.position.set(x, RH - 0.03, z - 0.9);
        scene.add(lp);
      });
      label('BODEGA\nMERCADERÍA DE RESERVA', 4.2, 0.9, '#2b3a67', '#f2c230', 56, -2.2, 2.85, RZ1 - 0.13, Math.PI);
      label('PEDIDOS\nYERBA x40\nLECHE x60\nACEITE x24', 1.0, 1.1, '#fff6a8', '#d42a2a', 40, RX - 0.13, 2.95, 13.2, -Math.PI / 2);
      label('PROHIBIDO\nFUMAR', 1.0, 0.7, '#d42a2a', '#fff', 44, -RX + 0.13, 2.95, 13.2, Math.PI / 2);

      // ---------- puerta trasera al callejón (bisagra a la derecha, se abre hacia adentro) ----------
      [BDX0 - 0.05, BDX1 + 0.05].forEach((x) => box(0.12, 2.3, 0.5, 0x3a3f4a, x, 1.15, RZ1, { t: 0.015 }));   // v78: jambas 1 cm proud (no coplanares con la pared)
      const bh = new THREE.Group(); bh.position.set(BDX1, 0, RZ1); scene.add(bh);
      box(1.48, 2.22, 0.1, 0x6b7380, -0.8, 1.13, 0, { parent: bh, t: 0.015 });   // v90: 1 cm menos de ancho a cada lado (antes el canto pisaba la jamba derecha y titilaba)
      box(0.06, 0.5, 0.16, 0x9aa0a8, -1.4, 1.05, 0, { parent: bh, t: 0.01 });
      [0.35, 1.1, 1.85].forEach((y) => box(0.08, 0.14, 0.14, 0x555b66, -0.02, y, 0, { parent: bh, t: 0.008 }));
      const backBar = Toon.box(1.95, 0.12, 0.08, 0xb0261f, 0.015);        // barra de seguridad (visible solo al trabarse)
      backBar.position.set(-0.78, 1.05, -0.13); backBar.visible = false; bh.add(backBar);
      const backCol = { minX: BDX0, maxX: BDX1, minZ: RZ1 - 0.1, maxZ: RZ1 + 0.1 };
      colliders.push(backCol);
      const backDoor = { g: bh, x: (BDX0 + BDX1) / 2, z: RZ1, open: false, ang: 0, col: backCol, name: 'la puerta del callejón', locked: true,   // v101: tapada con cajas desde el principio
        get lockMsg() { return colliders.indexOf(mainBlkCol) >= 0 ? 'Esa puerta da al callejón y está tapada con cajas. No se puede abrir.' : 'Está trabada con la barra. Esa puerta da al callejón y no se toca.'; },
        lock(v) { const tapada = colliders.indexOf(mainBlkCol) >= 0; this.locked = !!v || tapada; backBar.visible = !!v && !tapada; if (this.locked && this.open) toggleDoor(this); } };
      doors.push(backDoor);
      label('SALIDA DE\nEMERGENCIA', 1.3, 0.55, '#1f8f4e', '#fff', 44, (BDX0 + BDX1) / 2, 2.78, RZ1 - 0.13, Math.PI);
      label('SOLO PERSONAL\nDESCARGA · CALLEJÓN', 1.6, 0.55, '#2b3a67', '#f2c230', 40, (BDX0 + BDX1) / 2, 2.78, RZ1 + 0.13, 0);

      // ---------- v48: barricada de cajas en la salida principal + puerta de servicio oculta ----------
      const crateCols = [0xb98a4e, 0xa87a40, 0xc89a5a];
      const mkCrates = (cx, cz, rows, cols, layers) => {
        const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g); const cs = [];
        for (let l = 0; l < layers; l++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols - l; c++) {
          const m = Toon.box(0.82, 0.62, 0.7, crateCols[(l + r + c) % 3], 0.02);
          m.position.set((c - (cols - 1 - l) / 2) * 0.92, 0.31 + l * 0.68, (r - (rows - 1) / 2) * 0.8);   // v90: más separación entre cajas (los contornos se pisaban y se veían «pixelados»)
          m.rotation.y = (((l * 7 + r * 3 + c) % 5) - 2) * 0.03; g.add(m); cs.push(m);
        }
        return { g, cs };
      };
      const mainBlk = mkCrates(5.0, 20.55, 1, 3, 3);   // v101: la pila de cajas ya está puesta desde el principio
      mainBlk.cs.forEach((m) => { m.userData.home = m.position.clone(); m.userData.rot0 = m.rotation.y; });   // v104: posición original (para volver a tapar la puerta sin cajas desparramadas)
      const mainBlkCol = { minX: 3.8, maxX: 6.2, minZ: 19.95, maxZ: 21.0 }; colliders.push(mainBlkCol);
      const hidFill = Toon.box(HX1 - HX0, 2.2, 0.2, WALLC, 0.03); hidFill.position.set((HX0 + HX1) / 2, 1.1, RZ1); scene.add(hidFill);   // v50: hueco extra cerrado, hay UNA sola salida
      window.BODEGA_FX = {
        blockMain(v) { mainBlk.g.visible = !!v; if (v) mainBlk.cs.forEach((m) => { if (m.userData.home) { m.position.copy(m.userData.home); m.rotation.y = m.userData.rot0; } m.scale.setScalar(1); m.visible = true; }); backDoor.locked = !!v || backBar.visible; const i = colliders.indexOf(mainBlkCol); if (v && i < 0) colliders.push(mainBlkCol); if (!v && i >= 0) colliders.splice(i, 1); },
        reveal() {   // las cajas ceden y la puerta del callejón queda libre
          const i = colliders.indexOf(mainBlkCol); if (i >= 0) colliders.splice(i, 1); backDoor.locked = backBar.visible;
          const t0 = performance.now(), cs = mainBlk.cs, from = cs.map((m) => m.position.clone());
          cs.forEach((m) => { m.userData.vx = (Math.random() - 0.5) * 2.6; m.userData.vz = -(0.9 + Math.random() * 1.2); m.userData.r = (Math.random() - 0.5) * 2; });
          const step = () => { const t = Math.min(1, (performance.now() - t0) / 900);
            cs.forEach((m, k) => { m.position.x = from[k].x + m.userData.vx * t; m.position.z = from[k].z + m.userData.vz * t; m.position.y = Math.max(0.31, from[k].y * (1 - t)); m.rotation.y += m.userData.r * 0.03; });
            if (t < 1) requestAnimationFrame(step);
            else setTimeout(() => {   // v104: las cajas caídas se achican y desaparecen (antes quedaban tiradas sin colisión y Fede/la cámara las atravesaban)
              const s0 = performance.now();
              const shrink = () => { const u = Math.min(1, (performance.now() - s0) / 400); cs.forEach((m) => m.scale.setScalar(1 - u)); if (u < 1) requestAnimationFrame(shrink); else cs.forEach((m) => { m.visible = false; m.scale.setScalar(1); }); };
              shrink();
            }, 500);
          };
          step();
        }
      };

      // cartones de reserva
      const CARTS = [['YERBA', '#3aa84a'], ['LECHE', '#2f6fd6'], ['ACEITE', '#e0a800'], ['FIDEOS', '#d94a4a'],
        ['ARROZ', '#8b4fc7'], ['CEREAL', '#f28c28'], ['GASEOSA', '#d42a2a'], ['JUGO', '#1fa8a0']];
      const kraft = Toon.mat(0xc9985a);
      const tapeTop = Toon.mat(0xffffff, canvasTex(64, 64, (g) => {
        g.fillStyle = '#c9985a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8d3a6'; g.fillRect(26, 0, 12, 64);
      }));
      const frontMats = CARTS.map(([name, c]) => Toon.mat(0xffffff, canvasTex(160, 112, (g, w, h) => {
        g.fillStyle = '#c9985a'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#e8d3a6'; g.fillRect(0, 0, w, 14);
        g.fillStyle = '#fff'; g.fillRect(14, 26, w - 28, 64);
        g.fillStyle = c; g.fillRect(14, 26, w - 28, 22);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '24px ' + FONT; g.fillStyle = '#fff'; g.fillText(name, w / 2, 38);
        g.font = '20px ' + FONT; g.fillStyle = '#111'; g.fillText('x12 · RESERVA', w / 2, 68);
        g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(14, 26, w - 28, 64);
        g.strokeStyle = '#8a6a3a'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
      })));
      const cGeo = {};
      function carton(ti, w, h, d) {   // v89: módulo positivo (con px negativo el índice daba negativo → cara sin material → cajas blancas en los pallets)
        const k = w.toFixed(2) + ',' + h.toFixed(2) + ',' + d.toFixed(2);
        const geo = cGeo[k] || (cGeo[k] = new THREE.BoxGeometry(w, h, d));
        return Toon.makeMulti(geo, [kraft, kraft, tapeTop, kraft, frontMats[((ti % frontMats.length) + frontMats.length) % frontMats.length], kraft], 0.012);
      }

      // estantes metálicos contra las paredes laterales
      function shelving(cx, dir, z0, z1) {
        const zc = (z0 + z1) / 2, L = z1 - z0, D = 0.58;
        const boards = [0.28, 0.82, 1.36, 1.9];
        boards.forEach((y) => box(D, 0.05, L, 0xb8bec6, cx, y, zc, { t: 0.01 }));
        const nPost = Math.max(2, Math.round(L / 2.1));
        for (let i = 0; i <= nPost; i++) {
          const z = z0 + 0.06 + i * (L - 0.12) / nPost;
          [-1, 1].forEach((sd) => box(0.06, 2.2, 0.06, 0xf28c28, cx + sd * (D / 2 - 0.02), 1.1, z, { t: 0.01 }));
        }
        boards.forEach((y, bi) => {
          let z = z0 + 0.12;
          while (z < z1 - 0.5) {
            if (rnd() < 0.15) { z += 0.3; continue; }
            const w = 0.4 + rnd() * 0.1, h = bi === 3 ? 0.3 : 0.36 + rnd() * 0.08;
            const c = carton(Math.floor(rnd() * CARTS.length), w, h, 0.42);
            c.rotation.y = dir * Math.PI / 2;
            c.position.set(cx, y + 0.025 + h / 2, z + w / 2);
            scene.add(c);
            z += w + 0.03;
          }
        });
        solid(cx - D / 2, cx + D / 2, z0, z1);
      }
      batchOn = true;
      shelving(-RX + 0.45, 1, 12.0, 20.4);
      shelving(RX - 0.45, -1, 12.0, 20.4);

      // pallets con cajas apiladas
      function pallet(px, pz, levels) {
        const wood = 0xb5834a;
        box(1.2, 0.05, 1.0, wood, px, 0.135, pz, { t: 0.012 });
        [-0.5, 0, 0.5].forEach((dx) => box(0.12, 0.1, 1.0, wood, px + dx, 0.05, pz, { t: 0.01 }));
        const h = 0.34;
        for (let lv = 0; lv < levels; lv++) for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) {
          const c = carton((lv * 3 + ix * 2 + iz + Math.round(px * 3) + 8) % CARTS.length, 0.55, h, 0.46);
          c.rotation.y = Math.PI + (rnd() - 0.5) * 0.1;
          c.position.set(px - 0.28 + ix * 0.56, 0.16 + h / 2 + lv * h, pz - 0.24 + iz * 0.48);
          scene.add(c);
        }
        solid(px - 0.65, px + 0.65, pz - 0.55, pz + 0.55);
      }
      pallet(-5.2, 12.9, 2);
      pallet(5.0, 12.9, 3);
      pallet(-5.0, 19.2, 3);
      pallet(-3.5, 19.2, 2);
      pallet(0.2, 19.3, 3);
      pallet(1.7, 19.3, 3);

      // transpaleta
      (function jack() {
        const x = 3.0, z = 12.4;
        [-0.2, 0.2].forEach((dx) => box(0.14, 0.08, 1.0, 0xd42a2a, x + dx, 0.09, z + 0.2, { t: 0.01 }));
        box(0.5, 0.16, 0.2, 0xd42a2a, x, 0.2, z - 0.28, { t: 0.012 });
        box(0.05, 1.0, 0.05, 0x222222, x, 0.7, z - 0.4, { t: 0.01 });
        box(0.46, 0.05, 0.05, 0x222222, x, 1.2, z - 0.4, { t: 0.01 });
        solid(x - 0.4, x + 0.4, z - 0.55, z + 0.75);
      })();
      batchOn = false;

      // ---------- v101: barricada de la puerta del súper (la ponen los compañeros adentro de la bodega) ----------
      // BODEGA_FX.blockSuper(true, true): las cajas caen una por una y la puerta queda trabada · blockSuper(false, true): las sacan.
      const superBlk = mkCrates(0, 12.05, 2, 3, 3);
      const superCol = { minX: -1.45, maxX: 1.45, minZ: 11.25, maxZ: 12.9 };
      const superDoor = doors.find((d) => d.name === 'la bodega');
      superBlk.cs.forEach((m) => { m.userData.fin = m.position.clone(); m.visible = false; });   // se oculta cada caja (no el grupo: la visibilidad por zonas maneja el grupo)
      const superTm = [];
      window.BODEGA_FX.blockSuper = (v, anim) => {
        superTm.forEach(clearTimeout); superTm.length = 0;
        const i = colliders.indexOf(superCol);
        if (v && i < 0) colliders.push(superCol); if (!v && i >= 0) colliders.splice(i, 1);
        if (superDoor) { superDoor.locked = !!v; superDoor.lockMsg = 'La puerta del súper está tapada con cajas.'; }
        const t0 = performance.now();
        superBlk.cs.forEach((m, k) => {
          const f = m.userData.fin;
          if (!anim) { m.visible = !!v; m.position.copy(f); return; }
          const wait = v ? k * 150 : k * 60;
          superTm.push(setTimeout(() => {
            const a0 = performance.now(), dur = v ? 320 : 600;
            if (v) { m.visible = true; m.position.set(f.x, f.y + 1.1, f.z); }
            const step = () => {
              const u = Math.min(1, (performance.now() - a0) / dur);
              if (v) m.position.y = f.y + 1.1 * (1 - u * u);                                   // cae y se apoya
              else { m.position.x = f.x + (k % 2 ? 1 : -1) * 1.4 * u; m.position.z = f.z + 1.2 * u; m.position.y = Math.max(0.31, f.y * (1 - u)); m.rotation.y += 0.05; if (u >= 1) m.visible = false; }
              if (u < 1) requestAnimationFrame(step); else if (v) m.position.copy(f);
            };
            step();
          }, wait));
        });
      };
      // v104: las sombras REVIENTAN la barricada del súper (cinemática de la noche): las cajas salen despedidas hacia adentro, caen y desaparecen.
      // Devuelve false si no había barricada. Antes la puerta se abría hacia las cajas y las sombras nacían/caminaban DENTRO de la pila.
      window.BODEGA_FX.smashSuper = () => {
        superTm.forEach(clearTimeout); superTm.length = 0;
        const ci = colliders.indexOf(superCol); if (ci >= 0) colliders.splice(ci, 1);
        if (superDoor) superDoor.locked = false;
        const vis = superBlk.cs.filter((m) => m.visible);
        if (!vis.length) return false;
        try { if (typeof Characters !== 'undefined' && Characters.puff) Characters.puff(scene, { x: 0, z: 11.6 }, 1.3); } catch (e) {}
        vis.forEach((m, k) => { const f = m.userData.fin, s = k % 2 ? 1 : -1;
          m.userData.sm = { vx: s * (0.8 + Math.random() * 1.6) + f.x * 0.9, vz: 2.2 + Math.random() * 2.2, vy: 2.6 + Math.random() * 2.4, rx: (Math.random() - 0.5) * 6, rz: (Math.random() - 0.5) * 6, ry: (Math.random() - 0.5) * 5 }; });
        const t0 = performance.now(), G = 15, FLY = 0.8, SHR0 = 1.1, SHR1 = 1.5;
        const step = () => {
          const t = (performance.now() - t0) / 1000, h = Math.min(t, FLY), u = Math.max(0, Math.min(1, (t - SHR0) / (SHR1 - SHR0)));
          vis.forEach((m) => { const q = m.userData.sm, f = m.userData.fin;
            m.position.set(f.x + q.vx * h, Math.max(0.31, f.y + q.vy * t - 0.5 * G * t * t), f.z + q.vz * h);
            m.rotation.set(q.rx * h * 0.35, q.ry * h, q.rz * h * 0.35);
            m.scale.setScalar(1 - u); });
          if (t < SHR1) requestAnimationFrame(step);
          else vis.forEach((m) => { m.visible = false; m.scale.setScalar(1); m.rotation.set(0, 0, 0); m.position.copy(m.userData.fin); });
        };
        step();
        return true;
      };
    // ---------- CALLEJÓN RECTO (sale de la puerta trasera hacia +Z) y AVENIDA ----------
      {
      batchOn = true;   // v71: callejón, avenida y tiendas con entrada son estáticos -> se fusionan (excepto fuegos y el vidrio de la farmacia)
      const AX0 = 2.4, AX1 = 7.6, AZ1 = 40, AXC = 5.0, AL = AZ1 - RZ1, WH = 13, BRICK = 0x9b5b45;
      const XS = 150, ZEND = 245, SL = XS - 13, SCX = 13 + SL / 2;   // v110: las calles laterales llegan hasta x ±104 (antes 68) y la avenida hasta z 170 (antes 122)
      const GAPS = [[60, 65], [72, 85], [92, 97], [102, 115], [117, 121], [132, 145], [152, 157], [164, 177], [184, 189], [194, 207], [214, 219], [226, 239]]; MAPINFO.gaps = GAPS;   // calles transversales (13 m) y un callejón chico (5 m)
      const LOTS = [[53, 60], [65, 72], [85, 92], [97, 102], [115, 117], [121, 132], [145, 152], [157, 164], [177, 184], [189, 194], [207, 214], [219, 226], [239, ZEND]];   // manzanas entre calles (z)
      const rh = () => { const r = rnd(); return r < 0.3 ? 7 + rnd() * 4 : r < 0.75 ? 12 + rnd() * 8 : 24 + rnd() * 14; };   // bajos, medios y torres   // bocacalles cerradas con barricadas
      // =====================================================================
      //  TIENDAS CON ENTRADA (callejón y avenida): puerta abierta, interior con mostrador y estantes
      // =====================================================================
      const ESHOPS = [
        { side: 1, a: 53, b: 60, doorZ: 56.5, name: 'KIOSCO', bg: '#b54b3d', wall: 0xe6c07a, floor: 0x8a6a45, accent: 0xb54b3d, H: 10 },
        { side: 1, a: 85, b: 92, doorZ: 88.5, name: 'PANADERÍA', bg: '#c28a1e', wall: 0xe8d2b0, floor: 0x8a6a45, accent: 0xc28a1e, H: 9 },
        // v121 · casas y tiendas explorables (se amueblan en 02_casas_y_tiendas_explorables.js). Puerta y profundidad propias.
        { side: 1,  a: 121, b: 132, doorZ: 128.9, name: 'MINIMARKET',        bg: '#2f6fd6', wall: 0xd9cdb8, floor: 0xb9b2a3, accent: 0x2f6fd6, H: 9,  home: 'market', up: true,      depth: 9, doorW: 2.4 },
        { side: -1, a: 121, b: 132, doorZ: 128.9, name: 'CASA FAMILIAR',     bg: '#8a5a3a', wall: 0xe0cfae, floor: 0x9a7650, accent: 0x8a5a3a, H: 8,  home: 'casa', up: true,        depth: 9, doorW: 2.0 },
        { side: 1,  a: 145, b: 152, doorZ: 149.9, name: 'FERRETERÍA',        bg: '#2f5f9a', wall: 0xd8d0c0, floor: 0x8d8a82, accent: 0x2f5f9a, H: 8,  home: 'ferre', up: true,       depth: 9, doorW: 1.4 },
        { side: -1, a: 145, b: 152, doorZ: 149.9, name: 'CASA DE NENA',      bg: '#9a6bb0', wall: 0xe6d6c4, floor: 0xa98562, accent: 0x9a6bb0, H: 8,  home: 'abuela', up: true,      depth: 9, doorW: 1.4 },
        { side: 1,  a: 177, b: 184, doorZ: 181.9, name: 'CONSULTORIO',       bg: '#2d7d9a', wall: 0xe5ebe9, floor: 0xcfd6d2, accent: 0x2d7d9a, H: 9,  home: 'consultorio', up: true, depth: 9, doorW: 1.4 },
        { side: -1, a: 177, b: 184, doorZ: 181.9, name: 'SE VENDE',          bg: '#6b6b6b', wall: 0xb8ab97, floor: 0x6e6252, accent: 0x55504a, H: 8,  home: 'abandonada', up: true,  depth: 9, doorW: 1.4, dark: true },
        { side: -1, a: 157, b: 164, doorZ: 160.5, name: 'FARMACIA', bg: '#2d7d52', wall: 0xe5d2c2, floor: 0xcfd6d2, accent: 0x2d7d52, H: 12, pharmacy: true, CH: 3.6, dz0: 158.3, dz1: 163.4, entL: 159.2, entR: 161.8 },   // v113: la farmacia está 92 m más lejos (antes z 65-72)
      ];
      const doorNear = (side, z, r) => ESHOPS.some((q) => q.side === side && Math.abs(z - q.doorZ) < r);
      const enterShop = (o) => {
        const T = 0.3, dir = o.dir, face = o.face, D = o.depth, U1 = Math.abs(o.xb - face), H = o.H, CH = o.CH || 3.1, PH = !!o.pharmacy, UP = !!o.up;   // v129: UP = la casa tiene piso de arriba (se arma en furnishUp)
        const iz0 = o.zc - o.len / 2, iz1 = o.zc + o.len / 2, dz0 = o.dz0 !== undefined ? o.dz0 : o.doorZ - o.doorW / 2, dz1 = o.dz1 !== undefined ? o.dz1 : o.doorZ + o.doorW / 2;
        const X = (u) => face + dir * u;
        const pc = (u0, u1, y0, y1, z0, z1) => {
          const w = u1 - u0, h = y1 - y0, d = z1 - z0; if (w < 0.01 || h < 0.01 || d < 0.01) return;
          const m = Toon.make(new THREE.BoxGeometry(w, h, d), 0xffffff, 0.03);
          m.material = o.mat(Math.max(1, Math.round(Math.max(w, d) / 2)), Math.max(1, Math.round(h / 2.6)));
          m.position.set(X((u0 + u1) / 2), (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m);
        };
        const cu = (u0, u1, z0, z1) => { if (z1 - z0 > 0.01 && u1 - u0 > 0.01) solid(Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), z0, z1); };
        const both = (u0, u1, y0, y1, z0, z1) => { pc(u0, u1, y0, y1, z0, z1); cu(u0, u1, z0, z1); };
        both(0, U1, 0, H, o.z0, iz0 - T);                       // masa del edificio a un lado
        both(0, U1, 0, H, iz1 + T, o.z1);                       // y al otro
        both(0, T, 0, H, iz0 - T, dz0); both(0, T, 0, H, dz1, iz1 + T);   // frente con hueco de puerta
        pc(0, T, PH ? CH : 2.6, H, dz0, dz1);                             // dintel sobre la puerta
        both(T, T + D, 0, H, iz0 - T, iz0); both(T, T + D, 0, H, iz1, iz1 + T);   // paredes laterales
        both(T + D, U1, 0, H, iz0 - T, iz1 + T);                // fondo
        pc(T, T + D, UP ? 6.25 : CH + 0.05, H, iz0, iz1);                        // masa sobre el techo (con piso de arriba, sobre el cielorraso de arriba)
        if (!UP) box(D, 0.1, o.len, PH ? 0x6e747a : 0xe9e2d2, X(T + D / 2), CH, o.zc, { t: 0.01 });   // techo (con piso de arriba lo hace furnishUp, con el hueco de la escalera)
        if (!PH) box(D, 0.08, o.len, o.floor, X(T + D / 2), 0.04, o.zc, { t: 0.005 });  // piso
        // interior: estantes en las paredes laterales, mostrador al fondo
        const cols = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a];
        if (!PH && !o.home) [-1, 1].forEach((sg) => {
          const zs = sg < 0 ? iz0 + 0.28 : iz1 - 0.28, sl = D - 3.2;
          box(sl, 1.9, 0.5, 0x6b4a2b, X(T + 1.3 + sl / 2), 0.95, zs, { t: 0.02, solid: true });
          { const nb = Math.max(2, Math.floor((sl - 0.5) / 0.36) + 1), st = (sl - 0.5) / (nb - 1); for (let i = 0; i < nb; i++) box(0.32, 0.32, 0.3, cols[(i + (sg > 0 ? 1 : 0)) % 4], X(T + 1.5 + i * st), 1.2 + (i % 2) * 0.55, zs - sg * 0.32, { t: 0.01 }); }   // v95: separación >= ancho de la caja (antes 0.125 con cajas de 0.32 -> se pisaban)
        });
        if (!o.home) { box(0.8, 1.0, Math.max(1, o.len - 2.4), o.accent, X(T + D - 0.9), 0.5, o.zc, { t: 0.02, solid: true });
        box(0.4, 0.32, 0.45, 0x222a33, X(T + D - 0.9), 1.15, o.zc, { t: 0.015 }); }
        const lt = new THREE.PointLight(0xffe0b0, o.dark ? 0.35 : (o.home ? 1.5 : 1.1), o.home ? 11 : 9, 2); lt.position.set(X(T + D / 2), CH - 0.5, o.zc); if (!o.home || HOME_REAL_LIGHTS) scene.add(lt); Lighting.halo(X(T + D / 2), CH - 0.3, o.zc, { color: 0xffe0b0, size: o.home ? 5 : 3.6, power: o.dark ? 0.12 : 0.4, flick: 'fluo', tag: 'tienda' });
        // fachada: cartel, ABIERTO y (en la avenida) vidrieras, ventanas y toldo
        const ry = dir > 0 ? -Math.PI / 2 : Math.PI / 2;

        // =================== FARMACIA: vitrina ancha rota, cartel verde con cruces, interior de farmacia ===================
        function pharmacyBuild() {
          let sd = 11; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
          const zc = o.zc, entL = o.entL, entR = o.entR, FR = 0x3a3f48;
          const cols = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xf4f4f0, 0xe86a5f, 0x6fb6e8, 0xc7a6ee];
          const inst = (list) => {   // cajas instanciadas por color (muchos productos, pocas mallas)
            const g = new THREE.BoxGeometry(1, 1, 1), by = {}, dm = new THREE.Object3D();
            list.forEach((q) => (by[q.c] = by[q.c] || []).push(q));
            Object.keys(by).forEach((c) => {
              const arr = by[c], im = new THREE.InstancedMesh(g, Toon.mat(+c), arr.length);
              arr.forEach((q, k) => { dm.position.set(q.x, q.y, q.z); dm.rotation.set(0, q.ry || 0, q.rz || 0); dm.scale.set(q.w, q.h, q.d); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); });
              im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; scene.add(im);
            });
          };
          const glowTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(170,255,210,0.75)'); gr.addColorStop(1, 'rgba(60,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
          const glow = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };

          // ---- suelo de baldosas sucias
          const ft = canvasTex(256, 256, (g, w, h) => {
            g.fillStyle = '#b9c0bf'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,80,85,.55)'; g.lineWidth = 4;
            for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); }
            for (let k = 0; k < 12; k++) { g.fillStyle = 'rgba(60,80,100,.16)'; g.beginPath(); g.ellipse(rr() * w, rr() * h, 10 + rr() * 26, 6 + rr() * 16, rr() * 3, 0, 6.3); g.fill(); }
            for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(140,190,230,.22)'; g.beginPath(); g.ellipse(rr() * w, rr() * h, 12 + rr() * 22, 8 + rr() * 12, rr() * 3, 0, 6.3); g.fill(); }
          });
          ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(D / 2.4, o.len / 2.4);
          const fl = new THREE.Mesh(new THREE.BoxGeometry(D + 0.02, 0.08, o.len + 0.04), Toon.mat(0xffffff, ft)); fl.position.set(X(T + D / 2 + 0.01), 0.04, zc);   // v95: 2 cm dentro de las paredes (antes compartía sus caras) scene.add(fl);

          // ---- paneles verdes en las paredes interiores
          const gp = 0x1d5a3d;
          box(D, 2.3, 0.04, gp, X(T + D / 2), 1.15, iz0 + 0.02, { t: 0 });
          box(D, 2.3, 0.04, gp, X(T + D / 2), 1.15, iz1 - 0.02, { t: 0 });
          box(0.04, 2.3, o.len, gp, X(T + D - 0.02), 1.15, zc, { t: 0 });

          // ---- luces fluorescentes del techo
          const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), lg = new THREE.BoxGeometry(1.3, 0.05, 0.32);
          const hous = [];
          [2.0, 4.3, 6.4].forEach((u) => [-1.7, 1.7].forEach((dz) => {
            const m = new THREE.Mesh(lg, lightMat); m.position.set(X(T + u), CH - 0.06, zc + dz); scene.add(m);
            hous.push({ x: X(T + u), y: CH - 0.04, z: zc + dz, w: 1.42, h: 0.04, d: 0.44, c: 0x9aa0a6 });
          }));
          inst(hous);

          // ---- carteles verdes colgantes
          [['SALUD', 1.3, 2.0, -1.9], ['MEDICAMENTOS', 2.1, 4.0, 0.2], ['CUIDADO PERSONAL', 2.4, 3.2, 1.9]].forEach(([t, w, u, dz]) => {
            const z = zc + dz, y = CH - 0.65;
            label(t, w, 0.42, '#1b6b45', '#fff', 46, X(T + u), y, z, ry);
            [-1, 1].forEach((k) => { const rod = Toon.make(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), 0x222222, 0); rod.position.set(X(T + u), CH - 0.22, z + k * (w / 2 - 0.2)); scene.add(rod); });
          });

          // ---- estantes laterales con productos
          const prods = [];
          const shelfUnit = (sg) => {
            const zs = sg < 0 ? iz0 + 0.28 : iz1 - 0.28, u0 = 1.5, sl = 5.1, n = Math.round(sl / 0.26);
            box(sl, 1.9, 0.5, 0xc9ced4, X(T + u0 + sl / 2), 0.95, zs, { t: 0.02, solid: true });
            [0.12, 0.57, 1.02, 1.47].forEach((py, r) => {
              prods.push({ x: X(T + u0 + sl / 2), y: py + 0.45 - 0.45 + 0.03, z: zs - sg * 0.33, w: sl, h: 0.05, d: 0.18, c: 0x8d949c });
              for (let k = 0; k < n; k++) { if (rr() < 0.1) continue; const h = 0.18 + rr() * 0.16; prods.push({ x: X(T + u0 + 0.13 + k * (sl - 0.26) / (n - 1)), y: py + 0.06 + h / 2, z: zs - sg * 0.33, w: 0.14 + rr() * 0.06, h, d: 0.11 + rr() * 0.03, c: cols[(rr() * cols.length) | 0], ry: (rr() - 0.5) * 0.2 }); }
            });
          };
          shelfUnit(-1); shelfUnit(1);
          // estante del fondo (sobre el mostrador)
          { const bu = T + D - 0.2, bl = o.len - 0.8, n = Math.round(bl / 0.26);
            box(0.36, 2.6, bl, 0xc9ced4, X(bu), 1.3, zc, { t: 0.02 }); cu(bu - 0.18, bu + 0.18, zc - bl / 2, zc + bl / 2);   // v95: colisión del estante del fondo
            [1.15, 1.55, 1.95, 2.35].forEach((py) => {
              prods.push({ x: X(bu - 0.26), y: py - 0.02, z: zc, w: 0.18, h: 0.05, d: bl, c: 0x8d949c });
              for (let k = 0; k < n; k++) { if (rr() < 0.1) continue; const h = 0.18 + rr() * 0.14; prods.push({ x: X(bu - 0.27), y: py + 0.03 + h / 2, z: zc - bl / 2 + 0.13 + k * (bl - 0.26) / (n - 1), w: 0.11 + rr() * 0.03, h, d: 0.14 + rr() * 0.06, c: cols[(rr() * cols.length) | 0] }); }
            });
          }
          // góndola central azul
          { const gx = X(T + 4.3), gz = zc + 1.5;
            box(2.4, 1.5, 0.8, 0x2f5fb0, gx, 0.75, gz, { t: 0.02, solid: true });
            box(2.46, 0.06, 0.86, 0xe8eef5, gx, 1.52, gz, { t: 0.012 });
            [-1, 1].forEach((sg) => [0.18, 0.62, 1.06].forEach((py) => {
              prods.push({ x: gx, y: py + 0.02, z: gz + sg * 0.46, w: 2.3, h: 0.04, d: 0.14, c: 0x8d949c });
              for (let k = 0; k < 9; k++) { if (rr() < 0.1) continue; const h = 0.2 + rr() * 0.15; prods.push({ x: gx - 1.05 + k * 0.26, y: py + 0.04 + h / 2, z: gz + sg * 0.46, w: 0.15 + rr() * 0.05, h, d: 0.1 + rr() * 0.03, c: cols[(rr() * cols.length) | 0] }); }
            }));
          }
          // cartel con cruz en el frente del mostrador
          { const ct = canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#17804f'; g.fillRect(w / 2 - 14, h / 2 - 52, 28, 104); g.fillRect(w / 2 - 52, h / 2 - 14, 104, 28); });
            const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), decal(new THREE.MeshBasicMaterial({ map: ct, side: THREE.DoubleSide }))); cm.position.set(X(T + D - 0.9 - 0.405), 0.5, zc - 0.9); cm.rotation.y = ry; scene.add(cm); }

          // ---- vitrina: vidrios rotos, marcos de aluminio, zócalo
          const crack = (seed) => canvasTex(256, 256, (g, cw, ch) => {
            g.fillStyle = 'rgba(150,205,235,0.13)'; g.fillRect(0, 0, cw, ch);
            let q = seed * 977 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
            const cx = cw * (0.25 + 0.5 * r()), cy = ch * (0.3 + 0.4 * r()), n = 9, rays = []; g.lineCap = 'round';
            for (let k = 0; k < n; k++) {
              const a = (k / n) * 6.283 + r() * 0.5; let x = cx, y = cy; const pts = [[x, y]], len = 120 + r() * 200;
              for (let t = 0; t < 5; t++) { const st = len / 5 * (0.7 + r() * 0.6); x += Math.cos(a + (r() - 0.5) * 0.25) * st; y += Math.sin(a + (r() - 0.5) * 0.25) * st; pts.push([x, y]); }
              rays.push(pts);
              [['rgba(120,190,255,0.95)', 2.6], ['rgba(255,255,255,0.55)', 0.9]].forEach(([c, lw]) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((pt, i) => (i ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]))); g.stroke(); });
            }
            for (let t = 1; t < 6; t++) for (let k = 0; k < n; k++) { if (r() < 0.3) continue; const A = rays[k][t], B = rays[(k + 1) % n][t]; g.strokeStyle = 'rgba(120,190,255,0.85)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
            if (seed % 3 !== 0) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(cw, 0); g.lineTo(cw - 70 - r() * 50, 0); g.lineTo(cw, 80 + r() * 50); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; }
          });
          [[dz0 + 0.04, entL - 0.04, 0.55, CH - 0.08, 1], [entR + 0.04, dz1 - 0.04, 0.55, CH - 0.08, 2], [entL + 0.04, entR - 0.04, 2.75, CH - 0.08, 3]].forEach(([a, b, y0, y1, sd2]) => {
            const gm = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshBasicMaterial({ map: crack(sd2), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
            gm.position.set(X(0.12), (y0 + y1) / 2, (a + b) / 2); gm.rotation.y = ry; { const _pb = batchOn; batchOn = false; scene.add(gm); batchOn = _pb; } (window.PHARM_GLASS = window.PHARM_GLASS || []).push(gm);
          });
          [dz0, entL, entR, dz1].forEach((z) => box(0.12, CH, 0.12, FR, X(0.12), CH / 2, z, { t: 0.015 }));
          box(0.12, 0.12, dz1 - dz0, FR, X(0.12), CH - 0.06, (dz0 + dz1) / 2, { t: 0.015 });
          box(0.12, 0.1, entR - entL, FR, X(0.12), 2.72, (entL + entR) / 2, { t: 0.015 });
          [[dz0, entL], [entR, dz1]].forEach(([a, b]) => { box(0.34, 0.55, b - a, 0x6f747b, X(0.17), 0.275, (a + b) / 2, { t: 0.02 }); cu(0, 0.34, a, b); });

          // ---- cartel FARMACIA con cruces blancas brillantes
          const fz0 = iz0 - T, fz1 = iz1 + T, fy = CH + 0.75;
          box(0.34, 1.35, fz1 - fz0, 0x0f4d33, X(-0.17), fy, (fz0 + fz1) / 2, { t: 0.03 });
          glow(5.2, 1.9, X(-0.345), fy, o.doorZ);
          label(o.name, 3.9, 1.0, '#1b8a56', '#fff', 200, X(-0.37), fy, o.doorZ, ry);
          const xm = new THREE.MeshBasicMaterial({ color: 0xffffff });
          [fz0 + 0.75, fz1 - 0.75].forEach((z) => {
            [[0.26, 0.84], [0.84, 0.26]].forEach(([wz, hy]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, hy, wz), xm); b.position.set(X(-0.4), fy, z); scene.add(b); });
            glow(1.7, 1.7, X(-0.47), fy, z);
          });
          // cartel del pilar: TU SALUD / NUESTRA / PRIORIDAD + cruz
          { const pt = canvasTex(256, 436, (g, w, h) => {
              g.fillStyle = '#efe0d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b6b45'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16);
              g.font = '56px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b6b45';
              ['TU SALUD', 'NUESTRA', 'PRIORIDAD'].forEach((t, i) => g.fillText(t, w / 2, 70 + i * 62, w - 40));
              g.fillRect(w / 2 - 22, 270, 44, 130); g.fillRect(w / 2 - 65, 313, 130, 44);
            });
            const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.62), decal(new THREE.MeshBasicMaterial({ map: pt, side: THREE.DoubleSide }))); pm.position.set(X(-0.03), 1.75, (fz0 + dz0) / 2); pm.rotation.y = ry; scene.add(pm); }
          // ventanas de los pisos altos
          [6.6, 9.3].forEach((y) => { if (y < H - 0.9) [-1.8, 0, 1.8].forEach((dz) => { box(0.1, 1.4, 1.1, 0x2a2f38, X(-0.05), y, zc + dz, { t: 0.01 }); box(0.06, 1.15, 0.9, 0x15191f, X(-0.09), y, zc + dz, { t: 0 }); }); });

          // ---- costados del edificio (se ven desde el callejón): ventanas, puerta de servicio, caño y cornisa
          [[iz0 - T - 0.05, -1], [iz1 + T + 0.05, 1]].forEach(([zf, sgn]) => {
            [4.6, 7.6, 10.4].forEach((y) => { if (y < H - 0.9) [1.3, 3.9, 6.5].forEach((u) => { box(1.1, 1.4, 0.1, 0x2a2f38, X(T + u), y, zf, { t: 0.01 }); box(0.9, 1.15, 0.06, (u + y) % 3 < 1 ? 0xffd98a : 0x15191f, X(T + u), y, zf + sgn * 0.04, { t: 0 }); }); });
            [1.6, 5.2].forEach((u) => { box(1.1, 1.3, 0.1, 0x2a2f38, X(T + u), 1.9, zf, { t: 0.01 }); box(0.9, 1.05, 0.06, 0x15191f, X(T + u), 1.9, zf + sgn * 0.04, { t: 0 }); });
            box(1.0, 2.2, 0.1, 0x4a4f57, X(T + 7.2), 1.1, zf, { t: 0.015 });
            box(D + 0.5, 0.35, 0.5, 0xd9c6b6, X(T + D / 2), H + 0.12, zf + sgn * 0.1, { t: 0.02 });
            const pipe = Toon.make(new THREE.CylinderGeometry(0.1, 0.1, H - 0.4, 10), 0x6b7078, 0.02); pipe.position.set(X(T + 8.0), H / 2, zf + sgn * 0.1); scene.add(pipe);
          });
          box(0.5, 0.35, fz1 - fz0 + 0.5, 0xd9c6b6, X(-0.1), H + 0.12, zc, { t: 0.02 });   // cornisa del frente

          // ---- vidrios y cajas tirados en la vereda y en la entrada
          const shg = new THREE.BoxGeometry(1, 0.01, 1), shm = new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.6, depthWrite: false }), SN = 70, shards = new THREE.InstancedMesh(shg, shm, SN), dm = new THREE.Object3D();
          for (let k = 0; k < SN; k++) { const u = -0.2 + rr() * 2.0 - (rr() < 0.3 ? 0 : 0); const out = k % 3 !== 0; const uu = out ? -(0.1 + rr() * 1.7) : 0.5 + rr() * 1.6; dm.position.set(X(uu), uu < 0 ? 0.152 : 0.092, dz0 + 0.1 + rr() * (dz1 - dz0 - 0.2)); dm.rotation.set(0, rr() * 6.28, 0); const sc = 0.06 + rr() * 0.16; dm.scale.set(sc, 1, sc * (0.5 + rr())); dm.updateMatrix(); shards.setMatrixAt(k, dm.matrix); }
          shards.instanceMatrix.needsUpdate = true; shards.frustumCulled = false; scene.add(shards);
          const junk = []; for (let k = 0; k < 9; k++) junk.push({ x: X(-(0.2 + rr() * 1.6)), y: 0.14 + 0.04, z: dz0 + 0.3 + rr() * (dz1 - dz0 - 0.6), w: 0.2 + rr() * 0.12, h: 0.07, d: 0.12 + rr() * 0.08, c: cols[(rr() * cols.length) | 0], ry: rr() * 6.28 });
          inst(prods.concat(junk));
        }
        if (!PH) {
        label(o.name, 3.6, 0.7, o.bg, '#fff', 44, X(-0.05), 3.25, o.doorZ, ry);
        if (!o.home) label('ABIERTO', 0.95, 0.34, '#2d7d52', '#fff', 40, X(-0.05), 1.75, dz1 + 0.5, ry);
        if (o.facade) {
          [[iz0 - T, dz0], [dz1, iz1 + T]].forEach(([a, b]) => { const wl = b - a - 0.5; if (wl > 0.7) box(0.08, 1.4, wl, 0x9cc6d8, X(-0.04), 1.4, (a + b) / 2, { t: 0.01 }); });
          [4.6, 7.4].forEach((y) => { if (y < H - 0.9) [-1.8, 0, 1.8].forEach((dz) => { box(0.1, 1.4, 1.1, 0x2a2f38, X(-0.05), y, o.zc + dz, { t: 0.01 }); box(0.06, 1.15, 0.9, 0x15191f, X(-0.09), y, o.zc + dz, { t: 0 }); }); });
          const aw = Toon.box(1.1, 0.18, o.len - 0.4, o.accent, 0.03); aw.position.set(X(-0.55), 2.85, o.zc); aw.rotation.z = dir * 0.18; scene.add(aw);
        }
        if (o.home) furnishHome(o, X, T, D, iz0, iz1, CH, ry);
        } else { try { pharmacyBuild(); } catch (err) { console.error('Farmacia: error al construir', err); } }
      };
      (function callejon() {
        const brickTex = canvasTex(128, 128, (g) => {
          g.fillStyle = '#a3604a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(60,25,15,.55)'; g.lineWidth = 3;
          for (let y = 0; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y / 16) % 2 ? 0 : 32; x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } }
        });
        brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
        const brickMat = (rx, ry) => { const t = brickTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return Toon.mat(0xffffff, t); };
        const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(AX1 - AX0, AL + 0.4), Toon.mat(0x4d5157));
        asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(AXC, -0.006, RZ1 + AL / 2); scene.add(asphalt);
        box(AX1 - AX0, 0.06, 0.7, 0x8d9096, AXC, 0.03, RZ1 + 0.55, { t: 0.01 });
        // paredes: dos edificios altos, uno a cada lado, con ventanas y escaleras de incendio
        [[-13, AX0], [AX1, 13]].forEach(([a, b], k) => {
          const w = Toon.make(new THREE.BoxGeometry(b - a, WH, AL), BRICK, 0.04); w.material = brickMat(8, 5);
          w.position.set((a + b) / 2, WH / 2, RZ1 + AL / 2);
          if (k === 0) enterShop({ dir: -1, face: AX0, xb: -13, z0: RZ1, z1: AZ1, zc: 33.2, len: 5, depth: 8, doorZ: 33.2, doorW: 1.4, H: WH, mat: brickMat, floor: 0x8a6a45, accent: 0x2f5f9a, name: 'FERRETERÍA', bg: '#2f5f9a' });
          else enterShop({ dir: 1, face: AX1, xb: 13, z0: RZ1, z1: AZ1, zc: 29.5, len: 4.4, depth: 4.2, doorZ: 29.5, doorW: 1.4, H: WH, mat: brickMat, floor: 0x8a6a45, accent: 0xb54b3d, name: 'KIOSCO 24H', bg: '#b54b3d' });
          const fx = k ? AX1 - 0.05 : AX0 + 0.05, sg = k ? -1 : 1;
          [24.5, 28.5, 32.5, 36.5].forEach((z, i) => [4.6, 7.8, 11.0].forEach((y, j) => {
            box(0.1, 1.4, 1.1, 0x2a2f38, fx, y, z, { t: 0.01 });
            box(0.06, 1.15, 0.9, (i + j + k) % 5 === 0 ? 0xffd98a : 0x15191f, fx + sg * 0.05, y, z, { t: 0 });
          }));
          const fz = k ? 30.5 : 26.5;
          [3.4, 6.6, 9.8].forEach((y) => { box(0.9, 0.08, 2.6, 0x2b2f35, fx + sg * 0.45, y, fz, { t: 0.01 }); box(0.04, 0.9, 2.6, 0x2b2f35, fx + sg * 0.9, y + 0.45, fz, { t: 0 }); });
          [-1.25, 1.25].forEach((dz) => box(0.06, 6.6, 0.06, 0x2b2f35, fx + sg * 0.9, 6.6, fz + dz, { t: 0 }));
          const pipe = Toon.make(new THREE.CylinderGeometry(0.1, 0.1, WH - 0.5, 10), 0x6b7078, 0.02); pipe.position.set(fx + sg * 0.12, WH / 2, k ? 23.2 : 38.2); scene.add(pipe);
        });
        
        const slab = Toon.make(new THREE.BoxGeometry(AX1 - AX0, 7, 0.3), BRICK, 0.04); slab.material = brickMat(2, 2); slab.position.set(AXC, 7.3, RZ1 + 0.16); scene.add(slab);   // cierra el fondo sobre la puerta
        // volquetes, cajones, barriles: contra las paredes; el centro (x 3.6..6.4) queda libre
        const dumpster = (x, z, color) => { box(1.0, 1.1, 2.0, color, x, 0.65, z, { t: 0.02, solid: true }); box(1.08, 0.1, 2.08, 0x22262b, x, 1.25, z, { t: 0.015 }); };
        dumpster(3.05, 25.5, 0x2e6b46); dumpster(6.95, 34.0, 0x2f4f8f); dumpster(3.05, 36.5, 0x7a3b2e);
        [[6.9, 26.0, 0.9], [6.9, 27.0, 0.7]].forEach(([x, z, s]) => box(s, s, s, 0xc9985a, x, s / 2, z, { t: 0.015, solid: true }));
        const barrel = Toon.make(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), 0x2f6fd6, 0.025); barrel.position.set(3.0, 0.48, 30.5); scene.add(barrel); solid(2.65, 3.35, 30.15, 30.85);
        [[3.3, 27.6], [3.0, 28.0], [6.9, 38.0]].forEach(([x, z]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(x, 0.3, z); bag.scale.y = 0.85; scene.add(bag); solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3); });   // v95: bolsas con colisión
        [[5.0, 22.8, 1.6, 0.7], [4.4, 30.5, 1.2, 0.6], [5.8, 36.0, 1.4, 0.7]].forEach(([x, z, w, d]) => { const pd = new THREE.Mesh(new THREE.PlaneGeometry(w, d), decal(new THREE.MeshBasicMaterial({ color: 0x2c3036, transparent: true, opacity: 0.55 }))); pd.rotation.x = -Math.PI / 2; pd.position.set(x, 0.01, z); scene.add(pd); });
        // faroles: sobre la puerta y a mitad del callejón
        box(0.34, 0.22, 0.3, 0x2a2d33, AXC, 2.85, RZ1 + 0.3, { t: 0.012 });
        const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); lampBulb.position.set(AXC, 2.68, RZ1 + 0.3); scene.add(lampBulb);
        const alleyLight = new THREE.PointLight(0xffd9a0, 1.5, 12, 2); alleyLight.position.set(AXC, 2.5, RZ1 + 0.9); scene.add(alleyLight); Lighting.halo(AXC, 2.68, RZ1 + 0.3, { color: 0xffd9a0, size: 3.2, power: 0.55, flick: 'lamp', tag: 'farol' });
        box(0.3, 0.22, 0.3, 0x2a2d33, AX0 + 0.2, 3.2, 31, { t: 0.012 });
        const bulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); bulb2.position.set(AX0 + 0.38, 3.0, 31); scene.add(bulb2);
        const light2 = new THREE.PointLight(0xffd9a0, 1.3, 12, 2); light2.position.set(AX0 + 0.9, 3.0, 31); scene.add(light2); Lighting.halo(AX0 + 0.38, 3.0, 31, { color: 0xffd9a0, size: 3.2, power: 0.55, flick: 'lamp', tag: 'farol' });
        label('CALLEJÓN · PROHIBIDO ESTACIONAR', 3.4, 0.5, '#f2c230', '#111', 38, AX0 + 0.06, 3.3, 28.5, Math.PI / 2);
      })();

      // ---------- v110 · EXTERIOR DEL CALLEJÓN: ciudad que asoma detrás de los muros, cables, ropa tendida y carteles ----------
      // Todo está a más de 4,5 m de altura (o pegado al muro): no hay colisiones nuevas y el centro del callejón queda libre.
      {
        // torres detrás de los muros de ladrillo: desde el callejón se ven asomar por encima (hotel a la derecha, torre de oficinas a la izquierda)
        [-1, 1].forEach((sd) => { cityBuilding({ x: sd * 13.05, z: 25.6, ry: sd > 0 ? -Math.PI / 2 : Math.PI / 2, w: 8.6, h: 44, d: 12, tall: true, ext: true, kind: sd > 0 ? 'hotel' : 'torre' }); });
        const wire = (x0, y0, z0, x1, y1, z1, c) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), m = Toon.box(0.035, 0.035, L, c || 0x1b1d21, 0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.lookAt(x1, y1, z1); scene.add(m); return m; };
        // cables de luz y teléfono de pared a pared (con caída)
        [[23.2, 8.6, 7.9], [27.8, 9.4, 8.7], [31.5, 8.2, 7.6], [37.0, 9.0, 8.3]].forEach(([z, ya, yb], i) => { wire(AX0 + 0.05, ya, z, AX1 - 0.05, yb, z + (i % 2 ? 0.6 : -0.6)); wire(AX0 + 0.05, ya - 0.5, z + 0.4, AX1 - 0.05, yb - 0.4, z - 0.2, 0x2a2d33); });
        // ropa tendida
        [[25.5, 6.6], [34.5, 7.4]].forEach(([z, y], k) => {
          wire(AX0 + 0.1, y, z, AX1 - 0.1, y - 0.35, z, 0x6b5a48);
          [0xd24a43, 0xf2c230, 0x2f6fd6, 0xe8e8e0, 0x3f9b6a, 0xb54b3d, 0x8a3f7a].forEach((c, i) => { const x = AX0 + 0.7 + i * 0.66; const cl = Toon.box(0.42, i % 2 ? 0.8 : 0.55, 0.03, c, 0.01); cl.position.set(x, y - 0.17 - (x - AX0) * 0.0 - 0.38 - (i % 2 ? 0.1 : 0) - (x - AX0) / (AX1 - AX0) * 0.3, z); cl.rotation.z = (i % 3 - 1) * 0.06; scene.add(cl); });
        });
        // carteles de bandera que sobresalen de los muros (por encima de la cabeza)
        [[AX0, 1, 'BAR', '#2b2140', '#ff8ad8', 24.2], [AX1, -1, 'HOTEL', '#c1272d', '#fff', 27.0], [AX0, 1, 'PENSIÓN', '#1d6b4a', '#ffe28a', 36.2], [AX1, -1, 'FARMACIA 24H', '#2d7d52', '#fff', 33.5]].forEach(([wx, sg, txt, bg, fg, z]) => {
          box(1.5, 0.08, 0.08, 0x30353b, wx + sg * 0.75, 5.55, z, { t: 0 });
          slabel(txt, 1.5, 0.62, bg, fg, 52, wx + sg * 0.8, 5.1, z + 0.03, 0); slabel(txt, 1.5, 0.62, bg, fg, 52, wx + sg * 0.8, 5.1, z - 0.03, Math.PI);   // dos caras: se lee entrando y saliendo
        });
        // aires acondicionados, parabólicas y caños pegados a los muros
        [[AX0, 1, 26.2, 4.2], [AX0, 1, 30.8, 8.8], [AX0, 1, 36.0, 4.4], [AX1, -1, 24.2, 8.8], [AX1, -1, 31.5, 4.2], [AX1, -1, 36.2, 7.6]].forEach(([wx, sg, z, y], i) => {
          box(0.5, 0.45, 0.8, 0xc9ced4, wx + sg * 0.25, y, z, { t: 0.015 }); box(0.05, 0.3, 0.6, 0x7a7f86, wx + sg * 0.52, y, z, { t: 0 });
          if (i % 2 === 0) { const d = Toon.make(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8e8e0, 0.02); d.rotation.z = -sg * Math.PI / 2; d.position.set(wx + sg * 0.3, y + 1.4, z + 0.8); scene.add(d); }
        });
        // maceteros en las ventanas bajas
        [[AX0, 1, 28.5], [AX0, 1, 32.5], [AX1, -1, 28.5], [AX1, -1, 36.5]].forEach(([wx, sg, z], i) => { box(0.3, 0.18, 1.0, 0x8a5a48, wx + sg * 0.2, 3.95, z, { t: 0.01 }); for (let k = 0; k < 3; k++) { const b = Toon.make(new THREE.SphereGeometry(0.2, 8, 6), i % 2 ? 0x4aa85a : 0xd0527a, 0.02); b.position.set(wx + sg * 0.2, 4.2, z - 0.3 + k * 0.3); scene.add(b); } });
        // farolito colgante sobre el centro (luz cálida decorativa, sin PointLight)
        [29.0, 38.2].forEach((z) => { wire(AX0 + 0.05, 7.0, z, AXC, 6.7, z, 0x1b1d21); wire(AXC, 6.7, z, AX1 - 0.05, 7.0, z, 0x1b1d21); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); b.position.set(AXC, 6.5, z); scene.add(b); Lighting.halo(AXC, 6.5, z, { color: 0xffd08a, size: 2.6, power: 0.4, flick: 'lamp', tag: 'farol' }); });
      }
    // ---------- v121 · CASAS Y TIENDAS EXPLORABLES ----------
    // Seis locales de la avenida con entrada, varios cuartos, muebles, TV, gente y cosas escondidas (cajas de botín).
    // enterShop arma el cascarón (paredes, puerta, fachada, techo); acá se amuebla por dentro según o.home.
    // Coordenadas locales: u = profundidad desde la fachada hacia adentro (0,3 = cara interior del frente), w = z relativo al centro del local.
    // Las cajas de botín se anotan en window.HOME_LOOT (las crea el inventario) y la gente en window.HOME_PEOPLE (la crea trama/17_vecinos_de_las_casas).
    const HOME_REAL_LIGHTS = true;   // true = cada casa/tienda lleva una luz real (se ven mejor); false = solo halos (más liviano para PCs/celulares flojos)
    function furnishHome(o, X, T, D, iz0, iz1, CH, ry) {
      const zc = o.zc, dir = o.dir, hw = o.len / 2, UB = T + D;   // UB: cara interior del fondo
      const WOOD = 0x7a5232, DARK = 0x2a2f38, WHITE = 0xeeeeea, CLOTH = [0xb5524a, 0x4f7fb0, 0x5a9a6a, 0xd7a93a, 0x8a5aa6];
      window.HOME_LOOT = window.HOME_LOOT || []; window.HOME_PEOPLE = window.HOME_PEOPLE || [];
      const _c0 = colliders.length;   // v129: todo lo que se agrega desde acá es de la planta baja (no frena a quien está arriba)
      // caja por rangos: u0..u1 (profundidad), w0..w1 (ancho), y0..y1 (altura)
      const bx = (u0, u1, w0, w1, y0, y1, c, sol) => {
        const du = u1 - u0, dw = w1 - w0, h = y1 - y0; if (du < 0.01 || dw < 0.01 || h < 0.01) return null;
        return box(du, h, dw, c, X((u0 + u1) / 2), (y0 + y1) / 2, zc + (w0 + w1) / 2, { t: 0.012, solid: !!sol });
      };
      const wall = (c) => c || 0xe9e4d8;
      // tabique a profundidad u (cruza el ancho) con vanos [w0,w1]
      const wallU = (u, a, b, gaps, c) => { let p = a; gaps.forEach(([g0, g1]) => { bx(u - 0.08, u + 0.08, p, g0, 0, CH, wall(c), true); bx(u - 0.08, u + 0.08, g0, g1, 2.25, CH, wall(c), false); hingeDoor(X(u), zc + (g0 + g1) / 2, 'z', g1 - g0 - 0.04, [dir, 0], 'la puerta', { color: o.home === 'abandonada' ? 0x4a3a2a : 0x8a5a3a }); p = g1; }); bx(u - 0.08, u + 0.08, p, b, 0, CH, wall(c), true); };
      // tabique a ancho w (corre a lo hondo) con vanos [u0,u1]
      const wallW = (w, a, b, gaps, c) => { let p = a; gaps.forEach(([g0, g1]) => { bx(p, g0, w - 0.08, w + 0.08, 0, CH, wall(c), true); bx(g0, g1, w - 0.08, w + 0.08, 2.25, CH, wall(c), false); p = g1; }); bx(p, b, w - 0.08, w + 0.08, 0, CH, wall(c), true); };
      // ---- muebles ----
      const sofa = (u, w, fc, col) => {   // fc = +1 mira hacia el fondo, -1 mira hacia la calle
        bx(u - 0.42, u + 0.42, w - 0.95, w + 0.95, 0.08, 0.46, col, true);
        if (fc > 0) bx(u - 0.42, u - 0.2, w - 0.95, w + 0.95, 0.46, 0.98, col, false); else bx(u + 0.2, u + 0.42, w - 0.95, w + 0.95, 0.46, 0.98, col, false);
        bx(u - 0.42, u + 0.42, w - 1.05, w - 0.9, 0.46, 0.7, col, false); bx(u - 0.42, u + 0.42, w + 0.9, w + 1.05, 0.46, 0.7, col, false);
      };
      const table = (u, w, lu, lw, c) => { bx(u - lu / 2, u + lu / 2, w - lw / 2, w + lw / 2, 0.68, 0.76, c || WOOD, true); bx(u - lu / 2 + 0.1, u + lu / 2 - 0.1, w - lw / 2 + 0.1, w + lw / 2 - 0.1, 0, 0.68, 0x4a3320, false); };
      const chair = (u, w, col) => { bx(u - 0.2, u + 0.2, w - 0.2, w + 0.2, 0, 0.46, col || WOOD, true); };
      const bed = (u0, w0, wd, sheet) => { bx(u0, u0 + 2.0, w0, w0 + wd, 0.12, 0.48, WOOD, true); bx(u0 + 0.05, u0 + 1.95, w0 + 0.05, w0 + wd - 0.05, 0.48, 0.64, sheet, false); bx(u0 + 1.55, u0 + 1.92, w0 + 0.12, w0 + wd - 0.12, 0.64, 0.78, WHITE, false); };
      const wardrobe = (u0, u1, w0, w1) => { bx(u0, u1, w0, w1, 0, 2.15, 0x6b4a2b, true); bx(u0 - 0.01, u0 + 0.01, (w0 + w1) / 2 - 0.02, (w0 + w1) / 2 + 0.02, 0.2, 1.9, 0x2a1d10, false); };
      const counter = (u0, u1, w0, w1, top) => { bx(u0, u1, w0, w1, 0, 0.88, 0x9a8670, true); bx(u0, u1, w0, w1, 0.88, 0.94, top || 0xd8d4c8, false); };
      const fridge = (u0, u1, w0, w1) => { bx(u0, u1, w0, w1, 0, 1.85, WHITE, true); bx(u0 - 0.02, u0, (w0 + w1) / 2 - 0.03, (w0 + w1) / 2 + 0.03, 0.9, 1.4, 0x8d9096, false); };
      const plant = (u, w) => { const p = Toon.make(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), 0x8a5a3a, 0.02); p.position.set(X(u), 0.16, zc + w); scene.add(p); const l = Toon.make(new THREE.SphereGeometry(0.34, 8, 6), 0x3f8a4a, 0.03); l.position.set(X(u), 0.68, zc + w); l.scale.y = 1.25; scene.add(l); };
      const rug = (u0, u1, w0, w1, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(u1 - u0, w1 - w0), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(X((u0 + u1) / 2), 0.1, zc + (w0 + w1) / 2); scene.add(m); };
      // estante con productos en las dos caras (o en una): pu0..pu1 a lo hondo, w centro, wd grosor
      const shelf = (u0, u1, w, wd, faces, seed, cols) => {
        bx(u0, u1, w - wd / 2, w + wd / 2, 0, 1.95, 0x6b4a2b, true);
        const cc = cols || [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e0d0];
        const n = Math.max(2, Math.floor((u1 - u0 - 0.2) / 0.4));
        faces.forEach((fc, k) => [0.3, 0.85, 1.4].forEach((y, j) => { for (let i = 0; i < n; i++) bx(u0 + 0.12 + i * ((u1 - u0 - 0.4) / Math.max(1, n - 1)), u0 + 0.12 + i * ((u1 - u0 - 0.4) / Math.max(1, n - 1)) + 0.3, w + fc * (wd / 2 + 0.12) - 0.13, w + fc * (wd / 2 + 0.12) + 0.13, y, y + 0.34, cc[(i + j + k + seed) % cc.length], false); }));
      };
      // estante contra el fondo: largo a lo ancho (w0..w1), pegado a la profundidad u, productos hacia la sala
      const shelfW = (w0, w1, u, ud, seed) => {
        bx(u, u + ud, w0, w1, 0, 1.95, 0x6b4a2b, true);
        const cc = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e0d0], n = Math.max(2, Math.floor((w1 - w0 - 0.2) / 0.4));
        [0.3, 0.85, 1.4].forEach((y, j) => { for (let i = 0; i < n; i++) { const w = w0 + 0.12 + i * ((w1 - w0 - 0.4) / Math.max(1, n - 1)); bx(u - 0.26, u - 0.02, w, w + 0.3, y, y + 0.34, cc[(i + j + seed) % cc.length], false); } });
      };
      // televisor sobre mueble: u,w; fc: -1 mira a la calle, +1 mira al fondo; s: escala
      const tv = (u, w, fc, s) => {
        s = s || 1; const du = 0.22;
        bx(u - du, u + du, w - 0.55 * s, w + 0.55 * s, 0, 0.5, WOOD, true);
        bx(u - 0.07, u + 0.07, w - 0.5 * s, w + 0.5 * s, 0.5, 0.5 + 0.55 * s, 0x15171b, false);
        const st = canvasTex(64, 40, (g, cw, ch) => { for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) { const v = 90 + Math.floor(Math.random() * 120); g.fillStyle = 'rgb(' + (v - 30) + ',' + v + ',' + Math.min(255, v + 40) + ')'; g.fillRect(x, y, 2, 2); } });
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.92 * s, 0.5 * s), new THREE.MeshBasicMaterial({ map: st }));
        sc.position.set(X(u + fc * 0.075), 0.5 + 0.28 * s, zc + w); sc.rotation.y = fc < 0 ? ry : ry + Math.PI; scene.add(sc);
        Lighting.halo(X(u + fc * 0.9), 0.95, zc + w, { color: 0x7fb8ff, size: 2.8, power: 0.32, flick: 'fluo', tag: 'tv' });
      };
      const loot = (u, w, items, hidden) => window.HOME_LOOT.push({ x: X(u), z: zc + w, items: items, hidden: hidden !== false });
      const person = (u, w, p) => window.HOME_PEOPLE.push(Object.assign({ x: X(u), z: zc + w, yaw: dir > 0 ? -Math.PI / 2 : Math.PI / 2, turn: true, expr: 'worried' }, p));
      const boxes = (u, w, n) => { for (let i = 0; i < n; i++) { bx(u + (i % 2) * 0.05, u + 0.45 + (i % 2) * 0.05, w - 0.25, w + 0.25, i * 0.38, i * 0.38 + 0.38, i % 2 ? 0xc9985a : 0xb4854a, i === 0); } };
      const NOTE = {
        mercado: 'NOTA · «Cerramos a las 6. Las luces del barrio parpadean y la gente no vuelve. No salgan de noche. — Hernán»',
        casa: 'NOTA · «Mañana nos vamos con los de arriba. Dejé comida debajo de la cama. Si volvemos tarde, no abran.»',
        abuela: 'NOTA · «Nena, si venís a buscarme: las sombras odian la luz. Dejé las velas prendidas en la pieza del fondo.»',
        vieja: 'NOTA · «Esto no es de la casa. Lo escondí yo, detrás del armario. Si lo encontraste, suerte. Quedan pocos.»',
      };
      window.HOME_NOTES = Object.assign(window.HOME_NOTES || {}, NOTE);
      switch (o.home) {
        case 'market': {   // MINIMARKET: góndolas, caja, depósito al fondo con rincones escondidos
          [-2.6, -0.3, 2.0].forEach((w, i) => shelf(1.9, 5.8, w, 0.7, [-1, 1], i));
          shelf(1.9, 5.8, -hw + 0.28, 0.5, [1], 3);   // v129: el estante de la derecha se quitó, ahí sube la escalera
          counter(0.9, 1.5, -4.4, -2.3, o.accent); bx(0.95, 1.2, -3.6, -3.2, 0.94, 1.14, DARK, false); tv(1.2, -4.0, -1, 0.5);
          wallU(7.0, -hw, hw, [[-1.6, -0.2]]);
          shelfW(-4.6, -1.4, UB - 0.5, 0.5, 1); shelfW(1.0, 4.0, UB - 0.5, 0.5, 2);
          boxes(8.0, 4.7, 4); boxes(8.1, -4.9, 3); bx(7.9, 8.5, 2.4, 3.9, 0, 0.14, 0x8a6a45, false);   // cajas apiladas y una tarima
          loot(8.9, 4.75, ['municion', 'agua', 'pan']); loot(7.45, -4.85, ['nota_mercado', 'atun', 'galletas']);
          person(1.9, -3.7, { name: 'Don Hernán', skin: 0xd9a07a, shirt: 0xf4f4f4, pants: 0x2b3a67, hair: 'bald', hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0x9a9a9a, badge: 'ENCARGADO', sub: '#ffe0b3', lines: ['No tengo nada de plata para dar, solo comida.', 'Si vas a buscar algo, mirá bien el depósito. Yo escondí cosas.', 'Se fueron todos… yo me quedo cuidando el negocio.', 'De noche no abro. La luz de la góndola es lo único que me calma.'] });
          break;
        }
        case 'casa': {   // CASA FAMILIAR: living con TV, cocina y dormitorio
          rug(1.0, 3.6, -1.2, 2.0, 0x7b3f3f); sofa(2.3, 0.4, 1, CLOTH[1]); table(3.3, 0.4, 0.9, 0.55, 0x6b4a2b); tv(4.38, 0.4, -1, 1.1);
          table(1.9, -3.6, 1.6, 0.9, WOOD); [-0.9, 0.9].forEach((d) => { chair(1.9 + d, -4.3, CLOTH[2]); chair(1.9 + d, -2.9, CLOTH[2]); }); plant(0.7, -4.9);
          wallU(4.7, -hw, 3.85, [[-4.15, -3.05], [2.75, 3.85]]); wallW(0, 4.78, UB, []);   // v129: a la derecha del tabique queda libre la escalera (w 3,9..5,2)
          counter(8.5, UB, -5.1, -1.2); fridge(8.5, UB, -0.95, -0.15); table(6.5, -3.0, 1.2, 0.8, 0xb59a6a); chair(6.5, -2.2, CLOTH[0]);
          bed(7.2, 3.4, 1.5, CLOTH[4]); bx(8.5, 9.1, 2.6, 3.25, 0, 0.55, WOOD, true); wardrobe(5.1, 6.4, 0.2, 0.8); tv(5.3, 2.0, 1, 0.7);
          loot(7.7, -4.9, ['agua', 'pan', 'atun']); loot(8.9, 1.2, ['municion', 'nota_casa']);
          person(7.2, -2.3, { name: 'Doña Elvira', scale: 0.94, skin: 0xf0b090, shirt: 0xc7664a, skirt: 0x5b4a6e, hair: 'bun', hairColor: 0xe4e4e4, sub: '#ffd2c0', lines: ['Mi marido salió a buscar agua… ya pasaron dos días.', 'Revisá el dormitorio, hay una caja detrás de la cama.', 'Cierren bien la puerta cuando se vayan, por favor.', 'Anoche se oían cosas en la avenida. No me animo a mirar.'] });
          break;
        }
        case 'ferre': {   // FERRETERÍA: pasillos largos, mostrador y depósito
          shelf(1.2, 6.4, -hw + 0.28, 0.5, [1], 0, [0x2f5f9a, 0xd24a43, 0xf2c230, 0x8d9096]); shelf(2.3, 5.3, 0, 0.7, [-1, 1], 2, [0x3f9b6a, 0xf2c230, 0x8d9096, 0xd24a43]);
          counter(0.9, 1.5, -2.9, -1.1, o.accent); bx(1.0, 1.25, -2.2, -1.8, 0.94, 1.14, DARK, false);
          wallU(7.0, -hw, hw, [[-0.7, 0.7]]);
          boxes(8.0, -2.9, 5); boxes(8.0, 2.9, 4); [[7.5, -1.5], [7.7, 1.6]].forEach(([u, w]) => { const c = Toon.make(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10), 0xd24a43, 0.02); c.position.set(X(u), 0.17, zc + w); scene.add(c); });
          loot(8.9, -2.85, ['municion', 'municion']); loot(7.4, 2.95, ['botiquin']);
          person(8.1, 0.2, { name: 'Don Chucho', skin: 0xc68a5c, shirt: 0xd9892f, pants: 0x3a3a48, hair: 'short', hairColor: 0x2a1c12, glasses: true, sub: '#ffd9a0', lines: ['¡Shhh! Hablá bajo. Hace un rato pasaron por la vereda.', 'Todo lo que sirve está en el depósito. Llevate lo que quieras.', 'Si ves una sombra, no la mires fijo. Eso las atrae.'] });
          break;
        }
        case 'abuela': {   // CASA DE LA ABUELA: living con TV, pieza y baño
          rug(0.9, 3.4, -3.0, 1.0, 0x6a4d7c); tv(4.38, -2.5, -1, 1.0); sofa(2.7, -2.1, 1, CLOTH[3]); table(3.5, -2.1, 0.8, 0.5, 0x6b4a2b); plant(0.7, -2.9);
          wallU(4.7, -hw, 1.8, [[-1.8, -0.6], [0.6, 1.8]]); wallW(0, 4.78, UB, []);   // v129: escalera a la derecha (w 1,9..3,2)
          bed(6.6, -2.9, 1.4, CLOTH[0]); wardrobe(5.1, 6.3, -3.1, -2.2); bx(8.4, 9.0, -0.65, -0.1, 0, 0.55, WOOD, true);
          bx(8.3, UB, 0.35, 1.5, 0, 0.55, 0xeeeeea, true); bx(6.3, 6.9, 0.5, 1.0, 0, 0.42, 0xeeeeea, true); bx(7.0, 7.4, 3.0, 3.18, 0.9, 1.0, 0xdfe6ea, false); bx(7.0, 7.5, 2.8, 3.2, 0, 0.8, 0xeeeeea, true);
          loot(8.9, -2.85, ['galletas', 'cereal', 'nota_abuela']); loot(8.9, 2.9, ['botiquin', 'municion']);
          person(3.3, -0.2, { name: 'Abuela Nena', scale: 0.9, skin: 0xf0b090, shirt: 0x9a6bb0, skirt: 0x4a4a5e, hair: 'bun', hairColor: 0xf4f4f4, bigNose: true, sub: '#e6d3ff', lines: ['Ay, mijo, ¿vos sos el del supermercado?', 'Yo no me muevo de mi casa. Acá tengo mis cosas y mis velas.', 'Hay una cajita en el baño, detrás de la bañera, para quien la necesite.', 'La luz las espanta, acordate. Siempre una vela prendida.'] });
          break;
        }
        case 'consultorio': {   // CONSULTORIO: recepción con TV y dos salas de examen
          counter(1.4, 2.0, -3.1, -0.6, 0xcfd6d2); bx(1.5, 1.85, -2.2, -1.6, 0.94, 1.12, DARK, false); [2.6, 3.4].forEach((u) => chair(u, -0.2, 0x2f6fd6));
          tv(4.38, -2.5, -1, 0.8); plant(0.7, -2.9);
          wallU(4.7, -hw, 1.8, [[-1.8, -0.6], [0.6, 1.8]]); wallW(0, 4.78, UB, []);   // v129: escalera a la derecha (w 1,9..3,2)
          bed(6.4, -2.5, 1.1, 0xcfd6d2); bed(6.4, 1.4, 1.1, 0xcfd6d2); bx(5.1, 5.9, -3.1, -2.4, 0, 1.3, 0xcfd6d2, true); bx(6.5, 7.3, 2.65, 3.15, 0, 1.3, 0xcfd6d2, true);
          loot(8.9, -2.9, ['botiquin', 'botiquin']); loot(8.9, 2.9, ['municion', 'agua']);
          person(2.9, -1.8, { name: 'Dra. Mena', skin: 0xd9a07a, shirt: 0xf4f4f4, pants: 0x2f6fd6, hair: 'bun', hairColor: 0x2a1c12, glasses: true, badge: 'DOCTORA', sub: '#c9f1ff', lines: ['No tengo pacientes desde ayer… ni colegas.', 'En las salas de atrás quedaron botiquines. Servite.', 'Si te sentís mal, comé algo y descansá. La mente también se enferma.'] });
          break;
        }
        case 'abandonada': {   // CASA ABANDONADA: oscura, revuelta, con un cuarto escondido al fondo
          bx(1.0, 1.9, -2.4, -0.6, 0, 0.5, 0x5a4a38, true); bx(2.6, 3.4, 0.4, 1.0, 0, 0.5, 0x5a4a38, true); boxes(1.3, -2.8, 3); bx(3.8, 4.6, -3.0, -2.4, 0.0, 0.9, 0x4a3a2a, true);
          [[1.5, 1.6], [3.3, -1.2], [4.2, 0.6]].forEach(([u, w], i) => bx(u, u + 0.7, w, w + 0.18, 0.02, 0.05, 0x6b4a2b, false));
          wallU(5.5, -hw, 1.9, [[-2.2, -1.0]]);   // v129: la escalera pasa por la derecha
          bx(6.0, 8.0, 0.4, 1.4, 0.0, 0.2, 0x7a6a58, true); bx(6.2, 6.8, -0.9, -0.2, 0, 1.0, 0x6b4a2b, true);
          wardrobe(6.0, 7.2, -3.2, -2.4); boxes(8.0, 2.8, 4); bx(8.2, UB, -2.0, -1.2, 0, 1.2, 0x4a3a2a, true);
          Lighting.halo(X(7.5), 0.9, zc + 0.9, { color: 0xffa040, size: 3.0, power: 0.4, flick: 'fire', tag: 'vela' });
          loot(8.9, 2.95, ['municion', 'municion', 'botiquin']); loot(8.9, -2.85, ['nota_vieja', 'atun', 'agua']);
          break;
        }
        default: break;
      }
      // v129: lo de la planta baja no frena a quien está arriba; después se arma la puerta de entrada y el piso de arriba
      for (let i = _c0; i < colliders.length; i++) if (colliders[i].y1 === undefined && colliders[i].y0 === undefined) colliders[i].y1 = CH;
      {
        const fw = o.doorW || 1.4, openStart = o.home === 'market' || o.home === 'ferre' || o.home === 'consultorio';
        const fc = { market: 0x6c7a8a, ferre: 0x5a5f66, consultorio: 0xcfd6d2, abandonada: 0x4a3a2a }[o.home] || 0x8a5a3a, gl = o.home === 'market' || o.home === 'consultorio';
        if (fw > 1.7) [-1, 1].forEach((sg) => hingeDoor(X(T / 2), o.doorZ + sg * fw / 4, 'z', fw / 2 - 0.03, [dir, 0], 'la puerta', { color: fc, glass: gl, open: openStart }));
        else hingeDoor(X(T / 2), o.doorZ, 'z', fw - 0.05, [dir, 0], 'la puerta', { color: fc, glass: gl, open: openStart });
      }
      if (o.up && HOME_STAIRS[o.home]) furnishUp(o, X, T, D, iz0, iz1, CH, ry, HOME_STAIRS[o.home]);
    }
    // ---------- v129 · PUERTAS CON BISAGRA, ESCALERAS Y PISO DE ARRIBA ----------
    // Cada casa/local de la avenida (los 6 de furnishHome) ahora tiene: puerta de entrada y puertas entre cuartos que se abren con [E],
    // una escalera recta pegada a la pared derecha y un segundo piso amueblado (con cajas de botín, ventanas y su propio cielorraso).
    // Fede camina a nivel del piso: world.groundAt (02_utilidades/02_pisos_y_alturas.js) le da la altura y motor/player la sigue.
    const UP_Y = 3.25, UP_H = 2.8;   // altura del piso de arriba y espacio libre sobre él
    // escalera de cada casa: u0..u1 = tramo (profundidad desde la fachada), w0 = borde izquierdo (el derecho es la pared). Sube hacia el fondo.
    const HOME_STAIRS = {
      market: { u0: 1.9, u1: 7.0, w0: 3.9 }, casa: { u0: 0.9, u1: 6.0, w0: 3.9 },
      ferre: { u0: 1.2, u1: 6.4, w0: 1.9 }, abuela: { u0: 0.9, u1: 6.1, w0: 1.9 },
      consultorio: { u0: 0.9, u1: 6.1, w0: 1.9 }, abandonada: { u0: 0.9, u1: 6.1, w0: 1.9 },
    };
    // Puerta con bisagra que se abre con [E] (usa world.doors / toggleDoor, como la de la bodega).
    // (cx,cz) = centro del vano, axis = 'z' si el vano corre a lo largo de z (pared perpendicular a x) o 'x', width = ancho de la hoja,
    // S = [x,z] hacia dónde se abre la hoja. o: {y (piso), h, color, glass, open}
    function hingeDoor(cx, cz, axis, width, S, name, o) {
      o = o || {};
      const y = o.y || 0, HH = o.h || 2.1, th = 0.06;
      const A = axis === 'z' ? [0, 1] : [1, 0];
      const sg = (-A[1] * S[0] + A[0] * S[1]) > 0 ? 1 : -1;   // de qué jamba cuelga la hoja para que abra hacia S
      const Ax = A[0] * sg, Az = A[1] * sg;
      const hx = cx - Ax * width / 2, hz = cz - Az * width / 2;
      const _pb = batchOn; batchOn = false;   // la puerta se mueve: no se fusiona con el resto del edificio
      const outer = new THREE.Group(); outer.position.set(hx, y, hz); outer.rotation.y = Math.atan2(-Az, Ax); scene.add(outer);
      const hinge = new THREE.Group(); outer.add(hinge);
      box(width, HH, th, o.color || 0x8a5a3a, width / 2, HH / 2 + 0.03, 0, { parent: hinge, t: 0.012 });
      if (o.glass) box(width * 0.55, HH * 0.34, th + 0.02, 0xbfe6ff, width / 2, HH * 0.66, 0, { parent: hinge, t: 0.008 });
      box(0.06, 0.06, th + 0.2, 0x9aa0a6, width - 0.16, 1.0, 0, { parent: hinge, t: 0 });   // manija (sale a los dos lados)
      batchOn = _pb;
      const hw2 = width / 2 + 0.02, ht = 0.06;
      const col = axis === 'z' ? { minX: cx - ht, maxX: cx + ht, minZ: cz - hw2, maxZ: cz + hw2 } : { minX: cx - hw2, maxX: cx + hw2, minZ: cz - ht, maxZ: cz + ht };
      col.y1 = y + 3.0; if (y > 0) col.y0 = y - 0.05;
      const d = { g: hinge, x: cx, z: cz, open: !!o.open, ang: o.open ? 1 : 0, col, name: name || 'la puerta', y };
      if (d.open) hinge.rotation.y = -1.75; else colliders.push(col);
      doors.push(d);
      return d;
    }
    // Piso de arriba + escalera de una casa. Mismas coordenadas que furnishHome: u = profundidad (0,3 = cara interior del frente), w = z relativo al centro.
    function furnishUp(o, X, T, D, iz0, iz1, CH, ry, st) {
      const zc = o.zc, dir = o.dir, hw = o.len / 2, UB = T + D, Y2 = UP_Y, H2 = UP_H;
      const WOOD = 0x7a5232, WHITE = 0xeeeeea, CLOTH = [0xb5524a, 0x4f7fb0, 0x5a9a6a, 0xd7a93a, 0x8a5aa6];
      const u0 = st.u0, u1 = st.u1, w0 = st.w0;
      const xlo = (a, b) => Math.min(X(a), X(b)), xhi = (a, b) => Math.max(X(a), X(b));
      // caja por rangos, con la altura relativa al piso de arriba; sol = sólida (solo vale arriba)
      const bx = (a0, a1, b0, b1, y0, y1, c, sol) => {
        const du = a1 - a0, dw = b1 - b0, h = y1 - y0; if (du < 0.01 || dw < 0.01 || h < 0.01) return null;
        const m = box(du, h, dw, c, X((a0 + a1) / 2), Y2 + (y0 + y1) / 2, zc + (b0 + b1) / 2, { t: 0.012 });
        if (sol) solidY(xlo(a0, a1), xhi(a0, a1), zc + b0, zc + b1, Y2 - 0.05, Y2 + H2);
        return m;
      };
      const lootUp = (u, w, items) => window.HOME_LOOT.push({ x: X(u), z: zc + w, y: Y2, items: items, hidden: true });
      // ---- piso (con el hueco de la escalera) y cielorraso de arriba ----
      const slabCol = 0xe0d8c8;
      [[T, u0, -hw, hw], [u1, UB, -hw, hw], [u0, u1, -hw, w0]].forEach(([a0, a1, b0, b1]) => {
        if (a1 - a0 < 0.01 || b1 - b0 < 0.01) return;
        box(a1 - a0, 0.18, b1 - b0, slabCol, X((a0 + a1) / 2), Y2 - 0.11, zc + (b0 + b1) / 2, { t: 0.01 });
        box(a1 - a0, 0.02, b1 - b0, o.floor, X((a0 + a1) / 2), Y2 - 0.01, zc + (b0 + b1) / 2, { t: 0 });
        floors.push({ minX: xlo(a0, a1), maxX: xhi(a0, a1), minZ: zc + b0, maxZ: zc + b1, y: Y2 });
      });
      box(D, 0.18, o.len, 0xe9e2d2, X(T + D / 2), Y2 + H2 + 0.09, zc, { t: 0.01 });
      // ---- escalera: escalones macizos + rampa de caminar + costado, tope y baranda ----
      const N = 17, run = (u1 - u0) / N, rise = Y2 / N, sw = hw - w0;
      for (let i = 0; i < N; i++) { const top = (i + 1) * rise; box(run + 0.004, top, sw, i % 2 ? 0x8a6a45 : WOOD, X(u0 + (i + 0.5) * run), top / 2, zc + (w0 + hw) / 2, { t: 0.006 }); }
      floors.push({ minX: xlo(u0, u1), maxX: xhi(u0, u1), minZ: zc + w0, maxZ: zc + hw, ramp: { axis: 'x', a: X(u0), b: X(u1), ya: 0, yb: Y2 } });
      solidY(xlo(u0 + 0.7, u1), xhi(u0 + 0.7, u1), zc + w0 - 0.04, zc + w0 + 0.04);                // costado abierto (todas las alturas); arranca 0,7 m después del primer escalón para poder llegar desde la puerta
      solidY(X(u1) - 0.05, X(u1) + 0.05, zc + w0, zc + hw, undefined, Y2 * 0.8);                  // tope: desde abajo no se cuela debajo de los escalones
      solidY(X(u0) - 0.05, X(u0) + 0.05, zc + w0, zc + hw, Y2 - 0.1);                             // baranda de arriba, del lado de adelante del hueco
      { const L = Math.hypot(u1 - u0, Y2), pn = box(L, 0.5, 0.08, 0x5a3f26, X((u0 + u1) / 2), Y2 / 2 + 0.4, zc + w0 - 0.02, { t: 0.008 }); pn.rotation.z = dir * Math.atan2(Y2, u1 - u0); }   // zócalo inclinado del costado
      bx(u0, u1, w0 - 0.03, w0 + 0.03, 0, 0.95, 0x6b4a2b, false); bx(u0 - 0.03, u0 + 0.03, w0, hw, 0, 0.95, 0x6b4a2b, false);   // baranda del hueco
      // ---- ventanas del frente (adentro un vidrio claro, afuera marco oscuro) ----
      const winMat = new THREE.MeshBasicMaterial({ color: 0x9fc0d8 });
      (hw > 4 ? [-3.6, -1.2, 1.3, 3.7] : [-1.9, -0.3]).forEach((w) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), winMat); q.position.set(X(T + 0.012), Y2 + 1.45, zc + w); q.rotation.y = ry + Math.PI; scene.add(q);
        box(0.1, 1.3, 1.1, 0x2a2f38, X(-0.05), Y2 + 1.45, zc + w, { t: 0.01 }); box(0.06, 1.05, 0.9, 0x15191f, X(-0.09), Y2 + 1.45, zc + w, { t: 0 });
      });
      if (!o.dark) Lighting.halo(X(T + D / 2), Y2 + H2 - 0.3, zc, { color: 0xffe0b0, size: 4.5, power: 0.3, flick: 'fluo', tag: 'tienda' });
      // ---- muebles y tabiques ----
      const wallU2 = (u, a, b, gaps, c) => {
        let p = a; const col = c || 0xe9e4d8;
        gaps.forEach(([g0, g1]) => { bx(u - 0.07, u + 0.07, p, g0, 0, H2, col, true); bx(u - 0.07, u + 0.07, g0, g1, 2.15, H2, col, false); hingeDoor(X(u), zc + (g0 + g1) / 2, 'z', g1 - g0 - 0.04, [dir, 0], 'la puerta', { y: Y2, h: 2.05, color: o.home === 'abandonada' ? 0x4a3a2a : 0x8a5a3a }); p = g1; });
        bx(u - 0.07, u + 0.07, p, b, 0, H2, col, true);
      };
      const sofa = (u, w, fc, col) => {
        bx(u - 0.42, u + 0.42, w - 0.95, w + 0.95, 0.08, 0.46, col, true);
        if (fc > 0) bx(u - 0.42, u - 0.2, w - 0.95, w + 0.95, 0.46, 0.98, col, false); else bx(u + 0.2, u + 0.42, w - 0.95, w + 0.95, 0.46, 0.98, col, false);
        bx(u - 0.42, u + 0.42, w - 1.05, w - 0.9, 0.46, 0.7, col, false); bx(u - 0.42, u + 0.42, w + 0.9, w + 1.05, 0.46, 0.7, col, false);
      };
      const table = (u, w, lu, lw, c) => { bx(u - lu / 2, u + lu / 2, w - lw / 2, w + lw / 2, 0.68, 0.76, c || WOOD, true); bx(u - lu / 2 + 0.1, u + lu / 2 - 0.1, w - lw / 2 + 0.1, w + lw / 2 - 0.1, 0, 0.68, 0x4a3320, false); };
      const chair = (u, w, col) => bx(u - 0.2, u + 0.2, w - 0.2, w + 0.2, 0, 0.46, col || WOOD, true);
      const bed = (a0, b0, wd, sheet) => { bx(a0, a0 + 2.0, b0, b0 + wd, 0.12, 0.48, WOOD, true); bx(a0 + 0.05, a0 + 1.95, b0 + 0.05, b0 + wd - 0.05, 0.48, 0.64, sheet, false); bx(a0 + 1.55, a0 + 1.92, b0 + 0.12, b0 + wd - 0.12, 0.64, 0.78, WHITE, false); };
      const ward = (a0, a1, b0, b1) => bx(a0, a1, b0, b1, 0, 2.15, 0x6b4a2b, true);
      const plant = (u, w) => { const p = Toon.make(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), 0x8a5a3a, 0.02); p.position.set(X(u), Y2 + 0.16, zc + w); scene.add(p); const l = Toon.make(new THREE.SphereGeometry(0.34, 8, 6), 0x3f8a4a, 0.03); l.position.set(X(u), Y2 + 0.68, zc + w); l.scale.y = 1.25; scene.add(l); solidY(X(u) - 0.3, X(u) + 0.3, zc + w - 0.3, zc + w + 0.3, Y2 - 0.05, Y2 + 1.2); };
      const rug = (a0, a1, b0, b1, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, b1 - b0), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(X((a0 + a1) / 2), Y2 + 0.02, zc + (b0 + b1) / 2); scene.add(m); };
      const tv = (u, w, fc, s) => {
        s = s || 1; bx(u - 0.22, u + 0.22, w - 0.55 * s, w + 0.55 * s, 0, 0.5, WOOD, true); bx(u - 0.07, u + 0.07, w - 0.5 * s, w + 0.5 * s, 0.5, 0.5 + 0.55 * s, 0x15171b, false);
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.92 * s, 0.5 * s), new THREE.MeshBasicMaterial({ color: 0x5f86ad })); sc.position.set(X(u + fc * 0.075), Y2 + 0.5 + 0.28 * s, zc + w); sc.rotation.y = fc < 0 ? ry : ry + Math.PI; scene.add(sc);
      };
      const boxes = (u, w, n) => { for (let i = 0; i < n; i++) bx(u + (i % 2) * 0.05, u + 0.45 + (i % 2) * 0.05, w - 0.25, w + 0.25, i * 0.38, i * 0.38 + 0.38, i % 2 ? 0xc9985a : 0xb4854a, i === 0); };
      const shelf = (a0, a1, w) => {   // estante contra una pared lateral, con cajitas de colores
        bx(a0, a1, w - 0.25, w + 0.25, 0, 1.95, 0x6b4a2b, true);
        const cc = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e0d0], f = w < 0 ? 1 : -1, n = Math.max(2, Math.floor((a1 - a0 - 0.2) / 0.4));
        [0.3, 0.85, 1.4].forEach((y, j) => { for (let i = 0; i < n; i++) { const a = a0 + 0.12 + i * ((a1 - a0 - 0.4) / Math.max(1, n - 1)); bx(a, a + 0.3, w + f * 0.38, w + f * 0.12, y, y + 0.34, cc[(i + j) % cc.length], false); } });
      };
      switch (o.home) {
        case 'market': {   // departamento arriba del minimarket: living al frente, dormitorio al fondo (donde llega la escalera)
          wallU2(5.2, -hw, w0, [[-1.2, -0.1]]);
          rug(0.8, 4.6, -4.0, 1.0, 0x7b3f3f); sofa(1.2, -2.4, 1, CLOTH[1]); table(2.9, -2.4, 0.9, 0.6, 0x6b4a2b); tv(4.7, -2.4, -1, 1.0);
          table(3.4, 1.0, 1.4, 0.8, WOOD); chair(2.6, 1.0, CLOTH[2]); chair(4.2, 1.0, CLOTH[2]); chair(3.4, 0.1, CLOTH[2]); chair(3.4, 1.9, CLOTH[2]);
          plant(0.7, -4.7); plant(0.7, 3.1);
          bed(7.0, -4.3, 1.5, CLOTH[0]); bx(8.4, 8.9, -2.65, -2.25, 0, 0.5, WOOD, true); ward(8.6, 9.25, -1.7, -0.4); table(6.1, 1.9, 1.2, 0.7, 0xb59a6a); chair(6.1, 2.7, CLOTH[0]);
          lootUp(9.0, 1.4, ['municion', 'agua']); lootUp(9.0, 4.6, ['botiquin', 'pan']);
          break;
        }
        case 'casa': {   // dos dormitorios: el de los chicos al frente y el principal al fondo
          wallU2(5.0, -hw, w0, [[-1.0, 0.1]]);
          bed(0.7, -4.7, 1.3, CLOTH[1]); bed(0.7, -2.9, 1.3, CLOTH[2]); rug(0.6, 4.4, -1.2, 1.8, 0x4f7fb0); ward(3.3, 4.5, -5.15, -4.5);
          table(2.6, 0.5, 0.8, 0.8, WOOD); chair(2.6, 1.3, CLOTH[3]); plant(0.7, 3.0);
          bed(7.1, -4.4, 1.6, CLOTH[4]); bx(8.5, 9.0, -2.7, -2.25, 0, 0.5, WOOD, true); ward(8.6, 9.25, -1.9, -0.6); table(6.3, 1.4, 1.2, 0.7, 0xb59a6a); chair(6.3, 2.2, CLOTH[0]);
          lootUp(9.0, 0.9, ['agua', 'galletas', 'municion']); lootUp(9.0, 4.6, ['botiquin']);
          break;
        }
        case 'ferre': {   // depósito y oficina arriba de la ferretería
          shelf(1.2, 5.6, -hw + 0.25); table(2.4, -0.8, 1.5, 0.8, WOOD); chair(1.6, -0.8, CLOTH[0]); bx(0.45, 1.05, 0.0, 0.7, 0, 1.0, 0x8d9096, true);
          boxes(7.4, -2.6, 5); boxes(8.3, -0.9, 4); boxes(6.9, 0.3, 3); bx(7.9, 8.6, -3.05, -2.0, 0, 0.14, 0x8a6a45, false);
          lootUp(9.0, -1.9, ['municion', 'municion']); lootUp(9.0, 2.7, ['botiquin']);
          break;
        }
        case 'abuela': {   // sala de costura al frente y dormitorio al fondo
          wallU2(5.0, -hw, w0, [[-0.9, 0.1]]);
          rug(0.8, 4.4, -2.8, 0.8, 0x6a4d7c); sofa(1.5, -1.6, 1, CLOTH[3]); table(3.2, -1.6, 0.7, 0.5, 0x6b4a2b); plant(0.7, -2.9); table(3.8, 0.9, 0.9, 0.6, WOOD); chair(3.8, 0.3, CLOTH[0]);
          bed(6.7, -2.9, 1.4, CLOTH[0]); bx(8.5, 9.0, -1.45, -1.0, 0, 0.5, WOOD, true); ward(8.65, 9.25, -0.6, 0.3);
          lootUp(9.0, 2.7, ['galletas', 'botiquin']); lootUp(9.0, 1.0, ['municion', 'agua']);
          break;
        }
        case 'consultorio': {   // administración al frente y sala de descanso al fondo
          wallU2(5.0, -hw, w0, [[-0.9, 0.1]]);
          table(2.0, -1.7, 1.6, 0.8, 0xcfd6d2); chair(1.2, -1.7, CLOTH[1]); bx(1.0, 3.8, -3.15, -2.6, 0, 1.6, 0xcfd6d2, true); plant(0.7, 0.4);
          bed(6.5, -2.9, 1.1, 0xcfd6d2); bed(6.5, -1.5, 1.1, 0xcfd6d2); bx(8.5, 9.25, -0.35, 0.3, 0, 1.2, 0xcfd6d2, true);
          lootUp(9.0, 2.7, ['botiquin', 'botiquin']); lootUp(9.0, 1.1, ['agua', 'pan']);
          break;
        }
        case 'abandonada': {   // piso de arriba abandonado y oscuro
          wallU2(5.0, -hw, w0, [[-2.0, -1.0]]);
          bx(1.0, 3.0, -2.8, -1.6, 0, 0.25, 0x7a6a58, true); boxes(3.5, -0.5, 4); boxes(4.4, 0.7, 3);
          ward(8.55, 9.25, -3.0, -2.0); boxes(7.0, 0.8, 3); bx(6.5, 7.5, -3.1, -2.4, 0, 0.6, 0x5a4a38, true);
          Lighting.halo(X(7.8), Y2 + 0.9, zc + 0.2, { color: 0xffa040, size: 3.0, power: 0.4, flick: 'fire', tag: 'vela' });
          lootUp(9.0, 0.5, ['municion', 'botiquin']); lootUp(9.0, 2.7, ['atun', 'agua', 'municion']);
          break;
        }
        default: break;
      }
    }
      (function avenida() {
        const z0 = AZ1 - 0.1, z1 = ZEND, L = z1 - z0, zc = (z0 + z1) / 2;
        const road = new THREE.Mesh(new THREE.PlaneGeometry(26, L + 70), Toon.mat(0x353a40)); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.015, zc + 35);   // v111: la calle sigue 70 m más allá del límite (sin edificio que la cierre)
         scene.add(road);
        const lineTex = canvasTex(16, 64, (g) => { g.fillStyle = '#d9c24a'; g.fillRect(5, 0, 6, 36); });
        lineTex.wrapS = lineTex.wrapT = THREE.RepeatWrapping; lineTex.repeat.set(1, L / 6);
        const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, L), decal(new THREE.MeshBasicMaterial({ map: lineTex, transparent: true }))); cl.rotation.x = -Math.PI / 2; cl.position.set(0, 0.004, zc); scene.add(cl);
        const fires = [];
        const fire = (x, z, lit) => {
          const _pb = batchOn; batchOn = false;   // v71: llamas y humo se animan
          solid(x - 0.9, x + 0.9, z - 0.9, z + 0.9); let light = null;
          if (lit) { light = new THREE.PointLight(0xff5b18, 2.5, 13, 2); light.position.set(x, 2, z); scene.add(light); Lighting.halo(x, 1.6, z, { color: 0xff7a2a, size: 7, power: 0.55, flick: 'fire', tag: 'fuego' }); }
          // v108: fuego y humo nuevos (motor/fire.js): llamas en 3 capas, humo que sube y se aclara, brasas y resplandor. Los de la entrada (lit) llevan más detalle.
          const fx = Fire.make(scene, { x, z, s: lit ? 1.25 : 1.05, detail: lit ? 'high' : 'low', light, lightBase: 2.3 });
          fx.g.rotation.y = Math.random() * 6.283;   // cada fuego mira para un lado distinto
          fires.push({ x, z, light, fx, flames: [], smoke: [], phase: Math.random() * 5 }); batchOn = _pb;
        };
        const streetCar = (x, z, color, type) => { const g = buildCar(type, color); const L = Vehicles.halfLength(type) + 0.35; g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; scene.add(g); solid(x - 1.65, x + 1.65, z - L, z + L); };
        const smallAlley = (side, gap) => {   // callejón chico y cerrado, con basura
          const zm = (gap[0] + gap[1]) / 2, x0 = 12.9, x1 = 38, sx = (a) => side * a;
          const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, gap[1] - gap[0]), Toon.mat(0x4d5157)); fl.rotation.x = -Math.PI / 2; fl.position.set(sx((x0 + x1) / 2), -0.012, zm); scene.add(fl);
          building({ x: sx(x1 + 0.2), z: zm, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 5.2, h: 20, d: 10, style: 1, far: true });
          solid(side > 0 ? x1 : -x1 - 8, side > 0 ? x1 + 8 : -x1, gap[0] - 1, gap[1] + 1);
          const dump = (a, z, c) => { box(2.0, 1.1, 1.0, c, sx(a), 0.65, z, { t: 0.02, solid: true }); box(2.08, 0.1, 1.08, 0x22262b, sx(a), 1.25, z, { t: 0.015 }); };
          dump(18, gap[0] + 0.7, 0x2e6b46); dump(27, gap[1] - 0.7, 0x2f4f8f); dump(33, gap[0] + 0.7, 0x7a3b2e);
          box(0.9, 0.9, 0.9, 0xc9985a, sx(22), 0.45, gap[1] - 0.6, { t: 0.015, solid: true }); box(0.7, 0.7, 0.7, 0xb5834a, sx(22.9), 0.35, gap[1] - 0.5, { t: 0.015, solid: true });
          [[15, 0.9], [24, -1.0], [30, 0.8], [35, -0.7]].forEach(([a, dz]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(sx(a), 0.3, zm + dz); bag.scale.y = 0.85; scene.add(bag); solid(sx(a) - 0.3, sx(a) + 0.3, zm + dz - 0.3, zm + dz + 0.3); });   // v95: bolsas con colisión
          const br = Toon.make(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), 0x2f6fd6, 0.025); br.position.set(sx(30.5), 0.48, gap[1] - 0.6); scene.add(br); solid(sx(30.5) - 0.35, sx(30.5) + 0.35, gap[1] - 0.95, gap[1] - 0.25);
          const pd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), decal(new THREE.MeshBasicMaterial({ color: 0x2c3036, transparent: true, opacity: 0.55 }))); pd.rotation.x = -Math.PI / 2; pd.position.set(sx(20), 0.01, zm); scene.add(pd);
        };
        // v131: MANZANAS. Las filas de edificios se cortan con calles paralelas a la avenida (x 62-70 y 102-110, a ~40 m entre sí).
        // XCAR: la calle del carro (z 132-145) se alarga hasta x ±300 y termina en un edificio, para que en el final no se vea el vacío.
        const CUTS = [[62, 70], [102, 110]], XCAR = 300; MAPINFO.cuts = CUTS;
        const segsX = (a, b) => { let out = [[a, b]]; CUTS.forEach(([c0, c1]) => { out = out.flatMap(([p, q]) => (q <= c0 || p >= c1) ? [[p, q]] : [[p, Math.min(q, c0)], [Math.max(p, c1), q]].filter(([u, v]) => v - u > 0.05)); }); return out; };
        const solidRow = (side, a, b, za, zb) => segsX(a, b).forEach(([u, v]) => solid(side > 0 ? u : -v, side > 0 ? v : -u, za, zb));
        const rowBuild = (side, x0, x1, fn) => {   // recorre x0..x1 saltando los cortes (el edificio que invade un corte se acorta)
          for (let x = x0, i = 0, prev = -1; x < x1; i++) {
            const cut = CUTS.find(([c0, c1]) => x < c1 && x + 5 > c0);
            if (cut && x >= cut[0]) { x = cut[1]; continue; }
            let bw = 5 + rnd() * 8; const c2 = CUTS.find(([c0]) => c0 > x && x + bw > c0); if (c2) bw = c2[0] - x;
            const st = pickStyle(i + side, prev); prev = st; if (bw >= 2.5) fn(x, bw, st, i); x += bw;
          }
        };
        const sideStreet = (side, gap) => {
          if (gap[1] - gap[0] < 8) return smallAlley(side, gap);   // calle transversal abierta con cuadras a los dos lados
          // v130: fondo de cada fila = lo que cabe hasta la próxima calle o callejón (máx. 10 m). Antes todas medían 10 m: los cuerpos se
          // metían unos dentro de otros y tapaban los callejones chicos. Si sobran menos de 4 m no se pone edificio (queda un muro macizo).
          const pg = GAPS.filter((q) => q[1] <= gap[0] + 0.01).pop(), ng2 = GAPS.find((q) => q[0] >= gap[1] - 0.01);
          const dA = Math.min(10, gap[0] - (pg ? pg[1] : 53)), dB = Math.min(10, (ng2 ? ng2[0] : ZEND + 2) - gap[1]);
          const CARST = gap[0] === 132, XE = CARST ? XCAR : XS;   // v131: la calle del carro es larga
          const zm = (gap[0] + gap[1]) / 2, RW = CARST ? XCAR + 25 - 13 : SL + 73, rd = new THREE.Mesh(new THREE.PlaneGeometry(RW, gap[1] - gap[0]), Toon.mat(0x353a40)); rd.rotation.x = -Math.PI / 2; rd.position.set(side * (CARST ? 13 + RW / 2 : SCX + 36.5), -0.015, zm); scene.add(rd);
          rowBuild(side, 38, XS, (x, bw, st, i) => {
            if (dA >= 4) lotBuilding({ x: side * (x + bw / 2), z: gap[0], ry: 0, w: bw, h: rh(), d: dA, style: st, shop: true });
            if (dB >= 4) lotBuilding({ x: side * (x + bw / 2), z: gap[1], ry: Math.PI, w: bw, h: rh(), d: dB, style: pickStyle(i + 9, st), shop: true });
          });
          if (CARST) {   // tramo largo (x 150..300): edificios sencillos y lejanos (baratos) + edificio que cierra la calle
            for (let x = XS, i = 0, prev = -1; x < XE; i++) {
              const bw = 7 + rnd() * 7, st = pickStyle(i + side + 4, prev); prev = st;
              if (x < 215) { lotBuilding({ x: side * (x + bw / 2), z: gap[0], ry: 0, w: bw, h: rh(), d: dA, style: st, shop: true }); lotBuilding({ x: side * (x + bw / 2), z: gap[1], ry: Math.PI, w: bw, h: rh(), d: dB, style: pickStyle(i + 9, st), shop: true }); }
              else { building({ x: side * (x + bw / 2), z: gap[0], ry: 0, w: bw, h: 10 + rnd() * 18, d: dA, style: st, far: true, noMap: true }); building({ x: side * (x + bw / 2), z: gap[1], ry: Math.PI, w: bw, h: 10 + rnd() * 18, d: dB, style: st + 1, far: true, noMap: true }); }
              x += bw;
            }
            solid(side > 0 ? XE : -(XE + 4), side > 0 ? XE + 4 : -XE, gap[0] - dA - 1, gap[1] + dB + 1);   // muro al final de la calle: nadie sale del mapa
            building({ x: side * (XE + 2), z: zm, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: gap[1] - gap[0] + dA + dB + 6, h: 36, d: 14, style: 3, far: true, noMap: true });
          }
          solidRow(side, 38, XE + 2, gap[0] - dA - 1, gap[0]); solidRow(side, 38, XE + 2, gap[1], gap[1] + dB + 1);
          if (false) building({ x: side * (XS + 4), z: zm, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 14, h: 28 + rnd() * 10, d: 14, style: Math.floor(zm), far: true });
          streetCar(side * 22, zm + 2, CAR_COLORS[(Math.floor(zm) + side + 8) % 8], 'sedan');
        };
        [-1, 1].forEach((side, si) => {
          
          let z = 53, i = 0, prev = -1;
          while (z < z1 - 1) {
            const gap = GAPS.find((g) => z >= g[0] - 0.01 && z < g[1]);
            if (gap) { sideStreet(side, gap); z = gap[1]; continue; }
            const ng = GAPS.find((g) => g[0] > z); let w = 5 + rnd() * 8; if (ng && z + w > ng[0]) w = ng[0] - z;
            if (w < 3) { z = ng[0]; continue; }
            const st = pickStyle(i++ + si * 3, prev); prev = st;
            const isE = ESHOPS.some((q) => q.side === side && z < q.b - 0.01 && z + w > q.a + 0.01), bgr = (isE ? building : lotBuilding)({ x: side * 13.2, z: z + w / 2, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w, h: rh(), d: 10, style: st, shop: true });
            if (isE) bgr.visible = false;
            z += w;
          }
          for (let zz = 53; zz < z1; ) { const g = GAPS.find((q) => zz >= q[0] - 0.01 && zz < q[1]); if (g) { zz = g[1]; continue; } const ng = GAPS.find((q) => q[0] > zz); let w = 11 + rnd() * 3; if (ng && zz + w > ng[0]) w = ng[0] - zz; if (w < 3) { zz = ng[0]; continue; } tallBuilding({ x: side * 23.6, z: zz + w / 2, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w, h: 28 + rnd() * 26, d: 14, style: Math.floor(zz) + 4, far: true }); zz += w; }   // segunda fila (horizonte)
          [46, 62, 78, 94, 110, 126, 142, 158, 174, 190, 206, 222, 238].forEach((lz0) => { const inGap = GAPS.concat([[40, 53]]).find(([a, b]) => lz0 > a - 0.5 && lz0 < b + 0.5); let lz = lz0; if (inGap) { const dA = Math.abs(lz0 - inGap[0]), dB = Math.abs(inGap[1] - lz0); lz = dA <= dB ? inGap[0] - 1.6 : inGap[1] + 1.6; } lamp(side * 11.0, lz, -side); });   // v157: la farola va en el andén, junto a la esquina, no en medio de la boca de la calle
          LOTS.map((l) => (l[1] === ZEND ? [l[0], ZEND + 2] : l)).forEach((s) => {
            const sh = ESHOPS.find((q) => q.side === side && q.a === s[0]);
            if (!sh) return solid(side > 0 ? 13.1 : -38, side > 0 ? 38 : -13.1, s[0], s[1]);   // v130: 13,1 (antes 12,5: pared invisible sobre el andén)
            const pl = (c) => Toon.mat(c);
            const plasterTex = canvasTex(128, 128, (g, w, h) => {
              g.fillStyle = '#e5d2c2'; g.fillRect(0, 0, w, h);
              for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(120,90,70,.07)'; g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 3 + Math.random() * 8); }
              g.fillStyle = 'rgba(110,80,60,.28)'; g.fillRect(0, h - 5, w, 5);
            });
            plasterTex.wrapS = plasterTex.wrapT = THREE.RepeatWrapping;
            const plasterMat = (rx, ry) => { const t = plasterTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return Toon.mat(0xffffff, t); };
            enterShop({ dir: side, face: side * 13.2, xb: side * 23.2, z0: sh.a, z1: sh.b, zc: (sh.a + sh.b) / 2, len: sh.b - sh.a - 0.6, depth: sh.depth || 8, doorZ: sh.doorZ, doorW: sh.doorW || 1.4, home: sh.home, up: sh.up, dark: sh.dark, H: sh.H, mat: sh.pharmacy ? plasterMat : () => pl(sh.wall), floor: sh.floor, accent: sh.accent, name: sh.name, bg: sh.bg, facade: true, pharmacy: sh.pharmacy, CH: sh.CH, dz0: sh.dz0, dz1: sh.dz1, entL: sh.entL, entR: sh.entR });
            solid(side > 0 ? 23.2 : -38, side > 0 ? 38 : -23.2, sh.a, sh.b);
          });
        });
        // calle transversal (z 40..53): se sale del callejón y se gira a izquierda o derecha, entre cuadras de edificios
        [-1, 1].forEach((side) => {
          const rd = new THREE.Mesh(new THREE.PlaneGeometry(SL + 73, 13), Toon.mat(0x353a40)); rd.rotation.x = -Math.PI / 2; rd.position.set(side * (SCX + 36.5), -0.015, 46.5); scene.add(rd);
          rowBuild(side, 13, XS, (x, w, st, i) => {
            lotBuilding({ x: side * (x + w / 2), z: 40, ry: 0, w, h: rh(), d: 10, style: st, shop: true });
            if (x >= 37) lotBuilding({ x: side * (x + w / 2), z: 53, ry: Math.PI, w, h: rh(), d: 10, style: pickStyle(i + 7, st), shop: true });
          });
          solidRow(side, 13, XS + 2, 28, 40); solidRow(side, 38, XS + 2, 53, 64);
          if (false) building({ x: side * (XS + 4), z: 46.5, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 14, h: 30, d: 14, style: 3, far: true });
        });
        // fondo de la avenida: plaza cerrada por edificios
        for (let x = -26, i = 0; false && x < 26; i++) { const w = 8 + rnd() * 2; building({ x: x + w / 2, z: z1 + 0.5, ry: Math.PI, w, h: 16 + rnd() * 14, d: 10, style: i * 2 + 1, shop: true }); x += w; }
        for (let x = -50, i = 0; false && x < 50; i++) { const w = 12 + rnd() * 3; building({ x: x + w / 2, z: z1 + 11, ry: Math.PI, w, h: 34 + rnd() * 26, d: 14, style: i * 5 + 2, far: true }); x += w; }
        // carros abandonados y fuegos a lo largo de la avenida
        streetCar(-7.7, 49.2, 0x8c3030, 'sedan'); streetCar(7.7, 58.2, 0x40546b, 'van');
        // (z 130-195 queda libre de autos y fuegos: ahí pasan la escena del bus y la persecución)
        [[-9, 67, 3, 'hatch'], [8.5, 90, 5, 'sedan'], [-7.5, 96, 6, 'pickup'], [9, 108, 4, 'hatch'], [-8, 117, 7, 'sedan'], [8, 127, 1, 'van'], [-8, 196, 5, 'van'], [7.8, 208, 6, 'hatch'], [-8.3, 221, 2, 'pickup'], [8, 236, 1, 'sedan']].forEach((c) => streetCar(c[0], c[1], CAR_COLORS[c[2]], c[3]));
        [[-1, 46, true], [1, 46, true], [-1, 56, false], [1, 58.8, false], [-1, 88, false], [1, 99, false], [-1, 114, false], [1, 200, false], [-1, 218, false], [1, 234, false]].forEach((f) => fire(f[0] * 10.2, f[1], f[2]));
        // ---- mejoras: calzada, andenes, afiches y vegetación ----
        const flat = (pw, pd, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };
        const white = decal(new THREE.MeshBasicMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.85 }));
        // v157 · SUELO DE LA CIUDAD. Debajo de la avenida y las calles laterales no había suelo (solo calles, andenes y edificios): entre filas de edificios,
        //   en los callejones chicos, en los bordes y al final de la avenida se veía el fondo del cielo (~10.000 m² vacíos). Ahora hay una losa gris bajo todo.
        flat(900, 340, Toon.mat(0x5b5f66), 0, -0.045, 38 + 170);
        // v157 · ajusta una coordenada z para que un objeto de ±m metros quede dentro de una manzana (LOTS) y no en la boca de una calle (donde no hay andén); null si no cabe
        const snapLot = (z, m) => { let best = null, bd = 1e9; LOTS.forEach(([a, b]) => { if (b - a < 2 * m + 0.4) return; const zz = Math.min(Math.max(z, a + m + 0.2), b - m - 0.2), dd = Math.abs(zz - z); if (dd < bd) { bd = dd; best = zz; } }); return bd <= 6 ? best : null; };
        const zebra = canvasTex(128, 32, (g, gw, gh) => { g.fillStyle = '#e8e8e0'; for (let x = 0; x < gw; x += 32) g.fillRect(x, 0, 16, gh); });
        zebra.wrapS = zebra.wrapT = THREE.RepeatWrapping; zebra.repeat.set(5, 1);
        [55, 70.8, 86.2, 100.8, 116.2, 130.8, 146.2, 162.8, 178.2, 192.8, 208.2, 224.8, 240.2].forEach((cz) => flat(21, 3, decal(new THREE.MeshBasicMaterial({ map: zebra, transparent: true, opacity: 0.8 })), 0, 0.006, cz));   // cruces peatonales
        [[-3, 62], [3.5, 90], [-4, 96], [2, 118], [-2.5, 47], [4, 66], [-3, 128], [3, 139], [-4, 155], [2, 166], [-3, 180], [3, 200], [-4, 215], [2, 230]].forEach(([x, z]) => { const mh = flat(0.9, 0.9, decal(new THREE.MeshBasicMaterial({ color: 0x1c1f23 })), x, 0.007, z); mh.geometry = new THREE.CircleGeometry(0.45, 14); });   // alcantarillas
        [[-5, 60, 3, 1.4], [6, 86, 2.4, 1.8], [-2, 107, 3.2, 1.5], [4, 120, 2.6, 1.6], [-3, 135, 3, 1.5], [5, 156, 2.8, 1.6], [-4, 190, 3, 1.5], [4, 222, 2.8, 1.6]].forEach(([x, z, a, b]) => flat(a, b, decal(new THREE.MeshBasicMaterial({ color: 0x24282d, transparent: true, opacity: 0.7 })), x, 0.006, z));   // parches de asfalto
        const curbTex = canvasTex(64, 64, (g) => { g.fillStyle = '#9a9a9c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(40,40,44,.55)'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); });
        curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping; curbTex.repeat.set(2, L / 1.1);
        LOTS.forEach(([a, b]) => [-1, 1].forEach((side) => {   // andenes por tramos: no tapan las calles transversales
          const len = b - a, cz = (a + b) / 2, t = curbTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, len / 1.1);
          const sw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, len), Toon.mat(0xffffff, t)); sw.position.set(side * 12.05, 0.07, cz); scene.add(sw);   // v130: el andén llega hasta la fachada (x 13,2); antes quedaba una ranura de 0,2 m   // v157: el scene.add(sw) había quedado DENTRO del comentario (v130) y los andenes de la avenida no se dibujaban
          box(0.16, 0.18, len - 0.02, 0xc4c4be, side * 10.97, 0.09, cz, { t: 0.01 });   // v95: 1 cm hacia la calle y 2 cm más corto: ya no comparte cara con la losa
          flat(0.15, len, white, side * 10.45, 0.005, cz);
        }));
        // v157 · ESQUINAS Y BOCAS DE CALLE. El andén de la avenida terminaba en seco en el borde de cada calle transversal y el de la calle empezaba en x 13: no se tocaban
        //   (quedaba un cuadrado sin piso en la esquina). Ahora cada esquina tiene su losa que une los dos andenes (con cordón) y en los callejones chicos (cerrados) el andén cruza la boca.
        GAPS.concat([[40, 53]]).forEach(([zA, zB]) => [-1, 1].forEach((side) => {
          const tn = () => { const t = curbTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t; };
          const pad = (z0, z1) => { const sw2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, z1 - z0), Toon.mat(0xffffff, tn())); sw2.position.set(side * 12.05, 0.07, (z0 + z1) / 2); scene.add(sw2); box(0.16, 0.18, z1 - z0 - 0.02, 0xc4c4be, side * 10.97, 0.09, (z0 + z1) / 2, { t: 0.01 }); };
          if (zB - zA < 8) pad(zA, zB);                  // callejón chico y cerrado: el andén de la avenida pasa de largo
          else { pad(zA, zA + 2.1); pad(zB - 2.1, zB); } // calle abierta: losas de esquina (2,1 m = ancho del andén de la calle)
        }));
        const POS = [['SE BUSCA\nPERSONA\nDESAPARECIDA', '#f4f4ee', '#a01818'], ['NO SALGAS\nDE NOCHE', '#d42a2a', '#fff'], ['EVACUACIÓN\nPUNTO C', '#2b3a67', '#f2c230'], ['¿LA VISTE?\nLLAMÁ AL\n555-0142', '#e6d3ff', '#222'], ['CONCIERTO\nSÁBADO 9PM', '#ffd36b', '#222'], ['OFERTA\n2x1', '#2d7d52', '#fff']];
        let pi = 0; [[-1, [57, 68, 88, 90, 116]], [1, [58, 67, 86, 98, 116]]].forEach(([side, zs]) => zs.forEach((z) => { const pp = POS[pi++ % POS.length]; if (doorNear(side, z, 1.2)) return; label(pp[0], 0.8, 1.0, pp[1], pp[2], 34, side * 12.82, 1.55, z, side > 0 ? -Math.PI / 2 : Math.PI / 2); }));
        label(POS[0][0], 0.8, 1.0, POS[0][1], POS[0][2], 34, AX0 + 0.06, 1.7, 23.5, Math.PI / 2); label(POS[1][0], 0.8, 1.0, POS[1][1], POS[1][2], 34, AX1 - 0.06, 1.7, 36.5, -Math.PI / 2);   // afiches en el callejón
        const tree = (x, z, dead) => {
          MAPINFO.trees.push([x, z, !!dead]);
          const tr = Toon.make(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), 0x6b4a2b, 0.04); tr.position.set(x, 1.1, z); addB(tr, x, z);
          if (!dead) { [[0, 3.1, 0, 1.25], [0.6, 2.7, 0.3, 0.8]].forEach(([dx, y, dz, r]) => { const c = Toon.make(new THREE.SphereGeometry(r, 12, 9), 0x3f9a4f, 0.05); c.position.set(x + dx, y, z + dz); addB(c, x, z); }); }
          else { [[0.5, 0.5], [-0.5, 0.4], [0, -0.6]].forEach(([dx, dz]) => { const br = Toon.make(new THREE.CylinderGeometry(0.04, 0.07, 1.4, 6), 0x4a3320, 0.02); br.position.set(x + dx * 0.6, 2.7, z + dz * 0.6); br.rotation.z = -dx * 0.9; br.rotation.x = dz * 0.9; addB(br, x, z); }); }
          box(0.9, 0.2, 0.9, 0x77736c, x, 0.2, z, { t: 0.015 }); solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
        };
        [-1, 1].forEach((side, si) => {
          [[62, 0], [104, 1], [121, 0], [128, 1], [150, 0], [164, 1], [176, 0], [196, 1], [208, 0], [230, 1]].forEach(([z, d], k) => { { const zt = snapLot(z + si, 1.0); if (zt !== null && !doorNear(side, zt, 1.8) && ((k + si) % 2 === 0 || k === 1)) tree(side * 11.9, zt, d); } });   // v157: snapLot = nunca en la boca de una calle                                                        // árboles (algunos secos)
          [58, 66, 89, 99, 116.5, 126, 148, 160, 178, 200, 220, 240].forEach((z0, k) => { const z = snapLot(z0, 0.7); if (z === null) return; const b = Toon.make(new THREE.SphereGeometry(0.5, 10, 8), k % 2 ? 0x4e8f3c : 0x6a8f34, 0.04); b.position.set(side * 12.3, 0.45, z); b.scale.set(1, 0.8, 1.3); scene.add(b); if (!doorNear(side, z, 1.8)) solid(side * 12.3 - 0.45, side * 12.3 + 0.45, z - 0.55, z + 0.55); });   // v95: colisión (salvo junto a puertas de tienda)   // arbustos
        });
        // ---- calles laterales: andenes, líneas, cruces, árboles y vegetación ----
        const dashH = canvasTex(64, 16, (g) => { g.fillStyle = '#d9c24a'; g.fillRect(0, 5, 36, 6); }); dashH.wrapS = dashH.wrapT = THREE.RepeatWrapping; dashH.repeat.set(SL / 6, 1);
        const zebraZ = canvasTex(32, 128, (g, gw, gh) => { g.fillStyle = '#e8e8e0'; for (let y = 0; y < gh; y += 32) g.fillRect(0, y, gw, 16); }); zebraZ.wrapS = zebraZ.wrapT = THREE.RepeatWrapping; zebraZ.repeat.set(1, 6);
        [[40, 53], [72, 85], [102, 115], [132, 145], [164, 177], [194, 207], [226, 239]].forEach(([zA, zB], li) => {
          const zm = (zA + zB) / 2, CARST = zA === 132, LEN = CARST ? XCAR - 13 : SL, CX = 13 + LEN / 2;   // v131: la calle del carro (132-145) es larga
          [-1, 1].forEach((side) => {
            const dashL = dashH.clone(); dashL.needsUpdate = true; dashL.wrapS = dashL.wrapT = THREE.RepeatWrapping; dashL.repeat.set(LEN / 6, 1);
            flat(LEN, 0.5, decal(new THREE.MeshBasicMaterial({ map: dashL, transparent: true })), side * CX, 0.004, zm);                                 // línea central
            flat(3, zB - zA - 4.2, decal(new THREE.MeshBasicMaterial({ map: zebraZ, transparent: true, opacity: 0.8 })), side * 15.4, 0.006, zm);       // cruce peatonal
            [zA, zB].forEach((zEdge, e) => {
              const zs = e ? zEdge - 1.05 : zEdge + 1.05, tx = (a) => { const t = curbTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(LEN / 1.1, 2); return t; };
              const sw = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.14, 2.1), Toon.mat(0xffffff, tx())); sw.position.set(side * CX, 0.07, zs); scene.add(sw);   // andén
              box(LEN, 0.18, 0.16, 0xc4c4be, side * CX, 0.09, e ? zEdge - 2.18 : zEdge + 2.18, { t: 0.01 });                                              // cordón
              flat(LEN, 0.15, white, side * CX, 0.005, e ? zEdge - 2.6 : zEdge + 2.6);                                                                       // línea de borde
              for (let k = 0; k < 16; k++) { const tx0 = side * (19 + k * 9 + (e ? 4 : 0)); if (Math.abs(Math.abs(tx0) - 15.4) < 2 || CUTS.some(([c0, c1]) => Math.abs(tx0) > c0 - 1.5 && Math.abs(tx0) < c1 + 1.5)) continue; tree(tx0, zs, (k + li + e) % 3 === 2); }
              if (CARST) for (let k = 0; k < 8; k++) tree(side * (170 + k * 18 + (e ? 9 : 0)), zs, (k + e) % 3 === 2);   // tramo largo: árboles más espaciados
              for (let k = 0; k < 13; k++) { const b = Toon.make(new THREE.SphereGeometry(0.5, 10, 8), k % 2 ? 0x4e8f3c : 0x6a8f34, 0.04); b.position.set(side * (23 + k * 10 + (e ? 3 : 0)), 0.45, e ? zEdge - 0.7 : zEdge + 0.7); b.scale.set(1.3, 0.8, 1); scene.add(b); solid(b.position.x - 0.55, b.position.x + 0.55, b.position.z - 0.4, b.position.z + 0.4); }   // arbustos (v95: con colisión)
              [28, 48, 64, 84, 100, 120, 136].concat(CARST ? [160, 190, 220, 250, 280] : []).forEach((lx) => { const cc = CUTS.find(([c0, c1]) => lx > c0 - 1 && lx < c1 + 1); if (cc) lx = cc[1] + 1.5; lamp(side * lx, zs + (e ? -0.5 : 0.5), side); });   // las farolas no caen sobre las calles nuevas
            });
          });
        });
        // ---- v131 · calles paralelas a la avenida que cortan las filas en MANZANAS (andenes, cruces peatonales y cierres en los extremos) ----
        {
          const NZ0 = 30, NZ1 = ZEND + 2, cz0 = (NZ0 + NZ1) / 2, allGaps = [[40, 53]].concat(GAPS);
          const segs = []; { let z = NZ0; allGaps.forEach(([a, b]) => { if (a > z) segs.push([z, a]); z = Math.max(z, b); }); if (z < NZ1) segs.push([z, NZ1]); }
          const zebraC = zebra.clone(); zebraC.needsUpdate = true; zebraC.wrapS = zebraC.wrapT = THREE.RepeatWrapping; zebraC.repeat.set(2.5, 1);
          const dashV = canvasTex(16, 64, (g) => { g.fillStyle = '#d9c24a'; g.fillRect(5, 0, 6, 36); }); dashV.wrapS = dashV.wrapT = THREE.RepeatWrapping; dashV.repeat.set(1, (NZ1 - NZ0) / 6);
          CUTS.forEach(([c0, c1], ci) => [-1, 1].forEach((side) => {
            const cx = side * (c0 + c1) / 2, cw = c1 - c0;
            flat(cw, NZ1 - NZ0, Toon.mat(0x353a40), cx, -0.014, cz0);   // calzada
            flat(0.5, NZ1 - NZ0, decal(new THREE.MeshBasicMaterial({ map: dashV, transparent: true })), cx, 0.004, cz0);   // línea central
            segs.forEach(([za, zb]) => [-1, 1].forEach((e) => {   // andenes y cordones en cada borde
              const len = zb - za; if (len < 2) return; const ex = cx + e * (cw / 2 - 1.05);
              const sw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, len), Toon.mat(0x9a9a9c)); sw.position.set(ex, 0.07, (za + zb) / 2); scene.add(sw);
              box(0.16, 0.18, len - 0.02, 0xc4c4be, cx + e * (cw / 2 - 2.18), 0.09, (za + zb) / 2, { t: 0.01 });
            }));
            allGaps.forEach(([a, b]) => { if (b - a < 8) return; [a - 1.6, b + 1.6].forEach((zc) => flat(cw - 0.6, 2.4, decal(new THREE.MeshBasicMaterial({ map: zebraC, transparent: true, opacity: 0.8 })), cx, 0.006, zc)); });   // cruces peatonales en las esquinas
            [[NZ0, 0], [NZ1, Math.PI]].forEach(([zc, ry], k) => {   // cierre en cada extremo: edificio + muro invisible (nadie sale del mapa)
              building({ x: cx, z: zc + (k ? 0 : 0), ry, w: cw + 6, h: 26 + ((ci + k) % 3) * 6, d: 12, style: 2 + ci + k, far: true, noMap: true });
              solid(Math.min(cx - cw / 2 - 1, cx + cw / 2 + 1), Math.max(cx - cw / 2 - 1, cx + cw / 2 + 1), k ? zc : zc - 3, k ? zc + 3 : zc);
            });
          }));
        }
        streetExteriorFires = fires;
      })();
      batchOn = false;
      }

      // franjas de precaución en el piso, a los dos lados de la puerta
      const stripeTex = canvasTex(256, 64, (g, w, h) => {
        g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#111';
        for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 24, h); g.lineTo(x + 24 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); }
      });
      [9.55, 11.75].forEach((z) => {
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.45), decal(new THREE.MeshBasicMaterial({ map: stripeTex })));
        sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.008, z);
        scene.add(sp);
      });
    })();

    function toggleDoor(d) {
      d.open = !d.open;
      const i = colliders.indexOf(d.col);
      if (d.open) { if (i >= 0) colliders.splice(i, 1); } else if (i < 0) colliders.push(d.col);
    }

    flushBatches();
    // v41: lo que está detrás del súper (z > 40, la avenida) no se ve desde adentro pero three.js lo dibuja igual (no hay oclusión).
    // Se guarda la lista para ocultarlo mientras el jugador está dentro (main.js).
    const farObjs = [];
    scene.children.forEach((c) => { if (c.isLight || c === cloudG || !c.position) return; const zz = c.userData && c.userData.zz0 !== undefined ? c.userData.zz0 : c.position.z; if (zz >= (c.userData && c.userData.zz0 !== undefined ? 30 : 40)) farObjs.push(c); });
    flushProducts();

    // ---------- v106 · ACCIDENTE de la calle del frente (choque frontal + auto que embiste por atrás) ----------
    // Antes los autos «chocaban» deslizándose hasta la puerta del súper, se inclinaban y giraban en el lugar sin parar.
    // Ahora es una secuencia con tiempos (todo se calcula con una fórmula del tiempo transcurrido, sin integrar: no depende de los FPS):
    //   1) A (sedán rojo, carril +X) invade el carril contrario y B (furgoneta amarilla) vira: choque frontal desfasado delante de la puerta.
    //   2) C (hatchback, detrás de B) frena tarde, esquiva y le pega a B por atrás ~1,7 s después.
    //   3) Quedan trabados en la calle: humo, fuego en B, luces de emergencia, vidrios, frenadas marcadas en el asfalto.
    // Se dispara con world.startCrash() (la alerta lo llama) o, de respaldo, al ponerse rojo el cielo (mood > 0,32).
    // world.onCrash(nombre) avisa a la historia para los sonidos: 'horn' | 'screech' | 'hit' | 'glass' | 'hit2' | 'fire'.
    const CR = { started: false, instant: false, t: 0, T1: 0, T2: 0, cars: null, events: [], fired: 0, settled: false, rest: null };
    const CRL = { A: STREET_ZC + 2.5, B: STREET_ZC - 2.5 };   // carriles: A va hacia +X, B y C hacia −X
    const CR_HL = 2.4, CR_XM = -1.0;                           // medio largo de los autos y x del punto de choque (frente al súper)
    const CR_KV = 1.9, CR_KW = 2.3;                            // frenado de lo que se desliza / de lo que gira tras el golpe
    const crLcg = (() => { let s = 90210; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();   // propio: no toca la semilla del mundo
    const crSm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    const crMat = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
    const crFx = new THREE.Group(); crFx.userData.noZone = true; crFx.visible = false; scene.add(crFx);

    // piezas que vuelan (vidrios, plásticos, faros) — 2 golpes
    const gShard = new THREE.BoxGeometry(0.16, 0.02, 0.11), gBit = new THREE.BoxGeometry(0.22, 0.07, 0.15), gSpark = new THREE.BoxGeometry(0.07, 0.07, 0.07);
    const mGlass = crMat(0xbfe6f7), mPlastic = crMat(0x26282c), mRed = crMat(0xc4272a), mSpark = crMat(0xffd45a);
    const crBits = [];
    for (let i = 0; i < 44; i++) {
      const big = i % 7 === 3, mesh = new THREE.Mesh(big ? gBit : gShard, big ? (i % 2 ? mPlastic : mRed) : mGlass);
      const sc = 0.7 + crLcg() * 1.4; mesh.scale.set(sc, 1, sc); mesh.visible = false; crFx.add(mesh);
      const a = crLcg() * Math.PI * 2, sp = 1.5 + crLcg() * 5.5;
      crBits.push({ m: mesh, g: i < 28 ? 1 : 2, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.8, vy: 2 + crLcg() * 3.5, ry: crLcg() * 6.28, spin: (crLcg() - 0.5) * 14, rx: crLcg() < 0.5 ? -9 : 9 });
    }
    const crSparks = [];
    for (let i = 0; i < 20; i++) {
      const mesh = new THREE.Mesh(gSpark, mSpark); mesh.visible = false; crFx.add(mesh);
      const a = crLcg() * Math.PI * 2, sp = 2 + crLcg() * 4;
      crSparks.push({ m: mesh, g: i < 10 ? 1 : 2, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1.5 + crLcg() * 3 });
    }
    // frenadas marcadas (2 huellas por auto)
    const gSkid = new THREE.PlaneGeometry(1, 0.26); gSkid.rotateX(-Math.PI / 2);
    const mSkid = decal(crMat(0x16171a, { transparent: true, opacity: 0.62, depthWrite: false }));
    const crSkids = [];
    for (let i = 0; i < 6; i++) { const mesh = new THREE.Mesh(gSkid, mSkid); mesh.visible = false; crFx.add(mesh); crSkids.push({ m: mesh }); }
    // luces de emergencia, humo y llamas: van pegados a cada auto (se mueven con él)
    const gLamp = new THREE.BoxGeometry(0.2, 0.14, 0.16), gPuff = new THREE.SphereGeometry(0.55, 8, 6), mAmber = crMat(0xffa21a);
    const crRig = {};
    ['A', 'B', 'C'].forEach((r) => {
      const m = movers.find((q) => q.g.userData && q.g.userData.crashRole === r); if (!m) return;
      const g = m.g, rig = { m, lamps: [], puffs: [], flames: [] };
      [[2.32, 0.64, 0.97], [2.32, 0.64, -0.97], [-2.32, 0.64, 0.97], [-2.32, 0.64, -0.97]].forEach(([x, y, z]) => { const l = new THREE.Mesh(gLamp, mAmber); l.position.set(x, y, z); l.visible = false; g.add(l); rig.lamps.push(l); });
      for (let i = 0; i < 4; i++) { const mt = crMat(0x45464b, { transparent: true, opacity: 0, depthWrite: false }); const p = new THREE.Mesh(gPuff, mt); p.visible = false; p.position.set(1.4, 1, 0); g.add(p); rig.puffs.push({ m: p, mt, ph: i / 4 }); }
      if (r === 'B') { rig.fx = Fire.make(g, { x: 1.5, y: 0.95, z: 0, s: 0.9, detail: 'high' }); rig.fx.g.visible = false; }   // v108: fuego y humo nuevos de la furgoneta (motor/fire.js)
      crRig[r] = rig;
    });
    const crHalo = Lighting.halo(0, 1.6, STREET_ZC, { color: 0xff7a2a, size: 6, power: 0.5, flick: 'fire', tag: 'choque' }); if (crHalo) crHalo.on = false;

    // pose de un auto en el instante t (fórmula cerrada). c = { x0,z0,yaw0, xi,zi,yi, T, v0, sw0, imp:[{t,vx,vz,w}], rollE,pitchE,sxE }
    function crashPose(c, t, o) {
      if (t < c.T) {   // llegada: acelera desde su velocidad normal, vira en el último tramo y se clava
        const s = Math.max(0, t) / c.T, d = Math.abs(c.xi - c.x0) || 1, a = Math.max(0, Math.min(1, c.v0 * c.T / d));
        const f = a * s + (1 - a) * s * s, k = crSm((s - c.sw0) / (1 - c.sw0));
        o.x = c.x0 + (c.xi - c.x0) * f; o.z = c.z0 + (c.zi - c.z0) * k; o.yaw = c.yaw0 + (c.yi - c.yaw0) * k;
        o.roll = 0; o.pitch = -0.04 * k; o.sx = 1; return o;
      }
      const u = t - c.T;   // después del golpe: cada impulso se desliza y gira frenándose solo
      o.x = c.xi; o.z = c.zi; o.yaw = c.yi;
      for (let i = 0; i < c.imp.length; i++) {
        const im = c.imp[i]; if (t < im.t) continue;
        const tau = t - im.t, e1 = (1 - Math.exp(-CR_KV * tau)) / CR_KV, e2 = (1 - Math.exp(-CR_KW * tau)) / CR_KW;
        o.x += im.vx * e1; o.z += im.vz * e1; o.yaw += im.w * e2;
      }
      const rs = 1 - Math.exp(-7 * u);
      o.roll = c.rollE * rs + 0.05 * Math.sin(16 * u) * Math.exp(-3.2 * u) * Math.sign(c.rollE);   // rebota y se asienta inclinado
      o.pitch = -0.04 + (c.pitchE + 0.04) * rs;
      o.sx = 1 - (1 - c.sxE) * (1 - Math.exp(-25 * u));                                              // capot aplastado
      return o;
    }
    const _crP = { x: 0, z: 0, yaw: 0, roll: 0, pitch: 0, sx: 1 };

    // arma la secuencia. Devuelve los segundos que faltan para el primer golpe (la historia lo usa para sincronizar los diálogos).
    function crashStart(opts) {
      if (CR.started) return CR.T1;
      opts = opts || {}; CR.started = true; CR.instant = !!opts.instant;
      const mv = {}; movers.forEach((m) => { const r = m.g.userData && m.g.userData.crashRole; if (r) mv[r] = m; });
      if (!mv.A || !mv.B) return 0;
      const AxI = CR_XM - CR_HL + 0.15, BxI = CR_XM + CR_HL - 0.15;   // los frentes se meten 0,3 m uno en el otro (el capot se aplasta)
      // cada auto entra desde su lado; si ya había pasado o está muy cerca, vuelve a entrar desde el fondo de la calle
      let xa = mv.A.g.position.x, xb = mv.B.g.position.x;
      if (!(xa <= AxI - 8 && xa >= -44)) xa = -44;
      if (!(xb >= BxI + 8 && xb <= 44)) xb = 44;
      let xc = mv.C ? mv.C.g.position.x : 0;
      if (mv.C && !(xc >= xb + 7 && xc <= 56)) xc = xb + 9;
      // el tráfico normal que estorbe en esos carriles sale de la zona (vuelve a entrar por el extremo y se queda frenando detrás del choque)
      movers.forEach((m) => {
        if (m.crash || !m.g) return; const p = m.g.position;
        if ((Math.abs(p.z - CRL.A) < 2.2 && p.x > -50 && p.x < 8) || (Math.abs(p.z - CRL.B) < 2.2 && p.x > -8 && p.x < 62)) p.x = m.dir > 0 ? -140 : 140;
      });
      const T1 = Math.max(2.8, Math.min(4.4, Math.max(AxI - xa, xb - BxI) / 10)), T2 = T1 + 1.7;
      CR.T1 = T1; CR.T2 = T2;
      const A = { m: mv.A, x0: xa, z0: CRL.A, yaw0: 0, xi: AxI, zi: CRL.A - 4.5, yi: 0.2, T: T1, v0: 2.1, sw0: 0.55, rollE: 0.10, pitchE: -0.05, sxE: 0.90, imp: [{ t: T1, vx: -1.1, vz: -0.8, w: 2.2 }] };
      const B = { m: mv.B, x0: xb, z0: CRL.B, yaw0: Math.PI, xi: BxI, zi: CRL.B - 0.6, yi: Math.PI - 0.14, T: T1, v0: 1.9, sw0: 0.55, rollE: -0.12, pitchE: 0.02, sxE: 0.93, imp: [{ t: T1, vx: 0.8, vz: -0.2, w: 1.3 }] };
      const cars = { A, B }; let C = null, ic = null;
      if (mv.C) {   // C se clava en la trasera de B tal como esté para entonces
        crashPose(B, T2, _crP);
        const yc = Math.PI - 0.10, nx = Math.cos(_crP.yaw), nz = -Math.sin(_crP.yaw);              // frente de B
        const rx = _crP.x - CR_HL * nx, rz = _crP.z - CR_HL * nz, cx = Math.cos(yc), cz = -Math.sin(yc);   // trasera de B / frente de C
        C = { m: mv.C, x0: xc, z0: CRL.B, yaw0: Math.PI, xi: rx - (CR_HL - 0.25) * cx, zi: rz - (CR_HL - 0.25) * cz, yi: yc, T: T2, v0: 1.9, sw0: 0.5, rollE: 0.05, pitchE: -0.05, sxE: 0.93, imp: [{ t: T2, vx: 1.0, vz: 0.3, w: -0.9 }] };
        B.imp.push({ t: T2, vx: -0.9, vz: -0.1, w: -0.5 }); cars.C = C; ic = { x: rx, z: rz };
      }
      CR.cars = cars;
      // eventos de sonido
      const ev = [{ t: T1 - 1.7, name: 'horn' }, { t: T1 - 1.25, name: 'horn' }, { t: T1 - 0.95, name: 'screech' }, { t: T1, name: 'hit' }, { t: T1 + 0.25, name: 'glass' }, { t: T1 + 0.9, name: 'fire' }];
      if (C) ev.push({ t: T2 - 0.6, name: 'screech' }, { t: T2, name: 'hit2' }); CR.events = ev.sort((p, q) => p.t - q.t); CR.fired = 0;
      // frenadas: de donde empieza a frenar hasta el golpe (crecen con el auto)
      let si = 0;
      Object.keys(cars).forEach((k) => {
        const c = cars[k], tS = c.T - 1.1, p0 = {}, p1 = {}; crashPose(c, tS, p0); crashPose(c, c.T - 0.001, p1);
        const dx = p1.x - p0.x, dz = p1.z - p0.z, len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
        c.skids = [-0.7, 0.7].map((off) => { const sk = crSkids[si++]; sk.x0 = p0.x + nx * off; sk.z0 = p0.z + nz * off; sk.dx = dx; sk.dz = dz; sk.len = len; sk.tS = tS; sk.tE = c.T; sk.m.rotation.y = Math.atan2(-dz, dx); sk.m.position.y = 0.007; return sk; });
      });
      // puntos de impacto para vidrios y chispas
      const i1 = { x: CR_XM, z: (A.zi + B.zi) / 2 };
      CR.imp = { 1: i1, 2: ic || i1 };
      // dónde queda B (para el resplandor del fuego)
      const pb = {}; crashPose(B, 999, pb); CR.rest = { x: pb.x + 1.5 * Math.cos(pb.yaw), z: pb.z - 1.5 * Math.sin(pb.yaw) };
      if (crHalo) { crHalo.x = CR.rest.x; crHalo.z = CR.rest.z; crHalo.s.position.set(CR.rest.x, 1.6, CR.rest.z); }
      if (CR.instant) { CR.t = 999; CR.fired = CR.events.length; }
      crFx.visible = true;
      return T1;
    }

    // cada fotograma (la llama update() del mundo, ver 18_iluminacion_y_cierre)
    function crashUpdate(dt) {
      if (!CR.started || !CR.cars) return;
      const w = API.watch;
      CR.t += dt; const t = CR.t;
      while (CR.fired < CR.events.length && CR.events[CR.fired].t <= t) { const e = CR.events[CR.fired++]; if (API.onCrash && !CR.instant) { try { API.onCrash(e.name); } catch (er) { } } }
      const near = !w || w.z < 14; crFx.visible = near;
      const last = CR.T2 || CR.T1, settled = t > last + 8;
      // 1) autos (se siguen moviendo aunque la zona esté oculta: así retoman bien al volver a mirar)
      if (!(settled && CR.settled)) {
        for (const k in CR.cars) {
          const c = CR.cars[k], g = c.m.g; crashPose(c, t, _crP);
          g.position.x = _crP.x; g.position.z = _crP.z; g.rotation.set(_crP.roll, _crP.yaw, _crP.pitch, 'YXZ'); g.scale.x = _crP.sx;
          c.m.wreck = t >= c.T;
        }
        if (settled) CR.settled = true;
      }
      if (!near) return;
      // 2) frenadas
      for (const k in CR.cars) CR.cars[k].skids.forEach((sk) => {
        const p = Math.max(0, Math.min(1, (t - sk.tS) / (sk.tE - sk.tS)));
        if (p <= 0) { sk.m.visible = false; return; }
        const L = sk.len * p; sk.m.visible = true; sk.m.scale.x = Math.max(0.01, L);
        sk.m.position.x = sk.x0 + sk.dx / sk.len * L / 2; sk.m.position.z = sk.z0 + sk.dz / sk.len * L / 2;
      });
      // 3) vidrios y plásticos
      const t0 = { 1: CR.T1, 2: CR.T2 };
      for (let i = 0; i < crBits.length; i++) {
        const b = crBits[i], tau = t - (t0[b.g] || 1e9), im = CR.imp[b.g];
        if (tau < 0 || !im) { b.m.visible = false; continue; }
        const e = (1 - Math.exp(-2.2 * tau)) / 2.2, y = Math.max(0.02, 0.6 + b.vy * tau - 4.9 * tau * tau);
        b.m.visible = true; b.m.position.set(im.x + b.vx * e, y, im.z + b.vz * e);
        b.m.rotation.set(y > 0.03 ? b.rx * tau : 0, b.ry + b.spin * (1 - Math.exp(-3 * tau)) / 3, 0);
      }
      // 4) chispas (0,45 s)
      for (let i = 0; i < crSparks.length; i++) {
        const s = crSparks[i], tau = t - (t0[s.g] || 1e9), im = CR.imp[s.g];
        if (tau < 0 || tau > 0.45 || !im) { s.m.visible = false; continue; }
        s.m.visible = true; s.m.position.set(im.x + s.vx * tau, Math.max(0.05, 0.7 + s.vy * tau - 9 * tau * tau), im.z + s.vz * tau);
      }
      // 5) luces de emergencia, humo y fuego
      const blink = Math.floor(t * 2.4) % 2 === 0;
      for (const k in crRig) {
        const rig = crRig[k], c = CR.cars[k]; if (!c) continue;
        const after = t - c.T, hit = after >= 0;
        rig.lamps.forEach((l) => { l.visible = hit && after > 0.4 && blink; });
        rig.puffs.forEach((p) => {
          if (!hit || after < 0.2) { p.m.visible = false; return; }
          const u = ((t * 0.45 + p.ph) % 1), grow = Math.min(1, (after - 0.2) / 1.2);
          p.m.visible = true; p.m.position.set(1.3 + 0.25 * u, 0.9 + u * 2.6, 0.1 * Math.sin(t * 2 + p.ph * 6));
          p.m.scale.setScalar((0.55 + u * 1.5) * (k === 'B' ? 1.25 : 1)); p.mt.opacity = 0.5 * (1 - u) * grow;
        });
        if (rig.fx) { const on = after > 0.9; rig.fx.g.visible = on; if (on) { rig.fx.g.scale.setScalar(Math.min(1, 0.3 + (after - 0.9) * 0.45)); rig.fx.update(t); } }   // v108: crece los primeros segundos
        rig.flames.forEach((f, i) => {
          const on = after > 0.9; f.visible = on;
          if (on) { f.scale.y = 0.8 + 0.45 * Math.sin(t * 9 + i * 1.7) + Math.min(0.5, (after - 0.9) * 0.5); f.rotation.z = 0.08 * Math.sin(t * 5 + i); }
        });
      }
      if (crHalo) crHalo.on = t > CR.T1 + 0.9;
    }
    // ---------- iluminación / ambiente ----------
    const dayBg = new THREE.Color(0x9fdcff), nightBg = new THREE.Color(0x8a1212);
    const sunDay = new THREE.Color(0xffffff), sunRed = new THREE.Color(0xff6a50);
    const panelDay = new THREE.Color(0xffffff), panelDark = new THREE.Color(0x3a2323);
    let currentMood = 0;
    // v91: UNA sola niebla para toda la partida. Antes se creaba un THREE.Fog nuevo en cada fotograma del cambio de cielo y three.js,
    // al ver una niebla distinta, volvía a inicializar TODOS los materiales cada fotograma (el juego se congelaba al ponerse rojo el cielo).
    // De día queda lejísimos (invisible); con el cielo rojo solo se mueven color/near/far del mismo objeto.
    const moodFog = new THREE.Fog(nightBg.getHex(), 1e5, 1e5 + 1); scene.fog = moodFog;
    const _cloudDay = new THREE.Color(0xffffff), _cloudRed = new THREE.Color(0xff9c8a);
    function setMood(m) {
      currentMood = m;
      scene.background = dayBg.clone().lerp(nightBg, m);
      amb.intensity = (0.6 - 0.32 * m) * Lighting.ambK;   // v97: intensidad y tono configurables (AJUSTES > PANTALLA > ILUMINACIÓN)
      sun.intensity = (0.55 - 0.32 * m) * Lighting.sunK;
      amb.color.copy(Lighting.tintAmb);
      sun.color.copy(sunDay).lerp(sunRed, m).multiply(Lighting.tintSun);
      Lighting.setMood(m);
      cloudMat.color.copy(_cloudDay).lerp(_cloudRed, m);   // nubes teñidas con el cielo rojo
      panelMat.color.copy(panelDay).lerp(panelDark, m);
      ceilMat.emissive.setScalar(0.47 * (1 - 0.75 * m));   // v98: el techo del súper se oscurece con el cielo rojo
      sheenMats.forEach((sm) => { sm.opacity = 0.3 * (1 - 0.85 * m); });
      if (scene.fog !== moodFog) scene.fog = moodFog;   // si otro código la cambió, se vuelve a la misma niebla (nunca un objeto nuevo)
      if (m > 0.01) { moodFog.color.copy(nightBg); moodFog.near = 12; moodFog.far = 46 - 26 * m; }   // niebla solo con el cielo rojo
      else { moodFog.near = 1e5; moodFog.far = 1e5 + 1; }                                           // de día: sin niebla visible
    }

    Lighting.onChange(() => setMood(currentMood));
    // v103: dentro de la bodega con la luz prendida, el sol y el ambiente del exterior se atenúan (se sumaban a las 4 luces del techo y quemaban todo a blanco)
    let bodK = 0, bodLast = 0;
    function bodegaMix(dt) {
      const sw = window.WAREHOUSE_SWITCH, w = API.watch;
      const want = (sw && sw.on && w && w.z > 11.0 && w.z < 21.5 && Math.abs(w.x) < 8.3) ? 1 : 0;
      bodK += (want - bodK) * Math.min(1, dt * 4); if (bodK < 0.002) bodK = 0; else if (bodK > 0.998) bodK = 1;
      if (bodK === 0 && bodLast === 0) return;
      bodLast = bodK;
      const B = window.BODEGA_LIGHT || { ambK: 0.65, solK: 0.03 };   // v105: valores calibrados (ver 14_bodega/01)
      sun.intensity = (0.55 - 0.32 * currentMood) * Lighting.sunK * (1 + (B.solK - 1) * bodK);
      amb.intensity = (0.6 - 0.32 * currentMood) * Lighting.ambK * (1 + (B.ambK - 1) * bodK);
    }
    // autos de la calle: avanzan y vuelven a entrar por el otro lado
    function update(dt) {
      bodegaMix(dt);
      cloudG.position.x += dt * 1.2; if (cloudG.position.x > PER * CELL / 2) cloudG.position.x -= PER * CELL;   // nubes: deriva lenta (el patrón se repite cada PER celdas)
      Lighting.shaftOpen = 1 - shutterProg;   // v97: con la persiana baja no entran rayos de luz
      const sd = shutterTarget - shutterProg;
      shutterProg += Math.sign(sd) * Math.min(Math.abs(sd), dt * shutterSpeed);       // ~3,3 s en bajar
      slatsG.scale.y = Math.max(0.001, shutterProg); entranceGate.visible = shutterProg > 0.002;
      streetExteriorFires.forEach((f)=>{
        if (f.fx) {   // v108: fuego nuevo (Fire.make): se oculta y se deja de animar a más de 72 m; la zona la maneja setZones sobre f.fx.g
          const dd = API.watch ? Math.hypot(f.x - API.watch.x, f.z - API.watch.z) : 0, nr = dd < 72;
          if (nr !== f.nr) { f.nr = nr; f.fx.inner.visible = nr; }
          if (nr) f.fx.update(performance.now() * 0.001 + f.phase);
          return;
        }
        if (API.watch) { const dd = Math.hypot(f.x - API.watch.x, f.z - API.watch.z), nr = dd < 72; if (nr !== f.nr) { f.nr = nr; f.flames.forEach((o) => { o.visible = nr; }); f.smoke.forEach((o) => { o.visible = nr; }); } if (!nr) return; }   // v71: fuegos lejanos no se dibujan ni se animan
        const pulse=0.75+0.45*Math.sin(performance.now()*0.006+f.phase); if(f.light)f.light.intensity=2.3*pulse; f.flames.forEach((fl,i)=>{fl.scale.y=0.8+0.45*Math.sin(performance.now()*0.009+f.phase+i);fl.rotation.z=0.08*Math.sin(performance.now()*0.005+i);}); f.smoke.forEach((sm,i)=>{sm.position.y=3.3+i*1.2+0.18*Math.sin(performance.now()*0.0015+i); sm.scale.setScalar(1+0.15*Math.sin(performance.now()*0.001+i));}); });
      // cartel de neón: CERRADO (rojo) solo cuando se bajan o se bloquean las puertas; el LED del sensor lo acompaña
      const closedNow = doorsLocked || shutterTarget > 0;
      if (closedNow !== neonClosed) { neonClosed = closedNow; Lighting.setHaloColor('neon', closedNow ? 0xff4a40 : 0x6dff8e); neonFaces.forEach((p) => { p.material = closedNow ? neonClosedM : neonOpenM; }); sensorLedMats.forEach((m) => m.color.setHex(closedNow ? 0xff3a30 : 0x39ff6a)); }
      const fk = 0.93 + 0.07 * Math.sin(performance.now() * 0.011) * Math.sin(performance.now() * 0.0037); neonOpenM.color.setScalar(fk); neonClosedM.color.setScalar(fk);   // leve parpadeo de neón
      const nearDoor = (p) => p && Math.hypot(p.x, p.z + 10.9) < 2.6;
      const want = !doorsLocked && (nearDoor(API.watch) || (API.npcs || []).some((n) => n.g && !n.frozen && nearDoor(n.g.position)));
      doorOpen += ((want ? 1 : 0) - doorOpen) * Math.min(1, dt * 6);
      doorL.position.x = -(0.65 + 1.15 * doorOpen); doorR.position.x = 0.65 + 1.15 * doorOpen;
      // --- autos: no atraviesan al jugador, a los NPC, a los edificios/obstáculos ni a otros autos ---
      const LANE = { 1: STREET_ZC + 2.5, '-1': STREET_ZC - 2.5 };
      const hitAhead = (m, dx, ahead, ignoreCars) => {
        const p = m.g.position, xa = p.x + dx * m.hl, xb = p.x + dx * (m.hl + ahead);
        const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = p.z - m.hw, z1 = p.z + m.hw;
        const circ = (c, r) => Math.hypot(c.x - Math.max(x0, Math.min(c.x, x1)), c.z - Math.max(z0, Math.min(c.z, z1))) < r;
        if (API.watch && circ(API.watch, 0.45)) return true;
        const ns = API.npcs || [];
        for (let i = 0; i < ns.length; i++) { const q = ns[i].g && ns[i].g.position; if (q && circ(q, 0.45)) return true; }
        for (let i = 0; i < colliders.length; i++) { const c = colliders[i]; if (c.end) continue; if (c.minX < x1 && c.maxX > x0 && c.minZ < z1 && c.maxZ > z0) return true; }
        if (!ignoreCars) for (let i = 0; i < movers.length; i++) { const o = movers[i]; if (o === m || Math.abs(o.g.position.z - p.z) > 1.8) continue; if (o.g.position.x + o.hl > x0 && o.g.position.x - o.hl < x1) return true; }
        return false;
      };
      if (currentMood > 0.32 && !CR.started) crashStart({ instant: currentMood > 0.6 });   // respaldo: si nadie lo disparó, el accidente ocurre al ponerse rojo el cielo
      crashUpdate(dt);
      movers.forEach((m) => {
        if (!m.g.visible) return;   // v94: un auto en una zona que no se ve no se calcula (se retoma al volver a mirarlo)
        const p = m.g.position;
        if (m.crash && CR.cars) {
          // v106: los que participan del accidente los mueve crashUpdate() (03_accidente_de_la_calle)
        } else {
          const near = hitAhead(m, m.dir, 0.35, false), far = near || hitAhead(m, m.dir, 0.6 + m.v * 0.9, false);
          m.v += ((far ? 0 : m.speed) - m.v) * Math.min(1, dt * (far ? 6 : 1.5));
          if (near) m.v = 0;
          if (!near) p.x += m.v * m.dir * dt;
          if (p.x > 140) p.x = -140; else if (p.x < -140) p.x = 140;
        }
      });
      doors.forEach((d) => {
        const tg = d.open ? 1 : 0;
        d.ang += (tg - d.ang) * Math.min(1, dt * 5);
        if (Math.abs(tg - d.ang) < 0.002) d.ang = tg;
        d.g.rotation.y = -1.75 * d.ang;
      });
    }

    // v94 · VISIBILIDAD POR ZONAS. three.js no tiene oclusión: dibuja lo que está en el cono de la cámara aunque haya una pared delante
    // (desde el súper mirando al fondo se dibujaban la bodega, el callejón y la avenida). Aquí se guarda, de cada objeto estático del mundo,
    // el rango de profundidad (z) que ocupa; el bucle principal le dice a setZones() qué rangos se pueden ver desde donde está la cámara
    // y lo demás se oculta (sin borrar nada: al volver a mirar aparece al instante). Se excluyen luces, nubes, instancias y todo lo que ya maneja su propio código.
    const zoneItems = [];
    { const bb = new THREE.Box3(), itemSet = new Set(items);   // los objetos agarrables (items) los maneja el jugador: no se tocan
      scene.children.forEach((c) => {
        if (c.isLight || c === cloudG || !c.position || itemSet.has(c) || (c.userData && c.userData.noZone)) return;
        let skip = false; c.traverse((o) => { if (o.isInstancedMesh || o.isPoints || o.isSprite || o.isLight || o.frustumCulled === false) skip = true; });
        if (skip) return;
        bb.makeEmpty(); bb.setFromObject(c);
        if (bb.isEmpty() || !isFinite(bb.min.z) || !isFinite(bb.max.z)) return;
        zoneItems.push({ o: c, z0: bb.min.z, z1: bb.max.z, x0: bb.min.x, x1: bb.max.x, st: !!(c.userData && c.userData.zz0 !== undefined), hid: false });   // v137: st = lote estático fusionado (no se mueve): se puede ocultar por distancia
      }); }
    let zoneKey = '', zoneHidden = 0;
    // v137: además de la zona (eje z), los LOTES ESTÁTICOS (edificios, autos estacionados, árboles fusionados en celdas de 30 m) se ocultan si están más lejos de R metros de la cámara
    //   (R = alcance de la niebla con el cielo rojo; de día R = 0 = sin límite). Solo se reevalúa al moverse ~8 m. No toca nada que se mueva (tráfico, puertas…).
    function setZones(ints, cx, cz, R) {   // ints = [a0, b0, a1, b1, …]: rangos de z visibles
      const useR = R > 0 && R < 1e4 && cx !== undefined, RR = (R + 8) * (R + 8);
      const key = ints.join('|') + (useR ? '|' + Math.round(cx / 8) + ',' + Math.round(cz / 8) + ',' + Math.round(R / 4) : ''); if (key === zoneKey) return; zoneKey = key; zoneHidden = 0;
      for (let k = 0; k < zoneItems.length; k++) {
        const it = zoneItems[k]; let vis = false;
        for (let i = 0; i < ints.length; i += 2) if (it.z1 >= ints[i] && it.z0 <= ints[i + 1]) { vis = true; break; }
        if (vis && useR && it.st) {
          const dx = cx < it.x0 ? it.x0 - cx : (cx > it.x1 ? cx - it.x1 : 0), dz = cz < it.z0 ? it.z0 - cz : (cz > it.z1 ? cz - it.z1 : 0);
          if (dx * dx + dz * dz > RR) vis = false;
        }
        if (vis) { if (it.hid) { it.hid = false; it.o.visible = true; } }
        else if (it.hid) zoneHidden++;
        else if (it.o.visible) { it.hid = true; it.o.visible = false; zoneHidden++; }
      }
    }
    const API = { get registerScreen() { return regScreen; }, setZones, get zoneInfo() { return { total: zoneItems.length, hidden: zoneHidden }; }, farObjs, cloudG, colliders, items, surfaces, floors, groundAt, bound, doors, movers, mapInfo: MAPINFO, toggleDoor, setMood, update, watch: null, npcs: [],
      buttonPos: { x: -9.2, z: -7.8 },
      setShutter(v, speed) { shutterTarget = v ? 1 : 0; shutterSpeed = speed || 0.3; },
      get shutterProgress() { return shutterProg; },
      startCrash(o) { return crashStart(o); },   // v106: dispara el accidente de la calle; devuelve los segundos hasta el primer golpe
      onCrash: null,                              // v106: la historia asigna una función(nombre) para los sonidos del choque
      get crashState() { return { started: CR.started, t: CR.t, T1: CR.T1, T2: CR.T2 }; },
      lockDoors(v) { doorsLocked = !!v; const i = colliders.indexOf(gapCol); if (v && i < 0) colliders.push(gapCol); if (!v && i >= 0) colliders.splice(i, 1); },
      lockBackDoor(v) { const d = doors.find((q) => q.name === 'la puerta del callejón'); if (d) d.lock(v); },
      pressButton() { const b=(API.npcs||[]).find(n=>n.name==='Don Beto'); if(b && b.emergencyRemote){ b.emergencyRemote.position.y=.08; setTimeout(()=>{if(b.emergencyRemote)b.emergencyRemote.position.y=0;},180); } } };
    return API;
  }
  return { build };
})();
