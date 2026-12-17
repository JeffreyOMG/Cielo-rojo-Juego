// lightpool.js — v137 · POOL DE LUCES PUNTUALES (rendimiento).
// Problema: three.js evalúa TODAS las PointLight visibles en CADA píxel de CADA material (aunque estén apagadas, lejos o detrás de una pared).
// El mundo crea ~20 (bodega, casas, fuegos, farolas del callejón, disparo, escena del bus…) → el shader de fragmentos hacía ~20 pasadas de luz por píxel.
// Solución: las luces que crea el juego (`new THREE.PointLight`) pasan a ser luces «virtuales» (invisibles, solo guardan posición/color/intensidad/alcance
// y el código del juego las sigue animando igual que antes) y se dibuja con un POOL FIJO de K luces reales que cada fotograma se asigna a las más
// relevantes (más cercanas a la cámara, con intensidad > 0 y en una zona visible). K es fijo → three.js nunca recompila los shaders.
// Seguridad: si algo falla, LightPool.disable() vuelve al comportamiento anterior (todas las luces visibles).
// Uso: se carga justo después de three.js y ANTES de todo lo demás. main/01_controles.js llama attach(scene) y main/03_loop.js llama update().
const LightPool = (() => {
  const Orig = THREE.PointLight;
  const virt = [];                 // luces virtuales (las que crea el juego)
  let K = 8, slots = [], attached = false, disabled = false, scene = null;
  const cv = [], cs = [], idx = [];  // buffers reutilizables (sin basura por fotograma)

  function PL(color, intensity, distance, decay) {
    const l = new Orig(color, intensity, distance, decay);
    l.userData.vlight = true; l._slot = -1;
    l.visible = disabled;            // virtual: no entra al shader; el pool dibuja por ella
    virt.push(l);
    return l;
  }
  let patched = false;
  try { PL.prototype = Orig.prototype; THREE.PointLight = PL; patched = true; } catch (e) { patched = false; }

  const inZ = (ints, a, b) => { if (!ints) return true; for (let i = 0; i < ints.length; i += 2) if (b >= ints[i] && a <= ints[i + 1]) return true; return false; };

  function attach(sc, opts) {
    if (attached || !patched) return false;
    try {
      scene = sc; K = Math.max(2, Math.min(16, (opts && opts.k) | 0 || 8));
      for (let i = 0; i < K; i++) {
        const l = new Orig(0xffffff, 0, 10, 2); l.visible = true; l.position.set(0, -500, 0); l.userData.poolLight = true;
        sc.add(l); slots.push({ l, src: null, k: 0, keep: false });
      }
      attached = true; return true;
    } catch (e) { disable(); return false; }
  }

  function disable() {   // vuelve al comportamiento de siempre
    disabled = true;
    slots.forEach((s) => { s.l.visible = false; s.l.intensity = 0; if (s.l.parent) s.l.parent.remove(s.l); });
    slots = []; attached = false;
    virt.forEach((l) => { l.visible = true; });
  }

  // camPos: posición de la cámara · ints: rangos de z visibles (o null) · dt: segundos
  function update(camPos, ints, dt) {
    if (!attached || disabled) return;
    try {
      let n = 0;
      for (let i = 0; i < virt.length; i++) {
        const v = virt[i];
        if (!v.parent || v.intensity < 0.03) continue;                // apagada o sin escena: no compite (si tenía ranura, se libera abajo)
        v.updateWorldMatrix(true, false);
        const e = v.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
        const rng = v.distance > 0 ? v.distance : 12;
        const dx = x - camPos.x, dy = y - camPos.y, dz = z - camPos.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > rng + 80) continue;                                   // demasiado lejos para que algo iluminado se vea
        if (ints && !inZ(ints, z - rng * 0.5, z + rng * 0.5)) continue;   // en una zona que no se dibuja
        cv[n] = v; cs[n] = d - rng * 0.6 - (v._slot >= 0 ? 3 : 0); idx[n] = n; n++;   // -3: histéresis (no cambia de luz por una diferencia mínima)
      }
      // las K mejores (menor puntaje)
      const m = Math.min(K, n);
      for (let a = 0; a < m; a++) { let b = a; for (let c = a + 1; c < n; c++) if (cs[idx[c]] < cs[idx[b]]) b = c; const t = idx[a]; idx[a] = idx[b]; idx[b] = t; }
      for (let i = 0; i < slots.length; i++) slots[i].keep = false;
      for (let j = 0; j < m; j++) { const v = cv[idx[j]]; if (v._slot >= 0 && slots[v._slot] && slots[v._slot].src === v) slots[v._slot].keep = true; }
      // las luces que salen del grupo liberan su ranura
      for (let i = 0; i < slots.length; i++) { const s = slots[i]; if (!s.keep && s.src) { s.src._slot = -1; s.src = null; s.k = 0; } }
      // las nuevas toman una ranura libre
      for (let j = 0; j < m; j++) {
        const v = cv[idx[j]];
        if (v._slot >= 0 && slots[v._slot] && slots[v._slot].src === v) continue;
        for (let i = 0; i < slots.length; i++) if (!slots[i].src) { slots[i].src = v; slots[i].keep = true; v._slot = i; slots[i].k = cs[idx[j]] < 2 ? 1 : 0; break; }   // cerca → al instante (fogonazo); lejos → entra con fundido
      }
      // copiar el estado de la luz virtual a la real
      const fade = Math.min(1, dt * 6);
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i], l = s.l, v = s.src;
        if (!v) { if (l.intensity !== 0) l.intensity = 0; continue; }
        const e = v.matrixWorld.elements;
        l.position.set(e[12], e[13], e[14]); l.color.copy(v.color); l.distance = v.distance; l.decay = v.decay;
        s.k = Math.min(1, s.k + fade); l.intensity = v.intensity * s.k;
      }
      for (let i = 0; i < n; i++) cv[i] = null;
    } catch (e) { console.warn('[REFUGIO YA] LightPool desactivado:', e); disable(); }
  }

  return { attach, update, disable, get active() { return attached && !disabled; }, get K() { return K; }, virt, _inZ: inZ };
})();
