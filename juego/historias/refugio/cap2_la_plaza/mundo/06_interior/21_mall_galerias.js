// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 21) ═══ contiene: GALERIAS, galeriaAbre, galeriaFondo, galeriaPortal, mallGalerias (v178 · el mall deja de ser un tubo recto: 2 galerías en anillo con esquinas en diagonal que salen del atrio por la planta baja, con locales a los dos lados, ancla y sin callejones sin salida) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v178 · «UN CENTRO COMERCIAL NO ES RECTO». Hasta v177 el atrio era un rectángulo de 204 × 33 m. Ahora, de la planta baja salen DOS GALERÍAS (norte y sur):
    //  cada una entra por 2 vanos de 8 m (los locales g = 5 y 8 del norte, g = 11 y 14 del sur dejan de ser local en la planta baja), el pasillo sale de la pared del fondo,
    //  se abre en DIAGONAL a 45°, sigue recto con locales a ambos lados, vuelve a cerrarse en diagonal y regresa al atrio por el otro vano: un ANILLO (circuito, nunca un callejón sin salida).
    //  Dentro del anillo queda una manzana con una tienda ANCLA. Pasillo de 8 m, cielo raso a 5,6 m, una sola malla de piso y de techo (barato).
    //  Coordenadas relativas al mall (x = x − MALL.x, z = z − MALL.z). Los pisos de arriba no cambian: sus locales siguen sobre el vano (el cielorraso del vano es el piso del nivel 1).
    // ============================================================
    const GALERIAS = {
      built: false, Z0: 22.75, HW: 4, HC: 4.6, ZB: 29.5, niveles: [],   // v184: HC = 4,6 = alto de un piso del mall (FY[k+1] − FY[k]): el cielo raso de cada nivel es el piso del siguiente (antes 5,6: chocaba con la losa del piso 1)
     
      // v179: 5 rotondas. Las 2 de v178 (NORTE y SUR) siguen donde estaban; se suma GALERÍA NORESTE (sale del atrio por 2 vanos más) y 2 rotondas sin salida al atrio
      // (hall:false: NOROESTE y SURESTE), a las que se llega por una PASARELA desde la rotonda vecina. links = pasarelas: side E/W = lado del anillo, u = distancia al atrio donde se abre.
      def: [
        { s: 1, ga: 5, gb: 8, zt: 66, entN: 1, name: 'GALERÍA NORTE', css: '#7a3aa8', anchor: { name: 'ALMACENES PLAZA', css: '#9a1f2f' }, links: [{ side: 'E', u: 47, to: 'GALERÍA NORESTE' }, { side: 'W', u: 49, to: 'GALERÍA NOROESTE' }] },
        { s: -1, ga: 11, gb: 14, zt: 64, name: 'GALERÍA SUR', css: '#1f6f8a', anchor: { name: 'GRAN SURTIDO', css: '#1f6a3a' }, links: [{ side: 'E', u: 47, to: 'GALERÍA SURESTE' }] },
        { s: 1, ga: 15, gb: 18, zt: 66, entN: 2, name: 'GALERÍA NORESTE', css: '#c2681f', anchor: { name: 'HIPERMERCADO ANDINO', css: '#1f7a3a', kind: 'market' }, links: [{ side: 'W', u: 47, to: 'GALERÍA NORTE' }] },
        { s: 1, hall: false, xa: -188, xb: -172, zt: 68, name: 'GALERÍA NOROESTE', css: '#1f8a7a', anchor: { name: 'GIMNASIO TITÁN', css: '#1f2a44', kind: 'gym' }, links: [{ side: 'E', u: 49, to: 'GALERÍA NORTE' }, { side: 'W', u: 45.3, to: 'PLAZA DE LAS AMÉRICAS' }] },   // v181/v191: vano oeste a la pasarela del anexo (v191: de 20 m, ya sin plaza exterior)
        { s: -1, hall: false, xa: -6, xb: 10, zt: 66, name: 'GALERÍA SURESTE', css: '#b8431f', anchor: { name: 'PLAZA DE COMIDAS', css: '#c2342d', kind: 'food' }, links: [{ side: 'W', u: 47, to: 'GALERÍA SUR' }] }
      ],
      data: { anillos: [], puentes: [] }
    };
    // ¿el local g del lado s (planta baja) es en realidad el vano de una galería?
    function galeriaAbre(s, g) { return GALERIAS.def.some((r) => r.hall !== false && r.s === s && (r.ga === g || r.gb === g)); }
    // pared del fondo de los cuartos (lado s) partida donde hay vanos: abajo queda el hueco, arriba (desde el piso 1) sigue la pared con su colisión
    function galeriaFondo(s, mg, Q, zb, MX, FY, TOP, XW, BX0) {
      const HT = TOP + 1.2, col = Q(0xb8a78c), END = 34.7;
      const cs = []; GALERIAS.def.forEach((r) => { if (r.hall !== false && r.s === s) cs.push(BX0 + 8 * r.ga, BX0 + 8 * r.gb); }); cs.sort((p, q) => p - q);
      let cur = XW - 0.7;
      const seg = (a, b) => { if (b - a < 0.01) return; mg.add(col, b - a, HT, 0.3, MX + (a + b) / 2, HT / 2, zb); solidY(MX + a, MX + b, zb - 0.2, zb + 0.2); };
      cs.forEach((xc) => {
        seg(cur, xc - 4);
        // v184: el vano se abre en los 4 niveles (antes solo en la planta baja): sobre cada hueco queda el canto de la losa y, en el piso 3, el muro hasta el techo
        for (let k = 0; k <= 3; k++) { const yb = k < 3 ? FY[k + 1] - 0.3 : FY[3] + 4.4, h = k < 3 ? 0.3 : HT - yb; mg.add(col, 8, h, 0.3, MX + xc, yb + h / 2, zb); }
        solidY(MX + xc - 4, MX + xc + 4, zb - 0.2, zb + 0.2, FY[3] + 4.4);
        cur = xc + 4;
      });
      seg(cur, END);
    }
    // el vano en la fachada de la planta baja: dintel + cartel de la galería (el resto de la pared del frente son los locales vecinos)
    function galeriaPortal(c, mg, s, g, PL, k) {
      k = k || 0;
      const { put, basic, signTex, plasterMat, MX, MZ, WZ, BX0, FY, TOP } = c, xi = BX0 + 8 * g, zW = MZ + s * (WZ + 0.3), zf = s * (WZ - 0.1), yb = FY[k];
      const r = GALERIAS.def.find((q) => q.hall !== false && q.s === s && (q.ga === g || q.gb === g));
      mg.add(plasterMat, 8, 1.2, 0.6, MX + xi, yb + 4.0, zW, PL);
      if (k === 3) { const h = TOP + 1.2 - (yb + 4.6); if (h > 0.05) mg.add(plasterMat, 8, h, 0.6, MX + xi, yb + 4.6 + h / 2, zW, PL); }   // v184: sobre el dintel del piso 3 sigue el muro hasta el techo
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), basic(0xdedede, { map: signTex(r.name + (r.ga === g ? ' ▶' : ' ◀') + (k ? ' · NIVEL ' + (k + 1) : ''), false, r.css) }));
      sg.rotation.y = s < 0 ? 0 : Math.PI; put(sg, xi, yb + 3.85, zf + (s < 0 ? 0.13 : -0.13));
    }
    // desplaza una poligonal d metros a la izquierda de la marcha (d < 0: a la derecha), con esquinas a inglete
    function galeriaOffs(P, d) {
      const n = P.length, out = [], nr = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
      for (let i = 0; i < n; i++) {
        if (i === 0 || i === n - 1) { const q = i === 0 ? nr(P[0], P[1]) : nr(P[n - 2], P[n - 1]); out.push([P[i][0] + q[0] * d, P[i][1] + q[1] * d]); }
        else { const a = nr(P[i - 1], P[i]), b = nr(P[i], P[i + 1]), k = d / (1 + a[0] * b[0] + a[1] * b[1]); out.push([P[i][0] + (a[0] + b[0]) * k, P[i][1] + (a[1] + b[1]) * k]); }
      }
      return out;
    }
    const GAL_CAT = [['cloth', 'MODA URBANA', '#7a3aa8'], ['shoes', 'ZAPATERÍA ANDINA', '#8a4a1a'], ['tech', 'TECNOPLAZA', '#1f5f9a'], ['books', 'LIBRERÍA LA ESQUINA', '#5a3a1a'], ['toys', 'JUGUETERÍA ARCO IRIS', '#c2342d'], ['cafe', 'CAFÉ DE LA GALERÍA', '#4a2f18'], ['ice', 'HELADOS LUNA', '#d94a8a'], ['pharm', 'DROGUERÍA SALUD', '#1f6f3a'], ['jewel', 'JOYERÍA ORO', '#6a5a2a'], ['optics', 'ÓPTICA VISTA', '#1f4f7a'], ['sport', 'DEPORTES ALTURA', '#1f2a44'], ['shop', 'VARIEDADES EL PASAJE', '#6a3a2a']];
    function mallGalerias(c) {
      if (GALERIAS.built) return GALERIAS;
      GALERIAS.built = true;
      const T = nxBase(c);
      // v184: toda la planta baja se arma dentro de nxNivel(0, …) para que sus colisiones queden acotadas en altura (antes eran infinitas y habrían tapado los pisos de arriba)
      nxNivel(0, () => {
        GALERIAS.def.forEach((r, ri) => nxGaleria(T, r, ri));
        galeriaPasarelas(T);          // v179: une las rotondas entre sí (parte 22)
        nxConexionAtrio(T);           // v181/v191 · pasarelas cortas del anexo «Plaza de las Américas» a NOROESTE y a la Galería Suroeste (parte 23)
        nxSotano(T);                  // v193 · parqueadero subterráneo bajo la Galería Suroeste (parte 30; antes que la galería: sus huecos recortan la baldosa)
        nxGaleriaSuroeste(T);         // v191 · Galería Suroeste: sala de planta baja bajo la terraza, al sur del salón (parte 28)
      });
      nxRotondasNiveles(T, c);      // v184: las mismas rotondas en los pisos 1, 2 y 3 (parte 25)
      MALL.galerias = GALERIAS;
      return GALERIAS;
    }
    function nxGaleria(T, r, ri, lvl) {
      lvl = lvl || 0; const up = lvl > 0;   // v184: lvl = 0 planta baja · 1 a 3 = pisos de arriba (se arman con la misma geometría; nxNivel los sube a su altura)
      const G = GALERIAS, s = r.s, Z0 = G.Z0, HW = G.HW, HC = G.HC, BX0 = MALL.BX0, B = 12, hall = r.hall !== false;
      const xa = hall ? BX0 + 8 * r.ga : r.xa, xb = hall ? BX0 + 8 * r.gb : r.xb, zt = r.zt;
      // v179: las rotondas sin salida al atrio (hall:false) arrancan fuera del volumen del mall (u = 29,5) y quedan cerradas por un muro en esa línea
      const U0 = hall ? Z0 : G.ZB, U1 = hall ? 28 : U0 + 1.5, U2 = hall ? 40 : U1 + 12;
      // eje del pasillo en (x, u): u = distancia hacia afuera del atrio (z = s·u). Sentido: entra por el vano A, rodea y sale por el vano B (en sentido horario visto desde el norte)
      const P = [[xa, U0], [xa, U1], [xa - B, U2], [xa - B, zt - 12], [xa, zt], [xb, zt], [xb + B, zt - 12], [xb + B, U2], [xb, U1], [xb, U0]];
      const O = galeriaOffs(P, HW), I = galeriaOffs(P, -HW);     // O = borde exterior (izquierda de la marcha) · I = borde interior (hacia la manzana)
      const Zs = (u) => s * u, Hn = HC;
      const hasShops = [false, false, true, false, true, false, true, false, false];   // tramos rectos largos: los cierran los locales; el resto, muros
      const wallCol = 0xdcd2bc, rec = { def: r.name, s, hall, css: r.css, eje: P.map((p) => [p[0], Zs(p[1])]), exterior: O.map((p) => [p[0], Zs(p[1])]), interior: I.map((p) => [p[0], Zs(p[1])]), locales: [], vanos: hall ? [{ x: xa, z: Zs(Z0) }, { x: xb, z: Zs(Z0) }] : [], puertas: [], links: [] };
      // ---- piso y techo: una sola malla cada uno (el polígono del borde exterior, cerrado contra la pared del fondo) ----
      const poly = O.map((p) => new THREE.Vector2(p[0], -s * p[1]));
      const flat = (y, col) => { const m = new THREE.MeshToonMaterial({ color: col, gradientMap: Toon.grad, side: THREE.DoubleSide }); const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly)).rotateX(-Math.PI / 2), m); q.position.set(T.MX, y, T.MZ); scene.add(q); return q; };
      galeriaTilePoly(poly, 0.03); flat(Hn, 0xeee8da); if (lvl === 3) flat(Hn + 0.25, 0x6a6258);   // v184: piso = el porcelanato del atrio; techo exterior solo en el último piso (en los demás es el piso del siguiente)
      // franja central del piso (guía) por cada tramo, de color de la galería
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(Zs(b[1]) - Zs(a[1]), b[0] - a[0]);
        T.box(len + 0.4, 0.02, 0.5, parseInt(r.css.slice(1), 16), (a[0] + b[0]) / 2, 0.045, Zs((a[1] + b[1]) / 2), { ry: -ang });
      }
      // ---- muros de los tramos que no llevan locales: borde exterior e interior ----
      for (let i = 0; i < P.length - 1; i++) {
        if (hasShops[i]) continue;
        T.wall(O[i][0], Zs(O[i][1]), O[i + 1][0], Zs(O[i + 1][1]), Hn, 0.3, wallCol);
        T.wall(I[i][0], Zs(I[i][1]), I[i + 1][0], Zs(I[i + 1][1]), Hn, 0.3, wallCol);
      }
      if (!hall) T.wall(O[0][0], Zs(O[0][1]), O[9][0], Zs(O[9][1]), Hn, 0.3, wallCol);   // el muro de cierre (contra el volumen del mall)
      // ---- pasarelas: en qué tramo (2 = oeste, 6 = este) y a qué distancia del arranque de la hilera de locales se abre cada una ----
      const holeOf = (i) => { if (i === 4 && r.entN && !up) return (O[5][0] - O[4][0]) / 2;   /* v192: ENTRADA NORTE: la hilera de locales del tramo de arriba se abre 8 m en el centro */
        const l = (r.links || []).find((q) => (q.side === 'W' && i === 2) || (q.side === 'E' && i === 6)); if (!l) return undefined; return i === 2 ? l.u - O[2][1] : O[6][1] - l.u; };
      (r.links || []).forEach((l) => { const i = l.side === 'W' ? 2 : 6; rec.links.push({ side: l.side, to: l.to, u: l.u, x: O[i][0], z: Zs(l.u) }); });
      // ---- locales sobre los tramos rectos (afuera y adentro) ----
      let k = ri * 5 + lvl * 4;
      const rowOf = (E0, E1, outer, i0, hole) => {
        const dx = E1[0] - E0[0], du = E1[1] - E0[1], len = Math.hypot(dx, du), h = [dx / len, du / len], nl = [-h[1], h[0]], d = outer ? nl : [-nl[0], -nl[1]];
        const seg = (a0, a1, base) => {
          const L = a1 - a0; if (L < 0.5) return;
          if (L < 5) { T.wall(E0[0] + h[0] * a0, Zs(E0[1] + h[1] * a0), E0[0] + h[0] * a1, Zs(E0[1] + h[1] * a1), Hn, 0.3, wallCol); return; }   // sobra poco: pared (con la matera de la pasarela)
          const n = Math.max(1, Math.round(L / 7)), W = L / n;
          for (let j = 0; j < n; j++) {
            const t = a0 + (j + 0.5) * W, cx = E0[0] + h[0] * t, cu = E0[1] + h[1] * t, cat = GAL_CAT[(k++) % GAL_CAT.length];
            nxLocal(T, { kind: cat[0], name: cat[1], col: cat[2], W, D: 6, H: 4.4, dir: [d[0], s * d[1]], x: cx, z: Zs(cu), i: base + j, npc: !up });
            rec.locales.push({ name: cat[1], kind: cat[0], x: cx, z: Zs(cu), dir: [d[0], s * d[1]], W, D: 6, lado: outer ? 'exterior' : 'interior' });
            rec.puertas.push({ x: cx + d[0] * 0.8, z: Zs(cu + d[1] * 0.8) });
          }
        };
        if (hole === undefined) seg(0, len, i0); else { seg(0, Math.max(0, hole - 4), i0); seg(Math.min(len, hole + 4), len, i0 + 50); }
      };
      [2, 4, 6].forEach((i) => rowOf(O[i], O[i + 1], true, i * 10, holeOf(i)));
      [2, 6].forEach((i) => rowOf(I[i], I[i + 1], false, i * 10 + 5));
      if (r.entN && !up) rec.entrada = nxEntradaNorte(T, r, O);   // v192 · ENTRADA NORTE 1 y 2: túnel por la hilera de locales, vestíbulo con fachada de vidrio al norte (parte 29)
      // ---- la manzana del centro: una tienda ANCLA con el frente sobre el pasillo de arriba ----
      {   // ancla de la manzana central: v187 la tienda ancla ocupa también los pisos 1 a 3 (cada piso es «NIVEL n» de la misma tienda, con su interior y su puerta al anillo)
        const E0 = I[4], E1 = I[5], W = E1[0] - E0[0], D = 24, cx = (E0[0] + E1[0]) / 2, cu = E0[1], H = 4.4, ak = r.anchor.kind || 'cloth', nom = r.anchor.name + (up ? ' · NIVEL ' + (lvl + 1) : '');
        nxLocal(T, { kind: { market: 'shop', gym: 'sport', food: 'shop' }[ak] || 'cloth', name: nom, col: r.anchor.css, W, D, H, dir: [0, -s], x: cx, z: Zs(cu), i: 1, npc: false, doorU: 0 });
        galeriaAncla(T, r, ri, ak, cx, cu, W, D, up);   // interior del ancla según su rubro (parte 22)
        rec.ancla = { name: nom, kind: ak, x: cx, z: Zs(cu), W, D, puerta: { x: cx, z: Zs(cu - 0.8) } };
      }
      // v184: el vano oeste de NOROESTE (a la pasarela del anexo) solo existe en la planta baja: arriba se cierra
      if (up) (r.links || []).forEach((l) => { if (l.to !== 'PLAZA DE LAS AMÉRICAS') return; const x = O[2][0] + 0.15; T.wall(x, Zs(l.u - 4), x, Zs(l.u + 4), Hn, 0.3, wallCol); T.sign('SOLO PLANTA BAJA', 4.6, 0.7, '#14161a', x + 0.25, 3.0, Zs(l.u), Math.PI / 2); });
      // ---- lámparas (paneles emisivos, no cuestan luz) y 3 luces cálidas por anillo ----
      const lamp = new THREE.BoxGeometry(1.6, 0.08, 0.9);
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(len / 5)), ang = Math.atan2(Zs(b[1]) - Zs(a[1]), b[0] - a[0]);
        for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, m = new THREE.Mesh(lamp, T.basic(0xfff1c8)); m.rotation.y = -ang; T.put(m, a[0] + (b[0] - a[0]) * t, Hn - 0.06, Zs(a[1] + (b[1] - a[1]) * t)); }
      }
      const uS = (U2 + zt - 12) / 2;
      if (!up) [[xa - B, uS], [(xa + xb) / 2, zt], [xb + B, uS]].forEach(([x, u]) => { const l = new THREE.PointLight(0xffe6bd, 0.9, 24, 2); l.position.set(T.MX + x, Hn - 1.2, T.MZ + Zs(u)); scene.add(l); });
      // ---- rótulos, bancas, materas y directorios en las diagonales y en los vanos ----
      const diag = [1, 3, 5, 7];
      diag.forEach((i, q) => {
        const a = I[i], b = I[i + 1], mx = (a[0] + b[0]) / 2, mu = (a[1] + b[1]) / 2, dx = b[0] - a[0], du = b[1] - a[1], l = Math.hypot(dx, du), h = [dx / l, du / l], nl = [-h[1], h[0]];   // nl = hacia el eje del pasillo (la izquierda de la marcha)
        const ry = Math.atan2(nl[0], s * nl[1]);
        const txt = up ? r.name + ' · NIVEL ' + (lvl + 1) : hall ? ['ATRIO', 'LOCALES', 'ANCLA', 'ATRIO'][q] + (q === 0 || q === 3 ? ' · BAÑOS Y ESCALERAS' : ' · ' + r.name) : ['PASARELA', 'LOCALES', 'ANCLA', 'PASARELA'][q] + ' · ' + r.name;
        T.sign(txt, 5.2, 0.8, r.css, mx + nl[0] * 0.25, 3.3, Zs(mu + nl[1] * 0.25), ry);
        [-4.5, 4.5].forEach((o, w) => { const px = mx + h[0] * o + nl[0] * 0.8, pu = mu + h[1] * o + nl[1] * 0.8; w === 0 ? nxMueble(T, 'banca', px, Zs(pu), ry) : nxMueble(T, 'matera', px, Zs(pu), 0, { r: 0.8, h: 2.8 }); });
      });
      if (hall && !up) {
        [[xa - 3.2, 25.5, Math.PI / 2], [xb + 3.2, 25.5, -Math.PI / 2]].forEach(([x, u, ry]) => nxMueble(T, 'directorio', x, Zs(u), s > 0 ? ry : Math.PI - ry));
        nxMueble(T, 'cajero', xa + 3.4, Zs(25.2), s > 0 ? -Math.PI / 2 : Math.PI + Math.PI / 2);
        (G.data.cajeros = G.data.cajeros || []).push({ x: xa + 3.4, z: Zs(25.2) });   // v190: el cajero del atrio también se puede usar ([E])
      }
      if (!up) { galeriaExtras(T, r, ri, { P, O, I, Zs, Hn, hall, xa, xb, zt, U2 });   // fuente, quioscos, banderines, medallones y gente (parte 22)
        G.data.anillos.push(rec); }
      return rec;
    }
