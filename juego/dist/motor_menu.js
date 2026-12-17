// menu.js — menú principal, partidas guardadas, historias y capítulos, intro, pausa y ajustes.
// No depende de Three.js: el menú funciona mientras el juego carga. main.js expone window.GAME_CTL.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isTouch = () => !!(window.TOUCH && window.TOUCH.enabled);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ============================================================
  //  Catálogo de historias y capítulos: lo genera build.py (dist/capitulos.js) desde el capitulo.json de cada capítulo.
  //  El motor NO tiene ningún capítulo escrito acá: para agregar uno se crea su carpeta con su capitulo.json y listo.
  // ============================================================
  const STORIES = Array.isArray(window.REFUGIO_CAPS) ? window.REFUGIO_CAPS : [];
  const PAGE_STORY = window.REFUGIO_PAGE_STORY || (STORIES[0] && STORIES[0].id), PAGE_N = window.REFUGIO_PAGE_CHAPTER || 1;   // qué capítulo carga ESTA página
  const chapterDef = (storyId, n) => { const st = STORIES.find((s) => s.id === storyId); return (st && st.chapters.find((c) => c.n === n)) || null; };
  const CP_NAMES = (() => { const m = {}; STORIES.forEach((st) => st.chapters.forEach((c) => Object.assign(m, c.checkpoints || {}))); return m; })();   // nombres de los puntos de control de todos los capítulos

  // ============================================================
  //  Almacenamiento local (partidas y ajustes)
  // ============================================================
  const KEY_SAVES = 'refugio.saves.v1', KEY_SET = 'refugio.settings.v1';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  let saves = store.get(KEY_SAVES, [null, null, null]);
  if (!Array.isArray(saves) || saves.length !== 3) saves = [null, null, null];
  const persist = () => store.set(KEY_SAVES, saves);
  const storyOf = (id) => STORIES.find((s) => s.id === id);
  const newSave = (story) => ({ story, chapter: 1, done: {}, label: null, playSec: 0, created: Date.now(), updated: Date.now(), introSeen: false });
  const lastSaveIndex = () => {
    let best = -1;
    saves.forEach((s, i) => { if (s && (best < 0 || (s.updated || 0) > (saves[best].updated || 0))) best = i; });
    return best;
  };
  const fmtTime = (sec) => {
    sec = Math.floor(sec || 0);
    if (sec < 60) return 'menos de 1 min';
    const m = Math.floor(sec / 60), h = Math.floor(m / 60);
    return h ? h + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min';
  };
  const fmtDate = (ts) => { try { return new Date(ts).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' }) + ' · ' + new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- ajustes ----
  const S = Object.assign({ subs: true, quality: isTouch() ? 'low' : 'medium', sens: 1, ui: 1, vib: true, scale: 100, draw: isTouch() ? 0 : 1, blur: isTouch() ? 0 : 1, rtx: isTouch() ? 0 : 1, npcs: isTouch() ? 0 : 1, outline: true, fps: 0, showFps: false, res: 0, vMaster: 100, vMusic: 50, vSfx: 80, vVoice: 100, muteBg: true }, store.get(KEY_SET, {}));
  if (!isTouch() && !S.hq138) { S.quality = 'high'; S.scale = 100; S.hq138 = true; }   // v138: en PC la calidad Alta (nítida) pasa a ser la de siempre; solo se fuerza una vez
  window.REFUGIO_SETTINGS = S;
  // v139 · AUDIO: volumen general + silencio en segundo plano. Cada AudioContext del juego se «envuelve»: su `destination` pasa a ser un GainNode maestro que va a la salida real,
  //   así TODO lo que se conecte a ctx.destination (menú, tonos, música, efectos) queda bajo el volumen general sin tocar cada sonido. Las voces (mp3) usan voiceVol().
  window.REFUGIO_AUDIO = (() => {
    const list = [], hooks = []; let bg = false, tctx = null;
    const lvl = (k, d) => Math.max(0, Math.min(100, S[k] == null ? d : S[k])) / 100;
    const master = () => ((bg && S.muteBg !== false) ? 0 : Math.pow(lvl('vMaster', 100), 2));   // curva cuadrática: el volumen se siente más parejo
    const refresh = () => {
      list.forEach((o) => { try { o.mg.gain.setTargetAtTime(master(), o.ctx.currentTime, 0.03); } catch (e) { o.mg.gain.value = master(); } });
      hooks.forEach((f) => { try { f(); } catch (e) {} });
    };
    const wrap = (ctx) => {
      if (!ctx || ctx.__wrapped) return ctx;
      try { const real = ctx.destination, mg = ctx.createGain(); mg.gain.value = master(); mg.connect(real); Object.defineProperty(ctx, 'destination', { value: mg, configurable: true }); ctx.__wrapped = true; list.push({ mg, ctx }); } catch (e) {}
      return ctx;
    };
    const AC = () => window.AudioContext || window.webkitAudioContext;
    const api = {
      wrap, refresh, hooks, master,
      voiceVol: () => Math.min(1, master() * lvl('vVoice', 100)),                 // las voces son mp3 (no pasan por WebAudio)
      test() {                                                                     // acorde corto con el volumen general y el de efectos
        try {
          if (!tctx) tctx = wrap(new (AC())()); if (tctx.state === 'suspended') tctx.resume();
          const t = tctx.currentTime, k = Math.max(0.05, lvl('vSfx', 80) / 0.8);
          [[523.25, 0], [659.25, 0.14], [783.99, 0.28]].forEach(([f, d]) => {
            const o = tctx.createOscillator(), g = tctx.createGain(); o.type = 'triangle'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.14 * k, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.55);
            o.connect(g); g.connect(tctx.destination); o.start(t + d); o.stop(t + d + 0.6);
          });
        } catch (e) {}
      },
      testVoice() { try { const a = new Audio('assets/voz/fede_01.mp3'); a.volume = api.voiceVol(); a.play().catch(() => {}); } catch (e) {} },
    };
    window.addEventListener('refugio:settings', refresh);
    document.addEventListener('visibilitychange', () => { bg = document.hidden; refresh(); });
    window.addEventListener('blur', () => { bg = true; refresh(); });
    window.addEventListener('focus', () => { bg = document.hidden; refresh(); });
    return api;
  })();
  const applySettings = () => {
    document.documentElement.style.setProperty('--ts', S.ui);
    store.set(KEY_SET, S);
    window.dispatchEvent(new CustomEvent('refugio:settings', { detail: S }));
  };

  // ============================================================
  //  Sonido del menú (generado, sin archivos)
  // ============================================================
  const Snd = (() => {
    let ctx = null, droneNodes = null;
    const c = () => { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); window.REFUGIO_AUDIO.wrap(ctx); } if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} return ctx; };
    const blip = (f = 640, d = 0.05, v = 0.028, type = 'square') => {
      const a = c(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime + d);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
    };
    const noise = (dur, freq, vol) => {
      const a = c(); if (!a) return null;
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = a.createBufferSource(); src.buffer = buf;
      const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
      const g = a.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(a.destination); src.start();
      return { stop() { try { src.stop(); } catch (e) {} } };
    };
    const drone = (on) => {
      const a = c(); if (!a) return;
      if (on && !droneNodes) {
        const g = a.createGain(); g.gain.value = 0; g.connect(a.destination);
        const o1 = a.createOscillator(), o2 = a.createOscillator();
        o1.type = 'sine'; o1.frequency.value = 55; o2.type = 'sine'; o2.frequency.value = 55.7;
        o1.connect(g); o2.connect(g); o1.start(); o2.start();
        g.gain.linearRampToValueAtTime(0.05, a.currentTime + 2.5);
        droneNodes = { g, o1, o2 };
      } else if (!on && droneNodes) {
        const n = droneNodes; droneNodes = null;
        n.g.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.8);
        setTimeout(() => { try { n.o1.stop(); n.o2.stop(); } catch (e) {} }, 900);
      }
    };
    const thud = () => { blip(48, 0.9, 0.16, 'sine'); blip(96, 0.4, 0.06, 'triangle'); };
    return { c, blip, noise, drone, thud };
  })();
  ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => Snd.c(), { once: true }));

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
  // v139 · el menú ya NO pide capítulo: se elige partida e historia y JUGAR entra al capítulo que toca. Se muestra el % de la historia.
  const readyChapters = (st) => st.chapters.filter((c) => c.ready);
  function nextChapter(sv, st) {
    const rc = readyChapters(st); if (!rc.length) return 1;
    const left = rc.find((c) => !(sv && sv.done && sv.done[c.n]));
    return left ? left.n : rc[0].n;                                // historia completa: vuelve a empezar por el 1
  }
  function chapFrac(sv, n) {
    if (sv.done && sv.done[n]) return 1;
    const f = sv.frac && sv.frac[n]; return typeof f === 'number' ? Math.max(0, Math.min(0.99, f)) : 0;
  }
  function storyPct(sv, st) {
    const rc = readyChapters(st); if (!sv || !rc.length) return 0;
    return Math.min(100, Math.round(rc.reduce((s, c) => s + chapFrac(sv, c.n), 0) / rc.length * 100));
  }
  const pctBar = (p) => '<span class="pctBar" style="display:block;height:8px;border-radius:5px;background:#0003;overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:' + p + '%;background:#27e585"></i></span>';
  function ticketHTML(sv, i) {
    const n = String(i + 1).padStart(2, '0');
    if (!sv) return '<div class="ticketWrap"><article class="ticket empty"><header><span>TICKET Nº ' + n + '</span><span>PARTIDA ' + (i + 1) + '</span></header><div class="tBody"><p class="tBig">— VACÍA —</p><p class="tSmall">Sin cobrar todavía.</p></div><footer><button class="btn green" data-act="new" data-i="' + i + '">NUEVA PARTIDA</button></footer></article></div>';
    const st = storyOf(sv.story) || { title: sv.story, chapters: [] }, p = storyPct(sv, st);
    return '<div class="ticketWrap"><article class="ticket"><header><span>TICKET Nº ' + n + '</span><span>' + esc(fmtDate(sv.updated)) + '</span></header>' +
      '<div class="tBody"><p class="tBig">' + esc(st.title) + '</p><p class="tLine"><span>Historia completada</span><b>' + p + ' %</b></p>' + pctBar(p) +
      '<p class="tLine"><span>Último punto</span><b>' + esc(sv.label || 'Inicio') + '</b></p><p class="tLine"><span>Tiempo jugado</span><b>' + fmtTime(sv.playSec) + '</b></p></div>' +
      '<footer><button class="btn green" data-act="cont" data-i="' + i + '">' + (p >= 100 ? 'JUGAR DE NUEVO' : 'CONTINUAR') + '</button><div class="btnRow"><button class="btn dark" data-act="del" data-i="' + i + '" aria-label="Borrar partida">🗑</button></div></footer></article></div>';
  }
  function storyHTML(st) {
    const sv = saves[flow.slot], mine = sv && sv.story === st.id, p = mine ? storyPct(sv, st) : 0;
    if (st.locked) return '<button class="storyCard locked" disabled><span class="sTag">' + esc(st.tag) + '</span><b class="sTitle">' + esc(st.title) + '</b><span class="sBlurb">' + esc(st.blurb) + '</span><i class="lock">🔒</i></button>';
    return '<button class="storyCard" data-act="story" data-id="' + st.id + '"><span class="sTag">' + esc(st.tag) + '</span><b class="sTitle">' + esc(st.title) + '</b><span class="sBlurb">' + esc(st.blurb) + '</span>' +
      '<span class="sGo">' + (mine ? 'Completada ' + p + ' % · ' + (p >= 100 ? 'JUGAR DE NUEVO' : 'JUGAR') : 'JUGAR') + ' ▸</span>' + (mine ? pctBar(p) : '') + '</button>';
  }
  function chaptersHTML() {
    const st = storyOf(flow.story), sv = saves[flow.slot];
    let html = '<p class="hintLine"><b>' + esc(st.title) + '</b> · partida ' + (flow.slot + 1) + '</p><div class="chapters">';
    st.chapters.forEach((c) => {
      const done = sv && sv.done && sv.done[c.n], unlocked = c.n === st.chapters[0].n || (sv && sv.done && sv.done[c.n - 1]) || (sv && sv.chapter >= c.n);
      const can = c.ready && unlocked;
      let chip = '<span class="chip new">NUEVO</span>';
      if (!c.ready) chip = '<span class="chip soon">PRÓXIMAMENTE</span>';
      else if (done) chip = '<span class="chip ok">✓ COMPLETADO</span>';
      else if (sv && sv.chapter === c.n && sv.playSec > 0) chip = '<span class="chip go">EN CURSO</span>';
      html += '<article class="chapter' + (can ? '' : ' locked') + '"><div class="cNum">' + c.n + '</div><div class="cInfo"><b>' + esc(c.title) + '</b><span>' + esc(c.sub) + '</span>' +
        (done && c.endings && c.endings[done.ending] ? '<em>Final: ' + esc(c.endings[done.ending]) + '</em>' : '') + '</div>' + chip +
        (can ? '<button class="btn green" data-act="chapter" data-n="' + c.n + '">' + (done ? 'REJUGAR' : (sv && sv.playSec > 0 && sv.chapter === c.n ? 'CONTINUAR' : 'EMPEZAR')) + '</button>' : '<button class="btn dark" disabled>' + (c.ready ? '🔒' : '—') + '</button>') + '</article>';
    });
    return html + '</div>';
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    Snd.blip(700);
    const act = b.dataset.act, i = +b.dataset.i;
    if (act === 'new') { flow = { step: 'story', slot: i, story: null }; renderPlay(); }
    else if (act === 'cont') { const s0 = saves[i], st0 = storyOf(s0.story); launch(i, s0.story, st0 ? nextChapter(s0, st0) : s0.chapter); }
    else if (act === 'chapters') { flow = { step: 'chapter', slot: i, story: saves[i].story }; renderPlay(); }
    else if (act === 'del') {
      b.dataset.act = 'delok'; b.textContent = '¿BORRAR?'; b.classList.remove('dark'); b.classList.add('red');
      setTimeout(() => { if (b.isConnected && b.dataset.act === 'delok') { b.dataset.act = 'del'; b.textContent = '🗑'; b.classList.remove('red'); b.classList.add('dark'); } }, 3000);
      return;
    } else if (act === 'delok') { saves[i] = null; persist(); renderPlay(); refreshHome(); toast('Partida ' + (i + 1) + ' borrada.'); }
    else if (act === 'story') { const sv0 = saves[flow.slot], st0 = storyOf(b.dataset.id); launch(flow.slot, b.dataset.id, (sv0 && sv0.story === b.dataset.id && st0) ? nextChapter(sv0, st0) : 1); }
    else if (act === 'chapter') launch(flow.slot, flow.story, +b.dataset.n);
    if (current === 'play') setTimeout(focusPlayBody, 30);
  });
  function playBack() {
    Snd.blip(420);
    if (flow.step === 'chapter') { flow.step = saves[flow.slot] ? 'slot' : 'story'; if (!saves[flow.slot]) flow.story = null; renderPlay(); focusPlayBody(); }
    else if (flow.step === 'story') { flow = { step: 'slot', slot: null, story: null }; renderPlay(); focusPlayBody(); }
    else { const prev = stack.pop(); show(prev || 'home', false); }
  }
  $('#playBack').addEventListener('click', playBack);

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
