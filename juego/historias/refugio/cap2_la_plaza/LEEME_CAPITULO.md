# Capítulo 2 · «La Plaza» (prueba v139)

## Cómo probarlo
1. Copiá el contenido de esta carpeta encima de tu proyecto (mismas rutas) y abrí `JUGAR_REFUGIO_YA.bat` (arma `dist/` solo).
2. Menú → JUGAR → partida → **historia** (ya no hay pantalla de capítulos). Entra solo al capítulo que toca.
   - Si todavía no terminaste el cap. 1, entra al 1. Al llegar a la escena final del carro, el cap. 1 queda completado y la próxima vez entra al **cap. 2**.
   - Para probar el cap. 2 directo: abrí `capitulo2.html` (o `http://localhost:8000/capitulo2.html`) → JUGAR → partida → historia.
3. Cada tarjeta de partida y de historia muestra «Historia completada X %».

## Qué pasa en el capítulo (≈ 2,5 min)
Sigue dentro de la camioneta, asiento del acompañante, de noche con cielo rojo.
1. Avenida muerta, poca nafta (luz de reserva). Primera sombra quieta en la vereda.
2. Un grupo de sombras junto a un carro incendiado; todas giran la cabeza.
3. Una sombra cruza justo adelante: el carro frena, se queda mirándolos y sigue.
4. La radio: un refugio en la Plaza Central con luz, agua y médicos… y **otra voz** que pide no ir. Se corta.
5. Cruce: al frente la plaza iluminada con reflectores, a la derecha la autopista al puente (oscura, con fuegos). 
6. **DECISIÓN** (se puede mirar alrededor con ratón/stick): `E`/`A` = ir a la plaza · `N`/`B` = salir de la ciudad. Termina ahí: pantalla de fin con «CONTINUARÁ…».

## Archivos nuevos
- `historias/refugio/cap2_la_plaza/{mundo,trama,personajes}/…` (misma división en fragmentos que el cap. 1).
- `capitulo2.html`: misma página que `index.html` pero carga el mundo y la trama del cap. 2. **No hay motor nuevo**: usa el de siempre.
  Reutiliza `Characters.makeShadow` (la Sombra) del cap. 1 y reemplaza `Characters.spawn` (`personajes/01_reparto.js`).

## Archivos del motor/menú tocados
- `motor/menu/01_…`: capítulo 2 «La Plaza» (ready), fases del cap. 2, finales `plaza`/`salir`, `PHASE_ORDER` (para el %).
- `motor/menu/04_…`: ya no hay pantalla de capítulos. `nextChapter()` elige el que toca; `storyPct()` calcula el %.
- `motor/menu/05_…`: `launch` cambia de página si el capítulo es otro (index.html ↔ capitulo2.html); el cap. 1 se marca completado al llegar a `busEnd`; pantalla de fin del cap. 2.
- `index.html`: sin el paso «3 · Capítulo», `?v=139`.

## Cómo se calcula el %
(capítulos completados + avance del capítulo actual) / capítulos jugables (hoy 2). Avance del cap. 1 = fase de la historia; del cap. 2 = `window.STORY_PROGRESS`.

## Límites (honestos)
- **No se vio en un navegador** (en mi entorno no hay WebGL). Probado: sintaxis, `World.build` real con three r128 en Node (~0,9 s, ~4.000 objetos), el guion completo con tiempo simulado hasta la decisión y los dos finales, y la prueba del menú que ya existía (`prueba_menu_guardado.js`, pasa).
- Sin verificar a ojo: proporciones/colores de la plaza y los edificios, brillo de reflectores y haces, volumen de la estática de radio, rendimiento en tu PC (hay 10–15 luces puntuales; el pool de v137 usa 8).
- Al cambiar de capítulo desde `index.html` se cambia de página y vuelve a la lista de historias (un clic más: el navegador exige un gesto para capturar el ratón).
- El cap. 1 queda «completado» al llegar a la escena del carro (antes nunca se marcaba).

## v146 · Final «ir a la plaza»: puesto de control
Ya no termina en un fundido directo: la camioneta entra a la plaza, el ejército la frena (`trama/04_decision/03_puesto_de_control.js`), hay que **confiar** (E / A) y bajar con las manos arriba, los soldados comprueban que son humanos y se abre la barrera. Termina igual (pantalla de fin «plaza»). Prueba: `node docs/herramientas/prueba_puesto_de_control.js`.

## v147 · El refugio por dentro
Tras el puesto de control entran a un mall de 4 pisos (`mundo/06_interior`) y el sargento les presenta el refugio (`trama/04_decision/04_el_refugio_por_dentro.js`). Referencias: fotos del centro comercial con arcos de ladrillo, atrio con palmeras y jardineras moradas.


## v149 · El mall se recorre (control libre después de la presentación)
Al terminar la presentación del sargento, Fede toma el control (fundido a negro → aparece en la planta baja mirando al atrio) y puede recorrer el refugio.
- **Pisos y escaleras:** planta baja + 3 pisos por las 3 escaleras eléctricas (zigzag, rampas reales), descansos y galerías con barandas (no se cae al atrio). `world.groundAt`/`floors` ahora existen en el cap. 2.
- **Locales (64):** 42 abiertos con cuarto amueblado (dormitorios, enfermería, laboratorio, radio, generadores, depósitos, comercios viejos…), 4 mostradores de planta baja (REGISTRO, AGUA, COMEDOR ×2: se ve adentro, no se entra), 6 con **puerta con llave**, 2 con **guardia** en la puerta (AISLAMIENTO, SOLO PERSONAL), 10 con **cortina baja**. Recorrible ≈ 75 % entrando + 6 % viendo por el mostrador.
- **Llaves** (se agarran con [E], abren las puertas del mismo color): A azul (OBJETOS PERDIDOS, planta baja) → LABORATORIO y FARMACIA (piso 2) · B verde (mostrador de INFORMACIÓN, planta baja) → DEPÓSITO (piso 3) · C roja (adentro del DEPÓSITO) → GENERADORES, MANDO y un local del norte (piso 3).
- **Gente:** ~33 personas en los cuartos (refugiados, enfermeros, operador de radio…) + las de la escena; se les habla con [E]. Laura, Benja y la doctora Paz quedan en la ENFERMERÍA (piso 2, primer local del sur).
- **Objetivo:** anotarse en REGISTRO (planta baja, fondo izquierda) y encontrar a Laura y Benja. Hablar con Laura (ya registrado) cierra el capítulo con el mismo fundido y «FIN DEL CAPÍTULO 2». Se puede explorar todo el tiempo que se quiera antes.
- Los soldados de la entrada no dejan salir («nadie sale de noche»).
- Archivos: `mundo/06_interior/02_mall_recorrible.js` (nuevo), `01_mall_cuatro_pisos.js` (muros/locales delegados al nuevo), `mundo/07_cierre/…api.js` (floors/groundAt/toggleDoor), `trama/04_decision/05_explorar_el_mall.js` (nuevo) y `04_el_refugio_por_dentro.js` (llama a `exploreMall`), `trama/05_bucle/…` (`S.explore`).
- Pruebas: `node docs/herramientas/prueba_mall_recorrible.js` (Fede simulado con la colisión real: escaleras, puertas con llave, paredes, barandas) y `prueba_puesto_de_control.js` (trama completa hasta el final, con exploración simulada).
- **No visto en navegador** (sin WebGL acá). A ajustar a ojo: luz de los cuartos (PointLight 0,5–0,75), alturas de puertas/vidrieras, textos y rendimiento (~33 NPC extra; se ocultan a más de 42 m).


## v150 · El mall, el triple de grande (y el centro más grande)
Referencia: un mall real por dentro = atrio amplio y luminoso, varios pisos con galerías, escaleras eléctricas, plazoleta de comidas, quioscos, bancas y plantas.
- **Largo ×3:** de 68 m a **204 m** (x de −170 a +34). La entrada (este), el puesto de control y toda la escena del sargento **quedan donde estaban**: lo nuevo es un **ala oeste** de 136 m. Hay **25 locales por lado y piso (200 en total, antes 64)**. Los 8 locales de v149 (llaves A/B/C, REGISTRO, enfermería, DEPÓSITO, guardias) siguen idénticos, solo que ahora están al este de todo.
- **Atrio más ancho:** de 16 a **24 m** (`VZ` 8 → 12, `WZ` 12,6 → 16,6). Las galerías, barandas, jardineras, locales y pilares se corren solos. Para que la escena no se rompa, `MALL.zm(z)` corre la z de todo lo que estaba bajo las galerías (`W()` y `shot()` ya lo usan).
- **PLAZA CENTRAL (x = −68, el centro del mall):** mosaico circular, **fuente** con 6 palmeras en jardineras, **plazoleta de comidas** (16 mesas con taburetes en dos bloques), 4 quioscos (SOPA CALIENTE, PAN Y CAFÉ, RACIONES NIÑOS, PUNTO DE ENCUENTRO), cartel colgante «PLAZA CENTRAL» y luces propias.
- **Ala oeste:** 17 locales más por lado y piso: dormitorios, familias, niños, duchas, baños, lavandería, talleres, bodegas y negocios viejos (casi un tercio con cortina baja). Sin llaves ni guardias. Hay bancas y macetas a lo largo de los costados.
- **2 núcleos de escaleras eléctricas:** el de v149 (cerca de la entrada, x −34 a 0) y uno nuevo en el ala oeste (x −130 a −96), con descansos y barandas (el borde oeste de los descansos ahora tiene baranda, antes era la pared del fondo).
- **Cabeceras cerradas:** tapas de media luna en los dos extremos de la bóveda (con el atrio más ancho se habría visto el cielo por encima).
- **Rendimiento:** los materiales de los locales se comparten por color; jardineras, mesas y bancas se funden en pocos dibujos. Los cuartos del ala oeste llevan luz propia solo 1 de cada 4 y gente 1 de cada 3 (~55 personas en total, antes 33).
- Archivos: `mundo/06_interior/01_…` y `02_…` (`mallPlaza` nuevo, `mallLandings/mallOnLanding/mallSegs` nuevos), `trama/04_decision/04_…` (`shot` usa `M.zm`) y `05_…` (REGISTRO y posiciones de galería con `WZ`/`VZ`/`DZ`).
- Pruebas: `node docs/herramientas/prueba_mall_recorrible.js` (ahora con ala oeste, plaza, fuente, 2.º núcleo, baranda del borde oeste y pared del fondo; **26 comprobaciones, todas OK** con la colisión real). `prueba_puesto_de_control.js` tiene el mall simulado actualizado a las medidas nuevas.
- **No visto en navegador** (sin WebGL acá). A ajustar a ojo: proporciones de la plaza y de la fuente, altura del cartel colgante, brillo de las luces nuevas y, sobre todo, **rendimiento en tu PC** (hay ~99 luces puntuales en el mall, antes 64; si baja los FPS, se puede dejar luz solo en 1 de cada 8 cuartos del ala oeste: línea `(g + k) % 4 === 0` en `02_mall_recorrible.js`).



## v151 · El mall con la identidad del documento (megacentro bogotano)
- **Suelo** crema/beige con junta fina y **senderos de adoquín gris oscuro**; **paredes** blancas/crema; **barandas** de vidrio con pasamanos de acero inoxidable; **jardineras** de terracota con arbustos y flores (ya no moradas).
- **Estructura:** columnas y arcos de **acero negro**, bóveda de techo **translúcido**, **jardín vertical** en cada columna, **lámparas colgantes** geométricas.
- **Wayfinding:** 3 alas por color (AZUL entrada · NARANJA centro/plaza central · VERDE Plaza de las Flores): banda de color en cada columna + cartel colgante.
- **PLAZA DE LAS FLORES** (ala oeste, x ≈ −151): patio de ladrillo terracota, tarima circular de madera, anillo de jardineras de flores, 4 quioscos con toldo rojo y blanco, sombrillas, 4 esculturas luminosas y pórtico alto de **tres arcos** de ladrillo.
- Más rótulos de comercios (banco, farmacia, cine, arcade, gimnasio, bolera…).
- Archivos: `mundo/06_interior/01_…` (retocado), `03_mall_estilo_bogota.js` (nuevo). **Borrar `02_recorrido_libre_del_mall.js`** si todavía existe en tu carpeta (es de v149 y quedó reemplazado por `02_mall_recorrible.js`).
- Pruebas: `prueba_mall_recorrible.js` y `prueba_puesto_de_control.js` pasan. **No visto en navegador.**
- **Pendiente (no entra en este mall interior):** terraza/azotea con 6 canchas de pádel y food trucks, hipermercado ancla, cine y parque de diversiones del nivel 2, edificio de parqueaderos con puentes, metro elevado y avenidas exteriores, ascensores panorámicos.


## v152 · Paso 1: terraza occidental (azotea al aire libre, piso 3)
- **Puerta** en el muro oeste del **piso 3**, por la galería sur (z −15,8…−12,8). Desde otros pisos el muro sigue cerrado.
- **Terraza** de 43 × 48 m a la altura del piso 3, con barandas de vidrio y pasamanos de acero, muros con **murales** (arte urbano generado), cuerdas de luces y 3 luces cálidas propias.
- **6 canchas de pádel** (2 columnas × 3 filas) con vidrio en los fondos, malla en los costados, red al centro y una entrada de 1,8 m por costado.
- **3 food trucks** (TACOS, AREPAS, HAMBURGUESAS) con toldo, ventanilla y mesitas; **bar** en el fondo oeste con banquetas; 4 sombrillas.
- Abajo: volumen del ala anexa, calle de asfalto y perfil de ciudad lejano.
- Archivos: `mundo/06_interior/04_terraza_oeste.js` (nuevo), `01_…` (cabecera oeste con puerta, `MALL.GATE`, llamada a `mallTerraza`), `02_…` (colisión de la cabecera con hueco), `docs/herramientas/prueba_mall_recorrible.js` (+6 comprobaciones: puerta, pasillos, baranda, cancha cercada y su entrada, muro tapado desde el piso 2). **Todas OK.**
- No visto en navegador. Luces del mall: ahora ~102 puntuales (3 nuevas en la terraza).


