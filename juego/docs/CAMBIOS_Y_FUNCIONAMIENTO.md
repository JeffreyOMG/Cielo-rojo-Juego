# REFUGIO YA · Capítulo 1: «El Trébol»
**Documento de cambios, funcionamiento e historia** (todas las versiones, hasta la V4 «corregida»)

Proyecto: HTML + CSS + JavaScript + Three.js r128 (sin instalar nada, solo un servidor local).

---

## 1. Cómo ejecutarlo

1. Descomprimir el ZIP y entrar a la carpeta `cielo-rojo-3d`.
2. Abrir una terminal ahí y ejecutar: `python -m http.server 8000`
3. Abrir `http://localhost:8000` en el navegador (necesita internet para cargar Three.js y la fuente Lilita One).
4. Pulsar **«Haz clic para jugar»**.

### Controles

| Acción | Teclado y ratón | Mando Xbox |
|---|---|---|
| Moverse | W A S D | Stick izquierdo |
| Mirar | Ratón | Stick derecho |
| Correr | Shift | L3 / RT |
| Interactuar / hablar / agarrar / cobrar | E | A |
| Teléfono (abrir/guardar) | Q | X |
| Navegar el teléfono | Flechas o W A S D · Enter · Backspace | Cruceta · A aceptar · B volver |
| Interruptor de la bodega (estando cerca) | F | (sin botón asignado) |
| Pausa / liberar el ratón | Esc | Menú |

---

## 2. Estructura de archivos

```
cielo-rojo-3d/
├── index.html      Pantalla de inicio, HUD, objetivo y el teléfono (HTML)
├── css/style.css   Estilos: subtítulos Arial blanca, teléfono, tutorial, controles
├── README.txt      Instrucciones cortas
└── js/
    ├── toon.js     Materiales de caricatura + contornos negros gruesos
    ├── products.js 20 productos con etiquetas dibujadas (yerba, leche, aceite, latas...) y carritos
    ├── world.js    El supermercado, la calle, la bodega, la reja, luces, cielo rojo y autos
    ├── npc.js      Los personajes: cuerpo, cara, pelo, expresiones, caminar, pánico
    ├── player.js   Fede: cámara en primera persona, brazos y manos, colisiones, interacción
    ├── main.js     Arranque de Three.js, bucle de juego, subtítulos, mando, avisos «[E] ...»
    └── story.js    La historia: tutorial con tildes y flecha, Lucho, teléfono, Doña Rosa, cobro, alerta, Beto, persiana y sombras
```

Además hay un `README.txt` con notas cortas de cada versión.

El orden de carga en `index.html` importa: `toon → products → world → npc → player → main → story`.
`main.js` crea todo y lo publica en `window.GAME`; `story.js` espera a que exista y se engancha encima, sin modificar el resto.

---

## 3. Cómo funciona cada parte

### 3.1 Estilo visual (`toon.js`)
- Todo usa `MeshToonMaterial` con 3 tonos de sombra, para el look de caricatura 3D.
- Cada objeto lleva un **contorno negro**: una copia ligeramente más grande dibujada por dentro (BackSide).
- Funciones útiles: `Toon.make(geo, color, grosor)`, `Toon.box(w, h, d, color, grosor)`.

### 3.2 Fede en primera persona (`player.js`)
- Cámara a 1,65 m de altura, con balanceo al caminar y más fuerte al correr.
- **Brazos y manos** en una escena aparte (así nunca atraviesan paredes): mangas verdes, palma, 4 dedos con 2 falanges y pulgar. Los dedos se abren al estirar la mano y se cierran al sostener algo.
- **Interacción (E):** agarrar y soltar productos (se pueden dejar sobre la cinta de la caja), hablar con NPC y abrir/cerrar puertas.
- **Colisiones:** muebles, paredes, puertas cerradas y NPC son sólidos.
- Apuntado: al mirar algo interactuable aparece un cartel «[E] Agarrar yerba», «[E] Hablar con Lucho», «[E] Abrir la bodega».

### 3.3 El supermercado (`world.js`)
- **Piso** de porcelanato con reflejos, **paredes** crema con franja verde, **techo** de placas con tubos de luz y cámaras de seguridad.
- **Frente de vidrio** con cartel «SUPERMERCADO EL TRÉBOL», puerta central, felpudo «BIENVENIDOS» y la calle con edificios, árboles, nubes y autos que circulan.
- **3 cajas registradoras** (Fede trabaja en la caja 3), góndolas con productos agrupados por tipo, cabeceras de oferta, isla de ofertas, pirámide de latas, heladera de lácteos, fiambrería/carnicería y frutas y verduras.
- **Cielo rojo:** `world.setMood(0..1)` pasa de día claro a cielo rojo, oscuro y con niebla.

### 3.4 La bodega
- Puerta «SOLO PERSONAL AUTORIZADO» con bisagra: se abre con E.
- Cuarto grande, oscuro, con **estantes metálicos con cajas, pallets apilados, transpaleta** y franjas de precaución.
- **Luz independiente:** empieza apagada. El interruptor está junto a la puerta; con **F** (a menos de 2 m) se enciende o apaga.
- **Reja** fijada a la hoja de la puerta de la bodega.

### 3.5 Reja de la entrada y cielo rojo
- Hay una **reja enrollable de emergencia** en la entrada. Está oculta de día y aparece cuando el ambiente pasa de cierto nivel de «cielo rojo» (`mood > 0.38`).
- Con el cielo rojo, los **autos** de la calle avanzan hacia un punto de choque y se quedan detenidos, inclinados.

### 3.6 NPC (`npc.js`)
- Personajes de cabeza grande, ojos grandes con contorno, pelo variado (corto, moño, cola, rulos, gorra, gorro, chef...), bigotes, barba, lentes, delantal, credencial.
- **Expresiones:** neutral, feliz, preocupado, enojado, asustado. Parpadean, siguen al jugador con la cabeza y la mirada, mueven la boca al hablar y gesticulan.
- Algunos **caminan por rutas** (Don Héctor, Valeria con carrito, Nico con caja, Sofía, el nene Tomi).
- **Solo hablan con el jugador (E): Lucho, Marta y Doña Rosa.** Los demás no tienen diálogo interactivo, pero de vez en cuando uno de estos tres cercanos dice algo solo (charla ambiente).
- **Pánico:** `setPanic(true)` hace que corran hacia la salida con cara de susto.

### 3.7 El teléfono (`index.html` + `story.js`)
Se abre y guarda con **Q**. Apps incluidas:

| App | Qué hace |
|---|---|
| Cámara | Muestra una captura del juego y el botón «Tomar foto» (hoy solo confirma con un texto) |
| Galería | Pantalla básica; todavía no guarda las fotos de verdad |
| Mensajes | Conversación con «Amor» (menciona a Benja) y caja para escribir y enviar mensajes nuevos |
| Teléfono | Registro de llamadas; «Llamar a casa» responde «No se pudo establecer la llamada» (simulado) |
| Contactos | Amor, Lucho, Mamá |
| Notas | Cuadro de texto editable |
| Ajustes | Datos informativos (4G, batería, sonido) |

### 3.8 Subtítulos
Texto **Arial blanco** con una sombra fina para que se lea, con el nombre de quien habla arriba en chico. Sin fondos ni adornos.

### 3.9 Tutorial e interfaz
- Cartel de **OBJETIVO** (arriba a la derecha) que cambia según el avance.
- Avisos cortos de tipo «toast» (por ejemplo «UN DÍA NORMAL · Buenos Aires, 08:17»).
- Pantalla de inicio con la lista de controles de teclado y de mando.

---

## 4. Qué se agregó (resumen por versión)

### Versión 1: primera base jugable
- Fede empieza **fuera del supermercado** y puede entrar.
- Tutorial de movimiento y cámara en primera persona.
- Brazos y manos visibles.
- Saludo y charla con Lucho.
- Teléfono con mensajes a su pareja y referencia a Benja.
- Llegada a la caja y diálogo con Doña Rosa sobre la yerba en descuento.
- Alerta de emergencia **REFUGIO YA**.
- Primeros momentos de caos y la mujer que pide entrar.

### Versión 2: «mejorada»
- **Interfaz:** tutorial y controles más limpios y legibles.
- **Subtítulos:** Arial blanca, sin diseño recargado.
- **Estanterías:** más simples, mejor distribución, sin etiquetas de precio.
- **Techo:** placas, lámparas y cámaras reubicadas para evitar distorsiones y superposiciones.
- **Bodega:** más grande, oscura, con cajas apiladas, interruptor de luz (F) y reja.
- **Reja de la entrada del supermercado** para el cielo rojo.
- **Teléfono:** ahora tiene 7 apps básicas que funcionan de forma local.
- **NPC:** solo conversan con el jugador Lucho, Marta y Doña Rosa.
- **Cielo rojo:** autos que chocan y se detienen; NPC con pánico.

---

### Versión 3: «corregida» (tutorial, persiana, Beto y sombras)
- **Tutorial** con lista de tildes ✔ y flecha amarilla que apunta al objetivo con la distancia. Hablar con Lucho ahora requiere pulsar E (antes se activaba solo).
- **Puertas automáticas corredizas** en la entrada y salida: se abren al acercarse (jugador o NPC) y se cierran solas.
- **El frente de vidrio es una pared real** (antes se atravesaba); solo se pasa por la puerta.
- **Persiana** solo sobre las ventanas del frente (y 0,9 a 3,1 m), se desenrolla desde arriba en ~4,5 s. Antes bajaba bajo el piso y no se veía.
- **Don Beto** salió de la bodega: está en la sala cerca de la entrada y se puede hablar con él. Hay un **botón rojo de cierre de emergencia** junto a la puerta.
- **Alerta** como cartel rojo en pantalla (ya no se abre el teléfono solo; Q la muestra en el teléfono).
- **Pánico de NPC activado** en la historia: corren a la salida; Beto corre al botón; se bloquean las puertas y baja la persiana.
- **Sombras:** NPC negros, sin cara y más altos, se llevan a los que alcanzaron a salir. Niebla densa y bordes oscuros para que se vea poco, a propósito.
- El teléfono pausa el movimiento mientras está abierto. Doña Rosa se acercó a la caja para poder hablarle. Final del capítulo hablando con Beto.

### Versión 4: mando Xbox y menú
- **Arreglo del mando:** `readPad()` no leía B ni la cruceta, así que no se podía navegar ni enviar el mensaje del teléfono con el mando. Ahora funcionan A, B, X, Y, cruceta y Menú.
- **Menú nuevo:** teclas dibujadas como botones (teclado y mando en dos paneles), título «PAUSA» y botón «CONTINUAR» al pausar, y el menú se maneja con el mando (A juega, X abre Ajustes, B/Menú los cierra).

---

## 5. La historia (Capítulo 1: «Un día normal»)

**Lugar y hora:** Buenos Aires, miércoles, 08:17. Supermercado El Trébol.

**Personajes**
- **Fede:** cajero, el jugador. Pareja («Amor») e hijo **Benja**.
- **Lucho** y **Marta:** compañeros cajeros.
- **Doña Rosa:** clienta de la caja 3 que reclama por la yerba en descuento.
- **Don Beto:** el encargado. Tiene el botón de cierre de emergencia.
- **Sombras:** figuras negras, altas y sin cara que aparecen afuera.

**Escenas, en orden**
1. **Llegada.** Fede aparece en la vereda. Tutorial: mirar, caminar y entrar por la puerta automática.
2. **Lucho.** Fede lo busca y pulsa E: «Pensé que hoy no venías».
3. **El teléfono.** Q → Mensajes → ENVIAR MENSAJE, y guardar el teléfono. Benja está en casa.
4. **La caja.** Fede va a la caja 3 y habla con Doña Rosa por la yerba en descuento.
5. **El cobro.** Pantalla de caja: efectivo o tarjeta ($2.200).
6. **La alerta.** Cielo rojo, alarma y cartel **«ALERTA DE EMERGENCIA NACIONAL · REFUGIO YA»**.
7. **El pánico.** La gente corre a la salida. Beto grita «¡YO CIERRO!» y corre al botón rojo.
8. **El cierre.** Se bloquean las puertas y baja la persiana del frente.
9. **Las sombras.** Los que salieron son atrapados entre la niebla; Fede no alcanza a ver bien.
10. **La mujer afuera.** Pide entrar y dice que «todavía no le cobraron». Fede: **no la atendió y ella lo sabe.**
11. **Final.** Fede habla con Don Beto (E): «Eso que vimos afuera no era gente». Fin del Capítulo 1.

---

## 6. Pendientes conocidos

1. **Nunca se probó en navegador.** Solo se revisó la sintaxis y que el mundo se construya; falta probar visualmente.
2. Los NPC que no salen solo se quedan quietos asustados; falta animarlos golpeando la puerta.
3. Los autos del cielo rojo todavía no tienen una secuencia de choque cinematográfica.
4. La reja de la bodega sigue pegada a la puerta (no hay salida trasera).
5. Teléfono: la Cámara no guarda fotos en la Galería, las llamadas son simuladas y los mensajes no se conservan.
6. El interruptor de la bodega (F) no tiene botón de mando.
7. Los carteles del mundo usan la fuente Lilita One (Google Fonts); necesita internet.
8. Los Ajustes (sensibilidad, calidad) no se manejan con el mando, solo se abren y cierran.

## 7. Próximos pasos sugeridos

1. Probar todo el flujo en el navegador y ajustar tiempos de la escena del cierre.
2. Animación de NPC golpeando la puerta y escena de la mujer afuera con la persiana ya cerrada.
3. Choque de autos cinematográfico.
4. Guardar fotos en la Galería y conservar los mensajes.
5. Capítulo 2: búsqueda de respuestas dentro del supermercado.


---

## 8. Versión V5 · un solo marcador, bodega grande con callejón, caja simple y NPC que se escuchan

| Cambio | Detalle |
|---|---|
| Indicador único | Se quitó la flecha grande de arriba (`#guide`) y el haz de luz. Queda solo el ▼ amarillo sobre el objetivo y el minimapa. |
| No se habla con NPC | `NPC.TALKERS = []` y se quitó la rama `npcTarget.talk()` de `player.doAction`. Ya no aparece «[E] Hablar con…». |
| Escuchar NPC | En `main.js` la charla ambiente elige NPC con líneas a menos de `NPC.HEAR_RADIUS` (5,5 m) y muestra el subtítulo. Se pausa durante la alerta y las escenas de la bodega (`STORY_AMBIENT`). |
| Escenas automáticas | Lucho: a menos de 3,4 m. Doña Rosa: al pisar el círculo de la caja 3. Don Beto: a menos de 3,6 m o a los 9 s de entrar a la bodega. |
| Caja | Sin descuento ni pasos: botón único **FACTURAR** (`#regInvoice`). La pantalla se abre sola al terminar el diálogo con Doña Rosa. |
| Bodega | 16 × 10 m (x −8..8, z 11..21), estantes laterales largos, 6 pallets, transpaleta, 4 lámparas (2 luces puntuales), interruptor junto a la puerta (F). |
| Quiénes están adentro | Compañeros: Don Beto, Lucho, Marta, Nico, Guardia Pérez, Doña Carmen. Clientes: Doña Rosa y Don Héctor. Valeria y Tomi huyen con la multitud (no son víctimas). |
| Bug de Doña Rosa | `enterBodega()` cerraba la puerta apenas Fede cruzaba z > 12. Ahora espera a que Lucho, Doña Rosa y Don Beto estén adentro (respaldo: los teletransporta a los 14 s). Los puestos están en `BODEGA_SPOTS` / `BODEGA_IN` (story.js). |
| Callejón | Puerta de emergencia (x 4,2..5,8 en el fondo) → callejón de 16 × 3,8 m con volquetes, cajones, barriles, charcos, tubería, farol y portón cerrado. Trabada con barra al sonar la alarma (`world.lockBackDoor(true)`). |
| Navegación | Grilla A* ampliada (GH 132) y minimapa ampliado para cubrir la bodega y el callejón. |

Nota: igual que antes, esta versión no pudo abrirse en un navegador desde acá. Se verificó la sintaxis de todos los .js, que el mundo se construya y que todos los puestos de la bodega sean alcanzables por las rutas de los NPC.


---

## 9. Versión V6 · menú nuevo, intro, partidas guardadas y modo celular

| Novedad | Detalle |
|---|---|
| Menú principal | Rediseñado con la identidad del juego: atardecer de cielo rojo, el súper El Trébol con su persiana bajando, sombras entre la niebla, cinta de «ALERTA DE EMERGENCIA NACIONAL», título con contorno negro grueso y botones de caricatura. Fondo generado por código (SVG/CSS), sin imágenes. |
| JUGAR | Flujo en 3 pasos: **Partida → Historia → Capítulo**. Las 3 partidas son «tickets de supermercado». Cada ticket muestra historia, capítulo, último punto, tiempo jugado y completados; permite CONTINUAR, ir a CAPÍTULOS o borrar (con confirmación). |
| Catálogo | Historias y capítulos se definen en `STORIES` al principio de `js/menu.js`. Hoy: REFUGIO YA (cap. 1 jugable, cap. 2 «Próximamente») y una historia bloqueada. Para sumar un capítulo basta agregar un objeto con `ready: true`. |
| Guardado | `localStorage` (`refugio.saves.v1`, `refugio.settings.v1`). Se autoguarda cada 5 s: tiempo jugado y último punto de la historia. Al terminar el capítulo se registra el final elegido (abrir / no abrir). **Límite actual:** al continuar, el capítulo se retoma desde el principio (la escena no se puede restaurar a mitad). |
| Intro | Cinemática de texto (~20 s) con reloj 08:17, narración de Fede, radio que se corta y tarjeta de título; sonido generado. Se ve la primera vez que se empieza el capítulo 1 en una partida, se puede saltar (botón, Esc, Enter, toque o A del mando) y se puede ver de nuevo desde «VER INTRO». Termina con «clic/toque para comenzar» (así el navegador permite capturar el ratón). |
| Pausa | Esc (o ☰ en celular, Menú en el mando): CONTINUAR, AJUSTES, CONTROLES y GUARDAR Y SALIR AL MENÚ (pide confirmar). |
| Fin de capítulo | Tarjeta «FIN DEL CAPÍTULO 1» con el final y el tiempo jugado; volver al menú o seguir en el súper. |
| Ajustes | Subtítulos, calidad gráfica (baja/media/alta), sensibilidad, y en celular tamaño de controles y vibración. Ahora se guardan en el dispositivo. |
| Celular | Se activa solo en pantallas táctiles. Joystick flotante (izquierda), mirar arrastrando (derecha), botones ✋ ACCIÓN (E), 📱 teléfono (Q), » CORRER (alterna) y ☰ pausa. HUD compacto (objetivo arriba al centro, minimapa arriba a la derecha), aviso para girar el celular, pantalla completa y bloqueo horizontal cuando el navegador lo permite, calidad gráfica baja por defecto. El tutorial usa textos para dedos. |
| Mando | Los menús se manejan con cruceta/stick, A acepta, B vuelve, Menú pausa. |

### Archivos nuevos o cambiados
- `js/menu.js` (nuevo): menú, partidas, catálogo, intro, pausa, ajustes, mando en menús.
- `js/touch.js` (nuevo): controles táctiles.
- `css/menu.css` (nuevo): estilos del menú, intro y HUD móvil.
- `index.html`: marcado del menú/intro/controles táctiles; se quitó el panel de ajustes viejo.
- `js/main.js`: ahora expone `window.GAME_CTL` (start/resume/pause) y lee los ajustes de `menu.js`; soporte de entrada táctil.
- `js/story.js`: textos del tutorial según sea teclado o celular.

Nota: igual que antes, esta versión se probó solo en un navegador sin internet (menú, intro, partidas, joystick y botones con eventos reales de toque). La parte 3D necesita Three.js desde internet y no se pudo correr acá.


---
## 10. Versión FUSIONADA · menú de V5 + historia y jugabilidad corregidas + ciudad nueva

**De la V5 (menú/UI/entrada):** `index.html`, `css/menu.css`, `css/refugio-ui.css`, `js/menu.js`, `js/input.js` (teclas reasignables), `js/settings.js` (ajustes), `js/touch.js`, `js/player.js` y `js/main.js` (usan `window.INPUT`).
**De la versión corregida (jugabilidad):** `js/world.js`, `js/story.js`, `js/npc.js`.

La historia se reconectó al sistema `INPUT`: abrir el celular, navegar, caja y decisión usan las teclas/botones configurados en Ajustes (ya no están fijos a Q/E).

### Reparaciones incluidas
- Arreglado el bloqueo en «Cargando el juego…» (dos `ReferenceError` en `world.js`) y `.catch` en `main.js` que muestra el error en el menú.
- Salida real del callejón a la calle (límite de movimiento ampliado), sin portón.
- Escena de Doña Rosa, Lucho (agarre y arrastre suave), Don Beto en la esquina, notificación real del celular, carros que no arrancan, gente de la calle, el capítulo no termina.
- Controles: Q/X no abren el celular con la pausa abierta; Menú del mando no abre la pausa con el celular abierto.

### Ciudad rediseñada (`world.js`)
- **Carros:** carrocería curva extruida (sedán, hatchback y furgoneta), vidrios, columnas, techo, puertas con manijas, espejos, faros, luces traseras, parrilla, parachoques, matrículas y ruedas con rines y pasarruedas. Tráfico en dos carriles y carros estacionados con colisión.
- **Edificios:** fachadas con textura por estilo (estuco con postigos, ladrillo, vidrio, balcones, banda, arcos), pilastras, cornisa, parapeto, remates escalonados, tanques y aires en azoteas, vitrinas, puertas, toldos y letreros. Alturas y estilos variados, sin huecos entre ellos.
- **Horizonte lleno:** la calle principal termina en edificios (este y oeste), vecinos a ambos lados del súper, segunda fila alta de fondo y bloques a los costados y al final de la calle de salida del callejón. Ya no se ve el cielo vacío.
- Faroles, acera norte, colisión con los edificios.
- Niebla del caos corregida: se ve la ciudad a lo lejos entre el humo.

### Verificado
Construcción del mundo, carga completa de `index.html` con todos los scripts, historia de punta a punta, Q/pausa y capturas renderizadas de la calle, los carros y la calle de salida. No se probó en un navegador real con GPU ni con mando físico.


---
## 11. Callejón recto y ciudad más grande
- **Callejón:** ahora es un pasillo recto de 5,2 × 19 m (x 2,4..7,6; z 21..40) que sale de frente desde la puerta trasera (x ≈ 5) y desemboca en la avenida. Paredes de ladrillo altas con ventanas y escaleras de incendio, volquetes y cajones contra las paredes (el centro queda libre) y dos faroles.
- **Avenida:** calle recta de 26 m de ancho que sigue de frente desde la salida del callejón hasta z = 122 (antes terminaba en z = 58), con línea central, edificios con locales a ambos lados, segunda fila de edificios altos, dos bocacalles cerradas con barricadas de carros en llamas (z 72-82 y 102-112), carros abandonados, fuegos, farolas y una plaza cerrada al fondo.
- Límite de movimiento ampliado (`bound.zMax` 118), minimapa ampliado y recorridos de Doña Rosa, Lucho, la sombra, Don Beto y la gente de la calle recalculados para el trazado recto.
- Nota: no se pudo probar en un navegador; si algo se ve raro, revisar `js/world.js` (bloque «CALLEJÓN RECTO») y `js/story.js`.


## Versión: tiendas con entrada, ciudad grande al frente y autos con colisión

**Tiendas que se pueden entrar (puerta abierta, interior con mostrador y estantes, luz propia)**
- Callejón: FERRETERÍA (pared oeste) y KIOSCO 24H (pared este).
- Avenida: KIOSCO (este, z≈56), FARMACIA (oeste, z≈68) y PANADERÍA (este, z≈88).
- Se quitaron pósters y árboles que tapaban las puertas y se movió un fuego de la avenida que bloqueaba el KIOSCO.

**Ciudad más grande y viva al frente (solo se ve; el jugador no puede avanzar)**
- Después de x = ±45 la calle se abre en una avenida ancha (18 m) con veredas, líneas, cruces peatonales, edificios con letreros, autos estacionados, árboles, farolas, basura, afiches y bancas.
- Hay 4 filas de edificios altos al fondo y la cámara llega mucho más lejos.
- Se quitó la barricada y el cartel de desvío: ahora hay un **bloque transparente** que frena al jugador. Los autos y los peatones lo atraviesan sin problema.

**Más gente**
- Más transeúntes en las veredas del frente y cuatro que cruzan por las cebras (los autos frenan por ellos).
- 12 peatones a lo lejos en la avenida ancha. Cuando llega la alerta, todos huyen (los lejanos hacia afuera, hasta desaparecer).

**Autos con lógica**
- Hay 13 autos recorriendo toda la avenida; pasan de largo el bloque transparente y reaparecen del otro lado.
- Frenan y se detienen antes de chocar con el jugador, los peatones, edificios/obstáculos y otros autos (nunca los atraviesan).
- El jugador tampoco puede atravesar los autos en movimiento.
- En la escena del cielo rojo, los 3 autos de siempre se estrellan frente al súper y el resto del tráfico queda detenido detrás.

Archivos tocados: js/world.js, js/player.js, js/npc.js, js/story.js, js/main.js.

---

## V5–V9 · Rendimiento y ajustes gráficos

- **Minimapa:** dibuja también la avenida y la ciudad del frente (zonas decoradas donde el jugador no puede entrar) y ya no se corta en los bordes.
- **NPC:** menos peatones decorativos; los lejanos se ocultan y no se calculan; a media distancia pierden el contorno. Los de la historia siempre están activos.
- **Espacio personal:** el jugador se detiene a ~0,9 m de cada NPC y el NPC cede si queda pegado.
- **Desenfoque de lejanía** (`js/depthblur.js`): lo lejano se desenfoca según la profundidad, sin niebla de color. Si el equipo no lo soporta, se desactiva solo. La niebla queda solo para el cielo rojo.
- **AJUSTES > PANTALLA:** calidad gráfica, resolución de render (50–100 %), desenfoque de lejanía, distancia de dibujado (70 m / 130 m / 200 m / máxima), cantidad de NPC, contornos negros, límite de FPS y contador de FPS. Todo se guarda en el dispositivo y se aplica al instante.

---

## v14 · Farmacia con Don Beto (versión básica)

