// Cielo Rojo 3D · programa de escritorio (Electron)
// Abre el juego (carpeta ../juego) en una ventana propia, SIN internet: sirve los archivos con un protocolo local (juego://app/)
// y bloquea cualquier petición a otro sitio (nada de Google ni CDN). Las partidas se guardan en la carpeta de datos del usuario.
const { app, BrowserWindow, protocol, session, Menu, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const RAIZ = path.join(__dirname, '..', 'juego');
const ESQUEMA = 'juego';
const INICIO = process.env.CIELO_ROJO_INICIO || 'index.html';   // CIELO_ROJO_INICIO=capitulo2_directo.html salta al capítulo 2
const REPO_GITHUB = 'JeffreyOMG/Cielo-rojo-Juego-';              // dueño/nombre del repositorio, para "Buscar actualización"

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
};

// El esquema tiene que registrarse ANTES de que la app esté lista: «standard + secure» da un origen estable (juego://app) y por eso las partidas guardadas no se pierden entre ejecuciones.
protocol.registerSchemesAsPrivileged([{ scheme: ESQUEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

function servir(solicitud) {
  try {
    const url = new URL(solicitud.url);
    let ruta = decodeURIComponent(url.pathname);
    if (ruta === '/' || ruta === '') ruta = '/' + INICIO;
    const archivo = path.normalize(path.join(RAIZ, ruta));
    if (!archivo.startsWith(RAIZ)) return new Response('Prohibido', { status: 403 });          // nada fuera de la carpeta del juego
    if (!fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) return new Response('No encontrado', { status: 404 });
    const cuerpo = fs.readFileSync(archivo);
    return new Response(cuerpo, { status: 200, headers: { 'content-type': MIME[path.extname(archivo).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' } });
  } catch (e) {
    return new Response('Error: ' + e.message, { status: 500 });
  }
}

// "v0.209.0" -> [0,209,0], para comparar versiones número a número (no como texto)
function partesVersion(v) {
  return String(v || '0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
}
function esMasNueva(a, b) {                       // ¿a > b?
  const pa = partesVersion(a), pb = partesVersion(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}

// Consulta la última Release publicada en GitHub (lo hace el proceso principal con Node, no la ventana
// del juego: la ventana sigue sin ningún acceso a internet). Si no hay internet o falla, avisa sin reventar.
ipcMain.handle('cielo-rojo:verificar-actualizacion', async () => {
  const actual = app.getVersion();
  try {
    const resp = await fetch(`https://api.github.com/repos/${REPO_GITHUB}/releases/latest`, {
      headers: { 'User-Agent': 'CieloRojo3D-Actualizador', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return { ok: false, actual, error: 'sin_release' };
    const datos = await resp.json();
    const ultima = datos.tag_name || '0';
    return { ok: true, actual, ultima, hayNueva: esMasNueva(ultima, actual), url: datos.html_url || `https://github.com/${REPO_GITHUB}/releases/latest` };
  } catch (e) {
    return { ok: false, actual, error: 'sin_internet' };
  }
});
ipcMain.handle('cielo-rojo:abrir-link', async (_ev, url) => {
  if (typeof url === 'string' && /^https:\/\/github\.com\//.test(url)) shell.openExternal(url);   // solo enlaces a github.com, nunca a otro sitio
});

function crearVentana() {
  const ventana = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 450, backgroundColor: '#0b0306', title: 'Cielo Rojo 3D', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  Menu.setApplicationMenu(null);
  ventana.once('ready-to-show', () => { ventana.show(); if (process.env.CIELO_ROJO_PANTALLA_COMPLETA === '1') ventana.setFullScreen(true); });
  // F11 = pantalla completa · Ctrl+Shift+I solo con CIELO_ROJO_DEV=1
  ventana.webContents.on('before-input-event', (ev, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { ventana.setFullScreen(!ventana.isFullScreen()); ev.preventDefault(); }
    if (process.env.CIELO_ROJO_DEV === '1' && input.control && input.shift && input.key.toLowerCase() === 'i') ventana.webContents.toggleDevTools();
  });
  // el juego nunca navega ni abre ventanas hacia fuera
  ventana.webContents.on('will-navigate', (ev, destino) => { if (!destino.startsWith(ESQUEMA + '://')) ev.preventDefault(); });
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.loadURL(ESQUEMA + '://app/' + INICIO);
  return ventana;
}

app.whenReady().then(() => {
  protocol.handle(ESQUEMA, servir);
  // sin internet «por diseño»: se cancela todo lo que no sea del propio juego
  session.defaultSession.webRequest.onBeforeRequest((detalle, devolver) => {
    const u = detalle.url;
    devolver({ cancel: !(u.startsWith(ESQUEMA + '://') || u.startsWith('devtools://') || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('file://')) });
  });
  crearVentana();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana(); });
});
app.on('window-all-closed', () => { app.quit(); });