## v153 · Paso 2: nivel 2 temático + hipermercado + tienda de tecnología
Todo en el **ala oeste** (locales g = 0…16, x −164…−36); las llaves, guardias y locales de la trama (este) no se tocaron.
- **Piso 1 («nivel 2»):** CINE (9 locales: taquilla, dulcería, salas con butacas y pantalla, 2 de «gran formato») · ARCADE (9: máquinas, juegos infantiles, carreras, baile, premios) · PLAZOLETA DE COMIDAS (16 puestos con mostrador y menú: pizza, pollo, sushi, hamburguesas, empanadas, jugos, helados, café).
- **Planta baja, lado norte:** HIPERMERCADO (8 secciones con góndolas: frutas, carnes, lácteos, panadería, abarrotes, aseo, hogar, cajas) y TIENDA ANCLA DE TECNOLOGÍA junto a la Plaza de las Flores (6 locales con pantallas).
- Carteles colgantes (hipermercado, plazoleta, cine, arcade) y neón sobre las vidrieras. Los locales temáticos nunca quedan con cortina baja.
- Archivos: `mundo/06_interior/05_nivel2_hipermercado.js` (nuevo: `mallTheme`, `mallTemas`), `02_…` (gancho `mallTheme`, 5 interiores nuevos, estadística `themed`), `01_…` (llama a `mallTemas`), `docs/herramientas/prueba_mall_recorrible.js` (+4 comprobaciones). TODO OK; `prueba_puesto_de_control.js` sin errores.
- Límites: el hipermercado son 8 locales contiguos con puertas separadas (no hay pasillo interior continuo); en el documento cine = extremo sur y arcade = extremo norte, acá van en el ala oeste. Más luces: ~16 cuartos temáticos extra con luz propia.


## v154 · Paso 3: nivel 4 (anillo de consultorios y oficinas)
- **Cómo se sube:** 2 rampas (norte y sur) en las galerías del piso 3, pegadas a las jardineras, de x −104 a −88 (cartel «NIVEL 4 · CONSULTORIOS Y OFICINAS»). El techo de la galería tiene el hueco justo encima. Por el costado de la rampa se sigue pasando a las puertas de los locales.
- **Cubierta de servicios** (y = 18,93) sobre el centro, a los dos lados del atrio, con baranda de vidrio; **2 puentes** (x −84 y −44) cruzan sobre el vacío de la plaza central y cierran el **anillo**.
- **10 consultorios/oficinas** (5 por lado): medicina general, odontología, dermatología, oftalmología, pediatría · estética y spa, administración, oficinas, notaría, psicología. Frente con vidriera y puerta de 1,6 m, camilla/escritorio, cartel, luz; 2 personas (un médico y un administrador).
- Cambios de colisión: el tope de los muros de los locales del piso 3 baja de 19,9 a 18,8 m; los pilares del atrio ahora tienen tope en 18,4 m (así no estorban en el nivel 4).
- Archivos: `mundo/06_interior/06_nivel4_servicios.js` (nuevo), `01_…` (`MALL.L4`, hueco del techo, llamada a `mallNivel4`), `02_…` (tope de muros y pilares), `docs/herramientas/prueba_mall_recorrible.js` (+7 comprobaciones). TODO OK; `prueba_puesto_de_control.js` sin errores.
- Límite: la cubierta es al aire libre (como el documento: «gran parte de la cubierta queda despejada como techo técnico»); no hay escalera de emergencia ni ascensor al nivel 4.


## v155 · Paso 4: exterior (avenidas, metro elevado, parqueadero con puente)
- **Avenidas** de alto flujo al norte, sur y oeste (carriles, línea central amarilla, andenes), con carros detenidos y perfil de ciudad lejano.
- **Metro elevado** sobre la avenida oeste (x −234): pilares en el separador, tablero a 12 m, **estación «REFUGIO»** con andén y techo, y un tren detenido (3 vagones).
- **Edificio de parqueaderos** (80 × 80 m, 4 niveles + azotea) al sur, con autos estacionados. El **nivel 3 (y 13,8)** se camina y tiene baranda, autos con colisión, pilares, torre de escaleras y cartel «PARQUEADERO · NIVEL 3».
- **Puente peatonal cubierto** (4 m de ancho, 38 m) desde el borde sur de la terraza, **sobre la avenida sur**, hasta el parqueadero; la terraza tiene el hueco en su baranda (x −182…−178).
- Archivos: `mundo/06_interior/07_exterior_bogota.js` (nuevo), `01_…` (llama a `mallExterior`), `04_terraza_oeste.js` (hueco del puente), `docs/herramientas/prueba_mall_recorrible.js` (+4 comprobaciones). TODO OK; `prueba_puesto_de_control.js` sin errores.
- Límites: las avenidas, el metro y los niveles 0-2 del parqueadero son escenografía (no se caminan); el tren no se mueve.


## v161 · Verificación completa del paso 1 (terraza) + rendimiento + bancas
- **Verificado el paso 1 contra el plan, punto por punto:** plataforma a y = 13,8 pegada al muro oeste · puerta en el muro oeste del piso 3 (galería sur) con colisión, tapada desde el piso 2 · 6 canchas de pádel cercadas (vidrio en los fondos, malla en los costados, red al centro, entrada de 1,8 m) · 3 food trucks con colisión · murales · bar · barandas · luz propia (3 luces cálidas). Lo único que **faltaba** era «bancas» y lo de «cosas unidas en pocos dibujos».
- **Rendimiento:** la terraza sumaba ~230 mallas sueltas a la escena; ahora ~58 (el resto de las cajas, los vidrios y la malla se funden por material con el fusionador del mall). Toldos: 1 malla a rayas por camión (antes 7 listones); bombillos: cubitos fundidos con un solo material (antes 42 esferas con material propio). Sin luces nuevas (siguen 3).
- **Bancas:** 5 bancas de madera en el costado sur (x −208…−188), mirando a las canchas, con colisión.
- **Prueba** (`docs/herramientas/prueba_mall_recorrible.js`, +16 comprobaciones del paso 1): suelo en esquinas y junto a la puerta, no flota fuera de la plataforma, los 4 bordes frenan (norte, oeste, este a ambos lados de la puerta, sur), bancas y red con colisión, 3 food trucks, bar, las 6 canchas (cercadas + salida por su entrada) e ida y vuelta terraza ↔ galería. Todas OK, junto con `prueba_mall_interior`, `prueba_puesto_de_control` y `prueba_escaleras_y_baldosa`.
- No se tocaron: llaves, guardias, REGISTRO, escena del sargento ni escaleras. **No visto en navegador.**
- Estado de los pasos en este proyecto: 1 (terraza), 2 (nivel 2 temático + hipermercado), 3 (nivel 4) y 4 (exterior) ya estaban hechos en el zip; el paso 5 (forma del atrio) sigue sin hacer a propósito.

## v162 · Paso 3 verificado a fondo
- Nueva `docs/herramientas/prueba_nivel4.js` (66 comprobaciones, ver `LEEME.txt` n.º 11): las 2 rampas en ambos sentidos, los 10 consultorios, la baranda del atrio en todo el borde, los 2 puentes y los bordes de la cubierta. Todas OK.
- Arreglo visual: el piso de los consultorios del nivel 4 era de 15 cm y el jugador caminaba 15 cm hundido; ahora es de 4 cm como en los demás locales. La colisión no cambió.
- Sin cambios en llaves, guardias, REGISTRO, escena del sargento ni escaleras. **No visto en navegador.**

## v163 · Escaleras eléctricas de verdad (una sube, otra baja)
Pedido: «las escaleras, dos: una para subir y otra para bajar, eléctricas, que funcionen». Antes cada tramo era una rampa fija de 3 carriles que solo se podía caminar.
- **2 escaleras por tramo** (12 en total: 3 tramos × 2 núcleos × 2): carril **z>0 = SUBE** (verde) y carril **z<0 = BAJA** (rojo), separados por una divisoria de acero (con colisión, no se cruza de un carril a otro). En el piso, antes de cada entrada, un letrero pintado «SUBE ↑» / «BAJA ↓» con la flecha hacia donde va la escalera.
- **Los escalones se mueven** (huella estriada, contrahuella oscura y borde amarillo, como antes) a 0,9 m/s en horizontal, cada carril en su sentido; se hunden bajo el descanso en las puntas (placa del peine) y reaparecen del otro lado. Son 3 `InstancedMesh` por carril (un dibujo por pieza) y solo se animan a menos de 40 m de Fede.
- **Fede va en la escalera**: si se para sobre un carril, la escalera lo lleva hasta el otro piso y lo suelta en el descanso; si camina, la velocidad se suma. Una vez arriba de un carril no lo agarra otro tramo (hay tramos apilados en el empalme).
- **Arreglo importante (bajar era imposible):** en el empalme de dos tramos el pie de uno y la cabeza del otro quedan en el mismo punto, y `groundAt` te subía siempre al tramo de arriba, así que desde el descanso no se podía entrar a la escalera que baja. Ahora entre escaleras se queda la más cercana a los pies, y en un empate (recién entrando) manda el carril: z>0 sube, z<0 baja. Las rampas al nivel 4 y los pisos siguen con la regla vieja.
- Archivos: `mundo/06_interior/00_escalones_y_baldosa.js` (`mallEscalera` con `moving`/`dirs`, `mallEscMover`, `mallEscLanes`), `01_mall_cuatro_pisos.js` (llamada con `lanes: 2, moving: true`), `02_mall_recorrible.js` (`groundAt`, divisoria y `esc: true` en las rampas). Pruebas: **nueva** `prueba_escaleras_electricas.js` (39 comprobaciones OK); `prueba_mall_recorrible.js` (ahora sube por el carril z=1,15), `prueba_nivel4.js`, `prueba_mall_interior.js`, `prueba_puesto_de_control.js` y `prueba_escaleras_y_baldosa.js` pasan.
- **No visto en navegador** (acá no hay WebGL). A mirar a ojo: velocidad (`MALL_ESC_SPEED`), cómo se hunden los escalones en las puntas y los letreros del piso. Las rampas al nivel 4 siguen siendo rampas fijas.

## v164 · Mantener una tecla salta las cinemáticas (los dos capítulos)
- **Cómo se usa:** durante una cinemática (la camioneta, el puesto de control, la presentación del sargento, los finales…) se mantiene apretada **cualquier tecla** (o un botón del mando, o el dedo en la pantalla) y tras ~0,5 s el juego corre a ×5; aparece «⏩ SALTANDO» abajo a la derecha. Al soltar vuelve a la velocidad normal.
- **Cómo funciona:** `motor/timewarp.js` (cargado en `index.html` y `capitulo2.html` desde `motor/pagina.tpl.html`) corre un reloj virtual: `performance.now`, `setTimeout`/`setInterval` y el tiempo de `requestAnimationFrame`. No se tocó ninguna escena. Solo actúa con `window.__CUTSCENE` o `__ENDING` y sin pausa; solo cuentan las teclas apretadas **durante** la cinemática (si venías caminando con W y empieza una, no se salta sola).
- **Límites:** el audio (voces, radio) y los fundidos CSS siguen a velocidad normal; lo que avanza por cuadros (físicas, cámara) está limitado a 0,05 s por cuadro, así que acelera ~3× en vez de ×5. Las decisiones (E / N) siguen esperando la elección. **No visto en navegador.** Prueba: `node docs/herramientas/prueba_timewarp.js`.

## v172 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 1 de 7 (rotonda + entrada monumental)
**Pedido:** rediseñar el mall como un complejo grande y ramificado (rotonda con domo, 4 alas en diagonal, entrada monumental, varios niveles, locales de tamaños distintos, food court, cine real, mobiliario), **agregando sobre lo que ya existe** (el atrio de 4 pisos, la terraza, el nivel 4 y el exterior no se tocaron).

### Dónde queda
Al **oeste** de la avenida del metro, en coordenadas del mall: centro de la rotonda `ANEXO.cx = −349, cz = 0`. Se llega a pie desde la avenida (x ≈ −249) por la plaza exterior. `showMall` llama a `mallAnexo(...)` al final (una línea en `01_mall_cuatro_pisos.js`). El límite del mundo en X sube de 1300 a **1700** (`trama/04_decision/05_explorar_el_mall.js`), porque la rotonda queda en x ≈ −1350.

### Qué hay (parte 1)
- `08_anexo_base.js` · `ANEXO` (constantes: centro, radios, alas, límite de luces) y `nxBase`: el objeto **T** de ayudas (`T.box`, `T.wall` (diagonal con colisión), `T.rectWalls`, `T.sign`, `T.light` (tope 14), `T.npc`, `T.solid`, `T.glass`…) + `nxArcoMuro` (muro curvo de una malla con colisión por bloques) + `nxPalma`.
- `11_anexo_locales.js` · **tu fragmento** (`nxLocal`, `nxManiqui`, `nxMueble`), sin cambios. La rotonda ya usa `nxMueble` (bancas, materas con árbol, directorios, basureros). `nxLocal` y `nxMueble('cajero'|'bano')` se usan en las partes 4 y 7.
- `12_anexo_rotonda.js` · plazoleta circular (muro de 33 m de radio y 14,6 m de alto con **5 bocas**: la entrada a 0° y las alas a 45°, 135°, 225°, 315°), anillo de 15 columnas, cielorraso del anillo, **domo de vidrio con nervaduras** (flecha 11 m, cima a 25 m), fuente central, araña de luz, piso con rosetón y un rayo del color de cada ala. `nxAla`: primer tramo de cada ala (12 m de ancho × 18 m, piso del color del ala, techo con luminarias, letrero sobre la boca y **valla de obra** al final).
- `13_anexo_entrada.js` · fachada monumental (16 m, cortina de vidrio, pilonos, portal de 12 m, letrero «PLAZA DE LAS AMÉRICAS»), **corredor de acceso con techo abovedado** (31 m) hasta la rotonda, plaza exterior con 8 palmeras, jardineras, farolas, bahía de taxis (4) y de carros (3) y un tótem.
- `14_anexo_armado.js` · `mallAnexo`.
- Prueba nueva: `node docs/herramientas/prueba_anexo_rotonda.js` (29 comprobaciones: se llega a pie desde la avenida, vuelta completa a la rotonda por dos radios, entrar/volver de las 4 alas, muros/fachada/fuente/vallas frenan, luces ≤ 14). Las pruebas anteriores del mall siguen pasando.

