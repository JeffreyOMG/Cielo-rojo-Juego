// ═══ MOTOR · menu · 06/06 ═══ contiene: intro, introToken, setMood, playIntro, T, line, p, n ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // ============================================================
  //  AJUSTES: la pantalla vive en settings.js; acá solo se exponen las funciones
  // ============================================================
  applySettings();

  // ============================================================
  //  INTRO (cinemática de texto, se puede saltar)
  // ============================================================
  const intro = $('#intro'), stage = $('#introStage'), introReady = $('#introReady');
  let introToken = 0, introState = 'off', introMode = { start: true };
  const setMood = (m) => { intro.className = 'intro ' + m; };

  async function playIntro(mode) {
    introMode = mode; const my = ++introToken, alive = () => my === introToken;
    introState = 'playing';
    intro.hidden = false; hideMenu(); setMood('m-black');
    introReady.textContent = ''; stage.innerHTML = '';
    Snd.drone(true);
    const T = (ms) => wait(ms).then(alive);
    const line = async (html, hold, cls) => {
      if (!alive()) return false;
      stage.innerHTML = '<p class="introLine ' + (cls || '') + '">' + html + '</p>';
      const p = stage.firstChild; void p.offsetWidth; p.classList.add('in');
      if (!(await T(hold))) return false;
      p.classList.remove('in');
      return T(900);
    };
    try {
      await T(500) && setMood('m-day');
      intro.classList.add('showClock');
      if (!(await T(3200))) return;
      intro.classList.remove('showClock');
      if (!(await T(700))) return;
      if (!(await line('Un día como cualquier otro.', 2600))) return;
      if (!(await line('Turno mañana. Caja&nbsp;3, como siempre.', 2800))) return;
      if (!(await line('Benja todavía estaba desayunando cuando salí de casa.', 3200))) return;
      setMood('m-red');
      const n = Snd.noise(3, 1800, 0.05);
      if (!(await line('—…se solicita a la población…', 2000, 'radio'))) { n && n.stop(); return; }
      n && n.stop();
      if (!(await T(900))) return;
      if (!(await line('La radio del colectivo se cortó. Seguro era la antena.', 3200))) return;
      Snd.thud(); await introEnd(true);
    } catch (e) { introEnd(false); }
  }
  async function introEnd(withThud) {
    const my = introToken;
    setMood('m-title'); stage.innerHTML = '';
    intro.classList.remove('showClock');
    if (withThud === false) Snd.thud();
    await wait(1800);
    if (my !== introToken) return;
    introState = 'ready';
    introReady.textContent = introMode.start ? (isTouch() ? '▸ TOCÁ PARA COMENZAR' : lastInput === 'pad' ? '▸ PULSÁ A PARA COMENZAR' : '▸ HACÉ CLIC PARA COMENZAR') : (isTouch() ? '▸ TOCÁ PARA VOLVER' : '▸ HACÉ CLIC PARA VOLVER');
  }
  function skipIntro() {
    if (introState === 'playing') { introToken++; Snd.noise(0.01, 1000, 0); introEnd(false); }
  }
  function confirmIntro() {
    if (introState !== 'ready') return;
    introState = 'off'; introToken++;
    const sv = saves[run.slot];
    if (introMode.start && sv) { sv.introSeen = true; persist(); }
    Snd.drone(false); intro.hidden = true;
    if (introMode.start) startGame(); else openMenu();
  }
  $('#introSkip').addEventListener('click', (e) => { e.stopPropagation(); skipIntro(); });
  intro.addEventListener('click', () => { if (introState === 'ready') confirmIntro(); });

  // ============================================================
  //  Teclado y mando dentro del menú
  // ============================================================
  document.addEventListener('keydown', (e) => {
    if (!intro.hidden) {
      if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); introState === 'ready' ? confirmIntro() : skipIntro(); }
      return;
    }
    if (!isOpen()) return;
    if (window.INPUT && window.INPUT.capturing) return;
    const H = SCREEN_HANDLERS[current]; if (H && H.key && H.key(e)) return;
    const t = document.activeElement;
    if (e.code === 'Escape') { e.preventDefault(); back(); }
    else if (e.code === 'KeyP' && current === 'pause') { e.preventDefault(); resumeGame(); }
    else if (e.code === 'ArrowDown') { e.preventDefault(); navFocus('down'); }
    else if (e.code === 'ArrowRight' && !(t && t.type === 'range')) { e.preventDefault(); navFocus('right'); }
    else if (e.code === 'ArrowUp') { e.preventDefault(); navFocus('up'); }
    else if (e.code === 'ArrowLeft' && !(t && t.type === 'range')) { e.preventDefault(); navFocus('left'); }
  });
  let prevPad = {}, padHold = {};
  const REP_DIR = ['up', 'down', 'left', 'right'];
  (function padLoop() {
    requestAnimationFrame(padLoop);
    const gp = window.INPUT ? window.INPUT.connectedPad() : null;
    if (!gp) { prevPad = {}; padHold = {}; return; }
    const b = (i) => window.INPUT.padOn(gp, i), ax = gp.axes || [];   // v81: botones consumidos no cuentan
    if (window.INPUT && window.INPUT.capturing) { prevPad = {}; return; }
    const now = { a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), start: b(9) || b(8), up: b(12) || ax[1] < -0.6, down: b(13) || ax[1] > 0.6, left: b(14) || ax[0] < -0.6, right: b(15) || ax[0] > 0.6 };
    const tNow = performance.now();
    // mantener la cruceta / el stick repite el movimiento (medio segundo de espera y después ~9 veces por segundo)
    const edge = (k) => {
      if (!now[k]) { padHold[k] = 0; return false; }
      if (!prevPad[k]) { padHold[k] = tNow + 450; return true; }
      if (REP_DIR.includes(k) && tNow >= padHold[k]) { padHold[k] = tNow + 110; return true; }
      return false;
    };
    if (Object.values(now).some(Boolean)) setLast('pad');
    if (!intro.hidden) { if (edge('a') || edge('start')) introState === 'ready' ? confirmIntro() : skipIntro(); if (edge('b')) skipIntro(); }
    else if (isOpen() && performance.now() - openedAt > 350 && SCREEN_HANDLERS[current] && SCREEN_HANDLERS[current].pad) {
      SCREEN_HANDLERS[current].pad(edge, now);
    }
    else if (isOpen() && performance.now() - openedAt > 350) {
      const t = document.activeElement, rng = t && t.type === 'range';
      if (edge('a')) { if (t && t !== document.body) t.click(); }
      if (edge('b')) back();
      if (edge('start') && current === 'pause') resumeGame();
      const eU = edge('up'), eD = edge('down'), eL = edge('left'), eR = edge('right');   // una sola lectura por cuadro (la repetición se consume al leer)
      if (eU) navFocus('up');
      if (eD) navFocus('down');
      if (!rng && eL) navFocus('left');
      if (!rng && eR) navFocus('right');
      if (rng && (eL || eR)) { t.value = +t.value + (eR ? 1 : -1) * +t.step; t.dispatchEvent(new Event('input')); }
    }
    prevPad = now;
  })();

  // ---- API para settings.js ----
  window.MENU_API = {
    handlers: SCREEN_HANDLERS, S, apply: applySettings, blip: Snd.blip, toast, isOpen, back, show,
    current: () => current, lastInput: () => lastInput, setLast, isTouch, playIntro: (m) => playIntro(m), renderHints, hooks,
  };
  refreshHome(); renderHints();
  setTimeout(focusFirst, 200);
})();
