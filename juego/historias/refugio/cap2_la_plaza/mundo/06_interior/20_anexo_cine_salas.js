// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 20) ═══ contiene: nxSala (v177 · PARTE 6 del anexo: una sala de cine de 8,5 × 20 m con 12 filas escalonadas (cada fila 0,25 m más alta; la última se prolonga hasta el fondo), dos bloques de butacas con colisión, pasillos laterales y central, pantalla con cortinas, puerta de 1,6 m al pasillo de salas y letrero de salida) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    //  v177 · Sala de cine. Coordenadas relativas al centro de la rotonda. La sala se interna hacia el sur desde el pasillo de salas (v = −70 → −90): la PANTALLA está contra la pared del pasillo (v = −70) y el público mira hacia el norte; las filas SUBEN hacia el fondo (la puerta queda a nivel del suelo, al lado de la pantalla; no hace falta bajar bajo el suelo).
    //  Filas: k = 0…11 a v = −74 − 1,1·k, altura y_k = 0,25·(k + 1) (de 0,25 a 3,0 m); cada fila es un `floors` plano (peldaños de 0,25 m: caben en el alcance de 0,6 m de groundAt). Bloques de butacas A (u 1,1…3,75) y B (4,7…7,35) con colisión acotada en altura (solo frena al que anda por esa fila); pasillos: izquierdo (0,15…1,1), central (3,75…4,7) y derecho (7,35…8,35) libres.
    // ============================================================
    function nxSala(T, o) {
      const A = ANEXO, cx = A.cx, cz = A.cz, w = o.w || 8.5, u0 = o.u0, x0 = cx + u0, x1 = x0 + w, X = x0 + w / 2, MX = T.MX, MZ = T.MZ, WCol = 0x3a2f3f, V0 = -70, V1 = -90, ROWS = 12, RISE = 0.25;
      // paredes: este de cada sala (la oeste solo la primera), fondo y pared del pasillo con la puerta de 1,6 m junto al oeste
      if (o.i === 0) T.wall(x0, cz + V0, x0, cz + V1, 7.2, 0.3, WCol);
      T.wall(x1, cz + V0, x1, cz + V1, 7.2, 0.3, WCol); T.wall(x0, cz + V1, x1, cz + V1, 7.2, 0.3, WCol);
      T.wall(x0, cz + V0, x0 + 0.4, cz + V0, 7.2, 0.3, 0xd9cdb8); T.wall(x0 + 2.0, cz + V0, x1, cz + V0, 7.2, 0.3, 0xd9cdb8);
      T.box(1.6, 0.4, 0.3, 0x14161a, x0 + 1.2, 2.5, cz + V0); T.box(1.6, 4.4, 0.3, 0xd9cdb8, x0 + 1.2, 5.0, cz + V0);                 // dintel de la puerta
      // piso y filas escalonadas
      T.box(w - 0.3, 0.04, 20, 0x2a2024, X, 0.04, cz - 80);
      for (let k = 0; k < ROWS; k++) {
        const vc = -74 - 1.1 * k, y = RISE * (k + 1), ext = k === ROWS - 1 ? 3.2 : 0;                            // la última fila se prolonga hasta la pared del fondo (v = −89,85): detrás de las butacas hay un descanso a 3,0 m
        T.box(w - 0.3, y, 1.1 + ext, k % 2 ? 0x5a1f2a : 0x6a2a35, X, y / 2, cz + vc - ext / 2);
        floors.push({ minX: MX + x0 + 0.15, maxX: MX + x1 - 0.15, minZ: MZ + cz + vc - 0.55 - ext, maxZ: MZ + cz + vc + 0.55, y });
        [[1.1, 3.75], [4.7, 7.35]].forEach((b) => {
          const xa = x0 + (b[0] + b[1]) / 2, len = b[1] - b[0], col = [0xc2342d, 0x7a1f1f][k % 2];
          T.box(len, 0.5, 0.6, col, xa, y + 0.25, cz + vc); T.box(len, 0.55, 0.12, col, xa, y + 0.75, cz + vc - 0.25);
          T.solid(x0 + b[0], x0 + b[1], cz + vc - 0.4, cz + vc + 0.3, y, y + 0.95);
        });
      }
      // pantalla (con el título), marco, cortinas y cielo raso
      T.box(6.9, 3.7, 0.1, 0x14161a, X, 3.1, cz + V0 - 0.1); T.sign(o.title, 6.4, 3.2, o.col || '#14161a', X, 3.1, cz + V0 - 0.18, Math.PI);
      [-3.7, 3.7].forEach((q) => T.box(0.7, 4.8, 0.25, 0x8a1f1f, X + q, 2.6, cz + V0 - 0.2)); T.box(8.2, 0.8, 0.3, 0x8a1f1f, X, 5.1, cz + V0 - 0.25);
      T.box(w + 0.2, 0.3, 20.2, 0x2a2e33, X, 5.95, cz - 80); T.put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 12), T.basic(0x4a4f7a, { fog: false })), X, 5.75, cz - 80);
      T.sign('SALIDA', 1.4, 0.35, '#1f8f4e', X, 5.0, cz + V1 + 0.2, 0);
      // letreros en el pasillo, sobre la puerta
      T.sign('SALA ' + (o.i + 1), 2.0, 0.55, '#8a1f1f', x0 + 1.2, 3.6, cz + V0 + 0.25, 0); T.sign(o.title, 2.0, 0.45, '#14161a', x0 + 1.2, 3.0, cz + V0 + 0.25, 0);
      A.cine.salas.push({ n: o.i + 1, title: o.title, rect: [x0, x1, cz + V1, cz + V0], door: [x0 + 1.2, cz - 67.0], front: [x0 + 1.2, cz - 71.8], aisleL: x0 + 0.625, aisleC: X, aisleR: x0 + 7.85, rows: ROWS, topY: RISE * ROWS, blockA: [x0 + 1.1, x0 + 3.75], blockB: [x0 + 4.7, x0 + 7.35] });
      T.count('salas');
    }
