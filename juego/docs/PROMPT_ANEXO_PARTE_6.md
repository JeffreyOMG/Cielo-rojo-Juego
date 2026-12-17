# Prompt para continuar · Anexo «Plaza de las Américas» · PARTE 6 de 7

Pegá esto en el chat junto con el zip `cielo-rojo-3d-v176-parte5.zip`:

---
Sigo con el anexo «Plaza de las Américas» del capítulo 2 (zip adjunto: v176, partes 1 a 5 hechas). Ahora hacé la **PARTE 6 de 7: el cine** (lobby, control de boletos y 6 a 8 salas escalonadas), sin rehacer lo anterior.

**Estado actual (leer `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`, secciones v172 a v176):**
- Rotonda de 33 m con domo, 2 niveles altos en anillo (y = 4,6 y 9,2), escaleras eléctricas, 2 ascensores y 2 puentes. 5 bocas: entrada a 0° y alas a 45°, 135°, 225°, 315°.
- Corredor perimetral de 10 m (lados norte, oeste y sur; `ANEXO.Q = 45,3`, `SW = 10`, `HT = 7,2`; `ANEXO.circuito = { e: 50,3, i: 40,3, m: 31,8, l: 48,8 }`). 21 locales en los frentes interiores, 3 anclas hacia afuera (norte y sur en u −23…−1, oeste en v −11…11), 10 islas, y la zona de comidas con 2 baños al norte (u 0…50,1, v 50,3…70).
- **Espacio libre para el cine:** al sur del pasillo sur, entre u = 0 y u = 50,3 y hacia v = −50,3 … −110 no hay nada (la pared exterior sur existe entre u = −1 y +50,3; el ancla sur ocupa u −23…−1 hasta v = −66,3). Propuesta: lobby de unos 35 × 14 m abierto al pasillo sur (abriendo un hueco en esa pared en `15_anexo_alas.js`, como se hizo con la zona de comidas) y detrás las salas; si ves un sitio mejor, justificalo. El mundo permite coordenadas z hasta ±700 desde el mall.
- Ayudas en `nxBase` (objeto `T`: `T.box`, `T.wall`, `T.rectWalls`, `T.sign`, `T.glass`, `T.solid`, `T.npc`, `T.light` con tope `ANEXO.MAXL = 14`, hoy 14/14: usá paneles emisivos), `nxLocal`, `nxMueble` (incluye `cajero`), `nxPuesto`, `nxMesaRedonda`, `nxBano`. Escalones/rampas: `floors.push({ …, ramp: { axis, a, b, ya, yb } })` (ver `16_anexo_niveles.js`). Mi fragmento `11_anexo_locales.js` no se toca.

**Qué quiero en la parte 6 (archivos nuevos `19_anexo_cine.js` y, si hace falta, `20_anexo_cine_salas.js`):**
1. Lobby del cine con boletería (mostradores, pantallas con la cartelera), dulcería (canchita, bebidas), control de boletos con barandas/cintas que obliguen a pasar por la puerta, y baños.
2. De 6 a 8 salas con asientos escalonados (gradas con colisión y `groundAt` por escalón: rampas o peldaños), pantalla, pasillos laterales con escalera, puerta con cortina y letrero de sala; cada sala con su número y su película.
3. El cine debe poder recorrerse de punta a punta; que siga pasando todo lo anterior (actualizar solo lo que cambie por el hueco nuevo en la pared sur). Si hace falta más luz, subir `ANEXO.MAXL` y avisar cuánto.

**Cómo entregarme el trabajo (siempre):** prueba nueva en `docs/herramientas/prueba_anexo_cine.js`, que sigan pasando las pruebas del anexo (`rotonda`, `alas`, `niveles`, `locales`, `comidas`) y las del mall; actualizar `LEEME_CAPITULO.md` e `INDICE_FUNCIONES.txt`; decirme qué hiciste, lo que no pude ver en un navegador real, y darme el prompt de la parte 7 y los dos zips (proyecto completo y «solo_tocados»).
---