Flujo nuevo después de la calle (js/story.js):
1. **Calle → farmacia:** al avanzar por la avenida (z > 52) Don Beto dice que hay una farmacia. Objetivo: entrar a la FARMACIA (cartel verde) con él. La flecha/marcador apunta a la puerta.
2. **Don Beto te sigue** durante toda la escena (camina por el rastro que dejás, así cruza la puerta sin chocar).
3. **Interior de la farmacia (la que ya existía en la avenida):** ahora está revuelta: cajas, frascos y blísteres tirados por el piso, dos estantes caídos (con colisión, sin tapar la puerta) y medicinas de relleno sobre el mostrador.
4. **El medicamento:** frasco rosa de *Acetaminofén infantil (jarabe)* con un brillo sobre el mostrador del fondo. Te acercás y pulsás **E** (A en mando) → "MEDICAMENTO OBTENIDO". Queda `window.__HAS_MEDICINE = true`.
5. **Salir:** diálogo con Beto y objetivo "Salí de la farmacia con Don Beto". Al cruzar la puerta con Beto cerca (o a los 15 s) termina esta parte: "Tenés el medicamento. Próximo paso: volver con Benja".

Fases nuevas: `toPharmacy`, `pharmacyTalk`, `pharmacy`, `medTaken`, `leavePharmacy`, `medDone`.
Archivo tocado: js/story.js (solo). Sin probar en navegador desde acá: solo se revisó la sintaxis.

Para mejorar después: más medicinas para elegir (con distractores), sombras afuera de la farmacia, cámara/diálogos más largos, volver con Benja.

---

## v15 · Escena del bus, explosión, sombras y carro de rescate

Después de salir de la farmacia con Don Beto (js/story.js, solo):
1. **Cinemática (~15 s, el jugador queda bloqueado y la cámara sigue la acción):** se oye un motor; un **bus** azul viene por la avenida a toda velocidad, derrapa, **vuelca** y queda atravesado en la calle, **separando a Fede (lado farmacia) de Don Beto (al otro lado)**.
2. El bus **empieza a sacar fuego y humo** (llamas, humo y luz parpadeante). Beto grita que va a explotar → **EXPLOSIÓN**: destello blanco, bola de fuego, escombros volando y temblor de cámara. El bus queda carbonizado y bloquea el paso (colisión).
3. **Fede ve cómo las sombras salen del humo y rodean a Don Beto.** Beto grita "¡CORRÉ, FEDE!" y desaparece.
4. **Huida:** vuelves a controlar a Fede. Las sombras te persiguen (más lentas que correr con Shift). Si una te alcanza, pantalla negra y volvés unos metros atrás.
5. **Rescate:** a los pocos segundos llega un **carro** por la avenida (pasa por el lado este del bus) y frena en la calle, el CONDUCTOR grita que subas. Al llegar a él: Fede y el conductor hablan, fundido a negro y cartel "FIN DE ESTA PARTE · Continuará…".

Fases nuevas: `busCut`, `runCar`, `busEnd`. Ajustes fáciles en el código: `CAR_STOP` (dónde frena el carro), `WRECK` (dónde queda el bus), `BETO_SPOT`, tiempos del guion en `busTick`.
Sin probar en navegador desde acá: solo se revisó la sintaxis. Si algo se ve raro (posiciones, tiempos, cámara), decime y lo ajusto.

---

## v16/v17 · Triángulo a la farmacia y destino de Don Beto

Cambios en js/story.js:
1. **El triángulo guía (▼) ahora dice FARMACIA** y apunta a la puerta de la farmacia desde que salís a la calle (se quitó "TIENDA EN LLAMAS"). El objetivo dice: "Andá a la FARMACIA (cartel verde) con Don Beto".
2. **Orden de la historia:** calle → farmacia (con Beto) → tomar el medicamento → salir → pasa todo (bus, explosión, sombras, Beto) → huida → **al final el carro** que te recoge. No hay carro antes de la farmacia.
3. **El bus ya no tapa a Beto:** tras la explosión queda aplastado y bajo, la cámara sube un poco y mira por encima.
4. **Destino de Don Beto:** llegan 5 sombras y luego otras 5 y lo rodean en círculo. Beto sale flotando (brazos arriba, girando, haz de luz roja), se abre (rayos de luz) y se deshace en partículas con onda negra y destello. En ese punto nace una sombra que se une a la persecución.

Ajustes fáciles: `PH_DOOR` (puerta de la farmacia), `BETO_SPOT`, `CAR_STOP`, tiempos en `busTick`.
Sin probar en navegador desde acá: solo se revisó la sintaxis.

## v18 · Farmacia
- Fachada nueva: vitrina ancha con vidrios rotos (grietas azules), marcos de aluminio, zocalo, entrada de 2.6 m.
- Cartel verde FARMACIA con cruces blancas brillantes + cartel del pilar "TU SALUD NUESTRA PRIORIDAD".
- Interior: techo gris con luces fluorescentes, paneles verdes, carteles SALUD / MEDICAMENTOS / CUIDADO PERSONAL, estantes con productos, gondola azul, mostrador con cruz, piso de baldosas sucias, vidrios y cajas tirados.

## v19 · Farmacia (costados y caché)
- Los costados de la farmacia (la pared que se ve desde el callejón) ya no son un bloque liso: revoque, ventanas, puerta de servicio, caño y cornisa.
- index.html carga los scripts con ?v=18 para que el navegador no use la versión vieja guardada.

## v20
- LIMPIAR_CACHE_Y_JUGAR.bat: borra cache/shaders del perfil del juego (sin tocar partidas) y abre el juego.
- servidor_nocache.py: el lanzador ahora sirve los archivos sin cache.
- La farmacia se construye dentro de un try/catch: si fallara, no rompe el resto del mundo.

## v21 · Escena del bus
- El bus vuelca y CHOCA contra la vitrina de la farmacia (los vidrios estallan).
- Don Beto SALTA al otro lado del bus.
- El bus se incendia y un muro de fuego parte la avenida en dos (con colisiones).
- Las sombras rodean a Beto; a Fede no lo atacan: se quedan del otro lado del fuego.
- Pasa un carro con Benja y su esposa llamando a Fede y a su papa; Fede sube y termina la parte.

## v22 · Carro de Benja
- Nuevo diseño del carro segun la referencia: sedan verde de los 80, parrilla con faros rectangulares encendidos, parachoques negros, patente RYA-724 (adelante y atras), luces rojas, espejos, manijas, ruedas con tazas, parabrisas inclinado e interior con tablero, volante y asientos. Benja y su esposa se ven adentro.

## v23 · Bus BSU
- Nuevo diseño del bus segun la referencia: bus urbano verde y blanco, letrero LED naranja "BSU", franja verde superior, ventanillas con parantes negros, diseño lateral con franja diagonal y logo BSU, puerta delantera con pasamanos amarillos, espejos grandes, faros y giros, parachoques negros, patente BSP-742, luces traseras rojas, aire acondicionado en el techo. Al incendiarse se quema (queda negro).

## v24 · Vehículos rediseñados (js/vehicles.js)
- Nuevo archivo `js/vehicles.js`: un solo lugar para el diseño de TODOS los vehículos (`Vehicles.build(tipo, color, opciones)`).
- **Camioneta doble cabina** según la referencia: verde con franja blanca, letras «BSU», parrilla ancha, faros enormes encendidos, parachoques gris oxidado, óxido, ruedas todo terreno, caja abierta y patente RYA-724. Es el vehículo de Benja en la escena final (la esposa conduce y Benja va atrás, ambos gritando).
- **Sedán, hatchback y furgoneta** rediseñados con el mismo estilo: óxido, faros rectangulares, parachoques, vidrios transparentes e interior (asientos, tablero, volante).
- **Gente:** los vehículos que CIRCULAN llevan conductor (a veces con acompañante); los ESTACIONADOS y los abandonados están vacíos.
- Algunas camionetas aparecen en el tráfico y estacionadas en la ciudad.
- Versión de scripts subida a ?v=24 para limpiar la caché.

## v25 · Puerta y cartel del supermercado
- Puertas corredizas nuevas: marco de aluminio grueso, zócalo de chapa, franja de seguridad (banda esmerilada + tira amarilla y negra), reflejo en el vidrio y manijas verticales de acero.
- Marco fijo de la entrada: dintel con sensor (LED verde, se pone rojo al cerrar), jambas, umbral con rieles y vinilo «ENTRADA · SALIDA» (se lee de adentro y de afuera).
- El cartel ABIERTO ya no tapa la puerta: ahora es un cartel de neón colgado de cadenas al lado de la puerta, visible de adentro y de afuera. Cambia a CERRADO (rojo) solo cuando se bajan o bloquean las puertas.

## v26 · Calle de inicio más ancha
- La calle frente al súper pasó de ~12 m a ~17 m de ancho (constante `NS = 5` al inicio de `js/world.js`). Se ensanchó solo hacia el lado norte; la vereda del súper, el interior, la avenida lejana y los carriles de tráfico quedan igual.
- Se movieron con la calle: calzada y líneas (con una línea nueva de borde de carril), cruces peatonales (más largos), vereda norte, autos estacionados, árboles, farolas, afiches, edificios del frente, callejones y fondo, colisiones, peatones (`js/npc.js`) y el minimapa (`js/story.js`).

## v27 · Calle principal = avenida (una sola calle de 18 m)
- La calle frente al súper y la avenida de más allá (donde no se puede ir) ahora son **la misma calle**: mismo ancho (18 m), mismas veredas, mismas líneas y mismas fachadas, sin escalón en el cruce. `NS` pasó de 5 a 10.8.
- Nueva función `roadStrip()` en `js/world.js` (se usa para la calle de inicio y para los dos lados de la avenida). Mejoras: doble línea amarilla, rayas de carril, bordes blancos, cordones de vereda, cruces con líneas de pare, tapas de alcantarilla y rejillas.
- Re-alineados: tráfico (carriles `STREET_ZC ± 2.5`), estacionados, farolas, dumpsters, bolsas, árboles, bancas, afiches, edificios y filas lejanas de la avenida, peatones lejanos (`npc.js`) y minimapa (`story.js`).

## v28 · Carros limpios
- Los carros ya no tienen óxido ni manchas en la patente (`rust` por defecto 0). La camioneta BSU de Benja conserva el óxido de la referencia.
- Se quitó la «barra negra» grande: era el tablero, que se veía alto a través del parabrisas. Ahora es bajo y delgado.

## v29 · Mando de Xbox mejorado + foto del mando
- **Ajustes → Controles del mando:** el dibujo del mando ahora es la foto real del mando Xbox blanco (`assets/xbox-controller.png`, fondo transparente). Cada control usado se resalta con un aro rosa que pulsa, y de cada etiqueta sale una línea guía hasta su botón (LB/RB como arco en el hombro, LT/RT como gatillos asomando arriba). Con iconos PlayStation se sigue usando el dibujo vectorial de antes.
- **Bug corregido:** el modo «Automático» de iconos confundía el «Xbox Wireless Controller» con uno de PlayStation (por la palabra «wireless controller»). Ahora Xbox se detecta primero.
- **Mando activo único** (`INPUT.connectedPad()`): usa el último mando que se tocó; si no, uno con mapeo standard (Xbox primero). Lo usan `player.js`, `menu.js` y la captura de botones.
- **Zona muerta de moverse** (nuevo ajuste, 5–35 %, por defecto 20 %) para el drift del stick izquierdo. La de mirar se renombró «Zona muerta de mirar».
- **Correr con el stick** (nuevo ajuste, apagado por defecto): stick de moverse al fondo = correr sin apretar L3/RT.
- **Menús con mando:** mantener cruceta o stick repite el movimiento (450 ms de espera y luego ~9 por segundo), también en los deslizadores.
- **Conexión en caliente:** aviso «Mando conectado/desconectado»; si se desconecta jugando con mando, el juego se pausa solo.
- **Vibración:** usa el mando activo; el motor débil va un 20 % más suave.
- Nuevos campos guardados en `refugio.input.v1`: `mdead`, `autoRun`.

## v30 · Foto del mando en alta resolución
- `assets/xbox-controller.png` ahora es tu PNG aislado (`Control_Xbox_Blanco_Aislado.png`), ya con fondo transparente, recortado y reducido a 1040 px de ancho (717 KB). Reemplaza el recorte que había hecho yo en v29.
- Se recalcularon las posiciones de aros, arcos de LB/RB, gatillos y líneas guía para la nueva proporción (se dibuja a 520×359 en x=240, y=62 del SVG de `padDiagram`).

## v31 · Fondo del menú: noche simple, estilo next-gen
- Se rehízo la escena del menú principal (`<svg class="sceneSvg">` en `index.html`). Antes: balcón con vidrios rotos, helicóptero con haz, torres en llamas, sombras y río. Ahora: **cielo nocturno** con resplandor rojo en el horizonte (el «cielo rojo»), estrellas, **luna roja** con nubes finas, **ciudad en 3 capas** con neblina entre ellas y ventanas encendidas, kiosco con el cartel **EL TRÉBOL** en neón, **calle mojada** con reflejos, una **farola** y luces desenfocadas (bokeh) en primer plano.
- Sin filtros de desenfoque SVG (todo con degradados), para que pese poco. Movimiento: cámara que se acerca lento (`camPush`, solo `transform`), luna que respira y algunas estrellas que titilan; se apaga con «reducir movimiento».
- `js/menu.js` → `buildSkyline()` ahora genera 3 capas (`#skyFar`, `#skyMid`, `#skyNear`) con antenas y ventanas cálidas/frías, y las estrellas (`#stars`). El menú, el logo y la sombra lateral (`.sceneShade`) no cambian.



## v32
- **Calle de inicio con menos tráfico:** 2 autos en movimiento (antes 3), 3 estacionados al norte (antes 5). En la avenida: 4 en movimiento (antes 10) y 5 estacionados (antes 9 por lado). Los abandonados de la historia no cambian.
- **NPC optimizados sin vaciar la calle:** los lejanos (>14 m) se actualizan cada 2 cuadros y los muy lejanos (>30 m) cada 4, con el `dt` acumulado (`main.js`). `npcAvoid` solo revisa los muebles del interior y se salta a los NPC quietos. Se sumaron 6 peatones en las veredas/cruces de la calle de inicio (`npc.js`).
- **Bodega despejada:** se quitó la isla de ofertas del fondo (bloqueaba el pasillo central). Ahora hay ~3 m libres hasta la puerta, zona rayada amarilla/negra en el piso y cartel colgante «BODEGA ▲ SOLO PERSONAL».
- **Supermercado con más secciones** (todas pegadas a las paredes): PANADERÍA (pared derecha, z 4.3..9.3), CONGELADOS/HELADOS/HIELO (pared derecha, junto a las cajas) y MASCOTAS Y BAZAR (pared izquierda, z 0..3).
- Verificado en Node (stub): el mundo se construye y hay camino libre desde la entrada hasta la puerta de la bodega. No visto en navegador.


## v33 (rendimiento)
- Captura del usuario: 33 FPS, 7.327 llamadas de dibujo, 951k triángulos. Causas: ~300 edificios sueltos (~8-10 llamadas c/u), ~25 autos de ~200 mallas, árboles con contorno.
- **Edificios por lotes:** `building()` ya no se fusiona solo; todo va a lotes de 60 m (`addB` / `flushBatches` en `world.js`) y se fusiona por zona y material al final del `build` (se conserva el descarte por zona).
- **Skyline barato:** las 4 filas lejanas (`far+ext`, ~120 edificios) usan `sky:true`: caja sin contorno ni adornos, ventanas repetidas con 3 materiales compartidos (3 llamadas por zona en vez de ~400).
- **Autos fusionados:** `buildCar()` aplica `mergeStatic` (~200 mallas → ~15 llamadas por vehículo). Los de la historia (`Vehicles.build` en story.js) no cambian.
- **Árboles:** quitados los 4 del frente del súper; calle de inicio 10 en total (antes 19+4), distribución irregular; avenida solo ~3 por lado y veredas cada 19-33 m (antes 12). Todos en lotes fusionados.
- `mergeStatic` ahora ignora mallas invisibles (los edificios ocultos de `.visible=false` siguen ocultos).
- Sin verificar en navegador (solo `node --check` + construcción con stub).


## v34 (más rendimiento)
- Medición (stub): `World.build` creaba ~12.000 mallas. Interior del súper ≈4.160 sueltas (cada `Toon.box` con contorno = 2 mallas), calle/props ≈1.750, avenida ≈1.050, autos ≈4.480 (ya fusionados en v33). Cada NPC ≈52 mallas.
- `scene.add` se parchea con `batchOn`: en zonas 100% estáticas (góndolas y secciones del súper, estantes/pallets de la bodega, props de la calle de inicio) lo agregado se fusiona por zona de 60 m y material (`flushBatches`). Quedan fuera lo animado o agarrable: puertas, persiana, neón, cajas, productos agarrables, luces, tráfico (`car()` usa `_sceneAdd`).
- Bombillas de las farolas con geometría/material compartidos (se fusionan).
- Contorno de NPC: se apaga a 15 m (antes 20 m).
- Pendiente posible: fusionar la avenida (tiene fuegos animados, hay que separarlos), usar una sola malla por NPC lejano, textura-atlas para carteles (cada `label` es una llamada).


## v35
- Se quitaron las 3 nubes de esferas (con contorno, a 15-18 m, se veían entre los edificios). Nuevas nubes **planas estilo Minecraft** a y=85: losas blancas de 14 m, sin textura ni contorno, fusionadas en UNA sola malla (`cloudG`, `cloudMat` con `fog:false`). Derivan lento en +X (`update`) con patrón periódico (40 celdas) y se tiñen de rojo con `setMood`.


## v36 (rendimiento: NPC)
- Captura del usuario: 56 FPS, 3.577 llamadas de dibujo, 991k triángulos (RTX 5050 laptop), mirando las cajas del súper.
- Cada NPC tenía ~50 mallas. Nuevo `Toon.mergeRigid(root, skip)`: fusiona en una malla por material todo lo rígido de un grupo (con contornos). Se aplica a cada pierna, al torso (+falda, cuello, corbata, delantal, chapita), a cada brazo y a la cabeza (cráneo, orejas, pelo, nariz, bigote, lentes). Ojos, cejas y bocas quedan sueltos (se animan). ≈50 → ≈32 mallas por NPC (el LOD de contornos sigue funcionando: la malla fusionada de contorno usa `Toon.ink`).
- El contador de FPS ahora agrega `NPC n mallas` (mallas visibles de los NPC) para ver cuánto pesan en las llamadas totales.
- Sin verificar en navegador (solo `node --check`; no hay three.js disponible offline para probar la construcción).


## v37 (rendimiento: colores por vértice)
- Captura: 56 FPS, 3.394 llamadas, 999k tri, NPC 828 mallas. Objetivo del usuario: ~1.000 llamadas sin perder calidad.
- Causa: el fusionado por zona/material (v33-v36) dejaba una malla POR COLOR (cada `Toon.mat(color)` es un material distinto): cientos de llamadas por zona, por auto y por NPC.
- Nuevo `Toon.vcMat` (un solo MeshToonMaterial con `vertexColors`) y `Toon.vcOK(mat)`. `mergeStatic` (world.js) y `Toon.mergeRigid` mandan todo toon liso (sin textura, transparencia, decal ni emisivo) a ese material y guardan el color de cada material como atributo `color` por vértice. Se ve igual (mismo gradiente de 3 tonos). Lo texturizado, transparente, decals y los contornos (`Toon.ink`) siguen aparte.
- Los materiales que se cambian en ejecución (`panelMat`, neón, LED del sensor, nubes, brillos) son MeshBasic/transparentes: no se tocan. Para excluir un material toon de esta fusión: `mat.userData.noVC = true`.
- Efecto colateral: `lampGlows` cambia el color de `Toon.mat(0x343434)` (compartido); ya no tiñe lo fusionado que tenía ese gris.
- Sin verificar en navegador.


## v38 (descartar lo que no se ve)
- **Cielo/nubes:** la malla de nubes (`cloudG`, expuesta en la API del mundo) se oculta cuando la cámara no puede verlas (cálculo con la inclinación, el FOV y la distancia de dibujado) y cuando el jugador está dentro del súper/bodega (x ±11, z −9..21). Se vuelve a mostrar sola al mirar hacia arriba.
- **Lotes de 30 m** (antes 60) en `addB`: cada lote fusionado es más chico y el descarte por frustum/distancia de three.js quita más cosas detrás de la cámara o lejos (todo el mapa estático va en lotes).
- NPC y tráfico lejanos ya se descartaban por distancia (`cullOut`/`cullIn`, ajuste "Cantidad de NPC"); la distancia máxima de dibujado es el ajuste "Distancia de dibujado".
- Sin verificar en navegador.


## v39 (arreglo)
- Error al cargar «Cannot read properties of undefined (reading 'color')»: `mergeStatic` leía `q.mat.color` también para materiales sin color (o indefinidos). Ahora solo lo lee cuando el material va al material de colores por vértice (`b.vc`). Igual protegido en `Toon.mergeRigid`.


## v40 (arreglo: autos blancos)
- Captura v39: 144 FPS, 483 llamadas, 729k tri (antes 56 FPS / 3.394). Bug: los autos salían blancos. Causa: `buildCar` fusiona el auto (colores por vértice en `Toon.vcMat`) y después `addB`/`flushBatches` lo fusiona otra vez; en la segunda pasada el material `vcMat` (color base blanco) se trataba como un toon liso y pisaba los colores por vértice. Ahora, si la malla ya usa `Toon.vcMat`, se copia su atributo `color` (en `mergeStatic` y `Toon.mergeRigid`).


## v41 (no dibujar lo que las paredes tapan)
- Captura v40 dentro del súper (mirando hacia la bodega): 83 FPS, 2.840 llamadas (la calle daba 483 / 144 FPS). Medido con un stub de three.js en Node: lo que más pesaba era la avenida de atrás (z > 40, ~770 objetos, la mayoría sueltos) que three.js dibuja aunque las paredes la tapen (no hay oclusión).
- `world.farObjs` (lista armada tras `flushBatches`): objetos sueltos con z ≥ 40 y lotes cuya zona empieza en z ≥ 30 (`userData.zz0`). `main.js` los oculta (`visible=false`) mientras el jugador está dentro del súper/bodega (|x| < 11.5, −10.5 < z < 21) y los restaura al salir.
- Pendiente posible: fusionar la avenida (~1.700 mallas sueltas; tiene fuegos animados que hay que separar) para que también rinda al caminar por ella.
- Sin verificar en navegador.


## v42
- Captura v41 parado en la puerta del súper mirando hacia adentro: 75 FPS, 2.943 llamadas (la puerta quedaba fuera de la zona «adentro»). La zona que oculta la avenida de atrás (`world.farObjs`) ahora empieza en z = −15 (vereda y puerta, tapadas por la fachada) en vez de −10,5. La calzada (z < −15) no entra.


## v43
- Minimapa movido a la izquierda (abajo, encima del cuadro de OBJETIVO: `left:16px; bottom:130px`) y se quitó el cuadro de leyenda de nombres (Lucho, Marta, Doña Rosa, Don Beto): `#minimapLegend{display:none}`. En táctil sigue arriba a la derecha.


## v44
- **Minimapa eliminado** (HTML, CSS y todo el código de dibujo en `story.js`). `MAPINFO` de `world.js` queda sin uso (inofensivo).
- **Tutorial rediseñado**: tarjeta con contador `n/6`, barra de progreso, pasos numerados, el paso actual resaltado en amarillo y los hechos en verde tachados.
- **Flecha de indicación**: ▼ grande que rebota sobre el objetivo con etiqueta «NOMBRE · N m». Si el objetivo queda fuera de pantalla o a la espalda, aparece una **flecha pegada al borde** que apunta hacia donde girar (`#edgeArrow`, `tutorialTick` en `story.js`). Se oculta al llegar.
- Objetivo de la bodega ya no menciona el mapa. Caché `?v=44`.

## v44 (barras de estado)
- Nuevo `js/vitals.js` (`window.VITALS`): **VIDA** (baja si una sombra te toca, nunca llega a 0; regenera tras 6 s sin daño), **ENERGÍA** (correr gasta 20/s; al vaciarse no podés correr hasta recuperar 25 %; hook en `player.js` `VITALS.run()`), **CORDURA** (baja cerca de sombras y con el viñeteado de miedo; en calma sube; <45 % tiñe la pantalla de violeta). API: `VITALS.hurt(n)`, `VITALS.scare(n)`.
- HUD arriba a la derecha (`#vitals`), oculto en cinemáticas y con el teléfono abierto.
- Barras de estado rediseñadas: 3 **iconos cuadrados** (corazón, rayo, ojo) abajo a la izquierda con relleno que sube y número; el objetivo se corrió a la derecha de ellos (en táctil van en columna arriba a la derecha).
- **Tarjeta grande de tutorial eliminada.** Los controles se explican de a uno, dentro del cuadro OBJETIVO (`#objectiveHint`): mirar → caminar → correr → entrar → Lucho → teléfono (Q) → caja (E). Usa las teclas realmente configuradas (`INPUT.keycap`). Desaparece al empezar la alarma.
- Estilo de barras como la referencia: círculo oscuro con icono de color + barra ancha (rosa vida, verde energía, violeta cordura), apiladas abajo a la izquierda. El **OBJETIVO** (con la pista de controles) pasó a la esquina superior derecha.
- Barras más chicas (icono 34 px, barra 130×16) y quitado el rótulo «REFUGIO YA · CAPÍTULO 1» de la pantalla.
- Barras de estado movidas arriba a la izquierda y más chicas (icono 26 px, barra 100×11).
- **Más espacioso (v44):** techo del súper 4,4 → 5,7 m (paredes, techo, luces, cables de carteles y cartel del frente ajustados), bodega 3,8 → 5,0 m (`RH`), y edificios de la calle ~35 % más altos (`floors = round(h·1.35/3.1)` en `building()`, incluido el skyline). No cambia colisiones ni la historia.
- **Mando (v44):** `INPUT.keyHtml(acción, usandoMando, táctil)` devuelve la tecla o el glifo del botón. Lo usan los avisos «[E] …» (ahora con keycap/glifo), el tutorial (stick L/R, botones) y la decisión de la bodega; cambia solo al pasar de teclado a mando.
- **Interruptor de la bodega:** ahora aparece el aviso «Encender/Apagar la luz» con la tecla de interactuar (A en mando; F / Y siguen funcionando), solo se acciona del lado de la bodega, los paneles del techo se apagan/encienden, hay un LED rojo/verde y la bodega se oscurece de verdad cuando está apagada (`#darkVeil`). Intensidad encendida 2,1 → 0,9 (estaba sobreexpuesta).


---

## v45 · Brazos solo con objeto + caja 3 con clientes y escáner

**Brazos de Fede:** ya no se ven siempre; solo aparecen cuando Fede tiene un producto en la mano (`player.js`, `this.R.visible = this.L.visible = !!this.held`).

