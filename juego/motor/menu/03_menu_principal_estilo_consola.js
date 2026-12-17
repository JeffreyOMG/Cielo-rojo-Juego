// ═══ MOTOR · menu · 03/06 ═══ contiene: openMenu, hideMenu, mDesc, DESC, refreshHome, i, sv, cur ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  function openMenu() { menu.classList.remove('closed'); openedAt = performance.now(); document.body.classList.remove('playing'); if (window.INPUT) window.INPUT.consumePad(); }   // v81: el botón que abre la pausa es del juego, no del menú
  function hideMenu() { menu.classList.add('closed'); Snd.drone(false); window.__MENU_CLOSED_AT = performance.now(); if (window.INPUT) window.INPUT.consumePad(); }   // v81: el botón que cierra el menú no pasa al juego   // v77: marca para que el mismo botón no dispare otra acción al volver al juego

  // ============================================================
  //  INICIO
  // ============================================================
  // ---- menú principal estilo consola: lista a la izquierda + descripción abajo ----
  const mDesc = $('#mDesc');
  const DESC = {
    play: 'Historia de supervivencia en un refugio perdido. ¿Lograrás sobrevivir?',
    online: 'Jugá con otras personas. Esta función todavía no está disponible.',
    settings: 'Ajustá el juego, la pantalla, el mando y el teclado.',
    controls: 'Mirá y cambiá los botones del mando y las teclas del teclado.',
    credits: 'Quiénes hicieron posible REFUGIO YA.',
    exit: 'Guarda tu progreso y cierra el juego.',
  };
  function refreshHome() {
    const i = lastSaveIndex();
    if (i >= 0) {
      const sv = saves[i], st = storyOf(sv.story), ch = st && st.chapters.find((c) => c.n === sv.chapter);
      DESC.play = 'Historia de supervivencia en un refugio perdido. Continúa desde tu último refugio: partida ' + (i + 1) + ' · Cap. ' + sv.chapter + (ch ? ' · ' + ch.title : '') + ' · ' + fmtTime(sv.playSec) + '.';
    }
    const cur = $('#mainList .mItem.sel') || $('#btnPlay');
    if (cur) mDesc.textContent = DESC[cur.dataset.main] || '';
  }
  function selectMain(el) {
    $$('#mainList .mItem').forEach((b) => b.classList.toggle('sel', b === el));
    mDesc.textContent = DESC[el.dataset.main] || '';
  }
  $$('#mainList .mItem').forEach((b) => {
    b.addEventListener('focus', () => selectMain(b));
    b.addEventListener('pointerenter', () => { if (!isTouch() && !b.disabled) b.focus({ preventScroll: true }); });
    b.addEventListener('click', () => {
      const k = b.dataset.main; resetExitGame();
      if (k === 'play') { Snd.blip(760); flow = { step: 'slot', slot: null, story: null }; renderPlay(); show('play'); }
      else if (k === 'online') { Snd.blip(300, 0.12); toast('ONLINE · Próximamente'); }
      else if (k === 'settings') { Snd.blip(); openSettings(3); }
      else if (k === 'controls') { Snd.blip(); openSettings(0); }
      else if (k === 'credits') { Snd.blip(); renderCredits(); show('credits'); }
      else if (k === 'exit') exitGame(b);
    });
  });
  let exitGameT = 0;
  function resetExitGame() { const b = $('#btnExitGame'); if (b && b.dataset.armed) { delete b.dataset.armed; b.textContent = 'SALIR'; clearTimeout(exitGameT); } }
  function exitGame(b) {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'SALIR · ¿SEGURO?'; Snd.blip(420); exitGameT = setTimeout(resetExitGame, 3200); return; }
    resetExitGame(); Snd.thud();
    try { window.close(); } catch (e) {}
    setTimeout(() => { show('bye'); }, 250);    // si el navegador no deja cerrar la pestaña, mostramos la despedida
  }
  // ---- pantalla de título: INICIAR (clic, Enter, Espacio o A del mando) lleva al menú ----
  const startBtn = $('#btnStart');
  const goHome = () => { if (current !== 'title') return; Snd.blip(760); show('home'); };
  startBtn.addEventListener('click', (e) => { e.stopPropagation(); goHome(); });
  $('#s-title').addEventListener('click', goHome);
  SCREEN_HANDLERS.title = { key(e) { if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && document.activeElement !== startBtn) { e.preventDefault(); goHome(); return true; } return false; } };
  // ---- créditos (editá este arreglo) ----
  const CREDITS = [
    ['REFUGIO YA', 'Capítulo 1 · «El Trébol»'],
    ['Historia y diseño', 'Equipo de REFUGIO YA'],
    ['Programación', 'HTML · CSS · JavaScript · Three.js'],
    ['Audio', 'Generado en tiempo real con Web Audio'],
    ['Tipografías', 'Lilita One · Anton · Oswald · Nunito'],
  ];
  function renderCredits() {
    $('#creditsBody').innerHTML = CREDITS.map(([a, b], i) => '<div class="crRow' + (i === 0 ? ' head' : '') + '"><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('') + '<p class="note">v1.00.00 · Pre-load build</p>';
  }

  // ---- ayuda de botones abajo a la izquierda (cambia según uses teclado o mando) ----
  const hooks = [];
  const hintsEl = $('#menuHints');
  function renderHints() {
    hooks.forEach((f) => { try { f(); } catch (e) {} });
    if (!hintsEl) return;
    const I = window.INPUT;
    hintsEl.classList.toggle('off', isTouch() || current === 'settings' || current === 'title');
    if (isTouch() || current === 'settings' || current === 'title') return;
    const d = lastInput === 'pad' ? 'pad' : 'key', h = (a) => (I ? I.keyHtmlFor(a, d) : '');
    const items = [[h('confirm'), 'Seleccionar']];
    items.push([h('menuBack'), 'Volver']);
    if (current === 'pause') items.push([h('resume'), 'Reanudar']);           // Start con mando · P con teclado
    items.push([d === 'pad' ? '<i class="pg dpad">✚</i>' : '<kbd class="kc">↑</kbd><kbd class="kc">↓</kbd>', 'Navegar']);
    hintsEl.innerHTML = items.map(([a, b]) => '<span>' + a + '<em>' + b + '</em></span>').join('');
  }
  const setLast = (v) => { if (lastInput !== v) { lastInput = v; renderHints(); } };
  window.addEventListener('refugio:input', renderHints);
  window.addEventListener('gamepadconnected', renderHints);
  $('#btnPlay').addEventListener('mouseover', () => {});

  // ============================================================
  //  JUGAR: partida → historia → capítulo
  // ============================================================
  let flow = { step: 'slot', slot: null, story: null };
  const body = $('#playBody');
  function renderPlay() {
    $$('#playSteps li').forEach((li) => {
      const order = ['slot', 'story', 'chapter'], me = order.indexOf(li.dataset.step), cur = order.indexOf(flow.step);
      li.classList.toggle('on', me === cur); li.classList.toggle('past', me < cur);
    });
    if (flow.step === 'slot') body.innerHTML = '<div class="tickets">' + saves.map(ticketHTML).join('') + '</div>';
    else if (flow.step === 'story') body.innerHTML = '<p class="hintLine">Elegí una historia para la <b>partida ' + (flow.slot + 1) + '</b>.</p><div class="storyGrid">' + STORIES.map(storyHTML).join('') + '</div>';
    else body.innerHTML = chaptersHTML();
    body.scrollTop = 0;
  }
