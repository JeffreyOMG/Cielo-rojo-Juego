// ═══ CAP 1 · MUNDO · callejon_y_tiendas · 01/01 ═══ contiene: AX0, GAPS, rh, ESHOPS, doorNear, enterShop, T, iz0 ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- CALLEJÓN RECTO (sale de la puerta trasera hacia +Z) y AVENIDA ----------
      {
      batchOn = true;   // v71: callejón, avenida y tiendas con entrada son estáticos -> se fusionan (excepto fuegos y el vidrio de la farmacia)
      const AX0 = 2.4, AX1 = 7.6, AZ1 = 40, AXC = 5.0, AL = AZ1 - RZ1, WH = 13, BRICK = 0x9b5b45;
      const XS = 150, ZEND = 245, SL = XS - 13, SCX = 13 + SL / 2;   // v110: las calles laterales llegan hasta x ±104 (antes 68) y la avenida hasta z 170 (antes 122)
      const GAPS = [[60, 65], [72, 85], [92, 97], [102, 115], [117, 121], [132, 145], [152, 157], [164, 177], [184, 189], [194, 207], [214, 219], [226, 239]]; MAPINFO.gaps = GAPS;   // calles transversales (13 m) y un callejón chico (5 m)
      const LOTS = [[53, 60], [65, 72], [85, 92], [97, 102], [115, 117], [121, 132], [145, 152], [157, 164], [177, 184], [189, 194], [207, 214], [219, 226], [239, ZEND]];   // manzanas entre calles (z)
      const rh = () => { const r = rnd(); return r < 0.3 ? 7 + rnd() * 4 : r < 0.75 ? 12 + rnd() * 8 : 24 + rnd() * 14; };   // bajos, medios y torres   // bocacalles cerradas con barricadas
      // =====================================================================
      //  TIENDAS CON ENTRADA (callejón y avenida): puerta abierta, interior con mostrador y estantes
      // =====================================================================
      const ESHOPS = [
        { side: 1, a: 53, b: 60, doorZ: 56.5, name: 'KIOSCO', bg: '#b54b3d', wall: 0xe6c07a, floor: 0x8a6a45, accent: 0xb54b3d, H: 10 },
        { side: 1, a: 85, b: 92, doorZ: 88.5, name: 'PANADERÍA', bg: '#c28a1e', wall: 0xe8d2b0, floor: 0x8a6a45, accent: 0xc28a1e, H: 9 },
        // v121 · casas y tiendas explorables (se amueblan en 02_casas_y_tiendas_explorables.js). Puerta y profundidad propias.
        { side: 1,  a: 121, b: 132, doorZ: 128.9, name: 'MINIMARKET',        bg: '#2f6fd6', wall: 0xd9cdb8, floor: 0xb9b2a3, accent: 0x2f6fd6, H: 9,  home: 'market', up: true,      depth: 9, doorW: 2.4 },
        { side: -1, a: 121, b: 132, doorZ: 128.9, name: 'CASA FAMILIAR',     bg: '#8a5a3a', wall: 0xe0cfae, floor: 0x9a7650, accent: 0x8a5a3a, H: 8,  home: 'casa', up: true,        depth: 9, doorW: 2.0 },
        { side: 1,  a: 145, b: 152, doorZ: 149.9, name: 'FERRETERÍA',        bg: '#2f5f9a', wall: 0xd8d0c0, floor: 0x8d8a82, accent: 0x2f5f9a, H: 8,  home: 'ferre', up: true,       depth: 9, doorW: 1.4 },
        { side: -1, a: 145, b: 152, doorZ: 149.9, name: 'CASA DE NENA',      bg: '#9a6bb0', wall: 0xe6d6c4, floor: 0xa98562, accent: 0x9a6bb0, H: 8,  home: 'abuela', up: true,      depth: 9, doorW: 1.4 },
        { side: 1,  a: 177, b: 184, doorZ: 181.9, name: 'CONSULTORIO',       bg: '#2d7d9a', wall: 0xe5ebe9, floor: 0xcfd6d2, accent: 0x2d7d9a, H: 9,  home: 'consultorio', up: true, depth: 9, doorW: 1.4 },
        { side: -1, a: 177, b: 184, doorZ: 181.9, name: 'SE VENDE',          bg: '#6b6b6b', wall: 0xb8ab97, floor: 0x6e6252, accent: 0x55504a, H: 8,  home: 'abandonada', up: true,  depth: 9, doorW: 1.4, dark: true },
        { side: -1, a: 157, b: 164, doorZ: 160.5, name: 'FARMACIA', bg: '#2d7d52', wall: 0xe5d2c2, floor: 0xcfd6d2, accent: 0x2d7d52, H: 12, pharmacy: true, CH: 3.6, dz0: 158.3, dz1: 163.4, entL: 159.2, entR: 161.8 },   // v113: la farmacia está 92 m más lejos (antes z 65-72)
      ];
      const doorNear = (side, z, r) => ESHOPS.some((q) => q.side === side && Math.abs(z - q.doorZ) < r);
      const enterShop = (o) => {
        const T = 0.3, dir = o.dir, face = o.face, D = o.depth, U1 = Math.abs(o.xb - face), H = o.H, CH = o.CH || 3.1, PH = !!o.pharmacy, UP = !!o.up;   // v129: UP = la casa tiene piso de arriba (se arma en furnishUp)
        const iz0 = o.zc - o.len / 2, iz1 = o.zc + o.len / 2, dz0 = o.dz0 !== undefined ? o.dz0 : o.doorZ - o.doorW / 2, dz1 = o.dz1 !== undefined ? o.dz1 : o.doorZ + o.doorW / 2;
        const X = (u) => face + dir * u;
        const pc = (u0, u1, y0, y1, z0, z1) => {
          const w = u1 - u0, h = y1 - y0, d = z1 - z0; if (w < 0.01 || h < 0.01 || d < 0.01) return;
          const m = Toon.make(new THREE.BoxGeometry(w, h, d), 0xffffff, 0.03);
          m.material = o.mat(Math.max(1, Math.round(Math.max(w, d) / 2)), Math.max(1, Math.round(h / 2.6)));
          m.position.set(X((u0 + u1) / 2), (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m);
        };
        const cu = (u0, u1, z0, z1) => { if (z1 - z0 > 0.01 && u1 - u0 > 0.01) solid(Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), z0, z1); };
        const both = (u0, u1, y0, y1, z0, z1) => { pc(u0, u1, y0, y1, z0, z1); cu(u0, u1, z0, z1); };
        both(0, U1, 0, H, o.z0, iz0 - T);                       // masa del edificio a un lado
        both(0, U1, 0, H, iz1 + T, o.z1);                       // y al otro
        both(0, T, 0, H, iz0 - T, dz0); both(0, T, 0, H, dz1, iz1 + T);   // frente con hueco de puerta
        pc(0, T, PH ? CH : 2.6, H, dz0, dz1);                             // dintel sobre la puerta
        both(T, T + D, 0, H, iz0 - T, iz0); both(T, T + D, 0, H, iz1, iz1 + T);   // paredes laterales
        both(T + D, U1, 0, H, iz0 - T, iz1 + T);                // fondo
        pc(T, T + D, UP ? 6.25 : CH + 0.05, H, iz0, iz1);                        // masa sobre el techo (con piso de arriba, sobre el cielorraso de arriba)
        if (!UP) box(D, 0.1, o.len, PH ? 0x6e747a : 0xe9e2d2, X(T + D / 2), CH, o.zc, { t: 0.01 });   // techo (con piso de arriba lo hace furnishUp, con el hueco de la escalera)
        if (!PH) box(D, 0.08, o.len, o.floor, X(T + D / 2), 0.04, o.zc, { t: 0.005 });  // piso
        // interior: estantes en las paredes laterales, mostrador al fondo
        const cols = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a];
        if (!PH && !o.home) [-1, 1].forEach((sg) => {
          const zs = sg < 0 ? iz0 + 0.28 : iz1 - 0.28, sl = D - 3.2;
          box(sl, 1.9, 0.5, 0x6b4a2b, X(T + 1.3 + sl / 2), 0.95, zs, { t: 0.02, solid: true });
          { const nb = Math.max(2, Math.floor((sl - 0.5) / 0.36) + 1), st = (sl - 0.5) / (nb - 1); for (let i = 0; i < nb; i++) box(0.32, 0.32, 0.3, cols[(i + (sg > 0 ? 1 : 0)) % 4], X(T + 1.5 + i * st), 1.2 + (i % 2) * 0.55, zs - sg * 0.32, { t: 0.01 }); }   // v95: separación >= ancho de la caja (antes 0.125 con cajas de 0.32 -> se pisaban)
        });
        if (!o.home) { box(0.8, 1.0, Math.max(1, o.len - 2.4), o.accent, X(T + D - 0.9), 0.5, o.zc, { t: 0.02, solid: true });
        box(0.4, 0.32, 0.45, 0x222a33, X(T + D - 0.9), 1.15, o.zc, { t: 0.015 }); }
        const lt = new THREE.PointLight(0xffe0b0, o.dark ? 0.35 : (o.home ? 1.5 : 1.1), o.home ? 11 : 9, 2); lt.position.set(X(T + D / 2), CH - 0.5, o.zc); if (!o.home || HOME_REAL_LIGHTS) scene.add(lt); Lighting.halo(X(T + D / 2), CH - 0.3, o.zc, { color: 0xffe0b0, size: o.home ? 5 : 3.6, power: o.dark ? 0.12 : 0.4, flick: 'fluo', tag: 'tienda' });
        // fachada: cartel, ABIERTO y (en la avenida) vidrieras, ventanas y toldo
        const ry = dir > 0 ? -Math.PI / 2 : Math.PI / 2;