**Caja 3 (historia):** al volver a la caja, Fede atiende a 3 clientes normales y luego llega Doña Rosa; después sigue la alerta como antes.
1. El cliente camina hasta la cinta, saluda y pone sus productos en la cinta (Joaquín 2, Doña Elena 3, Don Ramón 4, Doña Rosa 1).
2. Fede mira un producto y pulsa **E** para agarrarlo; cerca del escáner (luz roja) pulsa **E** otra vez: suena el «bip», el producto se suma al ticket y va al área de embolsado.
3. Con todo escaneado aparece «[E] Cobrar» en el puesto de la caja 3 y se abre la **pantalla de cobro** (ticket, total, EFECTIVO / TARJETA). El cliente dice cómo paga; si Fede elige mal, avisa. En efectivo muestra recibido y vuelto.
4. El cliente se despide y se va (se elimina de la escena); entra el siguiente.

**Pantallas:** ticket en vivo a la izquierda (`#scanHud`), pantalla de cobro nueva (`#registerScreen`) y el monitor 3D de la caja 3 muestra estado, productos escaneados y total (`world.registerScreen.draw`). Las cajas 1 y 2 dicen «CAJA CERRADA».

**Otros:** la cinta de la caja 3 empieza vacía; Doña Rosa y Don Ramón esperan dentro del súper hasta su turno; `main.js` mantiene activos a los clientes nuevos.

**Verificado en Node (sin navegador):** construcción del mundo, creación de NPC, y una simulación completa de los 4 clientes (escaneo, cobro con error de pago, vuelto, salida y paso a la alerta). **No visto en navegador:** proporciones del ticket, posición de los productos en el área de embolsado y el aspecto del monitor 3D.

## v46 · Caja 3 rediseñada, cobro con zoom y clientes que sacan sus cosas de la bolsa
- **Diseño del puesto** (`world.js`, `lane()` y `pos()`): escáner con vidrio y línea láser, guías y tope en la cinta, posnet con pantallita y teclado, cajón de dinero, borde amarillo del mostrador, soporte con bolsa de papel para embolsar. Monitor con base apoyada, cuello fino y luz verde.
- **Pantalla 3D** más grande y nítida (768×480): ticket de hasta 4 renglones, TOTAL grande y un **botón COBRAR dibujado** (gris mientras se escanea, verde con borde amarillo al terminar, «✓ LISTO» al cobrar).
- **Cobro**: al terminar de escanear, [E]/A en el puesto → la **cámara hace zoom a la pantalla** y aparece un solo botón grande **COBRAR $ total**. Se cobra con E / Enter / Espacio / clic / toque / **A del mando**; se vuelve sin cobrar con Esc / Backspace / cancelar / **B**. Se eliminó la elección efectivo/tarjeta.
- **Clientes**: llegan con una bolsa en brazos y **sacan los productos uno por uno** (salto corto de la bolsa a la cinta, la bolsa se aplasta un poco). Al terminar, la bolsa vacía les cuelga de la mano y se van. Los productos solo se pueden agarrar cuando ya aterrizaron.
- Código: `story.js` (`makeBag`, `unpackBag`, `Zoom`/`window.CAM_ZOOM`, `openRegister`, `cancelRegister`, `doPay`), `player.js` (gancho `CAM_ZOOM` al inicio de `update`), `index.html` (`#registerScreen` nuevo), `css/style.css` (bloque «v46 · Cobro»).
- No probado en navegador (solo `node --check`): revisar zoom, posición de los productos en la bolsa de papel y los ids de pulsación del mando.

## v47 · Clientes ya adentro, Doña Rosa con su yerba, Lucho y Marta atienden, gente que entra y sale
- **Clientes de la caja 3** (`story.js`, `prepareCustomer`): ya no entran por la puerta. Aparecen dentro del súper, y el primero ya espera en la caja cuando Fede vuelve a su puesto; el siguiente espera detrás en la fila y avanza cuando el anterior se va. Pausa entre clientes más corta (1,4 s).
- **Doña Rosa** trae la yerba en la mano (sin bolsa); al llegar su turno la pone en la cinta con el mismo saltito.
- **Lucho** vuelve a su caja 1 al terminar de hablar con Fede y atiende igual que **Marta** en la caja 2 (`runLane`): el cliente al frente pasa, el cajero escanea (brazos con vaivén, `npc.scanning` en `npc.js`), el cliente se va por la puerta, la fila avanza y entra uno nuevo.
- **Compradores sueltos** (`runShoppers`): cada 16–30 s entra uno, recorre dos lugares y sale (máx. 2 a la vez).
- Todo se detiene cuando suena la alarma (`alarmStarted`) y los cajeros dejan de escanear.
- No probado en navegador (solo `node --check`): revisar que no se atasquen en pasillos y la posición de espera en la fila.


## v48 · La noche en la bodega
- La salida principal (puerta del callejón) queda tapada con cajas (`BODEGA_FX.blockMain`, `world.js`).
- Tras la decisión: «VARIAS HORAS DESPUÉS…», luz de la bodega apagada y cartel «SIN SEÑAL» (`setNoSignal`, `window.__NO_SIGNAL`).
- Golpes en la puerta del súper: `phase 'searchExit'`; [E] «Mover las cajas» (rincón x 7, z 19.5; automático a los 42 s) revela la **puerta de servicio** (`la puerta de servicio`, hueco x 6.5..7.5 en la pared trasera).
- `phase 'shadowsIn'`: las sombras entran por la puerta del súper; mueren Lucho (si sigue), Marta, Nico, Doña Carmen, Don Héctor y Guardia Pérez. Escapan Fede, Don Beto y Doña Rosa.
- Guardia Pérez dispara, el arma no funciona, suelta la pistola: [E] «Tomar la pistola» (`window.__HAS_PISTOL`). Luego `exitAlley` como antes.
- Pendiente: la pistola se guarda como bandera, aún no se ve en la mano de Fede.


## v49 · Derrota tipo GTA y NPC menos torpes
- Pantalla **WASTED** con botón REINICIAR (Enter/R también): `showWasted(msg)` en `story.js` (recarga la página). Se activa si una sombra alcanza al jugador en la bodega; a los 13 s de la irrupción una sombra «cazadora» persigue al jugador si sigue adentro (se quitó el teletransporte de v48).
- Pathfinding A*: la grilla ahora llega hasta z≈64 (`GH = 300`), antes terminaba en z 22 y en el callejón caminaban en línea recta contra paredes.
- `NPC.solidWalk` (npc.js): no atraviesan colisionadores (`NPC.colliders`) y, si llevan >1.4 s trabados, saltan al siguiente punto.
- Beto y Doña Rosa **siguen al jugador** con A* (`startFollow`, fases exitAlley/street/toPharmacy), ajustando la velocidad a la distancia.


## v50
- La barricada de cajas de la puerta del callejón aparece al entrar a la bodega (`enterBodega`), no después de la decisión. Pila más delgada (1 fila) y Guardia Pérez movido a (3.0, 18.2).


## v51
- **Una sola salida**: se quitó la puerta de servicio oculta (hueco cerrado). [E] «Mover las cajas» junto a la puerta del callejón (x 5, z 19.2) hace caer la barricada y libera esa misma puerta (`BODEGA_FX.reveal`).
- **HUD de pistola** (`showGunHUD`, `window.GUNHUD.show/set`): cargador de 12 balas animado, contador 12 / 24 y silueta; se muestra al tomar la pistola. Aún no se puede disparar.


## v52 · La Sombra (diseño de referencia) y seguimiento
- `Characters.makeShadow` (npc.js) rehecha: ~2,3 m, negra, ojos blancos con halo y sin boca, brazos largos con garras de cono, piernas flacas, humo (9 esferas translúcidas), anda encorvada (`rotation.order='YXZ'`), estira y alarga los brazos al atacar (`s.attacking` o a <2,6 m del jugador) y cambia la mirada: normal / alerta / amenazante (`s.eyeMode`).
- Cazadora de la bodega: acecha lento a distancia, rodea (flanqueo) y salta a <3,5 m.
- Doña Rosa y Beto salen del callejón hasta z=27 (ya no corren hasta z=43) y `startFollow` limpia pánico/velocidad.
- Pendiente (de la hoja): trepar, esconderse en cuartos oscuros y desaparecer con luz intensa (requiere linterna/luz).


---

## v53 · Cartel del interruptor y diseño de La Sombra
- **Interruptor de la bodega:** el cartel «[E] Apagar/Encender la luz» (y la acción con la tecla de interactuar o el botón A) solo aparece/funciona cuando Fede está cerca **y mirando la palanca**. La tecla dedicada del interruptor (F) sigue funcionando estando cerca.
- **La Sombra (hoja de diseño):** altura ≈ 2,30 m (Fede 1,70 m), cuerpo delgado y encorvado al andar, cabeza ovalada sin boca ni rasgos, brazos largos que llegan a medio muslo, manos grandes de 5 dedos largos con garras, humo suave alrededor, y solo dos ojos blancos con halo.
- **Expresiones de ojos:** *Normal* (óvalos levemente inclinados, en calma), *Alerta* (más grandes y redondos, cuando nota a Fede a menos de 9 m), *Amenazante* (rendijas angulosas, al atacar). Antes el parpadeo anulaba la forma vertical del ojo; ahora no parpadea.
- Verificado en Node: altura relativa 1,36× (objetivo 1,35×), cambio de expresión por distancia, 5 dedos por mano, sin boca, y la simulación completa de la caja de v52 sigue funcionando. **No visto en navegador:** proporciones y brillo de los ojos, y el área exacta de apuntado al interruptor.


---

## v54 · Linternas y escena: las sombras entran a la bodega
1. **Linternas:** después del corte de luz y «SIN SEÑAL», Don Beto avisa que hay linternas en el armario de emergencia y cada uno agarra una (Beto, Rosa, Lucho, Marta, Nico, Carmen, Héctor y el guardia las llevan en la mano con su haz de luz). Fede recibe la suya: aparece el cartelito 🔦 y en la bodega se ve un círculo de luz en el centro de la pantalla.
2. **Escondite (cinemática):** cuando ceden las cajas, la puerta de la bodega se abre de golpe y entran las sombras. Fede apaga la linterna, corre al fondo y se agacha detrás de los pallets junto a Don Beto y Doña Rosa (cámara en primera persona, barras de cine, asomándose por encima de los pallets).
3. **Se llevan a los demás:** una sombra por persona (Lucho, Marta, Nico, Doña Carmen, Don Héctor): los alcanzan, gritan y los arrastran fuera. Las linternas de ellos barren la oscuridad.
4. **El guardia:** saca la pistola, apunta, dispara 4 veces (fogonazo y retroceso), el arma hace clic, la suelta y **cae al piso**; la sombra se lo lleva. La pistola queda en el suelo.
5. **Después:** Fede se levanta, enciende la linterna y recupera el control en el fondo de la bodega: tomar la pistola (E) y salir por la puerta del callejón, igual que antes (la sombra cazadora aparece a los 13 s).
- Verificado por simulación en Node: entrega de linternas, escena completa (cámara, escondite, 5 personas llevadas, guardia, pistola en el piso, fase siguiente, control devuelto). **No visto en navegador:** encuadre de la cámara tras los pallets, brillo de los haces y del círculo de linterna, tiempos.

## v55 · Pistola 9 mm nueva, cuadro de munición y el guardia dispara de verdad
- **Modelo nuevo de la pistola** (`js/pistol.js`, `Pistol.build({scale})`): corredera con estrías y miras, marco con riel, linterna táctica bajo el cañón, guardamonte, botones laterales y empuñadura con cargador de base roja (según la foto de referencia, estilo toon con contorno). Un solo modelo para todo: la del piso, la del guardia y la de Fede.
- **Fede ahora lleva la pistola en la mano derecha** (primera persona) en cuanto la recoge (`window.__HAS_PISTOL`); se oculta en cinemáticas y cuando agarra otra cosa (`player.js`, `gunOn`).
- **Cuadro de abajo a la derecha** (`showGunHUD` en `story.js`): ahora solo dice el tipo de arma (**PISTOLA · 9 MM**) y las balas (**12 / 24**). Se actualiza con `GUNHUD.set(cargador, reserva)`.
- **El guardia (Pérez) dispara de verdad** (`guardFight`): 6 tiros, le sigue apuntando a la sombra, con fogonazo grande, trazadora amarilla hasta el pecho, chispas y humo donde pega, casquillo dorado que salta, y la sombra se sacude y se frena con cada bala (`sh.hit()` en `npc.js`). Ya no hay «clic»: le pega y no cae («¡Le pegué y no se cae!»), la sombra lo agarra y suelta la pistola. Efectos en `fxAdd/fxTracer/fxImpact/fxCasing` (un solo bucle que se apaga solo).
- Probado en un navegador de prueba (Chromium sin GPU real): pistola en mano, cuadro de munición, trazadora e impactos y pistola del guardia. No medí rendimiento real ni la escena completa de la bodega de principio a fin.

## v56 · Brazo más fino y mano que agarra la pistola
- **Brazo y mano de Fede más chicos** (`buildArm` en `player.js`): manga y puño más finos (radio ~0,05 en vez de ~0,08) y todo el brazo a escala 0,84.
- **Agarre de pistola** (`poseHand(..., gun)`): al llevar la pistola la muñeca gira hacia adentro (~66°), el brazo sube y se acerca al centro, la empuñadura queda contra la palma, el índice queda estirado sobre el guardamonte, los otros tres dedos se cierran alrededor y el pulgar va a lo largo del marco. Se mezcla suave al sacar/guardar el arma (`this.gunK`). Con otros objetos en la mano el agarre es el de antes.
- Probado en navegador de prueba (captura de la vista en primera persona); no probé con mando/táctil.

## v57 · Brazos más cortos
- La manga del brazo pasó de 0,5 m a 0,3 m, más fina y con escala 0,8: el extremo queda fuera de pantalla y el brazo ocupa mucho menos (`buildArm`, `player.js`).

## v58 · NPC más delgados y más altos
- Todos los NPC (menos La Sombra, que tiene su propio diseño con `slim:false`) salen con el cuerpo un 20 % más fino (torso, brazos y piernas) y un 12 % más altos; la cabeza se compensa (`head.scale.y = hs / TALL`) para que no se estire. Ajustable con `SLIM` y `TALL` al principio del constructor de `NPC` (`npc.js`).
- Si algo reescala a un NPC a mano, debe usar `n.g.scale.set(s, s * n.tallK, s)` (ya corregido en los peatones de `story.js`).

## v59 · Mando en el celu, la caja y la decisión · Jugar más simple
**Causa del problema:** al abrir el celu o la pantalla de COBRAR el juego suelta el puntero del mouse y `isActive()` (`main.js`) daba falso si la partida no se había empezado «con mando»; entonces `padIn` quedaba en `null` y **todos los botones del mando se ignoraban** justo en esas pantallas. Además, al cerrar se pedía `requestPointerLock()`, que el navegador rechaza sin un clic.
- `main.js`: nuevo `upad` (el mando manda en celu / caja / decisión aunque no haya puntero, siempre que la partida esté en curso y el menú cerrado). Menú (☰/Start) con el celu o la caja abiertos = «atrás».
- `story.js` → `relock()`: al cerrar celu/caja, con mando o táctil se llama `GAME_CTL.resume({pad:true})` en vez de pedir el puntero del mouse.
- **Celu:** solo cuentan los controles visibles (antes se contaban los de pantallas ocultas y el foco se trababa); navegación **por dirección** con cruceta/stick/flechas (`phoneMove`), foco inicial al abrir, y una ayuda «A Abrir · B Atrás · ✚ Mover» que aparece solo cuando se juega con mando.
- **Caja (COBRAR):** A cobra, B vuelve; los textos del objetivo usan el botón del mando (`ik()`/`ck()`) en vez de «E / Esc».
- **Decisión de la puerta:** los botones muestran A / B con mando (E / N con teclado); A abre, B no abre.
- **WASTED:** A o Menú reinician (tras 1,8 s, para no reiniciar sin querer).
- **Menú:** las tarjetas de historia (`.storyCard`) no eran alcanzables con el mando y ahora sí; navegación por dirección (`navFocus`) para los 3 tickets en columnas; el foco empieza en lo útil (CONTINUAR / NUEVA PARTIDA / primera historia), no en VOLVER (`focusPlayBody`). Se corrigió que al mantener izquierda/derecha en un deslizador la repetición se consumía dos veces.
- **Jugar y pantallas siguientes (historia, capítulo):** estilo plano y simple (tarjetas oscuras, sin zigzag de ticket, sin sombras gruesas, sin rotaciones), **sin animaciones ni transiciones**, con anillo de foco amarillo bien visible; la animación de entrada de todas las pantallas del menú se quitó (`.screen.active{animation:none}`).


## v60 · Teléfono nuevo (diseño, iconos, chat) + gente y volante dentro de los carros
- **Mensajes = chat real con Amor:** ya no dice «Borrador». Tu mensaje se **envía** (burbuja verde con ✓✓), Amor muestra «escribiendo…» y **contesta**. El botón de enviar (círculo con avión de papel) está **abajo**, en la barra de escritura, y no se mueve. Al llegar el mensaje de Benja enfermo (callejón) se suma al mismo chat, con su propia respuesta lista para enviar, y la app muestra un globo rojo con los no leídos.
- **Flujo de la historia intacto:** `window.__FEDE_MESSAGE_SENT` se activa apenas se envía; al guardar el teléfono se sigue a la caja. Cuando Amor contesta aparece la nota «Guardá el teléfono para volver a la caja».
- **Iconos nuevos (SVG, sin emojis ni símbolos sueltos):** cámara, galería, mensajes, teléfono, contactos, notas y ajustes con degradados; barra de estado con señal 4G y batería; chevron en «Atrás»; icono SVG en el botón táctil y en la notificación.
- **Marco nuevo:** bisel, botones laterales, isla negra arriba, barra de inicio abajo, fondo de atardecer, reloj grande y widget del turno. Dock con Teléfono, Mensajes, Cámara y Contactos; el título de la barra cambia con la app. Contactos, llamadas, notas y ajustes rediseñados.
- **Mando / teclado:** siguen funcionando (cruceta, A abre, B atrás, Enter, Tab, Backspace). Al abrir Mensajes el foco cae directo en **Enviar**; al volver al inicio el foco vuelve a la app que abriste.
- Código: `index.html` (marco del teléfono), `js/story.js` (`chat`, `chatHTML`, `chatSend`, `showApp`, `showHome`, `window.PHONE_CHAT_RECEIVE`), `css/refugio-ui.css` (sección v60).
- **Vehículos (js/vehicles.js):** volante nuevo (aro fino, 3 rayos, columna, inclinado hacia el conductor) y ocupantes rediseñados: cara con ojos, cejas, nariz, orejas y sonrisa (o boca abierta si gritan), tres peinados (corto, largo, gorra), cuello, cinturón, brazos de dos tramos con las manos en el volante, y distintos tonos de piel.

## v61 · El botón Menú/Start del mando ahora SIEMPRE pausa
- **Bug:** el mando solo pausaba si la partida se había iniciado «en modo mando» (`padActive`). Si empezabas con el ratón (puntero capturado) y después usabas el mando, Start no hacía nada. Tampoco pausaba durante la caja, la decisión de la persiana ni las cinemáticas (el flag `PHONE_IS_OPEN` también bloquea esas cosas), y en la decisión Start llegaba a elegir «NO ABRIR» sin querer.
- **Arreglo (`js/main.js`):** Start pausa en cualquier momento de la partida (ya empezada y con el menú cerrado), sin importar con qué se inició. Solo con el **celu abierto** Start lo cierra, y con otro Start se pausa. Nuevo `window.PHONE_REAL_OPEN` (en `js/story.js`) = true solo con el celu abierto.
- **Select/Back** también pausa (además de Menú/Start), en el juego (`js/player.js`) y en el menú (`js/menu.js`).
- En la pausa: Start o B reanudan, A elige, cruceta mueve (sin cambios).

## v62 · Manos y muñecas más naturales (`js/player.js`)
- **Antebrazo:** la manga estaba al revés (más ancha en la mano); ahora se afina hacia la muñeca y el puño verde queda como banda.
- **Muñeca nueva:** un cuello de piel, más fino que la manga y que la palma, une el brazo con la mano. Antes la palma ancha salía directo del puño y la mano parecía doblada.
- **Palma** menos ancha (ya no parece una paleta) y **dedos relajados en cascada** (índice más estirado, meñique más curvado).
- **Inclinación:** el brazo en reposo baja de 0,5 a 0,4 rad y el vaivén al caminar/correr se reduce a casi la mitad, para que la muñeca no «cabecee».
- **Objeto en la mano:** menos girado (0,5 → 0,3 rad en Y) para que no se vea torcido.
- **Pistola:** antes quedaba doblada ~35° respecto al antebrazo; ahora ~18° y el brazo derecho sube un poco menos al apuntar, así el cañón sigue casi horizontal y la muñeca casi recta.
- La API de la mano (`userData.fingers`, `thumb`, `poseHand`) no cambió, así que objetos y pistola siguen montados igual.

## v63 · Manos con color de piel, mano más fina y pistola sin torcer (`js/player.js`)
- **Luz de los brazos:** el ambiente (0,85) y la luz direccional (0,7) sumaban 1,55, así que la piel salía crema pálido, sin sombras y con aspecto de «guante». Ahora 0,5 + 0,55: se ve el color de piel real y el sombreado de tres tonos.
- **Mano más fina:** palma más chica, dedos más largos y delgados, contornos más finos, pulgar más largo.
- **Pistola, causa real de la «muñeca inclinada»:** el brazo derecho gira (roll −1,15 rad) para empuñar, y la pistola se inclinaba con ejes de ese brazo girado, por lo que el «cabeceo» se convertía en un giro de costado (el cañón apuntaba hacia la izquierda y la pistola se veía torcida). Ahora `gun.rotation.order = 'ZXY'`: primero se deshace el roll y la inclinación (−0,2 rad) y el giro (−0,1 rad) ocurren en el plano vertical.
- **Pistola más abajo y a la derecha:** antes el brazo subía al centro de la pantalla (+0,13 en Y y −0,06 en X); ahora +0,12 en Y, +0,03 en X y sin adelantar en Z, así no tapa la vista y la mano no «sale» tanto.
- Capturas aproximadas hechas con un renderizador propio del mismo modelo (no son capturas del juego): `pistola_antes_ahora.png` y `manos_antes_ahora.png`.


## v64 · Puerta de la bodega sin parpadeo de borde + linterna en la mano de Fede
- **Puerta de la bodega (`js/world.js`):** la hoja medía 1,56 m y encajaba justo en el marco (cara izquierda en el mismo plano que el poste) y su base (0,02) quedaba pegada al umbral. Los contornos negros y las caras coplanares competían en el buffer de profundidad y el borde cambiaba de color. Ahora la hoja mide 1,5 × 2,12 m (5 cm de holgura a cada lado y sobre el piso) y los contornos son más finos (0,012).
- **Linterna de Fede (`js/player.js`):** con `window.__FLASHLIGHT` activo, Fede la sostiene en la mano derecha (cuerpo oscuro, cabeza amarilla, lente brillante con halo). Si además tiene la pistola, la linterna pasa a la mano izquierda. Se oculta si lleva un objeto en la mano o en cinemáticas, y desaparece sola cuando `setFlash(false)`.


## v65 · Efecto de linterna
- `js/story.js` → `TORCH_FX`: con `window.__FLASHLIGHT` activo hay un **foco real** (`SpotLight`, ~26°, alcance 20 m) que sale de la mano de Fede hacia donde mira y ilumina paredes, cajas y NPC; un **haz volumétrico** (cono con shader aditivo, más fuerte en la mano y suave en los bordes); un **brillo cálido** (`#flashGlow`, solo se nota donde hay oscuridad) y un parpadeo mínimo. La luz se crea apagada al inicio para que no haya tirón al encenderla.
- **Tecla L**: enciende / apaga la linterna una vez que se tomó (`window.__TORCH_OWNED`); desactivada en cinemáticas.
- `css/style.css`: el círculo oscuro del velo (`#darkVeil.flash`) es más amplio y suave, más oscuro fuera del haz.


## v66 · Escena de la bodega: agachado, forcejeo y cámara
- `js/story.js` → `poseWrap(n)` / `n._pose`: poses con transición suave que se aplican después de la animación base. **'duck'** (Beto y Rosa al esconderse): torso inclinado 0,5 rad, rodillas dobladas (piernas más cortas, cuerpo más bajo), brazos sobre la cabeza y leve temblor; antes se aplastaba todo el cuerpo con `scale.y = 0,62`. **'struggle'** (los atrapados): patalean, agitan los brazos y se echan hacia atrás mientras la sombra los arrastra.
- Las víctimas ahora **intentan huir** (A* a 4,2 m/s) antes de que la sombra las alcance, en vez de quedarse paradas esperando.
- Cámara de la escena con un temblor leve (respiración contenida).


## v67 · Doña Rosa ya no sale corriendo sola
- **Causa:** al terminar la escena de esconderse, Beto y Rosa recibían una ruta propia hacia la salida del callejón. Beto (detrás de los pallets) se trababa y Rosa, más cerca de la puerta, salía sola, dejando solo a Beto y Fede.
- **Arreglo (`js/story.js`):** ahora los dos usan `startFollow` y salen **pegados a Fede**, un poco detrás de él, a su ritmo. El seguimiento funciona también en `shadowsIn` (antes solo desde `exitAlley`), es idempotente (`n._followOn`) y está a prueba de trabas: si un NPC lleva ~2 s sin avanzar o más de ~1 s a >6 m, reaparece por donde pasó Fede (`TRAIL`, últimas posiciones del jugador).


## v68 · Se puede DISPARAR
- **Controles:** clic izquierdo (con el puntero capturado), **LT** del mando, botón táctil «DISPARAR»; **R** / **LB** / «RECARGAR» recarga. Semiautomática (190 ms entre tiros). Solo con la pistola en la mano, sin cinemática ni celular abierto.
- **Munición (`js/story.js`, `GUN`):** 12 en el cargador y 24 de reserva; el HUD baja con cada tiro (el número se pone rojo en 0). Recarga de 1,15 s con la pistola bajando (`player.reloadK`). Sin balas: clic seco y aviso «SIN BALAS · R RECARGA».
- **Efectos:** fogonazo de la pistola, luz puntual breve, sonido, retroceso del arma (`player.kick`, `js/player.js`) y sacudida de cámara.
- **Impactos:** rayo desde la cámara; paredes y cajas frenan la bala. Las sombras se tambalean, retroceden y sueltan humo. La sombra cazadora de la bodega se **deshace a los 3 impactos** y reaparece a los 6 s (`NIGHT.hunterT`). Las que están llevándose a alguien (`sh.scripted` / `carry`) aguantan los balazos, coherente con el guardia.
- Los amigos (Beto, Rosa…) nunca reciben balas.


