// ═══ MOTOR · main · 03/03 ═══ contiene: clock, time, lastFrameMs, loop, nowMs, dt, pad, padIn ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    const clock = new THREE.Clock();
    let time = 0;
    let lastFrameMs = 0, fpsN = 0, fpsT = 0, blurPass = undefined, rtxPass = undefined;
    // v137 · RESOLUCIÓN DINÁMICA: si durante ~1,5 s seguidos los fotogramas tardan bastante más que lo que da la pantalla (p. ej. 144 Hz = 6,9 ms),
    // baja la resolución de dibujo un escalón (1 → .86 → .74 → .64) y, pasado un rato, prueba a subirla de nuevo (si vuelve a fallar, espera cada vez más).
    // La frecuencia de la pantalla se deduce del fotograma más corto visto en los últimos ~12 s (si nunca baja de ese tiempo no actúa: no hay forma de saber que se puede ir más rápido).
    // v138: DESACTIVADO por defecto (pixelaba la imagen); se enciende con REFUGIO_SETTINGS.autoRes = true. No hace nada con límite de FPS ni en pausa.
    const DYN = { steps: [1, 0.86, 0.74, 0.64], lv: 0, prev: 0, n: 0, sum: 0, mn: 1e9, mins: [], slow: 0, fast: 0, wait: 0, fails: 0, probing: false, probeLeft: 0 };
    function dynFrame(nowMs, active) {
      const d = nowMs - DYN.prev; DYN.prev = nowMs;
      if (!active || d > 100 || d < 1) { DYN.n = 0; DYN.sum = 0; DYN.mn = 1e9; return; }
      DYN.n++; DYN.sum += d; if (d >= 4.5 && d < DYN.mn) DYN.mn = d;
      if (DYN.n < 90) return;
      const avg = DYN.sum / DYN.n; DYN.mins.push(DYN.mn); if (DYN.mins.length > 8) DYN.mins.shift();
      const ref = Math.min.apply(null, DYN.mins), secs = DYN.sum / 1000;
      DYN.n = 0; DYN.sum = 0; DYN.mn = 1e9; DYN.wait = Math.max(0, DYN.wait - secs);
      if (!(ref < 17.5) || !(window.REFUGIO_SETTINGS && window.REFUGIO_SETTINGS.autoRes === true)) return;
      const slow = avg > ref * 1.25, fast = avg <= ref * 1.07;
      DYN.slow = slow ? DYN.slow + 1 : 0; DYN.fast = fast ? DYN.fast + 1 : 0;
      let to = DYN.lv;
      if (DYN.probing) { if (slow) { to = DYN.lv + 1; DYN.fails = Math.min(5, DYN.fails + 1); DYN.wait = Math.min(120, 12 * Math.pow(2, DYN.fails)); DYN.probing = false; } else if (--DYN.probeLeft <= 0) { DYN.probing = false; DYN.fails = Math.max(0, DYN.fails - 1); } }
      else if (DYN.slow >= 2 && DYN.lv < DYN.steps.length - 1) { to = DYN.lv + 1; DYN.wait = Math.max(DYN.wait, 12); }
      else if (DYN.fast >= 4 && DYN.lv > 0 && DYN.wait <= 0) { to = DYN.lv - 1; DYN.probing = true; DYN.probeLeft = 2; }
      if (to !== DYN.lv) { DYN.lv = to; DYN.slow = DYN.fast = 0; GFX.dyn = DYN.steps[to]; applyQuality(GFX.q, GFX.scale); }
    }
    // v93 · PRECALENTAMIENTO (una sola vez, ~1 s después de cargar, aún en el menú): three.js compila cada shader y sube cada geometría/textura la PRIMERA vez que algo se dibuja.
    // Lo que estaba oculto (la avenida al salir del callejón, el fogonazo, el bus, efectos) provocaba un corte justo al aparecer. Aquí se dibuja todo una vez y se restaura el estado.
    // Las luces no se tocan (cambiar su cantidad recompilaría todo).
    let warmT = 0, warmDone = false, zoneInts = null;
    const _zp = new THREE.Vector3(), _zd = new THREE.Vector3();
    const inZone = (z) => { if (!zoneInts) return true; for (let i = 0; i < zoneInts.length; i += 2) if (z >= zoneInts[i] - 1 && z <= zoneInts[i + 1] + 1) return true; return false; };
    function warmScene(sc, cam) {
      const protect = new Set(), saved = [];
      sc.traverse((o) => { if (o.isLight) { for (let p = o.parent; p; p = p.parent) protect.add(p); } });
      sc.traverse((o) => { if (o.isLight || protect.has(o)) return; saved.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
      try { renderer.compile(sc, cam); renderer.render(sc, cam); }
      finally { saved.forEach((s) => { s[0].visible = s[1]; s[0].frustumCulled = s[2]; }); }
    }
    function warmUp() {
      try { warmScene(scene, camera); } catch (e) { console.warn('warmUp(scene)', e); }
      try { warmScene(armsScene, armsCam); } catch (e) { console.warn('warmUp(arms)', e); }
      try { renderer.clear(); } catch (e) {}
    }
    function loop() {
      requestAnimationFrame(loop);
      const nowMs = performance.now();
      if (GFX.minFrame && nowMs - lastFrameMs < GFX.minFrame - 2) return;      // límite de FPS
      lastFrameMs = nowMs;
      dynFrame(nowMs, started && !GFX.minFrame && !(window.MENU && window.MENU.isOpen && window.MENU.isOpen()) && !document.hidden);   // v137
      const dt = Math.min(clock.getDelta(), 0.05);
      if (GFX.showFps) {
        fpsN++; fpsT += dt;
        if (fpsT >= 0.5) {
          let fb = document.getElementById('fpsBox');
          if (!fb) { fb = document.createElement('div'); fb.id = 'fpsBox'; fb.style.cssText = 'position:fixed;left:8px;top:8px;z-index:30;background:rgba(0,0,0,.6);color:#9dffb0;font:700 12px Arial;padding:3px 7px;border-radius:5px;pointer-events:none'; document.body.appendChild(fb); }
          const ri = renderer.info.render; fb.style.display = 'block'; fb.textContent = Math.round(fpsN / fpsT) + ' FPS · ' + String(window.GPU_NAME || '').replace(/ANGLE \(|\)$/g, '').slice(0, 60) + ' · ' + ri.calls + ' llamadas · ' + Math.round(ri.triangles / 1000) + 'k tri · NPC ' + npcMeshCount() + ' mallas' + (world.zoneInfo ? ' · zonas ocultas ' + world.zoneInfo.hidden + '/' + world.zoneInfo.total : ''); fpsN = 0; fpsT = 0;
        }
      }
      // ---------- mando ----------
      const pad = player.readPad(dt);
      // v76: con el menú de pausa abierto el mundo se congela (NPC, tráfico, fuego, historia); window.__PAUSED lo lee la historia
      const paused = !!(started && window.MENU && window.MENU.isOpen && window.MENU.isOpen());
      window.__PAUSED = paused;
      if (!paused) time += dt;
      let padIn = null;
      // v61: el botón Menú/Start del mando = PAUSA siempre: también si la partida se empezó con el ratón (puntero capturado),
      // y aunque haya una caja, una decisión o una cinemática en pantalla. Solo con el CELU abierto, Start lo cierra (más abajo).
      let pausedNow = false;
      if (started && pad.connected && pad.startPressed && !window.PHONE_REAL_OPEN && !(window.MENU && window.MENU.isOpen && window.MENU.isOpen())) { pauseGame(); pausedNow = true; }
      if (isActive() && !pausedNow) {
        {
          padIn = pad;
          if (touchActive && window.TOUCH) padIn = Object.assign({}, pad, { lx: window.TOUCH.lx || pad.lx, ly: window.TOUCH.ly || pad.ly, run: pad.run || window.TOUCH.run });
        }
      }
      document.body.classList.toggle('playing', isActive());
      // v59: celu, caja y decisión se manejan con el mando aunque el puntero del mouse esté suelto (con el celu abierto isActive() da falso)
      const upad = padIn || ((started && pad.connected && !(window.MENU && window.MENU.isOpen && window.MENU.isOpen())) ? pad : null);
      if (padIn && (padIn.switchPressed || (padIn.interactPressed && switchFree()))) toggleSwitch();
      // Controles del teléfono: el botón de «Teléfono» abre/cierra; «Interactuar» acepta; «Cancelar» vuelve; cruceta navega.
      if (upad && upad.phonePressed) { const ev = new KeyboardEvent('keydown', { code: window.INPUT.first('phone') || 'KeyQ', bubbles: true }); ev.refugioAction = 'phone'; document.dispatchEvent(ev); }
      if (upad && window.PHONE_CONTROLLER_ACTION) {
        // v82: si el celu, la caja o la decisión atienden el botón, queda consumido: player.update no lo ve en este mismo fotograma
        // (antes A en «Guardar teléfono» cerraba el celu Y abría la puerta que tenía delante)
        const eat = (k, k2) => { upad[k] = false; if (k2) upad[k2] = false; if (padIn) { padIn[k] = false; if (k2) padIn[k2] = false; } };
        if (upad.interactPressed && window.PHONE_CONTROLLER_ACTION('accept')) eat('interactPressed', 'aPressed');
        if ((upad.cancelPressed || (upad.startPressed && window.PHONE_REAL_OPEN)) && window.PHONE_CONTROLLER_ACTION('back')) eat('cancelPressed', 'bPressed');   // Start solo cierra el celu real; en la caja/decisión pausa
        if (upad.upPressed) window.PHONE_CONTROLLER_ACTION('up');
        if (upad.downPressed) window.PHONE_CONTROLLER_ACTION('down');
        if (upad.leftPressed) window.PHONE_CONTROLLER_ACTION('left');
        if (upad.rightPressed) window.PHONE_CONTROLLER_ACTION('right');
      }

      if (Math.abs(moodTarget - mood) > 0.001) {
        mood += (moodTarget - mood) * Math.min(1, dt * 1.2);
        world.setMood(mood);
        player.setMood(mood);
        if (mood > 0.6 && !scared) { scared = true; chars.list.forEach((n) => { if (n.setPanic) n.setPanic(true); else n.setExpression('scared'); }); }
        if (mood < 0.4 && scared) { scared = false; chars.list.forEach((n) => { if (n.setPanic) n.setPanic(false); n.setExpression(n.defExpr); }); }
      }

      if (!paused) world.update(dt, time);
      // v94 · visibilidad por zonas (reemplaza al ocultar-avenida de v41): se decide con la posición y la dirección de la CÁMARA (también sirve en cinemáticas).
      //   eje z: calle del frente (z<-11) | súper (-11..11) | bodega (11..21) | callejón (21..40) | avenida (>40). Solo se dibuja la zona actual y las que se ven mirando hacia ellas.
      if (warmDone && world.setZones) {
        camera.getWorldPosition(_zp); camera.getWorldDirection(_zd);
        const cz = _zp.z, fz = _zd.z, BIG = 1e4; let a;
        if (cz < -11) a = [-BIG, BIG];                                                       // calle del frente: sin restricciones (cielo abierto)
        else if (cz <= 11) { a = [-12.5, 12.5]; if (fz < 0.35) a.push(-BIG, -12.5); if (fz > -0.35) a.push(12.5, 22.5); }   // súper: calle solo si miras al frente; bodega solo si miras al fondo
        else if (cz <= 21.2) { a = [9.5, 22.5]; if (fz < 0.35) a.push(-12.5, 9.5); if (cz > 14 && fz > -0.35) { const bd = world.doors && (world._bd || (world._bd = world.doors.find(d => d.name === 'la puerta del callejón'))); a.push(22.5, bd && bd.open ? BIG : 41.5); } }   // bodega · v157: con la puerta del callejón abierta se dibuja también la avenida (la gente de afuera se ve desde que se abre)
        else if (cz <= 40) { a = [19.5, 41.5]; if (fz < 0.35) a.push(9.5, 19.5); if (fz > -0.35 || cz > 30) a.push(41.5, BIG); }   // v109: en el último tramo del callejón la avenida se dibuja siempre (antes aparecía/desaparecía según hacia dónde mirabas)               // callejón
        else { a = [26, BIG]; if (fz < 0.5) a.push(19.5, 26); }                                                                       // avenida
        // v137: con el cielo rojo la niebla tapa todo lo que está a más de fog.far de PROFUNDIDAD; como el campo de visión es ancho (hasta ~1,75× en diagonal) se dibuja hasta 1,8×fog.far + 14 m.
        const fg = scene.fog, fogR2 = (fg && fg.far < 1e4) ? fg.far * 1.8 + 14 : 0;
        zoneInts = a; world.setZones(a, _zp.x, _zp.z, fogR2);
      }
      camera.getWorldPosition(_zp); Lighting.update(dt, _zp, zoneInts);
      if (typeof LightPool !== 'undefined') LightPool.update(_zp, zoneInts, dt);   // v137: pool de luces puntuales (ver motor/lightpool.js)   // v97: halos, rayos de luz y parpadeo
      // v38: el cielo (nubes) solo se dibuja si la cámara puede verlo: no mirando hacia abajo/al frente bajo, ni dentro del súper
      if (world.cloudG) {
        const elevMin = Math.atan2(85 - camera.position.y, camera.far), half = camera.fov * Math.PI / 360;
        const dentro = Math.abs(player.pos.x) < 11 && player.pos.z > -9 && player.pos.z < 21;
        world.cloudG.visible = !dentro && (player.pitch + half + 0.05 > elevMin);
      }
      // v84: en cinemáticas la cámara se abre un poco (FOV +14 %) para que los personajes no queden recortados; al terminar vuelve sola
      if (window.__CUTSCENE) { if (camera.__cineFov === undefined) camera.__cineFov = camera.fov; const tf = Math.min(88, camera.__cineFov * 1.14); if (Math.abs(camera.fov - tf) > 0.05) { camera.fov += (tf - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); } }
      else if (camera.__cineFov !== undefined) { camera.fov += (camera.__cineFov - camera.fov) * Math.min(1, dt * 5); if (Math.abs(camera.fov - camera.__cineFov) < 0.05) { camera.fov = camera.__cineFov; camera.__cineFov = undefined; } camera.updateProjectionMatrix(); }
      if (!paused) player.update(dt, padIn);   // v81: con la pausa abierta Fede no se mueve ni interactúa
      // Optimización de NPC: los decorativos lejanos se ocultan y no se calculan; los medianos pierden el contorno
      const ppx = player.pos.x, ppz = player.pos.z;
      const fogR = (scene.fog && scene.fog.far < 1e4) ? scene.fog.far + 10 : 80;   // v109: hasta dónde se ve algo (niebla roja + margen)
      if (!paused) chars.list.forEach((n) => {
        const p = n.g.position, d = Math.hypot(p.x - ppx, p.z - ppz);
        // v92: los peatones decorativos (ambI definido) ya NO son «siempre activos» al recibir un destino (goTo) en la alerta: antes los 17
        // se dibujaban completos (cientos de mallas c/u) aunque estuvieran a 100 m → el juego se congelaba justo cuando el cielo se ponía rojo.
        const deco = n.ambI !== undefined;
        const keep = NPC_KEEP[n.name] || (!deco && (n.script || n.panic || n.frozen)) || (deco && (n.script || n.panic || n.frozen) && d < 24);
        let hide = false;
        if (!keep) {
          // v109: la gente de la calle de afuera (n.cullR) es escenografía: se dibuja hasta donde llega la niebla (nunca menos que el radio normal) y los
          //   quietos (muertos, heridos, grupos) no se «adelgazan» con la opción de pocos NPC: antes se veía el charco de sangre sin el cuerpo, o cuerpos que aparecían de golpe.
          const rOut = n.cullR ? Math.max(GFX.cullOut, fogR) : GFX.cullOut, rIn = n.cullR ? rOut - 6 : GFX.cullIn;
          hide = (GFX.thin && n.ambI !== undefined && (n.ambI & 1) && !(n.cullR && n.frozen)) ? true : ((n.culled ? d > rIn : d > rOut) || !inZone(p.z));   // v94: también oculto si está en una zona que no se ve
        }
        if (hide !== !!n.culled) { n.culled = hide; n.g.visible = !hide; }
        if (hide) {   // v92: un peatón oculto que iba a un destino sigue avanzando (barato, sin animar) para que llegue y desaparezca solo
          if (deco && n.script) { const s = n.script, dx = s.x - p.x, dz = s.z - p.z, dd = Math.hypot(dx, dz), st = (n.speed || 4) * dt; if (dd <= st + 0.05) { p.x = s.x; p.z = s.z; n.script = null; if (s.cb) s.cb(); } else { p.x += dx / dd * st; p.z += dz / dd * st; } }
          return;
        }
        const lod = n.lodLow ? d > LOD_IN : d > LOD_OUT;
        if (lod !== !!n.lodLow) {
          n.lodLow = lod;
          if (!n.inks) { n.inks = []; n.g.traverse((o) => { if (o.isMesh && o.material === Toon.ink) n.inks.push(o); }); }
          n.inks.forEach((o) => { o.visible = !lod; });
          // v71: lejos también se omiten cejas y brillos de los ojos (diminutos a esa distancia); se restauran solos al acercarse
          if (!n.lodParts) { n.lodParts = [...(n.brows || [])]; (n.pupils || []).forEach((p) => p.children.forEach((c) => { if (c.isMesh && c.material !== Toon.ink) n.lodParts.push(c); })); }
          n.lodParts.forEach((o) => { if (lod) { if (o.visible) { o.visible = false; o._lodHid = true; } } else if (o._lodHid) { o.visible = true; o._lodHid = false; } });
        }
        // v166: la gente quieta y lejana (n.farBake) se dibuja como 1-3 mallas con su pose actual; al acercarse / moverse / hablar vuelve a su cuerpo normal
        if (n.farBake && !keep) {
          const still = !n.script && !n.panic && !(n.speakT > 0) && !(n.phoneWant), want = still && (n._far ? d > 11 : d > 15);
          if (want !== !!n._far) n.setFar(want);
          if (n._far) return;
        } else if (n._far) n.setFar(false);
        // v32: los NPC lejanos se actualizan menos veces (con el dt acumulado): se ven igual pero cuestan mucho menos
        let udt = dt;
        if (!keep && d > 14) {
          n._acc = (n._acc || 0) + dt; n._tick = ((n._tick | 0) + 1) | 0;
          if (n._tick % (d > 30 ? 4 : 2)) return;
          udt = Math.min(n._acc, 0.12); n._acc = 0;
        } else n._acc = 0;
        n.update(udt, time, player.pos); npcAvoid(n);
      });

      // Charla ambiente: Fede no habla con nadie, pero escucha a los NPC cercanos conversar
      chatter -= dt;
      if (chatter < 0 && started && isActive() && window.STORY_AMBIENT !== false && !window.PHONE_IS_OPEN) {
        chatter = 5 + Math.random() * 5;
        const R = NPC.HEAR_RADIUS || 5.5;
        const near = chars.list.filter((n) => n.lines && n.lines.length && n.g.parent && !n.frozen && n.name !== 'Sombra' && n.g.position.z > -10.5 &&
          !(window.STORY_PHASE === 'greet' && n.name === 'Lucho') &&
          Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z) < R);
        if (near.length && subEl.style.display !== 'block') near[Math.floor(Math.random() * near.length)].talk();
      }

      {  // bodega a oscuras mientras la luz está apagada (se ve el LED rojo del interruptor)
        const sw = window.WAREHOUSE_SWITCH, inB = !!sw && !sw.on && player.pos.z > 11.2 && player.pos.z < 21.5 && Math.abs(player.pos.x) < 8.2;
        darkV += ((inB ? 1 : 0) - darkV) * Math.min(1, dt * 5);
        darkVeil.classList.toggle('flash', !!window.__FLASHLIGHT);   // v54: con linterna se ve un círculo de luz
        darkVeil.style.opacity = (darkV * (window.__VEIL_MUL === undefined ? 1 : window.__VEIL_MUL)).toFixed(2);
      }
      updatePrompt();
      if (!warmDone) { warmT += dt; if (warmT > 0.9) { warmDone = true; warmUp(); window.dispatchEvent(new Event('refugio:warm')); } }   // v93 · v184: «refugio:warm» = shaders listos (lo espera el cartel de carga)
      if (!started && warmDone && window.MENU && window.MENU.isOpen && window.MENU.isOpen()) return;   // v150: con el menú de inicio tapando todo no se dibuja el mundo 3D (evitaba lag/trabas)
      if (GFX.showFps) renderer.info.reset();
      if (GFX.rtx && rtxPass === undefined) rtxPass = RTXLite.create(renderer, scene);    // v135: efectos tipo RTX (AO, bloom, FXAA, sombras de contacto…); null = no disponible
      if (GFX.rtx && rtxPass) rtxPass.render(scene, camera, GFX.rtx, GFX.blur);          // dibuja la escena una vez, aplica todo y también el desenfoque de lejanía
      else {
        if (GFX.blur && blurPass === undefined) blurPass = DepthBlur.create(renderer);      // se crea la primera vez que se activa (null = no disponible)
        if (GFX.blur && blurPass) blurPass.render(scene, camera, GFX.blur);
        else { renderer.clear(); renderer.render(scene, camera); }
      }
      renderer.clearDepth();
      if (!window.__CUTSCENE) renderer.render(armsScene, armsCam);   // v80: sin brazos ni arma en cinemáticas
    }
    loop();
    window.dispatchEvent(new Event('refugio:ready'));
  }).catch((err) => {
    // Si algo falla al construir el mundo, se avisa en el menú en vez de quedarse en "Cargando…" para siempre.
    console.error('[REFUGIO YA] Error al iniciar el juego:', err);
    const ls = document.getElementById('loadState');
    if (ls) { ls.textContent = 'Error al cargar: ' + (err && err.message ? err.message : err) + ' (ver consola)'; ls.style.color = '#ff8a8a'; }
  });
})();