### Qué falta (partes siguientes) y cómo hacerlo
| Parte | Qué | Cómo (archivo nuevo, sin tocar lo hecho) |
|---|---|---|
| 2 ✅ (v173) | **Alas en L/T + pasillos secundarios en circuito** (sin callejones sin salida; pasillos de 8–12 m) | `15_anexo_alas.js`: reemplazar las vallas de `nxAla` por tramos que giran (L/T) y se conectan entre sí; quitar la valla solo cuando el tramo siguiente exista. Usar `T.wall` (diagonales) y `T.rectWalls`. Probar con una vuelta completa en circuito. |
| 3 ✅ (v174) | **2–3 niveles**: escaleras eléctricas, ascensores panorámicos, puentes sobre el vacío central | `16_anexo_niveles.js`: balcones en el anillo (r 24–33) a y = 4,6 y 9,2 (ya hay cielorraso a 14), `floors.push({... ramp ...})` como `mallPhysics`, barandas con `solidY` y `y0/y1`. Probar subir y bajar con `groundAt`. |
| 4 ✅ (v175) | **Locales** de tamaños distintos: 3 anclas (hipermercado, tienda por departamentos de 2 pisos, arcade/bolera), medianos, pequeños e **islas** en el centro de los pasillos | `17_anexo_locales_alas.js`: llamar `nxLocal(T, {kind, W, D, dir, x, z, name, col, i})` a lo largo de las alas; anclas con cajas propias. Subir `ANEXO.MAXL` si hace falta (hoy 14 luces). |
| 5 ✅ (v176) | **Food court** (ala amplia/último piso, mesas y sillas, locales de comida en semicírculo) | `18_anexo_food_court.js`. |
| 6 ✅ (v177) | **Cine real**: lobby con neón, taquillas, confitería, control de boletos, pasillo oscuro, 6–8 salas escalonadas con pantalla curva y cabina | `19_anexo_cine.js` (+ `20_anexo_salas.js`). |
| 7 ✅ (v180) | **Ambientación**: ATMs, baños señalizados en los cruces, directorios, bancas, más materas y gente | `21_anexo_ambiente.js` con `nxMueble`. |

### Límites (honestos)
- **No se vio en navegador** (acá no hay WebGL ni three.js real): se probó con un THREE simulado (arma todo sin errores, colisiones y recorrido). A revisar a ojo: proporciones del domo y de la fachada, brillo de las luminarias, legibilidad de los letreros, nervaduras del domo.
- (v173) Las vallas de obra de las alas ya no están: la parte 2 las continúa hasta el corredor perimetral.
- El anexo todavía no se conecta con el atrio por dentro: se entra por la avenida oeste (la parte 3 puede sumar un puente desde la terraza).

## v173 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 2 de 7 (alas en L y T + corredor perimetral en circuito)
**Qué cambia:** las 4 alas ya no terminan en una valla de obra: siguen hasta un **corredor perimetral de 10 m de ancho** (3 lados: norte, oeste y sur) que las une entre sí y forma circuitos sin callejones sin salida.

### Geometría (coordenadas relativas al centro de la rotonda: u = x − cx, v = z − cz)
- `Q = 45,3` (eje de los pasillos) · pasillos de `SW = 10` m (de `Q−5 = 40,3` a `Q+5 = 50,3`) · alas de 12 m · altura de paredes 7,2 m. Todo queda en `ANEXO.Q / SW / HT / circuito`.
- **Lado norte** (v = +Q), **lado sur** (v = −Q) y **lado oeste** (u = −Q). El **lado este NO existe**: lo cruzaría el corredor de entrada (x −316…−286). Los lados norte y sur terminan en una **tapa** en u = +50,3.
- **Esquinas en L** (ala norte 45° y ala este 315°): el ala desemboca de costado en el pasillo, que sigue solo hacia el oeste. Para cerrar la boca se agregó la pared derecha del ala (12 m en diagonal) y un **piso/techo triangular** del color del ala.
- **Esquinas en T** (ala oeste 135° y ala sur 225°): el ala llega a la esquina y el pasillo sigue por dos lados (por el norte/sur y por el oeste). Con `Q = 45,3` el tramo de la parte 1 (r = 51) termina justo en la boca; solo hace falta el rincón triangular interior.
- **Circuitos:** rotonda → ala norte → pasillo norte → ala oeste → rotonda · rotonda → ala oeste → pasillo oeste → ala sur → rotonda · rotonda → ala sur → pasillo sur → ala este → rotonda. Además se puede dar la vuelta al perímetro sin pasar por la rotonda (norte → oeste → sur).
- **Piso:** baldosa clara con una franja de 0,8 m del color del ala más cercana (el pasillo norte: mitad oeste naranja, mitad este azul; el oeste: naranja/verde; el sur: verde/rojo). 4 letreros de esquina («ALA NORTE», «ALA OESTE», «ALA SUR», «ALA ESTE») y 2 letreros de pasillo.
- **Bloque central:** entre la rotonda (r = 33) y las paredes interiores de los pasillos quedan ~7 m de bloque macizo, sin entrada. Ahí van los locales de la parte 4 (con frente a los pasillos) o el relleno de la parte 3.
- **Luces:** 3 luces cálidas nuevas (una por lado) → 13/14 en total; más 27 luminarias emisivas (sin costo de luz).

### Archivos
- `mundo/06_interior/15_anexo_alas.js` (**nuevo**): `nxCircuito`, `nxTriangulo`.
- `mundo/06_interior/12_anexo_rotonda.js`: `nxAla` sin la valla de obra (se quitaron ~6 líneas).
- `mundo/06_interior/14_anexo_armado.js`: `mallAnexo` llama a `nxCircuito` (1 línea).
- `docs/herramientas/prueba_anexo_alas.js` (**nueva**, 51 comprobaciones) y `prueba_anexo_rotonda.js` (el chequeo de la valla ahora comprueba que **ya no hay valla**).

### Pruebas
- `node docs/herramientas/prueba_anexo_alas.js` → **TODO OK (51)**: los 3 circuitos y la vuelta al perímetro con la colisión real; paredes exteriores, interiores, tapas y diagonales frenan; relleno por celdas de 0,5 m desde la rotonda: se alcanzan las 4 esquinas, los 3 pasillos, las 4 bocas y las puntas; **no** se alcanza el bloque central ni el exterior (el interior está sellado); sin pasar por la rotonda las 4 alas se alcanzan desde el pasillo.
- Pasan también `prueba_anexo_rotonda`, `prueba_mall_recorrible`, `prueba_mall_interior`, `prueba_puesto_de_control`, `prueba_nivel4`, `prueba_escaleras_electricas`, `prueba_escaleras_y_baldosa` y `prueba_timewarp`.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL ni three.js real acá). Revisar a ojo: los pisos/techos triangulares de las bocas (si algún triángulo se ve oscuro o desde atrás, es el sentido de las caras; ya llevan `DoubleSide`), las franjas de color, los letreros de esquina y si los pasillos de 10 m se sienten largos y vacíos (aún no tienen locales).
- Los pasillos están **vacíos a propósito** hasta las partes 4 a 7 (locales, comida, cine, ambientación).
- El lado este del perímetro no existe, así que las alas norte y este **no** se conectan entre sí por dentro (cada una se conecta con su vecino del oeste/sur). Una conexión norte-este podría ser un puente en la parte 3.
- El anexo todavía no se conecta con el atrio del mall por dentro.

### Qué falta
Partes 3 a 7 sin cambios (ver la tabla de v172). Para la parte 3, los balcones van en el anillo de la rotonda (r 24–33) y se pueden sumar balcones sobre los pasillos del perímetro; el prompt para continuar está en `docs/PROMPT_ANEXO_PARTE_3.md`.

## v174 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 3 de 7 (niveles, escaleras eléctricas, ascensores panorámicos y puentes)
**Qué cambia:** la rotonda gana 2 niveles altos (nivel 2 a y = 4,6 y nivel 3 a y = 9,2, los mismos del mall) con escaleras eléctricas que se mueven, 2 ascensores panorámicos y 2 puentes sobre el vacío.

### Qué hay (coordenadas relativas al centro de la rotonda: u = x − cx, v = z − cz)
- **Balcón en anillo** (r 24,6 → 32,5) en cada nivel, en forma de **C**: queda abierto frente a la entrada (ángulos −13° a +13°) para no tapar el domo al entrar, con tapas de vidrio. Cruza las bocas de las 4 alas (45°, 135°, 225°, 315°) como un mirador, con baranda sobre cada boca. Baranda interior en r = 24,6 con huecos donde llegan puentes y escaleras. Debajo del anillo se camina a nivel del suelo.
- **Torre de escaleras eléctricas** en el oeste (v = +2,75, entre dos columnas del anillo): tramo A (suelo → nivel 2) de u = −7,5 a −15 · descanso P1 (nivel 2) · tramo B (nivel 2 → nivel 3) de u = −18 a −25, que sale sobre el anillo del nivel 3. Cada tramo tiene 2 carriles con escalones que se mueven (z<0 baja · z>0 sube), construidos con `mallEscalera` del mall.
- **Puentes:** uno corto del descanso P1 al anillo del nivel 2 (v = −2,5) · uno largo del nivel 2 en u = −9 · uno largo del nivel 3 en u = +9, ambos de lado a lado de la rotonda (47,6 m), de 3 m de ancho, con baranda de vidrio.
- **2 ascensores panorámicos** (a 90° y 270°, pegados al muro, pozos de 3,2 m): una cabina de vidrio que sube y baja 0 → 4,6 → 9,2 → 4,6 → 0 y se queda 5 s en cada piso (ciclo de 28 s; el del sur va desfasado 14 s). Cada piso tiene una puerta de cristal con colisión que **solo se abre cuando la cabina está ahí** (y no se cierra encima de quien está parado en la puerta). La cabina lleva al jugador con el mismo `groundAt` del mall.
- 2 letreros de nivel en el muro oeste. **Luces:** no se agregaron (13/14).

### Cómo funciona por dentro
- `groundAt` (02_mall_recorrible.js) ahora entiende pisos en anillo `{ ring: { cx, cz, r0, r1, a0, a1 }, … }` y huecos `{ holes: [rects] }`. Los pisos dinámicos (cabinas) cambian su `y` cada cuadro.
- `mallAnexo` recibe además `pm, PQ, glassMat, signTex` (01_mall_cuatro_pisos.js, 1 línea) para poder llamar a `mallEscalera`.
- Datos útiles para las partes siguientes: `ANEXO.YL = [0, 4.6, 9.2]`, `ANEXO.R0/R1/AE`, `ANEXO.niveles` (escaleras, puentes, ascensores y cabinas).

### Archivos
- `mundo/06_interior/16_anexo_niveles.js` (**nuevo**): `nxNiveles`.
- `mundo/06_interior/02_mall_recorrible.js` (`groundAt`: anillos y huecos, 2 líneas) · `01_mall_cuatro_pisos.js` (1 línea) · `14_anexo_armado.js` (1 línea).
- `docs/herramientas/prueba_anexo_niveles.js` (**nueva**, 37 comprobaciones) y `prueba_escaleras_electricas.js` (ahora cuenta 48 InstancedMesh: 36 del mall + 12 del anexo).

### Pruebas
- `node docs/herramientas/prueba_anexo_niveles.js` → **TODO OK**: se sube a pie por las dos escaleras (suelo → nivel 2 → nivel 3) y se baja por el carril que baja; se da la vuelta al anillo y se cruzan los 3 puentes; las barandas frenan (puentes, borde interior, bocas de las alas y tapas de la C); bajo el anillo y hasta la entrada se camina libre; los ascensores abren la puerta solo cuando están, suben y bajan al jugador por los 3 pisos y la puerta cerrada no deja caer al pozo.
- Siguen pasando `prueba_anexo_rotonda`, `prueba_anexo_alas`, `prueba_mall_recorrible`, `prueba_mall_interior`, `prueba_puesto_de_control`, `prueba_nivel4`, `prueba_escaleras_electricas`, `prueba_escaleras_y_baldosa` y `prueba_timewarp`.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL ni three.js real). Revisar a ojo: la pendiente de los tramos (≈ 31–33°), las cabinas de vidrio, los pisos del anillo (son láminas con canto de acero), la altura del puente de u = +9 visto desde la entrada y los letreros de nivel.
- Los niveles 2 y 3 están **vacíos** (solo anillo, puentes y mirador): los locales van en la parte 4 (planta baja) y no hay locales en los balcones aún.
- Los ascensores no tienen botón de llamada: la cabina da su ciclo sola (espera máxima ≈ 20 s).
- Las alas norte y este **siguen sin conectarse por dentro** entre sí; el anillo de cada nivel une las bocas, pero no hay acceso desde las alas a los niveles altos salvo por la torre de escaleras y los ascensores de la rotonda. Falta también la conexión con el atrio del mall.
- Escaleras y ascensores solo hay en la rotonda; los pasillos y alas siguen a nivel del suelo.

### Qué falta
Partes 4 a 7 sin cambios (ver la tabla de v172). El prompt para continuar está en `docs/PROMPT_ANEXO_PARTE_4.md`.

## v175 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 4 de 7 (locales, anclas e islas)
**Qué cambia:** el corredor perimetral deja de estar vacío: 21 locales medianos y pequeños en sus frentes interiores, 3 tiendas ancla que salen hacia afuera del anillo y 10 islas/quioscos. Todo se hace con tu `nxLocal` (fragmento 11), que no se tocó.

### Qué hay (coordenadas relativas al centro de la rotonda: u = x − cx, v = z − cz)
- **Locales interiores (21):** 7 por lado sobre las paredes interiores de los pasillos norte (v = +40,3), sur (v = −40,3) y oeste (u = −40,3), entre −25,5 y +25,5 m, de 5 a 10 m de frente y 6 m de fondo. Miran al pasillo y se internan hacia la rotonda (el fondo queda a 34,3 m del centro: 0,8 m libres hasta el muro de la rotonda). Los extremos de esas paredes (de 25,5 a 31,8 m) quedan macizos, porque ahí empiezan las paredes en diagonal de las alas.
  - Norte: Librería Páginas · Joyería Oro · Óptica Visión · Helados Polo · Zapatos Ruta · Juguetes Sol · Droguería Vida.
  - Sur: Café Andes · Moda Joven · Celulares Ya · Sport 90 · Relojes · Regalos · Papelería.
  - Oeste: Juegos · Boutique Luna · Lentes · Panadería · Frutas y Jugos · Computadores · Calzado.
