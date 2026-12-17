# Cómo funciona Cielo Rojo 3D («REFUGIO YA»)

Este documento explica el proyecto de punta a punta: qué es, cómo está organizado, cómo se carga el juego, cómo funciona el capítulo 2, cómo se guarda la partida, por qué funciona **sin internet** y cómo se construye el **.exe**.

> Versión del juego descrita: **v208** (archivo `juego/version.txt`). La historia detallada de cada cambio está en los `CAMBIOS_vNNN_*.txt` de `juego/` y en `juego/docs/CAMBIOS_Y_FUNCIONAMIENTO.md`.

---

## 1. Qué es

Un juego 3D de supervivencia en primera persona que corre en el navegador, hecho con **HTML + CSS + JavaScript plano + Three.js r128**. No usa módulos ES, ni bundlers, ni frameworks: son scripts clásicos que comparten el ámbito global.

- **Capítulo 1 «El Trébol»:** Fede trabaja en un supermercado cuando llega una alerta de emergencia nacional.
- **Capítulo 2 «La Plaza»:** viaje en carro, puesto de control, la plaza, un mall de 4 pisos convertido en refugio (con misiones) y el final.
- Estilo visual de caricatura («toon») con contornos negros: se usa siempre `Toon.make / Toon.box`, nunca materiales PBR.

Para jugar no hace falta servidor, base de datos ni cuenta: todo está en archivos locales y la partida se guarda en el propio navegador.

## 2. Estructura del repositorio

```
cielo-rojo-3d/
├── juego/                  ← el juego completo (HTML/JS/CSS/audio). Es lo que se abre en el navegador.
├── electron/main.js        ← el programa de escritorio (.exe): abre el juego en su propia ventana, sin internet.
├── package.json            ← dependencias y comandos para ejecutar/empaquetar el programa de escritorio.
├── .github/workflows/      ← construye el .exe automáticamente en GitHub (Windows).
├── docs/COMO_FUNCIONA.md   ← este documento.
└── README.md               ← guía rápida.
```

### Dentro de `juego/`

| Carpeta / archivo | Para qué sirve |
|---|---|
| `index.html`, `capitulo2.html` | Páginas de cada capítulo. **Generadas** por `build.py` desde `motor/pagina.tpl.html`: no se editan a mano. |
| `capitulo2_directo.html` | Atajo para saltar el menú y entrar directo al capítulo 2. |
| `motor/` | Código compartido por todas las historias (entrada, menú, ajustes, jugador, NPC, vehículos, luces, materiales toon…). |
| `historias/refugio/cap1_el_trebol/`, `cap2_la_plaza/` | Código fuente de cada capítulo, dividido en **fragmentos pequeños** por tema (`mundo/`, `trama/`, `personajes/`). |
| `dist/` | Resultado de compilar: los fragmentos unidos en archivos `.js` que carga el navegador. **Se incluye en el repositorio** para poder jugar sin Python. |
| `build.py` | Une los fragmentos por orden de ruta, escribe `dist/`, genera las páginas HTML, revisa la sintaxis (si hay Node) y escribe `INDICE_FUNCIONES.txt`. |
| `vendor/three.min.js` | three.js r128 **incluido** (antes se pedía a una CDN). |
| `assets/` | Fuentes (`fonts/`), imágenes del menú (`menu/`), voz de Fede (`voz/*.mp3`), etc. |
| `css/` | Estilos del menú, la interfaz y el tema oscuro. |
| `docs/` | Documentación interna del juego y `herramientas/` (pruebas y mediciones, ver §9). |
| `version.txt` | Número de versión; `build.py` lo escribe como `?v=NNN` en cada `<script>` para forzar recarga. |
| `*.bat`, `servidor_nocache.py` | Lanzadores para Windows con un servidor local sin caché (requieren Python). |

## 3. Cómo se arma el código: fragmentos → `dist/`

Cada capítulo está partido en archivos de ~5 KB, ordenados por número:

```
historias/refugio/cap2_la_plaza/
├── capitulo.json            ← manifiesto: título, página, fases del menú, finales…
├── mundo/00_rendimiento … 07_cierre   ← el escenario 3D (calles, edificios, plaza, mall, autopista…)
├── trama/01_arranque … 05_bucle       ← historia: escenas, misiones, mapa, cinemáticas
└── personajes/                        ← quién aparece (NPC, soldados, familia)
```

`python juego/build.py` concatena los fragmentos de cada carpeta **por orden de ruta** y escribe, por ejemplo, `dist/refugio_cap2_la_plaza_mundo.js`. La primera línea `// ═══ …` de cada fragmento es solo una etiqueta y no entra al archivo armado. Después revisa la sintaxis de todos los `dist/*.js`.

Reglas de trabajo: no renombrar ni renumerar fragmentos; para agregar algo nuevo, crear un fragmento con el número siguiente; subir `version.txt` en cada entrega. `INDICE_FUNCIONES.txt` dice en qué archivo y línea está cada función.

