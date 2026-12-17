// ═══ CAP 1 · TRAMA · escena_del_bus · 07/07 ═══ contiene: LIARS, spawnLiar, revealLiar, liarsTick, liarsReset ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v118 · NPC QUE MIENTEN = SOMBRAS (persecución final, después de que se llevan a Beto)
    //  Además del «Beto?» de siempre, dos «vecinos» al costado de la calle le piden ayuda o le dicen que NO vaya al carro.
    //  Son sombras con forma de persona. Se revelan y lo persiguen si Fede se acerca a menos de 3 m, si pasa de largo
    //  (lo siguen por la espalda) o a los 14 s. Con la pistola en la mano (tecla 3), apuntarles ~0,7 s los delata antes:
    //  salen aturdidas un instante. La flecha de la huida siempre dice la verdad.
    // ============================================================
    const LIARS = [
      { id: 'vecina', wp: 1, x: -2.0, z: 138.6, name: 'Vecina', say1: ['VECINA', '¡Por favor! ¡Mi nene quedó atrapado! ¡Ayúdenme!', '#ffc2e0'], say2: ['VECINA', '¡No me dejen acá! ¡Vengan!', '#ffc2e0'],
        look: { skin: 0xe9b58f, shirt: 0xc0568a, pants: 0x2b3a67, hair: 'long', hairColor: 0x3a2a20 }, kneel: true },
      { id: 'vecino', wp: 3, x: 27.0, z: 136.5, name: 'Vecino', say1: ['VECINO', '¡NO vayan al carro! ¡Es una trampa! ¡Por acá hay un refugio!', '#c9f7d6'], say2: ['VECINO', '¡Escúchenme! ¡Ese carro explota! ¡Vengan!', '#c9f7d6'],
        look: { skin: 0xc88b5a, shirt: 0x4a6a8a, pants: 0x3a3a3a, hair: 'short', hairColor: 0x222222 }, kneel: false },
    ];
    function spawnLiar(L) {
      const d = L.d, f = new NPC(G.scene, Object.assign({ name: d.name, x: d.x, z: d.z, yaw: 0, turn: false, expr: 'worried', sub: d.say1[2], lines: [] }, d.look));
      npcs.push(f); f.frozen = true; f.nonBlocking = true; f._eng = true; f.g.rotation.order = 'YXZ';
      f.g.rotation.y = Math.atan2(player.pos.x - d.x, player.pos.z - d.z);
      L.npc = f; L.t0 = cut.rt; L.sayAt = cut.rt + (d.id === 'vecino' ? 1.8 : 0.2); L.say2At = cut.rt + 6.5; L.minD = 99; L.aimT = 0;
    }
    function revealLiar(L, why) {
      if (L.revealed) return; L.revealed = true;
      const f = L.npc, x = f.g.position.x, z = f.g.position.z;
      f.g.visible = false; vanish(f);
      const sh = Characters.makeShadow(G.scene, npcs, x, z); sh.liar = true; sh.revealAt = cut.rt; sh.frozen = false; cut.shadows.push(sh); L.shadow = sh;
      if (why === 'aim') sh._stunUntil = performance.now() + 1400;   // delatada con el arma: queda aturdida un momento
      tone(90, 1.1, .12, 'sawtooth'); scream();
      say('FEDE', why === 'aim' ? '¡Lo sabía! ¡Eso NO es una persona!' : '¡Era una sombra! ¡No pares!', 2200, '#e6d3ff');
    }
    function liarsReset() {   // «te alcanzaron»: los que no se revelaron desaparecen y todo vuelve a empezar
      if (!cut || !cut.liars) return;
      cut.liars.forEach((L) => { if (L.npc && !L.revealed) { L.npc.g.visible = false; vanish(L.npc); } });
      cut.liars = null;
    }
    function liarsTick(p, dt) {
      if (!cut.liars) cut.liars = LIARS.map((d) => ({ d, npc: null, revealed: false }));
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      cut.liars.forEach((L) => {
        if (L.revealed) return;
        if (!L.npc) { if (cut.wp >= L.d.wp && cut.carState < 2) spawnLiar(L); return; }
        const f = L.npc, x = f.g.position.x, z = f.g.position.z, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
        f.arms[1].rotation.x = -2.5 + Math.sin(cut.rt * 6 + x) * 0.3; f.arms[0].rotation.x = L.d.kneel ? -2.2 + Math.sin(cut.rt * 5) * 0.25 : -0.6;
        f.g.rotation.x = L.d.kneel ? 0.35 : 0.15; f.g.position.y = L.d.kneel ? -0.3 : -0.04;
        f.g.rotation.y = Math.atan2(p.x - x, p.z - z);
        if (cut.rt >= L.sayAt && !L.said1) { L.said1 = true; say(L.d.say1[0], L.d.say1[1], 2800, L.d.say1[2]); tone(330, .3, .06, 'sine'); }
        if (cut.rt >= L.say2At && !L.said2) { L.said2 = true; say(L.d.say2[0], L.d.say2[1], 2200, L.d.say2[2]); }
        L.minD = Math.min(L.minD, d);
        // apuntarle con la pistola en la mano (tecla 3) lo delata antes de que ataque
        const cosA = d > 0.1 ? (dx * fx + dz * fz) / d : 0;
        if (window.__GUN_OUT && typeof SHOT !== 'undefined' && SHOT.aimK > 0.55 && d < 18 && cosA > 0.985) L.aimT += dt; else L.aimT = Math.max(0, L.aimT - dt);
        if (L.aimT > 0.7) return revealLiar(L, 'aim');
        if (d < 3.0 || (L.minD < 9 && d > L.minD + 2.5) || cut.rt - L.t0 > 14) revealLiar(L, 'trap');
      });
    }
    // fin de la escena: los que sigan sin revelarse se van
    function liarsClear() { if (cut && cut.liars) cut.liars.forEach((L) => { if (L.npc && !L.revealed) { L.npc.g.visible = false; vanish(L.npc); } }); }
