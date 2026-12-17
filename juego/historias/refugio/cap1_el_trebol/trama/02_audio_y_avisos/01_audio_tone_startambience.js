// ═══ CAP 1 · TRAMA · audio_y_avisos · 01/01 ═══ contiene: audio, tone, c, startAmbience, phoneAlert, startAlarm, flip, say ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