- **Anclas (3), de 22 × 16 m y 7 m de alto:** salen hacia **afuera** del anillo, donde antes estaba la pared exterior (que ahora tiene un hueco): **Almacenes Plaza** (norte, u −23…−1), **Electro Américas** (sur, u −23…−1) y **Deportes Américas** (oeste, v −11…11). Ocupan hasta 16 m más allá de la pared exterior (zona que estaba libre).
- **Islas/quioscos (10):** 2 en el pasillo norte (Flores, Celulares), 2 en el sur (Helados, Gafas), 2 en el oeste (Jugos, Relojes) y 1 en cada ala (Información, Recargas, Pastelería, Café Expreso). Mostrador sólido, techo de color sobre 4 postes, letrero por los dos lados y vendedor en varios. Van corridos 2 m al costado de la línea central del pasillo (y 3 m al costado del eje de cada ala): **el eje queda libre**.
- **Gente:** 12 dependientes y vendedores (los usa la trama como el resto del mall). **Luces:** `nxLocal` pide una luz por local, pero con el tope `ANEXO.MAXL = 14` ya están todas usadas (14/14); cada local lleva además un panel de luz emisivo en el techo, que no cuesta luz real.

### Archivos
- `mundo/06_interior/17_anexo_locales_alas.js` (**nuevo**): `nxLocales`, `nxPonLocal` (llama a `nxLocal`, anota el local en `ANEXO.locales` y le pone el panel de luz), `nxIsla`.
- `mundo/06_interior/15_anexo_alas.js`: las paredes interiores y exteriores se parten donde van los locales y las anclas (3 líneas) · `14_anexo_armado.js` (1 línea).
- `docs/herramientas/prueba_anexo_locales.js` (**nueva**, 63 comprobaciones) y `prueba_anexo_alas.js` (ajustada: las paredes se prueban en los tramos macizos y los bolsones sellados ahora son los de los extremos).
- Datos para las partes siguientes: `ANEXO.locales` (nombre, rubro, medidas, rectángulo, punto frente a la puerta y punto dentro), `ANEXO.stats.anclas`.

### Pruebas
- `node docs/herramientas/prueba_anexo_locales.js` → **TODO OK**: 24 locales (21 + 3), ≥ 10 rubros distintos, 10 islas; ningún local se superpone con otro ni toca el muro de la rotonda; a cada uno de los 24 se entra por su puerta desde el pasillo con la colisión real, y las paredes del fondo y los costados frenan (no se escapa al pasillo ni al exterior); los quioscos no tapan el eje de los pasillos ni de las 4 alas.
- Siguen pasando `prueba_anexo_rotonda`, `prueba_anexo_alas` (circuitos y relleno de celdas: el interior sigue sellado y sin callejones), `prueba_anexo_niveles` y todas las del mall.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL ni three.js real). Revisar a ojo: los letreros de los locales y de las islas, la altura de 7 m de las anclas contra el techo del pasillo, que los interiores no se vean oscuros (hay un panel de luz por local pero solo 14 luces reales) y si el interior de las anclas se siente vacío (los muebles de `nxLocal` están pensados para locales de 6–10 m).
- **Peso:** el mundo del mall pasó de ~5.900 a ~7.800 objetos nuevos antes de fusionar (la prueba lo mide sin el agrupado real). Conviene mirar los cuadros por segundo en el equipo de Sebas; si cae, se pueden quitar objetos pequeños de los locales o fusionar más.
- Las **alas** (diagonales) solo llevan un quiosco cada una: `nxLocal` solo coloca frentes alineados a los ejes, así que las paredes en diagonal no tienen locales.
- Las anclas tienen la puerta chica de `nxLocal` (3,2 m) en un frente de vidrio de 22 m; una entrada monumental con portal sería un agregado aparte.
- Los niveles 2 y 3 siguen sin locales, y sigue pendiente la conexión interior con el atrio del mall.

### Qué falta
Partes 5 a 7 sin cambios (ver la tabla de v172). El prompt para continuar está en `docs/PROMPT_ANEXO_PARTE_5.md`.

## v176 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 5 de 7 (zona de comidas)
**Qué cambia:** al norte del pasillo norte hay un salón de comidas de 35 × 19,7 m, abierto al pasillo en todo su frente, con 8 puestos, un comedor de 15 mesas, estación de bandejas y reciclaje, y 2 baños señalizados.

### Qué hay (coordenadas relativas al centro de la rotonda: u = x − cx, v = z − cz)
- **Salón:** u 0…35, v 50,3…70, altura 7,2 m. Sin pared al frente (35 m abiertos al pasillo norte); paredes oeste, este y norte; viga roja con el letrero «ZONA DE COMIDAS» que se lee desde el pasillo; techo con 15 paneles de luz emisivos; dos franjas de piso de color que llevan a los pasillos libres. La pared exterior norte (`15_anexo_alas.js`) se parte: queda 1 m en u −1…0 y el resto lo hacen el salón y los baños.
- **8 puestos:** 7 sobre la pared norte (5 m de frente cada uno, centros en u = 2,5 + 5·k) y 1 sobre la pared oeste (v = 58): Pizza Nápoles · Burger Plaza · Sushi Kai · Pollo Dorado · Tacos El Paso · Café & Pan · Heladería Luna · Jugos Tropical. Cada uno: mostrador sólido con vitrina de vidrio, cocina de acero, campana, menú contra la pared, letrero colgante y cocinero.
- **Comedor:** 12 mesas redondas con 4 sillas (filas v = 54,5 y 62,5; u = 8, 13, 18, 23, 28, 33) y 3 mesas largas con bancas (v = 58,5; u = 10,5 · 20,5 · 30,5): 84 lugares. Pasillos libres en u = 15,5 y u = 25,5 y franjas libres en v ≈ 52, 56,5 y 65,2. Las mesas frenan; las sillas y bancas no tienen colisión (adorno) para no cerrar los pasillos. 6 comensales de pie junto a las sillas.
- **Estación de bandejas y reciclaje** en la pared oeste (v 62…66), con 3 basureros.
- **2 baños** (HOMBRES ♂ y MUJERES ♀, con letrero de accesibilidad) al este del salón, sobre la pared exterior norte (u 35,4…50,1; 7,2 × 7,5 m): puerta de 2,6 m **al pasillo** (frente a la boca del ala norte), cubículos con puertas, lavamanos y espejos, cielo raso a 3,6 m.
- **Luces:** no se agregaron (siguen 14/14); el salón y los baños se iluminan con paneles emisivos.

### Archivos
- `mundo/06_interior/18_anexo_comidas.js` (**nuevo**): `nxComidas`, `nxPuesto`, `nxMesaRedonda`, `nxMesaLarga`, `nxBano`.
- `mundo/06_interior/15_anexo_alas.js` (la pared exterior norte, 1 línea) · `14_anexo_armado.js` (1 línea) · `17_anexo_locales_alas.js` (corrección: el vendedor de las islas mira al cliente).
- `docs/herramientas/prueba_anexo_comidas.js` (**nueva**, 48 comprobaciones). Datos para las partes siguientes: `ANEXO.comidas` (puestos con su punto de cliente, mesas, baños con puerta y punto interior).

### Pruebas
- `node docs/herramientas/prueba_anexo_comidas.js` → **TODO OK**: 8 puestos, 15 mesas (12 + 3), 84 lugares, 2 baños; se entra al salón por 6 puntos del frente y se recorren los pasillos libres hasta el fondo; a cada puesto se llega a pie y el mostrador frena (no se entra a la cocina); las mesas frenan; el salón no se escapa por las paredes; los baños se entran por el pasillo y son recintos sellados; el pasillo norte y el ala norte siguen libres.
- Siguen pasando todas las del anexo (`rotonda`, `alas`, `niveles`, `locales`) y las del mall.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL ni three.js real). Revisar a ojo: las sillas (cajas de colores sin giro, hay que ver que no parezcan flotar), las campanas y los menús de los puestos, los espejos emisivos de los baños, la viga del frente y el brillo de los paneles de luz; si el salón se ve demasiado vacío o demasiado lleno.
- **Peso:** el mundo del mall sube a ~8.300 objetos nuevos antes de fusionar (eran ~7.800). Conviene mirar los cuadros por segundo en el equipo de Sebas.
- Los comensales están de pie junto a la silla (los personajes no tienen animación de sentado). Los baños no tienen cabinas con cerradura ni personajes dentro.
- Los baños y el salón están **solo a nivel del suelo** y se llega por el pasillo norte: no hay baños en los niveles 2 y 3 ni en el pasillo oeste o sur.
- Siguen pendientes: locales en los niveles 2 y 3, conexión interior con el atrio del mall, y el cine (parte 6).

### Qué falta
Partes 6 y 7 (ver la tabla de v172). El prompt para continuar está en `docs/PROMPT_ANEXO_PARTE_6.md`.

## v177 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 6 de 7 (cine)
**Qué cambia:** al sur del pasillo sur hay un cine, «CINE PLAZA»: fachada con entrada, lobby con boletería y dulcería, control de boletos, pasillo de salas, 2 baños y 8 salas escalonadas.

### Qué hay (coordenadas relativas al centro de la rotonda: u = x − cx, v = z − cz)
- **Fachada** (v = −50,3, la pared exterior sur): entrada de 14 m (u 10…24) con viga negra y marquesina «CINE PLAZA»; 6 carteles de estreno sobre la fachada (u 0…10 y 24…35). La pared exterior sur (`15_anexo_alas.js`) se parte: queda 1 m en u −1…0 y la pared de u 35…50,3.
- **Lobby** (u 0…36, v −50,3 … −64, altura 7,2 m): alfombra roja de 3,6 m hacia el control, 15 paneles de luz emisivos.
  - **Boletería** (pared oeste): mostrador sólido de 8,5 m, 3 ventanillas con vidrio y letrero «TAQUILLA n», 2 boleteras y 8 carteles de cartelera sobre la pared.
  - **Dulcería** (pared este): mostrador sólido de 9 m, 2 máquinas de canchita con vitrina, menú, letrero y 2 vendedores.
  - **Control de boletos** (v = −64): la pared tiene una única puerta de 3 m (u 16,5…19,5), con cintas que forman la fila, un atril y un acomodador. **Es el único camino al pasillo de salas** (la prueba lo comprueba bloqueando la puerta).
- **Pasillo de salas** (u 0…68, v −64 … −70, 6 m): al norte, el control (u 0…36), los 2 baños (reutiliza `nxBano` con una base distinta: HOMBRES u 38…45,2 y MUJERES u 45,7…52,7, puerta de 2,6 m al pasillo) y pared; al sur, las 8 puertas de las salas.
- **8 salas** (`20_anexo_cine_salas.js`, `nxSala`): 8,5 × 20 m, una al lado de otra (u = 8,5·i); puerta de 1,6 m en el extremo oeste con letrero «SALA n» y el título. **12 filas escalonadas**, cada una 0,25 m más alta que la anterior (de 0,25 a 3,0 m), con un `floors` plano por fila (peldaños que caben en el alcance de 0,6 m de `groundAt`) y la última prolongada hasta la pared del fondo. 2 bloques de butacas por fila (colisión acotada en altura) y 3 pasillos libres (izquierdo, central y derecho). La **pantalla** está contra la pared del pasillo (con el título de la película, marco y cortinas) y el público mira hacia ella; la puerta queda a nivel del suelo junto a la pantalla y se sube por los pasillos hacia el fondo, así no hace falta bajar bajo el suelo. Salida de emergencia en el fondo y cielo raso a 5,9 m.
- **Películas:** La última función · Noche de cometas · El faro · Astro patrulla · Ecos del mercado · Detective Luna · Costa dorada · Viaje al centro.
- **Luces:** no se agregaron (siguen 14/14); todo se ilumina con paneles emisivos.

### Archivos
- `mundo/06_interior/19_anexo_cine.js` (**nuevo**): `nxCine` · `20_anexo_cine_salas.js` (**nuevo**): `nxSala`.
- `mundo/06_interior/18_anexo_comidas.js` (`nxBano` acepta `vBase` y `lista`, para usarlo con otra pared y otra lista) · `15_anexo_alas.js` (la pared exterior sur, 1 línea) · `14_anexo_armado.js` (1 línea).
- `docs/herramientas/prueba_anexo_cine.js` (**nueva**, 96 comprobaciones). Datos para la parte 7: `ANEXO.cine` (salas con su puerta, punto frente a la pantalla, pasillos y bloques de butacas; baños; boletería; dulcería; control) y `ANEXO.comidas`.

### Pruebas
- `node docs/herramientas/prueba_anexo_cine.js` → **TODO OK**: se entra por todo el frente de 14 m; la fachada frena; se llega a las 3 taquillas y a la dulcería y sus mostradores frenan; se pasa por el control; **con la puerta del control bloqueada no se alcanza el pasillo de salas, ni las 8 salas ni los baños** (relleno de celdas con la colisión real); se recorre el pasillo de punta a punta; los baños se entran y son recintos sellados; en cada una de las 8 salas se entra por la puerta, se sube por el pasillo lateral y por el central hasta la última fila (y = 3,0 m, sin bajadas ni escalones de más de 0,25 m), las butacas frenan y las paredes oeste, este y del fondo frenan.
- Siguen pasando todas las del anexo (`rotonda`, `alas`, `niveles`, `locales`, `comidas`) y las del mall.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL ni three.js real). Revisar a ojo: las filas de butacas (una caja larga por bloque y fila, sin butacas sueltas), que la pantalla y las cortinas se lean bien, el brillo de los paneles de luz de las salas (hay muy poca luz y puede quedar oscuro), los carteles de la fachada y que las salas, vistas desde afuera, no se noten como cajas.
- **Peso:** el mundo del mall sube a ~9.300 objetos nuevos antes de fusionar (eran ~8.300), y los pisos pasan de 43 a 139. Es lo más pesado del anexo: conviene mirar los cuadros por segundo en el equipo de Sebas.
- Las salas están **vacías** (sin público ni acomodadores) y la pantalla es un cartel con el título, no una proyección. Las puertas de sala son un hueco sin hoja ni cortina.
- Las salas no tienen escalera o rampa de acceso para sillas de ruedas separada (el piso al frente es plano, pero las filas son escalones).
- Siguen pendientes: locales en los niveles 2 y 3, conexión interior con el atrio del mall, y la parte 7.

