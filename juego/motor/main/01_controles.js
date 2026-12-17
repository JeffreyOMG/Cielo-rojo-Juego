// ═══ MOTOR · main · 01/03 ═══ contiene: fontReady, renderer, scene, armsScene, aspect, camera, armsCam, world ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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
