// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 7) ═══ contiene: mallNivel4 (v153 · paso 3: nivel 4 = anillo de consultorios, estética y oficinas sobre el centro: 2 rampas de subida desde el piso 3, cubierta de servicios, 2 puentes sobre el atrio, 10 consultorios con interior) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function mallNivel4(c) {
      const { B, put, basic, signTex, PQ, pm, MX, MZ, FY, TOP } = c, L4 = MALL.L4, YD = L4.YD, Y3 = FY[3];
      const CONC = 0xd9cdb8, DX0 = L4.X0, DX1 = L4.X1, ZIN = 12.0, ZOUT = 22.6;
      const gl = basic(0xbfe6f2, { transparent: true, opacity: 0.25, depthWrite: false });
      const rail = (x0, x1, z0, z1, y) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); put(new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), gl), (x0 + x1) / 2, y + 0.55, (z0 + z1) / 2); B(w + 0.04, 0.07, d + 0.04, 0xcfd4da, (x0 + x1) / 2, y + 1.12, (z0 + z1) / 2); solidY(MX + Math.min(x0, x1) - 0.1, MX + Math.max(x0, x1) + 0.1, MZ + Math.min(z0, z1) - 0.1, MZ + Math.max(z0, z1) + 0.1, y, y + 1.2); };
      const NAMES = [['MEDICINA GENERAL', 'ODONTOLOGÍA', 'DERMATOLOGÍA', 'OFTALMOLOGÍA', 'PEDIATRÍA', 'FISIOTERAPIA'], ['ESTÉTICA Y SPA', 'ADMINISTRACIÓN', 'OFICINAS', 'NOTARÍA', 'PSICOLOGÍA', 'SERVICIOS TÉCNICOS']];
      const medical = (n) => /MEDICINA|ODONTO|DERMATO|OFTALMO|PEDIATR|FISIO|ESTÉTICA|PSICO/.test(n);
      const HR2 = Math.abs(DX1 - DX0);
      [-1, 1].forEach((s, si) => {
        const zz = (a) => s * a;
        // ---- rampa de subida del piso 3 al nivel 4 (por la galería, junto a las jardineras) ----
        const x0 = L4.RX0, x1 = L4.RX1, zc = s * (L4.RZ0 + L4.RZ1) / 2;
        floors.push({ minX: MX + x0, maxX: MX + x1, minZ: MZ + Math.min(zz(L4.RZ0), zz(L4.RZ1)), maxZ: MZ + Math.max(zz(L4.RZ0), zz(L4.RZ1)), ramp: { axis: 'x', a: MX + x0, b: MX + x1, ya: Y3, yb: YD } });
        mallEscalera({ x0, x1, y0: Y3, y1: YD, zc, halfW: (L4.RZ1 - L4.RZ0) / 2 + 0.05, lanes: 1, ctx: { MX, MZ, pm, PQ, glass: gl } });   // v160: escalones de verdad, zócalos y baranda con pasamanos (00_escalones_y_baldosa.js)
        for (let j = 0; j < 8; j++) { const xa = x0 + j * 2, ha = Y3 + (YD - Y3) * (j * 2) / (x1 - x0), hb = Y3 + (YD - Y3) * (j * 2 + 2) / (x1 - x0);
          solidY(MX + xa, MX + xa + 2, MZ + Math.min(zz(L4.RZ0), zz(L4.RZ1)), MZ + Math.max(zz(L4.RZ0), zz(L4.RZ1)), Y3 - 0.3, ha);                                  // no se pasa a pie por debajo de la rampa
          [L4.RZ0 - 0.05, L4.RZ1 + 0.05].forEach((zr) => solidY(MX + xa, MX + xa + 2, MZ + s * zr - 0.1, MZ + s * zr + 0.1, ha - 0.3, hb + 1.2)); }                    // barandas de la rampa
        // ---- cubierta de servicios (la azotea de las galerías y los cuartos del piso 3) ----
        B(HR2, 0.3, ZOUT - ZIN, CONC, (DX0 + DX1) / 2, YD - 0.15, s * (ZIN + ZOUT) / 2);
        floors.push({ minX: MX + DX0, maxX: MX + DX1, minZ: MZ + Math.min(zz(ZIN), zz(ZOUT)), maxZ: MZ + Math.max(zz(ZIN), zz(ZOUT)), y: YD });
        const br = L4.BR; let xa = DX0;   // baranda del borde del atrio, salteando los puentes
        [...br.map((b) => [b - 1.5, b + 1.5]), [DX1, DX1]].forEach(([a, b]) => { if (a > xa) rail(xa, a, s * 12.45, s * 12.45, YD); xa = b; });
        rail(DX1, DX1, s * 12.45, s * ZOUT, YD);
        // ---- consultorios y oficinas (5 por lado, centros en x = −76…−44; las divisorias de los cuartos del piso 3 caen entre uno y otro) ----
        const sj = s < 0 ? 0 : 1;
        for (let n = 0; n < 5; n++) {
          const xm = -76 + 8 * n, name = NAMES[sj][n], med = medical(name), zf = 15.6, zb = 21.6, front = s * zf, back = s * zb;
          const W = (w, h, d, col, x, y, z) => pm.add(PQ(col), w, h, d, MX + x, y, MZ + z);
          W(7.2, 0.04, zb - zf, med ? 0xe4e9ee : 0xcdbd9a, xm, YD + 0.02, s * (zf + zb) / 2);                                                          // piso del consultorio
          W(7.2, 3.6, 0.2, 0xefe8d8, xm, YD + 1.8, back); W(0.2, 3.6, zb - zf, 0xe4dcc8, xm - 3.6, YD + 1.8, s * (zf + zb) / 2); W(0.2, 3.6, zb - zf, 0xe4dcc8, xm + 3.6, YD + 1.8, s * (zf + zb) / 2);
          W(7.4, 0.3, zb - zf + 0.3, 0x6a5e52, xm, YD + 3.75, s * (zf + zb) / 2);                                                                        // techo
          W(1.2, 3.6, 0.2, 0xefe8d8, xm - 3.0, YD + 1.8, front); W(1.2, 3.6, 0.2, 0xefe8d8, xm + 3.0, YD + 1.8, front); W(1.6, 1.0, 0.2, 0xefe8d8, xm + 1.6, YD + 3.1, front);   // frente con la puerta de 1,6 m en xm+0,8…xm+2,4
          W(3.2, 0.9, 0.2, 0xefe8d8, xm - 0.8, YD + 0.45, front); W(3.2, 0.6, 0.2, 0xefe8d8, xm - 0.8, YD + 3.3, front);                                    // y la vidriera (transparente) a la izquierda
          const vid = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), basic(0xbfe6f2, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })); put(vid, xm - 0.8, YD + 1.95, front);
          solidY(MX + xm - 3.7, MX + xm - 2.4, MZ + front - 0.15, MZ + front + 0.15, YD - 0.2, YD + 3.8); solidY(MX + xm + 2.4, MX + xm + 3.7, MZ + front - 0.15, MZ + front + 0.15, YD - 0.2, YD + 3.8); solidY(MX + xm - 2.4, MX + xm + 0.8, MZ + front - 0.15, MZ + front + 0.15, YD - 0.2, YD + 3.8);
          solidY(MX + xm - 3.7, MX + xm + 3.7, MZ + back - 0.15, MZ + back + 0.15, YD - 0.2, YD + 3.8); [-3.6, 3.6].forEach((dx) => solidY(MX + xm + dx - 0.15, MX + xm + dx + 0.15, MZ + Math.min(front, back), MZ + Math.max(front, back), YD - 0.2, YD + 3.8));
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.75), basic(0xffffff, { map: signTex(name, false, med ? '#1f6f8a' : '#4a5a6a') })); put(sg, xm, YD + 4.25, s * (zf - 0.12)).rotation.y = s < 0 ? 0 : Math.PI;
          const fz = (v) => s * (zf + v);   // v = fondo desde el frente
          if (med) { W(2.0, 0.5, 0.9, 0xdfe6ee, xm - 2.2, YD + 0.4, fz(3.8)); W(2.1, 0.18, 1.0, 0xf4f6f8, xm - 2.2, YD + 0.7, fz(3.8)); W(0.5, 1.9, 0.5, 0xb8bcc4, xm + 2.6, YD + 1.05, fz(5.5)); W(1.6, 0.8, 0.8, 0x8a6a3a, xm - 0.6, YD + 0.4, fz(1.8)); W(0.5, 0.5, 0.5, 0x2f6fd6, xm - 0.6, YD + 0.5, fz(2.8)); solidY(MX + xm - 3.3, MX + xm - 1.1, MZ + Math.min(fz(3.3), fz(4.3)), MZ + Math.max(fz(3.3), fz(4.3)), YD, YD + 0.9); solidY(MX + xm - 1.4, MX + xm + 0.2, MZ + Math.min(fz(1.4), fz(2.2)), MZ + Math.max(fz(1.4), fz(2.2)), YD, YD + 0.9); }
          else { W(2.4, 0.75, 1.0, 0x8a6a3a, xm - 0.8, YD + 0.4, fz(2.2)); W(0.7, 0.9, 0.7, 0x3a3f48, xm - 0.8, YD + 0.5, fz(3.2)); W(2.6, 1.9, 0.5, 0xb8bcc4, xm - 1.6, YD + 1.05, fz(5.6)); W(0.8, 0.6, 0.06, 0x1a1c20, xm - 0.8, YD + 1.3, fz(2.2)); solidY(MX + xm - 2.0, MX + xm + 0.4, MZ + Math.min(fz(1.7), fz(2.7)), MZ + Math.max(fz(1.7), fz(2.7)), YD, YD + 0.9); }
          if (n % 2 === 0) { const l = new THREE.PointLight(0xffe8d0, 0.7, 11, 2); l.position.set(MX + xm, YD + 3.2, MZ + fz(3)); scene.add(l); }
          if (n === 1 && MALL.data) MALL.data.npcSpecs.push(Object.assign({ name: med ? 'Doctor del nivel 4' : 'Administrador del nivel 4', label: med ? 'MÉDICO' : 'ADMINISTRADOR', role: med ? 'nurse' : 'shop', yaw: s < 0 ? 0 : Math.PI, shirt: med ? 0xf4f6f8 : 0x5a6a8a, pants: 0x3a3a48, skin: SK[(n + si) % 6], hair: 'short', hairColor: HC[n % 5], lines: med ? LINES.nurse[0] : LINES.shop[1] }, { x: MX + xm + 1.6, z: MZ + fz(1.1), y: YD }));
        }
        { const l = new THREE.PointLight(0xffe3b8, 0.9, 30, 2); l.position.set(MX - 60, YD + 5, MZ + s * 14); scene.add(l); }
      });
      // ---- 2 puentes sobre el atrio (cierran el anillo alrededor del vacío de la plaza central) ----
      L4.BR.forEach((bx) => {
        B(3, 0.3, 2 * ZIN, CONC, bx, YD - 0.15, 0); floors.push({ minX: MX + bx - 1.5, maxX: MX + bx + 1.5, minZ: MZ - ZIN, maxZ: MZ + ZIN, y: YD });
        [-1.5, 1.5].forEach((dx) => rail(bx + dx, bx + dx, -ZIN, ZIN, YD));
        [-1.5, 1.5].forEach((dx) => B(0.2, 3.4, 0.2, 0x1d2024, bx + dx, YD + 1.7, 0)); B(3.4, 0.2, 0.2, 0x1d2024, bx, YD + 3.5, 0);
        const bs = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.5), basic(0xffffff, { map: signTex('NIVEL 4 · SERVICIOS', false, '#1f6f8a'), side: THREE.DoubleSide, fog: false })); put(bs, bx, YD + 3.0, 0);
      });
      { const hs = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.4), basic(0xffffff, { map: signTex('NIVEL 4 · CONSULTORIOS Y OFICINAS', false, '#1f6f8a'), side: THREE.DoubleSide, fog: false })); hs.rotation.y = Math.PI / 2; put(hs, L4.RX0 - 1.2, Y3 + 3.2, 0); [-4.6, 4.6].forEach((q) => B(0.05, 15, 0.05, 0x2a2e33, L4.RX0 - 1.2, Y3 + 10.7, q)); }
    }