## v69 · RT dispara, LT apunta (mira con zoom)
- **Mando:** **RT** dispara (con la pistola en la mano RT ya no sirve para correr; se corre con el botón de correr restante, p. ej. L3), **LT** (mantener) apunta, **LB** recarga. **Mouse:** clic derecho (mantener) apunta.
- **Apuntar (`js/story.js`, `SHOT.aimK`, `js/player.js`):** zoom suave (FOV −24°), la pistola pasa al centro de la pantalla, se gira un 45 % más despacio y el disparo es mucho más preciso (dispersión 0,034 → 0,004 rad).
- **Mira (`#gunReticle`):** punto + aro. Sin apuntar el aro es grande y tenue (dispersión del tiro «de cadera»); al apuntar se cierra, se ve fuerte y el punto se pone rojo. Solo aparece con la pistola en la mano y fuera de cinemáticas.
- Vibración del mando al disparar.


## v70 · Cómo sacan el celular los NPC (`js/npc.js`)
- **Antes:** al llegar la alerta el brazo derecho saltaba de golpe a la pose y aparecía un bloque azul fijo.
- **Ahora (`raisePhone` + `NPC.prototype._phoneAnim`):** cada NPC reacciona en un momento distinto (0,15–1,25 s); la mano vibra como si sonara en el bolsillo; el antebrazo sube con transición suave y el teléfono **crece desde la mano**; baja la cabeza para leer, la otra mano se acerca, y al terminar de subirlo pone cara de preocupación. La pantalla parpadea y tiene renglones que suben (como leer o deslizar), con un leve vaivén de la mano.
- `raisePhone(v, delay)`: `delay` opcional para controlar el momento. `raisePhone(false)` lo guarda con la misma transición. Se quitó el bloque que forzaba la pose en `update`.


## v71 · Menos llamadas de dibujo (inicio y súper)
- **Medición:** captura del usuario al inicio (mirando al frente) ~2.700 llamadas y en la puerta ~2.900. Con un stub de three.js en Node (simula la fusión por material y un frustum aproximado) el modelo da ≈2.165 (+≈560 de NPC) al inicio y ≈2.270 en la puerta; en la calle ≈470 (el juego marcaba 483), así que el modelo es confiable para comparar.
- **Causa:** todo el tramo callejón + avenida + tiendas con entrada (`world.js`, bloque tras «CALLEJÓN RECTO») se armaba con `batchOn=false`: ~1.700 mallas sueltas (árboles, farolas, contenedores, interior de tiendas, autos de la avenida) que se dibujan a través de las paredes.
- **Cambios (`js/world.js`):**
  - `batchOn = true` en todo ese tramo (se fusiona en los lotes de 30 m). Excepciones: los fuegos (`fire()`: llamas y humo se animan) y el vidrio de la farmacia (`PHARM_GLASS`, la historia lo oculta).
  - Fachadas: `facTex` guarda `userData.fac = {base, rx, ry}`; al fusionar, los edificios del mismo estilo comparten UN material (textura base con UV escalados) en vez de una textura clonada por edificio.
  - `decal()` devuelve un material cacheado por (color, opacidad, textura, lado): las calcomanías iguales se fusionan.
  - Fuegos de la avenida: a más de 72 m no se dibujan ni se animan.
  - Los lotes guardan `userData.zx0/zz0` (zona) para diagnóstico.
- **`js/main.js`:** NPC lejanos (más allá del LOD de contornos) también omiten cejas y brillos de los ojos; se restauran al acercarse (no pisa los que ya estaban ocultos, p. ej. las sombras).
- Estimación del modelo sin NPC: inicio 2.165 → ≈915; puerta 2.270 → ≈925; dentro del súper (avenida oculta) ≈450; calle ≈350. Sin verificar en navegador.
- Pendiente posible: atlas de carteles (`label()` genera un material por cartel), fusionar partes de la cara de los NPC, ocultar la avenida cuando la fachada del súper la tapa desde la vereda.


## v72 · Carteles en atlas
- `label()` (js/world.js) ya no crea una textura/material por cartel: dibuja cada cartel en una **página compartida de 2048×2048** (`LATLAS`, empaquetado por filas con 6 px de separación) y remapea los UV del plano a su recuadro. Todos los carteles de una página comparten material, así que `mergeStatic` los junta en **una malla por página y zona** en vez de una por cartel (antes ~23 mallas por zona con letreros). Si un cartel no cabe en una página (>2048 px) usa el camino anterior.
- Los carteles que se mueven (cartel de la puerta del depósito, colgantes) siguen funcionando: son la misma malla con material compartido.
- El stub de Node no puede medir este cambio (sus materiales ya se agrupaban por valor); el efecto real hay que verlo en el contador del juego.
- Sin verificar en navegador. Si algún cartel sale con texto cortado/borroso, el origen es el atlas (`labelSlot`).


## v75 — reorganización por historia / capítulo / tema
- v74: separación por capítulo. v75: `historias/refugio/cap1_el_trebol/{mundo,trama,personajes}/NN_tema/*.js` y `motor/<nombre>/*.js` en fragmentos de ~5 KB (104 archivos). `build.py` los une en `dist/` (idéntico byte a byte a los archivos originales de v73) y genera `INDICE_FUNCIONES.txt`. `index.html` carga `dist/*.js` y los `motor/*.js` chicos.
- Arreglo v73: `facTex()` creaba `t.userData.fac` en una textura de three r128 (sin `userData`): ahora `t.userData = t.userData || {}`.
- Pendiente: cargador por capítulo para el cap. 2 (hoy se carga una sola trama/escenario).


## v76 · Final de la farmacia, Rosa, pausa, avisos y colisiones
- **Final (trama/17_escena_del_bus):** Don Beto queda herido tras saltar; la sombra que nace de Beto lo persigue a Fede. `startRun` → carrera jugable: las sombras cruzan el fuego y aceleran (4,2→5,4 m/s); el carro de Benja llega desde lejos (`CAR_STOP` z=46); si una sombra alcanza a Fede (`chaseCaught`) se reinicia la carrera desde la farmacia, sin recargar. Al subir (`endBusScene`/`endTick`) el carro gira y se va, fundido y «CONTINUARÁ» con botón (Enter/Espacio/Esc, A/Start del mando).
- **Doña Rosa / seguidores (`startFollow`):** corren (hasta 6,2 m/s), siguen también en farmacia y huida (`FOLLOW_ROSA`), se apartan si quedan pegados y no bloquean a Fede (`nonBlocking`, ignorado por `Player._collideDynamic`). Beto (`betoFollow`) igual.
- **Colisión del jugador:** `collide()` = estáticos ×2 → dinámicos (autos, NPC) → estáticos; ya no queda metido en un mueble.
- **Pausa:** foco visible con mando (`.menu .btn:focus`), tecla P, Esc pausa también en cinemáticas, reintento de captura del puntero, y el mundo se congela (`window.__PAUSED`; reloj propio en `busTick`/`runTick`). Los `setTimeout` de diálogos en curso no se detienen.
- **Avisos:** `notify()` solo muestra los de `NOTICE_KEEP`; caja menos negra.
- **Cinemáticas/subtítulos:** `setBars` marca `body.cine`; `#subtitle` sube sobre la franja (z-index 9995); intro con margen seguro de 14vh.
- **Góndolas:** postes a 2,2 m (ya no coinciden con la cabecera) y los productos de la estantería del fondo saltan el poste central.
- Sin verificar en navegador (solo `node --check`).


## v77 · Ajustes sobre v76 (punto por punto del documento de especificación)
- **Final (trama/17):** diálogo exacto del guion (Beto «¡Fede! ¡Estoy herido! ¡Tenés que huir!» → Fede «¡Don Beto! ¡No voy a dejarte!» → Beto «¡CORRÉ! ¡NO HAY TIEMPO!»). Nueva sombra con la apariencia de Don Beto (`spawnFakeBeto`/`revealFakeBeto`, NPC «Beto?» ≠ «Don Beto»): espera en la avenida pidiendo ayuda y al acercarse Fede se revela y lo persigue (más rápida). El carro de Benja sale de `CAR_FROM_Z`=26 (v76 lo hacía nacer en z=12, dentro de la bodega) y frena en `CAR_STOP` z=40.5, ~28 m de carrera; llega después de que se revela la sombra falsa. Las sombras abatidas a tiros (vanish → x=999) ya no se reviven. Cámara final a 8 m del carro (con corte) para no quedar dentro al girar. Texto final: «FIN DE ESTA PARTE» / «CONTINUARÁ...».
- **Rosa:** una sola instancia (la de la caja 3) y un solo controlador (`startFollow`, `_followOn`). Zancada más amplia al correr (`motor/npc/04_idle_head_look.js`). Al empezar la cinemática solo se recoloca si estaba a >6 m.
- **Botones:** `window.__MENU_CLOSED_AT` (se marca en `hideMenu`): el clic/botón que cierra el menú no dispara el arma.
- **Geometría:** frutas apoyadas sobre el tablón y tablón sobre la tapa; poste del cartel fuera de las naranjas; zócalo del congelador 2 cm más grande (caras coplanares); divisores de panadería y mascotas girados 90° (cortaban los productos); zócalo de la heladera 2 cm más angosto. Herramienta: `/tools/zfight.py` no se incluye (solo cubre cajas con valores literales).
- Sin verificar en navegador (solo `build.py` + `node --check` + revisión estática de identificadores).


## v78 · Auditoría del escenario, NPC, fases y temporizadores
- **Escenario (auditoría automática):** se ejecutó `World.build` en Node con piezas simuladas y se analizaron las 859 cajas reales (caras coplanares y atravesamientos). Corregido: jambas y dinteles de la puerta de la bodega y de la puerta trasera (ya no al ras de la pared → no titilan), panel trasero de la estantería del fondo (5 mm adelantado, antes coplanar con el zócalo), marcos de la vitrina de la fiambrería (cortaban la bandeja y el pollo), chorizos que se atravesaban entre sí, dos carritos de la entrada que se pisaban (0,5 m → 0,68 m). Lo que queda coplanar es del mismo color (aceras, cornisas, techos) y no es visible. Los productos no entran en este análisis (su tamaño sale de `Products.size`, no simulado).
- **NPC:** `npcAvoid` ahora también separa NPC entre sí (solo el que camina cede; las sombras quedan fuera para poder rodear).
- **Fases:** Rosa seguía hasta `leavePharmacy` pero no en `medDone`; añadida. Revisados todos los `setInterval` de la historia: todos se limpian; `pound` y la alarma no suenan en pausa. `setBars` ya no borra la franja si se reenciende en <0,7 s.
- **Botones:** revisado A/interactuar frente al interruptor: `switchFree()` ya evita la doble acción.
- Pruebas: `build.py`, `node --check`, arnés de geometría y revisión estática; sin navegador.


## v79 · Productos, persecución simulada, pausa total y cámara de escondite
- **Auditoría de productos:** el arnés (`docs/herramientas/`) ahora usa `Products.size()` real y registra las 2052 piezas colocadas con `stat()`. Resultado: 0 productos atravesando estantes/postes; el único caso real eran los exhibidores junto a las cajas (productos dentro de una caja azul maciza) → reconstruidos con fondo, laterales y 3 repisas (`mundo/07_cajas_registradoras`).
- **Persecución final (simulada, `simulacion_persecucion.py`):** con el carro saliendo 1,8 s después de revelarse la sombra falsa, ésta alcanzaba SIEMPRE al jugador. Ahora el carro sale cuando Fede pasa z<54 (o 3 s tras la revelación): un jugador que corre gana aunque reaccione 3 s tarde; quien no se mueve o solo camina es alcanzado y reinicia la carrera. La sombra falsa copia exactamente la configuración de Don Beto (incluido `sub`).
- **Pausa total:** `delay()` y el temporizador del subtítulo (`NPC.onSay`) no avanzan con `window.__PAUSED`; los diálogos se detienen junto con el mundo. Siguen con `setTimeout` suelto algunos efectos de sonido cortos.
- **Cinemática de escondite:** la cámara de la bodega usa `findPath` hacia `HIDE` (antes línea recta que atravesaba muebles).
- Pruebas: `build.py`, `node --check` en todo `dist/`, arnés de geometría y simulación numérica; sin navegador.


## v80 · Cinemáticas limpias, controles/iconos por dispositivo y persecución larga
- **Cinemáticas limpias:** `window.__CUTSCENE` ahora es una propiedad con setter (motor/main/01_controles.js) que marca `body.cutscene`; el CSS (css/refugio-ui.css) oculta mira, objetivo, avisos, munición/salud/energía, flecha y marcador de objetivo, aviso de interacción, teléfono, botón de pausa, controles táctiles y toast del mando; no se dibujan los brazos ni el arma (motor/main/03_loop.js). Se conservan escena, personajes, subtítulos y franjas (`body.cine`). Al terminar (`__CUTSCENE=false`) todo vuelve solo.
- **Dispositivo único (`INPUT.device()`):** teclado+ratón / mando / táctil, detectado en `motor/input/03…` (teclas reales, clic, movimiento del ratón, botones y sticks del mando; las teclas sintéticas del mando no cuentan). `body` recibe `dev-key|dev-pad|dev-touch` y se emite `refugio:device`; `player.usingPad` y la pausa/menú siguen ese mismo dispositivo. Pistas del HTML con `.onlyKey/.onlyPad` (caja y decisión ya no muestran ambos).
- **Textos con tokens:** `objectiveSet`/`notify` aceptan `{interact} {phone} {run} {cancel} {reload} {pause} {fire} {aim} {menuBack}`… (`INPUT.fill`), se reescriben al cambiar de dispositivo. Reemplazados los «E», «Q», «R», «SHIFT» escritos a mano (objetivos, avisos, tutorial, caja, pistola, pantalla de derrota, pista del teléfono).
- **Conflictos de botones corregidos:** RT era «correr» Y «disparar» → RT/LT reservados (`PAD_FIXED`), correr = L3; en el esquema ESDF R era «interactuar» Y «recargar» → «Recargar» es ahora una acción reasignable (R / T en ESDF, LB en el mando). Migración de ajustes guardados (`hadReloadKb/hadReloadPad`). Ajustes muestra «Recargar» y los controles fijos.
- **Persecución larga (~75 m, 13–15 s):** fuego cortando la avenida → bajar al sur y doblar al este por la calle transversal (puntos guía con flecha `__CHASE_GUIDE`), «Beto?» espera a ~6 m de la ruta (se revela al pasar de largo o a <3 m), segundo grupo de sombras desde la avenida, energía sin límite durante la huida, el carro llega desde el extremo este (`CAR_FROM`) y frena en `CAR_STOP` (54, 47.5); al subir da media vuelta y sale hacia el este. Validada con `simulacion_persecucion.py` (corredor gana aunque reaccione 3 s tarde; quien camina o se queda quieto pierde y reinicia).
- Pruebas: `build.py`, `node --check`, `prueba_controles.js` (todas pasan), arnés de geometría, simulación; sin navegador.


## v81 · Final más rápido
- `endTick` (trama/17_escena_del_bus/05_sombras.js): al subir, Fede dice «¡Vamos! ¡Arranquen!», el carro arranca a los 0,9 s (media vuelta de 0,9 s y aceleración fuerte hacia el este), fundido a los 3,4 s, «FIN DE ESTA PARTE / CONTINUARÁ...» a los 4,8 s y botón a los 8 s. Antes tardaba ≈16 s.


## v82 · Guardar y continuar de verdad (puntos de control)
- **Antes:** el menú solo guardaba una etiqueta de texto y el tiempo jugado; «CONTINUAR» empezaba el capítulo desde cero.
- **Ahora:** `trama/17_guardado_y_reanudar/01_puntos_de_control.js`. `window.STORY_CP` (punto + munición, nunca retrocede) lo lee el menú (`saveProgress`: cada 5 s, al pausar y al salir) y lo guarda en `sv.cp`. «CONTINUAR» (`launch` → `applyResume`, máx. 10 s de espera) llama a `window.STORY_RESUME(cp)`.
- **Puntos:** `calle` (salió de la bodega), `farmacia` (rumbo a la farmacia), `medicina` (jarabe conseguido; incluye la huida y el final). Antes de la calle no hay punto: se retoma desde el inicio.
- **Qué restaura:** la tienda ya no repite el saludo (`entered`), los 6 NPC que se llevaron las sombras ya no están, pistola y munición, ambiente de la calle, mensaje de Benja en el teléfono, Fede/Beto/Rosa en su sitio y el objetivo. Si falla algo, `STORY_RESUME` devuelve false y se juega desde el inicio.
- **REJUGAR** (capítulo terminado) borra el punto. Si mueres (pantalla de derrota → recarga), «CONTINUAR» te deja en el último punto.
- Pruebas: `prueba_guardado.js` y `prueba_menu_guardado.js` (todas pasan); sin navegador.


---

## v84 · FUSIÓN de las dos ramas (v82 «guardado/cinemáticas» + v82/v83 «entrada/controles») + subtítulos
Había dos versiones paralelas que salieron de la v79. Se tomó como **base la v82 con guardado, cinemáticas limpias, `INPUT.device()` y persecución larga** (la más completa) y se le sumó lo que solo tenía la otra rama.
**De la rama «guardado» (se conserva tal cual):** puntos de control y CONTINUAR (`trama/17_guardado_y_reanudar`), `__CUTSCENE` con setter → `body.cutscene` (CSS oculta todo el HUD), `INPUT.device()` + `fill/fillHtml/keyHtmlFor` + `onlyKey/onlyPad`, RT/LT reservados y acción «Recargar» reasignable, persecución larga, final rápido, herramientas `prueba_*.js`.
**De la otra rama (portado encima):**
- `motor/input/04_consumo_de_entrada.js`: una pulsación la atiende UNA capa (`INPUT.padOn`, `consumePad`, `uiKey`). El botón/tecla que usás en el menú ya no llega al juego (A abría la puerta, B cancelaba la caja, Enter cobraba, W movía a Fede en pausa…). Cableado en `readPad`, menú, pistola, WASTED, final, puerta, linterna, celu y caja.
- Pausa: foco vuelve al botón desde el que se entró; navegación por fila más cercana (`pickDir`); **P** cierra la pausa; con la pausa abierta no corre `player.update`.
- Celu/caja/decisión: si atienden el botón lo «comen» (`eat`) para que no abra además una puerta; con el celu abierto la tecla de Interactuar acepta y la de Volver regresa; escribir en Notas ya no dispara acciones.
- Ayuda del celu ahora también con teclado (solo teclas asignadas); ayuda de la pistola (`{fire} {aim} {reload}`) y menú/pausa (Start o P para reanudar) con el icono del dispositivo en uso; botones del mando Xbox 8/9 = **Back / Start**.
- `INPUT.bindTpl(el, '{interact} Abrir')`: texto con acciones que se redibuja solo al cambiar de dispositivo o de asignación (usa `fillHtml`).
**Nuevo en v84:**
- **Subtítulos** (`motor/main/01_controles.js` + CSS): tiempo mínimo según el largo del texto y **cola** (una línea nueva no pisa a la anterior hasta que se alcanzó a leer; máx. 3 en espera); el cartel ocupa el ancho de su texto (antes se encogía a media pantalla y se partía), con fondo suave, más arriba (≥12 % de alto; sobre las franjas en cinemática) y respetando la zona segura.
- **Cinemáticas:** se completó la lista oculta con `.npcTag` (nombres flotantes en la escena de la bodega), `#fpsBox` (antes la regla apuntaba a `.fpsBox`), `#gunKeys`, `#gunReticle`, insignias de linterna/sin señal, notificación del celu y pista del celu. El FOV se abre +14 % mientras dura `__CUTSCENE` (los personajes no quedan recortados) y vuelve solo al terminar.
- Pruebas: `build.py` + `node --check` de todos los `dist/*.js`; `prueba_controles.js`, `prueba_guardado.js`, `prueba_menu_guardado.js` (pasan); humo en Chromium sin cabeza (carga sin errores, cambio mando↔teclado, ayudas, `bindTpl`, subtítulos en 3 tamaños). **No se pudo jugar el 3D completo** (Three.js viene de un CDN y aquí no hay red).


## v85 · Cinemáticas: personajes que tapaban la cámara o dejaban a Fede trabado
- **Cámara (`trama/14_*/02`, `camClearNpcs` / `camRestoreNpcs`):** en cinemáticas, todo personaje a <1 m de la lente (bodega) o <0,9 m (bus) se oculta mientras esté ahí y se restaura solo (respeta el culling). Antes la cámara de la bodega pasaba por dentro de Doña Rosa agachada (z 20,4).
- **Fin de la escena de la bodega (`trama/14_*/04`):** Beto y Rosa pasan a `nonBlocking` al devolver el control (antes eran sólidos ~0,7 s y encerraban a Fede entre los pallets); `player.collide()` lo saca de paredes; si a los 32 s algún cautivo/guardia/sombra seguía trabado, se retira para que la escena continúe.
- **Carrera del bus (`trama/17_*/03` y `05`):** `applyCam` aparta personajes de la lente; Rosa arranca `nonBlocking`.
- Pruebas: `build.py`, `node --check dist/*.js`, `prueba_controles/guardado/menu_guardado` (pasan). **No jugado en navegador con 3D.**


## v86 · Tarima «LATAS 2x1» (mundo/08_gondolas/01)
- El poste del cartel (y 0,12–1,12) cruzaba por delante del texto (cartel y 0,85–1,55). Ahora el poste llega solo hasta debajo del cartel.
- Cartel 0,9×0,55 a y=1,0 (antes 1,0×0,7 a 1,2: tapaba la vista al entrar) y texto a 40 px (antes las dos líneas se pisaban).
- Tres pirámides de latas repartidas sobre la tarima (antes una sola, chica, en el centro).
- Los demás carteles con poste (frutas, parada de bus) revisados: no tienen el problema. Sin probar en navegador.


## v87 · Don Ramón con dos bolsas + cartel espejado
- Don Ramón (`carry:'basket'`) ya traía una canasta (motor/npc/03) y `makeBag` (trama/07/01) le sumaba la bolsa de compras; al terminar de vaciarla la bolsa volvía a su mano y se veían las dos. Ahora el NPC guarda su `_holder` y `makeBag` lo oculta.
- Cartel «LATAS 2x1»: los dos lados estaban en el mismo plano y el de atrás se veía espejado encima; ahora van separados 4 cm.
- Sin probar en navegador.


## v88 · Carteles del súper (capturas del usuario)
- «FRUTAS Y VERDURAS» (mundo/11): el poste (y 0,5–2,3) cruzaba por delante de la «R». Ahora llega a y 1,9, debajo del cartel.
- «SUPERMERCADO EL TRÉBOL» visto desde adentro (mundo/04/02): el contorno negro de la caja de la persiana sobresalía 2 cm por delante del plano del texto y dibujaba una línea sobre las letras. El plano va 4 cm más adelante.
- «CONGELADOS» de la pared derecha (mundo/12): estaba en x 11,76, dentro de la franja verde (cara en 11,75), que lo cortaba. Pasa a x 11,72.
- Sin probar en navegador.


## v89 · Cajas blancas en pallets, celular de los NPC y giro de cabeza
- **Pallets (mundo/14/03):** `carton()` indexaba `frontMats` con `% length` sobre un número negativo (pallets en x<0: `Math.round(px*3)` negativo) → material `undefined` → caras sin dibujar (blancas). Ahora módulo positivo.
- **Celular NPC (motor/npc/03 y 04):** el brazo subía a −1,85 rad (recto al frente, la pantalla miraba al techo). Ahora la mano sube a −1,1 rad y hacia el centro del pecho, la otra mano se acerca (L +0,3) y el teléfono se orienta con la pantalla hacia la cara (rotation.x −1,45), 25 % más grande.
- **Cabeza (motor/npc/04):** el giro hacia Fede se limita a ±0,45 rad (antes ±1 rad ≈ 57°, la cara quedaba de costado con un ojo aplastado) y no gira si Fede está detrás (>~97°).
- Sin probar en navegador.


## v90 · Capturas de la bodega
- **Cartel del menú de pausa:** durante toda la noche en la bodega decía «El final» (`PHASES` no tenía `bodegaBlocked/searchExit/hideCut/shadowsIn/exitAlley/medDone`, así que conservaba la etiqueta de `ending`). Agregadas.
- **Linterna (trama/14/01):** intensidad 2,8 → 1,7, caída 1,1 → 1,6 y haz volumétrico 0,22 → 0,12: Don Beto y Doña Rosa en el haz salían blancos y sin cara.
- **Puerta de la bodega:** el cartel «SOLO PERSONAL AUTORIZADO» estaba en medio de los barrotes de la reja; ahora va delante (z −0,125).
- **Puerta del callejón:** la hoja medía 1,56 y su canto pisaba la jamba derecha (z-fighting); ahora 1,48.
- **Cajas que tapan la puerta:** separación 0,86→0,92 (x), 0,64→0,68 (y), 0,74→0,80 (z); los contornos negros se pisaban entre cajas contiguas («píxeles raros»).
- **Aviso «Cerrar la puerta del callejón» en cinemáticas:** ahora el propio código lo vacía si `__CUTSCENE` (además del CSS).
- Cámara de la escondida: en v85 ya se ocultan los personajes a <1 m de la lente (Doña Rosa tapaba la pantalla).
- Sin probar en navegador.


## v91 · Se congelaba al ponerse rojo el cielo (base: v90)
- **Causa:** `setMood` (mundo/18) creaba un `THREE.Fog` NUEVO en cada fotograma del cambio de cielo (9 s tras la alerta), y la escena de la bodega y la calle reemplazaban `scene.fog` por otro objeto nuevo. three.js r128 compara el objeto de niebla de cada material: si es distinto, vuelve a inicializar el material (clona uniforms y busca el programa). Con miles de mallas y cientos de materiales eso ocurría en cada fotograma → el juego se trababa/congelaba. Con v89/v90 hay más materiales en pantalla, por eso empeoró.
- **Arreglo:** una sola niebla (`moodFog`) creada al armar el mundo y nunca reemplazada: de día queda lejísimos (near/far 1e5, invisible) y con el cielo rojo solo se cambian `color/near/far`. `trama/09/02` (`runShadows`) y `trama/11/01` (`streetFireAtmosphere`) ahora modifican esa misma niebla en vez de crear otra. Los colores de nubes se reutilizan (sin `new Color` por fotograma).
- Visualmente es igual que antes. Sin probar en navegador (aquí no hay three.js ni GPU): solo `build.py` + `node --check`.


