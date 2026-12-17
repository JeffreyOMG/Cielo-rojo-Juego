// ═══ CAP 1 · TRAMA · telefono_apps_y_chat · 02/02 ═══ contiene: phoneFocusIndex, phoneButtons, focusPhoneEl, focusPhoneControl, controls, current, idx, phoneMove ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

