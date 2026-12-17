# CAPÍTULOS POR MANIFIESTO (v141, leer junto con lo de abajo)
- Cada capítulo tiene `historias/<historia>/<capitulo>/capitulo.json` (título, página, fases del menú, finales, personajes previos; campos en `docs/CAPITULOS_MANIFIESTO.md`). El menú ya NO tiene capítulos escritos: lee `dist/capitulos.js` (lo genera `build.py`).
- `index.html`, `capitulo2.html`… son **generados** desde `motor/pagina.tpl.html`: no se editan. El `?v=` sale de `version.txt` (donde abajo dice «sube el ?v=NN en index.html», se cambia `version.txt`).
- Un capítulo se puede pasar solo: `python empaquetar_capitulo.py N` → `paquetes/REFUGIO_<capitulo>.zip`. Si recibís solo ese zip, el motor no está: pedí por nombre el archivo de `motor/` que necesites.

# ESTRUCTURA DESDE v75 (leer primero)
El proyecto está dividido en archivos chicos (~5 KB) por HISTORIA > CAPÍTULO > tema, para pasar SOLO lo necesario:
- `motor/` = código compartido por todas las historias. Los `.js` sueltos (toon, pistol, touch, vitals, depthblur) son completos; las carpetas `motor/<nombre>/NN_*.js` (input, menu, settings, npc, vehicles, player, main, products) son FRAGMENTOS de `<nombre>.js`.
- `historias/refugio/cap1_el_trebol/{mundo,trama,personajes}/NN_tema/NN_archivo.js` = fragmentos del Capítulo 1 (mundo = escenario 3D, trama = misiones/eventos/celular/cinemáticas, personajes = quién aparece y la Sombra).
- `build.py` une los fragmentos por orden de ruta y escribe `dist/*.js` (lo que carga `index.html`) + `INDICE_FUNCIONES.txt` (función → archivo:línea). La primera línea `// ═══ ...` de cada fragmento es solo una etiqueta y NO entra al archivo armado. Lo que se edita en un fragmento es exactamente lo que corre.
- Tras editar: `python build.py` (JUGAR_REFUGIO_YA.bat lo hace solo). Devolver solo los fragmentos modificados (misma ruta y nombre; no renombrar ni renumerar). Para agregar algo nuevo: crear un fragmento nuevo con el número siguiente.
- Qué dar para cada cambio: `LEEME_QUE_ARCHIVO_DAR.txt`. Buscar una función: `INDICE_FUNCIONES.txt`.
- Las referencias a `world.js` / `story.js` / `npc.js` / `menu.js`... en el texto y en el historial de abajo = el conjunto de fragmentos (`mundo/`, `trama/`, `personajes/`, `motor/<nombre>/`). Los números de línea del historial ya no valen: usar `INDICE_FUNCIONES.txt` o `grep -n`.

# CONTEXTO_IA · REFUGIO YA (leer esto PRIMERO, no leas todo el código)

> Para otra IA o chat: este archivo reemplaza leer los ~6.600 líneas de JS. Úsalo como mapa, busca con `grep` y edita solo lo necesario.
> Estado: **v121** (6 casas/tiendas explorables con gente, TV y botín escondido; ver CAMBIOS v121) · antes **v120** (huida final más larga + final dentro del carro con radio y pantalla FIN; ver CAMBIOS v120) · antes **v119** (rueda de inventario estilo GTA con LB y pestañas ARMAS/OBJETOS; **LB reservado, recargar pasa a RB**; ver CAMBIOS_Y_FUNCIONAMIENTO.md v119) (antes v118: inventario + sombras que mienten; ver CAMBIOS_Y_FUNCIONAMIENTO.md v118; antes v117) (escena del bus rehecha: ver CAMBIOS_Y_FUNCIONAMIENTO.md v117; antes v84) (fusión de dos ramas; ver docs/CAMBIOS_Y_FUNCIONAMIENTO.md al final). Idioma del proyecto y del usuario: **español rioplatense** (el usuario escribe rápido y con errores de tipeo; entiende la intención).

