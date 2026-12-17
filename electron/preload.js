// preload.js — el único puente entre el juego (sandbox, sin Node) y el programa de escritorio.
// Expone nada más dos funciones, de solo lectura, para el menú "Actualización".
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cieloRojo', {
  verificarActualizacion: () => ipcRenderer.invoke('cielo-rojo:verificar-actualizacion'),
  abrirLink: (url) => ipcRenderer.invoke('cielo-rojo:abrir-link', url),
});
