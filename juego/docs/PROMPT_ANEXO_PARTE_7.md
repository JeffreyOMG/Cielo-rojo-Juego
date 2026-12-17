# Prompt para continuar · Anexo «Plaza de las Américas» · PARTE 7 de 7 (la última)

Pegá esto en el chat junto con el zip `cielo-rojo-3d-v177-parte6.zip`:

---
Sigo con el anexo «Plaza de las Américas» del capítulo 2 (zip adjunto: v177, partes 1 a 6 hechas). Ahora hacé la **PARTE 7 de 7 (la última): cajeros, baños señalizados, más mobiliario y gente**, sin rehacer lo anterior.

**Estado actual (leer `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`, secciones v172 a v177):**
- Rotonda de 33 m con domo, 2 niveles altos en anillo (y = 4,6 y 9,2), escaleras eléctricas, 2 ascensores y 2 puentes; 5 bocas (entrada a 0° y alas a 45°, 135°, 225°, 315°).
- Corredor perimetral de 10 m (lados norte, oeste y sur; `ANEXO.Q = 45,3`, `ANEXO.circuito = { e: 50,3, i: 40,3, m: 31,8, l: 48,8 }`), 21 locales + 3 anclas + 10 islas, la zona de comidas al norte (u 0…35, v 50,3…70) con 2 baños (u 35,4…50,1), y el cine al sur (u 0…68, v −50,3 … −90) con 2 baños y 8 salas.
- Ya hay baños señalizados en la zona de comidas y en el cine (`nxBano`), y vendedores/dependientes en locales, islas, puestos y cine. Faltan: baños en el resto del anexo (pasillo oeste, rotonda), cajeros automáticos, más bancas/materas/papeleras/directorios, y gente que dé vida a los pasillos, la rotonda, los niveles 2 y 3 y las salas.
- Ayudas en `nxBase` (objeto `T`: `T.box`, `T.wall`, `T.rectWalls`, `T.sign`, `T.glass`, `T.solid`, `T.npc`, `T.light` con tope `ANEXO.MAXL = 14`, hoy 14/14: usá paneles emisivos), `nxMueble` (banca, matera, basurero, directorio, **cajero**, bano), `nxLocal`, `nxIsla`, `nxPuesto`, `nxBano(T, xc, w, d, tipo, vBase, lista)`. Mi fragmento `11_anexo_locales.js` no se toca. Datos en `ANEXO.locales`, `ANEXO.comidas`, `ANEXO.cine`, `ANEXO.niveles`.

**Qué quiero en la parte 7 (archivo nuevo `21_anexo_servicios.js`):**
1. Cajeros automáticos (`nxMueble(T, 'cajero', …)`) en la rotonda, los pasillos y el lobby del cine, con letrero «CAJEROS» y que no tapen el paso.
2. Baños señalizados en los lugares que faltan (por ejemplo el pasillo oeste) y letreros de orientación (directorios con el plano, flechas «baños», «comidas», «cine», «salidas»).
3. Más mobiliario: bancas, materas, papeleras, directorios y mesas de descanso en pasillos, alas y niveles 2 y 3; gente (NPC) repartida: guardias, clientes, familias, para que el anexo no se vea vacío (sin pasarse: cuidar los cuadros por segundo; el mundo del mall ya ronda los 9.300 objetos antes de fusionar).
4. Un repaso final: una prueba del anexo completo que lo recorra de punta a punta (entrada → rotonda → niveles → alas → pasillos → comidas → cine), y una lista honesta de lo que quede pendiente (conexión interior con el atrio del mall, locales en los niveles 2 y 3).

**Cómo entregarme el trabajo (siempre):** prueba nueva en `docs/herramientas/prueba_anexo_servicios.js` y una prueba de recorrido completo `docs/herramientas/prueba_anexo_completo.js`, que sigan pasando todas las del anexo (`rotonda`, `alas`, `niveles`, `locales`, `comidas`, `cine`) y las del mall; actualizar `LEEME_CAPITULO.md` e `INDICE_FUNCIONES.txt`; decirme qué hiciste, lo que no pude ver en un navegador real, y darme los dos zips (proyecto completo y «solo_tocados»). Como es la última parte, no hace falta prompt de continuación; sí una lista de pendientes.
---
