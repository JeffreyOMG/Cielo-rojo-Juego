// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 24) ═══ contiene: nxLocalesNiveles (v182 · PARTE 9: 11 locales sobre el muro exterior del anillo de los niveles 2 y 3 de la rotonda del anexo), nxLocalNivel (generador de un local en arco: frente de vidrio con puerta al anillo, letrero, muebles según el rubro, colisión solo en su nivel) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v182 · PARTE 9 del ANEXO. Coordenadas del mall (x, z); un local se arma en su propio marco: t = a lo largo del frente (tangente al anillo) · v = fondo, desde el frente hacia el muro exterior.
    //  · Cada local ocupa el borde exterior del anillo (r ≈ 28,7 → 32,1), de 9 m de frente y 3,4 m de fondo, con el frente mirando al centro de la rotonda. El resto del anillo (r 24,6 → 28,6) queda libre como paseo.
    //  · Frente: zócalo + vitrina de vidrio + dintel con letrero + puerta de 3 m al anillo. Paredes laterales y fondo con colisión; cielo raso a 3,8 m (cabe bajo la losa del nivel de arriba, que está a 4,6 m).
    //  · Colisión solo en su nivel (y0 = nivel − 0,1 · y1 = nivel + 4,0): bajo el anillo se sigue caminando a nivel del suelo y desde el nivel 3 se pasa por encima de los locales del 2.
    //  · Sin luces nuevas (el tope ANEXO.MAXL = 14 ya está lleno): solo paneles emisivos (MeshBasic).
    //  · Ángulos elegidos entre los obstáculos de cada nivel (bocas de las alas a 45/135/225/315 ± 11°, ascensores a 90 y 270°, puentes y llegada de la escalera).
    // ============================================================
    function nxLocalNivel(T, o) {
      const A = ANEXO, cx = A.cx, cz = A.cz, ph = A.rad(o.ang), Y = o.y, W = o.W || 9, D = o.D || 3.4, H = 3.8, kind = o.kind;
      const er = [Math.cos(ph), Math.sin(ph)], et = [-Math.sin(ph), Math.cos(ph)], RY = Math.atan2(-Math.cos(ph), -Math.sin(ph));   // er = hacia el muro · et = a lo largo del frente · RY: la cara de un plano mira al centro
      const rb = Math.sqrt(A.R1 * A.R1 - (W / 2) * (W / 2)) - 0.05, rf = rb - D;                                                         // cara de afuera del muro del fondo y línea del frente (las esquinas del fondo no pasan del borde de la losa)
      const Pt = (t, v) => [cx + er[0] * (rf + v) + et[0] * t, cz + er[1] * (rf + v) + et[1] * t];
      // colisión: una hilera de bloques cuadrados a lo largo del lado largo de la pieza (sm = medio lado mínimo)
      const blk = (t, v, w, d, sm) => {
        const lg = Math.max(w, d), sh = Math.min(w, d), s = Math.max(sm || 0.18, sh / 2 + 0.06), step = Math.max(0.3, 2 * s - 0.04), n = lg <= 2 * s ? 1 : Math.ceil((lg - 2 * s) / step) + 1, along = w >= d;
        for (let k = 0; k < n; k++) { const f = n === 1 ? 0 : -(lg / 2 - s) + (lg - 2 * s) * k / (n - 1), p = along ? Pt(t + f, v) : Pt(t, v + f); T.solid(p[0] - s, p[0] + s, p[1] - s, p[1] + s, Y - 0.1, Y + H + 0.2); }
      };
      // caja en el marco del local: w a lo largo del frente, d a lo largo del fondo, yb = base sobre el piso; sol = true o el medio lado mínimo de su colisión
      const Bx = (w, h, d, col, t, yb, v, sol) => { const p = Pt(t, v), m = T.box(w, h, d, col, p[0], Y + yb + h / 2, p[1], { ry: RY }); if (sol) blk(t, v, w, d, typeof sol === 'number' ? sol : 0); return m; };
      const Em = (w, h, col, t, yc, v) => { const p = Pt(t, v), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T.basic(col, { side: THREE.DoubleSide, fog: false })); m.rotation.y = RY; return T.put(m, p[0], Y + yc, p[1]); };   // panel emisivo que mira a la puerta
      const Gl = (w, h, d, t, yc, v, op) => { const p = Pt(t, v), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), T.glass(op || 0.3)); m.rotation.y = RY; return T.put(m, p[0], Y + yc, p[1]); };
      const Sg = (txt, w, h, cs, t, yc, v) => { const p = Pt(t, v); return T.sign(txt, w, h, cs, p[0], Y + yc, p[1], RY); };   // letrero en el marco del local
      const C6 = (i) => [0xc2342d, 0x2f6fd6, 0x1f8f4e, 0xe08a1e, 0xf4f0e6, 0x7a3aa8][((i % 6) + 6) % 6];
      const pal = { gym: [0x2a2e33, 0xe8e0d0], academy: [0xc9b98a, 0xe8e0d0], clinic: [0xdfe6ee, 0xf4f6f8], bank: [0x1f2a44, 0xe8e0d0], travel: [0xd9c9a8, 0xe8e0d0], toys: [0xf2c230, 0xe8e0d0], tech: [0x14161a, 0xdfe3e8], optics: [0xeef2f6, 0xdfe3e8], jewel: [0x2a2030, 0xe3d8c2], salon: [0xe6c1d6, 0xf4e8ee], phones: [0x14161a, 0xdfe3e8] }[kind] || [0x6a5a4a, 0xe8e0d0];
      const door = 3.0, css = o.css || '#2b2f3a';
      // ---- cascarón: piso, cielo raso, paredes y frente ----
      Bx(W, 0.04, D, pal[0], 0, 0, D / 2); Bx(W, 0.2, D, 0xf2efe6, 0, H, D / 2);
      Bx(W, H, 0.25, pal[1], 0, 0, D - 0.125, 0.3); [-1, 1].forEach((q) => Bx(0.2, H, D - 0.25, 0xe3d8c2, q * (W / 2 - 0.1), 0, D / 2, 0.3));
      [[-W / 2, -door / 2], [door / 2, W / 2]].forEach(([s, e]) => {
        const tc = (s + e) / 2, ln = e - s; Bx(ln, 0.7, 0.25, 0x3a3f48, tc, 0, 0, 0.3); Gl(ln, 2.2, 0.04, tc, 1.8, 0, 0.22);
        Bx(0.1, 2.9, 0.2, 0x2b2d33, s, 0, 0); Bx(0.1, 2.9, 0.2, 0x2b2d33, e, 0, 0);
      });
      Bx(W, 0.9, 0.25, 0xe3d8c2, 0, 2.9, 0); Bx(door, 0.08, 0.3, 0x2b2d33, 0, 2.82, 0);
      { const p = Pt(0, -0.14); T.sign(o.name, Math.min(W - 0.4, 6.0), 0.7, css, p[0], Y + 3.35, p[1], RY); }
      { const p = Pt(0, D / 2), m = new THREE.Mesh(new THREE.BoxGeometry(W - 3, 0.04, 0.5), T.basic(0xfff1c8, { fog: false })); m.rotation.y = RY; T.put(m, p[0], Y + H - 0.03, p[1]); }   // panel de luz del cielo raso (sin luz real)
      // ---- interior según el rubro (el pasillo central, |t| < 1,5, queda libre hasta v = 2,1) ----
      let npc = [2.6, 1.2];
      if (kind === 'gym') {
        [-3.7, -2.5].forEach((t, q) => { Bx(0.8, 0.3, 1.5, 0x2a2e33, t, 0, 2.3, true); Bx(0.6, 0.4, 0.1, 0x14161a, t, 1.0, 1.55); Em(0.4, 0.22, [0x34e0ff, 0x7dff6a][q], t, 1.2, 1.49); });
        Bx(0.5, 1.3, 2.2, 0x3a3f48, 4.05, 0, 2.2, true); for (let q = 0; q < 4; q++) { Bx(0.3, 0.16, 0.16, 0x14161a, 4.05, 0.6 + (q % 2) * 0.5, 1.4 + q * 0.5); }
        Bx(0.5, 0.45, 1.5, 0x14161a, 2.8, 0, 2.3, true); Bx(1.8, 0.06, 0.06, 0xb8bcc4, 2.8, 1.05, 1.95); Bx(0.1, 0.5, 0.5, 0x14161a, 1.95, 0.8, 1.95); Bx(0.1, 0.5, 0.5, 0x14161a, 3.65, 0.8, 1.95);
        Bx(1.6, 0.03, 0.7, 0xc2342d, -3.0, 0, 0.8); Em(5.2, 1.3, 0xbfd8e4, 0, 1.5, D - 0.3); Sg('SIN EXCUSAS', 3, 0.5, '#c2342d', 0, 2.6, D - 0.3);
        npc = [3.2, 0.9];
      } else if (kind === 'academy') {
        Bx(5.2, 1.3, 0.06, 0x1f3a2a, 0, 1.0, D - 0.3); Em(2.2, 0.06, 0xe8fff0, -1.0, 1.9, D - 0.34); Em(1.4, 0.06, 0xe8fff0, 0.9, 1.6, D - 0.34);
        Bx(1.6, 0.78, 0.7, 0x8a6a3a, 2.2, 0, 2.7, true); Bx(0.6, 0.1, 0.4, 0xc2342d, 2.2, 0.78, 2.6);
        [[-3.7, 1.9], [-2.5, 1.9], [-3.7, 2.7], [-2.5, 2.7]].forEach(([t, v], q) => { Bx(0.9, 0.74, 0.55, 0xc9a46a, t, 0, v, true); Bx(0.4, 0.1, 0.3, C6(q), t, 0.74, v); });
        npc = [2.6, 1.2];
      } else if (kind === 'clinic') {
        Bx(2.6, 1.05, 0.7, 0xf4f6f8, -2.9, 0, 1.5, true); Bx(2.7, 0.06, 0.8, 0x2f6fd6, -2.9, 1.05, 1.5); Bx(0.5, 0.35, 0.06, 0x14161a, -3.3, 1.15, 1.6); Em(0.4, 0.25, 0x7dffb0, -3.3, 1.33, 1.56);
        Em(0.3, 1.1, 0x2fd070, 0, 2.15, D - 0.3); Em(1.1, 0.3, 0x2fd070, 0, 2.15, D - 0.31);
        [2.0, 3.5].forEach((t) => { Bx(0.95, 0.5, 1.9, 0xdfe6ee, t, 0, 2.2, true); Bx(0.6, 0.12, 0.3, 0xffffff, t, 0.5, 1.5); });
        Bx(0.04, 1.9, 1.8, 0x9ad0e0, 2.75, 0.2, 2.2); Sg('CLÍNICA · URGENCIAS', 3.2, 0.5, '#1f7a5a', 0, 2.9, D - 0.3);
        npc = [-2.9, 2.5];
      } else if (kind === 'bank') {
        [-3.0, 3.0].forEach((t) => { Bx(2.8, 1.1, 0.6, 0x2a3a5a, t, 0, 1.7, true); Bx(2.9, 0.06, 0.7, 0xd8cfba, t, 1.1, 1.7); Gl(2.8, 0.9, 0.04, t, 1.65, 1.55, 0.3); });
        Bx(2.0, 2.3, 0.25, 0x6a6f78, 0, 0, D - 0.3, true); Bx(0.7, 0.7, 0.06, 0xb8bcc4, 0, 1.0, D - 0.45); Em(0.2, 0.2, 0xff4040, 0.6, 1.9, D - 0.5);
        Sg('SERVICIO AL CLIENTE', 3.2, 0.45, '#14305a', -2.6, 2.6, D - 0.3);
        npc = [-3.0, 2.55];
      } else if (kind === 'travel') {
        [-2.9, 2.9].forEach((t) => { Bx(1.8, 0.75, 0.8, 0xe8dcc8, t, 0, 2.5, true); Bx(0.5, 0.04, 0.35, 0x14161a, t + 0.4, 0.75, 2.4); });
        { const p = Pt(-2.9, 2.5), g = Toon.make(new THREE.SphereGeometry(0.3, 10, 8), 0x2f6fd6, 0); T.put(g, p[0], Y + 1.1, p[1]); }
        Sg('✈  DESTINOS · SAN ANDRÉS · CARTAGENA', 6.2, 1.0, '#1f6f8a', 0, 2.4, D - 0.3);
        for (let q = 0; q < 3; q++) Bx(0.55, 0.75, 0.28, C6(q + 1), -3.9 + q * 0.7, 0, 3.0);
        npc = [2.9, 1.3];
      } else if (kind === 'toys') {
        Bx(7.6, 1.9, 0.3, 0x8a7a68, 0, 0, D - 0.4, 0.3); for (let r = 0; r < 2; r++) for (let q = 0; q < 6; q++) Bx(0.7, 0.4, 0.2, C6(q + r * 2), -3.0 + q * 1.2, 0.5 + r * 0.7, D - 0.62);
        [-2.8, 2.8].forEach((t, k) => { Bx(1.2, 0.6, 1.0, C6(k + 3), t, 0, 1.9, true); Bx(0.4, 0.4, 0.4, 0xf2c230, t - 0.25, 0.6, 1.9); Bx(0.3, 0.3, 0.3, 0xd94a8a, t + 0.25, 0.6, 1.9); });
        npc = [3.6, 0.9];
      } else if (kind === 'tech') {
        [-3.3, -1.1, 1.1, 3.3].forEach((t, q) => { Bx(1.5, 0.95, 0.08, 0x101216, t, 1.4, D - 0.25); Em(1.3, 0.78, [0x3a8fd6, 0x34e0ff, 0xff4fd8, 0x7dff6a][q], t, 1.875, D - 0.31); });
        [-3.0, 3.0].forEach((t) => { Bx(2.4, 0.95, 0.8, 0xdfe3e8, t, 0, 2.1, true); for (let q = 0; q < 2; q++) { Bx(0.5, 0.04, 0.35, 0x14161a, t - 0.5 + q * 1.0, 0.95, 2.1); Em(0.46, 0.3, 0x3a8fd6, t - 0.5 + q * 1.0, 1.15, 2.0); } });
        npc = [-3.0, 1.1];
      } else if (kind === 'optics') {
        Bx(7.6, 1.9, 0.3, 0xeef2f6, 0, 0, D - 0.4, 0.3); for (let r = 0; r < 2; r++) for (let q = 0; q < 6; q++) Bx(0.35, 0.1, 0.05, [0x111111, 0xc2342d, 0x2f6fd6][(q + r) % 3], -3.0 + q * 1.2, 0.8 + r * 0.6, D - 0.6);
        Bx(3.0, 1.0, 0.7, 0xdfe3e8, -2.8, 0, 2.2, true); Bx(0.7, 0.04, 0.5, 0xbfe6f2, -2.8, 1.0, 2.2);
        Bx(0.6, 0.5, 0.6, 0x1f4f7a, 3.2, 0, 2.2, true); Bx(0.6, 0.9, 0.15, 0x1f4f7a, 3.2, 0.5, 2.55); Bx(0.5, 0.25, 0.3, 0x14161a, 3.2, 1.3, 1.8);
        npc = [3.2, 1.0];
      } else if (kind === 'jewel') {
        Bx(7.6, 2.0, 0.25, 0x3a2a4a, 0, 0, D - 0.3, 0.3); Em(5.0, 0.12, 0xe0b020, 0, 2.3, D - 0.46);
        [-2.6, 2.6].forEach((t) => { Bx(2.6, 1.0, 0.8, 0x2a2030, t, 0, 2.0, true); Gl(2.6, 0.35, 0.8, t, 1.17, 2.0, 0.35); for (let q = 0; q < 4; q++) Bx(0.12, 0.08, 0.12, 0xe0b020, t - 0.9 + q * 0.6, 1.0, 2.0); });
        npc = [-2.6, 1.0];
      } else if (kind === 'salon') {
        [-3.8, -2.4, 2.4, 3.8].forEach((t, q) => { Bx(0.6, 0.5, 0.6, 0x14161a, t, 0, 2.5, true); Bx(0.6, 0.7, 0.12, 0x14161a, t, 0.5, 2.15); Bx(0.4, 0.1, 0.3, 0xb8bcc4, t, 0.1, 2.95); Em(1.2, 1.4, 0xdff4ff, t, 1.5, D - 0.3); });
        Bx(7.0, 0.1, 0.3, 0xdfe3e8, 0, 2.2, D - 0.4); for (let q = 0; q < 5; q++) Bx(0.2, 0.4, 0.2, C6(q + 2), -3.0 + q * 1.5, 2.3, D - 0.4);
        npc = [2.6, 1.0];
      } else if (kind === 'phones') {
        [-2.8, 2.8].forEach((t) => { Bx(2.3, 0.95, 0.9, 0xdfe3e8, t, 0, 2.0, true); for (let q = 0; q < 4; q++) Bx(0.14, 0.03, 0.26, 0x14161a, t - 0.7 + q * 0.47, 0.95, 2.0); });
        [-3.3, -1.1, 1.1, 3.3].forEach((t, q) => Em(1.2, 0.7, [0x34e0ff, 0xff4fd8, 0x7dff6a, 0xf2c230][q], t, 1.9, D - 0.3));
        npc = [2.8, 0.8];
      } else { Bx(2.2, 0.9, 0.9, 0x6e5a40, -2.8, 0, 2.2, true); }
      // ---- dependiente dentro del local (si el rubro lo lleva) ----
      if (o.npc) { const p = Pt(npc[0], npc[1]); T.npc({ name: o.npc[0], label: o.npc[0].toUpperCase(), yaw: RY, y: Y, role: 'shop', lines: o.npc[1] }, p[0], p[1]); }
      T.count('locales_niveles');
      const a = Pt(-W / 2, 0), b = Pt(W / 2, 0), c = Pt(W / 2, D), d = Pt(-W / 2, D), xs = [a[0], b[0], c[0], d[0]], zs = [a[1], b[1], c[1], d[1]];
      return { nivel: o.nivel, y: Y, ang: o.ang, kind, name: o.name, W, D, rf, rb, corners: [a, b, c, d], rect: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], front: Pt(0, -1.8), door: Pt(0, 0), inside: Pt(0, 1.2), deep: Pt(0, D - 1.3), npc: o.npc ? Pt(npc[0], npc[1]) : null, er, et };
    }

    function nxLocalesNiveles(T) {
      const A = ANEXO, YL = A.YL, L = [];
      const NP = {
        gym: ['Entrenador', ['Cerraron las inscripciones hace meses.', 'Igual vengo a abrir: las máquinas no se oxidan solas.']],
        clinic: ['Enfermera', ['Aquí ya no se atiende: no quedan turnos ni medicinas.', 'Si estás herido, busca la farmacia de la planta baja.']],
        travel: ['Agente', ['Vendía viajes a San Andrés. Ahora nadie sale de la ciudad.', 'Todos los vuelos están cancelados desde hace rato.']],
        tech: ['Técnico', ['Ninguno enciende. Sin corriente son puro vidrio.', 'Si encuentras una batería, avísame.']],
        jewel: ['Joyero', ['El oro ya no vale lo que valía, y aun así lo cuido.', 'Mira lo que quieras, no se cobra.']],
        phones: ['Vendedor', ['Sin señal no sirven ni de linterna.', 'Antes aquí se hacía fila. Imagínate.']],
      };
      const def = [
        [1, 24, 'gym', 'GIMNASIO TITÁN', '#c2342d'], [1, 70, 'academy', 'ACADEMIA SABER', '#1f4f8a'], [1, 160, 'clinic', 'CLÍNICA DEL PARQUE', '#1f7a5a'],
        [1, 200, 'bank', 'BANCO PLAZA', '#14305a'], [1, 290, 'travel', 'VIAJES CÓNDOR', '#d9822b'], [1, 336, 'toys', 'JUGUETERÍA LA CHISPA', '#2f6fd6'],
        [2, 24, 'tech', 'ELECTRO ANDES', '#1a2a4a'], [2, 110, 'optics', 'ÓPTICA VISIÓN', '#1f4f7a'], [2, 201, 'jewel', 'JOYERÍA EL ORO', '#5a2a6a'],
        [2, 250, 'salon', 'PELUQUERÍA ESTILO', '#a8326a'], [2, 336, 'phones', 'CELULARES YA', '#0f6a8a'],
      ];
      def.forEach(([k, ang, kind, name, css], i) => { L.push(nxLocalNivel(T, { nivel: k + 1, y: YL[k], ang, kind, name, css, i, npc: NP[kind] })); });
      A.localesNiveles = L; A.stats.localesNiveles = L.length;
      return L;
    }
