// ═══ CAP 1 · TRAMA · tutorial_y_objetivos · 02/02 ═══ contiene: TAGS, tagEls, beam, nameTags, hide, el, dx ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ---- etiquetas con nombre sobre las personas clave + haz de luz hacia el objetivo ----
    const TAGS = { 'Lucho': ['#43c779', 'LUCHO · compañero'], 'Marta': ['#43c779', 'MARTA · cajera'], 'Doña Rosa': ['#c69aff', 'DOÑA ROSA · clienta'], 'Don Beto': ['#f2c230', 'DON BETO · encargado'] };
    const tagEls = {};
    Object.keys(TAGS).forEach(nm => { const d = document.createElement('div'); d.className = 'npcTag'; d.innerHTML = '<i style="background:' + TAGS[nm][0] + '"></i>' + TAGS[nm][1]; document.body.appendChild(d); tagEls[nm] = d; });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.38, depthTest: false, side: THREE.DoubleSide }));
    beam.renderOrder = 999; beam.visible = false; G.scene.add(beam);
    function nameTags(target) {
      const hide = phoneOpen || modal;
      Object.keys(tagEls).forEach(nm => {
        const el = tagEls[nm], n = npcByName(nm);
        if (hide || !n || !n.g.parent || n.frozen) { el.style.display = 'none'; return; }
        const dx = n.g.position.x - player.pos.x, dz = n.g.position.z - player.pos.z, d = Math.hypot(dx, dz);
        v3.set(n.g.position.x, 2.45, n.g.position.z).project(G.camera);
        if (d > 22 || d < 1.5 || v3.z > 1 || Math.abs(v3.x) > 1.02 || Math.abs(v3.y) > 1.02 || (target && target.npc && target.label.indexOf(TAGS[nm][1].split(' ')[0] + (nm === 'Doña Rosa' ? ' ROSA' : '')) === 0)) { el.style.display = 'none'; return; }
        el.style.display = 'block';
        el.style.left = ((v3.x * 0.5 + 0.5) * window.innerWidth) + 'px'; el.style.top = ((-v3.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      });
      beam.visible = false;                                 // sin haz de luz: solo el ▼ sobre el objetivo
    }


