// ═══ CAP 2 · TRAMA · arranque · 01/05 ═══ contiene: waitForGame, init, utilidades (objectiveSet, say, tone, radio, fade, barras) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// story del Capítulo 2 «La Plaza»: Fede sigue en la camioneta con su esposa y Benja. La radio habla de un refugio en la plaza.
// Termina en la DECISIÓN: ir a la plaza o salir de la ciudad. (Prueba: el capítulo llega solo hasta ahí.)
(() => {
  const waitForGame = () => {
    if (!window.GAME || !window.GAME.player) return requestAnimationFrame(waitForGame);
    init(window.GAME);
  };
  function init(G) {
    const { player, npcs, world } = G, L = world.layout;
    const $ = (id) => document.getElementById(id);
    let phase = 'c2_ride', started = false;
    window.STORY_PHASE = phase; window.STORY_PROGRESS = 0; window.STORY_AMBIENT = false;
    const setPhase = (p, prog) => { phase = p; window.STORY_PHASE = p; if (prog !== undefined) window.STORY_PROGRESS = prog; };
    const objEl = $('objectiveText');
    const objectiveSet = (t) => { if (objEl) objEl.textContent = t; };
    const say = (name, text, ms = 3200, color = '#cfe6ff') => { if (typeof NPC !== 'undefined' && NPC.onSay) NPC.onSay(name, text, ms, color); };
    const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const COL = { E: '#ffc2e0', F: '#e6d3ff', B: '#bfe3ff', R: '#9fe8ff' };

    // ---------- audio (Web Audio, sin archivos) ----------
    let ac = null;
    const audio = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); if (window.REFUGIO_AUDIO) window.REFUGIO_AUDIO.wrap(ac); } if (ac.state === 'suspended') ac.resume(); return ac; };   // v140: volumen general
    const sfxK = () => { const S = window.REFUGIO_SETTINGS; return ((S && S.vSfx != null) ? S.vSfx : 80) / 80; };   // v140: volumen de efectos (80 = el de siempre)
    if (window.REFUGIO_AUDIO) window.REFUGIO_AUDIO.hooks.push(() => { try { radioLevel(radioV); engineLevel(engS); } catch (e) {} });   // al mover el deslizador se reaplica a los sonidos en bucle
    function tone(freq, dur, vol = 0.08, type = 'sine') {
      try { vol *= sfxK(); const c = audio(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur); } catch (e) {}
    }
    // estática de radio: ruido filtrado en bucle; radioLevel(0..1) lo sube y baja
    let noiseGain = null, engOsc = null, engGain = null;
    function startSound() {
      try {
        const c = audio(), len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
        noiseGain = c.createGain(); noiseGain.gain.value = 0; src.connect(bp); bp.connect(noiseGain); noiseGain.connect(c.destination); src.start();
        engOsc = c.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 48; engGain = c.createGain(); engGain.gain.value = 0;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; engOsc.connect(lp); lp.connect(engGain); engGain.connect(c.destination); engOsc.start();
      } catch (e) {}
    }
    let radioV = 0, engS = 0;
    const radioLevel = (v) => { radioV = v; try { if (noiseGain) noiseGain.gain.setTargetAtTime(v * 0.08 * sfxK(), ac.currentTime, 0.05); } catch (e) {} };
    const engineLevel = (speed) => { engS = speed; try { if (engGain) { engGain.gain.setTargetAtTime((Math.min(1, speed / 8) * 0.07 + 0.012) * sfxK(), ac.currentTime, 0.2); engOsc.frequency.setTargetAtTime(44 + speed * 4, ac.currentTime, 0.2); } } catch (e) {} };
    const radioBlip = () => { tone(500 + Math.random() * 2200, 0.05, 0.02, 'square'); };

    // ---------- pantalla: fundido (por debajo del menú) y barras de cine ----------
    const fadeEl = document.createElement('div');
    fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:1;pointer-events:none;z-index:56;transition:opacity 1.2s;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-family:Arial,sans-serif;text-align:center';
    document.body.appendChild(fadeEl);
    const fade = (op, s) => { fadeEl.style.transition = 'opacity ' + (s === undefined ? 1.2 : s) + 's'; fadeEl.style.opacity = op; };
    function setBars(on) {
      document.body.classList.toggle('cine', !!on);
      ['cutBarT', 'cutBarB'].forEach((id, i) => {
        let b = document.getElementById(id);
        if (on && !b) { b = document.createElement('div'); b.id = id; b.style.cssText = 'position:fixed;left:0;right:0;' + (i ? 'bottom' : 'top') + ':0;height:0;background:#000;z-index:9990;pointer-events:none;transition:height .6s'; document.body.appendChild(b); }
        if (b) { requestAnimationFrame(() => { b.style.height = on ? '9vh' : '0'; }); if (!on) setTimeout(() => { if (!document.body.classList.contains('cine')) b.remove(); }, 700); }
      });
    }
    function titleCard() {
      fadeEl.innerHTML = '<div style="font:700 clamp(12px,1.6vw,18px) Arial,sans-serif;letter-spacing:.4em;opacity:.6">REFUGIO YA · CAPÍTULO 2</div>' +
        '<div style="margin-top:14px;font:900 clamp(48px,11vw,150px) Impact,Arial Black,sans-serif;letter-spacing:.1em;color:#f4efe2;text-shadow:0 5px 0 #000">LA PLAZA</div>' +
        '<div style="margin-top:12px;font:600 clamp(11px,1.3vw,15px) Arial,sans-serif;letter-spacing:.3em;opacity:.45">PRUEBA · HASTA LA DECISIÓN</div>';
    }
