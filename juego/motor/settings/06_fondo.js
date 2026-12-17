// ═══ MOTOR · settings · 06/06 ═══ contiene: holds, seed, x ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  const holds = {}; let lastRep = 0;

  // ------------------------------------------------------------------
  //  Arranque
  // ------------------------------------------------------------------
  window.addEventListener('refugio:openSettings', (e) => { const t = e.detail && e.detail.tab; tab = typeof t === 'number' ? t : tab; sel = 0; slot = 0; buildList(); });
  window.addEventListener('refugio:input', () => { if (!capturing && $('#s-settings').classList.contains('active')) { updateAll(); renderChrome(); renderDetail(); } });
  M.hooks.push(() => { if ($('#s-settings').classList.contains('active')) { renderChrome(); renderDetail(); } });
  countEl.addEventListener('click', (e) => { const a = e.target.closest('[data-pg]'); if (a) select_(sel + (+a.dataset.pg)); });   // flechas del contador: fila anterior / siguiente
  buildList();
})();
