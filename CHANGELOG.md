# Historial de versiones — Cielo Rojo 3D / REFUGIO YA

Version actual del juego: ver `juego/version.txt`. Cada numero de abajo es la version del JUEGO
(la que ves en el menu), no la version del paquete .exe (esa esta en `package.json`).

## v166 — Rendimiento Mall

v166 · Rendimiento del mall (cap. 2)
- Nuevo: historias/refugio/cap2_la_plaza/mundo/00_rendimiento/01_agrupar_estatico.js (StaticBatch: fusiona lo estático por material/color/zona + atlas de carteles).
- mall.show() esconde el exterior (carros/calles a 600+ m) y fusiona el mall. Puertas, llaves y hojas de vidrio quedan marcadas userData.dyn (no se fusionan).
- Nuevo: motor/npc/05_lejos_fusionado.js + bloque en motor/main/03_loop.js: NPC quietos a >15 m se dibujan fusionados (solo cap 2: n.farBake).
- Medido (llamadas de dibujo, peor vista del mall con NPC): 2504 -> 465. Diferencia visual con NPC lejanos fusionados: 0.0 %.
- Para depurar: window.REFUGIO_NOBATCH = true desactiva la fusión.

v167 · Distancia tipo juego (mall cap. 2)
- Niebla del mall más cercana: 50 -> 300 m (antes 70 -> 420). Lo lejano se difumina hacia el color de la niebla.
- El «detalle» (carteles, muebles, adornos < 2.4 m) se esconde a más de 150 m (world.detailDist); todo bloque más lejos que la niebla se esconde.

v168 · Tarima de la Plaza de las Flores: disco liso cafe -> tablones de madera con vetas, borde oscuro y aro claro.

v169 · Locales con vida: foco colgado, alfombras, carteles, ropa tendida, mochilas, faroles, suero/monitores, cajas, plantas, pizarra de trueque. Ala oeste: gente en 1 de cada 2 locales (antes 1 de cada 3). Todo estatico (se funde en StaticBatch).

v170 · MISIONES del mall (cap. 2): 3 principales (fiebre de Benja, luz para el refugio, la otra voz) + 4 favores (Rosa, don Aurelio, cocinero, Mariela/Julian). Para cerrar el capitulo: las 3 principales + 2 favores. Nuevo: trama/04_decision/06_misiones_del_refugio.js · prueba: node docs/herramientas/prueba_misiones.js · DATA.rooms en el mundo.

v171 · EL APAGON (acto II del mall): al cerrar las misiones, Laura recibe a Fede y se corta la luz (world.blackout). Entran Sombras (persiguen en atrio/explanada, la linterna de frente las encandila, no entran a luces rojas, si te alcanzan te llevan a la ultima luz segura). Hay que salir a la explanada, juntar 3 bidones, cargar y arrancar el camion generador (3 tirones, olas de sombras) y volver con el sargento (confiesa: el refugio es un cebo). Nuevo: trama/04_decision/07_el_apagon.js · API world.blackout en 07_cierre. Prueba: node docs/herramientas/prueba_misiones.js

## v191 — Plaza Grande

v191 · ENTRADA OESTE (anexo «Plaza de las Américas» pegado al atrio, según el plano del cliente)
====================================================================================================
PEDIDO: unir la rotonda con la Plaza Central, todo conectado y relleno, sin espacios; metro afuera. Plano de referencia: «ENTRADA OESTE» de 24 m, «ANEXO +15 m AL ESTE · PEGADO AL ATRIO», «NUEVO · GALERÍA SUROESTE», pasarelas de 12 m.

