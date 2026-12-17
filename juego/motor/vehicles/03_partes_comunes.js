// ═══ MOTOR · vehicles · 03/04 ═══ contiene: mk, add, bx, flat, lamp, wheel, w, tg ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // ---------- partes comunes ----------
  function mk(g) {
    const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    const bx = (w, h, d, color, x, y, z, t) => add(Toon.box(w, h, d, color, t === undefined ? 0.02 : t), x, y, z);
    const flat = (mat, w, h, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.set(rx || 0, ry || 0, 0); return add(m, x, y, z); };
    const lamp = (w, h, d, color, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })), x, y, z);
    return { add, bx, flat, lamp };
  }

  function wheel(g, ax, z, R, W, big) {
    const w = new THREE.Group(); w.position.set(ax, R, z); g.add(w);
    const tg = new THREE.CylinderGeometry(R, R, W, 20); tg.rotateX(Math.PI / 2); w.add(Toon.make(tg, TIRE, 0.014));
    [-1, 1].forEach((f) => { const t = new THREE.Mesh(new THREE.TorusGeometry(R * 0.83, big ? 0.045 : 0.03, 6, 18), Toon.mat(0x0f0f0f)); t.position.z = f * W * 0.5; w.add(t); });   // costados del neumático
    const rg = new THREE.CylinderGeometry(R * 0.6, R * 0.6, W + 0.03, 16); rg.rotateX(Math.PI / 2); w.add(new THREE.Mesh(rg, Toon.mat(STEEL)));
    [-1, 1].forEach((f) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(R * 0.6, 0.03, 6, 16), Toon.mat(CHROME)); t.position.z = f * (W / 2 + 0.01); w.add(t);
      const hg = new THREE.CylinderGeometry(R * 0.2, R * 0.2, 0.05, 10); hg.rotateX(Math.PI / 2); const hub = new THREE.Mesh(hg, Toon.mat(DARK)); hub.position.z = f * (W / 2 + 0.03); w.add(hub);
    });
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(R * 1.1, 0.04, W + 0.04), Toon.mat(DARK)); sp.rotation.z = k * Math.PI / 4; w.add(sp); }
    return w;
  }

  // ocupantes
  function seatPos(cfg, seat) {
    const z = (seat === 'driver' || seat === 'rearL') ? -0.42 : 0.42;
    const x = (seat === 'driver' || seat === 'front') ? cfg.seat : cfg.rear2;
    return x == null ? null : [x, z];
  }
  function addPeople(g, cfg, list) {
    g.userData.people = [];   // v144: la trama puede ocultarlos cuando bajan del vehículo
    list.forEach((o) => {
      const sp = seatPos(cfg, o.seat); if (!sp) return;
      const p = person(o.sc || cfg.sc, o.shirt, o.hair, { shout: o.shout, look: o.look, skin: o.skin, driver: o.seat === 'driver', belt: o.seat === 'front', d: cfg.wheel - cfg.seat }); p.position.set(sp[0], cfg.hip, sp[1]); g.add(p); g.userData.people.push(p);
    });
  }
  function resolvePeople(o) {
    if (o.people) return o.people;
    if (!o.driver) return [];
    const l = [{ seat: 'driver', shirt: pick(SHIRTS), hair: pick(HAIRS) }];
    if (vr() < 0.35) l.push({ seat: 'front', shirt: pick(SHIRTS), hair: pick(HAIRS) });
    return l;
  }

  // asientos, tablero y volante
  function interior(m, cfg, withRear) {
    const SEAT = 0x3a3b40, g0 = { add: (o) => m.add(o, o.position.x, o.position.y, o.position.z) };
    [-0.42, 0.42].forEach((z) => {
      m.bx(0.5, 0.14, 0.5, SEAT, cfg.seat, cfg.hip - 0.12, z, 0.01);
      m.bx(0.1, 0.6, 0.5, SEAT, cfg.seat - 0.3, cfg.hip + 0.14, z, 0.01);
      m.bx(0.07, 0.14, 0.2, SEAT, cfg.seat - 0.3, cfg.hip + 0.5, z, 0.008);
    });
    if (withRear && cfg.rear2 != null) {
      m.bx(0.5, 0.14, 1.5, SEAT, cfg.rear2, cfg.hip - 0.12, 0, 0.01);
      m.bx(0.1, 0.55, 1.5, SEAT, cfg.rear2 - 0.3, cfg.hip + 0.12, 0, 0.01);
    }
    m.bx(0.45, 0.12, 1.5, 0x34363b, cfg.dash, cfg.hip + 0.17, 0, 0.01);   // tablero bajo: no tapa el parabrisas
    // volante: aro fino, 3 rayos, centro y columna; inclinado hacia el conductor
    const wy = cfg.hip + 0.42, WR = 0.135, wg = new THREE.Group(), wi = new THREE.Group();
    wg.position.set(cfg.wheel, wy, -0.42); wi.rotation.y = Math.PI / 2; wg.add(wi);
    wi.add(Toon.make(new THREE.TorusGeometry(WR, 0.017, 6, 20), 0x15161a, 0.004));
    [Math.PI / 2 + Math.PI, Math.PI / 6, Math.PI * 5 / 6].forEach((an) => { const sp = Toon.box(WR * 0.95, 0.022, 0.02, 0x1d1e22, 0.003); sp.position.set(Math.cos(an) * WR * 0.5, Math.sin(an) * WR * 0.5, 0); sp.rotation.z = an; wi.add(sp); });
    const hubG = new THREE.CylinderGeometry(0.036, 0.036, 0.035, 10); hubG.rotateX(Math.PI / 2); wi.add(Toon.make(hubG, 0x2b2d33, 0.004));
    wg.rotation.z = -0.55; g0.add(wg);
    const colm = Toon.box(0.26, 0.045, 0.045, 0x1d1e22, 0.004); colm.position.set(cfg.wheel + 0.12, wy - 0.1, -0.42); colm.rotation.z = -0.5; g0.add(colm);   // columna de dirección
  }

  // faros, luces, parrilla, parachoques y patentes de un carro
  function details(m, T, plate, rust) {
    [-1, 1].forEach((s) => {
      m.lamp(0.07, 0.17, 0.38, 0xffe9a0, T.front - 0.02, 0.74, s * 0.62);                 // faro
      m.bx(0.09, 0.23, 0.45, 0x1b1d20, T.front - 0.045, 0.74, s * 0.62, 0.01);            // marco del faro
      m.lamp(0.06, 0.07, 0.16, 0xff9a2a, T.front - 0.02, 0.55, s * 0.74);                 // giro naranja
      m.lamp(0.06, 0.2, 0.4, 0xc8262c, T.rear + 0.03, 0.74, s * 0.6);                     // luz trasera
    });
    m.bx(0.05, 0.2, 0.7, 0x16171a, T.front, 0.66, 0, 0.01);                               // parrilla
    [0.6, 0.66, 0.72].forEach((y) => m.bx(0.03, 0.025, 0.66, 0x55575c, T.front + 0.02, y, 0, 0.003));
    m.bx(0.16, 0.14, 1.66, BUMP, T.front - 0.02, 0.4, 0, 0.015);                          // parachoques
    m.bx(0.14, 0.13, 1.62, BUMP, T.rear + 0.02, 0.44, 0, 0.015);
    const pf = m.flat(plateMat(plate), 0.46, 0.23, T.front + 0.075, 0.42, 0, Math.PI / 2);
    const pr = m.flat(plateMat(plate), 0.46, 0.23, T.rear - 0.06, 0.47, 0, -Math.PI / 2);
    if (rust > 0) {
      const rm = rustMat();
      [-1, 1].forEach((s) => m.flat(rm, 3.8, 0.5, 0, 0.62, s * 0.905, s > 0 ? 0 : Math.PI));  // costados oxidados
      m.flat(rm, 0.9, 0.3, T.front + 0.09, 0.4, 0, Math.PI / 2);
    }
  }