## 0. Cómo responder bien (reglas de trabajo)
1. **No releas ni pegues archivos enteros.** `world.js` (1.7k líneas) y `story.js` (1.6k) tienen líneas larguísimas: usa `grep -n "ancla"` y `sed -n A,Bp | cut -c1-250`.
2. **Edita con reemplazos exactos** (Python `str.replace` con `assert count==1`), no reescribas archivos.
3. **No repitas** lo que ya está hecho (ver sección 6). Antes de proponer algo, busca si ya existe.
4. Tras cada cambio: `python build.py (arma dist/ y revisa la sintaxis si hay Node); node --check dist/*.js motor/*.js`; si tocas el mundo, prueba `World.build` en Node (three r128 + stub de `document`; funciona, ~14k mallas).
5. Sube el número de `version.txt` (es el `?v=` de los `<script>`; `build.py` lo escribe en todas las páginas), agrega una sección `## vNN` a `CAMBIOS_Y_FUNCIONAMIENTO.md`, y entrega un zip nuevo (`REFUGIO_vNN.zip`, carpeta raíz `cielo-rojo-3d/`).
6. Respuestas al usuario: **cortas, en español, listas claras de qué cambió**, avisa lo que NO pudiste verificar (no hay navegador: solo se prueba en Node) y ofrece ajustar. Una sola pregunta como máximo.
7. Estilo visual del juego: caricatura (toon) con contornos negros. Siempre `Toon.make / Toon.box`, nunca materiales PBR.

## 1. Qué es
Juego 3D en el navegador, **HTML + CSS + JS plano + Three.js r128** (CDN, sin build, sin módulos ES). Capítulo 1 «El Trébol»: Fede trabaja en el supermercado *El Trébol*; llega una alerta de emergencia nacional, aparecen «sombras», hay que ir a la bodega, la farmacia (Don Beto, medicamento para Benja), ver explotar un bus BSU y escapar en la camioneta de Benja.
Ejecutar: `python -m http.server 8000` en `cielo-rojo-3d/` → `http://localhost:8000` (o `JUGAR_REFUGIO_YA.bat`).

## 2. Archivos (orden de carga en `index.html`)
Todos son scripts clásicos que comparten el **ámbito global** (un `const` global en un archivo es visible en los siguientes; no repitas nombres).

| Archivo | Líneas | Qué hace |
|---|---|---|
| `motor/input/` (fragmentos) | 204 | `window.INPUT`: teclado, mando, remapeo, curvas del stick |
| `motor/touch.js` | 86 | controles táctiles (`window.TOUCH`) |
| `motor/menu/` (fragmentos) | 550 | menú principal, partidas guardadas, `window.MENU`, `REFUGIO_SETTINGS` |
| `motor/settings/` (fragmentos) | 453 | pantalla de ajustes (gráficos, mando) |
| `motor/toon.js` | 66 | `Toon.mat/make/box/lathe/capsule` (material de 3 tonos + contorno negro BackSide) |
| `motor/pistol.js` | 80 | `Pistol.build({scale})`: pistola 9 mm toon (cañón −Z, `userData.muzzle`/`flash`); usada por `story.js` y `player.js` |
| `motor/vehicles/` (fragmentos) | 294 | **TODOS los vehículos** (`Vehicles.build`), ver sección 5 |
| `motor/products/` (fragmentos) | 251 | productos de góndola |
| `historias/refugio/cap1_el_trebol/mundo/` (→ dist/refugio_cap1_el_trebol_mundo.js) | 1723 | `const NS=5; const World` → `World.build(scene)` devuelve API (abajo): súper, bodega, callejón, avenida, ciudad, tráfico |
| `motor/npc/` (fragmentos) (clase NPC) + `historias/refugio/cap1_el_trebol/personajes/` (quién aparece, peatones, Sombra) | 642 | clase `NPC`, personajes, peatones (`walker`), sombras (`makeShadow`) |
| `motor/player/` (fragmentos) | 376 | jugador, cámara, brazos, colisiones |
| `motor/depthblur.js` | 94 | desenfoque de profundidad |
| `motor/main/` (fragmentos) | 259 | arranque: renderer, escena, bucle; `window.GAME`, `GAME_CTL` |
| `historias/refugio/cap1_el_trebol/trama/` (→ dist/refugio_cap1_el_trebol_trama.js) | 1607 | historia por fases, teléfono, HUD, minimapa, cinemáticas |

