// story.js — Introducción guiada y primer evento narrativo de REFUGIO YA.
(() => {
  const waitForGame = () => {
    if (!window.GAME || !window.GAME.player) return requestAnimationFrame(waitForGame);
    init(window.GAME);
  };

  function init(G) {
    const { player, npcs, world } = G;
    const objective = document.getElementById('objectiveText');
    const toast = document.getElementById('storyToast');
    const phone = document.getElementById('phone');
    const phoneClose = document.getElementById('phoneClose');
    const phoneHome = document.getElementById('phoneHome');
    const phoneView = document.getElementById('phoneView');
    const phoneBack = document.getElementById('phoneBack');
    const phoneTitle = document.getElementById('phoneTitle');
    const subtitle = document.getElementById('subtitle');
    const registerScreen = document.getElementById('registerScreen');
    const rosa = npcs.find(n => n.name === 'Doña Rosa');
    let phase = 'arrive';
    let toastTimer = 0;
    let alarmStarted = false;
    let phoneOpen = window.PHONE_IS_OPEN = false;
    Object.defineProperty(window, 'PHONE_REAL_OPEN', { get: () => phoneOpen, configurable: true });   // v61: true solo con el celu abierto (PHONE_IS_OPEN también bloquea caja/decisión/cinemáticas)
    let lastPhoneActivation = 0;
    let lastToast = '';
    let modal = null;           // 'register' mientras la pantalla de caja está abierta

    // Audio procedural: ambiente suave, notificación y alarma de emergencia.
    let audioCtx = null, ambienceStarted = false, alarmTimer = null;
    function audio() {
      if (!audioCtx) { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (window.REFUGIO_AUDIO) window.REFUGIO_AUDIO.wrap(audioCtx); }   // v139: volumen general
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    }
    const sfxK = () => (window.AUDIO && window.AUDIO.sfx != null ? window.AUDIO.sfx : 0.8) / 0.8;   // v139: volumen de efectos (0,8 = el de siempre)
    function tone(freq, duration, volume = 0.08, type = 'sine') {
      try {
        volume *= sfxK();
        const c = audio(), osc = c.createOscillator(), gain = c.createGain();
        osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(volume, c.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
        osc.connect(gain); gain.connect(c.destination); osc.start(); osc.stop(c.currentTime + duration);
      } catch(e) {}
    }
    function startAmbience() {
      if (ambienceStarted) return; ambienceStarted = true;
      try {
        const c = audio(), osc = c.createOscillator(), gain = c.createGain();
        osc.type = 'sine'; osc.frequency.value = 58; gain.gain.value = 0.012 * sfxK(); window.__ambGain = gain;
        osc.connect(gain); gain.connect(c.destination); osc.start();
      } catch(e) {}
    }
    function phoneAlert() { tone(880,.18,.10,'square'); setTimeout(()=>tone(660,.22,.09,'square'),210); }
    function startAlarm() {
      phoneAlert();
      let flip = false;
      alarmTimer = setInterval(() => { if (window.__PAUSED) return; flip=!flip; tone(flip?740:520,.48,.055,'sawtooth'); }, 720);
      setTimeout(()=>{ if(alarmTimer) clearInterval(alarmTimer); alarmTimer=null; }, 9000);
    }
    document.addEventListener('pointerdown', startAmbience, {once:true});
    document.addEventListener('keydown', startAmbience, {once:true});

    const vozMs = (name, text, ms) => Math.max(ms, (window.VOZ && window.VOZ.dur && window.VOZ.dur(name, text)) || 0);   // v124: el subtítulo dura lo que el clip de voz
    const say = (name, text, ms = 3200, color = '#cfe6ff') => {
      ms = vozMs(name, text, ms);
      if (typeof NPC !== 'undefined' && NPC.onSay) NPC.onSay(name, text, ms, color);
      const sp = npcs.find(x => x.name.toLowerCase() === String(name).toLowerCase());
      if (sp) sp.speakT = Math.min(2.8, ms / 1000);
    };
    // v80: los textos pueden llevar {interact} {phone} {run} {cancel} {reload}… → se rellenan con la tecla o el botón del dispositivo activo y se actualizan al cambiar
    let objRaw = '';
    const objectiveSet = (text) => { objRaw = String(text); objective.textContent = window.INPUT ? window.INPUT.fill(objRaw) : objRaw; };
    window.addEventListener('refugio:device', () => { if (objRaw) objective.textContent = window.INPUT.fill(objRaw); });
    // v76: solo se muestran los avisos que dan información nueva (el resto ya está en el objetivo o en los diálogos)
    const NOTICE_KEEP = /ALERTA DE EMERGENCIA|SIN SEÑAL|TUTORIAL|MEDICAMENTO OBTENIDO|Tomaste la pistola|Tomá la pistola|Tomaste una linterna|ESCANEADO|COBRADO|Todo escaneado|Mensaje enviado/i;
    const notify = (text, ms = 3200) => {
      if (!NOTICE_KEEP.test(String(text)) || window.__CUTSCENE) return;
      if (lastToast === text) return;
      lastToast = text;
      toast.textContent = window.INPUT ? window.INPUT.fill(text) : text;
      toast.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.style.display = 'none'; lastToast = ''; }, ms);
    };
    // v78: la espera no avanza con el juego en pausa (los diálogos y las escenas se detienen igual que el mundo)
    const delay = (ms) => new Promise((resolve) => { let left = ms, last = performance.now(); const iv = setInterval(() => { const n = performance.now(), d = n - last; last = n; if (window.__PAUSED) return; left -= d; if (left <= 0) { clearInterval(iv); resolve(); } }, 40); });
    const dialogue = async (items) => {
      for (const item of items) {
        const dms = vozMs(item[0], item[1], item[2] || 3000);
        say(item[0], item[1], dms, item[3]);
        await delay(dms);
      }
    };

    // El tutorial empieza cuando el jugador toma el control. El exterior es transitable.
    objectiveSet('OBJETIVO 1 · Entrá al supermercado. El encargado es Don Beto; Lucho es tu compañero.');
    notify('UN DÍA NORMAL · Buenos Aires, 08:17', 4200);

    // Mensaje de teléfono: Q abre el móvil durante la introducción.
    // v59: al cerrar celu / caja se vuelve a jugar; con mando o táctil no se pide el puntero del mouse (el navegador lo rechaza sin clic)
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
    // v123 · Voz grabada de Fede. Cada línea del guion tiene un clip en assets/voz/fede_NN.mp3.
    //  - Se reconoce por el TEXTO exacto del diálogo (sin mayúsculas ni signos) cuando habla FEDE.
    //  - Si el texto del juego cambia o no hay clip, se usa la voz sintética de siempre (03_musica_efectos_y_voces.js).
    //  - v124: SIN voz sintética (solo suenan los clips; los personajes sin grabación quedan mudos con su subtítulo). Para reactivarla: window.VOZ.synth = true.
    //  - v124: el subtítulo dura lo que dura el clip (+0,7 s) y la espera de dialogue() también (VOZ.dur). Un clip no corta a otro: el siguiente espera a que termine.
    //  - Para agregar otra línea: poner el mp3 en assets/voz/ y sumar [texto, 'archivo.mp3', segundos] a VOZ_CLIPS.
    const VOZ_CLIPS = [
      ["Sí, todo bien. Había bastante tráfico.", "fede_01.mp3", 3.87],
      ["Dale. Antes aviso en casa que ya llegué.", "fede_02.mp3", 2.51],
      ["Un segundo... voy a avisarle a casa que ya llegué.", "fede_03.mp3", 2.74],
      ["Sí, señora, ahora se la facturo.", "fede_04.mp3", 2.04],
      ["Listo, señora. Acá tiene su factura. ¡Que tenga buen día!", "fede_05.mp3", 3.37],
      ["Perdón, Pérez… me llevo tu pistola.", "fede_06.mp3", 2.32],
      ["¿Qué... qué es eso? No alcanzo a ver bien...", "fede_07.mp3", 3.03],
      ["¿Qué está pasando? ¿Sabés algo?", "fede_08.mp3", 1.93],
      ["¿Estás bien? ¿Qué te pasó?", "fede_09.mp3", 1.75],
      ["¡CUIDADO! ¡Un bus!", "fede_10.mp3", 1.52],
      ["Ugh… ¿qué…? ¡Beto!", "fede_11.mp3", 3.06],
      ["¡Aguantá! ¡Yo te saco!", "fede_12.mp3", 1.67],
      ["¡Vamos… vamos…!", "fede_13.mp3", 1.67],
      ["¡NO SE MUEVE!", "fede_14.mp3", 1.02],
      ["No… ¡no te voy a dejar acá!", "fede_15.mp3", 2.04],
      ["¡Dios mío…! ¡Todo se está quemando!", "fede_16.mp3", 2.59],
      ["La farmacia… quedó destruida…", "fede_17.mp3", 2.35],
      ["¡Están matando a todos…! ¡Corran!", "fede_18.mp3", 2.30],
      ["¡NOOO! ¡BETOOO!", "fede_19.mp3", 2.09],
      ["…Beto…", "fede_20.mp3", 0.71],
      ["Esa sombra… tiene la forma de Beto.", "fede_21.mp3", 2.77],
      ["¡Ese NO es Beto! ¡Es una sombra!", "fede_22.mp3", 2.25],
      ["¡Más sombras! ¡No mires atrás!", "fede_23.mp3", 2.17],
      ["¡Otra manada! ¡No pares, no pares!", "fede_24.mp3", 3.19],
      ["¡Vienen! ¡CORRÉ!", "fede_25.mp3", 1.46],
      ["¡Arranquen, arranquen! ¿Benja, estás bien?", "fede_26.mp3", 3.19],
      ["Ya pasó, hijo. Ya pasó. Estamos juntos.", "fede_27.mp3", 3.34],
      ["Vamos a llegar. Te lo prometo.", "fede_28.mp3", 1.91],
      ["…Sí. Pero nos tenemos a nosotros.", "fede_29.mp3", 2.35],
      ["Está todo revuelto… alguien pasó antes que nosotros.", "fede_30.mp3", 3.40],
      ["Lo tengo. Acetaminofén infantil. Esto le va a bajar la fiebre a Benja.", "fede_31.mp3", 4.13],
      ["Sí. Vamos.", "fede_32.mp3", 1.28],
      ["Los dejamos… a todos adentro. Y a Rosa afuera…", "fede_33.mp3", 3.37],
      ["Tenemos que salir. Mi esposa escribió… Benja está enfermo.", "fede_34.mp3", 3.68],
      ["¡¿Qué pasó acá?! ¡¿Alguien sabe qué está pasando?!", "fede_35.mp3", 2.98],
      ["No… no arranca. ¡Está muerto!", "fede_36.mp3", 2.77],
      ["¡Cedieron las cajas! ¡La puerta del callejón está libre!", "fede_37.mp3", 3.21],
      ["…no respires. No te muevas.", "fede_38.mp3", 2.04],
      ["No. No voy a abrir.", "fede_39.mp3", 1.65],
      ["La dejamos tirada ahí… ¿y si de verdad es ella?", "fede_40.mp3", 2.90],
      ["Tengo que abrirle… no puedo dejarla afuera.", "fede_41.mp3", 2.59],
      ["Yo abrí… fue mi culpa.", "fede_42.mp3", 1.91],
      ["¡Se deshace como humo!", "fede_43.mp3", 1.52],
      ["¡Fede…! ¡Beto!", "fede_44.mp3", 1.88]
    ];
    const vozNorm = (s) => String(s || '').toLowerCase().replace(/\{[^}]*\}/g, '').replace(/[^a-záéíóúüñ0-9]+/g, ' ').trim();
    const VOZ_MAP = {}; const VOZ_DUR = {};
    VOZ_CLIPS.forEach(([t, f, d]) => { VOZ_MAP[vozNorm(t)] = 'assets/voz/' + f; VOZ_DUR[vozNorm(t)] = d; });
    const VOZ_SPEAKERS = /^(fede|federico)$/i;
    let vozAudio = null, vozKey = '', vozKeyT = 0;
    const vozCache = {};
    function vozStop() { vozNext = null; if (vozAudio) { try { vozAudio.pause(); } catch (e) {} vozAudio = null; vSpeaking = Math.max(0, vSpeaking - 1); } }
    window.VOZ.clipFor = (name, text) => (VOZ_SPEAKERS.test(String(name || '').trim()) ? VOZ_MAP[vozNorm(text)] : null) || null;
    window.VOZ.stop = () => { vozStop(); try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {} };
    const speakSynth = window.VOZ.speak;
    window.VOZ.synth = false;
    // milisegundos que debe durar el subtítulo de esta línea (0 si no tiene clip)
    window.VOZ.dur = (name, text) => (window.VOZ.clipFor(name, text) ? Math.round(VOZ_DUR[vozNorm(text)] * 1000 + 700) : 0);
    let vozNext = null;
    if (window.REFUGIO_AUDIO) window.REFUGIO_AUDIO.hooks.push(() => { if (vozAudio) vozAudio.volume = window.REFUGIO_AUDIO.voiceVol(); });   // v139: cambiar el volumen afecta también a la línea que está sonando
    function vozPlay(url) {
      const a = vozCache[url] || (vozCache[url] = new Audio(url));
      a.currentTime = 0; a.volume = window.REFUGIO_AUDIO ? window.REFUGIO_AUDIO.voiceVol() : 1;   // v139
      vozAudio = a; vSpeaking++;
      const done = () => { if (vozAudio === a) { vozAudio = null; vSpeaking = Math.max(0, vSpeaking - 1); } if (vozNext) { const n = vozNext; vozNext = null; vozPlay(n); } };
      a.onended = a.onerror = done;
      const p = a.play(); if (p && p.catch) p.catch(done);
    }
    window.VOZ.speak = function (name, text) {
      const url = window.VOZ.clipFor(name, text);
      if (!url) return window.VOZ.synth ? speakSynth.apply(this, arguments) : undefined;
      if (!AUD.voz || window.__PAUSED) return;
      const now = performance.now();
      if (url === vozKey && now - vozKeyT < 1500) return; vozKey = url; vozKeyT = now;
      try {
        if (vozAudio && !vozAudio.ended) { vozNext = url; return; }   // no cortar al anterior: espera su turno
        vozPlay(url);
      } catch (e) {}
    };
    // el clip se pausa junto con el juego
    setInterval(() => { if (!vozAudio) return; if (window.__PAUSED) { if (!vozAudio.paused) vozAudio.pause(); } else if (vozAudio.paused && !vozAudio.ended) vozAudio.play().catch(() => {}); }, 250);
    function relock() {
      const tch = !!(window.TOUCH && window.TOUCH.enabled);
      if ((player.usingPad || tch) && window.GAME_CTL) window.GAME_CTL.resume({ pad: true });
      else if (G.renderer && G.renderer.domElement) G.renderer.domElement.requestPointerLock?.();
    }
    const openPhone = () => {
      if (phoneOpen) return;
      phoneOpen = window.PHONE_IS_OPEN = true;
      phoneHome.classList.remove('hidden'); phoneView.classList.add('hidden'); phoneBack.classList.add('hidden');
      phone.classList.remove('hidden');
      document.exitPointerLock?.(); phoneOpened();
      say('FEDE', 'Un segundo… voy a avisarle a casa que ya llegué.', 2600, '#e6d3ff');
    };
    const openEmergencyPhone = () => {
      if (phoneOpen || !alarmStarted) return;
      phoneOpen = window.PHONE_IS_OPEN = true;
      phoneHome.classList.add('hidden'); phoneView.classList.remove('hidden'); phoneBack.classList.remove('hidden');
      chatOpen = false; phoneView.classList.remove('chatMode'); phoneTitle.textContent = 'Alerta';
      phoneView.innerHTML = '<h3 style="color:#b51f28">ALERTA DE EMERGENCIA NACIONAL</h3><h2 style="text-align:center;color:#b51f28">REFUGIO YA</h2><p>NO SALGA DE SU UBICACIÓN.</p><p>BUSQUE UN LUGAR CERRADO Y SEGURO.</p><p>NO ABRA LA PUERTA A PERSONAS DESCONOCIDAS.</p><p>NO CONFÍE EN VOCES NI LLAMADAS DE PROCEDENCIA DESCONOCIDA.</p><b>ESPERE NUEVAS INSTRUCCIONES.</b>';
      phone.classList.remove('hidden');
      document.exitPointerLock?.(); phoneOpened();
    };
    const closePhone = () => {
      if (!phoneOpen) return;
      phoneOpen = window.PHONE_IS_OPEN = false;
      phone.classList.add('hidden'); phoneHome.classList.remove('hidden'); phoneView.classList.add('hidden'); phoneBack.classList.add('hidden');
      chatOpen = false; phoneView.classList.remove('chatMode'); phoneTitle.textContent = 'FEDE';
      relock();
      if (phase === 'phone' && window.__FEDE_MESSAGE_SENT) {
        phase = 'register'; tick('phone'); prepareCustomer(0);
        objectiveSet('OBJETIVO 3 · Volvé a tu puesto en la caja 3 (círculo amarillo en el piso). Ya hay clientes esperando.');
        notify('Mensaje enviado. Benja está en casa.', 3000);
      }
    };
    // ===== Apps del teléfono (v60): iconos SVG, chat real con envío abajo y respuesta de Amor =====
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const SVG_SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.4L21 3.2l-6.2 17.6-3.3-7.4L3 11.4z" fill="currentColor"/></svg>';
    const SVG_PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.9 3.2l2.5-.5 1.7 4-2 1.5a11.2 11.2 0 0 0 5.2 5.2l1.5-2 4 1.7-.5 2.5c-.2 1.3-1.3 2.1-2.5 2.1C10.2 17.7 6.3 13.8 4.8 5.7c0-1.2.8-2.3 2.1-2.5z" fill="currentColor"/></svg>';
    const SVG_CAMBIG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
    const SVG_PIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="4.2" width="17.6" height="15.6" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="9.8" r="1.7" fill="currentColor"/><path d="M4.4 18.4l4.6-5 3 3.2 3.6-4.6 4 6.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const avatar = (letter, color, big) => '<span class="avatar' + (big ? ' big' : '') + '" style="background:' + color + '">' + letter + '</span>';
    const phoneTime = () => new Date().toTimeString().slice(0, 5);

    // --- Chat con Amor ---
    const chat = {
      msgs: [{ from: 'them', text: '¿Ya llegaste al trabajo? Benja está desayunando ❤️', t: '08:15' }],
      pending: { reply: 'Ya llegué al trabajo. Después te aviso cuando salga.', answer: 'Perfecto, mi vida ❤️ Cuidate mucho. Benja te manda un beso 😘', flag: '__FEDE_MESSAGE_SENT', t: '08:17', tAns: '08:17' },
      typing: false, unread: 1, replied: false
    };
    let chatOpen = false;
    const msgBadge = document.getElementById('msgBadge');
    function chatBadge() { if (!msgBadge) return; msgBadge.textContent = chat.unread; msgBadge.style.display = chat.unread ? 'flex' : 'none'; }
    chatBadge();
    function chatHTML() {
      const rows = chat.msgs.map((m) => '<div class="bubble ' + (m.from === 'me' ? 'me' : 'them') + '">' + esc(m.text) + '<small>' + m.t + (m.from === 'me' ? ' <span class="tick">✓✓</span>' : '') + '</small></div>').join('');
      const typing = chat.typing ? '<div class="bubble them typing" aria-label="Amor está escribiendo"><i></i><i></i><i></i></div>' : '';
      const note = (phase === 'phone' && window.__FEDE_MESSAGE_SENT && chat.replied) ? '<div class="chatNote">Listo. Guardá el teléfono para volver a la caja.</div>' : '';
      const field = chat.pending ? '<div class="chatField">' + esc(chat.pending.reply) + '</div>' : '<div class="chatField empty">Escribí un mensaje…</div>';
      return '<div class="chatHead">' + avatar('A', 'linear-gradient(135deg,#ff8fb1,#e8517f)', true) + '<div><b>Amor ❤️</b><small>' + (chat.typing ? 'escribiendo…' : 'en línea') + '</small></div></div>' +
        '<div class="chatScroll" id="chatScroll">' + rows + typing + note + '</div>' +
        '<div class="chatCompose">' + field + '<button id="sendMessage" class="chatSend" aria-label="Enviar mensaje"' + (chat.pending ? '' : ' disabled') + '>' + SVG_SEND + '</button></div>';
    }
    function chatBind() {
      const sc = document.getElementById('chatScroll'); if (sc) sc.scrollTop = sc.scrollHeight;
      const b = document.getElementById('sendMessage'); if (b) b.onclick = chatSend;
    }
    function chatRender() {
      if (!chatOpen) return;
      const had = phoneView.contains(document.activeElement) || phone.querySelector('.phoneFocused') && phoneView.contains(phone.querySelector('.phoneFocused'));
      phoneView.innerHTML = chatHTML(); chatBind();
      if (had) { const sb = document.getElementById('sendMessage'); const c = phoneButtons(); if (sb && !sb.disabled) focusPhoneEl(c, sb); else focusPhoneEl(c, phoneBack); }
    }
    function chatSend() {
      const p = chat.pending; if (!p) return;
      chat.msgs.push({ from: 'me', text: p.reply, t: p.t || phoneTime() }); chat.pending = null;
      if (p.flag) window[p.flag] = true;
      tone(660, .10, .045, 'sine'); setTimeout(() => tone(880, .12, .045, 'sine'), 120);
      chat.typing = true; chatRender();
      setTimeout(() => {   // Amor lo lee y contesta
        chat.typing = false; chat.replied = true; chat.msgs.push({ from: 'them', text: p.answer, t: p.tAns || phoneTime() });
        tone(520, .09, .05, 'sine'); setTimeout(() => tone(700, .11, .05, 'sine'), 110);
        if (!chatOpen) { chat.unread++; chatBadge(); if (!phoneOpen) phoneNotification('Amor', p.answer); }
        chatRender();
      }, 1700);
    }
    // la historia puede mandarle un mensaje nuevo al teléfono (con respuesta preparada)
    window.PHONE_CHAT_RECEIVE = (text, pending, t) => {
      chat.msgs.push({ from: 'them', text, t: t || phoneTime() }); chat.pending = pending || null; chat.replied = false;
      if (!chatOpen) { chat.unread++; chatBadge(); } chatRender();
    };

    const appContent = {
      camera: () => { const canvas = G.renderer.domElement; let shot = ''; try { shot = canvas.toDataURL('image/png'); } catch (e) {}
        return '<div class="camView">' + (shot ? '<img class="phonePhoto" src="' + shot + '" alt="Foto">' : '<div class="camEmpty">' + SVG_CAMBIG + '</div>') + '</div><button id="takePhoto" class="pill camShutter"><span class="ring"></span>Tomar foto</button><p id="cameraStatus" class="phoneHelp2">Cámara lista.</p>'; },
      gallery: () => '<div class="emptyState">' + SVG_PIC + '<b>Sin fotos</b><p id="galleryText">Todavía no hay fotos guardadas.</p></div>',
      messages: () => chatHTML(),
      phone: () => '<div class="listHead">Recientes</div>' +
        '<div class="row">' + avatar('A', '#e8517f') + '<div><b>Amor</b><span>Llamada entrante · hace 12 min</span></div></div>' +
        '<div class="row">' + avatar('M', '#6f7fd6') + '<div><b>Mamá</b><span>Ayer, 19:42</span></div></div>' +
        '<button id="callHome" class="pill green">' + SVG_PHONE + 'Llamar a casa</button><p id="callStatus" class="phoneHelp2"></p>',
      contacts: () => '<div class="listHead">Contactos</div>' +
        '<div class="row">' + avatar('A', '#e8517f') + '<div><b>Amor</b><span>Casa</span></div></div>' +
        '<div class="row">' + avatar('L', '#3f9d6a') + '<div><b>Lucho</b><span>Trabajo</span></div></div>' +
        '<div class="row">' + avatar('M', '#6f7fd6') + '<div><b>Mamá</b><span>Familia</span></div></div>',
      notes: () => '<div class="notePad"><textarea rows="7" placeholder="Anotá algo...">Comprar leche al salir. Pasar por la farmacia si queda tiempo.</textarea></div><p class="phoneHelp2">Notas guardadas en el teléfono.</p>',
      settings: () => '<div class="listHead">Ajustes</div>' +
        '<div class="setRow"><span>Modo</span><b>Normal</b></div><div class="setRow"><span>Red móvil</span><b>4G</b></div>' +
        '<div class="setRow"><span>Batería</span><b>92%</b></div><div class="setRow"><span>Sonido</span><i class="toggle on"></i></div>'
    };
    // Navegación completa del teléfono sin ratón: flechas/WASD + Enter, mando A/B y cruceta.
    let phoneFocusIndex = 0;
    // v59: solo cuentan los controles que se ven (antes entraban los de pantallas ocultas y el foco se quedaba trabado)
    function phoneButtons() {
      return [...phone.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled)')].filter(el => !el.closest('.hidden') && el.getClientRects().length > 0);
    }
    function focusPhoneEl(controls, el) {
      el.focus();
      phoneFocusIndex = controls.indexOf(el);
      phone.querySelectorAll('.phoneFocused').forEach(x => x.classList.remove('phoneFocused'));
      el.classList.add('phoneFocused');
    }
    function focusPhoneControl(indexDelta = 0) {
      const controls = phoneButtons();
      if (!controls.length) return;
      const current = controls.indexOf(document.activeElement);
      const idx = current < 0 ? 0 : (current + indexDelta + controls.length) % controls.length;
      focusPhoneEl(controls, controls[idx]);
    }
    // mueve el foco hacia donde apunta la cruceta/flechas (la cuadrícula de apps se recorre como se ve); si no hay nada en esa dirección, sigue en orden
    function phoneMove(dir) {
      const controls = phoneButtons();
      if (!controls.length) return;
      const cur = controls.indexOf(document.activeElement);
      if (cur < 0) { focusPhoneEl(controls, controls[0]); return; }
      const best = window.INPUT.pickDir(controls.map(el => el.getBoundingClientRect()), cur, dir);
      if (best >= 0) focusPhoneEl(controls, controls[best]);
      else focusPhoneControl(dir === 'up' || dir === 'left' ? -1 : 1);
    }
    // ayuda de botones del celu: con mando solo iconos Xbox, con teclado solo las teclas asignadas (en el celular táctil no se muestra)
    const phoneHint = document.createElement('div'); phoneHint.className = 'phonePadHint'; phone.appendChild(phoneHint);
    function phoneHintRender() {
      const I = window.INPUT, d = I.device();
      if (d === 'touch') { phoneHint.style.display = 'none'; return; }
      const nav = d === 'pad' ? '<i class="pg dpad">✚</i>' : '<kbd class="kc">↑</kbd><kbd class="kc">↓</kbd>';
      phoneHint.innerHTML = '<span>' + I.keyHtmlFor('interact') + ' Abrir</span><span>' + I.keyHtmlFor('cancel') + ' Atrás</span><span>' + nav + ' Mover</span><span>' + I.keyHtmlFor('phone') + ' Guardar</span>';
      phoneHint.style.display = 'flex';
    }
    window.addEventListener('refugio:device', () => { if (phoneOpen) phoneHintRender(); });
    window.addEventListener('refugio:input', () => { if (phoneOpen) phoneHintRender(); });
    function phoneOpened() { phoneHintRender(); setTimeout(() => focusPhoneControl(0), 40); }
    function phoneActivate() {
      if (!phoneOpen || performance.now() - lastPhoneActivation < 260) return;
      lastPhoneActivation = performance.now();
      if (!phone.contains(document.activeElement)) focusPhoneControl(0);
      const el = document.activeElement;
      if (el && phone.contains(el) && el.tagName === 'BUTTON') el.click();
    }
    function phoneBackAction() {
      if (!phoneOpen) return;
      if (!phoneView.classList.contains('hidden')) phoneBack.click();
      else closePhone();
    }
    window.PHONE_CONTROLLER_ACTION = (action) => {
      if (action === 'toggle') { if (window.MENU && window.MENU.isOpen && window.MENU.isOpen()) return true; if (phoneOpen) closePhone(); else if (alarmStarted) openEmergencyPhone(); else openPhone(); return true; }
      if (phase === 'decide') { if (action === 'back') { choose('keep'); return true; } return false; }   // v82: A (accept) sigue por player.interact → choose('open')
      if (modal === 'register') {
        if (action === 'accept') doPay();
        if (action === 'back') cancelRegister();
        return true;
      }
      if (!phoneOpen) return false;
      if (action === 'up' || action === 'down' || action === 'left' || action === 'right') phoneMove(action);
      if (action === 'accept') phoneActivate();
      if (action === 'back') phoneBackAction();
      return true;
    };
    document.addEventListener('keydown', e => {
      if (!phoneOpen) return;
      if (window.INPUT.capturing || window.INPUT.uiKey(e)) return;   // v81
      const tg = document.activeElement, typing = !!tg && (tg.tagName === 'TEXTAREA' || tg.tagName === 'INPUT');   // v83: escribiendo en Notas las letras son letras (E, N, WASD, Espacio…)
      if (typing && e.code !== 'Tab') return;
      const nd = window.INPUT.navDir(e);
      if (e.code === 'Tab') { e.preventDefault(); focusPhoneControl(e.shiftKey ? -1 : 1); }
      else if (nd) { e.preventDefault(); phoneMove(nd); }
      else if (e.code === 'Enter' || e.code === 'Space' || window.INPUT.matches(e, 'interact')) { e.preventDefault(); phoneActivate(); }          // v83: también la tecla asignada a «Interactuar»
      else if (e.code === 'Backspace' || window.INPUT.matches(e, 'cancel')) { e.preventDefault(); phoneBackAction(); }                         // v83: y la asignada a «Volver»
    });
    let lastApp = null;
    function showHome() {
      chatOpen = false; phoneView.classList.add('hidden'); phoneView.classList.remove('chatMode'); phoneHome.classList.remove('hidden');
      phoneBack.classList.add('hidden'); phoneTitle.textContent = 'FEDE';
      setTimeout(() => { const el = lastApp && phone.querySelector('.app[data-app="' + lastApp + '"]'); if (el) focusPhoneEl(phoneButtons(), el); else focusPhoneControl(0); }, 0);
    }
    function showApp(key) {
      lastApp = key; phoneHome.classList.add('hidden'); phoneView.classList.remove('hidden'); phoneBack.classList.remove('hidden');
      phoneTitle.textContent = ({ camera: 'Cámara', gallery: 'Galería', messages: 'Mensajes', phone: 'Teléfono', contacts: 'Contactos', notes: 'Notas', settings: 'Ajustes' })[key] || 'FEDE';
      chatOpen = key === 'messages'; phoneView.classList.toggle('chatMode', chatOpen);
      if (chatOpen) { chat.unread = 0; chatBadge(); }
      phoneView.innerHTML = appContent[key]();
      if (chatOpen) chatBind();
      setTimeout(() => { const sb = chatOpen && document.getElementById('sendMessage'); if (sb && !sb.disabled) focusPhoneEl(phoneButtons(), sb); else focusPhoneControl(0); }, 0);
      if (key === 'camera') { const b = document.getElementById('takePhoto'); if (b) b.onclick = () => { const st = document.getElementById('cameraStatus'); st.textContent = 'Foto tomada (vista previa guardada en esta sesión).'; }; }
      if (key === 'phone') { const b = document.getElementById('callHome'); if (b) b.onclick = () => { document.getElementById('callStatus').textContent = 'No se pudo establecer la llamada.'; }; }
    }
    document.querySelectorAll('.app').forEach(btn => btn.addEventListener('click', (ev) => {
      ev.preventDefault(); ev.stopPropagation(); if (!phoneOpen) return;
      showApp(btn.dataset.app);
    }));
    phoneBack.addEventListener('click', showHome);

    phoneClose.addEventListener('click', () => {
      closePhone();
    });
    document.addEventListener('keydown', e => {
      if (window.INPUT.capturing || window.INPUT.uiKey(e)) return;   // v81: con el menú abierto la caja y el celu no reciben teclas
      if (modal === 'register') {
        if (['Enter', 'Space'].includes(e.code) || window.INPUT.matches(e, 'interact')) { e.preventDefault(); if (!e.repeat) doPay(); }
        else if (e.code === 'Escape' || e.code === 'Backspace' || window.INPUT.matches(e, 'cancel')) { e.preventDefault(); if (!e.repeat) cancelRegister(); }
        else if (e.code === 'Tab') e.preventDefault();
        return;
      }
      if (window.INPUT.matches(e, 'phone') && !e.repeat) {
        if (window.MENU && window.MENU.isOpen && window.MENU.isOpen()) return;   // con el menú abierto, Q no hace nada
        e.preventDefault(); e.stopImmediatePropagation();
        if (phase === 'decide' || phase === 'ending' || window.__CUTSCENE) return;
        if (phoneOpen) closePhone();
        else if (alarmStarted) openEmergencyPhone();
        else openPhone();
      }
      if (e.code === 'Escape' && phoneOpen) closePhone();
    });

    // ============================================================
    //  Utilidades de la historia
    // ============================================================
    const $ = (id) => document.getElementById(id);
    const npcByName = (nm) => npcs.find(n => n.name === nm);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const vanish = (n) => { if (n.g.parent && n.g.position.x < 500 && (n.name === 'Sombra' || n.name === 'Beto?' || n._eng) && typeof Characters !== 'undefined' && Characters.puff) { try { Characters.puff(n.g.parent, n.g.position, n.name === 'Sombra' ? 1.1 : 1.4); } catch (e) {} }   // v102: se deshacen en una nube de humo
      n.frozen = true; n.script = null; n.g.position.set(999, 0, 999); if (n.g.parent) n.g.parent.remove(n.g); };
    window.STORY_PROMPT = '';

    // ---- sonidos extra ----
    const knock = () => [0, 170, 340].forEach(d => setTimeout(() => tone(85, .12, .16, 'square'), d));
    const creak = () => { tone(150, .35, .05, 'sawtooth'); setTimeout(() => tone(190, .3, .04, 'sawtooth'), 160); };
    const slam = () => { tone(55, .4, .16, 'square'); setTimeout(() => tone(900, .08, .05, 'square'), 90); };
    const scream = () => { tone(900, .7, .08, 'sawtooth'); setTimeout(() => tone(1250, .6, .07, 'sawtooth'), 120); };

    // ============================================================
    //  Rutas reales: A* sobre una grilla con los colisionadores del mundo
    //  (así los NPC rodean góndolas y mostradores y no se amontonan)
    // ============================================================
    const CELL = 0.25, GX0 = -11.5, GZ0 = -10.6, GW = 92, GH = 300;
    let gridCache = { n: -1, b: null };
    function blockedGrid() {
      // v104: la clave ya no es solo la cantidad de colisiones (si se quitaba una pila y se ponía otra, la cantidad no cambiaba y la ruta seguía rodeando cajas que ya no estaban)
      const sig = (() => { let s = 0; const cs = world.colliders; for (let i = 0; i < cs.length; i++) { const c = cs[i]; s += c.minX * 3.1 + c.maxX * 5.3 + c.minZ * 7.7 + c.maxZ * 11.9; } return cs.length + ':' + s.toFixed(3); })();
      if (gridCache.n === sig) return gridCache.b;
      const r = 0.4, b = new Uint8Array(GW * GH);
      for (const c of world.colliders) {
        const i0 = Math.max(0, Math.floor((c.minX - r - GX0) / CELL)), i1 = Math.min(GW - 1, Math.floor((c.maxX + r - GX0) / CELL));
        const j0 = Math.max(0, Math.floor((c.minZ - r - GZ0) / CELL)), j1 = Math.min(GH - 1, Math.floor((c.maxZ + r - GZ0) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = GX0 + (i + 0.5) * CELL, z = GZ0 + (j + 0.5) * CELL;
          const dx = x - clamp(x, c.minX, c.maxX), dz = z - clamp(z, c.minZ, c.maxZ);
          if (dx * dx + dz * dz < r * r) b[j * GW + i] = 1;
        }
      }
      gridCache = { n: sig, b };
      return b;
    }
    function findPath(sx, sz, tx, tz) {
      const blocked = blockedGrid();
      const cellOf = (x, z) => [clamp(Math.floor((x - GX0) / CELL), 0, GW - 1), clamp(Math.floor((z - GZ0) / CELL), 0, GH - 1)];
      const free = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !blocked[j * GW + i];
      const nearest = (i, j) => {
        if (free(i, j)) return [i, j];
        for (let r = 1; r < 40; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          if (free(i + di, j + dj)) return [i + di, j + dj];
        }
        return [i, j];
      };
      const cx = (i) => GX0 + (i + 0.5) * CELL, cz = (j) => GZ0 + (j + 0.5) * CELL;
      const [si, sj] = nearest(...cellOf(sx, sz));
      const goalRaw = cellOf(tx, tz);
      const goalFree = free(goalRaw[0], goalRaw[1]);
      const [ti, tj] = nearest(goalRaw[0], goalRaw[1]);
      const N = GW * GH, g = new Float32Array(N).fill(1e9), parent = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const hn = [], hf = [];
      const push = (n, f) => { let k = hn.length; hn.push(n); hf.push(f); while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= hf[k]) break; [hn[p], hn[k]] = [hn[k], hn[p]]; [hf[p], hf[k]] = [hf[k], hf[p]]; k = p; } };
      const pop = () => { const top = hn[0], ln = hn.pop(), lf = hf.pop(); if (hn.length) { hn[0] = ln; hf[0] = lf; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; if (l < hn.length && hf[l] < hf[m]) m = l; if (r < hn.length && hf[r] < hf[m]) m = r; if (m === k) break; [hn[m], hn[k]] = [hn[k], hn[m]]; [hf[m], hf[k]] = [hf[k], hf[m]]; k = m; } } return top; };
      const heur = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return (dx + dz) + (1.414 - 2) * Math.min(dx, dz); };
      const s = sj * GW + si; g[s] = 0; push(s, heur(si, sj));
      let found = false;
      while (hn.length) {
        const cur = pop(); if (closed[cur]) continue; closed[cur] = 1;
        const ci = cur % GW, cj = (cur / GW) | 0;
        if (ci === ti && cj === tj) { found = true; break; }
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di, nj = cj + dj;
          if (!free(ni, nj)) continue;
          if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue;      // sin cortar esquinas
          const nid = nj * GW + ni, ng = g[cur] + (di && dj ? 1.414 : 1);
          if (ng < g[nid]) { g[nid] = ng; parent[nid] = cur; push(nid, ng + heur(ni, nj)); }
        }
      }
      if (!found) return [[tx, tz]];
      const cells = []; for (let c = tj * GW + ti; c !== -1; c = parent[c]) cells.push([cx(c % GW), cz((c / GW) | 0)]);
      cells.reverse();
      if (goalFree) cells[cells.length - 1] = [tx, tz];
      // suavizado: quedarse con los puntos necesarios (línea de visión sobre la grilla)
      const los = (a, b) => {
        const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / 0.1);
        for (let k = 0; k <= n; k++) { const [i, j] = cellOf(a[0] + dx * k / n, a[1] + dz * k / n); if (!free(i, j)) return false; }
        return true;
      };
      const out = []; let a = 0;
      while (a < cells.length - 1) {
        let b = cells.length - 1;
        while (b > a + 1 && !los(cells[a], cells[b])) b--;
        out.push(cells[b]); a = b;
      }
      return out.length ? out : [[tx, tz]];
    }
    // v104: la sombra se lleva a su víctima POR LA PUERTA (primero al hueco, después afuera) y no en línea recta a través de la pared y las cajas
    function dragOut(sh, done) {
      sh.solidWalk = true; NPC.colliders = world.colliders;
      sh.goTo(0, 12.6, 2.8, () => sh.goTo(0, 9.0, 2.6, done));
    }
    function walkTo(n, x, z, speed, cb) {
      const pts = findPath(n.g.position.x, n.g.position.z, x, z);
      let i = 0;
      const step = () => { if (i >= pts.length) { n.speed = 1.1; if (cb) cb(); return; } const p = pts[i++]; n.goTo(p[0], p[1], speed, step); };
      step();
    }

    // ============================================================
    //  Interacción con E / A
    // ============================================================
    const SPOT = { x: 0.2, z: 1.5 };                         // puesto del cajero en la caja 3
    const nearSpot = (r = 1.5) => Math.hypot(player.pos.x - SPOT.x, player.pos.z - SPOT.z) < r;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.78, 40), new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(SPOT.x, 0.03, SPOT.z); ring.visible = false; G.scene.add(ring);

    let entered = false;
    const originalDoAction = player.doAction.bind(player);
    player.doAction = function () {
      if (takeMed()) return;
      if (takePistol()) return;
      if (moveCrates()) return;
      if (attemptCar()) return;
      if (askStreetNpc()) return;
      if (phase === 'decide') { choose('open'); return; }
      if (phase === 'serve') {
        if (tryScan()) return;
        if (SV.state === 'charge' && !player.held && nearSpot(2.6)) { openRegister(); return; }
      }
      originalDoAction();
    };

    // ============================================================
    //  Caja 3 (v45): 3 clientes normales + Doña Rosa.
    //  Cada cliente: llega → pone sus productos en la cinta → Fede agarra cada uno [E]
    //  y lo pasa por el escáner [E] → cobra [E] → elige efectivo/tarjeta → el cliente se va.
    // ============================================================
    const regEl = registerScreen;
    const regCust = $('regCust'), regTotal = $('regTotal'), regPay = $('regPay'), regTxt = $('regPayTxt');
    const scanHud = $('scanHud'), scanWho = $('scanWho'), scanCount = $('scanCount'), scanList = $('scanList'), scanSub = $('scanSub');
    const fmt = (n) => '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const SCAN = { x: 0.85, z: 0.05 };           // escáner (luz roja) de la caja 3
    const QUEUE = { x: -0.8, z: -1.3 };          // donde se para el cliente, frente a la cinta
    const BELT_X0 = -1.75, BELT_DX = 0.42;       // productos sobre la cinta (x de -1.75 a -0.5)
    const ik = () => window.INPUT.promptKey(!!player.usingPad, !!(window.TOUCH && window.TOUCH.enabled));   // v59: A / ✋ / tecla según lo que se use
    const ck = () => (player.usingPad ? window.INPUT.padName((window.INPUT.padOf('cancel').find(x => x != null) ?? 1)) : 'Esc');
    const scanReach = () => Math.hypot(player.pos.x - SCAN.x, player.pos.z - SCAN.z) < 2.3;
    const SERVE_LIST = [
      { name: 'Joaquín', look: { skin: 0xd9a07a, shirt: 0x2f6fd6, pants: 0x3a3f4c, hair: 'short', hairColor: 0x2a1c12, sub: '#bfe0ff' },
        items: [['gaseosa', 'Gaseosa', 1800], ['galletitas', 'Galletitas', 1350]], pay: 'tarjeta',
        hi: 'Buen día. Solo esto, gracias.', bye: '¡Gracias, che! ¡Buen día!' },
      { name: 'Doña Elena', look: { skin: 0xf0b090, shirt: 0xe05a5a, skirt: 0x3a3a48, hair: 'long', hairColor: 0x6b3f1d, sub: '#ffd0d0' },
        items: [['leche', 'Leche', 1450], ['fideos', 'Fideos', 1290], ['aceite', 'Aceite', 2900]], pay: 'efectivo',
        hi: 'Hola, querido. Esto es lo de hoy.', bye: 'Muchas gracias, hasta luego.' },
      { name: 'Don Ramón', existing: true,
        items: [['arroz', 'Arroz', 1700], ['atun', 'Atún', 2100], ['agua', 'Agua', 900], ['cereal', 'Cereal', 3100]], pay: 'efectivo',
        hi: 'Buenas. Ya me estaba cansando de esperar, ¿eh?', bye: 'Gracias. Que andes bien.' },
      { name: 'Doña Rosa', existing: true, rosa: true,
        items: [['yerba', 'Yerba mate', 2450]], pay: 'efectivo' }
    ];
    const SV = { i: -1, order: null, cust: null, state: 'idle', items: [], bagged: [], lines: [], scanned: 0, total: 0 };
    // state: idle → arriving → scan → charge → pay → done

    function screen3D(extra) {
      const sc = world.registerScreen; if (!sc) return;
      const st = { idle: ['LIBRE', '#1f8f4e'], arriving: ['LLEGA CLIENTE', '#1f8f4e'], scan: ['ESCANEANDO', '#2f6fd6'], charge: ['LISTO PARA COBRAR', '#d98a1a'], pay: ['COBRANDO', '#d98a1a'], done: ['COBRADO ✓', '#1f8f4e'] }[SV.state] || ['LIBRE', '#1f8f4e'];
      const btn = (SV.lines.length || SV.state === 'charge') ? ({ scan: 'off', charge: 'ready', pay: 'ready', done: 'down' }[SV.state]) : undefined;
      sc.draw(Object.assign({ lines: SV.lines, total: fmt(SV.total), status: st[0], color: st[1], btn }, extra || {}));
    }
    function scanHudRender() {
      if (!SV.order || SV.state === 'idle' || SV.state === 'arriving') { scanHud.classList.add('hidden'); return; }
      scanHud.classList.remove('hidden');
      scanWho.textContent = SV.order.name;
      scanCount.textContent = SV.scanned + '/' + SV.order.items.length;
      scanSub.textContent = fmt(SV.total);
      scanList.innerHTML = SV.order.items.map((it, k) => '<li class="' + (k < SV.scanned ? 'ok' : '') + '"><span>' + it[1] + '</span><b>' + (k < SV.scanned ? fmt(it[2]) : '') + '</b></li>').join('');
    }
    // los productos que ya se escanearon quedan en este orden (el HUD los marca en el orden en que se pasan)
    // (v46) el cliente trae una bolsa y saca sus productos uno por uno sobre la cinta (animación simple)
    function makeBag(n, c, idx) {
      const col = [0xd9b27c, 0x3f8f5a, 0xe9962e, 0x4a78c2][Math.max(0, idx || 0) % 4];
      const g = new THREE.Group();
      if (n._holder) n._holder.visible = false;   // v87: Don Ramón ya traía una canasta en la mano: no se dibuja junto con la bolsa (se veían dos bolsas)
      const put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
      if (c && c.rosa) {                                                      // Doña Rosa: trae la yerba en la mano, sin bolsa
        put(Products.item('yerba', 'Yerba mate'), 0, 0, 0);
        g.position.set(0.08, 1.02, 0.46); g.userData.simple = true;
        n.g.add(g); g.userData.prevCarry = n.carry; n.carry = 'box';
        return g;
      }
      put(Toon.box(0.36, 0.34, 0.2, col, 0.014), 0, 0.17, 0);                 // cuerpo
      put(Toon.box(0.3, 0.012, 0.14, 0x2b2118, 0.004), 0, 0.343, 0);          // boca abierta
      put(Toon.box(0.016, 0.16, 0.016, col, 0.006), -0.09, 0.42, 0);          // manijas
      put(Toon.box(0.016, 0.16, 0.016, col, 0.006), 0.09, 0.42, 0);
      put(Toon.box(0.2, 0.016, 0.016, col, 0.006), 0, 0.5, 0);
      g.position.set(0, 0.78, 0.5);                                           // en brazos, frente al cliente
      n.g.add(g);
      g.userData.prevCarry = n.carry; n.carry = 'box';                        // brazos al frente
      return g;
    }
    function unpackBag(n, bag) {
      return new Promise((res) => {
        const items = SV.order.items.map((it, k) => {
          const m = Products.item(it[0], it[1]);
          m.userData.order = true; m.userData.price = it[2]; m.userData.label = it[1];
          m.userData.end = new THREE.Vector3(BELT_X0 + k * BELT_DX, 0.965 + m.userData.half, (k % 2 ? 0.12 : -0.12));
          m.userData.rotEnd = (k % 3 - 1) * 0.35;
          m.userData.from = new THREE.Vector3(); m.userData.go = false; m.userData.landed = false;
          m.visible = false; G.scene.add(m);
          return m;
        });
        SV.items = items;
        const T0 = 350, GAP = 520, FLY = 460;
        const tStart = performance.now();
        let pulse = 0, over = false;
        const finish = () => {
          if (over) return; over = true;
          if (bag.userData.simple) { if (bag.parent) bag.parent.remove(bag); }
          else if (n.arms && n.arms[1]) { n.arms[1].add(bag); bag.position.set(0, -0.83, 0.02); bag.scale.set(1, 0.45, 1); bag.rotation.set(0, 0, 0); }
          else { bag.visible = false; }
          n.carry = bag.userData.prevCarry || null;
          res();
        };
        const frame = (now) => {
          if (over) return;
          if (phase !== 'serve') { items.forEach((m) => { if (!m.userData.landed) m.visible = false; }); finish(); return; }
          const t = now - tStart;
          items.forEach((m, k) => {
            const u0 = m.userData, s0 = T0 + k * GAP;
            if (t < s0 || u0.landed) return;
            if (!u0.go) { u0.go = true; m.visible = true; bag.getWorldPosition(u0.from); if (bag.userData.simple) bag.visible = false; else u0.from.y += 0.35; pulse = 1; tone(300 + k * 55, .05, .04, 'triangle'); }
            const u = Math.min(1, (t - s0) / FLY), e = u * u * (3 - 2 * u);
            m.position.lerpVectors(u0.from, u0.end, e); m.position.y += Math.sin(Math.PI * u) * 0.3;
            m.scale.setScalar(0.6 + 0.4 * e); m.rotation.y = u0.rotEnd + (1 - u) * 2.4;
            if (u >= 1) {
              u0.landed = true; m.position.copy(u0.end); m.scale.setScalar(1); m.rotation.y = u0.rotEnd;
              world.items.push(m); tone(520, .05, .04, 'triangle');
            }
          });
          if (pulse > 0) { pulse = Math.max(0, pulse - 0.07); bag.scale.set(1 + 0.08 * pulse, 1 - 0.12 * pulse, 1 + 0.08 * pulse); }
          if (items.every((m) => m.userData.landed) && t > T0 + (items.length - 1) * GAP + FLY + 200) { finish(); return; }
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    }
    function removeFromWorld(m) {
      if (m.parent) m.parent.remove(m);
      const ix = world.items.indexOf(m); if (ix >= 0) world.items.splice(ix, 1);
    }
    function despawn(n) {
      setTimeout(() => { G.scene.remove(n.g); const ix = npcs.indexOf(n); if (ix >= 0) npcs.splice(ix, 1); }, 0);
    }

    // Fede pasa el producto que tiene en la mano por el escáner
    function tryScan() {
      const h = player.held;
      if (!h || !h.userData.order || SV.state !== 'scan' || !scanReach()) return false;
      player.R.remove(h); player.held = null;
      h.scale.set(1, 1, 1); h.rotation.set(0, Math.PI, 0);
      h.position.set(SCAN.x, 0.99 + h.userData.half, SCAN.z);
      G.scene.add(h);
      tone(1650, .09, .07, 'square'); setTimeout(() => tone(1650, .06, .05, 'square'), 120);
      player.rumble && player.rumble(60, 0.2);
      tick('rosa');
      SV.scanned++; SV.total += h.userData.price; SV.lines.push([h.userData.label, fmt(h.userData.price)]);
      const slot = SV.bagged.length; SV.bagged.push(h);
      setTimeout(() => { h.scale.set(1, 1, 1); h.position.set(2.0 + ((slot % 2) - 0.5) * 0.1, 1.26 + h.userData.half * 0.45, 0.15 + (slot > 1 ? 0.05 : -0.05)); h.rotation.set(0, (slot % 3 - 1) * 0.4, 0); }, 280);
      if (SV.scanned >= SV.order.items.length) {
        SV.state = 'charge';
        objectiveSet('Todo escaneado. Pulsá {interact} en tu puesto (caja 3) para COBRAR ' + fmt(SV.total) + '.');
        notify('Todo escaneado · TOTAL ' + fmt(SV.total), 3200);
      } else {
        if (window.SFX) SFX.scan(); notify('ESCANEADO · ' + h.userData.label + ' ' + fmt(h.userData.price), 1500);
      }
      scanHudRender(); screen3D();
      return true;
    }

    // ---- cobro (v46): zoom a la pantalla, un solo botón COBRAR (teclado, mouse, toque o mando) ----
    const Zoom = { k: 0, want: false, fov0: 70 };
    const ZP = { eye: new THREE.Vector3(1.19, 1.62, 0.56), look: new THREE.Vector3(1.5, 1.5, -0.3), fov: 52 };
    const _zq = new THREE.Quaternion(), _zq0 = new THREE.Quaternion(), _zm = new THREE.Matrix4(), _ze = new THREE.Euler(), _zb = new THREE.Vector3();
    _zm.lookAt(ZP.eye, ZP.look, new THREE.Vector3(0, 1, 0)); _zq.setFromRotationMatrix(_zm);
    const zoomCam = (dt, cam) => {          // zoom a la pantalla de la caja
      if (!Zoom.want && Zoom.k <= 0) return false;
      Zoom.k = clamp(Zoom.k + (Zoom.want ? 1 : -1) * dt * 2.2, 0, 1);
      if (Zoom.k <= 0 && !Zoom.want) { cam.fov = Zoom.fov0; cam.updateProjectionMatrix(); return false; }
      const e = Zoom.k * Zoom.k * (3 - 2 * Zoom.k);
      _zb.set(player.pos.x, 1.65, player.pos.z);
      _ze.set(player.pitch, player.yaw, 0, 'YXZ'); _zq0.setFromEuler(_ze);
      cam.position.lerpVectors(_zb, ZP.eye, e);
      cam.quaternion.copy(_zq0).slerp(_zq, e);
      cam.fov = Zoom.fov0 + (ZP.fov - Zoom.fov0) * e; cam.updateProjectionMatrix();
      return true;
    };
    window.CAM_ZOOM = (dt, cam) => raidCam(dt, cam) || zoomCam(dt, cam);   // lo llama player.update(): true = la cámara la maneja la historia
    function openRegister() {
      if (modal || SV.state !== 'charge') return;
      modal = 'register'; SV.state = 'pay'; window.PHONE_IS_OPEN = true; window.STORY_PROMPT = '';
      regCust.textContent = SV.order.name;
      regTotal.textContent = fmt(SV.total);
      regTxt.textContent = 'COBRAR'; regPay.disabled = false; regPay.classList.remove('done');
      Zoom.fov0 = G.camera.fov; Zoom.want = true;
      scanHud.classList.add('hidden');
      regEl.classList.remove('hidden'); document.exitPointerLock?.();
      objectiveSet(window.INPUT.device() === 'pad' ? 'CAJA · Apretá {interact} para COBRAR. Volver: {menuBack}.' : 'CAJA · Tocá COBRAR ({interact} o Enter). Volver: {menuBack}.');
      setTimeout(() => regPay.focus(), 0);
      screen3D();
    }
    function cancelRegister() {
      if (modal !== 'register' || SV.state !== 'pay') return;
      modal = null; SV.state = 'charge'; Zoom.want = false;
      regEl.classList.add('hidden'); window.PHONE_IS_OPEN = false;
      relock();
      objectiveSet('Todo escaneado. Pulsá {interact} en tu puesto (caja 3) para COBRAR ' + fmt(SV.total) + '.');
      scanHudRender(); screen3D();
    }
    function doPay() {
      if (modal !== 'register' || SV.state !== 'pay' || Zoom.k < 0.85) return;
      SV.state = 'done'; regPay.disabled = true; regPay.classList.add('done'); regTxt.textContent = '✓ COBRADO';
      tone(1050, .12, .08, 'sine'); setTimeout(() => tone(1320, .14, .07, 'sine'), 150);
      player.rumble && player.rumble(80, 0.3);
      screen3D();
      setTimeout(finishCustomer, 1200);
    }
    regPay.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); doPay(); });

    function finishCustomer() {
      if (SV.state !== 'done') return;
      regEl.classList.add('hidden'); modal = null; window.PHONE_IS_OPEN = false; Zoom.want = false;
      relock();
      const o = SV.order, n = SV.cust, bag = SV.bagged.slice(), total = SV.total, last = !!o.rosa;
      scanHudRender(); scanHud.classList.add('hidden');
      if (window.SFX) SFX.cash(); notify('COBRADO · ' + fmt(total), 2200);
      setTimeout(() => bag.forEach(removeFromWorld), 700);          // se lleva sus bolsas
      if (last) {                                                    // Doña Rosa: sigue la historia
        phase = 'paid'; ring.visible = false;
        objectiveSet('Doña Rosa se despide.');
        say('FEDE', 'Listo, señora. Acá tiene su factura. ¡Que tenga buen día!', 2600, '#ffffff');
        setTimeout(() => say('DOÑA ROSA', 'Gracias, querido. Hasta mañana.', 2400, '#e6d3ff'), 2700);
        SV.state = 'idle'; screen3D();
        setTimeout(() => triggerAlert(), 3600);
        return;
      }
      say(o.name.toUpperCase(), o.bye, 2400, (o.look && o.look.sub) || '#e6d3ff');
      objectiveSet('Bien hecho. Viene el próximo cliente…');
      SV.state = 'idle'; SV.lines = []; SV.total = 0; SV.scanned = 0;
      screen3D({ hint: 'GRACIAS · BUEN DÍA' });
      if (n) { n.setExpression && n.setExpression('happy'); walkTo(n, 0.4, -11.6, 1.7, () => despawn(n)); }
      setTimeout(() => startCustomer(SV.i + 1), 1400);
    }

    async function startCustomer(i) {
      if (phase !== 'serve') return;
      const c = SERVE_LIST[i]; if (!c) return;
      SV.i = i; SV.order = c; SV.state = 'arriving'; SV.items = []; SV.bagged = []; SV.lines = []; SV.scanned = 0; SV.total = 0;
      const n = prepareCustomer(i);
      SV.cust = n;
      const bag = ensureBag(n, c, i);
      prepareCustomer(i + 1);                                  // el que sigue ya espera detrás, dentro del súper
      objectiveSet('OBJETIVO 3 · Atendé a los clientes de la caja 3 (' + (i + 1) + '/' + SERVE_LIST.length + ').');
      scanHudRender(); screen3D({ hint: 'SIGUIENTE CLIENTE…' });
      await new Promise((res) => {
        let done = false; const go = () => { if (!done) { done = true; res(); } };
        walkTo(n, QUEUE.x, QUEUE.z, 1.7, go);
        setTimeout(() => { if (!done) { n.script = null; n.g.position.set(QUEUE.x, n.g.position.y, QUEUE.z); go(); } }, 15000);   // por si se atasca
      });
      if (phase !== 'serve') return;
      n.g.rotation.y = 0; n.speed = 1.1;
      if (c.rosa) {
        await dialogue([
          ['DOÑA ROSA', 'Disculpame, querido… ¿me cobrás esta yerba?', 3000, '#e6d3ff'],
          ['FEDE', 'Sí, señora, ahora se la facturo.', 2400, '#ffffff'],
          ['DOÑA ROSA', 'Ay, cada vez está todo más caro…', 2800, '#e6d3ff']
        ]);
      } else {
        say(c.name.toUpperCase(), c.hi, 2600, c.look ? c.look.sub : '#cfe6ff');
        await delay(1500);
      }
      if (phase !== 'serve') return;
      objectiveSet('OBJETIVO 3 · ' + c.name + ' saca sus cosas de la bolsa…');
      await unpackBag(n, bag);
      if (phase !== 'serve') return;
      SV.state = 'scan';
      objectiveSet('Escaneá los productos: mirá uno y pulsá ' + ik() + ' para agarrarlo; cerca del escáner (luz roja) pulsá ' + ik() + ' para pasarlo.');
      scanHudRender(); screen3D({ hint: 'PASÁ LOS PRODUCTOS' });
    }
    // ============================================================
    //  (v47) Clientes ya dentro del súper + cajeros que atienden de verdad + gente que entra y sale
    // ============================================================
    const LINE2 = { x: -0.8, z: -2.6 };                        // segundo en la fila de la caja 3
    const INSIDE = [[-3.5, -6.5], [3.5, -5.5], [-1.5, -4.6]];  // dónde esperan/aparecen los clientes (adentro)
    function ensureBag(n, c, idx) { if (!n._bag) n._bag = makeBag(n, c, idx); return n._bag; }
    function prepareCustomer(i) {
      const c = SERVE_LIST[i]; if (!c) return null;
      let n = npcByName(c.name);
      if (!n) {
        const sp = INSIDE[i % INSIDE.length];
        n = new NPC(G.scene, Object.assign({ name: c.name, x: sp[0], z: sp[1], yaw: 0, turn: true }, c.look)); npcs.push(n);
      }
      ensureBag(n, c, i);
      if (!n._prep) { n._prep = true; const sp = i === 0 ? QUEUE : LINE2; walkTo(n, sp.x, sp.z, 1.5, () => { n.g.rotation.y = 0; }); }
      return n;
    }
    const goP = (n, x, z, speed) => new Promise((res) => {
      let d = false; const go = () => { if (!d) { d = true; res(); } };
      walkTo(n, x, z, speed || 1.4, go);
      setTimeout(() => { if (!d) { n.script = null; n.g.position.set(x, n.g.position.y, z); go(); } }, 16000);
    });
    const AMB = { n: 0, shoppers: 0 };
    const AMB_LOOKS = [
      { skin: 0xd9a07a, shirt: 0xe05a5a, pants: 0x2a2f3a, hair: 'short', hairColor: 0x2a1c12, sub: '#ffd0d0' },
      { skin: 0xf0b090, shirt: 0x39c5bb, skirt: 0x3a3a48, hair: 'long', hairColor: 0x7a4a22, sub: '#c9f7d6' },
      { skin: 0xb9805a, shirt: 0xf2c230, pants: 0x1f2a44, hair: 'curly', hairColor: 0x2a1a0e, sub: '#fff1a8' },
      { skin: 0xe0a074, shirt: 0x6b4fc7, pants: 0x2a2a35, hair: 'flat', hairColor: 0x151515, sub: '#e6d3ff' },
      { skin: 0xc68a5c, shirt: 0x4a78c2, skirt: 0x2b3a67, hair: 'ponytail', hairColor: 0x3a2414, sub: '#cfe6ff' },
      { skin: 0xf0b090, shirt: 0x8a8f98, pants: 0x4a4a55, hair: 'bald', hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0xbdbdbd, sub: '#e0e0e0' }
    ];
    const AMB_LINES = ['Buen día.', 'Qué fila, ¿no?', 'Solo llevo esto.', '¿Aceptan tarjeta?', 'Qué calor hoy.'];
    function spawnAtDoor() {
      const look = AMB_LOOKS[AMB.n % AMB_LOOKS.length];
      const n = new NPC(G.scene, Object.assign({ name: 'Cliente ' + (++AMB.n), x: 0.2 + Math.random() * 0.8, z: -10.3, yaw: 0, turn: true, lines: AMB_LINES }, look));
      npcs.push(n); return n;
    }
    const DOOR_OUT = { x: 0.4, z: -11.6 };
    const leaveStore = (n) => { n.setExpression && n.setExpression('happy'); walkTo(n, DOOR_OUT.x, DOOR_OUT.z, 1.5, () => despawn(n)); };
    const laneSpot = (L, k) => ({ x: L.x - 0.8, z: -1.3 - k * 1.25 });
    // Cada cajero (Lucho en la caja 1, Marta en la caja 2): cliente al frente → escanea → se va; el siguiente avanza; entra uno nuevo.
    async function runLane(L) {
      if (L.running) return; L.running = true;
      while (!alarmStarted) {
        const cash = npcByName(L.cashier);
        if (!cash || cash.frozen) { await delay(1500); continue; }
        while (L.line.length < 3) {                         // entra gente nueva por la puerta y se suma a la fila
          const n = spawnAtDoor(); L.line.push(n);
          const sp = laneSpot(L, L.line.length - 1); walkTo(n, sp.x, sp.z, 1.5, () => { n.g.rotation.y = 0; });
          await delay(900);
        }
        const front = L.line[0], s0 = laneSpot(L, 0);
        await goP(front, s0.x, s0.z, 1.4);
        if (alarmStarted) break;
        front.g.rotation.y = 0;
        cash.scanning = true; await delay(3500 + Math.random() * 2800); cash.scanning = false;
        if (alarmStarted) break;
        L.line.shift(); leaveStore(front);
        L.line.forEach((n, k) => { const sp = laneSpot(L, k); walkTo(n, sp.x, sp.z, 1.3, () => { n.g.rotation.y = 0; }); });
        await delay(1500 + Math.random() * 2000);
      }
      const c = npcByName(L.cashier); if (c) c.scanning = false;
      L.running = false;
    }
    const LANE_L = { cashier: 'Lucho', x: -7.5, line: ['Julián', 'Tomás'].map(npcByName).filter(Boolean), running: false };
    const LANE_M = { cashier: 'Marta', x: 7.5, line: ['Brenda', 'Camila'].map(npcByName).filter(Boolean), running: false };
    // compradores sueltos: entran, recorren un par de lugares y se van
    const BROWSE = [[-3, -7], [3, -7], [-2.5, -4.5], [2.5, -4.5], [5, -6], [-5, -6]];
    async function runShoppers() {
      while (!alarmStarted) {
        await delay(16000 + Math.random() * 14000);
        if (alarmStarted) break;
        if (AMB.shoppers >= 2) continue;
        AMB.shoppers++;
        const n = spawnAtDoor();
        for (let k = 0; k < 2 && !alarmStarted; k++) {
          const p = BROWSE[Math.floor(Math.random() * BROWSE.length)];
          await goP(n, p[0], p[1], 1.2); await delay(2200 + Math.random() * 2500);
        }
        leaveStore(n); AMB.shoppers--;
      }
    }
    setTimeout(() => runLane(LANE_M), 3500);
    setTimeout(runShoppers, 6000);
    function luchoBackToWork() {                                // después de hablar con Fede, Lucho vuelve a su caja y atiende como Marta
      const lu = npcByName('Lucho'); if (!lu || alarmStarted) return;
      lu.turn = false;
      goP(lu, -7.5, 1.9, 1.8).then(() => { lu.g.rotation.y = Math.PI; if (!alarmStarted) runLane(LANE_L); });
    }

    function startServing() {
      if (phase !== 'register') return;
      phase = 'serve'; window.STORY_PROMPT = '';
      startCustomer(0);
    }

    // ============================================================
    //  La alerta: pánico, personal a la bodega, persiana, sombras
    // ============================================================
    // En la bodega terminan: los compañeros (Beto, Lucho, Marta, Nico, Guardia, Doña Carmen) y un cliente (Don Héctor). v114: Doña Rosa sale hacia la bodega pero se tropieza y NO llega (ver rosaTrips).
    const STAY = ['Don Beto', 'Lucho', 'Doña Rosa'];
    const BODEGA_CREW = ['Marta', 'Nico', 'Guardia Pérez', 'Doña Carmen', 'Don Héctor'];
    const NO_VICTIM = ['Valeria', 'Tomi'];                // la mamá y el nene huyen lejos, no los atrapan
    let crowd = [], victims = [], chaosDone = false;
    const shadows = []; let lastT = performance.now();

    async function triggerAlert() {
      if (alarmStarted) return;
      alarmStarted = true; phase = 'alert'; renderList();
      if (player.pos.z < -11.2) rescueInside();   // v128: si justo estaba en la vereda, vuelve adentro antes de que cierren
      npcs.forEach(n => { n.scanning = false; });
      startAlarm();
      npcs.forEach(n => { if (n.raisePhone && n.name !== 'Doña Rosa' && n.name !== 'Sombra') n.raisePhone(true); });
      objectiveSet('Mirá a tu alrededor. Algo pasa. No te acerques a las ventanas.');
      notify('⚠ ALERTA DE EMERGENCIA NACIONAL · TODOS RECIBEN LA NOTIFICACIÓN', 4500);
      say('SISTEMA DE EMERGENCIA', 'REFUGIO YA. NO SALGA DE SU UBICACIÓN.', 4800, '#ffb4a8');
      const ab = $('alertBanner');
      ab.innerHTML = '<b>⚠ ALERTA DE EMERGENCIA NACIONAL · REFUGIO YA</b><br>No salga de su ubicación. Busque un lugar cerrado. No abra a desconocidos.';
      ab.style.display = 'block'; ab.classList.add('alertOpen'); setTimeout(() => { ab.style.display = 'none'; ab.classList.remove('alertOpen'); }, 12000);
      // v106: el accidente de la calle arranca con la alerta (choque frontal + auto que embiste por atrás); los sonidos salen de world.onCrash
      world.onCrash = crashSfx; const crashT = world.startCrash ? world.startCrash() : 0;
      const start = performance.now();
      const fade = () => { const k = Math.min(1, (performance.now() - start) / 9000); world.setMood(k * 0.52); if (k < 1) requestAnimationFrame(fade); };
      fade();
      // la gente que pasaba por la vereda sale corriendo
      // v92: solo huyen (se dibujan y animan) los que están cerca; el resto desaparece ya mismo (cada NPC son cientos de mallas)
      const nearP = (n) => Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z) < 26;
      npcs.filter(n => n.name === 'Transeúnte' && !nearP(n)).forEach(n => vanish(n));
      npcs.filter(n => n.name === 'Transeúnte' && !n.frozen).forEach(n => {
        n.path = null; n.setExpression('scared');
        const dir = n.g.position.x < 0 ? -1 : 1;
        n.goTo(dir * 40, n.g.position.z, 5, () => vanish(n));
      });
      npcs.filter(n => n.name === 'Peatón lejano').forEach(n => vanish(n));   // v92: a 50–120 m, no se ven: fuera
      await delay(900);
      say('DON BETO', '¡¿Todos recibieron eso?! ¡Aléjense de las ventanas!', 3500, '#ffd6a5');
      await delay(Math.max(1800, crashT * 1000 - 500));   // el cliente avisa justo después del golpe (≈ crashT s desde que empezó la alerta)
      say('CLIENTE', '¡Hay un choque afuera! ¡Miren la calle!', 3000, '#ffd6a5');
      await delay(1800);
      say('DON BETO', '¡NO SALGAN! ¡Personal, a la bodega! ¡Yo cierro la entrada!', 3600, '#ffb4a8');
      notify('Los clientes entran en pánico. El personal corre a la bodega.', 3800);
      startStampede(); startStaffRun();
      setTimeout(() => {
        const r = npcByName('Doña Rosa'); if (r) r.setExpression('worried');
        say('DOÑA ROSA', '¿Qué pasa, querido? ¿Por qué se van todos corriendo?', 3600, '#e6d3ff');
      }, 3900);
      objectiveSet('Doña Rosa no entiende qué pasa. Quedate adentro, lejos de las ventanas.');
      waitCrowdOut(closeEntrance);
    }

    // Clientes: corren a la calle por la puerta, uno tras otro. Los tres últimos se quedan en la vereda; el resto huye lejos y desaparece.
    function startStampede() {
      const doorDist = (n) => Math.hypot(n.g.position.x, n.g.position.z + 10.9);
      crowd = npcs.filter(n => !STAY.includes(n.name) && !BODEGA_CREW.includes(n.name) && n.name !== 'Transeúnte' && n.name !== 'Sombra' && n.g.position.z > -10.5 && !n.frozen);
      crowd.sort((a, b) => doorDist(a) - doorDist(b));
      NO_VICTIM.forEach(nm => { const k = crowd.findIndex(c => c.name === nm); if (k > -1 && k >= crowd.length - 3) { const [c] = crowd.splice(k, 1); crowd.splice(Math.max(0, crowd.length - 4), 0, c); } });
      crowd.forEach((n, i) => {
        const isVictim = i >= crowd.length - 3 && !NO_VICTIM.includes(n.name);
        n.path = null;
        setTimeout(() => {
          if (n.frozen) return;
          n.setPanic(true);
          const side = n.g.position.x < 0 ? -0.5 : 0.5;
          walkTo(n, side, -9.8, 5.2, () => n.goTo(side, -12.4, 5.2, () => {
            if (isVictim) {
              n.goTo(side * 5 + (Math.random() - 0.5), -14.8, 4.6, () => { n.panic = false; n.setExpression('scared'); victims.push(n); });
            } else {
              const far = (side < 0 ? -1 : 1) * 30;
              n.goTo(far, -14 - Math.random() * 3, 5.6, () => vanish(n));
            }
          }));
        }, 700 + i * 380 + Math.random() * 250);
      });
    }

    // Personal y familias: corren a la bodega por el camino libre y cierran la puerta
    const BODEGA_SPOTS = { 'Marta': [-3.2, 16.6], 'Nico': [-5.9, 15.0], 'Guardia Pérez': [3.0, 18.2], 'Doña Carmen': [-6.1, 17.2], 'Don Héctor': [5.6, 16.0] };
    const BODEGA_IN = { 'Lucho': [1.8, 15.2], 'Doña Rosa': [-1.0, 15.6], 'Don Beto': [-2.6, 13.8] };
    function startStaffRun() {
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && !door.open) { world.toggleDoor(door); creak(); }
      const sw = window.WAREHOUSE_SWITCH; if (sw && !sw.on) sw.toggle();      // se enciende la luz de la bodega
      world.lockBackDoor && world.lockBackDoor(true);                          // la puerta del callejón queda trabada con la barra
      const crew = BODEGA_CREW.map(npcByName).filter(Boolean);
      let arrived = 0, closed = false;
      const closeBodega = () => {                 // la puerta queda ABIERTA: Fede, Lucho, Beto y Rosa todavía tienen que entrar
        if (closed) return; closed = true;
        crew.forEach(n => { const sp = BODEGA_SPOTS[n.name]; if (sp && (n.script || n.g.position.z < 11.3)) { n.script = null; n.g.position.set(sp[0], 0, sp[1]); } });
        say('MARTA', '¡Adentro, adentro! ¡Acá estamos seguros!', 2800, '#c9f7d6');
      };
      say('MARTA', '¡Vamos, vamos! ¡A la bodega, rápido!', 2800, '#c9f7d6');
      crew.forEach((n, i) => {
        n.path = null; n.setExpression('scared');
        setTimeout(() => {
          if (n.frozen) return;
          const sp = BODEGA_SPOTS[n.name];
          walkTo(n, sp[0], sp[1], 4.8, () => { if (++arrived >= crew.length) setTimeout(closeBodega, 500); });
        }, i * 280);
      });
      setTimeout(closeBodega, 17000);
    }

    // Beto espera a que el último cliente salga y recién ahí cierra
    function waitCrowdOut(cb) {
      const t0 = performance.now();
      const iv = setInterval(() => {
        const inside = crowd.filter(n => !n.frozen && n.g.position.z > -10.6);
        if (!inside.length || performance.now() - t0 > 18000) { clearInterval(iv); inside.forEach(vanish); cb(); }
      }, 300);
    }

    function closeEntrance() {
      phase = 'chaos';
      const beto = npcByName('Don Beto');
      // Beto permanece en su esquina observando; activa el control que lleva en el bolsillo.
      beto.setExpression('scared'); world.pressButton(); world.lockDoors(true); world.setShutter(true, 0.3);
      tone(300, .15, .1, 'square'); shutterSound();
      say('DON BETO', '¡Cerrado! ¡Nadie sale y nadie entra!', 3200, '#ffd6a5');
      notify('CIERRE DE EMERGENCIA · Don Beto activa el control de su bolsillo.', 4200);
      setTimeout(() => say('DOÑA ROSA', '¿Y ahora por qué cierran? Yo solo quería mi yerba…', 3600, '#e6d3ff'), 3600);
      setTimeout(runShadows, 4200);
    }

    function shutterSound() {
      let k = 0; const iv = setInterval(() => { tone(70 + Math.random() * 30, .12, .05, 'sawtooth'); if (++k > 26) clearInterval(iv); }, 130);
      setTimeout(() => tone(60, .4, .12, 'square'), 3500);
    }

    // Sombras: NPC negros y más altos que se llevan a los que quedaron en la vereda.
    function runShadows() {
      $('fearVignette').style.opacity = '1';
      if (G.scene.fog) { G.scene.fog.color.setHex(0x2a0505); G.scene.fog.near = 3; G.scene.fog.far = 24; } else G.scene.fog = new THREE.Fog(0x2a0505, 3, 24);   // v91: se reutiliza la niebla
      notify('Afuera… algo se mueve entre la niebla.', 3500);
      objectiveSet('No te acerques a las ventanas.');
      const list = victims.filter(v => !v.frozen).slice(0, 3);
      let pending = list.length;
      list.forEach((v, i) => {
        const sh = Characters.makeShadow(G.scene, npcs, v.g.position.x + (i - 1) * 2.5, -32 - i * 2);
        const o = { sh, v, state: 'hunt' }; shadows.push(o);
        setTimeout(() => sh.goTo(v.g.position.x, v.g.position.z - 0.9, 3.8, () => {
          // v102 · la sombra se frena, estira el brazo, la levanta del piso y se la lleva colgando (la víctima patalea mientras el humo la envuelve)
          o.state = 'grab'; sh.speed = 0; sh.attacking = true; v.frozen = true; v.script = null; v.setExpression('scared'); poseWrap(v); v._pose = 'struggle';
          tone(120, .6, .09, 'sawtooth'); scream(); say(v.name.toUpperCase(), '¡¡AAAH!! ¡¡NOOO!!', 1600, '#ffb4a8');
          setTimeout(() => {
            o.state = 'carry'; sh.attacking = false; tone(70, 1.2, .1, 'sine');
            sh.goTo(v.g.position.x * 1.5, -42, 2.8, () => { o.state = 'gone'; vanish(sh); vanish(v); if (--pending <= 0) setTimeout(finishChaos, 1500); });
          }, 1300);
        }), i * 1800);
      });
      say('FEDE', '¿Qué… qué es eso? No alcanzo a ver bien…', 3600, '#e6d3ff');
      setTimeout(finishChaos, list.length ? 26000 : 2500);
    }
    const dragList = [];
    function shadowTick() {
      // v102 · cada sombra levanta a su víctima con un brazo estirado y la lleva colgando (ver Characters.carry en personajes)
      shadows.forEach(o => { if ((o.state === 'carry' || o.state === 'grab') && o.v.g.parent && o.sh.g.parent) { poseWrap(o.v); o.v._pose = 'struggle'; Characters.carry(o.sh, o.v); } });
      for (let i = dragList.length - 1; i >= 0; i--) {
        const d = dragList[i];
        if (!d.v.g.parent) { dragList.splice(i, 1); continue; }
        Characters.carry(d.sh, d.v);
      }
    }
    // Notificación real del celular (banner en pantalla), no texto flotante.
    function phoneNotification(sender, text) {
      let el = document.getElementById('phoneNotif');
      if (!el) { el = document.createElement('div'); el.id = 'phoneNotif'; el.className = 'phoneNotif'; document.body.appendChild(el); }
      el.innerHTML = '<div class="pnIcon"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.8C7 3.8 3 7 3 11c0 2.2 1.2 4.1 3.1 5.4L5.2 20l3.8-1.9c1 .3 2 .4 3 .4 5 0 9-3.2 9-7.2S17 3.8 12 3.8z" fill="#fff"/></svg></div><div class="pnBody"><div class="pnTop"><b>Mensajes</b><span>ahora</span></div><div class="pnName"></div><div class="pnText"></div><div class="pnHint">Q / X para abrir el teléfono</div></div>';
      el.querySelector('.pnName').textContent = sender; el.querySelector('.pnText').textContent = text;
      requestAnimationFrame(() => el.classList.add('show'));
      try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) {}
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 8000);
    }
    // ---- Gente de la calle: ahora vive en 04_calle_de_afuera.js (spawnStreetPeople / calmStreet) ----
    let streetPeople = [];

    // v128 · guardia de la puerta: desde la alerta hasta entrar a la bodega Fede NO puede estar afuera.
    // Antes, si salía a la vereda, Beto cerraba igual, el jugador quedaba trabado afuera y las sombras se lo llevaban sin que se activara el resto de la historia.
    let guardCool = 0;
    function rescueInside() {
      const p = player.pos;
      fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1; void fadeEl.offsetWidth;   // corte a negro: no se ve el salto
      p.x = Math.max(-1.2, Math.min(1.2, p.x)); p.z = -9.2; player.vel.set(0, 0, 0); player.yaw = Math.PI; player.pitch = 0;   // un paso adentro, mirando al local
      setTimeout(() => { fadeEl.style.transition = 'opacity .7s'; fadeEl.style.opacity = 0; }, 180);
      tone(220, .2, .08, 'square');
      say('DON BETO', '¡FEDE! ¡Adentro! ¡Afuera no es seguro!', 2600, '#ffb4a8');
      notify('Don Beto te hizo entrar: afuera no es seguro.', 3200);
    }
    function guardStoreExit(p, nowT) {
      if (!['alert', 'chaos', 'insideChaos', 'beto', 'decide', 'toBodega'].includes(phase)) return;
      if (p.z < -11.2) { if (nowT > guardCool) { guardCool = nowT + 1500; rescueInside(); } }   // ya está afuera: se lo mete de nuevo
      else if (p.z < -10.5) p.z = -10.5;                                                          // muro invisible en el umbral de la puerta
    }
    function nearStreetNpc(p) {
      let best = null, bd = 2.4;
      streetPeople.forEach(n => { if (!n.g.parent) return; const d = Math.hypot(n.g.position.x - p.x, n.g.position.z - p.z); if (d < bd) { bd = d; best = n; } });
      return best;
    }
    function askStreetNpc() {
      if (phase !== 'street') return false;
      const n = nearStreetNpc(player.pos); if (!n || !n.ask) return false;
      window.STORY_PROMPT = '';
      const line = n.ask[(n.li = (n.li || 0) + 1) % n.ask.length];
      if (n.dead) { say('FEDE', line, 2600, '#e6d3ff'); return true; }   // v107: los muertos no contestan; Fede solo los mira
      say('FEDE', n.name === 'Herido' ? '¿Estás bien? ¿Qué te pasó?' : '¿Qué está pasando? ¿Sabés algo?', 1800, '#e6d3ff');
      setTimeout(() => say(n.name === 'Herido' ? 'PERSONA HERIDA' : 'VECINO', line, 3200, '#ffb4a8'), 1900);
      return true;
    }
    function betoJoinsStreet() {
      const b = npcByName('Don Beto'); if (!b || !b.g.parent) return; if (NIGHT.follow) return;
      b.frozen = false; b.script = null; b.path = null; b.panic = false; b.turn = true; b.setExpression('worried');
      walkTo(b, 5.0, 19.6, 2.2, () => {
        const route = [[5.0,22.4],[5.0,30.0],[5.0,38.0],[3.0,46.0],[1.0,52.0]]; let i = 0;
        const st = () => { if (i >= route.length) { b.speed = 1.0; return; } const p = route[i++]; b.goTo(p[0], p[1], 2.2, st); };
        st();
      });
    }

    // v114 · Doña Rosa se tropieza camino a la bodega y NO la esperan: nunca llega (queda la duda de la voz en la puerta)
    function rosaTrips(rosa) {
      if (!rosa || !rosa.g.parent) return;
      const t0 = performance.now(), x0 = rosa.g.position.x, z0 = rosa.g.position.z;
      let said = false;
      const iv = setInterval(() => {
        if (window.__PAUSED) return;
        if (!rosa.g.parent || phase !== 'toBodega') { clearInterval(iv); return; }
        if (!NIGHT.rosaDown) {                                         // todavía corre con todos…
          const el = performance.now() - t0, moved = Math.hypot(rosa.g.position.x - x0, rosa.g.position.z - z0);
          if (el < 1600 || (moved < 5.5 && rosa.g.position.z < 2.5 && el < 6500)) return;
          // …y se tropieza: cae de cara al piso y ya no se levanta
          NIGHT.rosaDown = true; rosa._downT = performance.now();
          rosa.script = null; rosa.path = null; rosa.speed = 1.1; rosa.turn = false; rosa.frozen = true;
          poseWrap(rosa); rosa._pose = 'fall'; rosa.setExpression('scared');
          tone(150, .25, .1, 'square'); setTimeout(() => tone(90, .3, .08, 'sine'), 90);
          say('DOÑA ROSA', '¡Ay! ¡Mi pie! ¡Fede… esperame!', 2600, '#e6d3ff');
          setTimeout(() => say('DON BETO', '¡No podemos esperar! ¡A la bodega, YA!', 2800, '#ffd6a5'), 2700);
          setTimeout(() => say('LUCHO', '¡Vamos, Fede! ¡Que se levante y nos siga!', 2800, '#c9f7d6'), 5600);
          objectiveSet('Doña Rosa se cayó. No hay tiempo: corré a la BODEGA con Don Beto y Lucho.');
          return;
        }
        if (!said && performance.now() - rosa._downT > 6200 && Math.hypot(rosa.g.position.x - player.pos.x, rosa.g.position.z - player.pos.z) < 3) {   // si Fede se acerca igual, ella lo manda adelante
          said = true;
          say('DOÑA ROSA', '¡Andá, querido, andá! ¡Ya los alcanzo!', 2600, '#e6d3ff');
          setTimeout(() => say('DON BETO', '¡FEDE! ¡LA PUERTA!', 1800, '#ffb4a8'), 2000);
        }
      }, 150);
    }
    function placeInBodega(n) { const sp = BODEGA_IN[n.name]; if (sp) { n.script = null; n.g.position.set(sp[0], 0, sp[1]); n.g.rotation.y = Math.PI; } }
    async function finishChaos() {
      if (chaosDone) return; chaosDone = true;
      const lucho = npcByName('Lucho'), rosa = npcByName('Doña Rosa'), beto = npcByName('Don Beto');
      phase = 'toBodega'; window.__toBodegaT0 = performance.now();
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && !door.open) { world.toggleDoor(door); creak(); }
      say('LUCHO', '¡Fede! ¡A la bodega, ahí está todo el personal! ¡Rápido, vamos todos!', 3600, '#c9f7d6');
      objectiveSet('Seguí a todos a la BODEGA (puerta del fondo). Seguí la flecha amarilla.');
      notify('Todos van a la bodega. Seguilos.', 3500);
      const go = (n, speed, then) => { n.turn = false; walkTo(n, BODEGA_IN[n.name][0], BODEGA_IN[n.name][1], speed, () => { n.g.rotation.y = Math.PI; if (then) then(); }); };
      go(lucho, 3.8);
      setTimeout(() => say('DOÑA ROSA', '¿A la bodega? ¿Pero por qué…? Bueno, querido, voy con ustedes.', 3600, '#e6d3ff'), 1800);
      go(rosa, 4.2); rosaTrips(rosa);   // v114: se tropieza antes de llegar
      go(beto, 4.2, () => beto.setExpression('worried'));
      setTimeout(() => [lucho, beto].forEach(n => { if (n.script || n.g.position.z < 11.6) placeInBodega(n); }), 12000);   // v114: Rosa no
    }
    const inBodega = (n) => n.g.position.z > 11.7 && n.g.position.z < 21;
    function enterBodega() {
      phase = 'insideChaos';
      if (window.BODEGA_FX) window.BODEGA_FX.blockMain(true);   // v50: la salida del callejón queda tapada con cajas desde que entramos
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && door.open) { world.toggleDoor(door); slam(); }
      if (door) { door.locked = true; door.lockMsg = 'La puerta de la bodega está cerrada. Don Beto dijo que no se abre nada.'; }   // v157: trabada desde que entramos (antes se podía abrir hasta que las cajas la tapaban); solo se abre en la decisión (BODEGA_FX.blockSuper(false) la destraba)
      { const sw = window.WAREHOUSE_SWITCH; if (sw && !sw.on && !window.__POWER_OUT) sw.set(true); }   // v157: la luz está prendida al entrar
      window.__bodegaT0 = performance.now();
      objectiveSet('Estás en la bodega con el personal. Doña Rosa quedó afuera. Acercate a Don Beto y escuchalo.');
      notify('La puerta de la bodega se cierra. Doña Rosa quedó afuera.', 3500);
      const ro = npcByName('Doña Rosa');   // v114: se oye su voz tras la puerta y ya no se la ve más (¿qué le pasó?)
      setTimeout(() => say('DOÑA ROSA', '¡Fede…! ¡No me dejen acá…!', 2600, '#e6d3ff'), 1200);
      setTimeout(() => { if (ro && ro.g.parent) vanish(ro); }, 1800);
      barricadeSuperDoor();
    }
    // v101: el Guardia y Nico arrastran cajas y tapan la puerta que da al súper (la salida del callejón ya está tapada desde el principio)
    async function barricadeSuperDoor() {
      const FX = window.BODEGA_FX; if (!FX || !FX.blockSuper || window.__SUPER_BLOCKED) return; window.__SUPER_BLOCKED = true;
      await delay(2600);
      const crew = ['Guardia Pérez', 'Nico'].map(npcByName).filter(n => n && n.g.parent && !n.frozen);
      if (!crew.length) { FX.blockSuper(true, true); return; }
      say('GUARDIA PÉREZ', '¡Nico, ayudame! Tapemos la puerta del súper con lo que haya.', 3400, '#c9f7d6');
      const home = crew.map(n => [n.g.position.x, n.g.position.z]);
      let done = 0, placed = false;
      const place = () => {
        if (placed) return; placed = true;
        crew.forEach(n => { n.holdBox(false); n.g.rotation.y = Math.PI; });
        FX.blockSuper(true, true);
        [0, 450, 900, 1350, 1800].forEach(ms => setTimeout(() => tone(95 - ms * 0.01, .18, .09, 'square'), ms + 200));
        setTimeout(() => notify('Taparon la puerta del súper con cajas.', 2600), 1900);
        setTimeout(() => crew.forEach((n, i) => { n.turn = true; walkTo(n, home[i][0], home[i][1], 2.2, () => { n.g.rotation.y = Math.PI; }); }), 2600);
      };
      crew.forEach((n, i) => {
        n.script = null; n.path = null; n.turn = false; n.setExpression('worried'); n.holdBox(true);
        walkTo(n, i ? 0.7 : -0.7, 13.7, 2.4, () => { n.g.rotation.y = Math.PI; setTimeout(() => { if (++done >= crew.length) place(); }, 700); });
      });
      setTimeout(place, 16000);   // respaldo: si alguno se traba en el camino, las cajas igual se ponen
    }

    // ============================================================
    //  v109 · REPARTO NUEVO: menos muertos (5 cuerpos), más gente viva en grupos (ayudando, abrazados, discutiendo, mirando el fuego, llamando),
    //         los sentados/arrodillados/tirados se pegan al piso con ground() (antes flotaban) y toda la gente de la calle se dibuja desde el callejón (n.cullR, ver motor/main/03_loop.js).
    //  v107 · LA CALLE DE AFUERA (callejón de atrás + avenida hasta la farmacia)
    //  Antes la calle estaba vacía (spawnStreetPeople existía pero nadie la llamaba). Ahora se pobló así:
    //   · GENTE CORRIENDO: cruzan la avenida de lado a lado, bajan por ella hacia las calles laterales y una familia (2 adultos + niño) huye junta.
    //   · HERIDOS: tirados con el brazo en alto pidiendo ayuda, sentados contra un auto o el muro, y uno que se arrastra dejando un rastro de sangre.
    //   · MUERTOS: tirados boca arriba / boca abajo con su charco de sangre, y otros cubiertos con una sábana; alguien se arrodilla junto a uno.
    //   · OBJETOS TIRADOS: bolsas, compras, zapatos, celulares, mochilas, papeles.
    //  Se llama desde finishEscape() (al salir de la bodega, así ya está cuando Fede cruza el callejón) y desde STORY_RESUME.
    //  calmStreet() (al entrar a la farmacia) retira a los que corren/caminan para que no choquen con el bus; heridos y muertos se quedan.
    //  Zonas libres a propósito: carril del bus (x -13..-5, z 48..75), ruta de la persecución (z 45.5..51, x > 0) y los autos abandonados.
    // ============================================================
    const streetProps = [];
    function calmStreet() {
      streetPeople.filter(n => n.mover).forEach(n => { n._gone = true; vanish(n); });
      streetPeople = streetPeople.filter(n => !n.mover);
    }
    function spawnStreetPeople(onlyStill) {
      if (streetPeople.length) return;
      const S = G.scene;
      const SKIN = [0xf0b090, 0xc98a62, 0xe0a074, 0xb9805a, 0x9a6a48], SHIRT = [0xc45a3a, 0x3a6aa8, 0x7a8a3a, 0xb89a3a, 0x8a4a8a, 0x4a8a7a, 0x555a66, 0xa8554a];
      const PANTS = [0x2b3a67, 0x2f3440, 0x4a4033, 0x3a3a48, 0x55504a], HAIR = [0x2a1c12, 0x4a3a2a, 0x1a1410, 0x6b4a2b, 0x8a8a8a];
      const pick = (a, i) => a[((i % a.length) + a.length) % a.length];
      let ambK = 0;
      // ---- frases al hablarles ([E]) ----
      const ASK = {
        run: ['¡No sé! ¡Solo corré!', '¡Algo explotó! ¡No me preguntes!', '¡Salí de acá! ¡Vienen por todos lados!', '¡No te quedes parado! ¡CORRÉ!'],
        lost: ['No sé… había humo y de pronto todos gritaban.', 'Nadie sabe nada. Dicen que la radio no responde.', '¿Tenés señal? Yo no puedo llamar a nadie.'],
        hurt: ['Me caí… no vi qué pasó… ayuda…', 'Me duele la pierna… no sé qué fue.', 'No… no recuerdo. Estaba comprando pan…', 'No siento la pierna… por favor, no me dejes acá.', 'Se llevaron a mi hija… ¿la viste? Tenía una campera roja…'],
        stare: ['Estalló todo de golpe. Nadie sabe qué fue.', 'Yo solo miro… no entiendo nada.'],
        mourn: ['No… no se mueve… despertate, por favor…', 'Déjenme. No me voy a ir sin él.', 'Estábamos cruzando… y de golpe… ay, Dios…'],
        family: ['¡Mi hijo! ¡Pegate a mí! ¡No lo sueltes!', '¡Al sur, dicen que al sur hay camiones!'],
        help: ['Quedate conmigo… ya viene alguien, ya viene…', 'No lo muevas, tiene la pierna mal. Quedate quieto.', 'Pedí ayuda a todos y nadie para… ¿vos sabés algo de primeros auxilios?'],
        sit: ['Dejame un rato… solo necesito sentarme.', 'No puedo… no puedo respirar bien.', 'Mi casa está del otro lado… no sé cómo volver.'],
        talk: ['Dicen que cortaron todos los accesos.', 'Escuché que los militares están en la plaza.', 'Yo no me muevo de acá hasta que alguien nos diga qué pasa.'],
        hug: ['Estamos bien… estamos bien… ya pasó.', 'Shhh… no mires. No mires.'],
        phone: ['¡No hay señal! ¡Nada! ¡Intento y intento!', '¡Atendé… atendé, por favor!']
      };
      const DEAD = ['No respira…', 'Está muerto… no hay nada que hacer.', 'Ya no… ya no se puede hacer nada.', 'Dios… ¿qué les pasó a todos?'];
      // ---- NPC ----
      const mk = (o) => {
        const n = new NPC(S, Object.assign({ speed: 1.0, name: 'Vecino' }, o));
        n.ambI = ambK++;   // decorativo: el juego lo oculta/actualiza menos cuando está lejos (rendimiento)
        n.cullR = 1;       // v109: gente de la calle = escenografía: se dibuja hasta donde llega la niebla (+ margen), no con el radio corto de los peatones comunes
        npcs.push(n); streetPeople.push(n); return n;
      };
      const person = (i, o) => Object.assign({ skin: pick(SKIN, i), shirt: pick(SHIRT, i * 2 + 1), hairColor: pick(HAIR, i + 2), hair: i % 3 === 0 ? pick(['long', 'bun', 'ponytail'], i) : pick(['short', 'flat', 'curly', 'bald'], i) }, i % 3 === 0 ? { skirt: pick(PANTS, i) } : { pants: pick(PANTS, i + 1) }, o || {});
      const animate = (n, fn) => { const bu = n.update.bind(n); n.update = function (dt, t, pl) { bu(dt, t, pl); fn(this, dt, t); }; };   // el update original sale solo si está congelado; esto sigue animando
      // ---- sangre (charcos planos, estilo caricatura) ----
      const gBlood = new THREE.CircleGeometry(1, 16); gBlood.rotateX(-Math.PI / 2);
      const mBlood = new THREE.MeshBasicMaterial({ color: 0x7a1417, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const mBlood2 = new THREE.MeshBasicMaterial({ color: 0x4d0b0e, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const blood = (x, z, r, sx, sz, rot) => {
        const a = new THREE.Mesh(gBlood, mBlood); a.position.set(x, 0.02, z); a.scale.set(r * (sx || 1), 1, r * (sz || 1)); a.rotation.y = rot || 0; S.add(a); streetProps.push(a);
        const b = new THREE.Mesh(gBlood, mBlood2); b.position.set(x, 0.024, z); b.scale.set(r * (sx || 1) * 0.55, 1, r * (sz || 1) * 0.55); b.rotation.y = rot || 0; S.add(b); streetProps.push(b);
      };
      // ---- objetos tirados ----
      const prop = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry || 0; S.add(m); streetProps.push(m); return m; };
      const bag = (x, z, col, ry) => {
        prop(Toon.box(0.36, 0.3, 0.2, col, 0.02), x, 0.15, z, ry);
        [[0.3, 0.1, 0.1], [-0.28, 0.12, 0.14], [0.1, 0.08, -0.3]].forEach((q, k) => prop(Toon.make(new THREE.SphereGeometry(0.075, 8, 6), k % 2 ? 0xc0392b : 0xe8b030, 0.015), x + q[0], q[1] - 0.02, z + q[2], 0));   // compras desparramadas
      };
      const shoe = (x, z, ry) => { const m = Toon.make(new THREE.SphereGeometry(0.1, 10, 8), 0x2a2a2a, 0.02); m.scale.set(1, 0.6, 1.55); prop(m, x, 0.06, z, ry); };
      const phone = (x, z, ry) => { prop(Toon.box(0.1, 0.02, 0.19, 0x15191f, 0.004), x, 0.012, z, ry); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.15), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); s.rotation.x = -Math.PI / 2; prop(s, x, 0.024, z, ry); };   // pantalla encendida
      const pack = (x, z, col, ry) => { prop(Toon.box(0.34, 0.14, 0.46, col, 0.02), x, 0.07, z, ry); };
      const papers = (x, z) => { const mp = new THREE.MeshBasicMaterial({ color: 0xe8e6da, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), mp); p.rotation.x = -Math.PI / 2; prop(p, x + (Math.random() - 0.5) * 1.6, 0.03 + k * 0.001, z + (Math.random() - 0.5) * 1.6, Math.random() * 6); } };
      // ---- cuerpos cubiertos con una sábana (sin NPC: casi no cuestan) ----
      const sheet = (x, z, ry, stained) => {
        const g = new THREE.Group(), col = 0xe6e2d4, put = (m, px, py, pz) => { m.position.set(px, py, pz); g.add(m); return m; };
        put(Toon.box(0.74, 0.36, 0.86, col, 0.03), 0, 0.18, 0);                                         // torso
        put(Toon.box(0.52, 0.22, 0.9, col, 0.03), 0, 0.11, -0.84);                                       // piernas
        put(Toon.make(new THREE.SphereGeometry(0.34, 12, 9), col, 0.03), 0, 0.2, 0.62).scale.set(1, 0.7, 1);   // cabeza
        [-0.14, 0.14].forEach(sx => { const f = Toon.make(new THREE.SphereGeometry(0.1, 10, 8), 0x2a2a2a, 0.02); f.scale.set(1, 0.6, 1.5); put(f, sx, 0.07, -1.42); });   // zapatos
        if (stained) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.34), new THREE.MeshBasicMaterial({ color: 0x8a1c1c, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; put(m, 0.08, 0.372, 0.05); }
        prop(g, x, 0, z, ry); blood(x + Math.sin(ry) * -0.2, z + Math.cos(ry) * -0.2, 0.75, 1.1, 0.9, ry);
      };
      // ---- v109 · pegar al piso: mide la pose ya armada (con el contorno) y sube/baja el grupo hasta que lo más bajo toque el suelo.
      //      Así nadie sentado, arrodillado o tirado queda flotando, sin depender de números a ojo que se rompen si cambia el modelo.
      const _bb = new THREE.Box3(), _tb = new THREE.Box3();
      const ground = (n, base) => {
        const g = n.g; g.position.y = 0; g.updateMatrixWorld(true); _bb.makeEmpty();
        g.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _bb.union(_tb); } });
        if (!isFinite(_bb.min.y)) return;
        g.position.y = (base || 0) - 0.03 - _bb.min.y; n._y0 = g.position.y;   // -0.03: el contorno negro mide ~2 cm más que el cuerpo
      };
      // ---- poses ----
      // acostado: arriba = boca arriba, si no boca abajo. «heading» gira el cuerpo sobre el piso.
      const lay = (n, x, z, heading, up) => {
        const g = n.g; g.rotation.set(up ? -Math.PI / 2 : Math.PI / 2, heading, 0, 'YXZ'); g.position.set(x, 0.36, z);
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true;
      };
      const headDir = (heading, up) => up ? [-Math.sin(heading), -Math.cos(heading)] : [Math.sin(heading), Math.cos(heading)];
      const dead = (i, x, z, heading, up) => {
        const n = mk(person(i, { name: 'Cuerpo', x, z, expr: 'neutral' })); n.dead = true; n.ask = DEAD;
        lay(n, x, z, heading, up); n.setExpression('neutral');
        const d = headDir(heading, up); blood(x + d[0] * -0.9, z + d[1] * -0.9, 0.85, 1.15, 0.8, heading);   // el charco queda bajo el torso
        n.legs.forEach((l, k) => { l.rotation.x = k ? 0.1 : -0.12; l.rotation.z = k ? 0.1 : -0.18; });
        n.arms.forEach((a, k) => { a.rotation.x = k ? -0.5 : 0.15; a.rotation.z = k ? 0.7 : -0.55; });
        ground(n);   // v109: apoyado en el piso (antes flotaba unos cm)
        return n;
      };
      // herido tirado: respira, mueve la cabeza y levanta un brazo pidiendo ayuda
      const hurtLying = (i, x, z, heading, up) => {
        const n = mk(person(i, { name: 'Herido', x, z, expr: 'worried' })); n.ask = ASK.hurt;
        lay(n, x, z, heading, up); n.setExpression('worried');
        const d = headDir(heading, up); blood(x + d[0] * -0.85, z + d[1] * -0.85, 0.7, 1.1, 0.8, heading);
        ground(n);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[0].rotation.x = -1.35 + Math.sin(t * 2.1 + k) * 0.32; m.arms[0].rotation.z = -0.35;
          m.arms[1].rotation.x = -0.55; m.arms[1].rotation.z = 0.5;
          m.legs[0].rotation.x = Math.sin(t * 1.3 + k) * 0.16; m.legs[1].rotation.x = Math.sin(t * 1.1 + k + 1) * 0.1;
          m.head.rotation.z = Math.sin(t * 1.5 + k) * 0.18; m.head.rotation.x = Math.sin(t * 0.9 + k) * 0.08;
          m.g.position.y = m._y0 + Math.sin(t * 2.6 + k) * 0.012;   // respira
        });
        return n;
      };
      // sentado en el piso sosteniéndose la pierna, mirando hacia «yaw»
      const hurtSitting = (i, x, z, yaw) => {
        const n = mk(person(i, { name: 'Herido', x, z, yaw, expr: 'worried' })); n.ask = ASK.hurt;
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.g.rotation.set(-0.12, yaw, 0, 'YXZ');
        n.legs.forEach((l, k) => { l.rotation.x = -1.45; l.rotation.z = k ? 0.18 : -0.18; });
        blood(x + Math.sin(yaw) * 0.55, z + Math.cos(yaw) * 0.55, 0.62, 1.1, 0.8, yaw);
        ground(n);   // v109: sentado DE VERDAD en el piso (antes la cadera quedaba ~20 cm en el aire)
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[1].rotation.x = -1.0; m.arms[1].rotation.z = 0.25;                                  // la mano en la herida
          m.arms[0].rotation.x = -1.5 + Math.sin(t * 2.0 + k) * 0.3; m.arms[0].rotation.z = -0.4;      // el otro brazo pide ayuda
          m.head.rotation.x = 0.25 + Math.sin(t * 1.2 + k) * 0.07; m.g.position.y = m._y0 + Math.sin(t * 2.4 + k) * 0.01;
        });
        return n;
      };
      // se arrastra boca abajo hacia donde mira, dejando un rastro de sangre (4 m en total)
      const crawler = (i, x, z, heading) => {
        const n = mk(person(i, { name: 'Herido', x, z, expr: 'scared' })); n.ask = ASK.hurt;
        lay(n, x, z, heading, false); n.setExpression('scared'); n._crawled = 0; n._smear = 0; ground(n);
        const d = headDir(heading, false); blood(x - d[0] * 0.9, z - d[1] * 0.9, 0.6, 1.0, 0.8, heading);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[0].rotation.x = -2.5 + Math.sin(t * 2.4) * 0.55; m.arms[1].rotation.x = -2.5 - Math.sin(t * 2.4) * 0.55; m.arms[0].rotation.z = -0.3; m.arms[1].rotation.z = 0.3;
          m.legs[0].rotation.x = Math.sin(t * 2.4) * 0.12; m.legs[1].rotation.x = -Math.sin(t * 2.4) * 0.12;
          m.head.rotation.x = -0.35 + Math.sin(t * 1.6 + k) * 0.06;
          if (m._crawled < 4.2) {
            const st = 0.2 * Math.min(dt, 0.12); m.g.position.x += d[0] * st; m.g.position.z += d[1] * st; m._crawled += st; m._smear += st;
            if (m._smear > 0.9) { m._smear = 0; blood(m.g.position.x - d[0] * 1.5, m.g.position.z - d[1] * 1.5, 0.34, 1.5, 0.7, heading); }
          }
        });
        return n;
      };
      // arrodillado (sentado sobre los talones): piernas hacia atrás, torso apenas inclinado, pegado al piso con ground()
      const kneel = (n, yaw, lean) => {
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.g.rotation.set(lean === undefined ? 0.1 : lean, yaw, 0, 'YXZ');
        n.legs.forEach((l, k) => { l.rotation.x = 1.3; l.rotation.z = k ? 0.1 : -0.1; });
        ground(n);
      };
      // arrodillado junto a un cuerpo, llorando
      const mourner = (i, x, z, faceX, faceZ) => {
        const yaw = Math.atan2(faceX - x, faceZ - z);
        const n = mk(person(i, { name: 'Vecino', x, z, yaw, expr: 'scared' })); n.ask = ASK.mourn; n.setExpression('scared');
        kneel(n, yaw, 0.18);
        n.arms.forEach((a, k) => { a.rotation.x = -1.15; a.rotation.z = k ? 0.2 : -0.2; });
        n.head.rotation.x = 0.4;
        return n;
      };
      // v109 · arrodillado ayudando a un herido: una mano en su hombro, la otra extendida; mira hacia él
      const helper = (i, x, z, faceX, faceZ) => {
        const yaw = Math.atan2(faceX - x, faceZ - z);
        const n = mk(person(i, { name: 'Vecino', x, z, yaw, expr: 'worried' })); n.ask = ASK.help; n.setExpression('worried');
        kneel(n, yaw, 0.2);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms[0].rotation.x = -1.25 + Math.sin(t * 1.6 + k) * 0.06; m.arms[0].rotation.z = -0.15;
          m.arms[1].rotation.x = -0.9; m.arms[1].rotation.z = 0.3;
          m.head.rotation.x = 0.28 + Math.sin(t * 1.1 + k) * 0.05;
        });
        return n;
      };
      // v109 · sentado en el piso o en el cordón con la cabeza entre las manos (sin herida, solo en shock)
      const sitter = (i, x, z, yaw) => {
        const n = mk(person(i, { name: 'Vecino', x, z, yaw, expr: 'scared' })); n.ask = ASK.sit; n.setExpression('scared');
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.g.rotation.set(0.1, yaw, 0, 'YXZ');
        n.legs.forEach((l, k) => { l.rotation.x = -1.45; l.rotation.z = k ? 0.22 : -0.22; });
        ground(n);
        animate(n, (m, dt, t) => {
          const k = m.seed;
          m.arms.forEach((a, j) => { a.rotation.x = -2.3; a.rotation.z = j ? 0.28 : -0.28; });
          m.head.rotation.x = 0.55 + Math.sin(t * 1.9 + k) * 0.04; m.g.position.y = m._y0 + Math.sin(t * 2.2 + k) * 0.008;   // sacude apenas los hombros: llora
        });
        return n;
      };
      // v109 · parado y quieto con una actitud (pose «what»): mirar el fuego, mano en la boca, manos en la cabeza, llamar por celular, señalar
      const standing = (i, x, z, faceX, faceZ, what, ask, o) => {
        const yaw = Math.atan2(faceX - x, faceZ - z);
        const n = mk(person(i, Object.assign({ name: 'Vecino', x, z, yaw, expr: what === 'phone' ? 'worried' : 'scared' }, o || {}))); n.ask = ask || ASK.stare;
        n.frozen = true; n.script = null; n.turn = false; n.nonBlocking = true; n.setExpression(what === 'phone' ? 'worried' : 'scared');
        animate(n, (m, dt, t) => {
          const k = m.seed, sw = Math.sin(t * 1.3 + k) * 0.04;
          if (what === 'mouth') { m.arms[0].rotation.x = -2.25 + sw; m.arms[0].rotation.z = -0.35; m.arms[1].rotation.x = -2.25 - sw; m.arms[1].rotation.z = 0.35; }
          else if (what === 'head') { m.arms[0].rotation.x = -2.7 + sw; m.arms[0].rotation.z = -0.4; m.arms[1].rotation.x = -2.7 - sw; m.arms[1].rotation.z = 0.4; }
          else if (what === 'phone') { m.arms[1].rotation.x = -2.15 + sw; m.arms[1].rotation.z = 0.4; m.arms[0].rotation.x = -0.85; m.arms[0].rotation.z = -0.1; m.head.rotation.z = 0.12; }
          else if (what === 'point') { m.arms[0].rotation.x = -1.55 + sw; m.arms[0].rotation.z = -0.12; m.arms[1].rotation.x = 0.1; }
          else if (what === 'hug') { m.arms[0].rotation.x = -1.3; m.arms[0].rotation.z = -0.55; m.arms[1].rotation.x = -1.3; m.arms[1].rotation.z = 0.55; }
          else { m.arms[0].rotation.x = 0.05 + sw; m.arms[1].rotation.x = 0.05 - sw; }   // 'stare': brazos caídos
          m.head.rotation.x = (what === 'stare' ? -0.08 : 0.05) + Math.sin(t * 0.8 + k) * 0.03;
        });
        return n;
      };
      // ---- gente corriendo: ruta en bucle (se reinicia en un extremo lejano y tapado por la niebla) ----
      const runner = (i, route, speed, startIdx, delay, ask, o) => {
        const first = route[startIdx || 0];
        const n = mk(person(i, Object.assign({ x: first[0], z: first[1], expr: 'scared' }, o || {})));
        n.mover = true; n.ask = ask || ASK.run; n.setExpression('scared'); n.turn = false; n.nonBlocking = true;
        let k = (startIdx || 0) + 1;
        const next = () => {
          if (n._gone || !n.g.parent) return;
          if (k >= route.length) { k = 0; n.g.position.set(route[0][0], 0, route[0][1]); }
          const p = route[k++]; n.goTo(p[0], p[1], speed, () => setTimeout(next, 30));
        };
        setTimeout(next, delay || 0);
        return n;
      };

      // =====================================================================
      //  v109 · REPARTO DE LA GENTE. Antes: ~14 cuerpos (8 con NPC + 6 sábanas) casi todos sobre el carril central, por donde además corre la gente.
      //  Ahora: 5 cuerpos en total (1 en el callejón; 2 + 2 sábanas en la avenida) y mucha más gente VIVA en grupos chicos, repartida por tramos y lados:
      //   · carril central x≈-1.8..1.2 = ruta de los que corren (nadie tirado ahí) · lado izq. z 48..75 = carril del bus (libre)
      //   · tramo A (z 40..52) primer vistazo desde el callejón · B (52..76) lado derecho · C (76..100) ambos lados · D (100..122) fondo
      //   · los heridos tienen a alguien al lado (ayudando, llorando o mirando); a los muertos les queda un solo doliente
      // =====================================================================

      // ---------- 1) EL CALLEJÓN (x 2.4..7.6, z 22..40): volquetes en x≈3 y x≈7, centro libre ----------
      dead(11, 3.5, 29.6, 0.35, false);                    // contra la pared izquierda, boca abajo
      bag(4.0, 28.6, 0xc45a3a, 0.6); shoe(3.9, 31.2, 1.2); shoe(3.6, 31.9, 0.2);
      hurtSitting(12, 7.18, 31.9, -Math.PI / 2);           // sentado contra la pared derecha
      phone(6.3, 31.0, 0.7); pack(6.1, 36.4, 0x3a6aa8, 0.5);
      hurtLying(13, 6.7, 38.8, 3.4, true);                 // en la boca del callejón, pidiendo ayuda

      // ---------- 2) LA AVENIDA ----------
      // -- tramo A (z 40..52): lo primero que se ve al salir del callejón --
      shoe(8.4, 42.2, 0.9); bag(8.9, 40.8, 0x7a8a3a, 0.3);   // (sin cuerpo aquí: en la boca del callejón ya está el herido de arriba y se amontonaba)
      crawler(19, -3.0, 49.6, 0);                           // se arrastra hacia el norte (la farmacia), lejos del carril del bus
      pack(9.3, 44.4, 0x55504a, 0.3); bag(2.8, 50.4, 0xb89a3a, 0.9); papers(0, 50);
      // -- tramo B (z 52..76), lado derecho --
      standing(40, 8.6, 52.6, 10.2, 56.0, 'stare', ASK.stare);       // dos vecinos mirando el fuego
      standing(41, 7.6, 54.0, 10.2, 56.0, 'mouth', ASK.stare);
      sheet(3.8, 54.4, 1.4, true);
      hurtSitting(21, 5.7, 58.0, -Math.PI / 2);             // apoyado en la furgoneta abandonada…
      helper(42, 5.5, 56.3, 5.7, 58.0);                     // …y alguien arrodillado a su lado
      dead(16, 4.6, 63.4, 1.1, true);                       // el único muerto del tramo, con su doliente y alguien que lo consuela
      mourner(18, 5.0, 62.4, 4.6, 63.4);
      standing(43, 6.3, 62.3, 5.0, 62.4, 'mouth', ASK.lost);
      hurtLying(20, 4.2, 70.2, 0.6, false); phone(6.0, 69.2, 2.1); shoe(4.9, 68.6, 0.4);
      sitter(44, 10.35, 68.2, -Math.PI / 2);                // sentado en el cordón, en shock
      bag(-2.2, 68.0, 0xc45a3a, 2.2); papers(-4, 74);
      // -- tramo C (z 76..100), los dos lados --
      standing(45, -6.3, 78.4, -5.7, 79.7, 'head', ASK.talk);        // tres personas discutiendo qué hacer
      standing(46, -4.9, 80.1, -5.7, 79.7, 'point', ASK.talk);
      standing(47, -6.6, 80.6, -5.7, 79.7, 'stare', ASK.talk);
      standing(48, 5.0, 80.6, 5.55, 80.95, 'hug', ASK.hug);          // una pareja abrazada
      standing(49, 5.55, 80.95, 5.0, 80.6, 'hug', ASK.hug, { shirt: 0x8a4a8a });
      hurtLying(22, -4.4, 83.6, 2.6, true); shoe(7.4, 83.5, 0.8); papers(2, 79);
      hurtSitting(23, 10.35, 78.0, -Math.PI / 2);           // recostado en el poste de luz
      phone(-2.0, 89.4, 1.2);
      dead(17, -3.6, 92.0, 0.5, false); pack(-2.4, 93.6, 0xa8554a, 1.1);
      sheet(6.2, 96.0, 2.6, true); papers(0.5, 97);
      // -- tramo D (z 100..122): fondo --
      standing(50, 6.4, 100.8, 10.2, 99.0, 'stare', ASK.stare);      // mirando el otro fuego
      standing(51, 7.5, 102.0, 10.2, 99.0, 'mouth', ASK.stare);
      standing(52, -4.6, 100.6, -7.0, 104.0, 'phone', ASK.phone);    // intentando llamar
      sitter(53, 4.2, 111.5, Math.PI);

      // ---------- v117 · MÁS GENTE AFUERA (callejón de atrás y avenida): grupos chicos, pegados a las paredes y a las veredas, sin tapar el centro ----------
      // -- el callejón (x 2.4..7.6): volquetes en x≈3 y x≈7, centro libre --
      standing(54, 3.8, 24.6, 4.35, 25.1, 'hug', ASK.hug);                  // una pareja abrazada junto a la primera pared
      standing(55, 4.35, 25.1, 3.8, 24.6, 'hug', ASK.hug, { shirt: 0x4a8a7a });
      mourner(56, 4.3, 30.7, 3.5, 29.6);                                     // arrodillada junto al cuerpo de la pared izquierda
      helper(57, 6.45, 32.7, 7.18, 31.9);                                    // ayudando al herido sentado contra la pared derecha
      standing(58, 6.9, 26.4, 5.2, 39.0, 'head', ASK.lost);                  // mirando hacia la avenida, con las manos en la cabeza
      sitter(59, 3.45, 35.2, 0);                                             // sentado contra la pared, en shock
      standing(60, 3.7, 37.6, 5.0, 42.0, 'point', ASK.talk);                 // dos vecinos en la boca del callejón, mirando el humo
      standing(61, 6.9, 36.6, 5.0, 42.0, 'stare', ASK.stare);
      // -- avenida: lado izquierdo (casi vacío antes) --
      standing(62, -8.2, 55.6, -9.7, 58.2, 'stare', ASK.stare);              // dos mirando el fuego
      standing(63, -9.4, 56.8, -9.7, 58.2, 'mouth', ASK.stare);
      sitter(64, -10.35, 66.6, Math.PI / 2);                                 // sentado en el cordón
      standing(65, -7.4, 71.0, -7.95, 71.4, 'hug', ASK.hug, { shirt: 0xa8554a });   // otra pareja abrazada
      standing(66, -7.95, 71.4, -7.4, 71.0, 'hug', ASK.hug);
      sheet(-8.6, 87.2, 0.9, true); mourner(67, -7.6, 86.2, -8.6, 87.2);     // un cuerpo cubierto y quien lo vela
      hurtLying(68, -9.2, 96.6, 1.0, false); helper(69, -8.2, 95.3, -9.2, 96.6);   // herido con alguien a su lado
      standing(70, -8.4, 108.0, -10.2, 112.0, 'phone', ASK.phone);           // intentando llamar
      standing(71, -9.6, 109.2, -10.2, 112.0, 'point', ASK.talk);
      // -- avenida: fondo, antes de la farmacia (z 118..132; el bus pasa por x≈-3 y la persecución dobla en z≥134) --
      standing(72, 9.4, 124.0, 10.6, 128.0, 'stare', ASK.stare);
      standing(73, 8.6, 125.4, 10.6, 128.0, 'mouth', ASK.stare);
      standing(74, -9.0, 122.0, -10.4, 126.0, 'head', ASK.lost);
      sitter(75, 10.3, 131.4, -Math.PI / 2);

      if (!onlyStill) {
        // -- gente corriendo --
        // cruzan la avenida de lado a lado por la calle transversal sur (z≈44), delante de la boca del callejón
        runner(1, [[70, 44.4], [-70, 44.4]], 6.6, 0, 1800);
        runner(2, [[-70, 43.6], [70, 43.6]], 6.0, 0, 5200);
        runner(3, [[70, 45.0], [-70, 45.0]], 7.0, 0, 9500, null, { scale: 0.96 });
        // bajan por el carril central (x≈-1.8..1.2: sin cuerpos ni gente quieta) y doblan hacia las calles laterales
        runner(4, [[-1.8, 112], [-1.4, 70], [-1.0, 47.2], [-70, 46.4]], 6.3, 1, 0);
        runner(5, [[1.2, 114], [1.0, 80], [0.8, 56], [4.0, 47.6], [60, 47.0]], 5.9, 1, 3200);
        runner(6, [[0.2, 116], [-0.6, 90], [-1.2, 70], [-1.6, 50], [-60, 45.8]], 6.8, 1, 7000);
        // v117 · salen corriendo del callejón hacia la avenida y doblan por la calle transversal (el callejón vuelve a quedar con gente quieta)
        runner(10, [[5.3, 23.5], [5.0, 40.0], [1.0, 46.4], [-70, 45.6]], 6.0, 0, 3600);
        runner(11, [[4.4, 24.5], [5.4, 40.0], [3.0, 46.9], [70, 46.2]], 6.4, 0, 8200, null, { scale: 0.97 });
        runner(12, [[-2.0, 120], [-1.4, 76], [-0.6, 50], [-60, 44.8]], 6.6, 1, 5200);
        runner(13, [[1.6, 118], [1.0, 84], [0.4, 58], [58, 46.0]], 6.2, 1, 10400);
        // una familia que huye junta: 2 adultos y un niño de la mano
        const FR = (dx) => [[0.3 + dx, 111], [0.2 + dx, 85], [-0.2 + dx, 62], [0.2 + dx, 49], [60, 46.6 + dx * 0.5]];
        runner(7, FR(-0.7), 4.9, 1, 600, ASK.family, { shirt: 0x3a6aa8 });
        runner(8, FR(0.0), 4.9, 1, 600, ASK.family, { scale: 0.62, shirt: 0xe8b030, hair: 'short' });
        runner(9, FR(0.7), 4.9, 1, 600, ASK.family, { shirt: 0xc45a3a });
        // desorientados: uno por tramo (cada uno anda solo dentro del suyo, así no se juntan), caminan despacio, se detienen y miran alrededor
        [[0.4, 51.0, 49, 57], [-0.8, 86.0, 77, 92], [1.0, 106.0, 98, 112]].forEach((r, i) => {
          const n = mk(person(i + 30, { x: r[0], z: r[1], expr: 'worried' })); n.mover = true; n.nonBlocking = true; n.ask = ASK.lost; n.setExpression('worried');
          const wander = () => { if (n._gone || !n.g.parent) return; n.goTo(-1.6 + Math.random() * 3.2, r[2] + Math.random() * (r[3] - r[2]), 0.9, () => setTimeout(wander, 1200 + Math.random() * 2800)); };
          setTimeout(wander, Math.random() * 1500);
        });
      }
    }

    // ============================================================
    //  v157 · LOS DEL CALLEJÓN VEN LA PUERTA ABIERTA Y HUYEN
    //  La gente de la calle ya existe desde que se abre la puerta del callejón (revealExit llama a spawnStreetPeople), así que desde la bodega
    //  se ve el callejón poblado. Al abrirse la puerta, y otra vez cuando entran las sombras (shadowsBurst), algunos vecinos del callejón
    //  ven lo que pasa adentro, gritan y salen corriendo hacia la avenida y las calles laterales: el callejón se vacía de gente que corre
    //  (quedan los heridos, los muertos y quienes los cuidan). Cada ola se dispara una sola vez.
    // ============================================================
    const _alleyWave = {};
    function alleyPanic(wave) {
        if (_alleyWave[wave] || !streetPeople.length) return; _alleyWave[wave] = true;
        const FLEE = ['¡CORRAN! ¡Se los están llevando!', '¡Las sombras! ¡Están adentro!', '¡No mires! ¡CORRÉ!', '¡AAAH! ¡Salgan de ahí!'];
        // [x, z] de cada vecino del callejón (tal como los pone spawnStreetPeople) y su ruta de escape: al centro del callejón, boca, avenida y calle transversal
        const SPEC = {
            1: [[3.8, 24.6, 5.0, [[5.2, 24.8], [5.1, 40.0], [1.0, 46.4], [-70, 45.6]], 6.6], [4.35, 25.1, 5.0, [[5.6, 25.4], [5.2, 40.0], [3.0, 46.9], [70, 46.2]], 6.8], [6.9, 26.4, 5.0, [[5.6, 27.0], [5.1, 40.0], [0.4, 47.4], [-70, 44.9]], 6.2]],
            2: [[3.45, 35.2, 5.0, [[5.0, 36.0], [5.2, 40.5], [-1.0, 47.0], [-70, 46.0]], 6.0], [3.7, 37.6, 5.0, [[5.0, 38.4], [2.0, 46.5], [-70, 45.2]], 6.5], [6.9, 36.6, 5.0, [[5.6, 38.0], [4.0, 47.2], [70, 46.6]], 6.4]]
        }[wave] || [];
        const quien = [];
        SPEC.forEach((sp, j) => {
            const n = streetPeople.find(q => !q.mover && !q.dead && Math.abs(q.g.position.x - sp[0]) < 0.12 && Math.abs(q.g.position.z - sp[1]) < 0.12);
            if (!n || !n.g.parent) return;
            quien.push(n);
            setTimeout(() => {
                if (n._gone || !n.g.parent) return;
                delete n.update;                                        // quita el animate() de la pose quieta (parado, sentado, abrazado…)
                n.frozen = false; n.script = null; n.path = null; n.turn = false; n.nonBlocking = true; n.mover = true; n.armPose = null; n._pose = null;
                n.g.rotation.x = 0; n.g.rotation.z = 0; n.g.position.y = 0;
                n.legs.forEach(l => { l.rotation.x = 0; l.rotation.z = 0; }); n.arms.forEach(a => { a.rotation.x = 0; a.rotation.z = 0; }); if (n.head) { n.head.rotation.x = 0; n.head.rotation.y = 0; }
                n.ask = FLEE; n.setExpression('scared'); n.speed = sp[4];
                const pts = sp[3]; let k = 0;
                const next = () => {
                    if (n._gone || !n.g.parent) return;
                    if (k >= pts.length) { n._gone = true; vanish(n); streetPeople = streetPeople.filter(m => m !== n); return; }   // sale por la calle transversal, ya lejos y tapado por la niebla
                    const p = pts[k++]; n.goTo(p[0], p[1], sp[4], () => setTimeout(next, 10));
                };
                next();
            }, 120 + j * 380 + Math.random() * 250);                   // no arrancan todos juntos: primero el que más cerca ve la puerta
        });
        if (quien.length) { scream(); setTimeout(() => { if (quien[0].g.parent) tone(300, .25, .1, 'sawtooth'); }, 500); say('VECINA', FLEE[wave === 1 ? 1 : 0], 2200, '#ffb4a8'); }
    }
    // v116 · Al salir del callejón a la avenida: un desconocido corre hacia Fede, lo agarra, avisa «han llegado, es mejor que se escondan» y se va corriendo.
    //        Lo dispara checkStreetProgress (fase 'street'); mientras dura, startToPharmacy espera (window.__STRANGER_BUSY).
    async function strangerWarns() {
      if (window.__STRANGER_DONE || phase !== 'street') { window.__STRANGER_BUSY = false; return; }
      window.__STRANGER_DONE = true;
      const lock = (v) => { window.PHONE_IS_OPEN = !!(v || phoneOpen || modal); };   // solo suelta lo que bloqueó esta escena
      let man = null;
      try {
        NPC.colliders = world.colliders;
        man = new NPC(G.scene, { name: 'Desconocido', x: -2.5, z: Math.min(player.pos.z + 14, 150), skin: 0xc98a62, shirt: 0x555a66, pants: 0x2f3440, hair: 'short', hairColor: 0x1a1410, expr: 'scared', speed: 5.6 });
        man.solidWalk = true; man.nonBlocking = true; man.turn = false; npcs.push(man);
        say('DESCONOCIDO', '¡EH! ¡Ustedes! ¡Esperen!', 1800, '#ffb4a8');
        // corre hacia Fede (si Fede se aleja demasiado, aparece cerca para no perderse la escena)
        const t0 = performance.now();
        await new Promise((res) => {
          const iv = setInterval(() => {
            if (window.__PAUSED) return;
            const dx = player.pos.x - man.g.position.x, dz = player.pos.z - man.g.position.z, d = Math.hypot(dx, dz) || 1;
            if (phase !== 'street' || d < 1.9) { clearInterval(iv); res(); return; }
            if (performance.now() - t0 > 7000) { man.script = null; man.g.position.set(player.pos.x - dx / d * 2.2, 0, player.pos.z - dz / d * 2.2); clearInterval(iv); res(); return; }
            man.goTo(player.pos.x - dx / d * 1.4, player.pos.z - dz / d * 1.4, 7.0);
          }, 150);
        });
        if (phase !== 'street') return;
        // lo agarra: Fede queda quieto y se gira hacia él
        man.script = null; man.path = null; man.speed = 1.1; man.armPose = -1.35;
        lock(true);
        tone(190, .12, .12, 'square'); setTimeout(() => tone(120, .2, .1, 'square'), 90);
        for (let k = 0; k < 10; k++) {
          const want = Math.atan2(-(man.g.position.x - player.pos.x), -(man.g.position.z - player.pos.z));
          player.yaw += wrapAngle(want - player.yaw) * 0.35; player.pitch += (0 - player.pitch) * 0.35;
          G.camera.rotation.order = 'YXZ'; G.camera.rotation.set(player.pitch, player.yaw, 0);
          man.g.rotation.y = Math.atan2(player.pos.x - man.g.position.x, player.pos.z - man.g.position.z);
          await delay(40);
        }
        await dialogue([
          ['DESCONOCIDO', '¡Quietos! ¡No griten!', 1400, '#ffb4a8'],
          ['DESCONOCIDO', '¡Llegaron! ¡Mejor escóndanse!', 3000, '#ffb4a8'],
          ['FEDE', '¿Quiénes llegaron? ¿De qué hablás?', 2000, '#e6d3ff'],
          ['DESCONOCIDO', '¡Escóndanse! ¡No hagan ruido!', 1800, '#ffb4a8']
        ]);
        // los suelta y sale corriendo avenida abajo hasta perderse en la niebla
        man.armPose = null; lock(false);
        const gone = man; man.goTo(-11, Math.min(player.pos.z + 40, 200), 7.2, () => vanish(gone));
        setTimeout(() => { if (gone.g.parent) vanish(gone); }, 7000);
        await delay(1300);
        if (phase === 'street') say('DON BETO', 'Necesitamos una farmacia o un botiquín. Benja está enfermo. Vamos pegados a las paredes.', 3800, '#ffd6a5');
      } finally {
        lock(false); window.__STRANGER_BUSY = false;
        if (man && man.g.parent && man.armPose) man.armPose = null;
      }
    }
    // ============================================================
    //  La puerta: la voz que imita a Doña Rosa y la decisión
    // ============================================================
    const decisionEl = $('decision');
    let voiceTimer = null;
    async function betoTalk() {
      if (phase !== 'insideChaos') return; phase = 'beto';
      await dialogue([
        ['DON BETO', 'Fede… eso que vimos afuera no era gente.', 3400, '#ffd6a5'],
        ['LUCHO', 'Don Beto… Rosa se quedó afuera. Se cayó y no la esperamos.', 3600, '#c9f7d6'],
        ['DON BETO', 'Lo sé. No había tiempo. No se abre nada: nos quedamos acá hasta que nos digan qué hacer.', 4200, '#ffd6a5']
      ]);
      await delay(1200);
      knock(); await delay(900); knock(); await delay(1100);
      await dialogue([
        ['VOZ EN LA PUERTA', '¡Fede… querido! Soy yo, Rosa. Me caí… ¡abrime la puerta de la bodega, por favor!', 3800, '#ffb4a8'],
        ['LUCHO', '¡Es ella! ¡Se quedó afuera, Fede! ¡Hay que abrirle!', 3200, '#c9f7d6'],
        ['DON BETO', 'Puede ser ella… o puede no serlo. La alerta dice que no abramos ni confiemos en voces.', 4000, '#ffd6a5'],
        ['FEDE', 'La dejamos tirada ahí… ¿y si de verdad es ella?', 3200, '#e6d3ff']
      ]);
      showDecision();
    }
    let decLabelT = null;
    function decLabels() {   // v59: E / N con teclado, A / B con mando
      const I = window.INPUT, tch = !!(window.TOUCH && window.TOUCH.enabled), up = !!player.usingPad;
      $('decOpen').innerHTML = I.keyHtml('interact', up, tch) + ' ABRIR LA PERSIANA';
      $('decKeep').innerHTML = I.keyHtml('cancel', up, false) + ' NO ABRIR';
    }
    function showDecision() {
      phase = 'decide'; decisionEl.classList.remove('hidden');
      decLabels(); clearInterval(decLabelT); decLabelT = setInterval(decLabels, 600);
      objectiveSet('DECISIÓN · ¿Abrir la puerta de la bodega o no? Doña Rosa se cayó afuera… ¿es ella o no?');
      const lines = ['¡Fede, por favor! ¡Tengo frío!', 'Abrime, querido… soy Rosa… me torcí el pie.', '¡Ábranme! ¡Algo me persigue!'];
      let k = 0;
      voiceTimer = setInterval(() => { knock(); say('VOZ EN LA PUERTA', lines[k++ % lines.length], 3000, '#ffb4a8'); }, 9000);
    }
    $('decOpen').addEventListener('click', () => choose('open'));
    $('decKeep').addEventListener('click', () => choose('keep'));
    function choose(kind) {
      if (phase !== 'decide') return;
      clearInterval(voiceTimer); clearInterval(decLabelT); decisionEl.classList.add('hidden'); phase = 'ending';
      window.GAME.decision = kind;
      if (kind === 'open') openDoor(); else keepClosed();
    }
    document.addEventListener('keydown', e => { if (window.INPUT.capturing || window.INPUT.uiKey(e)) return; if (phase === 'decide' && !e.repeat && window.INPUT.matches(e, 'cancel')) choose('keep'); });

    async function keepClosed() {
      await dialogue([
        ['FEDE', 'No. No voy a abrir.', 2400, '#e6d3ff'],
        ['LUCHO', 'Fede… ¡está pidiendo ayuda!', 2600, '#c9f7d6'],
        ['DON BETO', 'Puede que sí… o puede que no. No lo sabemos, Lucho. No lo sabemos.', 3600, '#ffd6a5']
      ]);
      knock(); await delay(500); knock();
      await delay(1500);
      say('VOZ EN LA PUERTA', '…Fede…', 3000, '#ffb4a8');   // v114: sin gruñido ni nada que delate quién era: la duda queda
      await delay(3400);
      say('FEDE', '¿Y si era ella…?', 3200, '#e6d3ff');
      await delay(3600);
      say('DON BETO', 'Ya no golpea. Aguantemos juntos.', 3200, '#ffd6a5');
      await delay(3400);
      objectiveSet('CONTINUACIÓN · Salí de la bodega y buscá medicamentos para Benja.');
      notify('EL TRÉBOL · Algo afuera está pasando. La historia continúa.', 5000);
      setTimeout(startStreetContinuation, 5200);
    }

    async function openDoor() {
      await dialogue([
        ['FEDE', 'Tengo que abrirle… no puedo dejarla afuera.', 2600, '#e6d3ff'],
        ['DON BETO', '¡NO, FEDE!', 1800, '#ffb4a8']
      ]);
      if (window.BODEGA_FX && window.BODEGA_FX.blockSuper) {   // v101: hay que sacar las cajas que tapan la puerta
        say('LUCHO', '¡Ayudame a sacar las cajas!', 2200, '#c9f7d6'); window.BODEGA_FX.blockSuper(false, true); await delay(1800);
      }
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      if (door && !door.open) world.toggleDoor(door);
      creak(); notify('La puerta de la bodega se abre…', 2600);
      await delay(1800);
      const lucho = npcByName('Lucho');
      const sh = Characters.makeShadow(G.scene, npcs, 0, 4.5);
      say('LUCHO', '¿Señora…? ¿Rosa…?', 2400, '#c9f7d6');
      walkTo(sh, lucho.g.position.x, lucho.g.position.z - 0.9, 4.2, () => {
        lucho.frozen = true; lucho.script = null; lucho.setExpression('scared'); poseWrap(lucho); lucho._pose = 'struggle';
        sh.speed = 0; sh.attacking = true;
        shadows.push({ sh, v: lucho, state: 'grab' });   // v102: la sombra lo levanta del piso y lo lleva colgando
        scream(); $('fearVignette').style.opacity = '1';
        say('LUCHO', '¡¡FEDE!! ¡¡AYUDAAA!!', 2400, '#c9f7d6');
        setTimeout(() => { sh.attacking = false; walkTo(sh, -3, 4, 3.2, () => { vanish(sh); vanish(lucho); closeAgain(); }); }, 1300);
      });
    }
    function closeAgain() {
      const beto = npcByName('Don Beto');
      say('DON BETO', '¡CIERRO! ¡CIERREN LA PUERTA!', 2600, '#ffb4a8');
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      setTimeout(() => { if (door && door.open) world.toggleDoor(door); if (door) { door.locked = true; door.lockMsg = 'La puerta de la bodega está cerrada. No se abre.'; } slam(); finishOpenEnding(); }, 1500);   // v157: tras la decisión vuelve a quedar trabada
    }
    async function finishOpenEnding() {
      await delay(3000);
      await dialogue([
        ['DON BETO', 'Lucho… Lucho ya no está.', 3200, '#ffd6a5'],
        ['FEDE', 'Yo abrí… fue mi culpa.', 3000, '#e6d3ff'],
        ['DON BETO', 'Eso usó la voz de Rosa… o Rosa ya no estaba cuando eso llegó. No lo vamos a saber.', 3800, '#ffd6a5']
      ]);
      objectiveSet('CONTINUACIÓN · Salí de la bodega y buscá medicamentos para Benja.');
      notify('EL TRÉBOL · Lucho desapareció. La historia continúa.', 5000);
      setTimeout(startStreetContinuation, 5200);
    }

    // ============================================================
    // Continuación: el refugio de la bodega cae y deben salir al callejón
    // ============================================================
    let streetContinuationStarted = false, carWarningShown = false;
    function streetFireAtmosphere() {
      world.setMood(0.9);   // primero la iluminación del caos (esto fija una niebla corta)…
      G.scene.background = new THREE.Color(0x4a1e14);     // …y después el humo de la calle: se ve la ciudad a lo lejos
      if (G.scene.fog) { G.scene.fog.color.setHex(0x3d1810); G.scene.fog.near = 14; G.scene.fog.far = 95; } else G.scene.fog = new THREE.Fog(0x3d1810, 14, 95);   // v91: se reutiliza la niebla (un objeto nuevo recompila todos los materiales)
      $('fearVignette').style.opacity = '0.75';
    }
    // ============================================================
    // v48 · La noche en la bodega: salida bloqueada, horas, sin luz ni señal, golpes en la puerta del súper,
    //        puerta del callejón tras las cajas, sombras, pistola del guardia que no funciona
    // ============================================================
    const NIGHT = { gun: null, gunTaken: false, pileReady: false, pound: null, t0: 0, rosaGo: false };
    // v100: ya NO hay cuadro «SIN SEÑAL» en la pantalla. La falta de señal solo se ve en el celular (barra de estado, breve),
    //       y el corte de luz deja la corriente cortada: el interruptor de la bodega no enciende (window.__POWER_OUT).
    function setNoSignal(v) {
      const old = document.getElementById('noSignalBadge'); if (old) old.remove();   // por si quedó uno de una partida guardada
      window.__NO_SIGNAL = !!v; window.__POWER_OUT = !!v;
      const sys = document.querySelector('#phone .ptSys');
      if (sys) {
        let tag = document.getElementById('ptNoSig');
        if (v && !tag) { tag = document.createElement('span'); tag.id = 'ptNoSig'; tag.textContent = 'Sin señal'; tag.style.cssText = 'font:700 10px Arial,sans-serif;color:#ff7a6a;margin-right:5px;letter-spacing:.3px'; sys.insertBefore(tag, sys.firstChild); }
        if (!v && tag) tag.remove();
        const sig = sys.querySelector('.ptSig'); if (sig) sig.style.opacity = v ? '0.25' : '';
      }
      const sw = window.WAREHOUSE_SWITCH; if (sw && sw.setPower) sw.setPower(!v);
    }
    function makePistol(x, z) {                   // v55: la pistola 9 mm del guardia, tirada de costado en el piso
      const g = Pistol.build({ scale: 1.45 });
      g.rotation.set(0, 0.7, Math.PI / 2); g.position.set(x, 0.035, z); G.scene.add(g); return g;
    }
    const GUN = { mag: 12, magMax: 12, reserve: 24 };   // cargador / reserva (ajustables)
    function showGunHUD() {                       // v55: abajo a la derecha, solo el tipo de arma y la cantidad de balas
      if (document.getElementById('gunHud')) return;
      const el = document.createElement('div'); el.id = 'gunHud';
      el.style.cssText = 'position:fixed;right:22px;bottom:22px;z-index:45;min-width:170px;padding:9px 16px 10px;background:linear-gradient(160deg,rgba(18,20,26,.88),rgba(8,9,12,.88));border:2px solid #000;border-radius:12px;box-shadow:0 0 0 2px rgba(255,255,255,.12),0 6px 18px rgba(0,0,0,.5);color:#fff;font-family:Arial,sans-serif;text-align:right;pointer-events:none;transform:translateY(30px);opacity:0;transition:transform .5s,opacity .5s';
      el.innerHTML = '<div style="font:700 11px Arial,sans-serif;letter-spacing:2px;color:#9aa0ac">PISTOLA · 9 MM</div>' +
        '<div style="line-height:1;margin-top:4px"><span id="gunMag" style="font:900 40px Impact,Arial Black,sans-serif;letter-spacing:1px">' + GUN.mag + '</span>' +
        '<span id="gunRes" style="font:800 17px Arial,sans-serif;color:#b9bec8;margin-left:6px">/ ' + GUN.reserve + '</span></div>';
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.transform = 'none'; el.style.opacity = 1; });
    }
    function gunHudSet(mag, reserve) {   // API para cuando se agregue disparar/recargar
      GUN.mag = mag; if (reserve !== undefined) GUN.reserve = reserve;
      const m = document.getElementById('gunMag'), r = document.getElementById('gunRes'); if (m) m.textContent = mag; if (r) r.textContent = '/ ' + GUN.reserve;
    }
    window.GUNHUD = { show: showGunHUD, set: gunHudSet };
    // ---------- v68 · DISPARAR: clic izquierdo / LT del mando / botón táctil · R o RB = recargar ----------
    const SHOT = { cd: 0, reload: 0, light: null, pf: false, pr: false, aimK: 0, mAim: false, pAim: false }, RELOAD_T = 1.15;
    // v93: la luz del fogonazo se crea YA (en reposo, lejos). Antes se creaba en el primer disparo: three.js recompila todos los materiales cuando cambia la cantidad de luces → corte de un par de segundos.
    SHOT.light = new THREE.PointLight(0xffd9a0, 0, 16, 2); SHOT.light.position.set(0, -60, 0); G.scene.add(SHOT.light);
    const _o = new THREE.Vector3(), _d = new THREE.Vector3();
    function gunMsg(t) {
      const h = document.getElementById('gunHud'); if (!h) return; let m = document.getElementById('gunMsg');
      if (!m) { m = document.createElement('div'); m.id = 'gunMsg'; m.style.cssText = 'font:700 11px Arial,sans-serif;letter-spacing:2px;color:#ffcf6a;margin-top:5px;min-height:13px'; h.appendChild(m); }
      m.textContent = t || '';
      let k = document.getElementById('gunKeys');   // v83: controles del arma con el icono del dispositivo en uso (RT/LT/LB con mando, clic/R con teclado)
      if (!k) { k = document.createElement('div'); k.id = 'gunKeys'; k.style.cssText = 'font:700 11px Arial,sans-serif;color:#e8e8e8;margin-top:6px;display:flex;gap:10px;align-items:center;flex-wrap:wrap'; h.appendChild(k); window.INPUT.bindTpl(k, '<span>{fire} Disparar</span><span>{aim} Apuntar</span><span>{reload} Recargar</span>'); }
    }
    const _gunHudSet = gunHudSet; gunHudSet = function (mag, reserve) { _gunHudSet(mag, reserve); const e = document.getElementById('gunMag'); if (e) e.style.color = mag === 0 ? '#ff6a5a' : ''; };
    window.GUNHUD.set = gunHudSet;
    function puff(x, y, z, n) {   // humo negro que se desvanece
      const geo = puff.g || (puff.g = new THREE.SphereGeometry(0.12, 6, 5)), list = [];
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.6, depthWrite: false })); m.position.set(x, y, z); m._v = new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6); G.scene.add(m); list.push(m); }
      const t0 = performance.now();
      const step = () => { const t = (performance.now() - t0) / 700; list.forEach(m => { m.position.addScaledVector(m._v, 0.016); m.scale.setScalar(1 + t * 2.2); m.material.opacity = 0.6 * Math.max(0, 1 - t); }); if (t < 1) requestAnimationFrame(step); else list.forEach(m => { G.scene.remove(m); m.material.dispose(); }); };
      step();
    }
    function rayBlocked(o, d, t) {   // paredes y cajas frenan la bala
      const cols = world.colliders;
      for (let s = 0.4; s < t; s += 0.4) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; if (y < 0 || y > 2.6) continue; for (let k = 0; k < cols.length; k++) { const c = cols[k]; if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true; } }
      return false;
    }
    function hitShadow(s, d) {
      puff(s.g.position.x, 1.3, s.g.position.z, 5); tone(260, .08, .12, 'sawtooth');
      s._stunUntil = performance.now() + 450; s.script = null; s.g.position.x += d.x * 0.35; s.g.position.z += d.z * 0.35;   // se tambalea y retrocede
      if (s.scripted || s.carry) return;         // las que están llevándose a alguien aguantan los balazos (como le pasó al guardia)
      s._hp = (s._hp === undefined ? 3 : s._hp) - 1;
      if (s._hp <= 0) { puff(s.g.position.x, 1.2, s.g.position.z, 14); tone(120, .5, .2, 'sine'); if (s === NIGHT.hunter) { NIGHT.hunter = null; NIGHT.hunterT = performance.now(); } vanish(s); say('FEDE', '¡Se deshace como humo!', 1800, '#e6d3ff'); }
    }
    function fireGun() {
      if (performance.now() < (window.__MENU_CLOSED_AT || 0) + 250) return;   // v77: el clic/botón que cerró el menú no dispara
      if (window.__INV_WHEEL || !window.__HAS_PISTOL || window.__GUN_OUT === false || !player.gun || player.held || window.__CUTSCENE || window.PHONE_IS_OPEN || !player.isActive() || SHOT.reload > 0) return;
      const now = performance.now(); if (now < SHOT.cd) return;
      if (GUN.mag <= 0) { SHOT.cd = now + 300; tone(1900, .03, .12, 'square'); gunMsg(GUN.reserve > 0 ? 'SIN BALAS · ' + window.INPUT.keyText('reload') + ' RECARGA' : 'SIN BALAS'); return; }
      SHOT.cd = now + 190; gunHudSet(GUN.mag - 1);
      if (window.SFX) SFX.shot(); else { tone(900, .04, .22, 'square'); tone(110, .2, .3, 'sawtooth'); }
      player.kick = 1; player.pitch += 0.03; player.yaw += (Math.random() - 0.5) * 0.008;
      const fl = player.gun.userData.flash; if (fl) { fl.visible = true; setTimeout(() => { fl.visible = false; }, 55); }
      const cam = G.camera; cam.getWorldPosition(_o); cam.getWorldDirection(_d);
      const sp = 0.03 * (1 - SHOT.aimK) + 0.004; _d.x += (Math.random() - 0.5) * sp * 2; _d.y += (Math.random() - 0.5) * sp * 2; _d.z += (Math.random() - 0.5) * sp * 2; _d.normalize();   // apuntando es mucho más precisa
      player.rumble(60, 0.5);
      if (!SHOT.light) { SHOT.light = new THREE.PointLight(0xffd9a0, 0, 16, 2); G.scene.add(SHOT.light); }
      SHOT.light.position.copy(_o).addScaledVector(_d, 0.9); SHOT.light.intensity = 5; setTimeout(() => { SHOT.light.intensity = 0; }, 70);
      let best = null, bt = 40;
      npcs.forEach((s) => {
        if (s.name !== 'Sombra' || !s.g.parent) return;
        const t = (s.g.position.x - _o.x) * _d.x + (1.2 - _o.y) * _d.y + (s.g.position.z - _o.z) * _d.z; if (t < 0.3 || t > bt) return;
        const px = _o.x + _d.x * t, py = _o.y + _d.y * t, pz = _o.z + _d.z * t;
        if (py < 0 || py > 2.5 || Math.hypot(px - s.g.position.x, pz - s.g.position.z) > 0.55) return;
        best = s; bt = t;
      });
      if (best && !rayBlocked(_o, _d, bt)) hitShadow(best, _d);
    }
    function reloadGun() {
      if (window.__INV_WHEEL || !window.__HAS_PISTOL || window.__GUN_OUT === false || !player.gun || SHOT.reload > 0 || GUN.mag >= GUN.magMax || GUN.reserve <= 0 || window.__CUTSCENE) return;
      SHOT.reload = RELOAD_T; gunMsg('RECARGANDO…'); tone(600, .03, .1, 'square'); setTimeout(() => tone(420, .05, .1, 'square'), 500);
    }
    document.addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement === G.renderer.domElement) fireGun(); });
    document.addEventListener('keydown', (e) => { if (window.INPUT.matches(e, 'reload') && !e.repeat && !window.INPUT.uiKey(e)) reloadGun(); });   // v80: tecla de recarga configurable
    document.addEventListener('mousedown', (e) => { if (e.button === 2 && document.pointerLockElement === G.renderer.domElement) SHOT.mAim = true; });   // clic derecho = apuntar
    document.addEventListener('mouseup', (e) => { if (e.button === 2) SHOT.mAim = false; });
    document.addEventListener('contextmenu', (e) => { if (document.pointerLockElement === G.renderer.domElement) e.preventDefault(); });
    const reticle = (() => {   // la mira: punto + aro que se cierra al apuntar
      const r = document.createElement('div'); r.id = 'gunReticle'; r.style.cssText = 'position:fixed;left:50%;top:50%;width:0;height:0;z-index:44;pointer-events:none;display:none';
      r.innerHTML = '<div id="retRing" style="position:absolute;left:0;top:0;box-sizing:border-box;transform:translate(-50%,-50%);border:2px solid rgba(255,255,255,.9);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.55),inset 0 0 0 1px rgba(0,0,0,.35)"></div><div id="retDot" style="position:absolute;left:0;top:0;box-sizing:border-box;width:5px;height:5px;transform:translate(-50%,-50%);border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #000"></div>';
      document.body.appendChild(r); return { el: r, ring: r.querySelector('#retRing'), dot: r.querySelector('#retDot') };
    })();
    const touchBtns = (() => {
      if (!(window.matchMedia && matchMedia('(pointer:coarse)').matches)) return null;
      const mk = (txt, css, fn) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'position:fixed;z-index:46;display:none;border:3px solid #000;border-radius:50%;background:rgba(192,24,24,.85);color:#fff;font:800 12px Arial,sans-serif;letter-spacing:1px;touch-action:none;' + css; b.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); }); document.body.appendChild(b); return b; };
      return [mk('DISPARAR', 'right:24px;bottom:120px;width:84px;height:84px;', fireGun), mk('RECARGAR', 'right:118px;bottom:128px;width:60px;height:60px;background:rgba(40,44,54,.9);font-size:9px;', reloadGun)];
    })();
    (function gunLoop() {
      requestAnimationFrame(gunLoop);
      const dt = 1 / 60;
      if (SHOT.reload > 0) {
        SHOT.reload -= dt; player.reloadK = 1 - Math.max(0, SHOT.reload) / RELOAD_T;
        if (SHOT.reload <= 0) { SHOT.reload = 0; player.reloadK = 0; const take = Math.min(GUN.magMax - GUN.mag, GUN.reserve); gunHudSet(GUN.mag + take, GUN.reserve - take); gunMsg(''); tone(800, .04, .1, 'square'); }
      }
      const pad = window.INPUT && INPUT.connectedPad && INPUT.connectedPad();
      if (pad) {
        const f = INPUT.padOn(pad, 7) && !window.__INV_WHEEL, r = window.INPUT.padOf('reload').some((b) => b != null && INPUT.padOn(pad, b)) && !window.__INV_WHEEL;   // RT dispara · recarga: botón configurable (RB por defecto; LB es la rueda)
        if (f && !SHOT.pf) fireGun(); if (r && !SHOT.pr) reloadGun(); SHOT.pf = f; SHOT.pr = r;
        SHOT.pAim = INPUT.padOn(pad, 6) && !window.__INV_WHEEL;                                                   // LT apunta
      } else SHOT.pAim = false;
      {  // apuntar: zoom suave, el arma al centro y la mira se cierra
        const armed = !!window.__HAS_PISTOL && window.__GUN_OUT !== false && !!player.gun && !player.held && !window.__CUTSCENE && !window.PHONE_IS_OPEN;
        SHOT.aimK += (((armed && (SHOT.pAim || SHOT.mAim)) ? 1 : 0) - SHOT.aimK) * 0.2; if (SHOT.aimK < 0.002) SHOT.aimK = 0;
        player.aimK = SHOT.aimK;
        const cam = G.camera;
        if (SHOT.fov0 === undefined || cam.fov !== SHOT.applied) SHOT.fov0 = cam.fov;
        const tf = SHOT.fov0 - 24 * SHOT.aimK; if (Math.abs(cam.fov - tf) > 0.01) { cam.fov = tf; cam.updateProjectionMatrix(); } SHOT.applied = cam.fov;
        reticle.el.style.display = armed ? 'block' : 'none';
        if (armed) {
          // v155: la mira va exactamente en el centro del lienzo 3D (de ahí sale la bala), no del centro de la ventana
          const rc = G.renderer.domElement.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
          if (reticle.cx !== cx || reticle.cy !== cy) { reticle.cx = cx; reticle.cy = cy; reticle.el.style.left = cx + 'px'; reticle.el.style.top = cy + 'px'; }
          const sz = 46 - 24 * SHOT.aimK; reticle.ring.style.width = sz + 'px'; reticle.ring.style.height = sz + 'px'; reticle.ring.style.opacity = (0.4 + 0.55 * SHOT.aimK).toFixed(2); reticle.dot.style.background = SHOT.aimK > 0.6 ? '#ff4a3a' : '#fff'; }
      }
      if (touchBtns) touchBtns.forEach(b => { b.style.display = (window.__HAS_PISTOL && window.__GUN_OUT !== false && !window.__CUTSCENE) ? 'block' : 'none'; });
    })();
    function takePistol() {
      if (!NIGHT.gun || NIGHT.gunTaken || Math.hypot(player.pos.x - NIGHT.gun.position.x, player.pos.z - NIGHT.gun.position.z) > 1.7) return false;
      NIGHT.gunTaken = true; window.STORY_PROMPT = ''; G.scene.remove(NIGHT.gun);
      window.__HAS_PISTOL = true; window.GAME.hasPistol = true; showGunHUD(); gunMsg(''); tone(300, .12, .1, 'square');
      notify('Tomaste la pistola de Guardia Pérez.', 3600); say('FEDE', 'Perdón, Pérez… me llevo tu pistola.', 3200, '#e6d3ff');
      objectiveSet('¡Salí por la puerta del callejón con Don Beto!'); return true;
    }
    function moveCrates() {
      if (phase !== 'searchExit' || NIGHT.pileReady || Math.hypot(player.pos.x - 5.0, player.pos.z - 19.2) > 2.6) return false;
      revealExit(); return true;
    }
    let wasted = false;
    function showWasted(msg) {
      if (wasted) return; wasted = true; window.__CUTSCENE = true; clearInterval(NIGHT.pound);
      try { document.exitPointerLock(); } catch (e) {}
      tone(80, 1.4, .12, 'sawtooth'); scream();
      const el = document.createElement('div'); el.id = 'wastedScreen';
      el.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,.55);backdrop-filter:grayscale(1) contrast(1.1);-webkit-backdrop-filter:grayscale(1) contrast(1.1);opacity:0;transition:opacity 1.2s;font-family:Arial,sans-serif';
      el.innerHTML = '<div style="font:900 clamp(56px,13vw,150px) Impact,Arial Black,sans-serif;color:#c01818;letter-spacing:6px;text-shadow:0 4px 0 #000">WASTED</div>' +
        '<div style="color:#ddd;font-size:20px;margin:6px 0 30px;letter-spacing:2px">' + msg + '</div>' +
        '<button id="wastedBtn" style="font:700 20px Arial,sans-serif;letter-spacing:3px;padding:14px 42px;background:#c01818;color:#fff;border:3px solid #000;border-radius:6px;cursor:pointer">REINICIAR</button>' +
        '<div id=\"wastedHint\" style=\"color:#999;font-size:13px;margin-top:12px\"></div>';
      document.body.appendChild(el); requestAnimationFrame(() => { el.style.opacity = 1; });
      // v80: la indicación sigue al dispositivo activo (Enter con teclado, A con mando) y se actualiza si se cambia
      const wh = () => { const h = el.querySelector('#wastedHint'); if (h) h.textContent = 'o pulsá ' + (window.INPUT.device() === 'pad' ? window.INPUT.keyText('confirm', 'pad') : 'Enter'); };
      wh(); window.addEventListener('refugio:device', wh);
      const go = () => location.reload();
      el.querySelector('#wastedBtn').addEventListener('click', go);
      document.addEventListener('keydown', e => { if (window.INPUT.uiKey(e)) return; if (e.code === 'Enter') go(); });
      const t0 = performance.now();   // mando: A / Menú reinician (se espera 1,8 s para no reiniciar sin querer si seguías apretando)
      const padIv = setInterval(() => {
        const gp = window.INPUT && window.INPUT.connectedPad(); if (!gp || performance.now() - t0 < 1800) return;
        const on = (i) => window.INPUT.padOn(gp, i);
        if (on(0) || on(9) || window.INPUT.padOf('interact').some(on)) { clearInterval(padIv); go(); }
      }, 100);
    }
    window.showWasted = showWasted;
    const TRAIL = []; setInterval(() => { if (player && player.pos) { TRAIL.push([player.pos.x, player.pos.z]); if (TRAIL.length > 14) TRAIL.shift(); } }, 400);   // por dónde pasó Fede (siempre transitable)
    // v76 · seguidores (Doña Rosa, Don Beto): corren para alcanzar a Fede, no bloquean su camino (nonBlocking: el jugador los atraviesa
    // y ellos se apartan solos) y, si se traban, reaparecen por donde pasó Fede. (v114: Rosa ya no llega: se cae camino a la bodega; esto queda solo por si reaparece.)
    const FOLLOW_OLD = ['shadowsIn', 'exitAlley', 'street', 'toPharmacy'];
    const FOLLOW_ROSA = FOLLOW_OLD.concat(['pharmacyTalk', 'pharmacy', 'medTaken', 'leavePharmacy', 'medDone', 'runCar']);
    function startFollow(n, off) {
      if (!n || !n.g.parent || n._followOn) return; n._followOn = true; NPC.colliders = world.colliders;
      n.path = null; n.script = null; n.frozen = false; n.turn = true; n.solidWalk = true; n.nonBlocking = true; NIGHT.follow = true;
      n.panic = false; if (n.setPanic) n.setPanic(false); n.setExpression('worried'); n.speed = 1.1; n._st = 0; n._far = 0; n._lp = null;
      const list = n.name === 'Doña Rosa' ? FOLLOW_ROSA : FOLLOW_OLD;
      const iv = setInterval(() => {
        if (!n.g.parent || !list.includes(phase)) { clearInterval(iv); n.speed = 1.1; n._followOn = false; n.nonBlocking = false; return; }
        if (window.__PAUSED) return;
        const dx = player.pos.x - n.g.position.x, dz = player.pos.z - n.g.position.z, d = Math.hypot(dx, dz) || 1;
        const moved = n._lp ? Math.hypot(n.g.position.x - n._lp[0], n.g.position.z - n._lp[1]) : 9; n._lp = [n.g.position.x, n.g.position.z];
        if (d < 1.25) {   // demasiado pegada: se hace a un lado (nunca tapa el paso)
          const sx = -dz / d * (off % 2 ? 1 : -1), sz = dx / d * (off % 2 ? 1 : -1);
          n.speed = 2.6; n.script = { x: n.g.position.x - dx / d * 0.9 + sx * 0.9, z: n.g.position.z - dz / d * 0.9 + sz * 0.9, cb: null }; n._st = 0; return;
        }
        if (d < 2.6) { n.script = null; n.speed = 1.1; n._st = 0; n._far = 0; return; }
        n._st = (d > 3 && moved < 0.06) ? (n._st || 0) + 0.25 : 0; n._far = d > 7 ? (n._far || 0) + 0.25 : 0;
        if ((n._st > 1.25 || n._far > 2.5) && TRAIL.length > 6) { const q = TRAIL[TRAIL.length - 6]; n.g.position.set(q[0] + off * 0.3, 0, q[1]); n.script = null; n._st = 0; n._far = 0; return; }   // si se traba, reaparece por donde pasó Fede
        const gx = player.pos.x - dx / d * (2.0 + off), gz = player.pos.z - dz / d * (2.0 + off);
        let p = [gx, gz];
        if (player.pos.z < 62) { const pts = findPath(n.g.position.x, n.g.position.z, gx, gz); p = pts[Math.min(2, pts.length - 1)] || p; }
        n.speed = d > 8 ? 6.2 : d > 4.5 ? 5.0 : 3.4;   // corre cuando Fede se aleja
        n.script = { x: p[0], z: p[1], cb: null };
      }, 250);
    }
    function nightTick(p) {
      if (phase === 'searchExit') window.STORY_PROMPT = (!NIGHT.pileReady && Math.hypot(p.x - 5.0, p.z - 19.2) < 2.6) ? '[E] Mover las cajas' : '';
      if (phase === 'shadowsIn') {
        const near = NIGHT.gun && !NIGHT.gunTaken && Math.hypot(p.x - NIGHT.gun.position.x, p.z - NIGHT.gun.position.z) < 1.7;
        window.STORY_PROMPT = near ? '[E/A] Tomar la pistola' : '';   // v159: aviso con las dos entradas: «E o A»
        const el = performance.now() - NIGHT.t0;
        if (p.z > 22.3 && (NIGHT.gunTaken || el > 30000)) finishEscape();
        else {
          if (p.z < 21.6) {
            if (el > 13000 && !NIGHT.hunter && performance.now() - (NIGHT.hunterT || 0) > 6000) { NIGHT.hunter = Characters.makeShadow(G.scene, npcs, 0, 11.8); say('DON BETO', '¡Fede, salí de ahí! ¡Te alcanza!', 2200, '#ffd6a5'); }
            if (NIGHT.hunter) {   // acecha de lejos, se acerca despacio, rodea y salta
              const h = NIGHT.hunter, d = Math.hypot(p.x - h.g.position.x, p.z - h.g.position.z), ang = Math.atan2(p.z - h.g.position.z, p.x - h.g.position.x), side = d > 3.5 ? 1.8 : 0;
              h.attacking = d < 3; if (performance.now() > (h._stunUntil || 0)) h.goTo(p.x - Math.sin(ang) * side, p.z + Math.cos(ang) * side, d > 8 ? 1.7 : d > 3.5 ? 2.3 : 4.6);
            }
          } else if (NIGHT.hunter) { vanish(NIGHT.hunter); NIGHT.hunter = null; }
          for (const s of npcs) if (s.name === 'Sombra' && !s.carry && s.g.parent && Math.hypot(s.g.position.x - p.x, s.g.position.z - p.z) < 0.95) { showWasted('Las sombras te atraparon'); break; }
        }
      }
    }
    // v66 · poses con transición suave (se aplican después de la animación base del NPC)
    function poseWrap(n) {
      if (!n || n._poseWrap) return; n._poseWrap = true; n._pk = 0; const bu = n.update.bind(n);
      n.update = function (dt, t, pl) {
        bu(dt, t, pl);
        const want = this._pose === 'duck' ? 1 : (this._pose === 'struggle' ? 2 : ((this._pose === 'fall' || this._pose === 'dead') ? 3 : 0));   // v114: 3 = tendido de cara al piso ('dead' = sin temblor)
        this._pk += ((want ? 1 : 0) - this._pk) * Math.min(1, dt * 8); const k = this._pk;
        if (k < 0.01 && !want) { if (this._posed) { this._posed = false; this.g.rotation.x = 0; this.g.position.y = 0; this.legs.forEach(l => { l.scale.y = 1; }); } return; }
        this._posed = true; this.g.rotation.order = 'YXZ';
        if (want === 1) {   // agachado: torso inclinado, rodillas dobladas, brazos sobre la cabeza y un leve temblor de miedo
          const sh = Math.sin(t * 23 + (this.g.position.x * 3)) * 0.012;
          this.g.rotation.x = 0.5 * k + sh; this.g.position.y = -0.17 * k;
          this.legs.forEach(l => { l.rotation.x = -0.5 * k; l.scale.y = 1 - 0.2 * k; });
          this.arms.forEach((a, i) => { a.rotation.x = -2.4 * k; a.rotation.z = (i ? -1 : 1) * 0.3 * k; });
        } else if (want === 3) {   // v114 · tropezón: cae de cara al piso, brazos estirados hacia adelante, se estremece
          const tr = this._pose === 'dead' ? 0 : Math.sin(t * 9) * 0.03 * k;
          this.g.rotation.x = 1.5 * k + tr; this.g.position.y = 0.2 * k;
          this.legs.forEach((l, i) => { l.rotation.x = (i ? 0.18 : -0.12) * k + Math.sin(t * 6 + i) * 0.08 * k; l.scale.y = 1; });
          this.arms.forEach((a, i) => { a.rotation.x = -2.9 * k; a.rotation.z = (i ? -1 : 1) * 0.25 * k; });
        } else {            // atrapado: patalea, agita los brazos y se echa hacia atrás
          this.g.rotation.x = -0.45 * k;
          this.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 14 + i * Math.PI) * 0.9 * k; });
          this.arms.forEach((a, i) => { a.rotation.x = (-2.0 + Math.sin(t * 17 + i * 1.7) * 0.55) * k; a.rotation.z = (i ? -1 : 1) * (0.35 + Math.cos(t * 13 + i) * 0.2) * k; });
        }
      };
    }
    function takeVictim(n, t) {
      setTimeout(() => {
        if (!n || !n.g.parent) return;
        const sh = Characters.makeShadow(G.scene, npcs, 0, 10.3); sh.scripted = true; sh.solidWalk = true; NPC.colliders = world.colliders;   // v104: nacen del lado del súper y entran por la puerta (antes nacían en z 11,6: dentro de la pila de cajas)
        n.script = null; n.path = null; n.turn = false; n.frozen = false; n.panic = false; n.setExpression('scared'); poseWrap(n);
        NPC.colliders = world.colliders; n.solidWalk = true; walkTo(n, Math.max(-6, Math.min(6, n.g.position.x + (Math.random() - 0.5) * 6)), 13.5 + Math.random() * 5, 4.2);   // intenta huir
        let tries = 0;
        const chase = setInterval(() => {
          const d = Math.hypot(n.g.position.x - sh.g.position.x, n.g.position.z - sh.g.position.z);
          sh.attacking = d < 2.4;
          if (d < 1.1 || ++tries > 70) {
            clearInterval(chase); n.frozen = true; n.script = null; n._pose = 'struggle'; sh.script = null; sh.carry = 'box'; scream();
            say(n.name.toUpperCase(), '¡¡AAAH!! ¡¡AYUDA!!', 1600, '#ffb4a8');
            const drag = { sh, v: n }; dragList.push(drag);
            dragOut(sh, () => { vanish(sh); vanish(n); const k = dragList.indexOf(drag); if (k >= 0) dragList.splice(k, 1); });
          } else if (sh.g.position.z < 11.9) sh.goTo(0, 12.4, 5.0);   // v104: primero cruza el hueco de la puerta (si no, patinaba contra la pared)
          else sh.goTo(n.g.position.x, n.g.position.z, 5.0);
        }, 120);
      }, t);
    }
    // ---------- v54 · linternas ----------
    const TORCH_BEAM = (() => { const g = new THREE.ConeGeometry(0.9, 3.4, 14, 1, true); g.translate(0, -1.7, 0); return g; })();
    function giveTorch(n) {                       // linterna en la mano derecha, apuntando al frente, con su haz de luz
      if (!n || !n.g.parent || n._torch) return;
      const t = new THREE.Group();
      const body = Toon.make(new THREE.CylinderGeometry(0.024, 0.021, 0.17, 12), 0x2a2d33, 0.006); body.position.set(0, -0.66, 0);   // v158: cilindro con cabezal que se ensancha y lente (antes dos cajas)
      const head = Toon.make(new THREE.CylinderGeometry(0.026, 0.04, 0.05, 12), 0xf2c230, 0.006); head.position.set(0, -0.76, 0);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.033, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false })); lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.787, 0); t.add(lens);
      const beam = new THREE.Mesh(TORCH_BEAM, new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
      beam.position.set(0, -0.79, 0);
      t.add(body, head, beam); n.arms[1].add(t); n._torch = t; n.armPose = -1.15;
    }
    function setFlash(v) {                        // linterna de Fede (círculo de luz + cartelito)
      window.__FLASHLIGHT = !!v; if (v) window.__TORCH_OWNED = true;
      let el = document.getElementById('flashBadge');
      if (v && !el) { el = document.createElement('div'); el.id = 'flashBadge'; el.textContent = '🔦 LINTERNA';
        el.style.cssText = 'position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:50;background:rgba(0,0,0,.65);color:#ffe9a0;font:700 13px Arial,sans-serif;letter-spacing:2px;padding:6px 14px;border-radius:14px;border:1px solid #ffe9a066;pointer-events:none';
        document.body.appendChild(el); }
      if (!v && el) el.remove();
    }
    // ---------- v65 · EFECTO DE LINTERNA: foco real + haz volumétrico + brillo cálido + parpadeo leve ----------
    const TORCH_FX = (() => {
      let spot = null, tgt = null, beam = null, glow = null, veil = null, k = 0;
      const v = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      function init() {
        const Gm = window.GAME; if (!Gm || !Gm.scene || !Gm.camera) return false;
        spot = new THREE.SpotLight(0xfff0c8, 0, 20, 0.46, 0.6, 1.6); tgt = new THREE.Object3D(); spot.target = tgt; Gm.scene.add(spot, tgt);   // creado en reposo para que no haya tirón al encenderla
        const geo = new THREE.ConeGeometry(2.7, 10, 24, 1, true); geo.translate(0, -5, 0); geo.rotateX(Math.PI / 2);   // vértice en la mano, se abre hacia -z
        const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uI: { value: 0 } },
          vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = uv.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'uniform float uI; varying vec3 vN; varying vec3 vV; varying float vT; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = pow(vT, 1.5) * f * 0.12 * uI; gl_FragColor = vec4(1.0, 0.94, 0.72, a); }' });
        beam = new THREE.Mesh(geo, mat); beam.frustumCulled = false; beam.renderOrder = 5; beam.visible = false; Gm.scene.add(beam);
        glow = document.createElement('div'); glow.id = 'flashGlow'; document.body.appendChild(glow); veil = document.getElementById('darkVeil');
        return true;
      }
      function frame() {
        requestAnimationFrame(frame);
        if (!spot && !init()) return;
        k += ((window.__FLASHLIGHT ? 1 : 0) - k) * 0.2;
        if (k < 0.01) { spot.intensity = 0; beam.visible = false; glow.style.opacity = 0; return; }
        const cam = window.GAME.camera; cam.getWorldPosition(v); cam.getWorldDirection(d); r.crossVectors(d, up).normalize();
        const fl = 1 + Math.sin(performance.now() * 0.037) * 0.015 - (Math.random() < 0.008 ? 0.18 : 0);   // parpadeo apenas perceptible
        spot.position.copy(v).addScaledVector(r, 0.24).addScaledVector(up, -0.24).addScaledVector(d, 0.5);   // v158: sale de la lente de la linterna de la mano nueva
        tgt.position.copy(v).addScaledVector(d, 12); tgt.updateMatrixWorld();
        spot.intensity = 1.7 * k * fl;   // v90: antes 2.8 con casi sin caída: los NPC en el haz se «quemaban» a blanco y sin cara
        beam.position.copy(spot.position); w.copy(spot.position).multiplyScalar(2).sub(tgt.position); beam.lookAt(w);
        beam.visible = true; beam.material.uniforms.uI.value = k * fl;
        glow.style.opacity = (k * Math.min(1, (parseFloat(veil.style.opacity) || 0) * 1.1)).toFixed(2);   // el brillo solo se nota donde está oscuro
      }
      frame();
      return { frame };
    })();
    window.addEventListener('keydown', (e) => {   // L = encender / apagar la linterna (una vez que la tienes)
      if (e.code === 'KeyL' && !e.repeat && !window.INPUT.uiKey(e) && window.__TORCH_OWNED && !window.__CUTSCENE) { if (window.INV) window.INV.torchKey(); else setFlash(!window.__FLASHLIGHT); tone(1500, .04, .05, 'square'); }   // v118: pasa por el inventario
    });
    async function takeFlashlights(w = delay) {   // v156: w = espera saltable (CS.wait) cuando viene de la cinemática
      say('DON BETO', 'Hay linternas en el armario de emergencia. Que cada uno agarre una.', 3200, '#ffd6a5');
      await w(600);   // v155: antes 1500
      const who = ['Don Beto', 'Doña Rosa', 'Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez'].map(npcByName).filter(n => n && n.g.parent);
      for (const n of who) { giveTorch(n); tone(1250, .04, .04, 'square'); await w(260); }
      setFlash(true); tone(1500, .06, .05, 'square');
      notify('🔦 Tomaste una linterna.', 3400);
      await w(1300);
    }
    function setBars(on) {                        // barras de cine
      document.body.classList.toggle('cine', !!on);   // v76: los subtítulos se colocan sobre la franja (css/refugio-ui.css)
      ['cutBarT', 'cutBarB'].forEach((id, i) => {
        let b = document.getElementById(id);
        if (on && !b) { b = document.createElement('div'); b.id = id;
          b.style.cssText = 'position:fixed;left:0;right:0;' + (i ? 'bottom' : 'top') + ':0;height:0;background:#000;z-index:9990;pointer-events:none;transition:height .6s'; document.body.appendChild(b); }
        if (b) { requestAnimationFrame(() => { b.style.height = on ? '9vh' : '0'; }); if (!on) setTimeout(() => { if (!document.body.classList.contains('cine')) b.remove(); }, 700); }   // v78: no borrar la franja si se volvió a encender
      });
    }
    // Cámara de la escena (primera persona de Fede corriendo y agachándose para esconderse)
    const RC = { on: false, p: new THREE.Vector3(), look: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), way: [], onArrive: null, spd: 3.6, y: 1.65, yT: 1.65, bob: 0, t: 0 };
    const UPV = new THREE.Vector3(0, 1, 0);
    // v85 · ningún personaje tapa la lente en una cinemática: los que quedan a <1 m de la cámara se ocultan mientras estén ahí
    const CAMHID = new Set();
    function camClearNpcs(x, z, r) {
      for (const n of (world.npcs || [])) {
        if (!n || !n.g || !n.g.parent) continue;
        const near = Math.hypot(n.g.position.x - x, n.g.position.z - z) < r;
        if (near && n.g.visible && !CAMHID.has(n)) { CAMHID.add(n); n.g.visible = false; }
        else if (!near && CAMHID.has(n)) { CAMHID.delete(n); n.g.visible = !n.culled; }
      }
    }
    function camRestoreNpcs() { CAMHID.forEach((n) => { if (n.g) n.g.visible = !n.culled; }); CAMHID.clear(); }
    function raidCam(dt, cam) {
      if (!RC.on) { if (CAMHID.size) camRestoreNpcs(); return false; }
      RC.t += dt; let moving = false;
      if (RC.way.length) {
        const w = RC.way[0], dx = w[0] - RC.p.x, dz = w[1] - RC.p.z, d = Math.hypot(dx, dz), st = RC.spd * dt;
        if (d <= st) { RC.p.x = w[0]; RC.p.z = w[1]; RC.way.shift(); if (!RC.way.length && RC.onArrive) { const f = RC.onArrive; RC.onArrive = null; f(); } }
        else { RC.p.x += dx / d * st; RC.p.z += dz / d * st; moving = true; RC.look.set(RC.p.x + dx / d * 4, 1.2, RC.p.z + dz / d * 4); }
        RC.bob += dt * 11;
      }
      RC.y += (RC.yT - RC.y) * Math.min(1, dt * 3.2);
      cam.position.set(RC.p.x, RC.y + (moving ? Math.sin(RC.bob) * 0.04 : Math.sin(RC.t * 1.7) * 0.006), RC.p.z);
      camClearNpcs(RC.p.x, RC.p.z, 1.0);
      RC.m.lookAt(cam.position, RC.look, UPV); RC.q.setFromRotationMatrix(RC.m);
      cam.quaternion.slerp(RC.q, Math.min(1, dt * 5));
      return true;
    }
    function makeHeldPistol() {                   // v55: la pistola nueva en la mano; el caño apunta por el eje −y del brazo
      const p = Pistol.build({ scale: 1.55 }), w = new THREE.Group();
      w.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 1).normalize(), Math.PI);   // pistola (−Z adelante, +Y arriba) → brazo (−Y adelante, +Z arriba)
      w.add(p); w.position.set(0, -0.8, 0.0);
      w.userData.muzzle = p.userData.flash; w.userData.tip = p.userData.muzzle;
      return w;
    }
    // v55 · efectos de disparo: trazadora, chispas + humo de impacto, casquillo. Un solo bucle que se apaga solo cuando no queda nada.
    const fxList = []; let fxRun = false, fxLast = 0;
    const fxMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false });
    const fxBoxG = new THREE.BoxGeometry(1, 1, 1), fxSphG = new THREE.SphereGeometry(1, 6, 5);
    function fxAdd(m, life, vel, grav, grow) {
      m.userData.fx = { t: 0, life, vel, grav: grav || 0, grow: grow || 0, o0: m.material.opacity };
      G.scene.add(m); fxList.push(m);
      if (!fxRun) { fxRun = true; fxLast = performance.now(); requestAnimationFrame(fxTick); }
    }
    function fxTick(now) {
      const dt = Math.min(0.05, (now - fxLast) / 1000); fxLast = now;
      for (let i = fxList.length - 1; i >= 0; i--) {
        const m = fxList[i], f = m.userData.fx; f.t += dt;
        if (f.t >= f.life) { G.scene.remove(m); m.material.dispose(); fxList.splice(i, 1); continue; }
        if (f.vel) { f.vel.y -= f.grav * dt; m.position.addScaledVector(f.vel, dt); if (f.grav && m.position.y < 0.02) { m.position.y = 0.02; f.vel.set(0, 0, 0); } }
        if (f.grow) m.scale.multiplyScalar(1 + f.grow * dt);
        m.material.opacity = f.o0 * Math.min(1, 2 * (1 - f.t / f.life));
      }
      if (fxList.length) requestAnimationFrame(fxTick); else fxRun = false;
    }
    function fxTracer(a, b) {                     // línea amarilla del disparo, de la boca del arma al blanco
      const m = new THREE.Mesh(fxBoxG, fxMat(0xfff1a8, 1)), len = a.distanceTo(b);
      m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.scale.set(0.035, 0.035, len); fxAdd(m, 0.13);
    }
    function fxImpact(p) {                        // destello + chispas + humo donde pega la bala
      const fl = new THREE.Mesh(fxSphG, fxMat(0xfff4c8, 1)); fl.position.copy(p); fl.scale.setScalar(0.22); fxAdd(fl, 0.09, null, 0, 1.5);
      for (let k = 0; k < 7; k++) {
        const sp = new THREE.Mesh(fxBoxG, fxMat(k % 2 ? 0xffd36b : 0xffffff, 1)); sp.position.copy(p); sp.scale.set(0.035, 0.035, 0.07);
        sp.rotation.set(Math.random() * 6, Math.random() * 6, 0);
        fxAdd(sp, 0.35 + Math.random() * 0.2, new THREE.Vector3((Math.random() - 0.5) * 3, 0.8 + Math.random() * 2.2, (Math.random() - 0.5) * 3), 8);
      }
      for (let k = 0; k < 2; k++) { const sm = new THREE.Mesh(fxSphG, fxMat(0x8a8a92, 0.55)); sm.position.copy(p); sm.scale.setScalar(0.12); fxAdd(sm, 0.55, new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6), 0, 1.6); }
    }
    function fxCasing(a, yaw) {                   // casquillo dorado que sale volando de la pistola
      const c = new THREE.Mesh(fxBoxG, fxMat(0xe0b84a, 1)); c.position.copy(a); c.scale.set(0.014, 0.014, 0.034);
      const side = yaw + Math.PI / 2; fxAdd(c, 1.4, new THREE.Vector3(Math.sin(side) * (1.2 + Math.random()), 1.6 + Math.random(), Math.cos(side) * (1.2 + Math.random())), 9);
    }
    async function guardFight(g) {
      if (!g || !g.g.parent) return;
      g.script = null; g.path = null; g.turn = false; g.frozen = false; g.setExpression('angry');
      if (g._torch) g._torch.visible = false;
      const gun = makeHeldPistol(); g.arms[1].add(gun); g.armPose = -1.45; NIGHT.fightOn = true;   // saca la pistola y apunta
      const sh = Characters.makeShadow(G.scene, npcs, 0, 10.3); sh.scripted = true; sh.solidWalk = true; NPC.colliders = world.colliders;   // v104: entra por la puerta (antes nacía pegada a la pared del frente)
      g.g.rotation.y = Math.atan2(sh.g.position.x - g.g.position.x, sh.g.position.z - g.g.position.z);
      say('GUARDIA PÉREZ', '¡Atrás! ¡Alto o disparo!', 1800, '#c9f7d6'); await delay(1500);
      sh.goTo(0, 12.4, 3.4, () => sh.goTo(g.g.position.x, g.g.position.z - 1.3, 2.6));   // v104: entra por la puerta y recién ahí va hacia el guardia
      const mp = new THREE.Vector3(), tp = new THREE.Vector3();
      for (let k = 0; k < 6; k++) {                // v55 · 6 disparos DE VERDAD: fogonazo, trazadora, casquillo, impacto en el pecho de la sombra y la sombra se sacude
        g.g.rotation.y = Math.atan2(sh.g.position.x - g.g.position.x, sh.g.position.z - g.g.position.z);   // sigue apuntándole
        g.g.updateMatrixWorld(true);
        tone(520 - k * 25, .07, .2, 'square'); tone(110, .1, .24, 'sawtooth');
        g.armPose = -1.78; gun.userData.muzzle.visible = true; flashEl.style.opacity = .45;
        gun.userData.tip.getWorldPosition(mp);
        tp.set(sh.g.position.x + (Math.random() - 0.5) * 0.25, 1.15 + Math.random() * 0.7, sh.g.position.z + (Math.random() - 0.5) * 0.15);
        fxTracer(mp, tp); fxImpact(tp); fxCasing(mp.clone().setY(mp.y - 0.02), g.g.rotation.y);
        if (sh.hit) sh.hit();
        sh.speed = 1.2; setTimeout(() => { if (sh.g.parent && !sh.carry) sh.speed = 2.4; }, 220);   // cada bala la frena un instante
        setTimeout(() => { g.armPose = -1.45; gun.userData.muzzle.visible = false; flashEl.style.opacity = 0; }, 80);
        await delay(380);
      }
      say('GUARDIA PÉREZ', '¡Le pegué! ¡Le pegué y no se cae!', 2600, '#ffb4a8'); await delay(1500);
      g.setExpression('scared'); g.armPose = null; g.arms[1].remove(gun); g.frozen = true; scream();
      NIGHT.gun = makePistol(g.g.position.x + 0.55, g.g.position.z + 0.25);                 // suelta el arma: cae al piso
      { const gy0 = 1.0, y1 = NIGHT.gun.position.y, t0 = performance.now(), gn = NIGHT.gun; gn.position.y = gy0;
        const fall = () => { const u = Math.min(1, (performance.now() - t0) / 450); gn.position.y = y1 + (gy0 - y1) * (1 - u * u); if (u < 1) requestAnimationFrame(fall); else tone(260, .06, .1, 'square'); };
        requestAnimationFrame(fall); }
      say('GUARDIA PÉREZ', '¡AAAH! ¡Corran… corran!', 2200, '#ffb4a8');
      notify('Guardia Pérez soltó su pistola.', 3200); objectiveSet('Tomá la pistola del guardia ({interact}) y salí por la puerta del callejón.');
      // v115 · al guardia NO se lo llevan: la sombra lo hiere de un zarpazo, él queda tendido en el piso, avisa de la pistola y muere
      sh.script = null; sh.speed = 0; sh.attacking = true;
      await delay(700);
      sh.attacking = false; tone(70, .6, .12, 'sawtooth');
      g.frozen = true; poseWrap(g); g._pose = 'fall'; g.setExpression('scared');          // cae herido
      sh.goTo(0, 12.4, 3.4, () => sh.goTo(0, 6, 3.4, () => vanish(sh)));                  // la sombra lo deja y se va a buscar a otros
      setTimeout(() => { if (sh.g.parent) vanish(sh); }, 4500);
      await delay(900);
      say('GUARDIA PÉREZ', '…cof… La pistola… tomen mi pistola… y salgan…', 3200, '#ffb4a8'); await delay(3600);
      say('GUARDIA PÉREZ', '…díganle a mi familia…', 2200, '#ffb4a8'); await delay(2400);
      g._pose = 'dead'; tone(110, .9, .08, 'sine');                                       // deja de moverse: muerto
      NIGHT.fightOn = false; NIGHT.guardDone = true;
    }
    function revealExit() {
      if (NIGHT.pileReady) return; NIGHT.pileReady = true; window.STORY_PROMPT = '';
      window.BODEGA_FX.reveal(); creak(); tone(120, .4, .1, 'square');
      say('FEDE', '¡Cedieron las cajas! ¡La puerta del callejón está libre!', 2600, '#e6d3ff');
      world.lockBackDoor(false); const hd = (world.doors || []).find(d => d.name === 'la puerta del callejón'); if (hd && !hd.open) world.toggleDoor(hd);
      spawnStreetPeople(); setTimeout(() => alleyPanic(1), 900);   // v157: la calle de afuera existe desde que se abre la puerta (antes aparecía recién al salir) y los del callejón ven lo que hay adentro y huyen
      objectiveSet('¡CORRÉ! Salí por la puerta del callejón con Don Beto.');
      setTimeout(shadowsBurst, 2600);
    }
    // v54 · ESCENA: las sombras entran a la bodega; Fede, Beto y Rosa se esconden detrás de los pallets del fondo
    //        y miran cómo se llevan a los demás y cómo el guardia dispara y suelta el arma.
    const HIDE = { x: 1.0, z: 20.35 };
    async function shadowsBurst() {
      if (phase === 'hideCut' || phase === 'shadowsIn') return;
      phase = 'hideCut'; NIGHT.t0 = performance.now(); clearInterval(NIGHT.pound); setTimeout(() => alleyPanic(2), 700);   // v157: segunda ola de vecinos que huyen del callejón
      window.__CUTSCENE = true; window.STORY_PROMPT = ''; window.__VEIL_MUL = 0.55;
      const door = (world.doors || []).find(d => d.name === 'la bodega');
      const smashed = !!(window.BODEGA_FX && window.BODEGA_FX.smashSuper && window.BODEGA_FX.smashSuper());   // v104: las sombras revientan la barricada de cajas del súper ANTES de que se abra la puerta
      if (smashed) { tone(80, .5, .22, 'sawtooth'); setTimeout(() => tone(55, .45, .2, 'square'), 140); }
      setTimeout(() => { if (door && !door.open) world.toggleDoor(door); }, smashed ? 180 : 0);
      slam(); scream(); $('fearVignette').style.opacity = '1';
      setBars(true); setFlash(false);              // Fede apaga su linterna
      const beto = npcByName('Don Beto'), rosa = npcByName('Doña Rosa');
      say('DON BETO', '¡Se abrió la puerta! ¡Apaguen las linternas y escóndanse!', 2800, '#ffb4a8');
      RC.on = true; RC.p.set(player.pos.x, 1.65, player.pos.z); RC.y = RC.yT = 1.65; RC.way = []; RC.t = 0; RC.look.set(player.pos.x - 3, 1.2, player.pos.z);
      if (!(player.pos.z > 19.9 && player.pos.x > 1.5)) {   // lejos del fondo: corte rápido a la salida del callejón y desde ahí corre
        fadeEl.style.transition = 'opacity .45s'; fadeEl.style.opacity = 1; await delay(520);
        RC.p.set(4.6, 1.65, 20.4); RC.look.set(1, 1.2, 20.4); fadeEl.style.opacity = 0;
      }
      const crouch = (n, x, z) => {                // Beto y Rosa: sin linterna, agachados detrás de los pallets
        if (!n || !n.g.parent) return;
        n.script = null; n.path = null; n.turn = false; n.frozen = false; n.panic = false; n.armPose = null;
        if (n._torch) n._torch.visible = false;
        n.g.position.set(x, 0, z); n.g.rotation.y = Math.PI;
        poseWrap(n); n._pose = 'duck'; n.setExpression('scared');
      };
      crouch(beto, -0.4, 20.4); crouch(rosa, 2.4, 20.4);
      // v78: la cámara rodea los pallets/muebles (antes iba en línea recta y los atravesaba)
      await new Promise((res) => { RC.way = findPath(RC.p.x, RC.p.z, HIDE.x, HIDE.z); RC.onArrive = res; setTimeout(res, 7000); });
      RC.yT = 1.3; RC.look.set(HIDE.x, 1.25, 13); tone(70, .5, .08, 'sine');   // se agacha y se asoma por encima de los pallets
      say('FEDE', '…no respires. No te muevas.', 2400, '#e6d3ff');
      const guard = npcByName('Guardia Pérez');
      const tgt = new THREE.Vector3();
      const focus = setInterval(() => {            // la cámara sigue la acción
        if (NIGHT.fightOn && guard && guard.g.parent) tgt.set(guard.g.position.x, 1.4, guard.g.position.z);
        else if (dragList.length && dragList[0].sh.g.parent) tgt.set(dragList[0].sh.g.position.x, 1.5, dragList[0].sh.g.position.z);
        else tgt.set(0, 1.4, 14.5);
        RC.look.lerp(tgt, 0.16); RC.look.x += (Math.random() - 0.5) * 0.03; RC.look.y += (Math.random() - 0.5) * 0.02;   // temblor
      }, 100);
      await delay(1600);
      say('DON BETO', 'Dios mío…', 1800, '#ffd6a5');
      const crew = ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor'].map(npcByName).filter(n => n && n.g.parent);
      crew.forEach((n, i) => takeVictim(n, 400 + i * 1500));
      NIGHT.guardDone = false; setTimeout(() => guardFight(guard), 2600);
      const all = crew;   // v115: el guardia no se lo llevan; queda herido y muere en el piso
      const t0 = performance.now();
      while (performance.now() - t0 < 32000 && (all.some(n => n.g.parent) || (guard && guard.g.parent && !NIGHT.guardDone))) await delay(300);
      clearInterval(focus);
      // v85 · si algún cautivo/guardia/sombra quedó trabado, se retira para que la escena avance
      dragList.slice().forEach((d) => { vanish(d.sh); vanish(d.v); }); dragList.length = 0;
      all.forEach((n) => { if (n && n.g.parent) vanish(n); });
      await delay(1200);
      say('FEDE', 'Se los llevaron… y a Pérez… no pudo contra eso.', 2800, '#e6d3ff'); await delay(2600);
      say('DON BETO', '¡Ahora! ¡La pistola y la puerta del callejón! ¡Corran!', 2800, '#ffb4a8');
      RC.yT = 1.65; if (NIGHT.gun) RC.look.set(NIGHT.gun.position.x, 0.4, NIGHT.gun.position.z); await delay(1500);
      // fin de la escena: Fede se levanta y vuelve el control
      player.pos.x = RC.p.x; player.pos.z = RC.p.z; player.yaw = 0; player.pitch = -0.1; if (player.vel) player.vel.set(0, 0, 0);
      [beto, rosa].forEach((n) => { if (n && n.g.parent) { n.nonBlocking = true; n.frozen = false; } });   // v85: Beto y Rosa no encierran a Fede en el rincón de los pallets
      RC.on = false; camRestoreNpcs(); try { player.collide && player.collide(); } catch (e) {} setBars(false); window.__CUTSCENE = false; window.__VEIL_MUL = undefined; setFlash(true);
      phase = 'shadowsIn'; NIGHT.t0 = performance.now();
      objectiveSet(NIGHT.gun && !NIGHT.gunTaken ? 'Tomá la pistola del guardia ({interact}) y salí por la puerta del callejón.' : '¡Salí por la puerta del callejón!');
      if (NIGHT.gun && !NIGHT.gunTaken) notify('🔫 Tomá la pistola de Guardia Pérez ({interact})', 5200);   // v115: aviso en pantalla
      [beto, rosa].forEach((n, j) => {
        if (!n || !n.g.parent) return;
        n._pose = null;   // se levantan con transición
        n.setExpression('scared');
        setTimeout(() => startFollow(n, j ? 0.9 : 0), 700 + j * 400);   // v67: salen pegados a Fede (antes corrían solos y Doña se iba sola)
      });
    }
    async function finishEscape() {
      if (phase !== 'shadowsIn') return; phase = 'exitAlley';
      try { spawnStreetPeople(); } catch (e) { console.error('Calle de afuera:', e); }   // v107: el callejón y la avenida ya están llenos de gente corriendo, heridos y muertos cuando Fede sale
      if (NIGHT.gun && !NIGHT.gunTaken) { NIGHT.gunTaken = true; G.scene.remove(NIGHT.gun); window.__HAS_PISTOL = true; window.GAME.hasPistol = true; showGunHUD(); notify('Tomaste la pistola de Guardia Pérez.', 3200); }
      fadeEl.style.opacity = 0; window.STORY_PROMPT = ''; if (NIGHT.hunter) { vanish(NIGHT.hunter); NIGHT.hunter = null; }
      const hd = (world.doors || []).find(d => d.name === 'la puerta del callejón'); if (hd && hd.open) { world.toggleDoor(hd); slam(); }
      setNoSignal(false); setFlash(false); streetFireAtmosphere();
      ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez'].map(npcByName).forEach(n => { if (n && n.g.parent) vanish(n); });
      const beto = npcByName('Don Beto');
      startFollow(beto, 0);   // v114: se escapan solo Fede y Don Beto (Doña Rosa quedó afuera, en el súper)
      notify('SOLO ESCAPARON FEDE Y DON BETO', 4200);
      objectiveSet('Cruzá el callejón con Don Beto. Benja necesita medicamentos.');
      await dialogue([
        ['FEDE', 'Los dejamos… a todos adentro. Y a Rosa afuera…', 3200, '#e6d3ff'],
        ['DON BETO', 'No había forma, Fede. Seguí. Por el callejón, sin separarte.', 3200, '#ffd6a5'],
        ['FEDE', 'Tenemos que salir. Mi esposa escribió… Benja está enfermo.', 3000, '#e6d3ff']
      ]);
      window.__STORY_MED_MESSAGE = 'Benja está peor y tiene fiebre. ¿Podés conseguir medicamentos? No encuentro los que tenemos. ❤️';
      window.PHONE_CHAT_RECEIVE && window.PHONE_CHAT_RECEIVE(window.__STORY_MED_MESSAGE, { reply: 'Tranquila, ya voy a conseguir los medicamentos. Aguantá un poco.', answer: 'Por favor apurate… Benja tiene mucha fiebre. Te quiero ❤️', t: '09:04', tAns: '09:05' }, '09:03');
      phoneAlert(); phoneNotification('Amor', 'Benja está enfermo, tiene fiebre. Necesita medicamentos. Por favor…');
      objectiveSet('Benja está enfermo: cruzá el callejón, salí a la calle y conseguí medicamentos para él.');
    }
    // v156 · SALTAR LA CINEMÁTICA: durante «cajas contra la puerta → varias horas después → se cortó la luz → linternas» cualquier tecla, clic, toque
    //        o botón del mando salta lo que falta de las esperas y los diálogos (los efectos —luz apagada, sin señal, linternas— sí se hacen).
    //        Escape no salta (abre la pausa) y las teclas que ya estaban apretadas al empezar tampoco (solo cuenta una pulsación nueva).
    function cineSkip() {
      const S = { skipped: false, _res: [], _off: [] };
      const fire = () => { if (S.skipped) return; S.skipped = true; S._res.splice(0).forEach((r) => r()); if (S.hint) S.hint.style.opacity = 0; };
      const onKey = (e) => { if (e.repeat || e.code === 'Escape' || /^(Shift|Control|Alt|Meta|F\d+)/.test(e.code) || e.code === 'Tab') return; fire(); };
      const onPtr = () => fire();
      window.addEventListener('keydown', onKey, true); window.addEventListener('mousedown', onPtr, true); window.addEventListener('touchstart', onPtr, true);
      S._off.push(() => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('mousedown', onPtr, true); window.removeEventListener('touchstart', onPtr, true); });
      const padNow = () => { const o = []; try { (navigator.getGamepads ? navigator.getGamepads() : []).forEach((p, i) => { if (p) o[i] = p.buttons.map((b) => b.pressed); }); } catch (e) {} return o; };
      let prev = padNow();
      const iv = setInterval(() => { const now = padNow(); now.forEach((b, i) => { if (b && b.some((v, k) => v && !(prev[i] && prev[i][k]))) fire(); }); prev = now; }, 80);
      S._off.push(() => clearInterval(iv));
      const h = document.createElement('div');
      h.textContent = 'Tecla, clic o botón: saltar  ›';
      h.style.cssText = 'position:fixed;right:18px;bottom:16px;z-index:10000;color:#fff;font:600 13px Arial,sans-serif;letter-spacing:1px;background:rgba(0,0,0,.45);padding:6px 12px;border-radius:14px;pointer-events:none;transition:opacity .4s;opacity:.85';
      document.body.appendChild(h); S.hint = h;
      S.wait = (ms) => S.skipped ? Promise.resolve() : Promise.race([delay(ms), new Promise((r) => S._res.push(r))]);
      S.say = async (items) => { for (const it of items) { if (S.skipped) break; const dms = vozMs(it[0], it[1], it[2] || 3000); say(it[0], it[1], dms, it[3]); await S.wait(dms); } };
      S.end = () => { S._off.splice(0).forEach((f) => f()); if (S.hint) { S.hint.remove(); S.hint = null; } };
      setTimeout(S.end, 90000);   // red de seguridad
      return S;
    }
    async function startStreetContinuation() {
      if (streetContinuationStarted) return; streetContinuationStarted = true;
      const CS = cineSkip();
      phase = 'bodegaBlocked'; window.STORY_PROMPT = '';
      const guardia = npcByName('Guardia Pérez');
      // 1) la salida principal (callejón) queda tapada por cajas
      world.lockBackDoor(false);
      const bd0 = (world.doors || []).find(d => d.name === 'la puerta del callejón'); if (bd0 && bd0.open) world.toggleDoor(bd0);
      window.BODEGA_FX.blockMain(true); slam();
      await CS.say([
        ['DON BETO', 'Apilamos cajas contra la puerta del callejón. Por ahí no entra nada.', 2800, '#ffd6a5'],
        ['GUARDIA PÉREZ', 'La salida principal quedó tapada. Esperemos acá hasta que pase.', 2600, '#c9f7d6']
      ]);
      objectiveSet('Esperá en la bodega con los demás. Por ahora no se puede salir.');
      await CS.wait(1200);   // v155: antes 4500 (la espera entre el diálogo y «varias horas después» se hacía eterna)
      // 2) pasan varias horas: se apagan las luces y los celulares pierden la señal
      fadeEl.style.transition = 'opacity 1.4s'; fadeEl.innerHTML = '<div style="font-size:26px;letter-spacing:3px;font-weight:700">VARIAS HORAS DESPUÉS…</div>'; fadeEl.style.opacity = 1;
      await CS.wait(1300);   // v155: antes 2000
      const sw = window.WAREHOUSE_SWITCH; if (sw && sw.on) sw.toggle();
      setNoSignal(true); tone(90, 1.2, .08, 'sawtooth');
      if (guardia && guardia.g.parent) { guardia.script = null; guardia.path = null; guardia.g.position.set(4.6, 0, 18.0); guardia.g.rotation.y = Math.PI; }
      await CS.wait(1300);   // v155: antes 2800
      fadeEl.style.opacity = 0; await CS.wait(900); fadeEl.innerHTML = '';   // v155: antes 1500
      notify('Se cortó la luz.', 2600);
      await CS.say([
        ['NICO', 'Se fue la luz… y el celular no agarra nada.', 2400, '#c9f7d6'],
        ['DOÑA CARMEN', 'Hace horas que no se oye nada afuera…', 2400, '#ffb4a8']
      ]);
      await CS.wait(700);   // v155: antes 2500
      await takeFlashlights(CS.wait); CS.end();        // v54: antes de lo que viene, todos toman una linterna
      // 3) golpes en la puerta que da al súper (no la del callejón)
      phase = 'searchExit';
      NIGHT.pound = setInterval(() => { if (!window.__PAUSED) knock(); }, 520);   // v78: en pausa no suena $('fearVignette').style.opacity = '0.75';
      say('DON BETO', '¡Esos golpes vienen de la puerta del súper, no del callejón!', 3200, '#ffd6a5');
      objectiveSet('¡Buscá otra salida! Mové las cajas que tapan la puerta del callejón ({interact}).');
      notify('GOLPES EN LA PUERTA DEL SÚPER', 3200);
      setTimeout(() => { if (phase === 'searchExit' && !NIGHT.pileReady) revealExit(); }, 42000);
    }
    function nearBrokenCar(p) { return Math.hypot(p.x+7.7,p.z-49.2)<3.6 || Math.hypot(p.x-7.7,p.z-58.2)<3.6; }   // posiciones reales de los carros de la calle
    function checkStreetProgress(p) {
      if(phase==='exitAlley' && p.z>41){ phase='street'; setTimeout(betoJoinsStreet,2500); objectiveSet('Andá a la FARMACIA (cartel verde) con Don Beto. Necesitamos medicamentos para Benja.'); notify('LA CALLE · Fuego, gritos y personas heridas.',4200); say('FEDE','¡¿Qué pasó acá?! ¡¿Alguien sabe qué está pasando?!',3500,'#e6d3ff'); window.__STRANGER_BUSY=true; setTimeout(strangerWarns,3600); }   // v116: un desconocido los agarra y avisa «han llegado» (09/05)
      if(phase==='street' && p.z>52 && !window.__STRANGER_BUSY) startToPharmacy();
      if(phase==='street'){ window.STORY_PROMPT = nearBrokenCar(p) ? '[E] Intentar encender el carro' : (() => { const q = nearStreetNpc(p); return q ? (q.dead ? '[E] Mirar' : (q.name === 'Herido' ? '[E] Ayudar / hablar' : '[E] Preguntar qué pasa')) : ''; })(); }
    }
    function attemptCar() {
      if(phase!=='street' || !nearBrokenCar(player.pos)) return false;
      window.STORY_PROMPT=''; carWarningShown=false;
      tone(170,.25,.08,'square'); setTimeout(()=>tone(95,.35,.07,'square'),240); setTimeout(()=>tone(65,.5,.06,'square'),520);
      say('FEDE','No… no arranca. ¡Está muerto!',2600,'#e6d3ff');
      setTimeout(()=>say('DON BETO','Probá el otro. ¡Rápido!',2600,'#ffd6a5'),2800);
      setTimeout(()=>notify('LOS VEHÍCULOS NO ARRANCAN · Encontrá medicamentos a pie.',5000),5200);
      return true;
    }

    async function startLucho() {
      if (phase !== 'greet') return; phase = 'luchoTalk'; tick('lucho');
      await dialogue([
        ['LUCHO', '¡Eh, Fede! ¿Todo bien? Pensé que hoy no venías.', 3000, '#c9f7d6'],
        ['FEDE', 'Sí, todo bien. Había bastante tráfico.', 2600, '#e6d3ff'],
        ['LUCHO', 'Bueno, dejá tus cosas y andá a la caja. Está entrando bastante gente.', 3300, '#c9f7d6'],
        ['FEDE', 'Dale. Antes aviso en casa que ya llegué.', 2700, '#e6d3ff']
      ]);
      phase = 'phone';
      luchoBackToWork();
      objectiveSet('Sacá el teléfono con {phone} → Mensajes → ENVIAR MENSAJE. Después guardalo.');
      notify('TUTORIAL · Pulsa {phone} para abrir el teléfono', 5000);
    }

    // ============================================================
    //  Tutorial: tildes, flecha, flecha guía sobre el objetivo
    // ============================================================
    const TCH = !!(window.TOUCH && window.TOUCH.enabled);
    // Controles explicados a medida que avanza el juego: una sola pista a la vez, debajo del OBJETIVO.
    const PADMODE = () => !!player.usingPad && !TCH;
    const kc = (act) => { const I = window.INPUT; return I && I.keyHtml ? I.keyHtml(act, PADMODE(), false) : ''; };
    const stick = (side) => window.INPUT && window.INPUT.stickGlyph ? window.INPUT.stickGlyph(side) : side;
    const hintFor = {
      look: () => TCH ? 'Arrastrá el dedo por la pantalla para <b>mirar</b>' : PADMODE() ? stick('R') + ' stick derecho para <b>mirar</b> alrededor' : 'Mové el <b>ratón</b> para <b>mirar</b> alrededor',
      move: () => TCH ? 'Usá el joystick de la izquierda para <b>caminar</b>' : PADMODE() ? stick('L') + ' stick izquierdo para <b>caminar</b>' : kc('forward') + kc('left') + kc('back') + kc('right') + ' <b>caminar</b>',
      run: () => TCH ? 'Empujá el joystick al máximo para <b>correr</b>' : 'Mantené ' + kc('run') + ' para <b>correr</b> (gasta ENERGÍA)',
      enter: () => 'La puerta se abre sola: <b>entrá</b> al súper',
      lucho: () => 'Acercate a <b>Lucho</b> y escuchalo',
      phone: () => TCH ? 'Tocá el botón 📱 para <b>abrir el teléfono</b>' : kc('phone') + ' <b>abrir el teléfono</b> · ' + kc('cancel') + ' cerrarlo',
      rosa: () => 'En la <b>caja 3</b>: ' + (TCH ? '✋' : kc('interact')) + ' agarrá cada producto y pasalo por el <b>escáner</b>, después <b>cobrá</b>'
    };
    const steps = Object.keys(hintFor).map(id => ({ id, done: false }));
    const hintEl = $('objectiveHint');
    let lastPadMode = false;
    function renderList() {
      const cur = steps.find(t => !t.done);
      if (alarmStarted || !cur) { hintEl.style.display = 'none'; return; }
      hintEl.style.display = 'block';
      hintEl.innerHTML = '<i>CONTROLES</i> ' + hintFor[cur.id]();
    }
    function tick(id) {
      const t = steps.find(x => x.id === id);
      if (id === 'enter') { const r = steps.find(x => x.id === 'run'); if (r) r.done = true; }
      if (t && !t.done) { t.done = true; renderList(); tone(1000, .1, .06); setTimeout(() => tone(1400, .12, .05), 110); }
    }
    renderList();
        let lastYaw = player.yaw, yawSum = 0; const startPos = player.pos.clone();

    // Objetivo actual: { x, z, label, npc }
    function guideTarget() {
      const at = (nm, label) => { const n = npcByName(nm); return n ? { x: n.g.position.x, z: n.g.position.z, label, npc: true } : null; };
      if (phase === 'arrive') return { x: 0, z: -10, label: 'ENTRADA' };
      if (phase === 'greet') return at('Lucho', 'LUCHO');
      if (phase === 'register' || phase === 'pay') return { x: SPOT.x, z: SPOT.z, label: 'TU CAJA 3' };
      if (phase === 'serve') return { x: SPOT.x, z: SPOT.z, label: 'TU CAJA 3' };
      if (phase === 'toBodega') return { x: 0, z: 10.8, label: 'BODEGA' };
      if (phase === 'searchExit') return { x: 5.0, z: 19.5, label: 'CAJAS' };
      if (phase === 'shadowsIn') return (NIGHT.gun && !NIGHT.gunTaken) ? { x: NIGHT.gun.position.x, z: NIGHT.gun.position.z, label: 'PISTOLA' } : { x: 5.0, z: 22.5, label: 'PUERTA DEL CALLEJÓN' };
      if (phase === 'insideChaos') return at('Don Beto', 'DON BETO');
      if (phase === 'exitAlley') return { x: 5, z: 40.5, label: 'SALIDA DEL CALLEJÓN' };
      if (phase === 'street') return { x: PH_DOOR.x, z: PH_DOOR.z, label: 'FARMACIA' };
      if (phase === 'decide') return { x: 0, z: 11.2, label: 'LA PUERTA · ¿ES ELLA?' };   // v114: Rosa ya no está en la bodega
      if (phase === 'toPharmacy') return { x: PH_DOOR.x, z: PH_DOOR.z, label: 'FARMACIA' };
      if (phase === 'pharmacy') return { x: MED.x, z: MED.z, label: 'MEDICAMENTO' };
      if (phase === 'leavePharmacy') return { x: -9.5, z: PH_DOOR.z, label: 'SALIDA' };
      if (phase === 'runCar') return window.__CHASE_GUIDE || { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };   // v81: flecha por el recorrido
      return null;
    }
    const wm = $('worldMarker'), wmt = $('worldMarkerTxt'), ea = $('edgeArrow'), eaIcon = $('edgeArrowIcon'), eat = $('edgeArrowTxt'), v3 = new THREE.Vector3(), vc = new THREE.Vector3();
    function tutorialTick(p) {
      yawSum += Math.abs(player.yaw - lastYaw); lastYaw = player.yaw;
      if (yawSum > 1.2) tick('look');
      if (Math.hypot(p.x - startPos.x, p.z - startPos.z) > 2.5) tick('move');
      if (window.VITALS && window.VITALS.st < 88) tick('run');
      const t = guideTarget();
      if (!t || phoneOpen || modal) { wm.style.display = 'none'; ea.style.display = 'none'; return t; }
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), txt = t.label + ' · ' + Math.round(d) + ' m';
      if (d < (t.npc ? 2.3 : 1.2)) { wm.style.display = 'none'; ea.style.display = 'none'; return t; }
      const W = window.innerWidth, H = window.innerHeight;
      v3.set(t.x, t.npc ? 2.55 : 1.2, t.z).project(G.camera);
      if (v3.z < 1 && Math.abs(v3.x) < 1.0 && Math.abs(v3.y) < 1.0) {
        // objetivo a la vista: ▼ grande que rebota sobre él
        ea.style.display = 'none'; wm.style.display = 'flex';
        wm.style.left = ((v3.x * 0.5 + 0.5) * W) + 'px';
        wm.style.top = ((-v3.y * 0.5 + 0.5) * H) + 'px';
        wmt.textContent = txt;
      } else {
        // fuera de pantalla (o a la espalda): flecha pegada al borde que apunta hacia donde girar
        wm.style.display = 'none';
        vc.set(t.x, t.npc ? 1.6 : 1.0, t.z).applyMatrix4(G.camera.matrixWorldInverse);
        let cx = vc.x, cy = vc.y;
        if (Math.hypot(cx, cy) < 1e-4) { cx = 1; cy = 0; }
        const sx = cx, sy = -cy, mx = Math.min(110, W * 0.14), my = Math.min(140, H * 0.2);
        const k = Math.min((W / 2 - mx) / (Math.abs(sx) || 1e-6), (H / 2 - my) / (Math.abs(sy) || 1e-6));
        ea.style.display = 'flex';
        ea.style.left = (W / 2 + sx * k) + 'px'; ea.style.top = (H / 2 + sy * k) + 'px';
        eaIcon.style.transform = 'rotate(' + Math.atan2(sy, sx) + 'rad)';
        eat.textContent = txt;
      }
      return t;
    }

    // ---- etiquetas con nombre sobre las personas clave + haz de luz hacia el objetivo ----
    const TAGS = { 'Lucho': ['#43c779', 'LUCHO · compañero'], 'Marta': ['#43c779', 'MARTA · cajera'], 'Doña Rosa': ['#c69aff', 'DOÑA ROSA · clienta'], 'Don Beto': ['#f2c230', 'DON BETO · encargado'] };
    const tagEls = {};
    Object.keys(TAGS).forEach(nm => { const d = document.createElement('div'); d.className = 'npcTag'; d.innerHTML = '<i style="background:' + TAGS[nm][0] + '"></i>' + TAGS[nm][1]; document.body.appendChild(d); tagEls[nm] = d; });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.38, depthTest: false, side: THREE.DoubleSide }));
    beam.renderOrder = 999; beam.visible = false; G.scene.add(beam);
    function nameTags(target) {
      const hide = phoneOpen || modal;
      Object.keys(tagEls).forEach(nm => {
        const el = tagEls[nm], n = npcByName(nm);
        if (hide || !n || !n.g.parent || n.frozen) { el.style.display = 'none'; return; }
        const dx = n.g.position.x - player.pos.x, dz = n.g.position.z - player.pos.z, d = Math.hypot(dx, dz);
        v3.set(n.g.position.x, 2.45, n.g.position.z).project(G.camera);
        if (d > 22 || d < 1.5 || v3.z > 1 || Math.abs(v3.x) > 1.02 || Math.abs(v3.y) > 1.02 || (target && target.npc && target.label.indexOf(TAGS[nm][1].split(' ')[0] + (nm === 'Doña Rosa' ? ' ROSA' : '')) === 0)) { el.style.display = 'none'; return; }
        el.style.display = 'block';
        el.style.left = ((v3.x * 0.5 + 0.5) * window.innerWidth) + 'px'; el.style.top = ((-v3.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      });
      beam.visible = false;                                 // sin haz de luz: solo el ▼ sobre el objetivo
    }


    // ============================================================
    //  FARMACIA · ir con Don Beto, buscar el medicamento y salir (versión básica)
    //  Farmacia = tienda del lado -x de la avenida: puerta en x=-13.2, z=160.5 (v113: +92 m);
    //  interior x -13.5…-21.5, z 157.3…163.7; mostrador al fondo (x≈-20.6).
    // ============================================================
    const PH_DOOR = { x: -13.2, z: 160.5 };
    const MED = { x: -20.6, y: 1.22, z: 161.45 };            // el jarabe sobre el mostrador
    let hasMed = false, medBottle = null, medHalo = null, phInit = false;
    const inPharmacy = (p) => p.x < -13.6 && p.x > -21.8 && Math.abs(p.z - PH_DOOR.z) < 3.4;
    const nearMed = (p) => !hasMed && Math.hypot(p.x - MED.x, p.z - MED.z) < 2.3;

    function buildPharmacyMess() {
      if (phInit) return; phInit = true;
      // pseudo-aleatorio fijo para que el desorden sea siempre el mismo
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cols = [0xf4f4f0, 0x6fb6e8, 0x7ccf9a, 0xe86a5f, 0xf2c94c, 0xc7a6ee, 0xffffff];
      // cajas, frascos y blísteres tirados por el piso (no bloquean el paso)
      for (let i = 0; i < 46; i++) {
        const x = -14.2 - rnd() * 5.6, z = 157.9 + rnd() * 5.2, k = rnd(); let m;
        if (k < 0.5) m = Toon.box(0.16 + rnd() * 0.12, 0.05 + rnd() * 0.05, 0.1 + rnd() * 0.08, cols[(rnd() * cols.length) | 0], 0.008);
        else if (k < 0.8) { m = Toon.make(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), 0xe39a2d, 0.008); m.rotation.z = Math.PI / 2; }
        else m = Toon.box(0.09, 0.008, 0.13, 0xc9ced4, 0.004);
        m.position.set(x, 0.06, z); m.rotation.y = rnd() * 6.28; G.scene.add(m);
      }
      // estante caído (con colisión) y cajas desparramadas a su alrededor
      const fall = Toon.box(2.2, 0.55, 0.8, 0x6b4a2b, 0.02); fall.position.set(-16.3, 0.3, 158.6); fall.rotation.z = 0.05; G.scene.add(fall);
      world.colliders.push({ minX: -17.4, maxX: -15.2, minZ: 158.2, maxZ: 159.0 });
      for (let i = 0; i < 9; i++) { const b = Toon.box(0.3, 0.3, 0.3, cols[(i + 1) % 6], 0.012); b.position.set(-15.2 - i * 0.28, 0.2 + (i % 2) * 0.01, 159.3 + (i % 3) * 0.22); b.rotation.y = i; G.scene.add(b); }
      // otro estante tumbado cerca de la puerta
      const fall2 = Toon.box(0.8, 0.5, 1.6, 0x6b4a2b, 0.02); fall2.position.set(-14.6, 0.28, 162.2); fall2.rotation.y = 0.3; G.scene.add(fall2);
      world.colliders.push({ minX: -15.0, maxX: -14.2, minZ: 161.4, maxZ: 163.0 });
      // medicinas "inútiles" sobre el mostrador (de relleno) y el objetivo: jarabe infantil
      [[-20.6, 159.2], [-20.6, 159.7], [-20.6, 162.0]].forEach(([x, z], i) => { const b = Toon.box(0.16, 0.2, 0.1, cols[i + 1], 0.01); b.position.set(x, 1.1, z); G.scene.add(b); });
      medBottle = new THREE.Group();
      const bottle = Toon.make(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 12), 0xff8fb3, 0.012); bottle.position.y = 0.1;
      const cap = Toon.make(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), 0xffffff, 0.01); cap.position.y = 0.225;
      const lab = Toon.box(0.16, 0.09, 0.16, 0xffffff, 0.006); lab.position.y = 0.1; lab.scale.set(0.9, 1, 0.9);
      medBottle.add(bottle, cap, lab); medBottle.position.set(MED.x, 1.0, MED.z); G.scene.add(medBottle);
      medHalo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9dffd0, transparent: true, opacity: 0.22, depthWrite: false }));
      medHalo.position.set(MED.x, 1.12, MED.z); G.scene.add(medHalo);
    }
    buildPharmacyMess();

    // Don Beto te sigue por el rastro que dejás (así pasa por puertas sin chocar)
    const trail = []; let lastTrail = null, lastFollowT = 0;
    function betoFollow(p, nowT) {
      const b = npcByName('Don Beto'); if (!b || !b.g.parent) return;
      if (!lastTrail || Math.hypot(p.x - lastTrail.x, p.z - lastTrail.z) > 0.7) { lastTrail = { x: p.x, z: p.z }; trail.push(lastTrail); if (trail.length > 80) trail.shift(); }
      if (nowT - lastFollowT < 350) return; lastFollowT = nowT;
      b.frozen = false; b.panic = false; b.turn = true; b.nonBlocking = true; b.solidWalk = true; NPC.colliders = world.colliders;   // v76: no bloquea a Fede y respeta muebles
      const dp = Math.hypot(p.x - b.g.position.x, p.z - b.g.position.z);
      if (dp < 1.25) {   // v76: demasiado pegado → se hace a un lado
        const ex = b.g.position.x - p.x, ez = b.g.position.z - p.z, el = Math.hypot(ex, ez) || 1;
        b.goTo(b.g.position.x + ex / el * 0.9 - ez / el * 0.9, b.g.position.z + ez / el * 0.9 + ex / el * 0.9, 2.4); return;
      }
      if (dp < 1.9) { b.script = null; b.speed = 1.0; return; }
      let tgt = null;
      for (let i = trail.length - 1; i >= 0; i--) if (Math.hypot(p.x - trail[i].x, p.z - trail[i].z) > 1.8) { tgt = trail[i]; break; }
      if (!tgt) return;
      b.goTo(tgt.x, tgt.z, dp > 7 ? 3.4 : (dp > 3.5 ? 2.6 : 1.9));
    }

    function startToPharmacy() {
      if (phase !== 'street') return; phase = 'toPharmacy'; window.STORY_PROMPT = '';
      objectiveSet('Entrá a la FARMACIA (cartel verde) junto con Don Beto. No te separes de él.');
      notify('FARMACIA · Entrá con Don Beto', 4200);
      say('DON BETO', '¡Fede, mirá! ¡Una farmacia! Entremos… pero juntos.', 3400, '#ffd6a5');
    }
    async function enterPharmacy() {
      if (phase !== 'toPharmacy') return; phase = 'pharmacyTalk';
      calmStreet();   // v107: los que corren/caminan se van de la calle (así no se cruzan con el bus); heridos y muertos se quedan
      tone(330, .2, .05, 'triangle');
      await dialogue([
        ['FEDE', 'Está todo revuelto… alguien pasó antes que nosotros.', 3000, '#e6d3ff'],
        ['DON BETO', 'Cuidado con los vidrios. Buscá algo para la fiebre de Benja. Yo te cubro la entrada.', 3600, '#ffd6a5']
      ]);
      phase = 'pharmacy';
      objectiveSet('Buscá el jarabe para la fiebre de Benja (brilla sobre el mostrador del fondo). {interact} para tomarlo.');
      notify('MEDICAMENTOS TIRADOS POR EL PISO · Buscá el jarabe infantil', 4500);
    }
    function takeMed() {
      if (phase !== 'pharmacy' || !nearMed(player.pos)) return false;
      hasMed = true; window.__HAS_MEDICINE = true; window.STORY_PROMPT = ''; phase = 'medTaken';
      if (medBottle) medBottle.visible = false; if (medHalo) medHalo.visible = false;
      tone(880, .12, .06, 'sine'); setTimeout(() => tone(1320, .18, .05, 'sine'), 120);
      notify('💊 MEDICAMENTO OBTENIDO · Acetaminofén infantil (jarabe)', 4500);
      dialogue([
        ['FEDE', 'Lo tengo. Acetaminofén infantil. Esto le va a bajar la fiebre a Benja.', 3200, '#e6d3ff'],
        ['DON BETO', 'Bien. Ahora salgamos. Pegado a mí, Fede.', 3000, '#ffd6a5']
      ]).then(() => {
        phase = 'leavePharmacy'; leaveT0 = performance.now();
        objectiveSet('Salí de la farmacia con Don Beto.');
      });
      return true;
    }
    let leaveT0 = 0, leaveOut = 0;
    async function endPharmacy() {
      if (phase !== 'leavePharmacy') return; phase = 'medDone';
      await dialogue([
        ['DON BETO', 'Lo conseguimos. Ahora volvamos con Benja antes de que esto empeore.', 3600, '#ffd6a5'],
        ['FEDE', 'Sí. Vamos.', 1800, '#e6d3ff']
      ]);
      objectiveSet('PARTE COMPLETADA · Tenés el medicamento. Próximo paso: volver con Benja (próximamente).');
      notify('✔ MEDICAMENTO CONSEGUIDO · Fede y Don Beto siguen juntos', 6000);
    }
    function checkPharmacyProgress(p, nowT) {
      if (['toPharmacy', 'pharmacyTalk', 'pharmacy', 'medTaken', 'leavePharmacy', 'medDone'].includes(phase)) betoFollow(p, nowT);
      if (phase === 'toPharmacy' && p.x < -14.2 && Math.abs(p.z - PH_DOOR.z) < 3.0) enterPharmacy();
      if (phase === 'pharmacy' && medHalo) { const s = 1 + 0.18 * Math.sin(nowT / 260); medHalo.scale.set(s, s, s); medBottle.rotation.y = nowT / 900; }
      if (phase === 'leavePharmacy') {
        // v127 · muro suave: no se puede alejar de la puerta de la farmacia (antes, si corría a otro lado, la escena del bus lo teletransportaba de golpe y Beto «volaba» desde donde se había quedado)
        if (p.z < PH_DOOR.z - 7) p.z = PH_DOOR.z - 7; else if (p.z > PH_DOOR.z + 7) p.z = PH_DOOR.z + 7;
        if (p.x > -5.5) p.x = -5.5;
        if (p.x > -12.4) {
          if (!leaveOut) leaveOut = nowT;
          const b = npcByName('Don Beto');
          const near = b && Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z) < 7;
          if (near || nowT - leaveOut > 800 || nowT - leaveT0 > 15000) startBusScene();   // la escena arranca igual aunque Beto se haya quedado atrás
        } else leaveOut = 0;
      }
      busTick(nowT, p);
    }



    // ============================================================
    //  ESCENA DEL BUS (cinemática + huida)
    //  Al salir de la farmacia: un bus pasa a toda velocidad, vuelca y CHOCA CONTRA LA FARMACIA.
    //  Don Beto salta al otro lado. El bus se incendia y el fuego parte la avenida en dos.
    //  Llegan las sombras y rodean a Beto; a Fede NO lo atacan porque el fuego les da miedo.
    //  Después pasa un carro con Benja y su esposa llamando a Fede y a su papá.
    // ============================================================
    // v81 · RECORRIDO DE LA PERSECUCIÓN (~75 m): la avenida cortada por el fuego (z≈72) obliga a bajar al sur y girar al este por la calle
    // transversal (z 134–143 desde v113, libre de edificios; postes en x=±10,z=45–47 y farolas en z≈41/52 se esquivan). Simulado en docs/herramientas.
    const CHASE_ROUTE = [
      { x: -5.0, z: 146.0, label: 'BAJÁ POR LA AVENIDA' }, { x: 1.5, z: 142.0, label: 'DOBLÁ A LA DERECHA' },
      { x: 16.0, z: 141.5, label: 'SEGUÍ CORRIENDO' }, { x: 32.0, z: 140.5, label: 'SEGUÍ CORRIENDO' }, { x: 46.0, z: 139.5, label: 'SEGUÍ CORRIENDO' },
      { x: 60.0, z: 139.5, label: 'NO PARES' }, { x: 74.0, z: 139.5, label: 'SEGUÍ CORRIENDO' }, { x: 86.0, z: 139.5, label: 'AL CARRO' },
    ];   // v119: recorrido más largo (~150 m): la calle sigue libre de obstáculos hasta x≈150 (comprobado con los colliders del mundo)
    const CAR_STOP = { x: 96.0, z: 139.5 };    // el carro de Benja frena acá (llega desde el extremo este, mirando al oeste)
    const CAR_FROM = { x: 110.0, z: 139.5 };
    const FAKE_POS = { x: 14.0, z: 135.2 };    // «Beto?» espera en el borde sur de la calle (a ~6 m de la ruta)
    const WRECK = { x: -9.1, z: 162.9 };   // el bus queda clavado en la vitrina de la farmacia (frente en x≈-13.6)
    const BETO_SPOT = { x: -9.2, z: 157.4 };   // v117: Beto queda atrapado acá (al sur del bus, cerca de Fede)
    let cut = null, busAssets = null;
    // v154 · fuego del bus = el MISMO fuego de la avenida (Fire.make: llamas en capas, humo, brasas). Empieza oculto; si Fire no estuviera, cae a un cono simple.
    function busFire(x, y, z, s, detail) {
      try {
        if (typeof Fire !== 'undefined' && Fire.make) { const fx = Fire.make(G.scene, { x, y, z, s, detail }); fx.g.position.set(x, y, z); fx.g.rotation.y = (x * 7.3 + z * 3.1) % 6.283; fx.g.visible = false; return fx; }
      } catch (e) { }
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 * s, 1.8 * s, 6), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 }));
      c.position.set(x, y + 0.9 * s, z); c.visible = false; G.scene.add(c);
      return { g: c, update(t) { c.rotation.y = t * 2; } };
    }
    const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

    const flashEl = document.createElement('div');
    flashEl.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9998;';
    const fadeEl = document.createElement('div');
    fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:9999;transition:opacity 1.6s;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-family:sans-serif;text-align:center;';
    document.body.appendChild(flashEl); document.body.appendChild(fadeEl);

    function buildBusAssets() {
      if (busAssets) return busAssets;
      // ---- bus (largo en Z, frente hacia +Z) ----
      const bus = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group();
      inner.position.y = -1.45; body.add(inner); bus.add(body);
      const charred = [];
      const part = (m, ch) => { inner.add(m); if (ch) charred.push(m); return m; };
      // ---- bus urbano BSU (verde y blanco), según el diseño de referencia ----
      const GRN = 0x1f7a3a, WHT = 0xe9e9e4, BLKB = 0x1c1d20, GLS = 0x1b2733;
      const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };
      const dec = (map, w, h, x, y, z, ry, ch) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; part(m, ch); return m; };
      const livery = (flip) => tex(1024, 128, (g, w, h) => {
        g.fillStyle = '#ecece6'; g.fillRect(0, 0, w, h);
        const X = (v) => (flip ? w - v * w : v * w);
        g.fillStyle = '#1f7a3a';
        g.beginPath(); g.moveTo(X(0.30), h); g.lineTo(X(0.40), h * 0.5); g.lineTo(X(0.84), h * 0.5); g.lineTo(X(0.84), h); g.closePath(); g.fill();      // franja verde inferior con diagonal
        g.beginPath(); g.moveTo(X(0.0), h); g.lineTo(X(0.0), h * 0.9); g.lineTo(X(0.26), h * 0.9); g.lineTo(X(0.27), h); g.closePath(); g.fill();         // zócalo delantero
        g.fillRect(0, h - 5, w, 5);
        g.save(); g.fillStyle = '#1f7a3a'; g.font = 'italic bold 78px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w * 0.58, h * 0.27); g.restore();
        g.fillStyle = 'rgba(110,70,40,.35)'; for (let k = 0; k < 18; k++) g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 7, 2 + Math.random() * 4);
      });
      const hull = Toon.box(2.6, 1.0, 9.0, WHT, 0.03); hull.position.y = 0.8; part(hull, 1);                        // falda blanca
      const winBand = Toon.box(2.62, 1.1, 8.96, GLS, 0.012); winBand.position.y = 1.85; part(winBand);                // banda de ventanillas
      const upper = Toon.box(2.64, 0.5, 9.0, GRN, 0.025); upper.position.y = 2.65; part(upper, 1);                    // franja verde superior
      const roof = Toon.box(2.3, 0.12, 8.6, WHT, 0.01); roof.position.y = 2.95; part(roof, 1);
      const ac = Toon.box(1.3, 0.2, 2.6, 0xf1f1ee, 0.01); ac.position.set(0, 3.1, -1.4); part(ac, 1);               // aire acondicionado del techo
      [-1, 1].forEach((sd) => {
        for (let i = 0; i <= 7; i++) { const mu = Toon.box(0.07, 1.14, 0.07, BLKB, 0.004); mu.position.set(sd * 1.32, 1.85, -3.9 + i * 1.12); part(mu); }   // parantes negros
        [1.3, 2.4].forEach((y) => { const rl = Toon.box(0.07, 0.07, 8.96, BLKB, 0.004); rl.position.set(sd * 1.32, y, 0); part(rl); });
        dec(livery(sd > 0), 9.0, 1.0, sd * 1.311, 0.8, 0, sd * Math.PI / 2, 1);                                      // diseño lateral BSU
      });
      // puerta delantera (lado derecho, x<0) con pasamanos amarillos
      const door = Toon.box(0.06, 1.9, 1.5, 0x15222e, 0.006); door.position.set(-1.32, 1.5, 3.0); part(door);
      [2.55, 3.45].forEach((z) => { const r = Toon.box(0.07, 1.9, 0.06, BLKB, 0.004); r.position.set(-1.34, 1.5, z); part(r); });
      [2.75, 3.25].forEach((z) => { const r = Toon.box(0.04, 1.5, 0.04, 0xe2b020, 0.002); r.position.set(-1.34, 1.35, z); part(r); });
      // frente
      const fu = Toon.box(2.5, 0.5, 0.1, GRN, 0.02); fu.position.set(0, 2.65, 4.5); part(fu, 1);
      const wsF = Toon.box(2.45, 1.22, 0.07, BLKB, 0.008); wsF.position.set(0, 1.85, 4.52); part(wsF);
      const ws = Toon.box(2.3, 1.06, 0.06, 0x2a3b4d, 0.002); ws.position.set(0, 1.85, 4.56); part(ws);                // parabrisas
      [-0.55, 0.55].forEach((x, i) => { const wp = Toon.box(0.03, 0.75, 0.03, 0x0e0f10, 0); wp.position.set(x, 1.75, 4.6); wp.rotation.z = i ? 0.7 : -0.7; part(wp); });   // limpiaparabrisas
      const dsF = Toon.box(1.9, 0.3, 0.06, 0x0e0f10, 0.006); dsF.position.set(0, 2.62, 4.55); part(dsF);
      dec(tex(256, 64, (g, w, h) => { g.fillStyle = '#0e0f10'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffa526'; g.font = 'bold 46px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w / 2, h / 2 + 2); }), 1.7, 0.26, 0, 2.62, 4.59, 0, 1);   // letrero LED
      dec(tex(256, 96, (g, w, h) => { g.fillStyle = '#1f7a3a'; g.font = 'italic bold 80px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w / 2, h / 2); }), 0.9, 0.34, 0.35, 1.0, 4.505, 0, 1);               // logo frontal
      [-1, 1].forEach((sd) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.06), new THREE.MeshBasicMaterial({ color: 0xffe08a })); hl.position.set(sd * 0.95, 0.62, 4.53); part(hl, 1);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xff9a2a })); tl.position.set(sd * 1.2, 0.62, 4.53); part(tl, 1);
        const mr = Toon.box(0.14, 0.6, 0.24, BLKB, 0.01); mr.position.set(sd * 1.55, 2.0, 4.2); part(mr);         // espejos grandes
        const arm = Toon.box(0.3, 0.05, 0.05, BLKB, 0.002); arm.position.set(sd * 1.4, 2.25, 4.2); part(arm);
        const rt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.06), new THREE.MeshBasicMaterial({ color: 0xd62323 })); rt.position.set(sd * 1.15, 0.9, -4.53); part(rt, 1);   // luces traseras
      });
      const bumpF = Toon.box(2.7, 0.38, 0.34, BLKB, 0.02); bumpF.position.set(0, 0.42, 4.58); part(bumpF);
      const bumpR = Toon.box(2.7, 0.38, 0.34, BLKB, 0.02); bumpR.position.set(0, 0.42, -4.58); part(bumpR);
      const plate = (txt) => tex(256, 64, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8d8d2'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#ecece6'; g.font = 'bold 38px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); });
      dec(plate('BSP-742'), 0.55, 0.14, 0, 0.44, 4.76, 0, 1); dec(plate('BSP-742'), 0.55, 0.14, 0, 0.44, -4.76, Math.PI, 1);
      // atrás
      const rw = Toon.box(2.2, 0.7, 0.06, 0x2a3b4d, 0.004); rw.position.set(0, 1.95, -4.52); part(rw);
      dec(tex(256, 96, (g, w, h) => { g.fillStyle = '#1f7a3a'; g.font = 'italic bold 80px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w / 2, h / 2); }), 1.2, 0.45, 0, 1.0, -4.53, Math.PI, 1);
      // ruedas con llantas grises
      [[-1.3, 3], [1.3, 3], [-1.3, -2.8], [1.3, -2.8]].forEach(([x, z]) => {
        const w = Toon.make(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 14), 0x15171a, 0.02); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, z); part(w);
        const hc = Toon.make(new THREE.CylinderGeometry(0.3, 0.3, 0.37, 10), 0x9aa0a6, 0.008); hc.rotation.z = Math.PI / 2; hc.position.set(x, 0.55, z); part(hc);
      });
      bus.visible = false; G.scene.add(bus);

      // ---- llamas, humo, luz ----
      const flames = [];
      // sobre el bus (techo y frente roto)
      [[-11.6, 2.9, 163.2, 1.0, 'high'], [-8.6, 2.9, 163.0, 1.1, 'high'], [-5.8, 2.7, 163.2, 0.95, 'low'], [-12.9, 0.9, 163.0, 0.9, 'low']].forEach(([x, y, z, sc, d]) => flames.push(busFire(x, y, z, sc, d)));
      // muro de fuego que parte la avenida en dos (z 164.4, de x -3 a 13)
      [-3.0, 0.2, 3.4, 6.6, 9.8, 13.0].forEach((x, i) => flames.push(busFire(x, 0, 164.4 + ((i % 2) - 0.5) * 0.5, 1.15, 'low')));
      const shards = [];
      for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12 + (i % 3) * 0.06, 0.03, 0.12 + (i % 2) * 0.08), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.75 })); m.visible = false; G.scene.add(m); shards.push({ m, v: new THREE.Vector3() }); }
      const smoke = [];
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1e1e1e, transparent: true, opacity: 0.5, depthWrite: false }));
        m.visible = false; G.scene.add(m); smoke.push(m);
      }
      const light = new THREE.PointLight(0xff6a20, 0, 28, 2); light.position.set(WRECK.x, 3, WRECK.z); G.scene.add(light);
      const fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0, depthWrite: false }));
      const core = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0, depthWrite: false }));
      fireball.visible = core.visible = false; G.scene.add(fireball); G.scene.add(core);
      const debris = [];
      for (let i = 0; i < 34; i++) { const d = Toon.box(0.25 + (i % 3) * 0.12, 0.2, 0.3, i % 3 === 0 ? 0xe9e9e4 : (i % 2 ? 0x2a2a2a : 0x1f7a3a), 0.01);   // v157: más trozos de chapa (blanco/verde/negro del BSU)
       d.visible = false; G.scene.add(d); debris.push({ m: d, v: new THREE.Vector3() }); }

      // ---- camioneta BSU de Benja y su esposa: doble cabina verde y blanca, patente RYA-724 (frente hacia +Z) ----
      // El diseño vive en js/vehicles.js (frente en +X); acá se gira para que mire a +Z y se suben los dos ocupantes gritando.
      const car = new THREE.Group();
      const truck = Vehicles.build('pickup', 0x2fa64a, { bsu: true, plate: 'RYA-724', rust: 1, people: [
        { seat: 'driver', look: 'esposa', shirt: 0xf7f5f2, skin: 0xf3d9c4, hair: 0x7b4a2e, sc: 0.85 },    // Laura (la esposa) conduce (lado izquierdo)
        { seat: 'rearR', look: 'benja', shirt: 0xe3a920, skin: 0xc98f7a, hair: 0x4a2a1c, sc: 0.72 },     // Benja, atrás
      ] });
      truck.rotation.y = -Math.PI / 2; car.add(truck);
      car.visible = false; G.scene.add(car);

      // ---- Beto: haz de luz, rayos, onda negra y partículas ----
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
      beam.visible = false; G.scene.add(beam);
      const bLight = new THREE.PointLight(0xff2a2a, 0, 20, 2); G.scene.add(bLight);
      const rays = new THREE.Group();
      for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0xff4a4a })); r.rotation.set(Math.random() * 3.14, Math.random() * 6.28, 0); r.translateZ(1.5); rays.add(r); }
      rays.visible = false; G.scene.add(rays);
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 40), new THREE.MeshBasicMaterial({ color: 0x120808, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      wave.rotation.x = -Math.PI / 2; wave.visible = false; G.scene.add(wave);
      const burst = [];
      for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14 + (i % 3) * 0.06, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: [0xf2c230, 0xe0a074, 0x111111, 0xff2a2a][i % 4] })); m.visible = false; G.scene.add(m); burst.push({ m, v: new THREE.Vector3() }); }

      busAssets = { bus, body, charred, flames, shards, smoke, light, fireball, core, debris, car, beam, bLight, rays, wave, burst };
      return busAssets;
    }
    buildBusAssets();

    function busPose(tb) {
      if (tb < 2.0) { const u = Math.max(0, tb / 2.0); return { x: -3, z: 126 + 31 * Math.pow(u, 1.6), yaw: 0, roll: 0, y: 1.45 }; }
      const v = Math.min(1, (tb - 2.0) / 1.6), e = 1 - Math.pow(1 - v, 2.2);
      return { x: -3 + (WRECK.x + 3) * e, z: 157 + (WRECK.z - 157) * e, yaw: -Math.PI / 2 * e, roll: (Math.PI / 2) * Math.pow(Math.min(1, e * 1.25), 1.2), y: 1.45 + 1.2 * Math.sin(Math.PI * v) * (1 - 0.4 * v) - 0.15 * v };
    }

    function startBusScene() {
      if (phase !== 'leavePharmacy') return; phase = 'busCut'; window.__CUTSCENE = true; window.STORY_PROMPT = ''; colInit();   // v157: prepara escombros, polvo y chispas del choque
      if (phoneOpen) closePhone();
      window.PHONE_IS_OPEN = true;            // bloquea movimiento y cámara durante la cinemática
      // v127 · posición de la escena (junto a la puerta). Si Fede, Beto o Rosa quedaron lejos, se tapa con un corte a negro y se recolocan sin saltos visibles
      const ox = player.pos.x, oz = player.pos.z;
      player.pos.x = Math.max(player.pos.x, -12.4); player.pos.z = Math.min(161.0, Math.max(159.6, player.pos.z)); player.vel.set(0, 0, 0);
      const bt0 = npcByName('Don Beto'), ro = npcByName('Doña Rosa');
      const dP = Math.hypot(ox - player.pos.x, oz - player.pos.z);
      const dB = bt0 ? Math.hypot(bt0.g.position.x - player.pos.x, bt0.g.position.z - player.pos.z) : 0;
      const dR = (ro && ro.g.parent) ? Math.hypot(ro.g.position.x - player.pos.x, ro.g.position.z - player.pos.z) : 0;
      const jump = dP > 1.2 || dB > 5 || dR > 6;
      if (jump) { fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1; void fadeEl.offsetWidth; setTimeout(() => { fadeEl.style.transition = 'opacity .9s'; fadeEl.style.opacity = 0; }, 160); }
      if (dB > 5 && bt0) { bt0.g.position.set(player.pos.x + 1.6, 0, player.pos.z - 1.9); bt0.g.rotation.y = Math.PI; }   // Beto aparece al lado (no vuela desde lejos)
      if (jump) { const ddx = -3 - player.pos.x, ddz = 130 - player.pos.z; player.yaw = Math.atan2(-ddx, -ddz); player.pitch = 0; }   // mirando hacia donde viene el bus (sin giro brusco)
      setBars(true);                          // v76: franjas de cine (los subtítulos suben sobre ellas)
      if (ro && ro.g.parent) { ro.script = null; ro.path = null; if (dR > 6) ro.g.position.set(player.pos.x + 1.5, 0, player.pos.z - 1.4); ro.frozen = true; ro.setExpression('scared'); }   // Rosa se queda junto a Fede, asustada
      cut = { t0: performance.now(), last: performance.now(), tt: 0, ev: {}, yaw: player.yaw, pitch: player.pitch, roll: 0, camY: 1.65, shake: 0, shadows: [], sparks: 0, fireOn: false, boom: -1 };
      objectiveSet('¿Qué es ese ruido?');
      const b = npcByName('Don Beto');
      if (b) { b.script = null; b.path = null; b.frozen = true; b.panic = false; b.turn = false; cut.bs = { x: b.g.position.x, z: b.g.position.z }; }
    }

    function camLook(tx, ty, tz, k, dt) {
      const dx = tx - player.pos.x, dz = tz - player.pos.z, dy = ty - cut.camY, d = Math.hypot(dx, dz) || 1;
      cut.yaw += wrapA(Math.atan2(-dx, -dz) - cut.yaw) * Math.min(1, dt * k);
      cut.pitch += (Math.atan2(dy, d) - cut.pitch) * Math.min(1, dt * k);
    }
    function applyCam() {
      const sh = cut.shake, jx = (Math.random() - 0.5) * sh * 0.18, jy = (Math.random() - 0.5) * sh * 0.18;
      G.camera.rotation.order = 'YXZ';
      G.camera.rotation.set(cut.pitch + jy * 0.4, cut.yaw + jx * 0.4, cut.roll);
      G.camera.position.set(player.pos.x + jx, cut.camY + jy, player.pos.z);
      camClearNpcs(player.pos.x, player.pos.z, 0.9);   // v85
      player.yaw = cut.yaw; player.pitch = cut.pitch;
    }

    function busTick(nowT, p) {
      if (!cut) return;
      const A = busAssets, dt = Math.min(0.05, (nowT - cut.last) / 1000); cut.last = nowT;
      cut.tt = (cut.tt || 0) + dt; const t = cut.tt;      // v76: reloj propio (se detiene con la pausa)
      const ev = (k, at, fn) => { if (t >= at && !cut.ev[k]) { cut.ev[k] = 1; fn(); } };
      const b = npcByName('Don Beto');

      // ---------- fuego, humo y luz (después del choque) ----------
      if (cut.fireOn) {
        const ft = t - 4.3, grow = Math.min(1, 0.25 + ft / 3.3) * (cut.boom >= 0 ? 1.5 : 1);
        A.flames.forEach((f, i) => { f.g.visible = true; f.g.scale.setScalar(grow); f.update(t + i * 0.83); });   // v154: fuego realista (el mismo de la avenida)
        A.smoke.forEach((m, i) => { const ph = ((t * 0.9 + i * 0.65) % 6) / 6; m.visible = true; m.position.set(WRECK.x - 3 + (i % 5) * 1.5 + ph * 2, 2 + ph * 9, WRECK.z + ((i * 7) % 3 - 1) + ph * 1.5); const sc = 0.9 + ph * 3.4; m.scale.set(sc, sc, sc); m.material.opacity = 0.55 * (1 - ph); });
        A.light.intensity = (cut.boom >= 0 ? (t - cut.boom < 1.6 ? 9 : 4.5) : 2.4) + Math.sin(t * 13) * 0.6 + Math.random() * 0.5;
      }
      // ---------- explosión ----------
      if (cut.boom >= 0) {
        const age = t - cut.boom;
        const s1 = 1 + 14 * Math.min(1, age / 0.9); A.fireball.scale.set(s1, s1 * 0.85, s1); A.fireball.material.opacity = Math.max(0, 0.95 - age / 1.5);   // v157: más grande y dura más
        const s2 = 0.6 + 6 * Math.min(1, age / 0.55); A.core.scale.set(s2, s2, s2); A.core.material.opacity = Math.max(0, 1 - age / 0.45);
        if (age > 1.6) A.fireball.visible = A.core.visible = false;
        A.debris.forEach((d) => { if (d.m.position.y > 0.1 || d.v.y > 0) { d.v.y -= 22 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 5; d.m.rotation.z += dt * 4; if (d.m.position.y < 0.1) { d.m.position.y = 0.1; d.v.set(0, 0, 0); } } });
      }
      cut.shake = Math.max(0, cut.shake - dt * 1.1);
      colTick(t, dt);   // v157: escombros, polvo y chispas
      // ---------- Beto: flota, se abre y se deshace; nace una sombra ----------
      if (cut.ringOn && !cut.burst) cut.shadows.forEach((sd) => { if (sd.ringAng === undefined) return; sd.ringAng += dt * 0.45; const sx = BETO_SPOT.x + Math.cos(sd.ringAng) * 2.0, sz = BETO_SPOT.z + Math.sin(sd.ringAng) * 2.0; sd.g.position.x = sx; sd.g.position.z = sz; sd.g.rotation.y = Math.atan2(BETO_SPOT.x - sx, BETO_SPOT.z - sz); });
      if (cut.jumpDone && b && b.g.visible && !cut.lev && !cut.burst) {   // v76: Don Beto herido: encorvado, apoyado en la pierna lastimada
        b.g.rotation.order = 'YXZ'; b.g.rotation.x = 0.4 + Math.sin(t * 7) * 0.02; b.g.position.y = -0.14;
        b.legs[0].rotation.x = -0.55; b.legs[1].rotation.x = 0.25;
        b.arms[0].rotation.x = -0.75; b.arms[0].rotation.z = -0.25; b.arms[1].rotation.x = -0.35; b.arms[1].rotation.z = 0.3;
      }
      if (cut.lev && !cut.burst) {
        if (b && !cut.levInit) { cut.levInit = 1; b.g.rotation.x = 0; b.legs.forEach((l) => { l.rotation.x = 0; }); }
        const lt = Math.min(1, (t - cut.levT) / 2.6), e = lt * lt * (3 - 2 * lt), hh = 3.3 * e;
        if (b) { b.frozen = true; b.g.position.set(BETO_SPOT.x, hh, BETO_SPOT.z); b.g.rotation.y += dt * (1 + 3 * e); b.arms.forEach((a) => { a.rotation.x = -2.7; }); const jit = t > cut.levT + 1.4 ? (t - cut.levT - 1.4) * 0.12 : 0; b.g.scale.set(1 + (Math.random() - 0.5) * jit, 1 + (Math.random() - 0.5) * jit * 1.6, 1 + (Math.random() - 0.5) * jit); }
        A.beam.visible = true; A.beam.position.set(BETO_SPOT.x, 6, BETO_SPOT.z); const pu = 1 + 0.3 * Math.sin(t * 14); A.beam.scale.set(pu, 1, pu);
        A.bLight.position.set(BETO_SPOT.x, 1.5, BETO_SPOT.z); A.bLight.intensity = 2 + 5 * e + Math.sin(t * 20);
        if (t > cut.levT + 1.4) { const rs = 0.3 + (t - cut.levT - 1.4) * 1.8; A.rays.visible = true; A.rays.position.set(BETO_SPOT.x, hh + 1.2, BETO_SPOT.z); A.rays.scale.set(rs, rs, rs); A.rays.rotation.y += dt * 6; A.rays.rotation.z += dt * 3; }
      }
      if (cut.burst) {
        const life = t - cut.burstT;
        A.burst.forEach((q) => { if (!q.m.visible) return; q.v.y -= 6 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 6; const sc = Math.max(0, 1 - life / 1.9); q.m.scale.setScalar(sc); if (sc <= 0) q.m.visible = false; });
        const ws = 1 + 11 * Math.min(1, life / 1.2); A.wave.scale.set(ws, ws, ws); A.wave.material.opacity = Math.max(0, 0.8 - life / 1.3); if (life > 1.4) A.wave.visible = false;
        A.bLight.intensity = Math.max(0, 9 - life * 7);
      }
      if (cut.born) {
        const k = Math.min(1, (t - cut.bornT) / 1.8), sc = cut.bornFull * (k * (2 - k));
        cut.born.g.scale.setScalar(Math.max(0.02, sc)); cut.born.g.position.y = -(1 - k) * 1.2;
        if (k >= 1) { cut.born.g.position.y = 0; cut.born.frozen = false; cut.born = null; }
      }

      // ---------- vidrios de la vitrina ----------
      if (cut.shardsOn) A.shards.forEach((q) => { if (!q.m.visible || q.v.lengthSq() === 0) return; q.v.y -= 14 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 6; q.m.rotation.z += dt * 4; if (q.m.position.y < 0.12) { q.m.position.y = 0.12; q.v.set(0, 0, 0); } });
      // ---------- Beto salta al otro lado del bus ----------
      if (cut.jump && !cut.jumpDone && b) {
        const u = Math.min(1, (t - cut.jumpT) / 1.0);
        b.g.position.set(cut.bs.x + (BETO_SPOT.x - cut.bs.x) * u, 8.8 * u * (1 - u), cut.bs.z + (BETO_SPOT.z - cut.bs.z) * u);
        b.g.rotation.y = Math.atan2(BETO_SPOT.x - cut.bs.x, BETO_SPOT.z - cut.bs.z); b.arms.forEach((a) => { a.rotation.x = -2.4; });
        if (u >= 1) { cut.jumpDone = true; b.g.position.set(BETO_SPOT.x, 0, BETO_SPOT.z); b.g.rotation.y = Math.PI; b.arms.forEach((a) => { a.rotation.x = 0; }); b.speed = 0; b.setExpression('scared'); tone(70, .3, .12, 'square'); }
      }
      if (phase === 'busCut') {
        // ---------- guion ----------
        if (t < 3.8 && (nowT - (cut.engT || 0)) > 120) { cut.engT = nowT; tone(65 + t * 22, .16, .045, 'sawtooth'); }
        // v117 · guion nuevo: el bus nos tumba · negro · despertamos · Beto atrapado · fuego · las sombras matan a todos · persecución
        ev('l1', 0.2, () => say('DON BETO', '¿Escuchás eso…? Viene algo, y muy rápido.', 2400, '#ffd6a5'));
        ev('bus', 0.5, () => { A.bus.visible = true; });
        ev('l2', 1.9, () => say('FEDE', '¡CUIDADO! ¡Un bus!', 1500, '#e6d3ff'));
        ev('skid', 2.5, () => { tone(1150, .9, .07, 'sawtooth'); setTimeout(() => tone(820, .7, .06, 'sawtooth'), 220); say('DON BETO', '¡NO FRENA! ¡AGACHATE!', 1500, '#ffb4a8'); });
        ev('crash', 4.1, () => {
          tone(60, .6, .22, 'square'); setTimeout(() => tone(180, .3, .12, 'sawtooth'), 60); setTimeout(() => tone(90, .5, .1, 'square'), 200);
          cut.shake = 2.6; cut.knock = t;                                                // la onda del choque nos tumba
          world.colliders.push({ minX: -13.6, maxX: -4.6, minZ: 161.9, maxZ: 164.3 });     // el bus clavado en la farmacia
          world.colliders.push({ minX: -4.6, maxX: 14.0, minZ: 163.4, maxZ: 165.4 });      // muro de fuego: la avenida queda partida en dos
          (window.PHARM_GLASS || []).forEach((g) => { g.visible = false; });             // la vitrina estalla
          A.shards.forEach((q) => { q.m.visible = true; q.m.position.set(-13.3, 0.7 + Math.random() * 1.8, 161.9 + Math.random() * 2.2); q.v.set((Math.random() - 0.35) * 9, 2 + Math.random() * 5, (Math.random() - 0.5) * 6); });
          colCrash();   // v157: la fachada revienta
          cut.shardsOn = true; flashEl.style.transition = 'opacity .05s'; flashEl.style.opacity = 0.8; setTimeout(() => { flashEl.style.transition = 'opacity .5s'; flashEl.style.opacity = 0; }, 120);
        });
        ev('fire', 4.4, () => { cut.fireOn = true; });
        ev('col1', 4.5, () => colCollapse(1));    // v157: se cae un pedazo de la fachada y el cartel
        ev('col2', 8.4, () => colCollapse(2));    // …y otro más cuando despertamos
        ev('black', 4.75, () => {            // nos desmayamos: pantalla en negro, zumbido en los oídos
          fadeEl.style.transition = 'opacity .3s'; fadeEl.style.opacity = 1;
          try { const c = G.renderer.domElement; c.style.transition = 'none'; c.style.filter = 'blur(9px)'; } catch (e) {}
          tone(2900, 2.6, .03, 'sine'); setTimeout(() => tone(2400, 2.0, .02, 'sine'), 500);
        });
        ev('rig', 5.3, () => { rigWreck(); objectiveSet('…'); });
        ev('wake', 7.6, () => {              // despertamos aturdidos: vista borrosa que se aclara de a poco
          fadeEl.style.transition = 'opacity 3.2s'; fadeEl.style.opacity = 0;
          try { const c = G.renderer.domElement; c.style.transition = 'filter 5s ease-out'; c.style.filter = 'blur(0px)'; } catch (e) {}
          tone(55, .2, .13, 'sine'); setTimeout(() => tone(55, .2, .12, 'sine'), 420); setTimeout(() => tone(55, .2, .1, 'sine'), 840);
          say('DON BETO', '¡Fede…! ¡FEDE! ¿Estás… bien…?', 2600, '#ffd6a5');
          objectiveSet('Beto está atrapado bajo los escombros. ¡Ayudalo!');
        });
        ev('w2', 9.0, () => say('FEDE', 'Ugh… ¿qué…? ¡Beto!', 1800, '#e6d3ff'));
        ev('up', 10.0, () => {               // nos incorporamos y vamos hasta Beto
          cut.up = true;
          const B = BETO_SPOT, dx = player.pos.x - B.x, dz = player.pos.z - B.z, dl = Math.hypot(dx, dz) || 1;
          cut.mv = { t0: t, dur: 1.7, fx: player.pos.x, fz: player.pos.z, tx: B.x + dx / dl * 1.7, tz: B.z + dz / dl * 1.7 };
        });
        ev('l3', 11.6, () => say('DON BETO', '¡Mi pierna! ¡Está atrapada! ¡No puedo moverla!', 2400, '#ffb4a8'));
        ev('pull1', 13.4, () => { cut.pull = true; say('FEDE', '¡Aguantá! ¡Yo te saco!', 1700, '#e6d3ff'); });
        ev('pull2', 15.0, () => say('FEDE', '¡Vamos… vamos…!', 1500, '#e6d3ff'));
        ev('pull3', 17.0, () => say('FEDE', '¡NO SE MUEVE!', 1500, '#e6d3ff'));
        ev('pullEnd', 17.4, () => { cut.pull = false; tone(150, .5, .1, 'square'); });
        ev('l4', 17.8, () => say('DON BETO', 'Es inútil, Fede… pesa una tonelada.', 2200, '#ffd6a5'));
        ev('l5', 19.8, () => say('DON BETO', 'Escuchame… andate. Salvate vos.', 2200, '#ffd6a5'));
        ev('l6', 21.8, () => say('FEDE', 'No… ¡no te voy a dejar acá!', 1900, '#e6d3ff'));
        ev('l7', 23.5, () => { say('DON BETO', '¡Llevale la medicina a Benja! ¡ANDATE, FEDE!', 2400, '#ffb4a8'); tone(500, .15, .08, 'square'); });
        ev('boom', 25.6, () => {             // el bus explota
          cut.boom = t; cut.shake = 3.4; cut.roll = 0.26; colBoom(); colCollapse(3);   // v157: onda de choque, chispas y más derrumbe
          A.fireball.visible = A.core.visible = true; A.fireball.position.set(WRECK.x, 2, WRECK.z); A.core.position.set(WRECK.x, 2, WRECK.z);
          A.debris.forEach((d, i) => { d.m.visible = true; d.m.position.set(WRECK.x + (i % 4 - 1.5), 1.6, WRECK.z + ((i >> 2) - 1.5)); d.v.set((Math.random() - 0.5) * 16, 6 + Math.random() * 7, (Math.random() - 0.5) * 16); });
          A.charred.forEach((m) => { m.material = Toon.mat(0x1b1613); });
          tone(40, 1.3, .26, 'sawtooth'); setTimeout(() => tone(75, .9, .2, 'square'), 40); setTimeout(() => tone(130, .6, .14, 'sawtooth'), 120);
          flashEl.style.transition = 'opacity .05s'; flashEl.style.opacity = 1;
          setTimeout(() => { flashEl.style.transition = 'opacity 1.2s'; flashEl.style.opacity = 0; }, 140);
          scream();
        });
        ev('pop1', 26.5, () => { tone(70, .7, .2, 'sawtooth'); cut.shake = Math.max(cut.shake, 1.6); colSparks(WRECK.x + 1, 2.0, WRECK.z, 18, 8); colDust(WRECK.x, 1.0, WRECK.z, 3, true); });   // v157: explosiones secundarias (el tanque)
        ev('pop2', 27.4, () => { tone(55, .9, .22, 'square'); cut.shake = Math.max(cut.shake, 1.9); colSparks(WRECK.x - 1, 2.4, WRECK.z + 1, 24, 9); });
        ev('l8', 26.8, () => say('FEDE', '¡Dios mío…! ¡Todo se está quemando!', 2200, '#e6d3ff'));
        ev('l9', 29.5, () => { say('FEDE', 'La farmacia… quedó destruida…', 2200, '#e6d3ff'); objectiveSet('Todo está en llamas y la farmacia quedó destruida. Algo se acerca entre el humo…'); });
        ev('vic', 28.8, () => spawnVictims());
        ev('shadows', 31.0, () => {
          say('DON BETO', 'Fede… hay algo en el humo… ¡SOMBRAS!', 2600, '#ffb4a8');
          startMassacre([[-4, 196], [-8.5, 198], [-12, 194], [-1.5, 193], [-10, 200]]);
          if (b) b.setExpression('scared');
        });
        ev('l10', 33.2, () => say('FEDE', '¡Están matando a todos…! ¡Corran!', 2000, '#e6d3ff'));
        ev('wave2', 34.2, () => startMassacre([[-15.5, 190], [-6, 189], [-13, 192]]));
        ev('l11', 37.8, () => say('FEDE', '¡No… no…!', 1500, '#e6d3ff'));
        ev('back', 39.0, () => {             // Fede retrocede, empujado por el miedo (se aleja de Beto)
          const B = BETO_SPOT; cut.mv = { t0: t, dur: 1.6, fx: player.pos.x, fz: player.pos.z, tx: B.x + 1.8, tz: B.z - 5.9 };
          say('DON BETO', '¡CORRÉ, FEDE! ¡NO ME ESPERES!', 2200, '#ffb4a8'); scream(); toBeto();
        });
        ev('ring', 41.0, () => { cut.ringOn = true; });
        ev('lev', 42.0, () => { cut.trap = false; cut.lev = true; cut.levT = t; if (b) b.g.rotation.set(0, cut.trapH, 0, 'YXZ'); tone(120, 2.6, .09, 'sine'); setTimeout(() => tone(240, 2.2, .07, 'sine'), 400); });
        ev('l12', 42.9, () => { say('DON BETO', '¡AAAH! ¡FEDE…! ¡ALGO ME…!', 1900, '#ffb4a8'); scream(); });
        ev('l13', 43.5, () => say('FEDE', '¡NOOO! ¡BETOOO!', 1900, '#e6d3ff'));
        ev('burst', 44.7, () => {          // Beto se abre y se deshace
          cut.burst = true; cut.burstT = t; cut.ringOn = false; cut.shake = 1.6;
          if (b) { b.g.visible = false; b.g.position.y = -60; b.g.scale.set(1, 1, 1); }
          A.beam.visible = false; A.rays.visible = false; A.bLight.intensity = 9;
          A.burst.forEach((q) => { q.m.visible = true; q.m.scale.setScalar(1); q.m.position.set(BETO_SPOT.x, 3.5, BETO_SPOT.z); q.v.set((Math.random() - 0.5) * 10, 2 + Math.random() * 7, (Math.random() - 0.5) * 10); });
          A.wave.visible = true; A.wave.position.set(BETO_SPOT.x, 0.08, BETO_SPOT.z);
          tone(50, 1.0, .22, 'sawtooth'); setTimeout(() => tone(900, .5, .08, 'sawtooth'), 80); scream();
          flashEl.style.transition = 'opacity .05s'; flashEl.style.opacity = 0.7;
          setTimeout(() => { flashEl.style.transition = 'opacity .9s'; flashEl.style.opacity = 0; }, 120);
        });
        ev('born', 45.5, () => {           // de Beto nace una sombra
          const sh = Characters.makeShadow(G.scene, npcs, BETO_SPOT.x, BETO_SPOT.z); cut.shadows.push(sh);
          cut.bornFull = sh.g.scale.x || 1.62; sh.g.scale.setScalar(0.02); sh.frozen = true; cut.born = sh; cut.betoShadow = sh; cut.bornT = t;
          tone(90, 1.8, .1, 'sine'); notify('De Don Beto nace una sombra…', 3500);
        });
        ev('l14', 46.5, () => say('FEDE', '…Beto…', 1600, '#e6d3ff'));
        ev('l15', 48.0, () => say('FEDE', 'Esa sombra… tiene la forma de Beto.', 2600, '#e6d3ff'));
        ev('run', 50.0, () => { clearBlur(); startRun(); });
        wreckTick(t, dt, b); massTick(t, nowT);

        // ---------- bus en movimiento ----------
        if (t >= 0.5) {
          const pose = busPose(Math.min(t - 0.5, 3.6));
          A.bus.position.set(pose.x, 0, pose.z); A.bus.rotation.y = pose.yaw; A.body.rotation.z = pose.roll; A.body.position.y = pose.y;
          if (cut.boom >= 0) { A.body.scale.x = 0.45; A.body.position.y = 0.7; }   // tras la explosión queda bajo: se ve a Beto por encima
        }
        // ---------- cámara ----------
        let look = [-3, 1.6, 130];
        const B = BETO_SPOT, alive = (cut.vic || []).filter((v) => !v.dead);
        if (t >= 0.9 && t < 2.9) { const pose = busPose(Math.min(t - 0.5, 3.6)); look = [pose.x, 1.5, pose.z]; }
        else if (t >= 2.9 && t < 3.8 && b) look = [b.g.position.x, b.g.position.y + 1.2, b.g.position.z];
        else if (t >= 3.8 && t < 7.6) look = [WRECK.x, 1.7, WRECK.z];
        else if (t >= 7.6 && t < 9.0) look = [WRECK.x, 5.0, WRECK.z];                                   // despertamos mirando el cielo y el humo
        else if (t >= 9.0 && t < 25.0) look = [B.x, cut.up ? 0.55 : 0.3, B.z];                          // Beto atrapado
        else if (t >= 25.0 && t < 27.0) look = [WRECK.x, 2.4, WRECK.z];                                 // explota el bus
        else if (t >= 27.0 && t < 29.8) look = [-12.5, 2.6, 163.5];                                     // la farmacia destruida
        else if (t >= 29.8 && t < 39.0) {                                                              // los vecinos y las sombras, del otro lado del fuego
          const m = alive.length ? alive.reduce((a, v) => [a[0] + v.g.position.x / alive.length, a[1] + v.g.position.z / alive.length], [0, 0]) : [-3, 177];
          look = [m[0], 1.4, m[1]];
        }
        else if (t >= 39.0) look = [B.x, 1.6 + (cut.lev && b && b.g.visible ? Math.max(0, b.g.position.y) * 0.85 : 0), B.z];
        const tgtY = t < 4.1 ? 1.65 : (t < 10.0 ? 0.32 : 1.62);                                        // en el piso hasta que nos levantamos
        const rate = (t >= 4.1 && t < 4.7) ? 9 : (t >= 10.0 && t < 12 ? 1.8 : 1.5);
        cut.camY += (tgtY - cut.camY) * Math.min(1, dt * rate);
        camLook(look[0], look[1], look[2], t < 0.9 ? 2.5 : (t >= 4.1 && t < 9 ? 1.6 : 5), dt);
        cut.roll *= Math.max(0, 1 - dt * 2.2);
        if (t >= 4.1 && t < 10.0) cut.roll = (t < 4.7 ? Math.min(0.55, (t - 4.1) * 1.4) : 0.55) + Math.sin(t * 1.3) * 0.04;     // tirados de costado
        applyCam();
      }
      if (phase === 'runCar') runTick(nowT, p, dt);
      if (phase === 'busEnd') endTick(nowT, dt);
    }

    // ============================================================
    //  v76 · FINAL DE LA FARMACIA
    //  Beto herido → sombras → una sombra nace de Beto → PERSECUCIÓN JUGABLE hasta el carro de Benja → giro y huida → «CONTINUARÁ».
    //  Si una sombra alcanza a Fede no hay pantalla de derrota con recarga: se reinicia la carrera desde la farmacia (sin límite).
    // ============================================================
    function shadowHome(s, i) { s.g.position.set(-12 + (i % 6) * 2.4, 0, 172 + (i % 3) * 3); s.script = null; s.speed = 0; }
    function faceTo(x, z) {
      const dx = x - player.pos.x, dz = z - player.pos.z;
      player.yaw = Math.atan2(-dx, -dz); player.pitch = 0; if (cut) { cut.yaw = player.yaw; cut.pitch = 0; }
      G.camera.rotation.set(0, player.yaw, 0); G.camera.rotation.order = 'YXZ';
    }
    function startRun() {
      if (phase !== 'busCut') return; phase = 'runCar'; window.__CUTSCENE = false; window.PHONE_IS_OPEN = false;
      setBars(false); G.camera.rotation.z = 0; cut.roll = 0; camRestoreNpcs();
      cut.rt = 0; cut.carState = 0; cut.lastChase = 0; cut.chaseOn = false; cut.caught = false; cut.chaser = (cut.betoShadow && cut.betoShadow.g.parent) ? cut.betoShadow : null;   // v156: la sombra que nació de Beto es la que persigue a Fede
      cut.lastScream = 0; cut.wp = 0; cut.pack2 = false; cut.pack3 = false; cut.liars = null;
      if (window.INV && window.INV.state.hasGun) window.INV.select('gun');   // v118: en la huida Fede ya lleva la pistola en la mano
      window.__CHASE_GUIDE = { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };   // v154: la flecha marca directo el carro (sin «bajá», «doblá», «seguí»)
      faceTo(CHASE_ROUTE[0].x, CHASE_ROUTE[0].z);
      const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) { ro.frozen = false; ro.nonBlocking = true; ro.setExpression('scared'); startFollow(ro, 0.9); }   // Rosa corre detrás de Fede (v85: nunca tapa el paso)
      objectiveSet('¡Corré al carro de Benja! Está marcado en pantalla. Mantené {run} (podés disparar). Desconfiá de quien te llame.');
    }
    // una sombra alcanzó a Fede: corte a negro y se vuelve a empezar la carrera (sin recargar el juego)
    function chaseCaught() {
      if (cut.caught || phase !== 'runCar') return; cut.caught = true;
      tone(80, 1.0, .12, 'sawtooth'); scream();
      window.__CUTSCENE = true; window.PHONE_IS_OPEN = true;
      fadeEl.style.transition = 'opacity .6s'; fadeEl.style.opacity = 1;
      setTimeout(() => {
        if (phase !== 'runCar') return;
        player.pos.set(-11.4, 0, 159.8); player.vel.set(0, 0, 0); faceTo(CHASE_ROUTE[0].x, CHASE_ROUTE[0].z);
        liarsReset();
        cut.shadows.forEach((s, i) => { s.fakeBeto = false; s._tg = null; s._side = undefined; s.detourGone = 0; s.rear = false; s.detourT = 0; if (s.liar) { s.g.position.set(999, 0, 0); s.script = null; s.frozen = true; } else if (s.pack2) { s.g.position.set(999, 0, 0); s.script = null; s.frozen = true; } else shadowHome(s, i); });
        const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) { ro.script = null; ro.g.position.set(-10.2, 0, 158.9); }
        if (cut.fake) { cut.fake.g.visible = false; vanish(cut.fake); cut.fake = null; }   // «Beto?» vuelve a esperar en la esquina
        if (window.VITALS) { VITALS.hp = 100; VITALS.st = 100; VITALS.exhausted = false; }
        cut.rt = 0; cut.chaseOn = false; cut.lastChase = 0; cut.chaser = null; cut.wp = 0; cut.pack2 = false; cut.pack3 = false; cut.fakeRevealed = false; cut.carState = 0;
        busAssets.car.visible = false;
        window.__CHASE_GUIDE = { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };
        objectiveSet('Te alcanzaron… ¡otra vez! Corré al carro de Benja (está marcado en pantalla).');
        fadeEl.style.transition = 'opacity .8s'; fadeEl.style.opacity = 0;
        window.__CUTSCENE = false; window.PHONE_IS_OPEN = false; cut.caught = false;
      }, 900);
    }
    // una sombra toma la apariencia de Don Beto (con su mismo aspecto, herido, pidiendo ayuda) para engañar a Fede.
    // Se llama «Beto?» (no «Don Beto»): no se confunde con el original, que ya se llevaron. Espera a un lado del recorrido:
    // si Fede pasa de largo, se revela y lo persigue por detrás; si se acerca a menos de 3 m para ayudarlo, se abalanza (ese es el engaño).
    function spawnFakeBeto(p) {
      const x = FAKE_POS.x, z = FAKE_POS.z;
      const f = new NPC(G.scene, { name: 'Beto?', x, z, yaw: 0, turn: false, expr: 'worried', skin: 0xe0a074, badge: 'ENCARGADO', shirt: 0xf4f4f4, pants: 0x2b3a67, tie: 0x1f8f4e, hair: 'flat', hairColor: 0x666666, glasses: true, sub: '#c9f7d6', lines: [] });
      npcs.push(f); f.frozen = true; f.nonBlocking = true; f.g.rotation.order = 'YXZ';
      f.g.rotation.y = Math.atan2(p.x - x, p.z - z);
      cut.fake = f; cut.fakeT = cut.rt; cut.fakeRevealed = false;
      say('DON BETO', '¡FEDE! ¡Acá! ¡Estoy bien! ¡Ayudame!', 2600, '#ffd6a5'); tone(330, .3, .06, 'sine');
    }
    function revealFakeBeto(p) {
      const f = cut.fake; if (!f || cut.fakeRevealed) return; cut.fakeRevealed = true; cut.revealT = cut.rt;
      const x = f.g.position.x, z = f.g.position.z;
      f.g.visible = false; vanish(f);
      const sh = Characters.makeShadow(G.scene, npcs, x, z); sh.fakeBeto = true; sh.frozen = false; cut.shadows.push(sh);
      tone(90, 1.2, .12, 'sawtooth'); scream();
      say('FEDE', '¡Ese NO es Beto! ¡Es una sombra!', 2400, '#e6d3ff');
      objectiveSet('¡Esa sombra tomó la forma de Beto! ¡No pares: seguí corriendo hacia el carro!');
    }
    // segundo grupo de sombras: salen de la avenida cuando Fede ya dobló por la calle
    function spawnPack2() {
      cut.pack2 = true; tone(70, 1.4, .1, 'sawtooth'); scream();
      say('FEDE', '¡Más sombras! ¡No mires atrás!', 2000, '#e6d3ff');
      if (!cut.pack2List) {
        cut.pack2List = [];
        for (let i = 0; i < 4; i++) { const s = Characters.makeShadow(G.scene, npcs, -6 + i * 1.2, 148 + (i % 2) * 1.5); s.pack2 = true; cut.pack2List.push(s); cut.shadows.push(s); }
      }
      cut.pack2List.forEach((s, i) => { s.g.position.set(-6 + i * 1.2, 0, 148 + (i % 2) * 1.5); s.frozen = false; s.script = null; });
    }
    // v119 · tercera manada: salen de la oscuridad de la calle, por detrás, cuando Fede ya va por la mitad del recorrido
    function spawnPack3(p) {
      cut.pack3 = true; tone(60, 1.6, .1, 'sawtooth'); scream();
      say('FEDE', '¡Otra manada! ¡No pares, no pares!', 2400, '#e6d3ff');
      if (!cut.pack3List) { cut.pack3List = []; for (let i = 0; i < 5; i++) { const s = Characters.makeShadow(G.scene, npcs, 999, 0); s.pack2 = true; cut.pack3List.push(s); cut.shadows.push(s); } }
      cut.pack3List.forEach((s, i) => { s.g.position.set(Math.max(-60, p.x - 26 - i * 1.4), 0, 139.5 + ((i % 3) - 1) * 1.6); s.frozen = false; s.script = null; });
    }
    // v155 · SOLO UNA SOMBRA persigue a Fede (cut.chaser); las demás van por los NPC (vecinos) que haya cerca y los matan
    const HUNT_SKIP = ['Sombra', 'Cuerpo', 'Beto?', 'Doña Rosa', 'Don Beto', 'Desconocido'];
    function huntNpc(s, i) {
      let tg = s._tg && !s._tg.dead && s._tg.g.parent && s._tg.g.position.x < 500 ? s._tg : null;
      if (!tg) {
        let bd = 70;
        npcs.forEach((n) => {
          if (!n.g.parent || n.dead || n._eng || n._gone || n.g.visible === false || n.g.position.x > 500 || HUNT_SKIP.includes(n.name)) return;
          const d = Math.hypot(n.g.position.x - s.g.position.x, n.g.position.z - s.g.position.z); if (d < bd) { bd = d; tg = n; }
        });
        s._tg = tg;
      }
      s.frozen = false;
      if (!tg) { s.attacking = false; return; }
      const d = Math.hypot(tg.g.position.x - s.g.position.x, tg.g.position.z - s.g.position.z);
      s.attacking = d < 2.6;
      if (d < 1.15) { if (tg.vi === undefined) tg.vi = i; killVictim(tg, s); s._tg = null; }
      else s.goTo(tg.g.position.x, tg.g.position.z, 4.6);
    }
    function runTick(nowT, p, dt) {
      const A = busAssets, car = A.car;
      cut.shake = 0; if (cut.caught) return;
      cut.rt += dt;   // reloj propio: se detiene con la pausa
      if (window.VITALS) { VITALS.st = 100; VITALS.exhausted = false; }   // adrenalina: sin límite de energía durante la huida (el recorrido es largo)
      // --- avance por el recorrido (la flecha guía apunta al siguiente punto) ---
      while (cut.wp < CHASE_ROUTE.length - 1 && Math.hypot(p.x - CHASE_ROUTE[cut.wp].x, p.z - CHASE_ROUTE[cut.wp].z) < 4.5) cut.wp++;
      const w = CHASE_ROUTE[cut.wp];
      window.__CHASE_GUIDE = { x: CAR_STOP.x, z: CAR_STOP.z, label: 'HUYE' };   // v154: siempre el punto exacto del carro (CHASE_ROUTE solo sirve para saber cuánto avanzó Fede)
      // --- sombras (v154): LE TIENEN MIEDO AL FUEGO, no cruzan el muro de llamas: se quedan del otro lado, rodean por otra calle (desaparecen en la oscuridad) y salen más tarde por detrás de Fede ---
      if (cut.rt > 1.8 && !cut.chaseOn) {
        cut.chaseOn = true; scream();
        say('FEDE', '¡Vienen! ¡CORRÉ!', 2200, '#e6d3ff');
      }
      if (nowT - cut.lastChase > 250) {
        cut.lastChase = nowT;
        const canChase = (s) => s.g.parent && s.g.position.x < 500 && !s.stay && !s.detourGone && (s.fakeBeto || s.pack2 || s.rear || s.liar || s._side === 'S');
        if (!cut.chaser || !canChase(cut.chaser)) {   // la que ya salió del otro lado del fuego y está más cerca de Fede
          let bd = 1e9, nc = null;
          cut.shadows.forEach((s) => { if (!canChase(s)) return; const d = Math.hypot(p.x - s.g.position.x, p.z - s.g.position.z); if (d < bd) { bd = d; nc = s; } });
          cut.chaser = nc;
        }
        cut.shadows.forEach((s, i) => {
          if (s.detourGone) {   // v154: rodeando por otra calle; vuelve a salir por la avenida, detrás de Fede
            if (cut.wp >= 2 && cut.rt - s.detourGone > 5 + (i % 6) * 0.5) { s.detourGone = 0; s.rear = true; s.detourT = 0; s.g.position.set(-8 + (i % 6) * 1.6, 0, 150 + (i % 3) * 1.4); s.script = null; s.frozen = false; }
            return;
          }
          if (!s.g.parent || s.g.position.x > 500 || s.stay) return; if (performance.now() < (s._stunUntil || 0)) return;   // v118: aturdida (la delataron apuntándole)   // las abatidas a tiros (vanish → x=999) no se reviven · v117: las que se quedan con los cuerpos no persiguen
          if (!s.fakeBeto && !s.pack2 && !s.liar && !s.rear && s !== cut.chaser) {
            if (s._side === undefined) s._side = s.g.position.z > 164.4 ? 'N' : 'S';   // v156: de qué lado del fuego está
            s.frozen = false; s.attacking = false;
            if (s._side === 'S') {   // los que rodeaban a Beto (del lado de Fede): van por los NPC; si no hay ninguno se esfuman y rodean por otra calle
              if (!cut.chaseOn) return;
              huntNpc(s, i);
              if (!s._tg) { s.script = null; s.speed = 0; s.g.position.set(999, 0, 0); s.frozen = true; s.detourGone = cut.rt; }
              return;
            }
            if (!cut.chaseOn || cut.rt < 1.8 + i * 0.22) { s.goTo(Math.max(-11, Math.min(12, p.x + (i % 4 - 1.5) * 2.2)), 169.8 + (i % 3) * 1.1, 2.2); }   // miran a Fede desde el borde del fuego
            else {   // no cruzan: se van por el costado (otra calle) y desaparecen en la oscuridad
              const ex = (i % 2 ? 1 : -1) * 13.2;
              if (!s.detourT) s.detourT = cut.rt;
              if (cut.rt - s.detourT > 3.5 || Math.hypot(ex - s.g.position.x, s.g.position.z - 176) < 2.2) { s.script = null; s.speed = 0; s.g.position.set(999, 0, 0); s.frozen = true; s.detourGone = cut.rt; }
              else s.goTo(ex, 176, 4.4);
            }
            if (s.g.position.z < 166.6 && s.g.position.x > -14 && s.g.position.x < 14.6) s.g.position.z = 166.6;   // el muro de fuego no se cruza
            return;
          }
          if (s !== cut.chaser) { huntNpc(s, i); return; }   // v155: solo una persigue a Fede
          if (!cut.chaseOn) { s.frozen = false; return; }
          s.frozen = false;
          const d = Math.hypot(p.x - s.g.position.x, p.z - s.g.position.z);
          const sp = s.liar ? Math.min(4.8, 4.2 + (cut.rt - (s.revealAt || cut.rt)) * 0.1) : s.fakeBeto ? Math.min(5.2, 4.4 + (cut.rt - cut.revealT) * 0.1) : (s.pack2 || s.rear) ? 4.8 : Math.min(4.9, 3.7 + (cut.rt - 1.8) * 0.12) * (0.92 + (i % 4) * 0.04);
          s.attacking = d < 3; s.goTo(p.x + ((i % 3) - 1) * 0.6, p.z + ((i % 2) ? 0.5 : -0.5), sp);
        });
        for (const s of cut.shadows) if (s === cut.chaser && s.g.parent && s.g.position.x < 500 && !s.stay && !s.frozen && performance.now() >= (s._stunUntil || 0) && cut.chaseOn && Math.hypot(s.g.position.x - p.x, s.g.position.z - p.z) < 0.95) { chaseCaught(); return; }
      }
      if (cut.chaseOn && cut.rt - cut.lastScream > 6) { cut.lastScream = cut.rt; scream(); }
      // --- «Beto?» aparece cuando Fede dobla la esquina; se revela al pasar de largo o si Fede se acerca a menos de 3 m ---
      if (!cut.fake && !cut.fakeRevealed && cut.wp >= 2) spawnFakeBeto(p);
      if (cut.fake && !cut.fakeRevealed) {
        const f = cut.fake; f.arms[1].rotation.x = -2.5 + Math.sin(cut.rt * 6) * 0.3; f.arms[0].rotation.x = -0.6; f.g.rotation.x = 0.25; f.g.position.y = -0.08;
        f.g.rotation.y = Math.atan2(p.x - f.g.position.x, p.z - f.g.position.z);
        if (Math.hypot(p.x - f.g.position.x, p.z - f.g.position.z) < 3.0 || p.x > f.g.position.x + 1.5 || cut.rt - cut.fakeT > 12) revealFakeBeto(p);
      }
      if (!cut.pack2 && cut.wp >= 3) spawnPack2();
      if (!cut.pack3 && cut.wp >= 6) spawnPack3(p);
      liarsTick(p, dt);   // v118: vecinos que mienten (son sombras)
      // --- el carro de Benja entra por el extremo este de la calle y frena de cara a Fede ---
      if (cut.carState === 0 && cut.fakeRevealed && (p.x > 64 || cut.rt - cut.revealT > 16)) { cut.carState = 1; car.visible = true; car.position.set(CAR_FROM.x, 0, CAR_FROM.z); car.rotation.y = -Math.PI / 2; cut.carWarn = false; tone(440, .18, .1, 'square'); setTimeout(() => tone(440, .18, .1, 'square'), 260); }
      if (cut.carState === 1) {
        const d = car.position.x - CAR_STOP.x;
        if (d > 0.05) {
          const sp = Math.min(14, Math.sqrt(2 * 7 * d) + 0.8); car.position.x -= sp * dt;
          if (!cut.carWarn) {
            cut.carWarn = true;
            say('LAURA', '¡FEDE! ¡Acá! ¡Subí!', 2000, '#ffc2e0');
            setTimeout(() => { if (phase === 'runCar') say('BENJA', '¡PAPÁ! ¡CORRÉ!', 1800, '#bfe3ff'); }, 1500);
          }
        } else {
          cut.carState = 2; car.position.x = CAR_STOP.x; tone(300, .25, .08, 'sawtooth');
          objectiveSet('¡Llegó el carro de Benja! ¡Subí antes de que te alcancen!');
        }
      }
      // --- subir al carro ---
      if (cut.carState === 2 && Math.hypot(p.x - CAR_STOP.x, p.z - CAR_STOP.z) < 3.6) endBusScene();
    }
    function endBusScene() {
      if (phase !== 'runCar') return; phase = 'busEnd'; window.__CUTSCENE = true; window.PHONE_IS_OPEN = true; window.__ENDING = true;
      window.__CHASE_GUIDE = null; setBars(true); window.STORY_PROMPT = '';
      cut.endT = -0.5; cut.endEv = {}; cut.ride = false; cut.rideV = 0; cut.yawOff = 0; cut.lean = 0; cut.radio = false; cut.sndE = 0; cut.sndR = 0; cut.hidden = [];
      cut.shadows.forEach((s) => { s.script = null; s.speed = 0; s.attacking = false; }); liarsClear();
      objectiveSet('FIN');
      // corte a negro: Fede sube al asiento del acompañante y la cámara pasa a primera persona DENTRO del carro
      fadeEl.style.transition = 'opacity .35s'; fadeEl.style.opacity = 1;
      setTimeout(() => {
        if (phase !== 'busEnd') return;
        const car = busAssets.car; car.position.set(CAR_STOP.x, 0, CAR_STOP.z); car.rotation.y = -Math.PI / 2;
        car.traverse((o) => { const m = o.isMesh && o.material; if (m && (Array.isArray(m) ? m.some((q) => q.side === THREE.BackSide) : m.side === THREE.BackSide)) { o.visible = false; cut.hidden.push(o); } });   // los contornos negros se ven desde adentro: se ocultan
        G.camera.near = 0.05; G.camera.updateProjectionMatrix();
        // v125 · luz de cabina + faros: antes de noche no se veía el interior ni la calle
        if (!car.__endLights) {
          const dome = new THREE.PointLight(0xffe2b0, 1.15, 7, 2); dome.position.set(0, 1.75, 0.35); car.add(dome);
          const dash = new THREE.PointLight(0x9fe8ff, 0.5, 3, 2); dash.position.set(-0.2, 1.25, 0.95); car.add(dash);
          const hl = new THREE.SpotLight(0xfff0c8, 2.6, 48, 0.6, 0.65, 1); hl.position.set(0, 1.05, 2.7);
          const tg = new THREE.Object3D(); tg.position.set(0, 0.15, 28); car.add(hl); car.add(tg); hl.target = tg;
          const scr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.02), new THREE.MeshBasicMaterial({ color: 0x123a22 })); scr.position.set(-0.15, 1.17, 0.78); car.add(scr);   // pantalla verde de la radio (como la referencia)
          car.__endLights = [dome, dash, hl, tg, scr];
        }
        cut.ride = true; cut.yaw = Math.PI / 2; cut.pitch = -0.05; cut.camY = 1.55;
        fadeEl.style.transition = 'opacity .9s'; fadeEl.style.opacity = 0;
      }, 450);
    }
    function showFin() {
      fadeEl.style.pointerEvents = 'auto';
      fadeEl.innerHTML = '<div style="font:900 clamp(64px,16vw,200px) Impact,Arial Black,sans-serif;letter-spacing:.14em;color:#f4efe2;text-shadow:0 5px 0 #000">FIN</div>' +
        '<div style="margin-top:16px;font:700 clamp(12px,1.6vw,18px) Arial,sans-serif;opacity:.65;letter-spacing:.32em">REFUGIO YA · CAPÍTULO 1 · EL TRÉBOL</div>' +
        '<div style="margin-top:10px;font:600 clamp(11px,1.3vw,15px) Arial,sans-serif;opacity:.45;letter-spacing:.24em">GRACIAS POR JUGAR</div>';
    }
    function showEndButton() {
      const btn = document.createElement('button'); btn.textContent = 'VOLVER AL MENÚ';
      btn.style.cssText = 'margin-top:36px;pointer-events:auto;font:700 18px Arial,sans-serif;letter-spacing:3px;padding:12px 36px;background:#f4efe2;color:#000;border:3px solid #000;border-radius:6px;cursor:pointer;outline:3px solid #ffd84a;outline-offset:3px';
      fadeEl.appendChild(btn); try { btn.focus(); } catch (e) {}
      let done = false, iv = 0;
      const go = () => { if (done) return; done = true; clearInterval(iv); document.removeEventListener('keydown', onKey); location.reload(); };
      const onKey = (e) => { if (window.INPUT.uiKey(e)) return; if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); go(); } };
      btn.addEventListener('click', go); document.addEventListener('keydown', onKey);
      iv = setInterval(() => {   // mando: A / Menú (se limpia solo al salir)
        const gp = window.INPUT && window.INPUT.connectedPad(); if (!gp) return;
        const on = (i) => window.INPUT.padOn(gp, i);
        if (on(0) || on(9)) go();
      }, 120);
    }
    // cinemática final: Fede y Rosa suben, el carro gira y arranca; fundido a negro y «CONTINUARÁ»
    function endTick(nowT, dt) {
      // v119 · FINAL DEFINITIVO: Fede va de acompañante, primera persona, el carro recorre la calle despacio, hablan, suena la radio y se acaba (≈ 45 s)
      const car = busAssets.car, e = (cut.endT += dt), ev = (k, at, fn) => { if (e >= at && !cut.endEv[k]) { cut.endEv[k] = 1; fn(); } };
      const R = (txt, ms) => say('RADIO', txt, ms, '#9fe8ff');
      ev('rosa', 0.2, () => { const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) vanish(ro); });   // Rosa sube con Fede
      ev('go', 1.0, () => { cut.rideGo = true; tone(180, .5, .09, 'sawtooth'); setTimeout(() => tone(300, .9, .08, 'sawtooth'), 250); });
      ev('s1', 1.3, () => say('LAURA', '¡Cerrá la puerta! ¡Cerrala, Fede!', 1900, '#ffc2e0'));
      ev('s2', 3.3, () => say('FEDE', '¡Arranquen, arranquen! ¿Benja, estás bien?', 2300, '#e6d3ff'));
      ev('s3', 5.8, () => say('BENJA', 'Papá… tengo miedo.', 1800, '#bfe3ff'));
      ev('s4', 7.8, () => say('FEDE', 'Ya pasó, hijo. Ya pasó. Estamos juntos.', 2400, '#e6d3ff'));
      ev('s5', 10.6, () => say('LAURA', 'Fede… prendé la radio. A ver si dicen algo.', 2600, '#ffc2e0'));
      ev('on', 13.4, () => { cut.radio = true; tone(900, .05, .05, 'square'); });
      ev('r1', 14.6, () => R('…a todos los que puedan escucharnos… transmisión de emergencia…', 2800));
      ev('r2', 17.8, () => R('…las sombras no soportan la luz intensa. Manténganse en lugares iluminados. No salgan de noche…', 3600));
      ev('r3', 21.8, () => R('…El Trébol ha sido declarado zona perdida. Repetimos: zona perdida. Evacúen hacia el puente del norte…', 3600));
      ev('s6', 25.8, () => say('LAURA', '¿El puente? Eso queda a horas de acá…', 2200, '#ffc2e0'));
      ev('s7', 28.3, () => say('FEDE', 'Vamos a llegar. Te lo prometo.', 2000, '#e6d3ff'));
      ev('r4', 30.6, () => R('…si alguien nos escucha… no se detengan. No abran… no abr—', 2200));
      ev('off', 32.8, () => { cut.radio = false; tone(70, .8, .06, 'sawtooth'); });   // se corta la radio: silencio
      ev('s8', 33.6, () => say('BENJA', '¿Papá…? Se cortó.', 1800, '#bfe3ff'));
      ev('s9', 35.8, () => say('FEDE', '…Sí. Pero nos tenemos a nosotros.', 2600, '#e6d3ff'));
      ev('fade', 39.0, () => { fadeEl.style.transition = 'opacity 2.2s'; fadeEl.style.opacity = 1; });
      ev('fin', 42.0, () => showFin());
      ev('btn', 46.0, () => showEndButton());
      if (!cut.ride) return;
      const scr = car.__endLights && car.__endLights[4]; if (scr) scr.material.color.setHex(cut.radio ? (Math.random() < 0.3 ? 0x7dffb0 : 0x2fd070) : 0x123a22);   // la pantalla titila con la estática
      // --- marcha: arranca, va por la calle hacia el oeste y al final casi se detiene ---
      const tv = cut.rideGo ? (car.position.x > -150 ? 8.5 : 8.5 * Math.max(0.04, Math.min(1, (car.position.x + 192) / 42))) : 0;   // v131: la calle del carro mide ~300 m (antes ~150): frena al final de un tramo más largo
      cut.rideV += (tv - cut.rideV) * Math.min(1, dt * 1.4);
      const th = car.rotation.y; car.position.x = Math.max(-193, car.position.x + Math.sin(th) * cut.rideV * dt); car.position.z += Math.cos(th) * cut.rideV * dt;
      // --- cámara: asiento del acompañante (derecha), mira hacia adelante y gira la cabeza hacia quien habla ---
      cut.lean = (cut.lean || 0) + ((cut.yawOff < -1.5 ? 1 : 0) - (cut.lean || 0)) * Math.min(1, dt * 3);   // al mirar atrás se inclina hacia el pasillo para ver a Benja por encima del respaldo
      const lx = -0.42 + 0.30 * cut.lean, lz = 0.64, c = Math.cos(th), s = Math.sin(th), v = cut.rideV;
      player.pos.set(car.position.x + lx * c + lz * s, 0, car.position.z - lx * s + lz * c); player.vel.set(0, 0, 0);
      const look = e < 3.2 ? 0 : e < 7.6 ? -2.8 : e < 10.2 ? 0 : e < 13.2 ? 1.35 : e < 24.5 ? 0.05 : e < 27.5 ? 1.35 : e < 33 ? 0 : e < 34 ? -2.8 : 0;
      cut.yawOff += (look - cut.yawOff) * Math.min(1, dt * 2.6);
      const base = th + Math.PI + cut.yawOff + Math.sin(e * 0.7) * 0.012;
      cut.yaw += wrapA(base - cut.yaw) * Math.min(1, dt * 9);
      cut.pitch += ((Math.abs(cut.yawOff) > 1 ? -0.12 : -0.05) - cut.pitch) * Math.min(1, dt * 3);
      // v132: marcha SUAVE. Antes había ruido aleatorio en cada fotograma (shake) y un temblor rápido (sin 11 Hz): la cámara vibraba como con interferencias.
      // Ahora solo hay un balanceo lento de suspensión, proporcional a la velocidad, y nada de ruido.
      const vf = Math.min(1, v / 8.5);
      cut.camY = 1.55 + (Math.sin(e * 1.9) * 0.005 + Math.sin(e * 3.1 + 1.3) * 0.0025) * vf;
      cut.roll = Math.sin(e * 1.3) * 0.005 + Math.sin(e * 2.3 + 0.7) * 0.0025 * vf; cut.shake = 0;
      applyCam();
      // --- sonido: motor y estática de la radio ---
      cut.sndE -= dt; if (cut.sndE <= 0 && v > 0.3) { cut.sndE = 0.13; tone(52 + v * 5, 0.16, 0.03, 'sawtooth'); }
      cut.sndR -= dt; if (cut.sndR <= 0 && cut.radio) { cut.sndR = 0.06; tone(260 + Math.random() * 2600, 0.05, 0.016, 'square'); }
    }
    // ============================================================
    //  v117 · EL BUS NOS TUMBA · Beto atrapado · fuego · las sombras matan a todos
    //  Guion (tiempos en busTick, 04_explosion.js): choque → Fede y Beto salen volando → negro → Fede despierta aturdido (vista borrosa) →
    //  Beto está atrapado bajo un bloque de la farmacia → Fede intenta sacarlo y no puede → Beto le pide que se vaya → explota el bus →
    //  todo en llamas, la farmacia destruida → llegan las sombras y matan a los vecinos del otro lado del fuego → se llevan a Beto → algunas persiguen a Fede.
    // ============================================================
    const _gb = new THREE.Box3(), _gt = new THREE.Box3();
    // apoya en el piso una figura ya acostada (mide la pose armada y baja/sube hasta que lo más bajo toque y=0)
    function groundNpc(n) {
      const g = n.g; g.position.y = 0; g.updateMatrixWorld(true); _gb.makeEmpty();
      g.traverse((o) => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _gt.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _gb.union(_gt); } });
      if (isFinite(_gb.min.y)) g.position.y = -0.02 - _gb.min.y;
    }
    function clearBlur() { try { const c = G.renderer.domElement; c.style.transition = 'filter .3s'; c.style.filter = ''; } catch (e) {} }

    // Mientras la pantalla está en negro: Beto queda tirado bajo un bloque, aparecen los escombros y los focos de fuego de la farmacia destruida.
    function rigWreck() {
      const S = G.scene, B = BETO_SPOT, b = npcByName('Don Beto');
      const dx = player.pos.x - B.x, dz = player.pos.z - B.z, dl = Math.hypot(dx, dz) || 1, hx = dx / dl, hz = dz / dl;   // hacia dónde apunta su cabeza (hacia Fede)
      const heading = Math.atan2(-hx, -hz);
      cut.trapH = heading;
      const grp = new THREE.Group(); cut.wreck = grp; S.add(grp);
      const put = (m, x, y, z, rx, ry, rz) => { m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); grp.add(m); return m; };
      const cx = B.x - hx * 0.5, cz = B.z - hz * 0.5;                                               // sobre sus piernas
      put(Toon.box(1.35, 0.46, 1.2, 0x8f8b84, 0.02), cx, 0.32, cz, 0.02, heading + 0.18, 0.05);      // bloque de concreto
      put(Toon.box(0.28, 0.28, 2.7, 0x5b4733, 0.02), cx - hz * 0.45, 0.62, cz + hx * 0.45, 0.0, heading + 0.55, 0.28);   // viga caída
      put(Toon.box(2.1, 0.8, 0.12, 0x1b8a56, 0.02), cx + hx * 1.6 + hz * 0.9, 0.45, cz + hz * 1.6 - hx * 0.9, -0.9, heading + 1.1, 0.1);   // trozo del cartel de la farmacia
      put(Toon.box(0.1, 0.5, 0.16, 0xffffff, 0), cx + hx * 1.6 + hz * 0.9, 0.62, cz + hz * 1.6 - hx * 0.9, -0.9, heading + 1.1, 0.1);
      for (let i = 0; i < 14; i++) {                                                                  // escombros sueltos
        const a = i * 2.4, r = 0.9 + (i % 5) * 0.45;
        put(Toon.box(0.2 + (i % 3) * 0.14, 0.14 + (i % 2) * 0.1, 0.22 + (i % 4) * 0.08, i % 3 ? 0x9a948b : 0x8a4a3a, 0.01), B.x + Math.cos(a) * r, 0.1, B.z + Math.sin(a) * r, 0, a, 0);
      }
      for (let i = 0; i < 8; i++) put(Toon.box(0.5 + (i % 3) * 0.2, 0.25, 0.4, i % 2 ? 0x8f8b84 : 0x6b4a3a, 0.01), -12.3 + (i % 3) * 0.9, 0.12, 158.2 + i * 1.1, 0.1 * i, i, 0);   // montón al pie de la fachada
      // focos de fuego extra: fachada de la farmacia, escombros y borde de la calle
      cut.xf = [];
      [[-13.0, 0.3, 158.6, 0.95], [-13.0, 0.3, 162.2, 1.0], [-13.0, 0.3, 166.4, 0.95], [cx + hx * 1.2, 0.2, cz + hz * 1.2, 0.7], [-6.5, 0.2, 161.0, 0.9]]
        .forEach(([x, y, z, sc]) => cut.xf.push(busFire(x, y, z, sc, 'low')));   // v154: fachada, escombros y pegado al bus (fuego realista)
      if (b) {
        cut.trap = true; b.script = null; b.path = null; b.frozen = true; b.turn = false; b.panic = false; b.setExpression('scared');
        b.g.rotation.set(-Math.PI / 2, heading, 0, 'YXZ'); b.g.position.set(B.x - hx * 0.9, 0.36, B.z - hz * 0.9);
        groundNpc(b); cut.trapY = b.g.position.y; cut.trapPos = { x: b.g.position.x, z: b.g.position.z };
      }
      const ro = npcByName('Doña Rosa'); if (ro && ro.g.parent) ro.g.position.set(player.pos.x + 30, 0, player.pos.z - 30);   // Rosa no estorba la escena (ya no está con nosotros)
    }

    // Vecinos del otro lado del fuego (al norte del bus): son los que las sombras van a matar
    function spawnVictims() {
      const SKIN = [0xf0b090, 0xc98a62, 0xe0a074, 0xb9805a, 0x9a6a48], SHIRT = [0xc45a3a, 0x3a6aa8, 0x7a8a3a, 0xb89a3a, 0x8a4a8a, 0x4a8a7a, 0x555a66, 0xa8554a];
      const HAIR = ['short', 'long', 'bun', 'flat', 'ponytail', 'curly', 'short'];
      cut.vic = [];
      [[-9.2, 171.0], [-5.8, 174.2], [-2.2, 170.6], [2.6, 174.8], [6.4, 171.8], [9.0, 177.2], [-10.8, 178.4], [0.2, 181.0]].forEach(([x, z], i) => {
        const n = new NPC(G.scene, { name: 'Vecino', x, z, yaw: Math.PI, speed: 1.0, expr: 'scared', skin: SKIN[i % 5], shirt: SHIRT[(i * 3) % 8], pants: 0x3a3f4c, skirt: i % 3 === 0 ? 0x3a3a48 : undefined,
          hair: HAIR[i % 7], hairColor: [0x2a1c12, 0x1a1410, 0x6b4a2b, 0x4a3a2a][i % 4] });
        n.nonBlocking = true; n.turn = false; n.cullR = 1; n.setExpression('scared'); n.vi = i;
        const bu = n.update.bind(n);   // mientras esperan miran el fuego con las manos en la cabeza
        n.update = function (dt, t, pl) { bu(dt, t, pl); if (!this.dead && !this.script) { this.arms.forEach((a, j) => { a.rotation.x = -2.6 + Math.sin(t * 2 + this.vi + j) * 0.12; a.rotation.z = j ? 0.4 : -0.4; }); } };
        npcs.push(n); cut.vic.push(n);
      });
      cut.kills = 0;
    }
    const S_ADD = (m) => G.scene.add(m);
    const BLOOD_G = new THREE.CircleGeometry(1, 14); BLOOD_G.rotateX(-Math.PI / 2);
    function killVictim(v, s) {
      if (!v || v.dead) return; v.dead = true; v.name = 'Cuerpo'; cut.kills++;
      v.script = null; v.path = null; v.frozen = true; v.turn = false;
      scream(); tone(110, .35, .14, 'square'); setTimeout(() => tone(70, .5, .1, 'sawtooth'), 120);
      const up = v.vi % 2 === 0, hd = (v.vi * 1.7) % 6.28;
      v.g.rotation.set(up ? -Math.PI / 2 : Math.PI / 2, hd, 0, 'YXZ'); v.g.position.y = 0.36; v.setExpression('neutral');
      v.legs.forEach((l, k) => { l.rotation.x = k ? 0.1 : -0.12; l.rotation.z = k ? 0.12 : -0.2; });
      v.arms.forEach((a, k) => { a.rotation.x = k ? -0.6 : 0.2; a.rotation.z = k ? 0.8 : -0.6; });
      groundNpc(v);
      const m = new THREE.Mesh(BLOOD_G, new THREE.MeshBasicMaterial({ color: 0x7a1417, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.position.set(v.g.position.x, 0.02, v.g.position.z); m.scale.set(0.9, 1, 0.7); S_ADD(m);
      if (s) { s.attacking = true; s.script = null; s.speed = 0; s._feedT = cut.tt; }
    }

    // Llegan las sombras (desde el humo, al norte) y cazan a los vecinos uno por uno
    function startMassacre(list) {
      cut.hunters = cut.hunters || [];
      list.forEach(([x, z], i) => {
        const sh = Characters.makeShadow(G.scene, npcs, x, z); cut.shadows.push(sh); cut.hunters.push(sh); sh._gt = 0;
      });
      cut.mass = true; cut.massT0 = cut.tt; scream();
    }
    function massTick(t, nowT) {
      if (!cut.mass || !cut.vic) return;
      const alive = cut.vic.filter((v) => !v.dead);
      cut.hunters.forEach((s) => {
        if (s.stay || s.ringAng !== undefined) return;
        if (s._feedT && t - s._feedT < 1.4) return;               // se queda un instante sobre su víctima
        let tg = s._tg && !s._tg.dead ? s._tg : null;
        if (!tg) { let bd = 1e9; alive.forEach((v) => { const d = Math.hypot(v.g.position.x - s.g.position.x, v.g.position.z - s.g.position.z); if (d < bd) { bd = d; tg = v; } }); s._tg = tg; }
        if (!tg) { s.attacking = false; return; }
        const d = Math.hypot(tg.g.position.x - s.g.position.x, tg.g.position.z - s.g.position.z);
        s.attacking = d < 2.6;
        if (d < 1.15) killVictim(tg, s);
        else if (nowT - s._gt > 220) { s._gt = nowT; s.goTo(tg.g.position.x, tg.g.position.z, 5.6); }
      });
      // los vecinos huyen de la sombra más cercana (hasta que los alcanzan)
      if (nowT - (cut.vicT || 0) > 380) {
        cut.vicT = nowT;
        alive.forEach((v) => {
          let near = null, bd = 1e9; cut.hunters.forEach((s) => { const d = Math.hypot(v.g.position.x - s.g.position.x, v.g.position.z - s.g.position.z); if (d < bd) { bd = d; near = s; } });
          if (!near || bd > 16) return;
          const ax = v.g.position.x - near.g.position.x, az = v.g.position.z - near.g.position.z, al = Math.hypot(ax, az) || 1;
          v.frozen = false; v.setExpression('scared');
          v.goTo(Math.max(-11.5, Math.min(11.5, v.g.position.x + ax / al * 7)), Math.max(167, Math.min(190, v.g.position.z + az / al * 7)), 5.2);
        });
      }
      if (t > 38.0 && !cut.forceKill) { cut.forceKill = true; alive.forEach((v, i) => setTimeout(() => killVictim(v, cut.hunters[i % cut.hunters.length]), i * 260)); }   // los que quedan: no llegan
    }
    // pasada la matanza: dos sombras se quedan con los cuerpos y el resto va por Beto
    function toBeto() {
      let k = 0;
      cut.hunters.forEach((s, i) => {
        if (i < 2) { s.stay = true; s.script = null; s.attacking = false; return; }
        const ang = k * 2 * Math.PI / 6; k++; s.ringAng = ang; s.attacking = false;
        const tx = BETO_SPOT.x + Math.cos(ang) * 2.0, tz = BETO_SPOT.z + Math.sin(ang) * 2.0;
        setTimeout(() => { if (phase === 'busCut') s.goTo(tx, tz, 4.8, () => { s.speed = 0; }); }, i * 120);
      });
      cut.mass = false; scream();
    }
    // por cuadro: Beto tirado, llamas extra, caminata de Fede hasta Beto y retroceso, jadeo al tirar del bloque
    function wreckTick(t, dt, b) {
      if (cut.xf) cut.xf.forEach((f, i) => { const gr = Math.min(1, 0.3 + (t - 4.4) / 2.5); f.g.visible = true; f.g.scale.setScalar(gr); f.update(t + i * 0.9); });
      if (cut.trap && b) {
        b.g.rotation.set(-Math.PI / 2, cut.trapH, 0, 'YXZ'); b.g.position.set(cut.trapPos.x, cut.trapY + Math.sin(t * 2.4) * 0.012, cut.trapPos.z);
        b.legs[0].rotation.x = 0; b.legs[1].rotation.x = 0.05;
        b.arms[0].rotation.x = -1.4 + Math.sin(t * 3) * 0.25; b.arms[0].rotation.z = -0.3;     // estira el brazo pidiendo ayuda
        b.arms[1].rotation.x = -0.7 + Math.sin(t * 2.1) * 0.1; b.arms[1].rotation.z = 0.4;
        b.head.rotation.z = Math.sin(t * 1.6) * 0.18; b.head.rotation.x = Math.sin(t * 1.1) * 0.08;
      }
      const mv = cut.mv;   // movimiento de Fede { t0, dur, fx, fz, tx, tz }
      if (mv) { const u = Math.min(1, (t - mv.t0) / mv.dur), e = u * u * (3 - 2 * u); player.pos.x = mv.fx + (mv.tx - mv.fx) * e; player.pos.z = mv.fz + (mv.tz - mv.fz) * e; if (u >= 1) cut.mv = null; }
      if (cut.pull) {
        cut.shake = Math.max(cut.shake, 0.45 + 0.55 * Math.abs(Math.sin(t * 5.2)));
        if (t - (cut.pullTone || 0) > 0.55) { cut.pullTone = t; tone(95 + Math.random() * 40, .28, .06, 'sawtooth'); }
      }
    }
    // ============================================================
    //  v118 · NPC QUE MIENTEN = SOMBRAS (persecución final, después de que se llevan a Beto)
    //  Además del «Beto?» de siempre, dos «vecinos» al costado de la calle le piden ayuda o le dicen que NO vaya al carro.
    //  Son sombras con forma de persona. Se revelan y lo persiguen si Fede se acerca a menos de 3 m, si pasa de largo
    //  (lo siguen por la espalda) o a los 14 s. Con la pistola en la mano (tecla 3), apuntarles ~0,7 s los delata antes:
    //  salen aturdidas un instante. La flecha de la huida siempre dice la verdad.
    // ============================================================
    const LIARS = [
      { id: 'vecina', wp: 1, x: -2.0, z: 138.6, name: 'Vecina', say1: ['VECINA', '¡Por favor! ¡Mi nene quedó atrapado! ¡Ayúdenme!', '#ffc2e0'], say2: ['VECINA', '¡No me dejen acá! ¡Vengan!', '#ffc2e0'],
        look: { skin: 0xe9b58f, shirt: 0xc0568a, pants: 0x2b3a67, hair: 'long', hairColor: 0x3a2a20 }, kneel: true },
      { id: 'vecino', wp: 3, x: 27.0, z: 136.5, name: 'Vecino', say1: ['VECINO', '¡NO vayan al carro! ¡Es una trampa! ¡Por acá hay un refugio!', '#c9f7d6'], say2: ['VECINO', '¡Escúchenme! ¡Ese carro explota! ¡Vengan!', '#c9f7d6'],
        look: { skin: 0xc88b5a, shirt: 0x4a6a8a, pants: 0x3a3a3a, hair: 'short', hairColor: 0x222222 }, kneel: false },
    ];
    function spawnLiar(L) {
      const d = L.d, f = new NPC(G.scene, Object.assign({ name: d.name, x: d.x, z: d.z, yaw: 0, turn: false, expr: 'worried', sub: d.say1[2], lines: [] }, d.look));
      npcs.push(f); f.frozen = true; f.nonBlocking = true; f._eng = true; f.g.rotation.order = 'YXZ';
      f.g.rotation.y = Math.atan2(player.pos.x - d.x, player.pos.z - d.z);
      L.npc = f; L.t0 = cut.rt; L.sayAt = cut.rt + (d.id === 'vecino' ? 1.8 : 0.2); L.say2At = cut.rt + 6.5; L.minD = 99; L.aimT = 0;
    }
    function revealLiar(L, why) {
      if (L.revealed) return; L.revealed = true;
      const f = L.npc, x = f.g.position.x, z = f.g.position.z;
      f.g.visible = false; vanish(f);
      const sh = Characters.makeShadow(G.scene, npcs, x, z); sh.liar = true; sh.revealAt = cut.rt; sh.frozen = false; cut.shadows.push(sh); L.shadow = sh;
      if (why === 'aim') sh._stunUntil = performance.now() + 1400;   // delatada con el arma: queda aturdida un momento
      tone(90, 1.1, .12, 'sawtooth'); scream();
      say('FEDE', why === 'aim' ? '¡Lo sabía! ¡Eso NO es una persona!' : '¡Era una sombra! ¡No pares!', 2200, '#e6d3ff');
    }
    function liarsReset() {   // «te alcanzaron»: los que no se revelaron desaparecen y todo vuelve a empezar
      if (!cut || !cut.liars) return;
      cut.liars.forEach((L) => { if (L.npc && !L.revealed) { L.npc.g.visible = false; vanish(L.npc); } });
      cut.liars = null;
    }
    function liarsTick(p, dt) {
      if (!cut.liars) cut.liars = LIARS.map((d) => ({ d, npc: null, revealed: false }));
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      cut.liars.forEach((L) => {
        if (L.revealed) return;
        if (!L.npc) { if (cut.wp >= L.d.wp && cut.carState < 2) spawnLiar(L); return; }
        const f = L.npc, x = f.g.position.x, z = f.g.position.z, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
        f.arms[1].rotation.x = -2.5 + Math.sin(cut.rt * 6 + x) * 0.3; f.arms[0].rotation.x = L.d.kneel ? -2.2 + Math.sin(cut.rt * 5) * 0.25 : -0.6;
        f.g.rotation.x = L.d.kneel ? 0.35 : 0.15; f.g.position.y = L.d.kneel ? -0.3 : -0.04;
        f.g.rotation.y = Math.atan2(p.x - x, p.z - z);
        if (cut.rt >= L.sayAt && !L.said1) { L.said1 = true; say(L.d.say1[0], L.d.say1[1], 2800, L.d.say1[2]); tone(330, .3, .06, 'sine'); }
        if (cut.rt >= L.say2At && !L.said2) { L.said2 = true; say(L.d.say2[0], L.d.say2[1], 2200, L.d.say2[2]); }
        L.minD = Math.min(L.minD, d);
        // apuntarle con la pistola en la mano (tecla 3) lo delata antes de que ataque
        const cosA = d > 0.1 ? (dx * fx + dz * fz) / d : 0;
        if (window.__GUN_OUT && typeof SHOT !== 'undefined' && SHOT.aimK > 0.55 && d < 18 && cosA > 0.985) L.aimT += dt; else L.aimT = Math.max(0, L.aimT - dt);
        if (L.aimT > 0.7) return revealLiar(L, 'aim');
        if (d < 3.0 || (L.minD < 9 && d > L.minD + 2.5) || cut.rt - L.t0 > 14) revealLiar(L, 'trap');
      });
    }
    // fin de la escena: los que sigan sin revelarse se van
    function liarsClear() { if (cut && cut.liars) cut.liars.forEach((L) => { if (L.npc && !L.revealed) { L.npc.g.visible = false; vanish(L.npc); } }); }
    // ============================================================
    //  v157 · CHOQUE DEL BSU CONTRA LA FARMACIA + DERRUMBE + EXPLOSIÓN MEJORADA
    //  colCrash   → el bus revienta la fachada: escombros disparados, polvo, estruendo.
    //  colCollapse→ se cae un pedazo de la fachada y del cartel verde (1 = justo después del choque, 2 = tras despertar, 3 = con la explosión).
    //  colBoom    → onda de choque en el piso, chispas, más polvo y escombros del bus.
    //  Todo se crea una sola vez (colInit, al empezar la escena) y se reutiliza; colTick lo anima por cuadro.
    // ============================================================
    const COL = { ready: false, parts: [], dust: [], sparks: [], ring: null, ringT: -1 };
    const colR = (a, b) => a + Math.random() * (b - a);
    function colInit() {
      if (COL.ready) return; COL.ready = true;
      const S = G.scene, cols = [0x8f8b84, 0x9a948b, 0xa4503c, 0x7a3b2e, 0x6f747b, 0x0f4d33, 0x5b4733];   // concreto, ladrillo, viga, y trozos del cartel verde (índices 5, 12, 19…)
      for (let i = 0; i < 46; i++) {
        const sz = 0.18 + (i % 5) * 0.11, w = sz * (1 + (i % 3) * 0.5), h = sz * (0.8 + (i % 2) * 0.4), d = sz;
        const m = Toon.box(w, h, d, cols[i % cols.length], 0.012); m.visible = false; S.add(m);
        COL.parts.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), on: false, land: false, h: h / 2 });
      }
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x8d8780 : 0x5e5a55, transparent: true, opacity: 0, depthWrite: false }));
        m.visible = false; S.add(m); COL.dust.push({ m, on: false, t: 0, life: 1, v: new THREE.Vector3(), s0: 1, s1: 3, o: 0.5 });
      }
      for (let i = 0; i < 44; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffc040 : 0xff6a1a }));
        m.visible = false; S.add(m); COL.sparks.push({ m, on: false, t: 0, life: 1, v: new THREE.Vector3() });
      }
      const rg = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.25, 44), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      rg.rotation.x = -Math.PI / 2; rg.visible = false; S.add(rg); COL.ring = rg;
    }
    function colPick() {
      let q = COL.parts.find((p) => !p.on); if (q) return q;
      q = COL.parts.find((p) => p.land); return q || COL.parts[0];
    }
    // lanza n trozos desde una caja (x0..x1, y0..y1, z0..z1) con velocidades en rangos
    function colThrow(n, bx, by, bz, vx, vy, vz) {
      colInit();
      for (let i = 0; i < n; i++) {
        const q = colPick(), m = q.m; q.on = true; q.land = false; m.visible = true; m.scale.set(1, 1, 1);
        m.position.set(colR(bx[0], bx[1]), colR(by[0], by[1]), colR(bz[0], bz[1])); m.rotation.set(colR(0, 6), colR(0, 6), colR(0, 6));
        q.v.set(colR(vx[0], vx[1]), colR(vy[0], vy[1]), colR(vz[0], vz[1])); q.w.set(colR(-7, 7), colR(-7, 7), colR(-7, 7));
      }
    }
    function colDust(x, y, z, n, big) {
      colInit();
      for (let i = 0; i < n; i++) {
        const d = COL.dust.find((q) => !q.on); if (!d) return;
        d.on = true; d.t = 0; d.life = colR(1.5, 2.6) * (big ? 1.3 : 1); d.o = big ? 0.6 : 0.45; d.s0 = (big ? 0.9 : 0.5) * colR(0.8, 1.3); d.s1 = (big ? 4.2 : 2.4) * colR(0.8, 1.3);
        d.m.position.set(x + colR(-0.9, 0.9), y + colR(0, 0.6), z + colR(-1.2, 1.2)); d.v.set(colR(-0.4, 1.4), colR(0.5, 1.4), colR(-0.8, 0.8)); d.m.visible = true;
      }
    }
    function colSparks(x, y, z, n, sp) {
      colInit();
      for (let i = 0; i < n; i++) {
        const s = COL.sparks.find((q) => !q.on); if (!s) return;
        s.on = true; s.t = 0; s.life = colR(0.7, 1.6); s.m.visible = true; s.m.position.set(x, y, z);
        s.v.set(colR(-1, 1) * sp, colR(0.4, 1.3) * sp, colR(-1, 1) * sp);
      }
    }
    // el bus revienta la fachada de la farmacia
    function colCrash() {
      colInit();
      colThrow(18, [-13.6, -13.0], [0.5, 2.8], [160.6, 164.4], [0.8, 5.5], [1.5, 5.8], [-3.2, 3.2]);   // ladrillo y concreto salen disparados a la calle
      colThrow(6, [-14.4, -13.8], [0.5, 2.2], [160.6, 164.0], [-3.5, -0.5], [1.0, 4.0], [-2.5, 2.5]);    // y otros hacia adentro de la farmacia
      colDust(-13.2, 0.8, 162.4, 8, true); colSparks(-13.4, 1.2, 162.4, 22, 6);
      tone(46, 1.5, .22, 'sawtooth'); setTimeout(() => tone(110, .5, .14, 'square'), 90); setTimeout(() => tone(260, .25, .08, 'sawtooth'), 220);
    }
    // se cae un pedazo de la fachada y del cartel verde (k = 1, 2 o 3)
    function colCollapse(k) {
      colInit();
      const n = k === 1 ? 12 : (k === 2 ? 9 : 14);
      colThrow(n, [-13.8, -12.7], [3.3, 7.6], [158.4, 166.2], [0.2, 1.8], [-1.2, 0.4], [-1.2, 1.2]);
      if (k === 1) {   // el cartel verde se viene abajo en dos tablas grandes
        [5, 12].forEach((ix, j) => { const q = COL.parts[ix]; q.on = true; q.land = false; q.m.visible = true; q.m.scale.set(1.2, 0.5, 11); q.m.position.set(-13.0 + j * 0.3, 4.6 + j * 0.8, 160.8 + j * 3.2); q.m.rotation.set(0, 0, colR(-0.4, 0.4)); q.v.set(colR(0.6, 1.6), -0.5, colR(-0.6, 0.6)); q.w.set(colR(-0.6, 0.6), 0, colR(-1.4, 1.4)); });
      }
      setTimeout(() => { colDust(-13.0, 0.4, 160.2, 4, true); colDust(-13.0, 0.4, 164.2, 4, true); tone(40, 1.2, .2, 'sawtooth'); }, k === 1 ? 650 : 520);
      cut.shake = Math.max(cut.shake || 0, k === 1 ? 1.5 : 0.9);
      tone(55, 1.4, .17, 'sawtooth'); setTimeout(() => tone(140, .3, .1, 'square'), 180); setTimeout(() => tone(95, .35, .09, 'square'), 420);
    }
    // explosión del bus: onda de choque, chispas, polvo y trozos de chapa
    function colBoom() {
      colInit();
      COL.ringT = 0; COL.ring.visible = true; COL.ring.position.set(WRECK.x, 0.06, WRECK.z); COL.ring.scale.setScalar(1);
      colSparks(WRECK.x, 2.4, WRECK.z, 44, 11);
      colDust(WRECK.x, 0.8, WRECK.z, 10, true);
      colThrow(12, [WRECK.x - 3, WRECK.x + 3], [1.6, 2.6], [WRECK.z - 1.5, WRECK.z + 1.5], [-6, 6], [5, 12], [-8, 8]);
    }
    function colTick(t, dt) {
      if (!COL.ready) return;
      COL.parts.forEach((q) => {
        if (!q.on || q.land) return; const m = q.m;
        q.v.y -= 20 * dt; m.position.addScaledVector(q.v, dt); m.rotation.x += q.w.x * dt; m.rotation.y += q.w.y * dt; m.rotation.z += q.w.z * dt;
        const fl = 0.1 + q.h * m.scale.y;
        if (m.position.y <= fl && q.v.y < 0) {
          m.position.y = fl;
          if (q.v.y < -4) { q.v.y *= -0.26; q.v.x *= 0.55; q.v.z *= 0.55; q.w.multiplyScalar(0.5); colDust(m.position.x, 0.3, m.position.z, 1, false); }
          else { q.land = true; q.v.set(0, 0, 0); m.rotation.x = 0; m.rotation.z = 0; }
        }
      });
      COL.dust.forEach((d) => {
        if (!d.on) return; d.t += dt; const u = d.t / d.life;
        if (u >= 1) { d.on = false; d.m.visible = false; return; }
        d.m.position.addScaledVector(d.v, dt); d.m.scale.setScalar(d.s0 + (d.s1 - d.s0) * u); d.m.material.opacity = d.o * (1 - u) * Math.min(1, u * 9);
      });
      COL.sparks.forEach((s) => {
        if (!s.on) return; s.t += dt;
        if (s.t >= s.life) { s.on = false; s.m.visible = false; return; }
        s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.y < 0.05) { s.m.position.y = 0.05; s.v.set(0, 0, 0); }
        s.m.lookAt(s.m.position.x + s.v.x, s.m.position.y + s.v.y, s.m.position.z + s.v.z); s.m.scale.setScalar(1 - s.t / s.life * 0.7);
      });
      if (COL.ringT >= 0) {
        COL.ringT += dt; const u = Math.min(1, COL.ringT / 0.9);
        COL.ring.scale.setScalar(1 + 17 * (1 - Math.pow(1 - u, 2))); COL.ring.material.opacity = 0.75 * (1 - u);
        if (u >= 1) { COL.ring.visible = false; COL.ringT = -1; }
      }
    }
    // ============================================================
    //  v82 · PUNTOS DE CONTROL (guardar / continuar)
    //  El menú guarda cada 5 s y al pausar `window.STORY_CP` (punto + munición). «CONTINUAR» llama a `window.STORY_RESUME(cp)`, que deja el
    //  mundo como estaba en ese punto. Puntos: calle (salió de la bodega) → farmacia (rumbo a la farmacia) → medicina (jarabe conseguido).
    //  Antes de la calle no hay punto: se retoma desde el inicio del capítulo. Si el estado no se puede reconstruir, devuelve false y el
    //  juego sigue desde el inicio (nunca queda bloqueado).
    // ============================================================
    const CP_OF_PHASE = { street: 'calle', toPharmacy: 'farmacia', pharmacyTalk: 'farmacia', pharmacy: 'farmacia', medTaken: 'medicina', leavePharmacy: 'medicina', medDone: 'medicina', busCut: 'medicina', runCar: 'medicina', busEnd: 'medicina' };
    const CP_RANK = { calle: 1, farmacia: 2, medicina: 3 };
    let lastCp = null;
    Object.defineProperty(window, 'STORY_CP', {
      configurable: true,
      get: () => {
        const id = CP_OF_PHASE[phase];
        if (id && (!lastCp || CP_RANK[id] > CP_RANK[lastCp.id])) lastCp = { id, mag: GUN.mag, reserve: GUN.reserve };
        else if (id && lastCp) { lastCp.mag = GUN.mag; lastCp.reserve = GUN.reserve; }   // la munición se conserva
        return lastCp;
      },
    });
    function resumePlace(x, z, lookX, lookZ) {
      player.pos.set(x, 0, z); if (player.vel) player.vel.set(0, 0, 0);
      player.yaw = Math.atan2(-(lookX - x), -(lookZ - z)); player.pitch = 0;
    }
    window.STORY_RESUME = (cp) => {
      try {
        if (!cp || !CP_RANK[cp.id]) return false;
        // ---- base: el mundo tal como queda al salir de la bodega ----
        entered = true; chaosDone = true; streetContinuationStarted = true; alarmStarted = true;
        if (alarmTimer) { clearInterval(alarmTimer); alarmTimer = null; }
        if (NIGHT.pound) { clearInterval(NIGHT.pound); NIGHT.pound = 0; }
        NIGHT.fightOn = false; NIGHT.follow = true;
        window.__CUTSCENE = false; window.PHONE_IS_OPEN = false; phoneOpen = false; modal = null; window.STORY_PROMPT = '';
        RC.on = false; setBars(false); fadeEl.innerHTML = ''; fadeEl.style.opacity = 0; window.__VEIL_MUL = undefined;
        ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez', 'Doña Rosa'].map(npcByName).forEach((n) => { if (n && n.g.parent) vanish(n); });   // v114: Doña Rosa tampoco
        if (NIGHT.gun) { G.scene.remove(NIGHT.gun); NIGHT.gun = null; }
        NIGHT.gunTaken = true; window.__HAS_PISTOL = true; window.GAME.hasPistol = true; showGunHUD();
        if (typeof cp.mag === 'number') GUN.mag = Math.max(0, Math.min(GUN.magMax, cp.mag));
        if (typeof cp.reserve === 'number') GUN.reserve = Math.max(0, cp.reserve);
        gunHudSet(GUN.mag, GUN.reserve);
        setNoSignal(false); setFlash(false); streetFireAtmosphere();
        window.__STORY_MED_MESSAGE = 'Benja está peor y tiene fiebre. ¿Podés conseguir medicamentos? No encuentro los que tenemos. ❤️';
        if (window.PHONE_CHAT_RECEIVE) window.PHONE_CHAT_RECEIVE(window.__STORY_MED_MESSAGE, { reply: 'Tranquila, ya voy a conseguir los medicamentos. Aguantá un poco.', answer: 'Por favor apurate… Benja tiene mucha fiebre. Te quiero ❤️', t: '09:04', tAns: '09:05' }, '09:03');
        const beto = npcByName('Don Beto'), rosa = npcByName('Doña Rosa');
        const near = (n, dx, dz) => { if (n && n.g.parent) { n.script = null; n.path = null; n.frozen = false; n._pose = null; n.g.rotation.x = 0; n.g.position.set(player.pos.x + dx, 0, player.pos.z + dz); n.setExpression('worried'); } };
        // ---- según el punto ----
        if (cp.id === 'calle') {
          resumePlace(2.5, 44.0, 0, 160);
          near(beto, 1.4, -1.6); near(rosa, -1.2, -2.2);
          phase = 'street';
          objectiveSet('Andá a la FARMACIA (cartel verde) con Don Beto. Necesitamos medicamentos para Benja.');
          startFollow(beto, 0); startFollow(rosa, 0.9);
          spawnStreetPeople();
        } else if (cp.id === 'farmacia') {
          resumePlace(-3.0, 149.0, PH_DOOR.x, PH_DOOR.z);
          spawnStreetPeople();
          near(beto, 1.4, -1.6); near(rosa, -1.2, -2.2);
          phase = 'street'; startToPharmacy();                 // → 'toPharmacy' con su objetivo y el diálogo de Beto
          startFollow(beto, 0); startFollow(rosa, 0.9);
        } else {                                               // medicina: ya tiene el jarabe, está por salir de la farmacia
          resumePlace(-16.8, 159.6, -9, 159.6);
          near(beto, 1.3, 0.9); near(rosa, 1.1, -1.0);
          spawnStreetPeople(true);   // v107: solo heridos y muertos (los que corrían ya se fueron)
          hasMed = true; window.__HAS_MEDICINE = true; if (medBottle) medBottle.visible = false; if (medHalo) medHalo.visible = false;
          phase = 'leavePharmacy'; leaveT0 = performance.now();
          objectiveSet('Salí de la farmacia con Don Beto.');
          startFollow(rosa, 0.9);
        }
        lastCp = { id: cp.id, mag: GUN.mag, reserve: GUN.reserve };
        return true;
      } catch (err) { console.error('STORY_RESUME falló; se sigue desde el inicio', err); return false; }
    };
    // ============================================================
    //  v118 · INVENTARIO (en este capítulo Fede NO tiene mochila)
    //  Barra abajo al centro con 5 espacios:  1 MANO LIBRE · 2 LINTERNA · 3 PISTOLA · 4 y 5 BOLSILLOS (solo 2 cosas).
    //  Solo se lleva UNA cosa en la mano: elegir la pistola guarda la linterna y al revés.
    //  Teclas: 1-5 elegir · mantener TAB (o LB en el mando) = rueda estilo GTA V con pestañas ARMAS / OBJETOS (v119) · rueda del mouse o ◀ ▶ del mando cambiar · L linterna (enciende/apaga) · H, clic o RT comer.
    //  Cajas de comida en la bodega: [E] abrir y [E] tomar. Cada bolsillo guarda 1 cosa; hay más comida que bolsillos.
    // ============================================================
    const INV_ITEMS = {
      atun:     { name: 'Lata de atún',    ico: '🥫', prod: 'atun', col: 0x3b7dd8, hp: 20, st: 10, san: 0 },
      agua:     { name: 'Botella de agua', ico: '💧', prod: 'agua', col: 0x7fd0ff, hp: 0,  st: 45, san: 5 },
      galletas: { name: 'Galletas',        ico: '🍪', prod: 'galletitas', col: 0xd9a441, hp: 8,  st: 25, san: 8 },
      cereal:   { name: 'Barra de cereal', ico: '🍫', prod: 'cereal', col: 0x8e5a2b, hp: 5,  st: 30, san: 5 },
      botiquin: { name: 'Botiquín',        ico: '🩹', prod: '', col: 0xe8edf0, hp: 45, st: 5,  san: 5 },   // v121: se guarda en un bolsillo y se usa como la comida
      municion: { name: 'Munición 9 mm',   ico: '🔸', prod: '', col: 0xc9a227, ammo: 12 },                     // v121: va directo a la reserva de la pistola (no ocupa bolsillo)
      nota_mercado: { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'mercado' },
      nota_casa:    { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'casa' },
      nota_abuela:  { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'abuela' },
      nota_vieja:   { name: 'Nota', ico: '📄', prod: '', col: 0xf0e6c8, note: 'vieja' },
      pan:      { name: 'Pan de molde',    ico: '🍞', prod: 'pan', col: 0xf0d9a0, hp: 15, st: 15, san: 0 },
    };
    const INV_SLOTS = ['hand', 'torch', 'gun', 'p0', 'p1'];
    const INV = { sel: 'hand', pockets: [null, null], hasTorch: false, hasGun: false, show: false };
    // cajas de comida pegadas a los estantes de la bodega (no estorban el paso)
    const FOOD_CRATES = [
      { x: -6.85, z: 14.1, items: ['atun', 'galletas'] },
      { x: -6.85, z: 17.6, items: ['agua', 'cereal', 'pan'] },
      { x:  6.85, z: 15.0, items: ['agua', 'galletas'] },
      { x:  6.85, z: 18.0, items: ['atun', 'cereal'] },
    ];
    window.__GUN_OUT = false;

    // ---------- estado: qué lleva en la mano ----------
    function invCan(needActive) {
      if (!window.GAME_CTL || !window.GAME_CTL.isStarted() || window.__CUTSCENE || window.PHONE_IS_OPEN || window.__PAUSED) return false;
      if (window.MENU && window.MENU.isOpen && window.MENU.isOpen()) return false;
      return needActive === false ? true : !!player.isActive();
    }
    function invSelect(k) {
      INV.sel = k;
      window.__GUN_OUT = k === 'gun';
      { const pid = (k === 'p0' || k === 'p1') ? INV.pockets[+k[1]] : null; window.__INV_HOLD = pid ? INV_ITEMS[pid].prod : ''; }   // v119: el producto se ve en la mano de Fede
      if (k === 'torch') { if (!window.__FLASHLIGHT) setFlash(true); }
      else if (window.__FLASHLIGHT) setFlash(false);
      invRender();
    }
    function invPick(i) {
      const k = INV_SLOTS[i]; if (!k) return;
      if (k === 'torch' && !INV.hasTorch) return invMsg('Todavía no tenés linterna');
      if (k === 'gun' && !INV.hasGun) return invMsg('Todavía no tenés pistola');
      if ((k === 'p0' || k === 'p1') && !INV.pockets[+k[1]]) return invMsg('Bolsillo vacío · no hay mochila en este capítulo');
      invSelect(k); tone(1100, .03, .04, 'square');
    }
    function invAvail() { return INV_SLOTS.filter((k) => k === 'hand' || (k === 'torch' && INV.hasTorch) || (k === 'gun' && INV.hasGun) || ((k === 'p0' || k === 'p1') && INV.pockets[+k[1]])); }
    function invCycle(dir) { const a = invAvail(), i = a.indexOf(INV.sel); invSelect(a[(i + dir + a.length * 2) % a.length]); tone(1100, .03, .04, 'square'); }
    function invTorchKey() {   // L: con la linterna en la mano enciende/apaga; si no, la saca
      if (!INV.hasTorch) return;
      if (INV.sel === 'torch') { setFlash(!window.__FLASHLIGHT); invRender(); } else invSelect('torch');
    }

    // ---------- comer ----------
    function invUse() {
      const k = INV.sel; if (k !== 'p0' && k !== 'p1') return false;
      const id = INV.pockets[+k[1]]; if (!id) return false;
      const it = INV_ITEMS[id], V = window.VITALS;
      if (V && V.hp >= 99 && V.st >= 99 && V.san >= 99) { invMsg('No hace falta ahora'); return true; }
      if (V) { V.hp = Math.min(100, V.hp + it.hp); V.st = Math.min(100, V.st + it.st); V.san = Math.min(100, V.san + it.san); V.exhausted = V.exhausted && V.st <= 25; }
      INV.pockets[+k[1]] = null; tone(420, .09, .08, 'sine'); setTimeout(() => tone(520, .09, .07, 'sine'), 120);
      invMsg(it.ico + ' ' + it.name + ' · recuperaste fuerzas'); invSelect('hand'); return true;
    }

    // ---------- barra en pantalla ----------
    const invEl = (() => {
      const st = document.createElement('style');
      st.textContent = '#invBar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:44;display:none;flex-direction:column;align-items:center;gap:6px;pointer-events:none;font-family:Arial,sans-serif}' +
        '#invRow{display:flex;gap:8px}' +
        '.invSlot{position:relative;width:66px;height:66px;background:linear-gradient(160deg,rgba(18,20,26,.88),rgba(8,9,12,.88));border:2px solid #000;border-radius:10px;box-shadow:0 0 0 2px rgba(255,255,255,.12);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;transition:transform .12s}' +
        '.invSlot.off{opacity:.38}.invSlot.sel{border-color:#ffd84a;box-shadow:0 0 0 2px #ffd84a,0 0 14px rgba(255,216,74,.55);transform:translateY(-5px) scale(1.06)}' +
        '.invSlot.pk{border-style:dashed;border-color:#5b6272}.invSlot.pk.sel{border-style:solid;border-color:#ffd84a}' +
        '.invSlot b{position:absolute;top:3px;left:6px;font:800 11px Arial,sans-serif;color:#9aa0ac}.invSlot i{font-style:normal;font-size:26px;line-height:1}.invSlot span{font:700 9px Arial,sans-serif;letter-spacing:.5px;margin-top:4px;color:#d7dbe3;text-align:center;max-width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}' +
        '#invInfo{font:700 11px Arial,sans-serif;letter-spacing:2px;color:#c7ccd6;text-shadow:0 1px 2px #000}#invMsg{font:700 13px Arial,sans-serif;color:#ffe9a0;text-shadow:0 1px 3px #000;min-height:16px;opacity:0;transition:opacity .2s}';
      document.head.appendChild(st);
      const bar = document.createElement('div'); bar.id = 'invBar';
      bar.innerHTML = '<div id="invMsg"></div><div id="invRow"></div><div id="invInfo"></div>';
      document.body.appendChild(bar);
      const row = bar.querySelector('#invRow');
      INV_SLOTS.forEach((k, i) => { const d = document.createElement('div'); d.className = 'invSlot' + (i > 2 ? ' pk' : ''); d.addEventListener('click', () => { if (invCan(false)) invPick(i); }); row.appendChild(d); });
      return { bar, row, msg: bar.querySelector('#invMsg'), info: bar.querySelector('#invInfo'), sig: '' };
    })();
    let invMsgT = 0;
    function invMsg(t) { if (typeof notify === 'function') { try { notify(t, 2600); } catch (e) {} } invEl.msg.textContent = t; invEl.msg.style.opacity = 1; clearTimeout(invMsgT); invMsgT = setTimeout(() => { invEl.msg.style.opacity = 0; }, 2600); }
    function invRender() {
      const pad = window.INPUT && window.INPUT.device && window.INPUT.device() === 'pad';
      const sig = [INV.sel, INV.hasTorch, INV.hasGun, INV.pockets.join(','), window.__FLASHLIGHT ? 1 : 0, pad ? 1 : 0].join('|');
      if (sig === invEl.sig) return; invEl.sig = sig;
      const used = INV.pockets.filter(Boolean).length;
      [...invEl.row.children].forEach((d, i) => {
        const k = INV_SLOTS[i]; let ico = '', lab = '', off = false;
        if (k === 'hand') { ico = '✋'; lab = 'MANO LIBRE'; }
        else if (k === 'torch') { ico = '🔦'; lab = INV.hasTorch ? (INV.sel === 'torch' ? (window.__FLASHLIGHT ? 'ENCENDIDA' : 'APAGADA') : 'LINTERNA') : 'LINTERNA'; off = !INV.hasTorch; }
        else if (k === 'gun') { ico = '🔫'; lab = 'PISTOLA'; off = !INV.hasGun; }
        else { const id = INV.pockets[+k[1]]; if (id) { ico = INV_ITEMS[id].ico; lab = INV_ITEMS[id].name.toUpperCase(); } else { ico = '·'; lab = 'BOLSILLO'; off = true; } }
        d.className = 'invSlot' + (i > 2 ? ' pk' : '') + (off ? ' off' : '') + (INV.sel === k ? ' sel' : '');
        d.innerHTML = '<b>' + (i + 1) + '</b><i>' + ico + '</i><span>' + lab + '</span>';
      });
      const hold = (INV.sel === 'p0' || INV.sel === 'p1') ? (pad ? 'RT / ' : 'CLIC · H ') + 'COMER' : (pad ? '◀ ▶ CAMBIAR · ' + window.INPUT.padName(4) + ' RUEDA' : '1-5 · TAB RUEDA · L LINTERNA');
      invEl.info.textContent = 'BOLSILLOS ' + used + '/2 · SIN MOCHILA  ·  ' + hold;
    }

    // ---------- cajas de comida de la bodega ----------
    const foodCrates = FOOD_CRATES.concat(window.HOME_LOOT || []).map((c) => {
      const g = new THREE.Group(); g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.x < 0 ? Math.PI / 2 : -Math.PI / 2; G.scene.add(g);
      const body = Toon.box(0.62, 0.40, 0.46, 0xc9985a, 0.012); body.position.y = 0.2; g.add(body);
      const band = Toon.box(0.64, 0.11, 0.48, 0x1f8f4e, 0.008); band.position.y = 0.24; g.add(band);
      const flaps = [1, -1].map((sd) => {   // dos tapas con bisagra en los bordes largos
        const p = new THREE.Group(); p.position.set(0, 0.4, sd * 0.23);
        const f = Toon.box(0.62, 0.02, 0.23, 0xe8d3a6, 0.008); f.position.set(0, 0.01, -sd * 0.115); p.add(f); g.add(p); return { p, sd };
      });
      const inner = new THREE.Group(); inner.visible = false; g.add(inner);
      const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0x6cff9a, fog: false })); mark.position.y = 0.85; g.add(mark);   // rombo verde flotando: «acá hay algo»
      const crate = { c, g, flaps, inner, mark, items: c.items.slice(), opened: false, openK: 0 };
      world.colliders.push({ minX: c.x - 0.27, maxX: c.x + 0.27, minZ: c.z - 0.35, maxZ: c.z + 0.35, y0: c.y ? c.y - 0.1 : undefined, y1: (c.y || 0) + 0.9 });   // v129: con altura (cajas de pisos altos)
      return crate;
    });
    function crateFill(cr) {   // las cosas que quedan se ven adentro, en fila
      while (cr.inner.children.length) cr.inner.remove(cr.inner.children[0]);
      cr.items.forEach((id, i) => { const b = Toon.box(0.13, 0.15, 0.13, INV_ITEMS[id].col, 0.008); b.position.set(-0.17 + i * 0.17, 0.36, 0); cr.inner.add(b); });
    }
    function nearCrate() {
      const p = player.pos, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let best = null, bd = 1.7;
      foodCrates.forEach((cr) => { const dx = cr.c.x - p.x, dz = cr.c.z - p.z, d = Math.hypot(dx, dz); if (Math.abs((cr.c.y || 0) - (p.y || 0)) > 1.6) return; if (d < bd && (d < 0.9 || (dx * fx + dz * fz) / d > 0.3)) { best = cr; bd = d; } });
      return best;
    }
    function invFree() { return INV.pockets.findIndex((v) => !v); }
    function invInteract() {   // [E] sobre una caja de comida (la historia, el agarrar y las puertas tienen prioridad)
      if (!invCan() || window.STORY_PROMPT || player.held || player.target || player.doorTarget) return false;
      const cr = nearCrate(); if (!cr) return false;
      if (!cr.opened) { cr.opened = true; crateFill(cr); cr.inner.visible = true; INV.show = true; tone(240, .12, .1, 'square'); setTimeout(() => tone(320, .1, .06, 'square'), 90); invMsg('Caja abierta · ' + (cr.items.length ? 'hay ' + cr.items.length + ' cosas' : 'vacía')); invRender(); return true; }
      if (!cr.items.length) { invMsg('La caja está vacía'); return true; }
      { const nx = INV_ITEMS[cr.items[0]];   // v121: munición y notas no necesitan bolsillo
        if (nx.ammo) { cr.items.shift(); const g = (typeof GUN !== 'undefined') ? GUN : null; if (g) g.reserve += nx.ammo; crateFill(cr); tone(520, .06, .07, 'square'); setTimeout(() => tone(760, .06, .06, 'square'), 70); invMsg(nx.ico + ' +' + nx.ammo + ' balas' + (g ? ' · reserva ' + g.reserve : '')); return true; }
        if (nx.note) { cr.items.shift(); crateFill(cr); tone(380, .1, .05, 'sine'); const tx = (window.HOME_NOTES || {})[nx.note] || 'Una nota ilegible.'; say('NOTA', tx.replace(/^NOTA · /, ''), 7000, '#f0e6c8'); return true; } }
      const slot = invFree();
      if (slot < 0) { invMsg('Bolsillos llenos (2/2) · comé algo o dejá eso'); tone(300, .08, .06, 'sawtooth'); return true; }
      const id = cr.items.shift(); INV.pockets[slot] = id; crateFill(cr); INV.show = true; tone(700, .05, .07, 'square');
      invMsg(INV_ITEMS[id].ico + ' Guardaste: ' + INV_ITEMS[id].name + ' (bolsillo ' + (slot + 1) + ')'); invRender(); return true;
    }
    const _invPrevAction = player.doAction;
    player.doAction = function () { if (invInteract()) return; return _invPrevAction.apply(this, arguments); };

    // ---------- v119 · RUEDA DE INVENTARIO estilo GTA V (pestañas ARMAS / OBJETOS) ----------
    //  Mando:   mantener LB = abrir · stick (izq. o der.) = elegir · RB = cambiar de pestaña · soltar LB = equipar
    //  Teclado: mantener TAB = abrir · mouse = elegir · rueda del mouse = cambiar de pestaña · soltar TAB = equipar
    //  8 casillas alrededor del centro; las vacías (o lo que todavía no tenés) se ven grises y no se pueden elegir.
    const WHEEL_POS = [[0, -173], [145, -107], [182, 0], [145, 107], [0, 173], [-145, 107], [-182, 0], [-145, -107]];   // arriba, y en sentido horario
    const WHEEL_TABS = [
      { id: 'weapons', name: 'ARMAS',   tint: '#39e6d0', slots: ['gun', null, 'hand', null, null, null, null, 'torch'] },
      { id: 'items',   name: 'OBJETOS', tint: '#ff9a3c', slots: ['p0', 'p1', null, null, null, null, null, null] },
    ];
    const invW = (() => {
      const st = document.createElement('style');
      st.textContent = '#invWheel{position:fixed;inset:0;z-index:60;display:none;background:rgba(4,5,8,.66);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);pointer-events:none;font-family:Arial,sans-serif;color:#fff}' +
        '#invWheel .wt{position:absolute;left:50%;top:34px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:5px}' +
        '#invWheel .wk{font:800 12px Arial,sans-serif;letter-spacing:1px;padding:1px 7px;border:1px solid rgba(255,255,255,.7);border-radius:4px;color:#fff;background:rgba(0,0,0,.4)}' +
        '#invWheel .wr{display:flex;gap:4px}#invWheel .wtab{font:800 15px Arial,sans-serif;letter-spacing:1px;padding:5px 14px;color:#cfd3dc;background:rgba(0,0,0,.4);border-bottom:3px solid transparent}' +
        '#invWheel .wtab.on{background:#f2f2f2;color:#111;border-bottom-color:#f2f2f2}' +
        '#invWheel .wc{position:absolute;left:50%;top:50%;width:0;height:0;transform:scale(var(--k,1))}' +
        '#invWheel .ws{position:absolute;width:118px;height:76px;margin:-38px 0 0 -59px;box-sizing:border-box;background:rgba(24,26,32,.84);border:2px solid #000;display:flex;align-items:center;justify-content:center;overflow:hidden;transition:transform .08s}' +
        '#invWheel .ws.empty{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.07)}' +
        '#invWheel .ws i{font-style:normal;font-size:34px;line-height:1;margin-top:-8px}' +
        '#invWheel .ws u{position:absolute;left:0;right:0;bottom:0;height:30px;background:linear-gradient(0deg,var(--tint,#39e6d0),transparent);opacity:.5;text-decoration:none}' +
        '#invWheel .ws em{position:absolute;left:0;right:0;bottom:4px;text-align:center;font:700 14px Arial,sans-serif;font-style:normal;letter-spacing:1px;text-shadow:0 1px 2px #000}' +
        '#invWheel .ws.eq:after{content:"";position:absolute;top:6px;right:6px;width:9px;height:9px;border-radius:50%;background:#ffd84a;box-shadow:0 0 8px #ffd84a}' +
        '#invWheel .ws.cur{border-color:#fff;box-shadow:0 0 0 2px #fff,0 0 22px rgba(255,255,255,.5);transform:scale(1.08);z-index:2}' +
        '#invWheel .wm{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap}' +
        '#invWheel .wm b{display:block;font:800 19px Arial,sans-serif;letter-spacing:2px;text-shadow:0 2px 4px #000}#invWheel .wm span{display:block;margin-top:4px;font:700 12px Arial,sans-serif;letter-spacing:2px;color:#b9c0cc}' +
        '#invWheel .wh{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);font:700 12px Arial,sans-serif;letter-spacing:2px;color:#aab1be;text-shadow:0 1px 3px #000;white-space:nowrap}';
      document.head.appendChild(st);
      const root = document.createElement('div'); root.id = 'invWheel';
      root.innerHTML = '<div class="wt"><div class="wk"></div><div class="wr"></div></div><div class="wc"><div class="wm"><b></b><span></span></div></div><div class="wh"></div>';
      document.body.appendChild(root);
      const c = root.querySelector('.wc'), tabs = WHEEL_TABS.map((t) => { const d = document.createElement('div'); d.className = 'wtab'; d.textContent = t.name; root.querySelector('.wr').appendChild(d); return d; });
      const slots = WHEEL_POS.map((p) => { const d = document.createElement('div'); d.className = 'ws empty'; d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; c.appendChild(d); return d; });
      return { root, c, tabs, slots, key: root.querySelector('.wk'), title: root.querySelector('.wm b'), sub: root.querySelector('.wm span'), hint: root.querySelector('.wh'), on: false, src: '', tab: 0, vx: 0, vy: 0, hover: -1 };
    })();
    function invSlotInfo(k) {
      if (k === 'hand') return { ico: '✋', lab: 'MANO LIBRE', sub: 'GUARDAR LO QUE LLEVÁS', off: false };
      if (k === 'torch') return { ico: '🔦', lab: 'LINTERNA', sub: INV.hasTorch ? (window.__FLASHLIGHT ? 'ENCENDIDA' : 'APAGADA') : '', off: !INV.hasTorch };
      if (k === 'gun') { const g = (typeof GUN !== 'undefined') ? GUN : null; return { ico: '🔫', lab: 'PISTOLA 9 MM', sub: (INV.hasGun && g) ? 'CARGADOR ' + g.mag + ' · RESERVA ' + g.reserve : '', badge: (INV.hasGun && g) ? g.mag + ' ' + g.reserve : '', off: !INV.hasGun }; }
      const id = INV.pockets[+k[1]]; if (!id) return { ico: '', lab: 'BOLSILLO VACÍO', sub: '', off: true };
      const it = INV_ITEMS[id], fx = [it.hp ? '+' + it.hp + ' VIDA' : '', it.st ? '+' + it.st + ' ENERGÍA' : '', it.san ? '+' + it.san + ' CORDURA' : ''].filter(Boolean).join(' · ');
      return { ico: it.ico, lab: it.name.toUpperCase(), sub: fx, off: false };
    }
    function invHasAny() { return INV.hasTorch || INV.hasGun || INV.pockets.some(Boolean); }
    function invWheelOk(i) { const k = WHEEL_TABS[invW.tab].slots[i]; return !!k && !invSlotInfo(k).off; }
    function invWheelDraw() {
      const tab = WHEEL_TABS[invW.tab], pad = invW.src === 'pad', I = window.INPUT;
      invW.tabs.forEach((d, i) => { d.className = 'wtab' + (i === invW.tab ? ' on' : ''); });
      invW.key.textContent = pad ? (I && I.padName ? I.padName(5) : 'RB') : 'RUEDA';
      invW.hint.textContent = pad ? (I.padName(4) + ' SOLTAR: EQUIPAR  ·  STICK: ELEGIR  ·  ' + I.padName(5) + ': CAMBIAR PESTAÑA') : 'SOLTAR TAB: EQUIPAR  ·  MOUSE: ELEGIR  ·  RUEDA DEL MOUSE: CAMBIAR PESTAÑA';
      invW.slots.forEach((d, i) => {
        const k = tab.slots[i], s = k ? invSlotInfo(k) : null;
        if (!s || s.off) { d.className = 'ws empty'; d.innerHTML = ''; return; }
        d.className = 'ws' + (invW.hover === i ? ' cur' : '') + (INV.sel === k ? ' eq' : '');
        d.style.setProperty('--tint', tab.tint);
        d.innerHTML = '<u></u><i>' + s.ico + '</i>' + (s.badge ? '<em>' + s.badge + '</em>' : '');
      });
      const hk = invW.hover >= 0 ? tab.slots[invW.hover] : null;
      if (hk) { const s = invSlotInfo(hk), eq = INV.sel === hk; invW.title.textContent = s.lab; invW.sub.textContent = eq ? 'EN LA MANO' + ((hk !== 'hand' && s.sub) ? ' · ' + s.sub : '') : (s.sub || 'GUARDADO'); }
      else { invW.title.textContent = tab.id === 'items' ? 'SIN OBJETOS' : '—'; invW.sub.textContent = tab.id === 'items' ? 'ABRÍ CAJAS DE COMIDA EN LA BODEGA' : ''; }
    }
    function invWheelAngle(a) {   // a: 0 = arriba, sentido horario. Elige la casilla ocupada más cercana (hasta ~1,5 casillas de distancia); devuelve true si cambió
      const f = a / (Math.PI / 4); let best = -1, bd = 1.51;
      for (let i = 0; i < 8; i++) { if (!invWheelOk(i)) continue; let d = Math.abs(f - i) % 8; if (d > 4) d = 8 - d; if (d < bd) { bd = d; best = i; } }
      if (best < 0 || best === invW.hover) return false;
      invW.hover = best; tone(1250, .02, .025, 'square'); return true;
    }
    function invWheelVec(x, y) { let a = Math.atan2(x, -y); if (a < 0) a += 2 * Math.PI; return invWheelAngle(a); }
    function invWheelOpen(src) {
      if (invW.on || !invCan() || !invHasAny()) return;
      invW.on = true; invW.src = src; window.__INV_WHEEL = true; invW.vx = invW.vy = 0;
      const k = INV.sel; invW.tab = (k === 'p0' || k === 'p1') ? 1 : 0;
      invW.hover = WHEEL_TABS[invW.tab].slots.indexOf(k);
      invW.c.style.setProperty('--k', Math.min(1, window.innerHeight / 700, window.innerWidth / 760).toFixed(3));
      invW.root.style.display = 'block'; invWheelDraw(); tone(900, .03, .04, 'square');
    }
    function invWheelTab() {
      invW.tab = 1 - invW.tab; invW.vx = invW.vy = 0;
      const t = WHEEL_TABS[invW.tab], cur = t.slots.indexOf(INV.sel);
      invW.hover = cur >= 0 ? cur : t.slots.findIndex((k, i) => invWheelOk(i));
      invWheelDraw(); tone(1000, .03, .04, 'square');
    }
    function invWheelClose(apply) {
      if (!invW.on) return; invW.on = false; window.__INV_WHEEL = false; invW.root.style.display = 'none';
      const k = invW.hover >= 0 ? WHEEL_TABS[invW.tab].slots[invW.hover] : null;
      if (apply && k) invPick(INV_SLOTS.indexOf(k));
    }
    window.addEventListener('mousemove', (e) => {   // con la rueda abierta la cámara se queda quieta; si se abrió con TAB, el mouse elige
      if (!invW.on) return; e.stopImmediatePropagation();
      if (invW.src !== 'key') return;
      invW.vx += e.movementX || 0; invW.vy += e.movementY || 0;
      const L = Math.hypot(invW.vx, invW.vy); if (L > 100) { invW.vx *= 100 / L; invW.vy *= 100 / L; }
      if (L > 30 && invWheelVec(invW.vx, invW.vy)) invWheelDraw();
    }, true);
    window.addEventListener('keydown', (e) => { if (e.code !== 'Tab') return; if (window.INPUT.uiKey(e) || !invCan()) return; e.preventDefault(); if (!e.repeat) invWheelOpen('key'); });
    window.addEventListener('keyup', (e) => { if (e.code === 'Tab' && invW.on && invW.src === 'key') { e.preventDefault(); invWheelClose(true); } });
    window.addEventListener('blur', () => invWheelClose(false));

    // ---------- bucle: sincroniza lo que da la historia, avisos y dibujo ----------
    let invPadL = false, invPadR = false, invPadF = false, invPadLB = false, invPadRB = false, invHintT = 0;
    (function invTick() {
      requestAnimationFrame(invTick);
      const now = performance.now();
      if (window.__TORCH_OWNED && !INV.hasTorch) { INV.hasTorch = true; INV.show = true; if (INV.sel === 'hand' || INV.sel === 'gun') invSelect('torch'); invMsg('🔦 Linterna · tecla 2 (L enciende / apaga)'); }
      if (window.__HAS_PISTOL && !INV.hasGun) { INV.hasGun = true; INV.show = true; invMsg('🔫 Pistola guardada · tecla 3 para sacarla'); }
      if (window.__FLASHLIGHT && INV.sel !== 'torch') invSelect('torch');   // la historia prendió la linterna (reanudar, etc.)
      const gh = document.getElementById('gunHud'); if (gh) gh.style.display = INV.sel === 'gun' ? '' : 'none';
      if (invW.on && !invCan()) invWheelClose(false);
      const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad();
      {  // v119 · mando: mantener LB abre la rueda · stick elige · RB cambia de pestaña · soltar LB equipa
        const lb = gp ? window.INPUT.padOn(gp, 4) : false, rb = gp ? window.INPUT.padOn(gp, 5) : false;
        if (lb && !invPadLB && !invW.on) invWheelOpen('pad');
        if (invW.on && invW.src === 'pad') {
          if (!lb) invWheelClose(true);
          else {
            if (rb && !invPadRB) invWheelTab();
            const ax = gp.axes || []; let x = ax[0] || 0, y = ax[1] || 0; const x2 = ax[2] || 0, y2 = ax[3] || 0;
            if (Math.hypot(x2, y2) > Math.hypot(x, y)) { x = x2; y = y2; }
            if (Math.hypot(x, y) > 0.5 && invWheelVec(x, y)) invWheelDraw();
          }
        }
        invPadLB = lb; invPadRB = rb;
      }
      const vis = INV.show && invCan(false);
      invEl.bar.style.display = 'none';   // v119: la barra de abajo ya no se muestra (solo subtítulos); el inventario se maneja con la rueda y las teclas 1-5
      let pr = '';
      if (invCan()) {
        const cr = (!window.STORY_PROMPT && !player.held && !player.target && !player.doorTarget) ? nearCrate() : null;
        if (cr) pr = !cr.opened ? '[E] Revisar la caja' : !cr.items.length ? '' : (invFree() < 0 && !INV_ITEMS[cr.items[0]].ammo && !INV_ITEMS[cr.items[0]].note) ? 'Bolsillos llenos (2/2)' : '[E] Tomar: ' + INV_ITEMS[cr.items[0]].name + ' (bolsillos ' + INV.pockets.filter(Boolean).length + '/2)';
        if (gp && !invW.on) {   // ◀ ▶ cambian de objeto, RT come (no con la rueda abierta)
          const l = window.INPUT.padOn(gp, 14), r = window.INPUT.padOn(gp, 15), f = window.INPUT.padOn(gp, 7);
          if (l && !invPadL) invCycle(-1); if (r && !invPadR) invCycle(1); if (f && !invPadF) invUse();
          invPadL = l; invPadR = r; invPadF = f;
        }
      }
      window.INV_PROMPT = pr;
      foodCrates.forEach((cr) => {   // tapas que se abren y rombo que flota mientras quede algo por revisar
        if (cr.opened && cr.openK < 1) { cr.openK = Math.min(1, cr.openK + 0.08); cr.flaps.forEach((f) => { f.p.rotation.x = f.sd * 1.9 * cr.openK; }); }
        cr.mark.visible = (!cr.opened || cr.items.length > 0) && (!cr.c.hidden || (Math.hypot(cr.c.x - player.pos.x, cr.c.z - player.pos.z) < 3.4 && Math.abs((cr.c.y || 0) - (player.pos.y || 0)) < 1.6)); cr.mark.position.y = 0.85 + Math.sin(now * 0.004 + cr.c.z) * 0.05; cr.mark.rotation.y = now * 0.002;
      });
      if (vis) invRender();
    })();

    // ---------- entradas ----------
    window.addEventListener('keydown', (e) => {
      if (e.repeat || window.INPUT.uiKey(e) || !invCan()) return;
      const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
      if (m) { invPick(+m[1] - 1); return; }
      if (e.code === 'KeyH') invUse();
    });
    window.addEventListener('wheel', (e) => { if (invW.on) { if (invW.src === 'key' && Math.abs(e.deltaY) >= 4) invWheelTab(); return; } if (!invCan() || !INV.show || Math.abs(e.deltaY) < 4) return; invCycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || invW.on || !invCan() || performance.now() < (window.__MENU_CLOSED_AT || 0) + 250) return;
      if (invUse()) return;
      if (INV.hasGun && INV.sel !== 'gun' && performance.now() - invHintT > 3000) { invHintT = performance.now(); invMsg('Tenés la pistola guardada · tecla 3'); }
    });
    window.INV = { state: INV, select: invSelect, pick: invPick, torchKey: invTorchKey, use: invUse, interact: invInteract };
    // v121 · Las personas de las casas y tiendas las anota el mundo en window.HOME_PEOPLE (mundo/15_callejon_y_tiendas/02_casas_y_tiendas_explorables.js).
    // Acá se crean como NPC normales: se les habla con [E] y repiten sus frases. No se mueven del lugar.
    (function homePeople() {
      (window.HOME_PEOPLE || []).forEach((o) => {
        try { const n = new NPC(G.scene, o); npcs.push(n); } catch (e) { console.error('Vecino de casa: error', o && o.name, e); }
      });
    })();
    // ---- bucle de la historia ----
    function update() {
      if (!window.GAME || window.__PAUSED) return requestAnimationFrame(update);   // v76: en pausa la historia no avanza
      const p = player.pos; const target = tutorialTick(p);
      if (lastPadMode !== PADMODE()) { lastPadMode = PADMODE(); renderList(); }
      if (!decisionEl.classList.contains('hidden')) {   // botones de la decisión: tecla o botón del mando según lo último usado
        const I = window.INPUT, key = (act) => I.keyHtml(act, PADMODE(), false) + ' ';
        [['decOpen', 'interact'], ['decKeep', 'cancel']].forEach(([id, act]) => { const b = $(id), m = (PADMODE() ? 'p' : 'k') + act; if (b.dataset.m !== m) { b.dataset.m = m; b.querySelectorAll('kbd,.kc,.pg').forEach(x => x.remove()); b.insertAdjacentHTML('afterbegin', key(act)); } });
      }
      const nowT = performance.now(); shadowTick(); lastT = nowT; checkStreetProgress(p); nightTick(p); checkPharmacyProgress(p, nowT); guardStoreExit(p, nowT);
      window.STORY_PHASE = phase;
      window.STORY_AMBIENT = ['arrive', 'greet', 'phone', 'register'].includes(phase);
      if (!entered && p.z > -10.1) {
        entered = true; phase = 'greet'; tick('enter');
        notify('PUERTA AUTOMÁTICA · Bienvenido a El Trébol', 3200);
        objectiveSet('Lucho (camisa verde) viene a tu encuentro. Acercate para escucharlo.');
        const lu = npcByName('Lucho'); lu.turn = true;
        walkTo(lu, -2.6, -6.4, 2.8);
        setTimeout(() => { say('LUCHO', '¡Fede! ¡Acá, che! ¡Vení!', 2800, '#c9f7d6'); tone(780, .12, .06); setTimeout(() => tone(980, .14, .06), 140); }, 700);
      }
      if (phase === 'insideChaos') {
        const bt = npcByName('Don Beto');
        if (bt && (Math.hypot(bt.g.position.x - p.x, bt.g.position.z - p.z) < 3.6 || performance.now() - (window.__bodegaT0 || 0) > 9000)) betoTalk();
      }
      if (phase === 'toBodega' && p.z > 12.3) {
        const trio = ['Lucho', 'Don Beto'].map(npcByName);   // v114: Doña Rosa no llega a la bodega
        const waited = performance.now() - (window.__toBodegaT0 || 0);
        if (trio.every(inBodega)) enterBodega();
        else if (waited > 14000) { trio.forEach(n => { if (!inBodega(n)) placeInBodega(n); }); enterBodega(); }
      }
      if (phase === 'register' && nearSpot(1.4)) startServing();
      if (phase === 'greet') { const lu = npcByName('Lucho'); if (lu && Math.hypot(lu.g.position.x - p.x, lu.g.position.z - p.z) < 3.4) startLucho(); }
      ring.visible = phase === 'register' && !modal;
      if (ring.visible) { const s = 1 + 0.12 * Math.sin(nowT / 220); ring.scale.set(s, s, s); }
      let sp = '';
      if (phase === 'serve' && !modal) {
        if (SV.state === 'scan' && player.held && player.held.userData.order && scanReach()) sp = '[E] Pasar por el escáner';
        else if (SV.state === 'charge' && !player.held && nearSpot(2.6)) sp = '[E] Cobrar ' + fmt(SV.total);
      }
      if (phase === 'pharmacy' && nearMed(p)) sp = '[E] Tomar el medicamento';
      window.STORY_PROMPT = (phoneOpen || modal) ? '' : (phase === 'street' && nearBrokenCar(p) ? '[E] Intentar encender el carro' : sp);
      nameTags(target);
      requestAnimationFrame(update);
    }
    requestAnimationFrame(update);

    // Ayuda contextual en pantalla.
    const hint = document.createElement('div');
    hint.className = 'phoneHint';
    hint.textContent = '';
    hint.style.display = 'none';
    document.body.appendChild(hint);
    const hintLoop = () => {
      const dv = window.INPUT.device(), show = phase === 'phone' && !phoneOpen && dv !== 'touch';
      if (show && hint.dataset.d !== dv) { hint.dataset.d = dv; hint.innerHTML = window.INPUT.keyHtmlFor('phone') + ' Teléfono'; }   // v80: tecla o botón real
      hint.style.display = show ? 'block' : 'none';
      requestAnimationFrame(hintLoop);
    };
    hintLoop();
  }
  waitForGame();
})();