QUÉ CAMBIÓ
- ANEXO: cx −349 → −275 (+74 m hacia el atrio). El cine (u 68) llega a x −207.
- SALÓN «ENTRADA OESTE» (13_anexo_entrada.js): 24 m de ancho (z ±12), de la rotonda (x ≈ −245) al muro oeste del atrio (x −170). Piso único de baldosa, techo continuo (la losa de la terraza + una losa igual hasta la rotonda), 12 columnas, vidrio en los dos costados, palmeras, bancas, materas, directorios, letreros y gente. Detrás del vidrio, césped (relleno).
- PORTAL en el muro oeste del atrio (planta baja, z ±8, alto 7,4 m, marco de latón): MALL.PORTAL en 01_mall_cuatro_pisos.js, colisión en 02_mall_recorrible.js. Detrás queda la Plaza de las Flores del atrio.
- Se quitaron: fachada, corredor abovedado, plaza exterior con bahías, y el volumen macizo bajo la terraza (04_terraza_oeste.js).
- GALERÍA SUROESTE (28_galeria_suroeste.js, NUEVA): 100 × 44 m, solo planta baja, techo a 5 m (el puente de la terraza pasa por encima). x −204 … −104, z −62 … −17,3 + vestíbulo. 3 jardineras de 60 m, 10 locales (MODA CASUAL, DEPORTES, FARMACIA, BELLEZA, ACCESORIOS al norte; ZAPATERÍA, TIENDA INFANTIL, HOGAR, LIBRERÍA, ÓPTICA al sur). Entradas: abertura de 14 m en el vidrio sur del salón, vano de la pasarela del anexo y puerta de 12 m al parqueadero.
- PASARELAS cortas (23_anexo_conexion.js, vuelve): ~20 m del pasillo norte del anexo a NOROESTE y del pasillo sur a la Galería Suroeste (vanos de 8 m en las tapas este).
- PARQUEADERO corrido 16 m al este (x −202 … −122) para no chocar con el cine; puente sin apoyos (cruza sobre el techo de la galería).
- METRO y AVENIDA OESTE al EXTERIOR (07_exterior_bogota.js): avenida en x −374 (antes −234; estaba comentada y no se dibujaba) y viaducto/estación en x −400 (al oeste del anexo, que llega a x ≈ −341). Las avenidas norte y sur arrancan en la avenida oeste.
- Mapa del mall (08_mapa_del_mall.js): dibuja salón, Galería Suroeste, pasarelas, avenida y metro nuevos.

NO HECHO (pendiente): pegar entre sí las galerías-rotonda del atrio (siguen unidas por pasarelas de v179).

PRUEBAS
- Nueva: docs/herramientas/prueba_anexo_plaza.js (recorrido atrio ⇄ rotonda ⇄ galería suroeste ⇄ pasarelas ⇄ parqueadero con la colisión real; piso a ras; bordes; metro y avenida). Reemplaza a prueba_anexo_conexion.js.
- Actualizadas: prueba_anexo_alas, prueba_anexo_rotonda, prueba_anexo_completo, prueba_rotondas, prueba_rotondas_niveles.

ACTUALIZACIÓN v191b
- ENTRADA OESTE = PASILLO GRANDE INTERIOR con 11 LOCALES (13_anexo_entrada.js): se quitaron los vidrios y el césped de atrás; paredes macizas a los dos lados, 6 locales al norte (JUGUETERÍA ARCO IRIS, CAFÉ DEL SALÓN, HELADOS LUNA, LIBRERÍA LA ESQUINA, JOYERÍA ORO, MODA URBANA) y 5 al sur (ZAPATERÍA ANDINA, TECNOPLAZA, DROGUERÍA SALUD, ÓPTICA VISTA, CELULARES YA), columnas delante de los locales y calle central libre de 20 m.
- MAPA (08_mapa_del_mall.js): relleno beige («todo relleno, sin espacios negros»), borde verde, calles, árboles, metro rojo, rótulos de entradas con flecha (ESTE, PRINCIPAL, OESTE, PARQUEADERO), locales de la Galería Suroeste y del pasillo; los pisos 1, 2 y 3 llevan el mismo relleno y entorno (más tenue).
- PENDIENTE: ENTRADA NORTE (x2) y parqueadero subterráneo de autos (existen en el plano, no en el 3D).

