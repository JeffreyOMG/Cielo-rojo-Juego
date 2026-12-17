// ═══ CAP 1 · PERSONAJES · 01/03 ═══ contiene: Characters, spawn, list, add, rosa ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
const Characters = (() => {
  function spawn(scene) {
    const list = [];
    const add = (o) => { const n = new NPC(scene, o); list.push(n); return n; };

    // Clienta de la caja 3 (la de la referencia)
    const rosa = add({
      name: 'Doña Rosa', x: 3.2, z: -6.2, yaw: Math.PI * 0.8, scale: 0.93, turn: true, expr: 'worried',
      skin: 0xf0b090, shirt: 0x8b4fc7, skirt: 0x6b6b78, hair: 'bun', hairColor: 0xf4f4f4, bigNose: true, sub: '#e6d3ff',
      lines: ['Querido, ¿esta yerba no estaba en oferta?', 'Mirá que yo vengo todos los días, ¿eh?', 'Ay, qué barbaridad cómo suben los precios.'],
    });
    // Clientes de la fila de la caja 3
    add({
      name: 'Don Ramón', x: -5.2, z: -4.2, yaw: Math.PI * 0.3, turn: true, skin: 0xd9a07a, shirt: 0x8a6a3a, pants: 0x3a3a48,
      hair: 'bald', hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0x9a9a9a, carry: 'basket', sub: '#ffe0b3',
      lines: ['¿Falta mucho, señora?', 'Se está haciendo tarde, che.'],
    });
    // Cajeros
    add({
      name: 'Lucho', x: -7.5, z: 1.9, yaw: Math.PI, expr: 'happy', skin: 0xd9a07a, shortSleeves: true, badge: 'LUCHO',
      shirt: 0x1f8f4e, pants: 0x2b3a67, hair: 'short', hairColor: 0x2a1c12, sub: '#c9f7d6',
      lines: ['Fede, ¿me cubrís diez minutos?', 'Hoy está tranquilo el día, ¿no?', 'Che, ¿viste el cielo? Qué raro…'],
    });
    add({
      name: 'Marta', x: 7.5, z: 1.9, yaw: Math.PI, skin: 0xc68a5c, shirt: 0x1f8f4e, shortSleeves: true, badge: 'MARTA',
      skirt: 0x2b3a67, hair: 'ponytail', hairColor: 0x4a2f20, blush: true, sub: '#c9f7d6',
      lines: ['Buen día, Fede.', 'Si necesitás bolsas, hay en el cajón.', 'Hoy me duele la espalda de tanto escanear.'],
    });
    // Clientes en fila (cajas 1 y 2)
    add({
      name: 'Julián', x: -7.5, z: -1.5, yaw: 0, turn: true, expr: 'neutral', skin: 0xf0b090,
      shirt: 0x2f6fd6, pants: 0x1f2a44, hair: 'flat', hairColor: 0x111111, sub: '#cfe6ff',
      lines: ['Estoy apurado, ¿falta mucho?', 'Solo llevo esto, lo prometo.'],
    });
    add({
      name: 'Tomás', x: -7.5, z: -2.9, yaw: 0, turn: true, skin: 0xe0a074, shirt: 0x444b57, pants: 0x1a1a1a,
      hair: 'beanie', capColor: 0xd94a4a, glasses: true, carry: 'bag', sub: '#ffd0d0',
      lines: ['Qué fila, ¿no?', 'Yo solo vine por una gaseosa.'],
    });
    add({
      name: 'Brenda', x: 7.5, z: -1.5, yaw: 0, turn: true, expr: 'happy', skin: 0xb9805a, blush: true,
      shirt: 0xd94a4a, pants: 0x3a3a48, hair: 'curly', hairColor: 0x4a2a14, sub: '#ffd0d0',
      lines: ['¿Aceptan tarjeta? Por las dudas.', 'Qué lindo día para hacer las compras.'],
    });
    add({
      name: 'Camila', x: 7.5, z: -2.9, yaw: 0, turn: true, expr: 'happy', skin: 0xf0b090, blush: true,
      shirt: 0xf2c230, skirt: 0x2f6fd6, hair: 'long', hairColor: 0xb5651d, carry: 'bag', sub: '#fff1a8',
      lines: ['Me olvidé la billetera… ¡ah, no, acá está!', '¿Tienen bolsas de tela?'],
    });
    // Don Héctor: recorre el pasillo de las góndolas
    add({
      name: 'Don Héctor', x: -5, z: 6.9, yaw: Math.PI / 2, scale: 0.97, speed: 0.8, skin: 0xe8b898,
      shirt: 0x8a8f98, pants: 0x4a4a55, hair: 'cap', capColor: 0x2f6fd6, hairColor: 0xcfcfcf, mustache: true, mustacheColor: 0xbdbdbd,
      path: [[-8, 6.9], [8, 6.9]], sub: '#cfe6ff',
      lines: ['Estoy buscando yerba, ¿sabés dónde está?', 'Mi madre vive acá cerca, ¿sabés?', 'Los jóvenes de hoy, siempre apurados.'],
    });
    // Mamá con carrito en el mismo pasillo (en sentido contrario)
    add({
      name: 'Valeria', x: 8, z: 6.1, yaw: -Math.PI / 2, speed: 0.9, expr: 'happy', skin: 0xc68a5c, blush: true,
      shirt: 0x39c5bb, pants: 0x3a3a48, hair: 'ponytail', hairColor: 0x2a1c12, carry: 'cart',
      path: [[8, 6.1], [-8, 6.1]], sub: '#c9f7d6',
      lines: ['Permiso, que paso con el carrito.', '¿Viste el pan recién hecho?'],
    });
    // Reponedor con una caja
    add({
      name: 'Nico', x: -8, z: 3.2, yaw: Math.PI / 2, speed: 0.9, skin: 0xe0a074, shortSleeves: true,
      shirt: 0x1f8f4e, pants: 0x2b3a67, hair: 'cap', capColor: 0x1f8f4e, hairColor: 0x2a1c12, carry: 'box',
      path: [[-8, 3.2], [-3, 3.2]], sub: '#c9f7d6',
      lines: ['Permiso, che, que paso con las cajas.', 'Tengo que reponer las góndolas.', 'No te choques con las cajas, Fede.'],
    });
    // Cliente mirando el estante de bebidas
    add({
      name: 'Tito', x: 3.9, z: 9.25, yaw: 0, skin: 0xf0b090, shirt: 0xe8a33d, pants: 0x2b3a67,
      hair: 'short', hairColor: 0x6b3f1d, glasses: true, sub: '#fff1a8',
      lines: ['A ver si encuentro algo en oferta…', '¿Cuánto cuesta esto? No tiene precio…'],
    });
    // Doña Elba eligiendo frutas
    add({
      name: 'Doña Elba', x: 8.3, z: -5.4, yaw: Math.PI / 2, scale: 0.92, skin: 0xe8b898, shirt: 0xd94a8a,
      skirt: 0x4a4a55, hair: 'bun', hairColor: 0xdcdcdc, glasses: true, carry: 'basket', sub: '#ffd0d0',
      lines: ['¿Estas manzanas están frescas?', 'Antes todo era más barato, querido.'],
    });
    // Fiambrera detrás del mostrador (mira hacia los clientes, eje +X)
    add({
      name: 'Doña Carmen', x: -11.4, z: 6.2, yaw: Math.PI / 2, scale: 0.88, turn: true, expr: 'happy', skin: 0xd9a07a,
      shirt: 0xffffff, apron: 0xffffff, hair: 'chef', hairColor: 0x4a2f20, blush: true, sub: '#ffe0b3',
      lines: ['¿Le corto fiambre fresco?', 'Hoy hay jamón cocido de oferta.', 'Un cuarto de queso, ¿sí?'],
    });
    // Guardia de seguridad en la entrada
    add({
      name: 'Guardia Pérez', x: 3.2, z: -8.3, yaw: Math.PI, turn: true, scale: 1.03, skin: 0xd9a07a, build: 1.12, badge: 'SEGURIDAD',
      shirt: 0x1d2a4d, pants: 0x14192b, hair: 'guard', capColor: 0x1d2a4d, hairColor: 0x1a1a1a, mustache: true, tie: 0x111111,
      sub: '#cfe6ff',
      lines: ['Cualquier cosa me avisa, joven.', 'Todo tranquilo por acá.', 'Qué cielo más raro, ¿no?'],
    });
