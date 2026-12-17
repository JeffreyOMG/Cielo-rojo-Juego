// ═══ CAP 1 · MUNDO · avenida · 03/03 ═══ contiene: CR, crashStart, crashPose, crashUpdate, crRig, crBits, crSparks, crSkids ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
