// ═══ MOTOR · settings · 05/06 ═══ contiene: startCapture, r, swapped, restoreRow, restoreAll, setTab, b, v ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  function startCapture(i, k) {
    const r = rows[i];
    if (r.kind === 'pad' && !I.connectedPad()) { M.toast('Conectá un mando y presioná un botón para asignarlo.'); return; }
    capturing = { i, k }; slot = k; updateRow(i); M.blip(760);
    I.capture(r.kind === 'kb' ? 'key' : 'pad', (v) => {
      capturing = null;
      if (v !== undefined) {
        const swapped = I.setSlot(r.kind, r.action, k, v);
        if (swapped && swapped !== r.action) M.toast('«' + (v == null ? '' : (r.kind === 'kb' ? I.label(v) : I.padName(v))) + '» estaba en «' + A[swapped].name + '»: se intercambiaron.');
        M.blip(880);
      }
      changed();
    });
  }
  function restoreRow() {
    const r = rows[sel]; if (!r) return;
    if (r.type === 'bind') I.resetAction(r.kind, r.action);
    else if (r.def) r.def();
    else return;
    M.blip(420); changed();
  }
  function restoreAll() {
    if (tab === 0) { I.applyPadScheme('classic'); I.applyKbScheme('wasd'); }
    else if (tab === 1) { I.applyPadScheme('classic'); I.resetPadLook(); I.set('icons', 'auto'); }
    else if (tab === 2) { I.applyKbScheme('wasd'); I.set('mouseInvY', false); setS('sens', 1); }
    else if (tab === 3) { const d = DEF(); S.subs = d.subs; S.vib = d.vib; S.ui = d.ui; M.apply(); }
    else if (tab === 5) { const d = DEF(); SND_KEYS.forEach((k) => { S[k] = d[k]; }); M.apply(); }
    else { const d = DEF(); GFX_KEYS.forEach((k) => { S[k] = d[k]; }); M.apply(); }
    M.blip(420); M.toast('Valores restaurados en esta sección.'); buildList();
  }
  function setTab(t, keepSel) {
    I.cancelCapture(); capturing = null;
    tab = (t + TABS.length) % TABS.length; if (!keepSel) sel = 0; slot = 0;
    M.blip(560, 0.04, 0.02); buildList();
  }

  // ------------------------------------------------------------------
  //  Eventos: ratón / toque
  // ------------------------------------------------------------------
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    const v = b.dataset.tab; if (v === '-1') setTab(tab - 1); else if (v === '+1') setTab(tab + 1); else setTab(+v);
  });
  hintsEl.addEventListener('click', (e) => { if (e.target.closest('[data-back-btn]')) M.back(); });
  listEl.addEventListener('pointermove', (e) => {
    if (touch() || e.buttons) return;
    const row = e.target.closest('.stRow'); if (row && +row.dataset.i !== sel && !capturing) select_(+row.dataset.i, false);
  });
  listEl.addEventListener('click', (e) => {
    const row = e.target.closest('.stRow'); if (!row) return;
    const i = +row.dataset.i; const r = rows[i];
    if (capturing) return;
    const arr = e.target.closest('.arr'); const sl = e.target.closest('.slot');
    if (i !== sel) select_(i, false);
    if (arr) return adjust(i, +arr.dataset.d);
    if (r.type === 'bind') { if (sl) startCapture(i, +sl.dataset.slot); return; }
    if (r.type === 'slider') return;
    activate(i);
  });
  // sliders: arrastrar
  let drag = null;
  const slideTo = (e) => {
    const r = rows[drag.i], rect = drag.el.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.round((r.min + f * (r.max - r.min)) / r.step) * r.step;
    if (v !== r.get()) { r.set(v); updateRow(drag.i); }
  };
  listEl.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.sl'); if (!el || capturing) return;
    const row = el.closest('.stRow'); drag = { i: +row.dataset.i, el };
    if (drag.i !== sel) select_(drag.i, false);
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    slideTo(e);
  });
  listEl.addEventListener('pointermove', (e) => { if (drag) slideTo(e); });
  const endDrag = () => { if (drag) { drag = null; renderDetail(); } };
  listEl.addEventListener('pointerup', endDrag); listEl.addEventListener('pointercancel', endDrag);

  // ------------------------------------------------------------------
  //  Eventos: teclado y mando (los llama menu.js cuando esta pantalla está activa)
  // ------------------------------------------------------------------
  M.handlers.settings = {
    key(e) {
      if (capturing) return true;
      const c = e.code;
      if (c === 'Escape') { e.preventDefault(); M.back(); return true; }
      if (c === 'ArrowDown') { e.preventDefault(); select_(sel + 1); M.blip(520, 0.03, 0.02); return true; }
      if (c === 'ArrowUp') { e.preventDefault(); select_(sel - 1); M.blip(520, 0.03, 0.02); return true; }
      if (c === 'ArrowRight') { e.preventDefault(); adjust(sel, 1); return true; }
      if (c === 'ArrowLeft') { e.preventDefault(); adjust(sel, -1); return true; }
      if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) activate(sel); return true; }
      if (c === 'Backspace') { e.preventDefault(); restoreRow(); return true; }
      if (c === 'Delete') { e.preventDefault(); restoreAll(); return true; }
      if (c === 'KeyQ' || c === 'PageUp') { e.preventDefault(); setTab(tab - 1); return true; }
      if (c === 'KeyE' || c === 'PageDown') { e.preventDefault(); setTab(tab + 1); return true; }
      if (c === 'Tab') { e.preventDefault(); select_(sel + (e.shiftKey ? -1 : 1)); return true; }
      return false;
    },
    pad(edge, now) {
      if (capturing) return;
      const t = performance.now();
      const rep = (k) => {                                  // repetición al mantener ← →
        if (!now[k]) { holds[k] = 0; return false; }
        if (!holds[k]) { holds[k] = t; lastRep = t; return false; }
        if (t - holds[k] > 380 && t - lastRep > 70) { lastRep = t; return true; }
        return false;
      };
      if (edge('down')) { select_(sel + 1); M.blip(520, 0.03, 0.02); }
      else if (edge('up')) { select_(sel - 1); M.blip(520, 0.03, 0.02); }
      if (edge('right') || rep('right')) adjust(sel, 1);
      if (edge('left') || rep('left')) adjust(sel, -1);
      if (edge('a')) activate(sel);
      if (edge('b')) M.back();
      if (edge('x')) restoreRow();
      if (edge('y')) restoreAll();
      if (edge('lb')) setTab(tab - 1);
      if (edge('rb')) setTab(tab + 1);
    },
  };
