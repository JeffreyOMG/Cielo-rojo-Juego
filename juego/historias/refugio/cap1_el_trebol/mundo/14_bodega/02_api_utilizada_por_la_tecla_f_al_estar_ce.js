// ═══ CAP 1 · MUNDO · bodega · 02/03 ═══ contiene: topRail, lp, bh, backBar, backCol, backDoor, crateCols, mkCrates ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      // API utilizada por la tecla F al estar cerca del interruptor.
      // v95: la luz se puede encender SIEMPRE (también después del corte de luz); al encender parpadea como un fluorescente.
      window.WAREHOUSE_SWITCH = { x: -1.7, z: 11.75, light: wLights[0], lever: switchLever, on: false, _t: [],
        apply(v) { Lighting.setHalosOn('bodega', v); const sc = Math.max(0.3, Math.min(1.5, (Lighting.ambK || 0.78) / 0.78));   // v105: sigue AJUSTES > ILUMINACIÓN
          wLights.forEach((l) => { l.intensity = v ? BOD.luz * sc : 0; });
          const c = v ? Math.min(0.85, BOD.techoOn * sc) : BOD.techoOff; bcMat.color.setRGB(c, c * 0.99, c * 0.95);
          lampGlows.forEach((g) => g.material.color.setHex(v ? 0xffe7a8 : 0x343434)); panelMatW.color.setHex(v ? 0xffffff : 0x343434); },
        set(v) {
          v = !!v;
          if (v && window.__POWER_OUT) { this.lever.rotation.x = 0.2; this._t.push(setTimeout(() => { this.lever.rotation.x = 0.55; }, 140)); return; }   // v100: sin corriente la palanca sube y baja, pero la luz no enciende
          this._t.forEach(clearTimeout); this._t = []; this.on = v;
          this.lever.rotation.x = v ? -0.55 : 0.55;
          swLed.material.color.setHex(v ? 0x37e66a : 0xff3b30); swHalo.material.color.setHex(v ? 0x37e66a : 0xff3b30);
          if (!v) { this.apply(false); return; }
          [0, 1, 0, 1, 1].forEach((s, i) => this._t.push(setTimeout(() => this.apply(!!s && this.on), i * 70)));   // parpadeo al encender
        },
        setPower(v) { swLed.material.color.setHex(v ? (this.on ? 0x37e66a : 0xff3b30) : 0x2a0d0b); swHalo.material.opacity = v ? 0.28 : 0; },   // v100: sin corriente el LED del interruptor también se apaga
        toggle() { this.set(!this.on); }
      };
      // v157 · la luz de la bodega ya está PRENDIDA al empezar (antes estaba apagada y al entrar la pantalla se oscurecía hasta encontrar el interruptor).
      //   Solo se apaga con el corte de luz de la historia (05_3_golpes…) o si el jugador la apaga. Sin parpadeo inicial: se aplica directo.
      { const w0 = window.WAREHOUSE_SWITCH; w0.on = true; w0.lever.rotation.x = -0.55; swLed.material.color.setHex(0x37e66a); swHalo.material.color.setHex(0x37e66a); try { w0.apply(true); } catch (e) {} }
      Lighting.onChange(() => { const w = window.WAREHOUSE_SWITCH; if (w && w.on) w.apply(true); });   // v105: si el jugador cambia la luz en AJUSTES con la bodega encendida, se actualiza al instante
      lightSpots.forEach(([x, z]) => {
        const lp = Toon.box(1.8, 0.06, 0.5, 0xffffff, 0.03);
        lp.material = panelMatW; lp.position.set(x, RH - 0.03, z - 0.9);
        scene.add(lp);
      });
      label('BODEGA\nMERCADERÍA DE RESERVA', 4.2, 0.9, '#2b3a67', '#f2c230', 56, -2.2, 2.85, RZ1 - 0.13, Math.PI);
      label('PEDIDOS\nYERBA x40\nLECHE x60\nACEITE x24', 1.0, 1.1, '#fff6a8', '#d42a2a', 40, RX - 0.13, 2.95, 13.2, -Math.PI / 2);
      label('PROHIBIDO\nFUMAR', 1.0, 0.7, '#d42a2a', '#fff', 44, -RX + 0.13, 2.95, 13.2, Math.PI / 2);

      // ---------- puerta trasera al callejón (bisagra a la derecha, se abre hacia adentro) ----------
      [BDX0 - 0.05, BDX1 + 0.05].forEach((x) => box(0.12, 2.3, 0.5, 0x3a3f4a, x, 1.15, RZ1, { t: 0.015 }));   // v78: jambas 1 cm proud (no coplanares con la pared)
      const bh = new THREE.Group(); bh.position.set(BDX1, 0, RZ1); scene.add(bh);
      box(1.48, 2.22, 0.1, 0x6b7380, -0.8, 1.13, 0, { parent: bh, t: 0.015 });   // v90: 1 cm menos de ancho a cada lado (antes el canto pisaba la jamba derecha y titilaba)
      box(0.06, 0.5, 0.16, 0x9aa0a8, -1.4, 1.05, 0, { parent: bh, t: 0.01 });
      [0.35, 1.1, 1.85].forEach((y) => box(0.08, 0.14, 0.14, 0x555b66, -0.02, y, 0, { parent: bh, t: 0.008 }));
      const backBar = Toon.box(1.95, 0.12, 0.08, 0xb0261f, 0.015);        // barra de seguridad (visible solo al trabarse)
      backBar.position.set(-0.78, 1.05, -0.13); backBar.visible = false; bh.add(backBar);
      const backCol = { minX: BDX0, maxX: BDX1, minZ: RZ1 - 0.1, maxZ: RZ1 + 0.1 };
      colliders.push(backCol);
      const backDoor = { g: bh, x: (BDX0 + BDX1) / 2, z: RZ1, open: false, ang: 0, col: backCol, name: 'la puerta del callejón', locked: true,   // v101: tapada con cajas desde el principio
        get lockMsg() { return colliders.indexOf(mainBlkCol) >= 0 ? 'Esa puerta da al callejón y está tapada con cajas. No se puede abrir.' : 'Está trabada con la barra. Esa puerta da al callejón y no se toca.'; },
        lock(v) { const tapada = colliders.indexOf(mainBlkCol) >= 0; this.locked = !!v || tapada; backBar.visible = !!v && !tapada; if (this.locked && this.open) toggleDoor(this); } };
      doors.push(backDoor);
      label('SALIDA DE\nEMERGENCIA', 1.3, 0.55, '#1f8f4e', '#fff', 44, (BDX0 + BDX1) / 2, 2.78, RZ1 - 0.13, Math.PI);
      label('SOLO PERSONAL\nDESCARGA · CALLEJÓN', 1.6, 0.55, '#2b3a67', '#f2c230', 40, (BDX0 + BDX1) / 2, 2.78, RZ1 + 0.13, 0);

      // ---------- v48: barricada de cajas en la salida principal + puerta de servicio oculta ----------
      const crateCols = [0xb98a4e, 0xa87a40, 0xc89a5a];
      const mkCrates = (cx, cz, rows, cols, layers) => {
        const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g); const cs = [];
        for (let l = 0; l < layers; l++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols - l; c++) {
          const m = Toon.box(0.82, 0.62, 0.7, crateCols[(l + r + c) % 3], 0.02);
          m.position.set((c - (cols - 1 - l) / 2) * 0.92, 0.31 + l * 0.68, (r - (rows - 1) / 2) * 0.8);   // v90: más separación entre cajas (los contornos se pisaban y se veían «pixelados»)
          m.rotation.y = (((l * 7 + r * 3 + c) % 5) - 2) * 0.03; g.add(m); cs.push(m);
        }
        return { g, cs };
      };
      const mainBlk = mkCrates(5.0, 20.55, 1, 3, 3);   // v101: la pila de cajas ya está puesta desde el principio
      mainBlk.cs.forEach((m) => { m.userData.home = m.position.clone(); m.userData.rot0 = m.rotation.y; });   // v104: posición original (para volver a tapar la puerta sin cajas desparramadas)
      const mainBlkCol = { minX: 3.8, maxX: 6.2, minZ: 19.95, maxZ: 21.0 }; colliders.push(mainBlkCol);
      const hidFill = Toon.box(HX1 - HX0, 2.2, 0.2, WALLC, 0.03); hidFill.position.set((HX0 + HX1) / 2, 1.1, RZ1); scene.add(hidFill);   // v50: hueco extra cerrado, hay UNA sola salida
      window.BODEGA_FX = {
        blockMain(v) { mainBlk.g.visible = !!v; if (v) mainBlk.cs.forEach((m) => { if (m.userData.home) { m.position.copy(m.userData.home); m.rotation.y = m.userData.rot0; } m.scale.setScalar(1); m.visible = true; }); backDoor.locked = !!v || backBar.visible; const i = colliders.indexOf(mainBlkCol); if (v && i < 0) colliders.push(mainBlkCol); if (!v && i >= 0) colliders.splice(i, 1); },
        reveal() {   // las cajas ceden y la puerta del callejón queda libre
          const i = colliders.indexOf(mainBlkCol); if (i >= 0) colliders.splice(i, 1); backDoor.locked = backBar.visible;
          const t0 = performance.now(), cs = mainBlk.cs, from = cs.map((m) => m.position.clone());
          cs.forEach((m) => { m.userData.vx = (Math.random() - 0.5) * 2.6; m.userData.vz = -(0.9 + Math.random() * 1.2); m.userData.r = (Math.random() - 0.5) * 2; });
          const step = () => { const t = Math.min(1, (performance.now() - t0) / 900);
            cs.forEach((m, k) => { m.position.x = from[k].x + m.userData.vx * t; m.position.z = from[k].z + m.userData.vz * t; m.position.y = Math.max(0.31, from[k].y * (1 - t)); m.rotation.y += m.userData.r * 0.03; });
            if (t < 1) requestAnimationFrame(step);
            else setTimeout(() => {   // v104: las cajas caídas se achican y desaparecen (antes quedaban tiradas sin colisión y Fede/la cámara las atravesaban)
              const s0 = performance.now();
              const shrink = () => { const u = Math.min(1, (performance.now() - s0) / 400); cs.forEach((m) => m.scale.setScalar(1 - u)); if (u < 1) requestAnimationFrame(shrink); else cs.forEach((m) => { m.visible = false; m.scale.setScalar(1); }); };
              shrink();
            }, 500);
          };
          step();
        }
      };

      // cartones de reserva
      const CARTS = [['YERBA', '#3aa84a'], ['LECHE', '#2f6fd6'], ['ACEITE', '#e0a800'], ['FIDEOS', '#d94a4a'],
        ['ARROZ', '#8b4fc7'], ['CEREAL', '#f28c28'], ['GASEOSA', '#d42a2a'], ['JUGO', '#1fa8a0']];
      const kraft = Toon.mat(0xc9985a);
