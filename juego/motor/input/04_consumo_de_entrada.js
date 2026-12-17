// ═══ MOTOR · input · 04/04 ═══ contiene: held, isOn, consumePad, padOn, uiOwner, uiKey ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// v81 · CONSUMO CENTRALIZADO DE ENTRADA — una pulsación la atiende UNA sola capa.
// Mando: al abrir o cerrar el menú (o terminar de reasignar un botón) lo que esté apretado en ese instante queda «consumido»:
//        nadie lo ve (ni el menú ni el juego) hasta que se suelte. Todos los lectores del mando usan INPUT.padOn().
// Teclado: la capa dueña de la tecla se decide UNA vez, al empezar el evento (fase de captura de window); mientras el menú
//        esté abierto, los oyentes del juego (INPUT.uiKey(e)) ignoran esa tecla, aunque el propio menú se cierre durante el evento.
(() => {
  'use strict';
  const I = window.INPUT; if (!I) return;
  const held = new Set();                                         // botones del mando consumidos hasta que se suelten
  const isOn = (gp, i) => !!(gp && gp.buttons && gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  I.consumePad = () => { const gp = I.connectedPad(); if (!gp) return; gp.buttons.forEach((b, i) => { if (isOn(gp, i)) held.add(i); }); };
  I.padOn = (gp, i) => {                                          // ¿está apretado Y nadie lo consumió?
    if (i == null || i < 0) return false;
    if (!isOn(gp, i)) { held.delete(i); return false; }
    return !held.has(i);
  };
  (function prune() {                                             // un botón consumido se libera apenas se suelta
    requestAnimationFrame(prune);
    if (!held.size) return;
    const gp = I.connectedPad(); held.forEach((i) => { if (!isOn(gp, i)) held.delete(i); });
  })();

  const uiOwner = () => {
    const m = document.getElementById('menu'); if (m && !m.classList.contains('closed')) return 'menu';
    const n = document.getElementById('intro'); if (n && !n.hidden) return 'intro';
    return '';
  };
  window.addEventListener('keydown', (e) => { if (e.__ui === undefined) e.__ui = uiOwner(); }, true);
  I.uiKey = (e) => !!(e && (e.__ui !== undefined ? e.__ui : uiOwner()));
})();
