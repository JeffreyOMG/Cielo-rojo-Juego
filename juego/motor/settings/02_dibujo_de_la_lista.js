// ═══ MOTOR · settings · 02/06 ═══ contiene: listEl, ctlHTML, st, opts, name, vals, cap, v ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // ------------------------------------------------------------------
  //  Dibujo de la lista
  // ------------------------------------------------------------------
  const listEl = $('#stList'), detailEl = $('#stDetail'), tabsEl = $('#stTabs'), countEl = $('#stCount'), hintsEl = $('#stHints');
  // v184 · rendimiento: antes cada flecha reescribía el HTML de TODAS las filas, las pestañas, el pie y el panel derecho (el navegador lo vuelve a parsear y a maquetar).
  //   setHTML solo toca el DOM si el HTML cambió; rowEls evita buscar cada fila con querySelector en cada pulsación.
  const setHTML = (el, html) => { if (el.__h === html) return false; el.__h = html; el.innerHTML = html; return true; };
  let rowEls = [], selEl = null;

  function ctlHTML(r, i) {
    const st = I.state;
    if (r.type === 'toggle') { const on = !!r.get(); return '<span class="pill' + (on ? ' on' : '') + '"><i></i></span><b class="tgVal">' + (on ? 'Sí' : 'No') + '</b>'; }
    if (r.type === 'select') {
      const opts = r.opts(), g = r.get(), n = opts.length;
      const name = g < 0 ? (r.custom || '—') : opts[g];
      return '<b class="selVal">' + esc(name) + '</b>' + (g < 0 ? '' : '<span class="selNum">' + (g + 1) + ' / ' + n + '</span>') + '<button class="arr" data-d="-1" tabindex="-1" aria-label="Anterior">‹</button><button class="arr" data-d="1" tabindex="-1" aria-label="Siguiente">›</button>';
    }
    if (r.type === 'bind') {
      const vals = r.kind === 'kb' ? I.kbOf(r.action) : I.padOf(r.action);
      const cap = capturing && capturing.i === i;
      return [0, 1].map((k) => {
        const v = vals[k] == null ? null : vals[k];
        const on = sel === i && slot === k;
        const body = cap && capturing.k === k ? '<span class="wait">' + (r.kind === 'kb' ? 'PRESIONÁ UNA TECLA…' : 'PRESIONÁ UN BOTÓN…') + '</span>'
          : (v == null ? '<span class="none">—</span>' : (r.kind === 'kb' ? I.keycap(v) : I.glyph(v)));
        return '<button class="slot' + (on ? ' on' : '') + (cap && capturing.k === k ? ' cap' : '') + '" data-slot="' + k + '" tabindex="-1">' + body + '</button>';
      }).join('');
    }
    if (r.type === 'action') return '<span class="actBtn">' + esc(r.text) + '</span>';
    if (r.type === 'fixed') return '<span class="fxVal">' + I.keycap('Escape') + '</span>';
    if (r.type === 'radio') return '<span class="radio' + (preview === r.idx ? ' on' : '') + '"><i></i></span>';
    if (r.type === 'slider') return '';
    return '';
  }
  const sliderFrac = (r) => (r.get() - r.min) / (r.max - r.min);
  function sliderHTML(r) {
    const f = Math.max(0, Math.min(1, sliderFrac(r))) * 100;
    return '<span class="sl" role="slider"><i class="slFill" style="width:' + f + '%"></i><i class="slKnob" style="left:' + f + '%"></i></span><b class="slVal">' + (r.fmt ? r.fmt(r.get()) : r.get()) + '</b>';
  }
  function buildList() {
    rows = buildRows(tab);
    if (sel >= rows.length) sel = rows.length - 1;
    if (sel < 0) sel = 0;
    let html = '';
    rows.forEach((r, i) => {
      if (r.sec) html += '<h3 class="stSec">' + esc(r.sec) + '</h3>';
      html += '<div class="stRow t-' + r.type + (i === sel ? ' sel' : '') + '" data-i="' + i + '" role="option"><span class="stLabel">' + esc(r.label) + '</span><span class="stCtl">' + (r.type === 'slider' ? sliderHTML(r) : ctlHTML(r, i)) + '</span></div>';
    });
    listEl.innerHTML = html;
    rowEls = []; selEl = null; listEl.querySelectorAll('.stRow').forEach((el) => { rowEls[+el.dataset.i] = el; if (el.classList.contains('sel')) selEl = el; });
    listEl.scrollTop = 0;
    $('#st').dataset.tab = tab;
    renderChrome(); renderDetail();
  }
  function updateRow(i) {
    const el = rowEls[i], r = rows[i]; if (!el || !r) return;
    const ctl = el.querySelector('.stCtl');
    if (r.type === 'slider') {
      const f = Math.max(0, Math.min(1, sliderFrac(r))) * 100;
      const fill = ctl.querySelector('.slFill'), knob = ctl.querySelector('.slKnob'), val = ctl.querySelector('.slVal');
      if (fill) { fill.style.width = f + '%'; knob.style.left = f + '%'; val.textContent = r.fmt ? r.fmt(r.get()) : r.get(); }
    } else setHTML(ctl, ctlHTML(r, i));
  }
  const updateAll = () => rows.forEach((_, i) => updateRow(i));
  function select_(i, scroll) {
    sel = Math.max(0, Math.min(rows.length - 1, i));
    const curEl = rowEls[sel] || null;
    if (selEl !== curEl) { if (selEl) selEl.classList.remove('sel'); if (curEl) curEl.classList.add('sel'); selEl = curEl; }
    const r = rows[sel];
    if (r && r.type === 'radio') preview = r.idx;
    if (r && r.type === 'bind') slot = Math.min(slot, 1);
    updateAll();
    if (curEl && scroll !== false) curEl.scrollIntoView({ block: 'nearest' });
    renderChrome(); renderDetail();
  }

  // ------------------------------------------------------------------
  //  Cabecera (pestañas), pie y panel derecho
  // ------------------------------------------------------------------
  function bumpHTML(side) {
    if (touch()) return '';
    if (padMode()) return I.glyph(side === 'L' ? 4 : 5);
    return '<kbd class="kc">' + (side === 'L' ? 'Q' : 'E') + '</kbd>';
  }
  function renderChrome() {
    setHTML(tabsEl, '<span class="bump" data-tab="-1">' + bumpHTML('L') + '</span>' + TABS.map((n, i) => '<button class="stTab' + (i === tab ? ' on' : '') + '" data-tab="' + i + '" tabindex="-1">' + n + '</button>').join('') + '<span class="bump" data-tab="+1">' + bumpHTML('R') + '</span>');
    setHTML(countEl, rows.length ? '<i class="pgArr" data-pg="-1">‹</i><b>' + (sel + 1) + ' / ' + rows.length + '</b><i class="pgArr" data-pg="1">›</i>' : '');
    const pad = padMode();
    const items = touch() ? [] : pad
      ? [[I.glyph(3), 'RESTAURAR TODO'], [I.glyph(2), 'RESTAURAR'], [I.glyph(1), 'VOLVER']]
      : [['<kbd class="kc">Supr</kbd>', 'RESTAURAR TODO'], ['<kbd class="kc">Retroceso</kbd>', 'RESTAURAR'], ['<kbd class="kc">Esc</kbd>', 'VOLVER']];
    setHTML(hintsEl, items.map(([a, b]) => '<span>' + a + '<em>' + b + '</em></span>').join('') + (touch() ? '<button class="stBack" data-back-btn>◀ VOLVER</button>' : ''));
  }