## 4. Cómo se carga el juego (arranque)

1. El navegador abre `index.html` (o `capitulo2.html`). Solo se carga `motor/arranque.js` y el **menú** (rápido, con fuentes locales).
2. Los demás scripts están marcados `type="refugio/lazy"`: **no se descargan** hasta que el jugador elige JUGAR. Entonces `arranque.js` los inserta **en orden** (three.js primero, luego luces, toon, vehículos, mundo, NPC, jugador, `main`, trama).
3. `motor/main/*` crea el renderer, la escena y el bucle de juego (`window.GAME`, `GAME_CTL`). Espera a que cargue la fuente «Lilita One» antes de dibujar los letreros 3D.
4. La trama del capítulo (`dist/*_trama.js`) espera a que el juego arranque y lanza el guion (`chapterScript`).
5. El menú lee `dist/capitulos.js` (generado desde los `capitulo.json`) para listar capítulos y puntos de control.

## 5. Capítulo 2 en detalle

### El mundo (`mundo/`)
`World.build(scene)` construye todo el escenario exterior (calle, puesto de control, plaza, autopista, refugio). El **mall** (`06_interior`) se construye aparte con `world.mall.show()`: al entrar, esconde el exterior y crea los 4 pisos, locales, escaleras, rampa, sótano y anexo. Al terminar, `StaticBatch` fusiona las mallas estáticas (ver §7).

### La trama (`trama/`)
Un guion de funciones `async` encadenadas: viaje en carro → puesto de control (`checkpointScene`) → decisión → `mallScene` (cinemática de entrada) → `exploreMall` (exploración libre con misiones) → final (`ending`). Los puntos de control del menú reanudan desde fases del guion.

### Las misiones (`trama/04_decision/06_misiones_del_refugio.js`)
- 7 misiones principales (La fiebre de Benja, Luz para el refugio, La otra voz, El osito de la nieta de Rosa, Cobijas para don Aurelio, Latas para el comedor, La carta de Mariela) y una opcional («Los del sótano»).
- Cada misión es un pequeño estado (`st.fever`, `st.power`…) más un inventario (`inv.*`); los NPC reaccionan según ese estado.
- **Guía de objetivo:** `guideTargets()` lista lo que toca hacer; `guideRows()` lo ordena por prioridad, distancia y piso. De ahí salen el texto «GUÍA» del HUD, los **puntos ◆ en pantalla** (con flecha en el borde si el objetivo está fuera de vista), los haces de luz sobre los objetos, el rombo sobre los NPC y los **◆ numerados del mapa**.
- Los puntos se prenden/apagan con **H** (teclado), el botón «PUNTOS» (pantalla táctil) o **Vista** (mando); la elección se guarda en el navegador.
- `prueba_misiones.js` recorre todas las misiones con un jugador automático y comprueba que se pueden terminar y que la guía aparece.

### El mapa (`trama/04_decision/08_mapa_del_mall.js`)
Mapa del mall por pisos (SVG): zoom, arrastre, pestañas por piso, tu posición, objetivo y marcas de misión.

## 6. Guardado de partida

Las partidas y los ajustes se guardan en `localStorage` del navegador (`refugio.saves.v1` y `refugio.settings.v1`). No hay servidor. Consecuencias:

- Si abres el juego desde otra dirección (otro puerto o `file://`), el navegador lo trata como otro sitio y **no verá** las partidas de la anterior.
- En el **.exe** el juego se sirve siempre desde `juego://app/`, así que el origen es estable y las partidas persisten entre ejecuciones (se guardan en la carpeta de datos de la aplicación del usuario).

## 7. Rendimiento

El cuello de botella es la **cantidad de llamadas de dibujo** (objetos), no los triángulos. Piezas clave:

- **`StaticBatch`** (`mundo/00_rendimiento/01_agrupar_estatico.js`): fusiona las mallas estáticas del mall por zona y material. Usa color por vértice para los materiales toon lisos, un atlas para los carteles y zonas más grandes para vidrios, carteles y bloques pequeños (opciones `toon2`, `cellT`, `atlasBig`, `mergeSmall`). Los objetos marcados `dyn` (se mueven o cambian) no se fusionan.
- **Recorte por distancia** (`mundo/07_cierre/…api.js`): cada 0,2 s esconde bloques más allá de la niebla (300 m en el mall) y los «detalles» pequeños pasados 150 m.
- **`lightpool.js`**: aunque la escena tenga ~175 luces puntuales, solo las 8 más cercanas son luces reales.
- **Distancia de dibujado** configurable en Ajustes (70 / 130 / 200 / 340 m) para la calle.
- Medición: `juego/docs/herramientas/medir_llamadas_mall.js` arma el mundo con three.js real (sin GPU) y estima las llamadas de dibujo en 300 vistas. Resultado de la optimización de la v205 a la v207: **p50 653 → 346, máximo 1409 → 644**.

## 8. Cómo funciona sin internet