Otros: `css/` (style, menu, refugio-ui), `CAMBIOS_Y_FUNCIONAMIENTO.md` (historial por versión, el más completo), `*.bat` y `servidor_nocache.py` (servidor sin caché).

## 3. API y convenciones del mundo (`world.js`)
- Ejes: **frente de las cosas = `+Z` local** en edificios (`building()` extiende hacia −Z); en vehículos el **frente es `+X`**. Unidades = metros. Y arriba.
- `World.build(scene)` → `{ colliders, items, surfaces, bound, doors, movers, mapInfo, toggleDoor, setMood, update(dt), lockDoors(v), lockBackDoor(v), setShutter(v,speed), shutterProgress, npcs, watch }`.
- `colliders`: cajas `{minX,maxX,minZ,maxZ}` (campo `end:true` = bloqueo invisible que los autos ignoran). Helper `solid(x0,x1,z0,z1)`; `box(w,h,d,color,x,y,z,{t,solid})`.
- Helpers internos: `canvasTex(w,h,fn)`, `label(texto,w,h,bg,fg,fs,x,y,z,ry)`, `decal(mat)` (polygonOffset), `building({x,z,ry,w,h,d,style,shop,far,ext,noMap})`, `mergeStatic(g)` (fusiona mallas por material para rendimiento), `lamp`, `car()` (tráfico), `buildCar()` (→ `Vehicles.build`), `streetCar()`.
- `setMood(0..1)`: 0 día claro → 1 cielo rojo.
- Semilla del mundo: `seed`/`rnd()` (LCG); `vehicles.js` usa su propio LCG para no alterarla.
- Rendimiento: el cuello de botella es la **cantidad de objetos**, no la GPU. Si agregas detalle repetido, fusiona o limita.

### Mapa (coordenadas clave)
- Interior del súper: x −12..12, z −10.8..11. **Entrada/pared del frente en z = −11** (la calle queda en z < −11). Caja 1/2/3 cerca de z≈1.3.
- Puerta corrediza: paneles en z −10.92, hueco x −1.3..1.3. Persiana metálica en z −10.55. Cartel de neón en x 3.05, y 1.95, z −11.
- Bodega: x −8..8, z 11..21; puerta trasera x 4.2..5.8 al callejón (x 2.4..7.6, z 21..40).
- Avenida: x ±13, z 40..170 (v110; antes 122), calles laterales hasta x ±104 (antes 68), límites del jugador en `bound` (zMax 166, xCity 100); calles transversales y callejones chicos a los lados; tiendas con entrada (KIOSCO, FARMACIA, PANADERÍA) en x ±13.
- **Calle principal = UNA sola calzada de 18 m** (v27): la calle de inicio (|x| < 47, jugable) y la avenida del frente (|x| > 46, el jugador NO llega: bloqueo invisible en x ±45.6..47.4) son *la misma calle*, dibujada por `roadStrip(XC, LEN, crossXs)` en `world.js`. Eje `STREET_ZC = -18.5 - NS/2 = -23.9`, calzada z −14.9..−32.9, `NS = 10.8` (global). Vereda sur z −14.95..−11.45 (3,5 m, ahí está el súper), vereda norte 2 m centrada en `-23 - NS`. Fachadas: sur z −9.9, norte `FN = -24 - NS` (−34.8). Doble línea amarilla en el eje, rayas de carril a ±4,7, bordes blancos a ±8,6, cordones, cruces (calle de inicio: x = 9, −10, 32, −32; avenida: ±60, ±95, ±130) con líneas de pare, alcantarillas y rejillas.
- **Carriles de tráfico:** `STREET_ZC + 2.5` (va +X) y `STREET_ZC - 2.5` (va −X). Estacionados: `STREET_ZC ± 7.9`. Todo lo que está al norte usa `- NS`.
- Inicio del jugador: `main.js` ~línea 31 (`player.pos.set(1.6,0,-17.0)`); revisa ahí si cambia.
- Minimapa: `story.js` `buildStaticMap()` (`MS=12 px/m`, `MZ0=-42-NS`, `MH=164+NS`), `drawExtLayer()` para lo que no se pisa; `MAPINFO` (`gaps, fgap, trees, buildings, frontAve, ns`) lo llena `world.js`.

