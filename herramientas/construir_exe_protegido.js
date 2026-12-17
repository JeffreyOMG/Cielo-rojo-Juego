// construir_exe_protegido.js
// Orquesta todo el empaquetado "cerrado":
//   1) arma dist/ desde las piezas (build.py)         -> por si no estaba armado
//   2) ofusca juego/dist y juego/motor (código propio)
//   3) genera el/los .exe con electron-builder (normal, lite, o ambas)
//   4) RESTAURA el código original, pase lo que pase (incluso si algo falla)
// Así el repo de GitHub y tu carpeta de trabajo se quedan siempre con el código legible;
// solo el .exe que sale en salida-exe/ lleva el código ofuscado.
//
// Uso:  node herramientas/construir_exe_protegido.js [normal|lite|ambas]   (por defecto: ambas)
const { execSync } = require('child_process');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const VARIANTE = process.argv[2] || 'ambas';
function correr(cmd) { execSync(cmd, { stdio: 'inherit', cwd: RAIZ }); }

try {
  console.log('--- 1) Armando dist/ (build.py) ---');
  try { correr('python3 juego/build.py'); } catch (e) { try { correr('python juego/build.py'); } catch (e2) { console.warn('No pude correr build.py (¿no hay Python en este runner? sigo con el dist/ ya commiteado)'); } }

  console.log('--- 2) Ofuscando código propio ---');
  correr('node herramientas/ofuscar_para_exe.js ofuscar');

  if (VARIANTE === 'normal' || VARIANTE === 'ambas') {
    console.log('--- 3) Empaquetando .exe NORMAL (instalador + portátil) ---');
    correr('npx electron-builder --win nsis portable --publish never');
  }
  if (VARIANTE === 'lite' || VARIANTE === 'ambas') {
    console.log('--- 3b) Empaquetando .exe LITE (sin voces, instalador + portátil) ---');
    correr('npx electron-builder --win nsis portable --publish never --config build-lite.json');
  }

  console.log('--- Listo: revisa la carpeta salida-exe/ ---');
} finally {
  console.log('--- 4) Restaurando código original (sin ofuscar) en el proyecto ---');
  try { correr('node herramientas/ofuscar_para_exe.js restaurar'); } catch (e) { console.error('¡Ojo! No se pudo restaurar automáticamente. Corre a mano: node herramientas/ofuscar_para_exe.js restaurar'); }
}