### Qué falta
Parte 7 (ver la tabla de v172). El prompt para continuar está en `docs/PROMPT_ANEXO_PARTE_7.md`.

## v178 · EL MALL DEJA DE SER UN TUBO RECTO (2 galerías en anillo que salen del atrio)
**Pedido:** «un centro comercial no es algo recto: tiene pasillos». El atrio principal era un rectángulo de 204 × 33 m casi vacío por el centro. Ahora, de la planta baja salen **dos galerías** (norte y sur) que se ramifican con esquinas en diagonal y vuelven al atrio: un circuito, nunca un callejón sin salida (misma regla que las alas del anexo, v173).

### Qué hay (coordenadas relativas al mall: x = x − MALL.x, z = z − MALL.z)
- **GALERÍA NORTE** (z > 0): vanos de 8 m en los locales de planta baja g = 5 y g = 8 (x = −124 y −100). **GALERÍA SUR** (z < 0): vanos en g = 11 y g = 14 (x = −76 y −52). En la planta baja esos 4 locales ya no existen; **los pisos 1 a 3 no cambian** (sus locales siguen sobre el vano).
- **Trazado de cada anillo** (eje del pasillo, 8 m de ancho, cielo raso a 5,6 m): sale por el vano A, recto 5 m, **diagonal a 45°** hacia afuera (12 m), recto 14 m (10 m en la sur), diagonal hacia adentro, recto de 24 m, diagonal, recto, diagonal de regreso y entra al atrio por el vano B. Es un octágono abierto contra la pared del fondo. Norte: llega a z = 66 (con locales hasta ~76). Sur: llega a z = −62.
- **Locales:** 12 en la norte y 10 en la sur, con puerta, vitrina, letrero y muebles según el rubro (`nxLocal`, el mismo del anexo): moda, zapatería, tecnología, librería, juguetería, café, helados, droguería, joyería, óptica, deportes, variedades. Van en los tramos rectos, a los dos lados del pasillo. Los tramos en diagonal llevan muro liso, letrero de orientación, banca y matera.
- **Tienda ancla en la manzana del centro** de cada anillo: «ALMACENES PLAZA» (norte, 20,7 × 24 m) y «GRAN SURTIDO» (sur), con el frente sobre el pasillo de arriba, góndolas, maniquíes y una dependienta.
- **Vanos y orientación:** dintel y cartel «GALERÍA NORTE ▶ / ◀» sobre cada vano (se lee desde el atrio), directorios y cajero en el tramo de entrada, franja de piso del color de la galería siguiendo el pasillo.
- **Piso y techo:** una sola malla cada uno (polígono del contorno). Luz: lámparas emisivas cada 5 m (sin costo de luz) y **3 luces puntuales por anillo** (6 en total).
- **Las avenidas** norte y sur del exterior se corrieron de z = ±46 a **±112** (`07_exterior_bogota.js`) para dejar sitio a las galerías.

### Archivos
- `mundo/06_interior/21_mall_galerias.js` (**nuevo**): `GALERIAS` (definición de los dos anillos: se pueden mover vanos, tamaño y nombres desde ahí), `galeriaAbre`, `galeriaFondo`, `galeriaPortal`, `galeriaOffs`, `mallGalerias`, `nxGaleria`. Reutiliza `nxBase`, `nxLocal`, `nxMueble`, `nxManiqui` del anexo (no se tocaron).
- `mundo/06_interior/02_mall_recorrible.js` (2 cambios): la pared del fondo de los cuartos se parte donde hay vano (`galeriaFondo`; arriba del piso 1 sigue entera con su colisión) y, en la planta baja, los bays de los vanos se saltan (`galeriaPortal`).
- `mundo/06_interior/01_mall_cuatro_pisos.js` (1 línea: `mallGalerias(...)` después de `mallAnexo`) · `mundo/06_interior/07_exterior_bogota.js` (las 2 avenidas).
- `docs/herramientas/prueba_galerias.js` (**nueva**): relleno de celdas con la colisión real.

### Pruebas
- `node docs/herramientas/prueba_galerias.js` → **TODO OK (21 comprobaciones)**: se entra a pie por los 4 vanos desde el atrio; todo el eje de los dos anillos es transitable; **con un vano tapado se alcanza todo el anillo por el otro** (en los dos sentidos, para las dos galerías); a la puerta de los 22 locales y de las 2 anclas se llega a pie; el interior está **sellado** (ninguna celda alcanzable queda fuera de los locales exteriores).
- Siguen pasando: `prueba_mall_recorrible`, `prueba_mall_interior`, `prueba_puesto_de_control`, `prueba_nivel4`, `prueba_escaleras_electricas`, `prueba_escaleras_y_baldosa`, `prueba_anexo_rotonda/alas/niveles/locales/comidas/cine`, `prueba_timewarp` y `prueba_capitulos`.
- `prueba_misiones` **ya fallaba antes de v178** (en el zip v177 sale igual: misiones en 0, «puede terminar: false», exit 1); no se tocó ni empeoró. Conviene revisarla aparte.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL acá). Mirar a ojo: los cartelitos de los vanos, que los diagonales no se vean desnudos, el brillo del interior de los pasillos (solo 3 luces + paneles) y si el techo de 5,6 m se siente bajo al lado del atrio.
- **Peso:** +1.800 objetos antes de fusionar (≈ +25 %), +633 colisionadores (las diagonales se frenan con bloques de 1 m) y +6 luces puntuales. Mirar los cuadros por segundo; si bajan, quitar luces o muebles de las anclas.
- Las galerías son **solo de planta baja**: el piso 1 al 3 no tiene ramales. No se conectan con el anexo «Plaza de las Américas» (sigue siendo por la avenida).
- Las anclas tienen la puerta chica de `nxLocal` (3,2 m) y interior sencillo (góndolas y maniquíes). Las Sombras del apagón no están pensadas para las galerías (no se probó).


## v179 · Más rotondas, unidas entre sí
- **5 rotondas** (antes 2): NORTE y SUR siguen donde estaban (la SUR crece 2 m de fondo para poder abrir su pasarela); nuevas **NORESTE** (sale del atrio por 2 vanos, g = 15 y 18), **NOROESTE** y **SURESTE** (sin salida al atrio: se llega por pasarela). Definidas en `GALERIAS.def` (`mundo/06_interior/21_mall_galerias.js`).
- **3 pasarelas cubiertas** de 8 m de ancho: NOROESTE ⇄ NORTE (16 m), NORTE ⇄ NORESTE (24 m), SUR ⇄ SURESTE (14 m). Letreros colgantes en cada boca, franja de piso que cambia de color a mitad de camino, bancas, materas, directorio, basureros, luz, y un café en la más larga.
- **Más cosas** (nuevo `22_mall_rotondas_extra.js`): fuente central con medallón de piso en cada rotonda, quioscos en los tramos laterales, banderines colgantes, 3 vecinos por rotonda, y **anclas con rubro propio**: hipermercado (góndolas de comida, 4 cajas, carritos), gimnasio (cintas, press de banca, espejo) y plaza de comidas (12 mesas, 2 puestos con cocinero), además de las 2 tiendas de ropa de v178.
- Los carros decorativos que quedaron dentro de las rotondas al correr las avenidas (v178) vuelven a las avenidas (z ±106 / ±118).
- Prueba nueva `node docs/herramientas/prueba_rotondas.js [plano.json]` (reemplaza a `prueba_galerias.js`): **TODO OK** — se entra por los 6 vanos del atrio, todo el eje de las 5 rotondas y las 3 pasarelas se recorre a pie, NOROESTE y SURESTE quedan aisladas sin su pasarela, con un vano tapado se llega por el otro, a la puerta de los 41 locales y al fondo de las 5 anclas, y no hay fugas al exterior. `prueba_mall_recorrible.js`: el chequeo de pared del norte se movió a x = −2 (en x = −12 ahora hay un vano).
- **No visto en navegador** (sin WebGL acá). A ajustar a ojo: altura de los letreros colgantes, proporciones de la fuente y de las islas, rendimiento (+11 luces puntuales, las reparte el pool).

## v180 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 7 de 7 (cajeros, baños, letreros, mobiliario y gente) — CIERRE DEL ANEXO
**Qué cambia:** el anexo queda terminado y puesto sobre tu v179 (con las galerías y rotondas del atrio, que no se tocaron). Además de la parte 7, se corrigió un fallo de `nxLocal` y se agregó una prueba que recorre el anexo completo.

### Qué hay (coordenadas relativas al centro de la rotonda: u = x − cx, v = z − cz)
- **9 cajeros automáticos** (`nxMueble 'cajero'`, de frente al público): 3 en los tramos macizos de la pared interior del corredor (norte u 30,4 · sur u 30,4 · oeste v 30,4), 2 bancos de 2 contra el muro de la rotonda (a 22,5° y 337,5°), 1 en el lobby del cine y 1 en la zona de comidas. Cada punto lleva el letrero «CAJEROS 24 H». Se llega a todos a pie y frenan.
- **2 baños señalizados en el pasillo oeste** (HOMBRES ♂ y MUJERES ♀ con letrero de accesibilidad; u −57,5…−50,3, v 18…25,5 y 26…33,5): puerta de 2,6 m al pasillo, cubículos con puertas, lavamanos y espejos. La pared exterior oeste se parte donde van (`15_anexo_alas.js`). Con los de la zona de comidas y los del cine, el anexo tiene 6 baños.
- **Letreros de orientación** sobre los tramos macizos de pared: «◂ COMIDAS» y «BAÑOS ▸» (pasillo norte), «CINE ▸» (pasillo sur).
- **Mobiliario:** 20 bancas, 11 materas y 10 papeleras. En los 3 pasillos van en los extremos macizos de la pared interior (no en el eje); en cada ala, 2 materas, 1 banca y 1 papelera pegadas a las paredes; en cada nivel 2 y 3, 4 bancas contra el muro de cara al vacío (colisión solo en su nivel); 1 banca en cada puente.
- **17 personas nuevas:** guardias (rotonda, lobby del cine, zona de comidas), clientes (rotonda, alas, pasillos, niveles 2 y 3) y 2 espectadores en las salas 3 y 6, sobre su fila. Ninguna queda dentro de un mueble o pared.
- **Luces:** no se agregaron (14/14).

### Corrección en tu fragmento 11 (`nxLocal`)
- El dependiente de cada local se creaba con `T.npc(…, p[0], 0)`: la z siempre valía 0, así que quedaba en la línea central del mall (varios dentro de la fuente de la rotonda o en medio del pasillo, y lo mismo pasaba con los locales de las galerías del atrio, que usan `nxLocal`). Ahora es `p[0], p[1]`. Es el único cambio al fragmento. Si preferías dejarlo tal cual, basta con volver ese valor a 0.
- Para que la prueba de locales siga midiendo solo el anexo, `nxLocales` guarda `ANEXO.cantIslas` (las islas de las galerías también suman a `stats.islas`).

### Archivos
- `mundo/06_interior/21_anexo_servicios.js` (**nuevo**): `nxServicios`, `nxBanoOeste`, `nxBancaY`.
- `mundo/06_interior/15_anexo_alas.js` (la pared exterior oeste, 1 línea) · `14_anexo_armado.js` (1 línea) · `11_anexo_locales.js` (la corrección de arriba) · `17_anexo_locales_alas.js` (`cantIslas`).
- `docs/herramientas/prueba_anexo_servicios.js` (**nueva**, 46 comprobaciones) · `prueba_anexo_completo.js` (**nueva**, 18 tramos) · `prueba_anexo_locales.js` (usa `cantIslas`).
- Datos: `ANEXO.servicios` (cajeros con su punto de frente, baños, cuentas, rango de gente `npc`).

### Pruebas
- `prueba_anexo_servicios.js` → **TODO OK**: se llega a los 9 cajeros y frenan; se entra a los 2 baños por el pasillo y son recintos sellados; los pasillos, las 4 alas, los anillos de los niveles 2 y 3 y los dos puentes siguen recorribles con los muebles; la gente no está dentro de nada y los dependientes de los locales del anexo están dentro de su local.
- `prueba_anexo_completo.js` → **TODO OK**, sin teletransportes y con la colisión real: plaza → portal → corredor abovedado → rotonda → escaleras eléctricas al nivel 3 → anillo y puente → baja por el carril que baja → ala norte → pasillo norte → zona de comidas (un puesto) → esquina oeste → pasillo oeste (entra y sale del baño) → pasillo sur → cine (control de boletos, sala 3 hasta la última fila y vuelta) → ala este → rotonda → sale por la entrada.
- Siguen pasando todas las del anexo (`rotonda`, `alas`, `niveles`, `locales`, `comidas`, `cine`), `prueba_rotondas`, `prueba_mall_recorrible`, `prueba_mall_interior`, `prueba_nivel4`, `prueba_escaleras_electricas`, `prueba_escaleras_y_baldosa`, `prueba_puesto_de_control`, `prueba_timewarp` y `prueba_capitulos`. `prueba_misiones` falla igual que en tu v179 sin mis cambios (misma salida).
- Nota: con las galerías y rotondas del atrio, las pruebas de colisión que recorren todos los colisionadores tardan más (la de locales ronda los 2 minutos).