## 4. Historia / fases (`story.js`, variable `phase`, expuesta en `window.STORY_PHASE`)
Orden aproximado: `arrive → greet → serve → register/checkoutUI/pay (cobro de Doña Rosa, $2.200) → phone (alerta, mensaje) → insideChaos → toBodega (Don Beto, persiana, sombras) → decide/ending (final abierto) → exitAlley → street (avenida, carros rotos, [E] intentar encender) → toPharmacy → pharmacy → leavePharmacy → busCut (bus BSU, explosión) → runCar (carro de Benja llega, subir) → busEnd`.
- **v114:** Doña Rosa se tropieza camino a la bodega (`rosaTrips`) y no llega; la voz de la puerta puede ser ella o la Sombra (decisión ambigua) y el escape/farmacia/bus siguen solo con Don Beto.
- **v116:** al salir del callejón a la avenida (`phase='street'`, z>41) un «Desconocido» corre hacia Fede, lo agarra y dice «¡Han llegado! ¡Es mejor que se escondan!» (`strangerWarns`, `trama/09_…/05_desconocido_avisa.js`); mientras dura, `startToPharmacy` espera (`__STRANGER_BUSY`). No se dispara al reanudar desde un punto de control.
- Objetivo actual: `objectiveSet(texto)`; diálogos: `say(quién, texto, ms, color)`; avisos: `notify`.
- Banderas globales: `PHONE_IS_OPEN` (bloquea movimiento/cámara), `__CUTSCENE`, `STORY_PROMPT`, `__HAS_MEDICINE`.
- Escena final: `CAR_STOP={x:-3.5,z:62}`, `WRECK={x:-9.1,z:70.9}`; el vehículo de Benja se arma en `story.js` (`busAssets.car`) con `Vehicles.build('pickup', 0x2fa64a, {bsu:true, plate:'RYA-724', people:[…]})` girado −π/2 (frente → +Z).
- Detalles de guion y puntos de tutorial: ver `CAMBIOS_Y_FUNCIONAMIENTO.md` secciones 5 y «v14…v21».

## 5. Vehículos (`motor/vehicles/` (fragmentos), v24)
`Vehicles.build(tipo, color, opts)` → `THREE.Group`, frente **+X**, ~5.8 m (pickup) / ~4.8 m (resto).
- Tipos: `'pickup'` (doble cabina, franja blanca, óxido, ruedas grandes), `'sedan'`, `'hatch'`, `'van'`.
- `opts`: `driver:true` (conductor y a veces acompañante), `people:[{seat:'driver'|'front'|'rearL'|'rearR', shirt, hair, shout, sc}]`, `bsu:true` (letras BSU verdes), `plate:'RYA-724'` (si no, patente aleatoria), `rust:0..1`.
- **Regla del juego**: tráfico que circula (`car()` en world.js) lleva conductor; estacionados (`buildCar` sin opts) y abandonados (`streetCar`) están **vacíos**.
- `Vehicles.halfLength(tipo)` → mitad del largo (2.9 pickup, 2.4 resto) para colisiones/`movers`.
- Vidrios transparentes (material clonado, `opacity .3`) para ver a los ocupantes; óxido = decals con textura canvas compartida.
- v28: los carros salen **limpios** (`rust` por defecto 0, patente sin manchas) y el tablero es bajo (antes una barra negra alta tapaba el parabrisas). Solo la camioneta BSU de Benja pide `rust:1`.
- v60: volante nuevo y ocupantes con cara/pelo/cinturón/manos en el volante (`person()` con `limb()`).
- Nota: la patente del arte de referencia dice «RVA-724» pero el juego usa **RYA-724** (decisión tomada).