Antes el juego pedía dos cosas a internet: three.js (a Cloudflare) y las tipografías (a Google Fonts). Desde la v208 **ya no hay ninguna petición externa**:

- `juego/vendor/three.min.js` (three.js r128) se carga localmente.
- Las fuentes (Lilita One, Anton, Oswald, Nunito) están en `juego/assets/fonts/` y se declaran con `@font-face` en `juego/css/refugio-oscuro.css`.
- El programa de escritorio (`electron/main.js`) además **cancela cualquier petición que no sea del propio juego**, de modo que aunque algún día se añadiera un enlace externo, no saldría a la red.

Se comprobó en un navegador de pruebas que la carga del menú y de todos los scripts del juego no hace ninguna petición externa y que las fuentes cargan desde los archivos locales.

## 9. Pruebas y herramientas (`juego/docs/herramientas/`)

Se ejecutan con Node (no necesitan navegador ni GPU). Varias requieren three.js: `npm i three@0.128.0` y `THREE_PATH=ruta/a/node_modules/three node juego/docs/herramientas/<prueba>.js`.

| Herramienta | Qué comprueba |
|---|---|
| `prueba_misiones.js` | Todas las misiones se pueden terminar; la guía aparece. |
| `prueba_agrupar_estatico.js` | `StaticBatch` produce lo mismo que la versión de referencia. |
| `prueba_mall_interior.js`, `prueba_mall_recorrible.js`, `prueba_anexo_*.js`… | Construcción y accesibilidad del mall, pisos, escaleras, locales. |
| `medir_llamadas_mall.js` | Llamadas de dibujo por vista (ver §7). |

Nota: `prueba_mall_recorrible.js` ya informaba «HAY FALLAS» antes de los últimos cambios (las mismas, antes y después); no están relacionadas con la optimización.

## 10. Jugar

| Forma | Pasos |
|---|---|
| **Programa .exe (Windows)** | Descargar el instalador o la versión portátil de *Releases* (o `salida-exe/`) y abrirlo. No necesita Python, navegador ni internet. |
| **Con Node/Electron** | `npm install` y `npm start`. |
| **En el navegador** | `cd juego && python -m http.server 8000` y abrir `http://localhost:8000` (o `juego/JUGAR_REFUGIO_YA.bat`). |

## 11. Construir el .exe

El programa de escritorio es una aplicación **Electron**: un Chromium + Node empaquetado junto con la carpeta `juego/`.

- `electron/main.js` registra un protocolo propio `juego://app/` que sirve los archivos de `juego/` (origen estable para las partidas), bloquea toda red externa, desactiva el menú, permite audio sin gesto previo y **F11** para pantalla completa.
- Variables útiles: `CIELO_ROJO_INICIO=capitulo2_directo.html` (arrancar directo en el capítulo 2), `CIELO_ROJO_PANTALLA_COMPLETA=1`, `CIELO_ROJO_DEV=1` (Ctrl+Mayús+I abre las herramientas de desarrollo).

### Opción A · GitHub Actions (recomendada)
1. Sube el repositorio a GitHub.
2. En la pestaña **Actions → Construir .exe → Run workflow**, o sube una etiqueta: `git tag v0.208.0 && git push --tags`.
3. Descarga el instalador (`Cielo-Rojo-3D-Instalador-….exe`) y la versión portátil (`Cielo-Rojo-3D-Portatil-….exe`) de los *artefactos* o de la *Release*.

### Opción B · En un Windows con Node 22
```
npm install
npm run exe:instalador     # instalador NSIS
npm run exe:portatil       # un solo .exe portátil
```
Los archivos quedan en `salida-exe/`.

### Opción C · Carpeta lista desde Linux/macOS
`npm run exe:carpeta` genera `salida-exe/Cielo Rojo 3D-win32-x64/` con `Cielo Rojo 3D.exe` (se comprime y se copia a cualquier Windows). Es lo que se usó para generar el paquete entregado con esta versión.

## 12. Cosas que conviene saber

- **Qué sí se verificó:** que el programa de escritorio abre el menú, carga todos los scripts del juego sin errores ni peticiones externas y guarda en `localStorage` con origen estable; que el paquete de Windows se genera; y las pruebas automáticas del §9.
- **Qué no se pudo verificar aquí:** ejecutar el `.exe` en un Windows real y jugar el capítulo completo con GPU (el entorno de trabajo no tenía ni Windows ni GPU). Conviene probar el .exe en un equipo Windows antes de repartirlo.
- El `.exe` no está firmado digitalmente: Windows SmartScreen puede mostrar un aviso la primera vez («Más información → Ejecutar de todas formas»).
- No se añadió una licencia: el menú indica «Todos los derechos reservados». Si quieres publicar el repositorio con otra licencia, añade un archivo `LICENSE`.
- Un **actualizador automático** (que descargue de GitHub los archivos nuevos del juego al abrir el programa) no está incluido: el `.exe` ya trae el juego completo, así que no necesita descargar nada para funcionar.