## v92 · Congelamiento al ponerse rojo el cielo (base: v91)
- **CAUSA REAL (v89):** en `motor/npc/03` el comentario nuevo de v89 quedó en la misma línea que `p.visible = false; p.userData = { screenMat, bars };` y se «comió» ambas instrucciones. Al sonar la alerta todos los NPC sacan el celular y `_phoneAnim` (motor/npc/04) hacía `p.userData.screenMat.color` → TypeError en cada fotograma, dentro del bucle, antes de dibujar: la pantalla se congelaba (aunque los FPS marcaran 144). Restauradas las dos instrucciones y `_phoneAnim` ahora se protege si faltan los datos.
- Mismo error en v90 (`mundo/14_bodega/01`): el comentario se comió `sgn.rotation.y = Math.PI; hinge.add(sgn);` y el cartel de la reja no se agregaba a la puerta. Restaurado.
- Además (arreglos anteriores de esta versión, útiles de todos modos):
- **Causa real (la niebla de v91 era solo parte):** en la alerta, `triggerAlert` le daba un destino (`goTo`) a los 11 «Transeúnte» y los 6 «Peatón lejano». El bucle (`motor/main/03_loop.js`) trata a todo NPC con `script`/`panic`/`frozen` como «siempre activo»: sin ocultarse por distancia, sin LOD y sin actualización reducida. Resultado: 17 personajes completos (cientos de mallas con contorno cada uno), incluso a 100 m por la avenida, se dibujaban y animaban cada fotograma justo cuando cambiaba el cielo.
- **Arreglo (`motor/main/03_loop.js`):** los decorativos (`ambI`) solo son «siempre activos» si están a <24 m; si no, se ocultan/aligeran como siempre. Si están ocultos y van a un destino, siguen avanzando sin animar y desaparecen solos al llegar.
- **Arreglo (`trama/09/01_la_alerta.js`):** los «Peatón lejano» desaparecen al instante (no se ven desde el súper); de los «Transeúnte» solo huyen los que están a <26 m de Fede, el resto desaparece.
- Se mantiene el arreglo de la niebla única de v91. Sin probar en navegador: solo `build.py` + `node --check`.


## v93 · Cortes al tomar la pistola, disparar y salir del callejón (base: v92)
- **Disparo (`trama/13_disparar/01`):** la `PointLight` del fogonazo se creaba en el PRIMER disparo. En three.js r128, cambiar la cantidad de luces de la escena obliga a recompilar los shaders de TODOS los materiales → corte de varios cientos de ms o más. Ahora se crea al cargar (intensidad 0, lejos, bajo el piso). El resto de luces dinámicas (linterna, bus, explosión, bodega) ya se creaban al cargar.
- **Precalentamiento (`motor/main/03_loop.js`, `warmUp`):** ~0,9 s después de cargar (aún en el menú) se compila y dibuja UNA vez toda la escena con todo visible y sin culling (avenida lejana, bus, fogonazo, efectos ocultos), y se restaura el estado exacto de `visible`/`frustumCulled`. Así los shaders, geometrías y texturas ya están en la GPU cuando aparecen: se acaban los cortes al salir del callejón (aparece la avenida) y en el primer disparo/efecto. Las luces no se tocan.
- Costo: una pausa breve (≈1–2 s, según el equipo) al abrir el juego, en vez de cortes durante la partida. Sin probar en navegador.


## v94 · Solo se dibuja lo que se puede ver (visibilidad por zonas) (base: v93)
- **Idea:** three.js no tiene oclusión: dibuja todo lo que cae en el cono de la cámara aunque haya una pared delante (mirando al fondo del súper se dibujaban la bodega, el callejón y la avenida). Ahora el mundo se divide en zonas a lo largo del eje z y solo se dibuja la zona de la cámara más las que se ven mirando hacia ellas.
- **Mundo (`mundo/18/01`):** al terminar de armar, cada objeto estático del escenario guarda el rango de z que ocupa (`zoneItems`); `world.setZones(rangos)` oculta/muestra (`visible`) sin borrar nada, así que al volver a mirar aparece al instante (ya está en la GPU por el precalentamiento de v93). Se excluyen luces, nubes, instancias, puntos, objetos con `frustumCulled=false` y los agarrables (`items`). Lo que abarca varias zonas (suelos grandes) queda siempre visible.
- **Bucle (`motor/main/03_loop.js`):** con la posición y dirección de la CÁMARA (sirve también en cinemáticas): calle del frente (z<-11): sin restricción · súper: calle solo si miras hacia el frente, bodega solo si miras al fondo, callejón y avenida nunca · bodega: súper si miras atrás, callejón si estás cerca de la puerta trasera y miras hacia ella · callejón: bodega al mirar atrás, avenida al mirar adelante · avenida: callejón al mirar atrás. Reemplaza el ocultar-avenida de v41.
- **NPC:** los que no son de la historia y están en una zona oculta no se dibujan ni se animan. **Autos:** un auto en zona oculta no calcula su movimiento (retoma al volver a mirarlo).
- El cuadro de FPS (Ajustes) ahora muestra «zonas ocultas X/Y» para comprobarlo.
- Las nubes ya se ocultaban dentro del súper/bodega (v38) y no se tocaron. Sin probar en navegador: solo `build.py` + `node --check`.

## v95 · Auditoría de geometría y colisiones (base: v94)
**Geometría (caras coplanares / solapes)**
- Cordones de la avenida: 1 cm hacia la calle y 2 cm más cortos; ya no comparten cara con la losa de la vereda (`17_avenida/02_mejoras.js`).
- Kiosco 24H del callejón: las cajas de los estantes se reparten con separación ≥ 0,36 m (antes 0,125 con cajas de 0,32 m) (`15_callejon_y_tiendas/01_callejon_recto.js`).
- Farmacia: el piso entra 2 cm en las paredes (`16_farmacia_interior/01_farmacia.js`).
- Puerta corrediza del súper: zócalo y perfil entre los montantes; montantes hasta el travesaño (`04_frente_vidrio_y_cartel`).
- Cabecera de góndola: laterales (2,27 m) y panel trasero (2,17 m) llegan dentro de la cabecera naranja (2,25 m): sin rendija de 5 cm (`08_gondolas`).
- Lechugas y frutas: radio máx. 0,14 m con separación 0,30 m: ya no se pisan (`11_frutas_y_verduras`).
- Cartel «PRECIOS BAJOS» subido a y=3,9 para separarlo de los carteles colgantes (`13_entrada_carritos`).
- Cámara: near 0,1 → 0,15 (más precisión de profundidad a distancia).

**Colisiones nuevas (no cierran pasos)**
- Arbustos de la vereda de inicio (z=-12,1) y de la avenida (x ±12,3; se omiten los que están junto a una puerta de tienda) y de las calles laterales.
- Cestos verdes junto a la entrada del súper (x -3,6 / 3,8).
- Bolsas de basura (calle de inicio, callejón, callejón chico).
- Estante del fondo de la farmacia.

**Pendiente**: colisión NPC↔NPC, vidrios, vehículos en movimiento y escombros; panel de la farmacia en (-20,7; 72,05) no ubicado en el código.

## v96 · Puerta y luz de la bodega (base: v95)
- Puerta de la bodega rediseñada: chapa de acero con panel en relieve, zócalo, ventanita con rejilla corta y cartel «SOLO PERSONAL AUTORIZADO» con placa negra en ambas caras. Se quitó la reja de barrotes que cruzaba el cartel (`14_bodega/01_bodega_deposito.js`, `02_api...js`).
- Luz de la bodega: 4 luces (una por panel del techo, intensidad 1,05, alcance 14) en vez de 2 tenues; al encender parpadea como un fluorescente.
- Interruptor: se puede encender/apagar SIEMPRE, también tras el corte de luz de la noche (`WAREHOUSE_SWITCH.set(v)`); LED más grande con halo que se ve a oscuras; margen de puntería ampliado (cos 0,9 → 0,8).

## v97 · Iluminación mejorada y configurable (base: v96)
Problema: la escena se veía muy blanca (luz ambiente 0,6 + sol 0,55 = 115 % sobre colores claros, y rampa toon al 100 %).
- Nuevo `motor/lighting.js` (objeto global `Lighting`) + `Toon.setRamp()`.
- Valor por defecto: luz al 78 %, tono «Cálida», viñeta 25 %, halos «Suave», rayos y parpadeo activados. 100 % = luz de v96.
- **AJUSTES > PANTALLA > ILUMINACIÓN** (se aplica al instante y se guarda): Intensidad de la luz (40–120 %), Contraste de sombras (Suave/Normal/Marcado), Tono de color (Neutra/Cálida/Fría/Cine), Viñeta (0–100 %), Halos de luz (Apagado/Suave/Intenso), Rayos de luz, Parpadeo de luces. «Restablecer» de la pestaña también los restaura. En celulares los efectos vienen apagados por defecto.
- Halos aditivos: tubos del techo del súper, faroles de la calle y del callejón, cartel de neón (verde/rojo según abierto/cerrado), lámparas de la bodega (solo con la luz encendida), luces de tiendas y fuego. Respetan las zonas de v94 y no se dibujan a más de ~75 m.
- Rayos de luz por las ventanas del frente (desaparecen con la persiana baja y se tiñen con el cielo rojo).
- Parpadeo: tubos y faroles titilan más cuando el cielo se pone rojo; el neón y el fuego vibran siempre un poco.
- Los brazos de Fede también siguen la intensidad de luz.

VERSIÓN 98 · BODEGA Y TECHO MÁS LUMINOSOS, SIN LÍNEAS NEGRAS SOBRE LAS PUERTAS
- Se quitaron los dinteles oscuros (con contorno negro) sobre la puerta principal y la trasera de la bodega, y el contorno negro de las paredes que quedan encima de las puertas.
- Bodega: luces más fuertes y de mayor alcance (2,6 y 26 m), halos más grandes, paredes más claras y techo que se aclara al encender el interruptor.
- Techo del súper: material más luminoso; se oscurece con el cielo rojo.

VERSIÓN 99 · CELULAR DE LOS NPC: LO SACAN Y LO GUARDAN
- Secuencia nueva: la mano baja al bolsillo (vibra antes), saca el celular, lo sube al pecho con el codo doblado, la otra mano lo sostiene, baja la cabeza y lee.
- Después de 3,5–6,5 s lo guardan (baja la mano, lo meten al bolsillo y el brazo vuelve a su pose). Si entran en pánico o salen corriendo, lo guardan más rápido.
- raisePhone(true, retraso, lectura) / raisePhone(false) para controlarlo desde la historia.

VERSIÓN 100 · CORTE DE LUZ Y SEÑAL
- Cuando se corta la luz (escena «varias horas después») el interruptor de la bodega ya NO enciende: la palanca se mueve, el LED se apaga y Fede dice una línea breve («No hay luz. Se cortó la corriente.»). Flag: window.__POWER_OUT.
- Se quitó el cuadro «✕ SIN SEÑAL» de la pantalla. La falta de señal solo se ve en el celular (barra de estado: «Sin señal» y barras atenuadas). El aviso al cortarse la luz ahora es breve: «Se cortó la luz.»

VERSIÓN 101 · BODEGA: PUERTA DEL CALLEJÓN TAPADA Y BARRICADA DEL SÚPER
- La puerta trasera (callejón) ahora está tapada con la pila de cajas DESDE EL PRINCIPIO: no se puede abrir (mensaje: «está tapada con cajas»). Las cajas ceden recién en la escena de la pelea del guardia (BODEGA_FX.reveal).
- Cuando todos entran a la bodega, el Guardia Pérez y Nico agarran cajas, las llevan a la puerta que da al súper y la tapan (las cajas caen una por una, con golpes). La puerta del súper queda trabada (BODEGA_FX.blockSuper(true/false, animar)).
- Si el jugador elige ABRIR en la decisión, primero sacan las cajas (Lucho: «¡Ayudame a sacar las cajas!»).
- NPC.holdBox(true/false): el NPC lleva / suelta una caja con los brazos al frente.

VERSIÓN 102 · SOMBRAS DE HUMO (NO SÓLIDAS) MÁS TERRORÍFICAS Y MEJOR FORMA DE LLEVARSE A LOS NPC
- Las sombras ya no son un bloque negro sólido: cuerpo translúcido con bordes carcomidos que «hierven», de la cintura para abajo se deshacen en humo, con un resplandor rojo morado muy tenue en el contorno.
- Capa rota: jirones largos que cuelgan de hombros y espalda y se arrastran detrás, más jirones en los brazos; humo que sube alrededor (14 nubes) y mancha oscura en el piso.
- «Fallas»: de golpe tiemblan y los ojos parpadean (más seguido cuando están cerca de Fede). Sonrisa de dientes blancos que aparece solo al atacar o llevarse a alguien (en reposo siguen sin boca).
- Cómo se llevan a los NPC (afuera con Rosa/clientes, Lucho en la bodega, noche en la bodega y Guardia Pérez): la sombra se frena, estira el brazo, levanta a la víctima del piso (pies en el aire), la mira de frente y se la lleva colgando mientras patalea. Un humo negro la va envolviendo (nubes + jirones) y al final víctima y sombra se deshacen en una nube de humo (ya no desaparecen de golpe).
- Código: Characters.carry(sombra, víctima), Characters.puff(escena, pos, tamaño), Characters.engulf(víctima). vanish() suelta humo para Sombra / «Beto?» / víctimas envueltas.

VERSIÓN 103 · BODEGA: LUZ CALIBRADA (YA NO SE QUEMA A BLANCO)
- Causa: 4 luces puntuales de 2,6 con caída suave (decay 1.2) se sumaban entre sí + el sol y el ambiente del exterior + paredes/techo casi blancos + 4 halos aditivos grandes. Todo pasaba de 1.0 y se veía blanco plano.
- Luces del techo: intensidad 0,7 (constante BOD_LUZ en 14_bodega/01), caída física (decay 2), alcance 22 m, un poco más bajas (techo − 0,9 m) y tono de fluorescente cálido.
- Con la luz encendida y el jugador dentro, el sol y el ambiente de afuera se atenúan suavemente (18_iluminacion_y_cierre: bodegaMix). Al salir vuelven solos.
- Paredes crema (0xd9d4c6), piso y techo menos claros; el techo se aclara menos al encender (emisivo 0x4f4e4a).
- Halos de los paneles: más chicos (3,4) y tenues (0,3): ya no tapan la vista al mirar arriba.
- No se tocó la bodega a oscuras (velo, linterna, interruptor, corte de luz).

VERSIÓN 104 · CINEMÁTICA DE LA NOCHE EN LA BODEGA: SOMBRAS Y CAJAS SIN BUGS
- Causas: (1) las sombras NACÍAN en z 11,6 / 11,8, o sea DENTRO de la pila de cajas que tapa la puerta del súper; (2) la puerta se abría hacia esa pila; (3) las sombras iban en línea recta (atravesaban cajas, estantes y la pared) y se llevaban a las víctimas en línea recta a (0, 9): por la pared; (4) la pila del callejón, al ceder, dejaba las cajas tiradas sin colisión (Fede y la cámara las atravesaban); (5) la ruta de los NPC (findPath) guardaba la grilla de colisiones solo por la CANTIDAD de colisiones: al quitar una pila y poner otra la cantidad no cambiaba y la ruta quedaba vieja.
- Nuevo BODEGA_FX.smashSuper(): las sombras reventan la barricada del súper (humo, golpe, las cajas salen despedidas hacia adentro, caen y se achican hasta desaparecer). shadowsBurst lo llama ANTES de abrir la puerta (180 ms después). Devuelve false si no había barricada.
- Las sombras nacen del lado del súper (0, 10,3), cruzan el hueco de la puerta y recién ahí van hacia su víctima/el guardia. Usan solidWalk: rodean estantes/pallets/cajas en vez de atravesarlos.
- dragOut(sh, fin): se llevan a la víctima por la puerta (hueco → afuera), no en línea recta por la pared.
- BODEGA_FX.reveal (cajas del callejón): después de caer, las cajas se achican y se ocultan; blockMain(true) las devuelve a su lugar original.
- findPath: la grilla se renueva con una firma de las colisiones (cantidad + suma de límites), no solo la cantidad.

VERSIÓN 105 · BODEGA: LUZ REHECHA Y CALIBRADA CON SIMULACIÓN
- La v103 no alcanzó: simulando el cálculo de luz de three r128 (docs/herramientas/simulacion_luz_bodega.py) la v102 daba valores de 3,6–6,6 (blanco total) y la v103 todavía 1,3 en paredes, 1,6 en el techo y 1,4 en las tapas de los cartones (todo > 1,0 = blanco). El material toon deja pasar la luz completa a cualquier cara con ángulo > 70°, y 4 luces + ambiente + sol se sumaban.
- Ahora (constantes en window.BODEGA_LIGHT, 14_bodega/01): 4 luces de 0,7, alcance 11 m, caída 2, a 3,6 m de altura (cada una ilumina un charco y quedan rincones más oscuros); con la luz encendida el ambiente baja a 65 % y el sol queda en 3 % (bodegaMix). Resultado simulado: piso 0,40 (máx 0,49) · paredes 0,60 (máx 0,76) · cartones 0,53 (tapas máx 0,89) · nada se quema.
- Techo: MeshBasicMaterial de valor fijo (0,6 encendida / 0,14 apagada), sin recibir luz (antes tenía manchas blancas junto a las lámparas).
- Tubos de las lámparas: material propio sin sombreado.
- Todo escala con AJUSTES > ILUMINACIÓN (40–120 %): se actualiza al instante con la bodega encendida. Al 100 % las paredes llegan a 0,78 (máx 0,98): límite sin quemarse.
- Para cambiar el brillo: BODEGA_LIGHT.luz (0,5 = más oscura, 0,9 = más clara).


VERSIÓN 106 · ACCIDENTES DE AFUERA DEL SÚPER (CHOQUE FRONTAL + AUTO QUE EMBISTE POR ATRÁS)
- Antes: al ponerse rojo el cielo, dos autos se deslizaban hasta la puerta del súper, se inclinaban y giraban en el lugar sin parar (nunca se tocaban).
- Ahora hay una secuencia con tiempos (mundo/17_avenida/03_accidente_de_la_calle.js). Arranca con la alerta (triggerAlert llama world.startCrash()), así que el choque ocurre justo antes de que el cliente grite «¡Hay un choque afuera!» (los diálogos se sincronizan con el golpe).
  1. El sedán rojo (A) invade el carril contrario y la furgoneta amarilla (B) vira: choque frontal desfasado delante de la puerta (x ≈ −1). Antes se oyen bocinazos y la frenada.
  2. El hatchback azul (C), que venía detrás de B, esquiva tarde y le pega por atrás ~1,7 s después.
  3. Quedan trabados en la calle (posición final siempre igual): capot aplastado (el auto se acorta 7–10 %), inclinados, con luces de emergencia titilando, humo, llamas en la furgoneta con resplandor, vidrios y plásticos regados, chispas y dos huellas de frenada por auto que se van dibujando.
- Sonidos (trama/02_audio_y_avisos/02_sonidos_del_choque.js, world.onCrash): bocina, frenada, golpe sordo (más fuerte el 1.º), vidrios, fuego.
- Cómo funciona: todo es una fórmula del tiempo transcurrido (llegada con aceleración + virada, y después cada impulso se desliza y gira frenándose solo), no depende de los FPS y no integra física. Si un auto ya había pasado o está muy cerca, vuelve a entrar desde el fondo de la calle (x = ±44). El tráfico normal que estorba sale de la zona y se queda frenando detrás de los choques.
- Rendimiento: nada se crea al momento del choque (todo se arma al construir el mundo y está oculto), sin luces nuevas (el fuego usa halo aditivo), materiales básicos ya usados. Los efectos no se dibujan si el jugador está en la bodega o más atrás (z ≥ 14).
- Respaldo: si nadie llama a startCrash(), el accidente ocurre al ponerse rojo el cielo (mood > 0,32); si ya es > 0,6 (punto de control) queda directamente en su estado final.
- Cambios mínimos: car() del hatch 'C' ahora participa (userData.crashRole 'A' | 'B' | 'C'); la rama de choque de update() se reemplazó por crashUpdate(); API nueva: startCrash(opts), onCrash, crashState.
- Prueba sin navegador: node docs/herramientas/simulacion_choque.js (tiempos, eventos y que A, B y C no se atraviesan; solo se tocan en los dos golpes). NO se pudo ver en un navegador: conviene mirar la secuencia y ajustar velocidades/ángulos (constantes al inicio de crashStart).

VERSIÓN 107 · LA CALLE DE AFUERA DEL CALLEJÓN (GENTE CORRIENDO, HERIDOS Y MUERTOS)
- Antes: spawnStreetPeople() existía (trama/09) pero nadie la llamaba, así que el callejón y la avenida salían vacíos.
- Ahora la función vive en trama/09_alerta_panico_y_sombras/04_calle_de_afuera.js (la versión vieja se quitó de 02_*) y se llama desde finishEscape() (al salir de la bodega) y desde STORY_RESUME (puntos «calle», «farmacia» y «medicina»).
- GENTE CORRIENDO (11): 3 cruzan la avenida de lado a lado delante de la boca del callejón, 3 bajan por el centro y doblan a las calles laterales, una familia (2 adultos + niño de la mano) huye junta y 2 desorientados caminan y se detienen. Las rutas se reinician en un extremo lejano tapado por la niebla.
- HERIDOS (7): 3 tirados con un brazo en alto pidiendo ayuda y respirando, 3 sentados (contra el muro del callejón, contra la camioneta y en la vereda) con la mano en la herida, y 1 que se arrastra 4 m dejando un rastro de sangre. Más 1 persona arrodillada llorando junto a un muerto y 1 que mira fijo el fuego.
- MUERTOS: 5 con NPC (boca arriba o boca abajo, con charco de sangre) y 5 cubiertos con una sábana (sin NPC, casi no cuestan). Hay 2 en el callejón y el resto repartidos por la avenida.
- OBJETOS TIRADOS: bolsas con compras desparramadas, zapatos, celulares con la pantalla encendida, mochilas y papeles.
- [E] cerca de un herido: Fede pregunta «¿Estás bien?» y el herido contesta; cerca de un muerto el cartel dice «Mirar» y Fede comenta en voz baja (los muertos no contestan).
- calmStreet() (se llama al entrar a la farmacia): retira a los que corren/caminan para que no se crucen con el bus; heridos y muertos se quedan.
- Zonas que se dejaron libres a propósito: el carril del bus (x −13..−5, z 48..75), la ruta de la persecución (z 45,5..51, x > 0) y los autos abandonados de la avenida.
- Rendimiento: los NPC son «decorativos» (ambI): el juego los oculta/actualiza menos cuando están lejos y en gráficos bajos se ocultan la mitad. Charcos y objetos son mallas simples compartidas.
- Prueba: node con NPC/THREE simulados (se crean 25 NPC, calmStreet deja 14, no se duplica al llamar dos veces). NO se pudo ver en un navegador: conviene mirar posiciones de cuerpos/poses y la velocidad de los que corren.

VERSIÓN 108 · FUEGO Y HUMO NUEVOS
- Módulo nuevo motor/fire.js (Fire.make(padre, {x,y,z,s,detail,smoke,light})): llamas en 3 capas (rojo, naranja, amarillo al centro) que se estiran, se curvan y bailan con ritmos distintos; humo en bocanadas que suben ~9 m, se ensanchan, pasan de negro a gris y se desvanecen empujadas por el viento; brasas que saltan y se apagan; resplandor naranja aditivo sobre el piso. Materiales básicos compartidos, nada se crea durante el juego.
- Fuegos de la avenida (mundo/17_avenida/01_road_linetex_fires.js): reemplazan los 4 conos + 3 esferas fijas. Los 2 de la entrada (lit) llevan detalle alto (9 llamas, 7 bocanadas, 5 brasas); los otros 5, detalle bajo. Cada uno gira distinto. Animación en mundo/18 (a más de 72 m no se dibuja ni se anima; la zona la maneja setZones).
- Fuego de la furgoneta del choque (mundo/17_avenida/03_accidente_de_la_calle.js): usa Fire.make pegado al auto B y crece durante los primeros segundos.
- No se tocó el fuego del bus ni el humo de los autos A y C del choque.
- index.html carga motor/fire.js (antes de mundo/). Prueba: node con THREE simulado (23 mallas por fuego alto, 13 por bajo). NO se pudo ver en un navegador: conviene mirar tamaño de llamas/humo y rendimiento.

## v109
- **Calle de afuera** (`trama/09_alerta_panico_y_sombras/04_calle_de_afuera.js`): 5 cuerpos en total (antes ~14); más gente viva en grupos (ayudante arrodillado, doliente + consuelo, grupo hablando, pareja abrazada, vecinos mirando el fuego, llamada por celular, sentados en shock); carril central libre para los que corren; carril izquierdo z 48..75 libre para el bus.
- **Poses pegadas al piso:** helper `ground()` mide la pose y apoya el cuerpo (sentados, arrodillados, tirados ya no flotan). Nuevos helpers: `kneel`, `helper`, `sitter`, `standing`.
- **Carga:** NPC de la calle llevan `cullR` (radio hasta la niebla; los quietos no se «adelgazan» con pocos NPC) en `motor/main/03_loop.js`; en los últimos metros del callejón (z>30) la avenida se dibuja siempre.
- No probado en partida real (solo render aislado de mundo + calle y carga sin errores).

## v110 · Exterior del callejón y la avenida mucho más grande y variado
- **Ciudad más grande:** la avenida llega hasta z 170 (antes 122) y las calles laterales hasta x ±104 (antes 68). Nueva calle transversal (z 132..145) y un callejón chico más (z 152..157), con andenes, cruces peatonales, farolas, árboles, autos abandonados y fuegos en el tramo nuevo. Los límites del jugador subieron (`bound`: zMax 166, xCity 100). Constantes en `15_callejon_y_tiendas/01_callejon_recto.js` (`XS`, `ZEND`, `SL`, `LOTS`, `GAPS`).
- **Edificios nuevos** (`05_ciudad_carros_y_edificios/04_tipos_de_edificio.js`): HOTELES (marquesina, alfombra roja, puerta giratoria, banderas, cartel en el techo y cartel de bandera), CASAS GRANDES con jardín, reja, techo a dos aguas, chimenea y porche, CASITAS en hilera, TIENDAS (minimarket, banco con columnas, café con mesas, óptica, bar, heladería, barbería, etc., con cartel y toldo), TORRES de oficinas de vidrio con antena y luces rojas, DEPARTAMENTOS con balcones y una GASOLINERA. `lotBuilding()` reemplaza ~78 % de los lotes (el resto sigue con `building()`), `tallBuilding()` hace lo mismo con la segunda fila alta. Usan su propio azar (`cr`) y NO tocan la semilla `rnd` del mundo. La mezcla sigue un ciclo para que siempre haya de todo.
- **Exterior del callejón** (`16_farmacia_interior/05_exterior_del_callejon.js`): hotel y torre de oficinas asoman sobre los muros, cables de pared a pared, ropa tendida, 4 carteles de bandera (BAR, HOTEL, PENSIÓN, FARMACIA 24H, legibles de los dos lados), aires acondicionados, parabólicas, maceteros y 2 farolitos colgantes. Todo a más de 4 m de altura o pegado al muro: no hay colisiones nuevas.
- Colisiones: los lotes y las calles nuevas usan los mismos `solid()` de siempre (437 → 641 cajas). Las zonas (`setZones`) y el fusionado por lotes funcionan igual.
- Rendimiento (Chromium sin GPU, solo comparativo): ~3.500 → ~3.900 mallas fusionadas, llamadas de dibujo en la avenida ~300 → ~500 con todo a la vista; la carga sube ~1 s. Si va lento: bajar `XS`/`ZEND` o la probabilidad de `lotBuilding`.
- Con el cielo rojo la niebla corta (20-45 m) esconde lo lejano; para ver más ciudad hay que subir `moodFog.far` en `18_iluminacion_y_cierre/01_iluminacion_ambiente.js`.
- Probado: carga sin errores, recorrido del jugador por callejón → avenida → calle nueva con el bucle real, colisiones por puntos. No probado en GPU real ni con la historia completa.

