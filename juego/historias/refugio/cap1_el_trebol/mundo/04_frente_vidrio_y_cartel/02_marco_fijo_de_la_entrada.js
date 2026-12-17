// ═══ CAP 1 · MUNDO · frente_vidrio_y_cartel · 02/02 ═══ contiene: lintel, sill, vinylTex, sensorLedMats, zf, vn, sn, lens ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

