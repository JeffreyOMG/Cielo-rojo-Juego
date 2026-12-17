// ═══ CAP 1 · MUNDO · piso_paredes_techo · 01/01 ═══ contiene: floorTex, tones, x0, gr, cols, sh, x, floor ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

