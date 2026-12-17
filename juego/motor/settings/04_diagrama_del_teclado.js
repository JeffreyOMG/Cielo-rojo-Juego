// ═══ MOTOR · settings · 04/06 ═══ contiene: kbDiagram, map, short, key, acts, row, shown, L ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // --- diagrama del teclado ---
  function kbDiagram() {
    const map = {};
    I.ACTIONS.forEach((a) => I.kbOf(a.id).forEach((c) => { if (c) (map[c] = map[c] || []).push(a.id); }));
    const short = { forward: 'Avanzar', back: 'Retroceder', left: 'Izquierda', right: 'Derecha', run: 'Correr', interact: 'Interactuar', phone: 'Teléfono', cancel: 'No abrir', switch: 'Luz' };
    const key = (code, text, cls) => {
      const acts = map[code]; const on = !!acts;
      return '<span class="kk' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '"><b>' + esc(text || I.label(code)) + '</b>' + (on ? '<small>' + esc(short[acts[0]]) + '</small>' : '') + '</span>';
    };
    const row = (codes, pad) => '<div class="kr" style="margin-left:' + (pad || 0) + 'px">' + codes.map((c) => key(c, c.startsWith('Key') ? c.slice(3) : null)).join('') + '</div>';
    const shown = new Set();
    const L = ['KeyQ,KeyW,KeyE,KeyR,KeyT,KeyY,KeyU,KeyI,KeyO,KeyP', 'KeyA,KeyS,KeyD,KeyF,KeyG,KeyH,KeyJ,KeyK,KeyL', 'KeyZ,KeyX,KeyC,KeyV,KeyB,KeyN,KeyM'].map((r) => r.split(','));
    L.flat().forEach((c) => shown.add(c));
    ['ShiftLeft', 'ShiftRight', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].forEach((c) => shown.add(c));
    const others = Object.keys(map).filter((c) => !shown.has(c));
    return '<div class="kbd2"><div class="kr"><span class="kk fixed"><b>Esc</b><small>Pausa</small></span></div>' +
      row(L[0]) + row(L[1], 18) + row(L[2], 40) +
      '<div class="kr bottom">' + key('ShiftLeft', 'Shift', 'wide') + key('Space', 'Espacio', 'space') + key('ShiftRight', 'Shift', 'wide') + '</div>' +
      '<div class="kr arrows"><span class="kk ghost"></span>' + key('ArrowUp', '↑') + '<span class="kk ghost"></span></div><div class="kr arrows">' + key('ArrowLeft', '←') + key('ArrowDown', '↓') + key('ArrowRight', '→') + '</div>' +
      (others.length ? '<div class="kr others">' + others.map((c) => key(c, null)).join('') + '</div>' : '') + '</div>' +
      '<ul class="kLegend">' + I.ACTIONS.map((a) => '<li><span>' + esc(a.name) + '</span><em>' + (I.kbOf(a.id).filter(Boolean).map((c) => I.keycap(c)).join('') || '<span class="none">—</span>') + '</em></li>').join('') + '</ul>';
  }

  function curveGraph() {
    const pts = []; const saved = I.state.curve;
    for (let i = 0; i <= 40; i++) { const v = i / 40; pts.push((20 + v * 260).toFixed(1) + ',' + (110 - Math.min(1.4, I.shape(v)) / 1.4 * 100).toFixed(1)); }
    return '<svg class="curveSvg" viewBox="0 0 300 130"><rect x="20" y="10" width="260" height="100" fill="none" stroke="#fff" stroke-opacity=".25"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#ff9bd5" stroke-width="3"/><text x="20" y="126" class="cg">Stick</text><text x="280" y="126" text-anchor="end" class="cg">Giro</text></svg>';
  }

  function renderDetail() {
    const r = rows[sel]; if (!r) { setHTML(detailEl, ''); return; }
    if (tab === 0) {
      const c = CTX[preview];
      if (detailEl.className !== 'stRight wide') detailEl.className = 'stRight wide';
      setHTML(detailEl, '<h3 class="dTitle">' + esc(c.name.toUpperCase()) + (c.dev === 'kb' ? '' : ' · MANDO') + '</h3><div class="dRule"></div>' + (c.dev === 'kb' ? kbDiagram() : padDiagram(c)) + (r.type !== 'radio' ? '<p class="dDesc">' + esc(r.desc) + '</p>' : ''));
      return;
    }
    if (detailEl.className !== 'stRight') detailEl.className = 'stRight';
    let extra = '';
    if (r.graph) extra = curveGraph();
    if (r.type === 'bind') {
      extra = '<p class="dHelp">' + (touch() ? 'Tocá un casillero y presioná la nueva ' + (r.kind === 'kb' ? 'tecla.' : 'botón del mando.') : (padMode() ? 'Elegí el casillero con ← →, aceptá con ' + I.padName(0) + ' y presioná el nuevo ' + (r.kind === 'kb' ? 'tecla.' : 'botón.') : 'Elegí el casillero con ← →, pulsá Enter y presioná la nueva ' + (r.kind === 'kb' ? 'tecla.' : 'botón.'))) +
        ' <b>Esc</b> cancela · <b>Retroceso</b> borra el casillero.</p><p class="dHelp">Cada acción puede tener dos ' + (r.kind === 'kb' ? 'teclas' : 'botones') + '. Si repetís uno, se intercambian entre acciones.</p>';
    }
    setHTML(detailEl, '<h3 class="dTitle">' + esc(r.label.toUpperCase()) + '</h3><div class="dRule"></div><p class="dDesc">' + esc(r.desc || '') + '</p>' + extra);
  }

  // ------------------------------------------------------------------
  //  Acciones sobre las filas
  // ------------------------------------------------------------------
  let capturing = null;
  const changed = () => { updateAll(); renderChrome(); renderDetail(); };
  function adjust(i, dir) {
    const r = rows[i]; if (!r) return;
    if (r.type === 'slider') { r.set(Math.max(r.min, Math.min(r.max, r.get() + dir * r.step))); M.blip(540 + r.get() * 6, 0.025, 0.015); updateRow(i); }
    else if (r.type === 'toggle') { r.set(!r.get()); M.blip(); changed(); }
    else if (r.type === 'select') { const n = r.opts().length, g = r.get(); r.set(((g < 0 ? (dir > 0 ? -1 : 0) : g) + dir + n) % n); M.blip(); changed(); }
    else if (r.type === 'bind') { slot = Math.max(0, Math.min(1, slot + dir)); updateRow(i); }
  }
  function activate(i) {
    const r = rows[i]; if (!r) return;
    if (r.type === 'bind') return startCapture(i, slot);
    if (r.type === 'toggle' || r.type === 'select') return adjust(i, 1);
    if (r.type === 'action') { M.blip(700); r.run(); return; }
    if (r.type === 'radio') { preview = r.idx; changed(); }
  }
