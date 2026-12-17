# Prompt para continuar · Anexo «Plaza de las Américas» · PARTE 4 de 7

Pegá esto en el chat junto con el zip `cielo-rojo-3d-v174-parte3.zip`:

---
Sigo con el anexo «Plaza de las Américas» del capítulo 2 (zip adjunto: v174, partes 1 a 3 hechas). Ahora hacé la **PARTE 4 de 7: los locales** (3 anclas, locales medianos, pequeños e islas), sin rehacer lo anterior.

**Estado actual (leer `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`, secciones v172, v173 y v174):**
- Rotonda de 33 m de radio con domo, 2 niveles altos en anillo (nivel 2 a y = 4,6 y nivel 3 a y = 9,2), torre de escaleras eléctricas y 2 ascensores en la rotonda, 2 puentes. 5 bocas: entrada a 0° y alas a 45°, 135°, 225° y 315°.
- Alas diagonales de 12 m que desembocan en un corredor perimetral de 10 m (lados norte, oeste y sur; `ANEXO.Q = 45,3`, `SW = 10`, `HT = 7,2`; esquinas en L al norte y este, en T al oeste y sur; el lado este no existe). Paredes interiores rectas (v = ±40,3 y u = −40,3) y exteriores (v = ±50,3, u = −50,3). Entre la rotonda y esas paredes hay un bloque macizo de ~7 m sin entrada.
- Ayudas en `nxBase` (objeto `T`: `T.box`, `T.wall`, `T.sign`, `T.light` con tope `ANEXO.MAXL = 14`, hoy 13/14, `T.solid`, `T.npc`). Mi fragmento `11_anexo_locales.js` (`nxLocal`, `nxManiqui`, `nxMueble`) está guardado tal cual: usalo.

**Qué quiero en la parte 4 (archivo nuevo `17_anexo_locales_alas.js`):**
1. 3 tiendas ancla (grandes) con frente a la rotonda o a los pasillos, y locales medianos y pequeños a lo largo de las alas y del corredor perimetral (frentes con vitrina y letrero), más islas/quioscos en los pasillos.
2. Con `nxLocal`, rubros variados, cada local con su letrero y gente (dependientes) como en el resto del mall; paredes diagonales de las alas resueltas con módulos alineados.
3. Dejar libre el paso de 8 a 12 m en alas y pasillos (no romper el circuito: seguir pasando `prueba_anexo_alas.js`). Si hace falta más luz, subir `ANEXO.MAXL` y avisar cuánto.

**Cómo entregarme el trabajo (siempre):** prueba nueva en `docs/herramientas/prueba_anexo_locales.js`, que sigan pasando `prueba_anexo_rotonda.js`, `prueba_anexo_alas.js`, `prueba_anexo_niveles.js` y las del mall; actualizar `LEEME_CAPITULO.md` e `INDICE_FUNCIONES.txt`; decirme qué hiciste, lo que no pude ver en un navegador real, y darme el prompt de la parte 5 y los dos zips (proyecto completo y «solo_tocados»).
---