### Lo que NO está (pendientes honestos)
- **No se vio en navegador** (sin WebGL ni three.js real): revisar a ojo las bancas de los niveles, los letreros de orientación, los baños nuevos y que los personajes no se vean raros en las filas del cine.
- **El anexo no se conecta por dentro con el atrio del mall** (ni con las galerías ni las rotondas): se llega por la entrada monumental desde la plaza exterior.
- **Los niveles 2 y 3 de la rotonda no tienen locales**, solo anillo, puentes, mirador, bancas y gente.
- **Peso:** el mundo del mall pasa de 14.182 a 14.597 objetos nuevos antes de fusionar con la parte 7 (el anexo entero ronda los 9.300 de eso); si bajan los FPS, quitar primero las luces emisivas pequeñas de los locales y los muebles de las anclas.
- Las salas de cine no tienen público ni proyección; los comensales y espectadores están de pie; los cajeros no se pueden usar (son decorado); no hay baños en la rotonda ni en los niveles.


## v181 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 8 · CONEXIÓN POR DENTRO CON EL ATRIO
**Qué cambia:** el anexo ya no se alcanza solo por la plaza exterior: una **pasarela cubierta de 94,7 m** une el extremo este de su pasillo norte con la galería NOROESTE del atrio, y de ahí se sigue por las pasarelas de v179 (NOROESTE ⇄ NORTE) hasta el atrio. Es la primera de 4 partes para cerrar los pendientes de v180 (plan completo y prompts en `docs/PLAN_V181_PARTES.md`).

### Qué hay (coordenadas del mall: x = x − MALL.x, z = z − MALL.z)
- **Vano en el anexo:** la tapa maciza del extremo este del pasillo norte (u = +50,3) ahora deja un vano de 8 m (z 41,3…49,3) con una jamba de 1 m a cada lado.
- **Pasarela:** recta, eje z = 45,3 (`ANEXO.cz + ANEXO.Q`), de x = −298,7 a x = −204 (la pared oeste de NOROESTE). 8 m de ancho, cielo raso a 5,6 m, piso, cielo raso y techo de una caja cada uno, dos paredes con colisión, franja de piso que cambia de color a mitad de camino (azul oscuro → verde de NOROESTE), lámparas emisivas cada ~8 m y 3 luces puntuales repartidas (el pool las reparte; las 14 de `T.light` no se tocan).
- **Por dónde pasa:** por el norte de la plaza exterior (la baldosa llega a z = 42; la pasarela empieza en 41,3) y entre dos pilares del metro elevado (z = 40 y 60, a x = −234), con el techo de la pasarela muy por debajo del tablero (y = 12).
- **Vano en NOROESTE:** `GALERIAS.def` → NOROESTE gana el enlace `{ side: 'W', u: 45.3, to: 'PLAZA DE LAS AMÉRICAS' }`; el mecanismo de huecos de v179 quita el local exterior del tramo oeste (el que había en z 41,3…49,5) y deja 8 m abiertos. `galeriaPasarelas` ignora este enlace (solo procesa los de lado E).
- **Muebles y letreros:** letrero en cada boca («ATRIO · GALERÍAS · TIENDAS ▶» dentro, para quien sale del anexo; «◀ PLAZA DE LAS AMÉRICAS · CINE · COMIDAS» para quien viene del atrio) y dos carteles de pasarela sobre las paredes; 7 bancas y materas alternadas contra las paredes (nunca en el eje), directorios y basureros en las bocas y un **café («CAFÉ DEL PASAJE») al medio**, que ocupa el eje (se pasa por los lados).
- **Gente:** 1 guardia y 1 cliente. 
- **Tótem de la plaza:** estaba en (−252,2; z 44), justo en el camino; se movió a z = 37,5 (con sus dos letreros).

### Archivos
- `mundo/06_interior/23_anexo_conexion.js` (**nuevo**): `nxConexionAtrio` (la llama `mallGalerias` después de `galeriaPasarelas`; si NOROESTE no tiene el vano, no hace nada) y `CONEXION_NOMBRE`. Datos en `ANEXO.conexion` y `GALERIAS.data.conexion` (`x0, x1, z, hw, largo, eje`).
- Cambios mínimos: `15_anexo_alas.js` (la tapa este del pasillo norte → 2 jambas) · `21_mall_galerias.js` (el enlace W de NOROESTE y la llamada) · `13_anexo_entrada.js` (el tótem).
- `docs/herramientas/prueba_anexo_conexion.js` (**nueva**).
- `prueba_rotondas.js` y `prueba_anexo_alas.js`: se les agrega un tapón en el vano nuevo, para que sigan midiendo «las rotondas» y «el anexo solo» (sellados) como antes; la pasarela se prueba aparte.

### Pruebas
- `prueba_anexo_conexion.js` → **TODO OK**: existe y mide 94,7 m; sale a la altura del eje del pasillo norte y llega al vano de NOROESTE; se **camina** (con la colisión real, sin teletransportes) del pasillo norte hasta el vano de NOROESTE rodeando el café; por **relleno de celdas** (0,5 m, círculo de 0,38 m) desde el anexo se alcanzan toda la pasarela, todo el eje del anillo NOROESTE, la pasarela NOROESTE ⇄ NORTE, el vano de NORTE y el atrio, y desde el atrio se alcanzan el pasillo norte y la rotonda del anexo; las paredes frenan en 5 puntos hacia los dos lados (bajo la plaza, bajo el metro, cerca de NOROESTE) y las dos jambas frenan; con un tapón en el vano no se pasa; el tótem ya no está en el camino; la gente no está dentro de nada.
- Siguen pasando: `prueba_anexo_rotonda/alas/niveles/locales/comidas/cine/servicios/completo`, `prueba_rotondas`, `prueba_mall_recorrible`, `prueba_mall_interior`, `prueba_nivel4`, `prueba_puesto_de_control`, `prueba_escaleras_electricas`, `prueba_escaleras_y_baldosa`, `prueba_timewarp` y `prueba_capitulos`. (`prueba_misiones` falla desde v179, se atiende en la parte 11.)

### Límites (honestos)
- **No se vio en navegador** (sin WebGL): mirar a ojo la pasarela larga (95 m: ¿se siente muy larga y uniforme?, ¿el techo de 5,6 m se ve bien contra el de 7,2 m del pasillo del anexo?), los letreros de las bocas, que el café del medio no se vea raro bajo el tótem y el cartel de la plaza, y cómo se ve el techo gris desde afuera al pasar la plaza.
- La pasarela es **de planta baja**: no hay conexión en los niveles 2 y 3.
- El camino anexo → atrio pasa por NOROESTE y NORTE (2 rotondas, ~160 m): sigue sin haber puerta directa del anexo al atrio.
- Hallazgo, no tocado: en `07_exterior_bogota.js` la línea de las avenidas norte y sur termina con un comentario que se «comió» la llamada `avenue(24, 300, -234, 0, true)` (la avenida oeste); hoy el suelo de ahí es el asfalto de la terraza y no se nota. Si alguna vez se ve el suelo raro bajo el metro, es por eso.

## v182 · ANEXO «PLAZA DE LAS AMÉRICAS» · PARTE 9 · LOCALES EN LOS NIVELES 2 Y 3 DE LA ROTONDA
**Qué cambia:** el anillo de los niveles 2 (y = 4,6) y 3 (y = 9,2) deja de ser solo paseo: tiene **11 locales** sobre su borde exterior, con puerta al anillo, vitrina, letrero y muebles según el rubro. Es la segunda de las 4 partes del plan de `docs/PLAN_V181_PARTES.md`.

### Qué hay (coordenadas relativas al centro de la rotonda; ángulo a = 0° hacia la entrada, 90° hacia +z)
| Nivel | Ángulo | Local | Rubro |
|---|---|---|---|
| 2 | 24° | GIMNASIO TITÁN | trotadoras, press de banca, mancuernas, espejo |
| 2 | 70° | ACADEMIA SABER | pizarrón, escritorio, pupitres |
| 2 | 160° | CLÍNICA DEL PARQUE | recepción, 2 camillas con cortina, cruz verde |
| 2 | 200° | BANCO PLAZA | 2 ventanillas con vidrio, bóveda |
| 2 | 290° | VIAJES CÓNDOR | 2 escritorios, globo, maletas, cartel de destinos |
| 2 | 336° | JUGUETERÍA LA CHISPA | estante de juguetes, 2 mesas de exhibición |
| 3 | 24° | ELECTRO ANDES | pared de 4 pantallas, 2 mostradores con portátiles |
| 3 | 110° | ÓPTICA VISIÓN | pared de monturas, mostrador, silla de examen |
| 3 | 201° | JOYERÍA EL ORO | 2 vitrinas con joyas, panel con franja dorada |
| 3 | 250° | PELUQUERÍA ESTILO | 4 sillones frente a espejos, repisa de frascos |
| 3 | 336° | CELULARES YA | 2 islas con teléfonos, 4 pantallas en la pared |

- **Medidas:** 9 m de frente por 3,4 m de fondo, cielo raso a 3,8 m (cabe bajo la losa del nivel de arriba, a 4,6 m). El frente queda en r ≈ 28,7 y el fondo en r ≈ 32,1; el paseo libre del anillo (r 24,6 → ~28,6) queda de unos 4 m.
- **Frente:** zócalo, vitrina de vidrio, dintel con letrero luminoso y puerta de 3 m al anillo. El pasillo central del local (|t| < 1,5 m) queda libre hasta el fondo.
- **Colisión solo en su nivel** (`y0 = nivel − 0,1`, `y1 = nivel + 4,0`), hecha con hileras de bloques cuadrados siguiendo cada pared o mueble, porque los locales están girados contra el anillo. Bajo el anillo se camina a nivel del suelo y desde el nivel 3 se pasa por encima de los locales del 2.
- **Dónde caben:** entre los obstáculos de cada nivel: bocas de las alas (45/135/225/315° ± 11°), ascensores (90° y 270°), puentes, descanso y llegada de la escalera, y la abertura de la C frente a la entrada. Las escaleras eléctricas, los 2 ascensores, los 2 puentes y el mirador de cada boca quedan intactos.
- **Dependientes (6):** Entrenador (gimnasio), Enfermera (clínica), Agente (viajes), Técnico (electrónica), Joyero (joyería) y Vendedor (celulares), cada uno dentro de su local y a la altura de su nivel. Llevan su propia etiqueta (no «DEPENDIENTE»), así que las pruebas de v180 de los locales de planta baja no los cuentan.
- **Luces:** no se agregó ninguna (siguen 14/14): el interior usa paneles emisivos (pantallas, espejos, cruz de la clínica, tira del cielo raso).
- **Cambios en lo anterior (mínimos):** en `21_anexo_servicios.js` las bancas de los anillos se movieron para no quedar dentro de un local (nivel 2: de 30/150/210/330° a 101/172/250/301° · nivel 3: de 28/112/248/332° a 78/153/185/281°) y las 2 personas de los anillos pasaron de 192° (nivel 2) y 16° (nivel 3) a 177° y 157°.

### Archivos
- `mundo/06_interior/24_anexo_locales_niveles.js` (**nuevo**): `nxLocalNivel` (genera un local en arco) y `nxLocalesNiveles` (los 11). Datos en `ANEXO.localesNiveles` (nivel, rubro, nombre, esquinas, rectángulo, puerta, frente, interior, fondo y dependiente de cada uno).
- `14_anexo_armado.js` (1 línea: llama a `nxLocalesNiveles` antes de `nxServicios`) · `21_anexo_servicios.js` (bancas y 2 personas, arriba).
- `docs/herramientas/prueba_anexo_locales_niveles.js` (**nueva**).

### Pruebas
- `prueba_anexo_locales_niveles.js` → **TODO OK**. Comprueba: 11 locales (6 + 5) con 11 rubros y 11 letreros distintos · cada uno cabe en la losa del anillo y sus ángulos no tocan bocas, ascensores, puentes ni escaleras · ninguno tapa los pozos de los ascensores, la torre de escaleras, el descanso ni los puentes · ninguno se pisa con otro · **se sube a pie** por las escaleras eléctricas y por el anillo se llega a la puerta de cada uno de los 11, se entra, se camina hasta el fondo del pasillo central y se vuelve a salir · las paredes del fondo y laterales frenan y el frente de vidrio frena a ambos lados de la puerta · vuelta completa al anillo de cada nivel por el paseo interior · bajo el anillo se camina libre y desde el nivel 3 se pasa sobre los locales del 2 · los puentes siguen recorribles · los 6 dependientes están dentro de su local, a su altura y no dentro de un mueble · ninguna de las 17 personas de v180 quedó dentro de un local · luces 14/14.
- Siguen pasando, sin tocarlas: `prueba_anexo_rotonda/alas/niveles/locales/comidas/cine/servicios/completo/conexion`, `prueba_rotondas`, `prueba_mall_recorrible`, `prueba_mall_interior`, `prueba_nivel4`, `prueba_puesto_de_control`, `prueba_escaleras_electricas`, `prueba_escaleras_y_baldosa`, `prueba_timewarp` y `prueba_capitulos`. `prueba_misiones` falla igual desde v179 (se atiende en la parte 11).
- Tiempos: la nueva tarda ~45 s; `prueba_anexo_locales` ronda los 2 min 25 s.

### Costo (para la parte 11)
- Con el contador del THREE simulado de las pruebas (que cuenta mallas y geometrías): de 17.473 a 17.972 (**+499**, unos 45 por local).
- Colisiones del mundo: de 5.146 a 5.720 (**+574**, unas 52 por local). Es lo que más pesa del cambio.
- Gente: de 133 a 139 (+6).

### Límites (honestos)
- **No se vio en navegador** (sin WebGL ni three.js real). Revisar a ojo: que los locales no se sientan chatos (9 m de frente por 3,4 m de fondo), que el paseo de ~4 m no quede angosto, que los letreros de arriba de las puertas y los del fondo se lean, que ninguno se vea oscuro sin luz propia y que los muebles se vean bien girados contra el anillo.
- Los muebles son cajas simples; la colisión es una aproximación por bloques (puede frenar unos centímetros antes que el dibujo).
- La vitrina de vidrio no tiene colisión propia: frena el zócalo, que cubre todo el frente salvo la puerta.
- No hay locales en los tramos libres cortos (entre un ascensor y un puente, por ejemplo) ni sobre las bocas de las alas.
- Los locales no tienen cajeros, baños ni público: eso es de las partes 10 y 11.

