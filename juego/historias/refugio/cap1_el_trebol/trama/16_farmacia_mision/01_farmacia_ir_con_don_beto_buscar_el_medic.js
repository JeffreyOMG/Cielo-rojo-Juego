// ═══ CAP 1 · TRAMA · farmacia_mision · 01/02 ═══ contiene: PH_DOOR, MED, hasMed, inPharmacy, nearMed, buildPharmacyMess, sd, cols ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  FARMACIA · ir con Don Beto, buscar el medicamento y salir (versión básica)
    //  Farmacia = tienda del lado -x de la avenida: puerta en x=-13.2, z=160.5 (v113: +92 m);
    //  interior x -13.5…-21.5, z 157.3…163.7; mostrador al fondo (x≈-20.6).
    // ============================================================
    const PH_DOOR = { x: -13.2, z: 160.5 };
    const MED = { x: -20.6, y: 1.22, z: 161.45 };            // el jarabe sobre el mostrador
    let hasMed = false, medBottle = null, medHalo = null, phInit = false;
    const inPharmacy = (p) => p.x < -13.6 && p.x > -21.8 && Math.abs(p.z - PH_DOOR.z) < 3.4;
    const nearMed = (p) => !hasMed && Math.hypot(p.x - MED.x, p.z - MED.z) < 2.3;

    function buildPharmacyMess() {
      if (phInit) return; phInit = true;
      // pseudo-aleatorio fijo para que el desorden sea siempre el mismo
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cols = [0xf4f4f0, 0x6fb6e8, 0x7ccf9a, 0xe86a5f, 0xf2c94c, 0xc7a6ee, 0xffffff];
      // cajas, frascos y blísteres tirados por el piso (no bloquean el paso)
      for (let i = 0; i < 46; i++) {
        const x = -14.2 - rnd() * 5.6, z = 157.9 + rnd() * 5.2, k = rnd(); let m;
        if (k < 0.5) m = Toon.box(0.16 + rnd() * 0.12, 0.05 + rnd() * 0.05, 0.1 + rnd() * 0.08, cols[(rnd() * cols.length) | 0], 0.008);
        else if (k < 0.8) { m = Toon.make(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), 0xe39a2d, 0.008); m.rotation.z = Math.PI / 2; }
        else m = Toon.box(0.09, 0.008, 0.13, 0xc9ced4, 0.004);
        m.position.set(x, 0.06, z); m.rotation.y = rnd() * 6.28; G.scene.add(m);
      }
      // estante caído (con colisión) y cajas desparramadas a su alrededor
      const fall = Toon.box(2.2, 0.55, 0.8, 0x6b4a2b, 0.02); fall.position.set(-16.3, 0.3, 158.6); fall.rotation.z = 0.05; G.scene.add(fall);
      world.colliders.push({ minX: -17.4, maxX: -15.2, minZ: 158.2, maxZ: 159.0 });
      for (let i = 0; i < 9; i++) { const b = Toon.box(0.3, 0.3, 0.3, cols[(i + 1) % 6], 0.012); b.position.set(-15.2 - i * 0.28, 0.2 + (i % 2) * 0.01, 159.3 + (i % 3) * 0.22); b.rotation.y = i; G.scene.add(b); }
      // otro estante tumbado cerca de la puerta
      const fall2 = Toon.box(0.8, 0.5, 1.6, 0x6b4a2b, 0.02); fall2.position.set(-14.6, 0.28, 162.2); fall2.rotation.y = 0.3; G.scene.add(fall2);
      world.colliders.push({ minX: -15.0, maxX: -14.2, minZ: 161.4, maxZ: 163.0 });
      // medicinas "inútiles" sobre el mostrador (de relleno) y el objetivo: jarabe infantil
      [[-20.6, 159.2], [-20.6, 159.7], [-20.6, 162.0]].forEach(([x, z], i) => { const b = Toon.box(0.16, 0.2, 0.1, cols[i + 1], 0.01); b.position.set(x, 1.1, z); G.scene.add(b); });
      medBottle = new THREE.Group();
      const bottle = Toon.make(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 12), 0xff8fb3, 0.012); bottle.position.y = 0.1;
      const cap = Toon.make(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), 0xffffff, 0.01); cap.position.y = 0.225;
      const lab = Toon.box(0.16, 0.09, 0.16, 0xffffff, 0.006); lab.position.y = 0.1; lab.scale.set(0.9, 1, 0.9);
      medBottle.add(bottle, cap, lab); medBottle.position.set(MED.x, 1.0, MED.z); G.scene.add(medBottle);
      medHalo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9dffd0, transparent: true, opacity: 0.22, depthWrite: false }));
      medHalo.position.set(MED.x, 1.12, MED.z); G.scene.add(medHalo);
    }
    buildPharmacyMess();

    // Don Beto te sigue por el rastro que dejás (así pasa por puertas sin chocar)
    const trail = []; let lastTrail = null, lastFollowT = 0;
    function betoFollow(p, nowT) {
      const b = npcByName('Don Beto'); if (!b || !b.g.parent) return;
      if (!lastTrail || Math.hypot(p.x - lastTrail.x, p.z - lastTrail.z) > 0.7) { lastTrail = { x: p.x, z: p.z }; trail.push(lastTrail); if (trail.length > 80) trail.shift(); }
      if (nowT - lastFollowT < 350) return; lastFollowT = nowT;
      b.frozen = false; b.panic = false; b.turn = true; b.nonBlocking = true; b.solidWalk = true; NPC.colliders = world.colliders;   // v76: no bloquea a Fede y respeta muebles
      const dp = Math.hypot(p.x - b.g.position.x, p.z - b.g.position.z);
      if (dp < 1.25) {   // v76: demasiado pegado → se hace a un lado
        const ex = b.g.position.x - p.x, ez = b.g.position.z - p.z, el = Math.hypot(ex, ez) || 1;
        b.goTo(b.g.position.x + ex / el * 0.9 - ez / el * 0.9, b.g.position.z + ez / el * 0.9 + ex / el * 0.9, 2.4); return;
      }
      if (dp < 1.9) { b.script = null; b.speed = 1.0; return; }
      let tgt = null;
      for (let i = trail.length - 1; i >= 0; i--) if (Math.hypot(p.x - trail[i].x, p.z - trail[i].z) > 1.8) { tgt = trail[i]; break; }
      if (!tgt) return;
      b.goTo(tgt.x, tgt.z, dp > 7 ? 3.4 : (dp > 3.5 ? 2.6 : 1.9));
    }

    function startToPharmacy() {
      if (phase !== 'street') return; phase = 'toPharmacy'; window.STORY_PROMPT = '';
      objectiveSet('Entrá a la FARMACIA (cartel verde) junto con Don Beto. No te separes de él.');
      notify('FARMACIA · Entrá con Don Beto', 4200);
      say('DON BETO', '¡Fede, mirá! ¡Una farmacia! Entremos… pero juntos.', 3400, '#ffd6a5');
    }
    async function enterPharmacy() {
      if (phase !== 'toPharmacy') return; phase = 'pharmacyTalk';
      calmStreet();   // v107: los que corren/caminan se van de la calle (así no se cruzan con el bus); heridos y muertos se quedan
      tone(330, .2, .05, 'triangle');
      await dialogue([
        ['FEDE', 'Está todo revuelto… alguien pasó antes que nosotros.', 3000, '#e6d3ff'],
        ['DON BETO', 'Cuidado con los vidrios. Buscá algo para la fiebre de Benja. Yo te cubro la entrada.', 3600, '#ffd6a5']
      ]);
      phase = 'pharmacy';
      objectiveSet('Buscá el jarabe para la fiebre de Benja (brilla sobre el mostrador del fondo). {interact} para tomarlo.');
      notify('MEDICAMENTOS TIRADOS POR EL PISO · Buscá el jarabe infantil', 4500);
    }
