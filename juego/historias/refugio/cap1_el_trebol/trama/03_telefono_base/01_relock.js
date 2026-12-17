// ═══ CAP 1 · TRAMA · telefono_base · 01/01 ═══ contiene: relock, tch, openPhone, openEmergencyPhone, closePhone ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
