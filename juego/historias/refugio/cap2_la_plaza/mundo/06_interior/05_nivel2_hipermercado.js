// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 6) ═══ contiene: mallTheme, mallTemas (v152 · paso 2: nivel 2 temático = cine / arcade / plazoleta de comidas en el piso 1; hipermercado y tienda de tecnología en la planta baja; todo en el ala oeste, sin tocar llaves ni locales de la trama) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // El ala oeste son los locales g = 0…16 (x de −164 a −36). mallTheme(k, s, g) devuelve {name, col} para los locales temáticos o null (el resto sigue como en v150).
    //   piso 1 («nivel 2»): CINE g 0–5 · ARCADE g 6–8 · COMIDAS g 9–16 (los dos lados)  ·  planta baja, lado norte: TECNO g 0–4 (junto a la Plaza de las Flores) · HIPER g 9–16
    function mallTheme(k, s, g) {
      const N = s > 0;
      if (k === 1) {
        if (g <= 5) { const S = ['CINE · TAQUILLA', 'CINE · DULCERÍA', 'CINE · SALA 1', 'CINE · SALA 2', 'CINE · SALA 3', 'CINE · SALA 4'], Nn = ['CINE · GRAN FORMATO', 'CINE · GRAN FORMATO', 'CINE · SALA 5', 'CINE · SALA 6', 'CINE · LOBBY', 'CINE · SALA 7']; return { name: (N ? Nn : S)[g], col: '#7a1f2a' }; }
        if (g <= 8) { const S = ['ARCADE · CARRERAS', 'ARCADE · BAILE', 'ARCADE · PREMIOS'], Nn = ['ARCADE · MÁQUINAS', 'ARCADE · INFANTIL', 'ARCADE · LUCES']; return { name: (N ? Nn : S)[g - 6], col: '#5a2a9a' }; }
        if (g <= 16) { const F = ['PIZZA', 'POLLO FRITO', 'SUSHI', 'HAMBURGUESAS', 'EMPANADAS', 'JUGOS', 'HELADOS', 'CAFÉ'], q = (g - 9 + (N ? 3 : 0)) % 8; return { name: 'COMIDAS · ' + F[q], col: ['#d9482b', '#e8a020', '#1f8f6a', '#c2342d'][q % 4] }; }
      }
      if (k === 0 && N) {
        if (g <= 4) return { name: ['TECNO · TV', 'TECNO · CELULARES', 'TECNO · ELECTRODOMÉSTICOS', 'TECNO · COMPUTADORES', 'TECNO · SONIDO'][g], col: '#1f5f9a' };
        if (g >= 9 && g <= 16) return { name: 'HIPER · ' + ['FRUTAS', 'CARNES', 'LÁCTEOS', 'PANADERÍA', 'ABARROTES', 'ASEO', 'HOGAR', 'CAJAS'][g - 9], col: g % 2 ? '#1f8f4e' : '#c2342d' };
      }
      return null;
    }
    function mallTemas(c) {
      const { B, put, basic, signTex, MX, MZ, FY } = c;
      // carteles colgantes (de la bóveda, sobre el atrio): hipermercado, plazoleta de comidas, cine y arcade (arrancan al lado de cada zona)
      [['HIPERMERCADO · LADO NORTE ▶', -64, 16.5, '#1f8f4e', 15.5], ['PLAZOLETA DE COMIDAS · NIVEL 2', -64, 0, '#c2342d', 18.5], ['CINE · NIVEL 2 ▶', -148, 0, '#7a1f2a', 17.5], ['ARCADE · NIVEL 2', -112, 0, '#5a2a9a', 17.5]].forEach(([t, x, z, col, y]) => {
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.5), basic(0xffffff, { map: signTex(t, false, col), side: THREE.DoubleSide, fog: false })); sg.rotation.y = Math.PI / 2; put(sg, x, y, z === 16.5 ? 0 : z);
        [-4.5, 4.5].forEach((q) => B(0.05, 29 - y, 0.05, 0x2a2e33, x, (29 + y) / 2, q)); });
      // neón del cine (marquesina) y del arcade, sobre las vidrieras del piso 1 (cara al atrio)
      [[-164, -132, 0xff3a4a], [-116, -92, 0xb06aff]].forEach(([a, b, col]) => [-1, 1].forEach((s) => B(b - a, 0.12, 0.1, col, (a + b) / 2, FY[1] + 4.35, s * (c.WZ - 0.25)).material = basic(col, { fog: false })));
    }
