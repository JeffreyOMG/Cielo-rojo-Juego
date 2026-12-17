// ═══ CAP 1 · TRAMA · disparar · 02/03 ═══ contiene: reticle, r, touchBtns, mk, dt, pad, f, armed ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