ACTUALIZACIÓN v191c · MISIONES: «dónde ir» y que funcionen
- GUÍA DE OBJETIVO en pantalla (06_misiones_del_refugio.js, 07_el_apagon.js): debajo del objetivo aparecen hasta 3 líneas «↗ 32 m · ▲ sube al piso 2 · antipiréticos · FARMACIA» con flecha relativa a hacia dónde mira el jugador, distancia, si hay que subir/bajar de piso y qué hay que hacer. Se actualiza 4 veces por segundo. Cubre las 3 misiones principales (fiebre de Benja, luz, la otra voz), los 4 favores (primero lo que ya está en curso y, si no hay, quién ofrece cada favor), el cierre con Laura y todo el apagón (salida, bidones, camión generador y cuerda, sargento). Los objetos que ya se agarraron o aún no aparecen no se guían.
- La prueba prueba_misiones.js: reintenta el camión/sargento si una Sombra agarra al jugador justo en un tirón de la cuerda (antes fallaba ~1 de cada 2 corridas por azar, también en la versión anterior) y exige que la guía aparezca en al menos el 60 % de los pasos (hoy 43 de 44).
- Las misiones no usan la geometría del anexo (viven en el atrio y sus pisos), así que el movimiento del anexo no las afecta.

## v192 — Entradas Norte

v192 · ENTRADAS NORTE (las 2 del plano del cliente)
====================================================
PEDIDO: las dos entradas del norte del plano no existían en el 3D. (Orden elegido: Entradas Norte → parqueadero subterráneo → pisos de arriba del anexo.)

QUÉ SE HIZO
- ENTRADA NORTE 1 (en el centro del tramo norte de GALERÍA NORTE, x −112) y ENTRADA NORTE 2 (GALERÍA NORESTE, x −32). Nuevo archivo mundo/06_interior/29_entrada_norte.js (nxEntradaNorte).
- Cada una: la hilera de locales del extremo norte de la rotonda se abre 8 m en el centro (túnel z 70…76) → vestíbulo de 20 × 14 m (z 76…90, techo a 6,4 m, 6 luminarias emisivas) → fachada norte de vidrio con parteluces y un vano de 8 m con dos puertas de vidrio y dintel de latón.
- Las puertas están SELLADAS (cadenas + letrero «CERRADO POR SEGURIDAD · NO SALIR») y llevan colisión: igual que el resto del mall, no se sale a la avenida. Ya no hay torres de la ciudad tapando la fachada.
- Afuera (se ve, no se llega): pretil con el letrero grande «ENTRADA NORTE n», acera, marquesina de 2 columnas, 7 bolardos amarillos y 2 jardineras.
- Adentro: 2 bancas, 4 materas, directorio, cajero ([E] funciona, se suma a G.data.cajeros), una guardia (NPC) que explica por qué está cerrada, rótulo colgante hacia el pasillo, franja de piso del color de la galería.
- Solo planta baja: en los pisos 1 a 3 la hilera de locales de arriba sigue cerrada.
- 07_exterior_bogota.js: las torres del perfil de la ciudad al norte se omiten cerca de las 2 entradas (se siguen consumiendo los rnd() para no mover las demás).
- 21_mall_galerias.js: NORTE y NORESTE llevan entN (1 y 2); holeOf abre la hilera en i = 4; nxGaleria llama a nxEntradaNorte y guarda rec.entrada.
- MAPA (08_mapa_del_mall.js): túnel + vestíbulo dibujados, rótulos «ENTRADA NORTE 1/2» con flecha roja entrando, sin árboles delante.
- Efecto colateral: NORTE pierde 1 local (hoy 8) y NORESTE 2 (hoy 8) en planta baja, por el túnel.

PRUEBAS
- Nueva: docs/herramientas/prueba_entradas_norte.js → TODO OK (2 entradas, desde el atrio se llega a la boca del túnel, túnel y vestíbulo se caminan, paredes y vidrio frenan, las puertas sellan, ningún local tapa el túnel, guardia y cajero).
- prueba_rotondas.js: la prueba de «sellado» ahora admite el túnel y el vestíbulo (pero sigue fallando si algo se escapa pasando las puertas) → TODO OK.
- Siguen en TODO OK: anexo_plaza, anexo_completo, anexo_servicios, anexo_cajeros, anexo_vida, anexo_rotonda, anexo_alas, anexo_niveles, rotondas_niveles, rejilla_colisiones, misiones.
- prueba_mall_recorrible.js: 1 falla («las 6 canchas… 5/6»), IGUAL en v191 (no es de esta versión).
- prueba_agrupar_estatico.js: saltada (falta three en este entorno).

