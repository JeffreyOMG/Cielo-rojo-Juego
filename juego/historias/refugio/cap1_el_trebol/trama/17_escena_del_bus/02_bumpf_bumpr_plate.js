// ═══ CAP 1 · TRAMA · escena_del_bus · 02/05 ═══ contiene: ws, dsF, hl, tl, mr, arm, rt, bumpF ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
      const ws = Toon.box(2.3, 1.06, 0.06, 0x2a3b4d, 0.002); ws.position.set(0, 1.85, 4.56); part(ws);                // parabrisas
      [-0.55, 0.55].forEach((x, i) => { const wp = Toon.box(0.03, 0.75, 0.03, 0x0e0f10, 0); wp.position.set(x, 1.75, 4.6); wp.rotation.z = i ? 0.7 : -0.7; part(wp); });   // limpiaparabrisas
      const dsF = Toon.box(1.9, 0.3, 0.06, 0x0e0f10, 0.006); dsF.position.set(0, 2.62, 4.55); part(dsF);
      dec(tex(256, 64, (g, w, h) => { g.fillStyle = '#0e0f10'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffa526'; g.font = 'bold 46px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w / 2, h / 2 + 2); }), 1.7, 0.26, 0, 2.62, 4.59, 0, 1);   // letrero LED
      dec(tex(256, 96, (g, w, h) => { g.fillStyle = '#1f7a3a'; g.font = 'italic bold 80px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w / 2, h / 2); }), 0.9, 0.34, 0.35, 1.0, 4.505, 0, 1);               // logo frontal
      [-1, 1].forEach((sd) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.06), new THREE.MeshBasicMaterial({ color: 0xffe08a })); hl.position.set(sd * 0.95, 0.62, 4.53); part(hl, 1);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xff9a2a })); tl.position.set(sd * 1.2, 0.62, 4.53); part(tl, 1);
        const mr = Toon.box(0.14, 0.6, 0.24, BLKB, 0.01); mr.position.set(sd * 1.55, 2.0, 4.2); part(mr);         // espejos grandes
        const arm = Toon.box(0.3, 0.05, 0.05, BLKB, 0.002); arm.position.set(sd * 1.4, 2.25, 4.2); part(arm);
        const rt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.06), new THREE.MeshBasicMaterial({ color: 0xd62323 })); rt.position.set(sd * 1.15, 0.9, -4.53); part(rt, 1);   // luces traseras
      });
      const bumpF = Toon.box(2.7, 0.38, 0.34, BLKB, 0.02); bumpF.position.set(0, 0.42, 4.58); part(bumpF);
      const bumpR = Toon.box(2.7, 0.38, 0.34, BLKB, 0.02); bumpR.position.set(0, 0.42, -4.58); part(bumpR);
      const plate = (txt) => tex(256, 64, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8d8d2'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#ecece6'; g.font = 'bold 38px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); });
      dec(plate('BSP-742'), 0.55, 0.14, 0, 0.44, 4.76, 0, 1); dec(plate('BSP-742'), 0.55, 0.14, 0, 0.44, -4.76, Math.PI, 1);
      // atrás
      const rw = Toon.box(2.2, 0.7, 0.06, 0x2a3b4d, 0.004); rw.position.set(0, 1.95, -4.52); part(rw);
      dec(tex(256, 96, (g, w, h) => { g.fillStyle = '#1f7a3a'; g.font = 'italic bold 80px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BSU', w / 2, h / 2); }), 1.2, 0.45, 0, 1.0, -4.53, Math.PI, 1);
      // ruedas con llantas grises
      [[-1.3, 3], [1.3, 3], [-1.3, -2.8], [1.3, -2.8]].forEach(([x, z]) => {
        const w = Toon.make(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 14), 0x15171a, 0.02); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, z); part(w);
        const hc = Toon.make(new THREE.CylinderGeometry(0.3, 0.3, 0.37, 10), 0x9aa0a6, 0.008); hc.rotation.z = Math.PI / 2; hc.position.set(x, 0.55, z); part(hc);
      });
      bus.visible = false; G.scene.add(bus);

      // ---- llamas, humo, luz ----
      const flames = [];
      // sobre el bus (techo y frente roto)
      [[-11.6, 2.9, 163.2, 1.0, 'high'], [-8.6, 2.9, 163.0, 1.1, 'high'], [-5.8, 2.7, 163.2, 0.95, 'low'], [-12.9, 0.9, 163.0, 0.9, 'low']].forEach(([x, y, z, sc, d]) => flames.push(busFire(x, y, z, sc, d)));
      // muro de fuego que parte la avenida en dos (z 164.4, de x -3 a 13)
      [-3.0, 0.2, 3.4, 6.6, 9.8, 13.0].forEach((x, i) => flames.push(busFire(x, 0, 164.4 + ((i % 2) - 0.5) * 0.5, 1.15, 'low')));
      const shards = [];
      for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12 + (i % 3) * 0.06, 0.03, 0.12 + (i % 2) * 0.08), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.75 })); m.visible = false; G.scene.add(m); shards.push({ m, v: new THREE.Vector3() }); }
      const smoke = [];
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1e1e1e, transparent: true, opacity: 0.5, depthWrite: false }));
        m.visible = false; G.scene.add(m); smoke.push(m);
      }
      const light = new THREE.PointLight(0xff6a20, 0, 28, 2); light.position.set(WRECK.x, 3, WRECK.z); G.scene.add(light);
      const fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0, depthWrite: false }));
      const core = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0, depthWrite: false }));
      fireball.visible = core.visible = false; G.scene.add(fireball); G.scene.add(core);