## v111 · Ciudad ×2,5 y calles abiertas
- Avenida hasta z 245 (82 m → 205 m), calles laterales hasta x ±150 (55 m → 137 m), 6 calles transversales y 6 callejones chicos. Constantes `XS`, `ZEND`, `GAPS`, `LOTS` en `15_callejon_y_tiendas/01_callejon_recto.js`.
- Se quitaron los edificios que cerraban el final de la avenida y de las calles laterales (quedan como `if (false)`/`false &&` en `17_avenida/01_road_linetex_fires.js`): la calzada sigue 70 m más allá del límite y se pierde en la niebla.
- El personaje tiene límite invisible: `bound` zMax 241, xCity 146.
- Rendimiento: ~4.400 mallas, ~720 llamadas de dibujo con toda la avenida a la vista; carga ~2 s más que v109.

## v112 · Más variedad de edificios (menos patrones repetidos)
- `04_tipos_de_edificio.js`: el ciclo fijo de tipos pasó a azar ponderado por ancho de lote (nunca repite el tipo del vecino). 3 estilos de fachada nuevos (ventanas en cinta, arcos, loft de ladrillo) además del de departamentos y el de hotel; `pickFace()` elige.
- `extras()` rompe la silueta: piso retranqueado, techo mansarda, torreón con cono, balcón/mirador saliente, aletas verticales, cartel publicitario en la azotea. Alturas con ±2 pisos de variación.

## v113 · La farmacia y todo el clímax, 92 m más lejos
- Farmacia: ahora en x -13…, **z 157-164** (puerta z 160.5; antes z 65-72). El lote viejo es un edificio normal. Entrada en `ESHOPS` (`15_callejon_y_tiendas/01_callejon_recto.js`); el interior, la vitrina y los vidrios se arman solos desde esos números.
- Se movieron +92 m en z: misión (`PH_DOOR`, `MED`, objetos del suelo), puntos de control, escena del bus (`WRECK`, `BETO_SPOT`, ruta del bus, fuegos, muro de fuego, sombras), persecución (`CHASE_ROUTE`, `CAR_STOP`, `CAR_FROM`, `FAKE_POS`, límites del auto) y la calle transversal del final (z 132-145).
- Calles nuevas con la misma distribución que la vieja (+92): transversales z 132-145, 164-177, 194-207, 226-239 y callejones chicos 152-157, 184-189, 214-219. Sin autos ni fuegos decorativos entre z 130 y 195 (ahí pasa la escena).
- Probado: carga sin errores, `STORY_RESUME('medicina')` → salir de la farmacia → empieza la escena del bus en el lugar nuevo, sin errores. NO probado de punta a punta: la explosión completa, la persecución y la llegada del carro (el navegador de prueba es muy lento). Don Beto y Rosa siguen sin pathfinding más allá de z 62 (como antes con la farmacia en z 68): en 120 m pueden quedarse enganchados con algo.

## v114 · Doña Rosa se tropieza y no llega a la bodega (la duda de la puerta)
Cambio SOLO de historia. Antes Rosa entraba a la bodega con todos y la voz de la puerta era «obviamente falsa» (Rosa estaba adentro). Ahora no se sabe si es ella.
- **Se tropieza** (`09_alerta_panico_y_sombras/03_…js`, `rosaTrips`): al ir a la bodega Rosa corre con Lucho y Beto, a los ~2 s se cae de cara al piso («¡Ay! ¡Mi pie! ¡Fede… esperame!»), Beto grita «¡No podemos esperar!» y Lucho «¡Vamos, Fede!». **No la esperan**: la escena sigue sin ella. Si Fede se acerca igual (a más de 6 s de la caída), ella lo manda adelante («¡Andá, querido!») y Beto grita por la puerta.
- Pose nueva `'fall'` en `poseWrap` (`13_disparar/03_…js`): tendida boca abajo, brazos adelante, leve temblor. `duck` y `struggle` no cambian.
- `enterBodega`: la puerta se cierra con Rosa afuera; se la oye («¡No me dejen acá…!») y desaparece del súper. `18_bucle`: la puerta espera solo a Lucho y Beto (el «trío» pasó a dúo).
- **La puerta y la decisión** (`10_puerta_voz_y_decision`): Lucho recuerda que Rosa quedó afuera; la voz dice «Soy yo, Rosa. Me caí…»; Lucho: «¡Es ella!»; Beto: «Puede ser ella… o puede no serlo»; Fede: «¿y si de verdad es ella?». El texto de la decisión en `index.html` y el marcador del tutorial (ahora «LA PUERTA · ¿ES ELLA?») también cambiaron.
  - **No abrir:** nadie confirma quién era (se quitó el gruñido y el «…abrí…»); solo queda una voz débil «…Fede…» y Fede: «¿Y si era ella…?».
  - **Abrir:** entra la sombra y se lleva a Lucho como antes; Beto: «Eso usó la voz de Rosa… o Rosa ya no estaba cuando llegó. No lo vamos a saber.»
- **Al final queda solo Beto:** `finishEscape` → «SOLO ESCAPARON FEDE Y DON BETO»; los diálogos y objetivos de la bodega, el escondite y el escape que eran de Rosa pasaron a Beto o a Fede (`14_…/03`, `14_…/04`, `13_disparar/02`, `13_disparar/03`). Rosa ya no aparece en la calle, la farmacia, el bus ni la persecución (el código de esas escenas que la nombra queda inofensivo: solo actúa si Rosa existe). `17_guardado`: al reanudar desde un punto de control Rosa se retira junto con los demás.
- Versión de caché `?v=114` en `index.html`.
- Probado: `build.py` sin errores de sintaxis y simulacro en Node de la pose y de la secuencia del tropezón (cae una vez, el diálogo de «ya los alcanzo» sale una sola vez, no se activa fuera de la fase). **NO probado en navegador:** cómo se ve la caída (rotación/altura de la pose `fall`), en qué punto exacto del súper cae según por dónde corra, ni la historia completa de punta a punta.

## v115 · Guardia Pérez: herido, tendido, muere (no se lo llevan) + aviso de la pistola
- `guardFight` (`14_…/03`): tras soltar la pistola, la sombra lo hiere de un zarpazo, el guardia cae al piso (pose `fall`), la sombra lo deja y se va por la puerta. Él dice «…La pistola… tomen mi pistola… y salgan…» y «…díganle a mi familia…», y muere (pose nueva `dead` = tendido sin temblor). Ya no se lo llevan (antes: `dragOut`). Queda el cuerpo en la bodega.
- `14_…/04`: la escena espera a que el guardia termine de morir (`NIGHT.guardDone`, tope 32 s) y ya no lo cuenta entre los «llevados»; Fede dice «Se los llevaron… y a Pérez… no pudo contra eso.»
- **Aviso en pantalla** al volver el control: «🔫 Tomá la pistola de Guardia Pérez ({interact})» (se agregó `Tomá la pistola` al filtro `NOTICE_KEEP` de `notify`, si no se descartaba). Siguen el objetivo, la flecha «PISTOLA» y el [E] al acercarse. Al tomarla Fede dice «Perdón, Pérez… me llevo tu pistola.»
- Probado: compilación y simulacro de las poses en Node. NO probado en navegador (cómo se ve el guardia tendido ni el tiempo exacto de la escena).

## v116 · Un desconocido los agarra al llegar a la avenida: «han llegado, es mejor que se escondan»
- Nueva escena `strangerWarns` (fragmento nuevo `trama/09_alerta_panico_y_sombras/05_desconocido_avisa.js`). Se dispara a los 3,6 s de que Fede pasa el callejón (z>41, `checkStreetProgress` en `14_…/05`): un hombre (`Desconocido`) llega corriendo por la avenida gritando «¡EH! ¡Ustedes! ¡Esperen!», agarra a Fede (Fede queda quieto ~8 s y se gira hacia él) y dice «¡Han llegado! ¡Es mejor que se escondan!» / Fede «¿Quiénes llegaron?» / «¡Escóndanse! ¡No hagan ruido!». Los suelta y sale corriendo avenida abajo hasta desaparecer. Después Beto: «Necesitamos una farmacia o un botiquín. Benja está enfermo. Vamos pegados a las paredes.»
- Reemplaza el «DESCONOCIDO: ¡No sabemos! ¡Corran, corran!» y la línea suelta de Beto.
- Mientras dura, `startToPharmacy` espera (`window.__STRANGER_BUSY`), así que correr hacia adelante no se la salta. Si Fede se aleja mucho, el hombre aparece cerca. Si la fase cambia a mitad, se cancela y todo queda desbloqueado.
- Al reanudar desde un punto de control (`calle`/`farmacia`) la escena NO se repite.
- Probado: compilación y simulacro en Node (secuencia completa, desbloqueo final, cancelación por cambio de fase). NO probado en navegador: cómo se ve el hombre corriendo, el giro de cámara y si tropieza con autos o colisiones en la avenida.

## v117 · Escena del bus rehecha (choque → desmayo → Beto atrapado → fuego → masacre) + más gente afuera
- **Escena del bus** (`trama/17_escena_del_bus/04_explosion.js`, guion nuevo + fragmento nuevo `06_despertar_y_masacre.js`; ~50 s en total):
  1. El bus choca contra la farmacia y la onda nos tumba a Fede y a Beto (cámara de costado, pantalla en negro, zumbido en los oídos).
  2. Fede despierta aturdido (vista borrosa que se aclara, latidos). Beto ya NO salta al otro lado: queda **atrapado bajo un bloque de concreto** (con viga caída, trozo del cartel de la farmacia, escombros y focos de fuego en la fachada) en `BETO_SPOT = (-9.2, 157.4)`, cerca de Fede.
  3. Fede se levanta, va hasta Beto e intenta sacarlo (la cámara tiembla, gruñidos) y no puede. Beto le dice que se vaya («Llevale la medicina a Benja»). Explota el bus (antes explotaba a los 7,7 s; ahora a los 25,6 s).
  4. Fede ve todo en llamas y la farmacia destruida. Del otro lado del fuego hay 8 vecinos (`spawnVictims`): llegan las sombras (5 + 3) y los cazan; los vecinos huyen y caen muertos con su charco de sangre (`killVictim`). Los que sobran al segundo 38 caen igual.
  5. Fede retrocede ~6 m; 2 sombras se quedan con los cuerpos (`stay`) y las otras 6 rodean a Beto → lo levantan → se deshace → nace la sombra con su forma (como antes) → `startRun()` (persecución). Persiguen solo las que no están con los cuerpos (`runTick` y `chaseCaught` ignoran las `stay`).
- Funciones nuevas: `groundNpc`, `clearBlur`, `rigWreck`, `spawnVictims`, `killVictim`, `startMassacre`, `massTick`, `toBeto`, `wreckTick`. El borroso usa `filter: blur()` sobre el canvas del renderer (`G.renderer.domElement`).
- **Más NPC afuera** (`trama/09_alerta_panico_y_sombras/04_calle_de_afuera.js`, dentro de `spawnStreetPeople`): +22 vecinos quietos o ayudando (parejas abrazadas, dolientes, ayudantes arrodillados, sentados en shock, grupos mirando el humo o llamando): 8 en el **callejón**, 10 en el lado izquierdo de la avenida (antes casi vacío) y 4 en el fondo antes de la farmacia; +4 corredores (2 salen del callejón hacia la avenida, 2 bajan por el centro).
- Probado: compilación y un simulacro en Node de toda la cinemática (50 s con `FakeNPC`: sin errores, 8/8 víctimas caen, 6 sombras forman el círculo, 2 se quedan, `phase` pasa a `runCar`, Fede termina a ~6 m de Beto). NO probado en navegador: cómo se ve el borroso, el apoyo de Beto en el piso, la ubicación de escombros/llamas contra la fachada real, ni el costo de rendimiento de los +22 NPC (si baja el FPS, quitar los de `standing(72…75)` y los runners 12–13).

## v118 · Inventario sin mochila + vecinos que mienten (son sombras) en la persecución final
**Inventario** (`trama/17_inventario/01_inventario.js`, fragmento nuevo)
- Barra abajo al centro con 5 espacios: **1 mano libre · 2 linterna · 3 pistola · 4 y 5 bolsillos**. No hay mochila en este capítulo: los bolsillos guardan **1 cosa cada uno (2 en total)**.
- En la mano va **una sola cosa**: sacar la pistola guarda la linterna (y la apaga) y al revés. `L` sigue encendiendo/apagando la linterna (si no la tenías en la mano, la saca). Elegir: teclas 1-5, rueda del mouse, ◀ ▶ del mando, o tocar el espacio.
- Al recibir la linterna queda en la mano; la **pistola se guarda sin sacarse sola** (aviso «tecla 3»). En la huida final (`startRun`) Fede la saca solo. Con la pistola guardada no se ve ni dispara ni recarga (`window.__GUN_OUT`, leído por `player/04_brazos.js` y `13_disparar`); el cuadro de balas solo aparece con la pistola en la mano.
- **Cajas de comida en la bodega** (4, pegadas a los estantes, con franja verde y un rombo verde flotando): [E] abrir, [E] tomar de a una cosa (lata de atún, agua, galletas, barra de cereal, pan). Hay más comida que bolsillos: con los dos llenos avisa «Bolsillos llenos». Comer: elegir el bolsillo y **H, clic o RT** (sube VIDA/ENERGÍA/CORDURA un poco). La historia y el agarrar objetos tienen prioridad sobre las cajas (`window.INV_PROMPT` se muestra en `motor/main/02`, solo si no hay `STORY_PROMPT`).
- La barra aparece al recibir la linterna, la pistola o abrir una caja. No se guarda en los puntos de control (al reanudar se recupera la linterna/pistola según la fase, pero no la comida).
**NPC que mienten = sombras** (`trama/17_escena_del_bus/07_mentirosos.js`, fragmento nuevo; `05_sombras.js`)
- Después de que se llevan a Beto, en la persecución, además del «Beto?» aparecen una **Vecina** (de rodillas, «mi nene quedó atrapado») y un **Vecino** (grita «¡NO vayan al carro, es una trampa!»). Son sombras con forma de persona; la flecha de la huida siempre dice la verdad.
- Se revelan y persiguen si Fede se acerca a menos de 3 m, si pasa de largo (lo siguen por la espalda) o a los 14 s. **Con la pistola en la mano, apuntarles ~0,7 s los delata antes** y quedan aturdidas 1,4 s. Si te alcanzan, el reinicio los vuelve a poner. Objetivo de la huida: «Desconfiá de quien te llame».
- Pruebas nuevas: `docs/herramientas/prueba_inventario.js` y `prueba_mentirosos.js` (con entorno simulado). **NO probado en navegador**: el aspecto de las cajas y de la barra, si las cajas quedan bien contra los estantes, cómo se ven los vecinos de rodillas y el equilibrio de dificultad de la huida con 2 sombras más.

### v118 (ajuste) · Rueda de inventario estilo GTA V
- Mantener **TAB** abre una rueda con los 5 espacios (mano libre, linterna, pistola, 2 bolsillos). Con ella abierta el mouse mueve la selección y la cámara se queda quieta; al **soltar TAB** se elige lo apuntado. La barra de abajo y las teclas 1-5 siguen funcionando. No ralentiza el tiempo (el juego no tiene cámara lenta) y en mando se sigue con ◀ ▶.

## v119 · Rueda de inventario estilo GTA V (pestañas ARMAS / OBJETOS) con LB
**Archivo principal:** `trama/17_inventario/01_inventario.js` (bloque `invW`, reemplaza la rueda de 5 círculos de v118).
- **Mando:** mantener **LB** abre la rueda · **stick** (izquierdo o derecho) elige · **RB** cambia de pestaña (ARMAS ↔ OBJETOS) · **soltar LB** equipa. Con la rueda abierta Fede no camina, no mira, no dispara ni recarga (`window.__INV_WHEEL`, leído por `player/02` `readPad`, `13_disparar/01` y `/02`).
- **Teclado:** mantener **TAB** abre · el mouse elige · **rueda del mouse** cambia de pestaña · soltar TAB equipa. La barra de abajo y las teclas 1-5 siguen igual.
- **Aspecto (según la captura de referencia):** fondo oscuro desenfocado, pestañas arriba con la tecla (RB / R1 en PlayStation), **8 casillas** rectangulares alrededor del centro, la elegida con borde blanco, las vacías en gris translúcido (no se pueden elegir), nombre y detalle en el centro («MANO LIBRE · EN LA MANO», «PISTOLA 9 MM · CARGADOR 10 · RESERVA 29»), balas «10 29» en la casilla de la pistola, punto amarillo en lo que tenés en la mano.
- **Casillas:** ARMAS = pistola (arriba), mano libre (derecha), linterna (arriba-izquierda). OBJETOS = bolsillo 1 y 2 (arriba y arriba-derecha). Para sumar cosas: editar `WHEEL_TABS[...].slots` (8 posiciones en sentido horario desde arriba) y `invSlotInfo()`.
- Si no tenés nada que llevar (sin linterna, pistola ni comida) la rueda no se abre.
**Cambio de controles (importante):** LB queda **reservado** para la rueda (`PAD_FIXED` incluye 4, no se puede reasignar). **Recargar pasa de LB a RB** (esquema Alternativo: R3, porque ahí RB es «interactuar»). Los ajustes guardados con LB se migran solos (`motor/input/01`): si «recargar» estaba en LB pasa a RB; si otra acción quedaba sin botón vuelve a su botón por defecto. En Ajustes → Mando aparece la fila fija «Rueda de inventario» y el diagrama marca LB.
**Pruebas:** `prueba_inventario.js` (secciones 5 y 6: rueda con teclado y con mando simulado) y `prueba_controles.js` (sección 5: LB reservado + migración) pasan. `prueba_guardado.js` tiene 5 fallas que **ya existían en v118** (no tocadas).
**NO probado en navegador:** cómo se ve la rueda (tamaños, desenfoque, posiciones de las casillas), ni con un mando real el umbral del stick (0,5) ni el cambio de pestaña con RB.
**Pendiente / idea:** los dos objetos rápidos abajo a la izquierda de la captura (botín de curación con botones □ △) no se hicieron: ahora comer es H / clic / RT con el bolsillo en la mano.

### v119 (ajuste) · La comida se ve en la mano
- Al equipar un bolsillo, Fede lleva en la mano derecha el **producto real** (los mismos modelos de las góndolas): botella de agua (`agua`), lata de atún (`atun`), galletas (`galletitas`), barra de cereal (`cereal`) y pan de molde (`pan`, producto nuevo en `motor/products/01`). Cada comida de `INV_ITEMS` tiene `prod`; `invSelect` publica `window.__INV_HOLD` y `motor/player/04_brazos.js` lo dibuja (con brazo, igual que un objeto agarrado). Al comerlo o guardar la mano desaparece. NO visto en navegador: tamaño/posición del producto en la mano.

### v119 (ajuste) · Sin barra de inventario abajo
- La barra de 5 casillas ya no se dibuja (solo quedan los subtítulos). Se usa la rueda (LB / TAB) y las teclas 1-5; los avisos de inventario («Guardaste: ...») salen por `notify`.

## v120 · Persecución final más larga + final DEFINITIVO dentro del carro
**Archivos:** `trama/17_escena_del_bus/01_escena_del_bus.js` (ruta y carro) y `05_sombras.js` (`spawnPack3`, `endBusScene`, `showFin`, `endTick`).
- **Huida ~2× más larga:** la ruta sigue por la calle transversal hasta x≈86 (antes 46) y el carro de Benja espera en x=96 (`CAR_STOP`; antes 54). Comprobado con los colliders del mundo que la calle (z 134–143) está libre hasta x≈150. Aparece una **tercera manada** (5 sombras) por detrás cuando Fede pasa del punto 6, y el carro entra recién cuando Fede está cerca (x>64).
- **Final (≈ 46 s):** al subir hay corte a negro y la cámara pasa a **primera persona dentro del carro** (asiento del acompañante). El carro avanza despacio por la calle hacia el oeste (8,5 m/s y casi se detiene al final), con motor y vibración. Diálogo con la esposa y Benja (Fede gira la cabeza hacia quien habla), la esposa le pide prender la **radio**, estática y transmisión de emergencia (las sombras temen la luz fuerte, El Trébol es «zona perdida», evacuar al puente del norte) que se corta a la mitad; silencio, último diálogo, fundido y pantalla **FIN** (ya no «CONTINUARÁ») con el botón «VOLVER AL MENÚ».
- Para el interior se ocultan los contornos negros (mallas BackSide) del carro, porque desde adentro tapan la vista. Los textos de la radio y los tiempos están en `endTick` (`ev('r1', 14.6, ...)`).
**NO probado en navegador:** cómo se ve el interior de la camioneta (puede haber pilares/asientos que molesten), la sensación de velocidad y el volumen de la estática.
**(hecho en v121, ver abajo)** ciudad con casas y tiendas explorables.

## v121 · Casas y tiendas explorables (cuartos, TV, gente, objetos escondidos)
**Archivos:** `mundo/17_avenida/00_casas_y_tiendas_explorables.js` (`furnishHome`: muebles y tabiques de cada local), `mundo/15_callejon_y_tiendas/01_callejon_recto.js` (lista `ESHOPS` con los 6 locales nuevos y flag `home`), `trama/17_vecinos_de_las_casas/01_vecinos.js` (crea a la gente), `trama/17_inventario/01_inventario.js` (cajas escondidas, munición, botiquín, notas).
- **6 locales con entrada, de 9 m de profundidad, sobre la avenida** (antes eran macizos): MINIMARKET (góndolas, caja con TV, depósito atrás) y CASA FAMILIAR (living con TV, cocina, dormitorio con otra TV) en z 121–132; FERRETERÍA y CASA DE NENA (living con TV, pieza y baño) en z 145–152; CONSULTORIO (recepción con TV y 2 salas de examen) y CASA «SE VENDE» abandonada y oscura (solo velas, cuarto del fondo) en z 177–184. Los de la derecha de la avenida son MINIMARKET / FERRETERÍA / CONSULTORIO; los de la izquierda, la casa, la de Nena y la abandonada.
- **Gente (5, hablan con [E]):** Don Hernán (minimarket), Doña Elvira (casa), Don Chucho (ferretería), Abuela Nena y Dra. Mena. Se declaran en `window.HOME_PEOPLE` desde el mundo.
- **Botín escondido (12 cajas, `window.HOME_LOOT`):** el rombo verde solo aparece a menos de 3,4 m. Hay comida, **munición 9 mm** (+12 a la reserva, sin bolsillo), **botiquín** (+45 vida, ocupa bolsillo) y **4 notas** de lectura (subtítulos, sin bolsillo). Para sumar cajas: `loot(u, w, [...])` dentro de `furnishHome`.
- **Comprobado en Node:** `docs/herramientas/auditoria_casas.js` + `prueba_casas_accesibles.py` recorren cada local con un círculo de 0,30 m: se llega a las 12 cajas y a las 5 personas desde la vereda. `prueba_inventario.js` (sección 7) cubre las cajas escondidas.
- **Luz:** cada local lleva 1 PointLight real (`HOME_REAL_LIGHTS = true`). Si el juego va lento en una PC/celular flojo, poner `false`: quedan solo los halos.
- **Límites (honestos):** NO hay pisos ni escaleras (Fede solo camina a nivel del suelo), ni armas nuevas (no hay combate cuerpo a cuerpo): lo que se esconde es munición, botiquines, comida y notas. La ciudad ya era grande (calles hasta x ±146 y z 245): no se agregaron cuadras nuevas, se hicieron entrables estos lotes.
**NO probado en navegador:** cómo se ven los muebles, la TV (textura de estática) y los tamaños; la luz de cada local; los diálogos en pantalla.



## v123 · Voz grabada de Fede
- 44 clips en `assets/voz/fede_01..44.mp3` (cortados del audio ElevenLabs «Pablo – Argentino Córdoba»), uno por línea del guion de voz de Fede.
- Fragmento nuevo `trama/02_audio_y_avisos/04_voz_grabada_de_fede.js`: envuelve `VOZ.speak`. Si habla `FEDE` y el texto coincide (sin mayúsculas ni signos) con un clip, reproduce el mp3; si no, usa la voz sintética de antes. Respeta el ajuste de voz, la pausa y baja la música mientras suena.
- Para sumar una línea: mp3 en `assets/voz/` + una fila `[texto, 'archivo.mp3']` en `VOZ_CLIPS`.
- Sin probar en navegador (aquí no carga Three.js por la red): solo `node --check` y verificación de que 43/44 textos coinciden con los `say('FEDE', …)` del juego. «¡Fede…! ¡Beto!» no existe todavía en el juego.


## v124 · Solo voz grabada + subtítulos al ritmo de la voz
- Se quitó la voz sintética del navegador: los personajes sin clip quedan mudos (con subtítulo). Reactivable con `window.VOZ.synth = true`.
- `say()` y `dialogue()` alargan el subtítulo y la espera a la duración del clip + 0,7 s (`VOZ.dur`). Un clip ya no corta al anterior (espera su turno).
- Escena del bus: `pull3` 16.5→17.0 s y `l9` 28.6→29.5 s para que no se pisen los clips de Fede.

## v125 · Final dentro del carro: ahora SÍ se ve
**Archivos:** `trama/17_escena_del_bus/05_sombras.js` (`endBusScene`, `endTick`) y `motor/vehicles/04_carros.js` (`buildPickup`).
- **Causa de «no se ve nada»:** la cámara del asiento del acompañante estaba en x=0,06 del camión, es decir DETRÁS del respaldo (x=0,25): la pantalla quedaba tapada por el asiento. Ahora está delante del respaldo (`lz = 0,64`), a 1,55 m de altura.
- **Cabina hueca:** la camioneta tenía la cabina como un bloque macizo hasta la ventanilla (asientos enterrados, desde adentro se veía una «mesa» verde). Ahora son puertas + piso + pared trasera.
- **Luces:** luz de cabina cálida, luz tenue del tablero y faros (SpotLight) que iluminan la calle.
- **Cabeza:** mira a la esposa con más giro (1,35 rad) y a Benja hacia atrás (-2,8 rad) inclinándose hacia el pasillo (`cut.lean`) para verlo por encima del respaldo.
**NO probado en navegador** (aquí no carga Three.js): solo compilación y una reconstrucción geométrica de las vistas. Si algún asiento o pilar molesta, ajustar `lx/lz/camY` en `endTick`.

