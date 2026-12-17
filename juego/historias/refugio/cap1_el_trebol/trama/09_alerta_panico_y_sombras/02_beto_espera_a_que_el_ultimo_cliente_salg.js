// ═══ CAP 1 · TRAMA · alerta_panico_y_sombras · 02/03 ═══ contiene: waitCrowdOut, t0, iv, inside, closeEntrance, beto, shutterSound, k ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