NO VISTO
- No se vio renderizado en un navegador: solo mapa (dibujado a imagen) y pruebas con la colisión real. Conviene recorrerlas: Atrio → GALERÍA NORTE / NORESTE → fuente del extremo norte → túnel → vestíbulo.

PENDIENTE
- Parqueadero subterráneo de autos (siguiente).
- Pisos de arriba del anexo (después, por partes y midiendo FPS).
- Si prefieres que las Entradas Norte SÍ den a la avenida, hay que quitar el sello de las puertas (T.solid del vano en 29_entrada_norte.js) y decidir qué hay afuera (la prueba de «sellado» ya lo contempla).

## v193 — Sotano

v193 · PARQUEADERO SUBTERRÁNEO (sótano) — plano del cliente
============================================================
QUÉ SE HIZO
- Sótano 1 bajo la Galería Suroeste: x −203,2 … −105,2 · z −59 … −25,9 · piso a y = −4,6 · losa del techo a −0,3. Archivo nuevo mundo/06_interior/30_sotano.js (SOTANO, sotanoRestar, sotanoTilePlane, nxSotano).
- 2 escaleras desde el pasillo central de la galería (z −37 … −33,8): ESCALERA OESTE (arriba en x −191,8, baja hacia el oeste) y ESCALERA ESTE (arriba en x −121, baja hacia el este). 9,2 m de largo, pendiente 0,5, 20 peldaños, pasamanos de latón, rótulo «PARQUEADERO ▾ SÓTANO 1» colgado arriba y rótulo de «ESCALERA … · GALERÍA» abajo.
  La parte alta (6,4 m) tiene pared a los dos lados y tapa en el extremo de abajo (no se cae al hueco desde la galería); la parte baja (2,8 m) queda bajo la losa con los costados abiertos para salir a la vía.
- Adentro: piso pintado (una sola textura: asfalto, 4 hileras de bahías A/B/C/D numeradas, flechas de la vía), 18 columnas con franja amarilla y negra, ~40 carros estacionados (con colisión), 24 luminarias emisivas (sin luces puntuales), rótulos «SÓTANO 1 · PARQUEADERO», aviso de altura máxima y un vigilante (NPC) que explica que la rampa de carros está tapada.
- Galería Suroeste: la baldosa deja los huecos de las escaleras (28_galeria_suroeste.js).
- MOTOR: groundAt (02_mall_recorrible.js) entiende pisos con sub:'ramp' (parte alta de la escalera: siempre vale y manda sobre y = 0) y sub:'deep' (piso del sótano y parte baja: solo valen si ya estás abajo, y < −1). Así arriba nadie se hunde por la losa y abajo no hay suelo falso en y = 0.
- Todas las colisiones del sótano llevan y0/y1 propios: no frenan en la planta baja, y las de la planta baja (jardineras, locales) no frenan abajo.
- MAPA (planta baja): las 2 escaleras en amarillo con su rótulo y la etiqueta «PARQUEADERO SUBTERRÁNEO · SÓTANO 1».

PRUEBAS
- Nueva: docs/herramientas/prueba_sotano.js → TODO OK (baja y sube por las dos escaleras con la física real, sale por el costado abierto, recorre la vía por debajo de las jardineras, arriba el piso sigue a y = 0, frenan las paredes laterales, la tapa, los muros, una columna y un carro, 65 colisiones con altura propia).
- Siguen en TODO OK: entradas_norte, rotondas, anexo_plaza, anexo_completo, anexo_servicios, anexo_cajeros, rejilla_colisiones, misiones (y anexo_alas / anexo_rotonda / anexo_niveles / rotondas_niveles de la v192, sin cambios en lo que tocan).
- prueba_mall_recorrible.js: la misma falla de v191 («las 6 canchas», 5/6); no es de esta versión.

