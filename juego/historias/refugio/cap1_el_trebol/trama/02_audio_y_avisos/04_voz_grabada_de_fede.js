// ═══ CAP 1 · TRAMA · audio_y_avisos · 04/04 ═══ contiene: VOZ GRABADA de Fede (clips mp3 en assets/voz/), cae a la voz del navegador si no hay clip ═══ (v124)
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
