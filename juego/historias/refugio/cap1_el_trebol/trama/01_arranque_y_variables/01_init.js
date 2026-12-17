// ═══ CAP 1 · TRAMA · arranque_y_variables · 01/01 ═══ contiene: waitForGame, init, objective, toast, phone, phoneClose, phoneHome, phoneView ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// story.js — Introducción guiada y primer evento narrativo de REFUGIO YA.
(() => {
  const waitForGame = () => {
    if (!window.GAME || !window.GAME.player) return requestAnimationFrame(waitForGame);
    init(window.GAME);
  };

  function init(G) {
    const { player, npcs, world } = G;
    const objective = document.getElementById('objectiveText');
    const toast = document.getElementById('storyToast');
    const phone = document.getElementById('phone');
    const phoneClose = document.getElementById('phoneClose');
    const phoneHome = document.getElementById('phoneHome');
    const phoneView = document.getElementById('phoneView');
    const phoneBack = document.getElementById('phoneBack');
    const phoneTitle = document.getElementById('phoneTitle');
    const subtitle = document.getElementById('subtitle');
    const registerScreen = document.getElementById('registerScreen');
    const rosa = npcs.find(n => n.name === 'Doña Rosa');
    let phase = 'arrive';
    let toastTimer = 0;
    let alarmStarted = false;
    let phoneOpen = window.PHONE_IS_OPEN = false;
    Object.defineProperty(window, 'PHONE_REAL_OPEN', { get: () => phoneOpen, configurable: true });   // v61: true solo con el celu abierto (PHONE_IS_OPEN también bloquea caja/decisión/cinemáticas)
    let lastPhoneActivation = 0;
    let lastToast = '';
    let modal = null;           // 'register' mientras la pantalla de caja está abierta

    // Audio procedural: ambiente suave, notificación y alarma de emergencia.
    let audioCtx = null, ambienceStarted = false, alarmTimer = null;
