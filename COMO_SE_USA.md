# Cómo se usa — Cielo Rojo 3D / REFUGIO YA

## Para jugar (alguien que solo quiere jugar, sin tocar código)

1. Entra a la pestaña **Releases** del repositorio en GitHub.
2. Descarga **uno** de estos 4 archivos `.exe` (están todos en la misma Release):

| Archivo | Qué es |
|---|---|
| `Cielo-Rojo-3D-Instalador-x.x.x.exe` | **Normal**, con voces. Se instala como cualquier programa de Windows (icono, acceso directo, desinstalador). Recomendado. |
| `Cielo-Rojo-3D-Portatil-x.x.x.exe` | **Normal**, con voces. No se instala: se abre directo, se puede llevar en un USB. |
| `Cielo-Rojo-3D-Lite-Instalador-x.x.x.exe` | **Lite**, sin los audios de voz (pesa menos, descarga más rápida). Los subtítulos se ven igual. |
| `Cielo-Rojo-3D-Lite-Portatil-x.x.x.exe` | **Lite** portátil (sin instalar). |

3. Lo abre y juega. No necesita internet, Python, ni nada más instalado.

## Para ti (dueño del proyecto): compilar el .exe en tu PC

```
INSTALAR_DEPENDENCIAS.bat      (una sola vez)
npm run exe:protegido          (genera las 4 variantes de una vez, en salida-exe\)
```

O una sola variante:
```
npm run exe:protegido:normal
npm run exe:protegido:lite
```

Este paso **ofusca** (cierra) tu código propio solo dentro del `.exe` y después
lo deja tal cual estaba en tu carpeta — tu código fuente nunca cambia.

## Para publicar (subir a GitHub y que construya el .exe solo)

Corre `PUBLICAR_GITHUB.bat` en tu PC (ese archivo no se sube al repositorio, queda solo en tu PC).

## Versión

- Versión del **juego** (la que se ve en el menú del juego): archivo `juego/version.txt` — actualmente **208**.
- Versión del **paquete/instalador**: campo `version` de `package.json` — actualmente **0.208.0**.
- Historial completo de qué cambió en cada versión del juego: **[CHANGELOG.md](CHANGELOG.md)**.

Para sacar una versión nueva: sube el número en `juego/version.txt` y en `package.json`
(mantenlos iguales, ej. juego v209 → package.json "0.209.0"), y cuando publiques en GitHub
pon la etiqueta `v0.209.0` (ver guía de abajo) — así cada Release queda ligada a su versión.
