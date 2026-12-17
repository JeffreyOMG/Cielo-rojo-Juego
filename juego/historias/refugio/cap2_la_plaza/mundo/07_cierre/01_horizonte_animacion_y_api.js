// ═══ CAP 2 · MUNDO · cierre · 07/07 ═══ contiene: sky (domo con luna roja), setMood, update, API ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Cielo (domo con degradado y luna roja que sigue a la cámara), ambiente y API del mundo
    // ============================================================
    const skyTex = canvasTex(16, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#12040a'); gr.addColorStop(0.55, '#3a0a14'); gr.addColorStop(0.82, '#7a1c1c'); gr.addColorStop(1, '#a8402c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(450, 24, 14), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -10; dome.frustumCulled = false; dome.userData.noZone = true; scene.add(dome);
    // luna roja sobre la plaza (hija del domo → siempre a la misma dirección)
    { const moon = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xff7048, fog: false, depthWrite: false }));
      moon.position.set(-330, 150, 150); moon.lookAt(0, 0, 0); dome.add(moon);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(90, 32), glowMat(0xff3a22, 0.22)); halo.position.copy(moon.position).multiplyScalar(0.995); halo.lookAt(0, 0, 0); dome.add(halo); }
    let currentMood = 1;
    function setMood(m) {   // 0 claro → 1 cielo rojo. En este capítulo siempre es 1; se respeta la intensidad configurable (AJUSTES > ILUMINACIÓN)
      currentMood = m;
      amb.intensity = (0.62 - 0.34 * m) * Lighting.ambK * interiorK;
      sun.intensity = (0.5 - 0.26 * m) * Lighting.sunK * (interiorK < 1 ? 0 : 1);
      amb.color.copy(Lighting.tintAmb); sun.color.setHex(0xff8a70).multiply(Lighting.tintSun);
      Lighting.setMood(m);
      if (scene.fog !== moodFog) scene.fog = moodFog;
    }
    Lighting.onChange(() => setMood(currentMood));
    setMood(1);
    // v166 · RENDIMIENTO DEL MALL: (1) al entrar se esconde TODO el exterior (calles, carros, edificios: están a 600-1.300 m y la niebla del mall ya los tapa, pero se dibujaban igual: ~3.000 mallas);
    //   (2) lo estático del mall se funde en pocos dibujos por material y zona (StaticBatch, ver 00_rendimiento). Nada se quita ni se simplifica: se ve igual.
    let mallFast = false; const extHidden = [];
    function setExterior(v) {   // v = false → esconde; true → vuelve a mostrar (lo que ya estaba oculto de antes no se toca)
      if (v) { extHidden.forEach((o) => { o.visible = true; }); extHidden.length = 0; return; }
      scene.children.forEach((o) => { if (o.isLight || o === dome || o.visible === false || (o.userData && (o.userData.keepVisible || o.userData.batch))) return; o.visible = false; extHidden.push(o); });
    }
    function showMallFast() {
      if (mallFast || MALL.built) return showMall();
      mallFast = true;
      setExterior(false);                                  // primero el exterior (solo lo que ya existía), después se arma el mall
      const n0 = scene.children.length, r = showMall();
      try { if (window.REFUGIO_NOBATCH) return r;   // (solo para pruebas A/B: sin fusionar)
        const info = StaticBatch.run(scene, scene.children.slice(n0), { toon2: true, atlasBig: true, mergeSmall: 3000, cellT: { x: 24, z: 28, y: 9.4 } } /* v206: Toon de doble cara a color por vértice + vidrios en zonas el doble de grandes */); API.batchInfo = info; if (info && window.REFUGIO_DEBUG) console.log('[StaticBatch]', info); } catch (e) { console.warn('[cap2] StaticBatch', e); }
      return r;
    }
    const API = { colliders, colNear: ColGrid.near, colTouch, items, surfaces, floors, groundAt, bound, doors, movers, mapInfo: { ns: 0, gaps: [], fgap: [], trees: [], buildings: [], frontAve: { x0: 0, x1: 0 } },
      toggleDoor: mallToggleDoor, setMood, watch: null, npcs: [], farObjs: [], cloudG: null, zoneInfo: { total: 0, hidden: 0 }, layout: LAY, fog: moodFog, dome, bridge: { show: showBridge }, mall: { show: showMallFast }, exterior: { show: () => setExterior(true), hide: () => setExterior(false) } };   // v144: bridge.show() arma el puente del final «salir»
    API.update = function update(dt) {
      const t = performance.now() * 0.001, w = API.watch;
      if (w) dome.position.set(w.x, 0, w.z);
      // v167 · como en los juegos: a lo lejos se esconde primero el DETALLE (carteles, muebles) y, más lejos, todo lo que la niebla ya tapó por completo
      if (mallFast && w && (API._cd = (API._cd || 0) - dt) <= 0) {
        API._cd = 0.2; const fr = moodFog.far, dd = API.detailDist || 150;
        scene.children.forEach((o) => { const u = o.userData; if (!u || u.batch === undefined || !o.visible && !u.cullHid) return; const g = o.geometry, bs = g.boundingSphere; if (!bs || u.batch === 'big') return;
          const d = Math.hypot(bs.center.x + o.position.x - w.x, bs.center.y + o.position.y - w.y, bs.center.z + o.position.z - w.z) - bs.radius;
          const hide = d > fr || (u.detail && d > dd); if (hide !== !!u.cullHid) { u.cullHid = hide; o.visible = !hide; } });
      }
      animated.forEach((f) => f(dt, t));
      lampLights.forEach((q) => { const n = Math.sin(t * 41 + q.ph) * Math.sin(t * 13.3 + q.ph * 1.7); q.l.intensity = q.base * (q.flick ? (n > 0.85 ? 0.15 : 0.82 + 0.18 * Math.sin(t * 9 + q.ph)) : 1); });
      fires.forEach((f) => {                  // los fuegos lejanos no se dibujan ni se animan
        const dd = w ? Math.hypot(f.x - w.x, f.z - w.z) : 0, nr = dd < 130;
        if (nr !== f.nr) { f.nr = nr; f.fx.inner.visible = nr; }
        if (nr) f.fx.update(t + f.fx.phase);
      });
    };
    // v171 · APAGÓN: API.blackout(true/false) apaga el mall de a poco (luces virtuales, ambiente y niebla casi negra → solo se ve lo que ilumina la linterna y las luces de emergencia).
    //   Las luces con userData.keepLit (linterna, emergencia, reflectores) no se apagan.
    let darkK = 0, darkT = 0, fogBase = null; const dimmed = [], FOGDARK = new THREE.Color(0x040203);
    API.darkK = () => darkK;
    API.blackout = (on, fast) => {
      darkT = on ? 1 : 0; if (fast) darkK = darkT;
      if (on && !dimmed.length) {
        scene.traverse((o) => { if (o.isLight && o.userData.vlight && !o.userData.keepLit) dimmed.push({ l: o, i: o.intensity, anim: lampLights.some((q) => q.l === o) }); });
        fogBase = fogBase || { n: moodFog.near, f: moodFog.far, c: moodFog.color.clone() };
      }
    };
    const baseUpdate = API.update;
    API.update = function update(dt) {
      baseUpdate(dt);
      if (!dimmed.length && darkK === 0 && darkT === 0) return;
      if (darkK !== darkT) { const st = dt / 2.5; darkK = Math.abs(darkT - darkK) <= st ? darkT : darkK + Math.sign(darkT - darkK) * st; }
      const k = 1 - 0.94 * darkK;
      dimmed.forEach((d) => { d.l.intensity = d.anim ? d.l.intensity * k : d.i * k; });
      if (fogBase) { moodFog.near = fogBase.n + (2 - fogBase.n) * darkK; moodFog.far = fogBase.f + (30 - fogBase.f) * darkK; moodFog.color.copy(fogBase.c).lerp(FOGDARK, darkK); }
      amb.intensity = (0.62 - 0.34 * currentMood) * Lighting.ambK * interiorK * (1 - 0.8 * darkK);
      if (darkK === 0 && darkT === 0) { dimmed.forEach((d) => { if (!d.anim) d.l.intensity = d.i; }); dimmed.length = 0; if (fogBase) { moodFog.near = fogBase.n; moodFog.far = fogBase.f; moodFog.color.copy(fogBase.c); } setMood(currentMood); }
    };
    return API;
  }
  return { build };
})();
