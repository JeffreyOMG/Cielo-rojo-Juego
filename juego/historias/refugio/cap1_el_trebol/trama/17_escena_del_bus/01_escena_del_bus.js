// ═══ CAP 1 · TRAMA · escena_del_bus · 01/05 ═══ contiene: CAR_STOP, WRECK, BETO_SPOT, cut, wrapA, flashEl, fadeEl, buildBusAssets ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  ESCENA DEL BUS (cinemática + huida)
    //  Al salir de la farmacia: un bus pasa a toda velocidad, vuelca y CHOCA CONTRA LA FARMACIA.
    //  Don Beto salta al otro lado. El bus se incendia y el fuego parte la avenida en dos.
    //  Llegan las sombras y rodean a Beto; a Fede NO lo atacan porque el fuego les da miedo.
    //  Después pasa un carro con Benja y su esposa llamando a Fede y a su papá.
    // ============================================================
    // v81 · RECORRIDO DE LA PERSECUCIÓN (~75 m): la avenida cortada por el fuego (z≈72) obliga a bajar al sur y girar al este por la calle
    // transversal (z 134–143 desde v113, libre de edificios; postes en x=±10,z=45–47 y farolas en z≈41/52 se esquivan). Simulado en docs/herramientas.
    const CHASE_ROUTE = [
      { x: -5.0, z: 146.0, label: 'BAJÁ POR LA AVENIDA' }, { x: 1.5, z: 142.0, label: 'DOBLÁ A LA DERECHA' },
      { x: 16.0, z: 141.5, label: 'SEGUÍ CORRIENDO' }, { x: 32.0, z: 140.5, label: 'SEGUÍ CORRIENDO' }, { x: 46.0, z: 139.5, label: 'SEGUÍ CORRIENDO' },
      { x: 60.0, z: 139.5, label: 'NO PARES' }, { x: 74.0, z: 139.5, label: 'SEGUÍ CORRIENDO' }, { x: 86.0, z: 139.5, label: 'AL CARRO' },
    ];   // v119: recorrido más largo (~150 m): la calle sigue libre de obstáculos hasta x≈150 (comprobado con los colliders del mundo)
    const CAR_STOP = { x: 96.0, z: 139.5 };    // el carro de Benja frena acá (llega desde el extremo este, mirando al oeste)
    const CAR_FROM = { x: 110.0, z: 139.5 };
    const FAKE_POS = { x: 14.0, z: 135.2 };    // «Beto?» espera en el borde sur de la calle (a ~6 m de la ruta)
    const WRECK = { x: -9.1, z: 162.9 };   // el bus queda clavado en la vitrina de la farmacia (frente en x≈-13.6)
    const BETO_SPOT = { x: -9.2, z: 157.4 };   // v117: Beto queda atrapado acá (al sur del bus, cerca de Fede)
    let cut = null, busAssets = null;
    // v154 · fuego del bus = el MISMO fuego de la avenida (Fire.make: llamas en capas, humo, brasas). Empieza oculto; si Fire no estuviera, cae a un cono simple.
    function busFire(x, y, z, s, detail) {
      try {
        if (typeof Fire !== 'undefined' && Fire.make) { const fx = Fire.make(G.scene, { x, y, z, s, detail }); fx.g.position.set(x, y, z); fx.g.rotation.y = (x * 7.3 + z * 3.1) % 6.283; fx.g.visible = false; return fx; }
      } catch (e) { }
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 * s, 1.8 * s, 6), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 }));
      c.position.set(x, y + 0.9 * s, z); c.visible = false; G.scene.add(c);
      return { g: c, update(t) { c.rotation.y = t * 2; } };
    }
    const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

    const flashEl = document.createElement('div');
    flashEl.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9998;';
    const fadeEl = document.createElement('div');
    fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:9999;transition:opacity 1.6s;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-family:sans-serif;text-align:center;';
    document.body.appendChild(flashEl); document.body.appendChild(fadeEl);

    function buildBusAssets() {
      if (busAssets) return busAssets;
      // ---- bus (largo en Z, frente hacia +Z) ----
      const bus = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group();
      inner.position.y = -1.45; body.add(inner); bus.add(body);
      const charred = [];
      const part = (m, ch) => { inner.add(m); if (ch) charred.push(m); return m; };
      // ---- bus urbano BSU (verde y blanco), según el diseño de referencia ----
      const GRN = 0x1f7a3a, WHT = 0xe9e9e4, BLKB = 0x1c1d20, GLS = 0x1b2733;
      const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };
      const dec = (map, w, h, x, y, z, ry, ch) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; part(m, ch); return m; };
      const livery = (flip) => tex(1024, 128, (g, w, h) => {
        g.fillStyle = '#ecece6'; g.fillRect(0, 0, w, h);
        const X = (v) => (flip ? w - v * w : v * w);
        g.fillStyle = '#1f7a3a';
        g.beginPath(); g.moveTo(X(0.30), h); g.lineTo(X(0.40), h * 0.5); g.lineTo(X(0.84), h * 0.5); g.lineTo(X(0.84), h); g.closePath(); g.fill();      // franja verde inferior con diagonal
        g.beginPath(); g.moveTo(X(0.0), h); g.lineTo(X(0.0), h * 0.9); g.lineTo(X(0.26), h * 0.9); g.lineTo(X(0.27), h); g.closePath(); g.fill();         // zócalo delantero
        g.fillRect(0, h - 5, w, 5);
        g.save(); g.fillStyle = '#1f7a3a'; g.font = 'italic bold 78px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w * 0.58, h * 0.27); g.restore();
        g.fillStyle = 'rgba(110,70,40,.35)'; for (let k = 0; k < 18; k++) g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 7, 2 + Math.random() * 4);
      });
      const hull = Toon.box(2.6, 1.0, 9.0, WHT, 0.03); hull.position.y = 0.8; part(hull, 1);                        // falda blanca
      const winBand = Toon.box(2.62, 1.1, 8.96, GLS, 0.012); winBand.position.y = 1.85; part(winBand);                // banda de ventanillas
      const upper = Toon.box(2.64, 0.5, 9.0, GRN, 0.025); upper.position.y = 2.65; part(upper, 1);                    // franja verde superior
      const roof = Toon.box(2.3, 0.12, 8.6, WHT, 0.01); roof.position.y = 2.95; part(roof, 1);
      const ac = Toon.box(1.3, 0.2, 2.6, 0xf1f1ee, 0.01); ac.position.set(0, 3.1, -1.4); part(ac, 1);               // aire acondicionado del techo
      [-1, 1].forEach((sd) => {
        for (let i = 0; i <= 7; i++) { const mu = Toon.box(0.07, 1.14, 0.07, BLKB, 0.004); mu.position.set(sd * 1.32, 1.85, -3.9 + i * 1.12); part(mu); }   // parantes negros
        [1.3, 2.4].forEach((y) => { const rl = Toon.box(0.07, 0.07, 8.96, BLKB, 0.004); rl.position.set(sd * 1.32, y, 0); part(rl); });
        dec(livery(sd > 0), 9.0, 1.0, sd * 1.311, 0.8, 0, sd * Math.PI / 2, 1);                                      // diseño lateral BSU
      });
      // puerta delantera (lado derecho, x<0) con pasamanos amarillos
      const door = Toon.box(0.06, 1.9, 1.5, 0x15222e, 0.006); door.position.set(-1.32, 1.5, 3.0); part(door);
      [2.55, 3.45].forEach((z) => { const r = Toon.box(0.07, 1.9, 0.06, BLKB, 0.004); r.position.set(-1.34, 1.5, z); part(r); });
      [2.75, 3.25].forEach((z) => { const r = Toon.box(0.04, 1.5, 0.04, 0xe2b020, 0.002); r.position.set(-1.34, 1.35, z); part(r); });
      // frente
      const fu = Toon.box(2.5, 0.5, 0.1, GRN, 0.02); fu.position.set(0, 2.65, 4.5); part(fu, 1);
      const wsF = Toon.box(2.45, 1.22, 0.07, BLKB, 0.008); wsF.position.set(0, 1.85, 4.52); part(wsF);
