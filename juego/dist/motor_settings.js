// settings.js — pantalla de AJUSTES estilo consola: pestañas, filas con sliders, esquema de control con
// diagrama del mando y del teclado, y reasignación de botones y teclas. Todo se guarda en el dispositivo.
(() => {
  'use strict';
  const I = window.INPUT, M = window.MENU_API;
  if (!I || !M) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = M.S;                                    // ajustes generales (subtítulos, calidad, ratón…)
  const A = Object.fromEntries(I.ACTIONS.map((a) => [a.id, a]));
  const touch = () => M.isTouch();
  const padMode = () => M.lastInput() === 'pad';
  const LD = () => (typeof Lighting !== 'undefined' ? Lighting.defaults() : { lLight: 78, lShadow: 1, lTone: 1, lVig: touch() ? 0 : 25, lHalo: touch() ? 0 : 1, lShafts: !touch(), lFlicker: true });   // v97: valores de iluminación
  const DEF = () => ({ subs: true, quality: touch() ? 'low' : 'medium', sens: 1, ui: 1, vib: true, scale: 100, res: 0, vMaster: 100, vMusic: 50, vSfx: 80, vVoice: 100, muteBg: true, draw: touch() ? 0 : 1, blur: touch() ? 0 : 1, rtx: touch() ? 0 : 1, npcs: touch() ? 0 : 1, outline: true, fps: 0, showFps: false, ...LD() });
  const SND_KEYS = ['vMaster', 'vMusic', 'vSfx', 'vVoice', 'muteBg'];
  const GFX_KEYS = ['quality', 'res', 'scale', 'draw', 'blur', 'rtx', 'npcs', 'outline', 'fps', 'showFps', 'lLight', 'lShadow', 'lTone', 'lVig', 'lHalo', 'lShafts', 'lFlicker'];
  const sensToUi = (v) => Math.round((v - 0.5) / 1.9 * 19 + 1);
  const uiToSens = (n) => +(0.5 + (n - 1) / 19 * 1.9).toFixed(2);

  // ------------------------------------------------------------------
  //  Contextos de la vista previa del esquema de control
  // ------------------------------------------------------------------
  const CTX = [
    { id: 'foot', name: 'A pie', dev: 'pad', texts: { run: 'Correr', interact: 'Interactuar', phone: 'Teléfono', cancel: 'No abrir', switch: 'Interruptor', reload: 'Recargar' }, move: true, look: true, dpad: null },
    { id: 'phone', name: 'Teléfono', dev: 'pad', texts: { interact: 'Aceptar', cancel: 'Volver', phone: 'Guardar teléfono' }, move: false, look: false, dpad: 'Navegar' },
    { id: 'register', name: 'Caja y decisiones', dev: 'pad', texts: { interact: 'Facturar / Abrir', cancel: 'No abrir' }, move: false, look: false, dpad: 'Elegir' },
    { id: 'keys', name: 'Teclado', dev: 'kb' },
  ];

  // ------------------------------------------------------------------
  //  Definición de pestañas y filas
  // ------------------------------------------------------------------
  const TABS = ['ESQUEMA DE CONTROL', 'MANDO', 'TECLADO Y RATÓN', 'JUEGO', 'PANTALLA', 'SONIDO'];
  let tab = 3, sel = 0, slot = 0, preview = 0, rows = [];

  const slider = (o) => Object.assign({ type: 'slider', step: 1 }, o);
  const toggle = (o) => Object.assign({ type: 'toggle' }, o);
  const select = (o) => Object.assign({ type: 'select' }, o);
  const bind = (kind, action, sec) => ({ type: 'bind', kind, action, sec, label: A[action].name, desc: A[action].desc });
  const setS = (k, v) => { S[k] = v; M.apply(); };

  function buildRows(t) {
    const st = I.state;
    if (t === 0) {
      const padIdx = () => Math.max(0, I.PAD_SCHEMES.findIndex((x) => x.id === st.scheme));
      const kbIdx = () => Math.max(0, I.KB_SCHEMES.findIndex((x) => x.id === st.kscheme));
      return [
        select({ label: 'Mando', desc: 'Elegí cómo se reparten las acciones en el mando. «Zurdo» intercambia los sticks. Si cambiás un botón a mano, pasa a «Personalizado».', sec: 'ESQUEMA DE CONTROL',
          opts: () => I.PAD_SCHEMES.map((x) => x.name), get: () => (st.scheme === 'custom' ? -1 : padIdx()), custom: 'Personalizado', set: (i) => I.applyPadScheme(I.PAD_SCHEMES[i].id), def: () => I.applyPadScheme('classic') }),
        select({ label: 'Teclado', desc: 'Elegí la disposición de teclas: WASD, flechas o ESDF. Después podés cambiar cada tecla en la pestaña TECLADO Y RATÓN.',
          opts: () => I.KB_SCHEMES.map((x) => x.name), get: () => (st.kscheme === 'custom' ? -1 : kbIdx()), custom: 'Personalizado', set: (i) => I.applyKbScheme(I.KB_SCHEMES[i].id), def: () => I.applyKbScheme('wasd') }),
        ...CTX.map((c, i) => ({ type: 'radio', label: c.name + (c.dev === 'kb' ? '' : ' · mando'), sec: i === 0 ? 'VISTA PREVIA' : null, idx: i, desc: c.dev === 'kb' ? 'Mostrá el teclado con cada tecla asignada.' : 'Mirá qué hace cada botón del mando en esta situación.' })),
      ];
    }
    if (t === 1) {
      return [
        slider({ label: 'Sensibilidad horizontal', sec: 'SENSIBILIDAD DE MIRADA', desc: 'Velocidad de giro de la cámara hacia los costados con el stick de mirar.', min: 1, max: 20, get: () => st.padH, set: (v) => I.set('padH', v), def: () => I.set('padH', 8) }),
        slider({ label: 'Sensibilidad vertical', desc: 'Velocidad de la cámara hacia arriba y abajo con el stick de mirar.', min: 1, max: 20, get: () => st.padV, set: (v) => I.set('padV', v), def: () => I.set('padV', 6) }),
        slider({ label: 'Aceleración de giro', desc: 'Cuánto aumenta la velocidad de giro si mantenés el stick al fondo. En 0 el giro es siempre parejo.', min: 0, max: 14, get: () => st.accel, set: (v) => I.set('accel', v), def: () => I.set('accel', 4) }),
        slider({ label: 'Zona muerta de mirar', desc: 'Cuánto tenés que mover el stick de mirar para que la cámara responda. Subila si la cámara se mueve sola.', min: 0, max: 30, get: () => st.dead, set: (v) => I.set('dead', v), fmt: (v) => v + ' %', def: () => I.set('dead', 15) }),
        slider({ label: 'Zona muerta de moverse', desc: 'Cuánto tenés que mover el stick de moverse para que Fede camine. Subila si Fede se mueve solo con el stick quieto (drift).', min: 5, max: 35, get: () => (st.mdead == null ? 20 : st.mdead), set: (v) => I.set('mdead', v), fmt: (v) => v + ' %', def: () => I.set('mdead', 20) }),
        select({ label: 'Curva de respuesta', desc: 'Cómo responde la cámara al mover el stick. Lineal es proporcional; Dinámica es fina cerca del centro y rápida al fondo; Suave es todavía más fina; Rápida reacciona fuerte desde el principio.',
          opts: () => I.CURVES, get: () => st.curve, set: (i) => I.set('curve', i), def: () => I.set('curve', 1), graph: true }),
        toggle({ label: 'Invertir eje vertical', sec: 'EJES', desc: 'Al empujar el stick hacia arriba la cámara mira hacia abajo, y al revés.', get: () => st.invY, set: (v) => I.set('invY', v), def: () => I.set('invY', false) }),
        toggle({ label: 'Invertir eje horizontal', desc: 'Invierte el giro hacia los costados.', get: () => st.invX, set: (v) => I.set('invX', v), def: () => I.set('invX', false) }),
        toggle({ label: 'Correr con el stick', desc: 'Si lo activás, al empujar el stick de moverse hasta el fondo Fede corre solo, sin apretar ' + I.padName(10) + '. Con el stick a medias camina.', get: () => !!st.autoRun, set: (v) => I.set('autoRun', v), def: () => I.set('autoRun', false) }),
        toggle({ label: 'Intercambiar sticks', desc: 'El stick izquierdo mira y el derecho mueve (modo zurdo).', get: () => st.swap, set: (v) => I.set('swap', v), def: () => I.set('swap', false) }),
        bind('pad', 'interact', 'BOTONES'), bind('pad', 'phone'), bind('pad', 'run'), bind('pad', 'cancel'), bind('pad', 'switch'), bind('pad', 'reload'),
        { type: 'fixed', label: 'Disparar / Apuntar', value: I.padName(7) + ' / ' + I.padName(6), desc: 'Fijos: el gatillo derecho dispara y el izquierdo apunta. No se pueden asignar a otra acción.' },
        { type: 'fixed', label: 'Rueda de inventario', value: I.padName(4) + ' + ' + I.padName(5), desc: 'Fijo: mantené ' + I.padName(4) + ' para abrir la rueda, elegí con el stick, cambiá de pestaña (ARMAS / OBJETOS) con ' + I.padName(5) + ' y soltá ' + I.padName(4) + ' para equipar.' },
        select({ label: 'Iconos del mando', sec: 'MANDO', desc: 'Qué símbolos se muestran en pantalla: letras de Xbox o símbolos de PlayStation. En automático se detecta el mando conectado.',
          opts: () => ['Automático', 'Xbox', 'PlayStation'], get: () => ['auto', 'xbox', 'ps'].indexOf(st.icons), set: (i) => I.set('icons', ['auto', 'xbox', 'ps'][i]), def: () => I.set('icons', 'auto') }),
      ];
    }
    if (t === 2) {
      return [
        bind('kb', 'forward', 'MOVIMIENTO'), bind('kb', 'back'), bind('kb', 'left'), bind('kb', 'right'), bind('kb', 'run'),
        bind('kb', 'interact', 'ACCIONES'), bind('kb', 'phone'), bind('kb', 'cancel'), bind('kb', 'switch'), bind('kb', 'reload'),
        { type: 'fixed', label: 'Disparar / Apuntar', sec: 'FIJAS', value: 'Clic izq. / Clic der.', desc: 'Fijos: el clic izquierdo dispara y el derecho apunta.' },
        { type: 'fixed', label: 'Pausa', sec: 'FIJAS', value: 'Esc', desc: 'Pausa el juego y libera el ratón. No se puede cambiar. Dentro del teléfono, Enter acepta y Retroceso vuelve.' },
        slider({ label: 'Sensibilidad del ratón', sec: 'RATÓN', desc: 'Velocidad de la cámara al mover el ratón.', min: 1, max: 20, get: () => sensToUi(S.sens), set: (v) => setS('sens', uiToSens(v)), def: () => setS('sens', 1) }),
        toggle({ label: 'Invertir eje vertical del ratón', desc: 'Al mover el ratón hacia adelante la cámara mira hacia abajo.', get: () => st.mouseInvY, set: (v) => I.set('mouseInvY', v), def: () => I.set('mouseInvY', false) }),
      ];
    }
    if (t === 3) {
      const r = [
        toggle({ label: 'Subtítulos', sec: 'JUEGO', desc: 'Muestra lo que dicen los personajes abajo en pantalla.', get: () => S.subs, set: (v) => setS('subs', v), def: () => setS('subs', true) }),
        toggle({ label: 'Vibración', desc: 'Vibración del mando y del celular en las acciones importantes.', get: () => S.vib, set: (v) => setS('vib', v), def: () => setS('vib', true) }),
      ];
      if (touch()) r.push(slider({ label: 'Tamaño de controles táctiles', desc: 'Agranda o achica los botones y el joystick en pantalla.', min: 80, max: 140, step: 5, get: () => Math.round(S.ui * 100), set: (v) => setS('ui', v / 100), fmt: (v) => v + ' %', def: () => setS('ui', 1) }));
      r.push({ type: 'action', label: 'Ver intro', text: 'REPRODUCIR', desc: 'Vuelve a mostrar la introducción del capítulo 1.', run: () => { M.playIntro({ start: false }); } });
      r.push({ type: 'action', label: 'Buscar actualización', sec: 'ACTUALIZACIÓN', text: 'COMPROBAR', desc: 'Consulta en GitHub si hay una versión más nueva del juego para descargar. Necesita internet solo para esto; el juego en sí sigue sin usarla.',
        run: () => {
          if (!window.cieloRojo) { M.toast('Esto solo funciona en el programa de escritorio (el .exe).'); return; }
          M.toast('Buscando actualización…');
          window.cieloRojo.verificarActualizacion().then((r2) => {
            if (!r2.ok) { M.toast(r2.error === 'sin_internet' ? 'No se pudo comprobar: revisá tu conexión a internet.' : 'Todavía no hay ninguna versión publicada en GitHub.'); return; }
            if (r2.hayNueva) { M.toast('Hay una versión nueva (' + r2.ultima + '). Abriendo la página de descarga…'); window.cieloRojo.abrirLink(r2.url); }
            else M.toast('Ya tenés la última versión (' + r2.actual + ').');
          }).catch(() => M.toast('No se pudo comprobar la actualización.'));
        } });
      return r;
    }
    if (t === 5) {
      const AU = () => window.REFUGIO_AUDIO;
      const vol = (k, label, sec, desc, d) => slider({ label, sec, desc, min: 0, max: 100, step: 5, get: () => (S[k] == null ? d : S[k]), set: (v) => setS(k, v), fmt: (v) => (v === 0 ? 'Silencio' : v + ' %'), def: () => setS(k, d) });
      return [
        vol('vMaster', 'Volumen general', 'VOLUMEN', 'Volumen de todo el juego a la vez (música, efectos y voces). Se aplica al instante.', 100),
        vol('vMusic', 'Música', null, 'La música de fondo del juego (calma en el súper, tensión desde la alerta).', 50),
        vol('vSfx', 'Efectos de sonido', null, 'Pasos, disparos, caja registradora, alarmas, choques y el teléfono.', 80),
        vol('vVoice', 'Voces', null, 'La voz grabada de los personajes. Con 0 los subtítulos siguen apareciendo.', 100),
        toggle({ label: 'Silenciar en segundo plano', sec: 'OPCIONES', desc: 'Corta el sonido cuando cambiás de ventana o de pestaña y lo devuelve al volver.', get: () => S.muteBg !== false, set: (v) => setS('muteBg', v), def: () => setS('muteBg', true) }),
        { type: 'action', label: 'Probar sonido', sec: 'PRUEBA', text: 'REPRODUCIR', desc: 'Suena un acorde corto con el volumen general y el de efectos actuales.', run: () => { if (AU()) AU().test(); } },
        { type: 'action', label: 'Probar voz', text: 'REPRODUCIR', desc: 'Reproduce una línea de voz de Fede con el volumen general y el de voces actuales.', run: () => { if (AU()) AU().testVoice(); } },
      ];
    }
    return [
      select({ label: 'Calidad gráfica', sec: 'IMAGEN', desc: 'Nitidez base de la imagen. Baja rinde mejor en celulares y equipos modestos; Alta se ve más nítida. Se aplica al instante.',
        opts: () => ['Baja', 'Media', 'Alta'], get: () => ['low', 'medium', 'high'].indexOf(S.quality), set: (i) => setS('quality', ['low', 'medium', 'high'][i]), def: () => setS('quality', DEF().quality) }),
      select({ label: 'Resolución', desc: 'A qué resolución se dibuja el juego (alto en píxeles), sin importar el tamaño de tu pantalla: en una pantalla más chica se ve como supermuestreo (más nítido). Automática usa la Calidad gráfica. 1080p/1440p/4K ignoran la Calidad. 4K exige mucha GPU; si baja el rendimiento usá 1440p o 1080p. Se aplica al instante.',
        opts: () => ['Automática (según calidad)', '1080p (1920×1080)', '1440p (2560×1440)', '4K (3840×2160)'], get: () => (S.res | 0), set: (i) => setS('res', i), def: () => setS('res', 0) }),
      slider({ label: 'Escala de resolución', desc: 'Multiplica la resolución elegida arriba. Menos de 100 % dibuja a menor resolución y estira (rinde más, se ve borroso); más de 100 % supermuestrea (se ve más nítido pero cuesta mucho). 100 % es lo normal.', min: 50, max: 200, step: 5, get: () => S.scale || 100, set: (v) => setS('scale', v), fmt: (v) => v + ' %', def: () => setS('scale', 100) }),
      { type: 'action', label: 'Resolución actual', text: 'VER', desc: 'Muestra a cuántos píxeles se está dibujando el juego ahora mismo (incluye resolución, escala y calidad).',
        run: () => { try { const r = window.GAME.renderer, c = r.domElement; M.toast('Dibujando a ' + c.width + '×' + c.height + ' px (ratio ' + r.getPixelRatio().toFixed(2) + ')'); } catch (e) { M.toast('No disponible todavía.'); } } },
      select({ label: 'Desenfoque de lejanía', desc: 'Lo lejano se ve borroso en vez de nítido, sin niebla de color. Suave casi no cuesta rendimiento; Fuerte desenfoca desde más cerca. Con esto activo se pierde un poco el suavizado de bordes.',
        opts: () => ['Apagado', 'Suave', 'Fuerte'], get: () => S.blur | 0, set: (i) => setS('blur', i), def: () => setS('blur', DEF().blur) }),
      select({ label: 'Efectos tipo RTX', desc: 'Sombras de contacto y oclusión en rincones, brillo alrededor de luces y fuego, rebote de luz de color y bordes más suaves, calculados en pantalla (sin trazado de rayos real, por eso rinde bien). Ligero casi no cuesta; Completo suma sombras del sol y rebote de luz. Si va lento, bajalo o apagalo; con esto activo el desenfoque de lejanía también se aplica por acá.',
        opts: () => ['Apagado', 'Ligero', 'Completo'], get: () => (S.rtx == null ? DEF().rtx : S.rtx | 0), set: (i) => setS('rtx', i), def: () => setS('rtx', DEF().rtx) }),
      select({ label: 'Distancia de dibujado', sec: 'RENDIMIENTO', desc: 'Hasta qué distancia se dibuja la ciudad. Corta y Media rinden mucho mejor; Máxima dibuja todo el fondo.',
        opts: () => ['Corta (70 m)', 'Media (130 m)', 'Larga (200 m)', 'Máxima'], get: () => (S.draw | 0), set: (i) => setS('draw', i), def: () => setS('draw', DEF().draw) }),
      select({ label: 'Cantidad de NPC', desc: 'Pocos: se quita la mitad de la gente decorativa de la calle y solo se ven los cercanos. Normal: equilibrio. Muchos: se ven desde más lejos. Los personajes de la historia no se ven afectados.',
        opts: () => ['Pocos', 'Normal', 'Muchos'], get: () => (S.npcs == null ? 1 : S.npcs), set: (i) => setS('npcs', i), def: () => setS('npcs', DEF().npcs) }),
      toggle({ label: 'Contornos negros', desc: 'El borde negro grueso de los objetos (estilo caricatura). Apagarlos mejora el rendimiento.', get: () => S.outline !== false, set: (v) => setS('outline', v), def: () => setS('outline', true) }),
      slider({ label: 'Intensidad de la luz', sec: 'ILUMINACIÓN', desc: 'Qué tan fuerte es la luz de la escena. Bajala si todo se ve demasiado blanco o lavado; 100 % es la luz original de versiones anteriores.', min: 40, max: 120, step: 5, get: () => (S.lLight == null ? DEF().lLight : S.lLight), set: (v) => setS('lLight', v), fmt: (v) => v + ' %', def: () => setS('lLight', DEF().lLight) }),
      select({ label: 'Contraste de sombras', desc: 'Suave: sombras claras. Normal: equilibrio. Marcado: sombras oscuras y más volumen en los objetos.',
        opts: () => ['Suave', 'Normal', 'Marcado'], get: () => (S.lShadow == null ? DEF().lShadow : S.lShadow), set: (i) => setS('lShadow', i), def: () => setS('lShadow', DEF().lShadow) }),
      select({ label: 'Tono de color', desc: 'Neutra: colores sin tintar. Cálida: luz anaranjada y acogedora. Fría: azulada. Cine: luz cálida con sombras frías y viñeta.',
        opts: () => ['Neutra', 'Cálida', 'Fría', 'Cine'], get: () => (S.lTone == null ? DEF().lTone : S.lTone), set: (i) => setS('lTone', i), def: () => setS('lTone', DEF().lTone) }),
      slider({ label: 'Viñeta', desc: 'Oscurece suavemente los bordes de la pantalla para enfocar el centro.', min: 0, max: 100, step: 5, get: () => (S.lVig == null ? DEF().lVig : S.lVig), set: (v) => setS('lVig', v), fmt: (v) => v + ' %', def: () => setS('lVig', DEF().lVig) }),
      select({ label: 'Halos de luz', desc: 'Resplandor alrededor de lámparas, tubos del techo, faroles, el cartel de neón y el fuego. Intenso se nota más; Apagado rinde mejor en equipos modestos.',
        opts: () => ['Apagado', 'Suave', 'Intenso'], get: () => (S.lHalo == null ? DEF().lHalo : S.lHalo), set: (i) => setS('lHalo', i), def: () => setS('lHalo', DEF().lHalo) }),
      toggle({ label: 'Rayos de luz', desc: 'Haces de luz que entran por las ventanas del frente del súper (de día y con la persiana levantada).', get: () => (S.lShafts == null ? DEF().lShafts : !!S.lShafts), set: (v) => setS('lShafts', v), def: () => setS('lShafts', DEF().lShafts) }),
      toggle({ label: 'Parpadeo de luces', desc: 'Los tubos y faroles titilan, sobre todo cuando el cielo se pone rojo. Apagalo si te molesta.', get: () => (S.lFlicker == null ? DEF().lFlicker : !!S.lFlicker), set: (v) => setS('lFlicker', v), def: () => setS('lFlicker', DEF().lFlicker) }),
      select({ label: 'Límite de FPS', sec: 'FLUIDEZ', desc: 'Limitar los cuadros por segundo ahorra batería y calor, y hace el movimiento más parejo en equipos que no llegan a 60.',
        opts: () => ['Sin límite', '60 FPS', '30 FPS'], get: () => (S.fps | 0), set: (i) => setS('fps', i), def: () => setS('fps', 0) }),
      { type: 'action', label: 'Tarjeta gráfica en uso', text: 'VER', desc: 'Muestra qué GPU está usando el navegador para este juego. Debe decir NVIDIA; si dice Intel o AMD Radeon Graphics integrada, el juego está usando la gráfica equivocada.',
        run: () => { M.toast('GPU: ' + String(window.GPU_NAME || (() => { try { const g = document.createElement('canvas').getContext('webgl'), x = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? (x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : ''; } catch (e) { return ''; } })() || 'desconocida').replace(/ANGLE \(|\)$/g, '')); } },
      toggle({ label: 'Mostrar FPS', desc: 'Muestra un contador de cuadros por segundo arriba a la izquierda.', get: () => !!S.showFps, set: (v) => setS('showFps', v), def: () => setS('showFps', false) }),
      { type: 'action', label: 'Pantalla completa', get text() { return document.fullscreenElement ? 'SALIR' : 'ACTIVAR'; }, desc: 'Activa o desactiva la pantalla completa del navegador.',
        run: () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} setTimeout(() => updateRow(sel), 250); } },
    ];
  }

  // ------------------------------------------------------------------
  //  Dibujo de la lista
  // ------------------------------------------------------------------
  const listEl = $('#stList'), detailEl = $('#stDetail'), tabsEl = $('#stTabs'), countEl = $('#stCount'), hintsEl = $('#stHints');
  // v184 · rendimiento: antes cada flecha reescribía el HTML de TODAS las filas, las pestañas, el pie y el panel derecho (el navegador lo vuelve a parsear y a maquetar).
  //   setHTML solo toca el DOM si el HTML cambió; rowEls evita buscar cada fila con querySelector en cada pulsación.
  const setHTML = (el, html) => { if (el.__h === html) return false; el.__h = html; el.innerHTML = html; return true; };
  let rowEls = [], selEl = null;

  function ctlHTML(r, i) {
    const st = I.state;
    if (r.type === 'toggle') { const on = !!r.get(); return '<span class="pill' + (on ? ' on' : '') + '"><i></i></span><b class="tgVal">' + (on ? 'Sí' : 'No') + '</b>'; }
    if (r.type === 'select') {
      const opts = r.opts(), g = r.get(), n = opts.length;
      const name = g < 0 ? (r.custom || '—') : opts[g];
      return '<b class="selVal">' + esc(name) + '</b>' + (g < 0 ? '' : '<span class="selNum">' + (g + 1) + ' / ' + n + '</span>') + '<button class="arr" data-d="-1" tabindex="-1" aria-label="Anterior">‹</button><button class="arr" data-d="1" tabindex="-1" aria-label="Siguiente">›</button>';
    }
    if (r.type === 'bind') {
      const vals = r.kind === 'kb' ? I.kbOf(r.action) : I.padOf(r.action);
      const cap = capturing && capturing.i === i;
      return [0, 1].map((k) => {
        const v = vals[k] == null ? null : vals[k];
        const on = sel === i && slot === k;
        const body = cap && capturing.k === k ? '<span class="wait">' + (r.kind === 'kb' ? 'PRESIONÁ UNA TECLA…' : 'PRESIONÁ UN BOTÓN…') + '</span>'
          : (v == null ? '<span class="none">—</span>' : (r.kind === 'kb' ? I.keycap(v) : I.glyph(v)));
        return '<button class="slot' + (on ? ' on' : '') + (cap && capturing.k === k ? ' cap' : '') + '" data-slot="' + k + '" tabindex="-1">' + body + '</button>';
      }).join('');
    }
    if (r.type === 'action') return '<span class="actBtn">' + esc(r.text) + '</span>';
    if (r.type === 'fixed') return '<span class="fxVal">' + I.keycap('Escape') + '</span>';
    if (r.type === 'radio') return '<span class="radio' + (preview === r.idx ? ' on' : '') + '"><i></i></span>';
    if (r.type === 'slider') return '';
    return '';
  }
  const sliderFrac = (r) => (r.get() - r.min) / (r.max - r.min);
  function sliderHTML(r) {
    const f = Math.max(0, Math.min(1, sliderFrac(r))) * 100;
    return '<span class="sl" role="slider"><i class="slFill" style="width:' + f + '%"></i><i class="slKnob" style="left:' + f + '%"></i></span><b class="slVal">' + (r.fmt ? r.fmt(r.get()) : r.get()) + '</b>';
  }
  function buildList() {
    rows = buildRows(tab);
    if (sel >= rows.length) sel = rows.length - 1;
    if (sel < 0) sel = 0;
    let html = '';
    rows.forEach((r, i) => {
      if (r.sec) html += '<h3 class="stSec">' + esc(r.sec) + '</h3>';
      html += '<div class="stRow t-' + r.type + (i === sel ? ' sel' : '') + '" data-i="' + i + '" role="option"><span class="stLabel">' + esc(r.label) + '</span><span class="stCtl">' + (r.type === 'slider' ? sliderHTML(r) : ctlHTML(r, i)) + '</span></div>';
    });
    listEl.innerHTML = html;
    rowEls = []; selEl = null; listEl.querySelectorAll('.stRow').forEach((el) => { rowEls[+el.dataset.i] = el; if (el.classList.contains('sel')) selEl = el; });
    listEl.scrollTop = 0;
    $('#st').dataset.tab = tab;
    renderChrome(); renderDetail();
  }
  function updateRow(i) {
    const el = rowEls[i], r = rows[i]; if (!el || !r) return;
    const ctl = el.querySelector('.stCtl');
    if (r.type === 'slider') {
      const f = Math.max(0, Math.min(1, sliderFrac(r))) * 100;
      const fill = ctl.querySelector('.slFill'), knob = ctl.querySelector('.slKnob'), val = ctl.querySelector('.slVal');
      if (fill) { fill.style.width = f + '%'; knob.style.left = f + '%'; val.textContent = r.fmt ? r.fmt(r.get()) : r.get(); }
    } else setHTML(ctl, ctlHTML(r, i));
  }
  const updateAll = () => rows.forEach((_, i) => updateRow(i));
  function select_(i, scroll) {
    sel = Math.max(0, Math.min(rows.length - 1, i));
    const curEl = rowEls[sel] || null;
    if (selEl !== curEl) { if (selEl) selEl.classList.remove('sel'); if (curEl) curEl.classList.add('sel'); selEl = curEl; }
    const r = rows[sel];
    if (r && r.type === 'radio') preview = r.idx;
    if (r && r.type === 'bind') slot = Math.min(slot, 1);
    updateAll();
    if (curEl && scroll !== false) curEl.scrollIntoView({ block: 'nearest' });
    renderChrome(); renderDetail();
  }

  // ------------------------------------------------------------------
  //  Cabecera (pestañas), pie y panel derecho
  // ------------------------------------------------------------------
  function bumpHTML(side) {
    if (touch()) return '';
    if (padMode()) return I.glyph(side === 'L' ? 4 : 5);
    return '<kbd class="kc">' + (side === 'L' ? 'Q' : 'E') + '</kbd>';
  }
  function renderChrome() {
    setHTML(tabsEl, '<span class="bump" data-tab="-1">' + bumpHTML('L') + '</span>' + TABS.map((n, i) => '<button class="stTab' + (i === tab ? ' on' : '') + '" data-tab="' + i + '" tabindex="-1">' + n + '</button>').join('') + '<span class="bump" data-tab="+1">' + bumpHTML('R') + '</span>');
    setHTML(countEl, rows.length ? '<i class="pgArr" data-pg="-1">‹</i><b>' + (sel + 1) + ' / ' + rows.length + '</b><i class="pgArr" data-pg="1">›</i>' : '');
    const pad = padMode();
    const items = touch() ? [] : pad
      ? [[I.glyph(3), 'RESTAURAR TODO'], [I.glyph(2), 'RESTAURAR'], [I.glyph(1), 'VOLVER']]
      : [['<kbd class="kc">Supr</kbd>', 'RESTAURAR TODO'], ['<kbd class="kc">Retroceso</kbd>', 'RESTAURAR'], ['<kbd class="kc">Esc</kbd>', 'VOLVER']];
    setHTML(hintsEl, items.map(([a, b]) => '<span>' + a + '<em>' + b + '</em></span>').join('') + (touch() ? '<button class="stBack" data-back-btn>◀ VOLVER</button>' : ''));
  }

  // --- diagrama del mando ---
  const FACE = { xbox: { 0: '#3fae5a', 1: '#d9453d', 2: '#3a78d6', 3: '#e4b72c' }, ps: { 0: '#6f8fe8', 1: '#f0626a', 2: '#e48ad1', 3: '#4fd1a0' } };
  function gl(idx, x, y) {                                  // glifo SVG de un botón
    const style = I.padStyle(), name = I.padName(idx);
    if (idx <= 3) return '<circle cx="' + x + '" cy="' + y + '" r="14" fill="' + FACE[style][idx] + '" stroke="#0b0710" stroke-width="2"/><text x="' + x + '" y="' + (y + 5.5) + '" text-anchor="middle" class="gt face">' + name + '</text>';
    const w = Math.max(30, name.length * 9 + 14);
    return '<rect x="' + (x - w / 2) + '" y="' + (y - 13) + '" width="' + w + '" height="26" rx="13" fill="#f4f1f8" stroke="#0b0710" stroke-width="2"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="gt dark">' + name + '</text>';
  }
  function padDiagram(c) {
    const st = I.state, L = [], R = [];
    const where = { 6: ['L', 0], 4: ['L', 1], 8: ['L', 2], 10: ['L', 4], 7: ['R', 0], 5: ['R', 1], 3: ['R', 3], 2: ['R', 4], 1: ['R', 5], 0: ['R', 6], 11: ['R', 8] };
    const lit = {};
    for (let b = 0; b <= 11; b++) {
      if (!where[b]) continue;
      const acts = Object.keys(c.texts).filter((a) => I.padOf(a).includes(b));
      if (c.id === 'foot' && (b === 6 || b === 7 || b === 4)) acts.push('__fixed' + b);   // v80: LT/RT fijos (apuntar / disparar)
      if (!acts.length) continue;
      const [side, order] = where[b];
      (side === 'L' ? L : R).push({ order, kind: 'btn', idx: b, text: acts.map((a) => a === '__fixed7' ? 'Disparar' : a === '__fixed6' ? 'Apuntar' : a === '__fixed4' ? 'Rueda de inventario' : c.texts[a]).join(' / ') });
      lit[b] = true;
    }
    const moveSide = st.swap ? 'R' : 'L';
    if (c.move) { (moveSide === 'L' ? L : R).push({ order: moveSide === 'L' ? 3 : 7, kind: 'stick', side: moveSide, text: 'Moverse' }); lit[moveSide === 'L' ? 'sl' : 'sr'] = true; }
    if (c.look) { const ls = moveSide === 'L' ? 'R' : 'L'; (ls === 'L' ? L : R).push({ order: ls === 'L' ? 3 : 7, kind: 'stick', side: ls, text: 'Mirar' }); lit[ls === 'L' ? 'sl' : 'sr'] = true; }
    R.push({ order: 2.5, kind: 'menu', text: 'Pausa' }); lit.menu = true;
    if (c.dpad) { L.push({ order: 5, kind: 'dpad', text: c.dpad }); lit.dpad = true; }
    [L, R].forEach((a) => a.sort((p, q) => p.order - q.order));
    const GAP = 38;
    let lab = '', ld = '';
    const photo = I.padStyle() !== 'ps';                       // con iconos PlayStation se mantiene el dibujo vectorial
    // posición de cada control sobre la foto (assets/xbox-controller.png, proporción 1040×718, dibujada a 520×359 en x=240 y=62)
    const IX = 240, IY = 62;
    const HOT = { 0: [393, 130, 18], 1: [427, 97, 18], 2: [357, 97, 18], 3: [393, 62, 18], 8: [224, 96, 12], 9: [298, 96, 12], sl: [130, 98, 37], sr: [328, 175, 37], dpad: [193, 181, 40], 4: [130, 11], 5: [390, 11], 6: [130, -4], 7: [390, -4] };
    const hk = (k) => (k === 10 ? 'sl' : k === 11 ? 'sr' : k);
    const place = (arr, side) => arr.forEach((e, i) => {
      const y = 235 - (arr.length - 1) / 2 * GAP + i * GAP, gx = side === 'L' ? 215 : 785, tx = side === 'L' ? 188 : 812;
      let g = '';
      if (photo) {                                               // línea guía desde la etiqueta hasta el botón de la foto
        const t = HOT[hk(e.kind === 'btn' ? e.idx : e.kind === 'stick' ? (e.side === 'L' ? 'sl' : 'sr') : e.kind === 'menu' ? 9 : 'dpad')];
        if (t) {
          const x0 = side === 'L' ? gx + 16 : gx - 16, x1 = IX + t[0], y1 = IY + t[1], xm = (x0 + x1) / 2;
          ld += '<path class="ldr" d="M' + x0 + ' ' + y + ' C' + xm + ' ' + y + ' ' + xm + ' ' + y1 + ' ' + x1 + ' ' + y1 + '"/><circle class="ldd" cx="' + x1 + '" cy="' + y1 + '" r="3.5"/>';
        }
      }
      if (e.kind === 'btn') g = gl(e.idx, gx, y);
      else if (e.kind === 'stick') g = '<circle cx="' + gx + '" cy="' + y + '" r="14" fill="#f4f1f8" stroke="#0b0710" stroke-width="2"/><text x="' + gx + '" y="' + (y + 5.5) + '" text-anchor="middle" class="gt dark">' + e.side + '</text>';
      else if (e.kind === 'menu') g = gl(9, gx, y);
      else g = '<rect x="' + (gx - 15) + '" y="' + (y - 13) + '" width="30" height="26" rx="8" fill="#f4f1f8" stroke="#0b0710" stroke-width="2"/><text x="' + gx + '" y="' + (y + 6) + '" text-anchor="middle" class="gt dark">✚</text>';
      lab += g + '<text x="' + tx + '" y="' + (y + 6) + '" text-anchor="' + (side === 'L' ? 'end' : 'start') + '" class="lbl">' + esc(e.text.toUpperCase()) + '</text>';
    });
    place(L, 'L'); place(R, 'R');
    if (photo) {
      let ring = '';
      new Set(Object.keys(lit).map((k) => hk(k === 'menu' ? 9 : /^\d+$/.test(k) ? +k : k))).forEach((k) => {
        const t = HOT[k]; if (!t) return;
        const cx = IX + t[0], cy = IY + t[1];
        if (k === 4 || k === 5) {                               // bumper: arco sobre el hombro
          ring += k === 4 ? '<path class="hot arc" d="M' + (IX + 86) + ' ' + (IY + 39) + ' Q' + (IX + 124) + ' ' + (IY - 1) + ' ' + (IX + 185) + ' ' + (IY + 5) + '"/>' : '<path class="hot arc" d="M' + (IX + 434) + ' ' + (IY + 39) + ' Q' + (IX + 396) + ' ' + (IY - 1) + ' ' + (IX + 335) + ' ' + (IY + 5) + '"/>';
        } else if (k === 6 || k === 7) {                        // gatillo: asoma por encima del hombro
          ring += '<rect class="hot trg" x="' + (cx - 37) + '" y="' + (cy - 10) + '" width="74" height="20" rx="10"/>';
        } else ring += '<circle class="hot" cx="' + cx + '" cy="' + cy + '" r="' + (t[2] + 3) + '"/>';
      });
      const faint = (cx) => '<rect class="trgOff" x="' + (cx - 37) + '" y="' + (IY - 14) + '" width="74" height="20" rx="10"/>';
      return '<svg class="padSvg" viewBox="0 0 1000 470" role="img" aria-label="Mando de Xbox">' + faint(IX + 130) + faint(IX + 390) +
        '<image href="assets/xbox-controller.png?v=75" x="' + IX + '" y="' + IY + '" width="520" height="359"/>' + ring + ld + lab + '</svg>';
    }
    const h = (k, on) => (on ? ' hl' : '');
    const svg = '<svg class="padSvg" viewBox="0 0 1000 470" role="img" aria-label="Mando">' +
      '<g transform="translate(50 0)">' +
      '<rect class="pt' + h('', lit[6]) + '" x="336" y="92" width="70" height="20" rx="10"/><rect class="pt' + h('', lit[7]) + '" x="494" y="92" width="70" height="20" rx="10"/>' +
      '<rect class="pt' + h('', lit[4]) + '" x="322" y="114" width="96" height="16" rx="8"/><rect class="pt' + h('', lit[5]) + '" x="482" y="114" width="96" height="16" rx="8"/>' +
      '<path class="pbody" d="M300 150 C330 124 570 124 600 150 C650 160 700 260 690 330 C685 372 650 382 625 352 C602 324 582 304 560 304 L340 304 C318 304 298 324 275 352 C250 382 215 372 210 330 C200 260 250 160 300 150 Z"/>' +
      '<circle class="pt' + h('', lit.sl || lit[10]) + '" cx="350" cy="214" r="27"/><circle class="pin" cx="350" cy="214" r="17"/>' +
      '<circle class="pt' + h('', lit.sr || lit[11]) + '" cx="508" cy="292" r="27"/><circle class="pin" cx="508" cy="292" r="17"/>' +
      '<g class="pt' + h('', lit.dpad) + '"><rect x="394" y="274" width="48" height="16" rx="3"/><rect x="410" y="258" width="16" height="48" rx="3"/></g>' +
      [[3, 565, 184], [2, 536, 212], [1, 594, 212], [0, 565, 240]].map(([b, x, y]) => '<circle class="pf' + (lit[b] ? ' hl' : '') + '" cx="' + x + '" cy="' + y + '" r="15"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="gt faceTxt">' + I.padName(b) + '</text>').join('') +
      '<circle class="pt' + h('', lit[8]) + '" cx="418" cy="214" r="7"/><circle class="pt' + h('', lit.menu) + '" cx="482" cy="214" r="7"/><circle class="plogo" cx="450" cy="176" r="12"/>' +
      '</g>' + lab + '</svg>';
    return svg;
  }

  // --- diagrama del teclado ---
  function kbDiagram() {
    const map = {};
    I.ACTIONS.forEach((a) => I.kbOf(a.id).forEach((c) => { if (c) (map[c] = map[c] || []).push(a.id); }));
    const short = { forward: 'Avanzar', back: 'Retroceder', left: 'Izquierda', right: 'Derecha', run: 'Correr', interact: 'Interactuar', phone: 'Teléfono', cancel: 'No abrir', switch: 'Luz' };
    const key = (code, text, cls) => {
      const acts = map[code]; const on = !!acts;
      return '<span class="kk' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '"><b>' + esc(text || I.label(code)) + '</b>' + (on ? '<small>' + esc(short[acts[0]]) + '</small>' : '') + '</span>';
    };
    const row = (codes, pad) => '<div class="kr" style="margin-left:' + (pad || 0) + 'px">' + codes.map((c) => key(c, c.startsWith('Key') ? c.slice(3) : null)).join('') + '</div>';
    const shown = new Set();
    const L = ['KeyQ,KeyW,KeyE,KeyR,KeyT,KeyY,KeyU,KeyI,KeyO,KeyP', 'KeyA,KeyS,KeyD,KeyF,KeyG,KeyH,KeyJ,KeyK,KeyL', 'KeyZ,KeyX,KeyC,KeyV,KeyB,KeyN,KeyM'].map((r) => r.split(','));
    L.flat().forEach((c) => shown.add(c));
    ['ShiftLeft', 'ShiftRight', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].forEach((c) => shown.add(c));
    const others = Object.keys(map).filter((c) => !shown.has(c));
    return '<div class="kbd2"><div class="kr"><span class="kk fixed"><b>Esc</b><small>Pausa</small></span></div>' +
      row(L[0]) + row(L[1], 18) + row(L[2], 40) +
      '<div class="kr bottom">' + key('ShiftLeft', 'Shift', 'wide') + key('Space', 'Espacio', 'space') + key('ShiftRight', 'Shift', 'wide') + '</div>' +
      '<div class="kr arrows"><span class="kk ghost"></span>' + key('ArrowUp', '↑') + '<span class="kk ghost"></span></div><div class="kr arrows">' + key('ArrowLeft', '←') + key('ArrowDown', '↓') + key('ArrowRight', '→') + '</div>' +
      (others.length ? '<div class="kr others">' + others.map((c) => key(c, null)).join('') + '</div>' : '') + '</div>' +
      '<ul class="kLegend">' + I.ACTIONS.map((a) => '<li><span>' + esc(a.name) + '</span><em>' + (I.kbOf(a.id).filter(Boolean).map((c) => I.keycap(c)).join('') || '<span class="none">—</span>') + '</em></li>').join('') + '</ul>';
  }

  function curveGraph() {
    const pts = []; const saved = I.state.curve;
    for (let i = 0; i <= 40; i++) { const v = i / 40; pts.push((20 + v * 260).toFixed(1) + ',' + (110 - Math.min(1.4, I.shape(v)) / 1.4 * 100).toFixed(1)); }
    return '<svg class="curveSvg" viewBox="0 0 300 130"><rect x="20" y="10" width="260" height="100" fill="none" stroke="#fff" stroke-opacity=".25"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#ff9bd5" stroke-width="3"/><text x="20" y="126" class="cg">Stick</text><text x="280" y="126" text-anchor="end" class="cg">Giro</text></svg>';
  }

  function renderDetail() {
    const r = rows[sel]; if (!r) { setHTML(detailEl, ''); return; }
    if (tab === 0) {
      const c = CTX[preview];
      if (detailEl.className !== 'stRight wide') detailEl.className = 'stRight wide';
      setHTML(detailEl, '<h3 class="dTitle">' + esc(c.name.toUpperCase()) + (c.dev === 'kb' ? '' : ' · MANDO') + '</h3><div class="dRule"></div>' + (c.dev === 'kb' ? kbDiagram() : padDiagram(c)) + (r.type !== 'radio' ? '<p class="dDesc">' + esc(r.desc) + '</p>' : ''));
      return;
    }
    if (detailEl.className !== 'stRight') detailEl.className = 'stRight';
    let extra = '';
    if (r.graph) extra = curveGraph();
    if (r.type === 'bind') {
      extra = '<p class="dHelp">' + (touch() ? 'Tocá un casillero y presioná la nueva ' + (r.kind === 'kb' ? 'tecla.' : 'botón del mando.') : (padMode() ? 'Elegí el casillero con ← →, aceptá con ' + I.padName(0) + ' y presioná el nuevo ' + (r.kind === 'kb' ? 'tecla.' : 'botón.') : 'Elegí el casillero con ← →, pulsá Enter y presioná la nueva ' + (r.kind === 'kb' ? 'tecla.' : 'botón.'))) +
        ' <b>Esc</b> cancela · <b>Retroceso</b> borra el casillero.</p><p class="dHelp">Cada acción puede tener dos ' + (r.kind === 'kb' ? 'teclas' : 'botones') + '. Si repetís uno, se intercambian entre acciones.</p>';
    }
    setHTML(detailEl, '<h3 class="dTitle">' + esc(r.label.toUpperCase()) + '</h3><div class="dRule"></div><p class="dDesc">' + esc(r.desc || '') + '</p>' + extra);
  }

  // ------------------------------------------------------------------
  //  Acciones sobre las filas
  // ------------------------------------------------------------------
  let capturing = null;
  const changed = () => { updateAll(); renderChrome(); renderDetail(); };
  function adjust(i, dir) {
    const r = rows[i]; if (!r) return;
    if (r.type === 'slider') { r.set(Math.max(r.min, Math.min(r.max, r.get() + dir * r.step))); M.blip(540 + r.get() * 6, 0.025, 0.015); updateRow(i); }
    else if (r.type === 'toggle') { r.set(!r.get()); M.blip(); changed(); }
    else if (r.type === 'select') { const n = r.opts().length, g = r.get(); r.set(((g < 0 ? (dir > 0 ? -1 : 0) : g) + dir + n) % n); M.blip(); changed(); }
    else if (r.type === 'bind') { slot = Math.max(0, Math.min(1, slot + dir)); updateRow(i); }
  }
  function activate(i) {
    const r = rows[i]; if (!r) return;
    if (r.type === 'bind') return startCapture(i, slot);
    if (r.type === 'toggle' || r.type === 'select') return adjust(i, 1);
    if (r.type === 'action') { M.blip(700); r.run(); return; }
    if (r.type === 'radio') { preview = r.idx; changed(); }
  }
  function startCapture(i, k) {
    const r = rows[i];
    if (r.kind === 'pad' && !I.connectedPad()) { M.toast('Conectá un mando y presioná un botón para asignarlo.'); return; }
    capturing = { i, k }; slot = k; updateRow(i); M.blip(760);
    I.capture(r.kind === 'kb' ? 'key' : 'pad', (v) => {
      capturing = null;
      if (v !== undefined) {
        const swapped = I.setSlot(r.kind, r.action, k, v);
        if (swapped && swapped !== r.action) M.toast('«' + (v == null ? '' : (r.kind === 'kb' ? I.label(v) : I.padName(v))) + '» estaba en «' + A[swapped].name + '»: se intercambiaron.');
        M.blip(880);
      }
      changed();
    });
  }
  function restoreRow() {
    const r = rows[sel]; if (!r) return;
    if (r.type === 'bind') I.resetAction(r.kind, r.action);
    else if (r.def) r.def();
    else return;
    M.blip(420); changed();
  }
  function restoreAll() {
    if (tab === 0) { I.applyPadScheme('classic'); I.applyKbScheme('wasd'); }
    else if (tab === 1) { I.applyPadScheme('classic'); I.resetPadLook(); I.set('icons', 'auto'); }
    else if (tab === 2) { I.applyKbScheme('wasd'); I.set('mouseInvY', false); setS('sens', 1); }
    else if (tab === 3) { const d = DEF(); S.subs = d.subs; S.vib = d.vib; S.ui = d.ui; M.apply(); }
    else if (tab === 5) { const d = DEF(); SND_KEYS.forEach((k) => { S[k] = d[k]; }); M.apply(); }
    else { const d = DEF(); GFX_KEYS.forEach((k) => { S[k] = d[k]; }); M.apply(); }
    M.blip(420); M.toast('Valores restaurados en esta sección.'); buildList();
  }
  function setTab(t, keepSel) {
    I.cancelCapture(); capturing = null;
    tab = (t + TABS.length) % TABS.length; if (!keepSel) sel = 0; slot = 0;
    M.blip(560, 0.04, 0.02); buildList();
  }

  // ------------------------------------------------------------------
  //  Eventos: ratón / toque
  // ------------------------------------------------------------------
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    const v = b.dataset.tab; if (v === '-1') setTab(tab - 1); else if (v === '+1') setTab(tab + 1); else setTab(+v);
  });
  hintsEl.addEventListener('click', (e) => { if (e.target.closest('[data-back-btn]')) M.back(); });
  listEl.addEventListener('pointermove', (e) => {
    if (touch() || e.buttons) return;
    const row = e.target.closest('.stRow'); if (row && +row.dataset.i !== sel && !capturing) select_(+row.dataset.i, false);
  });
  listEl.addEventListener('click', (e) => {
    const row = e.target.closest('.stRow'); if (!row) return;
    const i = +row.dataset.i; const r = rows[i];
    if (capturing) return;
    const arr = e.target.closest('.arr'); const sl = e.target.closest('.slot');
    if (i !== sel) select_(i, false);
    if (arr) return adjust(i, +arr.dataset.d);
    if (r.type === 'bind') { if (sl) startCapture(i, +sl.dataset.slot); return; }
    if (r.type === 'slider') return;
    activate(i);
  });
  // sliders: arrastrar
  let drag = null;
  const slideTo = (e) => {
    const r = rows[drag.i], rect = drag.el.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.round((r.min + f * (r.max - r.min)) / r.step) * r.step;
    if (v !== r.get()) { r.set(v); updateRow(drag.i); }
  };
  listEl.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.sl'); if (!el || capturing) return;
    const row = el.closest('.stRow'); drag = { i: +row.dataset.i, el };
    if (drag.i !== sel) select_(drag.i, false);
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    slideTo(e);
  });
  listEl.addEventListener('pointermove', (e) => { if (drag) slideTo(e); });
  const endDrag = () => { if (drag) { drag = null; renderDetail(); } };
  listEl.addEventListener('pointerup', endDrag); listEl.addEventListener('pointercancel', endDrag);

  // ------------------------------------------------------------------
  //  Eventos: teclado y mando (los llama menu.js cuando esta pantalla está activa)
  // ------------------------------------------------------------------
  M.handlers.settings = {
    key(e) {
      if (capturing) return true;
      const c = e.code;
      if (c === 'Escape') { e.preventDefault(); M.back(); return true; }
      if (c === 'ArrowDown') { e.preventDefault(); select_(sel + 1); M.blip(520, 0.03, 0.02); return true; }
      if (c === 'ArrowUp') { e.preventDefault(); select_(sel - 1); M.blip(520, 0.03, 0.02); return true; }
      if (c === 'ArrowRight') { e.preventDefault(); adjust(sel, 1); return true; }
      if (c === 'ArrowLeft') { e.preventDefault(); adjust(sel, -1); return true; }
      if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) activate(sel); return true; }
      if (c === 'Backspace') { e.preventDefault(); restoreRow(); return true; }
      if (c === 'Delete') { e.preventDefault(); restoreAll(); return true; }
      if (c === 'KeyQ' || c === 'PageUp') { e.preventDefault(); setTab(tab - 1); return true; }
      if (c === 'KeyE' || c === 'PageDown') { e.preventDefault(); setTab(tab + 1); return true; }
      if (c === 'Tab') { e.preventDefault(); select_(sel + (e.shiftKey ? -1 : 1)); return true; }
      return false;
    },
    pad(edge, now) {
      if (capturing) return;
      const t = performance.now();
      const rep = (k) => {                                  // repetición al mantener ← →
        if (!now[k]) { holds[k] = 0; return false; }
        if (!holds[k]) { holds[k] = t; lastRep = t; return false; }
        if (t - holds[k] > 380 && t - lastRep > 70) { lastRep = t; return true; }
        return false;
      };
      if (edge('down')) { select_(sel + 1); M.blip(520, 0.03, 0.02); }
      else if (edge('up')) { select_(sel - 1); M.blip(520, 0.03, 0.02); }
      if (edge('right') || rep('right')) adjust(sel, 1);
      if (edge('left') || rep('left')) adjust(sel, -1);
      if (edge('a')) activate(sel);
      if (edge('b')) M.back();
      if (edge('x')) restoreRow();
      if (edge('y')) restoreAll();
      if (edge('lb')) setTab(tab - 1);
      if (edge('rb')) setTab(tab + 1);
    },
  };
  const holds = {}; let lastRep = 0;

  // ------------------------------------------------------------------
  //  Arranque
  // ------------------------------------------------------------------
  window.addEventListener('refugio:openSettings', (e) => { const t = e.detail && e.detail.tab; tab = typeof t === 'number' ? t : tab; sel = 0; slot = 0; buildList(); });
  window.addEventListener('refugio:input', () => { if (!capturing && $('#s-settings').classList.contains('active')) { updateAll(); renderChrome(); renderDetail(); } });
  M.hooks.push(() => { if ($('#s-settings').classList.contains('active')) { renderChrome(); renderDetail(); } });
  countEl.addEventListener('click', (e) => { const a = e.target.closest('[data-pg]'); if (a) select_(sel + (+a.dataset.pg)); });   // flechas del contador: fila anterior / siguiente
  buildList();
})();
