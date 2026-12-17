// arranque.js (v184) — CARGA DIFERIDA del juego 3D, para que el menú vuele.
//
// ANTES: al abrir la página se descargaban, parseaban y ejecutaban ~2 MB de JS (three.js, mundo, personajes, trama...) y se CONSTRUÍA
//        el mundo 3D entero (+ precalentado de shaders) MIENTRAS el menú estaba en pantalla → título, menú y ajustes se trababan.
// AHORA: la página solo carga el menú (liviano). Los scripts del juego quedan en el HTML como <script type="refugio/lazy" src="...">
//        (el navegador no los toca) y este archivo los carga, EN ORDEN, recién al elegir JUGAR. Mientras tanto, y solo cuando el navegador
//        está libre, se «pre-descargan» a la caché (solo red: no se interpreta nada, así que no trae trabas).
//
// API:  REFUGIO_BOOT(cb)   carga el juego (si hace falta) con un cartel de carga y llama a cb() cuando está listo para jugar.
//       REFUGIO_BOOT.busy() true mientras el cartel está en pantalla (el menú ignora clics repetidos).
// Eventos que usa: «refugio:ready» (lo lanza main al terminar de construir el mundo) y «refugio:warm» (lo lanza el bucle tras el precalentado).
(() => {
  'use strict';
  if (window.REFUGIO_BOOT) return;
  const lazy = () => Array.prototype.slice.call(document.querySelectorAll('script[type="refugio/lazy"]'));
  const WARM_MAX = 4500, READY_MAX = 90000;   // esperas máximas (ms): precalentado y construcción del mundo

  let state = 'idle';            // idle | loading | ready | error
  let pending = null, ov = null, done = 0, total = 0, warmed = false, readyFired = false, timer = 0, gestureOff = null, lastEnd = -1e9;
  let resolveScripts = null;
  // main (motor/main/01_controles.js) espera a esta promesa antes de construir el mundo: así NUNCA arranca antes de que se hayan ejecutado
  // todos los scripts (trama, vitals...), igual que cuando el HTML los cargaba en orden.
  window.REFUGIO_SCRIPTS_DONE = new Promise((r) => { resolveScripts = r; });

  const $ = (s, r) => (r || document).querySelector(s);
  const bootBusy = () => !!ov && !ov.el.hidden;

  // ---------------------------------------------------------------- cartel de carga
  function mkOverlay() {
    if (ov) return ov;
    const host = document.getElementById('menu') || document.body;
    const el = document.createElement('div');
    el.className = 'bootOv'; el.id = 'bootOv'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="bootBox">' +
      '<img class="bootLogo" src="assets/menu/logo.webp" alt="" draggable="false" onerror="this.remove()">' +
      '<h2 class="bootTitle">CARGANDO</h2>' +
      '<div class="bootBar" aria-hidden="true"><i></i></div>' +
      '<p class="bootTxt" id="bootTxt">Preparando…</p>' +
      '<p class="bootGo" id="bootGo" hidden></p>' +
      '<div class="bootBtns" hidden><button class="btn" type="button" data-boot="retry">REINTENTAR</button><button class="btn dark" type="button" data-boot="back">VOLVER AL MENÚ</button></div>' +
      '<p class="bootEsc">Esc · cancelar</p>' +
      '</div>';
    host.appendChild(el);
    ov = { el, txt: $('#bootTxt', el), go: $('#bootGo', el), btns: $('.bootBtns', el), bar: $('.bootBar', el), title: $('.bootTitle', el), esc: $('.bootEsc', el) };
    el.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-boot]'); if (!b) return;
      if (b.dataset.boot === 'retry') retry(); else cancel();
    });
    return ov;
  }
  const say = (t) => { if (ov) ov.txt.textContent = t; };
  function show() {
    mkOverlay(); ov.el.hidden = false; ov.el.classList.remove('err', 'ok');
    ov.title.textContent = 'CARGANDO'; ov.go.hidden = true; ov.btns.hidden = true; ov.bar.hidden = false; ov.esc.hidden = false;
    document.addEventListener('keydown', guard, true);
  }
  function hide() {
    lastEnd = performance.now();
    if (ov) ov.el.hidden = true;
    document.removeEventListener('keydown', guard, true);
    if (gestureOff) { gestureOff(); gestureOff = null; }
  }
  // mientras el cartel está, el menú de atrás no reacciona al teclado; Esc cancela
  function guard(e) {
    if (!bootBusy() || (gestureOff && e.code !== 'Escape')) return;   // en «LISTO» cualquier tecla entra (la maneja el gesto)
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
  }
  function cancel() {            // el juego sigue cargándose en segundo plano, pero no arranca solo
    pending = null; hide();
  }
  function fail(msg) {
    state = 'error'; clearTimeout(timer);
    show(); ov.el.classList.add('err'); ov.title.textContent = 'NO SE PUDO CARGAR'; ov.bar.hidden = true; ov.esc.hidden = true; ov.btns.hidden = false;
    say(msg);
  }
  function retry() {
    lazy().forEach((s) => { if (s.dataset.fail) delete s.dataset.fail; });
    state = 'idle'; start();
  }

  // ---------------------------------------------------------------- carga
  function start() {
    state = 'loading'; warmed = false; readyFired = false;
    const list = lazy().filter((s) => !s.dataset.done);
    total = lazy().length; done = total - list.length;
    show(); say('Descargando el juego… ' + done + '/' + total);
    clearTimeout(timer); timer = setTimeout(() => { if (state === 'loading') fail('El juego tarda demasiado en cargar. Revisá tu conexión y reintentá.'); }, READY_MAX);
    if (!list.length) { scriptsDone(); return; }
    // dejamos que el navegador DIBUJE el cartel antes de empezar el trabajo pesado
    requestAnimationFrame(() => setTimeout(() => inject(list), 50));
  }
  function inject(list) {
    let failed = false;
    list.forEach((old) => {
      const s = document.createElement('script');
      s.async = false;                         // se descargan en paralelo pero se EJECUTAN en el orden del HTML
      s.src = old.getAttribute('src');
      s.onload = () => { old.dataset.done = '1'; done++; if (state === 'loading') say('Descargando el juego… ' + done + '/' + total); if (done >= total && !failed) scriptsDone(); };
      s.onerror = () => {
        if (failed) return; failed = true; old.dataset.fail = '1';
        const u = String(old.getAttribute('src') || '');
        fail(/three/i.test(u) ? 'No se pudo cargar Three.js. Revisá tu conexión a internet y reintentá.' : 'No se pudo cargar «' + u.split('/').pop().split('?')[0] + '». Reintentá o recargá la página.');
      };
      document.body.appendChild(s);
    });
  }
  function scriptsDone() {
    if (window.GAME_CTL) { allReady(); return; }
    say('Construyendo el mundo…');
    // un cuadro + un respiro para que se vea el texto antes de que el hilo principal quede ocupado construyendo
    requestAnimationFrame(() => setTimeout(() => { if (resolveScripts) { resolveScripts(); resolveScripts = null; } }, 40));
  }
  window.addEventListener('refugio:ready', () => {
    readyFired = true;
    if (state !== 'loading') return;
    say('Preparando los gráficos…');
    // el bucle lanza «refugio:warm» tras precalentar los shaders; si no llega (pestaña oculta...) seguimos igual
    setTimeout(() => { if (state === 'loading') allReady(); }, WARM_MAX);
    if (warmed) allReady();
  });
  window.addEventListener('refugio:warm', () => { warmed = true; if (state === 'loading' && readyFired) allReady(); });

  function allReady() {
    if (state !== 'loading') return;
    state = 'ready'; clearTimeout(timer);
    const cb = pending;
    if (!cb) { hide(); return; }
    const act = navigator.userActivation && navigator.userActivation.isActive;   // ¿el clic de JUGAR sigue «vivo»? (sirve para capturar el ratón)
    if (act) { pending = null; hide(); cb(); return; }
    askGesture(cb);
  }
  // el navegador solo deja capturar el ratón / pantalla completa tras un gesto: si ya pasó mucho desde el clic, pedimos uno nuevo
  function askGesture(cb) {
    ov.el.classList.add('ok'); ov.title.textContent = 'LISTO'; ov.bar.hidden = true; ov.esc.hidden = true; say('El juego está cargado.');
    ov.go.hidden = false; ov.go.textContent = 'TOCÁ, PRESIONÁ UNA TECLA O UN BOTÓN DEL MANDO PARA ENTRAR';
    let fin = false, raf = 0;
    const enter = (e) => { if (fin) return; if (e && e.type === 'keydown' && e.code === 'Escape') return; fin = true; if (e && e.preventDefault) e.preventDefault(); off(); pending = null; hide(); cb(); };
    const off = () => { window.removeEventListener('keydown', enter, true); ov.el.removeEventListener('click', enter); ov.el.removeEventListener('touchend', enter); cancelAnimationFrame(raf); };
    window.addEventListener('keydown', enter, true); ov.el.addEventListener('click', enter); ov.el.addEventListener('touchend', enter);
    const poll = () => { if (fin) return; const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const gp of pads) if (gp && gp.buttons.some((b) => b.pressed)) { enter(); return; } raf = requestAnimationFrame(poll); };
    raf = requestAnimationFrame(poll);
    gestureOff = () => { fin = true; off(); };
  }

  // ---------------------------------------------------------------- API
  function boot(cb) {
    if (typeof cb === 'function') pending = cb;
    if (window.GAME_CTL && (state === 'ready' || state === 'idle')) {   // el juego ya estaba cargado (p. ej. se canceló antes)
      const f = pending; pending = null; state = 'ready'; if (f) f(); return;
    }
    if (state === 'loading') { show(); return; }
    start();
  }
  boot.busy = bootBusy;
  boot.recent = () => performance.now() - lastEnd < 700;   // justo después de cerrar el cartel se ignoran clics repetidos / el «clic fantasma» del toque
  boot.state = () => state;
  window.REFUGIO_BOOT = boot;

  // ---------------------------------------------------------------- pre-descarga en segundo plano (solo red, sin ejecutar nada)
  function prefetch() {
    try {
      if (navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || ''))) return;   // no gastar datos
      const head = document.head;
      lazy().forEach((s) => {
        const u = s.getAttribute('src'); if (!u || s.dataset.pf) return; s.dataset.pf = '1';
        const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = u; head.appendChild(l);
      });
      if (document.fonts && document.fonts.load) document.fonts.load('40px "Lilita One"').catch(() => {});   // main espera esta fuente antes de dibujar los carteles
    } catch (e) {}
  }
  const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 8000 }) : setTimeout(f, 3000));
  const arm = () => setTimeout(() => idle(prefetch), 1200);
  if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm, { once: true });
})();
