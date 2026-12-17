// ═══ CAP 1 · MUNDO · bodega · 01/03 ═══ contiene: doors, FRAME, hinge, sgn, col, RX, BDX0, WALLC ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
