// ═══ CAP 1 · TRAMA · bodega_continuacion · 01/01 ═══ contiene: streetContinuationStarted, streetFireAtmosphere ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    // Continuación: el refugio de la bodega cae y deben salir al callejón
    // ============================================================
    let streetContinuationStarted = false, carWarningShown = false;
    function streetFireAtmosphere() {
      world.setMood(0.9);   // primero la iluminación del caos (esto fija una niebla corta)…
      G.scene.background = new THREE.Color(0x4a1e14);     // …y después el humo de la calle: se ve la ciudad a lo lejos
      if (G.scene.fog) { G.scene.fog.color.setHex(0x3d1810); G.scene.fog.near = 14; G.scene.fog.far = 95; } else G.scene.fog = new THREE.Fog(0x3d1810, 14, 95);   // v91: se reutiliza la niebla (un objeto nuevo recompila todos los materiales)
      $('fearVignette').style.opacity = '0.75';
    }
