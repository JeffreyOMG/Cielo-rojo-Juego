// ═══ CAP 1 · MUNDO · cajas_registradoras · 01/02 ═══ contiene: regScreen, pos, grp, base, neck, body, led, tex ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