## v126 · Diseños de Benja y la esposa (según capturas de referencia) + pulido del final
**Archivos:** `motor/vehicles/02_origen_la_cadera_mira_hacia_z_local.js` (`person`, nuevas opciones `look: 'benja' | 'esposa'`), `motor/vehicles/03_partes_comunes.js` (`addPeople` pasa `look` y `skin`), `trama/17_escena_del_bus/03_camioneta_bsu_de_benja_y_su_esposa.js` (los ocupantes), `trama/17_escena_del_bus/05_sombras.js` (pantalla de la radio).
- **Benja:** cara redonda piel rosada-morena, pelo castaño rizado (bolitas alrededor, rodete arriba y flequillo de rulos), ojos grandes con pupila negra grande, nariz redonda con contorno, boca preocupada, camiseta amarilla mostaza de manga larga. Ya no grita con los brazos arriba: va sentado.
- **Esposa:** piel muy clara, pelo largo castaño rojizo liso con flequillo, ojos grandes, nariz redonda clara con contorno, boca preocupada, top y brazos color crema, manos en el volante.
- Cualquier otro auto sigue usando las caras de antes (`look` es opcional).
- **Pulido del final:** pantalla verde de la radio en el tablero (como en la referencia) que titila con la estática mientras suena la transmisión.
**NO probado en navegador:** solo compilación y una prueba con Three.js simulado (la camioneta se construye sin errores). Falta ver proporciones, tamaño de los ojos y el pelo de Benja en pantalla.

## v127 · Escena del bus a prueba de «me fui corriendo»
**Archivos:** `trama/16_farmacia_mision/02_takemed_endpharmacy_checkpharmacyprogress.js` (disparo y muro), `trama/17_escena_del_bus/03_camioneta_bsu_de_benja_y_su_esposa.js` (`startBusScene`).
- **Bug:** tras tomar el jarabe, si Fede salía corriendo lejos de la puerta, la escena esperaba a que Beto estuviera a <4,5 m (o a 15 s). Al arrancar, Fede se teletransportaba de golpe a la puerta y Beto «volaba» desde donde se había quedado hasta su lugar bajo el bus.
- **Muro suave** (fase `leavePharmacy`): Fede no puede alejarse más de 7 m de la puerta en z ni pasar de x = -5,5.
- **Disparo más firme:** arranca apenas Fede sale (Beto a <7 m) o 0,8 s después de salir aunque Beto esté lejos; el tope de 15 s se mantiene.
- **Sin saltos:** si Fede, Beto o Rosa quedaron lejos, hay un corte a negro instantáneo (se aclara en 0,9 s), Fede queda mirando hacia donde viene el bus y Beto aparece junto a él. Si está todo cerca, no hay corte.
**NO probado en navegador:** solo compilación; falta ver cómo se siente el muro y el corte a negro.

## v128 · No se puede salir del súper durante la alerta
**Archivos:** `trama/09_alerta_panico_y_sombras/02_beto_espera_a_que_el_ultimo_cliente_salg.js` (`guardStoreExit`, `rescueInside`), `trama/09_alerta_panico_y_sombras/01_la_alerta.js` (`triggerAlert`), `trama/18_bucle_y_cierre/01_bucle_de_la_historia.js` (llamada en cada cuadro).
- **Bug:** si Fede salía a la vereda cuando sonaba la alerta (o antes de que Beto cerrara), Beto cerraba igual, Fede quedaba trabado afuera, no seguía la historia (bodega, etc.) y las sombras se lo llevaban.
- **Guardia** en las fases `alert`, `chaos`, `insideChaos`, `beto`, `decide`, `toBodega`: muro invisible en el umbral de la puerta (z = -10,5) para que no pueda salir.
- **Rescate:** si ya está afuera (z < -11,2) cuando suena la alerta o durante estas fases, corte a negro, vuelve un paso adentro (z = -9,2) mirando al local, Don Beto dice «¡FEDE! ¡Adentro! ¡Afuera no es seguro!» y aviso en pantalla (espera 1,5 s entre rescates).
- La puerta trasera del callejón ya empezaba trabada, así que la entrada principal es la única salida antes de la alerta.
**NO probado en navegador:** solo compilación. Falta comprobar que el punto de reaparición (x entre -1,2 y 1,2, z = -9,2) no choca con el carrito de la entrada.


## v129 · Puertas que se abren, escaleras y piso de arriba en las 6 casas/locales
**Archivos:** `mundo/17_avenida/00_pisos_escaleras_y_puertas.js` (nuevo: `hingeDoor`, `furnishUp`, `HOME_STAIRS`), `mundo/02_utilidades/02_pisos_y_alturas.js` (nuevo: `groundAt`, `solidY`), `mundo/17_avenida/00_casas_y_tiendas_explorables.js`, `mundo/15_callejon_y_tiendas/01_callejon_recto.js` (flag `up`), `motor/player/*` (altura Y), `trama/17_inventario/01_inventario.js` (cajas con altura).
- **Puertas:** entrada de cada local y puertas entre cuartos con bisagra, se abren/cierran con [E]. Minimarket, ferretería y consultorio empiezan abiertos; las casas, cerradas.
- **Escalera recta + piso de arriba** (3,25 m) en MINIMARKET, CASA FAMILIAR, FERRETERÍA, CASA DE NENA, CONSULTORIO y SE VENDE: living/dormitorios/oficinas, ventanas, tabiques con puerta, 2 cajas de botín nuevas por local (12 en total).
- **Motor:** `world.groundAt` + colisionadores con `y0/y1`; el jugador sigue la altura del piso. Muebles de abajo reacomodados para dejar paso a la escalera.
- **Prueba:** `node docs/herramientas/auditoria_casas.js && python3 docs/herramientas/prueba_pisos_y_escaleras.py` (todo OK: se llega a las 24 cajas, sin caídas ni pasos bajo la escalera).
- **Límites:** no hay edificios altos ni azoteas entrables; la profundidad de los lotes (10 m) no cambió; sin gente arriba. **NO probado en navegador.**


## v130 · Ciudad: edificios que se pisaban, callejones tapados y andenes
**Archivos:** `mundo/17_avenida/01_road_linetex_fires.js` (`sideStreet`), `mundo/17_avenida/02_mejoras.js` (andenes), `docs/herramientas/auditoria_ciudad.py` (nuevo).
- **Edificios que tapaban a otros:** las filas de las calles laterales medían todas 10 m de fondo, pero las cuadras miden 5–7 m: los cuerpos se metían unos dentro de otros y dentro de los callejones chicos. Ahora el fondo es lo que cabe hasta la próxima calle/callejón (máx. 10 m); si sobran menos de 4 m no se pone edificio (queda un muro macizo). Las filas arrancan en x ±38 (antes ±37 pisaban la 2.ª fila de torres). Huellas que se pisan entre edificios cercanos: 414 pares → 0 (`auditoria_ciudad.py`).
- **Andenes:** ahora llegan hasta la fachada (x 13,2; había una ranura de 0,2 m). La pared invisible de las manzanas macizas pasó de x 12,5 a 13,1 (cortaba el andén).
- **Límites:** quedan unas pisadas entre edificios LEJANOS (horizonte, z −45..−73 y remates de callejón) que no se ven. NO probado en navegador.

## v131 · Manzanas con calles paralelas a la avenida + calle del carro larga
- **Manzanas**: las filas de edificios de las calles laterales (x 38–150) se cortan con dos calles paralelas a la avenida, en x ±62…70 y ±102…110 (~40 m entre sí). Tienen calzada, línea central, andenes con cordón, cruces peatonales en las esquinas y un edificio que las cierra en cada extremo (z 30 y z 247). Los colisionadores de las filas se parten en esos cortes (`solidRow` / `rowBuild` / `CUTS` en `mundo/17_avenida/01_road_linetex_fires.js`; dibujo en `02_mejoras.js`).
- **Calle del carro (z 132–145)**: pasó de ~150 m a ~300 m por lado (`XCAR = 300`): calzada, andenes, línea, árboles y farolas más largos; edificios completos hasta x≈215 y sencillos y lejanos después; edificio y muro que cierran la calle al final.
- **Final del carro** (`trama/17_escena_del_bus/05_sombras.js`): el carro llega hasta x=-193 (antes -143) y empieza a frenar en x=-150 (antes -100).
- Comprobado: sin colisionadores sobre la ruta del carro ni de la huida; las 4 calles nuevas se pueden recorrer de punta a punta; las 6 casas siguen accesibles.

## v132 · Final del carro sin vibración
- `trama/17_escena_del_bus/05_sombras.js` (`endTick`): se quitó el ruido aleatorio por fotograma (`cut.shake`) y el temblor rápido de la cámara; ahora solo hay un balanceo lento de suspensión, proporcional a la velocidad.

## v133 · NPC más bajos
- `motor/npc/01_...js`: escala base de todos los NPC 1.08 → 0.94 (≈ −13 %). Antes los ojos del NPC adulto quedaban a ~1,78 m y la cámara del jugador a 1,65 m, por eso los NPC parecían gigantes. Ahora ~1,54 m. Los niños y la Sombra mantienen su proporción (usan `scale`).

## v134 · Corrección de diálogos
- **Gramática:** «Ese NO es una persona» → «Eso NO es una persona» (`07_mentirosos.js`); «que se levante y nos sigue» → «nos siga» (`09/03`); «El Trébol ha sido declarada…» → «declarado» (`17/05_sombras.js`).
- **Voseo uniforme:** «Solo corre / Sal de acá / CORRE» → «corré / Salí / CORRÉ» (`09/04_calle_de_afuera.js`); «¡Han llegado! ¡Es mejor que se escondan!» → «¡Llegaron! ¡Mejor escóndanse!» (`09/05_desconocido_avisa.js`).
- **Claridad:** Don Beto «…o Rosa ya no estaba cuando llegó» → «…cuando **eso** llegó» (`10/01_la_puerta.js`).
- **Fede, línea en tercera persona:** «¡Otra manada! ¡No te frenes, Fede, no te frenes!» → «¡Otra manada! ¡No pares, no pares!» (`17/05_sombras.js` y `VOZ_CLIPS` fede_24: **hay que regrabar fede_24.mp3**).
- Puntos suspensivos unificados (`...` → `…`) en todos los textos de diálogo (no afecta a los clips: el reconocimiento ignora signos).
- Nuevo `docs/VOZ_GUION_ELEVENLABS.txt`: todas las líneas por personaje, con el nombre de archivo mp3 que espera el juego.

## v135 · Efectos tipo RTX optimizados (`motor/rtxlite.js`)
- Nuevo ajuste **AJUSTES > PANTALLA > Efectos tipo RTX**: Apagado / Ligero / Completo (PC: Ligero por defecto; táctil: apagado).
- No es trazado de rayos: son efectos en pantalla que imitan ese look sin tocar materiales ni contornos (el estilo toon sigue igual).
  - **Ligero:** AO (oclusión ambiental) a media resolución con desruido, bloom (solo lo muy brillante, sin contar el cielo), FXAA (suaviza los contornos negros) y curva de color suave.
  - **Completo:** lo anterior + sombras de contacto del sol (raymarch corto sobre la profundidad; casi desaparecen en la bodega y con el cielo rojo porque siguen la intensidad del sol), rebote de luz de color (color promedio de los alrededores levanta las zonas ocluidas) y desenfoque con más muestras.
- Rendimiento: la escena se dibuja UNA vez en un render target con profundidad; AO a 1/2, bloom a 1/4-1/8-1/16, rebote a 1/8; un solo pase final. Reemplaza a `depthblur.js` mientras esté activo (el desenfoque de lejanía se aplica dentro del pase final).
- Seguridad: si no hay texturas de profundidad o un shader no compila, `RTXLite.create` devuelve null y se dibuja como antes (o con DepthBlur).
- El bloom y el color de la oclusión siguen `Lighting.mood` (más brillo y tono rojizo con el cielo rojo).
- Los brazos/pistola se dibujan después, sin efectos (igual que con el desenfoque).
- Archivos: `motor/rtxlite.js` (nuevo), `motor/main/01_controles.js` (GFX.rtx), `motor/main/03_loop.js` (bloque de render), `motor/menu/01_*` y `motor/settings/01_*` (ajuste), `index.html` (script y `?v=135`).
- Verificado: los 7 shaders compilan en WebGL1 y WebGL2 (Chromium + SwiftShader) y se probaron sobre una escena sintética (AO, contacto, bloom). **NO se probó en el juego real ni se midió el rendimiento en GPU.**

## v136 · Fuego, humo y fogonazo más realistas
- **`motor/fire.js` rehecho** (misma API `Fire.make`, no se tocó ningún otro archivo): en vez de conos lisos usa sprites con texturas procedurales (se generan una vez y se comparten). Cuerpo de llama en forma de gota con borde turbulento y núcleo blanco-amarillo → naranja → rojo; lengüetas que nacen en puntos distintos en cada ciclo, suben, se afinan y se enrojecen; halo suave sobre la llama y resplandor en el piso; humo de textura nubosa que gira, se ensancha y se aclara, teñido de naranja cerca del fuego; brasas.
- Cantidad de objetos por fuego parecida a antes (alto 23 / bajo 14). Lo usan los fuegos de la calle, la furgoneta del choque y todo lo que llame a `Fire.make`; el bloom de RTX Lite les da más brillo.
- **`motor/pistol.js`: fogonazo nuevo**: estrella de 8 rayos con núcleo blanco, chorro de gas (2 planos cruzados), resplandor y humito que sale del cañón y sube unos 1,2 s. En cada disparo cambia al azar el giro, el tamaño y el largo. Los llamadores no cambian (`flash.visible = true/false` sigue igual: ahora ese setter dispara la variación y el humito). Sirve para el arma de Fede y la del guardia.
- No se tocaron: la bola de fuego de la explosión del bus ni el humo de las Sombras.
- Verificado: sintaxis, construcción en Node (three r128 con canvas simulado), sin NaN en 30 s de animación, texturas revisadas en imagen. **NO se vio en el navegador ni se midió el rendimiento.**

## v137 · Rendimiento con la configuración por defecto (objetivo: 144 fps estables)
Causas probables encontradas (leyendo el código; **no se pudo medir en GPU**): ~20 `PointLight` evaluadas en cada píxel por todos los materiales toon (aunque estén apagadas, lejos o tras una pared), RTX-lite + desenfoque activos por defecto (v135), fuegos con muchos sprites translúcidos (v136), y con el cielo rojo se dibujaba hasta 130 m aunque la niebla tapa todo a 20–46 m.
- **`motor/lightpool.js` (nuevo, se carga justo después de three.js):** `new THREE.PointLight` ahora devuelve una luz *virtual* (invisible, el juego la anima igual que antes: intensidad, posición, color). Se dibuja con un **pool fijo de 8 luces reales** (6 en calidad baja) que cada fotograma toman las más relevantes: cercanas a la cámara, con intensidad > 0, en una zona visible; con histéresis y fundido de entrada (las muy cercanas, como el fogonazo de un disparo, entran al instante). Como el número de luces reales es constante, three.js no recompila shaders. `LightPool.disable()` vuelve al comportamiento anterior (también se activa solo si algo lanza una excepción). Las `SpotLight` (linterna, faros) no se tocan.
- **Ocultado por distancia (`setZones` en `mundo/18_iluminacion_y_cierre`):** con el cielo rojo, los lotes estáticos fusionados (edificios, autos estacionados, árboles en celdas de 30 m) a más de `1,8×fog.far + 22 m` se ocultan (1,8× porque el FOV ancho ve en diagonal hasta ~1,75× la profundidad que mide la niebla). De día (sin niebla) no cambia nada. No toca nada que se mueva (tráfico, puertas) ni modifica `camera.far` (las nubes dependen de él).
- **Resolución dinámica (`motor/main/03_loop.js`, `dynFrame`):** si los fotogramas tardan >25 % más que el refresco de la pantalla (deducido del fotograma más corto de los últimos ~12 s) durante ~1,5 s, baja la resolución un escalón (1 → .86 → .74 → .64) y luego prueba a subir, con esperas crecientes. No actúa con límite de FPS, en pausa/menú ni si la pantalla es lenta de por sí. Se apaga con `REFUGIO_SETTINGS.autoRes = false`. (Si en ninguna zona se llega al refresco de la pantalla, no puede saber que se puede ir más rápido y no actúa.)
- `powerPreference: 'high-performance'` en el renderer (portátiles con GPU integrada + NVIDIA).
- `index.html`: script nuevo y `?v=137`.
- Verificado: sintaxis (`node --check`), lógica del pool con un three simulado (siempre 8 luces reales, flash instantáneo, `disable()`), y el regulador con tiempos de fotograma sintéticos. **NO se probó en el navegador ni se midieron fps reales.** Si algo se ve raro con las luces: `LightPool.disable()` en la consola (F12) para compararlo.

## v138 · Imagen nítida (corrige el pixelado de la v137)
- La **resolución dinámica de la v137 queda DESACTIVADA por defecto** (bajaba la resolución sola cuando los fps no llegaban al refresco). Se puede encender con `REFUGIO_SETTINGS.autoRes = true`.
- En PC la calidad pasa a **Alta** (una sola vez, migración `hq138`; después se puede volver a cambiar en Ajustes) y «Alta» ahora renderiza a **al menos 1,5× de resolución** (hasta 2×), o sea supermuestreo aunque la pantalla sea de ratio 1.
- Se evaluó ocultar bodega/callejón/avenida desde la calle de inicio, pero NO se hizo: desde ahí se ven edificios altos de la avenida por encima del techo del súper y desaparecerían de golpe.

## v140 · Ajustes de resolución y de sonido + capítulo 2 integrado
- **Se integra el capítulo 2 («La Plaza», prueba)**: `capitulo2.html`, `historias/refugio/cap2_la_plaza/`, menú sin pantalla de capítulos (se elige partida e historia; JUGAR entra al capítulo que toca y muestra «Historia completada X %»). Ver `docs/CAP2_LA_PLAZA.md`. Si se cambia `index.html` hay que repetir el cambio en `capitulo2.html` (son la misma página con otro mundo/trama/personajes y `window.REFUGIO_PAGE_CHAPTER = 2`).
- **Carro del cap. 2 / cruce:** simulado con los tiempos reales del guion (`/tmp`, dt = 1/60): la radio termina a ~67 m del cruce y el carro llega a la línea y para. Se suavizó el frenado final (`Math.max(0.3, d * 0.5)`, antes `0.7, d * 0.42`) porque llegaba a 0,3 m/s y chocaba con el tope `car.position.x < L.stopX`.
- **AJUSTES > PANTALLA:** nuevo selector **Resolución** (Automática según calidad · 1080p · 1440p · 4K): dibuja a ese alto en píxeles sin importar la ventana (`RES_H` en `main/01_controles.js`; el ratio = alto objetivo / `innerHeight`, máx. 3). El deslizador pasa a **Escala de resolución 50–200 %** (más de 100 % = supermuestreo). Fila **Resolución actual** muestra los píxeles reales del canvas. Se recalcula al cambiar el tamaño de la ventana.
- **AJUSTES > SONIDO (pestaña nueva):** Volumen general · Música · Efectos · Voces (0–100 %) · Silenciar en segundo plano · Probar sonido · Probar voz. «Restaurar» de esa pestaña vuelve a 100/50/80/100.
  - `window.REFUGIO_AUDIO` (en `motor/menu/01_…`): cada `AudioContext` se «envuelve» con `wrap(ctx)` → su `destination` pasa a ser un GainNode maestro (curva cuadrática). Contextos envueltos: menú, trama del cap. 1 (`audio()`), trama del cap. 2 (`audio()` en `01_init.js`). **Todo AudioContext nuevo debe pasar por `REFUGIO_AUDIO.wrap`.**
  - Música y efectos del cap. 1: `window.AUDIO.music/sfx` ahora salen de `REFUGIO_SETTINGS.vMusic/vSfx`. `tone()`, `noiseHit()` y el zumbido ambiente se escalan con `sfxK()` (80 % = nivel de siempre). En el cap. 2 la radio, el motor y `tone()` usan el volumen de **Efectos** (el cap. 2 no tiene música ni voces).
  - Las voces (mp3) no pasan por WebAudio: usan `REFUGIO_AUDIO.voiceVol()` (= general × voces) y se reajustan mientras suenan.
- Verificado: `node --check` de todo, `prueba_menu_guardado`, `prueba_controles`, `prueba_inventario`, un test del módulo de audio con AudioContext simulado y la simulación del carro. **No probado en navegador.**

## v141 · Un manifiesto por capítulo + zip de un solo capítulo
**Pedido:** poder pasar el zip de un capítulo (no el proyecto entero) y que el motor no tenga nada de un capítulo concreto «pegado».
- **Manifiestos:** `historias/refugio/historia.json`, `historias/proxima_historia/historia.json` y `capitulo.json` en cada capítulo. Sus datos se extrajeron **por código** de las constantes que tenía el menú (`STORIES`, `PHASES`, `PHASE_ORDER`, `ENDINGS`) y se comprobó que son idénticos (36 fases, 4 finales, orden de fases, títulos).
- **`build.py`** genera `dist/capitulos.js` (`window.REFUGIO_CAPS`) y las páginas de cada capítulo desde `motor/pagina.tpl.html` + `version.txt`. `index.html` y `capitulo2.html` ahora salen de ahí; el orden de scripts de ambas es idéntico al de la v140 (se comparó), salvo `capitulos.js` al principio y `REFUGIO_PAGE_STORY`.
- **Menú** (`motor/menu/01, 04, 05`): sin capítulos escritos a mano. Qué cambió: lista y etiquetas desde el registro; `launch` navega a `cap.page`; intro y reanudación según `cap.intro` / `cap.resume`; `saveProgress` usa fases, orden y `completa_en_fase` del capítulo actual; la pantalla de fin (texto, estadísticas, botón «seguir», demora) sale de `cap.endings` / `cap.end`. Si falta `dist/capitulos.js`, el menú avisa en rojo en vez de romperse.
- **Zip por capítulo:** `empaquetar_capitulo.py` / `EMPAQUETAR_CAPITULO.bat` → `paquetes/REFUGIO_<capitulo>.zip` (cap. 1 ≈ 300 KB, cap. 2 ≈ 70 KB) con el capítulo, `CONTEXTO_IA.md`, `INDICE_FUNCIONES.txt` y un `LEEME_ESTE_PAQUETE.txt`.
- `docs/CAP2_LA_PLAZA.md` se movió a `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md` (viaja con el capítulo). Nuevo: `docs/CAPITULOS_MANIFIESTO.md`.
- **Pruebas:** `docs/herramientas/prueba_capitulos.js` (nueva, 51 comprobaciones, lee los manifiestos en vez de tener textos fijos) y `prueba_menu_guardado.js` (ahora carga el registro) pasan. Se simuló además: editar solo el cap. 2 y devolverlo, y sumar un cap. 3 de prueba sin tocar el motor (página, menú y «Próximamente» se arreglan solos), y un `capitulo.json` roto (el build falla con el archivo y la línea).
- **No probado en navegador** (sin WebGL acá): páginas y menú verificados con Node y DOM simulado.
- **Límites:** `assets/voz/` y otros assets siguen compartidos (no viajan en el zip de un capítulo); lo de `motor/` tampoco.

## v146 · Capítulo 2: puesto de control del ejército al entrar a la plaza
**Pedido:** si se elige ir a la plaza, la camioneta avanza y el ejército los frena: «¡paren, bájense, manos arriba!». Hay que saber que son humanos y confiar.
- **Escena nueva** (`cap2_la_plaza/trama/04_decision/03_puesto_de_control.js`, `checkpointScene`): la camioneta cruza el cruce, entra a la plaza y frena a ~13 m del puesto (barrera de pluma, bloques, cartel «ALTO · PUESTO DE CONTROL», 4 soldados con linterna y un sargento). Los haces de las linternas la iluminan y un destello blanco cubre la pantalla.
  - Los soldados piden apagar el motor y bajar «con las manos arriba»; Fede y Laura comentan que son personas (tienen miedo). **El jugador decide confiar** con `interact` (E / A del mando / clic); si tarda, el soldado repite y Laura lo empuja (a los 30 s sigue solo).
  - Cámara exterior (`S.cam`): la familia baja con las manos arriba (Fede, Benja con el moño y la camiseta mostaza, Laura). Los soldados se acercan, les alumbran la cara y piden parpadear y mostrar las palmas («las sombras no hablan y no parpadean»); un soldado consuela a Benja. Sargento: «Humanos. Los tres.» → bajan las linternas, se disculpan, Fede responde «nosotros también necesitábamos estarlo», se abre la barrera y entran a la luz del refugio (blanco → negro → fin del capítulo como antes).
- **Motor (`motor/npc/`)**, opciones nuevas y compatibles con el cap. 1: `hair: 'helmet'` (casco militar, `capColor`), `gear: 'baton'` (bastón cruzado al pecho, como la referencia) y `handsUp = true/false` (manos arriba con transición suave).
- `trama/03_guion`: colores de subtítulo `SOLDADO`, `SOLDADA`, `SARGENTO`. `trama/05_bucle`: gancho `S.tick(dt)` por fotograma (haces y barrera). `trama/04_decision/01`: la rama «plaza» llama a `checkpointScene()`.
- **Prueba:** `docs/herramientas/prueba_puesto_de_control.js` (nueva): corre la trama real con THREE/DOM simulados y tiempo simulado, elige «plaza», pulsa «confiar» y llega a `__ENDING` sin errores. **No se vio en un navegador** (sin WebGL): proporciones del casco, brillo de los haces y encuadre de la cámara quedan por ver a ojo.

## v147 · Capítulo 2: el refugio por dentro (mall de 4 pisos) y la presentación
**Pedido:** después del puesto de control, avanzan y les presentan el refugio; antes, modelar la plaza como un mall de 4 pisos según las fotos de referencia.
- **Modelo nuevo** (`cap2_la_plaza/mundo/06_interior/01_mall_cuatro_pisos.js`, `showMall`, expuesto como `world.mall.show()`): se arma una sola vez, detrás del negro, lejos de la avenida (centro en x=-1000, z=300). Atrio largo (68 × 16 m) con **planta baja + 3 pisos** (4,6 m cada uno): 9 pares de pilares de ladrillo con arcos de medio punto, bóveda con bandas de luz, galerías con barandas de vidrio y **jardineras moradas**, locales con carteles (lado sur = servicios del refugio escritos a mano: registro, agua, comedor, dormitorios, enfermería, radio, generadores…; lado norte = los negocios de antes, casi apagados), **escaleras eléctricas en zigzag** con descansos, jardín central con 5 palmeras, 2 quioscos beige, bidones de agua, mesas del comedor, zona de juegos con pasto y banderolas. Cartel grande «REFUGIO» en la cabecera oeste y vidrio de entrada al este. 6 luces puntuales (el pool de luces las reparte).
- **Escena nueva** (`trama/04_decision/04_el_refugio_por_dentro.js`, `mallScene`): al terminar el puesto de control pasan al mall: entran por la puerta de vidrio, el sargento les presenta el lugar («Cuatro pisos, más de setecientas personas… las luces no se apagan. Nunca»), la voluntaria les da agua y ración (Benja pregunta por chocolate), cámara en grúa por los cuatro pisos, Laura y Fede dudan («Demasiado bien»), la doctora Paz se lleva al nene y la única regla: «de noche, nadie sale de la luz». Termina en negro como antes. Reparto: sargento, voluntaria, voluntario, médica, 4 soldados (2 en los pisos altos), 5 refugiados abajo y 5 en las galerías.
- Pruebas: `docs/herramientas/prueba_mall_interior.js` (el mundo + `mall.show()` sin errores, ~1000 objetos) y `prueba_puesto_de_control.js` (ahora corre también la escena del mall hasta el final). **No se vio en un navegador.**


