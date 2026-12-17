// ═══ CAP 1 · MUNDO · avenida · 00/02 ═══ contiene: UP_Y, UP_H, HOME_STAIRS, hingeDoor, furnishUp (puertas que se abren y piso de arriba con escalera de las casas, v129) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- v129 · PUERTAS CON BISAGRA, ESCALERAS Y PISO DE ARRIBA ----------
    // Cada casa/local de la avenida (los 6 de furnishHome) ahora tiene: puerta de entrada y puertas entre cuartos que se abren con [E],
    // una escalera recta pegada a la pared derecha y un segundo piso amueblado (con cajas de botín, ventanas y su propio cielorraso).
    // Fede camina a nivel del piso: world.groundAt (02_utilidades/02_pisos_y_alturas.js) le da la altura y motor/player la sigue.
    const UP_Y = 3.25, UP_H = 2.8;   // altura del piso de arriba y espacio libre sobre él
    // escalera de cada casa: u0..u1 = tramo (profundidad desde la fachada), w0 = borde izquierdo (el derecho es la pared). Sube hacia el fondo.
    const HOME_STAIRS = {
      market: { u0: 1.9, u1: 7.0, w0: 3.9 }, casa: { u0: 0.9, u1: 6.0, w0: 3.9 },
      ferre: { u0: 1.2, u1: 6.4, w0: 1.9 }, abuela: { u0: 0.9, u1: 6.1, w0: 1.9 },
      consultorio: { u0: 0.9, u1: 6.1, w0: 1.9 }, abandonada: { u0: 0.9, u1: 6.1, w0: 1.9 },
    };
    // Puerta con bisagra que se abre con [E] (usa world.doors / toggleDoor, como la de la bodega).
    // (cx,cz) = centro del vano, axis = 'z' si el vano corre a lo largo de z (pared perpendicular a x) o 'x', width = ancho de la hoja,
    // S = [x,z] hacia dónde se abre la hoja. o: {y (piso), h, color, glass, open}
    function hingeDoor(cx, cz, axis, width, S, name, o) {
      o = o || {};
      const y = o.y || 0, HH = o.h || 2.1, th = 0.06;
      const A = axis === 'z' ? [0, 1] : [1, 0];
      const sg = (-A[1] * S[0] + A[0] * S[1]) > 0 ? 1 : -1;   // de qué jamba cuelga la hoja para que abra hacia S
      const Ax = A[0] * sg, Az = A[1] * sg;
      const hx = cx - Ax * width / 2, hz = cz - Az * width / 2;
      const _pb = batchOn; batchOn = false;   // la puerta se mueve: no se fusiona con el resto del edificio
      const outer = new THREE.Group(); outer.position.set(hx, y, hz); outer.rotation.y = Math.atan2(-Az, Ax); scene.add(outer);
      const hinge = new THREE.Group(); outer.add(hinge);
      box(width, HH, th, o.color || 0x8a5a3a, width / 2, HH / 2 + 0.03, 0, { parent: hinge, t: 0.012 });
      if (o.glass) box(width * 0.55, HH * 0.34, th + 0.02, 0xbfe6ff, width / 2, HH * 0.66, 0, { parent: hinge, t: 0.008 });
      box(0.06, 0.06, th + 0.2, 0x9aa0a6, width - 0.16, 1.0, 0, { parent: hinge, t: 0 });   // manija (sale a los dos lados)
      batchOn = _pb;
      const hw2 = width / 2 + 0.02, ht = 0.06;
      const col = axis === 'z' ? { minX: cx - ht, maxX: cx + ht, minZ: cz - hw2, maxZ: cz + hw2 } : { minX: cx - hw2, maxX: cx + hw2, minZ: cz - ht, maxZ: cz + ht };
      col.y1 = y + 3.0; if (y > 0) col.y0 = y - 0.05;
      const d = { g: hinge, x: cx, z: cz, open: !!o.open, ang: o.open ? 1 : 0, col, name: name || 'la puerta', y };
      if (d.open) hinge.rotation.y = -1.75; else colliders.push(col);
      doors.push(d);
      return d;
    }
    // Piso de arriba + escalera de una casa. Mismas coordenadas que furnishHome: u = profundidad (0,3 = cara interior del frente), w = z relativo al centro.
    function furnishUp(o, X, T, D, iz0, iz1, CH, ry, st) {
      const zc = o.zc, dir = o.dir, hw = o.len / 2, UB = T + D, Y2 = UP_Y, H2 = UP_H;
      const WOOD = 0x7a5232, WHITE = 0xeeeeea, CLOTH = [0xb5524a, 0x4f7fb0, 0x5a9a6a, 0xd7a93a, 0x8a5aa6];
      const u0 = st.u0, u1 = st.u1, w0 = st.w0;
      const xlo = (a, b) => Math.min(X(a), X(b)), xhi = (a, b) => Math.max(X(a), X(b));
      // caja por rangos, con la altura relativa al piso de arriba; sol = sólida (solo vale arriba)
      const bx = (a0, a1, b0, b1, y0, y1, c, sol) => {
        const du = a1 - a0, dw = b1 - b0, h = y1 - y0; if (du < 0.01 || dw < 0.01 || h < 0.01) return null;
        const m = box(du, h, dw, c, X((a0 + a1) / 2), Y2 + (y0 + y1) / 2, zc + (b0 + b1) / 2, { t: 0.012 });
        if (sol) solidY(xlo(a0, a1), xhi(a0, a1), zc + b0, zc + b1, Y2 - 0.05, Y2 + H2);
        return m;
      };
      const lootUp = (u, w, items) => window.HOME_LOOT.push({ x: X(u), z: zc + w, y: Y2, items: items, hidden: true });
      // ---- piso (con el hueco de la escalera) y cielorraso de arriba ----
      const slabCol = 0xe0d8c8;
      [[T, u0, -hw, hw], [u1, UB, -hw, hw], [u0, u1, -hw, w0]].forEach(([a0, a1, b0, b1]) => {
        if (a1 - a0 < 0.01 || b1 - b0 < 0.01) return;
        box(a1 - a0, 0.18, b1 - b0, slabCol, X((a0 + a1) / 2), Y2 - 0.11, zc + (b0 + b1) / 2, { t: 0.01 });
        box(a1 - a0, 0.02, b1 - b0, o.floor, X((a0 + a1) / 2), Y2 - 0.01, zc + (b0 + b1) / 2, { t: 0 });
        floors.push({ minX: xlo(a0, a1), maxX: xhi(a0, a1), minZ: zc + b0, maxZ: zc + b1, y: Y2 });
      });
      box(D, 0.18, o.len, 0xe9e2d2, X(T + D / 2), Y2 + H2 + 0.09, zc, { t: 0.01 });
      // ---- escalera: escalones macizos + rampa de caminar + costado, tope y baranda ----
      const N = 17, run = (u1 - u0) / N, rise = Y2 / N, sw = hw - w0;
      for (let i = 0; i < N; i++) { const top = (i + 1) * rise; box(run + 0.004, top, sw, i % 2 ? 0x8a6a45 : WOOD, X(u0 + (i + 0.5) * run), top / 2, zc + (w0 + hw) / 2, { t: 0.006 }); }
      floors.push({ minX: xlo(u0, u1), maxX: xhi(u0, u1), minZ: zc + w0, maxZ: zc + hw, ramp: { axis: 'x', a: X(u0), b: X(u1), ya: 0, yb: Y2 } });
      solidY(xlo(u0 + 0.7, u1), xhi(u0 + 0.7, u1), zc + w0 - 0.04, zc + w0 + 0.04);                // costado abierto (todas las alturas); arranca 0,7 m después del primer escalón para poder llegar desde la puerta
      solidY(X(u1) - 0.05, X(u1) + 0.05, zc + w0, zc + hw, undefined, Y2 * 0.8);                  // tope: desde abajo no se cuela debajo de los escalones
      solidY(X(u0) - 0.05, X(u0) + 0.05, zc + w0, zc + hw, Y2 - 0.1);                             // baranda de arriba, del lado de adelante del hueco
      { const L = Math.hypot(u1 - u0, Y2), pn = box(L, 0.5, 0.08, 0x5a3f26, X((u0 + u1) / 2), Y2 / 2 + 0.4, zc + w0 - 0.02, { t: 0.008 }); pn.rotation.z = dir * Math.atan2(Y2, u1 - u0); }   // zócalo inclinado del costado
      bx(u0, u1, w0 - 0.03, w0 + 0.03, 0, 0.95, 0x6b4a2b, false); bx(u0 - 0.03, u0 + 0.03, w0, hw, 0, 0.95, 0x6b4a2b, false);   // baranda del hueco
      // ---- ventanas del frente (adentro un vidrio claro, afuera marco oscuro) ----
      const winMat = new THREE.MeshBasicMaterial({ color: 0x9fc0d8 });
      (hw > 4 ? [-3.6, -1.2, 1.3, 3.7] : [-1.9, -0.3]).forEach((w) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), winMat); q.position.set(X(T + 0.012), Y2 + 1.45, zc + w); q.rotation.y = ry + Math.PI; scene.add(q);
        box(0.1, 1.3, 1.1, 0x2a2f38, X(-0.05), Y2 + 1.45, zc + w, { t: 0.01 }); box(0.06, 1.05, 0.9, 0x15191f, X(-0.09), Y2 + 1.45, zc + w, { t: 0 });
      });
      if (!o.dark) Lighting.halo(X(T + D / 2), Y2 + H2 - 0.3, zc, { color: 0xffe0b0, size: 4.5, power: 0.3, flick: 'fluo', tag: 'tienda' });
      // ---- muebles y tabiques ----
      const wallU2 = (u, a, b, gaps, c) => {
        let p = a; const col = c || 0xe9e4d8;
        gaps.forEach(([g0, g1]) => { bx(u - 0.07, u + 0.07, p, g0, 0, H2, col, true); bx(u - 0.07, u + 0.07, g0, g1, 2.15, H2, col, false); hingeDoor(X(u), zc + (g0 + g1) / 2, 'z', g1 - g0 - 0.04, [dir, 0], 'la puerta', { y: Y2, h: 2.05, color: o.home === 'abandonada' ? 0x4a3a2a : 0x8a5a3a }); p = g1; });
        bx(u - 0.07, u + 0.07, p, b, 0, H2, col, true);
      };
      const sofa = (u, w, fc, col) => {
        bx(u - 0.42, u + 0.42, w - 0.95, w + 0.95, 0.08, 0.46, col, true);
        if (fc > 0) bx(u - 0.42, u - 0.2, w - 0.95, w + 0.95, 0.46, 0.98, col, false); else bx(u + 0.2, u + 0.42, w - 0.95, w + 0.95, 0.46, 0.98, col, false);
        bx(u - 0.42, u + 0.42, w - 1.05, w - 0.9, 0.46, 0.7, col, false); bx(u - 0.42, u + 0.42, w + 0.9, w + 1.05, 0.46, 0.7, col, false);
      };
      const table = (u, w, lu, lw, c) => { bx(u - lu / 2, u + lu / 2, w - lw / 2, w + lw / 2, 0.68, 0.76, c || WOOD, true); bx(u - lu / 2 + 0.1, u + lu / 2 - 0.1, w - lw / 2 + 0.1, w + lw / 2 - 0.1, 0, 0.68, 0x4a3320, false); };
      const chair = (u, w, col) => bx(u - 0.2, u + 0.2, w - 0.2, w + 0.2, 0, 0.46, col || WOOD, true);
      const bed = (a0, b0, wd, sheet) => { bx(a0, a0 + 2.0, b0, b0 + wd, 0.12, 0.48, WOOD, true); bx(a0 + 0.05, a0 + 1.95, b0 + 0.05, b0 + wd - 0.05, 0.48, 0.64, sheet, false); bx(a0 + 1.55, a0 + 1.92, b0 + 0.12, b0 + wd - 0.12, 0.64, 0.78, WHITE, false); };
      const ward = (a0, a1, b0, b1) => bx(a0, a1, b0, b1, 0, 2.15, 0x6b4a2b, true);
      const plant = (u, w) => { const p = Toon.make(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), 0x8a5a3a, 0.02); p.position.set(X(u), Y2 + 0.16, zc + w); scene.add(p); const l = Toon.make(new THREE.SphereGeometry(0.34, 8, 6), 0x3f8a4a, 0.03); l.position.set(X(u), Y2 + 0.68, zc + w); l.scale.y = 1.25; scene.add(l); solidY(X(u) - 0.3, X(u) + 0.3, zc + w - 0.3, zc + w + 0.3, Y2 - 0.05, Y2 + 1.2); };
      const rug = (a0, a1, b0, b1, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, b1 - b0), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(X((a0 + a1) / 2), Y2 + 0.02, zc + (b0 + b1) / 2); scene.add(m); };
      const tv = (u, w, fc, s) => {
        s = s || 1; bx(u - 0.22, u + 0.22, w - 0.55 * s, w + 0.55 * s, 0, 0.5, WOOD, true); bx(u - 0.07, u + 0.07, w - 0.5 * s, w + 0.5 * s, 0.5, 0.5 + 0.55 * s, 0x15171b, false);
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.92 * s, 0.5 * s), new THREE.MeshBasicMaterial({ color: 0x5f86ad })); sc.position.set(X(u + fc * 0.075), Y2 + 0.5 + 0.28 * s, zc + w); sc.rotation.y = fc < 0 ? ry : ry + Math.PI; scene.add(sc);
      };
      const boxes = (u, w, n) => { for (let i = 0; i < n; i++) bx(u + (i % 2) * 0.05, u + 0.45 + (i % 2) * 0.05, w - 0.25, w + 0.25, i * 0.38, i * 0.38 + 0.38, i % 2 ? 0xc9985a : 0xb4854a, i === 0); };
      const shelf = (a0, a1, w) => {   // estante contra una pared lateral, con cajitas de colores
        bx(a0, a1, w - 0.25, w + 0.25, 0, 1.95, 0x6b4a2b, true);
        const cc = [0xd24a43, 0x2f6fd6, 0xf2c230, 0x3f9b6a, 0xe8e0d0], f = w < 0 ? 1 : -1, n = Math.max(2, Math.floor((a1 - a0 - 0.2) / 0.4));
        [0.3, 0.85, 1.4].forEach((y, j) => { for (let i = 0; i < n; i++) { const a = a0 + 0.12 + i * ((a1 - a0 - 0.4) / Math.max(1, n - 1)); bx(a, a + 0.3, w + f * 0.38, w + f * 0.12, y, y + 0.34, cc[(i + j) % cc.length], false); } });
      };
      switch (o.home) {
        case 'market': {   // departamento arriba del minimarket: living al frente, dormitorio al fondo (donde llega la escalera)
          wallU2(5.2, -hw, w0, [[-1.2, -0.1]]);
          rug(0.8, 4.6, -4.0, 1.0, 0x7b3f3f); sofa(1.2, -2.4, 1, CLOTH[1]); table(2.9, -2.4, 0.9, 0.6, 0x6b4a2b); tv(4.7, -2.4, -1, 1.0);
          table(3.4, 1.0, 1.4, 0.8, WOOD); chair(2.6, 1.0, CLOTH[2]); chair(4.2, 1.0, CLOTH[2]); chair(3.4, 0.1, CLOTH[2]); chair(3.4, 1.9, CLOTH[2]);
          plant(0.7, -4.7); plant(0.7, 3.1);
          bed(7.0, -4.3, 1.5, CLOTH[0]); bx(8.4, 8.9, -2.65, -2.25, 0, 0.5, WOOD, true); ward(8.6, 9.25, -1.7, -0.4); table(6.1, 1.9, 1.2, 0.7, 0xb59a6a); chair(6.1, 2.7, CLOTH[0]);
          lootUp(9.0, 1.4, ['municion', 'agua']); lootUp(9.0, 4.6, ['botiquin', 'pan']);
          break;
        }
        case 'casa': {   // dos dormitorios: el de los chicos al frente y el principal al fondo
          wallU2(5.0, -hw, w0, [[-1.0, 0.1]]);
          bed(0.7, -4.7, 1.3, CLOTH[1]); bed(0.7, -2.9, 1.3, CLOTH[2]); rug(0.6, 4.4, -1.2, 1.8, 0x4f7fb0); ward(3.3, 4.5, -5.15, -4.5);
          table(2.6, 0.5, 0.8, 0.8, WOOD); chair(2.6, 1.3, CLOTH[3]); plant(0.7, 3.0);
          bed(7.1, -4.4, 1.6, CLOTH[4]); bx(8.5, 9.0, -2.7, -2.25, 0, 0.5, WOOD, true); ward(8.6, 9.25, -1.9, -0.6); table(6.3, 1.4, 1.2, 0.7, 0xb59a6a); chair(6.3, 2.2, CLOTH[0]);
          lootUp(9.0, 0.9, ['agua', 'galletas', 'municion']); lootUp(9.0, 4.6, ['botiquin']);
          break;
        }
        case 'ferre': {   // depósito y oficina arriba de la ferretería
          shelf(1.2, 5.6, -hw + 0.25); table(2.4, -0.8, 1.5, 0.8, WOOD); chair(1.6, -0.8, CLOTH[0]); bx(0.45, 1.05, 0.0, 0.7, 0, 1.0, 0x8d9096, true);
          boxes(7.4, -2.6, 5); boxes(8.3, -0.9, 4); boxes(6.9, 0.3, 3); bx(7.9, 8.6, -3.05, -2.0, 0, 0.14, 0x8a6a45, false);
          lootUp(9.0, -1.9, ['municion', 'municion']); lootUp(9.0, 2.7, ['botiquin']);
          break;
        }
        case 'abuela': {   // sala de costura al frente y dormitorio al fondo
          wallU2(5.0, -hw, w0, [[-0.9, 0.1]]);
          rug(0.8, 4.4, -2.8, 0.8, 0x6a4d7c); sofa(1.5, -1.6, 1, CLOTH[3]); table(3.2, -1.6, 0.7, 0.5, 0x6b4a2b); plant(0.7, -2.9); table(3.8, 0.9, 0.9, 0.6, WOOD); chair(3.8, 0.3, CLOTH[0]);
          bed(6.7, -2.9, 1.4, CLOTH[0]); bx(8.5, 9.0, -1.45, -1.0, 0, 0.5, WOOD, true); ward(8.65, 9.25, -0.6, 0.3);
          lootUp(9.0, 2.7, ['galletas', 'botiquin']); lootUp(9.0, 1.0, ['municion', 'agua']);
          break;
        }
        case 'consultorio': {   // administración al frente y sala de descanso al fondo
          wallU2(5.0, -hw, w0, [[-0.9, 0.1]]);
          table(2.0, -1.7, 1.6, 0.8, 0xcfd6d2); chair(1.2, -1.7, CLOTH[1]); bx(1.0, 3.8, -3.15, -2.6, 0, 1.6, 0xcfd6d2, true); plant(0.7, 0.4);
          bed(6.5, -2.9, 1.1, 0xcfd6d2); bed(6.5, -1.5, 1.1, 0xcfd6d2); bx(8.5, 9.25, -0.35, 0.3, 0, 1.2, 0xcfd6d2, true);
          lootUp(9.0, 2.7, ['botiquin', 'botiquin']); lootUp(9.0, 1.1, ['agua', 'pan']);
          break;
        }
        case 'abandonada': {   // piso de arriba abandonado y oscuro
          wallU2(5.0, -hw, w0, [[-2.0, -1.0]]);
          bx(1.0, 3.0, -2.8, -1.6, 0, 0.25, 0x7a6a58, true); boxes(3.5, -0.5, 4); boxes(4.4, 0.7, 3);
          ward(8.55, 9.25, -3.0, -2.0); boxes(7.0, 0.8, 3); bx(6.5, 7.5, -3.1, -2.4, 0, 0.6, 0x5a4a38, true);
          Lighting.halo(X(7.8), Y2 + 0.9, zc + 0.2, { color: 0xffa040, size: 3.0, power: 0.4, flick: 'fire', tag: 'vela' });
          lootUp(9.0, 0.5, ['municion', 'botiquin']); lootUp(9.0, 2.7, ['atun', 'agua', 'municion']);
          break;
        }
        default: break;
      }
    }
