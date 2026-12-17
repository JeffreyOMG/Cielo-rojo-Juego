// ═══ CAP 1 · TRAMA · linternas_y_escape_bodega · 05/05 ═══ contiene: sw, nearBrokenCar, checkStreetProgress, attemptCar, startLucho ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

