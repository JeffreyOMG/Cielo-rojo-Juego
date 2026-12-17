// ═══ CAP 1 · MUNDO · entrada_carritos · 01/01 ═══ contiene: c, b, clock ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

