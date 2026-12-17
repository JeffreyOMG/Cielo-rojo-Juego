// ═══ CAP 1 · MUNDO · ciudad_carros_y_edificios · 03/03 ═══ contiene: building, h, m, sty, wallHex, g, faceMat, sideMat ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function building(o) {
      if (o.sky) {   // skyline lejano: una caja simple con ventanas repetidas y material compartido (sin contorno ni adornos)
        const h = Math.max(4, Math.round(o.h * 1.35 / 3.1)) * 3.1, geo = new THREE.BoxGeometry(o.w, h, o.d), uv = geo.attributes.uv, rx = Math.max(1, Math.round(o.w / 3.4)), ry = Math.max(1, Math.round(h / 3.4));
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry);
        const m = new THREE.Mesh(geo, SKY_MATS[Math.abs(Math.floor(o.style)) % 3]); m.position.set(o.x, h / 2, o.z - o.d / 2 * Math.cos(o.ry || 0));
        if (o.ry) { m.rotation.y = o.ry; m.position.set(o.x - Math.sin(o.ry) * o.d / 2, h / 2, o.z - Math.cos(o.ry) * o.d / 2); }
        if (!o.noMap) MAPINFO.buildings.push({ x: o.x, z: o.z, ry: o.ry || 0, w: o.w, d: o.d, far: true, ext: true });
        return addB(m, o.x, o.z);
      }
      if (!o.noMap) MAPINFO.buildings.push({ x: o.x, z: o.z, ry: o.ry || 0, w: o.w, d: o.d, far: !!o.far, ext: !!o.ext });   // ext: decorado, el jugador no llega (igual se dibuja en el mapa)
      const sty = ((Math.floor(o.style) % FAC.length) + FAC.length) % FAC.length, s = FAC[sty], bays = Math.max(2, Math.round(o.w / 3)), floors = Math.max(4, Math.round(o.h * 1.35 / 3.1)), h = floors * 3.1;
      const wallHex = new THREE.Color(s.wall).getHex(), trimHex = new THREE.Color(s.trim).getHex();
      const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0;
      const faceMat = Toon.mat(o.far ? 0xb8c4d4 : 0xffffff, facTex(sty, bays, floors));
      const sideMat = Toon.mat(o.far ? 0x9aa6b6 : new THREE.Color(s.wall).multiplyScalar(.82).getHex()), roofMat = Toon.mat(0x6d7075);
      const geo = new THREE.BoxGeometry(o.w, h, o.d);
      const main = new THREE.Mesh(geo, [sideMat, sideMat, roofMat, roofMat, faceMat, sideMat]); main.position.set(0, h / 2, -o.d / 2); g.add(main);
      if (!o.far) {
        const out = new THREE.Mesh(geo, Toon.mat(0x111111)); out.material = Toon.ink;
        out.scale.set((o.w + .16) / o.w, (h + .16) / h, (o.d + .16) / o.d); out.position.copy(main.position); g.add(out);
        [-1, 1].forEach((sx) => { const p = Toon.box(.5, h, .3, trimHex, .02); p.position.set(sx * (o.w / 2 - .12), h / 2, .08); g.add(p); });          // pilastras
        const cor = Toon.box(o.w + .6, .4, 1.0, trimHex, .03); cor.position.set(0, h + .1, .25); g.add(cor);                                            // cornisa
        const par = Toon.box(o.w + .1, .45, .3, wallHex, .02); par.position.set(0, h + .52, -.1); g.add(par);                                           // parapeto
        if (s.kind === 'balcony') for (let f = 2; f < floors; f++) { const sl = Toon.box(o.w * .72, .14, .8, 0x777b80, .02); sl.position.set(0, f * 3.1 + .08, .4); g.add(sl); }
        if (h > 16) { const top = Toon.box(o.w * .7, h * .16, o.d * .7, wallHex, .04); top.position.set(0, h + h * .08 + .3, -o.d / 2); g.add(top); }   // remate escalonado
        const tank = Toon.make(new THREE.CylinderGeometry(.7, .7, 1.2, 10), 0x8a8f95, .03); tank.position.set((rnd() - .5) * o.w * .5, h + 1.15, -o.d * .5); g.add(tank);
        const ac = Toon.box(1.1, .6, .8, 0xc9ced4, .02); ac.position.set((rnd() - .5) * o.w * .6, h + .75, -o.d * .3); g.add(ac);
        if (o.shop) {
          const ai = Math.floor(rnd() * AWN.length), base = Toon.box(o.w - .5, 3.3, .3, [0x3b4047, 0x4a3a30, 0x2f4a55][ai % 3], .03); base.position.set(0, 1.65, .2); g.add(base);
          const gl = Toon.box(o.w * .55, 2.1, .06, 0x9cc6d8, .02); gl.position.set(-o.w * .12, 1.5, .4); g.add(gl);                                    // vitrina
          const dr = Toon.box(.95, 2.2, .07, 0x433b34, .02); dr.position.set(o.w * .32, 1.1, .4); g.add(dr);                                          // puerta
          const aw = Toon.box(o.w - .3, .22, 1.2, AWN[ai], .035); aw.position.set(0, 3.5, .8); aw.rotation.x = .2; g.add(aw);                         // toldo
          if (o.name && !o.ry) label(o.name, Math.min(o.w - 1.6, 4.4), .6, SHOP_BG[ai % SHOP_BG.length], '#fff', 44, o.x, 4.15, o.z + .35, 0);
        }
      }
      addB(g, o.x, o.z); return g;   // se fusiona al final (flushBatches)
    }
    const pickStyle = (i, prev) => { let st = (i * 3 + Math.floor(rnd() * 3)) % FAC.length; if (st === prev) st = (st + 1) % FAC.length; return st; };
    const FGAP = [[-39, -34.5], [-19, -14.5], [16, 20.5], [35, 39.5]]; MAPINFO.fgap = FGAP;   // callejones chicos entre los edificios de la calle de inicio
    const frontAlley = (g) => {
      const cx = (g[0] + g[1]) / 2, fz = new THREE.Mesh(new THREE.PlaneGeometry(g[1] - g[0], 9), Toon.mat(0x4d5157)); fz.rotation.x = -Math.PI / 2; fz.position.set(cx, -0.01, -28.0 - NS); scene.add(fz);
      const dm = (x, z, c) => { box(1.0, 1.1, 2.0, c, x, 0.65, z, { t: 0.02, solid: true }); box(1.08, 0.1, 2.08, 0x22262b, x, 1.25, z, { t: 0.015 }); };
      dm(g[0] + 0.7, -26.5 - NS, 0x2e6b46); dm(g[1] - 0.7, -29.5 - NS, 0x2f4f8f); box(0.9, 0.9, 0.9, 0xc9985a, g[0] + 0.6, 0.45, -30.7 - NS, { t: 0.015, solid: true });
      [[0.3, -25.2], [0.6, -28.0], [-0.5, -31.0]].forEach(([dx, z]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(cx + dx, 0.3, z - NS); bag.scale.y = 0.85; scene.add(bag); });
      const br = Toon.make(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), 0x2f6fd6, 0.025); br.position.set(g[1] - 0.6, 0.48, -31.2 - NS); scene.add(br); solid(g[1] - 0.95, g[1] - 0.25, -31.55 - NS, -30.85 - NS);
    };
    // fila norte (frente de la calle principal): continua, sin huecos, alturas y estilos variados
    { let x = -46.6, i = 0, prev = -1; while (x < 46.4) { const ga = FGAP.find((q) => x >= q[0] - 0.01 && x < q[1]); if (ga) { frontAlley(ga); x = ga[1]; continue; } let w = Math.min(6 + rnd() * 4, 46.6 - x + 0.0001 > 5 ? 46.6 - x : 6 + rnd() * 4); const ng = FGAP.find((q) => q[0] > x); if (ng && x + w > ng[0]) w = ng[0] - x; if (w < 2.5) { x = ng[0]; continue; } const st = pickStyle(i++, prev); prev = st;
        building({ x: x + w / 2, z: -24 - NS + (rnd() - .5) * .7, w, h: 11 + rnd() * 14, d: 8, style: st, shop: true, name: SHOP_NAMES[(i * 3) % SHOP_NAMES.length] }); x += w; } }
    { const xs = [-48, ...FGAP.flat(), 48]; for (let k = 0; k < xs.length; k += 2) solid(xs[k], xs[k + 1], -40 - NS, -23.6 - NS); } FGAP.forEach((g) => solid(g[0], g[1], -40 - NS, -32.4 - NS));
    solid(11.9, 48, -9.9, 2.2); solid(-48, -11.9, -9.9, 2.2);   // vecinos del súper (ahora se puede caminar por toda la calle)
    // cierres del fondo de la calle (este y oeste): la calle termina en edificios
    [[46.8, -Math.PI / 2], [-46.8, Math.PI / 2]].forEach((e, k) => { let z = -40.5 - NS, i = 0, prev = -1; while (z < -8) { const w = 6.5, st = pickStyle(i++ + k * 2, prev); prev = st; building({ x: e[0], z: z + w / 2, ry: e[1], w, h: 14 + rnd() * 14, d: 8, style: st, shop: true, noMap: true }).visible = false; z += w; } });
    // vecinos del súper (lado sur de la calle), mirando a la calle
    [[1, 11.9], [-1, 11.9]].forEach((e, k) => { let a = e[1], i = 0, prev = -1; while (a < 46.8) { const w = Math.min(7.6, 46.8 - a), st = pickStyle(i++ + k * 3, prev); prev = st; building({ x: e[0] * (a + w / 2), z: -9.9, ry: Math.PI, w, h: 10 + rnd() * 14, d: 12, style: st, shop: true }); a += w; } });
    // segunda fila lejana (horizonte): edificios altos con tinte de distancia
    for (let x = -62, i = 0; x < 62; i++) { const w = 10 + rnd() * 5; building({ x: x + w / 2, z: -32.5 - NS, w, h: 26 + rnd() * 26, d: 14, style: i * 5 + 1, far: true }); x += w; }
    [[-1, Math.PI / 2], [1, -Math.PI / 2]].forEach((e) => { for (let z = -62; z < -8; ) { const w = 11 + rnd() * 4; building({ x: e[0] * 55.5, z: z + w / 2, ry: e[1], w, h: 26 + rnd() * 24, d: 14, style: Math.floor(z) + 3, far: true, noMap: true }).visible = false; z += w; } });
    // farolas
    batchOn = true;   // v33: props de la calle de inicio (farolas, mobiliario, árboles, carteles) estáticos
    const BULB_GEO = new THREE.SphereGeometry(.17, 8, 6), BULB_MAT = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });   // compartidos: se fusionan
    const lamp = (x, z, side) => { const pole = Toon.make(new THREE.CylinderGeometry(.07, .1, 5, 8), 0x30353b, .02); pole.position.set(x, 2.5, z); scene.add(pole);
      const arm = Toon.box(.9, .08, .08, 0x30353b, .01); arm.position.set(x + side * .45, 4.95, z); scene.add(arm);
      const bulb = new THREE.Mesh(BULB_GEO, BULB_MAT); bulb.position.set(x + side * .85, 4.85, z); scene.add(bulb); Lighting.halo(x + side * .85, 4.85, z, { color: 0xffd08a, size: 3.4, power: 0.55, flick: 'lamp', tag: 'farol' }); };
    [-42, -28, -14, 14, 28, 42].forEach((x) => lamp(x, -15.1, 1)); [-36, -22, -8, 8, 22, 36].forEach((x) => lamp(x, -22.3 - NS, -1));
