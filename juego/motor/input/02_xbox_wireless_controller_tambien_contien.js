// ═══ MOTOR · input · 02/03 ═══ contiene: label, XB, PS, PS_RE, XBOX_RE, lastPadIdx, connectedPad, list ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  const label = (code) => {
    if (!code) return '—';
    if (KN[code]) return KN[code];
    return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
  };
  const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
  const PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'];
  const PS_RE = /playstation|dualshock|dualsense|054c|wireless controller|ps4|ps5/i;
  // «Xbox Wireless Controller» también contiene «wireless controller»: se mira primero si es Xbox para no confundirlo con PlayStation
  const XBOX_RE = /xbox|xinput|045e/i;
  // Mando activo: el último que se tocó; si no, uno con mapeo «standard» (Xbox primero); si no, el primero conectado.
  let lastPadIdx = -1;
  const connectedPad = () => {
    let list = [];
    try { list = Array.prototype.filter.call(navigator.getGamepads ? navigator.getGamepads() : [], (p) => p && p.connected); } catch (e) {}
    if (!list.length) return null;
    list.forEach((p) => { if (p.buttons.some((b) => b && b.pressed) || p.axes.some((v) => Math.abs(v) > 0.6)) lastPadIdx = p.index; });
    return list.find((p) => p.index === lastPadIdx) || list.find((p) => p.mapping === 'standard' && XBOX_RE.test(p.id || '')) || list.find((p) => p.mapping === 'standard') || list[0];
  };
  const padStyle = () => {
    if (S.icons === 'xbox' || S.icons === 'ps') return S.icons;
    const p = connectedPad(), id = p ? (p.id || '') : '';
    return p && !XBOX_RE.test(id) && PS_RE.test(id) ? 'ps' : 'xbox';
  };
  const padName = (i) => (i == null || i < 0) ? '—' : ((padStyle() === 'ps' ? PS : XB)[i] || ('B' + i));
  // glifo en HTML (círculo de color, estilo mando)
  const glyph = (i) => (i == null || i < 0) ? '<i class="pg none">—</i>' : '<i class="pg ' + padStyle() + ' b' + i + '">' + padName(i) + '</i>';
  const keycap = (code) => '<kbd class="kc">' + label(code) + '</kbd>';
  const stickGlyph = (side) => '<i class="pg stick">' + side + '</i>';

  // ---------------- consulta ----------------
  const kbOf = (a) => S.kb[a] || [];
  const padOf = (a) => S.pad[a] || [];
  const first = (a) => kbOf(a).find((c) => c) || null;
  const matches = (e, a) => !!e && (e.refugioAction === a || kbOf(a).includes(e.code));
  const down = (a, keys) => kbOf(a).some((c) => c && keys[c]);
  // dirección de navegación (teléfono, caja): flechas + teclas de movimiento + Tab
  const navDir = (e) => {
    if (e.code === 'ArrowUp' || matches(e, 'forward')) return 'up';
    if (e.code === 'ArrowDown' || matches(e, 'back') || e.code === 'Tab') return 'down';
    if (e.code === 'ArrowLeft' || matches(e, 'left')) return 'left';
    if (e.code === 'ArrowRight' || matches(e, 'right')) return 'right';
    return null;
  };
  // curva de respuesta del stick (v entre 0 y 1)
  const shape = (v) => {
    const a = Math.abs(v), s = v < 0 ? -1 : 1;
    switch (S.curve) {
      case 0: return v;
      case 2: return s * a * a * a * 1.25;
      case 3: return s * Math.sqrt(a);
      default: return s * a * a * 1.15;
    }
  };

  // ---------------- navegación por dirección (menús y celu con mando) ----------------
  // rects = getBoundingClientRect() de los controles, cur = índice del enfocado, dir = up|down|left|right.
  // Devuelve el índice del vecino en esa dirección (comparando bordes: un botón ancho no es «a la derecha» de sí mismo)
  // o -1 si no hay ninguno (quien llama sigue en orden). Arriba/abajo piden solaparse en columna; hacia arriba, sin vecino directo, se llega al encabezado.
  function pickDir(rects, cur, dir) {
    const c = rects[cur], cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    const run = (strict) => {
      // v80: primero la FILA/COLUMNA más cercana en esa dirección, y dentro de ella el control más alineado
      // (antes un botón ancho de abajo le ganaba a los dos botones de la fila siguiente, que quedan corridos a los lados)
      const cand = [];
      rects.forEach((r, k) => {
        if (k === cur || !r.width) return;
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        let along, across;
        if (dir === 'down' || dir === 'up') {
          if (dir === 'down' ? r.top < c.bottom - 8 : r.bottom > c.top + 8) return;
          if (strict && !(r.left < c.right && r.right > c.left)) return;
          along = dir === 'down' ? r.top - c.bottom : c.top - r.bottom; across = Math.abs(x - cx);
        } else {
          if (dir === 'right' ? r.left < c.right - 8 : r.right > c.left + 8) return;
          along = dir === 'right' ? r.left - c.right : c.left - r.right; across = Math.abs(y - cy);
        }
        cand.push({ k, along: Math.max(0, along), across });
      });
      if (!cand.length) return -1;
      const near = Math.min(...cand.map((o) => o.along));
      let best = -1, bestAcross = Infinity;
      // empate (±6 px): gana el primero, o sea el de la izquierda
      cand.forEach((o) => {
        if (o.along <= near + 24 && o.across < bestAcross - 6) { bestAcross = o.across; best = o.k; }
      });
      return best;
    };
    const s = run(true);
    return s >= 0 ? s : (dir === 'up' ? run(false) : -1);
  }

  // ---------------- cambios ----------------
  // asigna una tecla (kind 'kb') o un botón (kind 'pad'). Si ya estaba en otra acción, se intercambian.
  function setSlot(kind, action, slot, value) {
    const map = kind === 'kb' ? S.kb : S.pad;
    if (!map[action]) map[action] = [null, null];
    const old = map[action][slot] == null ? null : map[action][slot];
    let swapped = null;
    if (value != null) {
      Object.keys(map).forEach((o) => map[o].forEach((v, j) => {
        if (v === value && !(o === action && j === slot)) { map[o][j] = old; swapped = o; }
      }));
    }
    map[action][slot] = value;
    if (kind === 'kb') S.kscheme = 'custom'; else S.scheme = 'custom';
    emit();
    return swapped;
  }
