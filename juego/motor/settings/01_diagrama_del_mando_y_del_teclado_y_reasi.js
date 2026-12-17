// ═══ MOTOR · settings · 01/06 ═══ contiene: I, $, esc, S, A, touch, padMode, DEF ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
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

