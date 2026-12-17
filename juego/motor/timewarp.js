// timewarp.js (v164) — MANTENER una tecla (o botón del mando, o el dedo en la pantalla) durante una cinemática la salta a toda velocidad.
// Cómo: mientras se mantiene (≥ 0,5 s) y hay una cinemática (window.__CUTSCENE / __ENDING) el tiempo del juego corre WARP veces más rápido:
//   performance.now(), setTimeout/setInterval (cola propia en tiempo virtual) y el tiempo que recibe requestAnimationFrame. Todo el guion (esperas, subtítulos, animaciones) avanza más rápido
//   sin tocar ningún capítulo. Al soltar vuelve a la velocidad normal. No actúa fuera de cinemáticas (ni en pausa), así que caminar con teclas no acelera nada.
// Límites: el audio y las transiciones CSS (fundidos) siguen a velocidad normal; el paso de física está limitado a 0,05 s por cuadro, así que lo que va por cuadros acelera ~3×.
(() => {
  if (window.__TIMEWARP) return;
  const WARP = 5, HOLD_MS = 500;
  const nPerf = performance.now.bind(performance), nSetT = window.setTimeout.bind(window), nSetI = window.setInterval.bind(window), nClearT = window.clearTimeout.bind(window), nRaf = window.requestAnimationFrame.bind(window);
  let V = nPerf(), lastR = V, warping = false, touchT = 0, padT = 0;   // solo cuentan las teclas/dedos/botones que se apretaron DURANTE la cinemática (caminar con W hacia una cinemática no la salta)
  const cutKeys = new Map();
  const active = () => !!(window.__CUTSCENE || window.__ENDING) && !window.__PAUSED;
    function k() {
    const r = nPerf(); let t0 = Infinity; cutKeys.forEach((t) => { if (t < t0) t0 = t; }); if (touchT && touchT < t0) t0 = touchT; if (padT && padT < t0) t0 = padT;
    const want = active() && r - t0 >= HOLD_MS;
    if (want !== warping) { warping = want; hud(want); }
    return want ? WARP : 1;
  }
  function now() { const r = nPerf(); V += (r - lastR) * k(); lastR = r; return V; }
  // HUD: «⏩ SALTANDO» mientras se acelera
  let el = null;
  function hud(on) {
    if (!document.body) return;
    if (!el) { el = document.createElement('div'); el.style.cssText = 'position:fixed;right:18px;bottom:16px;z-index:99999;pointer-events:none;font:800 15px Nunito,Arial,sans-serif;letter-spacing:.12em;color:#fff;background:rgba(0,0,0,.55);padding:6px 12px;border-radius:8px;display:none'; el.textContent = '⏩ SALTANDO'; document.body.appendChild(el); }
    el.style.display = on ? 'block' : 'none';
  }
  // entrada
  window.addEventListener('keydown', (e) => { if (e.repeat || cutKeys.has(e.code)) return; if (active()) cutKeys.set(e.code, nPerf()); }, true);
  window.addEventListener('keyup', (e) => { cutKeys.delete(e.code); }, true);
  window.addEventListener('blur', () => { cutKeys.clear(); touchT = 0; });
  window.addEventListener('touchstart', (e) => { if (!touchT && active()) touchT = nPerf(); }, { capture: true, passive: true });
  window.addEventListener('touchend', (e) => { if (!e.touches.length) touchT = 0; }, { capture: true, passive: true });
  window.addEventListener('touchcancel', () => { touchT = 0; }, { capture: true, passive: true });
  // temporizadores en tiempo virtual
  let nextId = 1; const T = new Map();
  function add(fn, ms, args, every) { const id = nextId++; T.set(id, { fn, due: now() + Math.max(0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, args }); arm(Math.max(2, +ms || 0)); return id; }
  window.setTimeout = (fn, ms, ...a) => typeof fn === 'function' ? add(fn, ms, a, false) : nSetT(fn, ms);
  window.setInterval = (fn, ms, ...a) => typeof fn === 'function' ? add(fn, ms, a, true) : nSetI(fn, ms);
  window.clearTimeout = window.clearInterval = (id) => { T.delete(id); };
  window.requestAnimationFrame = (cb) => nRaf(() => cb(now()));
  performance.now = now;
  // v184 · el pump ya NO es un setInterval fijo de 8 ms (125 despertares por segundo, también en el menú, cada uno leyendo el mando y copiando la lista de timers).
  //   Ahora se programa solo para cuando vence el próximo timer (máx. 100 ms de espera); en cinemáticas / mientras se acelera sigue a 8 ms.
  //   El mando se mira cada cuadro de pump durante una cinemática y solo cada 100 ms fuera de ellas (lo justo para saber qué botones ya estaban apretados al empezar).
  let padWas = false, lastGp = -1e9, pumpId = 0, pumpAt = 0;
  function pollPad(r, act) {
    if (!act && r - lastGp < 100) return;
    lastGp = r;
    try { const gp = navigator.getGamepads ? navigator.getGamepads() : []; let on = false; for (const g of gp) if (g && g.connected && g.buttons.some((b) => b.pressed)) { on = true; break; }
      if (!on) padT = 0; else if (!padT && !padWas && act) padT = nPerf(); padWas = on; } catch (e) {}
  }
  function pump() {
    pollPad(nPerf(), active());
    const t = now();
    for (const [id, q] of [...T]) {
      if (!T.has(id) || q.due > t) continue;
      if (q.every) q.due = t + q.every; else T.delete(id);
      try { q.fn(...q.args); } catch (err) { console.error(err); }
    }
  }
  function arm(ms) {                           // pide que el pump corra dentro de `ms` (si ya hay uno programado antes, lo deja)
    const at = nPerf() + ms;
    if (pumpId) { if (pumpAt <= at + 1) return; nClearT(pumpId); }
    pumpAt = at; pumpId = nSetT(tick, Math.max(0, ms));
  }
  function tick() { pumpId = 0; pump(); rearm(); }
  function rearm() {
    let ms;
    if (active() || warping || padT) ms = 8;
    else { const t = now(); let min = Infinity; T.forEach((q) => { if (q.due < min) min = q.due; }); ms = min === Infinity ? 100 : Math.max(2, Math.min(100, min - t)); }
    arm(ms);
  }
  rearm();
  window.__TIMEWARP = { warping: () => warping, now, WARP };
})();