NO VISTO
- No se vio en un navegador. Pendiente mirar: que el hueco de la baldosa y de la losa coincidan, el paso de la escalera (el piso cambia de golpe al salir por el costado: hasta 1,4 m, suavizado por el motor), y la oscuridad del sótano (solo luz ambiente + paneles emisivos).

PENDIENTE
- Pisos de arriba del anexo (alas, pasillos y locales de planta baja: 200 locales, 338 muebles, 100 NPC, 11.176 colisiones en todo el mall). Se recomienda hacerlo por partes (un ala primero, medir FPS).
- Rampa de carros desde la avenida (hoy el sótano se entra solo por las escaleras).

## v194 — Los Del Sotano

v194 · LOS DEL SÓTANO — misión opcional (sobrevivientes escondidos, «la otra voz»)
- Nuevo: trama/04_decision/09_los_del_sotano.js (createBasementAct).
- Cambios mínimos: 06_misiones_del_refugio.js (2 ganchos), 05_explorar_el_mall.js (3 líneas + diálogo de Laura).
- Se abre cuando termina «La otra voz». Escuchar barricada → llave del candado (cerca del vigilante) → abrir → conversación con Marta, Tomás, Lucía y don Gilberto.
- Opcional: no afecta MISIONES x/7 ni el cierre. Sin luces nuevas. Barricada de ~30 cajas (no se funden).
- Prueba: docs/herramientas/prueba_misiones.js (incluye el sótano) y prueba_sotano.js: OK.
- NO se vio en navegador. Mirar: que la barricada quede pegada al muro oeste sin atravesar carros, que los 4 NPC se vean bien en la oscuridad, y el texto de la guía.
- Posibles siguientes pasos: que los sobrevivientes suban al refugio, rampa de carros, o una escena de Sombras en el sótano.

## v195 — Sotano Parte2

v195 · Los del sótano, parte 2: confrontar al sargento; los 4 sobrevivientes suben a la Galería Suroeste. Opcional. Prueba: prueba_misiones.js OK. Sin ver en navegador.

## v196 — Sombras Galeria

v196 · Los del sótano, parte 3: 2 Sombras en la galería amenazan a los sobrevivientes; alumbrar 3 veces con [E]. Opcional, sin castigo. prueba_misiones.js OK. Sin ver en navegador.

## v197 — Rampa

v197 · Rampa de carros del sótano a la avenida sur (mundo/06_interior/30_sotano.js). Pruebas OK. Sin ver en navegador; la rampa no sale en el mapa.

## v198 — Sobrevivientes Final

v198 · Los del sótano, parte 4: los sobrevivientes se refugian bajo la luz roja en el apagón y Marta aparece en el final (gancho: la radio volvió a hablar). Prueba: prueba_misiones.js OK. Sin ver en navegador.

## v199 — Locales Propios

v199 · Locales propios: los 53 locales «genéricos» del mall (todos con el mismo cuarto: mostrador + cajas) ahora tienen interior propio según su nombre.
  Cuartos nuevos: MODA, ZAPATERÍA, JUGUETES, HELADOS, LIBRERÍA, ÓPTICA, CELULARES, CAFÉ DEL ATRIO, DEPORTES, BANCO, CINE (taquilla, dulcería, lobby), GIMNASIO, BOLERA, HOGAR Y DECO, TIENDA DE CONVENIENCIA, LAVANDERÍA, BODEGA y TALLER.
  Se dejaron igual los que ya estaban completos (dormitorios, enfermería, laboratorio, farmacia, radio, generadores, depósitos, cine/arcade/comidas/hiper/tecno temáticos del ala oeste, y todo el anexo «Plaza de las Américas»).
  Sigue siendo kind 'shop' para el código (gente, misiones y pruebas no cambian); solo cambia el amoblado. Los puntos de fusibles, cobijas, latas y batería (TALLER, LAVANDERÍA, BODEGA) quedan libres.
  Archivos: mundo/06_interior/31_mall_locales_propios.js (nuevo) y 02_mall_recorrible.js (llama a mallLookRoom).
  Pruebas: prueba_misiones OK · prueba_puesto_de_control OK · prueba_mall_recorrible igual que v198 (solo falla «las 6 canchas», que ya fallaba) · recorrido de los 52 locales: puerta, vecino y puntos de misión alcanzables. Sin ver en navegador.

