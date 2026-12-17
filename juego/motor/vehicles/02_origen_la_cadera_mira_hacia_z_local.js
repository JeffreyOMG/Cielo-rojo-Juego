// ═══ MOTOR · vehicles · 02/04 ═══ contiene: SKINS, V3, limb, len, person, o, plain, ball ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // ---------- gente ----------
  // origen = la cadera, mira hacia +Z local (se gira para mirar al frente del vehículo).
  // opts: { shout, driver, d (distancia al volante), style: 'short'|'long'|'cap', skin }
  const SKINS = [0xe0a074, 0xb9805a, 0xf0b090, 0xc68a5c, 0xd9a07a];
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function limb(g, a, b, t, color) {   // caja de a a b (brazo / antebrazo)
    const len = a.distanceTo(b), m = Toon.box(t, t, len, color, 0.006);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V3(0, 0, 1), b.clone().sub(a).normalize());
    g.add(m); return m;
  }
  function person(sc, shirt, hair, opts) {
    const o = opts || {}, look = o.look, E = look ? 1.55 : 1, p = new THREE.Group(), h = 0.5 * sc, skin = o.skin || pick(SKINS), style = look === 'esposa' ? 'long' : look === 'benja' ? 'benja' : (o.style || pick(['short', 'short', 'long', 'cap']));   // v125: look = 'benja' | 'esposa' (diseños de referencia)
    const plain = (geo, color) => new THREE.Mesh(geo, Toon.mat(color));
    const ball = (r, color, x, y, z, sx, sy, sz) => { const m = plain(new THREE.SphereGeometry(r, 8, 6), color); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); p.add(m); return m; };
    const dk = (r, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5), new THREE.MeshBasicMaterial({ color: 0x15110e })); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); p.add(m); return m; };
    // torso, hombros, cuello y cinturón de seguridad
    const torso = Toon.box(0.4 * sc, h, 0.25 * sc, shirt, 0.012); torso.position.y = h / 2; p.add(torso);
    [-1, 1].forEach((sd) => ball(0.075 * sc, shirt, sd * 0.2 * sc, h * 0.9, 0, 1, 1, 1));
    const neck = plain(new THREE.CylinderGeometry(0.05 * sc, 0.055 * sc, 0.09 * sc, 8), skin); neck.position.y = h + 0.03 * sc; p.add(neck);
    if (o.driver || o.belt) { const bt = limb(p, V3(0.17 * sc, h * 0.95, 0.135 * sc), V3(-0.12 * sc, h * 0.06, 0.135 * sc), 0.035 * sc, 0x1b1d21); bt.scale.y = 0.4; }
    // cabeza con cara
    const hy = h + 0.17 * sc, head = Toon.make(new THREE.SphereGeometry(0.16 * sc, 12, 10), skin, 0.012); head.position.y = hy; p.add(head);
    [-1, 1].forEach((sd) => {
      ball(0.035 * sc, skin, sd * 0.158 * sc, hy - 0.005 * sc, 0, 0.6, 1, 1);                                   // orejas
      ball(0.03 * sc * E, look === 'benja' ? 0xf6dede : 0xffffff, sd * 0.06 * sc, hy + 0.02 * sc, 0.14 * sc, 1, 1.1, 0.5);                         // ojos (blanco)
      dk(0.016 * sc * E, sd * 0.06 * sc, hy + 0.02 * sc, 0.158 * sc, 1, 1, 0.6);                                     // pupila
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.013 * sc, 0.01 * sc), new THREE.MeshBasicMaterial({ color: 0x2a1c12 }));
      br.position.set(sd * 0.06 * sc, hy + (o.shout ? 0.085 : 0.07) * sc, 0.15 * sc); br.rotation.z = sd * (o.shout ? -0.35 : 0.08); p.add(br);   // cejas
    });
    if (look) { const ns = Toon.make(new THREE.SphereGeometry(0.034 * sc, 8, 6), look === 'esposa' ? 0xf8f0e2 : 0xb87a66, 0.008); ns.position.set(0, hy - 0.02 * sc, 0.158 * sc); p.add(ns); }   // nariz redonda con contorno
    else ball(0.028 * sc, skin === 0xf0b090 ? 0xe09a7a : 0xc78a5e, 0, hy - 0.012 * sc, 0.16 * sc, 1, 1, 0.9);       // nariz
    if (o.shout) dk(0.035 * sc, 0, hy - 0.075 * sc, 0.145 * sc, 1, 1.25, 0.6);                                   // boca abierta
    else { const sm = new THREE.Mesh(new THREE.TorusGeometry(0.036 * sc, 0.007 * sc, 4, 8, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5a1f1a })); sm.position.set(0, hy - (look ? 0.078 : 0.05) * sc, 0.147 * sc); sm.rotation.z = look ? 0 : Math.PI; p.add(sm); }   // sonrisa leve
    // pelo
    if (style === 'cap') {
      const cc = pick(SHIRTS);
      const dome = Toon.make(new THREE.SphereGeometry(0.172 * sc, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), cc, 0.01); dome.position.set(0, hy + 0.025 * sc, -0.005 * sc); p.add(dome);
      const brim = Toon.box(0.2 * sc, 0.016 * sc, 0.12 * sc, cc, 0.006); brim.position.set(0, hy + 0.05 * sc, 0.17 * sc); brim.rotation.x = 0.15; p.add(brim);
    } else if (style === 'benja') {   // pelo castaño rizado: bolitas alrededor + rodete arriba + flequillo de rulos
      const hb = Toon.make(new THREE.SphereGeometry(0.17 * sc, 10, 8), hair, 0.01); hb.scale.y = 0.78; hb.position.set(0, hy + 0.055 * sc, -0.03 * sc); p.add(hb);
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, c = Toon.make(new THREE.SphereGeometry(0.075 * sc, 7, 6), hair, 0.008); c.position.set(Math.sin(a) * 0.13 * sc, hy + (0.12 + (k % 2) * 0.025) * sc, Math.cos(a) * 0.12 * sc - 0.04 * sc); p.add(c); }
      const bun = Toon.make(new THREE.SphereGeometry(0.1 * sc, 8, 6), hair, 0.01); bun.position.set(0, hy + 0.22 * sc, -0.02 * sc); p.add(bun);
      [-1, 0, 1].forEach((i) => { const pf = Toon.make(new THREE.SphereGeometry(0.058 * sc, 7, 6), hair, 0.008); pf.position.set(i * 0.075 * sc, hy + 0.125 * sc, 0.105 * sc); p.add(pf); });
    } else {
      const hr = Toon.make(new THREE.SphereGeometry(0.175 * sc, 10, 8), hair, 0.01); hr.scale.y = 0.72; hr.position.set(0, hy + 0.06 * sc, -0.025 * sc); p.add(hr);
      const fr = Toon.box(0.27 * sc, 0.05 * sc, 0.07 * sc, hair, 0.006); fr.position.set(0, hy + 0.115 * sc, 0.1 * sc); p.add(fr);                     // flequillo
      if (style === 'long') {
        const bk = Toon.box(0.31 * sc, 0.34 * sc, 0.07 * sc, hair, 0.008); bk.position.set(0, hy - 0.08 * sc, -0.13 * sc); p.add(bk);
        [-1, 1].forEach((sd) => { const lk = Toon.box(0.05 * sc, 0.2 * sc, 0.1 * sc, hair, 0.006); lk.position.set(sd * 0.15 * sc, hy - 0.04 * sc, -0.03 * sc); p.add(lk); });
      }
    }
    // brazos de dos tramos con manos
    [-1, 1].forEach((sd) => {
      const S = V3(sd * 0.2 * sc, h * 0.9, 0.0);
      let H;
      if (o.driver && o.d) H = V3(sd * 0.125, 0.42, o.d - 0.01);                           // manos en el volante (9 y 3)
      else if (o.shout) H = V3(sd * 0.27 * sc, h * 1.2, 0.34 * sc);                         // gritando: brazos arriba
      else H = V3(sd * 0.13 * sc, 0.1 * sc, 0.2 * sc);                                      // acompañante: manos en el regazo
      const E = S.clone().add(H).multiplyScalar(0.5).add(V3(sd * 0.06 * sc, -0.09 * sc, -0.02 * sc));
      limb(p, S, E, 0.09 * sc, shirt); limb(p, E, H, 0.075 * sc, shirt);
      ball(0.04 * sc, skin, H.x, H.y, H.z, 1, 1, 1);
      const lg = Toon.box(0.13 * sc, 0.13 * sc, 0.4 * sc, 0x2a3140, 0.008); lg.position.set(sd * 0.11 * sc, 0.04 * sc, 0.2 * sc); p.add(lg);   // piernas
    });
    p.rotation.y = Math.PI / 2;
    return p;
  }

