// ═══ CAP 2 · MUNDO · edificios · 03/07 ═══ contiene: facadeMats, shopMats, building, row, plazaFrame, skyline, WALLS ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Edificios a los dos lados de la avenida (con ventanas que brillan y locales cerrados)
    // ============================================================
    const WALLS = [0x8a7468, 0x6d7885, 0x927f68, 0x66766c, 0x84646f, 0x7b7b86, 0x9a7a6a, 0x70685f];
    // fachada: 4×4 celdas de ventana (la textura base es clara y se tiñe con el color del edificio; las ventanas encendidas van en un mapa emisivo aparte)
    const facadeVariants = [];
    for (let v = 0; v < 4; v++) {
      const lit = [];
      const diff = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#e6e2dc'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { const q = 200 + ((rnd() * 40) | 0); g.fillStyle = 'rgb(' + q + ',' + q + ',' + (q - 6) + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
        g.fillStyle = 'rgba(0,0,0,.10)'; for (let r = 0; r < 4; r++) g.fillRect(0, r * 64, w, 2);                       // cornisas
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const x = c * 64 + 14, y = r * 64 + 14, on = rnd() < 0.09, broken = !on && rnd() < 0.16;
          g.fillStyle = on ? '#fff0c0' : broken ? '#050507' : '#1c2430'; g.fillRect(x, y, 36, 36);
          g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, y, 36, 5);
          g.fillStyle = '#9d968d'; g.fillRect(x - 3, y + 36, 42, 4);                                                   // alféizar
          if (on) lit.push([x, y]);
        }
      });
      const emi = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb25a'; lit.forEach(([x, y]) => g.fillRect(x, y, 36, 36)); });
      facadeVariants.push({ diff, emi });
    }
    // locales de planta baja: persiana, vidrio roto, cartel (el cartel a veces brilla)
    const shopVariants = [];
    for (let v = 0; v < 6; v++) {
      const neon = pick(['#35e08a', '#ff4a4a', '#52b8ff', '#ffc23a']), neonOn = rnd() < 0.5;
      const shut = rnd() < 0.5;
      const diff = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#4a4540'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1b1f26'; g.fillRect(14, 36, w - 28, h - 44);                                                  // vidriera
        if (shut) { g.fillStyle = '#7d7b78'; g.fillRect(14, 36, w - 28, 60); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(14, 38 + i * 5, w - 28, 1.5); } }
        if (shut) {   // graffiti de pinceladas sobre la persiana
          g.lineCap = 'round'; g.lineJoin = 'round';
          for (let k = 0; k < 3; k++) {
            g.strokeStyle = pick(['#ff5c9a', '#f2f2f2', '#4fd0e8', '#f2d04a', '#15151a']); g.lineWidth = 4 + rnd() * 4; g.beginPath();
            let gx = 20 + rnd() * 60, gy = 44 + rnd() * 40; g.moveTo(gx, gy);
            for (let q = 0; q < 5; q++) { gx += 22 + rnd() * 24; gy += (q % 2 ? 1 : -1) * (8 + rnd() * 14); g.lineTo(gx, Math.max(40, Math.min(96, gy))); }
            g.stroke();
          }
        }
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 100); g.lineTo(70, 60); g.lineTo(54, 50); g.moveTo(70, 60); g.lineTo(96, 84); g.stroke();   // vidrio roto
        g.fillStyle = '#26211d'; g.fillRect(14, 6, w - 28, 24);
        g.fillStyle = neon; g.globalAlpha = neonOn ? 1 : 0.35; g.fillRect(24, 12, w - 48, 12); g.globalAlpha = 1;      // cartel
        g.fillStyle = '#1a1a1a'; g.fillRect(w / 2 - 14, 40, 28, h - 48);                                              // puerta
      });
      const emi = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); if (neonOn) { g.fillStyle = neon; g.fillRect(24, 12, w - 48, 12); } });
      shopVariants.push({ diff, emi });
    }
    const litMat = (color, V, rx, ry) => {   // material toon con mapa emisivo (ventanas encendidas), una copia por edificio por la repetición
      const d = V.diff.clone(), e = V.emi.clone();
      [d, e].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; });
      const m = mat(color, d).clone(); m.emissiveMap = e; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0.95; return m;
    };
    const roofMat = mat(0x2a2527);
    // carteles de local con nombre (una textura por nombre, se reutiliza). [texto, fondo, letras]
    const SHOPS2 = [['LIBRERÍA', '#1f2a44', '#ffd27a'], ['FARMACIA', '#0f5a3a', '#eafff2'], ['PANADERÍA', '#6a3b1a', '#ffe3b0'], ['KIOSCO', '#7a1c24', '#fff1c8'], ['FERRETERÍA', '#8a5a12', '#1a1208'],
      ['CAFÉ', '#2b1d17', '#ffb86a'], ['BANCO', '#16365e', '#e8f0ff'], ['HOTEL', '#3a1f4a', '#ffd0f0'], ['PIZZERÍA', '#a52a22', '#ffe9a0'], ['BAR', '#1c1730', '#ff7ad8'], ['CLÍNICA', '#e8f1f5', '#1f6fa8'],
      ['ZAPATERÍA', '#4a2a1a', '#f6d8b0'], ['SUPERMERCADO', '#1a5a2a', '#ffffff'], ['SE ALQUILA', '#d8d4c8', '#7a1c1c'], ['GIMNASIO', '#222831', '#7dffb0'], ['ÓPTICA', '#23405a', '#bfe9ff']];
    const signTex = SHOPS2.map(([txt, bg, fg]) => canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 64; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif';
      while (g.measureText(txt).width > w - 56 && fs > 24) { fs -= 4; g.font = '900 ' + fs + 'px Arial Black, Arial, sans-serif'; }
      g.fillText(txt, w / 2, h / 2 + 4);
      g.globalAlpha = 0.25; g.fillStyle = '#000'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2); g.globalAlpha = 1;   // mugre
    }));
    const faces = [];   // fachadas hacia la avenida: las usa 04_mobiliario para pegar afiches
    let signN = 0;
    const SHOP_H = 4.2;
    // un edificio: planta baja (local) + torre de ventanas + techo con detalles. (cx, cz) = centro de la base. side: -1 norte / +1 sur
    function building(cx, cz, w, h, d, side) {
      const color = pick(WALLS), V = facadeVariants[(rnd() * 4) | 0], S = shopVariants[(rnd() * shopVariants.length) | 0];
      const up = h - SHOP_H;
      const upper = Toon.makeMulti(new THREE.BoxGeometry(w, up, d), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 || i === 3) ? roofMat : litMat(color, V, Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(up / 3.4)))), 0);
      upper.position.set(cx, SHOP_H + up / 2, cz); scene.add(upper);
      const shop = Toon.makeMulti(new THREE.BoxGeometry(w, SHOP_H, d), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 || i === 3) ? roofMat : litMat(0xffffff, S, Math.max(1, Math.round(w / 8)), 1)), 0);
      shop.position.set(cx, SHOP_H / 2, cz); scene.add(shop);
      solid(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
      // detalles del techo: tanque, antena o caja de ascensor
      const r = rnd();
      if (r < 0.3) cyl(1.1, 1.1, 2.0, 0x4a423c, cx + range(-w / 3, w / 3), h + 1.0, cz + range(-d / 4, d / 4), 10);
      else if (r < 0.6) cyl(0.05, 0.05, 6, 0x222222, cx + range(-w / 3, w / 3), h + 3, cz + range(-d / 4, d / 4), 4);
      else if (r < 0.8) box(3, 2.4, 3, 0x3b3532, cx + range(-w / 3, w / 3), h + 1.2, cz + range(-d / 4, d / 4));
      // cartel con el nombre del local, sobre la marquesina, mirando a la avenida
      { const k = (signN++ * 5 + ((rnd() * 3) | 0)) % SHOPS2.length, sw = Math.min(w - 2, 8.2), dim = 0.55 + rnd() * 0.4;
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 4), new THREE.MeshBasicMaterial({ map: signTex[k], color: new THREE.Color(dim, dim, dim) }));
        const zf = side * faceZ; sg.position.set(cx, SHOP_H + 1.5, LAY.z0 + zf - side * 0.07); if (side === 1) sg.rotation.y = Math.PI; scene.add(sg);
        if (rnd() < 0.3) { const dk = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 4), new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, opacity: 0.55 })); dk.position.copy(sg.position); dk.position.z -= side * 0.01; dk.rotation.y = sg.rotation.y; scene.add(dk); }   // cartel apagado / sucio
        faces.push({ cx, w, h, side }); }
      // marquesina oscura sobre el local (sobresale hacia la calle)
      const fz = side === -1 ? d / 2 + 0.5 : -(d / 2 + 0.5);
      box(w, 0.25, 1.1, 0x1f1b19, cx, SHOP_H + 0.05, cz + fz);
    }
    // fila de edificios a un lado de la avenida
    const faceZ = ROAD_W / 2 + 3.6 + 0.3;
    function row(side) {
      let x = LAY.xStart;
      const xEnd = LAY.xAveEnd + 4;
      while (x > xEnd + 14) {
        if (rnd() < 0.1) { x -= range(7, 9); continue; }                       // callejón entre edificios
        const w = range(11, 19), h = range(11, 30), d = range(16, 24);
        const cx = x - w / 2; if (cx - w / 2 < xEnd) break;
        building(cx, LAY.z0 + side * (faceZ + d / 2), w, h, d, side);
        x -= w + 0.5;
      }
    }
    row(-1); row(1);
    // edificios que enmarcan la plaza (norte y sur) y fondo del refugio a los lados
    for (let i = 0; i < 4; i++) {
      const w = range(14, 18), cx = LAY.plazaX0 - 6 - i * 19;
      building(cx, LAY.z0 - 56 - 10, w, range(12, 24), 20, -1);
      building(cx, LAY.z0 + 56 + 10, w, range(12, 24), 20, 1);
    }
    // ---- horizonte: siluetas oscuras a lo lejos (no les afecta la niebla; son más oscuras que el cielo) ----
    const sky = new THREE.MeshBasicMaterial({ color: 0x1a060b, fog: false });
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2, R = range(330, 430), w = range(18, 40), h = range(26, 90);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, range(14, 30)), sky);
      m.position.set(-190 + Math.cos(ang) * R, h / 2 - 2, LAY.z0 + Math.sin(ang) * R); m.rotation.y = ang; m.userData.noZone = true; scene.add(m);
    }
