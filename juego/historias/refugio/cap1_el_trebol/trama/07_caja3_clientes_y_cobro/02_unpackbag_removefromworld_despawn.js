// ═══ CAP 1 · TRAMA · caja3_clientes_y_cobro · 02/03 ═══ contiene: unpackBag, items, T0, tStart, pulse, finish, frame, removeFromWorld ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function unpackBag(n, bag) {
      return new Promise((res) => {
        const items = SV.order.items.map((it, k) => {
          const m = Products.item(it[0], it[1]);
          m.userData.order = true; m.userData.price = it[2]; m.userData.label = it[1];
          m.userData.end = new THREE.Vector3(BELT_X0 + k * BELT_DX, 0.965 + m.userData.half, (k % 2 ? 0.12 : -0.12));
          m.userData.rotEnd = (k % 3 - 1) * 0.35;
          m.userData.from = new THREE.Vector3(); m.userData.go = false; m.userData.landed = false;
          m.visible = false; G.scene.add(m);
          return m;
        });
        SV.items = items;
        const T0 = 350, GAP = 520, FLY = 460;
        const tStart = performance.now();
        let pulse = 0, over = false;
        const finish = () => {
          if (over) return; over = true;
          if (bag.userData.simple) { if (bag.parent) bag.parent.remove(bag); }
          else if (n.arms && n.arms[1]) { n.arms[1].add(bag); bag.position.set(0, -0.83, 0.02); bag.scale.set(1, 0.45, 1); bag.rotation.set(0, 0, 0); }
          else { bag.visible = false; }
          n.carry = bag.userData.prevCarry || null;
          res();
        };
        const frame = (now) => {
          if (over) return;
          if (phase !== 'serve') { items.forEach((m) => { if (!m.userData.landed) m.visible = false; }); finish(); return; }
          const t = now - tStart;
          items.forEach((m, k) => {
            const u0 = m.userData, s0 = T0 + k * GAP;
            if (t < s0 || u0.landed) return;
            if (!u0.go) { u0.go = true; m.visible = true; bag.getWorldPosition(u0.from); if (bag.userData.simple) bag.visible = false; else u0.from.y += 0.35; pulse = 1; tone(300 + k * 55, .05, .04, 'triangle'); }
            const u = Math.min(1, (t - s0) / FLY), e = u * u * (3 - 2 * u);
            m.position.lerpVectors(u0.from, u0.end, e); m.position.y += Math.sin(Math.PI * u) * 0.3;
            m.scale.setScalar(0.6 + 0.4 * e); m.rotation.y = u0.rotEnd + (1 - u) * 2.4;
            if (u >= 1) {
              u0.landed = true; m.position.copy(u0.end); m.scale.setScalar(1); m.rotation.y = u0.rotEnd;
              world.items.push(m); tone(520, .05, .04, 'triangle');
            }
          });
          if (pulse > 0) { pulse = Math.max(0, pulse - 0.07); bag.scale.set(1 + 0.08 * pulse, 1 - 0.12 * pulse, 1 + 0.08 * pulse); }
          if (items.every((m) => m.userData.landed) && t > T0 + (items.length - 1) * GAP + FLY + 200) { finish(); return; }
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    }
    function removeFromWorld(m) {
      if (m.parent) m.parent.remove(m);
      const ix = world.items.indexOf(m); if (ix >= 0) world.items.splice(ix, 1);
    }
    function despawn(n) {
      setTimeout(() => { G.scene.remove(n.g); const ix = npcs.indexOf(n); if (ix >= 0) npcs.splice(ix, 1); }, 0);
    }

    // Fede pasa el producto que tiene en la mano por el escáner
    function tryScan() {
      const h = player.held;
      if (!h || !h.userData.order || SV.state !== 'scan' || !scanReach()) return false;
      player.R.remove(h); player.held = null;
      h.scale.set(1, 1, 1); h.rotation.set(0, Math.PI, 0);
      h.position.set(SCAN.x, 0.99 + h.userData.half, SCAN.z);
      G.scene.add(h);
      tone(1650, .09, .07, 'square'); setTimeout(() => tone(1650, .06, .05, 'square'), 120);
      player.rumble && player.rumble(60, 0.2);
      tick('rosa');
      SV.scanned++; SV.total += h.userData.price; SV.lines.push([h.userData.label, fmt(h.userData.price)]);
      const slot = SV.bagged.length; SV.bagged.push(h);
      setTimeout(() => { h.scale.set(1, 1, 1); h.position.set(2.0 + ((slot % 2) - 0.5) * 0.1, 1.26 + h.userData.half * 0.45, 0.15 + (slot > 1 ? 0.05 : -0.05)); h.rotation.set(0, (slot % 3 - 1) * 0.4, 0); }, 280);
      if (SV.scanned >= SV.order.items.length) {
        SV.state = 'charge';
        objectiveSet('Todo escaneado. Pulsá {interact} en tu puesto (caja 3) para COBRAR ' + fmt(SV.total) + '.');
        notify('Todo escaneado · TOTAL ' + fmt(SV.total), 3200);
      } else {
        if (window.SFX) SFX.scan(); notify('ESCANEADO · ' + h.userData.label + ' ' + fmt(h.userData.price), 1500);
      }
      scanHudRender(); screen3D();
      return true;
    }

    // ---- cobro (v46): zoom a la pantalla, un solo botón COBRAR (teclado, mouse, toque o mando) ----
    const Zoom = { k: 0, want: false, fov0: 70 };
    const ZP = { eye: new THREE.Vector3(1.19, 1.62, 0.56), look: new THREE.Vector3(1.5, 1.5, -0.3), fov: 52 };
    const _zq = new THREE.Quaternion(), _zq0 = new THREE.Quaternion(), _zm = new THREE.Matrix4(), _ze = new THREE.Euler(), _zb = new THREE.Vector3();
    _zm.lookAt(ZP.eye, ZP.look, new THREE.Vector3(0, 1, 0)); _zq.setFromRotationMatrix(_zm);
    const zoomCam = (dt, cam) => {          // zoom a la pantalla de la caja
      if (!Zoom.want && Zoom.k <= 0) return false;
      Zoom.k = clamp(Zoom.k + (Zoom.want ? 1 : -1) * dt * 2.2, 0, 1);
      if (Zoom.k <= 0 && !Zoom.want) { cam.fov = Zoom.fov0; cam.updateProjectionMatrix(); return false; }
      const e = Zoom.k * Zoom.k * (3 - 2 * Zoom.k);
      _zb.set(player.pos.x, 1.65, player.pos.z);
      _ze.set(player.pitch, player.yaw, 0, 'YXZ'); _zq0.setFromEuler(_ze);
      cam.position.lerpVectors(_zb, ZP.eye, e);
      cam.quaternion.copy(_zq0).slerp(_zq, e);
      cam.fov = Zoom.fov0 + (ZP.fov - Zoom.fov0) * e; cam.updateProjectionMatrix();
      return true;
    };
    window.CAM_ZOOM = (dt, cam) => raidCam(dt, cam) || zoomCam(dt, cam);   // lo llama player.update(): true = la cámara la maneja la historia
