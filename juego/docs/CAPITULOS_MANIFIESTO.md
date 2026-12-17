# Manifiestos de capítulo (v141)

Antes el menú (`motor/menu/01_…`) tenía escritos a mano la lista de capítulos, las etiquetas de fase, los finales y el nombre de la página de cada capítulo.
Ahora cada capítulo lo declara en **su propia carpeta**, y `build.py` lo junta:

```
historias/<historia>/historia.json                 título, etiqueta, sinopsis, capitulos_pendientes, bloqueada, orden
historias/<historia>/<capitulo>/capitulo.json      manifiesto del capítulo (abajo)
        └── build.py ──►  dist/capitulos.js        window.REFUGIO_CAPS  (lo lee el menú)
        └── build.py ──►  index.html, capitulo2.html, …   (una página por capítulo, desde motor/pagina.tpl.html)
```

## Campos de `capitulo.json`
| Campo | Qué es |
|---|---|
| `n` | número del capítulo (único dentro de la historia) |
| `titulo`, `sub` | nombre y subtítulo que muestra el menú |
| `listo` | `false` = aparece como «próximamente» y no se genera página |
| `pagina` | archivo HTML del capítulo (por defecto `index.html` para el 1 y `capituloN.html` para el resto) |
| `titulo_pagina`, `titulo_intro` | `<title>` de la página y rótulo de la intro (opcionales; hay valores por defecto) |
| `intro` | `true` = la primera vez se reproduce la intro (hoy solo el cap. 1) |
| `reanuda_en_punto_de_control` | `true` = CONTINUAR retoma el punto guardado (`STORY_RESUME`; hoy solo el cap. 1) |
| `personajes_previos` | carpetas de capítulos cuyo `personajes/` se carga antes (el cap. 2 reutiliza la Sombra del cap. 1) |
| `fases` | `{ fase: "Etiqueta" }` — lo que muestra el ticket de la partida según `window.STORY_PHASE` |
| `orden_fases` | lista ordenada de fases para calcular el % si el capítulo no informa `window.STORY_PROGRESS` (0..1) |
| `completa_en_fase` | fase que marca el capítulo como completado (si no, se completa con el aviso «FIN DEL CAPÍTULO…») |
| `puntos_de_control` | `{ id: "Nombre" }` de los puntos que guarda `STORY_CP` |
| `finales` | `{ clave: "Texto" }` de cada final posible (`window.GAME.decision` trae la clave) |
| `fin.demora_ms` | espera antes de la pantalla de fin |
| `fin.permite_seguir` | muestra el botón de seguir jugando en la pantalla de fin |
| `fin.stats` | filas extra de la pantalla de fin: `{ etiqueta, valores: { clave: "Texto" }, otro: "Texto por defecto" }` |

## Reglas
- Para sumar un capítulo: carpeta nueva + `capitulo.json`. No se toca el motor ni el menú.
- Un JSON mal escrito hace que `build.py` termine con error (lo muestra `COMPILAR.bat`) y no genere `dist/capitulos.js`; el menú lo avisa en rojo.
- `python3 build.py && node docs/herramientas/prueba_capitulos.js` comprueba que los manifiestos, las páginas y el menú están de acuerdo.
