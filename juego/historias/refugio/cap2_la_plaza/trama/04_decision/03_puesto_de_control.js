// ═══ CAP 2 · TRAMA · decision · 04/05 (parte 3) ═══ contiene: buildCheckpoint, askTrust, checkpointScene (final «plaza»: puesto de control del ejército, «¡alto!», bajar con las manos arriba, confirmar que son humanos) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  Final «ir a la plaza» (v146). La camioneta entra a la plaza, el ejército los frena en un puesto de control:
    //  «¡Alto! ¡Bájense con las manos arriba!». Hay que CONFIAR (E / A) y bajar; los soldados comprueban que son humanos
    //  (los miran a los ojos, les piden parpadear) y Fede comprueba que los soldados también lo son. Todo con cámara exterior (S.cam).
    // ============================================================
    const CPX = -366;                                           // línea del puesto (los soldados; la barrera está 1,4 m antes)
    function buildCheckpoint() {
      const Z0 = L.z0, scene = G.scene, P = { sols: [], beams: [], tgt: [], boom: null };
      const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
      // barrera de pluma: franjas rojas y blancas, gira desde un poste (z = Z0 + 4.6) y cruza los carriles
      const pivot = new THREE.Group(); pivot.position.set(CPX + 1.4, 1.05, Z0 + 4.6); scene.add(pivot);
      for (let i = 0; i < 7; i++) { const seg = Toon.box(0.14, 0.16, 1.6, i % 2 ? 0xf2f2ee : 0xd23a3a, 0.012); seg.position.z = -0.8 - i * 1.6; pivot.add(seg); }
      P.boom = pivot; P.boomA = 0;
      const post = Toon.box(0.5, 1.15, 0.5, 0x2a2e33, 0.02); post.position.set(CPX + 1.4, 0.58, Z0 + 4.6); scene.add(post);
      const post2 = Toon.box(0.3, 1.0, 0.3, 0x2a2e33, 0.02); post2.position.set(CPX + 1.4, 0.5, Z0 - 7.0); scene.add(post2);
      // bloques de hormigón y cartel
      [-9.4, -8.0, 7.2, 8.6].forEach((dz) => { const b = Toon.box(1.0, 0.9, 2.5, 0x8d8d86, 0.02); b.position.set(CPX + 1.2, 0.45, Z0 + dz); scene.add(b); });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: tex(512, 256, (g, w, h) => {
        g.fillStyle = '#101214'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d23a3a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = '#f4efe2'; g.font = '900 120px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('ALTO', w / 2, 140);
        g.font = '700 38px Arial, sans-serif'; g.fillStyle = '#ffb4a8'; g.fillText('PUESTO DE CONTROL', w / 2, 205); }) }));
      sign.position.set(CPX + 1.3, 2.2, Z0 - 8.8); sign.rotation.y = Math.PI / 2; scene.add(sign);
      const pole = Toon.box(0.12, 2.8, 0.12, 0x2a2e33, 0.01); pole.position.set(CPX + 1.25, 1.4, Z0 - 8.8); scene.add(pole);
      // luz del puesto (los reflectores de la plaza llegan flojos hasta acá)
      const lamp = new THREE.PointLight(0xfff0d8, 1.1, 30, 2); lamp.position.set(CPX + 3, 4.6, Z0 - 1); scene.add(lamp);
      try { Lighting.halo(CPX + 3, 4.6, Z0 - 1, { color: 0xfff0d8, size: 10, power: 0.3, flick: 'neon', tag: 'puesto' }); } catch (e) {}
      // soldados: casco verde, bastón al pecho, linterna en la mano derecha
      const mk = (name, x, z, o) => {
        const n = new NPC(scene, Object.assign({ name, x, z, yaw: Math.PI / 2, expr: 'neutral', hair: 'helmet', capColor: 0x3b4836, shirt: 0x4d5b43, pants: 0x2d3526, shoes: 0x1b1b1b, skin: 0xc68a5c, hairColor: 0x1a1410, gear: 'baton', scale: 1.04 }, o));
        n.frozen = false; n.turn = false; n.cullR = true; npcs.push(n); P.sols.push(n); return n;   // cullR: se dibujan hasta donde llega la niebla (no aparecen de golpe)
      };
      mk('Soldado', CPX, Z0 - 6.6, {}); mk('Soldado ', CPX, Z0 - 3.4, { skin: 0xe0a074 }); mk('Soldada', CPX, Z0 + 0.2, { skin: 0xb9805a, hair: 'helmet' }); mk('Soldado  ', CPX, Z0 + 3.6, { skin: 0xd9a07a });
      mk('Sargento', CPX - 3.2, Z0 - 1.6, { shirt: 0x56664a, scale: 1.08, mustache: true, mustacheColor: 0x1a1410, skin: 0xb9805a });
      // linternas: prop en la mano + haz de luz (cono aditivo; sin luces reales)
      const beamGeo = new THREE.CylinderGeometry(1.5, 0.05, 14, 14, 1, true); beamGeo.rotateX(Math.PI / 2); beamGeo.translate(0, 0, 7);   // vértice en el origen, ancho hacia +Z
      P.sols.slice(0, 4).forEach((n, i) => {
        const grp = new THREE.Group(); grp.add(Toon.box(0.07, 0.26, 0.07, 0x222428, 0.01));
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); lens.position.y = -0.15; grp.add(lens);
        grp.position.set(0, -0.62, 0); n.arms[1].add(grp); n.armPose = -1.5; n._lens = lens;
        const bm = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        bm.frustumCulled = false; bm.visible = false; bm.userData.noZone = true; bm.renderOrder = 4; scene.add(bm);
        P.beams.push(bm); P.tgt.push(new THREE.Vector3(CPX + 20, 1.2, Z0 - 3));
      });
      return P;
    }
    function askTrust() {                                       // espera a que el jugador confíe (E / A / clic); si no, Laura lo empuja a los 30 s
      return new Promise((resolve) => {
        const I = window.INPUT, keep = $('decKeep'), open = $('decOpen'); let done = false, labT = null, padT = null;
        const labels = () => { open.innerHTML = I.keyHtml('interact', !!player.usingPad, !!(window.TOUCH && window.TOUCH.enabled)) + ' CONFIAR · BAJAR CON LAS MANOS ARRIBA'; };
        const fin = () => { if (done) return; done = true; clearInterval(labT); clearInterval(padT); document.removeEventListener('keydown', onKey); open.removeEventListener('click', fin); decEl.classList.add('hidden'); keep.style.display = ''; resolve(); };
        const onKey = (e) => { if (e.repeat || performance.now() < armed || I.capturing || I.uiKey(e)) return; if (I.matches(e, 'interact')) fin(); };
        const armed = performance.now() + 700;
        decEl.querySelector('.decTitle').textContent = 'LOS SOLDADOS PIDEN QUE BAJEN';
        decEl.querySelector('.decSub').textContent = 'Manos arriba, despacio y a la vista. Tienen que confirmar que son humanos… y vos tenés que confiar en ellos.';
        keep.style.display = 'none'; labels(); labT = setInterval(labels, 600);
        decEl.classList.remove('hidden');
        padT = setInterval(() => { const gp = I.connectedPad && I.connectedPad(); if (gp && performance.now() >= armed && I.padOn(gp, 0)) fin(); }, 100);
        document.addEventListener('keydown', onKey); open.addEventListener('click', fin);
        (async () => { await sleep(14); if (!done) await talk('SOLDADO', '¡Última advertencia! ¡Bájense del vehículo!', 2600); await sleep(9); if (!done) await talk('LAURA', 'Fede… hacelo. Por Benja.', 2600, 1.35); await sleep(6); fin(); })();
      });
    }
    async function checkpointScene() {
      const Z0 = L.z0, P = buildCheckpoint(), sols = P.sols, sgt = sols[4];
      const V = new THREE.Vector3(), glare = document.createElement('div');
      glare.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:48;opacity:0;transition:opacity .8s;background:radial-gradient(ellipse at 50% 42%,rgba(255,255,255,.62),rgba(255,255,255,.18) 45%,rgba(255,255,255,0) 72%)';
      document.body.appendChild(glare);
      S.tick = (dt) => {                                        // cada fotograma: los haces siguen a su objetivo; sube la barrera
        P.beams.forEach((bm, i) => { const n = sols[i]; if (!bm.visible || !n._lens) return; n._lens.getWorldPosition(V); bm.position.copy(V); const t = P.tgt[i]; bm.lookAt(t);
          const d = Math.max(0.6, V.distanceTo(t)); bm.scale.setScalar(d / 14); });
        if (P.boomA !== undefined && P.boom) { P.boom.rotation.x += (P.boomA - P.boom.rotation.x) * Math.min(1, dt * 1.6); }
      };
      sols.forEach((n, i) => { n.armPose = i < 4 ? -1.5 : null; });
      // ---- 1 · entran a la plaza ----
      setPhase('c2_end', 0.97); objectiveSet('Entrá a la plaza.');
      await until(() => car.position.x <= LAYOUT2.xJ + 2);
      await talk('LAURA', 'Mirá cuánta luz… Hay reflectores. Hay gente.', 3000, 1.35);
      await talk('FEDE', 'Despacio. Que nos vean bien.', 2000, 0);
      await until(() => car.position.x <= -338);
      // ---- 2 · los soldados los iluminan y los frenan ----
      R.vt = 2.4; P.beams.forEach((bm, i) => { bm.visible = true; P.tgt[i].set(car.position.x - 1, 1.3, car.position.z + (i - 1.5) * 0.5); });
      glare.style.opacity = '0.55'; tone(1400, 0.1, 0.05, 'square');
      await talk('SOLDADO', '¡ALTO! ¡Frenen el vehículo!', 2000, 0);
      await until(() => car.position.x <= -348.5); R.vt = 0;
      await until(() => R.v < 0.05); engineLevel(0.3);
      setPhase('c2_end', 0.975); objectiveSet('Hacé lo que piden. Confiá.');
      await talk('SOLDADO', '¡Apaguen el motor! ¡Las manos donde las vea!', 2800);
      await talk('LAURA', 'Fede… ¿son de verdad soldados?', 2400, 1.35);
      await talk('FEDE', 'Tienen casco, uniforme… y miedo en la cara. Son personas.', 3400, 0);
      await talk('SOLDADO', 'Tenemos que saber que son humanos. Bájense del vehículo, de a uno, con las manos arriba.', 4200);
      // ---- 3 · el jugador decide confiar ----
      await askTrust();
      objectiveSet('Bajá con las manos arriba.'); tone(150, 0.12, 0.12, 'square');
      await talk('FEDE', 'Bajemos. Despacio. Las manos arriba, que las vean.', 2800, 0);
      await talk('BENJA', 'Papá… tengo miedo.', 1800, -2.8);
      // ---- 4 · bajan: cámara exterior, familia con las manos arriba ----
      engineLevel(0); tone(110, 0.18, 0.12, 'square'); glare.style.opacity = '0';
      const people = (truck.userData && truck.userData.people) || []; people.forEach((p) => { p.visible = false; });
      const cx = car.position.x, cz = car.position.z, fam = [];
      const mkp = (name, dx, dz, o) => { const n = new NPC(G.scene, Object.assign({ name, x: cx + dx, z: cz + dz, yaw: -Math.PI / 2, expr: 'scared' }, o)); n.frozen = false; n.turn = false; n.cullR = true; n.handsUp = true; npcs.push(n); fam.push(n); return n; };
      const fede = mkp('Fede', -0.8, -1.9, { shirt: 0x5a6fa8, pants: 0x2d3040, skin: 0xe0a074, hair: 'short', hairColor: 0x2a1c12 });
      const benja = mkp('Benja', 0.9, -1.9, { shirt: 0xe3a920, pants: 0x9cc7ee, skin: 0xc98f7a, hair: 'bun', hairColor: 0x4a2a1c, scale: 0.72 });
      const laura = mkp('Laura', -0.8, 1.9, { shirt: 0xf7f5f2, pants: 0x5a7db0, skin: 0xf3d9c4, hair: 'long', hairColor: 0x7b4a2e });
      const FX = cx - 7.6;                                      // donde se quedan parados, entre la camioneta y los soldados
      fede.goTo(FX, cz - 1.1, 1.3, null); benja.goTo(FX, cz + 0.05, 1.2, null); laura.goTo(FX, cz + 1.25, 1.3, null);
      const cam = { x: cx + 6.5, y: 1.7, z: cz + 4.6, tx: cx - 8, ty: 1.35, tz: cz, fov: 50 }; let T = 0;
      S.cam = (dt) => {                                         // cámara baja detrás de la camioneta, avanza muy despacio hacia la familia
        T += dt; const k = Math.min(1, T / 30), e = k * k * (3 - 2 * k);
        const gx = (fede.g.position.x + laura.g.position.x) / 2, gz = (fede.g.position.z + laura.g.position.z) / 2;
        const ex = cx + 6.5 - 7.5 * e, ey = 1.7 - 0.1 * e, ez = cz + 4.6 - 0.8 * e;
        cam.x += (ex - cam.x) * Math.min(1, dt * 3); cam.y += (ey - cam.y) * Math.min(1, dt * 3); cam.z += (ez - cam.z) * Math.min(1, dt * 3);
        cam.tx += ((gx - 3.5) - cam.tx) * Math.min(1, dt * 2); cam.ty = 1.4; cam.tz += (gz - cam.tz) * Math.min(1, dt * 2);
        G.camera.fov += (cam.fov - G.camera.fov) * Math.min(1, dt * 2); G.camera.updateProjectionMatrix();
        G.camera.position.set(cam.x, cam.y, cam.z); G.camera.lookAt(cam.tx, cam.ty, cam.tz);
        player.pos.set(cam.x, 0, cam.z); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
      };
      S.cam(0.016);
      // los haces pasan de la camioneta a la familia
      const aim = (i, n, y) => { P.tgt[i].set(n.g.position.x, y, n.g.position.z); };
      const follow = setInterval(() => { aim(0, fede, 1.1); aim(1, benja, 0.9); aim(2, laura, 1.1); P.tgt[3].set(fede.g.position.x, 0.2, fede.g.position.z - 0.4); }, 120);
      await sleep(3.4);
      await talk('SOLDADO', 'Más lejos del carro. Despacio. ¡Manos arriba, que las vea!', 3000);
      await talk('FEDE', 'Estamos desarmados. Somos una familia. Solo queremos pasar.', 3000);
      // ---- 5 · la comprobación: son humanos ----
      objectiveSet('Quedate quieto. Están comprobando que sos humano.');
      sgt.goTo(FX - 4.2, cz, 1.0, null);
      sols[1].goTo(FX - 1.5, cz - 1.0, 1.1, null); sols[2].goTo(FX - 1.5, cz + 1.25, 1.1, null);
      await talk('SARGENTO', 'Las sombras no hablan. Y no parpadean. Mírenme a los ojos.', 3600);
      await sleep(2.2);   // los soldados llegan hasta la familia
      const faceT = setInterval(() => { P.tgt[1].set(fede.g.position.x - 0.1, 1.5, fede.g.position.z); P.tgt[2].set(laura.g.position.x - 0.1, 1.5, laura.g.position.z); }, 120);
      await sleep(1.0); clearInterval(follow);
      await talk('SOLDADO', 'Parpadeá. Otra vez.', 1800); fede.blink = 0.4; await sleep(0.5); fede.blink = 0.4;
      await talk('SOLDADA', 'Usted también, señora. Despacio.', 2200); laura.blink = 0.4; await sleep(0.6);
      await talk('SOLDADA', 'Palmas abiertas. Las dos.', 2000);
      // el nene
      sols[3].goTo(FX - 1.4, cz + 0.05, 1.1, null); P.tgt[3].set(benja.g.position.x, 0.9, benja.g.position.z);
      await talk('BENJA', 'Tengo frío… Me duele la cabeza.', 2600, -2.8);
      sols[3].setExpression('worried'); sols[3].say('Tranquilo, campeón. Ya casi terminamos.', 2600); await sleep(2.8);
      clearInterval(faceT);
      sols.forEach((n) => { n.setExpression('neutral'); });
      // ---- 6 · confirmados: son humanos (los dos lados) ----
      await talk('SARGENTO', 'Humanos. Los tres.', 2000);
      sols.slice(0, 4).forEach((n, i) => { P.beams[i].visible = false; n.armPose = null; });   // bajan las linternas
      fam.forEach((n) => { n.handsUp = false; n.setExpression('neutral'); }); tone(520, 0.12, 0.05, 'sine');
      await talk('SARGENTO', 'Bajen las manos. Perdón por esto: teníamos que estar seguros.', 3600);
      await talk('FEDE', 'Lo entiendo. Nosotros también necesitábamos estarlo.', 3200);
      await talk('SARGENTO', 'Adentro hay luz, agua y médicos. Pasen. Nosotros nos encargamos del carro.', 4200);
      await talk('LAURA', 'Gracias… gracias.', 1800);
      // ---- 7 · se abre la barrera y entran a la luz ----
      P.boomA = 1.25; tone(220, 0.5, 0.05, 'triangle');
      fede.goTo(CPX - 9, cz - 0.4, 1.35, null); laura.goTo(CPX - 9, cz + 0.9, 1.35, null); benja.goTo(CPX - 8.4, cz + 0.2, 1.3, null);
      sgt.goTo(CPX - 7.6, cz + 2.2, 1.2, null);
      await sleep(5.0);
      fadeEl.style.background = '#fff'; fade(1, 3.2); await sleep(3.4);
      fadeEl.style.transition = 'background 1.4s'; fadeEl.style.background = '#000'; await sleep(1.6);
      S.cam = null; S.tick = null; glare.remove();
      await mallScene();   // v147: ya en negro, pasan al interior del refugio (mall de 4 pisos) y les presentan el lugar
    }
