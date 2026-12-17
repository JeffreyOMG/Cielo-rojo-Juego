// ═══ CAP 1 · TRAMA · telefono_apps_y_chat · 01/02 ═══ contiene: esc, SVG_SEND, SVG_PHONE, SVG_CAMBIG, SVG_PIC, avatar, phoneTime, chat ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
