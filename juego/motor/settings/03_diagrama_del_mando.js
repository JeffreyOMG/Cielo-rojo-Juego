// ═══ MOTOR · settings · 03/06 ═══ contiene: FACE, gl, style, w, padDiagram, st, where, lit ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // --- diagrama del mando ---
  const FACE = { xbox: { 0: '#3fae5a', 1: '#d9453d', 2: '#3a78d6', 3: '#e4b72c' }, ps: { 0: '#6f8fe8', 1: '#f0626a', 2: '#e48ad1', 3: '#4fd1a0' } };
  function gl(idx, x, y) {                                  // glifo SVG de un botón
    const style = I.padStyle(), name = I.padName(idx);
    if (idx <= 3) return '<circle cx="' + x + '" cy="' + y + '" r="14" fill="' + FACE[style][idx] + '" stroke="#0b0710" stroke-width="2"/><text x="' + x + '" y="' + (y + 5.5) + '" text-anchor="middle" class="gt face">' + name + '</text>';
    const w = Math.max(30, name.length * 9 + 14);
    return '<rect x="' + (x - w / 2) + '" y="' + (y - 13) + '" width="' + w + '" height="26" rx="13" fill="#f4f1f8" stroke="#0b0710" stroke-width="2"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="gt dark">' + name + '</text>';
  }
  function padDiagram(c) {
    const st = I.state, L = [], R = [];
    const where = { 6: ['L', 0], 4: ['L', 1], 8: ['L', 2], 10: ['L', 4], 7: ['R', 0], 5: ['R', 1], 3: ['R', 3], 2: ['R', 4], 1: ['R', 5], 0: ['R', 6], 11: ['R', 8] };
    const lit = {};
    for (let b = 0; b <= 11; b++) {
      if (!where[b]) continue;
      const acts = Object.keys(c.texts).filter((a) => I.padOf(a).includes(b));
      if (c.id === 'foot' && (b === 6 || b === 7 || b === 4)) acts.push('__fixed' + b);   // v80: LT/RT fijos (apuntar / disparar)
      if (!acts.length) continue;
      const [side, order] = where[b];
      (side === 'L' ? L : R).push({ order, kind: 'btn', idx: b, text: acts.map((a) => a === '__fixed7' ? 'Disparar' : a === '__fixed6' ? 'Apuntar' : a === '__fixed4' ? 'Rueda de inventario' : c.texts[a]).join(' / ') });
      lit[b] = true;
    }
    const moveSide = st.swap ? 'R' : 'L';
    if (c.move) { (moveSide === 'L' ? L : R).push({ order: moveSide === 'L' ? 3 : 7, kind: 'stick', side: moveSide, text: 'Moverse' }); lit[moveSide === 'L' ? 'sl' : 'sr'] = true; }
    if (c.look) { const ls = moveSide === 'L' ? 'R' : 'L'; (ls === 'L' ? L : R).push({ order: ls === 'L' ? 3 : 7, kind: 'stick', side: ls, text: 'Mirar' }); lit[ls === 'L' ? 'sl' : 'sr'] = true; }
    R.push({ order: 2.5, kind: 'menu', text: 'Pausa' }); lit.menu = true;
    if (c.dpad) { L.push({ order: 5, kind: 'dpad', text: c.dpad }); lit.dpad = true; }
    [L, R].forEach((a) => a.sort((p, q) => p.order - q.order));
    const GAP = 38;
    let lab = '', ld = '';
    const photo = I.padStyle() !== 'ps';                       // con iconos PlayStation se mantiene el dibujo vectorial
    // posición de cada control sobre la foto (assets/xbox-controller.png, proporción 1040×718, dibujada a 520×359 en x=240 y=62)
    const IX = 240, IY = 62;
    const HOT = { 0: [393, 130, 18], 1: [427, 97, 18], 2: [357, 97, 18], 3: [393, 62, 18], 8: [224, 96, 12], 9: [298, 96, 12], sl: [130, 98, 37], sr: [328, 175, 37], dpad: [193, 181, 40], 4: [130, 11], 5: [390, 11], 6: [130, -4], 7: [390, -4] };
    const hk = (k) => (k === 10 ? 'sl' : k === 11 ? 'sr' : k);
    const place = (arr, side) => arr.forEach((e, i) => {
      const y = 235 - (arr.length - 1) / 2 * GAP + i * GAP, gx = side === 'L' ? 215 : 785, tx = side === 'L' ? 188 : 812;
      let g = '';
      if (photo) {                                               // línea guía desde la etiqueta hasta el botón de la foto
        const t = HOT[hk(e.kind === 'btn' ? e.idx : e.kind === 'stick' ? (e.side === 'L' ? 'sl' : 'sr') : e.kind === 'menu' ? 9 : 'dpad')];
        if (t) {
          const x0 = side === 'L' ? gx + 16 : gx - 16, x1 = IX + t[0], y1 = IY + t[1], xm = (x0 + x1) / 2;
          ld += '<path class="ldr" d="M' + x0 + ' ' + y + ' C' + xm + ' ' + y + ' ' + xm + ' ' + y1 + ' ' + x1 + ' ' + y1 + '"/><circle class="ldd" cx="' + x1 + '" cy="' + y1 + '" r="3.5"/>';
        }
      }
      if (e.kind === 'btn') g = gl(e.idx, gx, y);
      else if (e.kind === 'stick') g = '<circle cx="' + gx + '" cy="' + y + '" r="14" fill="#f4f1f8" stroke="#0b0710" stroke-width="2"/><text x="' + gx + '" y="' + (y + 5.5) + '" text-anchor="middle" class="gt dark">' + e.side + '</text>';
      else if (e.kind === 'menu') g = gl(9, gx, y);
      else g = '<rect x="' + (gx - 15) + '" y="' + (y - 13) + '" width="30" height="26" rx="8" fill="#f4f1f8" stroke="#0b0710" stroke-width="2"/><text x="' + gx + '" y="' + (y + 6) + '" text-anchor="middle" class="gt dark">✚</text>';
      lab += g + '<text x="' + tx + '" y="' + (y + 6) + '" text-anchor="' + (side === 'L' ? 'end' : 'start') + '" class="lbl">' + esc(e.text.toUpperCase()) + '</text>';
    });
    place(L, 'L'); place(R, 'R');
    if (photo) {
      let ring = '';
      new Set(Object.keys(lit).map((k) => hk(k === 'menu' ? 9 : /^\d+$/.test(k) ? +k : k))).forEach((k) => {
        const t = HOT[k]; if (!t) return;
        const cx = IX + t[0], cy = IY + t[1];
        if (k === 4 || k === 5) {                               // bumper: arco sobre el hombro
          ring += k === 4 ? '<path class="hot arc" d="M' + (IX + 86) + ' ' + (IY + 39) + ' Q' + (IX + 124) + ' ' + (IY - 1) + ' ' + (IX + 185) + ' ' + (IY + 5) + '"/>' : '<path class="hot arc" d="M' + (IX + 434) + ' ' + (IY + 39) + ' Q' + (IX + 396) + ' ' + (IY - 1) + ' ' + (IX + 335) + ' ' + (IY + 5) + '"/>';
        } else if (k === 6 || k === 7) {                        // gatillo: asoma por encima del hombro
          ring += '<rect class="hot trg" x="' + (cx - 37) + '" y="' + (cy - 10) + '" width="74" height="20" rx="10"/>';
        } else ring += '<circle class="hot" cx="' + cx + '" cy="' + cy + '" r="' + (t[2] + 3) + '"/>';
      });
      const faint = (cx) => '<rect class="trgOff" x="' + (cx - 37) + '" y="' + (IY - 14) + '" width="74" height="20" rx="10"/>';
      return '<svg class="padSvg" viewBox="0 0 1000 470" role="img" aria-label="Mando de Xbox">' + faint(IX + 130) + faint(IX + 390) +
        '<image href="assets/xbox-controller.png?v=75" x="' + IX + '" y="' + IY + '" width="520" height="359"/>' + ring + ld + lab + '</svg>';
    }
    const h = (k, on) => (on ? ' hl' : '');
    const svg = '<svg class="padSvg" viewBox="0 0 1000 470" role="img" aria-label="Mando">' +
      '<g transform="translate(50 0)">' +
      '<rect class="pt' + h('', lit[6]) + '" x="336" y="92" width="70" height="20" rx="10"/><rect class="pt' + h('', lit[7]) + '" x="494" y="92" width="70" height="20" rx="10"/>' +
      '<rect class="pt' + h('', lit[4]) + '" x="322" y="114" width="96" height="16" rx="8"/><rect class="pt' + h('', lit[5]) + '" x="482" y="114" width="96" height="16" rx="8"/>' +
      '<path class="pbody" d="M300 150 C330 124 570 124 600 150 C650 160 700 260 690 330 C685 372 650 382 625 352 C602 324 582 304 560 304 L340 304 C318 304 298 324 275 352 C250 382 215 372 210 330 C200 260 250 160 300 150 Z"/>' +
      '<circle class="pt' + h('', lit.sl || lit[10]) + '" cx="350" cy="214" r="27"/><circle class="pin" cx="350" cy="214" r="17"/>' +
      '<circle class="pt' + h('', lit.sr || lit[11]) + '" cx="508" cy="292" r="27"/><circle class="pin" cx="508" cy="292" r="17"/>' +
      '<g class="pt' + h('', lit.dpad) + '"><rect x="394" y="274" width="48" height="16" rx="3"/><rect x="410" y="258" width="16" height="48" rx="3"/></g>' +
      [[3, 565, 184], [2, 536, 212], [1, 594, 212], [0, 565, 240]].map(([b, x, y]) => '<circle class="pf' + (lit[b] ? ' hl' : '') + '" cx="' + x + '" cy="' + y + '" r="15"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="gt faceTxt">' + I.padName(b) + '</text>').join('') +
      '<circle class="pt' + h('', lit[8]) + '" cx="418" cy="214" r="7"/><circle class="pt' + h('', lit.menu) + '" cx="482" cy="214" r="7"/><circle class="plogo" cx="450" cy="176" r="12"/>' +
      '</g>' + lab + '</svg>';
    return svg;
  }

