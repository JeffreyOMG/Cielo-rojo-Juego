# Cielo Rojo 3D · REFUGIO YA

Juego 3D de supervivencia en primera persona hecho con **Three.js r128**.
Incluye el capítulo 1 «El Trébol» y el capítulo 2 «La Plaza» (viaje, puesto de control, mall-refugio de 4 pisos con misiones y final).

## Descargar y jugar

1. Entra a la pestaña **[Releases](../../releases)** de este repositorio.
2. Descarga **`Cielo-Rojo-3D-Instalador-x.x.x.exe`** (el de arriba del todo, el más nuevo).
3. Ábrelo: te instala el juego, crea un acceso directo y queda como cualquier otro
   programa de tu PC (desinstalador incluido). Al terminar, se abre solo.

No necesita internet, Python ni nada más instalado. Si tu PC es modesta o tu internet es
lento, en vez del de arriba descarga el que dice **Lite** (mismo juego, sin los audios de
voz — los subtítulos se ven igual, pesa menos).

Dentro del juego, en **Ajustes → Juego → Buscar actualización** podés comprobar si ya salió
una versión más nueva (abre la página de descarga sola si la hay). El juego en sí sigue
sin usar internet para nada más.

**F11** = pantalla completa. **H** prende/apaga los puntos de misión (en mando: botón *Vista*). **M** abre el mapa del mall.

## Construir el .exe (cerrado y ofuscado, Normal + Lite)

- **GitHub Actions:** pestaña *Actions → Construir .exe → Run workflow* (o sube una etiqueta `v*`). Genera las 4 variantes (Normal/Lite × Instalador/Portátil) y las adjunta a la Release.
- **En Windows, a mano:** `npm install` → `npm run exe:protegido` (ambas variantes; salida en `salida-exe/`). Este paso ofusca el código propio solo dentro del `.exe` y restaura la carpeta de trabajo al terminar.

## Modificar el juego

El código está dividido en fragmentos pequeños en `juego/historias/` y `juego/motor/`. Tras editar, ejecuta `python juego/build.py` (une los fragmentos en `juego/dist/`, regenera las páginas y revisa la sintaxis). Más detalle en **[docs/COMO_FUNCIONA.md](docs/COMO_FUNCIONA.md)**.

## Estructura

```
juego/      el juego (HTML, JS, CSS, audio, three.js y fuentes incluidos)
electron/   programa de escritorio (.exe)
docs/       documentación (COMO_FUNCIONA.md)
.github/    construcción automática del .exe
```

## Estado y licencia

Versión del juego: ver `juego/version.txt`. El menú indica «© REFUGIO YA. Todos los derechos reservados.»; no se incluye archivo de licencia. Si publicas el repositorio, añade el `LICENSE` que prefieras.
