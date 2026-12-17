# Prompt para continuar · Anexo «Plaza de las Américas» · PARTE 3 de 7

Pegá esto en el chat junto con el zip `cielo-rojo-3d-v173-parte2.zip`:

---
Sigo con el anexo «Plaza de las Américas» del capítulo 2 (zip adjunto: v173, partes 1 y 2 hechas). Ahora hacé la **PARTE 3 de 7: niveles, escaleras eléctricas, ascensores panorámicos y puentes**.

**Estado actual (leer `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`, secciones v172 y v173):**
- Rotonda de 33 m de radio con domo (cima a 25 m), 5 bocas (entrada a 0°, alas a 45°, 135°, 225°, 315°), anillo de columnas en r = 24, cielorraso del anillo a y = 14.
- Corredor perimetral de 10 m (lados norte, oeste y sur; `ANEXO.Q = 45,3`, `SW = 10`, `HT = 7,2`); alas de 12 m; esquinas en L (norte y este) y en T (oeste y sur). El lado este del perímetro no existe (lo cruza el corredor de entrada). Todo en `mundo/06_interior/08…15_anexo_*.js`.
- Ayudas en `nxBase` (objeto `T`: `T.box`, `T.wall`, `T.rectWalls`, `T.sign`, `T.light` con tope `ANEXO.MAXL = 14`, hoy 13/14, `T.solid`, `T.npc`). Mi fragmento `11_anexo_locales.js` (`nxLocal`, `nxManiqui`, `nxMueble`) no se toca.

**Qué quiero en la parte 3 (archivo nuevo `16_anexo_niveles.js`, sin rehacer lo anterior):**
1. 2 o 3 niveles: balcones en el anillo de la rotonda (r 24 a 33) a y = 4,6 y 9,2 (ya hay cielorraso a 14), con barandas (`solidY` con `y0`/`y1`) y colisión por nivel.
2. Escaleras eléctricas que suban y bajen (como `mallEscalera` / `mallPhysics`, con `floors.push({... ramp ...})` y `groundAt`), y ascensores panorámicos.
3. Puentes sobre el vacío central y, si entra, uno entre el ala norte y el ala este (que hoy no se conectan por dentro) y/o desde la terraza del mall.
4. Subir las luces con cuidado: si hace falta, subir `ANEXO.MAXL` y avisar cuánto.

**Cómo entregarme el trabajo (siempre):** prueba nueva en `docs/herramientas/prueba_anexo_niveles.js` (subir y bajar con la colisión real, barandas que frenan, sin caídas), que sigan pasando `prueba_anexo_rotonda.js`, `prueba_anexo_alas.js` y las del mall; actualizar `LEEME_CAPITULO.md` e `INDICE_FUNCIONES.txt`; decirme qué hiciste, lo que no pude ver en un navegador real, y darme el prompt de la parte 4 y los dos zips (proyecto completo y «solo_tocados»).
---
