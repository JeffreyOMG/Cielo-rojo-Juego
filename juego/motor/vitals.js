// Barras de estado: VIDA, ENERGÍA (correr) y CORDURA. Script clásico; player.js llama a VITALS.run().
(function () {
  const V = { hp: 100, st: 100, san: 100, exhausted: false };
  let hurtT = 99, calmT = 99, lastT = performance.now();
  const clamp = (v) => Math.max(0, Math.min(100, v));

  // Resistencia: correr gasta, descansar recupera. Si llega a 0 hay que recuperar el 25 % para volver a correr.
  V.run = function (want, dt) {
    if (V.exhausted && V.st > 25) V.exhausted = false;
    if (want && !V.exhausted) {
      V.st -= 20 * dt;
      if (V.st <= 0) { V.st = 0; V.exhausted = true; }
      return true;
    }
    V.st = clamp(V.st + (want ? 6 : 17) * dt);
    return false;
  };
  V.hurt = (n) => { V.hp = Math.max(5, V.hp - n); hurtT = 0; flash('hurt'); };   // nunca mata: no hay pantalla de derrota todavía
  V.scare = (n) => { V.san = clamp(V.san - n); calmT = 0; };

  const root = document.createElement('div'); root.id = 'vitals';
  const ICON = {
    hp: '<path d="M24 41 C8 30 5 21 9 15 C13 9 21 10 24 17 C27 10 35 9 39 15 C43 21 40 30 24 41 Z"/>',
    st: '<path d="M27 4 L10 26 H22 L19 44 L38 20 H26 Z"/>',
    san: '<path d="M4 24 C11 12 37 12 44 24 C37 36 11 36 4 24 Z"/><circle cx="24" cy="24" r="6" fill="#1b1d26"/>'
  };
  root.innerHTML = [['hp', 'VIDA'], ['st', 'ENERGÍA'], ['san', 'CORDURA']].map(([k, t]) =>
    '<div class="vRow" id="v_' + k + '" title="' + t + '"><div class="vIco"><svg viewBox="0 0 48 48" aria-hidden="true">' + ICON[k] + '</svg></div><div class="vBar"><div class="vFill"></div></div></div>').join('');
  document.body.appendChild(root);
  const vig = document.createElement('div'); vig.id = 'sanityVig'; document.body.appendChild(vig);
  const rows = { hp: root.querySelector('#v_hp'), st: root.querySelector('#v_st'), san: root.querySelector('#v_san') };
  function flash(k) { const r = rows[k === 'hurt' ? 'hp' : k]; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }

  function loop() {
    const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    const G = window.GAME, on = G && window.GAME_CTL && window.GAME_CTL.isStarted() && !window.__CUTSCENE;
    root.style.display = (on && !window.PHONE_IS_OPEN) ? 'flex' : 'none';
    if (G && on) {
      let near = 99; const p = G.player.pos;
      (G.npcs || []).forEach(n => { if (n.name === 'Sombra' && n.g.parent && n.g.visible !== false) near = Math.min(near, Math.hypot(n.g.position.x - p.x, n.g.position.z - p.z)); });
      const fv = parseFloat((document.getElementById('fearVignette') || {}).style.opacity) || 0;
      hurtT += dt; calmT += dt;
      if (near < 1.6) V.hurt(30 * dt), hurtT = 0;                      // una sombra encima te lastima
      if (near < 14) { V.san = clamp(V.san - (14 - near) / 14 * 4 * dt); calmT = 0; }
      if (fv > 0.6) { V.san = clamp(V.san - 1.2 * dt); calmT = 0; }
      if (calmT > 4) V.san = clamp(V.san + 1.5 * dt);                  // en calma la cordura vuelve
      if (hurtT > 6) V.hp = clamp(V.hp + 2 * dt);
      if (V.san < 20) V.hp = Math.max(5, V.hp - 0.5 * dt);            // sin cordura te desgastás
    }
    ['hp', 'st', 'san'].forEach(k => {
      const r = rows[k], v = V[k];
      r.querySelector('.vFill').style.width = v + '%';
      r.classList.toggle('low', v < 25); r.classList.toggle('tired', k === 'st' && V.exhausted);
    });
    vig.style.opacity = V.san < 45 ? ((45 - V.san) / 45 * 0.85).toFixed(2) : 0;
    requestAnimationFrame(loop);
  }
  window.VITALS = V; requestAnimationFrame(loop);
})();
