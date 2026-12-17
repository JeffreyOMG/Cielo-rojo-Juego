// ═══ CAP 2 · PERSONAJES · 01/01 ═══ contiene: Characters.spawn (gente del refugio) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
// En el capítulo 2 no hay personal del súper. Se REUTILIZA la clase `Characters` del capítulo 1 (la página carga ese archivo antes):
//   · Characters.makeShadow(scene, lista, x, z) → la Sombra de siempre (la trama la usa en la avenida)
//   · Characters.spawn → se reemplaza acá: solo crea a la gente del refugio de la plaza, parada en la puerta mirando hacia la avenida (+X).
Characters.spawn = function (scene) {
  const list = [];
  const Z = LAYOUT2.z0, X = LAYOUT2.refugeX + 7;
  const add = (o) => { const n = new NPC(scene, Object.assign({ yaw: Math.PI / 2, expr: 'neutral' }, o)); n.frozen = true; list.push(n); return n; };   // frozen: no se ocultan por distancia
  add({ name: 'Soldado', x: X, z: Z - 4.6, shirt: 0x4a5a3a, pants: 0x2d3526, skin: 0xc68a5c, hair: 'short', hairColor: 0x1a1410 });
  add({ name: 'Soldado ', x: X, z: Z + 4.6, shirt: 0x4a5a3a, pants: 0x2d3526, skin: 0xe0a074, hair: 'short', hairColor: 0x3a2a1a });
  add({ name: 'Voluntaria', x: X - 1, z: Z - 1.4, shirt: 0xe0702a, pants: 0x2b3a67, skin: 0xb9805a, hair: 'ponytail', hairColor: 0x2a1c12, skirt: undefined });
  add({ name: 'Voluntario', x: X - 1, z: Z + 1.6, shirt: 0xe0702a, pants: 0x3a3f4c, skin: 0xd9a07a, hair: 'bald', hairColor: 0x8a8a8a, mustache: true, mustacheColor: 0x9a9a9a });
  add({ name: 'Sobreviviente', x: X + 4, z: Z - 7.5, shirt: 0x8b4fc7, pants: 0x3a3a48, skin: 0xf0b090, hair: 'long', hairColor: 0x4a2f20, yaw: Math.PI / 2 + 0.3 });
  add({ name: 'Sobreviviente ', x: X + 5, z: Z + 8.5, shirt: 0x2f6fd6, pants: 0x444b57, skin: 0xc68a5c, hair: 'short', hairColor: 0x111111, yaw: Math.PI / 2 - 0.3 });
  return { list };
};
