// ═══ CAP 1 · TRAMA · linternas_y_escape_bodega · 01/05 ═══ contiene: TORCH_BEAM, giveTorch, t, body, head, beam, setFlash, el ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- v54 · linternas ----------
    const TORCH_BEAM = (() => { const g = new THREE.ConeGeometry(0.9, 3.4, 14, 1, true); g.translate(0, -1.7, 0); return g; })();
    function giveTorch(n) {                       // linterna en la mano derecha, apuntando al frente, con su haz de luz
      if (!n || !n.g.parent || n._torch) return;
      const t = new THREE.Group();
      const body = Toon.make(new THREE.CylinderGeometry(0.024, 0.021, 0.17, 12), 0x2a2d33, 0.006); body.position.set(0, -0.66, 0);   // v158: cilindro con cabezal que se ensancha y lente (antes dos cajas)
      const head = Toon.make(new THREE.CylinderGeometry(0.026, 0.04, 0.05, 12), 0xf2c230, 0.006); head.position.set(0, -0.76, 0);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.033, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false })); lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.787, 0); t.add(lens);
      const beam = new THREE.Mesh(TORCH_BEAM, new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
      beam.position.set(0, -0.79, 0);
      t.add(body, head, beam); n.arms[1].add(t); n._torch = t; n.armPose = -1.15;
    }
    function setFlash(v) {                        // linterna de Fede (círculo de luz + cartelito)
      window.__FLASHLIGHT = !!v; if (v) window.__TORCH_OWNED = true;
      let el = document.getElementById('flashBadge');
      if (v && !el) { el = document.createElement('div'); el.id = 'flashBadge'; el.textContent = '🔦 LINTERNA';
        el.style.cssText = 'position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:50;background:rgba(0,0,0,.65);color:#ffe9a0;font:700 13px Arial,sans-serif;letter-spacing:2px;padding:6px 14px;border-radius:14px;border:1px solid #ffe9a066;pointer-events:none';
        document.body.appendChild(el); }
      if (!v && el) el.remove();
    }
    // ---------- v65 · EFECTO DE LINTERNA: foco real + haz volumétrico + brillo cálido + parpadeo leve ----------
    const TORCH_FX = (() => {
      let spot = null, tgt = null, beam = null, glow = null, veil = null, k = 0;
      const v = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      function init() {
        const Gm = window.GAME; if (!Gm || !Gm.scene || !Gm.camera) return false;
        spot = new THREE.SpotLight(0xfff0c8, 0, 20, 0.46, 0.6, 1.6); tgt = new THREE.Object3D(); spot.target = tgt; Gm.scene.add(spot, tgt);   // creado en reposo para que no haya tirón al encenderla
        const geo = new THREE.ConeGeometry(2.7, 10, 24, 1, true); geo.translate(0, -5, 0); geo.rotateX(Math.PI / 2);   // vértice en la mano, se abre hacia -z
        const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uI: { value: 0 } },
          vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = uv.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'uniform float uI; varying vec3 vN; varying vec3 vV; varying float vT; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = pow(vT, 1.5) * f * 0.12 * uI; gl_FragColor = vec4(1.0, 0.94, 0.72, a); }' });
        beam = new THREE.Mesh(geo, mat); beam.frustumCulled = false; beam.renderOrder = 5; beam.visible = false; Gm.scene.add(beam);
        glow = document.createElement('div'); glow.id = 'flashGlow'; document.body.appendChild(glow); veil = document.getElementById('darkVeil');
        return true;
      }
      function frame() {
        requestAnimationFrame(frame);
        if (!spot && !init()) return;
        k += ((window.__FLASHLIGHT ? 1 : 0) - k) * 0.2;
        if (k < 0.01) { spot.intensity = 0; beam.visible = false; glow.style.opacity = 0; return; }
        const cam = window.GAME.camera; cam.getWorldPosition(v); cam.getWorldDirection(d); r.crossVectors(d, up).normalize();
        const fl = 1 + Math.sin(performance.now() * 0.037) * 0.015 - (Math.random() < 0.008 ? 0.18 : 0);   // parpadeo apenas perceptible
        spot.position.copy(v).addScaledVector(r, 0.24).addScaledVector(up, -0.24).addScaledVector(d, 0.5);   // v158: sale de la lente de la linterna de la mano nueva
        tgt.position.copy(v).addScaledVector(d, 12); tgt.updateMatrixWorld();
        spot.intensity = 1.7 * k * fl;   // v90: antes 2.8 con casi sin caída: los NPC en el haz se «quemaban» a blanco y sin cara
        beam.position.copy(spot.position); w.copy(spot.position).multiplyScalar(2).sub(tgt.position); beam.lookAt(w);
        beam.visible = true; beam.material.uniforms.uI.value = k * fl;
        glow.style.opacity = (k * Math.min(1, (parseFloat(veil.style.opacity) || 0) * 1.1)).toFixed(2);   // el brillo solo se nota donde está oscuro
      }
      frame();
      return { frame };
    })();
    window.addEventListener('keydown', (e) => {   // L = encender / apagar la linterna (una vez que la tienes)
      if (e.code === 'KeyL' && !e.repeat && !window.INPUT.uiKey(e) && window.__TORCH_OWNED && !window.__CUTSCENE) { if (window.INV) window.INV.torchKey(); else setFlash(!window.__FLASHLIGHT); tone(1500, .04, .05, 'square'); }   // v118: pasa por el inventario
    });
    async function takeFlashlights(w = delay) {   // v156: w = espera saltable (CS.wait) cuando viene de la cinemática
      say('DON BETO', 'Hay linternas en el armario de emergencia. Que cada uno agarre una.', 3200, '#ffd6a5');
      await w(600);   // v155: antes 1500
      const who = ['Don Beto', 'Doña Rosa', 'Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez'].map(npcByName).filter(n => n && n.g.parent);
      for (const n of who) { giveTorch(n); tone(1250, .04, .04, 'square'); await w(260); }
      setFlash(true); tone(1500, .06, .05, 'square');
      notify('🔦 Tomaste una linterna.', 3400);
      await w(1300);
    }