## v200 — Alfombra

v200 · Alfombra de los cuartos (dormitorios, enfermería/oficinas y demás 'cots', 'desk', 'beds'): estaba a 0,8–1,8 m del piso por argumentos cambiados en 02_mall_recorrible.js (lado y altura). Ahora queda en el piso, delante de las camas/escritorios (lado ≈ −1, altura 0,05, fondo 1,4), sin colisión.
  Pruebas: prueba_misiones OK · prueba_mall_recorrible igual que v198 (solo «las 6 canchas», que ya fallaba) · recorrido de los locales sin problemas. Sin ver en navegador.

## v201 — Puntos De Mision

v201 · PUNTOS DE MISIÓN (ver dónde está cada cosa)
Base: v198 + los cambios de v199 (locales propios) y v200 (alfombra).

1) Puntos en pantalla (06_misiones_del_refugio.js)
   · Rombo ◆ amarillo sobre el objetivo principal y rombos celestes sobre los 2 siguientes (los mismos 3 de la GUÍA). Se ven por encima de paredes y pisos.
   · Si el objetivo queda fuera de la vista (o detrás), una flecha ➤ en el borde de la pantalla apunta hacia dónde girar. Cada punto muestra nombre, distancia y «▲ sube / ▼ baja al piso X».
   · Tecla H (o el botón «PUNTOS» bajo la guía) prende y apaga los puntos; queda guardado en el navegador.
   · Se ocultan solos con el mapa abierto, en pausa y en escenas.
2) Objetos de misión más visibles
   · Haz de luz de 3,2 m (antes 1,6 m, muy fino) + haz ancho tenue + aro pulsante en el piso + halo más grande.
3) Gente con la que hay que hablar
   · Rombo dorado 3D flotando sobre la cabeza del NPC que es objetivo (sigue a la persona si se mueve).
4) Mapa (08_mapa_del_mall.js, 05_explorar_el_mall.js)
   · ◆ numerado (1-3) pulsante en el lugar exacto del objetivo, con su nombre; marca ◆ en la pestaña del piso donde hay objetivos; «◆ Misión» en la leyenda.
5) Prueba: docs/herramientas/prueba_misiones.js (mock ampliado: RingGeometry, OctahedronGeometry, matrices de cámara) → 7/7 misiones + sótano, sin errores, guía OK.

## v202 — Optimizacion Puntos

v202 · OPTIMIZACIÓN de los puntos de misión (sin cambios visibles)
· Puntos en pantalla: el texto, la clase, el icono y la rotación solo se escriben en el DOM cuando cambian; la posición, solo si se movió más de 0,5 px. Sin Set ni funciones nuevas por fotograma.
· Rombos de los NPC: se apagan con un sello de fotograma en vez de recorrer un Set; anillos de objetos: solo los visibles, con bucle for.
· Mapa: la lista de ◆ se reutiliza y el transform solo se recalcula si cambió el zoom o los puntos (antes: querySelectorAll + setAttribute en cada fotograma).
· Prueba prueba_misiones.js: 7/7 + sótano, sin errores, guía OK.

## v203 — Punto Registro

v203 · el primer paso (anotarse en el REGISTRO) también lleva punto ◆, flecha y entrada en la guía/mapa (antes la guía no mostraba nada hasta registrarse).

## v204 — Pulido Misiones

