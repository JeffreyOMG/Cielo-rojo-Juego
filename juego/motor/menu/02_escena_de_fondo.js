// ═══ MOTOR · menu · 02/06 ═══ contiene: seed, mk, g, w, st, s, menu, current ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // ============================================================
  //  Escena de fondo: el refugio bajo la tormenta (motor/escena.js: SVG + lluvia, sin imágenes)
  // ============================================================
  if (window.REFUGIO_SCENE) window.REFUGIO_SCENE.mount($('.scene'));

  // ============================================================
  //  Pantallas
  // ============================================================
  const menu = $('#menu');
  let current = 'title', inGame = false, lastInput = 'mouse', openedAt = performance.now();
  const stack = [];
  const SCREEN_HANDLERS = {};
  const isOpen = () => !menu.classList.contains('closed');
  const toastEl = $('#menuToast');
  let toastT = 0;
  const toast = (msg, ms = 2600) => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms); };

  const focusables = () => $$('.screen.active .mItem, .screen.active .titleStart, .screen.active .btn:not([disabled]):not([hidden]), .screen.active .storyCard:not([disabled]), .screen.active .toggle, .screen.active .seg button, .screen.active input[type=range]').filter((el) => el.offsetParent !== null);
  const focusFirst = () => { if (isTouch()) return; const f = focusables(); if (f.length) f[0].focus({ preventScroll: true }); };
  const moveFocus = (d) => {
    const f = focusables(); if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    const n = f[(i < 0 ? (d > 0 ? 0 : f.length - 1) : (i + d + f.length) % f.length)];
    n.focus({ preventScroll: false }); Snd.blip(520, 0.03, 0.02);
  };
  // v59: navegación por dirección (los tickets de partida están en columnas): busca el control más cercano hacia donde apunta la cruceta;
  // si no hay ninguno en esa dirección, sigue en orden como antes
  const navFocus = (dir) => {
    const f = focusables(); if (!f.length) return;
    const cur = f.indexOf(document.activeElement);
    const lin = (dir === 'up' || dir === 'left') ? -1 : 1;
    if (cur < 0) return moveFocus(lin);
    const best = window.INPUT.pickDir(f.map((el) => el.getBoundingClientRect()), cur, dir);
    if (best >= 0) { f[best].focus({ preventScroll: false }); Snd.blip(520, 0.03, 0.02); } else moveFocus(lin);
  };
  // en JUGAR el foco empieza en lo útil (CONTINUAR / NUEVA PARTIDA / primera historia / primer capítulo), no en VOLVER
  function focusPlayBody() {
    if (isTouch()) return;
    const f = focusables(), inBody = f.filter((el) => body.contains(el));
    const t = inBody[0] || f[0]; if (t) t.focus({ preventScroll: true });
  }
  // v80: al volver (B / Esc) el foco regresa al botón desde el que se entró (AJUSTES, CONTROLES, JUGAR…), no al primero
  const lastFocus = {};
  const restoreFocus = (id, push) => {
    const el = !push && lastFocus[id];
    if (el && el.isConnected && el.offsetParent !== null && !el.disabled) el.focus({ preventScroll: true }); else focusFirst();
  };
  function show(id, push = true) {
    if (document.activeElement && document.activeElement !== document.body) lastFocus[current] = document.activeElement;
    if (push && current !== id) stack.push(current);
    current = id; menu.classList.toggle('sub', id !== 'home' && id !== 'title'); menu.classList.toggle('stMode', id === 'settings'); menu.dataset.scene = id === 'settings' ? 'settings' : id === 'title' ? 'title' : 'home';
    $$('.screen').forEach((s) => s.classList.toggle('active', s.id === 's-' + id));
    const sc = $('#s-' + id); if (sc) sc.scrollTop = 0;
    setTimeout(id === 'play' ? focusPlayBody : () => restoreFocus(id, push), 30);
    renderHints();
  }
  function back() {
    if (!isOpen()) return;
    if (current === 'play') return playBack();
    const prev = stack.pop();
    if (prev) show(prev, false);
    else if (current === 'pause') resumeGame();
  }
  const openSettings = (tab) => { show('settings'); window.dispatchEvent(new CustomEvent('refugio:openSettings', { detail: { tab } })); };
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { Snd.blip(); if (b.dataset.go === 'controls') openSettings(0); else if (b.dataset.go === 'settings') openSettings(3); else show(b.dataset.go); }));
  $$('[data-back]').forEach((b) => b.addEventListener('click', () => { Snd.blip(420); back(); }));
  menu.addEventListener('pointerenter', () => {}, { once: true });
  document.addEventListener('pointerdown', () => { setLast('mouse'); });
  document.addEventListener('keydown', () => { setLast('key'); });
  window.addEventListener('refugio:device', (e) => { try { setLast(e.detail === 'pad' ? 'pad' : e.detail === 'touch' ? 'mouse' : 'key'); } catch (err) {} });   // v80: mismo dispositivo que el resto del juego

