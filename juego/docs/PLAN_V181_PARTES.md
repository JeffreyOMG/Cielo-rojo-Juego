# Plan por partes · lo que faltaba del anexo «Plaza de las Américas» (v181 en adelante)

Cada parte se entrega con su zip (proyecto completo + «solo_tocados»), su prueba y la documentación al día. Se hacen en este orden:

| Parte | Versión | Qué | Estado |
|---|---|---|---|
| 8 | v181 | Conexión por dentro anexo ⇄ atrio (pasarela de 95 m a la rotonda NOROESTE) | **HECHA** |
| 9 | v182 | Locales en los niveles 2 y 3 de la rotonda del anexo | **HECHA** |
| 9b | v183 | Objetos con forma real en los locales de planta baja (ya no cajas) | **HECHA** |
| 9c | v184 | Las 5 rotondas del atrio en los pisos 1, 2 y 3 con el piso (porcelanato) del atrio | **HECHA** |
| 9d | v185 | Cambios del menú (hechos por Sebas) | **HECHA** |
| 10 | v186 | Cine con público, pantalla/proyección y gente sentada (cine y zona de comidas) | **HECHA** |
| 10b | v187 | Tienda ancla con interior en los pisos 1 a 3 de la manzana central de las rotondas | **HECHA** |
| 11 | v190 | Cajeros usables y baños en la rotonda (planta baja, niveles 2 y 3) | **HECHA** (sin ver en navegador) |
| 11b | v189 | Rendimiento: carga del mall 7 s → 2,8 s, colisión 18× más rápida, `prueba_misiones` arreglada (no se recortaron objetos: ver v189) | **HECHA** |

---
## PROMPT · PARTE 9 (v182) · Locales en los niveles 2 y 3 de la rotonda
Pegá esto junto con el zip `cielo-rojo-3d-v181.zip`:

Sigo con el anexo «Plaza de las Américas» (capítulo 2). Hacé la **PARTE 9: locales en los niveles 2 y 3 de la rotonda**, sin rehacer lo anterior (leé `LEEME_CAPITULO.md`, secciones v174, v175, v180 y v181).
- Hoy los niveles 2 y 3 (y = 4,6 y 9,2) de la rotonda son solo anillo, puentes, mirador, bancas y gente. Quiero locales sobre el muro exterior del anillo de cada nivel (misma lógica que `nxLocal`, con puerta al anillo, vitrina, letrero y muebles según el rubro), con rubros distintos a los de planta baja (por ejemplo: gimnasio, academia, clínica, banco, agencia de viajes, juguetería en el 2; electrónica, óptica, joyería, peluquería en el 3).
- Los locales no pueden tapar las escaleras eléctricas, los 2 ascensores, los 2 puentes ni el mirador; las bocas de las alas siguen libres. Colisión solo en su nivel (`y0`/`y1`), dependientes dentro de su local, y sin pasarse del tope de luces (`ANEXO.MAXL = 14`, hoy 14/14: paneles emisivos).
- Prueba nueva `docs/herramientas/prueba_anexo_locales_niveles.js`: se llega a pie a la puerta de cada local de los dos niveles desde las escaleras, el anillo y los puentes siguen recorribles, nadie dentro de un mueble. Siguen pasando las del anexo y las del mall.
- Entregá: qué hiciste, qué no pudiste ver en navegador, `LEEME_CAPITULO.md` e `INDICE_FUNCIONES.txt` al día, y los dos zips. Cerrá con el prompt de la parte 10.

---
## PROMPT · PARTE 10 (v183) · Cine con público, proyección y gente sentada
Pegá esto junto con el zip `cielo-rojo-3d-v182.zip`:

Sigo con el anexo (leé `LEEME_CAPITULO.md`, secciones v176, v177, v180 y v182). Hacé la **PARTE 10: vida en el cine y en la zona de comidas**.
- Salas del cine (8, escalonadas): pantalla con una imagen de proyección (textura emisiva de color, sin luces nuevas), haz de luz del proyector (malla translúcida barata) y público sentado en algunas butacas (no en todas, repartido, de espaldas a la pantalla). Gente sentada = pose sentada: bajar la altura del personaje a la butaca y plegar piernas si el motor de NPC lo permite; si no, usar el modelo simplificado «torso y cabeza sobre la butaca».
- Zona de comidas: comensales sentados en las mesas (2 a 4 por mesa en algunas mesas), con bandejas.
- Que no tapen el paso: se sigue llegando a la última fila por los pasillos laterales y centrales; los NPC sentados no tienen colisión propia pero sí la butaca.
- Cuidar los objetos: máximo +250 antes de fusionar; usar instancias o el fusionador del mall (`pm`) donde se pueda.
- Prueba nueva `docs/herramientas/prueba_anexo_vida.js` (público dentro de su fila y fuera de pasillos, cada sala tiene pantalla, mesas con comensales) y que sigan pasando `prueba_anexo_cine`, `prueba_anexo_comidas` y `prueba_anexo_completo`.
- Entregá lo mismo de siempre y cerrá con el prompt de la parte 11.

---
## PROMPT · PARTE 11 (v188) · Cajeros usables, baños en la rotonda y rendimiento
Pegá esto junto con el zip `cielo-rojo-3d-v187.zip`:

Sigo con el anexo. Hacé la **PARTE 11 (la última)**:
1. **Cajeros usables:** los 9 cajeros hoy son decorado. Que se puedan usar con la tecla de acción (como las demás interacciones del juego): un mensaje corto en pantalla («Sin servicio · sin energía en la red», o lo que encaje con la historia) y que no entregue nada ni rompa misiones. Revisá cómo hace otras interacciones el capítulo 2 y reutilizá ese mecanismo.
2. **Baños en la rotonda y en los niveles 2 y 3:** HOMBRES y MUJERES señalizados (reusar `nxBano`), sin tapar escaleras, ascensores ni puentes; actualizar el recuento de baños del anexo.
3. **Rendimiento:** (desde v184 el mundo del mall suma ~12.400 objetos y 10.205 colisiones antes de fusionar —las rotondas en 4 niveles y el cine con público sumaron ~3.900 objetos y ~4.250 colisiones, y es lo primero a recortar: interiores de los locales de arriba—; antes, desde v183: ~28.600 objetos antes de fusionar —v182: 11.600— por los objetos de los locales: ver LEEME_CAPITULO v183; desde v182 el mundo suma 5.720 colisiones, +574 por los locales de los niveles 2 y 3: mirá también esa cifra) el mundo del mall ronda los 14.600 objetos antes de fusionar. Medí cuántos objetos aporta cada pieza del anexo y de las galerías, y bajá lo que menos se note: luces emisivas pequeñas de los locales, adornos de las anclas, duplicados. Dejá un informe con antes/después. No quitar nada que cambie el recorrido.
4. **Pruebas:** revisar por qué `prueba_misiones` falla (falla igual desde v179: misiones en 0, «puede terminar: false») y, si es un arreglo chico y seguro, corregirlo; si no, dejarlo explicado. Prueba nueva `prueba_anexo_cajeros.js` y repaso completo de todas las pruebas del anexo y del mall.
5. Entregá la lista final de pendientes honesta (lo que siga sin hacerse) y los dos zips.
