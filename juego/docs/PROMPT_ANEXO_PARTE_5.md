# Prompt para continuar · Anexo «Plaza de las Américas» · PARTE 5 de 7

Pegá esto en el chat junto con el zip `cielo-rojo-3d-v175-parte4.zip`:

---
Sigo con el anexo «Plaza de las Américas» del capítulo 2 (zip adjunto: v175, partes 1 a 4 hechas). Ahora hacé la **PARTE 5 de 7: la zona de comidas (food court)**, sin rehacer lo anterior.

**Estado actual (leer `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`, secciones v172 a v175):**
- Rotonda de 33 m con domo, 2 niveles altos en anillo (y = 4,6 y 9,2), escaleras eléctricas, 2 ascensores y 2 puentes. 5 bocas: entrada a 0° y alas a 45°, 135°, 225°, 315°.
- Corredor perimetral de 10 m (lados norte, oeste y sur; `ANEXO.Q = 45,3`, `SW = 10`, `HT = 7,2`; `ANEXO.circuito = { e: 50,3, i: 40,3, m: 31,8, l: 48,8 }`). Locales en los frentes interiores entre −25,5 y +25,5 m (`ANEXO.locales`), 3 anclas hacia afuera del anillo (norte y sur en u −23…−1, oeste en v −11…11) y 10 islas. La pared exterior norte y sur existe entre u = −1 y +50,3 (lado norte) y entre u = −1 y +50,3 (lado sur); afuera no hay nada: hay libres ~20 m más allá del anillo.
- Ayudas en `nxBase` (objeto `T`: `T.box`, `T.wall`, `T.sign`, `T.light` con tope `ANEXO.MAXL = 14`, hoy 14/14, `T.solid`, `T.npc`), `nxLocal`, `nxMueble` (bancas, materas, basureros, directorios), `nxIsla`, `nxPonLocal`. Mi fragmento `11_anexo_locales.js` no se toca.

**Qué quiero en la parte 5 (archivo nuevo `18_anexo_comidas.js`):**
1. Un salón de comidas grande (propuesta: unos 30 × 20 m hacia el norte del pasillo norte, u ≈ 5…35, v ≈ 50,3…70, abriendo un hueco en la pared exterior de `15_anexo_alas.js` como se hizo con las anclas; si ves un sitio mejor, justificalo).
2. Patio de mesas con sillas (mesas redondas y largas), 6 a 8 puestos de comida alrededor con mostrador y letrero (pizza, hamburguesas, sushi, pollo, café, postres, etc.), una zona de bandejas/basureros, baños señalizados y gente sentada.
3. Pasillo de 8 a 12 m al entrar; que siga pasando todo lo anterior (`prueba_anexo_alas.js` incluida: actualizar solo lo que cambie por el hueco nuevo). Luces: el tope está lleno; si hace falta subir `ANEXO.MAXL`, avisá cuánto, y usá paneles emisivos donde se pueda.

**Cómo entregarme el trabajo (siempre):** prueba nueva en `docs/herramientas/prueba_anexo_comidas.js`, que sigan pasando las pruebas del anexo (`rotonda`, `alas`, `niveles`, `locales`) y las del mall; actualizar `LEEME_CAPITULO.md` e `INDICE_FUNCIONES.txt`; decirme qué hiciste, lo que no pude ver en un navegador real, y darme el prompt de la parte 6 y los dos zips (proyecto completo y «solo_tocados»).
---
