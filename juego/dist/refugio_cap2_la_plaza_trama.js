// story del Capítulo 2 «La Plaza»: Fede sigue en la camioneta con su esposa y Benja. La radio habla de un refugio en la plaza.
// Termina en la DECISIÓN: ir a la plaza o salir de la ciudad. (Prueba: el capítulo llega solo hasta ahí.)
(() => {
  const waitForGame = () => {
    if (!window.GAME || !window.GAME.player) return requestAnimationFrame(waitForGame);
    init(window.GAME);
  };
  function init(G) {
    const { player, npcs, world } = G, L = world.layout;
    const $ = (id) => document.getElementById(id);
    let phase = 'c2_ride', started = false;
    window.STORY_PHASE = phase; window.STORY_PROGRESS = 0; window.STORY_AMBIENT = false;
    const setPhase = (p, prog) => { phase = p; window.STORY_PHASE = p; if (prog !== undefined) window.STORY_PROGRESS = prog; };
    const objEl = $('objectiveText');
    const objectiveSet = (t) => { if (objEl) objEl.textContent = t; };
    const say = (name, text, ms = 3200, color = '#cfe6ff') => { if (typeof NPC !== 'undefined' && NPC.onSay) NPC.onSay(name, text, ms, color); };
    const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const COL = { E: '#ffc2e0', F: '#e6d3ff', B: '#bfe3ff', R: '#9fe8ff' };

    // ---------- audio (Web Audio, sin archivos) ----------
    let ac = null;
    const audio = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); if (window.REFUGIO_AUDIO) window.REFUGIO_AUDIO.wrap(ac); } if (ac.state === 'suspended') ac.resume(); return ac; };   // v140: volumen general
    const sfxK = () => { const S = window.REFUGIO_SETTINGS; return ((S && S.vSfx != null) ? S.vSfx : 80) / 80; };   // v140: volumen de efectos (80 = el de siempre)
    if (window.REFUGIO_AUDIO) window.REFUGIO_AUDIO.hooks.push(() => { try { radioLevel(radioV); engineLevel(engS); } catch (e) {} });   // al mover el deslizador se reaplica a los sonidos en bucle
    function tone(freq, dur, vol = 0.08, type = 'sine') {
      try { vol *= sfxK(); const c = audio(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur); } catch (e) {}
    }
    // estática de radio: ruido filtrado en bucle; radioLevel(0..1) lo sube y baja
    let noiseGain = null, engOsc = null, engGain = null;
    function startSound() {
      try {
        const c = audio(), len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
        noiseGain = c.createGain(); noiseGain.gain.value = 0; src.connect(bp); bp.connect(noiseGain); noiseGain.connect(c.destination); src.start();
        engOsc = c.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 48; engGain = c.createGain(); engGain.gain.value = 0;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; engOsc.connect(lp); lp.connect(engGain); engGain.connect(c.destination); engOsc.start();
      } catch (e) {}
    }
    let radioV = 0, engS = 0;
    const radioLevel = (v) => { radioV = v; try { if (noiseGain) noiseGain.gain.setTargetAtTime(v * 0.08 * sfxK(), ac.currentTime, 0.05); } catch (e) {} };
    const engineLevel = (speed) => { engS = speed; try { if (engGain) { engGain.gain.setTargetAtTime((Math.min(1, speed / 8) * 0.07 + 0.012) * sfxK(), ac.currentTime, 0.2); engOsc.frequency.setTargetAtTime(44 + speed * 4, ac.currentTime, 0.2); } } catch (e) {} };
    const radioBlip = () => { tone(500 + Math.random() * 2200, 0.05, 0.02, 'square'); };

    // ---------- pantalla: fundido (por debajo del menú) y barras de cine ----------
    const fadeEl = document.createElement('div');
    fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:1;pointer-events:none;z-index:56;transition:opacity 1.2s;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-family:Arial,sans-serif;text-align:center';
    document.body.appendChild(fadeEl);
    const fade = (op, s) => { fadeEl.style.transition = 'opacity ' + (s === undefined ? 1.2 : s) + 's'; fadeEl.style.opacity = op; };
    function setBars(on) {
      document.body.classList.toggle('cine', !!on);
      ['cutBarT', 'cutBarB'].forEach((id, i) => {
        let b = document.getElementById(id);
        if (on && !b) { b = document.createElement('div'); b.id = id; b.style.cssText = 'position:fixed;left:0;right:0;' + (i ? 'bottom' : 'top') + ':0;height:0;background:#000;z-index:9990;pointer-events:none;transition:height .6s'; document.body.appendChild(b); }
        if (b) { requestAnimationFrame(() => { b.style.height = on ? '9vh' : '0'; }); if (!on) setTimeout(() => { if (!document.body.classList.contains('cine')) b.remove(); }, 700); }
      });
    }
    function titleCard() {
      fadeEl.innerHTML = '<div style="font:700 clamp(12px,1.6vw,18px) Arial,sans-serif;letter-spacing:.4em;opacity:.6">REFUGIO YA · CAPÍTULO 2</div>' +
        '<div style="margin-top:14px;font:900 clamp(48px,11vw,150px) Impact,Arial Black,sans-serif;letter-spacing:.1em;color:#f4efe2;text-shadow:0 5px 0 #000">LA PLAZA</div>' +
        '<div style="margin-top:12px;font:600 clamp(11px,1.3vw,15px) Arial,sans-serif;letter-spacing:.3em;opacity:.45">PRUEBA · HASTA LA DECISIÓN</div>';
    }
    // ============================================================
    //  La camioneta de Benja (la misma del final del cap. 1), vista desde el asiento del acompañante
    // ============================================================
    const car = new THREE.Group();
    const truck = Vehicles.build('pickup', 0x2fa64a, { bsu: true, plate: 'RYA-724', rust: 1, people: [
      { seat: 'driver', look: 'esposa', shirt: 0xf7f5f2, skin: 0xf3d9c4, hair: 0x7b4a2e, sc: 0.85 },
      { seat: 'rearR', look: 'benja', shirt: 0xe3a920, skin: 0xc98f7a, hair: 0x4a2a1c, sc: 0.72 },
    ] });
    truck.rotation.y = -Math.PI / 2; car.add(truck); G.scene.add(car);
    car.traverse((o) => { const m = o.isMesh && o.material; if (m && (Array.isArray(m) ? m.some((q) => q.side === THREE.BackSide) : m.side === THREE.BackSide)) o.visible = false; });   // los contornos negros tapan la vista desde adentro
    const dome = new THREE.PointLight(0xffe2b0, 0.55, 7, 2); dome.position.set(0, 1.75, 0.35); car.add(dome);
    const dash = new THREE.PointLight(0x9fe8ff, 0.5, 3, 2); dash.position.set(-0.2, 1.25, 0.95); car.add(dash);
    const head = new THREE.SpotLight(0xfff0c8, 1.5, 60, 0.6, 0.65, 1); head.position.set(0, 1.05, 2.7);
    const headT = new THREE.Object3D(); headT.position.set(0, 0.15, 28); car.add(head); car.add(headT); head.target = headT;
    const radioScr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.02), new THREE.MeshBasicMaterial({ color: 0x123a22 })); radioScr.position.set(-0.15, 1.17, 0.78); car.add(radioScr);   // pantalla verde de la radio
    const fuelL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0x3a1c06 })); fuelL.position.set(0.42, 1.2, 0.84); car.add(fuelL);                    // luz de reserva (frente al conductor)
    car.position.set(L.xCar0, 0, L.laneZ); car.rotation.y = -Math.PI / 2;
    // estado de marcha y cámara
    const R = { th: -Math.PI / 2, v: 0, vt: 0, look: 0, yawOff: 0, lean: 0, pitchT: -0.05, yaw: Math.PI / 2, pitch: -0.05, roll: 0, camY: 1.55, free: false, t: 0, fuel: false, radio: false, scrT: 0 };
    G.camera.far = 520; G.camera.near = 0.05; G.camera.updateProjectionMatrix();   // el horizonte (domo del cielo, plaza a 100 m) está más lejos que los 100 m de siempre
    function applyCam(dt) {
      const th = R.th, c = Math.cos(th), s = Math.sin(th), e = R.t;
      R.lean += ((R.yawOff < -1.5 ? 1 : 0) - R.lean) * Math.min(1, dt * 3);          // al mirar atrás se inclina hacia Benja
      const lx = -0.42 + 0.30 * R.lean, lz = 0.64;
      player.pos.set(car.position.x + lx * c + lz * s, 0, car.position.z - lx * s + lz * c); player.vel.set(0, 0, 0);
      const base = th + Math.PI;
      if (R.free) {                                                                   // mirar alrededor con el ratón / el stick, dentro de la cabina
        const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad();
        if (gp && gp.axes) { const ax = Math.abs(gp.axes[2]) > 0.2 ? gp.axes[2] : 0, ay = Math.abs(gp.axes[3]) > 0.2 ? gp.axes[3] : 0; player.yaw -= ax * 2.2 * dt; player.pitch = clamp(player.pitch - ay * 1.6 * dt, -0.6, 0.45); }
        const d = clamp(wrapA(player.yaw - base), -1.9, 1.9); R.yaw = base + d; R.pitch = clamp(player.pitch, -0.6, 0.45);
      } else {
        R.yawOff += (R.look - R.yawOff) * Math.min(1, dt * 2.6);
        R.yaw += wrapA(base + R.yawOff + Math.sin(e * 0.7) * 0.012 - R.yaw) * Math.min(1, dt * 9);
        R.pitch += ((Math.abs(R.yawOff) > 1 ? -0.12 : R.pitchT) - R.pitch) * Math.min(1, dt * 3);
      }
      const vf = Math.min(1, R.v / 8.5);
      R.camY = 1.55 + (Math.sin(e * 1.9) * 0.005 + Math.sin(e * 3.1 + 1.3) * 0.0025) * vf;
      R.roll = Math.sin(e * 1.3) * 0.005 * vf;
      G.camera.rotation.order = 'YXZ'; G.camera.rotation.set(R.pitch, R.yaw, R.roll); G.camera.position.set(player.pos.x, R.camY, player.pos.z);
      player.yaw = R.yaw; player.pitch = R.pitch;
    }
    function rideTick(dt) {
      R.v += (R.vt - R.v) * Math.min(1, dt * 1.6);
      if (R.v < 0.02 && R.vt === 0) R.v = 0;
      car.rotation.y = R.th; car.position.x += Math.sin(R.th) * R.v * dt; car.position.z += Math.cos(R.th) * R.v * dt;
      if (Math.abs(Math.sin(R.th)) > 0.99) car.position.z += (L.laneZ - car.position.z) * Math.min(1, dt * 0.8);   // se mantiene en su carril
      // luces del tablero: pantalla de la radio y luz de reserva
      R.scrT -= dt; if (R.scrT <= 0) { R.scrT = 0.07; radioScr.material.color.setHex(R.radio ? (Math.random() < 0.3 ? 0x7dffb0 : 0x2fd070) : 0x123a22); if (R.radio && Math.random() < 0.5) radioBlip(); }
      fuelL.material.color.setHex(R.fuel ? (Math.sin(R.t * 5) > 0 ? 0xff9a1a : 0x6a3a08) : 0x3a1c06);
      engineLevel(R.v);
    }
    // ============================================================
    //  Guion: la avenida muerta → las sombras → la radio → el cruce. Cada paso espera su tiempo (se detiene con la pausa).
    // ============================================================
    const S = { clock: 0, sleepers: [], conds: [], approach: false, vcruise: 6, decided: false };
    const sleep = (s) => new Promise((res) => S.sleepers.push({ t: S.clock + s, res }));
    const until = (fn) => new Promise((res) => S.conds.push({ fn, res }));
    const WHO = { LAURA: COL.E, FEDE: COL.F, BENJA: COL.B, RADIO: COL.R, 'OTRA VOZ': '#ffb4a8', SOLDADO: '#c9e6a0', SOLDADA: '#c9e6a0', SARGENTO: '#e6f0a8', VOLUNTARIA: '#ffd6a0', 'MÉDICA': '#e6f4ff' };
    // look: giro de cabeza de Fede (0 adelante · +1.35 hacia su esposa · -2.8 hacia Benja · -0.9 a la derecha · +0.9 a la izquierda)
    const talk = async (who, text, ms, look) => { if (look !== undefined) R.look = look; say(who, text, ms, WHO[who] || '#cfe6ff'); await sleep(ms / 1000 + 0.45); };
    const shadows = [];
    function spawnShadow(x, z, yaw, walking) {
      const s = Characters.makeShadow(G.scene, npcs, x, z); s.g.rotation.y = yaw; s.frozen = !walking; s.turn = !walking; shadows.push(s); return s;
    }
    function dropShadows(maxX) {   // saca de la escena las que quedaron atrás (menos mallas, menos trabajo)
      for (let i = shadows.length - 1; i >= 0; i--) { const s = shadows[i]; if (s.g.position.x > maxX) { if (s.g.parent) s.g.parent.remove(s.g); const k = npcs.indexOf(s); if (k >= 0) npcs.splice(k, 1); shadows.splice(i, 1); } }
    }
    const radioBurst = (ms) => { radioLevel(1); R.radio = true; setTimeout(() => radioLevel(0.35), ms); };

    async function chapterScript() {
      const Z = L.z0;
      // ---- 0 · título y arranque ----
      objectiveSet('Seguí por la avenida. No te detengas.');
      await sleep(0.4); titleCard(); fade(1, 0); await sleep(4.2);
      fade(0, 1.6); setBars(true); setPhase('c2_ride', 0.04); R.vt = S.vcruise; tone(180, .5, .07, 'sawtooth'); await sleep(2.2);
      // ---- 1 · la avenida muerta ----
      await talk('LAURA', 'Ni una luz prendida… Es como si se hubieran llevado a toda la ciudad.', 3400, 1.35);
      await talk('FEDE', 'Seguí despacio. No mires las esquinas.', 2300, 0);
      await talk('BENJA', 'Papá… tengo frío. Me duele la cabeza.', 2600, -2.8);
      await talk('FEDE', 'Ya falta poco, campeón. Tomá un poco de agua.', 2700, -2.8);
      R.fuel = true; setPhase('c2_ride', 0.14); tone(1100, .12, .05, 'square'); setTimeout(() => tone(1100, .12, .05, 'square'), 220);
      await talk('LAURA', 'Fede… fijate el tanque.', 2000, 1.35);
      await talk('FEDE', '¿Cuánto nos queda?', 1800, 1.35);
      await talk('LAURA', 'Para unos pocos kilómetros. Nada más.', 2600, 0);
      await until(() => car.position.x <= -30);
      // ---- 2 · primera sombra, quieta, entre dos edificios ----
      setPhase('c2_ride', 0.24);
      const sA = spawnShadow(car.position.x - 24, Z - 12.4, 0); R.look = -0.9;
      await talk('LAURA', '¿Viste eso? En la vereda… parada.', 2400, -0.9);
      await talk('FEDE', 'Sí. No frenes. No les des tiempo.', 2400, -0.6);
      R.look = 0;
      await until(() => car.position.x <= -50);
      // ---- 3 · el grupo junto al carro incendiado ----
      setPhase('c2_ride', 0.36);
      [[-92, -12.0, 0], [-97, -12.8, 0], [-103, -11.6, 0]].forEach(([x, dz, yw]) => spawnShadow(x, Z + dz, yw));
      [[-84, 12.2, Math.PI], [-90, 11.6, Math.PI]].forEach(([x, dz, yw]) => spawnShadow(x, Z + dz, yw));
      await until(() => car.position.x <= -78);
      await talk('LAURA', 'Nos están mirando… Todos giran la cabeza.', 2700, 0.9);
      await talk('FEDE', 'No los mires a los ojos.', 2000, 0);
      await talk('BENJA', 'Papá… ¿son los que se llevaron a la gente?', 2900, -2.8);
      await talk('FEDE', 'Shhh… cerrá los ojos, Benja. Contá hasta cien.', 3000, -2.8);
      R.look = 0;
      await until(() => car.position.x <= -126);
      dropShadows(car.position.x + 70);
      // ---- 4 · una sombra cruza la calle justo adelante ----
      setPhase('c2_ride', 0.5);
      const sC = spawnShadow(car.position.x - 26, Z - 12.0, 0, true); sC.setExpression('scared');
      R.vt = 0; tone(90, .6, .08, 'sawtooth');
      await talk('LAURA', '¡CUIDADO!', 1200, 0);
      await new Promise((res) => sC.goTo(car.position.x - 26, Z - 1.2, 3.2, res));
      sC.script = null; sC.g.rotation.y = Math.atan2(car.position.x - sC.g.position.x, car.position.z - sC.g.position.z);   // se queda en el medio y los mira
      await talk('LAURA', 'No te muevas… no hagas ruido.', 2600, 0);
      await sleep(2.4);
      await new Promise((res) => sC.goTo(car.position.x - 26, Z + 13, 3.2, res));
      sC.script = null; dropShadows(car.position.x + 1);
      R.vt = 1.9; await sleep(1.5);   // la radio dura ~45 s: el carro avanza muy despacio para llegar al cruce justo al terminar
      // ---- 5 · la radio ----
      setPhase('c2_radio', 0.62); objectiveSet('Escuchá la radio.');
      await talk('LAURA', 'Fede… la radio, por favor. Necesito escuchar a alguien.', 3000, 1.35);
      R.look = 0.05; radioBurst(900); tone(900, .05, .05, 'square'); await sleep(2.2);
      await talk('RADIO', '…atención… sobrevivientes… transmite… Defensa Civil…', 3000);
      radioBurst(500); await sleep(0.8);
      await talk('RADIO', 'Repetimos: refugio habilitado en la Plaza Central, frente al Palacio Municipal. Perímetro iluminado las veinticuatro horas. Hay agua, comida y atención médica.', 7000);
      await talk('RADIO', 'Las sombras no cruzan la luz. Si pueden llegar a la plaza… vengan. No se detengan en el camino.', 5400);
      radioBurst(1200); await sleep(0.5);
      await talk('OTRA VOZ', '…no vayan… no vayan a la plaza… no es… ellos están ad—', 3600);
      radioBurst(1400); tone(70, .6, .06, 'sawtooth'); await sleep(1.4);
      await talk('RADIO', '…interferencia. Repetimos: Plaza Central. Los estamos esperando.', 4200);
      radioLevel(0.12); R.radio = false;
      await talk('LAURA', '¿Escuchaste la otra voz?', 2200, 1.35);
      await talk('FEDE', 'Dijo que no fuéramos.', 2000, 1.35);
      await talk('LAURA', '¿Y si la que miente es la otra?', 2600, 0);
      await talk('FEDE', '…O la primera.', 1900, 0);
      await talk('BENJA', '¿Papá? ¿Vamos a la plaza?', 2300, -2.8);
      await talk('FEDE', 'Todavía no sé, hijo.', 2200, -2.8);
      // ---- 6 · el cruce ----
      R.look = 0; setPhase('c2_ride', 0.8); objectiveSet('Llegá al cruce.');
      S.approach = true; S.vcruise = 5.2; R.vt = S.vcruise;
      await until(() => car.position.x <= L.stopX + 40);
      await until(() => R.v < 0.15 && car.position.x <= L.stopX + 0.6);
      await decisionScene();
    }
    // ============================================================
    //  La decisión: ir a la plaza (E / A) o salir de la ciudad (N / B)
    // ============================================================
    const decEl = $('decision');
    let decLabelT = null, decPadT = null, decArmed = 0;
    function decLabels() {
      const I = window.INPUT, tch = !!(window.TOUCH && window.TOUCH.enabled), up = !!player.usingPad;
      $('decOpen').innerHTML = I.keyHtml('interact', up, tch) + ' IR A LA PLAZA';
      $('decKeep').innerHTML = I.keyHtml('cancel', up, false) + ' SALIR DE LA CIUDAD';
    }
    function showDecisionUI() {
      decEl.querySelector('.decTitle').textContent = '¿A DÓNDE VAN?';
      decEl.querySelector('.decSub').textContent = 'Adelante, la luz del refugio en la plaza… pero una voz pidió que no vayan. A la derecha, la autopista al puente: horas de camino con el tanque casi vacío.';
      decEl.classList.remove('hidden'); decLabels(); clearInterval(decLabelT); decLabelT = setInterval(decLabels, 600);
      decArmed = performance.now() + 700;
      clearInterval(decPadT);
      decPadT = setInterval(() => {                         // mando: A = plaza · B = salir de la ciudad
        const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad(); if (!gp || performance.now() < decArmed) return;
        if (window.INPUT.padOn(gp, 0)) choose('plaza'); else if (window.INPUT.padOn(gp, 1)) choose('salir');
      }, 100);
    }
    $('decOpen').addEventListener('click', () => choose('plaza'));
    $('decKeep').addEventListener('click', () => choose('salir'));
    document.addEventListener('keydown', (e) => {
      if (phase !== 'c2_decide' || e.repeat || performance.now() < decArmed || window.INPUT.capturing || window.INPUT.uiKey(e)) return;
      if (window.INPUT.matches(e, 'interact')) choose('plaza'); else if (window.INPUT.matches(e, 'cancel')) choose('salir');
    });
    async function decisionScene() {
      setPhase('c2_decide', 0.9); S.approach = false; R.vt = 0; objectiveSet('DECISIÓN · ¿A la plaza o fuera de la ciudad?');
      await talk('LAURA', 'La autopista, ahí al norte… Dicen que el puente está a horas. Y el tanque ya no da.', 4400, -1.0);
      R.pitchT = -0.02; await talk('FEDE', 'Y allá… esa luz. Gente. Pero esa voz…', 3000, 0.1);
      // control: Fede puede mirar alrededor dentro de la cabina mientras decide
      R.free = true; player.yaw = R.yaw; player.pitch = R.pitch; setBars(false); window.__CUTSCENE = false; window.PHONE_IS_OPEN = true; window.STORY_PROMPT = '';
      showDecisionUI();
      const t0 = S.clock;
      (async () => {                                          // la presión sube si Fede no decide
        await sleep(22); if (!S.decided) await talk('BENJA', 'Papá… ¿qué hacemos?', 2400);
        await sleep(18); if (!S.decided) await talk('LAURA', 'Fede, decidí. No podemos quedarnos parados.', 3000);
      })();
    }
    function choose(kind) {
      if (phase !== 'c2_decide' || S.decided) return;
      S.decided = true; clearInterval(decLabelT); clearInterval(decPadT); decEl.classList.add('hidden');
      R.free = false; R.look = 0; window.__CUTSCENE = true; setBars(true); window.GAME.decision = kind;
      ending(kind);
    }
    async function ending(kind) {
      setPhase('c2_end', 0.97);
      if (kind === 'plaza') {
        await talk('FEDE', 'Vamos a la plaza. Necesitamos luz… y alguien que ayude a Benja.', 3400, 0);
        await talk('LAURA', 'Está bien. Agarrate, Benja.', 2200, 1.35);
        S.cruise = 5.4; R.vt = 5.4; R.look = 0;
        setTimeout(() => { radioBurst(600); say('RADIO', '…los estamos esperando…', 2400, COL.R); }, 2800);
        await checkpointScene();   // v146: entran a la plaza, el ejército los frena (¡alto!, manos arriba), comprueban que son humanos y pasan a la luz del refugio
      } else {
        await talk('FEDE', 'No. Seguimos al puente. Si una sola voz dice que no… no vamos.', 3600, 0);
        await talk('LAURA', '…Vamos entonces.', 2000, 1.35);
        R.vt = 4.4; await until(() => car.position.x <= -297.5);                 // sigue derecho hasta la calle transversal y recién ahí gira a la derecha (norte)
        S.turning = { t: 0, from: R.th }; R.look = -0.5;
        await sleep(3.4); R.look = 0; await sleep(2.8); fade(1, 2.4); await sleep(2.8);
        await bridgeScene();   // v144: «después de 40 minutos…» llegada al puente
      }
      engineLevel(0); radioLevel(0);
      window.STORY_PROGRESS = 1; window.__ENDING = true;
      objectiveSet('FIN DEL CAPÍTULO 2');   // el menú detecta este texto: guarda el capítulo y muestra la pantalla de fin (CONTINUARÁ…)
    }
    // ============================================================
    //  Final «salir de la ciudad» (v144). Todo con cámara exterior (S.cam). El puente se arma detrás del negro (world.bridge.show()).
    // ============================================================
    async function bridgeScene() {
      const BRG = world.bridge.show(), BX = BRG.x, BZ = BRG.z, THREEc = G.camera;
      engineLevel(0); radioLevel(0); R.radio = false; R.vt = 0; R.v = 0; S.turning = null; S.approach = false;
      // ---- negro con el rótulo del tiempo ----
      fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1;
      fadeEl.innerHTML = '<div style="font:700 clamp(14px,2vw,22px) Arial,sans-serif;letter-spacing:.4em;opacity:.55">REFUGIO YA · CAPÍTULO 2</div>' +
        '<div style="margin-top:18px;font:900 clamp(34px,7vw,92px) Impact,Arial Black,sans-serif;letter-spacing:.08em;color:#f4efe2;text-shadow:0 4px 0 #000">DESPUÉS DE 40 MINUTOS…</div>';
      // la camioneta reaparece lejos, camino al puente (por la derecha, a unos 200 m)
      car.position.set(BRG.laneX, 0, BRG.startZ); R.th = -Math.PI; car.rotation.y = R.th; R.look = 0;
      const people = (truck.userData && truck.userData.people) || [];
      people.forEach((p) => { p.visible = true; });
      world.fog.near = 40; world.fog.far = 340; G.camera.far = 900; G.camera.updateProjectionMatrix();   // se ve el valle y las montañas
      head.intensity = 1.5; head.visible = true;
      // cámara fija a un costado del camino, mirando a la camioneta que llega
      const cam = { x: BX - 10.5, y: 2.1, z: BRG.stopZ + 20, tx: BRG.laneX, ty: 1.4, tz: BRG.startZ, fov: 58 };
      let lookAtCar = true, stopped = false;
      S.cam = (dt) => {
        if (lookAtCar) { cam.tx = car.position.x; cam.ty = 1.5; cam.tz = car.position.z; }
        G.camera.fov += (cam.fov - G.camera.fov) * Math.min(1, dt * 2); G.camera.updateProjectionMatrix();
        G.camera.position.set(cam.x, cam.y, cam.z); G.camera.lookAt(cam.tx, cam.ty, cam.tz);
        player.pos.set(cam.x, 0, cam.z); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
        if (BRG.fill) BRG.fill.position.set(car.position.x - 3, 5, car.position.z);
      };
      S.cam(0.016);
      await sleep(3.8);
      fade(0, 2.2); setTimeout(() => { fadeEl.innerHTML = ''; }, 2500); setPhase('c2_end', 0.98);
      objectiveSet('Llegaron al puente.');
      tone(180, .5, .07, 'sawtooth'); engineLevel(5); R.vt = 6.2;
      await sleep(3.5);
      // ---- se acercan: el atasco es enorme ----
      await talk('LAURA', 'Fede… mirá el puente. Está lleno de carros.', 3200);
      await talk('FEDE', 'Todos tuvieron la misma idea.', 2400);
      await until(() => car.position.z <= BRG.stopZ + 4.2);
      R.vt = 0; stopped = true;
      await until(() => R.v < 0.05);
      // ---- se queda sin gasolina ----
      R.fuel = true; await sleep(0.4);
      for (let i = 0; i < 4; i++) { engineLevel(i % 2 ? 1 : 4); head.intensity = i % 2 ? 0.3 : 1.6; tone(90 - i * 9, 0.25, 0.09, 'sawtooth'); await sleep(0.35); }
      engineLevel(0); head.intensity = 0; dome.intensity = 0.15; tone(60, 0.9, 0.1, 'triangle'); lookAtCar = true;
      cam.fov = 48;
      await sleep(1.3);
      await talk('FEDE', 'No… no, no. Ahora no.', 2200);
      await talk('LAURA', 'Se acabó la gasolina, Fede.', 2400);
      await talk('BENJA', 'Papá… ¿y ahora qué hacemos?', 2600);
      await talk('FEDE', 'Bajemos. El puente está ahí… lo cruzamos a pie.', 3400);
      // ---- bajan de la camioneta ----
      tone(150, 0.12, 0.12, 'square'); await sleep(0.25); tone(110, 0.18, 0.12, 'square');
      people.forEach((p) => { p.visible = false; });
      const cx = car.position.x, cz = car.position.z, fam = [];
      const mkp = (name, dx, dz, o) => { const n = new NPC(G.scene, Object.assign({ name, x: cx + dx, z: cz + dz, yaw: Math.PI, expr: 'scared' }, o)); n.frozen = false; npcs.push(n); fam.push(n); return n; };
      const fede = mkp('Fede', -2.1, -0.9, { shirt: 0x5a6fa8, pants: 0x2d3040, skin: 0xe0a074, hair: 'short', hairColor: 0x2a1c12 });
      const laura = mkp('Laura', -2.2, 0.5, { shirt: 0xf7f5f2, pants: 0x5a7db0, skin: 0xf3d9c4, hair: 'long', hairColor: 0x7b4a2e });
      const benja = mkp('Benja', -1.4, 1.5, { shirt: 0xf2d04a, pants: 0x9cc7ee, skin: 0xf0b090, hair: 'short', hairColor: 0x7b4a2e, scale: 0.72 });
      // caminan por la banquina izquierda, entre los carros, hacia el puente
      const wx = BX - 7.3;
      fede.script = { x: wx, z: cz - 6 }; laura.script = { x: wx + 0.9, z: cz - 5 }; benja.script = { x: wx + 0.4, z: cz - 3.8 };
      fam.forEach((n) => { n.speed = 1.25; });
      await sleep(1.2);
      fam.forEach((n) => { if (n.setExpression) n.setExpression('neutral'); });
      lookAtCar = false;
      // cámara: los sigue de cerca y luego sube y se abre (zoom out) para mostrar las afueras
      const follow = { t: 0 };
      cam.x = cx - 9; cam.y = 1.7; cam.z = cz + 9; cam.fov = 46;
      let T2 = 0;
      S.cam = (dt) => {
        T2 += dt;
        const k = Math.min(1, T2 / 14), e = k * k * (3 - 2 * k);                      // 0 → 1 en 14 s, suave
        const fx = (fede.g.position.x + laura.g.position.x) / 2, fz = fede.g.position.z - 1;
        const ex = BX - 30 - 25 * e, ey = 1.7 + 62 * e, ez = fz + 12 + 120 * e;        // sube y se aleja hacia atrás
        cam.x += (ex - cam.x) * Math.min(1, dt * 3); cam.y += (ey - cam.y) * Math.min(1, dt * 3); cam.z += (ez - cam.z) * Math.min(1, dt * 3);
        cam.tx += ((fx * (1 - e) + BX * e) - cam.tx) * Math.min(1, dt * 3);
        cam.ty += (((1.4 * (1 - e)) + 6 * e) - cam.ty) * Math.min(1, dt * 3);
        cam.tz += (((fz) * (1 - e) + (BZ - 110) * e) - cam.tz) * Math.min(1, dt * 3);
        cam.fov += ((46 - 12 * e) - cam.fov) * Math.min(1, dt * 2);                      // zoom: el lente se cierra mientras se abre el paisaje
        G.camera.fov = cam.fov; G.camera.updateProjectionMatrix();
        G.camera.position.set(cam.x, cam.y, cam.z); G.camera.lookAt(cam.tx, cam.ty, cam.tz);
        player.pos.set(cam.x, 0, cam.z); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
        if (BRG.fill) BRG.fill.position.set(fx - 1, 5, fz);
      };
      cam.tx = fede.g.position.x; cam.ty = 1.4; cam.tz = fede.g.position.z;
      setPhase('c2_end', 0.99);
      await sleep(2.2);
      await talk('LAURA', 'Agarrá fuerte a Benja… y no soltés la linterna.', 3000);
      await sleep(5.2);
      // ---- fin: el río, el bosque y las montañas, oscuros ----
      fade(1, 3.0); await sleep(3.4);
      S.cam = null;
      engineLevel(0); radioLevel(0);
      window.STORY_PROGRESS = 1; window.__ENDING = true;
      objectiveSet('FIN DEL CAPÍTULO 2');   // el menú detecta este texto y muestra la pantalla de fin
    }
    // ============================================================
    //  Final «ir a la plaza» (v146). La camioneta entra a la plaza, el ejército los frena en un puesto de control:
    //  «¡Alto! ¡Bájense con las manos arriba!». Hay que CONFIAR (E / A) y bajar; los soldados comprueban que son humanos
    //  (los miran a los ojos, les piden parpadear) y Fede comprueba que los soldados también lo son. Todo con cámara exterior (S.cam).
    // ============================================================
    const CPX = -366;                                           // línea del puesto (los soldados; la barrera está 1,4 m antes)
    function buildCheckpoint() {
      const Z0 = L.z0, scene = G.scene, P = { sols: [], beams: [], tgt: [], boom: null };
      const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
      // barrera de pluma: franjas rojas y blancas, gira desde un poste (z = Z0 + 4.6) y cruza los carriles
      const pivot = new THREE.Group(); pivot.position.set(CPX + 1.4, 1.05, Z0 + 4.6); scene.add(pivot);
      for (let i = 0; i < 7; i++) { const seg = Toon.box(0.14, 0.16, 1.6, i % 2 ? 0xf2f2ee : 0xd23a3a, 0.012); seg.position.z = -0.8 - i * 1.6; pivot.add(seg); }
      P.boom = pivot; P.boomA = 0;
      const post = Toon.box(0.5, 1.15, 0.5, 0x2a2e33, 0.02); post.position.set(CPX + 1.4, 0.58, Z0 + 4.6); scene.add(post);
      const post2 = Toon.box(0.3, 1.0, 0.3, 0x2a2e33, 0.02); post2.position.set(CPX + 1.4, 0.5, Z0 - 7.0); scene.add(post2);
      // bloques de hormigón y cartel
      [-9.4, -8.0, 7.2, 8.6].forEach((dz) => { const b = Toon.box(1.0, 0.9, 2.5, 0x8d8d86, 0.02); b.position.set(CPX + 1.2, 0.45, Z0 + dz); scene.add(b); });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: tex(512, 256, (g, w, h) => {
        g.fillStyle = '#101214'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d23a3a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = '#f4efe2'; g.font = '900 120px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('ALTO', w / 2, 140);
        g.font = '700 38px Arial, sans-serif'; g.fillStyle = '#ffb4a8'; g.fillText('PUESTO DE CONTROL', w / 2, 205); }) }));
      sign.position.set(CPX + 1.3, 2.2, Z0 - 8.8); sign.rotation.y = Math.PI / 2; scene.add(sign);
      const pole = Toon.box(0.12, 2.8, 0.12, 0x2a2e33, 0.01); pole.position.set(CPX + 1.25, 1.4, Z0 - 8.8); scene.add(pole);
      // luz del puesto (los reflectores de la plaza llegan flojos hasta acá)
      const lamp = new THREE.PointLight(0xfff0d8, 1.1, 30, 2); lamp.position.set(CPX + 3, 4.6, Z0 - 1); scene.add(lamp);
      try { Lighting.halo(CPX + 3, 4.6, Z0 - 1, { color: 0xfff0d8, size: 10, power: 0.3, flick: 'neon', tag: 'puesto' }); } catch (e) {}
      // soldados: casco verde, bastón al pecho, linterna en la mano derecha
      const mk = (name, x, z, o) => {
        const n = new NPC(scene, Object.assign({ name, x, z, yaw: Math.PI / 2, expr: 'neutral', hair: 'helmet', capColor: 0x3b4836, shirt: 0x4d5b43, pants: 0x2d3526, shoes: 0x1b1b1b, skin: 0xc68a5c, hairColor: 0x1a1410, gear: 'baton', scale: 1.04 }, o));
        n.frozen = false; n.turn = false; n.cullR = true; npcs.push(n); P.sols.push(n); return n;   // cullR: se dibujan hasta donde llega la niebla (no aparecen de golpe)
      };
      mk('Soldado', CPX, Z0 - 6.6, {}); mk('Soldado ', CPX, Z0 - 3.4, { skin: 0xe0a074 }); mk('Soldada', CPX, Z0 + 0.2, { skin: 0xb9805a, hair: 'helmet' }); mk('Soldado  ', CPX, Z0 + 3.6, { skin: 0xd9a07a });
      mk('Sargento', CPX - 3.2, Z0 - 1.6, { shirt: 0x56664a, scale: 1.08, mustache: true, mustacheColor: 0x1a1410, skin: 0xb9805a });
      // linternas: prop en la mano + haz de luz (cono aditivo; sin luces reales)
      const beamGeo = new THREE.CylinderGeometry(1.5, 0.05, 14, 14, 1, true); beamGeo.rotateX(Math.PI / 2); beamGeo.translate(0, 0, 7);   // vértice en el origen, ancho hacia +Z
      P.sols.slice(0, 4).forEach((n, i) => {
        const grp = new THREE.Group(); grp.add(Toon.box(0.07, 0.26, 0.07, 0x222428, 0.01));
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); lens.position.y = -0.15; grp.add(lens);
        grp.position.set(0, -0.62, 0); n.arms[1].add(grp); n.armPose = -1.5; n._lens = lens;
        const bm = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        bm.frustumCulled = false; bm.visible = false; bm.userData.noZone = true; bm.renderOrder = 4; scene.add(bm);
        P.beams.push(bm); P.tgt.push(new THREE.Vector3(CPX + 20, 1.2, Z0 - 3));
      });
      return P;
    }
    function askTrust() {                                       // espera a que el jugador confíe (E / A / clic); si no, Laura lo empuja a los 30 s
      return new Promise((resolve) => {
        const I = window.INPUT, keep = $('decKeep'), open = $('decOpen'); let done = false, labT = null, padT = null;
        const labels = () => { open.innerHTML = I.keyHtml('interact', !!player.usingPad, !!(window.TOUCH && window.TOUCH.enabled)) + ' CONFIAR · BAJAR CON LAS MANOS ARRIBA'; };
        const fin = () => { if (done) return; done = true; clearInterval(labT); clearInterval(padT); document.removeEventListener('keydown', onKey); open.removeEventListener('click', fin); decEl.classList.add('hidden'); keep.style.display = ''; resolve(); };
        const onKey = (e) => { if (e.repeat || performance.now() < armed || I.capturing || I.uiKey(e)) return; if (I.matches(e, 'interact')) fin(); };
        const armed = performance.now() + 700;
        decEl.querySelector('.decTitle').textContent = 'LOS SOLDADOS PIDEN QUE BAJEN';
        decEl.querySelector('.decSub').textContent = 'Manos arriba, despacio y a la vista. Tienen que confirmar que son humanos… y vos tenés que confiar en ellos.';
        keep.style.display = 'none'; labels(); labT = setInterval(labels, 600);
        decEl.classList.remove('hidden');
        padT = setInterval(() => { const gp = I.connectedPad && I.connectedPad(); if (gp && performance.now() >= armed && I.padOn(gp, 0)) fin(); }, 100);
        document.addEventListener('keydown', onKey); open.addEventListener('click', fin);
        (async () => { await sleep(14); if (!done) await talk('SOLDADO', '¡Última advertencia! ¡Bájense del vehículo!', 2600); await sleep(9); if (!done) await talk('LAURA', 'Fede… hacelo. Por Benja.', 2600, 1.35); await sleep(6); fin(); })();
      });
    }
    async function checkpointScene() {
      const Z0 = L.z0, P = buildCheckpoint(), sols = P.sols, sgt = sols[4];
      const V = new THREE.Vector3(), glare = document.createElement('div');
      glare.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:48;opacity:0;transition:opacity .8s;background:radial-gradient(ellipse at 50% 42%,rgba(255,255,255,.62),rgba(255,255,255,.18) 45%,rgba(255,255,255,0) 72%)';
      document.body.appendChild(glare);
      S.tick = (dt) => {                                        // cada fotograma: los haces siguen a su objetivo; sube la barrera
        P.beams.forEach((bm, i) => { const n = sols[i]; if (!bm.visible || !n._lens) return; n._lens.getWorldPosition(V); bm.position.copy(V); const t = P.tgt[i]; bm.lookAt(t);
          const d = Math.max(0.6, V.distanceTo(t)); bm.scale.setScalar(d / 14); });
        if (P.boomA !== undefined && P.boom) { P.boom.rotation.x += (P.boomA - P.boom.rotation.x) * Math.min(1, dt * 1.6); }
      };
      sols.forEach((n, i) => { n.armPose = i < 4 ? -1.5 : null; });
      // ---- 1 · entran a la plaza ----
      setPhase('c2_end', 0.97); objectiveSet('Entrá a la plaza.');
      await until(() => car.position.x <= LAYOUT2.xJ + 2);
      await talk('LAURA', 'Mirá cuánta luz… Hay reflectores. Hay gente.', 3000, 1.35);
      await talk('FEDE', 'Despacio. Que nos vean bien.', 2000, 0);
      await until(() => car.position.x <= -338);
      // ---- 2 · los soldados los iluminan y los frenan ----
      R.vt = 2.4; P.beams.forEach((bm, i) => { bm.visible = true; P.tgt[i].set(car.position.x - 1, 1.3, car.position.z + (i - 1.5) * 0.5); });
      glare.style.opacity = '0.55'; tone(1400, 0.1, 0.05, 'square');
      await talk('SOLDADO', '¡ALTO! ¡Frenen el vehículo!', 2000, 0);
      await until(() => car.position.x <= -348.5); R.vt = 0;
      await until(() => R.v < 0.05); engineLevel(0.3);
      setPhase('c2_end', 0.975); objectiveSet('Hacé lo que piden. Confiá.');
      await talk('SOLDADO', '¡Apaguen el motor! ¡Las manos donde las vea!', 2800);
      await talk('LAURA', 'Fede… ¿son de verdad soldados?', 2400, 1.35);
      await talk('FEDE', 'Tienen casco, uniforme… y miedo en la cara. Son personas.', 3400, 0);
      await talk('SOLDADO', 'Tenemos que saber que son humanos. Bájense del vehículo, de a uno, con las manos arriba.', 4200);
      // ---- 3 · el jugador decide confiar ----
      await askTrust();
      objectiveSet('Bajá con las manos arriba.'); tone(150, 0.12, 0.12, 'square');
      await talk('FEDE', 'Bajemos. Despacio. Las manos arriba, que las vean.', 2800, 0);
      await talk('BENJA', 'Papá… tengo miedo.', 1800, -2.8);
      // ---- 4 · bajan: cámara exterior, familia con las manos arriba ----
      engineLevel(0); tone(110, 0.18, 0.12, 'square'); glare.style.opacity = '0';
      const people = (truck.userData && truck.userData.people) || []; people.forEach((p) => { p.visible = false; });
      const cx = car.position.x, cz = car.position.z, fam = [];
      const mkp = (name, dx, dz, o) => { const n = new NPC(G.scene, Object.assign({ name, x: cx + dx, z: cz + dz, yaw: -Math.PI / 2, expr: 'scared' }, o)); n.frozen = false; n.turn = false; n.cullR = true; n.handsUp = true; npcs.push(n); fam.push(n); return n; };
      const fede = mkp('Fede', -0.8, -1.9, { shirt: 0x5a6fa8, pants: 0x2d3040, skin: 0xe0a074, hair: 'short', hairColor: 0x2a1c12 });
      const benja = mkp('Benja', 0.9, -1.9, { shirt: 0xe3a920, pants: 0x9cc7ee, skin: 0xc98f7a, hair: 'bun', hairColor: 0x4a2a1c, scale: 0.72 });
      const laura = mkp('Laura', -0.8, 1.9, { shirt: 0xf7f5f2, pants: 0x5a7db0, skin: 0xf3d9c4, hair: 'long', hairColor: 0x7b4a2e });
      const FX = cx - 7.6;                                      // donde se quedan parados, entre la camioneta y los soldados
      fede.goTo(FX, cz - 1.1, 1.3, null); benja.goTo(FX, cz + 0.05, 1.2, null); laura.goTo(FX, cz + 1.25, 1.3, null);
      const cam = { x: cx + 6.5, y: 1.7, z: cz + 4.6, tx: cx - 8, ty: 1.35, tz: cz, fov: 50 }; let T = 0;
      S.cam = (dt) => {                                         // cámara baja detrás de la camioneta, avanza muy despacio hacia la familia
        T += dt; const k = Math.min(1, T / 30), e = k * k * (3 - 2 * k);
        const gx = (fede.g.position.x + laura.g.position.x) / 2, gz = (fede.g.position.z + laura.g.position.z) / 2;
        const ex = cx + 6.5 - 7.5 * e, ey = 1.7 - 0.1 * e, ez = cz + 4.6 - 0.8 * e;
        cam.x += (ex - cam.x) * Math.min(1, dt * 3); cam.y += (ey - cam.y) * Math.min(1, dt * 3); cam.z += (ez - cam.z) * Math.min(1, dt * 3);
        cam.tx += ((gx - 3.5) - cam.tx) * Math.min(1, dt * 2); cam.ty = 1.4; cam.tz += (gz - cam.tz) * Math.min(1, dt * 2);
        G.camera.fov += (cam.fov - G.camera.fov) * Math.min(1, dt * 2); G.camera.updateProjectionMatrix();
        G.camera.position.set(cam.x, cam.y, cam.z); G.camera.lookAt(cam.tx, cam.ty, cam.tz);
        player.pos.set(cam.x, 0, cam.z); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
      };
      S.cam(0.016);
      // los haces pasan de la camioneta a la familia
      const aim = (i, n, y) => { P.tgt[i].set(n.g.position.x, y, n.g.position.z); };
      const follow = setInterval(() => { aim(0, fede, 1.1); aim(1, benja, 0.9); aim(2, laura, 1.1); P.tgt[3].set(fede.g.position.x, 0.2, fede.g.position.z - 0.4); }, 120);
      await sleep(3.4);
      await talk('SOLDADO', 'Más lejos del carro. Despacio. ¡Manos arriba, que las vea!', 3000);
      await talk('FEDE', 'Estamos desarmados. Somos una familia. Solo queremos pasar.', 3000);
      // ---- 5 · la comprobación: son humanos ----
      objectiveSet('Quedate quieto. Están comprobando que sos humano.');
      sgt.goTo(FX - 4.2, cz, 1.0, null);
      sols[1].goTo(FX - 1.5, cz - 1.0, 1.1, null); sols[2].goTo(FX - 1.5, cz + 1.25, 1.1, null);
      await talk('SARGENTO', 'Las sombras no hablan. Y no parpadean. Mírenme a los ojos.', 3600);
      await sleep(2.2);   // los soldados llegan hasta la familia
      const faceT = setInterval(() => { P.tgt[1].set(fede.g.position.x - 0.1, 1.5, fede.g.position.z); P.tgt[2].set(laura.g.position.x - 0.1, 1.5, laura.g.position.z); }, 120);
      await sleep(1.0); clearInterval(follow);
      await talk('SOLDADO', 'Parpadeá. Otra vez.', 1800); fede.blink = 0.4; await sleep(0.5); fede.blink = 0.4;
      await talk('SOLDADA', 'Usted también, señora. Despacio.', 2200); laura.blink = 0.4; await sleep(0.6);
      await talk('SOLDADA', 'Palmas abiertas. Las dos.', 2000);
      // el nene
      sols[3].goTo(FX - 1.4, cz + 0.05, 1.1, null); P.tgt[3].set(benja.g.position.x, 0.9, benja.g.position.z);
      await talk('BENJA', 'Tengo frío… Me duele la cabeza.', 2600, -2.8);
      sols[3].setExpression('worried'); sols[3].say('Tranquilo, campeón. Ya casi terminamos.', 2600); await sleep(2.8);
      clearInterval(faceT);
      sols.forEach((n) => { n.setExpression('neutral'); });
      // ---- 6 · confirmados: son humanos (los dos lados) ----
      await talk('SARGENTO', 'Humanos. Los tres.', 2000);
      sols.slice(0, 4).forEach((n, i) => { P.beams[i].visible = false; n.armPose = null; });   // bajan las linternas
      fam.forEach((n) => { n.handsUp = false; n.setExpression('neutral'); }); tone(520, 0.12, 0.05, 'sine');
      await talk('SARGENTO', 'Bajen las manos. Perdón por esto: teníamos que estar seguros.', 3600);
      await talk('FEDE', 'Lo entiendo. Nosotros también necesitábamos estarlo.', 3200);
      await talk('SARGENTO', 'Adentro hay luz, agua y médicos. Pasen. Nosotros nos encargamos del carro.', 4200);
      await talk('LAURA', 'Gracias… gracias.', 1800);
      // ---- 7 · se abre la barrera y entran a la luz ----
      P.boomA = 1.25; tone(220, 0.5, 0.05, 'triangle');
      fede.goTo(CPX - 9, cz - 0.4, 1.35, null); laura.goTo(CPX - 9, cz + 0.9, 1.35, null); benja.goTo(CPX - 8.4, cz + 0.2, 1.3, null);
      sgt.goTo(CPX - 7.6, cz + 2.2, 1.2, null);
      await sleep(5.0);
      fadeEl.style.background = '#fff'; fade(1, 3.2); await sleep(3.4);
      fadeEl.style.transition = 'background 1.4s'; fadeEl.style.background = '#000'; await sleep(1.6);
      S.cam = null; S.tick = null; glare.remove();
      await mallScene();   // v147: ya en negro, pasan al interior del refugio (mall de 4 pisos) y les presentan el lugar
    }
    // ============================================================
    //  «Les presentan el refugio» (v147). Cámara exterior (S.cam) con planos encadenados por `shot(pos, mira, fov, segundos)`.
    //  Todo en coordenadas del mall (x hacia el oeste = fondo del atrio; entrada en x = +34); `W(x, z)` las pasa al mundo (v150: y corre la z con M.zm porque el atrio ahora es más ancho).
    // ============================================================
    async function mallScene() {
      const M = world.mall.show(), W = M.W, FY = M.FY, MX = M.x, MZ = M.z;
      world.fog.near = 50; world.fog.far = 300; world.detailDist = 150; G.camera.far = 900; G.camera.updateProjectionMatrix();   // adentro no hay niebla roja de la calle
      head.visible = false; dome.intensity = 0;
      setPhase('c2_end', 0.985); objectiveSet('El refugio.');
      // ---- cámara por planos (interpola posición, punto de mira y lente) ----
      const cur = { px: MX + 27, py: 1.6, pz: MZ - 2.8, lx: MX + 34, ly: 1.7, lz: MZ, fov: 54 }, from = Object.assign({}, cur), to = Object.assign({}, cur); let ct = 1, cd = 1, T = 0;
      const shot = (p, l, fov, sec) => { Object.assign(from, cur); to.px = MX + p[0]; to.py = p[1]; to.pz = MZ + M.zm(p[2]); to.lx = MX + l[0]; to.ly = l[1]; to.lz = MZ + M.zm(l[2]); to.fov = fov; ct = 0; cd = Math.max(0.01, sec); };
      S.cam = (dt) => {
        T += dt; ct = Math.min(cd, ct + dt); const k = ct / cd, e = k * k * (3 - 2 * k);
        Object.keys(cur).forEach((q) => { cur[q] = from[q] + (to[q] - from[q]) * e; });
        const sw = Math.sin(T * 0.9) * 0.012;
        G.camera.fov += (cur.fov - G.camera.fov) * Math.min(1, dt * 4); G.camera.updateProjectionMatrix();
        G.camera.position.set(cur.px + sw, cur.py + Math.sin(T * 1.3) * 0.008, cur.pz); G.camera.lookAt(cur.lx, cur.ly, cur.lz);
        player.pos.set(cur.px, 0, cur.pz); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
      };
      S.cam(0.016);
      // ---- reparto ----
      const extras = [];   // v149: todos los NPC de la escena (después se reubican para la exploración)
      const mk = (name, x, z, o) => { const p = W(x, z); const n = new NPC(G.scene, Object.assign({ name, x: p.x, z: p.z, yaw: Math.PI / 2, expr: 'neutral' }, o)); n.frozen = false; n.turn = false; n.cullR = true; if (o && o.y) n.g.position.y = o.y; npcs.push(n); extras.push(n); return n; };
      const HEL = { hair: 'helmet', capColor: 0x3b4836, shirt: 0x4d5b43, pants: 0x2d3526, shoes: 0x1b1b1b, gear: 'baton', scale: 1.04 };
      const sgt = mk('Sargento', 29.5, 0.2, { hair: 'short', hairColor: 0x1a1410, shirt: 0x56664a, pants: 0x2d3526, skin: 0xb9805a, mustache: true, mustacheColor: 0x1a1410, scale: 1.06 });
      const fede = mk('Fede', 39.6, -1.2, { yaw: -Math.PI / 2, shirt: 0x5a6fa8, pants: 0x2d3040, skin: 0xe0a074, hair: 'short', hairColor: 0x2a1c12 });
      const benja = mk('Benja', 40.6, 0.1, { yaw: -Math.PI / 2, shirt: 0xe3a920, pants: 0x9cc7ee, skin: 0xc98f7a, hair: 'bun', hairColor: 0x4a2a1c, scale: 0.72 });
      const laura = mk('Laura', 39.6, 1.3, { yaw: -Math.PI / 2, shirt: 0xf7f5f2, pants: 0x5a7db0, skin: 0xf3d9c4, hair: 'long', hairColor: 0x7b4a2e });
      [fede, benja, laura].forEach((n) => n.setExpression('worried'));
      const volu = mk('Voluntaria', 11.4, -4.7, { yaw: 0, shirt: 0xe0702a, pants: 0x2b3a67, skin: 0xb9805a, hair: 'ponytail', hairColor: 0x2a1c12 });
      mk('Voluntario', -12, -12.1, { yaw: 0, shirt: 0xe0702a, pants: 0x3a3f4c, skin: 0xd9a07a, hair: 'bald', hairColor: 0x8a8a8a, mustache: true, mustacheColor: 0x9a9a9a });
      const medica = mk('Médica', -11, 5.6, { yaw: 0, shirt: 0xf4f6f8, pants: 0x3a5a7a, skin: 0xd9a07a, hair: 'bun', hairColor: 0x2a1c12, glasses: true });
      mk('Soldado', 32.5, -5.2, Object.assign({ yaw: -Math.PI / 2, skin: 0xc68a5c, hairColor: 0x1a1410 }, HEL)); mk('Soldada', 32.5, 5.2, Object.assign({ yaw: -Math.PI / 2, skin: 0xb9805a, hairColor: 0x1a1410 }, HEL));
      mk('Soldado ', -10, -9.5, Object.assign({ y: FY[3], yaw: 0, skin: 0xe0a074, hairColor: 0x3a2a1a }, HEL)); mk('Soldado  ', 6, 9.5, Object.assign({ y: FY[2], yaw: Math.PI, skin: 0xd9a07a, hairColor: 0x3a2a1a }, HEL));
      [[-27, -2.6, 0x8b4fc7, 'long'], [-20, 1.8, 0x2f6fd6, 'short'], [-27, 2.2, 0x4a8a4a, 'ponytail'], [-20, -6.4, 0xc86a3a, 'short'], [-13, 2.0, 0x7a7f88, 'bald']].forEach(([x, z, c, h], i) => mk('Refugiado' + ' '.repeat(i), x, z, { yaw: i * 1.7, shirt: c, pants: 0x3a3a48, skin: [0xf0b090, 0xc68a5c, 0xe0a074, 0xb9805a, 0xd9a07a][i], hair: h, hairColor: 0x2a1c12, scale: i === 3 ? 0.74 : 1 }));
      [[-6, FY[1], -9.5, 0], [16, FY[1], 9.5, Math.PI], [-24, FY[2], 9.5, Math.PI], [22, FY[3], -9.5, 0], [-4, FY[3], 9.5, Math.PI]].forEach(([x, y, z, yw], i) => mk('Refugiado ' + 'x'.repeat(i + 1), x, z, { y, yaw: yw, shirt: [0x6a8ac8, 0xc8a05a, 0x8aa88a, 0xd06a6a, 0x7a7aa8][i], pants: 0x3a3a48, skin: [0xe0a074, 0xf0b090, 0xc68a5c, 0xd9a07a, 0xb9805a][i], hair: i % 2 ? 'long' : 'short', hairColor: 0x2a1c12 }));
      // ---- 1 · entran: la puerta de vidrio a contraluz ----
      fade(0, 2.2); tone(210, 0.6, 0.04, 'triangle');
      M.door.open(false);
      const go = (n, x, z, sp) => { const p = W(x, z); n.goTo(p.x, p.z, sp || 1.15, null); };   // x, z = coordenadas del mall → mundo (goTo trabaja en coordenadas del mundo)
      await sleep(1.4);
      M.door.open(true);                                                    // la puerta corrediza se abre y se ve la plaza de afuera
      await sleep(1.1);
      go(fede, 31.2, -1.0, 1.25); go(laura, 31.2, 1.0, 1.25); go(benja, 31.9, 0.05, 1.2);
      await until(() => fede.g.position.x < MX + 33.0 && laura.g.position.x < MX + 33.0 && benja.g.position.x < MX + 33.0);   // los tres ya cruzaron
      M.door.open(false);
      await sleep(1.6);
      await talk('SARGENTO', 'Pasen. Despacio. Acá adentro están a salvo.', 3000);
      sgt.setExpression('neutral'); [fede, benja, laura].forEach((n) => n.setExpression('neutral'));
      // ---- 2 · se revela el atrio y caminan hacia adentro ----
      shot([23.5, 1.7, 3.0], [6, 4.6, 0], 52, 4.2);
      const walk = go;
      walk(sgt, 14.5, -2.8, 1.25); walk(fede, 16.2, -3.6, 1.2); walk(laura, 16.2, -1.9, 1.2); walk(benja, 17.4, -2.7, 1.15);
      await talk('SARGENTO', 'Esto era el centro comercial Plaza Central. Hoy es el refugio.', 3400);
      shot([14, 1.9, 4.6], [-6, 6.5, 0], 58, 6.5);
      await talk('SARGENTO', 'Cuatro pisos. Más de setecientas personas.', 2800);
      await talk('SARGENTO', 'Y las luces no se apagan. Nunca.', 2600);
      // ---- 3 · el agua y la ración ----
      shot([17.5, 1.5, -0.2], [10.6, 1.5, -4.3], 46, 3.2);
      walk(sgt, 9.4, -2.9); walk(fede, 10.4, -3.6, 1.1); walk(laura, 10.4, -1.9, 1.1); walk(benja, 11.0, -2.8, 1.05);
      await sleep(3.6);
      await talk('VOLUNTARIA', 'Agua y una ración por persona. Después pasan por el registro.', 3600);
      benja.setExpression('happy'); await talk('BENJA', '¿Hay chocolate?', 1900, -2.8);
      volu.setExpression('happy'); await talk('VOLUNTARIA', 'Hoy hay sopa. Mañana, quién sabe.', 2800);
      volu.setExpression('neutral'); benja.setExpression('neutral');
      // ---- 4 · la grúa: los cuatro pisos ----
      walk(medica, 5.8, -4.6, 1.4);
      shot([8, 1.6, -9.4], [-18, 5.5, 0], 62, 3.0);
      await talk('SARGENTO', 'Planta baja: comida y registro.', 2400);
      shot([2, 6.8, -7.6], [-26, 9.2, 0], 60, 3.2);
      await talk('SARGENTO', 'Primer piso: dormitorios. Segundo: los médicos.', 3200);
      shot([-4, 14.6, -7.2], [-27, 12, -1], 58, 3.4);
      await talk('SARGENTO', 'Y arriba, la radio y los generadores.', 2900);
      shot([4.5, 1.5, -9.6], [10.5, 1.5, -2.8], 48, 3.0);
      await talk('LAURA', 'Fede… todo esto se ve bien.', 2400, 1.35);
      await talk('FEDE', 'Demasiado bien.', 1700);
      await talk('LAURA', 'Callate. Es por Benja.', 2000);
      // ---- 5 · la médica se lleva al nene; la única regla ----
      medica.say('Soy la doctora Paz. Al nene lo reviso ahora mismo.', 3400); await sleep(3.8);
      await talk('LAURA', 'Voy con él.', 1600);
      await talk('FEDE', 'Yo los alcanzo. Primero el registro.', 2600);
      shot([14.5, 1.7, -6.6], [-14, 8.5, 0], 50, 7.0);
      await talk('SARGENTO', 'Una sola regla: de noche, nadie sale de la luz.', 3600);
      await sleep(2.6);
      // ---- 6 · Fede toma el control (v149): recorre el refugio hasta reencontrarse con Laura y Benja ----
      await exploreMall({ M, W, FY, MX, MZ, fede, benja, laura, medica, sgt, volu, extras });
      fade(1, 2.6); await sleep(3.0);
      S.cam = null;
    }
    // ============================================================
    //  Exploración libre del refugio. El movimiento lo lleva el motor (player.update); acá solo se prepara todo y se atienden las interacciones [E]
    //  (llaves, registro, hablar con la gente, salir). Las puertas de los locales usan world.doors (el motor ya muestra «[E] Abrir…» y «cerrada con llave»).
    //  Termina al hablar con Laura (ya registrado): devuelve el control a mallScene, que funde a negro y sigue con el cierre del capítulo.
    // ============================================================
    async function exploreMall(cx) {
      const { M, FY, MX, MZ, fede, benja, laura, medica, sgt, volu, extras } = cx, D = M.data, WZ = M.WZ;
      const WHO2 = Object.assign({ VOLUNTARIO: '#ffd6a0', MÉDICO: '#e6f4ff', ENFERMERA: '#e6f4ff', SOLDADO: '#c9e6a0', OPERADOR: '#cfe6ff', REFUGIADO: '#e8e0d0', REFUGIADA: '#e8e0d0', VECINO: '#e8e0d0', CAJERO: '#9fe6b8' }, WHO);
      const sayAs = (who, text, ms) => say(who, text, ms || 3200, WHO2[who] || '#e8e0d0');
      engineLevel(0); radioLevel(0);
      // ---- 1 · a negro y preparar todo detrás ----
      fade(1, 0.8); await sleep(1.1);
      const drop = (n) => { n.g.visible = false; const q = npcs.indexOf(n); if (q >= 0) npcs.splice(q, 1); if (n.g.parent) n.g.parent.remove(n.g); };
      drop(fede);                                                                     // el Fede de la escena pasa a ser el jugador
      const put = (n, x, y, z, yaw) => { n.script = null; n.g.position.set(x, y, z); n.g.rotation.y = yaw; n.frozen = false; n.turn = false; n.cullR = false; };
      // enfermería (piso 2, primer local del sur): Laura, Benja y la doctora
      const enf = (a, v) => ({ x: MX - 28 + a, z: MZ - (WZ + 0.6 + v), y: FY[2] });
      let e = enf(-1.0, 1.6); put(laura, e.x, e.y, e.z, 0); e = enf(-2.5, 2.2); put(benja, e.x, e.y, e.z, 0); e = enf(0.7, 4.5); put(medica, e.x, e.y, e.z, Math.PI);
      put(sgt, MX + 29.8, 0, MZ - 0.6, Math.PI / 2);
      extras.forEach((n) => { n.cullR = false; n.frozen = false; });
      extras.forEach((n) => { if (n === fede) return; const p = n.g.position;
        if (n.name === 'Voluntario') p.set(MX - 12, 0, MZ - 9.8 - M.DZ);                                                             // delante del mostrador, no adentro
        else if ((p.y || 0) > 1) p.z = MZ + Math.sign(p.z - MZ) * (M.VZ + 2.9);                                                       // los de las galerías, en el pasillo libre
      });
      const talkers = [];   // {n, label, lines, i}
      const addT = (n, label, lines) => talkers.push({ n, label, lines, i: 0 });
      addT(volu, 'VOLUNTARIA', ['Agua y una ración por persona. Después pasan por el registro.', 'Hoy hay sopa. Mañana, quién sabe.']);
      addT(sgt, 'SARGENTO', ['Una sola regla: de noche, nadie sale de la luz.', 'Podés recorrer todo. Menos donde dice «solo personal».', 'Las llaves de los depósitos… las tiene alguien. O las perdieron.']);
      extras.forEach((n) => {
        if (n === fede || n === laura || n === benja || n === medica || n === sgt || n === volu) return;
        if (n.name === 'Voluntario') addT(n, 'VOLUNTARIO', ['Si necesitás algo, preguntá. Pero de noche nadie sale.', 'Si buscás una llave, preguntale a Objetos Perdidos. Allá guardamos de todo.']);
        else if (/^Soldad/.test(n.name)) addT(n, 'SOLDADO', ['Circulá tranquilo.', 'Todo el refugio está bajo control.']);
        else addT(n, 'REFUGIADO', [['No hay mucho que ver. Es tranquilo.', 'Dicen que acá estamos a salvo.'], ['Yo vine hace dos días. Todavía no entiendo qué pasó.', 'Mejor no preguntar.']][talkers.length % 2]);
      });
      // gente de los locales (la define el mundo: showMall → data.npcSpecs)
      D.npcSpecs.forEach((sp) => {
        const o = { name: sp.name, x: sp.x, z: sp.z, yaw: sp.yaw, expr: 'neutral', shirt: sp.shirt, pants: sp.pants, skin: sp.skin, hair: sp.hair, hairColor: sp.hairColor };
        if (sp.glasses) o.glasses = true; if (sp.gear) o.gear = sp.gear; if (sp.capColor) o.capColor = sp.capColor;
        const n = new NPC(G.scene, o); n.frozen = false; n.turn = false; n.farBake = true; n.g.position.y = sp.y; npcs.push(n);
        addT(n, sp.label, sp.lines);
      });
      addT(medica, 'MÉDICA', ['Soy la doctora Paz. Al nene lo estoy revisando.', 'Tiene fiebre, pero está estable. Por ahora.']);
      addT(benja, 'BENJA', ['Papá, ¿hay chocolate acá?', 'La doctora me puso un cuento en la tele. No, mentira, no hay tele.']);
      // ---- 2 · límites del mundo y control de Fede ----
      world.bound.x = world.bound.xCity = world.bound.xFront = 1700;                 // el mall está lejos de la avenida (x ≈ −1000): sin esto el jugador quedaba pegado al borde
      player.pos.set(MX + 15.5, 0, MZ - 1.0); player.vel.set(0, 0, 0); player.yaw = Math.PI / 2; player.pitch = 0;
      const have = {}; let registered = false, busy = false, finishing = false, exploring = true, wantUse = false, padWas = false;
      let resolveDone; const done = new Promise((r) => { resolveDone = r; });
      // ---- 3 · cosas con las que se puede interactuar ([E]) ----
      const useables = [];
      const useable = (o) => { useables.push(o); return o; };
      D.keys.forEach((k) => {
        const u = useable({ pos: () => ({ x: k.x, z: k.z, y: k.y - 1.1 }), r: 2.3, face: 0.55, text: '[E] Agarrar la llave · ' + k.name, fn() {
          u.off = true; have[k.id] = true; k.g.visible = false; k.g.traverse((o) => { if (o.isLight) o.intensity = 0; });
          D.doors.forEach((d) => { if (d.keyId === k.id) { d.locked = false; d.lockMsg = ''; } });
          tone(880, 0.12, 0.06, 'triangle'); setTimeout(() => tone(1320, 0.18, 0.05, 'triangle'), 110);
          sayAs('FEDE', k.id === 'A' ? 'Una llave con etiqueta azul: «Laboratorio / Farmacia». Piso 2.' : k.id === 'B' ? 'Llave verde: «Depósito». Eso queda arriba, en el piso 3.' : 'Llave roja: «Mando / Generadores». Piso 3.', 3600);
        } });
      });
      useable({ pos: () => ({ x: MX - 28, z: MZ - (WZ - 2.0), y: 0 }), r: 2.4, text: '[E] Anotarte en el registro', async fn() {
        if (registered) { sayAs('VOLUNTARIA', 'Ya estás anotado, Fede. Andá con tu familia.', 3000); return; }
        busy = true;
        sayAs('VOLUNTARIA', 'Nombre y cuántos son.', 2200); await sleep(2.7);
        sayAs('FEDE', 'Federico. Somos tres: mi esposa Laura y mi hijo Benja.', 3200); await sleep(3.7);
        sayAs('VOLUNTARIA', 'Tomá la pulsera. No te la saques: con eso hay cama y comida.', 3400); await sleep(3.9);
        sayAs('VOLUNTARIA', 'Tu familia está en la enfermería, segundo piso. Escaleras eléctricas al fondo.', 3800); await sleep(4.2);
        registered = true; busy = false; objectiveSet('Encontrá a Laura y a Benja · enfermería, piso 2 (escaleras eléctricas al fondo). Podés explorar todo el refugio.');
      } });
      useable({ pos: () => ({ x: MX + 33, z: MZ, y: 0 }), r: 3.2, text: '[E] Salir', fn() { if (typeof BO !== 'undefined' && BO.onExit()) return; sayAs('SOLDADO', 'Nadie sale de noche. Es la regla.', 3000); } });
      talkers.forEach((t) => {
        const isL = false;
        useable({ pos: () => ({ x: t.n.g.position.x, z: t.n.g.position.z, y: t.n.g.position.y || 0 }), r: 2.7, face: 0.6, text: '[E] Hablar con ' + t.label.toLowerCase(), fn() {
          const p = player.pos, n = t.n; n.g.rotation.y = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z);
          sayAs(t.label, t.lines[t.i++ % t.lines.length], 3400);
        } });
      });
      useable({ pos: () => ({ x: laura.g.position.x, z: laura.g.position.z, y: laura.g.position.y || 0 }), r: 2.9, face: 0.55, bias: 1.2, text: '[E] Hablar con Laura', async fn() {
        const p = player.pos; laura.g.rotation.y = Math.atan2(p.x - laura.g.position.x, p.z - laura.g.position.z);
        if (!registered) { sayAs('LAURA', 'Fede… andá a registrarte primero, así nos dan la cama. Yo me quedo con Benja.', 3800); return; }
        if (finishing) return;
        if (!MS.canEnd()) { await MS.lauraTalk(); return; }
        if (!BO.finished()) { if (!BO.ran()) await BO.start(); else sayAs('LAURA', 'Fede, el sargento te necesita afuera. ¡Cuidate de las sombras!', 3000); return; }   // v171 · antes de cerrar: el apagón   // v170: antes de cerrar el capítulo hay que ayudar al refugio (misiones)
        finishing = true; busy = true;
        if (BA.done()) { sayAs('LAURA', 'Fede, estás pálido. ¿Qué pasó abajo?', 2800); await sleep(3.2); sayAs('FEDE', 'Hay gente en el sótano. La voz de la radio era de ellos. El sargento los dejó encerrados.', 3800); await sleep(4.2); sayAs('LAURA', 'Entonces la luz de este lugar… no es para protegernos.', 3400); await sleep(3.8); }   // v194
        if (BA.up()) await BA.finale(laura);   // v198 · Marta sube a agradecerle y avisa de la radio
        if (BO.ran()) { sayAs('LAURA', 'Esas cosas… entraron por la luz, Fede. Y la radio lo había dicho.', 3400); await sleep(3.8); sayAs('FEDE', 'El sargento lo sabía. Este lugar es un cebo.', 3000); await sleep(3.4); }
        sayAs('LAURA', 'Ya está mejor. La doctora le dio algo para la fiebre.', 3200); await sleep(3.6);
        sayAs('FEDE', 'Gracias a Dios.', 1800); await sleep(2.2);
        sayAs('LAURA', 'Fede… ¿no te parece raro que nadie pregunte nada?', 3000); await sleep(3.4);
        sayAs('FEDE', 'Mañana lo hablamos. Hoy… hoy durmamos bajo una luz.', 3200); await sleep(3.6);
        sayAs('BENJA', 'Papá, acá la luz no se apaga.', 2400); await sleep(3.0);
        exploring = false; resolveDone();
      } });
      // ---- v170 · misiones del refugio (06_misiones_del_refugio.js) ----
      const MS = createMissions({ M, D, FY, MX, MZ, WZ, laura, benja, medica, sgt, have, useable, talkers, getReg: () => registered, setBusy: (v) => { busy = v; }, sayAs });
      const BO = createBlackoutAct({ M, FY, MX, MZ, WZ, laura, sgt, talkers, setBusy: (v) => { busy = v; }, sayAs, useable, MS });   // v171 · El apagón
      window.__APAGON = BO;
      const BA = createBasementAct({ MX, MZ, sgt, getReg: () => registered, useable, sayAs, setBusy: (v) => { busy = v; }, MS });   // v194 · Los del sótano (opcional)
      window.__SOTANO = BA;
      window.__MISIONES = MS; window.__USEABLES = useables;   // (para las pruebas automáticas)
      // ---- v190 · cajeros automáticos ([E]): los 9 del anexo (M.anexo.servicios.cajeros) y los del atrio (M.galerias.data.cajeros). Solo muestran un aviso: no entregan nada, no tocan misiones ni el apagón ----
      const ATM_MSG = ['SIN SERVICIO · SIN ENERGÍA EN LA RED', 'ERROR 51 · SIN CONEXIÓN CON EL BANCO'];
      const cajeros = [].concat((M.anexo && M.anexo.servicios && M.anexo.servicios.cajeros) || [], (M.galerias && M.galerias.data && M.galerias.data.cajeros) || []);
      cajeros.forEach((c) => {
        let used = 0;
        useable({ pos: () => ({ x: MX + c.x, z: MZ + c.z, y: 0 }), r: 2.3, face: 0.35, text: '[E] Usar el cajero', fn() {
          tone(180, 0.16, 0.05, 'square'); setTimeout(() => tone(140, 0.22, 0.05, 'square'), 170);
          if (used < 2) sayAs('CAJERO', ATM_MSG[used], 2600); else sayAs('FEDE', 'Nada. Sin luz en la red, esto es un cajón con pantalla.', 2800);
          used++;
        } });
      });
      window.__CAJEROS = cajeros.length;   // (para las pruebas automáticas)
      // ---- v188 · mapa del refugio (08_mapa_del_mall.js): botón «MAPA», tecla M (o Q / X del mando / botón del celular), un plano por piso ----
      const MAP = createMallMap({ M, MX, MZ, player, goals: () => MS.guideRows(), allowed: () => exploring && !finishing && !window.__CUTSCENE && !window.__PAUSED && !window.__ENDING });
      window.__MAPA = MAP;
      // ---- 4 · entrada de teclado y mando ----
      const onKey = (ev) => { if (!exploring || ev.repeat || window.__PAUSED || window.__MAPA_ABIERTO || window.INPUT.capturing || window.INPUT.uiKey(ev)) return; if (window.INPUT.matches(ev, 'interact')) wantUse = true; };
      document.addEventListener('keydown', onKey);
      S.explore = (dt) => {
        if (!exploring) return;
        MS.tick(dt, performance.now() * 0.001);
        BO.tick(dt, performance.now() * 0.001);
        BA.tick(dt);
        const gp = window.INPUT.connectedPad && window.INPUT.connectedPad();
        const padNow = !!(gp && window.INPUT.padOf('interact').some((b) => b != null && b >= 0 && window.INPUT.padOn(gp, b)));
        if (padNow && !padWas && !window.__MAPA_ABIERTO) wantUse = true; padWas = padNow;   // v188: con el mapa abierto, A no usa lo que hay detrás
        const px = player.pos.x, pz = player.pos.z, py = player.pos.y || 0, f = player.forward();
        let best = null, bd = 1e9;
        for (const u of useables) {
          if (u.off) continue;
          const q = u.pos(), dx = q.x - px, dz = q.z - pz, d = Math.hypot(dx, dz);
          if (d > u.r || Math.abs(q.y - py) > 1.9) continue;
          if (u.face && d > 0.5 && (dx / d) * f.x + (dz / d) * f.z < u.face) continue;
          if (d - (u.bias || 0) < bd) { bd = d - (u.bias || 0); best = u; }
        }
        window.STORY_PROMPT = best && !busy ? best.text : '';
        if (wantUse) { wantUse = false; if (best && !busy) Promise.resolve(best.fn()).catch((err) => console.error('[cap2] interacción', err)); }
      };
      // ---- 5 · arrancar ----
      S.cam = null; setBars(false); window.__CUTSCENE = false; window.PHONE_IS_OPEN = false; window.STORY_PROMPT = '';
      objectiveSet('Registrate: mostrador REGISTRO, planta baja, al fondo a la izquierda. Podés recorrer el refugio.');
      fade(0, 1.4); await sleep(1.6);
      sayAs('FEDE', 'Primero el registro. Después busco a Laura y a Benja.', 3800);
      if (typeof notify === 'function') notify('Tocá MAPA (o la tecla M) para ver el refugio por piso');
      await done;
      // ---- 6 · cierre: se congela el control y vuelve a mallScene ----
      MAP.destroy(); window.__MAPA = null; MS.guideOff();   // v188 · v201: quita los puntos en pantalla
      document.removeEventListener('keydown', onKey); S.explore = null; window.STORY_PROMPT = '';
      window.__CUTSCENE = true; window.PHONE_IS_OPEN = true; setBars(true);
    }
    // ============================================================
    //  MISIONES DEL REFUGIO (v170). Tres hilos principales (hay que cerrarlos para poder terminar el capítulo) y cuatro favores (hay que hacer al menos 2):
    //    · LA FIEBRE DE BENJA (principal): antipiréticos de la FARMACIA (puerta azul, piso 2) + agua del mostrador AGUA → doctora Paz.
    //    · LUZ PARA EL REFUGIO (principal): el sargento pide 3 fusibles (locales de los pisos 1, 2 y 3) → generador del cuarto de GENERADORES (piso 3, puerta roja) → sargento.
    //    · LA OTRA VOZ (principal): el operador de radio necesita una batería (TALLER) → sintonizar la radio (3 veces) → se oye «la otra voz».
    //    · Favores: peluche de la nieta de Rosa (plaza de las Flores) · cobijas para don Aurelio (lavanderías) · latas para el cocinero (bodegas) · carta de Mariela a Julián y la respuesta.
    //  Los objetos son mallas pequeñas con columna de luz, creadas DESPUÉS del StaticBatch (nunca se funden). Todo se coloca con DATA.rooms (locales reales del mundo).
    //  Tiempo estimado (por distancias y diálogos, sin haberlo jugado): principales ≈ 25 min + favores ≈ 15 min + registro/recorrido ≈ 5 min.
    // ============================================================
    function createMissions(c) {
      const { M, D, FY, MX, MZ, WZ, laura, benja, medica, sgt, have, getReg, setBusy, sayAs } = c, useable = c.useable;
      const scene = G.scene, rooms = D.rooms || [], RDB = WZ + 0.6, FLOOR = ['la planta baja', 'el piso 1', 'el piso 2', 'el piso 3'];
      const rpos = (r, a, v, y) => ({ x: MX + r.xi + a * r.dirA, z: MZ + r.s * (RDB + v), y: r.yb, h: (y === undefined ? 0.9 : y) });
      const used = new Set(), inv = {}, st = { fever: 0, power: 0, radio: 0, teddy: 0, blanket: 0, cans: 0, letter: 0, tune: 0 };
      const MAINS = ['fever', 'power', 'radio'], SIDES = ['teddy', 'blanket', 'cans', 'letter'];
      const doneN = () => MAINS.concat(SIDES).filter((k) => st[k] === 99).length, sidesDone = () => SIDES.filter((k) => st[k] === 99).length;
      const canEnd = () => MAINS.every((k) => st[k] === 99) && sidesDone() >= 2;
      const oe = document.getElementById('objectiveText'); if (oe) oe.style.whiteSpace = 'pre-line';
      const oh = document.getElementById('objectiveHint');
      // ---- elegir locales (abiertos, distintos, repartidos por piso) ----
      const pickRooms = (re, n, extra) => {
        let cand = rooms.filter((r) => r.st === 'o' && re.test(r.name) && !used.has(r)); const out = [], floors = new Set();
        cand.sort((a, b) => (floors.has(a.k) ? 1 : 0) - (floors.has(b.k) ? 1 : 0) || a.k - b.k || a.g - b.g);
        while (out.length < n && cand.length) { cand.sort((a, b) => (floors.has(a.k) ? 1 : 0) - (floors.has(b.k) ? 1 : 0)); const r = cand.shift(); out.push(r); used.add(r); floors.add(r.k); }
        if (out.length < n && extra) out.push(...pickRooms(extra, n - out.length));
        return out;
      };
      const one = (re, st2) => rooms.find((r) => re.test(r.name) && (!st2 || r.st === st2)) || rooms.find((r) => re.test(r.name));
      // ---- objetos que se agarran ----
      const items = [], hooks = {};
      const mkItem = (id, label, color, p, take) => {
        const g = new THREE.Group(); g.userData.dyn = true; g.visible = false;
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshBasicMaterial({ color })));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })));
        // v201 · baliza: haz fino + haz ancho tenue (3,2 m: se ve de lejos sin atravesar el cielorraso) y un aro pulsante en el piso
        const bm = (op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8, 1, true), bm(0.42)); beam.position.y = 1.6; g.add(beam);
        const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.2, 12, 1, true), bm(0.13)); beam2.position.y = 1.6; g.add(beam2);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.52, 28), bm(0.6)); ring.rotation.x = -Math.PI / 2; ring.position.y = -p.h + 0.05; g.add(ring);
        g.position.set(p.x, p.y + p.h, p.z); scene.add(g);
        const it = { id, g, ring, y0: p.y + p.h, ph: Math.random() * 6, got: false };
        it.u = useable({ pos: () => ({ x: p.x, z: p.z, y: p.y }), r: 2.4, face: 0.25, bias: -0.2, text: '[E] Agarrar · ' + label, off: true, fn() {
          it.got = true; it.u.off = true; g.visible = false; inv[id] = (inv[id] || 0) + 1; tone(990, 0.1, 0.05, 'triangle'); setTimeout(() => tone(1480, 0.14, 0.04, 'triangle'), 90);
          if (take) take(inv[id]); refresh();
        } });
        items.push(it); return it;
      };
      const reveal = (it) => { if (it.got) return; it.g.visible = true; it.u.off = false; };
      const hideAll = (id) => items.forEach((it) => { if (it.id === id) { it.g.visible = false; it.u.off = true; } });
      // ---- gente nueva (dadores de favores) ----
      const free = (x, z, yb) => {   // primer punto libre alrededor de (x,z) según los colisionadores reales
        const cols = world.colliders || [], hit = (px, pz) => cols.some((q) => px > q.minX - 0.6 && px < q.maxX + 0.6 && pz > q.minZ - 0.6 && pz < q.maxZ + 0.6 && (q.y0 === undefined || (q.y0 <= yb + 1.6 && q.y1 >= yb + 0.2)));
        for (let r = 0; r < 7; r += 0.7) for (let a = 0; a < 6.3; a += 0.7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!hit(px, pz)) return { x: px, z: pz }; }
        return { x, z };
      };
      const mkNpc = (o, yb) => { const q = free(o.x, o.z, yb); const n = new NPC(G.scene, Object.assign({ expr: 'neutral' }, o, q)); n.g.position.y = yb; n.frozen = false; n.turn = false; n.farBake = true; npcs.push(n); return n; };
      const VZ2 = M.VZ + 2.9;
      const rosa = mkNpc({ name: 'Rosa', x: MX - 143, z: MZ - 3, yaw: Math.PI / 2, shirt: 0xc86a3a, pants: 0x3a3a48, skin: 0xd9a07a, hair: 'bun', hairColor: 0x8a8a8a }, 0);
      const aurelio = mkNpc({ name: 'Don Aurelio', x: MX - 48, z: MZ + VZ2, yaw: Math.PI, shirt: 0x4a8a4a, pants: 0x2b2b33, skin: 0xb9805a, hair: 'bald', hairColor: 0x8a8a8a }, FY[1]);
      const mariela = mkNpc({ name: 'Mariela', x: MX - 95, z: MZ - VZ2, yaw: 0, shirt: 0x8b4fc7, pants: 0x3a5a7a, skin: 0xf0b090, hair: 'long', hairColor: 0x2a1c12 }, FY[3]);
      const julian = mkNpc({ name: 'Julián', x: MX - 18, z: MZ + 7, yaw: -Math.PI / 2, shirt: 0x2f6fd6, pants: 0x2b2b33, skin: 0xe0a074, hair: 'short', hairColor: 0x111111, glasses: true }, 0);
      const cook = npcs.find((n) => /^Cocinero/.test(n.name)) || mkNpc({ name: 'Cocinero', x: MX - 8, z: MZ - 7, yaw: Math.PI, shirt: 0xe0702a, pants: 0x2b3a67, skin: 0xd9a07a, hair: 'short', hairColor: 0x2a1c12 }, 0);
      const opRadio = npcs.find((n) => n.name === 'Operador de radio');
      // ---- objetivo en pantalla ----
      const roomK = (re) => { const r = one(re); return r ? FLOOR[r.k] : 'el refugio'; };
      function refresh() {
        window.STORY_PROGRESS = Math.min(0.985, 0.55 + 0.43 * (doneN() + (hooks.extra ? hooks.extra() : 0)) / 10);
        if (hooks.obj) { const o = hooks.obj(); if (o) { objectiveSet(o); if (oh) oh.textContent = ''; return; } }
        if (st.fever === 0 && !doneN()) return;
        const L = ['MISIONES ' + doneN() + '/7'];
        if (canEnd()) L.push('▸ Volvé con Laura y Benja · enfermería, piso 2.');
        else {
          if (st.fever === 1) L.push('▸ Fiebre de Benja: antipiréticos ' + (inv.pill ? '✓' : '(FARMACIA, piso 2, puerta azul · la llave azul está en OBJETOS PERDIDOS)') + ' + agua ' + (inv.water ? '✓' : '(mostrador AGUA, planta baja)') + ' → doctora Paz.');
          if (st.power === 1) L.push('▸ Luz: fusibles ' + Math.min(3, inv.fuse || 0) + '/3 → generador (GENERADORES, piso 3, puerta roja · llave verde en INFORMACIÓN → DEPÓSITO → llave roja).');
          if (st.power === 2) L.push('▸ Luz: el generador ya anda. Avisale al sargento.');
          if (st.radio === 1) L.push('▸ Radio: buscá una batería ' + (inv.bat ? '✓ → llevásela al operador' : '(TALLER, ' + roomK(/TALLER/) + ')'));
          if (st.radio === 2) L.push('▸ Radio: sintonizá la radio con el operador (' + (3 - st.tune) + ' veces más).');
          if (st.teddy === 1) L.push('▸ Rosa: encontrá el peluche de su nieta (plaza central, cerca de la fuente).');
          if (st.blanket === 1) L.push('▸ Don Aurelio: cobijas ' + Math.min(2, inv.blanket || 0) + '/2 (LAVANDERÍAS).');
          if (st.cans === 1) L.push('▸ Cocinero: latas ' + Math.min(3, inv.can || 0) + '/3 (BODEGAS).');
          if (st.letter === 1) L.push('▸ Mariela: llevá su carta a Julián (planta baja, cerca de la entrada).');
          if (st.letter === 2) L.push('▸ Julián te dio una respuesta: llevásela a Mariela (piso 3).');
          if (hooks.lines) hooks.lines().forEach((x) => L.push(x));   // v194: líneas opcionales (Los del sótano)
          if (L.length === 1) L.push('▸ Hablá con el sargento, el operador de radio y la gente que necesita ayuda.');
          if (st.fever === 99 && L.length > 1 && !MAINS.every((k) => st[k] === 99)) { /* seguir */ }
        }
        if (oe) objectiveSet(L.join('\n'));
        const av = []; if (st.teddy === 0) av.push('Rosa (plaza de las Flores)'); if (st.blanket === 0) av.push('don Aurelio (piso 1)'); if (st.cans === 0) av.push('el cocinero (comedor)'); if (st.letter === 0) av.push('Mariela (piso 3)');
        if (oh) oh.textContent = av.length && !canEnd() ? 'Favores: ' + av.join(' · ') + ' · hacé al menos 2 (' + sidesDone() + '/2)' : '';
      }
      const any = (...a) => a[Math.floor(Math.random() * a.length)];   // v204: variedad en lo que dicen cuando ya no hay nada que hacer
      const asks = {}; const nudge = (k, who) => ((asks[k] = (asks[k] || 0) + 1) >= 3 ? [[who, 'Si te perdés, abrí el mapa (M): los puntos amarillos marcan dónde está.', 3.6]] : []);   // v204: a la 3.ª vez que vuelves sin avanzar, te dicen cómo ubicarlo
      const talk = async (n, lines) => {
        setBusy(true); if (n) { const p = player.pos; n.g.rotation.y = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z); }
        for (const [who, t, s] of lines) { const d = Math.max(s || 3, Math.min(7.5, 0.8 + String(t).length / 24)); sayAs(who, t, d * 1000 + 300); await sleep(d); }
        setBusy(false);
      };
      const chime = () => { tone(660, 0.12, 0.05, 'triangle'); setTimeout(() => tone(880, 0.12, 0.05, 'triangle'), 120); setTimeout(() => tone(1320, 0.22, 0.05, 'triangle'), 250); };
      const finish = (k, label) => { st[k] = 99; chime(); refresh(); if (oh && canEnd()) oh.textContent = ''; setTimeout(() => sayAs('MISIÓN', '✓ ' + label + ' · ' + doneN() + '/7', 3000), 400); };
      const giver = (n, label, bias, fn) => useable({ pos: () => ({ x: n.g.position.x, z: n.g.position.z, y: n.g.position.y || 0 }), r: 2.8, face: 0.55, bias: bias || 1.0, text: '[E] Hablar con ' + label, fn });
      const R = c.rooms2 = {};
      // ===== LA FIEBRE DE BENJA =====
      const pharm = one(/FARMACIA/, 'LA') || one(/LABORAT/), aguaR = one(/^AGUA$/);
      R.pill = mkItem('pill', 'antipiréticos', 0x7fe8ff, pharm ? rpos(pharm, 2.9, 2.6) : { x: MX - 20, z: MZ - 20, y: FY[2], h: 0.9 }, () => sayAs('FEDE', 'Antipiréticos infantiles. Con esto le baja la fiebre. Falta el agua.', 3400));
      R.water = mkItem('water', 'agua potable', 0x4aa8ff, aguaR ? rpos(aguaR, 0, -1.5, 1.35) : { x: MX - 20, z: MZ - 9, y: 0, h: 1.35 }, () => sayAs('FEDE', 'Una botella de agua potable, cerrada. Se la llevo a la doctora.', 3200));
      const paz = giver(medica, 'la doctora Paz', 1.2, async () => {
        if (st.fever === 0) { await talk(medica, [['MÉDICA', 'Benja tiene fiebre y no me quedan antipiréticos. Hablá primero con Laura.', 3.4]]); return; }
        if (st.fever === 99) { await talk(medica, [['MÉDICA', any('Ya está durmiendo. Gracias por el medicamento, Fede.', 'Benja descansa. Si cambia algo, te aviso enseguida.', 'La fiebre bajó. Ahora lo que necesita es sueño.'), 3]]); return; }
        if (!(inv.pill && inv.water)) { await talk(medica, [['MÉDICA', 'Necesito dos cosas: antipiréticos (la farmacia del piso 2 está cerrada con llave azul) y agua potable para dárselos.', 4.4], ['MÉDICA', 'Falta: ' + [!inv.pill ? 'los antipiréticos' : '', !inv.water ? 'el agua' : ''].filter(Boolean).join(' y ') + '.', 2.6], ...nudge('fever', 'MÉDICA')]); return; }
        inv.pill = 0; inv.water = 0;
        await talk(medica, [['MÉDICA', 'Esto es justo lo que necesitaba. Dame un minuto…', 3], ['FEDE', '¿Va a estar bien?', 1.8], ['MÉDICA', 'La fiebre va a ceder esta noche. Te lo prometo.', 3], ['BENJA', 'Papá… ya no me duele la cabeza.', 2.6]]);
        finish('fever', 'La fiebre de Benja');
      });
      // ===== LUZ PARA EL REFUGIO =====
      const fuseRooms = pickRooms(/DORMITORIO|FAMILIAS|NIÑOS|BAÑOS|DUCHAS|TALLER|BODEGA|LAVANDER/, 3);
      const FUSE_FLOORS = [1, 2, 3]; const fr = []; FUSE_FLOORS.forEach((k) => { const r = rooms.find((q) => q.k === k && q.st === 'o' && q.wing && !used.has(q) && /DORMITORIO|FAMILIAS|NIÑOS|BAÑOS|DUCHAS|TALLER|BODEGA|LAVANDER|URGENC/.test(q.name)) || fuseRooms.find((q) => q.k === k); if (r) { used.add(r); fr.push(r); } });
      while (fr.length < 3 && fuseRooms.length) fr.push(fuseRooms.pop());
      R.fuses = fr.map((r, q) => mkItem('fuse', 'fusible ' + (q + 1) + '/3', 0xffd23a, rpos(r, 3.1 - q * 0.4, 2.4 + q * 0.5), () => sayAs('FEDE', 'Un fusible grande, de los industriales. Van ' + Math.min(3, inv.fuse) + ' de 3.', 3000)));
      const genR = one(/GENERAD/, 'LC') || one(/MANDO/, 'LC') || one(/GENERAD/);
      const gen = genR ? rpos(genR, 0, 3.4) : { x: MX - 30, z: MZ - 20, y: FY[3], h: 0 };
      const genU = useable({ pos: () => ({ x: gen.x, z: gen.z, y: gen.y }), r: 3.0, bias: 0.4, text: '[E] Generador de respaldo', async fn() {
        if (st.power === 0) { await talk(null, [['FEDE', 'El generador de respaldo. Está apagado. Mejor pregunto al sargento antes de tocar nada.', 3.4]]); return; }
        if (st.power >= 2) { await talk(null, [['FEDE', 'Ya está andando. Se siente la vibración en el piso.', 2.8]]); return; }
        if ((inv.fuse || 0) < 3) { await talk(null, [['FEDE', 'Tiene tres portafusibles vacíos. Me faltan ' + (3 - (inv.fuse || 0)) + ' fusibles.', 3.2]]); return; }
        setBusy(true); inv.fuse = 0; tone(80, 1.2, 0.08, 'sawtooth'); sayAs('FEDE', 'Uno… dos… tres. Ahora la palanca.', 2400); await sleep(2.6);
        fade(0.9, 0.1); tone(60, 1.6, 0.1, 'sawtooth'); await sleep(1.4); fade(0, 0.5); tone(220, 0.5, 0.06, 'triangle'); setTimeout(() => tone(330, 0.5, 0.05, 'triangle'), 250); await sleep(1.0);
        sayAs('FEDE', 'Las luces parpadean… y se quedan firmes. Listo.', 3000); await sleep(3.2);
        st.power = 2; setBusy(false); refresh();
      } });
      const sg = giver(sgt, 'el sargento', 1.2, async () => {
        if (hooks.sgt && await hooks.sgt()) return;
        if (!getReg()) { await talk(sgt, [['SARGENTO', 'Primero anotate en el registro. Después hablamos.', 2.8]]); return; }
        if (st.power === 0) {
          await talk(sgt, [['SARGENTO', 'Fede, ¿verdad? Tengo un problema. El generador de respaldo del piso 3 se apagó y sin él, la mitad de las luces cae de noche.', 5], ['SARGENTO', 'Hacen falta tres fusibles industriales. Hay de sobra en los locales, pero nadie sube a buscarlos.', 4.2], ['SARGENTO', 'El cuarto de generadores tiene puerta roja. La llave… está en el DEPÓSITO. Y la del depósito, en el mostrador de INFORMACIÓN.', 5], ['FEDE', 'Me encargo.', 1.6]]);
          st.power = 1; R.fuses.forEach(reveal); refresh();
        } else if (st.power === 1) await talk(sgt, [['SARGENTO', 'Fusibles: ' + Math.min(3, inv.fuse || 0) + ' de 3. Tienen que estar en dormitorios, baños o talleres, en los pisos de arriba.', 4], ...nudge('power', 'SARGENTO')]);
        else if (st.power === 2) { await talk(sgt, [['SARGENTO', 'Se ve la diferencia. Hace una hora que no había tanta luz.', 3.2], ['SARGENTO', 'Tenés crédito conmigo, Fede. Si querés ayudar más, la gente de abajo necesita manos.', 4]]); finish('power', 'Luz para el refugio'); }
        else await talk(sgt, [['SARGENTO', any('Una sola regla: de noche, nadie sale de la luz.', 'Con luz se duerme mejor. Aprovechala.', 'Los turnos de guardia ya están armados. Descansá cuando puedas.'), 3]]);
      });
      // ===== LA OTRA VOZ =====
      const tallR = pickRooms(/TALLER/, 1)[0];
      R.bat = mkItem('bat', 'batería de radio', 0x7dff6a, tallR ? rpos(tallR, 3.1, 2.6) : { x: MX - 40, z: MZ - 20, y: FY[1], h: 0.9 }, () => sayAs('FEDE', 'Una batería de camión, pesada, todavía con carga. Para la radio.', 3200));
      const op = opRadio ? giver(opRadio, 'el operador de radio', 1.3, async () => {
        if (!getReg()) { await talk(opRadio, [['OPERADOR', 'Solo estática. Anotate primero en el registro.', 2.6]]); return; }
        if (st.radio === 0) { await talk(opRadio, [['OPERADOR', 'Esta radio capta algo a veces. Una voz que repite coordenadas. Pero la batería se está muriendo.', 4.6], ['OPERADOR', 'En los talleres debe haber una de repuesto. ¿Me la traés?', 3]]); st.radio = 1; reveal(R.bat); refresh(); return; }
        if (st.radio === 1) { if (!inv.bat) { await talk(opRadio, [['OPERADOR', 'Una batería, en alguno de los TALLERES. Sin eso no sintonizo nada.', 3.4], ...nudge('radio', 'OPERADOR')]); return; }
          inv.bat = 0; await talk(opRadio, [['OPERADOR', 'Esa sirve. Dame un segundo…', 2.4], ['OPERADOR', 'Listo. Ahora girá la perilla vos: tenés mejor oído que yo. Está en el escritorio.', 3.6]]); st.radio = 2; tuneU.off = false; refresh(); return; }
        if (st.radio === 2) { await talk(opRadio, [['OPERADOR', 'Probá la perilla del escritorio. Despacito.', 2.6]]); return; }
        await talk(opRadio, [['OPERADOR', 'No se lo cuentes a nadie todavía. El sargento no quiere pánico.', 3.4]]);
      }) : null;
      const rr = one(/RADIO|COMUNIC/), tp = rr ? rpos(rr, -1.2, 2.5) : { x: opRadio ? opRadio.g.position.x : MX, z: opRadio ? opRadio.g.position.z : MZ, y: 0 };
      const TUNE = [
        [['RADIO', '…kksshh… …sector norte… …kkshh… …repito, sector…', 2.6], ['FEDE', 'Solo estática. Más despacio.', 1.8]],
        [['RADIO', '…coordenadas… tres, siete, cuatro… …el mall no es un refugio…', 3.4], ['FEDE', '¿Escuchaste eso?', 1.6]],
        [['RADIO', '«No entren a la luz. Ellos no se apagan. La plaza los atrae.»', 4.2], ['RADIO', '…kkshhh… …si me oyen… no abran la puerta del sótano…', 3.4], ['FEDE', 'Tengo que contárselo a Laura. Esto no es lo que nos dijeron.', 3.2]],
      ];
      const tuneU = useable({ pos: () => ({ x: tp.x, z: tp.z, y: tp.y }), r: 3.0, bias: 1.6, text: '[E] Girar la perilla de la radio', off: true, async fn() {
        if (st.radio !== 2) return;
        const q = st.tune++; await talk(null, TUNE[Math.min(q, 2)]); tone(300 + q * 150, 0.3, 0.05, 'sawtooth');
        if (st.tune >= 3) { tuneU.off = true; finish('radio', 'La otra voz'); } else refresh();
      } });
      // ===== FAVORES =====
      R.teddy = mkItem('teddy', 'peluche', 0xff7ac8, { x: MX + (M.PX || -68) + 4.2, z: MZ + 2.6, y: 0, h: 0.8 }, () => sayAs('FEDE', 'Un osito de peluche sin una oreja. Seguro es el de la nieta de Rosa.', 3200));
      giver(rosa, 'Rosa', 1.0, async () => {
        if (!getReg()) { await talk(rosa, [['ROSA', 'Bienvenido, hijo. Anotate en el registro y volvé.', 2.8]]); return; }
        if (st.teddy === 0) { await talk(rosa, [['ROSA', 'Mi nieta no duerme sin su osito. Se le cayó cerca de la fuente, en la plaza central, cuando corrió a ver las palmeras.', 5], ['ROSA', 'Yo ya no llego caminando hasta allá. ¿Me lo buscás?', 2.6]]); st.teddy = 1; reveal(R.teddy); refresh(); }
        else if (st.teddy === 1) { if (!inv.teddy) { await talk(rosa, [['ROSA', 'Un osito marrón, sin una oreja. Cerca de la fuente.', 3], ...nudge('teddy', 'ROSA')]); return; }
          inv.teddy = 0; await talk(rosa, [['ROSA', '¡Es él! Dios te bendiga, hijo. Esta noche duerme tranquila.', 3.6]]); finish('teddy', 'El osito de la nieta de Rosa'); }
        else await talk(rosa, [['ROSA', any('Que Dios te cuide, hijo.', 'Mi nieta ya duerme abrazada al osito.', 'Pasá por acá cuando quieras, hijo. Siempre hay un café.'), 2.6]]);
      });
      const lav = pickRooms(/LAVANDER/, 2, /DORMITORIO|FAMILIAS|BAÑOS/);
      R.blank = lav.map((r, q) => mkItem('blanket', 'cobija ' + (q + 1) + '/2', 0xc88aff, rpos(r, 3.1, 2.6 + q * 0.4), () => sayAs('FEDE', 'Una cobija limpia, doblada. Van ' + Math.min(2, inv.blanket) + ' de 2.', 2800)));
      giver(aurelio, 'don Aurelio', 1.0, async () => {
        if (!getReg()) { await talk(aurelio, [['AURELIO', 'Anotate primero, muchacho.', 2.4]]); return; }
        if (st.blanket === 0) { await talk(aurelio, [['AURELIO', 'Mi señora y yo dormimos con frío. Hay cobijas limpias en las LAVANDERÍAS, pero con estas piernas…', 4.6], ['AURELIO', 'Con dos nos alcanza. ¿Me hacés el favor?', 2.4]]); st.blanket = 1; R.blank.forEach(reveal); refresh(); }
        else if (st.blanket === 1) { if ((inv.blanket || 0) < 2) { await talk(aurelio, [['AURELIO', 'Dos cobijas, de las lavanderías. Llevás ' + (inv.blanket || 0) + '.', 3], ...nudge('blanket', 'AURELIO')]); return; }
          inv.blanket = 0; await talk(aurelio, [['AURELIO', 'Qué calor de cobija. Mi señora te lo va a agradecer toda la vida.', 3.6]]); finish('blanket', 'Cobijas para don Aurelio'); }
        else await talk(aurelio, [['AURELIO', any('Dormimos como reyes, gracias a vos.', 'Mi señora pregunta por vos todas las mañanas.', 'Con esas cobijas ya ni se siente el frío del piso.'), 2.8]]);
      });
      const bod = pickRooms(/BODEGA|DEPÓSITO/, 3, /TALLER|BAÑOS|DUCHAS|LAVANDER/);
      R.cans = bod.map((r, q) => mkItem('can', 'lata ' + (q + 1) + '/3', 0xff9a3a, rpos(r, 3.2 - q * 0.3, 2.3 + q * 0.5), () => sayAs('FEDE', 'Una lata de conserva sin abollar. Van ' + Math.min(3, inv.can) + ' de 3.', 2800)));
      giver(cook, 'el cocinero', 1.2, async () => {
        if (!getReg()) { await talk(cook, [['COCINERO', 'La ración la da la voluntaria del mostrador. Primero el registro.', 3]]); return; }
        if (st.cans === 0) { await talk(cook, [['COCINERO', 'Se me terminan las latas. En las BODEGAS de los pisos de arriba quedó mucha conserva de los locales.', 4.4], ['COCINERO', 'Con tres latas hago sopa para toda la noche. ¿Podés?', 2.8]]); st.cans = 1; R.cans.forEach(reveal); refresh(); }
        else if (st.cans === 1) { if ((inv.can || 0) < 3) { await talk(cook, [['COCINERO', 'Tres latas de las bodegas. Llevás ' + (inv.can || 0) + '.', 2.8], ...nudge('cans', 'COCINERO')]); return; }
          inv.can = 0; await talk(cook, [['COCINERO', 'Esto es oro. Mañana hay sopa con sabor, ya vas a ver.', 3.4]]); finish('cans', 'Latas para el comedor'); }
        else await talk(cook, [['COCINERO', any('Gracias por las latas. Hoy hay sopa de verdad.', 'Probá la sopa antes de que se acabe.', 'Con lo que trajiste alcanza para dos noches más.'), 3]]);
      });
      giver(mariela, 'Mariela', 1.0, async () => {
        if (!getReg()) { await talk(mariela, [['MARIELA', 'Anotate en el registro y después hablamos.', 2.6]]); return; }
        if (st.letter === 0) { await talk(mariela, [['MARIELA', 'Tengo una carta para Julián, el de los anteojos, que anda por la planta baja cerca de la entrada. Es mi hermano.', 4.8], ['MARIELA', 'Yo no bajo: los soldados me miran raro. ¿Se la llevás? Y si te contesta, traeme la respuesta.', 4.4]]); st.letter = 1; inv.letter = 1; chime(); refresh(); }
        else if (st.letter === 1) await talk(mariela, [['MARIELA', 'Julián, el de los anteojos, planta baja, cerca de la entrada.', 3], ...nudge('letter', 'MARIELA')]);
        else if (st.letter === 2) { if (!inv.reply) { await talk(mariela, [['MARIELA', 'Julián te tiene que dar una respuesta.', 2.6]]); return; }
          inv.reply = 0; await talk(mariela, [['MARIELA', '… … Está bien. Está vivo y está bien. Gracias, de verdad.', 3.8]]); finish('letter', 'La carta de Mariela'); }
        else await talk(mariela, [['MARIELA', any('Gracias por todo, Fede.', 'Leí la respuesta de Julián cien veces. Está bien. Está vivo.', 'Cuando esto termine, te debo una cena.'), 2.8]]);
      });
      giver(julian, 'Julián', 1.0, async () => {
        if (!getReg()) { await talk(julian, [['JULIÁN', 'Anotate primero en el registro.', 2.4]]); return; }
        if (st.letter === 1 && inv.letter) { inv.letter = 0; await talk(julian, [['JULIÁN', '¿De Mariela? ¡Mi hermana! Pensé que no había salido de la avenida.', 3.4], ['JULIÁN', 'Dame un minuto… Listo. Llevale esto. Decile que estoy bien, que no se preocupe.', 4]]); inv.reply = 1; st.letter = 2; chime(); refresh(); }
        else if (st.letter === 2) await talk(julian, [['JULIÁN', 'Llevale la respuesta a Mariela, piso 3.', 2.8]]);
        else await talk(julian, [['JULIÁN', any('Acá nadie sale de noche. Pero mientras haya luz…', 'Mi hermana siempre fue la más terca. Gracias por llevarle la carta.', 'Si ves a Mariela, decile que me cuide el abrigo.'), 3]]);
      });
      // ---- Laura: abre y cierra el hilo de la fiebre ----
      async function lauraTalk() {
        if (st.fever === 0) {
          await talk(laura, [['LAURA', 'Fede… Benja sigue con fiebre. La doctora dice que no le quedan antipiréticos.', 3.8], ['FEDE', '¿Dónde puedo conseguirlos?', 2], ['LAURA', 'La farmacia del piso 2 está cerrada con llave azul. La llave la tienen en OBJETOS PERDIDOS, abajo. Y necesita agua para tomarlos: hay un mostrador de AGUA en la planta baja.', 6.4], ['LAURA', 'Llevale todo a la doctora Paz. Yo me quedo con él.', 3]]);
          st.fever = 1; reveal(R.pill); reveal(R.water); refresh();
        } else if (st.fever === 1) await talk(laura, [['LAURA', 'Antipiréticos de la farmacia (puerta azul, piso 2) y agua del mostrador AGUA. Después, a la doctora.', 4.4], ...nudge('laura', 'LAURA')]);
        else await talk(laura, [['LAURA', 'Benja duerme mejor. ' + (MAINS.every((k) => st[k] === 99) ? 'Ayudá a un par de personas más y volvé. Acá todos necesitan algo.' : 'El sargento te anda buscando, y el operador de radio también. Ayudalos mientras puedas.'), 4.6]]);
      }
      // ---- v191 · GUÍA DE OBJETIVO: flecha + distancia + piso hacia lo que toca hacer (debajo del objetivo, se actualiza 4 veces por segundo) ----
      let og = document.getElementById('objectiveGuide');
      if (!og && oh && oh.parentNode) { og = document.createElement('div'); og.id = 'objectiveGuide'; og.style.cssText = 'margin-top:6px;font:700 12px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#9fe3ff;white-space:pre-line;text-shadow:0 1px 2px #000'; oh.parentNode.insertBefore(og, oh.nextSibling); }
      const npcT = (n, label, prio) => (n && n.g ? { label, prio: prio || 0, n, h: 2.5, p: { x: n.g.position.x, z: n.g.position.z, y: n.g.position.y || 0 } } : null);
      const itT = (it, label) => (it && !it.got && it.g.visible ? { label, prio: 0, h: 1.1, p: { x: it.g.position.x, z: it.g.position.z, y: Math.max(0, it.y0 - 1) } } : null);
      const posT = (p, label) => ({ label, prio: 0, h: 1.6, p: { x: p.x, z: p.z, y: p.y || 0 } });
      const itemsT = (arr, label) => (arr || []).map((it) => itT(it, label));
      const guideTargets = () => {
        if (hooks.guide) { const g = hooks.guide(); if (g) return g.filter(Boolean); }
        if (!getReg()) return [posT({ x: MX - 28, z: MZ - (WZ - 2.0), y: 0 }, 'registro · mostrador REGISTRO, planta baja, al fondo a la izquierda')];   // v203: el primer paso también lleva punto (mismo sitio que el [E] de 05_explorar_el_mall.js)
        const T = [], fin = canEnd();
        if (st.fever === 0) T.push(npcT(laura, 'Laura · empieza «La fiebre de Benja»'));
        if (st.fever === 1) { if (!inv.pill) T.push(itT(R.pill, 'antipiréticos · FARMACIA (llave azul en OBJETOS PERDIDOS)')); if (!inv.water) T.push(itT(R.water, 'agua potable · mostrador AGUA')); if (inv.pill && inv.water) T.push(npcT(medica, 'doctora Paz')); }
        if (st.power === 0) T.push(npcT(sgt, 'sargento · «Luz para el refugio»'));
        if (st.power === 1) { if ((inv.fuse || 0) < 3) T.push(...itemsT(R.fuses, 'fusible (' + Math.min(3, inv.fuse || 0) + '/3)')); else T.push(posT(gen, 'generador · cuarto de GENERADORES, piso 3')); }
        if (st.power === 2) T.push(npcT(sgt, 'sargento · contale que anda el generador'));
        if (st.radio === 0) T.push(npcT(opRadio, 'operador de radio · «La otra voz»'));
        if (st.radio === 1) T.push(inv.bat ? npcT(opRadio, 'operador de radio · llevale la batería') : itT(R.bat, 'batería · TALLER'));
        if (st.radio === 2) T.push(posT(tp, 'perilla de la radio (' + (3 - st.tune) + ' veces)'));
        const side = (k, giverN, label, cur) => { if (st[k] === 99) return; if (st[k] === 0) { const t = npcT(giverN, label + ' · favor', 1); if (t) T.push(t); return; } T.push(...[].concat(cur())); };
        side('teddy', rosa, 'Rosa', () => (inv.teddy ? npcT(rosa, 'Rosa · llevale el peluche') : itT(R.teddy, 'peluche · plaza central, cerca de la fuente')));
        side('blanket', aurelio, 'don Aurelio', () => ((inv.blanket || 0) < 2 ? itemsT(R.blank, 'cobija · LAVANDERÍA') : npcT(aurelio, 'don Aurelio · llevale las cobijas')));
        side('cans', cook, 'cocinero', () => ((inv.can || 0) < 3 ? itemsT(R.cans, 'lata · BODEGA') : npcT(cook, 'cocinero · llevale las latas')));
        side('letter', mariela, 'Mariela', () => (st.letter === 1 ? npcT(julian, 'Julián · entregale la carta') : (inv.reply ? npcT(mariela, 'Mariela · llevale la respuesta') : npcT(julian, 'Julián · pedile la respuesta'))));
        if (fin) { T.forEach((t) => { if (t) t.prio = 1; }); T.unshift(npcT(laura, 'Laura y Benja · enfermería (piso 2) · podés cerrar el capítulo')); }   // con todo lo obligatorio hecho, Laura va primero y los favores que sigan abiertos quedan como opcionales
        if (hooks.guideExtra) { const ge = hooks.guideExtra(); if (ge) T.push(...ge.filter(Boolean)); }   // v194
        return T.filter(Boolean);
      };
      const ARW = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'], FL = ['planta baja', 'piso 1', 'piso 2', 'piso 3'];
      const tPos = (t) => (t.n && t.n.g ? { x: t.n.g.position.x, z: t.n.g.position.z, y: t.n.g.position.y || 0 } : t.p);
      const guideRows = () => {
        const T = guideTargets(); if (!T.length) return [];
        const pp = player.pos, f = player.forward(), rx = -f.z, rz = f.x, myF = Math.max(0, Math.round((pp.y || 0) / 4.6));
        const rows = T.map((t) => { const q = tPos(t), dx = q.x - pp.x, dz = q.z - pp.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx * rx + dz * rz, dx * f.x + dz * f.z), tf = Math.max(0, Math.min(3, Math.round(q.y / 4.6)));
          return { t, d, tf, myF, arrow: ARW[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8], key: (t.prio || 0) * 1000 + d + Math.abs(tf - myF) * 25 }; });
        rows.sort((a, b) => a.key - b.key);
        return rows;
      };
      const floorTxt = (r) => (r.tf === r.myF ? 'este piso' : r.tf > r.myF ? '▲ sube al ' + FL[r.tf] : '▼ baja a ' + FL[r.tf]);
      const guideText = () => { const rows = guideRows(); return rows.length ? 'GUÍA\n' + rows.slice(0, 3).map((r) => r.arrow + ' ' + Math.round(r.d) + ' m · ' + floorTxt(r) + ' · ' + r.t.label).join('\n') : ''; };

      // ---- v201 · PUNTOS EN PANTALLA: un rombo sobre cada objetivo (se ve por encima de paredes y pisos); si está fuera de la vista, una flecha en el borde de la pantalla con la distancia ----
      //      + un rombo flotante sobre la cabeza de la gente con la que hay que hablar. Tecla H (o el botón «PUNTOS») los prende y apaga.
      const LSK = 'refugio_puntos_objetivo'; let marksOn = true; try { marksOn = localStorage.getItem(LSK) !== '0'; } catch (e) { /* sin almacenamiento */ }
      if (!document.getElementById('goalMarkStyle')) {
        const st2 = document.createElement('style'); st2.id = 'goalMarkStyle';
        st2.textContent = '#goalMarks{position:fixed;inset:0;z-index:11;pointer-events:none;overflow:hidden}#goalMarks.hid{display:none}'
          + '#goalMarks .gm{position:absolute;left:0;top:0;display:none;flex-direction:column;align-items:center;gap:1px;will-change:transform;font-family:Arial,Helvetica,sans-serif}'
          + '#goalMarks .gmI{font-size:24px;line-height:1;color:#ffd23a;text-shadow:0 0 6px #000,0 0 12px #ffb300;animation:gmPulse 1.1s ease-in-out infinite}'
          + '#goalMarks .gm.sec .gmI{font-size:17px;color:#9fe3ff;text-shadow:0 0 6px #000,0 0 10px #2a9df4;animation:none;opacity:.85}'
          + '#goalMarks .gmT{font:700 12px/1.25 Arial,Helvetica,sans-serif;color:#fff;background:rgba(0,0,0,.5);padding:1px 7px;border-radius:9px;white-space:nowrap;text-align:center;text-shadow:0 1px 2px #000}'
          + '#goalMarks .gm.sec .gmT{font-size:11px;opacity:.85}'
          + '@keyframes gmPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.22)}}'
          + '#goalToggle{display:inline-block;margin-top:6px;pointer-events:auto;cursor:pointer;font:700 11px Arial,sans-serif;color:#111;background:#9fe3ff;border:2px solid #000;border-radius:8px;padding:1px 8px;letter-spacing:.04em}'
          + 'body.cutscene #goalMarks,body.cutscene #goalToggle{display:none!important}';
        document.head.appendChild(st2);
      }
      let gm = document.getElementById('goalMarks'); if (gm) gm.remove();
      gm = document.createElement('div'); gm.id = 'goalMarks'; document.body.appendChild(gm);
      const gmEls = []; for (let i = 0; i < 3; i++) { const e = document.createElement('div'); e.className = 'gm'; const ic = document.createElement('span'), tx = document.createElement('span'); ic.className = 'gmI'; ic.textContent = '◆'; tx.className = 'gmT'; e.appendChild(ic); e.appendChild(tx); gm.appendChild(e); gmEls.push({ e, ic, tx, txt: '' }); }
      let gt = document.getElementById('goalToggle'); if (gt) gt.remove();
      if (oh && oh.parentNode) { gt = document.createElement('div'); gt.id = 'goalToggle'; oh.parentNode.insertBefore(gt, og ? og.nextSibling : oh); }
      const paintToggle = () => { if (gt) gt.textContent = 'PUNTOS ' + (marksOn ? 'SÍ' : 'NO') + ' · H / Vista'; };
      const setMarks = (v) => { marksOn = v; try { localStorage.setItem(LSK, v ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } paintToggle(); if (!v) gmEls.forEach((x) => { x.disp = 0; x.e.style.display = 'none'; }); };
      paintToggle();
      if (gt) gt.addEventListener('click', () => setMarks(!marksOn));
      const onMarkKey = (ev) => { if (ev.code !== 'KeyH' || ev.repeat || window.__PAUSED || window.__MAPA_ABIERTO || (window.INPUT && window.INPUT.capturing)) return; setMarks(!marksOn); };
      document.addEventListener('keydown', onMarkKey);
      // rombos 3D sobre la cabeza de los NPC que son objetivo
      const npcMarks = new Map();
      const npcMark = (n) => { let m = npcMarks.get(n); if (!m) { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.95, depthWrite: false })); m.scale.y = 1.5; m.userData.dyn = true; m.visible = false; scene.add(m); npcMarks.set(n, m); } return m; };
      const _v = new THREE.Vector3();
      let rowsC = [], gAcc = 0, gFrame = 0, hinted = false, padWas8 = false;
      const guideTick = (dt, t) => {
        gAcc += dt;
        if (gAcc >= 0.25) {
          gAcc = 0;
          try { if (og) og.textContent = guideText(); rowsC = guideRows(); } catch (e) { if (og) og.textContent = ''; rowsC = []; }
          if (!hinted && marksOn && rowsC.length) { hinted = true; if (typeof notify === 'function') notify('Los puntos amarillos marcan tu objetivo · H (o Vista en el mando) los oculta · M abre el mapa'); }
          // texto de cada punto (4 veces por segundo)
          gmEls.forEach((x, i) => { const r = rowsC[i]; if (!r) { x.txt = ''; return; } const nt = r.t.label.split(' · ')[0] + ' · ' + Math.round(r.d) + ' m' + (r.tf === r.myF ? '' : ' · ' + (r.tf > r.myF ? '▲ ' : '▼ ') + FL[r.tf]); if (nt !== x.txt) { x.txt = nt; x.tx.textContent = nt; } });
        }
        const hide = !marksOn || window.__PAUSED || window.__MAPA_ABIERTO || window.__CUTSCENE || window.__ENDING || document.body.classList.contains('cutscene');
        const cam = G.camera, W = window.innerWidth, H = window.innerHeight;
        // rombos 3D de los NPC (siguen a la persona)
        gFrame++;
        try {   // v205: botón Vista (8) del mando prende/apaga los puntos (ninguna otra acción lo usa)
          const I = window.INPUT, gp = I && I.connectedPad && I.connectedPad(), on8 = !!(gp && I.padOn && I.padOn(gp, 8));
          if (on8 && !padWas8 && !window.__PAUSED && !window.__MAPA_ABIERTO) setMarks(!marksOn); padWas8 = on8;
        } catch (e) { /* sin mando */ }
        if (!hide) for (let i = 0; i < rowsC.length; i++) { const n = rowsC[i].t.n; if (!n) continue; const m = npcMark(n); m.userData.fr = gFrame; m.visible = true; m.position.set(n.g.position.x, (n.g.position.y || 0) + 2.45 + Math.sin(t * 3 + n.g.position.x) * 0.08, n.g.position.z); m.rotation.y += dt * 2; }
        npcMarks.forEach((m) => { if (m.visible && m.userData.fr !== gFrame) m.visible = false; });
        // anillos pulsantes de los objetos (solo los visibles)
        for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.g.visible && it.ring) it.ring.scale.setScalar(1 + 0.28 * Math.sin(t * 3 + it.ph)); }
        gmEls.forEach((x, i) => {
          const r = rowsC[i];
          if (hide || !r || !x.txt || !cam) { if (x.disp !== 0) { x.disp = 0; x.e.style.display = 'none'; } return; }
          const q = tPos(r.t); _v.set(q.x, q.y + (r.t.h || 1.6), q.z).applyMatrix4(cam.matrixWorldInverse);
          const behind = _v.z > -0.05; _v.applyMatrix4(cam.projectionMatrix);
          let nx = _v.x, ny = _v.y; if (behind) { nx = -nx; ny = -ny; }
          let sx = (nx * 0.5 + 0.5) * W, sy = (-ny * 0.5 + 0.5) * H;
          const m = 46, onScreen = !behind && sx > m && sx < W - m && sy > m + 6 && sy < H - m - 40;
          let rot = 0;
          if (!onScreen) {
            let dx = sx - W / 2, dy = sy - H / 2; if (behind && Math.abs(dx) < 1 && Math.abs(dy) < 1) dy = H;
            const k = Math.min((W / 2 - m) / Math.max(1, Math.abs(dx)), (H / 2 - m - 20) / Math.max(1, Math.abs(dy)));
            sx = W / 2 + dx * k; sy = H / 2 + dy * k; rot = Math.atan2(dy, dx) * 180 / Math.PI;
          }
          const cls = 'gm' + (i === 0 ? '' : ' sec'); if (x.cls !== cls) { x.cls = cls; x.e.className = cls; }
          const icon = onScreen ? '◆' : '➤'; if (x.icon !== icon) { x.icon = icon; x.ic.textContent = icon; }
          const rt = onScreen ? 0 : Math.round(rot / 3) * 3; if (x.rt !== rt) { x.rt = rt; x.ic.style.transform = rt ? 'rotate(' + rt + 'deg)' : ''; }
          if (x.disp !== 1) { x.disp = 1; x.e.style.display = 'flex'; }
          if (Math.abs(sx - x.sx) > 0.5 || Math.abs(sy - x.sy) > 0.5 || x.sx === undefined) { x.sx = sx; x.sy = sy; x.e.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)'; }
        });
      };
      const guideOff = () => { document.removeEventListener('keydown', onMarkKey); gm.remove(); if (gt) gt.remove(); npcMarks.forEach((m) => { scene.remove(m); }); npcMarks.clear(); };
      // ---- final ----
      refresh();
      return { mkItem, reveal, talk, chime, hooks, inv, tick(dt, t) { guideTick(dt, t); items.forEach((it) => { if (!it.g.visible) return; it.g.position.y = it.y0 + Math.sin(t * 2.2 + it.ph) * 0.07; it.g.rotation.y += dt * 1.6; }); }, canEnd, lauraTalk, guideText, guideTargets, guideRows, guideOff, state: st, inv, refresh, doneN };
    }
    // ============================================================
    //  ACTO II DEL MALL · «EL APAGÓN» (se dispara cuando Laura te recibe con las 3 misiones principales y 2 favores hechos). Dura ≈ 10-14 min.
    //   1 · Se corta la luz (world.blackout): solo queda la linterna de Fede y unas luces de EMERGENCIA rojas (zonas seguras, las Sombras no entran). El sargento avisa por radio:
    //       el generador principal es un camión en la explanada de afuera y no tiene combustible. Abren la puerta para que salga uno.
    //   2 · Afuera: 3 bidones repartidos por la explanada (hay Sombras). 3 · Camión generador: se carga y se tira de la cuerda 3 veces; cada tirón trae otra oleada.
    //   4 · Arranca: reflectores, la luz vuelve y las Sombras se disuelven. Se vuelve adentro y el sargento confiesa lo que sabía. Recién entonces Laura cierra el capítulo.
    //  Reglas de las Sombras: persiguen en el atrio (no entran a los locales) y en la explanada; la linterna de frente las encandila (retroceden); no entran a las luces rojas;
    //  si te alcanzan te «arrastran» hasta la última luz segura (sin perder nada). Corriendo (5,8 m/s) las dejás atrás (ellas 2,2-2,7 m/s). Subir de piso también las pierde.
    // ============================================================
    function createBlackoutAct(c) {
      const { M, FY, MX, MZ, WZ, talkers, setBusy, sayAs, useable, MS } = c, scene = G.scene, EX = MX + 35;
      const A = { st: 0, busy: false }, shadows = [], safePts = [], fences = [];
      let flash = null, grabs = 0, lastSafe = null, exitOpen = false, truck = null, pulls = 0, fuel = 0, lamp = null, lampOn = 0, burn = [], truckU = null;
      const P = (x, z, y) => ({ x, z, y: y || 0 });
      // ---- objetivo / progreso ----
      MS.hooks.obj = () => {
        if (A.st < 1 || A.st >= 99) return null;
        const f = Math.min(3, fuel), L = ['APAGÓN · las Sombras entraron'];
        if (A.st <= 2) L.push('▸ Salí por la entrada principal (este) hacia la explanada y llegá al CAMIÓN GENERADOR (columna de luz ámbar). Mirá a las Sombras de frente con la linterna: retroceden.');
        else if (A.st === 3) L.push('▸ Combustible: ' + f + '/3 bidones por la explanada → llevalos al camión generador.');
        else if (A.st === 4) L.push('▸ Arrancá el generador: tirá de la cuerda (' + pulls + '/3). ¡Cuidado con las Sombras!');
        else if (A.st === 5) L.push('▸ La luz volvió. Entrá al refugio y hablá con el sargento.');
        L.push('Luces rojas = zona segura · corré o subí de piso para perderlas.');
        return L.join('\n');
      };
      MS.hooks.extra = () => (A.st >= 99 ? 3 : A.st >= 5 ? 2.5 : A.st >= 4 ? 2 : A.st >= 3 ? 1.5 : A.st >= 2 ? 1 : A.st >= 1 ? 0.5 : 0);
      // ---- luces de emergencia (zonas seguras) ----
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xff4a30 });
      const emergency = (x, z, y) => {
        const L = new THREE.PointLight(0xff5a3a, 1.3, 15, 2); L.position.set(x, y + 2.9, z); L.userData.keepLit = true; scene.add(L);
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), lampMat); m.position.set(x, y + 3.05, z); scene.add(m);
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3, 0.06), new THREE.MeshBasicMaterial({ color: 0x222222 })); pole.position.set(x, y + 1.5, z); scene.add(pole);
        safePts.push({ x, z, y, L, m, pole }); return L;
      };
      // ---- sombras ----
      const spawn = (x, z, y, out) => {
        const s = Characters.makeShadow(scene, npcs, x, z); s.g.position.y = y || 0; s.frozen = false; s.turn = true; s.speed = 1.2; s.out = !!out; s.home = { x, z }; shadows.push(s); return s;
      };
      const killShadow = (s) => { burn.push({ s, t: 1.6 }); };
      const grab = async () => {
        if (A.busy) return; A.busy = true; setBusy(true); grabs++; tone(70, 0.9, 0.1, 'sawtooth'); fade(1, 0.25); await sleep(0.9);
        const q = lastSafe || safePts[0]; player.pos.set(q.x + 1.4, q.y, q.z + 0.4); player.vel.set(0, 0, 0);
        shadows.forEach((s) => { s.script = null; s.stun = 3; const h = s.home; s.g.position.x = h.x; s.g.position.z = h.z; });
        fade(0, 0.7); await sleep(0.9);
        sayAs('FEDE', grabs < 2 ? 'Casi me agarran… ¡la linterna! Hay que mirarlas de frente.' : grabs < 4 ? 'Otra vez no. Corré, Fede, corré.' : 'No pueden entrar a la luz roja. Moverme de una a otra.', 3400);
        A.busy = false; setBusy(false);
      };
      // ---- fachada: abrir un hueco para salir ----
      const openExit = () => {
        if (exitOpen) return; exitOpen = true; M.door.open(true);
        const w = (world.colliders || []).find((q) => Math.abs(q.minX - (MX + 33.85)) < 0.05 && q.minZ < MZ - 10 && q.maxZ > MZ + 10);
        if (w) { A.wall = { q: w, a: w.minZ, b: w.maxZ }; w.minZ = MZ - 17.3; w.maxZ = MZ - 2.9; A.wall2 = { minX: w.minX, maxX: w.maxX, minZ: MZ + 2.9, maxZ: MZ + 17.3 }; world.colliders.push(A.wall2); if (world.colTouch) world.colTouch(); }
      };
      const closeExit = () => {
        if (!exitOpen) return; exitOpen = false; M.door.open(false);
        if (A.wall) { A.wall.q.minZ = A.wall.a; A.wall.q.maxZ = A.wall.b; const i = world.colliders.indexOf(A.wall2); if (i >= 0) world.colliders.splice(i, 1); A.wall = null; if (world.colTouch) world.colTouch(); }
      };
      const fence = () => { [{ minX: MX + 112, maxX: MX + 114, minZ: MZ - 30, maxZ: MZ + 30 }, { minX: EX - 1, maxX: MX + 114, minZ: MZ - 27.5, maxZ: MZ - 26 }, { minX: EX - 1, maxX: MX + 114, minZ: MZ + 26, maxZ: MZ + 27.5 }].forEach((q) => { world.colliders.push(q); fences.push(q); }); };
      // ---- camión generador ----
      const buildTruck = () => {
        const g = new THREE.Group(); g.position.set(MX + 92, 0, MZ - 10); scene.add(g);
        const bx = (w, h, d, col, x, y, z) => { const m = Toon.box(w, h, d, col, 0); m.position.set(x, y, z); g.add(m); return m; };
        bx(9, 0.5, 3.2, 0x23272e, 0, 1.0, 0); bx(2.4, 2.3, 3, 0x3a5f3a, -3.4, 2.4, 0); bx(0.1, 1.0, 2.5, 0x9fd8e8, -4.62, 2.9, 0); bx(5, 2.7, 2.9, 0xc9a21c, 1.3, 2.6, 0); bx(5.1, 0.25, 3, 0x111111, 1.3, 4.0, 0);
        bx(0.5, 1.6, 0.5, 0x333333, 3.4, 4.6, 0.9); bx(0.9, 0.9, 0.12, 0x2a2e33, 1.3, 2.8, 1.52);
        [-3.2, -0.2, 3.2].forEach((x) => [-1.6, 1.6].forEach((z) => { const w = Toon.make(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 12), 0x16181c, 0); w.rotation.x = Math.PI / 2; w.position.set(x, 0.62, z); g.add(w); }));
        for (let i = 0; i < 5; i++) bx(0.5, 0.2, 0.06, i % 2 ? 0x111111 : 0xffd23a, -0.7 + i * 0.55, 1.2, 1.54);
        lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: 0xff3b2a })); lamp.position.set(1.3, 3.0, 1.6); g.add(lamp);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(1.3, 32, 0); g.add(beam);
        const L = new THREE.PointLight(0xffa040, 1.5, 22, 2); L.position.set(1.3, 4.8, 0); L.userData.keepLit = true; g.add(L); g.userData.L = L;
        world.colliders.push({ minX: MX + 87, maxX: MX + 96.6, minZ: MZ - 11.8, maxZ: MZ - 8.2 });
        truck = g;
        truckU = useable({ pos: () => ({ x: MX + 92, z: MZ - 8.2, y: 0 }), r: 5.2, bias: 0.6, text: '[E] Camión generador', async fn() { await truckUse(); } });
      };
      const waveOut = (n) => { for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1; const s = spawn(MX + 108, MZ + e * (10 + i * 3), 0, true); s.speed = 2.7; s.stun = 0; } };
      async function truckUse() {
        if (A.st < 3) { await MS.talk(null, [['FEDE', 'El camión generador. Tiene el tanque vacío y la cuerda de arranque colgando.', 3.4]]); return; }
        if (A.st === 3) {
          if (fuel < 3) { await MS.talk(null, [['FEDE', 'Faltan bidones: ' + fuel + '/3. Tienen que estar tirados por la explanada.', 3]]); return; }
          await MS.talk(null, [['FEDE', 'Los tres bidones adentro. Ahora la cuerda.', 2.6]]); A.st = 4; MS.refresh(); return;
        }
        if (A.st === 4) {
          pulls++; tone(120 + pulls * 40, 0.5, 0.08, 'sawtooth');
          if (pulls < 3) {
            setBusy(true); sayAs('FEDE', pulls === 1 ? 'Tose y se apaga… otra vez.' : 'Casi… ¡una más!', 2400); await sleep(2.0);
            waveOut(pulls); sayAs('FEDE', '¡Vienen! Linterna al frente… ', 2400); setBusy(false); MS.refresh();
            return;
          }
          setBusy(true); sayAs('FEDE', '¡Dale, dale, dale!', 1800); tone(60, 2.2, 0.1, 'sawtooth'); await sleep(2.0);
          // ¡arranca!
          A.st = 5; lampOn = 1; if (lamp) lamp.material.color.setHex(0x3bff6a); fade(0.5, 0.05); await sleep(0.15); fade(0, 0.5);
          const fl = new THREE.PointLight(0xfff2d0, 2.4, 70, 1.6); fl.position.set(MX + 80, 12, MZ - 4); fl.userData.keepLit = true; scene.add(fl); A.flood = fl;
          world.blackout(false); tone(220, 0.6, 0.07, 'triangle'); setTimeout(() => tone(330, 0.6, 0.06, 'triangle'), 300); setTimeout(() => tone(440, 0.8, 0.06, 'triangle'), 600);
          shadows.slice().forEach(killShadow);
          await sleep(1.4); sayAs('FEDE', 'Las Sombras… se deshacen con la luz. Tengo que contárselo al sargento.', 3600); await sleep(3.8);
          setBusy(false); MS.refresh();
        }
      }
      // ---- entrada del acto ----
      async function start() {
        if (A.st) return; A.st = 1; setBusy(true);
        const lau = c.laura;
        sayAs('LAURA', 'Ya está mejor… Fede, ¿no te parece raro que—', 2600); await sleep(2.9);
        tone(90, 1.4, 0.1, 'sawtooth'); world.blackout(true); await sleep(1.2);
        sayAs('LAURA', '¡Fede! ¿Qué pasó con la luz?', 2000); await sleep(2.3);
        sayAs('BENJA', 'Papá… hay ojos en el atrio.', 2400); await sleep(2.8);
        // linterna, luces de emergencia y sombras
        flash = new THREE.PointLight(0xfff0d0, 1.7, 17, 2); flash.userData.keepLit = true; scene.add(flash);
        emergency(MX + 27, MZ - 2, 0); emergency(MX + (M.PX || -68), MZ, 0); emergency(MX - 28, MZ - (WZ - 3), 0); emergency(MX - 27, MZ + 6, FY[2]); emergency(MX - 70, MZ - 6, FY[1]); emergency(MX - 120, MZ + 6, 0);
        [[MX + 22, MZ - 5], [MX + 14, MZ + 6], [MX - 30, MZ + 4], [MX - 85, MZ - 4]].forEach(([x, z]) => spawn(x, z, 0, false));
        talkers.forEach((t) => { t.lines = ['No se ve nada… ¿viste esas cosas?', 'Dicen que las luces las atraen. Pero sin luces… peor.', 'Mi hijo juró que vio ojos en el atrio.', 'Quedate en la luz roja. Es lo único que las frena.'].slice(); t.i = 0; });
        sayAs('SARGENTO', '¡ATENCIÓN! Cayó el generador principal. Está afuera, en un camión, en la explanada. ¡Y no tiene combustible!', 4600); await sleep(4.9);
        sayAs('SARGENTO', 'Las luces rojas son zona segura. Con la linterna de frente se alejan. ¡Que salga un voluntario!', 4400); await sleep(4.7);
        sayAs('LAURA', 'Fede… andá vos. Yo me quedo con Benja, acá hay luz roja.', 3400); await sleep(3.6);
        sayAs('FEDE', 'Ya vuelvo. No se muevan de la luz.', 2600); await sleep(2.8);
        A.st = 2; openExit(); fence(); buildTruck(); setBusy(false); MS.refresh();
        sayAs('SOLDADO', '¡Abran la entrada! ¡Que salga uno, rápido!', 2800);
      }
      // ---- bidones (afuera) ----
      const CANS = [P(MX + 58, MZ + 17), P(MX + 101, MZ + 14), P(MX + 72, MZ - 19)];
      const cans = CANS.map((p, i) => MS.mkItem('fuel', 'bidón de combustible ' + (i + 1) + '/3', 0xff4a3a, { x: p.x, z: p.z, y: 0, h: 0.8 }, () => { fuel++; sayAs('FEDE', fuel < 3 ? 'Pesa. Hay combustible adentro. Van ' + fuel + ' de 3.' : 'Los tres bidones. ¡Al camión!', 2800); MS.refresh(); }));
      // ---- sargento: informe final ----
      MS.hooks.sgt = async () => {
        if (A.st >= 1 && A.st <= 4) { await MS.talk(c.sgt, [['SARGENTO', A.st < 3 ? '¡Salí por la entrada! El camión está al fondo de la explanada, seguí la luz ámbar.' : 'Bidones, camión, cuerda. ¡Rápido, Fede!', 3.4]]); return true; }
        if (A.st === 5) {
          await MS.talk(c.sgt, [['SARGENTO', 'Se prendió… se prendió todo. Fede, tengo que decirte algo.', 3.4], ['SARGENTO', 'Las Sombras no entraron por casualidad. Las luces las atraen. Siempre lo supimos.', 4.2], ['SARGENTO', 'Este refugio es la luz más grande de la ciudad. No es un refugio. Es un cebo.', 4.4], ['FEDE', '¿Quién ordenó esto?', 2], ['SARGENTO', 'Arriba. Los que mandan. Yo solo cumplo… y ya no sé si puedo cumplir más.', 4.2], ['SARGENTO', 'Cuidá a tu familia. Y no le cuentes a nadie lo de la radio. Todavía no.', 3.6]]);
          A.st = 99; talkers.forEach((t) => { t.lines = ['Se prendió la luz… gracias a vos.', 'Dicen que el sargento sabía algo.', 'No me preguntes. Prefiero no saber.'].slice(); t.i = 0; });
          closeExit(); MS.chime(); MS.refresh(); window.STORY_PROGRESS = 0.97; return true;
        }
        return false;
      };
      // v191 · guía de objetivo del apagón (la usa createMissions → guideTargets): salida, bidones, camión generador, sargento
      MS.hooks.guide = () => {
        if (A.st < 1 || A.st >= 99) return null;
        const T = [], pt = (x, z, label) => ({ label, prio: 0, p: { x, z, y: 0 } });
        if (A.st === 1) return [];
        if (A.st === 2) T.push(pt(MX + 31, MZ, 'salida · la entrada del mall (al fondo del atrio, al este)'));
        if (A.st === 3) { if (fuel < 3) cans.forEach((it, i) => { if (!it.got) T.push(pt(it.g.position.x, it.g.position.z, 'bidón de combustible (' + fuel + '/3)')); }); else T.push(pt(MX + 92, MZ - 8.2, 'camión generador · cargá los bidones')); }
        if (A.st === 4) T.push(pt(MX + 92, MZ - 8.2, 'camión generador · tirá de la cuerda (' + pulls + '/3)'));
        if (A.st === 5 && c.sgt) T.push({ label: 'sargento · adentro del mall', prio: 0, p: { x: c.sgt.g.position.x, z: c.sgt.g.position.z, y: c.sgt.g.position.y || 0 } });
        return T;
      };
      // ---- por fotograma ----
      const tick = (dt, t) => {
        if (A.st >= 1 && A.st < 99) { try { frame(dt, t); } catch (e) { console.error('[apagón]', e); } }
        // disolver sombras
        for (let i = burn.length - 1; i >= 0; i--) { const b = burn[i]; b.t -= dt; const k = Math.max(0.01, b.t / 1.6); b.s.g.scale.setScalar(k * 1.2); b.s.speed = 0; b.s.script = null;
          if (b.t <= 0) { const s = b.s; s.g.visible = false; const q = npcs.indexOf(s); if (q >= 0) npcs.splice(q, 1); if (s.g.parent) s.g.parent.remove(s.g); const j = shadows.indexOf(s); if (j >= 0) shadows.splice(j, 1); burn.splice(i, 1); } }
        if (lamp && !lampOn) lamp.visible = Math.sin(t * 5) > -0.2;
        if (A.st >= 99 && A.cleanup !== true) { A.cleanup = true; safePts.forEach((q) => { q.L.intensity = 0; q.m.visible = false; q.pole.visible = false; }); if (flash) flash.intensity = 0; fences.forEach((q) => { const i = world.colliders.indexOf(q); if (i >= 0) world.colliders.splice(i, 1); }); }
      };
      function frame(dt, t) {
        if (!flash) return;   // el apagón recién empieza (diálogo inicial): todavía no hay linterna ni sombras
        const p = player.pos, py = p.y || 0, f = player.forward();
        flash.position.set(p.x + f.x * 0.8, py + 1.5, p.z + f.z * 0.8);
        if (A.st >= 2 && A.st < 5 && p.x > EX + 1.5 && A.st === 2) { A.st = 3; cans.forEach(MS.reveal); [[MX + 70, MZ + 6], [MX + 96, MZ - 20]].forEach(([x, z]) => spawn(x, z, 0, true)); MS.refresh(); sayAs('FEDE', 'La explanada está oscura. Bidones por todos lados: los soldados los tiraron al huir.', 3600); }
        if (A.st >= 5 && exitOpen && p.x < MX + 30.5) closeExit();
        const inAtrium = Math.abs(p.z - MZ) < WZ - 1.3 && p.x < MX + 34.5 && p.x > MX - 178, outside = p.x > EX;
        const safe = safePts.some((q) => Math.abs(py - q.y) < 2.6 && Math.hypot(p.x - q.x, p.z - q.z) < 6.5);
        if (safe) lastSafe = { x: p.x, z: p.z, y: py };
        if (A.st >= 5) return;
        for (const s of shadows) {
          if (burn.some((b) => b.s === s)) continue;
          const sp = s.g.position, dx = p.x - sp.x, dz = p.z - sp.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, sameFloor = Math.abs(py - (sp.y || 0)) < 2.4;
          s.stun = Math.max(0, (s.stun || 0) - dt); s.think = (s.think || 0) - dt;
          if (d < 9 && sameFloor && !s.stun && f.x * ux + f.z * uz > 0.55) { s.stun = 2.4; s.speed = 3.4; s.script = { x: sp.x - ux * 9, z: sp.z - uz * 9 }; continue; }   // encandilada por la linterna
          for (const q of safePts) if (Math.abs((sp.y || 0) - q.y) < 2.6 && Math.hypot(sp.x - q.x, sp.z - q.z) < 6.2 && !s.stun) { s.stun = 1.2; s.speed = 2.6; s.script = { x: sp.x + (sp.x - q.x) * 0.9, z: sp.z + (sp.z - q.z) * 0.9 }; }
          if (s.think > 0 || s.stun > 0) { if (d < 1.35 && sameFloor && !safe && !s.stun && !A.busy) grab(); continue; }
          s.think = 0.3;
          const reach = s.out ? outside : inAtrium;
          if (d < 30 && reach && sameFloor && !safe) { s.speed = A.st >= 4 ? 2.7 : 2.2; s.script = { x: p.x, z: p.z }; }
          else if (!s.script) { s.speed = 1.1; const h = s.home, nx = h.x + (Math.random() - 0.5) * 16, nz = h.z + (Math.random() - 0.5) * 8; s.script = { x: nx, z: nz }; }
          if (d < 1.35 && sameFloor && !safe && !A.busy) grab();
        }
      }
      return { tick, start, st: () => A.st, finished: () => A.st >= 99, ran: () => A.st >= 1, onExit() { if (A.st >= 2 && A.st < 99) { openExit(); sayAs('SOLDADO', '¡Por acá, rápido! ¡No apagues la linterna!', 2800); return true; } return false; }, state: A };
    }
    // ============================================================
    //  MAPA DEL MALL (v188)
    //  · mmDibujar(M, k) es PURO (sin DOM): arma el plano del piso k como texto SVG a partir de los datos reales del mall (M = world.mall.show()):
    //    atrio + locales (M.data.rooms), rotondas y pasarelas (M.galerias), anexo (M.anexo), escaleras, terraza, parqueadero y nivel 4.
    //    Coordenadas del plano = coordenadas del mall (x, z) con el NORTE (+z) hacia arriba y el ESTE (+x, la entrada) a la derecha: SVG (x, −z).
    //  · createMallMap(cx) pone el botón «MAPA», la tecla M (y la acción «teléfono»: Q / X del mando / botón táctil, que en el cap. 2 no se usaba) y la pantalla del mapa.
    //    Abierto: movimiento y cámara quedan bloqueados (PHONE_IS_OPEN), se suelta el ratón y se lo recaptura al cerrar.
    //  · Pisos: 0 PLANTA BAJA (y 0) · 1 (y 4,6) · 2 (y 9,2) · 3 (y 13,8, terraza y parqueadero) · 4 NIVEL 4 (y 18,93, consultorios).
    // ============================================================
    const MM_PISOS = [
      { k: 0, y: 0, nombre: 'PLANTA BAJA', tab: 'PB' },
      { k: 1, y: 4.6, nombre: 'PISO 1', tab: '1' },
      { k: 2, y: 9.2, nombre: 'PISO 2', tab: '2' },
      { k: 3, y: 13.8, nombre: 'PISO 3', tab: '3' },
      { k: 4, y: 18.93, nombre: 'NIVEL 4', tab: 'N4' },
    ];
    const mmPisoDe = (y) => y > 16.3 ? 4 : Math.max(0, Math.min(3, Math.round((y || 0) / 4.6)));

    // estilos del plano (también los usa la prueba para rasterizar el SVG suelto)
    const MM_SVG_CSS = [
      '.m-bgp{fill:#17120f}',
      '.m-lawn{fill:#86b06f}',
      '.m-metro{fill:#d93a2f;stroke:#7a1a14;stroke-width:.3}',
      '.m-blk{fill:#ddd0b0}',
      '.m-floor{fill:#d8ccb4;stroke:#6d5e4c;stroke-width:.25}',
      '.m-corr{fill:none;stroke:#d8ccb4;stroke-linejoin:miter;stroke-miterlimit:6}',
      '.m-floor2{fill:#e7dcc3;stroke:#8a7a64;stroke-width:.25}',
      '.m-void{fill:url(#mmHatch);stroke:#4a3d33;stroke-width:.3}',
      '.m-esc{fill:#e9c25a;stroke:#6e5210;stroke-width:.3}',
      '.m-asc{fill:#9fd0e8;stroke:#2a566e;stroke-width:.3}',
      '.m-water{fill:#6cb4d8;stroke:#2f6f93;stroke-width:.3}',
      '.m-plaza{fill:#ecdcb8;stroke:#8a6a4c;stroke-width:.3}',
      '.m-flor{fill:#c98b64;stroke:#7a4a2e;stroke-width:.3}',
      '.m-ext{fill:#b8b1a2;stroke:#7a7366;stroke-width:.25}',
      '.m-road{fill:#3f3b40;stroke:#2a272b;stroke-width:.3}',
      '.m-terr{fill:#c9a574;stroke:#7a5a34;stroke-width:.3}',
      '.m-court{fill:#3d82bd;stroke:#e8f1f8;stroke-width:.3}',
      '.m-park{fill:#9aa0a8;stroke:#5a5f66;stroke-width:.3}',
      '.m-wall{fill:#3a2f29}',
      '.m-atm{fill:#46506a;stroke:#fff;stroke-width:.15}',
      '.c-shop{fill:#e3b98a;stroke:#4a3a2c;stroke-width:.25}',
      '.c-food{fill:#f0c25a;stroke:#4a3a2c;stroke-width:.25}',
      '.c-med{fill:#ee8f8f;stroke:#4a3a2c;stroke-width:.25}',
      '.c-rest{fill:#8db8e6;stroke:#4a3a2c;stroke-width:.25}',
      '.c-fun{fill:#b99be0;stroke:#4a3a2c;stroke-width:.25}',
      '.c-svc{fill:#86c9a4;stroke:#4a3a2c;stroke-width:.25}',
      '.c-anc{fill:#cf8a5e;stroke:#4a3a2c;stroke-width:.3}',
      '.c-cerr{fill:#615850;stroke:#3a2f29;stroke-width:.2}',
      '.m-t,.m-t2,.m-T,.m-Tv,.m-W,.m-star{font-family:Arial,Helvetica,sans-serif;font-weight:700;text-anchor:middle;pointer-events:none}',
      '.m-t{fill:#241a13}',
      '.m-t2{fill:#3a2a1e}',
      '.m-T{fill:#3a2a1e}',
      '.m-pill{fill:#12304a;stroke:#fff;stroke-width:.35}',
      '.m-pillk{fill:#e0218a;stroke:#fff;stroke-width:.35}',
      '.m-W{fill:#fff;font-weight:700}',
      '.m-arw{fill:#d62a22;stroke:#fff;stroke-width:.25}',
      '.m-tree{fill:#2f8f3a;stroke:#1d5c26;stroke-width:.25}',
      '.m-Tv{fill:#d9cdb7}',
      '.m-star{fill:#d02a1e;stroke:#fff;stroke-width:.25;stroke-linejoin:round}',
      '.rm{cursor:pointer}',
      '.rm.sel>*:first-child{stroke:#ff3b2a;stroke-width:.9}',
    ].join('');
    const MM_DEFS = '<defs><pattern id="mmHatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#2a211c"/><line x1="0" y1="0" x2="0" y2="3" stroke="#4a3a30" stroke-width="1"/></pattern></defs>';

    const mmLimpio = (n) => String(n).replace(/\s*·\s*(NIVEL|PLANTA BAJA)\s*\d?\s*$/i, '');
    const mmEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    function mmWrap(s, max) {
      const w = String(s).replace(/\s*·\s*/g, ' · ').split(/\s+/).filter(Boolean), L = []; let cur = '';
      w.forEach((t) => { if (!cur) cur = t; else if ((cur + ' ' + t).length <= max) cur += ' ' + t; else { L.push(cur); cur = t; } });
      if (cur) L.push(cur); return L;
    }
    // tamaño de letra y líneas para que el nombre entre en una caja de bw × bh metros
    function mmFit(name, bw, bh, maxFs) {
      for (let fs = maxFs; fs >= 0.9; fs -= 0.2) {
        const L = mmWrap(name, Math.max(3, Math.floor(bw * 0.94 / (fs * 0.6)))), longest = Math.max(...L.map((l) => l.length));
        if (longest * fs * 0.6 <= bw * 0.96 && L.length * fs * 1.15 <= bh * 0.96) return { fs, L };
      }
      const fs = 0.9, L = mmWrap(name, Math.max(3, Math.floor(bw * 0.94 / (fs * 0.6))));
      return { fs, L: L.slice(0, Math.max(1, Math.floor(bh / (fs * 1.15)))) };
    }
    // rubro → categoría de color
    function mmCat(kind, name) {
      const n = name || '';
      if (/^(food|cafe|ice|market)$/.test(kind) || /COMIDA|PLAZOLETA|HIPER|PANAD|CAFÉ|HELAD|JUGOS|FRUTAS|COMEDOR|COCINA|SOPA|RACION|TACOS|AREPAS|HAMBURG|PIZZA|SUSHI|POLLO|BURGER/i.test(n)) return 'food';
      if (/^(cinema|arcade|toys|sport|gym)$/.test(kind) || /CINE|ARCADE|JUEGO|GIMNASIO|DEPORT/i.test(n)) return 'fun';
      if (/^(beds|lab|pharm|optics)$/.test(kind) || /ENFERM|URGENC|FARMAC|CLÍNICA|DROGUER|LABORAT|AISLAM|PEDIATR/i.test(n)) return 'med';
      if (kind === 'cots') return 'rest';
      if (/^(desk|gens)$/.test(kind) || /REGISTRO|AGUA|INFORMACI|MANDO|GENERADOR|RADIO|ADMIN|PERSONAL/i.test(n)) return 'svc';
      return 'shop';
    }

    // ---------- el plano de un piso: { body (SVG sin la raíz), bbox [x0,x1,z0,z1], presets [[nombre, bbox]] } ----------
    function mmDibujar(M, k) {
      const A = M.anexo || null, G = M.galerias, D = M.data, XW = M.XW, XE = M.XE, WZ = M.WZ, VZ = M.VZ, BX0 = M.BX0, NB = M.NB;
      const RDB = WZ + 0.6, RD = 5.4, L4 = M.L4;
      const ext = [], flo = [], rom = [], top = [];
      const bb = [1e9, -1e9, 1e9, -1e9];
      const grow = (x0, x1, z0, z1) => { bb[0] = Math.min(bb[0], x0); bb[1] = Math.max(bb[1], x1); bb[2] = Math.min(bb[2], z0); bb[3] = Math.max(bb[3], z1); };
      const f = (n) => Math.round(n * 100) / 100;
      const rect = (x0, x1, z0, z1, cls, extra) => '<rect class="' + cls + '" x="' + f(x0) + '" y="' + f(-z1) + '" width="' + f(x1 - x0) + '" height="' + f(z1 - z0) + '"' + (extra || '') + '/>';
      const poly = (pts, cls, extra) => '<polygon class="' + cls + '" points="' + pts.map((p) => f(p[0]) + ',' + f(-p[1])).join(' ') + '"' + (extra || '') + '/>';
      const line = (pts, w, cls) => '<polyline class="' + cls + '" stroke-width="' + w + '" points="' + pts.map((p) => f(p[0]) + ',' + f(-p[1])).join(' ') + '"/>';
      const circ = (x, z, r, cls) => '<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(-z) + '" r="' + f(r) + '"/>';
      const txt = (x, z, L, fs, cls, rot) => {
        const y0 = -z - (L.length - 1) * fs * 0.575 + fs * 0.35;
        return '<text class="' + cls + '" x="' + f(x) + '" y="' + f(y0) + '" font-size="' + f(fs) + '"' + (rot ? ' transform="rotate(' + rot + ' ' + f(x) + ' ' + f(-z) + ')"' : '') + '>' +
          L.map((l, i) => '<tspan x="' + f(x) + '"' + (i ? ' dy="' + f(fs * 1.15) + '"' : '') + '>' + mmEsc(l) + '</tspan>').join('') + '</text>';
      };
      const title = (x, z, s, fs, cls, rot) => txt(x, z, [s], fs, cls || 'm-T', rot);
      // local con nombre dentro de la caja [x0,x1]×[z0,z1]: <g class="rm"> para poder tocarlo (data-n = nombre, data-d = detalle)
      const room = (x0, x1, z0, z1, name, cls, det, maxFs) => {
        const t = mmFit(name, x1 - x0, z1 - z0, maxFs || 2.0);
        return '<g class="rm" data-n="' + mmEsc(name) + '" data-d="' + mmEsc(det || '') + '">' + rect(x0, x1, z0, z1, cls) + txt((x0 + x1) / 2, (z0 + z1) / 2, t.L, t.fs, 'm-t') + '</g>';
      };
      const pisoTxt = MM_PISOS[k].nombre;
      const star = (x, z, r) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; p.push([x + q * Math.cos(a), z - q * Math.sin(a)]); } return poly(p, 'm-star'); };

      // ---------- ATRIO (planta baja y pisos 1 a 3) ----------
      if (k <= 3) {
        grow(XW, XE, -WZ, WZ);
        flo.push(rect(XW, XE, -WZ, WZ, 'm-floor'));
        if (k >= 1) flo.push(rect(XW + 0.5, XE - 0.5, -VZ, VZ, 'm-void'));
        // franjas de color de las 3 alas (orientación): azul = entrada · naranja = centro · verde = Plaza de las Flores
        [[-34, XE, '#2f6fd6', 'ALA AZUL · ENTRADA'], [-106, -34, '#e08a1e', 'ALA NARANJA · CENTRO'], [XW, -106, '#1f9a54', 'ALA VERDE · PLAZA DE LAS FLORES']].forEach(([a, b, col, t]) => {
          [-1, 1].forEach((s) => flo.push(rect(a, b, s > 0 ? WZ - 1.0 : -WZ, s > 0 ? WZ : -WZ + 1.0, 'm-floor2', ' style="fill:' + col + ';opacity:.85"')));
          top.push(title((a + b) / 2, -13.9, t, 2.7, k === 0 ? 'm-T' : 'm-Tv'));
        });
        // escaleras eléctricas (2 núcleos, zigzag de 3 tramos: sube un carril, baja el otro)
        (M.cores || []).forEach((c) => {
          flo.push(rect(c - 34, c, -7.6, 7.6, 'm-esc'));
          top.push(txt(c - 17, 0, ['ESCALERAS ELÉCTRICAS', '↑ SUBEN · BAJAN ↓'], 2.3, 'm-t2'));
        });
        if (k === 0) {
          flo.push(circ(M.PX, 0, 11, 'm-plaza'), circ(M.PX, 0, 5.2, 'm-water'));
          flo.push(circ(-151, 0, 11.5, 'm-flor'), circ(-151, 0, 5.5, 'm-terr'));
          top.push(txt(M.PX, 8.2, ['PLAZA CENTRAL'], 2.4, 'm-T'), txt(-151, 8.4, ['PLAZA DE LAS FLORES'], 2.2, 'm-T'));
          top.push(txt(XE - 8, 0, ['ENTRADA →'], 2.4, 'm-T'));
          flo.push(rect(XE - 0.4, XE + 14, -7, 7, 'm-ext'));
          top.push(txt(XE + 7, 0, ['PUESTO DE', 'CONTROL'], 2.0, 'm-t2'));
          grow(XE, XE + 14, -7, 7);
        }
        // locales de los dos costados
        const by = {}; (D.rooms || []).forEach((r) => { if (r.k === k) by[r.s + ':' + r.g] = r; });
        const vano = {}; (G.def || []).forEach((r) => { if (r.hall !== false) { vano[r.s + ':' + r.ga] = 1; vano[r.s + ':' + r.gb] = 1; } });
        [-1, 1].forEach((s) => {
          for (let g = 0; g < NB; g++) {
            const xi = BX0 + 8 * g, za = s * RDB, zb = s * (RDB + RD), z0 = Math.min(za, zb), z1 = Math.max(za, zb), key = s + ':' + g, r = by[key];
            if (vano[key]) { flo.push(rect(xi - 4, xi + 4, s > 0 ? WZ : -22.75, s > 0 ? 22.75 : -WZ, 'm-floor', ' style="stroke:none"')); continue; }
            if (r) {
              rom.push(room(xi - 4, xi + 4, z0, z1, r.name, 'c-' + mmCat(r.kind, r.name), (r.st === 'c' ? 'Mostrador · ' : 'Local · ') + pisoTxt + (s > 0 ? ' · lado norte' : ' · lado sur')));
              if (k === 0 && /REGISTRO/.test(r.name)) top.push(star(xi, (z0 + z1) / 2, 2.6));
              if (k === 2 && /ENFERMER/.test(r.name) && xi > -34 && xi < -22) top.push('<g class="rm" data-n="ENFERMERÍA · Laura y Benja" data-d="' + mmEsc('Tu familia está acá · ' + pisoTxt) + '">' + star(xi, (z0 + z1) / 2, 2.6) + '</g>');
            } else rom.push(rect(xi - 4, xi + 4, z0, z1, 'c-cerr', ' data-skip="1"'));
          }
        });
        if (k === 3) { // puerta del muro oeste a la terraza + rampas al nivel 4
          top.push(txt(XW + 11, -14.3, ['◀ A LA TERRAZA'], 2.0, 'm-T'));
        }
        if (k === 3 && L4) [-1, 1].forEach((s) => { flo.push(rect(L4.RX0, L4.RX1, Math.min(s * L4.RZ0, s * L4.RZ1), Math.max(s * L4.RZ0, s * L4.RZ1), 'm-esc')); top.push(txt((L4.RX0 + L4.RX1) / 2, s * 11.0, ['RAMPA ↑ N4'], 1.6, 'm-Tv')); });
      }

      // ---------- ROTONDAS del atrio (5 octógonos) y sus pasarelas ----------
      if (k <= 3 && G) {
        const rings = k === 0 ? (G.data.anillos || []) : ((G.niveles[k - 1] || {}).anillos || []);
        rings.forEach((R) => { flo.push(line(R.eje, 8, 'm-corr')); R.eje.forEach((p) => grow(p[0] - 6, p[0] + 6, p[1] - 6, p[1] + 6));
          if (R.entrada && k === 0) { const e = R.entrada; flo.push(rect(e.hueco.x0, e.hueco.x1, e.hueco.z0 - 1, e.hueco.z1 + 0.5, 'm-corr'), rect(e.x0, e.x1, e.hueco.z1, e.z1, 'm-corr')); grow(e.x0 - 4, e.x1 + 4, e.z0, e.z1 + 12); } });   // v192: túnel + vestíbulo de las Entradas Norte
        (G.data.puentes || []).forEach((p) => { flo.push(rect(p.x0, p.x1, p.z - p.hw, p.z + p.hw, 'm-floor', ' style="stroke:none"')); top.push(txt((p.x0 + p.x1) / 2, p.z + 0.2, ['PASARELA'], 1.7, 'm-t2')); });
        rings.forEach((R) => {
          (R.locales || []).forEach((l) => {
            const u = l.dir, w = [-u[1], u[0]], hw = l.W / 2, c = [l.x + u[0] * l.D / 2, l.z + u[1] * l.D / 2];
            const pts = [[l.x + w[0] * hw, l.z + w[1] * hw], [l.x + w[0] * hw + u[0] * l.D, l.z + w[1] * hw + u[1] * l.D], [l.x - w[0] * hw + u[0] * l.D, l.z - w[1] * hw + u[1] * l.D], [l.x - w[0] * hw, l.z - w[1] * hw]];
            const horiz = Math.abs(u[0]) > 0.5, bw = horiz ? l.D : l.W, bh = horiz ? l.W : l.D, t = mmFit(l.name, bw, bh, 2.0);
            rom.push('<g class="rm" data-n="' + mmEsc(l.name) + '" data-d="' + mmEsc('Local · ' + pisoTxt + ' · ' + R.def.replace('GALERÍA ', 'rotonda ').toLowerCase()) + '">' + poly(pts, 'c-' + mmCat(l.kind, l.name)) + txt(c[0], c[1], t.L, t.fs, 'm-t') + '</g>');
          });
          const an = R.ancla;
          if (an) {
            const s = R.s || (an.z > 0 ? 1 : -1), lo = Math.min(an.z, an.z - s * an.D), hi = Math.max(an.z, an.z - s * an.D);
            rom.push(room(an.x - an.W / 2, an.x + an.W / 2, lo, hi, mmLimpio(an.name), 'c-anc', 'Tienda ancla · ' + pisoTxt, 3.2));
          }
          const ez = R.eje.map((p) => Math.abs(p[1])), s2 = (R.s || 1), zt = Math.max.apply(null, ez), mx = R.eje.reduce((a, p) => a + p[0], 0) / R.eje.length;
          top.push(title(mx, s2 * zt, R.def, 2.8, 'm-T'));
        });
      }

      // ---------- ANEXO «PLAZA DE LAS AMÉRICAS» ----------
      if (A && k <= 2) {
        const cx = A.cx, cz = A.cz, Q = A.Q, SW = A.SW, R = A.R, e = Q + SW / 2, i0 = Q - SW / 2;
        grow(-406, A.PLAZA_X1, -80, 80);
        if (k === 0) {
          ext.push(rect(-386, -362, -150, 150, 'm-road'), rect(-403.5, -396.5, -150, 150, 'm-metro'), title(-374, -62, 'AVENIDA OESTE', 3.0, 'm-Tv', -90), title(-400, 62, 'METRO', 2.6, 'm-Tv', -90));
          flo.push(rect(A.PLAZA_X0, A.PLAZA_X1, -A.PLAZA_ZN, A.PLAZA_ZN, 'm-floor'), rect(A.PLAZA_X1 - 0.6, A.PLAZA_X1, -8, 8, 'm-wall'));
          top.push(txt((A.PLAZA_X0 + A.PLAZA_X1) / 2, 0, ['ENTRADA OESTE', 'pasillo grande con locales · rotonda → Plaza de las Flores'], 2.0, 'm-T', 0));
          // v191b: los 11 locales del pasillo (los mismos de 13_anexo_entrada.js)
          [['JUGUETERÍA ARCO IRIS', 'c-shop'], ['CAFÉ DEL SALÓN', 'c-food'], ['HELADOS LUNA', 'c-food'], ['LIBRERÍA LA ESQUINA', 'c-shop'], ['JOYERÍA ORO', 'c-shop'], ['MODA URBANA', 'c-shop']].forEach(([n, c], i) => { const a = -243 + i * 12; flo.push(rect(a, a + 12, 10.3, 12, c)); top.push(txt(a + 6, 11.15, [n], 1.0, 'm-T')); });
          [['ZAPATERÍA ANDINA', 'c-shop'], ['TECNOPLAZA', 'c-shop'], ['DROGUERÍA SALUD', 'c-shop'], ['ÓPTICA VISTA', 'c-shop']].forEach(([n, c], i) => { const a = -243 + i * 11.5; flo.push(rect(a, a + 11.5, -12, -10.3, c)); top.push(txt(a + 5.75, -11.15, [n], 1.0, 'm-T')); });
          flo.push(rect(-183, -170.5, -12, -10.3, 'c-shop')); top.push(txt(-176.7, -11.15, ['CELULARES YA'], 1.0, 'm-T'));
          { const S = A.GSO; flo.push(rect(S.x0, S.x1, S.z0, -22.8, 'm-floor'), rect(S.x0, M.XW, -22.8, -12, 'm-floor')); top.push(txt((S.x0 + S.x1) / 2, -38, ['GALERÍA SUROESTE', '(nueva · solo planta baja)'], 2.6, 'm-T', 0));
            // v191: jardineras y locales (los mismos de 28_galeria_suroeste.js)
            [-33, -41, -49].forEach((z) => flo.push(rect(-185, -125, z - 1.1, z + 1.1, 'm-lawn')));
            [['MODA CASUAL', -170, -156.8], ['DEPORTES', -156.8, -143.6], ['FARMACIA', -143.6, -130.4], ['BELLEZA', -130.4, -117.2], ['ACCESORIOS', -117.2, -104]].forEach(([n, a, b]) => { flo.push(rect(a, b, -24.8, -22.8, n === 'FARMACIA' ? 'c-food' : 'c-shop')); top.push(txt((a + b) / 2, -23.8, [n], 1.2, 'm-T')); });
            [['ZAPATERÍA', -203, -187], ['TIENDA INFANTIL', -187, -171], ['HOGAR', -171, -157], ['LIBRERÍA', -143, -125], ['ÓPTICA', -125, -105]].forEach(([n, a, b]) => { flo.push(rect(a, b, -61.2, -59.2, 'c-shop')); top.push(txt((a + b) / 2, -60.2, [n], 1.2, 'm-T')); });
            }
          // pasillos del perímetro (norte, sur y oeste) y las 4 alas en diagonal
          flo.push(rect(cx - e, cx + e, i0, e, 'm-floor'), rect(cx - e, cx + e, -e, -i0, 'm-floor'), rect(cx - e, cx - i0, -e, e, 'm-floor'));
          (A.alas || []).forEach((a) => {
            const r = a.ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), p0 = [cx + (R - 1) * c, cz + (R - 1) * s], p1 = [cx + Q * Math.SQRT2 * c, cz + Q * Math.SQRT2 * s];
            flo.push(line([p0, p1], 12, 'm-corr'));
            flo.push('<polyline fill="none" stroke="' + a.css + '" stroke-width="1.3" stroke-opacity=".85" points="' + f(p0[0]) + ',' + f(-p0[1]) + ' ' + f(p1[0]) + ',' + f(-p1[1]) + '"/>');
            top.push(txt(cx + 47 * c, cz + 47 * s, [a.nombre], 2.4, 'm-T'));
          });
          [A.conexion, A.conexionSur].forEach((K) => { if (K) { flo.push(rect(K.x0, K.x1, K.z - K.hw, K.z + K.hw, 'm-floor', ' style=\"stroke:none\"')); top.push(txt((K.x0 + K.x1) / 2, K.z, ['PASARELA'], 2.2, 'm-T')); } });
        }
        // rotonda
        if (k === 0) {
          flo.push(circ(cx, cz, R, 'm-floor'), circ(cx, cz, A.RC, 'm-floor2'), circ(cx, cz, 6, 'm-water'));
          top.push(txt(cx, cz - 10, ['ROTONDA', 'PLAZA DE LAS AMÉRICAS'], 2.6, 'm-T'));
        } else {
          const ring = [], a0 = 13, a1 = 347;
          for (let a = a0; a <= a1; a += 5) ring.push([cx + A.R1 * Math.cos(a * Math.PI / 180), cz + A.R1 * Math.sin(a * Math.PI / 180)]);
          for (let a = a1; a >= a0; a -= 5) ring.push([cx + A.R0 * Math.cos(a * Math.PI / 180), cz + A.R0 * Math.sin(a * Math.PI / 180)]);
          flo.push(circ(cx, cz, A.R1 + 0.5, 'm-void'), poly(ring, 'm-floor'));
          const bx = cx + (k === 1 ? -9 : 9); flo.push(rect(bx - 1.5, bx + 1.5, -23.8, 23.8, 'm-floor'));
          top.push(txt(bx, 0, ['PUENTE'], 1.9, 'm-t2', -90), txt(cx + 12, 0, ['VACÍO DE LA', 'ROTONDA'], 2.0, 'm-Tv'), title(cx, cz - 38.5, 'ROTONDA · ' + pisoTxt, 2.4, 'm-Tv'));
        }
        // escaleras eléctricas y ascensores de la rotonda
        (A.niveles && A.niveles.escaleras || []).forEach((es, i) => {
          if ((i === 0 && k <= 1) || (i === 1 && k >= 1)) flo.push(rect(cx + Math.min(es.x0, es.x1), cx + Math.max(es.x0, es.x1), es.v - 2, es.v + 2, 'm-esc'));
        });
        if (k === 1) flo.push(rect(cx - 18, cx - 15, 0.75, 4.75, 'm-floor'));
        top.push(txt(cx - 16, 6.8, ['ESCALERAS'], 1.7, 'm-t2'));
        (A.niveles && A.niveles.ascensores || []).forEach((a) => { flo.push(rect(cx - 1.6, cx + 1.6, Math.min(a.zA, a.zB), Math.max(a.zA, a.zB), 'm-asc')); top.push(txt(cx, (a.zA + a.zB) / 2, ['ASC.'], 1.3, 'm-t2')); });
        const banoRot = (b) => { const xs = b.corners.map((p) => p[0]), zs = b.corners.map((p) => p[1]), c = [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, zs) + Math.max.apply(null, zs)) / 2], t = mmFit(b.nombre, 4.6, 3, 1.5);
          rom.push('<g class="rm" data-n="' + mmEsc(b.nombre) + '" data-d="' + mmEsc('Baños · rotonda del anexo, ' + pisoTxt) + '">' + poly(b.corners, 'c-svc') + txt(c[0], c[1], t.L, t.fs, 'm-t') + '</g>'); };   // v190
        // locales de la planta baja del anexo
        if (k === 0) {
          (A.locales || []).forEach((l) => rom.push(room(l.rect[0], l.rect[1], l.rect[2], l.rect[3], l.name, l.ancla ? 'c-anc' : 'c-' + mmCat(l.kind, l.name), (l.ancla ? 'Tienda ancla · ' : 'Local · ') + 'anexo, ' + pisoTxt, l.ancla ? 3 : 1.8)));
          const C = A.comidas;
          if (C) {
            flo.push(rect(C.rect[0], C.rect[1], C.rect[2], C.rect[3], 'm-floor2', ' style="fill:#f4e3b8"'));
            (C.puestos || []).forEach((p) => rom.push(room(p.rect[0], p.rect[1], p.rect[2], p.rect[3], p.name, 'c-food', 'Puesto de comidas · anexo', 1.5)));
            (C.banos || []).forEach((b) => rom.push(room(b.rect[0], b.rect[1], b.rect[2], b.rect[3], b.nombre, 'c-svc', 'Baños · zona de comidas', 1.3)));
            (C.redondas || []).forEach((m) => rom.push(circ(m[0], m[1], 1.0, 'c-food')));
            (C.largas || []).forEach((m) => rom.push(rect(m[0] - 3, m[0] + 3, m[1] - 0.8, m[1] + 0.8, 'c-food')));
            top.push(title((C.rect[0] + C.rect[1]) / 2, 51.9, 'ZONA DE COMIDAS', 2.0, 'm-T'));
          }
          const Ci = A.cine;
          if (Ci) {
            flo.push(rect(Ci.lobby[0], Ci.lobby[1], Ci.lobby[2], Ci.lobby[3], 'm-floor2', ' style="fill:#e3d6f2"'), rect(Ci.pasillo[0], Ci.pasillo[1], Ci.pasillo[2], Ci.pasillo[3], 'm-floor'));
            (Ci.salas || []).forEach((s) => rom.push(room(s.rect[0], s.rect[1], s.rect[2], s.rect[3], 'SALA ' + s.n + ' · ' + s.title, 'c-fun', 'Sala de cine · anexo', 1.5)));
            (Ci.banos || []).forEach((b) => rom.push(room(b.rect[0], b.rect[1], b.rect[2], b.rect[3], b.nombre, 'c-svc', 'Baños · cine', 1.3)));
            top.push(title((Ci.lobby[0] + Ci.lobby[1]) / 2, -57, 'CINE PLAZA · LOBBY', 2.4, 'm-T'));
          }
          const S = A.servicios;
          if (S) {
            (S.banos || []).forEach((b) => rom.push(room(b.rect[0], b.rect[1], b.rect[2], b.rect[3], b.nombre, 'c-svc', 'Baños · pasillo oeste', 1.3)));
            (S.cajeros || []).forEach((c) => rom.push('<g class="rm" data-n="CAJERO AUTOMÁTICO" data-d="Servicios · anexo">' + rect(c.x - 1, c.x + 1, c.z - 1, c.z + 1, 'm-atm') + '</g>'));
          }
          (A.banosRotonda || []).filter((b) => b.nivel === 1).forEach(banoRot);   // v190
        } else {
          (A.banosRotonda || []).filter((b) => b.nivel === k + 1).forEach(banoRot);   // v190
          (A.localesNiveles || []).filter((l) => l.nivel === k + 1).forEach((l) => {
            const xs = l.corners.map((p) => p[0]), zs = l.corners.map((p) => p[1]), c = [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, zs) + Math.max.apply(null, zs)) / 2], t = mmFit(l.name, 8.5, 5, 1.7);
            rom.push('<g class="rm" data-n="' + mmEsc(l.name) + '" data-d="' + mmEsc('Local · rotonda del anexo, ' + pisoTxt) + '">' + poly(l.corners, 'c-' + mmCat(l.kind, l.name)) + txt(c[0], c[1], t.L, t.fs, 'm-t') + '</g>');
          });
        }
      }

      // ---------- PISO 3: terraza oeste, puente peatonal y parqueadero ----------
      if (k === 3) {
        const TX0 = -214, TX1 = XW - 0.6;
        grow(-222, XE, -142, 24);
        flo.push(rect(TX0, TX1, -24, 24, 'm-terr'));
        top.push(title((TX0 + TX1) / 2, 16, 'TERRAZA OESTE', 2.6, 'm-T'));
        [-184, -199].forEach((cx) => [-9.2, 0, 9.2].forEach((cz) => { flo.push(rect(cx - 6.5, cx + 6.5, cz - 3.5, cz + 3.5, 'm-court')); top.push('<line x1="' + cx + '" y1="' + f(-cz - 3.5) + '" x2="' + cx + '" y2="' + f(-cz + 3.5) + '" stroke="#f4f4f0" stroke-width=".25"/>'); }));
        top.push(txt(-191.5, -4.6, ['6 CANCHAS DE PÁDEL'], 1.9, 'm-t2'));
        [[-178, 'TACOS'], [-190, 'AREPAS'], [-202, 'HAMBURGUESAS']].forEach(([x, n]) => rom.push(room(x - 3.2, x + 4.9, 19.8, 22.6, n, 'c-food', 'Food truck · terraza', 1.4)));
        rom.push(room(-211.8, -209.4, -8, 4, 'BAR', 'c-food', 'Bar · terraza', 1.2));
        flo.push(rect(-182, -178, -62.2, -23.6, 'm-floor'));
        top.push(txt(-180, -43, ['PUENTE', 'PEATONAL'], 1.9, 'm-t2', -90));
        flo.push(rect(-202, -122, -142, -62, 'm-park'));
        top.push(title(-162, -102, 'PARQUEADERO · NIVEL 3', 3.4, 'm-T'));
      }

      // ---------- NIVEL 4: consultorios y oficinas ----------
      if (k === 4 && L4) {
        const NAMES = [['MEDICINA GENERAL', 'ODONTOLOGÍA', 'DERMATOLOGÍA', 'OFTALMOLOGÍA', 'PEDIATRÍA', 'FISIOTERAPIA'], ['ESTÉTICA Y SPA', 'ADMINISTRACIÓN', 'OFICINAS', 'NOTARÍA', 'PSICOLOGÍA', 'SERVICIOS TÉCNICOS']];
        grow(L4.RX0 - 6, L4.X1 + 6, -28, 28);
        [-1, 1].forEach((s) => {
          flo.push(rect(L4.X0, L4.X1, Math.min(s * 12, s * 22.6), Math.max(s * 12, s * 22.6), 'm-floor'));
          flo.push(rect(L4.RX0, L4.RX1, Math.min(s * L4.RZ0, s * L4.RZ1), Math.max(s * L4.RZ0, s * L4.RZ1), 'm-esc'));
          for (let n = 0; n < 5; n++) { const xm = -76 + 8 * n, name = NAMES[s < 0 ? 0 : 1][n], z0 = Math.min(s * 15.6, s * 21.6), z1 = Math.max(s * 15.6, s * 21.6); rom.push(room(xm - 3.6, xm + 3.6, z0, z1, name, 'c-' + (s < 0 ? 'med' : 'svc'), 'Consultorio / oficina · nivel 4', 1.5)); }
        });
        flo.push(rect(L4.X0, L4.X1, -12, 12, 'm-void'));
        (L4.BR || []).forEach((x) => flo.push(rect(x - 1.5, x + 1.5, -12, 12, 'm-floor')));
        top.push(txt(-66, 0, ['VACÍO DEL ATRIO'], 2.4, 'm-Tv'), title(-66, 26, 'NIVEL 4 · CONSULTORIOS Y OFICINAS', 2.8, 'm-Tv'), txt((L4.RX0 + L4.RX1) / 2, 0, ['RAMPAS', '↓ P3'], 1.6, 'm-Tv'));
      }

      // ---------- zonas para ir directo ----------
      const presets = [['TODO', bb.slice()]];
      if (k <= 3) presets.push(['ATRIO', [XW - 2, XE + 2, -26, 26]]);
      if (k <= 2 && A) presets.push(['ANEXO', [A.cx - 62, A.cx + 66, -(k === 0 ? 76 : 52), k === 0 ? 76 : 52]]);
      if (k <= 3) presets.push(['ROTONDAS', [-205, -5, -80, 80]]);
      if (k === 3) presets.push(['TERRAZA', [-222, -165, -28, 28]], ['PARQUEADERO', [-210, -114, -146, -58]]);
      // v191 · «TODO RELLENO · SIN ESPACIOS NEGROS» (plano del cliente): en la planta baja el complejo es un solo bloque beige con borde verde y las calles alrededor
      if (A) {
        const XE = M.XE || 34, dim = k === 0 ? '' : ' style=\"opacity:.55\"';   // en los pisos de arriba el relleno va más tenue (es el contorno del complejo visto desde arriba)
        ext.unshift(rect(-386, 70, 92, 116, 'm-road'), rect(-386, 70, -116, -98, 'm-road'), rect(-364, XE + 14, -98, 92, 'm-lawn'), rect(-354, XE + 4, -92, 82, 'm-blk', dim),
          txt(-150, 104, ['CALLE PRINCIPAL'], 4, 'm-Tv'), txt(-150, -107, ['AVENIDA SUR'], 4, 'm-Tv'));
        grow(-412, 84, -118, 118);
        // ---- v191 · entradas y salidas, flechas rojas, árboles y rótulos del entorno (plano del cliente) ----
        const pill = (x, z, L, w, cls) => rect(x - w / 2, x + w / 2, z - 2.6, z + 2.6, cls || 'm-pill', ' rx=\"1.3\"') + txt(x, z, [L], 2.1, 'm-W');
        const arw = (x, z, dir) => poly(dir === 'up' ? [[x - 2.4, z - 2], [x + 2.4, z - 2], [x, z + 2.6]] : dir === 'down' ? [[x - 2.4, z + 2], [x + 2.4, z + 2], [x, z - 2.6]] : dir === 'left' ? [[x + 2, z - 2.4], [x + 2, z + 2.4], [x - 2.6, z]] : [[x - 2, z - 2.4], [x - 2, z + 2.4], [x + 2.6, z]], 'm-arw');
        const tp = [];
        for (let z = -88; z <= 80; z += 8.5) tp.push(circ(-359, z, 2.1, 'm-tree'));                      // hilera de árboles entre la avenida oeste y el anexo
        const enN = (G.data.anillos || []).filter((R) => R.entrada).map((R) => R.entrada.xc);   // v192: sin árboles delante de las Entradas Norte
        for (let x = -340; x <= XE + 8; x += 14) { if (!enN.some((xc) => Math.abs(x - xc) < 15)) tp.push(circ(x, 88.5, 2.1, 'm-tree')); tp.push(circ(x, -95, 2.1, 'm-tree')); }
        top.push(tp.join(''), pill(-392, 112, 'METRO AFUERA', 28, 'm-pillk'));
        if (k === 0) top.push(
          pill(XE + 36, 0, 'ENTRADA ESTE', 24), arw(XE + 17, 0, 'left'),                                   // el portón de vidrio del extremo este del atrio (con el puesto de control)
          pill(-150, -77, 'ENTRADA PRINCIPAL', 26), arw(-150, -69, 'up'),                                  // puerta de 12 m de la Galería Suroeste (al parqueadero y a la avenida sur)
          pill(-207, -16.5, 'ENTRADA OESTE', 20), arw(-182, 0, 'right'), arw(-243, 0, 'left'),             // el salón de 24 m: del atrio a la rotonda
          pill(-162, -86.5, 'PARQUEADERO · PUENTE A LA TERRAZA', 44));
        if (k === 0 && G.data.sotano) { const SO = G.data.sotano; SO.tubos.forEach((t) => { const xa = Math.min(t.xt, t.xs), xz = Math.max(t.xt, t.xs); flo.push(rect(xa, xz, SO.zc - SO.ancho / 2, SO.zc + SO.ancho / 2, 'm-esc')); top.push(pill((xa + xz) / 2, SO.zc + 5.2, 'ESCALERA AL SÓTANO', 34)); }); top.push(pill(-154, -52.5, 'PARQUEADERO SUBTERRÁNEO · SÓTANO 1', 66)); }   // v193: el sótano está debajo de la Galería Suroeste
        if (k === 0) (G.data.anillos || []).forEach((R) => { if (R.entrada) top.push(pill(R.entrada.xc, 99.5, R.entrada.nombre, 26), arw(R.entrada.xc, 94.2, 'down')); });   // v192: las dos Entradas Norte (puertas selladas: se ven desde la avenida)                                    // el edificio de parqueaderos (x −202 … −122) se entra por la puerta de abajo y por el puente
      }
      return { body: ext.join('') + flo.join('') + rom.join('') + top.join(''), bbox: bb, presets };
    }

    // ---------- la pantalla ----------
    // si algo falla armando la pantalla (por ejemplo, un entorno sin DOM completo) el juego sigue sin mapa: la exploración nunca depende de esto
    function createMallMap(cx) {
      try { return createMallMapUI(cx); } catch (err) {
        try { (console.error || console.log)('[cap2] mapa del mall no disponible', err); } catch (e) { /* sin consola */ }
        return { open() {}, close() {}, toggle() {}, isOpen: () => false, setPiso() {}, ubicacion: () => null, destroy() {} };
      }
    }
    function createMallMapUI(cx) {
      const M = cx.M, MX = cx.MX, MZ = cx.MZ, allowed = cx.allowed || (() => true), player = cx.player, goals = cx.goals || (() => []);
      const $ = (id) => document.getElementById(id);
      ['mmRoot', 'mmBtn', 'mmStyle'].forEach((id) => { const o = $(id); if (o) o.remove(); });
      const css = document.createElement('style'); css.id = 'mmStyle';
      css.textContent = MM_SVG_CSS + [
        '#mmRoot{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:rgba(12,8,7,.97);color:#f3e9d8;font-family:Oswald,Arial,sans-serif;-webkit-user-select:none;user-select:none}',
        '#mmRoot.hidden,#mmBtn.hidden{display:none}',
        '#mmRoot .mmTop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left))}',
        '#mmRoot .mmTitle{font:400 22px Anton,Oswald,Arial,sans-serif;letter-spacing:.08em;color:#ff6a4a}',
        '#mmRoot .mmPiso{font:700 15px Oswald,Arial,sans-serif;letter-spacing:.06em;opacity:.85;min-width:7.5em}',
        '#mmRoot .mmTabs{display:flex;gap:6px;flex-wrap:wrap}',
        '#mmRoot .mmB{position:relative;font:700 15px Oswald,Arial,sans-serif;letter-spacing:.05em;min-width:42px;height:38px;padding:0 12px;border-radius:10px;border:3px solid #000;background:#2b3038;color:#fff;cursor:pointer;box-shadow:0 3px 0 #000}',
        '#mmRoot .mmB:hover{background:#3a414c}#mmRoot .mmB:active{transform:translateY(2px);box-shadow:0 1px 0 #000}',
        '#mmRoot .mmB.on{background:#e08a1e;color:#111}',
        '#mmRoot .mmB.goal::before{content:"◆";position:absolute;left:4px;top:1px;font-size:12px;line-height:1;color:#ffd23a;text-shadow:0 0 2px #000,0 0 5px #ffb300}',
        '#mmRoot .mmB.here::after{content:"";position:absolute;right:3px;top:3px;width:9px;height:9px;border-radius:50%;background:#ff3b2a;border:2px solid #000}',
        '#mmRoot .mmX{margin-left:auto;background:#7a1f1a}',
        '#mmRoot .mmView{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:grab}',
        '#mmRoot .mmView.drag{cursor:grabbing}',
        '#mmSvg{position:absolute;inset:0;width:100%;height:100%;display:block;background:#17120f}',
        '#mmSvg[data-lod="a"] .m-t,#mmSvg[data-lod="a"] .m-t2{display:none}',
        '#mmSvg[data-lod="c"] .m-T{opacity:.55}',
        '#mmRoot .mmPre{position:absolute;left:max(10px,env(safe-area-inset-left));top:10px;display:flex;gap:6px;flex-wrap:wrap;max-width:calc(100% - 90px)}',
        '#mmRoot .mmTools{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:10px;display:flex;flex-direction:column;gap:6px}',
        '#mmRoot .mmTools .mmB{width:46px;height:46px;padding:0;font-size:22px}',
        '#mmRoot .mmN{position:absolute;right:max(14px,env(safe-area-inset-right));top:10px;width:38px;height:38px;border-radius:50%;border:3px solid #000;background:#2b3038;display:flex;align-items:center;justify-content:center;font:700 16px Oswald,Arial,sans-serif;pointer-events:none}',
        '#mmRoot .mmBot{padding:8px max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:6px;border-top:2px solid #2b2420}',
        '#mmRoot .mmInfo{min-height:22px;font:700 16px Oswald,Arial,sans-serif;letter-spacing:.04em;color:#ffd9a0}',
        '#mmRoot .mmLeg{display:flex;flex-wrap:wrap;gap:4px 14px;font:400 13px Nunito,Arial,sans-serif;opacity:.9}',
        '#mmRoot .mmLeg i{display:inline-block;width:12px;height:12px;border-radius:3px;border:2px solid #000;vertical-align:-2px;margin-right:5px}',
        '#mmRoot .mmHelp{font:400 12px Nunito,Arial,sans-serif;opacity:.6}',
        '#mmBtn{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:13;display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:12px;border:3px solid #000;background:#2b3038e6;color:#fff;font:700 16px Oswald,Arial,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 4px 0 #000}',
        '#mmBtn kbd{font:700 13px Oswald,Arial,sans-serif;background:#e08a1e;color:#111;border-radius:5px;padding:1px 7px}',
        '.touch #mmBtn{display:none}',
        '@media(max-width:700px){#mmRoot .mmTitle{font-size:18px}#mmRoot .mmPiso{display:none}#mmRoot .mmLeg{font-size:11px}}',
      ].join('');
      document.head.appendChild(css);

      const root = document.createElement('div'); root.id = 'mmRoot'; root.className = 'hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Mapa del refugio');
      root.innerHTML =
        '<div class="mmTop"><span class="mmTitle">MAPA · REFUGIO</span><span class="mmPiso" id="mmPiso"></span><div class="mmTabs" id="mmTabs"></div><button class="mmB mmX" id="mmClose" aria-label="Cerrar el mapa">✕ CERRAR</button></div>' +
        '<div class="mmView" id="mmView"><svg id="mmSvg" xmlns="http://www.w3.org/2000/svg" data-lod="a">' + MM_DEFS + '<g id="mmWorld"></g>' +
        '<g id="mmGoals"></g><g id="mmYo" style="display:none"><circle r="11" fill="#ff3b2a" fill-opacity=".25"/><circle r="7" fill="#ff3b2a" stroke="#fff" stroke-width="2"/><path d="M0,-15 L7,-5 L-7,-5 Z" fill="#fff" stroke="#000" stroke-width="1.4"/></g></svg>' +
        '<div class="mmPre" id="mmPre"></div><div class="mmN">N</div>' +
        '<div class="mmTools"><button class="mmB" id="mmIn" aria-label="Acercar">＋</button><button class="mmB" id="mmOut" aria-label="Alejar">－</button><button class="mmB" id="mmMe" aria-label="Centrar en mí" title="Centrar en mí">◎</button></div></div>' +
        '<div class="mmBot"><div class="mmInfo" id="mmInfo"></div>' +
        '<div class="mmLeg"><span><i style="background:#e3b98a"></i>Comercio</span><span><i style="background:#f0c25a"></i>Comida</span><span><i style="background:#ee8f8f"></i>Salud</span><span><i style="background:#8db8e6"></i>Dormitorios</span><span><i style="background:#b99be0"></i>Ocio y deporte</span><span><i style="background:#86c9a4"></i>Servicios</span><span><i style="background:#cf8a5e"></i>Tienda ancla</span><span><i style="background:#e9c25a"></i>Escaleras</span><span><i style="background:#615850"></i>Cerrado</span><span style="color:#ff6a4a">● Vos</span><span style="color:#ff6a4a">★ Objetivo</span><span style="color:#ffd23a">◆ Misión</span></div>' +
        '<div class="mmHelp">Arrastrá para mover · rueda / pellizco para el zoom · 1–5 cambian de piso · C te centra · M, Q o Esc cierran · Mando: stick = mover, RT/LT = zoom, LB/RB = piso, A = centrar, B = cerrar</div></div>';
      document.body.appendChild(root);
      const btn = document.createElement('button'); btn.id = 'mmBtn'; btn.className = 'hidden'; btn.innerHTML = '🗺 MAPA <kbd>M</kbd>'; btn.setAttribute('aria-label', 'Abrir mapa'); document.body.appendChild(btn);
      // en el celular el botón de «teléfono» (que en el cap. 2 no se usa) pasa a ser el del mapa
      const tb = document.querySelector('#tPhone b'), tbtn = $('tPhone'), tbSaved = tb ? tb.innerHTML : null, tlSaved = tbtn ? tbtn.getAttribute('aria-label') : null;
      if (tb) { tb.textContent = '🗺'; tb.style.fontSize = '26px'; } if (tbtn) tbtn.setAttribute('aria-label', 'Mapa');

      const svg = $('mmSvg'), world = $('mmWorld'), yo = $('mmYo'), gl = $('mmGoals'), view = $('mmView'), info = $('mmInfo'), tabs = $('mmTabs'), pre = $('mmPre');
      let open = false, piso = 0, hadLock = false, prevPCA = null, raf = 0, last = 0, sel = null;
      const cache = {}, vp = { x: -68, z: 0, s: 2 };
      const ruta = (k) => cache[k] || (cache[k] = mmDibujar(M, k));

      // ---- vista: centro (x, z) en metros y escala en píxeles por metro ----
      const size = () => { const r = view.getBoundingClientRect(); return { w: Math.max(50, r.width), h: Math.max(50, r.height) }; };
      const clampS = (s) => Math.max(0.6, Math.min(16, s));
      function applyView() {
        const { w, h } = size(), vw = w / vp.s, vh = h / vp.s;
        svg.setAttribute('viewBox', f2(vp.x - vw / 2) + ' ' + f2(-vp.z - vh / 2) + ' ' + f2(vw) + ' ' + f2(vh));
        svg.setAttribute('data-lod', vp.s < 2.7 ? 'a' : vp.s < 6 ? 'b' : 'c');
      }
      const f2 = (n) => Math.round(n * 100) / 100;
      function fit(bb) {
        const { w, h } = size();
        vp.s = clampS(Math.min(w / ((bb[1] - bb[0]) * 1.06 + 4), h / ((bb[3] - bb[2]) * 1.06 + 4)));
        vp.x = (bb[0] + bb[1]) / 2; vp.z = (bb[2] + bb[3]) / 2; applyView();
      }
      function zoomAt(k, px, py) {   // px, py en píxeles dentro del visor (centro si no se da)
        const { w, h } = size(); if (px === undefined) { px = w / 2; py = h / 2; }
        const wx = vp.x + (px - w / 2) / vp.s, wz = vp.z - (py - h / 2) / vp.s;
        vp.s = clampS(vp.s * k); vp.x = wx - (px - w / 2) / vp.s; vp.z = wz + (py - h / 2) / vp.s; applyView();
      }

      // ---- piso ----
      function setPiso(k, keepView) {
        piso = k; const R = ruta(k);
        world.innerHTML = R.body; sel = null; info.textContent = '';
        $('mmPiso').textContent = MM_PISOS[k].nombre;
        tabs.querySelectorAll('.mmB').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
        metasSig = ''; pre.innerHTML = ''; R.presets.forEach(([n, bb]) => { const b = document.createElement('button'); b.className = 'mmB'; b.textContent = n; b.addEventListener('click', () => fit(bb)); pre.appendChild(b); });
        if (!keepView) fit(R.bbox); else applyView();
        pintarYo();
      }
      MM_PISOS.forEach((p) => { const b = document.createElement('button'); b.className = 'mmB'; b.dataset.k = p.k; b.textContent = p.tab; b.title = p.nombre; b.addEventListener('click', () => setPiso(p.k, true)); tabs.appendChild(b); });

      // ---- «vos» ----
      function ubicacion() { const p = player.pos; return { x: p.x - MX, z: p.z - MZ, k: mmPisoDe(p.y || 0), yaw: player.yaw || 0 }; }
      // ---- v201 · puntos de misión: un ◆ numerado en el lugar exacto de lo que toca hacer (los 3 más cercanos, igual que la guía), y una marca en la pestaña del piso donde están ----
      let metas = [], metasSig = '', metasT = 0, metasS = 0, metasG = [];
      const metaCorta = (r) => String(r.t.label).split(' · ')[0];
      function leerMetas(force) {
        const now = performance.now(); if (!force && now - metasT < 400) return; metasT = now;
        try { metas = (goals() || []).slice(0, 3).map((r, i) => ({ i: i + 1, x: (r.t.n && r.t.n.g ? r.t.n.g.position.x : r.t.p.x) - MX, z: (r.t.n && r.t.n.g ? r.t.n.g.position.z : r.t.p.z) - MZ, k: mmPisoDe(r.t.n && r.t.n.g ? (r.t.n.g.position.y || 0) : r.t.p.y), name: metaCorta(r) })); } catch (e) { metas = []; }
        tabs.querySelectorAll('.mmB').forEach((b) => b.classList.toggle('goal', metas.some((m) => m.k === +b.dataset.k)));
      }
      function pintarMetas() {
        if (!gl) return; leerMetas(false);
        const mine = metas.filter((m) => m.k === piso), sig = piso + '|' + mine.map((m) => m.i + m.name + Math.round(m.x) + ',' + Math.round(m.z)).join(';');
        if (sig !== metasSig) {
          metasSig = sig;
          metasS = 0; gl.innerHTML = mine.map((m) => '<g class="gM" data-x="' + f2(m.x) + '" data-z="' + f2(m.z) + '"><circle r="14" fill="#ffd23a" fill-opacity=".28"><animate attributeName="r" values="11;18;11" dur="1.4s" repeatCount="indefinite"/></circle><circle r="9" fill="#ffd23a" stroke="#000" stroke-width="2"/><text y="4" font-size="12" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#000" style="pointer-events:none">' + m.i + '</text><text y="-17" font-size="12" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke" style="pointer-events:none">' + mmEsc(m.name) + '</text></g>').join('');
        }
        if (metasS === vp.s && sig === metasSig && metasG.length === mine.length) return;
        if (metasS === 0 || metasG.length !== mine.length) metasG = Array.from(gl.querySelectorAll('.gM'));
        metasS = vp.s; metasG.forEach((g) => g.setAttribute('transform', 'translate(' + g.getAttribute('data-x') + ' ' + f2(-g.getAttribute('data-z')) + ') scale(' + (1 / vp.s * 1.25) + ')'));
      }
      function pintarYo() {
        pintarMetas();
        const u = ubicacion();
        tabs.querySelectorAll('.mmB').forEach((b) => b.classList.toggle('here', +b.dataset.k === u.k));
        if (u.k !== piso) { yo.style.display = 'none'; return; }
        yo.style.display = '';
        yo.setAttribute('transform', 'translate(' + f2(u.x) + ' ' + f2(-u.z) + ') rotate(' + f2(u.yaw * 180 / Math.PI + 180) + ') scale(' + (1 / vp.s * 1.25) + ')');
      }
      function centrarEnMi() { const u = ubicacion(); if (u.k !== piso) setPiso(u.k, true); vp.x = u.x; vp.z = u.z; vp.s = clampS(Math.max(vp.s, 5)); applyView(); pintarYo(); }

      // ---- tocar un local ----
      function elegir(g) {
        if (sel) sel.classList.remove('sel'); sel = g || null;
        if (!g) { info.textContent = ''; return; }
        g.classList.add('sel'); info.textContent = g.getAttribute('data-n') + (g.getAttribute('data-d') ? '  ·  ' + g.getAttribute('data-d') : '');
      }

      // ---- arrastrar / pellizcar ----
      const ptr = new Map(); let pinch0 = 0, moved = 0, downT = null;
      view.addEventListener('pointerdown', (e) => {
        if (e.target.closest && e.target.closest('.mmB')) return;
        view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; downT = e.target;
        if (ptr.size === 2) { const a = [...ptr.values()]; pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
        view.classList.add('drag'); e.preventDefault();
      });
      view.addEventListener('pointermove', (e) => {
        const p = ptr.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
        if (ptr.size === 1) { vp.x -= dx / vp.s; vp.z += dy / vp.s; applyView(); }
        p.x = e.clientX; p.y = e.clientY;
        if (ptr.size === 2) { const a = [...ptr.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch0 > 0) { const r = view.getBoundingClientRect(); zoomAt(d / pinch0, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top); } pinch0 = d; }
      });
      const soltar = (e) => {
        if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch0 = 0;
        if (!ptr.size) { view.classList.remove('drag'); if (moved < 6 && downT && downT.closest) elegir(downT.closest('.rm')); }
      };
      view.addEventListener('pointerup', soltar); view.addEventListener('pointercancel', soltar);
      view.addEventListener('wheel', (e) => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      $('mmIn').addEventListener('click', () => zoomAt(1.4)); $('mmOut').addEventListener('click', () => zoomAt(1 / 1.4)); $('mmMe').addEventListener('click', centrarEnMi);
      $('mmClose').addEventListener('click', () => cerrar());
      btn.addEventListener('click', () => abrir());
      window.addEventListener('resize', () => { if (open) applyView(); });

      // ---- mando: cruceta/LB/RB cambian de piso, A centra, B / Start cierran (lo llama el bucle del motor con PHONE_CONTROLLER_ACTION) ----
      const pca = (a) => {
        if (!open) return false;
        if (a === 'back') { cerrar(); return true; }
        if (a === 'accept') { centrarEnMi(); return true; }
        if (a === 'left') { setPiso(Math.max(0, piso - 1), true); return true; }
        if (a === 'right') { setPiso(Math.min(4, piso + 1), true); return true; }
        if (a === 'up') { zoomAt(1.3); return true; }
        if (a === 'down') { zoomAt(1 / 1.3); return true; }
        return false;
      };
      let padPrev = {};
      function mando(dt) {
        const gp = window.INPUT && window.INPUT.connectedPad && window.INPUT.connectedPad(); if (!gp) return;
        const ax = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) < 0.18 ? 0 : v; };
        const sx = ax(0), sy = ax(1), zr = ax(3);
        if (sx || sy) { vp.x += sx * dt * 260 / vp.s; vp.z -= sy * dt * 260 / vp.s; applyView(); }
        const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0;
        if (zr || rt > 0.2 || lt > 0.2) { zoomAt(Math.exp((-zr + (rt > 0.2 ? rt : 0) - (lt > 0.2 ? lt : 0)) * dt * 1.6)); }
        [[4, -1], [5, 1]].forEach(([b, d]) => { const on = !!(gp.buttons[b] && gp.buttons[b].pressed); if (on && !padPrev[b]) setPiso(Math.max(0, Math.min(4, piso + d)), true); padPrev[b] = on; });
      }

      // ---- teclado (se atiende en la fase de captura: nada de lo que se aprieta con el mapa abierto llega al juego) ----
      const esAbrir = (ev) => ev.code === 'KeyM' || ev.refugioAction === 'phone' || !!(window.INPUT && window.INPUT.matches && window.INPUT.matches(ev, 'phone'));
      function onKey(ev) {
        if (window.INPUT && window.INPUT.capturing) return;
        if (!open) { if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || !esAbrir(ev)) return; if (allowed()) { ev.stopImmediatePropagation(); ev.preventDefault(); abrir(); } return; }
        if (ev.ctrlKey || ev.metaKey || /^F\d+$/.test(ev.code)) return;
        ev.stopImmediatePropagation(); ev.preventDefault();
        const c = ev.code, st = 70 / vp.s;
        if (c === 'Escape' || (!ev.repeat && esAbrir(ev))) { if (!ev.repeat) cerrar(); return; }
        if (c === 'ArrowLeft' || c === 'KeyA') { vp.x -= st; applyView(); } else if (c === 'ArrowRight' || c === 'KeyD') { vp.x += st; applyView(); }
        else if (c === 'ArrowUp' || c === 'KeyW') { vp.z += st; applyView(); } else if (c === 'ArrowDown' || c === 'KeyS') { vp.z -= st; applyView(); }
        else if (c === 'Equal' || c === 'NumpadAdd' || c === 'KeyE') zoomAt(1.2); else if (c === 'Minus' || c === 'NumpadSubtract') zoomAt(1 / 1.2);
        else if (ev.repeat) return;
        else if (/^Digit[1-5]$/.test(c)) setPiso(+c.slice(5) - 1, true); else if (c === 'PageUp' || c === 'Period') setPiso(Math.min(4, piso + 1), true); else if (c === 'PageDown' || c === 'Comma') setPiso(Math.max(0, piso - 1), true);
        else if (c === 'KeyC' || c === 'KeyF') centrarEnMi(); else if (c === 'Home' || c === 'Digit0') fit(ruta(piso).bbox);
      }
      window.addEventListener('keydown', onKey, true);

      function lazo(t) {
        if (!open) return; const dt = Math.min(0.1, Math.max(0, (t - (last || t)) / 1000)); last = t;
        mando(dt); pintarYo(); raf = requestAnimationFrame(lazo);
      }
      function abrir() {
        if (open || !allowed()) return; open = true; hadLock = !!document.pointerLockElement;
        window.__MAPA_ABIERTO = true; window.PHONE_IS_OPEN = true; window.PHONE_REAL_OPEN = true; window.STORY_PROMPT = '';
        prevPCA = window.PHONE_CONTROLLER_ACTION; window.PHONE_CONTROLLER_ACTION = pca;
        if (document.pointerLockElement) document.exitPointerLock();
        btn.classList.add('hidden'); root.classList.remove('hidden');
        leerMetas(true); const u = ubicacion(); setPiso(u.k, false); vp.x = u.x; vp.z = u.z; vp.s = clampS(Math.max(vp.s, 3.2)); applyView(); pintarYo();
        info.textContent = 'Estás en ' + MM_PISOS[u.k].nombre + '. Tocá un local para ver su nombre.';
        last = 0; raf = requestAnimationFrame(lazo);
      }
      function cerrar(sinRecaptura) {
        if (!open) return; open = false; cancelAnimationFrame(raf);
        root.classList.add('hidden'); window.PHONE_CONTROLLER_ACTION = prevPCA; prevPCA = null;
        window.__MAPA_ABIERTO = false; window.PHONE_IS_OPEN = false; window.PHONE_REAL_OPEN = false;
        if (hadLock && !sinRecaptura && window.GAME_CTL && window.GAME_CTL.resume) { try { window.GAME_CTL.resume(); } catch (e) { /* si el navegador no deja, queda la pausa normal */ } }
      }
      // el botón del HUD aparece solo mientras se puede abrir
      const vig = setInterval(() => { btn.classList.toggle('hidden', open || !allowed()); }, 250);
      return {
        open: abrir, close: cerrar, toggle: () => (open ? cerrar() : abrir()), isOpen: () => open, setPiso, ubicacion,
        destroy() {
          cerrar(true); clearInterval(vig); window.removeEventListener('keydown', onKey, true);
          [root, btn, css].forEach((n) => n.remove());
          if (tb && tbSaved !== null) { tb.innerHTML = tbSaved; tb.style.fontSize = ''; } if (tbtn && tlSaved !== null) tbtn.setAttribute('aria-label', tlSaved);
        },
      };
    }
    // ============================================================
    //  LOS DEL SÓTANO (v194). Misión OPCIONAL (no cuenta para cerrar el capítulo ni para el «MISIONES x/7»). Se abre al terminar «La otra voz».
    //   0 · cerrado hasta que el hilo de la radio termina (MS.state.radio === 99).
    //   1 · la radio dijo «no abran la puerta del sótano»: Fede baja por la escalera OESTE y oye golpes en la barricada de la esquina suroeste.
    //   2 · habla con quien está detrás: son 4 personas; la que transmitía por radio es Marta. La barricada tiene candado: la llave quedó cerca del vigilante.
    //   3 · con la llave abre la barricada: conversación (el sargento los mandó a bajar y los dejó; «esto no es un refugio, es un cebo de luz»). Fin.
    //  Todo se crea DESPUÉS del StaticBatch (mallas `dyn`, nunca se funden). Sin luces puntuales nuevas (lámpara = malla emisiva) para no tocar el pool de luces.
    //  Geometría (relativa a MX/MZ, sótano de 30_sotano.js): franja libre pegada al muro oeste x −203,2…−199,4 · z −58,8…−41,6; la barricada la cierra con 2 tramos.
    //  Colisiones propias del sótano (y0/y1) → no frenan en la planta baja. Al abrir, se quitan y la malla se oculta.
    // ============================================================
    function createBasementAct(c) {
      const { MX, MZ, useable, sayAs, setBusy, MS, sgt, getReg } = c, scene = G.scene, FB = -4.6;
      const B = { st: 0, ran: false, done: false, open: false, up: false, ev: 0, evN: 0, saved: false, wait: 0, gathered: false, returned: false, finale: false }, YB = FB;
      const hooks = MS.hooks, inv = MS.inv;
      const mat = (color) => new THREE.MeshBasicMaterial({ color });
      const bx = (w, h, d, color, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(MX + x, YB + y, MZ + z); if (ry) m.rotation.y = ry; m.userData.dyn = true; scene.add(m); return m; };
      // ---- barricada: tramo A sobre el borde de las bahías (x −199,5) y tramo B cruzando la franja (z −41,5) ----
      const barr = [];
      const cA = { minX: MX - 199.9, maxX: MX - 199.1, minZ: MZ - 58.8, maxZ: MZ - 41.2, y0: YB - 0.2, y1: YB + 2.4 };
      const cB = { minX: MX - 203.3, maxX: MX - 199.1, minZ: MZ - 41.9, maxZ: MZ - 41.1, y0: YB - 0.2, y1: YB + 2.4 };
      for (let z = -58; z <= -42; z += 2.0) { const k = ((z * 7) | 0) % 3; barr.push(bx(0.8, 1.0 + (k ? 0.5 : 0), 1.7, k === 1 ? 0x6b4a2a : k === 0 ? 0x555a60 : 0x7a5a36, -199.5, 0.5 + (k ? 0.25 : 0), z)); if (k !== 2) barr.push(bx(0.7, 0.9, 1.5, 0x4a4f55, -199.5, 1.5 + (k ? 0.25 : 0), z + 0.2, 0.15)); }
      for (let x = -202.6; x <= -199.8; x += 1.4) { barr.push(bx(1.2, 1.1, 0.8, 0x6b4a2a, x, 0.55, -41.5)); barr.push(bx(1.0, 0.8, 0.7, 0x555a60, x + 0.1, 1.5, -41.5, 0.2)); }
      barr.push(bx(0.5, 0.06, 18.0, 0xb3261e, -199.5, 2.05, -50.0));   // cinta roja a lo largo
      const chain = bx(0.2, 0.2, 0.2, 0xe6b422, -199.2, 1.1, -45.0);        // candado
      (world.colliders || []).push(cA, cB); if (world.colTouch) world.colTouch();
      // ---- los 4 sobrevivientes (ocultos hasta abrir) y su lámpara de mano ----
      const mk = (o) => { const n = new NPC(scene, Object.assign({ expr: 'neutral' }, o)); n.g.position.set(MX + o.x, YB, MZ + o.z); n.g.visible = false; n.frozen = false; n.turn = false; n.farBake = true; npcs.push(n); return n; };
      const marta = mk({ name: 'Marta', x: -201.4, z: -48.0, yaw: Math.PI / 2, shirt: 0x2f8a8a, pants: 0x2b2b33, skin: 0xe0a074, hair: 'bun', hairColor: 0x2a1c12 });
      const tomas = mk({ name: 'Tomás', x: -201.0, z: -52.5, yaw: Math.PI / 2, shirt: 0x8a4a22, pants: 0x3a3a48, skin: 0xb9805a, hair: 'short', hairColor: 0x111111 });
      const lucia = mk({ name: 'Lucía', x: -202.0, z: -45.0, yaw: Math.PI / 2, shirt: 0xd05a8a, pants: 0x3a5a7a, skin: 0xf0b090, hair: 'long', hairColor: 0x6a3a1a });
      const gil = mk({ name: 'Don Gilberto', x: -201.6, z: -55.5, yaw: Math.PI / 2, shirt: 0x6a6a6a, pants: 0x2b2b33, skin: 0xd9a07a, hair: 'bald', hairColor: 0x8a8a8a });
      const crew = [marta, tomas, lucia, gil];
      const lamp = bx(0.3, 0.3, 0.3, 0xffcf7a, -202.4, 0.2, -50.4); lamp.visible = false;
      // ---- llave del candado (cerca del vigilante) ----
      const key = MS.mkItem('sotkey', 'llave del candado', 0xe6b422, { x: MX - 171.5, z: MZ - 33.4, y: YB, h: 0.9 }, () => { sayAs('FEDE', 'Una llave pequeña con una etiqueta: «SÓTANO · SERVICIO». Debe ser del candado de la barricada.', 3800); MS.refresh(); });
      // ---- interacciones ----
      const knock = () => { [0, 160, 320].forEach((d) => setTimeout(() => tone(110, 0.09, 0.12, 'square'), d)); };
      const door = useable({ pos: () => ({ x: MX - 199.5, z: MZ - 47.0, y: YB }), r: 3.4, face: 0.25, bias: 0.8, off: true, text: '[E] Escuchar la barricada', async fn() {
        if (B.st === 1) {
          setBusy(true); B.ran = true; knock(); await sleep(0.9);
          await MS.talk(null, [['OTRA VOZ', '…¿quién es? ¿Bajó alguien de arriba?', 2.8], ['FEDE', 'Me llamo Fede. Oí una voz por la radio del refugio. ¿Son ustedes?', 3.2], ['OTRA VOZ', 'Soy Marta. Éramos once cuando bajamos la primera noche. Quedamos cuatro.', 3.8], ['OTRA VOZ', 'El sargento nos dijo «esperen abajo». Hace tres días que no baja nadie.', 3.6], ['OTRA VOZ', 'Nos pusieron un candado por fuera. La llave la tiene alguien de arriba… o la dejaron cerca del vigilante.', 4.6], ['FEDE', 'Busco la llave. Aguanten.', 2.4]]);
          B.st = 2; reveal(); setBusy(false); MS.refresh(); return;
        }
        if (B.st === 2) { if (!inv.sotkey) { await MS.talk(null, [['OTRA VOZ', 'La llave… cerca del vigilante. Por favor.', 2.8]]); return; } await openIt(); return; }
      } });
      const reveal = () => MS.reveal(key);
      async function openIt() {
        setBusy(true); inv.sotkey = 0; tone(220, 0.18, 0.08, 'square'); await sleep(0.5); tone(160, 0.3, 0.08, 'square');
        B.open = true; cA.maxX = cA.minX; cA.maxZ = cA.minZ; cB.maxX = cB.minX; cB.maxZ = cB.minZ; if (world.colTouch) world.colTouch();
        barr.forEach((m) => { m.visible = false; }); chain.visible = false; crew.forEach((n) => { n.g.visible = true; }); lamp.visible = true;
        const p = player.pos; marta.g.rotation.y = Math.atan2(p.x - marta.g.position.x, p.z - marta.g.position.z);
        await MS.talk(marta, [['MARTA', 'Gracias a Dios. Pensé que ya no iba a venir nadie.', 3], ['FEDE', '¿Eras vos la de la radio?', 2], ['MARTA', 'Tenía el aparato de mi marido, el del taller. Cuando se me fue la batería, no pude más.', 4], ['MARTA', 'Lo que dije es verdad: la luz las atrae. La plaza, los reflectores, todo este mall.', 4.4], ['MARTA', 'El sargento nos mandó a bajar a los que dijimos que algo andaba mal. Y nos dejó acá, cerrados, «por nuestra seguridad».', 5.2], ['FEDE', 'Entonces esto no es un refugio.', 2.4], ['MARTA', 'Es un cebo, Fede. Con gente adentro.', 3]]);
        await MS.talk(marta, [['FEDE', 'Voy a hablar con mi esposa. Después vemos cómo sacarlos de aquí.', 3.2], ['MARTA', 'No le cuentes todavía al sargento. Por favor.', 3], ['MARTA', 'Dejá la llave. Si vuelven a cerrarnos… preferimos tener la barricada abierta.', 3.6]]);
        B.st = 3; B.done = true; door.off = true; MS.chime(); MS.refresh();
        setBusy(false); setTimeout(() => sayAs('MISIÓN', '✓ Los del sótano · (opcional)', 3000), 400);
      }
      // ---- v194 · el sargento responde por los del sótano; ellos suben a la galería ----
      const spot = (x, z) => { const cols = world.colliders || []; const hit = (px, pz) => cols.some((q) => px > q.minX - 0.6 && px < q.maxX + 0.6 && pz > q.minZ - 0.6 && pz < q.maxZ + 0.6 && (q.y0 === undefined || (q.y0 <= 1.6 && q.y1 >= 0.2)));
        for (let r = 0; r < 6; r += 0.6) for (let a = 0; a < 6.3; a += 0.7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!hit(px, pz)) return { x: px, z: pz }; } return { x, z }; };
      const HOME = [[-186, -31.5], [-184, -38], [-181, -31.5], [-179, -38]], RED = [[-122, 8], [-118, 4], [-121, 3], [-117, 9]];   // galería · bajo la luz roja de emergencia (MX−120, MZ+6)
      const placeCrew = (pts) => crew.forEach((n, i) => { const q = spot(MX + pts[i][0], MZ + pts[i][1]); n.g.position.set(q.x, 0, q.z); });
      const prevSgt = hooks.sgt;
      hooks.sgt = async () => {
        if (B.done && !B.up && sgt && getReg()) {
          await MS.talk(sgt, [['FEDE', 'Sargento. Abrí la barricada del sótano. Hay cuatro personas ahí abajo.', 3.4], ['SARGENTO', '…Entonces la radio sí llegó a alguien.', 2.8], ['SARGENTO', 'Dijeron que la luz las atraía. Si eso se sabía, arriba habría pánico. Elegí a once para que callaran. Siete no volvieron a hablar.', 5.6], ['FEDE', 'Los dejó en la oscuridad con un candado.', 3], ['SARGENTO', 'Con agua, y vivos. Arriba no lo hubieran estado.', 3.4], ['SARGENTO', 'Que suban. Pero que nadie hable de la luz delante de los soldados.', 4]]);
          setBusy(true); fade(1, 0.5); await sleep(0.9);
          crew.forEach((n, i) => { const q = spot(MX + HOME[i][0], MZ + HOME[i][1]); n.g.position.set(q.x, 0, q.z); n.g.rotation.y = Math.PI / 2; }); lamp.visible = false;
          LINES.Marta = ['Respirar sin techo de cemento… no sabía cuánto lo extrañaba.', 'Cuando las luces se pongan fuertes, no me quedo cerca de las ventanas.'];
          LINES['Don Gilberto'] = ['Arriba hace menos frío. Pero igual no me fío de la luz.'];
          B.up = true; fade(0, 0.7); await sleep(0.9); setBusy(false); MS.chime(); MS.refresh();
          sayAs('MARTA', 'Gracias, Fede. Ahora al menos sabemos que alguien más lo sabe.', 3600); return true;
        }
        return prevSgt ? prevSgt() : false;
      };
      // ---- v196 · Sombras en la galería: la luz del mall las trae hacia los sobrevivientes. Hay que alumbrarlas con la linterna ([E]) 3 veces cerca del grupo.
      //      Sin muertes ni castigo: las Sombras se acercan hasta ~3 m del grupo y esperan; cada [E] las empuja hacia atrás; a la 3ª se disuelven. ----
      const SH = []; const gc = () => ({ x: marta.g.position.x, z: marta.g.position.z });
      const startEvent = () => {
        if (B.ev || !B.up) return; B.ev = 1; B.evN = 0; const g = gc();
        [[18, -4], [20, 5]].forEach(([dx, dz]) => { const sh = Characters.makeShadow(scene, npcs, g.x + dx, g.z + dz); sh.g.position.y = 0; sh.frozen = false; sh.turn = true; sh.speed = 1.1; sh.dis = 0; SH.push(sh); });
        alum.off = false; MS.refresh();
        sayAs('LUCÍA', '¡Ahí vienen! ¡Vienen por la luz!', 2600); setTimeout(() => sayAs('MARTA', 'Fede, la linterna. ¡Mirálas de frente!', 3000), 2800);
      };
      const alum = useable({ pos: () => { const g = gc(); return { x: g.x, z: g.z, y: 0 }; }, r: 7, bias: 1.5, off: true, text: '[E] Alumbrar a las Sombras con la linterna', async fn() {
        if (B.ev !== 1) return; B.evN++; tone(900, 0.2, 0.06, 'sawtooth'); const g = gc();
        SH.forEach((sh) => { const dx = sh.g.position.x - g.x, dz = sh.g.position.z - g.z, d = Math.hypot(dx, dz) || 1, push = 5; sh.g.position.x += dx / d * push; sh.g.position.z += dz / d * push; sh.stun = 2; });
        if (B.evN < 3) { sayAs(['MARTA', 'TOMÁS'][B.evN % 2], B.evN === 1 ? '¡Retroceden! ¡Otra vez!' : '¡Una más! ¡Que no se acerquen!', 2400); MS.refresh(); return; }
        B.ev = 2; alum.off = true; SH.forEach((sh) => { sh.dis = 1.6; sh.speed = 0; sh.script = null; });
        sayAs('FEDE', 'Se deshacen con la luz de frente. Hay que seguir así.', 3000); setTimeout(() => { sayAs('DON GILBERTO', 'Veinte años de vigilante y nunca vi algo así. Gracias, muchacho.', 3600); B.saved = true; MS.chime(); MS.refresh(); LINES['Don Gilberto'] = ['Quedate cerca de la luz. Pero de frente, no de espaldas.']; LINES.Marta = ['Si te llega la voz de nuevo por la radio, avisanos.']; }, 3200);
      } });
      // ---- v198 · en el apagón se juntan bajo la luz roja; al volver la luz regresan a la galería ----
      let lastA = 0;
      const aTick = () => {
        const a = window.__APAGON ? window.__APAGON.st() : 0;
        if (B.up) {
          if (lastA < 2 && a >= 2 && a < 99) {
            if (B.ev === 1) { SH.forEach((sh) => { sh.dis = 1.2; sh.speed = 0; sh.script = null; }); alum.off = true; B.ev = 2; B.saved = true; }
            placeCrew(RED); B.gathered = true; LINES.Marta = ['Quedate cerca de la luz roja, Fede. Y con la linterna de frente se alejan.', 'Nosotros nos quedamos aquí, juntos.']; LINES['Don Gilberto'] = ['Sin luz arriba y sin luz abajo… yo ya viví esto.']; LINES.Lucía = ['¡No te vayas lejos de la luz roja!']; LINES.Tomás = ['Cuídate afuera. Nosotros aguantamos.'];
            setTimeout(() => sayAs('MARTA', 'Aquí abajo ya aprendimos algo: la luz roja las frena. ¡Quédense en ella!', 3600), 1800);
          }
          if (lastA < 99 && a >= 99 && B.gathered && !B.returned) {
            placeCrew(HOME); B.returned = true; LINES.Marta = ['Volvió la luz. Pero ya sé lo que cuesta.', 'Si la radio vuelve a hablar, te aviso.']; LINES['Don Gilberto'] = ['Menos mal que alguien arregló lo del generador.'];
          }
        }
        lastA = a;
      };
      const evTick = (dt) => {
        aTick();
        if (B.ev === 0 && B.up) { const p = player.pos, g = gc(); B.wait += dt; if (B.wait > 25 && Math.hypot(p.x - g.x, p.z - g.z) < 40 && !window.__CUTSCENE && !(window.__APAGON && window.__APAGON.st() >= 1 && window.__APAGON.st() < 99)) startEvent(); }
        if (B.ev === 1) { const g = gc(); SH.forEach((sh) => { const d = Math.hypot(sh.g.position.x - g.x, sh.g.position.z - g.z); if (sh.stun > 0) { sh.stun -= dt; sh.script = null; } else if (d > 3.2) { sh.goTo(g.x, g.z, 1.1); } else sh.script = null; }); }
        for (let i = SH.length - 1; i >= 0; i--) { const sh = SH[i]; if (sh.dis > 0) { sh.dis -= dt; sh.g.scale.setScalar(Math.max(0.01, sh.dis / 1.6) * 1.2); if (sh.dis <= 0) { sh.g.visible = false; const q = npcs.indexOf(sh); if (q >= 0) npcs.splice(q, 1); if (sh.g.parent) sh.g.parent.remove(sh.g); SH.splice(i, 1); } } }
      };
      const lines = {
        'Marta': ['Hay agua en el tanque del fondo. Con eso aguantamos.', 'Tené cuidado arriba. Cuando las luces se pongan fuertes, ellas se acercan.', 'Mi marido arreglaba radios. Yo solo giraba la perilla.'],
        'Tomás': ['Me torcí el tobillo en la escalera. No me quejo.', 'Dos días sin ver a ningún soldado.'],
        'Lucía': ['¿Vas a volver? ¿Nos vas a sacar de acá?', 'No me gusta la oscuridad, pero la luz tampoco.'],
        'Don Gilberto': ['Yo fui vigilante veinte años. Este sótano nunca me gustó.', 'Escuchá: cuando los carros no arrancan, es porque están cerca.'],
      };
      const LINES = lines;
      crew.forEach((n) => { let i = 0; useable({ pos: () => ({ x: n.g.position.x, z: n.g.position.z, y: n.g.position.y }), r: 2.6, face: 0.5, bias: 0.6, text: '[E] Hablar con ' + n.name, fn() { if (!B.open) return; const p = player.pos; n.g.rotation.y = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z); sayAs(n.name.toUpperCase(), LINES[n.name][i++ % LINES[n.name].length], 3400); } }); });
      // ---- apertura: al terminar «La otra voz» ----
      const unlock = () => { B.st = 1; door.off = false; MS.refresh(); setTimeout(() => { sayAs('FEDE', 'La radio dijo «no abran la puerta del sótano». Bajo a mirar, sin abrir nada todavía.', 4200); if (typeof notify === 'function') notify('Misión opcional: LOS DEL SÓTANO (escalera oeste de la Galería Suroeste)'); }, 3800); };
      // ---- objetivo y guía (los lee createMissions en refresh() y guideTargets()) ----
      hooks.lines = () => {
        if (B.st === 1) return ['▸ (Opcional) Sótano: la radio avisó del sótano. Bajá por la escalera OESTE de la Galería Suroeste y buscá los golpes en la esquina suroeste.'];
        if (B.st === 2) return [inv.sotkey ? '▸ (Opcional) Sótano: abrí la barricada de la esquina suroeste.' : '▸ (Opcional) Sótano: buscá la llave del candado cerca del vigilante.'];
        if (B.ev === 1) return ['▸ ¡Sombras en la galería! Alumbrá con la linterna ([E]) cerca de los sobrevivientes (' + B.evN + '/3).'];
        if (B.st === 3 && !B.up) return ['▸ (Opcional) Sótano: enfrentá al sargento por haberlos encerrado.'];
        return [];
      };
      hooks.guideExtra = () => {
        if (B.st === 1) return [{ label: 'sótano · barricada (esquina suroeste) · bajá por la escalera oeste', prio: 2, p: { x: MX - 199.5, z: MZ - 47.0, y: YB } }];
        if (B.st === 2) return [inv.sotkey ? { label: 'barricada · abrí con la llave', prio: 2, p: { x: MX - 199.5, z: MZ - 47.0, y: YB } } : (key.got ? null : { label: 'llave del candado · cerca del vigilante (sótano)', prio: 2, p: { x: key.g.position.x, z: key.g.position.z, y: YB } })];
        if (B.ev === 1) { const g = gc(); return [{ label: 'sobrevivientes · alumbrá a las Sombras (' + B.evN + '/3)', prio: 0, p: { x: g.x, z: g.z, y: 0 } }]; }
        if (B.st === 3 && !B.up && sgt) return [{ label: 'sargento · pedile cuentas por los del sótano', prio: 2, p: { x: sgt.g.position.x, z: sgt.g.position.z, y: sgt.g.position.y || 0 } }];
        return [];
      };
      async function finale(laura) {
        if (!B.up || B.finale || !laura) return false; B.finale = true;
        fade(1, 0.5); await sleep(0.8); const lp = laura.g.position; marta.g.position.set(lp.x + 2.0, lp.y, lp.z + 0.6); marta.g.rotation.y = -Math.PI / 2; fade(0, 0.6); await sleep(0.9);
        sayAs('MARTA', 'Fede… vine a darte las gracias. Y a decirte algo: anoche la radio volvió a hablar.', 4000); await sleep(4.4);
        sayAs('FEDE', '¿Quién era?', 1800); await sleep(2.2);
        sayAs('MARTA', 'No lo sé. Pero no éramos los únicos escondidos en este mall.', 3600); await sleep(4.0); return true;
      }
      return { finale, phase: () => ({ gathered: B.gathered, returned: B.returned, finale: B.finale }), force: () => startEvent(), saved: () => B.saved, tick(dt) { evTick(dt || 0); if (B.st === 0 && MS.state.radio === 99) unlock(); }, done: () => B.done, up: () => B.up, ran: () => B.ran, state: () => B.st, crew };
    }
    // ============================================================
    //  Bucle: coloca la cámara en el carro desde el principio (detrás del negro) y arranca el guion al empezar a jugar
    // ============================================================
    window.GAME.story2 = { phase: () => phase, S, R, choose: (k) => choose(k) };   // (choose se expone para pruebas)
    window.__CUTSCENE = true; window.PHONE_IS_OPEN = true;                 // movimiento y cámara los lleva la trama, no el jugador
    objectiveSet('Seguí por la avenida. No te detengas.');
    let last = performance.now();
    function startNow() {
      started = true; startSound(); radioLevel(0); engineLevel(0);
      chapterScript().catch((err) => console.error('[cap2] el guion falló', err));
    }
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (window.__PAUSED) return;                                          // en pausa no avanza nada
      if (!started) {
        const menuOpen = window.MENU && window.MENU.isOpen && window.MENU.isOpen();
        if (!menuOpen && window.GAME_CTL && window.GAME_CTL.isStarted()) startNow();
        applyCam(dt); return;
      }
      S.clock += dt; R.t += dt;
      for (let i = S.sleepers.length - 1; i >= 0; i--) if (S.clock >= S.sleepers[i].t) { const q = S.sleepers.splice(i, 1)[0]; q.res(); }
      for (let i = S.conds.length - 1; i >= 0; i--) { let ok = false; try { ok = S.conds[i].fn(); } catch (e) {} if (ok) { const q = S.conds.splice(i, 1)[0]; q.res(); } }
      if (S.approach) {                                                     // frena suave para quedar parado en la línea del cruce
        const d = car.position.x - L.stopX;
        R.vt = d <= 0.25 ? 0 : Math.min(S.vcruise, Math.max(0.3, d * 0.5));   // v140: frena más suave al final (antes llegaba a 0,3 m/s y chocaba con el tope)
      }
      if (S.turning) {                                                      // giro a la derecha hacia la autopista (norte)
        S.turning.t += dt; const u = Math.min(1, S.turning.t / 3.4), e = u * u * (3 - 2 * u);
        R.th = S.turning.from - (Math.PI / 2) * e;
      }
      if (!S.decided && car.position.x < L.stopX) { car.position.x = L.stopX; R.v = 0; R.vt = 0; }   // nunca se pasa de la línea del cruce
      if (S.tick) S.tick(dt);                                               // v146: lo que anima el puesto de control (haces de linterna, barrera)
      if (S.explore) S.explore(dt);                                         // v149: Fede camina por el refugio (lo mueve el motor, no la camioneta)
      else { rideTick(dt); if (S.cam) S.cam(dt); else applyCam(dt); }   // v144: S.cam = cámara exterior de la escena del puente
    }
    requestAnimationFrame(frame);
  }
  waitForGame();
})();
