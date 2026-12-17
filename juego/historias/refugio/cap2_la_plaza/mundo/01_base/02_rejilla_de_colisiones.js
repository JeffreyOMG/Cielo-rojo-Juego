// ═══ CAP 2 · MUNDO · base · 02 ═══ contiene: colRev/colTouch, ColGrid (v189 · rejilla para que la colisión del jugador solo mire las cajas cercanas)
    // ============================================================
    //  v189 · REJILLA DE COLISIONES. El mall tiene ~11.100 cajas de colisión y el jugador las recorría TODAS, 3 veces por cuadro (≈ 1,6 ms por cuadro).
    //  Ahora el mundo ofrece `colNear(x, z, r)`: los ÍNDICES (ordenados, sin repetir) de las cajas cercanas a ese punto. Se revisan en el mismo orden en que
    //  estaban en `colliders`, así que el resultado es idéntico al de recorrer todas (prueba: docs/herramientas/prueba_rejilla_colisiones.js).
    //  La rejilla se rearma sola cuando cambia el largo de `colliders` o alguien llama `world.colTouch()` (puertas que se abren, muros que se mueven).
    //  Las cajas marcadas `dyn = true` (se mueven cada cuadro: puertas de los ascensores) y las enormes se revisan siempre.
    // ============================================================
    let colRev = 0;
    const colTouch = () => { colRev++; };
    const ColGrid = (() => {
      const CS = 8, MARGIN = 1.6, OFF = 4096, W = 8192;
      let cells = new Map(), n = -1, rev = -1, always = [];
      const buf = [];
      function build() {
        cells = new Map(); always = [];
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          if (c.dyn || !(Math.abs(c.minX) < 3e4 && Math.abs(c.maxX) < 3e4 && Math.abs(c.minZ) < 3e4 && Math.abs(c.maxZ) < 3e4)) { always.push(i); continue; }
          const x0 = Math.floor(c.minX / CS), x1 = Math.floor(c.maxX / CS), z0 = Math.floor(c.minZ / CS), z1 = Math.floor(c.maxZ / CS);
          if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) { always.push(i); continue; }
          for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const k = (ix + OFF) * W + (iz + OFF); let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(i); }
        }
        n = colliders.length; rev = colRev;
      }
      // índices de las cajas que pueden tocar a un círculo de radio r en (x, z) (con margen para los empujones en cadena). El arreglo se reutiliza.
      function near(x, z, r) {
        if (n !== colliders.length || rev !== colRev) build();
        const m = r + MARGIN, ix0 = Math.floor((x - m) / CS), ix1 = Math.floor((x + m) / CS), iz0 = Math.floor((z - m) / CS), iz1 = Math.floor((z + m) / CS);
        let len = 0;
        for (let k = 0; k < always.length; k++) buf[len++] = always[k];
        for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) { const a = cells.get((ix + OFF) * W + (iz + OFF)); if (a) for (let k = 0; k < a.length; k++) buf[len++] = a[k]; }
        buf.length = len; buf.sort((p, q) => p - q);
        let w = 0; for (let k = 0; k < len; k++) if (k === 0 || buf[k] !== buf[k - 1]) buf[w++] = buf[k];
        buf.length = w; return buf;
      }
      return { near, build };
    })();
