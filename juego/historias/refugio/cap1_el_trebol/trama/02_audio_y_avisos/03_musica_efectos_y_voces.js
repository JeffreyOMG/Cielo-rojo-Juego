// ═══ CAP 1 · TRAMA · audio_y_avisos · 03/03 ═══ contiene: AUDIO, SFX, VOZ, música generativa, pasos, voces con speechSynthesis ═══ (v122)
    // v122 · Música + efectos + voces, todo generado en el navegador (sin archivos de audio).
    //  - window.AUDIO = {music, sfx, voz}  (0..1, 0..1, true/false) se guarda en localStorage 'refugio_audio'
    //  - window.SFX.{step,shot,scan,cash}  ·  window.VOZ.speak(nombre, texto)
    const AUD = window.AUDIO = Object.assign({ music: 0.5, sfx: 0.8, voz: true }, (() => { try { return JSON.parse(localStorage.getItem('refugio_audio') || '{}'); } catch (e) { return {}; } })());
    // v139: los volúmenes salen de AJUSTES > SONIDO (REFUGIO_SETTINGS vMusic/vSfx, 0–100); el volumen general lo aplica window.REFUGIO_AUDIO sobre el AudioContext
    const syncAud = () => { const S = window.REFUGIO_SETTINGS || {}; AUD.music = (S.vMusic == null ? 50 : S.vMusic) / 100; AUD.sfx = (S.vSfx == null ? 80 : S.vSfx) / 100; if (window.__ambGain) window.__ambGain.gain.value = 0.012 * AUD.sfx / 0.8; };
    if (window.REFUGIO_AUDIO) { window.REFUGIO_AUDIO.hooks.push(syncAud); } syncAud();
    window.AUDIO_SAVE = () => { try { localStorage.setItem('refugio_audio', JSON.stringify(AUD)); } catch (e) {} };
    let mBus = null, sBus = null, vSpeaking = 0;
    function buses() {
      const c = audio();
      if (!mBus) { mBus = c.createGain(); sBus = c.createGain(); mBus.connect(c.destination); sBus.connect(c.destination); }
      return c;
    }
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function note(m, t0, dur, vol, type, lp) {
      const c = buses(), o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = lp || 1800;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.5, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(f); f.connect(g); g.connect(mBus); o.start(t0); o.stop(t0 + dur + 0.05);
    }
    // ── música: dos climas según la fase (calma de supermercado → tensión desde la alerta)
    const CALM_PHASES = ['arrive', 'greet', 'serve', 'register', 'checkoutUI', 'pay'];
    const CALM = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]];
    const TENSE = [[38, 45, 50, 53], [34, 41, 46, 50], [43, 50, 55, 58], [33, 40, 45, 49]];
    let barI = 0, nextBar = 0, musicOn = false;
    function playBar(t) {
      const calm = CALM_PHASES.indexOf(phase) >= 0;
      if (calm) {
        const ch = CALM[barI % 4], beat = 60 / 72;
        ch.forEach((m) => note(m, t, beat * 4.4, 0.05, 'triangle', 1200));
        for (let i = 0; i < 8; i++) if (Math.random() < 0.6) note(ch[Math.floor(Math.random() * 4)] + 12, t + i * beat / 2, 0.7, 0.04, 'sine', 2400);
        nextBar = t + beat * 4;
      } else {
        const ch = TENSE[barI % 4], beat = 1.0;
        ch.forEach((m) => note(m, t, beat * 4.6, 0.045, 'sawtooth', 420));
        for (let i = 0; i < 4; i++) { note(31, t + i * beat, 0.28, 0.16, 'sine', 160); note(31, t + i * beat + 0.24, 0.22, 0.10, 'sine', 160); }
        if (Math.random() < 0.5) note(76 + Math.floor(Math.random() * 6), t + 1 + Math.random() * 2, 2, 0.02, 'sine', 3000);
        nextBar = t + beat * 4;
      }
      barI++;
    }
    function musicTick() {
      try {
        const c = buses(); if (c.state === 'suspended') c.resume();
        mBus.gain.setTargetAtTime(window.__PAUSED ? 0 : AUD.music * (vSpeaking > 0 ? 0.45 : 1), c.currentTime, 0.15);
        sBus.gain.value = AUD.sfx;
        if (window.__PAUSED || AUD.music <= 0 || c.state !== 'running') { if (nextBar < c.currentTime) nextBar = c.currentTime + 0.2; return; }
        if (nextBar < c.currentTime) nextBar = c.currentTime + 0.15;
        while (nextBar < c.currentTime + 1.2) playBar(nextBar);
      } catch (e) {}
    }
    function startMusic() { if (musicOn) return; musicOn = true; setInterval(musicTick, 300); musicTick(); }
    document.addEventListener('pointerdown', startMusic, { once: true });
    document.addEventListener('keydown', startMusic, { once: true });
    startMusic();
    // ── efectos
    function nh(type, f, dur, vol, fEnd) {
      try {
        const c = buses(), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = noiseBuf(); fl.type = type; fl.frequency.setValueAtTime(f, c.currentTime);
        if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, c.currentTime + dur);
        g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        s.connect(fl); fl.connect(g); g.connect(sBus); s.start(); s.stop(c.currentTime + dur + 0.05);
      } catch (e) {}
    }
    function sTone(f, dur, vol, type, fEnd) {
      try {
        const c = buses(), o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, c.currentTime);
        if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, c.currentTime + dur);
        g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        o.connect(g); g.connect(sBus); o.start(); o.stop(c.currentTime + dur + 0.05);
      } catch (e) {}
    }
    let footL = false;
    window.SFX = {
      step() { const inside = player.pos.z > -11 && player.pos.z < 21; footL = !footL; nh('lowpass', (inside ? 650 : 1300) * (footL ? 1 : 0.85), 0.09, footL ? 0.16 : 0.12); },
      shot() { nh('highpass', 1800, 0.22, 0.45, 250); nh('lowpass', 420, 0.4, 0.6, 60); sTone(160, 0.3, 0.5, 'sine', 45); },
      scan() { sTone(1760, 0.09, 0.12, 'square'); },
      cash() { sTone(1318, 0.12, 0.1, 'triangle'); setTimeout(() => sTone(1760, 0.4, 0.1, 'triangle'), 120); }
    };
    { // pasos: se suma la distancia caminada; cada ~1,5 m suena un paso
      let lx = player.pos.x, lz = player.pos.z, acc = 0;
      setInterval(() => {
        const d = Math.hypot(player.pos.x - lx, player.pos.z - lz); lx = player.pos.x; lz = player.pos.z;
        if (window.__PAUSED || window.PHONE_IS_OPEN || d > 3 || d < 0.002) return;
        acc += d; if (acc > 1.5) { acc = 0; window.SFX.step(); }
      }, 50);
    }
    // ── voces (speechSynthesis del navegador; cada personaje con su tono)
    const FEM = /doña|amor|mujer|señora|rosa|elena|chica|clienta|vecina|madre|mamá/i;
    const SHADOW = /sombra|monstruo|criatura|¿\?\?|^voz/i;
    const hashN = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
    let esVoice = null, lastSpoken = '', lastSpokenT = 0;
    function pickVoice() {
      if (esVoice || !('speechSynthesis' in window)) return esVoice;
      const vs = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang));
      esVoice = vs.find((v) => /es-AR/i.test(v.lang)) || vs.find((v) => /es-(419|MX|US)/i.test(v.lang)) || vs[0] || null;
      return esVoice;
    }
    if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', () => { esVoice = null; pickVoice(); });
    window.VOZ = {
      speak(name, text) {
        if (!AUD.voz || !('speechSynthesis' in window) || window.__PAUSED) return;
        const nm = String(name || ''), clean = String(text || '').replace(/\{[^}]*\}/g, '').replace(/[…*_\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!clean || clean.length < 2) return;
        const key = nm + '|' + clean, now = performance.now();
        if (key === lastSpoken && now - lastSpokenT < 4000) return; lastSpoken = key; lastSpokenT = now;
        const u = new SpeechSynthesisUtterance(clean), v = pickVoice(), h = hashN(nm.toLowerCase());
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-AR';
        if (SHADOW.test(nm)) { u.pitch = 0.1; u.rate = 0.75; }
        else if (/benja/i.test(nm)) { u.pitch = 1.6; u.rate = 1.1; }
        else if (FEM.test(nm)) { u.pitch = 1.25 + (h % 20) / 100; u.rate = 1 + (h % 8) / 100; }
        else { u.pitch = 0.8 + (h % 40) / 100; u.rate = 0.95 + (h % 12) / 100; }
        u.volume = 0.95 * (window.REFUGIO_AUDIO ? window.REFUGIO_AUDIO.voiceVol() : 1);
        u.onstart = () => { vSpeaking++; };
        u.onend = u.onerror = () => { vSpeaking = Math.max(0, vSpeaking - 1); };
        if (speechSynthesis.pending) speechSynthesis.cancel();
        speechSynthesis.speak(u);
      }
    };
    setInterval(() => { if (!('speechSynthesis' in window)) return; if (window.__PAUSED) speechSynthesis.pause(); else if (speechSynthesis.paused) speechSynthesis.resume(); }, 250);
    if (typeof NPC !== 'undefined') {
      const prevSay = NPC.onSay;
      NPC.onSay = function (name, text, ms, color) { try { window.VOZ.speak(name, text); } catch (e) {} return prevSay && prevSay.apply(this, arguments); };
    }