---
## v183 · LOCALES DE PLANTA BAJA · OBJETOS CON FORMA REAL (ya no cajas)
**Qué cambia:** el interior de los 69 locales que genera `nxLocal` (24 del anexo, las galerías del atrio y las rotondas extra) se rehízo. Antes cada rubro era 1 estante-caja con cajitas, un maniquí de 2 cilindros y una esfera, una mesa de 1 tabla. Ahora cada objeto tiene forma: **tornos** (botellas, frascos, jarrones, macetas, bustos), **toros** (anteojos, anillos, aros de percheros, dona), **esferas aplastadas** (peluches, hojas, bolas de helado), **cilindros ahusados** (patas, conos, pantallas de lámpara) y **planos con textura** (pantallas, menús, pósteres, pisos). La estructura del local (piso, techo, paredes, vitrina, puerta, letrero, colisión de paso) no cambió.

### Qué tiene cada rubro (planta baja)
| Rubro | Lo nuevo |
|---|---|
| Ropa | riel de prendas (camiseta con mangas) sobre pilas dobladas, percheros redondos, maniquíes con torso/cuello/cabeza/brazos/piernas o falda en la vitrina, probador con cortina y espejo, puf |
| Deportes | pared de zapatillas, camisetas colgadas, rack de mancuernas, jaula de pelotas, rollos de yoga, saco de boxeo, maniquíes deportivos |
| Calzado | paredes de zapatillas y tacones, isla redonda con pedestal, banca de prueba con medidor de pie, cajas apiladas |
| Tecnología | pared de TV con pantallas, mesas con laptops y teléfonos en soporte, pared de audífonos, parlantes torre, bancos |
| Librería | estantes de libros de lomos distintos, mesa de novedades con pilas, sillón con lámpara de pie, globo terráqueo |
| Juguetería | oso gigante, casita de muñecas, pirámide de cubos, ositos y autitos en estantes, globos, alfombra de colores |
| Café | barra con máquina de espresso, molino, pastelera de vidrio (pasteles, donas, croissants), menú en pizarra, trasbarra, lámparas colgantes, mesas redondas con sillas |
| Heladería | heladera con tinas de colores, cucuruchos, menú, cono gigante, taburetes, piso ajedrezado |
| Farmacia | estantes con frascos/cajas, góndolas de dos caras, vitrina de mostrador, cruz verde luminosa, balanza, sillas de espera |
| Joyería | vitrinas con bustos y collares, relojes y anillos, sillones, caja fuerte, araña de luces |
| Óptica | pared de anteojos, vitrinas con armazones, tabla de letras, sillón de examen con foróptero |
| Regalos | jarrones con flores, velas, cajas con moño, ositos, mesa central, globos, cestas |
Todos: **piso con textura por rubro** (madera, goma, baldosa, mármol, ajedrez), zócalo, franja de color, riel de luces con focos, **letrero del fondo con el lema del rubro**, mostrador con terminal de cobro (pantalla, lector, impresora) y dependiente **detrás del mostrador**.

### Cómo está hecho
- `10_anexo_objetos.js` (**nuevo**): `nxFrame` (marco de un local: sistema u/v con primitivas de geometría compartida: una sola caja unitaria que se escala, un cilindro por relación de radios…, y sub-grupos girados), `nxTex` y la biblioteca `NXO` (maniquí, prenda, perchero, mostrador, caja registradora, silla, mesa, planta, lámpara, zapatilla, laptop, teléfono, TV, oso, anteojos, helado, taza, etc.).
- `10_anexo_rubros.js` (**nuevo**): `nxInterior` (reparte caja, estantes de pared y muebles respetando la puerta y el pasillo central), `NXK` (un diseño por rubro) y `nxPiso`.
- `11_anexo_locales.js`: el bloque de interior ahora llama a `nxInterior`.
- **Reglas de espacio:** puerta y pasillo central (|u − du| < 1,15 m) libres hasta el fondo; los estantes laterales solo en locales de ≥ 9 m; muebles repartidos con `c.spots` (máx. 4); colisión solo en mostradores, estantes y muebles grandes.

### Peso (importante)
- Objetos del mundo antes de fusionar: **11.586 → ~28.600** (+17.000 para los 69 locales; ≈ 200 mallas por local mediano, más en las anclas). Colisiones: 5.720 → ~5.950.
- Se fusionan igual en el arranque del mall (StaticBatch). Si el arranque o los FPS se resienten, la palanca es `pitch` en `NXO.estante` (separación de productos, hoy ×1,3) y los topes de `c.spots`/`c.back`/`c.sides` en `nxInterior`. Queda para la parte de rendimiento.

### Verificación
- Visor de prueba con three.js real (no va en el zip): cada rubro se dibujó desde la puerta y desde arriba. **Pasan** las pruebas del anexo (locales, alas, rotonda, conexión, servicios, comidas, cine, niveles, locales de niveles), `prueba_mall_recorrible`, `prueba_rotondas` y `prueba_nivel4`. `prueba_misiones` sigue fallando igual que desde v179 (no es de esta versión).
- **No lo vi dentro del juego**: revisar a ojo la sensación de escala (zapatillas y anteojos se ven chicos al fondo), pisos y el café/heladería.


## v184 · LAS ROTONDAS DEL ATRIO EN LOS 4 NIVELES + PISO DEL ATRIO
**Pedido:** «que esos hexágonos (las 5 rotondas octogonales de v178/v179) estén en los tres pisos, y que el piso de esos sea el mismo del atrio».
Hasta v183 las rotondas y sus pasarelas existían solo en la planta baja, con piso liso beige. Ahora se repiten en los **pisos 1, 2 y 3** (y = 4,6 · 9,2 · 13,8) y todo su piso lleva el **porcelanato del atrio** (`mallBaldosaTex`, 0,75 m, mismas UV en metros del mall).

### Qué cambia
- **Rotondas en cada piso:** el mismo octógono (NORTE, SUR, NORESTE, NOROESTE, SURESTE), con locales a los dos lados (40 por nivel, 160 con la planta baja; rubros rotados para que no se repitan piso a piso, **sin dependientes**), diagonales con letrero «… · NIVEL n», bancas y materas, lámparas emisivas y las **3 pasarelas** (NOROESTE ⇄ NORTE ⇄ NORESTE, SUR ⇄ SURESTE) en cada nivel.
- **Entrada desde el atrio en cada piso:** los 6 vanos (g = 5, 8, 11, 14, 15, 18) se abren ahora en los **4 niveles**: se sale de la galería del atrio por el pasillo de 8 m (piso de baldosa, dintel con el cartel «GALERÍA … · NIVEL n») hasta el anillo. La pared del fondo de los cuartos (`galeriaFondo`) solo deja el canto de la losa sobre cada hueco.
- **Manzana del centro:** en la planta baja sigue la tienda ancla con su interior; en los pisos de arriba queda **cerrada** (muro liso con el cartel «NOMBRE · PLANTA BAJA»).
- **Pasarela al anexo (v181):** sigue siendo solo de planta baja; en los pisos de arriba el vano oeste de NOROESTE se cierra con un muro y el cartel «SOLO PLANTA BAJA».
- **Piso = el del atrio:** en las rotondas (planta baja y pisos), las pasarelas, el pasillo del vano y la pasarela al anexo. Se conserva la franja fina de color de cada galería como guía (se quita borrando el bloque `franja central del piso` de `nxGaleria`).
- **Altura de piso 4,6 m** (`GALERIAS.HC`, antes 5,6): el cielo raso de un nivel es el piso del siguiente (con 5,6 m chocaba con la losa del piso 1 a 4,6 m). Locales y ancla de 5,2 → 4,4 m; letreros colgantes de las pasarelas bajaron ~1 m. El techo exterior solo va en el piso 3.
- **Pisos caminables y colisiones:** cada anillo y cada pasarela registran su piso (`floors`) a su altura. Las colisiones de la planta baja de las rotondas eran **infinitas en altura** y habrían tapado los pisos de arriba: ahora todo se arma dentro de `nxNivel(Y, fn)` que las acota (y sube mallas, luces y gente al piso).

### Archivos
- `mundo/06_interior/25_mall_rotondas_niveles.js` (**nuevo**): `nxNivel`, `galeriaTilePoly`, `nxRotondasNiveles`.
- `21_mall_galerias.js`: `GALERIAS.HC` 4,6 · `nxGaleria(T, r, ri, lvl)` (lvl 0 a 3) · `galeriaFondo` y `galeriaPortal(…, k)` para los 4 niveles · `mallGalerias` arma la planta baja dentro de `nxNivel(0, …)` y llama a `nxRotondasNiveles`.
- `22_mall_rotondas_extra.js` (`galeriaPasarelas(T, lvl)`), `23_anexo_conexion.js` (piso de baldosa, letreros más bajos), `02_mall_recorrible.js` (el vano se abre en los 4 niveles).

### Pruebas
- **Nueva:** `node docs/herramientas/prueba_rotondas_niveles.js` → por cada piso 1 a 3: se llega a pie desde la galería del atrio a todo el eje de las 5 rotondas, por los 6 vanos, a las 3 pasarelas y a la puerta de los 40 locales; la manzana y el vano al anexo están cerrados; sellado (0 fugas, con la puerta a la terraza tapada); hay piso bajo todo el recorrido (`groundAt`); las colisiones de las rotondas tienen altura. Con la planta baja: `prueba_rotondas.js` sigue **TODO OK**.
- `prueba_mall_recorrible.js`: el chequeo de comidas pasa de ≥ 14 a ≥ 12 (los vanos del piso 1 reemplazan 1 local de cine, 1 de arcade y 3 de comidas).

### Peso
- Antes de fusionar: **8.454 → 12.169 objetos** (+3.715) y **5.948 → 10.205 colisionadores** (+4.257; el jugador los recorre todos en cada cuadro: sigue siendo poco, pero es lo primero a recortar si hay lentitud). Sin luces puntuales nuevas. En la parte 11 (rendimiento) conviene bajar los interiores de los locales de arriba.

### Límites (honestos)
- **No se vio en navegador** (sin WebGL acá). Mirar a ojo: el piso de baldosa dentro de las rotondas (¿se ve igual que el del atrio?), las franjas de color encima, los dinteles de los vanos en cada piso, que el techo de 4,6 m no se sienta bajo, y que los locales de arriba (sin gente) no se vean vacíos.
- Los pisos de arriba **no tienen escaleras propias**: se llega por las del atrio y la galería de cada piso.
- Los locales de cine/arcade/comidas del piso 1 que caían justo sobre los vanos (g = 5, 8, 11, 14, 15) ya no existen.
- La manzana central de arriba es muro macizo: no hay ancla en los pisos 1 a 3.

## v186 · ANEXO · PARTE 10 · CINE CON PÚBLICO Y PROYECCIÓN, COMENSALES SENTADOS
(La v185 fue solo cambios del menú, hechos por Sebas; esta versión parte de ella sin tocarlos.)
**Qué cambia:** el cine y la zona de comidas dejan de estar vacíos.
- **Proyección:** en las 8 salas la pantalla muestra una escena de color (cielo, colina y sol, distinta por sala) con el título abajo, todo con material emisivo (sin luces nuevas).
- **Haz del proyector:** un cono translúcido aplastado desde el fondo de cada sala hasta la pantalla (1 malla por sala, sin colisión).
- **Público:** 5 espectadores por sala (40 en total), sentados de espaldas a la puerta y mirando la pantalla, repartidos en las filas 3 a 11 y siempre **dentro de un bloque de butacas** (nunca en un pasillo ni en la misma butaca).
- **Comidas:** 15 comensales sentados (en 8 de las 12 mesas redondas y en las 3 largas), mirando a la mesa, cada uno con su bandeja.
- **Gente sentada:** los personajes del motor no tienen pose sentada, así que es el modelo simplificado «torso + cabeza + pelo» (3 cajas) sobre el asiento. No tiene colisión propia: frenan la butaca y la mesa, como antes, y los pasillos quedan igual de libres.
- **Peso:** +220 objetos antes de fusionar (12.169 → 12.389; tope del plan: 250). Colisiones y luces sin cambios.

### Archivos
- `mundo/06_interior/26_anexo_vida.js` (**nuevo**): `nxVida`, `nxSentado` · `14_anexo_armado.js` (1 línea: llama a `nxVida` al final de `nxServicios`).
- `docs/herramientas/prueba_anexo_vida.js` (**nueva**, 11 comprobaciones). Datos: `ANEXO.vida` (público con sala, fila y posición; comensales).

### Qué no pude ver
- **No se vio en navegador.** Revisar a ojo: que la escena de la pantalla se lea como una película (¿demasiado simple?), que el haz no moleste ni se vea como una caja, que la gente de cajas no se vea rara de espaldas y que los comensales no parezcan flotar en la silla.
- La gente sentada no se mueve ni tiene cara; el público no cambia de película ni reacciona.

## v187 · LA TIENDA ANCLA TAMBIÉN EN LOS PISOS DE ARRIBA (manzana central de las 5 rotondas)
**Pedido:** «ancla con interior y un piso extra en la manzana central». En v184 la manzana central de los pisos 1 a 3 quedaba cerrada con un muro liso. Ahora **cada piso de la manzana es un nivel más de la tienda ancla**: «NOMBRE · NIVEL n», con su puerta al anillo, su vitrina y letrero, y el interior según el rubro (ropa, supermercado, gimnasio, plaza de comidas), de 24 m de fondo, igual que en la planta baja. Así cada ancla tiene 4 niveles (planta baja + 3).
- Sin dependientes ni cocineros arriba (`galeriaAncla(…, up)` omite los `T.npc`); los muebles frenan solo en su piso; sin luces nuevas.
- Archivos: `21_mall_galerias.js` (`nxGaleria`: el bloque del ancla ya no distingue planta baja de pisos) y `22_mall_rotondas_extra.js` (`galeriaAncla` con `up`).
- Prueba: `prueba_rotondas_niveles.js` cambia el chequeo «manzana cerrada» por «se entra al ancla y se camina hasta el medio de su fondo» en cada piso y rotonda: TODO OK.
- Interpretación: leí «un piso extra» como un nivel de ancla por cada piso. Si querías algo distinto (por ejemplo una ancla de dos pisos con escalera interior, o un piso más sobre el techo), decímelo.
- Peso: +1.581 objetos (12.389 → 13.970) y +561 colisionadores (10.205 → 10.766) antes de fusionar; sin luces nuevas. No se vio en navegador.