## 6. Historial resumido (NO repetir trabajo)
- **v22** carro de Benja (sedán verde 80s) → reemplazado en v24.
- **v23** bus BSU.
- **v24** módulo `vehicles.js`: camioneta BSU de la referencia + sedán/hatch/van rediseñados con óxido, interior y gente en los que circulan; algunas camionetas en tráfico/estacionadas/abandonadas.
- **v25** puerta del súper nueva (marco de aluminio, zócalo de chapa, franja de seguridad, reflejo, manijas verticales), marco fijo con dintel + sensor LED + vinilo «ENTRADA · SALIDA», cartel de **neón colgado de cadenas** (ABIERTO verde ↔ CERRADO rojo solo con `doorsLocked` o persiana bajando).
- **v26** calle de inicio ensanchada al norte con `NS` (primero 5): calzada, líneas, cruces, vereda, estacionados, árboles, farolas, afiches, edificios, callejones, colisiones, peatones (`npc.js`), minimapa.
- **v27** calle de inicio y avenida del frente **unificadas** (mismo ancho de 18 m, mismas veredas, líneas y fachadas) con `roadStrip`; `NS = 10.8`; se agregó cordón, líneas de pare, alcantarillas y rejillas; tráfico, estacionados, farolas, dumpsters, árboles, bancas, afiches, peatones lejanos y minimapa re-alineados.
- Historial anterior completo: `CAMBIOS_Y_FUNCIONAMIENTO.md`.
- **v29** mando Xbox: foto real (`assets/xbox-controller.png`) en Ajustes con aros y líneas guía; `INPUT.connectedPad()` (mando activo, Xbox ≠ PlayStation), ajustes `mdead` y `autoRun`, repetición al mantener en menús, aviso/pausa al desconectar.
- **v30** `assets/xbox-controller.png` = PNG aislado del usuario (1040 px), hotspots de `padDiagram` recalculados (imagen 520×359 en x=240,y=62).
- **v31** fondo del menú rehecho (noche, luna roja, ciudad en 3 capas, calle mojada, farola; sin filtros SVG). Generador: `buildSkyline()` en `menu.js` (`#skyFar/#skyMid/#skyNear/#stars`). Ya no existen el helicóptero, el balcón ni `.shadowFig` en el menú.

- **v32** menos tráfico en la calle de inicio, NPC lejanos con actualización reducida, isla del fondo quitada (bodega accesible) y secciones nuevas: panadería, congelados/hielo, mascotas y bazar.

- **v45** brazos de Fede ocultos salvo con algo en la mano (`player.js`); caja 3 con fila de 3 clientes normales (Joaquín, Doña Elena, Don Ramón) + Doña Rosa al final (`story.js`, bloque «Caja 3 (v45)», estados `SV.state`: idle→arriving→scan→charge→pay→done); productos en la cinta → agarrar [E] → pasar por el escáner [E] → cobrar [E] → elegir efectivo/tarjeta; ticket en vivo (`#scanHud`), pantalla de cobro nueva (`#registerScreen`) y monitor 3D de la caja 3 actualizable (`world.registerScreen.draw({...})`). Rosa y Ramón ahora esperan dentro del súper (3.2,-6.2) y (-5.2,-4.2).

- **v53** (sobre v52) cartel «Apagar/Encender la luz» solo cuando Fede mira la palanca del interruptor (`aimSwitch` en `main.js`, cono ~25°); La Sombra rediseñada según la hoja de diseño (`makeShadow` en `npc.js`): ≈2.30 m (1.36× Fede), flaca, cabeza ovalada sin rasgos, brazos largos hasta medio muslo, manos grandes de 5 dedos con garras, solo ojos blancos brillantes con halo suave y 3 expresiones (normal en calma / alerta al notar a Fede / amenazante al atacar; el parpadeo ya no pisa la forma del ojo).