v204 · PULIDO DE MISIONES (06_misiones_del_refugio.js)
1) Ritmo: cada línea de diálogo dura lo necesario para leerse (≈24 caracteres/seg, mínimo el tiempo original, tope 7,5 s). Las largas del sargento, Laura y Rosa ya no desaparecen antes de poder leerlas.
2) Variedad: al terminar su misión, la doctora Paz, el sargento, Rosa, don Aurelio, el cocinero, Mariela y Julián dicen 1 de 3 frases (antes repetían siempre la misma).
3) Pistas que suben de nivel: si vuelves por 3.ª vez a un NPC sin avanzar (fiebre, luz, radio, peluche, cobijas, latas, carta), añade «Si te perdés, abrí el mapa (M): los puntos amarillos marcan dónde está».
4) Aviso único la primera vez que aparecen los puntos: «Los puntos amarillos marcan tu objetivo · H los oculta · M abre el mapa».
No se tocó la dificultad de los objetos ni el orden de las misiones. prueba_misiones.js: 7/7 + sótano, sin errores, guía OK.

## v205 — Puntos Mando

v205 · el botón Vista (8) del mando prende/apaga los puntos de misión (como H en teclado y el botón PUNTOS en el celular). prueba_misiones.js: sin errores, guía OK.

## v206 — Optimizar Mall

v206 · OPTIMIZAR EL MALL (menos llamadas de dibujo, mismo aspecto)
Medido con docs/herramientas/medir_llamadas_mall.js (three.js real, sin GPU; 300 vistas al azar en las 4 plantas, con el recorte por distancia del motor):
  llamadas de dibujo por vista  p50 653 → 466 (-29 %) · p90 1036 → 701 (-32 %) · máx 1409 → 934 (-34 %). Bloques fusionados 1977 → 1280. Triángulos totales iguales (1.901k).
Cambios (todos en StaticBatch, activados solo para el mall con opciones; el resto y la prueba bit a bit de la v188 no cambian):
 1) toon2: los Toon lisos de DOBLE CARA pasan a color por vértice (material clonado con side = DoubleSide). Antes cada color era un bloque aparte: 329 → 126 bloques.
 2) cellT 24×28×9,4 m: los vidrios (mismo material, mezcla independiente del orden) se agrupan en zonas el doble de grandes.
 3) atlasBig: los carteles del atlas (≈2.000 triángulos en todo el mall) usan zonas de 72×80×18,8 m → la mitad de dibujos sin costo de triángulos.
Archivos: mundo/00_rendimiento/01_agrupar_estatico.js, mundo/07_cierre/01_horizonte_animacion_y_api.js (llamada a StaticBatch.run con opciones), docs/herramientas/medir_llamadas_mall.js (nuevo).
Pruebas: agrupar_estatico TODO OK · mall_interior OK · misiones sin errores · mall_recorrible igual que antes (sus «fallas» ya existían).
No medido: FPS reales en GPU y aspecto en pantalla (el navegador sin pantalla se cayó por memoria). Si ves vidrios o carteles con mezcla rara, desactiva con { toon2:false, atlasBig:false, cellT:null } en la llamada de 01_horizonte_animacion_y_api.js.

## v207 — Bloques Chicos

v207 · OPTIMIZAR EL MALL (2.ª pasada): bloques chicos
Nuevo en StaticBatch (opts.mergeSmall, solo para el mall): los bloques OPACOS con menos de 3.000 triángulos se juntan con los de la misma clave (material · página de atlas) de las zonas vecinas, en zonas 2×2×2 más grandes. Lo que pesa ahí es la llamada de dibujo, no los triángulos. Los bloques grandes siguen en zona fina (buen recorte por frustum); los vidrios no se tocan (orden de mezcla).
Medido (docs/herramientas/medir_llamadas_mall.js, three.js real, 300 vistas, recorte del motor): llamadas por vista p50 466 → 346 · p90 701 → 492 · máx 934 → 644. Bloques 1280 → 851.
Acumulado desde la v205: p50 653 → 346 (-47 %) · p90 1036 → 492 (-52 %) · máx 1409 → 644 (-54 %).
Probado: agrupar_estatico TODO OK · mall_interior OK · misiones sin errores. Umbrales probados: 1.000 (368/525/693), 3.000 (346/492/644, elegido), 10.000 (336/475/616 pero más triángulos por vista).
Para apagarlo: quitar mergeSmall de la llamada a StaticBatch.run en mundo/07_cierre/01_horizonte_animacion_y_api.js.
