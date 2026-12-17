// ═══ CAP 1 · TRAMA · alerta_panico_y_sombras · 05/05 ═══ contiene: strangerWarns ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // v116 · Al salir del callejón a la avenida: un desconocido corre hacia Fede, lo agarra, avisa «han llegado, es mejor que se escondan» y se va corriendo.
    //        Lo dispara checkStreetProgress (fase 'street'); mientras dura, startToPharmacy espera (window.__STRANGER_BUSY).
    async function strangerWarns() {
      if (window.__STRANGER_DONE || phase !== 'street') { window.__STRANGER_BUSY = false; return; }
      window.__STRANGER_DONE = true;
      const lock = (v) => { window.PHONE_IS_OPEN = !!(v || phoneOpen || modal); };   // solo suelta lo que bloqueó esta escena
      let man = null;
      try {
        NPC.colliders = world.colliders;
        man = new NPC(G.scene, { name: 'Desconocido', x: -2.5, z: Math.min(player.pos.z + 14, 150), skin: 0xc98a62, shirt: 0x555a66, pants: 0x2f3440, hair: 'short', hairColor: 0x1a1410, expr: 'scared', speed: 5.6 });
        man.solidWalk = true; man.nonBlocking = true; man.turn = false; npcs.push(man);
        say('DESCONOCIDO', '¡EH! ¡Ustedes! ¡Esperen!', 1800, '#ffb4a8');
        // corre hacia Fede (si Fede se aleja demasiado, aparece cerca para no perderse la escena)
        const t0 = performance.now();
        await new Promise((res) => {
          const iv = setInterval(() => {
            if (window.__PAUSED) return;
            const dx = player.pos.x - man.g.position.x, dz = player.pos.z - man.g.position.z, d = Math.hypot(dx, dz) || 1;
            if (phase !== 'street' || d < 1.9) { clearInterval(iv); res(); return; }
            if (performance.now() - t0 > 7000) { man.script = null; man.g.position.set(player.pos.x - dx / d * 2.2, 0, player.pos.z - dz / d * 2.2); clearInterval(iv); res(); return; }
            man.goTo(player.pos.x - dx / d * 1.4, player.pos.z - dz / d * 1.4, 7.0);
          }, 150);
        });
        if (phase !== 'street') return;
        // lo agarra: Fede queda quieto y se gira hacia él
        man.script = null; man.path = null; man.speed = 1.1; man.armPose = -1.35;
        lock(true);
        tone(190, .12, .12, 'square'); setTimeout(() => tone(120, .2, .1, 'square'), 90);
        for (let k = 0; k < 10; k++) {
          const want = Math.atan2(-(man.g.position.x - player.pos.x), -(man.g.position.z - player.pos.z));
          player.yaw += wrapAngle(want - player.yaw) * 0.35; player.pitch += (0 - player.pitch) * 0.35;
          G.camera.rotation.order = 'YXZ'; G.camera.rotation.set(player.pitch, player.yaw, 0);
          man.g.rotation.y = Math.atan2(player.pos.x - man.g.position.x, player.pos.z - man.g.position.z);
          await delay(40);
        }
        await dialogue([
          ['DESCONOCIDO', '¡Quietos! ¡No griten!', 1400, '#ffb4a8'],
          ['DESCONOCIDO', '¡Llegaron! ¡Mejor escóndanse!', 3000, '#ffb4a8'],
          ['FEDE', '¿Quiénes llegaron? ¿De qué hablás?', 2000, '#e6d3ff'],
          ['DESCONOCIDO', '¡Escóndanse! ¡No hagan ruido!', 1800, '#ffb4a8']
        ]);
        // los suelta y sale corriendo avenida abajo hasta perderse en la niebla
        man.armPose = null; lock(false);
        const gone = man; man.goTo(-11, Math.min(player.pos.z + 40, 200), 7.2, () => vanish(gone));
        setTimeout(() => { if (gone.g.parent) vanish(gone); }, 7000);
        await delay(1300);
        if (phase === 'street') say('DON BETO', 'Necesitamos una farmacia o un botiquín. Benja está enfermo. Vamos pegados a las paredes.', 3800, '#ffd6a5');
      } finally {
        lock(false); window.__STRANGER_BUSY = false;
        if (man && man.g.parent && man.armPose) man.armPose = null;
      }
    }
