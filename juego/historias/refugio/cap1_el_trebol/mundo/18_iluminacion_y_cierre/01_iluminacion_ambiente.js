// ═══ CAP 1 · MUNDO · iluminacion_y_cierre · 01/01 ═══ contiene: dayBg, sunDay, panelDay, currentMood, setMood, update, sd, pulse ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---------- iluminación / ambiente ----------
    const dayBg = new THREE.Color(0x9fdcff), nightBg = new THREE.Color(0x8a1212);
    const sunDay = new THREE.Color(0xffffff), sunRed = new THREE.Color(0xff6a50);
    const panelDay = new THREE.Color(0xffffff), panelDark = new THREE.Color(0x3a2323);
    let currentMood = 0;
    // v91: UNA sola niebla para toda la partida. Antes se creaba un THREE.Fog nuevo en cada fotograma del cambio de cielo y three.js,
    // al ver una niebla distinta, volvía a inicializar TODOS los materiales cada fotograma (el juego se congelaba al ponerse rojo el cielo).
    // De día queda lejísimos (invisible); con el cielo rojo solo se mueven color/near/far del mismo objeto.
    const moodFog = new THREE.Fog(nightBg.getHex(), 1e5, 1e5 + 1); scene.fog = moodFog;
    const _cloudDay = new THREE.Color(0xffffff), _cloudRed = new THREE.Color(0xff9c8a);
    function setMood(m) {
      currentMood = m;
      scene.background = dayBg.clone().lerp(nightBg, m);
      amb.intensity = (0.6 - 0.32 * m) * Lighting.ambK;   // v97: intensidad y tono configurables (AJUSTES > PANTALLA > ILUMINACIÓN)
      sun.intensity = (0.55 - 0.32 * m) * Lighting.sunK;
      amb.color.copy(Lighting.tintAmb);
      sun.color.copy(sunDay).lerp(sunRed, m).multiply(Lighting.tintSun);
      Lighting.setMood(m);
      cloudMat.color.copy(_cloudDay).lerp(_cloudRed, m);   // nubes teñidas con el cielo rojo
      panelMat.color.copy(panelDay).lerp(panelDark, m);
      ceilMat.emissive.setScalar(0.47 * (1 - 0.75 * m));   // v98: el techo del súper se oscurece con el cielo rojo
      sheenMats.forEach((sm) => { sm.opacity = 0.3 * (1 - 0.85 * m); });
      if (scene.fog !== moodFog) scene.fog = moodFog;   // si otro código la cambió, se vuelve a la misma niebla (nunca un objeto nuevo)
      if (m > 0.01) { moodFog.color.copy(nightBg); moodFog.near = 12; moodFog.far = 46 - 26 * m; }   // niebla solo con el cielo rojo
      else { moodFog.near = 1e5; moodFog.far = 1e5 + 1; }                                           // de día: sin niebla visible
    }

    Lighting.onChange(() => setMood(currentMood));
    // v103: dentro de la bodega con la luz prendida, el sol y el ambiente del exterior se atenúan (se sumaban a las 4 luces del techo y quemaban todo a blanco)
    let bodK = 0, bodLast = 0;
    function bodegaMix(dt) {
      const sw = window.WAREHOUSE_SWITCH, w = API.watch;
      const want = (sw && sw.on && w && w.z > 11.0 && w.z < 21.5 && Math.abs(w.x) < 8.3) ? 1 : 0;
      bodK += (want - bodK) * Math.min(1, dt * 4); if (bodK < 0.002) bodK = 0; else if (bodK > 0.998) bodK = 1;
      if (bodK === 0 && bodLast === 0) return;
      bodLast = bodK;
      const B = window.BODEGA_LIGHT || { ambK: 0.65, solK: 0.03 };   // v105: valores calibrados (ver 14_bodega/01)
      sun.intensity = (0.55 - 0.32 * currentMood) * Lighting.sunK * (1 + (B.solK - 1) * bodK);
      amb.intensity = (0.6 - 0.32 * currentMood) * Lighting.ambK * (1 + (B.ambK - 1) * bodK);
    }
    // autos de la calle: avanzan y vuelven a entrar por el otro lado
    function update(dt) {
      bodegaMix(dt);
      cloudG.position.x += dt * 1.2; if (cloudG.position.x > PER * CELL / 2) cloudG.position.x -= PER * CELL;   // nubes: deriva lenta (el patrón se repite cada PER celdas)
      Lighting.shaftOpen = 1 - shutterProg;   // v97: con la persiana baja no entran rayos de luz
      const sd = shutterTarget - shutterProg;
      shutterProg += Math.sign(sd) * Math.min(Math.abs(sd), dt * shutterSpeed);       // ~3,3 s en bajar
      slatsG.scale.y = Math.max(0.001, shutterProg); entranceGate.visible = shutterProg > 0.002;
      streetExteriorFires.forEach((f)=>{
        if (f.fx) {   // v108: fuego nuevo (Fire.make): se oculta y se deja de animar a más de 72 m; la zona la maneja setZones sobre f.fx.g
          const dd = API.watch ? Math.hypot(f.x - API.watch.x, f.z - API.watch.z) : 0, nr = dd < 72;
          if (nr !== f.nr) { f.nr = nr; f.fx.inner.visible = nr; }
          if (nr) f.fx.update(performance.now() * 0.001 + f.phase);
          return;
        }
        if (API.watch) { const dd = Math.hypot(f.x - API.watch.x, f.z - API.watch.z), nr = dd < 72; if (nr !== f.nr) { f.nr = nr; f.flames.forEach((o) => { o.visible = nr; }); f.smoke.forEach((o) => { o.visible = nr; }); } if (!nr) return; }   // v71: fuegos lejanos no se dibujan ni se animan
        const pulse=0.75+0.45*Math.sin(performance.now()*0.006+f.phase); if(f.light)f.light.intensity=2.3*pulse; f.flames.forEach((fl,i)=>{fl.scale.y=0.8+0.45*Math.sin(performance.now()*0.009+f.phase+i);fl.rotation.z=0.08*Math.sin(performance.now()*0.005+i);}); f.smoke.forEach((sm,i)=>{sm.position.y=3.3+i*1.2+0.18*Math.sin(performance.now()*0.0015+i); sm.scale.setScalar(1+0.15*Math.sin(performance.now()*0.001+i));}); });
      // cartel de neón: CERRADO (rojo) solo cuando se bajan o se bloquean las puertas; el LED del sensor lo acompaña
      const closedNow = doorsLocked || shutterTarget > 0;
      if (closedNow !== neonClosed) { neonClosed = closedNow; Lighting.setHaloColor('neon', closedNow ? 0xff4a40 : 0x6dff8e); neonFaces.forEach((p) => { p.material = closedNow ? neonClosedM : neonOpenM; }); sensorLedMats.forEach((m) => m.color.setHex(closedNow ? 0xff3a30 : 0x39ff6a)); }
      const fk = 0.93 + 0.07 * Math.sin(performance.now() * 0.011) * Math.sin(performance.now() * 0.0037); neonOpenM.color.setScalar(fk); neonClosedM.color.setScalar(fk);   // leve parpadeo de neón
      const nearDoor = (p) => p && Math.hypot(p.x, p.z + 10.9) < 2.6;
      const want = !doorsLocked && (nearDoor(API.watch) || (API.npcs || []).some((n) => n.g && !n.frozen && nearDoor(n.g.position)));
      doorOpen += ((want ? 1 : 0) - doorOpen) * Math.min(1, dt * 6);
      doorL.position.x = -(0.65 + 1.15 * doorOpen); doorR.position.x = 0.65 + 1.15 * doorOpen;
      // --- autos: no atraviesan al jugador, a los NPC, a los edificios/obstáculos ni a otros autos ---
      const LANE = { 1: STREET_ZC + 2.5, '-1': STREET_ZC - 2.5 };
      const hitAhead = (m, dx, ahead, ignoreCars) => {
        const p = m.g.position, xa = p.x + dx * m.hl, xb = p.x + dx * (m.hl + ahead);
        const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = p.z - m.hw, z1 = p.z + m.hw;
        const circ = (c, r) => Math.hypot(c.x - Math.max(x0, Math.min(c.x, x1)), c.z - Math.max(z0, Math.min(c.z, z1))) < r;
        if (API.watch && circ(API.watch, 0.45)) return true;
        const ns = API.npcs || [];
        for (let i = 0; i < ns.length; i++) { const q = ns[i].g && ns[i].g.position; if (q && circ(q, 0.45)) return true; }
        for (let i = 0; i < colliders.length; i++) { const c = colliders[i]; if (c.end) continue; if (c.minX < x1 && c.maxX > x0 && c.minZ < z1 && c.maxZ > z0) return true; }
        if (!ignoreCars) for (let i = 0; i < movers.length; i++) { const o = movers[i]; if (o === m || Math.abs(o.g.position.z - p.z) > 1.8) continue; if (o.g.position.x + o.hl > x0 && o.g.position.x - o.hl < x1) return true; }
        return false;
      };
      if (currentMood > 0.32 && !CR.started) crashStart({ instant: currentMood > 0.6 });   // respaldo: si nadie lo disparó, el accidente ocurre al ponerse rojo el cielo
      crashUpdate(dt);
      movers.forEach((m) => {
        if (!m.g.visible) return;   // v94: un auto en una zona que no se ve no se calcula (se retoma al volver a mirarlo)
        const p = m.g.position;
        if (m.crash && CR.cars) {
          // v106: los que participan del accidente los mueve crashUpdate() (03_accidente_de_la_calle)
        } else {
          const near = hitAhead(m, m.dir, 0.35, false), far = near || hitAhead(m, m.dir, 0.6 + m.v * 0.9, false);
          m.v += ((far ? 0 : m.speed) - m.v) * Math.min(1, dt * (far ? 6 : 1.5));
          if (near) m.v = 0;
          if (!near) p.x += m.v * m.dir * dt;
          if (p.x > 140) p.x = -140; else if (p.x < -140) p.x = 140;
        }
      });
      doors.forEach((d) => {
        const tg = d.open ? 1 : 0;
        d.ang += (tg - d.ang) * Math.min(1, dt * 5);
        if (Math.abs(tg - d.ang) < 0.002) d.ang = tg;
        d.g.rotation.y = -1.75 * d.ang;
      });
    }

    // v94 · VISIBILIDAD POR ZONAS. three.js no tiene oclusión: dibuja lo que está en el cono de la cámara aunque haya una pared delante
    // (desde el súper mirando al fondo se dibujaban la bodega, el callejón y la avenida). Aquí se guarda, de cada objeto estático del mundo,
    // el rango de profundidad (z) que ocupa; el bucle principal le dice a setZones() qué rangos se pueden ver desde donde está la cámara
    // y lo demás se oculta (sin borrar nada: al volver a mirar aparece al instante). Se excluyen luces, nubes, instancias y todo lo que ya maneja su propio código.
    const zoneItems = [];
    { const bb = new THREE.Box3(), itemSet = new Set(items);   // los objetos agarrables (items) los maneja el jugador: no se tocan
      scene.children.forEach((c) => {
        if (c.isLight || c === cloudG || !c.position || itemSet.has(c) || (c.userData && c.userData.noZone)) return;
        let skip = false; c.traverse((o) => { if (o.isInstancedMesh || o.isPoints || o.isSprite || o.isLight || o.frustumCulled === false) skip = true; });
        if (skip) return;
        bb.makeEmpty(); bb.setFromObject(c);
        if (bb.isEmpty() || !isFinite(bb.min.z) || !isFinite(bb.max.z)) return;
        zoneItems.push({ o: c, z0: bb.min.z, z1: bb.max.z, x0: bb.min.x, x1: bb.max.x, st: !!(c.userData && c.userData.zz0 !== undefined), hid: false });   // v137: st = lote estático fusionado (no se mueve): se puede ocultar por distancia
      }); }
    let zoneKey = '', zoneHidden = 0;
    // v137: además de la zona (eje z), los LOTES ESTÁTICOS (edificios, autos estacionados, árboles fusionados en celdas de 30 m) se ocultan si están más lejos de R metros de la cámara
    //   (R = alcance de la niebla con el cielo rojo; de día R = 0 = sin límite). Solo se reevalúa al moverse ~8 m. No toca nada que se mueva (tráfico, puertas…).
    function setZones(ints, cx, cz, R) {   // ints = [a0, b0, a1, b1, …]: rangos de z visibles
      const useR = R > 0 && R < 1e4 && cx !== undefined, RR = (R + 8) * (R + 8);
      const key = ints.join('|') + (useR ? '|' + Math.round(cx / 8) + ',' + Math.round(cz / 8) + ',' + Math.round(R / 4) : ''); if (key === zoneKey) return; zoneKey = key; zoneHidden = 0;
      for (let k = 0; k < zoneItems.length; k++) {
        const it = zoneItems[k]; let vis = false;
        for (let i = 0; i < ints.length; i += 2) if (it.z1 >= ints[i] && it.z0 <= ints[i + 1]) { vis = true; break; }
        if (vis && useR && it.st) {
          const dx = cx < it.x0 ? it.x0 - cx : (cx > it.x1 ? cx - it.x1 : 0), dz = cz < it.z0 ? it.z0 - cz : (cz > it.z1 ? cz - it.z1 : 0);
          if (dx * dx + dz * dz > RR) vis = false;
        }
        if (vis) { if (it.hid) { it.hid = false; it.o.visible = true; } }
        else if (it.hid) zoneHidden++;
        else if (it.o.visible) { it.hid = true; it.o.visible = false; zoneHidden++; }
      }
    }
    const API = { get registerScreen() { return regScreen; }, setZones, get zoneInfo() { return { total: zoneItems.length, hidden: zoneHidden }; }, farObjs, cloudG, colliders, items, surfaces, floors, groundAt, bound, doors, movers, mapInfo: MAPINFO, toggleDoor, setMood, update, watch: null, npcs: [],
      buttonPos: { x: -9.2, z: -7.8 },
      setShutter(v, speed) { shutterTarget = v ? 1 : 0; shutterSpeed = speed || 0.3; },
      get shutterProgress() { return shutterProg; },
      startCrash(o) { return crashStart(o); },   // v106: dispara el accidente de la calle; devuelve los segundos hasta el primer golpe
      onCrash: null,                              // v106: la historia asigna una función(nombre) para los sonidos del choque
      get crashState() { return { started: CR.started, t: CR.t, T1: CR.T1, T2: CR.T2 }; },
      lockDoors(v) { doorsLocked = !!v; const i = colliders.indexOf(gapCol); if (v && i < 0) colliders.push(gapCol); if (!v && i >= 0) colliders.splice(i, 1); },
      lockBackDoor(v) { const d = doors.find((q) => q.name === 'la puerta del callejón'); if (d) d.lock(v); },
      pressButton() { const b=(API.npcs||[]).find(n=>n.name==='Don Beto'); if(b && b.emergencyRemote){ b.emergencyRemote.position.y=.08; setTimeout(()=>{if(b.emergencyRemote)b.emergencyRemote.position.y=0;},180); } } };
    return API;
  }
  return { build };
})();
