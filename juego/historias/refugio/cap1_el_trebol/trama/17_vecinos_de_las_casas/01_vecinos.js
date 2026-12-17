// ═══ CAP 1 · TRAMA · vecinos_de_las_casas · 01/01 ═══ contiene: (gente que vive en las casas y tiendas explorables) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // v121 · Las personas de las casas y tiendas las anota el mundo en window.HOME_PEOPLE (mundo/15_callejon_y_tiendas/02_casas_y_tiendas_explorables.js).
    // Acá se crean como NPC normales: se les habla con [E] y repiten sus frases. No se mueven del lugar.
    (function homePeople() {
      (window.HOME_PEOPLE || []).forEach((o) => {
        try { const n = new NPC(G.scene, o); npcs.push(n); } catch (e) { console.error('Vecino de casa: error', o && o.name, e); }
      });
    })();
