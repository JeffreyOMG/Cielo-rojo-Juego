// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 19) ═══ contiene: nxCine (v177 · PARTE 6 del anexo: cine «CINE PLAZA» al sur del pasillo sur: fachada con marquesina y entrada de 14 m, lobby de 36 × 13,7 m con boletería de 3 ventanillas, cartelera, dulcería y control de boletos (puerta de 3 m con cintas), pasillo de salas de 68 × 6 m, 2 baños señalizados y las 8 salas escalonadas) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v177 · PARTE 6 del ANEXO. Coordenadas relativas al centro de la rotonda: (u, v) = (x − cx, z − cz).
    //  · Fachada (v = −50,3, la pared exterior sur): entrada de 14 m (u 10…24) con marquesina y carteles de estreno; el resto de la pared es la fachada (u 0…10 y 24…35) y la pared exterior de siempre (u 35…50,3).
    //  · Lobby u 0…36, v −50,3 … −64: boletería (pared oeste, 3 ventanillas + 8 carteles de cartelera), dulcería (pared este) y la puerta del CONTROL DE BOLETOS en v = −64 (u 16,5…19,5): es la única forma de pasar a las salas.
    //  · Pasillo de salas: u 0…68, v −64 … −70. Al norte: el control (u 0…36), 2 baños (u 38…45,2 y 45,7…52,7; puerta de 2,6 m al pasillo) y pared. Al sur: las 8 salas de 8,5 m (u = 8,5·i), cada una con su puerta de 1,6 m en el extremo oeste (20_anexo_cine_salas.js).
    // ============================================================
    function nxCine(T) {
      const A = ANEXO, cx = A.cx, cz = A.cz, e = A.circuito.e, HT = 7.2, WC = 0xd9cdb8;
      A.cine = { salas: [], banos: [], lobby: [cx, cx + 36, cz - 64, cz - e], pasillo: [cx, cx + 68, cz - 70, cz - 64], boleteria: [], dulceria: null, control: null };
      const TIT = ['LA ÚLTIMA FUNCIÓN', 'NOCHE DE COMETAS', 'EL FARO', 'ASTRO PATRULLA', 'ECOS DEL MERCADO', 'DETECTIVE LUNA', 'COSTA DORADA', 'VIAJE AL CENTRO'], COL = ['#7a1f1f', '#1f2a5a', '#2a4a3a', '#1f4f7a', '#5a3a1f', '#3a2a4a', '#8a5a1a', '#1f5f6a'];
      // ---- fachada y marquesina ----
      T.wall(cx, cz - e, cx + 10, cz - e, HT, 0.5, WC); T.wall(cx + 24, cz - e, cx + 35, cz - e, HT, 0.5, WC);
      T.box(14.6, 1.2, 0.6, 0x14161a, cx + 17, 6.6, cz - e); T.sign('CINE PLAZA', 13, 1.6, '#8a1f1f', cx + 17, 5.4, cz - e + 0.4, 0);
      [2, 5, 8].forEach((u, k) => T.sign(TIT[k], 2.2, 3.0, COL[k], cx + u, 3.0, cz - e + 0.3, 0)); [26.5, 29.5, 32.5].forEach((u, k) => T.sign(TIT[k + 3], 2.2, 3.0, COL[k + 3], cx + u, 3.0, cz - e + 0.3, 0));
      // ---- lobby: paredes, piso con alfombra al control, techo y luces ----
      T.wall(cx, cz - e, cx, cz - 64, HT, 0.5, WC); T.wall(cx + 36, cz - e, cx + 36, cz - 64, HT, 0.5, WC);
      T.box(36, 0.04, 13.7, 0xd8d0c0, cx + 18, 0.04, cz - 57.15); T.box(3.6, 0.06, 13.7, 0x8a1f1f, cx + 18, 0.07, cz - 57.15);
      T.box(36.6, 0.3, 14.2, 0xf2efe6, cx + 18, HT + 0.15, cz - 57.15);
      [-53, -57, -61].forEach((v) => [5, 12, 18, 24, 31].forEach((u) => T.put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 1.2), T.basic(0xfff1c8, { fog: false })), cx + u, HT - 0.1, cz + v)));
      // boletería (pared oeste): mostrador, ventanillas con vidrio, letreros, vendedores y 8 carteles de cartelera
      T.box(0.9, 1.1, 8.5, 0x14161a, cx + 2.2, 0.55, cz - 56.5, { solid: true }); T.box(1.1, 0.06, 8.7, 0xe8dcc8, cx + 2.2, 1.13, cz - 56.5);
      [-54, -56.5, -59].forEach((v, k) => { T.put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 1.6), T.glass(0.3)), cx + 1.8, 1.65, cz + v); T.sign('TAQUILLA ' + (k + 1), 1.8, 0.5, '#8a1f1f', cx + 2.0, 2.9, cz + v, Math.PI / 2); });
      TIT.forEach((t, k) => T.sign(t, 1.6, 2.2, COL[k], cx + 0.3, 4.6, cz - 51.4 - 1.55 * k, Math.PI / 2));
      [[1.0, -54], [1.0, -59]].forEach((q, k) => T.npc({ name: 'Boletera', label: 'BOLETERA', yaw: Math.PI / 2, lines: [['Hoy todas las funciones están vacías.', 'Si querés una entrada, es gratis: nadie cobra ya.'], ['La cartelera la cambio por costumbre.', 'La sala que prefieras, elegí tranquilo.']][k] }, cx + q[0], cz + q[1]));
      A.cine.boleteria = [[cx + 3.4, cz - 54], [cx + 3.4, cz - 56.5], [cx + 3.4, cz - 59]];
      // dulcería (pared este): mostrador, canchita, vitrinas, menú y vendedores
      T.box(1.0, 1.1, 9, 0x6a1f1f, cx + 33.8, 0.55, cz - 57, { solid: true }); T.box(1.2, 0.06, 9.2, 0xe8dcc8, cx + 33.8, 1.13, cz - 57);
      [-54, -60].forEach((v) => { T.box(0.8, 1.6, 0.8, 0xf2c230, cx + 35.2, 0.8, cz + v, { solid: true }); T.put(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), T.glass(0.35)), cx + 35.2, 2.05, cz + v); });
      T.sign('CANCHITA · BEBIDAS · COMBOS', 6, 0.9, '#14161a', cx + 35.85, 3.9, cz - 57, -Math.PI / 2); T.sign('DULCERÍA', 4, 0.8, '#d9482b', cx + 33.2, 3.5, cz - 57, -Math.PI / 2);
      [[35.1, -55.5], [35.1, -58.5]].forEach((q, k) => T.npc({ name: 'Vendedor de dulcería', label: 'DULCERÍA', yaw: -Math.PI / 2, lines: [['Canchita recién hecha, aunque no venga nadie.', 'Llevate un combo, que se pierde si no.'], ['Esto huele a cine desde hace años.', 'Todavía tengo gaseosas heladas.']][k] }, cx + q[0], cz + q[1]));
      A.cine.dulceria = [cx + 31.9, cz - 57];
      // control de boletos: pared con la puerta de 3 m, cintas que forman la fila y el acomodador
      T.wall(cx, cz - 64, cx + 16.5, cz - 64, HT, 0.4, WC); T.wall(cx + 19.5, cz - 64, cx + 36, cz - 64, HT, 0.4, WC);
      T.box(0.7, 1.1, 0.7, 0x14161a, cx + 15.4, 0.55, cz - 63.2, { solid: true }); T.sign('CONTROL DE BOLETOS · SALAS 1 A 8', 6, 0.8, '#14161a', cx + 18, 4.4, cz - 63.7, 0);
      [16.0, 20.0].forEach((u) => { for (let k = 0; k < 4; k++) T.box(0.08, 1.0, 0.08, 0xb9bec4, cx + u, 0.5, cz - 62 + k * 2); T.box(0.03, 0.03, 6.0, 0x8a1f1f, cx + u, 0.9, cz - 59); });
      T.npc({ name: 'Acomodador', label: 'ACOMODADOR', yaw: 0, shirt: 0x1f2a5a, lines: [['Las funciones empezaron hace rato.', 'Pasá, que ya cortaron los boletos.'], ['Sala 1 a 8, siempre vacías.', 'Si te quedás dormido, no pasa nada.']][0] }, cx + 14.5, cz - 62.8);
      A.cine.control = { door: [cx + 18, cz - 64], before: [cx + 18, cz - 61], after: [cx + 18, cz - 66.5] };
      // ---- pasillo de salas: piso, techo, extremos, pared norte (baños y pared) y luces ----
      T.box(68, 0.04, 6, 0xcfc8b8, cx + 34, 0.04, cz - 67); T.box(68.6, 0.3, 6.6, 0xf2efe6, cx + 34, HT + 0.15, cz - 67);
      T.wall(cx, cz - 64, cx, cz - 70, HT, 0.5, WC); T.wall(cx + 68, cz - 64, cx + 68, cz - 70, HT, 0.5, WC);
      T.wall(cx + 36, cz - 64, cx + 38, cz - 64, HT, 0.4, WC); T.wall(cx + 52.7, cz - 64, cx + 68, cz - 64, HT, 0.4, WC);
      for (let u = 4; u < 68; u += 8) T.put(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 1.0), T.basic(0xfff1c8, { fog: false })), cx + u, HT - 0.1, cz - 67);
      T.sign('SALAS 1 A 8  ▸', 4, 0.7, '#8a1f1f', cx + 22, 5.0, cz - 64.3, Math.PI);
      nxBano(T, 41.6, 7.2, 7.0, 'H', -64, A.cine.banos); nxBano(T, 49.2, 7.0, 7.0, 'M', -64, A.cine.banos);
      // ---- las 8 salas ----
      TIT.forEach((t, i) => nxSala(T, { i, u0: 8.5 * i, w: 8.5, title: t, col: COL[i] }));
      A.stats.cine = 1;
    }
