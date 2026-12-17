// ═══ MOTOR · menu · 05/06 ═══ contiene: run, loadWaiter, launch, sv, go, ls, startGame, pad ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // ============================================================
  //  Lanzar partida
  // ============================================================
  const run = { active: false, slot: -1, endShown: false };
  let loadWaiter = null;
  function launch(slot, storyId, chapter) {
    if (window.REFUGIO_BOOT && (window.REFUGIO_BOOT.busy() || window.REFUGIO_BOOT.recent())) return;   // v184: cartel de carga en pantalla (o recién cerrado): se ignoran clics repetidos
    const cd = chapterDef(storyId, chapter);
    // cada capítulo vive en su propia página (el nombre sale de capitulo.json -> dist/capitulos.js): si toca otro, se cambia de página y se vuelve a la lista de historias
    if (cd && cd.page && (storyId !== PAGE_STORY || chapter !== PAGE_N)) {
      let sv0 = saves[slot]; if (!sv0 || sv0.story !== storyId) sv0 = saves[slot] = newSave(storyId); sv0.chapter = chapter; persist();
      try { sessionStorage.setItem('refugio.goto', JSON.stringify({ slot: slot, chapter: chapter, story: storyId, auto: true })); } catch (e) {}
      toast('Cargando el capítulo ' + chapter + '…', 3000); location.href = cd.page; return;
    }
    let sv = saves[slot];
    if (!sv || sv.story !== storyId) sv = saves[slot] = newSave(storyId);
    // v82: REJUGAR (capítulo terminado) empieza de cero; CONTINUAR retoma en el último punto de control guardado
    if (sv.done && sv.done[chapter]) delete sv.cp;
    const resume = !!(cd && cd.resume && sv.cp && sv.cp.id && sv.chapter === chapter && sv.playSec > 0 && !(sv.done && sv.done[chapter]));
    sv.chapter = chapter; sv.updated = Date.now(); persist();
    run.slot = slot; run.endShown = false;
    const go = () => resume ? (startGame(), applyResume(sv.cp)) : ((cd && cd.intro && !sv.introSeen) ? playIntro({ start: true }) : startGame());
    if (window.GAME_CTL) go();
    else if (window.REFUGIO_BOOT) window.REFUGIO_BOOT(go);   // v184: el juego 3D se carga ACÁ (con cartel de carga), no al abrir la página: el menú queda liviano
    else { toast('Cargando el juego…', 4000); loadWaiter = go; }
  }
  // v82: tras arrancar, la historia reconstruye el punto de control (espera a que esté lista, máx. 10 s; si falla, se juega desde el inicio)
  function applyResume(cp) {
    let tries = 0;
    const t = setInterval(() => {
      if (window.STORY_RESUME) { clearInterval(t); const ok = window.STORY_RESUME(cp); toast(ok ? 'Partida retomada · ' + (CP_NAMES[cp.id] || '') : 'No se pudo retomar el punto guardado: empezás desde el inicio', 4200); }
      else if (++tries > 100) clearInterval(t);
    }, 100);
  }
  // v142: un solo punto de entrada (index.html). Al pasar de capítulo la página nueva muestra una pantalla «tocá para continuar»
  // (el navegador exige un gesto para capturar el ratón) y arranca el capítulo directo, sin menú ni lista de historias.
  function autoStartChapter(g) {
    const cd0 = chapterDef(g.story || PAGE_STORY, g.chapter), ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(ellipse at 60% 40%,#3a0a12 0%,#0b0306 75%);color:#fff;font-family:Lilita One,Arial Black,sans-serif;text-align:center;cursor:pointer;letter-spacing:2px';
    ov.innerHTML = '<div style="font-size:15px;opacity:.7">REFUGIO YA</div><div style="font-size:44px">CAPÍTULO ' + g.chapter + (cd0 ? ' · ' + esc(String(cd0.title).toUpperCase()) : '') + '</div><div style="font-size:18px;color:#ffd27a;animation:none">TOCÁ, PRESIONÁ UNA TECLA O UN BOTÓN DEL MANDO PARA CONTINUAR</div>';
    document.body.appendChild(ov);
    let done = false;
    const go = () => { if (done) return; done = true; window.removeEventListener('keydown', go, true); ov.remove(); launch(g.slot, g.story || PAGE_STORY, g.chapter); };
    ov.addEventListener('click', go); ov.addEventListener('touchend', go); window.addEventListener('keydown', go, true);
    const pollPad = () => { if (done) return; const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const gp of pads) if (gp && gp.buttons.some((b) => b.pressed)) { go(); return; } requestAnimationFrame(pollPad); };
    pollPad();
  }
  // v139: tras cambiar de página de capítulo, el menú vuelve a la lista de historias de esa partida (un clic más, necesario para capturar el ratón)
  setTimeout(() => {
    try {
      const g = JSON.parse(sessionStorage.getItem('refugio.goto') || 'null'); sessionStorage.removeItem('refugio.goto');
      if (g && g.auto && saves[g.slot] && g.chapter === PAGE_N && (!g.story || g.story === PAGE_STORY)) { autoStartChapter(g); return; }
      if (g && saves[g.slot] && g.chapter === PAGE_N && (!g.story || g.story === PAGE_STORY)) { flow = { step: 'story', slot: g.slot, story: null }; renderPlay(); show('play'); toast('Capítulo ' + g.chapter + ' listo: tocá la historia para entrar.', 4200); }
    } catch (e) {}
  }, 300);
  if (!STORIES.length) { const ls0 = $('#loadState'); ls0.classList.add('err'); ls0.textContent = 'Falta dist/capitulos.js (o un capitulo.json tiene un error): abrí COMPILAR.bat y leé el mensaje; JUGAR_REFUGIO_YA.bat lo arma solo.'; }
  window.addEventListener('refugio:ready', () => {
    if (STORIES.length) { $('#loadState').textContent = ''; $('#loadState').classList.add('ok'); }
    if (loadWaiter) { const f = loadWaiter; loadWaiter = null; f(); }
  });
  setTimeout(() => {
    if (window.GAME_CTL || window.REFUGIO_BOOT) return;   // v184: con carga diferida, que GAME_CTL todavía no exista es lo normal
    const ls = $('#loadState');
    ls.classList.add('err');
    ls.textContent = typeof THREE === 'undefined' ? 'No se pudo cargar Three.js. Revisá tu conexión a internet y recargá la página.' : 'El juego tarda en cargar…';
  }, 6000);

  function startGame() {
    if (!window.GAME_CTL) { toast('Cargando el juego…'); return; }
    const pad = lastInput === 'pad';
    if (isTouch()) {
      try { const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); } catch (e) {}
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
    }
    run.active = true; inGame = true;
    if (window.GAME_CTL.isStarted()) window.GAME_CTL.resume({ pad }); else window.GAME_CTL.start({ pad });
    if (isTouch() || pad) hideMenu();      // con ratón se oculta al capturar el puntero (main.js)
  }
  let lockRetry = 0;
  function resumeGame() {
    $('#lockMsg').textContent = '';
    window.GAME_CTL.resume({ pad: lastInput === 'pad' });
    if (isTouch() || lastInput === 'pad') hideMenu();
  }

  // ============================================================
  //  Pausa, final de capítulo y salida
  // ============================================================
  function showPause(screenId) {
    inGame = true; stack.length = 0; if (!isOpen()) lockRetry = 0;
    menu.classList.add('ingame'); openMenu();
    if (run.active && !screenId) saveProgress(0);   // v82: pausar guarda la partida
    const sv = saves[run.slot];
    $('#pauseInfo').textContent = sv ? 'Partida ' + (run.slot + 1) + ' · Capítulo ' + sv.chapter + ' · ' + (sv.label || 'Inicio') + ' · ' + fmtTime(sv.playSec) + (sv.cp ? ' · Punto guardado: ' + (CP_NAMES[sv.cp.id] || sv.cp.id) : ' · Sin punto de control todavía (se guarda al salir de la bodega)') : '';
    show(screenId || 'pause', false);
    resetExit();
  }
  $('#btnResume').addEventListener('click', () => { Snd.blip(760); resumeGame(); });
  const btnExit = $('#btnExit'); let exitArmed = false, exitT = 0;
  function resetExit() { exitArmed = false; btnExit.textContent = 'GUARDAR Y SALIR AL MENÚ'; clearTimeout(exitT); }
  btnExit.addEventListener('click', () => {
    if (!exitArmed) { exitArmed = true; btnExit.textContent = '¿SEGURO? TOCÁ DE NUEVO'; exitT = setTimeout(resetExit, 3200); return; }
    saveProgress(0); location.reload();
  });
  $('#btnEndMenu').addEventListener('click', () => { saveProgress(0); location.reload(); });
  $('#btnEndStay').addEventListener('click', () => { Snd.blip(); show('pause', false); resumeGame(); });

  function saveProgress(addSec) {
    const sv = saves[run.slot]; if (!sv) return;
    sv.playSec += addSec;
    const cd = chapterDef(sv.story, sv.chapter) || { phases: {}, phaseOrder: [] };
    const lb = cd.phases[window.STORY_PHASE]; if (lb && !(sv.done && sv.done[sv.chapter])) sv.label = lb;
    // v139: avance dentro del capítulo (para el % de la historia) y capítulo 1 completado al llegar a la escena final
    if (!(sv.done && sv.done[sv.chapter])) {
      let f = typeof window.STORY_PROGRESS === 'number' ? window.STORY_PROGRESS : (cd.phaseOrder.length > 1 ? cd.phaseOrder.indexOf(window.STORY_PHASE) / (cd.phaseOrder.length - 1) : 0);
      if (f >= 0) { sv.frac = sv.frac || {}; sv.frac[sv.chapter] = Math.max(sv.frac[sv.chapter] || 0, Math.min(0.99, f)); }
      if (cd.doneAtPhase && window.STORY_PHASE === cd.doneAtPhase) { sv.done = sv.done || {}; sv.done[sv.chapter] = { ending: (window.GAME && window.GAME.decision) || 'keep', at: Date.now() }; }
    }
    const cp = window.STORY_CP; if (cp && !(sv.done && sv.done[sv.chapter])) { sv.cp = { id: cp.id, mag: cp.mag, reserve: cp.reserve }; }   // v82: punto de control + munición
    sv.updated = Date.now(); persist();
  }
  // autoguardado cada 5 s mientras se juega
  setInterval(() => { if (run.active && !isOpen() && !document.hidden) saveProgress(5); }, 5000);
  window.addEventListener('pagehide', () => { if (run.active && !isOpen()) saveProgress(0); });

  // fin de capítulo: lo detectamos cuando story.js cambia el objetivo a «FIN DEL CAPÍTULO…»
  const objEl = $('#objectiveText');
  if (objEl) new MutationObserver(() => {
    if (!run.active || run.endShown || !/^FIN DEL CAP/i.test(objEl.textContent)) return;
    run.endShown = true;
    const sv = saves[run.slot]; if (!sv) return;
    const ending = window.GAME && window.GAME.decision;
    sv.done = sv.done || {}; sv.done[sv.chapter] = { ending: ending || 'keep', at: Date.now() };
    sv.label = 'Final'; saveProgress(0);
    const cdEnd = chapterDef(sv.story, sv.chapter);
    setTimeout(showEnd, cdEnd && cdEnd.end ? cdEnd.end.delayMs : 700);
  }).observe(objEl, { childList: true, characterData: true, subtree: true });

  function showEnd() {
    const sv = saves[run.slot]; if (!sv) return;
    const d = sv.done[sv.chapter], st = storyOf(sv.story), ch = st.chapters.find((c) => c.n === sv.chapter);
    { const nxt = readyChapters(st).filter((c) => c.n > sv.chapter).sort((a, b) => a.n - b.n)[0];
      if (nxt) { saveProgress(0); launch(run.slot, sv.story, nxt.n); return; } }   // v142: el cap. 1 pasa solo al cap. 2
    $('#endNum').textContent = sv.chapter; $('#endTitle').textContent = (ch ? ch.title : '').toUpperCase();
    $('#endText').textContent = (ch && ch.endings && ch.endings[d.ending]) || '';
    const fin = (ch && ch.end) || { stats: [], canStay: false };
    $('#endStats').innerHTML = '<span><b>' + fmtTime(sv.playSec) + '</b>jugados</span>' + fin.stats.map((x) => '<span><b>' + esc((x.valores && x.valores[d.ending]) || x.otro || '') + '</b>' + esc(x.etiqueta) + '</span>').join('');
    { const stay = $('#btnEndStay'); if (stay) stay.style.display = fin.canStay ? '' : 'none'; }
    if (window.GAME_CTL) window.GAME_CTL.pause('end'); else showPause('end');
  }

  // aviso cuando el navegador no deja capturar el ratón
  window.MENU = {
    isOpen, hide: hideMenu, showPause,
    resume() { if (isOpen() && current === 'pause') resumeGame(); },   // v81: la tecla P también cierra la pausa
    lockFailed() {
      $('#lockMsg').textContent = 'No se pudo capturar el ratón. Esperá un segundo y tocá CONTINUAR.'; if (!isOpen()) showPause();
      // v76: Chrome rechaza el pedido si llega justo después de soltar con Esc: un solo reintento automático
      if (lockRetry < 1 && current === 'pause') { lockRetry++; setTimeout(() => { if (isOpen() && current === 'pause' && lastInput !== 'pad') resumeGame(); }, 1300); }
    },
  };

