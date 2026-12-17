// ═══ CAP 1 · TRAMA · disparar · 01/03 ═══ contiene: SHOT, _o, gunMsg, h, _gunHudSet, puff, geo, t0 ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