## v148 · Cap. 2: menos luz, entrada al refugio arreglada y mall retexturizado
**Pedido:** mucha luz en la plaza y en el mall; la animación de entrada parecía «afuera»; mejorar textura y color de paredes, vidrios/espejos, puertas y letreros del mall.
- **Bug de la entrada (causa real):** en `mallScene` (`trama/04_decision/04_el_refugio_por_dentro.js`) los NPC nacen en coordenadas del mundo (x ≈ −1000) pero `goTo` recibía coordenadas del mall (31,4; 16,2…). La familia y el Sargento caminaban hacia puntos a ~1000 m, así que se alejaban hacia afuera detrás del vidrio. Ahora `go()` convierte con `W(x, z)`. La familia nace afuera, la puerta se abre, esperan (`until`) a que crucen y la puerta se cierra.
- **Luz (plaza/puesto/camioneta):** luces puntuales, halos, pozos y haces de reflectores a ~la mitad; fachada y atrio de vidrio menos blancos; faros y cúpula de la camioneta más bajos (el capó verde salía blanco). Resplandor (bloom) del cap. 2 × 0,45 y umbral +0,07 vía `window.__BLOOM_MUL` / `__BLOOM_THR` (hook de 2 líneas en `motor/rtxlite.js`; el cap. 1 no los define → igual que antes).
- **Luz (mall):** luces del atrio de 2,3 → 1,05 y laterales 1,4 → 0,6; adentro el ambiente baja a 0,55 y se apaga el «sol» (`interiorK` en `setMood`); bloom × 0,3 y umbral +0,12; bandas de claraboya menos cegadoras.
- **Texturas del mall:** ladrillo con tono distinto por ladrillo y junta oscura (pilares y cabeceras); paredes de yeso con zócalo, moldura y rodapié; piso con damero suave, junta y brillo.
- **Puerta de entrada:** 4 hojas de vidrio con reflejos y marco de aluminio (las 2 del centro corredizas, `MALL.door.open(bool)`), marquesina con cartel «REFUGIO · ENTRADA» y un exterior detrás (baldosa, barreras, bolsas de arena, farolas, luz cálida, perfil de ciudad).
- **Vidrieras y letreros de los locales:** cada local con vidriera + puerta (marco, manijas, reflejo, repisas); cerrados con cortina metálica. Letreros con el texto auto-ajustado (ya no se corta), locales con degradé y borde, servicios en papel con cinta y letra de marcador.
- `docs/herramientas/prueba_puesto_de_control.js` ahora simula la puerta e imprime la posición de Fede al abrir/cerrar (debe cruzar x = 34 hacia adentro).
- **No verificado a ojo** (no hay navegador/WebGL en mi entorno): los valores de luz son estimados; si queda oscuro o claro, se ajustan `__BLOOM_MUL`, `interiorK` y las intensidades de `showMall`.

## v152 — Un solo proyecto, tres zips (general · cap. 1 · cap. 2)
- Se fusionó `REFUGIO_cap2_v150.zip` (cap. 2 suelto, idéntico al cap. 2 del proyecto salvo `version.txt`) con `cielo-rojo-3d.zip` (v151, motor + cap. 1 + cap. 2): el proyecto completo ya era la versión más nueva; no había nada del cap. 2 que traer del zip suelto.
- `empaquetar_capitulo.py`: nuevos modos `general` (proyecto completo) y `todo` (general + un zip por capítulo). Los zips llevan la versión en el nombre (`REFUGIO_<cap>_v152.zip`).
- `capitulo.json` > `herramientas`: pruebas propias del capítulo que viajan en su zip (cap. 1: guardado, inventario, mentirosos · cap. 2: mall interior, mall recorrible, puesto de control).
- Pruebas corregidas (eran del mock, no del juego): `prueba_capitulos.js` (el cap. 1 pasa solo al cap. 2 desde v142, no muestra pantalla de fin), `prueba_mall_interior.js` (el mock de geometría no tenía `setAttribute` desde la fusión del mall v149), `prueba_guardado.js` (faltaba simular `spawnStreetPeople` y Doña Rosa son 7 NPC desde v114), `prueba_puesto_de_control.js` (tras confiar, el cap. 2 sigue hacia el refugio y el mall: ya no termina en `__ENDING`).
- No se vio en un navegador: solo pruebas por consola (node).

## v153 — Limpieza (menos peso, nada repetido)
- Código sin uso eliminado (solo declaraciones que nadie nombraba): `blank`, `plateN`, `pocketRemote`, `CAR_END`, `phase2`, `dashTex`, `zebraTex`, `flatP`, `tagStrip`. La geometría del cap. 1 da el mismo resultado (2342 cajas, 2082 productos).
- CSS: ~70 reglas viejas (caja registradora/ajustes antiguos de style.css, `.tickerTrack`, `.logoAlert`, `.menuStack`, `.homeFoot`, `.ctlCards`, `.onlyTouch`...) que ningún HTML ni JS usa. `style.css` 21 KB → 17 KB.
- Documentos obsoletos eliminados: `docs/README.txt` (instrucciones de la v1) y `docs/PROMPT_PARA_OTRO_CHAT.md` (v84; lo reemplaza `LEEME_QUE_ARCHIVO_DAR.txt` + los zips por capítulo).
- `JUGAR_CAP2_YA.bat` ya no repite el lanzador: llama a `JUGAR_REFUGIO_YA.bat cap2`. Un solo lanzador que mantener.
- Revisado y conservado a propósito: todos los clips de voz (44, ninguno repetido ni huérfano), los 3 fondos `escena_*.webp` (se piden por nombre armado en `motor/escena.js`), las fuentes locales, `VOZ_GUION_ELEVENLABS.txt` (sirve para regrabar voces) y el historial.
- Duplicado que NO se unificó: `groundAt`/`solidY` están en el cap. 1 (`02_pisos_y_alturas.js`) y reescritos en el cap. 2 (`02_mall_recorrible.js`) porque cada capítulo corre en su propio mundo; unificarlos pide moverlos al motor y se hace aparte, con prueba en navegador.


## v154 · luces de los autos, NPC hundidos en la vereda, clientes que entran y salen
- **Luces de los autos** (`motor/vehicles/03_partes_comunes.js`, `details`): los faros, giros y luces traseras eran cajas finas metidas dentro de la carrocería (la nariz del sedán/hatch es curva), así que parpadeaban (z-fighting) o se veían fusionadas. Ahora son óbalos que sobresalen de la carrocería, con marco oscuro detrás, y los materiales se comparten por color (menos mallas al fusionar). Además las patentes y las rejillas de la parrilla estaban pegadas a la cara del parachoques/parrilla: se separaron 1 cm. La camioneta BSU no se tocó.
- **NPC hundidos** (`motor/npc/03_objetos_que_lleva.js` + `mundo/05_…/01_exterior.js`): el NPC siempre caminaba a y = 0 y las veredas miden 0,10 m. Nuevo gancho `NPC.groundY(x, z)` (lo define el mundo del cap. 1: dos veredas a 0,10 m con escalón suave); solo se aplica a quien camina a nivel de calle (y < 0,3) y no a los tirados/sentados (`_y0`) ni a los de pisos altos.
- **Clientes que entran y salen** (`trama/08_…/01_bloque.js`): ya no nacen pegados a la puerta ni se borran al cruzarla. Aparecen en la vereda, caminan hasta la puerta (se abre sola), entran; al irse salen, siguen por la vereda y se borran pasado el frente del local (15 m). Si alguien se tranca, hay red de seguridad por tiempo.
- No verificado en navegador (solo sintaxis con `build.py`): conviene mirar de cerca un auto (faros y luces traseras) y a los transeúntes por la vereda.

## v155 · transición «VARIAS HORAS DESPUÉS…» más rápida
- Después de apilar las cajas en la bodega, el paso al «varias horas después» y a la escena de la luz cortada tardaba ~35 s en total. Se acortaron las esperas (4500→1200, 2000→1300, 2800→1300, 1500→900, 2500→700 ms) y los diálogos de esa parte (3000→2400 ms), en `trama/14_…/04_…` y `05_…`. Sin cambios de historia.

## v156 · saltar la cinemática de «varias horas después»
- `cineSkip()` (en `trama/14_…/04_…`): mientras dura la secuencia cajas → «VARIAS HORAS DESPUÉS…» → se cortó la luz → linternas, cualquier tecla (menos Escape/Tab/modificadores), clic, toque o botón nuevo del mando salta las esperas y los diálogos que faltan. Los efectos (luz apagada, sin señal, guardia en su lugar, linternas) siempre se hacen. Aviso «Tecla, clic o botón: saltar ›» abajo a la derecha. `takeFlashlights(w)` acepta la espera saltable.

## v157 · ciudad sin huecos, andenes y esquinas, y la calle de afuera se ve desde que se abre la puerta
- **Andén de la avenida (error de la v130).** En `mundo/17_avenida/02_mejoras.js` el `scene.add(sw);` había quedado dentro de un comentario `//`, así que desde la v130 los andenes de la avenida no se dibujaban (solo cordón y línea): quedaba un hueco sin piso entre la calle y las fachadas y los árboles/farolas parecían clavados en el asfalto. Se devolvió la instrucción.
- **Esquinas y bocas de calle.** El andén de la avenida terminaba en seco en el borde de cada calle transversal y el de la calle empezaba en x 13 (no se tocaban). Ahora cada esquina tiene una losa (2,3 × 2,1 m) con su cordón que une ambos andenes, y en los callejones chicos y cerrados (5 m) el andén de la avenida cruza la boca.
- **Árboles, arbustos y farolas fuera de las bocas de calle.** `snapLot(z, m)` (en `02_mejoras.js`) encaja árboles y arbustos dentro de una manzana (LOTS); las farolas de `01_road_linetex_fires.js` que caían en una calle se mueven al andén junto a la esquina.
- **Suelo bajo toda la ciudad.** Solo existía el suelo de la calle del frente (z −157…−7): de la avenida en adelante, entre filas de edificios, en los callejones chicos y en los bordes se veía el fondo del cielo (~10.000 m²). Ahora hay una losa gris (900 × 340, y −0,045) bajo toda la ciudad.
- **La gente de la calle existe desde que se abre la puerta.** `revealExit()` llama a `spawnStreetPeople()` (antes recién en `finishEscape`, al cruzar z 22,3, y por eso "cargaban" todos de golpe al salir). `motor/main/03_loop.js`: con la puerta «la puerta del callejón» abierta, desde la bodega se dibuja también la avenida (antes solo hasta z 41,5).
- **Vecinos que huyen.** `alleyPanic(ola)` (en `trama/09_…/04_calle_de_afuera.js`): ola 1 al abrirse la puerta (la pareja abrazada y el que se agarra la cabeza), ola 2 cuando entran las sombras (el sentado y los dos de la boca del callejón). Gritan (`scream`, subtítulo «VECINA»), se levantan (se les quita el `animate` de la pose quieta) y corren por el callejón hacia la avenida y las calles transversales; al llegar lejos se retiran. Se quedan los heridos, los muertos y quien los cuida. Cada ola corre una sola vez.
- Herramientas de diagnóstico usadas (no incluidas en el juego): construcción de `World` en Node con un THREE simulado que vuelca las mallas en planta, y un raster de cobertura para detectar huecos.
- Pendiente: probar en el navegador el aspecto 3D (colores de las losas de esquina, ritmo de la huida) y, si se quiere, rellenar con edificios los lotes interiores que ahora quedan como losa gris (zonas x ±110…175).
- **Luz de la bodega prendida al entrar.** `mundo/14_bodega/02_…`: el interruptor arranca en ON (LED verde, sin parpadeo inicial), así al entrar a la bodega ya no se oscurece la pantalla. `enterBodega()` además la enciende si estuviera apagada (y no hubiera corte). Solo se apaga con el corte de luz de la historia o si el jugador la apaga.
- **Puerta de la bodega trabada desde que se entra.** `enterBodega()` (`trama/09_…/03_…`) deja la puerta «la bodega» cerrada y trabada («Don Beto dijo que no se abre nada»); antes se podía abrir hasta que las cajas la tapaban. Solo se destraba en la decisión (`BODEGA_FX.blockSuper(false)`), y tras la escena de «abrir» vuelve a quedar trabada (`trama/10_…/01_la_puerta.js`).

## v158 · manos y linterna del protagonista
- **Manos** (`motor/player/01_…buildarm.js`): antes eran una palma-esfera con dedos lisos. Ahora tienen dorso de la mano, almohadilla del pulgar, nudillos, articulación del medio de cada dedo y uñas (también en el pulgar); la manga tiene dos pliegues y la mano izquierda lleva un reloj de pulsera. Mismo rig (los dedos se siguen cerrando igual): 31 mallas por brazo en vez de 14.
- **Linterna en primera persona** (`motor/player/04_brazos.js`): antes eran dos cajas que flotaban junto al puño. Ahora es una linterna de mano con empuñadura (mango con aros de goma, tapa y argolla de correa, cuello, cabezal que se ensancha, aro amarillo, reflector, lente encendida, brillo y botón rojo). Se agarra con el mismo sistema que la pistola: la muñeca rueda (−1,15 rad), los dedos se cierran alrededor del mango y el haz sale hacia adelante. Con la pistola en la derecha, la linterna pasa a la izquierda (mano espejada).
- El origen del haz de luz real (`TORCH_FX`, `trama/14_…/01_linternas.js`) se movió junto a la lente de la linterna nueva (0,24 der., −0,24 abajo, 0,5 adelante).
- **Linterna de los NPC** (`giveTorch`): cilindro + cabezal que se ensancha + lente (antes dos cajas).
- Probado con un Player simulado: linterna sola (derecha), pistola + linterna (izquierda), sin nada y solo pistola, sin excepciones. Pendiente: verlo en el navegador (proporciones del mango/cabezal y el ángulo de la muñeca).

## v159 · aviso «E o A» para tomar la pistola
- El cartel al acercarse a la pistola del guardia ahora dice «[E] o [A] Tomar la pistola» (tecla de interactuar y botón del mando a la vez; en el celular solo ✋). Se usa el marcador `[E/A]` en `window.STORY_PROMPT` (`motor/main/02_mando_…` lo reemplaza; `[E]` sigue mostrando solo el dispositivo activo). Cambio en `trama/13_…/03_…` (`nightTick`).

## v160 · cap. 2: piso y escaleras del mall rehechos
**Pedido:** mejorar el piso y las escaleras del mall del capítulo 2 (en el video las escaleras se veían peladas y el piso liso).
- **Fragmento nuevo** `historias/refugio/cap2_la_plaza/mundo/06_interior/00_escalones_y_baldosa.js`: `mallBaldosaTex` / `mallTilePlane` (piso), `mallSenderos` (adoquín) y `mallEscalera` (escaleras). Usan su propio generador de azar (`mallLcg`) para no mover la semilla `rnd()` del mundo; donde se quitaron texturas viejas (`01_…`, `03_…`) se gastan las mismas llamadas a `rnd()` (1260 y 90) para que lo que se arma después salga idéntico.
- **Escaleras** (las 6 de los dos núcleos y las 2 rampas al nivel 4 usan el mismo código): escalones de verdad (≈ 23 por tramo; huella estriada con surcos en el sentido de la marcha, contrahuella oscura y borde amarillo en cada peldaño, fusionados por material), losa inferior, zócalos de acero a cada lado, divisorias de acero con tira negra entre los 3 carriles, baranda de vidrio con montantes cada ~2 m y pasamanos negro.
- **Bug del video (causa real):** el código viejo giraba un grupo con `rotation.z = atan2(dy, dx)`. En los tramos que suben hacia −X, `dx < 0` y el ángulo pasaba de 90° (≈ 164°), así que el grupo quedaba boca abajo: la baranda y las estrías quedaban DEBAJO de la losa. Ahora el ángulo es `atan(dy / dx)` (siempre entre −90° y 90°) y los desplazamientos «hacia arriba» se hacen sobre la normal de la rampa: funciona igual en las dos direcciones.
- **Piso:** el atrio, las galerías de los pisos 1 a 3 y los descansos de las escaleras (antes losa lisa) llevan porcelanato de 0,75 m (tono distinto por baldosa, vetas, bisel, junta gris; en cada unión de 2 × 2 baldosas un inserto terracota con un punto de latón). Un solo dibujo de 6 m compartido; las UV salen de la posición en metros, así todos los pisos comparten la cuadrícula. Tono base un poco más oscuro que el de v159 para que el bloom no lo queme.
- **Senderos:** adoquín con bisel, filete de latón por dentro y filete del color de cada ala por fuera (azul · naranja · verde); los 3 rombos llevan anillo del ala, latón y adoquín.
- **Qué NO cambió:** colisiones, rampas (`floors`) y costados de vidrio (`solidY`) de `mallPhysics` y `mallNivel4`. Se camina igual que antes.
- **Pruebas:** `node docs/herramientas/prueba_escaleras_y_baldosa.js` (nueva: las 8 escaleras, que nada quede boca abajo, vidrio/pasamanos/zócalos sobre la losa, huellas a ≤ 11 cm de la rampa, UV de la baldosa) más `prueba_mall_interior`, `prueba_mall_recorrible` y `prueba_puesto_de_control` (siguen pasando).
- **No visto en un navegador** (acá no hay WebGL ni three.js). A ajustar a ojo: brillo y tono del porcelanato con tu luz y bloom, proporción del vidrio/pasamanos, si las huellas se leen bien a distancia.

## v161 · cap. 2: terraza verificada, más liviana y con bancas
- `mundo/06_interior/04_terraza_oeste.js`: las cajas (`B`) pasan al fusionador `pm` (`Bm`/`Gm`), toldos de 1 malla, bombillos fundidos, 5 bancas con colisión. Terraza: ~230 → ~58 mallas sueltas. Mismo orden y cantidad de `rnd()` en el perfil de la ciudad.
- `docs/herramientas/prueba_mall_recorrible.js`: +16 comprobaciones de la terraza (bordes, suelo, canchas, camiones, bar, bancas, ida y vuelta). Detalle en `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`.
- Sin cambios en llaves, guardias, REGISTRO, escena del sargento ni escaleras. No probado en navegador.

## v162 · cap. 2: paso 3 (nivel 4) verificado a fondo
- `docs/herramientas/prueba_nivel4.js` (nueva, 66 comprobaciones): rampas norte y sur subiendo y bajando, los 10 consultorios (entrar, paredes laterales, fondo y vidriera frenan), baranda del atrio en todo el borde, barandas de los 2 puentes, bordes exterior/oeste/este de la cubierta, los 2 personajes fuera de los muebles, llaves ABC / 6 puertas / 2 guardias intactos. Se comprobó con una mutación (sin barandas) que la prueba efectivamente falla cuando debe.
- `mundo/06_interior/06_nivel4_servicios.js`: el piso de cada consultorio pasa de 15 cm a 4 cm de grosor (igual que los locales de `02_`), para que los pies no queden hundidos en la baldosa. Solo visual: la colisión no cambia.
- `historias/refugio/cap2_la_plaza/capitulo.json`: `prueba_nivel4.js` y `prueba_escaleras_y_baldosa.js` entran en el zip del capítulo.
- Sin cambios en llaves, guardias, REGISTRO, escena del sargento ni escaleras. No visto en navegador.

## v165 · cap. 2: escaleras eléctricas una al lado de la otra + piso sin rayas doradas
- Antes los 3 tramos de cada núcleo estaban centrados en z = 0 y quedaban uno encima del otro (se veían apilados/flotando sobre el vacío). Ahora van en zigzag real: tramos 0 y 2 por z = −3,4 y tramo 1 por z = +3,4 (`mallEscZ(k)` en `06_interior/00_escalones_y_baldosa.js`). Se cruza de un lado al otro por el descanso.
- `01_mall_cuatro_pisos.js`: `zc: mallEscZ(k)` al dibujar. `02_mall_recorrible.js`: rampas, vidrios, divisoria y el bloque «debajo de la primera escalera» siguen a cada tramo; las barandas de los descansos que dan al vacío llevan un hueco por cada escalera que llega o sale (`railGaps`).
- Baldosa del atrio: anisotropía 4 → 16. Los puntos de latón y rombos terracota se estiraban en rayas doradas vistos desde arriba.
- Pruebas `prueba_escaleras_electricas.js` y `prueba_mall_recorrible.js` actualizadas al nuevo z (TODO OK). No visto en navegador.

## v172 · cap. 2: anexo «Plaza de las Américas» · parte 1 (rotonda + entrada monumental)
- Fragmentos nuevos en `cap2_la_plaza/mundo/06_interior/`: `08_anexo_base.js`, `11_anexo_locales.js` (generador de locales y mobiliario), `12_anexo_rotonda.js`, `13_anexo_entrada.js`, `14_anexo_armado.js`. `showMall` llama a `mallAnexo` (1 línea). Límite del mundo en X: 1300 → 1700.
- Rotonda de 33 m de radio con domo de vidrio, 5 bocas (entrada + 4 alas en diagonal), fuente, mobiliario; fachada monumental con corredor abovedado y plaza exterior. Detalle, plan de las partes 2–7 y límites: `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md`.
- Prueba nueva `docs/herramientas/prueba_anexo_rotonda.js`. No visto en navegador.

## v179 · Más rotondas unidas por pasarelas (cap. 2)
Ver `historias/refugio/cap2_la_plaza/LEEME_CAPITULO.md` (sección v179). Archivos: `mundo/06_interior/21_mall_galerias.js` (5 anillos, `nxGaleria` generalizado: `hall:false`, `links`), `22_mall_rotondas_extra.js` (nuevo: anclas, extras, pasarelas), `07_exterior_bogota.js` (carros), `docs/herramientas/prueba_rotondas.js`.


## v185 · Menús fluidos (carga diferida del juego 3D)
Problema: al abrir la página se ejecutaban ~2 MB de JS y se construía TODO el mundo 3D (+ precalentado de shaders) con el menú encima → título, menú y ajustes se trababan y tardaban en aparecer.
- **motor/arranque.js (nuevo)**: los scripts del juego van en el HTML como `<script type="refugio/lazy">` (build.py los genera así) y se cargan en orden al elegir JUGAR, con cartel de carga (Esc cancela; si falla three.js ofrece reintentar). Si el clic de JUGAR ya caducó pide un gesto («toca para entrar») para poder capturar el ratón. En segundo plano, con el navegador libre, solo pre-descarga los archivos.
- `main/01_controles.js` espera `REFUGIO_SCRIPTS_DONE`; `main/03_loop.js` lanza `refugio:warm` tras el precalentado (el cartel lo espera); `menu/05_lanzar_partida.js` usa `REFUGIO_BOOT(go)`.
- `timewarp.js`: el pump ya no es un setInterval de 8 ms permanente; se programa para el próximo timer (prueba_timewarp.js pasa).
- `escena.js`: solo se pide la imagen de la escena visible (las demás en reposo); la lluvia usa IntersectionObserver.
- Ajustes: `setHTML` solo toca el DOM si cambió; filas indexadas (antes cada flecha reescribía todo).
- CSS/HTML: fuente de Google sin bloquear el primer dibujado, precarga de título/fuentes, filtro SVG del título solo si falta la imagen (`.noimg`).
- `servidor_nocache.py`: `no-cache` (304) para código y 1 día para `assets/`.
- Medido (Chromium sin GPU): menú 3 → 58 fps; tareas largas 26 → 1.


## v188 · Mapa del refugio (cap. 2)
- **Qué hace:** botón «🗺 MAPA» (abajo a la izquierda) y tecla **M** abren un mapa a pantalla completa con un plano por piso: **PB · 1 · 2 · 3 · N4** (solapas, o teclas 1–5 / PageUp / PageDown).
  Dibuja el atrio con todos sus locales (nombres reales, cerrados en gris), las 5 rotondas con sus tiendas ancla y pasarelas, el anexo «Plaza de las Américas»
  (rotonda, alas, comidas, cine, baños, pasillos, niveles 2 y 3), el piso 3 con la terraza, el puente y el parqueadero, y el nivel 4 con los 10 consultorios.
  Zoom (rueda, pellizco, + / −), arrastre, atajos «ATRIO / ANEXO / ROTONDAS / TERRAZA / PARQUEADERO», tocar un local muestra su nombre, **◎ / C** te centra. El punto rojo con flecha es el jugador (y la solapa de su piso lleva un punto).
  ★ = registro (planta baja) y enfermería de Laura y Benja (piso 2).
- **Entradas:** M · la acción «teléfono» (Q por defecto, **X/Y del mando**, y el botón táctil, que en el cap. 2 muestra 🗺) · botón del HUD. Cierra: M, Q, Esc, B, Start, ✕.
  Mando: stick = mover, RT/LT o stick derecho = zoom, LB/RB o cruceta ←/→ = piso, A = centrar.
- **Comportamiento:** abierto, bloquea movimiento y cámara (`PHONE_IS_OPEN`), suelta el ratón y lo recaptura al cerrar (solo si estaba capturado), y no deja pasar E/A al juego. Solo se abre durante la exploración (no en cinemáticas, pausa, final ni reasignando teclas).
- **Archivos:** nuevo `historias/refugio/cap2_la_plaza/trama/04_decision/08_mapa_del_mall.js` (`mmDibujar(M,k)` es puro: arma el SVG desde `world.mall.show()`; `createMallMap` es la interfaz y está blindada con try/catch: si falla, el juego sigue sin mapa).
  Cambios mínimos en `05_explorar_el_mall.js` (crear/destruir el mapa y guardas de E/A). No toca el mundo 3D ni otros capítulos.
- **Si agregás locales/pisos:** el mapa los toma solo de `M.data.rooms`, `M.galerias`, `M.anexo`; las medidas de la terraza, el parqueadero y el nivel 4 están en `mmDibujar` (copiadas de `04_terraza_oeste.js`, `07_exterior_bogota.js`, `06_nivel4_servicios.js`).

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
