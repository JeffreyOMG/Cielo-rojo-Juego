// ═══ MOTOR · menu · 01/06 ═══ contiene: $, $$, isTouch, wait, STORIES, chapterDef, CP_NAMES, KEY_SAVES ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// menu.js — menú principal, partidas guardadas, historias y capítulos, intro, pausa y ajustes.
// No depende de Three.js: el menú funciona mientras el juego carga. main.js expone window.GAME_CTL.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isTouch = () => !!(window.TOUCH && window.TOUCH.enabled);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ============================================================
  //  Catálogo de historias y capítulos: lo genera build.py (dist/capitulos.js) desde el capitulo.json de cada capítulo.
  //  El motor NO tiene ningún capítulo escrito acá: para agregar uno se crea su carpeta con su capitulo.json y listo.
  // ============================================================
  const STORIES = Array.isArray(window.REFUGIO_CAPS) ? window.REFUGIO_CAPS : [];
  const PAGE_STORY = window.REFUGIO_PAGE_STORY || (STORIES[0] && STORIES[0].id), PAGE_N = window.REFUGIO_PAGE_CHAPTER || 1;   // qué capítulo carga ESTA página
  const chapterDef = (storyId, n) => { const st = STORIES.find((s) => s.id === storyId); return (st && st.chapters.find((c) => c.n === n)) || null; };
  const CP_NAMES = (() => { const m = {}; STORIES.forEach((st) => st.chapters.forEach((c) => Object.assign(m, c.checkpoints || {}))); return m; })();   // nombres de los puntos de control de todos los capítulos

  // ============================================================
  //  Almacenamiento local (partidas y ajustes)
  // ============================================================
  const KEY_SAVES = 'refugio.saves.v1', KEY_SET = 'refugio.settings.v1';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  let saves = store.get(KEY_SAVES, [null, null, null]);
  if (!Array.isArray(saves) || saves.length !== 3) saves = [null, null, null];
  const persist = () => store.set(KEY_SAVES, saves);
  const storyOf = (id) => STORIES.find((s) => s.id === id);
  const newSave = (story) => ({ story, chapter: 1, done: {}, label: null, playSec: 0, created: Date.now(), updated: Date.now(), introSeen: false });
  const lastSaveIndex = () => {
    let best = -1;
    saves.forEach((s, i) => { if (s && (best < 0 || (s.updated || 0) > (saves[best].updated || 0))) best = i; });
    return best;
  };
  const fmtTime = (sec) => {
    sec = Math.floor(sec || 0);
    if (sec < 60) return 'menos de 1 min';
    const m = Math.floor(sec / 60), h = Math.floor(m / 60);
    return h ? h + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min';
  };
  const fmtDate = (ts) => { try { return new Date(ts).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' }) + ' · ' + new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- ajustes ----
  const S = Object.assign({ subs: true, quality: isTouch() ? 'low' : 'medium', sens: 1, ui: 1, vib: true, scale: 100, draw: isTouch() ? 0 : 1, blur: isTouch() ? 0 : 1, rtx: isTouch() ? 0 : 1, npcs: isTouch() ? 0 : 1, outline: true, fps: 0, showFps: false, res: 0, vMaster: 100, vMusic: 50, vSfx: 80, vVoice: 100, muteBg: true }, store.get(KEY_SET, {}));
  if (!isTouch() && !S.hq138) { S.quality = 'high'; S.scale = 100; S.hq138 = true; }   // v138: en PC la calidad Alta (nítida) pasa a ser la de siempre; solo se fuerza una vez
  window.REFUGIO_SETTINGS = S;
  // v139 · AUDIO: volumen general + silencio en segundo plano. Cada AudioContext del juego se «envuelve»: su `destination` pasa a ser un GainNode maestro que va a la salida real,
  //   así TODO lo que se conecte a ctx.destination (menú, tonos, música, efectos) queda bajo el volumen general sin tocar cada sonido. Las voces (mp3) usan voiceVol().
  window.REFUGIO_AUDIO = (() => {
    const list = [], hooks = []; let bg = false, tctx = null;
    const lvl = (k, d) => Math.max(0, Math.min(100, S[k] == null ? d : S[k])) / 100;
    const master = () => ((bg && S.muteBg !== false) ? 0 : Math.pow(lvl('vMaster', 100), 2));   // curva cuadrática: el volumen se siente más parejo
    const refresh = () => {
      list.forEach((o) => { try { o.mg.gain.setTargetAtTime(master(), o.ctx.currentTime, 0.03); } catch (e) { o.mg.gain.value = master(); } });
      hooks.forEach((f) => { try { f(); } catch (e) {} });
    };
    const wrap = (ctx) => {
      if (!ctx || ctx.__wrapped) return ctx;
      try { const real = ctx.destination, mg = ctx.createGain(); mg.gain.value = master(); mg.connect(real); Object.defineProperty(ctx, 'destination', { value: mg, configurable: true }); ctx.__wrapped = true; list.push({ mg, ctx }); } catch (e) {}
      return ctx;
    };
    const AC = () => window.AudioContext || window.webkitAudioContext;
    const api = {
      wrap, refresh, hooks, master,
      voiceVol: () => Math.min(1, master() * lvl('vVoice', 100)),                 // las voces son mp3 (no pasan por WebAudio)
      test() {                                                                     // acorde corto con el volumen general y el de efectos
        try {
          if (!tctx) tctx = wrap(new (AC())()); if (tctx.state === 'suspended') tctx.resume();
          const t = tctx.currentTime, k = Math.max(0.05, lvl('vSfx', 80) / 0.8);
          [[523.25, 0], [659.25, 0.14], [783.99, 0.28]].forEach(([f, d]) => {
            const o = tctx.createOscillator(), g = tctx.createGain(); o.type = 'triangle'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.14 * k, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.55);
            o.connect(g); g.connect(tctx.destination); o.start(t + d); o.stop(t + d + 0.6);
          });
        } catch (e) {}
      },
      testVoice() { try { const a = new Audio('assets/voz/fede_01.mp3'); a.volume = api.voiceVol(); a.play().catch(() => {}); } catch (e) {} },
    };
    window.addEventListener('refugio:settings', refresh);
    document.addEventListener('visibilitychange', () => { bg = document.hidden; refresh(); });
    window.addEventListener('blur', () => { bg = true; refresh(); });
    window.addEventListener('focus', () => { bg = document.hidden; refresh(); });
    return api;
  })();
  const applySettings = () => {
    document.documentElement.style.setProperty('--ts', S.ui);
    store.set(KEY_SET, S);
    window.dispatchEvent(new CustomEvent('refugio:settings', { detail: S }));
  };

  // ============================================================
  //  Sonido del menú (generado, sin archivos)
  // ============================================================
  const Snd = (() => {
    let ctx = null, droneNodes = null;
    const c = () => { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); window.REFUGIO_AUDIO.wrap(ctx); } if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} return ctx; };
    const blip = (f = 640, d = 0.05, v = 0.028, type = 'square') => {
      const a = c(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime + d);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
    };
    const noise = (dur, freq, vol) => {
      const a = c(); if (!a) return null;
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = a.createBufferSource(); src.buffer = buf;
      const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
      const g = a.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(a.destination); src.start();
      return { stop() { try { src.stop(); } catch (e) {} } };
    };
    const drone = (on) => {
      const a = c(); if (!a) return;
      if (on && !droneNodes) {
        const g = a.createGain(); g.gain.value = 0; g.connect(a.destination);
        const o1 = a.createOscillator(), o2 = a.createOscillator();
        o1.type = 'sine'; o1.frequency.value = 55; o2.type = 'sine'; o2.frequency.value = 55.7;
        o1.connect(g); o2.connect(g); o1.start(); o2.start();
        g.gain.linearRampToValueAtTime(0.05, a.currentTime + 2.5);
        droneNodes = { g, o1, o2 };
      } else if (!on && droneNodes) {
        const n = droneNodes; droneNodes = null;
        n.g.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.8);
        setTimeout(() => { try { n.o1.stop(); n.o2.stop(); } catch (e) {} }, 900);
      }
    };
    const thud = () => { blip(48, 0.9, 0.16, 'sine'); blip(96, 0.4, 0.06, 'triangle'); };
    return { c, blip, noise, drone, thud };
  })();
  ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => Snd.c(), { once: true }));

