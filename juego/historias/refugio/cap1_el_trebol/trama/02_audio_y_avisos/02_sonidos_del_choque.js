// ═══ CAP 1 · TRAMA · audio_y_avisos · 02/02 ═══ contiene: noiseBuf, noiseHit, crashSfx ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // v106 · sonidos del accidente de la calle (los dispara world.onCrash desde mundo/17_avenida/03_accidente_de_la_calle.js)
    let _noiseBuf = null;
    function noiseBuf() {
      const c = audio();
      if (!_noiseBuf) { _noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 1.2), c.sampleRate); const d = _noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      return _noiseBuf;
    }
    // ráfaga de ruido filtrado: tipo 'lowpass' (golpe sordo) o 'highpass' (vidrios, frenada); f = frecuencia del filtro
    function noiseHit(type, f, dur, vol, fEnd) {
      try {
        const c = audio(), src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
        src.buffer = noiseBuf(); flt.type = type; flt.frequency.setValueAtTime(f, c.currentTime);
        if (fEnd) flt.frequency.exponentialRampToValueAtTime(fEnd, c.currentTime + dur);
        vol *= sfxK(); g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        src.connect(flt); flt.connect(g); g.connect(c.destination); src.start(); src.stop(c.currentTime + dur + 0.05);
      } catch (e) {}
    }
    function crashSfx(name) {
      if (name === 'horn') { tone(420, 0.28, 0.07, 'square'); tone(530, 0.28, 0.05, 'square'); }
      else if (name === 'screech') { noiseHit('highpass', 2600, 0.75, 0.09, 1400); tone(1250, 0.6, 0.02, 'sawtooth'); }
      else if (name === 'hit' || name === 'hit2') {
        const k = name === 'hit' ? 1 : 0.7;
        noiseHit('lowpass', 900, 0.55, 0.32 * k, 120); tone(62, 0.5, 0.26 * k, 'sawtooth'); tone(38, 0.7, 0.2 * k, 'sine');
        setTimeout(() => noiseHit('highpass', 3200, 0.35, 0.1 * k), 40);
      }
      else if (name === 'glass') { for (let i = 0; i < 7; i++) setTimeout(() => tone(2600 + Math.random() * 2400, 0.09, 0.025, 'triangle'), i * 70 + Math.random() * 40); }
      else if (name === 'fire') { noiseHit('lowpass', 500, 1.1, 0.05, 250); }
    }