- **v54** (sobre v53) **linternas + escena de escondite en la bodega**: tras «SIN SEÑAL», `takeFlashlights()` da una linterna a todos (`giveTorch`: prop + haz translúcido en el brazo derecho, `npc.armPose` fija el brazo) y a Fede (`setFlash`, `window.__FLASHLIGHT` → `#darkVeil.flash` abre un círculo de luz). Cuando las cajas ceden, `shadowsBurst()` ahora es una cinemática (`phase='hideCut'`, `window.__CUTSCENE`): Fede apaga la linterna, corre (cámara `RC`/`raidCam`, encadenada con `window.CAM_ZOOM`) y se agacha detrás de los pallets del fondo (`HIDE` = 1.0, 20.35) con Beto y Rosa agachados; ve cómo las sombras se llevan al personal (`takeVictim`) y al guardia disparando (`guardFight`: pistola en la mano `makeHeldPistol`, 4 disparos con fogonazo y retroceso, clic, **suelta el arma y cae al piso** → `NIGHT.gun`). Luego `phase='shadowsIn'` (control, recoger pistola y salir) como antes.

- **v55** (sobre v54) pistola 9 mm nueva (`motor/pistol.js`), en la mano de Fede al recogerla, cuadro abajo a la derecha solo «PISTOLA · 9 MM» + balas (`showGunHUD`), y el guardia dispara de verdad a la sombra (trazadora, impacto, casquillo, `sh.hit()`; `guardFight`).

- **v56** (sobre v55) brazo de Fede más fino (escala .84) y mano con agarre de pistola (`poseHand` con `gun`, `gunK`, muñeca girada) en `player.js`.

- **v59** mando en celu/caja/decisión: `upad` en `main.js` (el mando funciona sin puntero), `relock()` en `story.js` (no pedir puntero con mando), `phoneMove` (navegación por dirección, solo controles visibles), A/B en la decisión, WASTED con mando; menú: `navFocus`/`focusPlayBody`, `.storyCard` enfocable; pantalla Jugar plana y sin animación (`#s-play` en `refugio-ui.css`). Regla: **toda pantalla nueva con botones debe poder usarse con el mando** (`PHONE_CONTROLLER_ACTION` en juego, `SCREEN_HANDLERS`/`focusables()` en el menú).

## 7. Pendientes / riesgos conocidos
- **Nada de v24–v26 fue visto en navegador** (solo `node --check` y construcción en Node): revisar visualmente proporciones de la camioneta, ubicación del neón (x=3.05) y que la calzada nueva de 18 m (tráfico solo en los 2 carriles interiores; los exteriores son de estacionamiento) y que los edificios del frente norte (z −34.8) queden bien pegados a la vereda.
- Teléfono: la cámara no guarda fotos en la galería; llamadas y mensajes simulados.
- Cada vehículo ≈150–220 mallas (no se fusionan); si baja el rendimiento en la avenida, bajar detalle de ruedas/óxido o fusionar los estacionados con `mergeStatic`.
- Posible mejora: faros con luz real (PointLight) en la camioneta de la escena final.

## 8. Anclas para `grep` (rápido)
| Buscar | Encuentra |
|---|---|
| `const NS = 10.8` / `STREET_ZC` / `function roadStrip` | calzada compartida (calle de inicio + avenida) |
| `function doorPanel` / `neonOpenM` / `lintel` | puerta corrediza, cartel neón, dintel |
| `function buildCar` / `function car(` / `streetCar` | puente a vehículos, tráfico, abandonados |
| `CAR_COLORS` | paleta de pintura |
| `function building(` / `FGAP` / `frontAlley` | edificios y callejones del frente |
| `movers.forEach` | lógica de tráfico y choque con la mood |
| `busAssets` / `CAR_STOP` / `runTick` | escena final del carro |
| `buildStaticMap` / `MAP_LABELS` | minimapa |
| `walker(` | peatones de la calle |
| `objectiveSet(` / `say(` | objetivos y diálogos |

