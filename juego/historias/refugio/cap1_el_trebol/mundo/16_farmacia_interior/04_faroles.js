// ═══ CAP 1 · MUNDO · farmacia_interior · 04/04 ═══ contiene: barrel, lampBulb, alleyLight, bulb2, light2 ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
        const barrel = Toon.make(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), 0x2f6fd6, 0.025); barrel.position.set(3.0, 0.48, 30.5); scene.add(barrel); solid(2.65, 3.35, 30.15, 30.85);
        [[3.3, 27.6], [3.0, 28.0], [6.9, 38.0]].forEach(([x, z]) => { const bag = Toon.make(new THREE.SphereGeometry(0.32, 10, 8), 0x1d1f23, 0.02); bag.position.set(x, 0.3, z); bag.scale.y = 0.85; scene.add(bag); solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3); });   // v95: bolsas con colisión
        [[5.0, 22.8, 1.6, 0.7], [4.4, 30.5, 1.2, 0.6], [5.8, 36.0, 1.4, 0.7]].forEach(([x, z, w, d]) => { const pd = new THREE.Mesh(new THREE.PlaneGeometry(w, d), decal(new THREE.MeshBasicMaterial({ color: 0x2c3036, transparent: true, opacity: 0.55 }))); pd.rotation.x = -Math.PI / 2; pd.position.set(x, 0.01, z); scene.add(pd); });
        // faroles: sobre la puerta y a mitad del callejón
        box(0.34, 0.22, 0.3, 0x2a2d33, AXC, 2.85, RZ1 + 0.3, { t: 0.012 });
        const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); lampBulb.position.set(AXC, 2.68, RZ1 + 0.3); scene.add(lampBulb);
        const alleyLight = new THREE.PointLight(0xffd9a0, 1.5, 12, 2); alleyLight.position.set(AXC, 2.5, RZ1 + 0.9); scene.add(alleyLight); Lighting.halo(AXC, 2.68, RZ1 + 0.3, { color: 0xffd9a0, size: 3.2, power: 0.55, flick: 'lamp', tag: 'farol' });
        box(0.3, 0.22, 0.3, 0x2a2d33, AX0 + 0.2, 3.2, 31, { t: 0.012 });
        const bulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); bulb2.position.set(AX0 + 0.38, 3.0, 31); scene.add(bulb2);
        const light2 = new THREE.PointLight(0xffd9a0, 1.3, 12, 2); light2.position.set(AX0 + 0.9, 3.0, 31); scene.add(light2); Lighting.halo(AX0 + 0.38, 3.0, 31, { color: 0xffd9a0, size: 3.2, power: 0.55, flick: 'lamp', tag: 'farol' });
        label('CALLEJÓN · PROHIBIDO ESTACIONAR', 3.4, 0.5, '#f2c230', '#111', 38, AX0 + 0.06, 3.3, 28.5, Math.PI / 2);
      })();

