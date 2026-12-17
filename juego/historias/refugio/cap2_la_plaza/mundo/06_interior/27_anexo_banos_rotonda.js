// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 27) ═══ contiene: nxBanoRotonda (v190 · PARTE 11: un baño señalizado en arco sobre el muro exterior de la rotonda del anexo), nxBanosRotonda (6 baños: HOMBRES y MUJERES en la planta baja y en los niveles 2 y 3) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v190 · PARTE 11 del ANEXO · baños en la rotonda. Mismo marco que los locales de los niveles (24_anexo_locales_niveles.js): t = a lo largo del frente (tangente al anillo) · v = fondo, desde el frente hacia el muro exterior.
    //  · Cada baño: 5 m de frente × 3,4 m de fondo, puerta de 1,6 m al paseo, 3 cubículos al fondo, lavamanos con espejo en la pared izquierda, orinales (H) o cambiador (M) en la derecha, letrero «HOMBRES ♂» / «MUJERES ♀» y «♿ ACCESIBLE».
    //  · Dónde (ángulos medidos sobre el mundo ya armado, solo en huecos libres: sin tapar escaleras, ascensores, puentes, bocas de las alas, mirador ni locales):
    //      planta baja → H 77,5° y M 102,5° (a los dos lados del ascensor del norte)
    //      nivel 2     → H 182° (junto a la llegada de la escalera) y M 259° (junto al ascensor del sur, 4,8 m de frente)
    //      nivel 3     → H 165,9° y M 175,8° (pegados, uno al lado del otro)
    //  · Colisión solo en su nivel (y0 = nivel − 0,1 · y1 = nivel + 4,0). Sin luces nuevas (ANEXO.MAXL = 14 ya está lleno): solo paneles emisivos.
    //  · Se anotan en ANEXO.banosRotonda (no en ANEXO.servicios.banos, que sigue siendo el par del pasillo oeste).
    // ============================================================
    function nxBanoRotonda(T, o) {
      const A = ANEXO, cx = A.cx, cz = A.cz, ph = A.rad(o.ang), Y = o.y, W = o.W || 5.0, D = 3.4, H = 3.8, door = 1.6, tipo = o.tipo, esH = tipo === 'H';
      const er = [Math.cos(ph), Math.sin(ph)], et = [-Math.sin(ph), Math.cos(ph)], RY = Math.atan2(-Math.cos(ph), -Math.sin(ph)), RT = Math.atan2(et[0], et[1]);   // er = hacia el muro · et = a lo largo del frente · RY: la cara de un plano mira al centro · RT: la cara mira hacia +t
      const rb = Math.sqrt(A.R1 * A.R1 - (W / 2) * (W / 2)) - 0.05, rf = rb - D;
      const Pt = (t, v) => [cx + er[0] * (rf + v) + et[0] * t, cz + er[1] * (rf + v) + et[1] * t];
      const blk = (t, v, w, d, sm) => {   // colisión: hilera de bloques cuadrados a lo largo del lado largo (igual que nxLocalNivel)
        const lg = Math.max(w, d), sh = Math.min(w, d), s = Math.max(sm || 0.18, sh / 2 + 0.06), step = Math.max(0.3, 2 * s - 0.04), n = lg <= 2 * s ? 1 : Math.ceil((lg - 2 * s) / step) + 1, along = w >= d;
        for (let k = 0; k < n; k++) { const f = n === 1 ? 0 : -(lg / 2 - s) + (lg - 2 * s) * k / (n - 1), p = along ? Pt(t + f, v) : Pt(t, v + f); T.solid(p[0] - s, p[0] + s, p[1] - s, p[1] + s, Y - 0.1, Y + H + 0.2); }
      };
      const Bx = (w, h, d, col, t, yb, v, sol) => { const p = Pt(t, v), m = T.box(w, h, d, col, p[0], Y + yb + h / 2, p[1], { ry: RY }); if (sol) blk(t, v, w, d, typeof sol === 'number' ? sol : 0); return m; };
      const Pl = (w, h, col, t, yc, v, ry) => { const p = Pt(t, v), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T.basic(col, { side: THREE.DoubleSide, fog: false })); m.rotation.y = ry === undefined ? RY : ry; return T.put(m, p[0], Y + yc, p[1]); };   // panel emisivo
      const tint = esH ? 0x7fa6c8 : 0xc87fa6, WC = 0xdce6e6, nm = esH ? 'HOMBRES ♂' : 'MUJERES ♀', css = esH ? '#1f5f9a' : '#9a1f6a';
      // ---- cascarón: piso, cielo raso, fondo, costados y frente con la puerta ----
      Bx(W, 0.04, D, esH ? 0xb9d2e6 : 0xe6c1d6, 0, 0, D / 2); Bx(W, 0.2, D, 0xf2efe6, 0, H, D / 2);
      Bx(W, H, 0.25, WC, 0, 0, D - 0.125, 0.3); [-1, 1].forEach((q) => Bx(0.2, H, D - 0.25, WC, q * (W / 2 - 0.1), 0, D / 2, 0.3));
      [[-W / 2, -door / 2], [door / 2, W / 2]].forEach(([s, e]) => { const tc = (s + e) / 2, ln = e - s; Bx(ln, 2.9, 0.25, WC, tc, 0, 0, 0.3); Bx(ln, 0.5, 0.27, tint, tc, 1.0, 0); });
      Bx(W, 0.9, 0.25, 0xe3d8c2, 0, 2.9, 0); Bx(door, 0.08, 0.3, 0x2b2d33, 0, 2.82, 0);
      { const p = Pt(0, -0.14); T.sign(nm, Math.min(W - 0.4, 3.0), 0.7, css, p[0], Y + 3.35, p[1], RY); T.sign('♿  ACCESIBLE', 1.6, 0.4, '#1f5f9a', Pt(W / 2 - 0.9, -0.14)[0], Y + 2.55, Pt(W / 2 - 0.9, -0.14)[1], RY); }
      { const p = Pt(0, D / 2), m = new THREE.Mesh(new THREE.BoxGeometry(W - 1.6, 0.04, 0.5), T.basic(0xfff1c8, { fog: false })); m.rotation.y = RY; T.put(m, p[0], Y + H - 0.03, p[1]); }   // panel de luz del cielo raso (sin luz real)
      // ---- 3 cubículos contra el fondo (macizos: no se entra), con su puerta de color ----
      [-1.95, -0.65, 0.65, 1.95].forEach((t) => Bx(0.05, 2.0, 1.4, 0xc9d4d6, t, 0, D - 0.95, 0.35));
      [-1.3, 0, 1.3].forEach((t, q) => { Bx(1.1, 1.7, 0.05, tint, t, 0.15, D - 1.65, 0.35); Bx(0.2, 0.05, 0.05, 0xb8bcc4, t + 0.35, 0.95, D - 1.69); Bx(0.4, 0.4, 0.5, 0xf4f6f8, t, 0, D - 0.55); });
      // ---- pared izquierda (t < 0): 2 lavamanos con espejo ----
      [0.7, 1.45].forEach((v) => { Bx(0.5, 0.85, 0.6, 0xf4f6f8, -W / 2 + 0.45, 0, v, true); Pl(0.7, 0.9, 0xdff4ff, -W / 2 + 0.12, 1.7, v, RT); });
      // ---- pared derecha (t > 0): orinales (H) o cambiador de bebés y dispensador (M) ----
      if (esH) { [0.7, 1.45].forEach((v) => { Bx(0.3, 0.6, 0.35, 0xf4f6f8, W / 2 - 0.35, 0.55, v); Bx(0.04, 1.0, 0.6, 0xc9d4d6, W / 2 - 0.2, 0.3, v + 0.4 * (v < 1 ? -1 : 1)); }); }
      else { Bx(0.5, 0.08, 0.9, 0xd8cfba, W / 2 - 0.4, 0.8, 1.0, true); Bx(0.06, 0.7, 0.08, 0x8d939c, W / 2 - 0.2, 0.1, 0.6); Bx(0.2, 0.25, 0.15, 0xe6c1d6, W / 2 - 0.15, 1.2, 1.7); }
      T.count('banos_rotonda');
      const a = Pt(-W / 2, 0), b = Pt(W / 2, 0), c = Pt(W / 2, D), d = Pt(-W / 2, D), xs = [a[0], b[0], c[0], d[0]], zs = [a[1], b[1], c[1], d[1]];
      return { nivel: o.nivel, y: Y, ang: o.ang, tipo, nombre: nm, name: nm, kind: 'bano', W, D, rf, rb, corners: [a, b, c, d], rect: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], front: Pt(0, -1.8), door: Pt(0, 0), inside: Pt(0, 0.9), deep: Pt(0, 1.05), er, et };
    }

    function nxBanosRotonda(T) {
      const A = ANEXO, YL = A.YL, L = [];
      const def = [[1, 0, 77.5, 'H', 5.4], [1, 0, 102.5, 'M', 5.4], [2, 1, 182, 'H', 5.0], [2, 1, 259, 'M', 4.8], [3, 2, 165.9, 'H', 5.0], [3, 2, 175.8, 'M', 5.0]];
      def.forEach(([nivel, k, ang, tipo, W]) => { L.push(nxBanoRotonda(T, { nivel, y: YL[k], ang, tipo, W })); });
      A.banosRotonda = L; A.stats.banosRotonda = L.length;
      return L;
    }
