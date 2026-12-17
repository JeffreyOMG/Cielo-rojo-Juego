// touch.js — controles táctiles para celular: joystick flotante, mirar arrastrando y botones.
// Se carga antes que main.js. main.js lee window.TOUCH para mover al jugador.
(() => {
  const coarse = window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
  const T = window.TOUCH = { enabled: coarse, lx: 0, ly: 0, run: false, buzz() {} };
  if (!coarse) return;

  const root = document.documentElement;
  root.classList.add('touch');
  const $ = (id) => document.getElementById(id);
  const joyZone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob'), look = $('lookZone');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const scale = () => parseFloat(getComputedStyle(root).getPropertyValue('--ts')) || 1;
  const sett = () => window.REFUGIO_SETTINGS || {};

  T.buzz = (ms) => { if (sett().vib !== false && navigator.vibrate) { try { navigator.vibrate(ms || 12); } catch (e) {} } };

  // ---- joystick flotante (zona izquierda) ----
  let joyId = null, ox = 0, oy = 0;
  joyZone.addEventListener('pointerdown', (e) => {
    if (joyId !== null) return;
    joyId = e.pointerId; joyZone.setPointerCapture(e.pointerId);
    ox = e.clientX; oy = e.clientY;
    base.style.display = 'block'; base.style.left = ox + 'px'; base.style.top = oy + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
    e.preventDefault();
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const r = 56 * scale(), m = Math.hypot(dx, dy);
    if (m > r) { dx *= r / m; dy *= r / m; }
    knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    let lx = dx / r, ly = dy / r;
    if (Math.hypot(lx, ly) < 0.14) { lx = 0; ly = 0; }
    T.lx = lx; T.ly = ly;
  });
  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; T.lx = 0; T.ly = 0; base.style.display = 'none';
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);

  // ---- mirar arrastrando (zona derecha) ----
  let lookId = null, px = 0, py = 0;
  look.addEventListener('pointerdown', (e) => {
    if (lookId !== null) return;
    lookId = e.pointerId; look.setPointerCapture(e.pointerId);
    px = e.clientX; py = e.clientY; e.preventDefault();
  });
  look.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    const G = window.GAME;
    const dx = e.clientX - px, dy = e.clientY - py;
    px = e.clientX; py = e.clientY;
    if (!G || !G.player || window.PHONE_IS_OPEN) return;
    const k = 0.0052 * (sett().sens || 1);
    G.player.yaw -= dx * k;
    G.player.pitch = clamp(G.player.pitch - dy * k, -1.4, 1.4);
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  look.addEventListener('pointerup', endLook);
  look.addEventListener('pointercancel', endLook);

  // ---- botones: reutilizan las teclas del juego (E y Q) ----
  const fire = (action, dflt) => ['keydown', 'keyup'].forEach((t) => {
    const code = (window.INPUT && window.INPUT.first(action)) || dflt;
    const ev = new KeyboardEvent(t, { code, key: code.slice(-1).toLowerCase(), bubbles: true });
    ev.refugioAction = action; document.dispatchEvent(ev);
  });
  const press = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); T.buzz(14); fn(e); });
  press('tAct', () => fire('interact', 'KeyE'));
  press('tPhone', () => fire('phone', 'KeyQ'));
  press('tRun', () => { T.run = !T.run; $('tRun').classList.toggle('on', T.run); });

  // ---- estado visual: oculta controles con teléfono/caja abiertos y resalta el teléfono cuando toca usarlo ----
  setInterval(() => {
    root.classList.toggle('uiModal', !!window.PHONE_IS_OPEN);
    $('tPhone').classList.toggle('pulse', window.STORY_PHASE === 'phone' && !window.PHONE_IS_OPEN);
  }, 200);

  // sin menú contextual ni zoom por doble toque
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
})();
