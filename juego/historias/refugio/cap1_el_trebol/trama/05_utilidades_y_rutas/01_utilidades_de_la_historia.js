// ═══ CAP 1 · TRAMA · utilidades_y_rutas · 01/01 ═══ contiene: $, npcByName, clamp, vanish, knock, creak, slam, scream ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Utilidades de la historia
    // ============================================================
    const $ = (id) => document.getElementById(id);
    const npcByName = (nm) => npcs.find(n => n.name === nm);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const vanish = (n) => { if (n.g.parent && n.g.position.x < 500 && (n.name === 'Sombra' || n.name === 'Beto?' || n._eng) && typeof Characters !== 'undefined' && Characters.puff) { try { Characters.puff(n.g.parent, n.g.position, n.name === 'Sombra' ? 1.1 : 1.4); } catch (e) {} }   // v102: se deshacen en una nube de humo
      n.frozen = true; n.script = null; n.g.position.set(999, 0, 999); if (n.g.parent) n.g.parent.remove(n.g); };
    window.STORY_PROMPT = '';

    // ---- sonidos extra ----
    const knock = () => [0, 170, 340].forEach(d => setTimeout(() => tone(85, .12, .16, 'square'), d));
    const creak = () => { tone(150, .35, .05, 'sawtooth'); setTimeout(() => tone(190, .3, .04, 'sawtooth'), 160); };
    const slam = () => { tone(55, .4, .16, 'square'); setTimeout(() => tone(900, .08, .05, 'square'), 90); };
    const scream = () => { tone(900, .7, .08, 'sawtooth'); setTimeout(() => tone(1250, .6, .07, 'sawtooth'), 120); };

    // ============================================================
    //  Rutas reales: A* sobre una grilla con los colisionadores del mundo
    //  (así los NPC rodean góndolas y mostradores y no se amontonan)
    // ============================================================
    const CELL = 0.25, GX0 = -11.5, GZ0 = -10.6, GW = 92, GH = 300;
    let gridCache = { n: -1, b: null };
    function blockedGrid() {
      // v104: la clave ya no es solo la cantidad de colisiones (si se quitaba una pila y se ponía otra, la cantidad no cambiaba y la ruta seguía rodeando cajas que ya no estaban)
      const sig = (() => { let s = 0; const cs = world.colliders; for (let i = 0; i < cs.length; i++) { const c = cs[i]; s += c.minX * 3.1 + c.maxX * 5.3 + c.minZ * 7.7 + c.maxZ * 11.9; } return cs.length + ':' + s.toFixed(3); })();
      if (gridCache.n === sig) return gridCache.b;
      const r = 0.4, b = new Uint8Array(GW * GH);
      for (const c of world.colliders) {
        const i0 = Math.max(0, Math.floor((c.minX - r - GX0) / CELL)), i1 = Math.min(GW - 1, Math.floor((c.maxX + r - GX0) / CELL));
        const j0 = Math.max(0, Math.floor((c.minZ - r - GZ0) / CELL)), j1 = Math.min(GH - 1, Math.floor((c.maxZ + r - GZ0) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = GX0 + (i + 0.5) * CELL, z = GZ0 + (j + 0.5) * CELL;
          const dx = x - clamp(x, c.minX, c.maxX), dz = z - clamp(z, c.minZ, c.maxZ);
          if (dx * dx + dz * dz < r * r) b[j * GW + i] = 1;
        }
      }
      gridCache = { n: sig, b };
      return b;
    }
    function findPath(sx, sz, tx, tz) {
      const blocked = blockedGrid();
      const cellOf = (x, z) => [clamp(Math.floor((x - GX0) / CELL), 0, GW - 1), clamp(Math.floor((z - GZ0) / CELL), 0, GH - 1)];
      const free = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !blocked[j * GW + i];
      const nearest = (i, j) => {
        if (free(i, j)) return [i, j];
        for (let r = 1; r < 40; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          if (free(i + di, j + dj)) return [i + di, j + dj];
        }
        return [i, j];
      };
      const cx = (i) => GX0 + (i + 0.5) * CELL, cz = (j) => GZ0 + (j + 0.5) * CELL;
      const [si, sj] = nearest(...cellOf(sx, sz));
      const goalRaw = cellOf(tx, tz);
      const goalFree = free(goalRaw[0], goalRaw[1]);
      const [ti, tj] = nearest(goalRaw[0], goalRaw[1]);
      const N = GW * GH, g = new Float32Array(N).fill(1e9), parent = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const hn = [], hf = [];
      const push = (n, f) => { let k = hn.length; hn.push(n); hf.push(f); while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= hf[k]) break; [hn[p], hn[k]] = [hn[k], hn[p]]; [hf[p], hf[k]] = [hf[k], hf[p]]; k = p; } };
      const pop = () => { const top = hn[0], ln = hn.pop(), lf = hf.pop(); if (hn.length) { hn[0] = ln; hf[0] = lf; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; if (l < hn.length && hf[l] < hf[m]) m = l; if (r < hn.length && hf[r] < hf[m]) m = r; if (m === k) break; [hn[m], hn[k]] = [hn[k], hn[m]]; [hf[m], hf[k]] = [hf[k], hf[m]]; k = m; } } return top; };
      const heur = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return (dx + dz) + (1.414 - 2) * Math.min(dx, dz); };
      const s = sj * GW + si; g[s] = 0; push(s, heur(si, sj));
      let found = false;
      while (hn.length) {
        const cur = pop(); if (closed[cur]) continue; closed[cur] = 1;
        const ci = cur % GW, cj = (cur / GW) | 0;
        if (ci === ti && cj === tj) { found = true; break; }
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di, nj = cj + dj;
          if (!free(ni, nj)) continue;
          if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue;      // sin cortar esquinas
          const nid = nj * GW + ni, ng = g[cur] + (di && dj ? 1.414 : 1);
          if (ng < g[nid]) { g[nid] = ng; parent[nid] = cur; push(nid, ng + heur(ni, nj)); }
        }
      }
      if (!found) return [[tx, tz]];
      const cells = []; for (let c = tj * GW + ti; c !== -1; c = parent[c]) cells.push([cx(c % GW), cz((c / GW) | 0)]);
      cells.reverse();
      if (goalFree) cells[cells.length - 1] = [tx, tz];
      // suavizado: quedarse con los puntos necesarios (línea de visión sobre la grilla)
      const los = (a, b) => {
        const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / 0.1);
        for (let k = 0; k <= n; k++) { const [i, j] = cellOf(a[0] + dx * k / n, a[1] + dz * k / n); if (!free(i, j)) return false; }
        return true;
      };
      const out = []; let a = 0;
      while (a < cells.length - 1) {
        let b = cells.length - 1;
        while (b > a + 1 && !los(cells[a], cells[b])) b--;
        out.push(cells[b]); a = b;
      }
      return out.length ? out : [[tx, tz]];
    }
    // v104: la sombra se lleva a su víctima POR LA PUERTA (primero al hueco, después afuera) y no en línea recta a través de la pared y las cajas
    function dragOut(sh, done) {
      sh.solidWalk = true; NPC.colliders = world.colliders;
      sh.goTo(0, 12.6, 2.8, () => sh.goTo(0, 9.0, 2.6, done));
    }
    function walkTo(n, x, z, speed, cb) {
      const pts = findPath(n.g.position.x, n.g.position.z, x, z);
      let i = 0;
      const step = () => { if (i >= pts.length) { n.speed = 1.1; if (cb) cb(); return; } const p = pts[i++]; n.goTo(p[0], p[1], speed, step); };
      step();
    }

