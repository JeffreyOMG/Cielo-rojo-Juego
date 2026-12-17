// main.js — arranca Three.js, crea el mundo, el jugador y los NPC, y ejecuta el bucle.
// Controles: teclado + ratón, o mando de Xbox (Gamepad API).
(() => {
  // Esperamos la fuente de los carteles (máx. 1.5 s) antes de dibujarlos
  const fontReady = Promise.race([
    document.fonts && document.fonts.load('40px "Lilita One"'),
    new Promise((r) => setTimeout(r, 1500)),
  ]);

  // v184: con carga diferida (motor/arranque.js) hay que esperar a que se hayan ejecutado todos los scripts (trama, vitals...) antes de construir el mundo
  Promise.all([fontReady, window.REFUGIO_SCRIPTS_DONE || 0]).then(() => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });   // v137: en portátiles con 2 GPU pide la potente
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.autoClear = false; // mundo y brazos en dos pasadas
    // Nombre de la tarjeta gráfica que está usando el navegador (para comprobar que es la NVIDIA y no la integrada)
    try { const gl0 = renderer.getContext(), ex = gl0.getExtension('WEBGL_debug_renderer_info'); window.GPU_NAME = ex ? gl0.getParameter(ex.UNMASKED_RENDERER_WEBGL) : gl0.getParameter(gl0.RENDERER); } catch (e) { window.GPU_NAME = 'desconocida'; }
    document.getElementById('game').appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    try { if (typeof LightPool !== 'undefined') LightPool.attach(scene, { k: (window.REFUGIO_SETTINGS && window.REFUGIO_SETTINGS.quality === 'low') ? 6 : 8 }); } catch (e) {}   // v137: pool fijo de luces puntuales (ver motor/lightpool.js)
    const armsScene = new THREE.Scene();
    const aspect = window.innerWidth / window.innerHeight;
    const camera = new THREE.PerspectiveCamera(70, aspect, 0.15, 100);   // near 0.1: mucha más precisión de profundidad
    const armsCam = new THREE.PerspectiveCamera(70, aspect, 0.01, 5);

    const world = World.build(scene);
    world.scene = scene;
    const chars = Characters.spawn(scene);
    world.npcs = chars.list;
    const player = new Player(camera, armsScene, world, renderer.domElement);
    // Inicio de la historia: Fede llega caminando desde la vereda.
    player.pos.set(1.6, 0, -17.0);
    player.yaw = Math.PI;
    world.watch = player.pos;
    world.npcs = chars.list;

    // Para las próximas partes
    window.GAME = { scene, armsScene, camera, renderer, world, player, npcs: chars.list };

    // ---------- subtítulos (estilo de la referencia) ----------
    // v80 · cinemáticas limpias: cada vez que cambia window.__CUTSCENE se marca body.cutscene y el CSS (css/refugio-ui.css) oculta TODO el HUD
    let __cutVal = !!window.__CUTSCENE;
    Object.defineProperty(window, '__CUTSCENE', { configurable: true, get: () => __cutVal, set: (v) => { __cutVal = !!v; document.body.classList.toggle('cutscene', __cutVal); } });
    document.body.classList.toggle('cutscene', __cutVal);
    // v80 · un solo dispositivo activo (INPUT.device): el resto del juego lo sigue
    window.addEventListener('refugio:device', (e) => { try { player.usingPad = (e.detail === 'pad'); } catch (err) {} });
    const subEl = document.getElementById('subtitle');
    let subTimer = 0;
    const subQ = []; let subCur = null, subLast = 0;   // v84: cola de subtítulos (declarada antes de applySettings)
    let subtitlesEnabled = true;
    // Ajustes gráficos (se cambian en AJUSTES > PANTALLA y se aplican al instante)
    const GFX = { blur: 0, rtx: 0, cullOut: 42, cullIn: 36, thin: false, minFrame: 0, showFps: false, dyn: 1, q: 'medium', scale: 100, res: 0 };   // v137: dyn = factor de resolución dinámica (1 = completa)
    const DRAW_FAR = [70, 130, 200, 340], NPC_CULL = [[22, 18], [42, 36], [75, 66]], FPS_CAP = [0, 1000 / 60, 1000 / 30];
    const RES_H = [0, 1080, 1440, 2160];   // v139: resolución objetivo (alto en píxeles) · 0 = según la calidad
    const applyQuality = (q, scale, res) => {
      GFX.q = q; GFX.scale = scale; if (res !== undefined) GFX.res = res | 0;
      const dpr = window.devicePixelRatio || 1;
      // con una resolución elegida (1080p/1440p/4K) se dibuja a ese alto sin importar el tamaño de la ventana; si no, manda la calidad
      const base = GFX.res > 0 ? RES_H[GFX.res] / Math.max(1, window.innerHeight) : q === 'low' ? 0.85 : q === 'high' ? Math.min(Math.max(dpr, 1.5), 2) : Math.min(dpr, 1.35);
      renderer.setPixelRatio(Math.min(3, Math.max(0.4, base * (scale || 100) / 100 * GFX.dyn)));
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    // Los ajustes viven en menu.js (se guardan en el dispositivo); acá solo se aplican.
    const applySettings = (S) => {
      subtitlesEnabled = S.subs !== false;
      if (!subtitlesEnabled) { subEl.style.display = 'none'; subQ.length = 0; subCur = null; }
      player.mouseSensitivity = S.sens || 1;
      applyQuality(S.quality || 'medium', S.scale, S.res | 0);
      const ix = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
      camera.far = DRAW_FAR[ix(S.draw, 4, 1)]; camera.updateProjectionMatrix();                 // distancia de dibujado
      const nc = NPC_CULL[ix(S.npcs, 3, 1)]; GFX.cullOut = nc[0]; GFX.cullIn = nc[1]; GFX.thin = ix(S.npcs, 3, 1) === 0;   // cantidad de NPC
      GFX.blur = ix(S.blur, 3, 0); GFX.rtx = ix(S.rtx, 3, 0); GFX.minFrame = FPS_CAP[ix(S.fps, 3, 0)]; GFX.showFps = !!S.showFps;
      Lighting.configure(S);                                                                        // v97: iluminación (intensidad, tono, halos…)
      Toon.setOutlines(S.outline !== false);                                                        // contornos negros
      renderer.info.autoReset = !GFX.showFps;
      const fb = document.getElementById('fpsBox'); if (fb && !GFX.showFps) fb.style.display = 'none';
    };
    window.addEventListener('refugio:settings', (e) => applySettings(e.detail));
    applySettings(window.REFUGIO_SETTINGS || {});
    // v84 · subtítulos que se leen completos: tiempo mínimo según el largo y COLA (una línea nueva no pisa a la anterior hasta que se alcanzó a leer)
    const subShow = (l) => {
      subEl.innerHTML = '';
      const nm = document.createElement('small'); nm.textContent = l.name; subEl.appendChild(nm);
      subEl.appendChild(document.createTextNode(l.text));
      subEl.style.color = l.color || '#bcd9ff'; subEl.style.display = 'block';
      subCur = { left: l.ms, shown: 0, min: l.min };
    };
    const subTick = () => {
      const n = performance.now(), d = Math.min(200, n - subLast); subLast = n;
      if (window.__PAUSED) return;                       // v78: el subtítulo no corre mientras el juego está en pausa
      if (subCur) { subCur.left -= d; subCur.shown += d; }
      if (subQ.length && (!subCur || subCur.shown >= subCur.min || subCur.left <= 0)) { subShow(subQ.shift()); return; }
      if (subCur && subCur.left <= 0) { subCur = null; subEl.style.display = 'none'; clearInterval(subTimer); subTimer = 0; }
    };
    NPC.onSay = (name, text, ms, color) => {
      if (!subtitlesEnabled) return;
      text = String(text); const len = text.length;
      subQ.push({ name, text, color, ms: Math.max(ms || 0, 1300 + len * 45), min: Math.min(ms || 99999, 900 + len * 38) });
      if (subQ.length > 3) subQ.splice(0, subQ.length - 3);
      if (!subTimer) { subLast = performance.now(); subTimer = setInterval(subTick, 60); }
      subTick();
    };

    // ---------- control del juego (el menú vive en menu.js) ----------
    let started = false, padActive = false, touchActive = false;
    const isTouch = () => !!(window.TOUCH && window.TOUCH.enabled);
    const isActive = () => document.pointerLockElement === renderer.domElement || padActive || touchActive;
    player.isActive = isActive;
    const begin = () => { if (started) return; started = true; /* la historia arranca en story.js al mover al jugador */ };
    const enter = (opts) => {
      opts = opts || {};
      if (isTouch()) touchActive = true;
      else if (opts.pad) padActive = true;
      else renderer.domElement.requestPointerLock();
    };
    const pauseGame = (screen) => {
      padActive = false; touchActive = false;
      if (document.pointerLockElement) document.exitPointerLock();
      if (window.MENU) window.MENU.showPause(typeof screen === 'string' ? screen : undefined);
    };
    window.GAME_CTL = {
      start(opts) { begin(); enter(opts); },
      resume(opts) { enter(opts); },
      pause: pauseGame,
      isStarted: () => started,
    };
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === renderer.domElement;
      if (locked) { padActive = false; begin(); if (window.MENU) window.MENU.hide(); }
      else if (started && !padActive && !touchActive && (!window.PHONE_IS_OPEN || window.__CUTSCENE) && !window.__ENDING && !document.getElementById('wastedScreen') && window.MENU && !window.MENU.isOpen()) window.MENU.showPause();   // v76: también pausa en cinemáticas
    });
    document.addEventListener('pointerlockerror', () => { if (window.MENU) window.MENU.lockFailed(); });
    document.getElementById('pauseBtn').addEventListener('click', () => pauseGame());
    // v76: la tecla P también pausa (sirve cuando el puntero no está capturado); Esc ya pausa al soltar el puntero
    document.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyP' || e.repeat || !started || (window.INPUT && window.INPUT.capturing)) return;
      if (window.MENU && window.MENU.isOpen()) { e.preventDefault(); window.MENU.resume(); return; }   // v81: P cierra la pausa (Esc no sirve: no permite recapturar el ratón)
      if (window.PHONE_REAL_OPEN) return;
      if (window.MENU) { e.preventDefault(); pauseGame(); }
    });
    // Mando conectado / desconectado: aviso, y si se desconecta jugando con él, pausa para no quedar sin control
    const padToast = (m) => { try { window.MENU_API && window.MENU_API.toast && window.MENU_API.toast(m, 2400); } catch (e) {} };
    window.addEventListener('gamepadconnected', () => { if (window.INPUT) window.INPUT.decorate(); padToast('🎮 Mando conectado'); });
    window.addEventListener('gamepaddisconnected', () => {
      const still = window.INPUT && window.INPUT.connectedPad();
      if (!still && started && padActive && !window.__CUTSCENE) pauseGame();
      padToast('🎮 Mando desconectado' + (!still && started ? ' · reconectalo para seguir' : ''));
    });

    // Interruptor de la bodega: tecla asignada (F por defecto) o botón del mando
    let mood = 0, moodTarget = 0, scared = false;
    Lighting.onChange(() => player.setMood(mood));   // v97: los brazos también siguen la intensidad de luz
    const nearSwitch = () => { const sw = window.WAREHOUSE_SWITCH; return !!sw && player.pos.z > 11.25 && Math.hypot(player.pos.x - sw.x, player.pos.z - sw.z) < 1.9; };   // del lado de la bodega
    // v53: el cartel/acción con «interactuar» solo si Fede está cerca Y apuntando al interruptor (la palanca de la pared)
    const _swD = new THREE.Vector3(), _swF = new THREE.Vector3();
    const aimSwitch = () => {
      if (!nearSwitch()) return false;
      const sw = window.WAREHOUSE_SWITCH;
      _swD.set(sw.x - camera.position.x, 1.5 - camera.position.y, 11.27 - camera.position.z).normalize();
      camera.getWorldDirection(_swF);
      return _swD.dot(_swF) > 0.8;                      // ~25° de margen alrededor de la palanca
    };
    const switchFree = () => aimSwitch() && !player.target && !player.doorTarget && !player.held;
    const toggleSwitch = () => {
      const sw = window.WAREHOUSE_SWITCH; if (!sw) return;
      if (nearSwitch() && !sw.on && window.__POWER_OUT) { sw.set(true); if (NPC.onSay) NPC.onSay('FEDE', 'No hay luz. Se cortó la corriente.', 2200, '#ffffff'); return; }   // v100
      if (nearSwitch()) { sw.toggle(); if (NPC.onSay) NPC.onSay('FEDE', sw.on ? 'Encontré el interruptor. La luz funciona.' : 'Apagué la luz.', 2300, '#ffffff'); }
    };
    document.addEventListener('keydown', (e) => {
      if (window.INPUT.capturing || window.INPUT.uiKey(e)) return;
      if (window.INPUT.matches(e, 'switch') && !e.repeat) toggleSwitch();
      else if (window.INPUT.matches(e, 'interact') && !e.repeat && switchFree()) toggleSwitch();   // también con la tecla de interactuar
    });

    // Mensaje "[E] ..." (o "[A] ..." con mando) sobre lo que Fede puede hacer
    const prompt = document.getElementById('prompt'), darkVeil = document.getElementById('darkVeil'); let darkV = 0;
    function updatePrompt() {
      const K = window.INPUT.keyHtmlFor('interact'), sp = (t) => K + ' ' + t;   // v80: dispositivo único
      let msg = '';
      if (player.held) msg = sp('Soltar ' + player.held.userData.name);
      else if (player.target) msg = sp('Agarrar ' + player.target.userData.name);
      else if (player.doorTarget) msg = sp((player.doorTarget.open ? 'Cerrar ' : 'Abrir ') + player.doorTarget.name);
      else if (aimSwitch()) msg = sp(window.WAREHOUSE_SWITCH.on ? 'Apagar la luz' : (window.__POWER_OUT ? 'Probar el interruptor' : 'Encender la luz'));
      if (window.INV_PROMPT && !window.STORY_PROMPT) msg = window.INV_PROMPT.replace(/\[E\]/g, K);   // v118: cajas de comida de la bodega
      if (window.STORY_PROMPT) { const both = window.INPUT.device() === 'touch' ? K : window.INPUT.keyHtmlFor('interact', 'kb') + ' o ' + window.INPUT.keyHtmlFor('interact', 'pad'); msg = window.STORY_PROMPT.replace(/\[E\/A\]/g, both).replace(/\[E\]/g, K); }   // v159: «[E/A]» muestra la tecla Y el botón del mando («E o A»)
      if (window.__CUTSCENE) msg = '';   // v90: en cinemáticas no se muestra «Cerrar la puerta…» aunque el CSS no llegue a ocultarlo
      if (prompt.dataset.m !== msg) { prompt.dataset.m = msg; prompt.innerHTML = msg; }
      prompt.style.display = msg ? 'block' : 'none';
    }

    window.addEventListener('resize', () => {
      const a = window.innerWidth / window.innerHeight;
      camera.aspect = armsCam.aspect = a;
      camera.updateProjectionMatrix();
      armsCam.updateProjectionMatrix();
      applyQuality(GFX.q, GFX.scale);   // v139: recalcula la resolución (incluye setSize); con 1080p/1440p/4K elegidos depende del alto de la ventana
    });

    // Los NPC no atraviesan muebles: se los empuja fuera de los bloques sólidos
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let storeCols = [], storeColsN = -1;           // v32: solo los muebles del interior (se recalcula si cambia la lista)
    function npcAvoid(n) {
      const p = n.g.position;
      if (n._ax === p.x && n._az === p.z) return;  // quieto: no hay nada que corregir
      n._ax = p.x; n._az = p.z;
      if (n.name !== 'Sombra' && !n.frozen) {      // v78: separación entre NPC (ya no se superponen al caminar o seguir a Fede); solo se mueve el que camina
        for (const o of (world.npcs || [])) {
          if (o === n || o.name === 'Sombra' || !o.g.parent || o.g.position.x > 500) continue;
          const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z, d2 = dx * dx + dz * dz;
          if (d2 < 0.3 && d2 > 1e-6) { const d = Math.sqrt(d2), push = (0.55 - d) * 0.5; p.x += dx / d * push; p.z += dz / d * push; }
        }
      }
      if (p.z < -10.5) return;                     // los de la vereda no (contra muebles)
      if (storeColsN !== world.colliders.length) { storeColsN = world.colliders.length; storeCols = world.colliders.filter((c) => !c.end && c.maxZ > -10.8 && c.minZ < 22 && c.maxX < 13 && c.minX > -13); }
      const r = 0.3 * n.g.scale.x;
      for (const c of storeCols) {
        const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ);
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d < r && d > 0.0001) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); }
      }
    }

    // Charla ambiente: de vez en cuando alguien cercano dice algo
    let chatter = 8;

    // v36: cuántas mallas dibujables tienen los NPC visibles (aprox. de cuántas llamadas se llevan)
    const npcMeshCount = () => { let c = 0; chars.list.forEach((n) => { if (!n.g.visible) return; n.g.traverse((o) => { if (o.isMesh && o.visible) c++; }); }); return c; };
    const NPC_KEEP = { 'Lucho': 1, 'Marta': 1, 'Doña Rosa': 1, 'Don Ramón': 1, 'Joaquín': 1, 'Doña Elena': 1, 'Don Beto': 1, 'Sombra': 1, 'Herido': 1 };
    const LOD_OUT = 15, LOD_IN = 12;   // metros (con histéresis para que no parpadee)
    let ambK = 0; chars.list.forEach((n) => { if (n.name === 'Transeúnte' || n.name === 'Peatón lejano') n.ambI = ambK++; });   // los decorativos se pueden reducir a la mitad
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
