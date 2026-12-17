// ═══ CAP 1 · MUNDO · utilidades · 02/02 ═══ contiene: groundAt, solidY (pisos altos y escaleras, v129) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- v129 · PISOS ALTOS Y ESCALERAS ----------
    // floors = lista de superficies donde se puede caminar a distinta altura: {minX,maxX,minZ,maxZ,y} (plano) o
    // {minX,maxX,minZ,maxZ,ramp:{axis:'x'|'z',a,b,ya,yb}} (rampa de escalera: altura ya en la coordenada a, yb en b).
    // groundAt(x,z,y): altura del piso bajo los pies; solo cuenta lo que está a menos de 0,6 m por encima de y (se sube un escalón,
    // pero no se "salta" al piso de arriba desde abajo). El jugador la sigue en motor/player.
    function groundAt(x, z, y) {
      let best = 0;
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
        let h = f.y;
        if (f.ramp) { const r = f.ramp, t = r.axis === 'x' ? x : z, k = Math.max(0, Math.min(1, (t - r.a) / (r.b - r.a))); h = r.ya + (r.yb - r.ya) * k; }
        if (h <= y + 0.6 && h > best) best = h;
      }
      return best;
    }
    // colisionador con altura: y0 = desde dónde empieza (si no, desde el piso), y1 = hasta dónde llega (si no, infinito)
    const solidY = (x0, x1, z0, z1, y0, y1) => { const c = { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }; if (y0 !== undefined) c.y0 = y0; if (y1 !== undefined) c.y1 = y1; colliders.push(c); return c; };
