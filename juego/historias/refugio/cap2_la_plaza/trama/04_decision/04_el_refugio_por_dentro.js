// ═══ CAP 2 · TRAMA · decision · 04/05 (parte 4) ═══ contiene: mallScene (final «plaza», después del puesto de control: el sargento les presenta el refugio, un mall de 4 pisos) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  «Les presentan el refugio» (v147). Cámara exterior (S.cam) con planos encadenados por `shot(pos, mira, fov, segundos)`.
    //  Todo en coordenadas del mall (x hacia el oeste = fondo del atrio; entrada en x = +34); `W(x, z)` las pasa al mundo (v150: y corre la z con M.zm porque el atrio ahora es más ancho).
    // ============================================================
    async function mallScene() {
      const M = world.mall.show(), W = M.W, FY = M.FY, MX = M.x, MZ = M.z;
      world.fog.near = 50; world.fog.far = 300; world.detailDist = 150; G.camera.far = 900; G.camera.updateProjectionMatrix();   // adentro no hay niebla roja de la calle
      head.visible = false; dome.intensity = 0;
      setPhase('c2_end', 0.985); objectiveSet('El refugio.');
      // ---- cámara por planos (interpola posición, punto de mira y lente) ----
      const cur = { px: MX + 27, py: 1.6, pz: MZ - 2.8, lx: MX + 34, ly: 1.7, lz: MZ, fov: 54 }, from = Object.assign({}, cur), to = Object.assign({}, cur); let ct = 1, cd = 1, T = 0;
      const shot = (p, l, fov, sec) => { Object.assign(from, cur); to.px = MX + p[0]; to.py = p[1]; to.pz = MZ + M.zm(p[2]); to.lx = MX + l[0]; to.ly = l[1]; to.lz = MZ + M.zm(l[2]); to.fov = fov; ct = 0; cd = Math.max(0.01, sec); };
      S.cam = (dt) => {
        T += dt; ct = Math.min(cd, ct + dt); const k = ct / cd, e = k * k * (3 - 2 * k);
        Object.keys(cur).forEach((q) => { cur[q] = from[q] + (to[q] - from[q]) * e; });
        const sw = Math.sin(T * 0.9) * 0.012;
        G.camera.fov += (cur.fov - G.camera.fov) * Math.min(1, dt * 4); G.camera.updateProjectionMatrix();
        G.camera.position.set(cur.px + sw, cur.py + Math.sin(T * 1.3) * 0.008, cur.pz); G.camera.lookAt(cur.lx, cur.ly, cur.lz);
        player.pos.set(cur.px, 0, cur.pz); player.vel.set(0, 0, 0); player.yaw = G.camera.rotation.y; player.pitch = 0;
      };
      S.cam(0.016);
      // ---- reparto ----
      const extras = [];   // v149: todos los NPC de la escena (después se reubican para la exploración)
      const mk = (name, x, z, o) => { const p = W(x, z); const n = new NPC(G.scene, Object.assign({ name, x: p.x, z: p.z, yaw: Math.PI / 2, expr: 'neutral' }, o)); n.frozen = false; n.turn = false; n.cullR = true; if (o && o.y) n.g.position.y = o.y; npcs.push(n); extras.push(n); return n; };
      const HEL = { hair: 'helmet', capColor: 0x3b4836, shirt: 0x4d5b43, pants: 0x2d3526, shoes: 0x1b1b1b, gear: 'baton', scale: 1.04 };
      const sgt = mk('Sargento', 29.5, 0.2, { hair: 'short', hairColor: 0x1a1410, shirt: 0x56664a, pants: 0x2d3526, skin: 0xb9805a, mustache: true, mustacheColor: 0x1a1410, scale: 1.06 });
      const fede = mk('Fede', 39.6, -1.2, { yaw: -Math.PI / 2, shirt: 0x5a6fa8, pants: 0x2d3040, skin: 0xe0a074, hair: 'short', hairColor: 0x2a1c12 });
      const benja = mk('Benja', 40.6, 0.1, { yaw: -Math.PI / 2, shirt: 0xe3a920, pants: 0x9cc7ee, skin: 0xc98f7a, hair: 'bun', hairColor: 0x4a2a1c, scale: 0.72 });
      const laura = mk('Laura', 39.6, 1.3, { yaw: -Math.PI / 2, shirt: 0xf7f5f2, pants: 0x5a7db0, skin: 0xf3d9c4, hair: 'long', hairColor: 0x7b4a2e });
      [fede, benja, laura].forEach((n) => n.setExpression('worried'));
      const volu = mk('Voluntaria', 11.4, -4.7, { yaw: 0, shirt: 0xe0702a, pants: 0x2b3a67, skin: 0xb9805a, hair: 'ponytail', hairColor: 0x2a1c12 });
      mk('Voluntario', -12, -12.1, { yaw: 0, shirt: 0xe0702a, pants: 0x3a3f4c, skin: 0xd9a07a, hair: 'bald', hairColor: 0x8a8a8a, mustache: true, mustacheColor: 0x9a9a9a });
      const medica = mk('Médica', -11, 5.6, { yaw: 0, shirt: 0xf4f6f8, pants: 0x3a5a7a, skin: 0xd9a07a, hair: 'bun', hairColor: 0x2a1c12, glasses: true });
      mk('Soldado', 32.5, -5.2, Object.assign({ yaw: -Math.PI / 2, skin: 0xc68a5c, hairColor: 0x1a1410 }, HEL)); mk('Soldada', 32.5, 5.2, Object.assign({ yaw: -Math.PI / 2, skin: 0xb9805a, hairColor: 0x1a1410 }, HEL));
      mk('Soldado ', -10, -9.5, Object.assign({ y: FY[3], yaw: 0, skin: 0xe0a074, hairColor: 0x3a2a1a }, HEL)); mk('Soldado  ', 6, 9.5, Object.assign({ y: FY[2], yaw: Math.PI, skin: 0xd9a07a, hairColor: 0x3a2a1a }, HEL));
      [[-27, -2.6, 0x8b4fc7, 'long'], [-20, 1.8, 0x2f6fd6, 'short'], [-27, 2.2, 0x4a8a4a, 'ponytail'], [-20, -6.4, 0xc86a3a, 'short'], [-13, 2.0, 0x7a7f88, 'bald']].forEach(([x, z, c, h], i) => mk('Refugiado' + ' '.repeat(i), x, z, { yaw: i * 1.7, shirt: c, pants: 0x3a3a48, skin: [0xf0b090, 0xc68a5c, 0xe0a074, 0xb9805a, 0xd9a07a][i], hair: h, hairColor: 0x2a1c12, scale: i === 3 ? 0.74 : 1 }));
      [[-6, FY[1], -9.5, 0], [16, FY[1], 9.5, Math.PI], [-24, FY[2], 9.5, Math.PI], [22, FY[3], -9.5, 0], [-4, FY[3], 9.5, Math.PI]].forEach(([x, y, z, yw], i) => mk('Refugiado ' + 'x'.repeat(i + 1), x, z, { y, yaw: yw, shirt: [0x6a8ac8, 0xc8a05a, 0x8aa88a, 0xd06a6a, 0x7a7aa8][i], pants: 0x3a3a48, skin: [0xe0a074, 0xf0b090, 0xc68a5c, 0xd9a07a, 0xb9805a][i], hair: i % 2 ? 'long' : 'short', hairColor: 0x2a1c12 }));
      // ---- 1 · entran: la puerta de vidrio a contraluz ----
      fade(0, 2.2); tone(210, 0.6, 0.04, 'triangle');
      M.door.open(false);
      const go = (n, x, z, sp) => { const p = W(x, z); n.goTo(p.x, p.z, sp || 1.15, null); };   // x, z = coordenadas del mall → mundo (goTo trabaja en coordenadas del mundo)
      await sleep(1.4);
      M.door.open(true);                                                    // la puerta corrediza se abre y se ve la plaza de afuera
      await sleep(1.1);
      go(fede, 31.2, -1.0, 1.25); go(laura, 31.2, 1.0, 1.25); go(benja, 31.9, 0.05, 1.2);
      await until(() => fede.g.position.x < MX + 33.0 && laura.g.position.x < MX + 33.0 && benja.g.position.x < MX + 33.0);   // los tres ya cruzaron
      M.door.open(false);
      await sleep(1.6);
      await talk('SARGENTO', 'Pasen. Despacio. Acá adentro están a salvo.', 3000);
      sgt.setExpression('neutral'); [fede, benja, laura].forEach((n) => n.setExpression('neutral'));
      // ---- 2 · se revela el atrio y caminan hacia adentro ----
      shot([23.5, 1.7, 3.0], [6, 4.6, 0], 52, 4.2);
      const walk = go;
      walk(sgt, 14.5, -2.8, 1.25); walk(fede, 16.2, -3.6, 1.2); walk(laura, 16.2, -1.9, 1.2); walk(benja, 17.4, -2.7, 1.15);
      await talk('SARGENTO', 'Esto era el centro comercial Plaza Central. Hoy es el refugio.', 3400);
      shot([14, 1.9, 4.6], [-6, 6.5, 0], 58, 6.5);
      await talk('SARGENTO', 'Cuatro pisos. Más de setecientas personas.', 2800);
      await talk('SARGENTO', 'Y las luces no se apagan. Nunca.', 2600);
      // ---- 3 · el agua y la ración ----
      shot([17.5, 1.5, -0.2], [10.6, 1.5, -4.3], 46, 3.2);
      walk(sgt, 9.4, -2.9); walk(fede, 10.4, -3.6, 1.1); walk(laura, 10.4, -1.9, 1.1); walk(benja, 11.0, -2.8, 1.05);
      await sleep(3.6);
      await talk('VOLUNTARIA', 'Agua y una ración por persona. Después pasan por el registro.', 3600);
      benja.setExpression('happy'); await talk('BENJA', '¿Hay chocolate?', 1900, -2.8);
      volu.setExpression('happy'); await talk('VOLUNTARIA', 'Hoy hay sopa. Mañana, quién sabe.', 2800);
      volu.setExpression('neutral'); benja.setExpression('neutral');
      // ---- 4 · la grúa: los cuatro pisos ----
      walk(medica, 5.8, -4.6, 1.4);
      shot([8, 1.6, -9.4], [-18, 5.5, 0], 62, 3.0);
      await talk('SARGENTO', 'Planta baja: comida y registro.', 2400);
      shot([2, 6.8, -7.6], [-26, 9.2, 0], 60, 3.2);
      await talk('SARGENTO', 'Primer piso: dormitorios. Segundo: los médicos.', 3200);
      shot([-4, 14.6, -7.2], [-27, 12, -1], 58, 3.4);
      await talk('SARGENTO', 'Y arriba, la radio y los generadores.', 2900);
      shot([4.5, 1.5, -9.6], [10.5, 1.5, -2.8], 48, 3.0);
      await talk('LAURA', 'Fede… todo esto se ve bien.', 2400, 1.35);
      await talk('FEDE', 'Demasiado bien.', 1700);
      await talk('LAURA', 'Callate. Es por Benja.', 2000);
      // ---- 5 · la médica se lleva al nene; la única regla ----
      medica.say('Soy la doctora Paz. Al nene lo reviso ahora mismo.', 3400); await sleep(3.8);
      await talk('LAURA', 'Voy con él.', 1600);
      await talk('FEDE', 'Yo los alcanzo. Primero el registro.', 2600);
      shot([14.5, 1.7, -6.6], [-14, 8.5, 0], 50, 7.0);
      await talk('SARGENTO', 'Una sola regla: de noche, nadie sale de la luz.', 3600);
      await sleep(2.6);
      // ---- 6 · Fede toma el control (v149): recorre el refugio hasta reencontrarse con Laura y Benja ----
      await exploreMall({ M, W, FY, MX, MZ, fede, benja, laura, medica, sgt, volu, extras });
      fade(1, 2.6); await sleep(3.0);
      S.cam = null;
    }