## 9. Teléfono del juego (v60)
- Markup en `index.html` (`#phone`): `.phoneIsland`, `.phoneTop`, `.phoneBrand` (`#phoneBack`, `#phoneTitle`), `#phoneHome` (`.phoneDate`, `.phoneWidget`, `.appGrid` con Galería/Notas/Ajustes, `.phoneDock` con Teléfono/Mensajes/Cámara/Contactos, `#msgBadge`), `#phoneView`, `#phoneClose`. Los botones de app son `.app[data-app=...]` con iconos SVG inline.
- Lógica en `historias/refugio/cap1_el_trebol/trama/` (→ dist/refugio_cap1_el_trebol_trama.js): `showApp(key)`, `showHome()`, `appContent{camera,gallery,messages,phone,contacts,notes,settings}`, estado del chat `chat{msgs,pending,typing,unread,replied}`, `chatHTML/chatRender/chatSend`, y `window.PHONE_CHAT_RECEIVE(texto, {reply, answer, t, tAns}, hora)` para que la historia le mande mensajes nuevos al chat.
- **Mensajes:** barra de escritura y botón de enviar (`#sendMessage`, círculo) fijos **abajo**; al enviar se agrega la burbuja, aparece «escribiendo…» y Amor contesta a los ~1,7 s. Enviar activa `window.__FEDE_MESSAGE_SENT` (la fase `phone` avanza al guardar el teléfono).
- **Mando:** `phoneButtons()` junta los `<button>` visibles y habilitados; `phoneMove/phoneActivate/phoneBackAction` ya los manejan. Mantener los controles como `<button>` (no `div`) para que el mando los alcance.
- Estilos: `css/refugio-ui.css` sección «v60» (pisan a `style.css`/`menu.css`; en pantallas ≤600 px se respeta el tamaño responsivo de `style.css`).
- Historia de mensajes: 1º «¿Ya llegaste…? Benja está desayunando» → responder → Amor contesta; 2º (callejón) «Benja está peor y tiene fiebre» → respuesta preparada.

## 10. Pausa con el mando (v61)
- `main.js` (bucle, sección «mando»): Start (botón 9, o Select 8) → `pauseGame()` si `started`, hay mando y el menú está cerrado, **sin depender de `padActive`**. Con el celu abierto (`window.PHONE_REAL_OPEN`) Start lo cierra vía `PHONE_CONTROLLER_ACTION('back')`.
- `window.PHONE_IS_OPEN` = bloqueo general de movimiento/cámara (celu, caja, decisión, cinemáticas). `window.PHONE_REAL_OPEN` = solo el celu. No los confundas.
- En la pausa (`menu.js` `padLoop`): Start/B reanudan, A activa el botón con foco, cruceta navega; hay 350 ms de gracia tras abrir.

- **v137** rendimiento: pool de luces puntuales (`motor/lightpool.js`; `new THREE.PointLight` = luz virtual, se dibuja con 8 reales), ocultado por distancia de lotes con el cielo rojo (`setZones(ints,cx,cz,R)`), resolución dinámica (`dynFrame` en `03_loop.js`). Ver CAMBIOS v137. **Regla nueva: una luz puntual nueva se crea normal con `new THREE.PointLight`; para cambiarla se usa `.intensity/.position/.color` (no `.visible`).**
- **v135** efectos tipo RTX en pantalla: `motor/rtxlite.js` (`RTXLite.create(renderer, scene)` → `.render(scene, camera, nivel 1|2, blur 0|1|2)`), se llama desde `motor/main/03_loop.js` cuando `GFX.rtx > 0`; ajuste `rtx` en menú/ajustes. Sigue siendo toon (no PBR). Ver CAMBIOS v135.
