// ═══ CAP 1 · MUNDO · ciudad_carros_y_edificios · 01/03 ═══ contiene: ground, winTex, sidewalkN, shp, extr, CAR_COLORS, buildCar, car ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
