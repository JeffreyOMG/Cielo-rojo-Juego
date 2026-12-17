// ofuscar_para_exe.js
// Ofusca el código PROPIO del juego (juego/dist/*.js y juego/motor/*.js) justo antes de
// meterlo en el .exe, y lo deja como estaba apenas termina el empaquetado.
// No toca juego/vendor/three.min.js (es una librería de terceros, no hace falta ni conviene tocarla).
//
// Uso:
//   node herramientas/ofuscar_para_exe.js ofuscar    -> hace backup y ofusca en el sitio
//   node herramientas/ofuscar_para_exe.js restaurar  -> devuelve los archivos originales desde el backup
const fs = require('fs');
const path = require('path');
const JavaScriptObfuscator = require('javascript-obfuscator');

const RAIZ = path.join(__dirname, '..');
const CARPETAS = [path.join(RAIZ, 'juego', 'dist'), path.join(RAIZ, 'juego', 'motor')];
const BACKUP = path.join(RAIZ, '.ofuscado_backup');

const OPCIONES = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.75,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.4,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 1,
  splitStrings: true,
  splitStringsChunkLength: 8,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,          // ojo: las funciones se llaman entre archivos por nombre global; no renombrar globals
  selfDefending: true,           // si alguien reformatea el archivo, deja de funcionar
  debugProtection: true,         // dificulta abrir las devtools sobre este código
  disableConsoleOutput: true,
  numbersToExpressions: true,
  transformObjectKeys: false,     // false: el motor usa objetos con claves por nombre (JSON de capítulos, etc.)
  unicodeEscapeSequence: false,
};

function listarJs(carpeta) {
  if (!fs.existsSync(carpeta)) return [];
  return fs.readdirSync(carpeta).filter(f => f.endsWith('.js')).map(f => path.join(carpeta, f));
}

function rutaBackup(archivo) {
  const rel = path.relative(RAIZ, archivo);
  return path.join(BACKUP, rel);
}

function ofuscar() {
  if (fs.existsSync(BACKUP)) { console.error('Ya hay un backup sin restaurar (.ofuscado_backup). Corre "restaurar" primero.'); process.exit(1); }
  let total = 0;
  for (const carpeta of CARPETAS) {
    for (const archivo of listarJs(carpeta)) {
      const destBackup = rutaBackup(archivo);
      fs.mkdirSync(path.dirname(destBackup), { recursive: true });
      fs.copyFileSync(archivo, destBackup);                       // 1) guarda el original intacto
      const original = fs.readFileSync(archivo, 'utf8');
      const ofuscado = JavaScriptObfuscator.obfuscate(original, OPCIONES).getObfuscatedCode();
      fs.writeFileSync(archivo, ofuscado, 'utf8');                 // 2) sobreescribe con la versión cerrada
      total++;
    }
  }
  console.log(`Ofuscados ${total} archivo(s). Original respaldado en .ofuscado_backup/`);
}

function restaurar() {
  if (!fs.existsSync(BACKUP)) { console.log('No hay nada que restaurar.'); return; }
  let total = 0;
  for (const carpeta of CARPETAS) {
    for (const archivo of listarJs(carpeta)) {
      const origenBackup = rutaBackup(archivo);
      if (fs.existsSync(origenBackup)) { fs.copyFileSync(origenBackup, archivo); total++; }
    }
  }
  fs.rmSync(BACKUP, { recursive: true, force: true });
  console.log(`Restaurados ${total} archivo(s) originales. Carpeta de respaldo borrada.`);
}

const accion = process.argv[2];
if (accion === 'ofuscar') ofuscar();
else if (accion === 'restaurar') restaurar();
else { console.error('Uso: node ofuscar_para_exe.js ofuscar|restaurar'); process.exit(1); }