## v189 · PARTE 11b · RENDIMIENTO DEL CAPÍTULO 2 (carga del mall + colisión) y `prueba_misiones` arreglada
**Pedido:** «optimiza el capítulo 2» (parte 11b del plan: bajar peso del mall y revisar `prueba_misiones`).

### Medición (three.js r128 real en Node, sin GPU; antes → después)
| | v188 | v189 |
|---|---|---|
| Fusión estática (StaticBatch) al entrar al mall | ≈ 5,0 s | ≈ 1,3 s |
| `mall.show()` completo | ≈ 6,8–7,5 s | ≈ 2,8 s |
| Colisión del jugador (3 pasadas, 11.104 cajas) | 1,8 ms por cuadro | 0,10 ms por cuadro (18×) |
| Bloques fusionados / triángulos | 1.707 / 1.931.290 | idénticos (mismo hash) |
Dónde estaba el peso: ~70.000 mallas antes de fusionar; 79 % de `10_anexo_objetos.js` (biblioteca NXO de v183), de ellas ~29.000 son productos de estantes (`NXO.estante`: pila, pg, lib, pz, pp…). Luces: no pesan (pool de 8 reales, 180 virtuales). Triángulos: esferas ≈ 29 %, cajas 26 %, cilindros 16 %, toros 12 %.

### Qué cambió
- `mundo/00_rendimiento/01_agrupar_estatico.js`: fase 1 cuenta vértices/índices por bloque, fase 2 escribe en arreglos tipados exactos (antes `push` de ~10 M de números + copia a Float32Array); las mallas originales se retiran por padre (antes `remove` una por una, cuadrático). Resultado bit a bit igual.
- `mundo/01_base/02_rejilla_de_colisiones.js` (**nuevo**): `ColGrid` (celdas de 8 m) → `world.colNear(x, z, r)` (índices ordenados, mismo orden que `colliders`) y `world.colTouch()`. Se rearma si cambia el largo de `colliders` o se llama `colTouch()` (puertas del mall en `02_mall_recorrible.js`, muro del apagón en `07_el_apagon.js`). Las cajas `dyn = true` (puertas de ascensor, `16_anexo_niveles.js`) y las enormes se revisan siempre.
- `motor/player/03_…`: `_collideStatic` usa `colNear` solo si el mundo lo ofrece (el cap. 1 no cambia). Si un empujón se aleja > 0,8 m, repite esa misma pasada completa → resultado idéntico al de antes.
- `docs/herramientas/prueba_misiones.js` y `prueba_puesto_de_control.js`: esperaban `bound.x === 1300` (desde v172 es 1700) y por eso nunca exploraban; ahora `>= 1300`. `prueba_misiones` pasa completa (7 misiones, apagón, final).
- Pruebas nuevas: `prueba_rejilla_colisiones.js` (~20.000 posiciones: azar, bordes, dentro de bloques, puertas, ascensores, apagón; 0 diferencias) y `prueba_agrupar_estatico.js` (v189 vs `ref/agrupar_estatico_v188.js` con three real; se salta si no hay three).

### Pendiente / límites
- **No se vio en navegador.** Los FPS en tu PC no están medidos. Para comparar: `window.REFUGIO_NOBATCH = true` apaga solo la fusión.
- No se recortaron objetos ni luces en origen (cambiaría lo que se ve). Palancas si hace falta: `pitch` en `NXO.estante` (hoy ×1,3), segmentos de esferas pequeñas (`B.sph`, hoy 8) y toros (`B.tor`, 6×14), y celdas de detalle más chicas en StaticBatch.
- La construcción de ~70.000 mallas (≈ 1,5 s) sigue ahí: bajarla exige alimentar el fusionador directo desde `B.box/cyl/sph` sin crear `THREE.Mesh`.


## v190 · PARTE 11 · Baños en la rotonda y cajeros usables
- **Baños (6):** HOMBRES ♂ / MUJERES ♀ en la rotonda del anexo: planta baja (77,5° y 102,5°), nivel 2 (182° y 259°) y nivel 3 (165,9° y 175,8°). Archivo nuevo `mundo/06_interior/27_anexo_banos_rotonda.js` (`nxBanoRotonda`, `nxBanosRotonda`), llamado desde `14_anexo_armado.js`. Se anotan en `ANEXO.banosRotonda`; `ANEXO.servicios.banos` sigue siendo el par del pasillo oeste. Total de baños del anexo: 2 (pasillo oeste) + 2 (comidas) + 2 (cine) + 6 (rotonda) = 12. Sin luces nuevas. La clienta del nivel 2 pasó de 177° a 168°.
- **Cajeros usables:** `05_explorar_el_mall.js` (bloque «v190 · cajeros»): [E] / A del mando muestra «SIN SERVICIO · SIN ENERGÍA EN LA RED», luego «ERROR 51…», luego una frase de Fede. No entrega nada ni toca misiones. Cubre los 9 del anexo y los del atrio (`21_mall_galerias.js` ahora los anota en `galerias.data.cajeros`).
- **Mapa:** muestra los baños nuevos por piso.
- **Pruebas:** `prueba_anexo_banos_rotonda.js` (127 OK) y `prueba_anexo_cajeros.js`.
- **No visto en navegador.** Rendimiento no medido tras esta parte. Pendiente de correr: anexo_comidas, anexo_locales, anexo_rotonda, rotondas, rotondas_niveles, mall_recorrible, puesto_de_control, rejilla_colisiones, nivel4.

## v192 · ENTRADAS NORTE (las 2 del plano)

**Qué cambia:** el extremo norte de GALERÍA NORTE (x −112) y de GALERÍA NORESTE (x −32) se abre en un túnel de 8 m (z 70…76) hacia un vestíbulo de 20 × 14 m (z 76…90, techo 6,4 m) con fachada de vidrio al norte, puertas selladas («CERRADO POR SEGURIDAD»), marquesina, bolardos y jardineras afuera; adentro bancas, materas, directorio, cajero y una guardia.
- Archivos: `mundo/06_interior/29_entrada_norte.js` (nuevo, `nxEntradaNorte`, `ENTRADAS_NORTE`) · `21_mall_galerias.js` (`entN`, `holeOf` i = 4, llamada) · `07_exterior_bogota.js` (torres del norte omitidas cerca de las entradas) · `trama/04_decision/08_mapa_del_mall.js` (túnel, vestíbulo, rótulos y flechas).
- Solo planta baja; las puertas llevan colisión (no se sale a la avenida). NORTE queda con 8 locales y NORESTE con 8 en planta baja.
- Pruebas: `prueba_entradas_norte.js` (nueva) y `prueba_rotondas.js` (el «sellado» admite el túnel y el vestíbulo). Detalle en `CAMBIOS_v192_ENTRADAS_NORTE.txt`.
- Pendiente: parqueadero subterráneo de autos; pisos de arriba del anexo; revisión a ojo en el navegador.

## v193 · PARQUEADERO SUBTERRÁNEO (sótano)

Sótano 1 bajo la Galería Suroeste (x −203,2 … −105,2 · z −59 … −25,9 · piso y = −4,6), con 2 escaleras desde la galería (OESTE arriba en x −191,8 · ESTE arriba en x −121; z −37 … −33,8), 4 hileras de bahías, columnas, ~40 carros y un vigilante.
- Archivos: `mundo/06_interior/30_sotano.js` (nuevo) · `28_galeria_suroeste.js` (la baldosa deja los huecos) · `21_mall_galerias.js` (llama a `nxSotano` antes de la galería) · `02_mall_recorrible.js` (`groundAt` entiende `sub:'ramp'` / `sub:'deep'`) · `trama/04_decision/08_mapa_del_mall.js` (escaleras y rótulo en el mapa).
- Regla de física: los pisos `sub` mandan sobre el suelo y = 0; `sub:'deep'` solo vale si ya estás abajo (y < −1). Las colisiones del sótano llevan y0/y1 propios.
- Prueba: `prueba_sotano.js`. Detalle en `CAMBIOS_v193_SOTANO.txt`.
- Pendiente: pisos de arriba del anexo; rampa de carros; revisión a ojo en el navegador.


## v194 · LOS DEL SÓTANO (misión opcional)
Al terminar «La otra voz» (radio), se abre una misión opcional: la radio avisó «no abran la puerta del sótano». Fede baja por la escalera OESTE de la Galería Suroeste y oye golpes en una barricada en la esquina suroeste del sótano (x −203,2…−199,4 · z −58,8…−41,6, piso y = −4,6).
- Pasos: escuchar la barricada → buscar la llave del candado (cerca del vigilante, x −171,5 · z −33,4) → abrir. Detrás hay 4 sobrevivientes (Marta, Tomás, Lucía, don Gilberto) que se pueden hablar. Marta era «la otra voz»: el sargento los mandó a bajar y los dejó encerrados («esto es un cebo de luz»).
- Es OPCIONAL: no cuenta para «MISIONES x/7» ni para poder cerrar el capítulo. Si se hace, Laura reacciona en el cierre.
- Archivos: `trama/04_decision/09_los_del_sotano.js` (nuevo) · `06_misiones_del_refugio.js` (ganchos `hooks.lines` y `hooks.guideExtra`) · `05_explorar_el_mall.js` (crea la misión, la actualiza por fotograma y suma la línea de Laura).
- Sin luces nuevas (la lámpara es una malla). Colisiones de la barricada con y0/y1 propios; al abrir se anulan.
- Prueba: `docs/herramientas/prueba_misiones.js` (ahora incluye el sótano; TODO OK). No se vio en un navegador.

## v195 · LOS DEL SÓTANO, parte 2: el sargento responde
Tras abrir la barricada, la misión sigue (opcional): hablar con el sargento («Abrí la barricada…»). Admite que mandó callar a once personas; accede a que suban. Con un fundido, Marta, Tomás, Lucía y don Gilberto pasan a la Galería Suroeste (planta baja, cerca de la escalera oeste) y cambian sus frases. Objetivo y guía apuntan al sargento mientras falta.
- Archivos: `trama/04_decision/09_los_del_sotano.js` (hook `hooks.sgt` encadenado con el del apagón) · `05_explorar_el_mall.js` (le pasa `sgt` y `getReg`) · `prueba_misiones.js` (comprueba que suben).
- No se vio en un navegador. Mirar: que los 4 queden en puntos libres de la galería y no dentro de jardineras.

## v196 · LOS DEL SÓTANO, parte 3: Sombras en la galería
Cuando los 4 sobrevivientes ya subieron (v195), ~25 s después y con Fede a menos de 40 m (y sin apagón en curso), aparecen 2 Sombras en la Galería Suroeste atraídas por la luz. Se acercan hasta ~3 m del grupo y esperan: hay que alumbrarlas con la linterna ([E] «Alumbrar a las Sombras con la linterna», 3 veces cerca del grupo). Cada [E] las empuja 5 m; a la 3ª se disuelven. Sin muertes ni castigo. Objetivo y guía muestran el avance (n/3); al terminar cambian las frases de Marta y don Gilberto.
- Archivos: `trama/04_decision/09_los_del_sotano.js` (startEvent, alum, evTick; `__SOTANO.force()` y `.saved()` para pruebas) · `prueba_misiones.js` (fuerza la escena y alumbra 3 veces).
- Las Sombras usan `Characters.makeShadow` y `goTo`; no las toca la IA del apagón. No se vio en navegador: mirar que se acerquen sin atravesar jardineras de forma fea y que la linterna (mirar de frente) se sienta coherente aunque aquí basta con [E].

## v197 · RAMPA DE CARROS del sótano a la avenida sur
Rampa de 7,2 m (2 carriles) en el muro sur del sótano (x −118,6 … −111,4), techada hasta z −75 y a cielo abierto después; sube hasta la avenida sur (y = 0 en z −97, ~14 % de pendiente). Portal con postes, dintel y dos rótulos («SALIDA VEHICULAR · AVENIDA SUR» y «RAMPA ▾ SÓTANO 1 · ALTURA MÁXIMA 2,1 m»), muros laterales con borde de 0,35 m sobre la calle y luminarias bajo la losa. Se quitaron los 2-3 carros de la fila D frente a la boca. El vigilante ahora dice que la rampa sale a la avenida pero nadie la usa.
- Archivo: `mundo/06_interior/30_sotano.js` (bloque «v197 · RAMPA DE CARROS»; datos en `GALERIAS.data.sotano.rampa`). Física: dos pisos `sub` con `ramp.axis = 'z'` (tramo alto `sub:'ramp'`, tramo bajo y descanso `sub:'deep'`).
- Pruebas: `prueba_sotano.js` (6 comprobaciones nuevas: bajar, subir, muros laterales, boca sin carros, bajo la losa) · `prueba_rejilla_colisiones` · `prueba_entradas_norte` · `prueba_misiones` siguen OK.
- No se vio en un navegador. Mirar: el portal desde la calle, que el piso inclinado no deje huecos visibles con los muros, y la rampa en el MAPA (todavía no se dibuja).

## v198 · LOS DEL SÓTANO, parte 4: en el apagón y en el final
- **Apagón:** si los 4 sobrevivientes ya subieron, cuando empieza el apagón (fase ≥ 2) se juntan bajo la luz roja de emergencia (MX−120, MZ+6): Marta avisa que la luz roja las frena y sus frases cambian. Si la escena de Sombras de la galería estaba en curso, se resuelve sola. Al volver la luz regresan a la Galería Suroeste con frases nuevas.
- **Final:** antes del cierre con Laura (enfermería), Marta aparece junto a Laura (fundido), agradece y avisa: la radio volvió a hablar y «no éramos los únicos escondidos en este mall» (gancho para el capítulo 3). Solo se ve si subieron los sobrevivientes.
- Archivos: `trama/04_decision/09_los_del_sotano.js` (aTick, finale) · `05_explorar_el_mall.js` (1 línea) · `prueba_misiones.js` (comprueba reunión, regreso y final).
- No se vio en un navegador. Mirar: que Marta no quede metida en una cama o mueble de la enfermería, y que los 4 junto a la luz roja no queden dentro de un mueble.
