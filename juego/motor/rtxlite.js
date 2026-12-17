// rtxlite.js — efectos «tipo RTX» optimizados (v135). Todo en espacio de pantalla, sin trazado de rayos real.
// Qué hace (se cambia en AJUSTES > PANTALLA > EFECTOS TIPO RTX):
//   Ligero   : oclusión ambiental (AO) a media resolución + resplandor (bloom) + suavizado de bordes (FXAA) + curva de color suave.
//   Completo : lo anterior + sombras de contacto del sol + rebote de luz de color (GI falso) + desenfoque con más muestras.
// Cómo ahorra: la escena se dibuja UNA vez en un render target con textura de profundidad; AO y bloom trabajan a 1/2, 1/4, 1/8 y 1/16 de resolución;
// el pase final (pantalla completa) junta todo, incluido el desenfoque de lejanía (reemplaza a depthblur.js mientras esto esté activo).
// Respeta el estilo caricatura: no toca materiales ni contornos, solo suma volumen y luz alrededor.
// Si el equipo no soporta texturas de profundidad o un shader no compila, create() devuelve null y el juego dibuja normal.
const RTXLite = (() => {
  const VS = 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  const LINZ = 'float linZ(float d) { float n = d * 2.0 - 1.0; return 2.0 * cNear * cFar / (cFar + cNear - n * (cFar - cNear)); }';

  // ---------- AO + sombra de contacto (media resolución) ----------
  // Salida: R = luz ambiente que llega (1 = sin oclusión), G = luz del sol que llega (1 = sin sombra).
  const AO_FS = [
    'precision highp sampler2D;',
    'uniform sampler2D tDepth;',
    'uniform vec2 texelD;',
    'uniform vec2 aoScale;',
    'uniform vec2 proj;',
    'uniform float cNear;',
    'uniform float cFar;',
    'uniform float pxScale;',
    'uniform float aoRadius;',
    'uniform float aoPower;',
    'uniform vec3 lightView;',
    'uniform float shadowK;',
    'uniform float shLen;',
    'uniform float shThick;',
    'varying vec2 vUv;',
    LINZ,
    'vec3 viewPos(vec2 uv) { float z = linZ(texture2D(tDepth, uv).x); return vec3((uv * 2.0 - 1.0) / proj * z, -z); }',
    'float noise4(vec2 p) { vec2 q = mod(floor(p), 4.0); return fract((q.x + 4.0 * q.y) * 0.61803398875); }',
    'void main() {',
    // el píxel de media resolución cae justo en el borde entre dos texels de la profundidad: se ancla al centro de uno (si no, las filas salen con normales rotas)
    '  vec2 uc = (floor(floor(gl_FragCoord.xy) * aoScale) + 0.5) * texelD;',
    '  float d0 = texture2D(tDepth, uc).x;',
    '  if (d0 >= 0.99999) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }',
    '  vec3 P = viewPos(uc);',
    '  float z = -P.z;',
    '  float fade = 1.0 - smoothstep(16.0, 40.0, z);',
    '  if (fade <= 0.001) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }',
    '  vec2 t = texelD;',
    '  vec3 Pl = viewPos(uc - vec2(t.x, 0.0));',
    '  vec3 Pr = viewPos(uc + vec2(t.x, 0.0));',
    '  vec3 Pd = viewPos(uc - vec2(0.0, t.y));',
    '  vec3 Pu = viewPos(uc + vec2(0.0, t.y));',
    '  vec3 dx = abs(Pr.z - P.z) < abs(P.z - Pl.z) ? Pr - P : P - Pl;',
    '  vec3 dy = abs(Pu.z - P.z) < abs(P.z - Pd.z) ? Pu - P : P - Pd;',
    '  vec3 N = normalize(cross(dx, dy));',
    '  float nz = noise4(gl_FragCoord.xy);',
    '  float rpx = clamp(aoRadius * pxScale / z, 2.0, 70.0);',
    '  float occ = 0.0;',
    '  for (int i = 0; i < SAMPLES; i++) {',
    '    float a = (float(i) + 0.5) / float(SAMPLES);',
    '    float ang = nz * 6.2831853 + a * 15.707963;',
    '    vec2 off = vec2(cos(ang), sin(ang)) * (a * 0.85 + 0.15) * rpx * texelD;',
    '    vec2 suv = uc + off;',
    '    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;',   // fuera de pantalla no hay datos de profundidad
    '    vec3 v = viewPos(suv) - P;',
    '    float dd = max(length(v), 0.001);',
    '    float el = dot(v, N) / dd;',
    '    occ += clamp(el - 0.15, 0.0, 1.0) * (1.0 - smoothstep(aoRadius * 0.5, aoRadius * 1.6, dd));',
    '  }',
    '  float ao = 1.0 - clamp(occ / float(SAMPLES) * aoPower, 0.0, 1.0);',
    '  float sh = 1.0;',
    '#if STEPS > 0',
    '  if (shadowK > 0.001) {',
    '    float ndl = dot(N, lightView);',
    '    vec3 O = P + N * (0.02 + 0.004 * z);',
    '    float occl = 0.0;',
    '    for (int j = 0; j < STEPS; j++) {',
    '      float tt = (float(j) + 0.3 + nz * 0.7) / float(STEPS);',
    '      vec3 Q = O + lightView * (tt * shLen);',
    '      if (Q.z > -cNear) continue;',
    '      vec2 uv2 = (Q.xy * proj / (-Q.z)) * 0.5 + 0.5;',
    '      if (uv2.x < 0.0 || uv2.x > 1.0 || uv2.y < 0.0 || uv2.y > 1.0) continue;',
    '      float diff = (-Q.z) - linZ(texture2D(tDepth, uv2).x);',
    '      if (diff > 0.03 + 0.01 * (-Q.z) && diff < shThick) occl = max(occl, 1.0 - 0.5 * tt);',
    '    }',
    '    sh = 1.0 - occl * clamp(ndl * 4.0, 0.0, 1.0) * shadowK;',
    '  }',
    '#endif',
    '  gl_FragColor = vec4(mix(1.0, ao, fade), mix(1.0, sh, fade), 0.0, 1.0);',
    '}',
  ].join('\n');

  // ---------- desruido del AO (4x4 que cancela el patrón de ruido), respeta bordes de profundidad ----------
  const BLUR_FS = [
    'precision highp sampler2D;',
    'uniform sampler2D tDepth;',
    'uniform sampler2D tAO;',
    'uniform vec2 texelAO;',
    'uniform vec2 texelD;',
    'uniform float cNear;',
    'uniform float cFar;',
    'varying vec2 vUv;',
    LINZ,
    'void main() {',
    '  float z0 = linZ(texture2D(tDepth, vUv + 0.5 * texelD).x);',
    '  vec2 acc = vec2(0.0); float ws = 0.0;',
    '  for (int x = 0; x < 4; x++) {',
    '    for (int y = 0; y < 4; y++) {',
    '      vec2 uv = vUv + (vec2(float(x), float(y)) - 1.5) * texelAO;',
    '      float z = linZ(texture2D(tDepth, uv + 0.5 * texelD).x);',
    '      float w = 1.0 / (1.0 + abs(z - z0) * 24.0 / max(z0, 1.0));',
    '      acc += texture2D(tAO, uv).rg * w; ws += w;',
    '    }',
    '  }',
    '  gl_FragColor = vec4(acc / ws, 0.0, 1.0);',
    '}',
  ].join('\n');

  // ---------- reducción de 13 muestras (bloom y luz de rebote). BRIGHT: se queda solo con lo muy brillante (y no cuenta el cielo) ----------
  const DOWN_FS = [
    'precision highp sampler2D;',
    'uniform sampler2D tSrc;',
    'uniform vec2 texel;',
    '#ifdef BRIGHT',
    'uniform sampler2D tDepth;',
    'uniform float thr;',
    '#endif',
    'varying vec2 vUv;',
    'vec3 tap(vec2 uv) {',
    '  vec3 c = texture2D(tSrc, uv).rgb;',
    '#ifdef BRIGHT',
    '  float br = max(c.r, max(c.g, c.b));',
    '  float soft = clamp(br - thr + 0.12, 0.0, 0.24); soft = soft * soft / 0.48;',
    '  c *= max(soft, br - thr) / max(br, 0.0001) * step(texture2D(tDepth, uv).x, 0.99999);',
    '#endif',
    '  return c;',
    '}',
    'void main() {',
    '  vec3 a = tap(vUv + texel * vec2(-2.0, 2.0));  vec3 b = tap(vUv + texel * vec2(0.0, 2.0));  vec3 c = tap(vUv + texel * vec2(2.0, 2.0));',
    '  vec3 d = tap(vUv + texel * vec2(-2.0, 0.0));  vec3 e = tap(vUv);                            vec3 f = tap(vUv + texel * vec2(2.0, 0.0));',
    '  vec3 g = tap(vUv + texel * vec2(-2.0, -2.0)); vec3 h = tap(vUv + texel * vec2(0.0, -2.0)); vec3 i = tap(vUv + texel * vec2(2.0, -2.0));',
    '  vec3 j = tap(vUv + texel * vec2(-1.0, 1.0));  vec3 k = tap(vUv + texel * vec2(1.0, 1.0));',
    '  vec3 l = tap(vUv + texel * vec2(-1.0, -1.0)); vec3 m = tap(vUv + texel * vec2(1.0, -1.0));',
    '  vec3 r = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;',
    '  gl_FragColor = vec4(r, 1.0);',
    '}',
  ].join('\n');

  // ---------- pase final: desenfoque de lejanía + FXAA + AO + sombras de contacto + rebote + bloom + curva de color ----------
  const COMP_FS = [
    'precision highp sampler2D;',
    'uniform sampler2D tColor;',
    'uniform sampler2D tDepth;',
    'uniform sampler2D tAO;',
    'uniform sampler2D tBA;',
    'uniform sampler2D tBB;',
    'uniform sampler2D tBC;',
    '#ifdef GI',
    'uniform sampler2D tGI;',
    'uniform vec2 texelGI;',
    'uniform float giK;',
    '#endif',
    'uniform vec2 texel;',
    'uniform float cNear;',
    'uniform float cFar;',
    'uniform float focus;',
    'uniform float range;',
    'uniform float maxBlur;',
    'uniform float aoK;',
    'uniform float shK;',
    'uniform float bloomK;',
    'uniform vec3 aoTint;',
    'uniform vec3 shTint;',
    'uniform float sat;',
    'uniform float contrast;',
    'varying vec2 vUv;',
    LINZ,
    'const vec3 LUMA = vec3(0.299, 0.587, 0.114);',
    'vec3 fetch(vec2 uv) { return texture2D(tColor, uv).rgb; }',
    // FXAA simple: solo actúa donde hay un borde marcado (los contornos negros) y sale rápido en el resto
    'vec3 fxaa(vec2 uv) {',
    '  vec3 rgbM = fetch(uv);',
    '  vec3 rgbNW = fetch(uv + vec2(-1.0, -1.0) * texel);',
    '  vec3 rgbNE = fetch(uv + vec2(1.0, -1.0) * texel);',
    '  vec3 rgbSW = fetch(uv + vec2(-1.0, 1.0) * texel);',
    '  vec3 rgbSE = fetch(uv + vec2(1.0, 1.0) * texel);',
    '  float lM = dot(rgbM, LUMA), lNW = dot(rgbNW, LUMA), lNE = dot(rgbNE, LUMA), lSW = dot(rgbSW, LUMA), lSE = dot(rgbSE, LUMA);',
    '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));',
    '  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));',
    '  if (lMax - lMin < max(0.0625, lMax * 0.125)) return rgbM;',
    '  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));',
    '  float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);',
    '  float rcpMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);',
    '  dir = clamp(dir * rcpMin, -8.0, 8.0) * texel;',
    '  vec3 rgbA = 0.5 * (fetch(uv + dir * (1.0 / 3.0 - 0.5)) + fetch(uv + dir * (2.0 / 3.0 - 0.5)));',
    '  vec3 rgbB = rgbA * 0.5 + 0.25 * (fetch(uv + dir * -0.5) + fetch(uv + dir * 0.5));',
    '  float lB = dot(rgbB, LUMA);',
    '  return (lB < lMin || lB > lMax) ? rgbA : rgbB;',
    '}',
    'vec3 shoulder(vec3 x) { vec3 hi = max(x - 0.8, 0.0); return min(x, vec3(0.8)) + 0.2 * (1.0 - exp(-hi / 0.2)); }',
    'void main() {',
    '  float z0 = linZ(texture2D(tDepth, vUv).x);',
    '  float kk = clamp((z0 - focus) / range, 0.0, 1.0);',
    '  float rad = kk * kk * (3.0 - 2.0 * kk) * maxBlur;',
    '  vec3 c;',
    '  if (rad < 0.6) { c = fxaa(vUv); }',
    '  else {',
    '    vec3 acc = fetch(vUv); float wsum = 1.0;',
    '    for (int i = 1; i <= DOFTAPS; i++) {',
    '      float fi = float(i);',
    '      float a = fi * 2.39996323;',
    '      float r = sqrt(fi / float(DOFTAPS)) * rad;',
    '      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;',
    '      float w = linZ(texture2D(tDepth, uv).x) < z0 * 0.6 ? 0.0 : 1.0;',
    '      acc += fetch(uv) * w; wsum += w;',
    '    }',
    '    c = acc / wsum;',
    '  }',
    '  vec2 ao = texture2D(tAO, vUv).rg;',
    '  c *= mix(aoTint, vec3(1.0), mix(1.0, ao.r, aoK));',
    '  c *= mix(shTint, vec3(1.0), mix(1.0, ao.g, shK));',
    '#ifdef GI',
    '  vec3 gi = (texture2D(tGI, vUv + texelGI * vec2(-1.0, -1.0)).rgb + texture2D(tGI, vUv + texelGI * vec2(1.0, -1.0)).rgb',
    '           + texture2D(tGI, vUv + texelGI * vec2(-1.0, 1.0)).rgb + texture2D(tGI, vUv + texelGI * vec2(1.0, 1.0)).rgb) * 0.25;',
    '  c += gi * (0.5 + 0.5 * c) * giK * (0.25 + 0.75 * (1.0 - ao.r));',
    '#endif',
    '  c += (texture2D(tBA, vUv).rgb * 0.5 + texture2D(tBB, vUv).rgb * 0.7 + texture2D(tBC, vUv).rgb * 0.9) * bloomK;',
    '  c = shoulder(c);',
    '  float l = dot(c, LUMA);',
    '  c = max(mix(vec3(l), c, sat), 0.0);',
    '  c = max((c - 0.5) * contrast + 0.5, 0.0);',
    '  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}',
  ].join('\n');

  // Variantes (defines) por nivel: 1 = Ligero, 2 = Completo
  const DEFS = {
    ao: { 1: { SAMPLES: 6, STEPS: 0 }, 2: { SAMPLES: 10, STEPS: 8 } },
    comp: { 1: { DOFTAPS: 8 }, 2: { DOFTAPS: 12, GI: 1 } },
    bright: { BRIGHT: 1 },
    down: {},
  };
  // Desenfoque de lejanía (igual que depthblur.js): [dónde empieza (m), en cuántos metros llega al máximo, radio máximo en px a 720p]
  const BLUR_LEVELS = { 1: [26, 80, 4.5], 2: [18, 60, 9] };

  const defStr = (d) => Object.keys(d).map((k) => '#define ' + k + ' ' + d[k] + '\n').join('');

  // Comprueba que cada variante compila y enlaza en este equipo antes de usarla (evita pantalla negra)
  function validate(gl, fs, defs) {
    try {
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const v = mk(gl.VERTEX_SHADER, 'attribute vec3 position;\n' + VS);
      const f = mk(gl.FRAGMENT_SHADER, 'precision highp float;\n' + defStr(defs) + fs);
      const ok = gl.getShaderParameter(v, gl.COMPILE_STATUS) && gl.getShaderParameter(f, gl.COMPILE_STATUS);
      let linked = false;
      if (ok) { const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); linked = !!gl.getProgramParameter(p, gl.LINK_STATUS); gl.deleteProgram(p); }
      else console.warn('[REFUGIO YA] RTX: shader no compila:', gl.getShaderInfoLog(f) || gl.getShaderInfoLog(v));
      gl.deleteShader(v); gl.deleteShader(f);
      return ok && linked;
    } catch (e) { return false; }
  }

  function create(renderer, scene) {
    try {
      const gl = renderer.getContext();
      if (!(renderer.capabilities.isWebGL2 || renderer.extensions.has('WEBGL_depth_texture'))) return null;
      const all = [[AO_FS, DEFS.ao[1]], [AO_FS, DEFS.ao[2]], [BLUR_FS, {}], [DOWN_FS, DEFS.bright], [DOWN_FS, DEFS.down], [COMP_FS, DEFS.comp[1]], [COMP_FS, DEFS.comp[2]]];
      if (!all.every((a) => validate(gl, a[0], a[1]))) return null;

      let sun = null;   // el sol de la escena (única DirectionalLight): da la dirección de las sombras de contacto
      scene.traverse((o) => { if (!sun && o.isDirectionalLight) sun = o; });

      // uniformes compartidos
      const U = {
        tColor: { value: null }, tDepth: { value: null },
        texel: { value: new THREE.Vector2(1, 1) }, proj: { value: new THREE.Vector2(1, 1) },
        cNear: { value: 0.1 }, cFar: { value: 100 }, pxScale: { value: 500 },
      };
      const V2 = (x, y) => ({ value: new THREE.Vector2(x, y) });
      const F = (x) => ({ value: x });
      const mkMat = (fs, uniforms, defines) => { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, defines, depthTest: false, depthWrite: false }); m.blending = THREE.NoBlending; return m; };

      // pases que no cambian con el nivel
      const uBright = { tSrc: U.tColor, tDepth: U.tDepth, texel: V2(1, 1), thr: F(0.9) };
      const uDownB = { tSrc: { value: null }, texel: V2(1, 1) };
      const uDownC = { tSrc: { value: null }, texel: V2(1, 1) };
      const uGI = { tSrc: U.tColor, texel: V2(1, 1) };
      const mBright = mkMat(DOWN_FS, uBright, DEFS.bright), mDownB = mkMat(DOWN_FS, uDownB, DEFS.down), mDownC = mkMat(DOWN_FS, uDownC, DEFS.down), mGI = mkMat(DOWN_FS, uGI, DEFS.down);
      const uBlur = { tDepth: U.tDepth, tAO: { value: null }, texelAO: V2(1, 1), texelD: U.texel, cNear: U.cNear, cFar: U.cFar };
      const mBlur = mkMat(BLUR_FS, uBlur, {});

      // pases por nivel (se crean la primera vez que se usa ese nivel)
      const sets = {};
      const getSet = (lv) => sets[lv] || (sets[lv] = (() => {
        const uAO = { tDepth: U.tDepth, texelD: U.texel, aoScale: V2(2, 2), proj: U.proj, cNear: U.cNear, cFar: U.cFar, pxScale: U.pxScale, aoRadius: F(1), aoPower: F(2), lightView: { value: new THREE.Vector3(0, 1, 0) }, shadowK: F(0), shLen: F(0.9), shThick: F(0.45) };
        const uComp = { tColor: U.tColor, tDepth: U.tDepth, tAO: { value: null }, tBA: { value: null }, tBB: { value: null }, tBC: { value: null }, tGI: { value: null }, texelGI: V2(1, 1), giK: F(0.2),
          texel: U.texel, cNear: U.cNear, cFar: U.cFar, focus: F(26), range: F(80), maxBlur: F(0), aoK: F(1), shK: F(1), bloomK: F(0.3),
          aoTint: { value: new THREE.Vector3(0.58, 0.54, 0.66) }, shTint: { value: new THREE.Vector3(0.62, 0.6, 0.74) }, sat: F(1.06), contrast: F(1.03) };
        return { uAO, uComp, ao: mkMat(AO_FS, uAO, DEFS.ao[lv]), comp: mkMat(COMP_FS, uComp, DEFS.comp[lv]) };
      })());

      const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mBlur); quad.frustumCulled = false; sc.add(quad);
      const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(sc, cam); };

      const sz = new THREE.Vector2();
      let R = null, W = 0, H = 0;
      const mkRT = (w, h, depth) => {
        const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: !!depth, stencilBuffer: false };
        if (depth) { const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType; o.depthTexture = dt; }
        return new THREE.WebGLRenderTarget(w, h, o);
      };
      const dim = (div) => [Math.max(2, Math.floor(W / div)), Math.max(2, Math.floor(H / div))];
      function resize() {
        renderer.getDrawingBufferSize(sz);
        const w = Math.max(4, Math.floor(sz.x)), h = Math.max(4, Math.floor(sz.y));
        if (R && W === w && H === h) return;
        if (R) { R.s.depthTexture.dispose(); Object.keys(R).forEach((k) => R[k].dispose()); }
        W = w; H = h;
        R = { s: mkRT(W, H, true), ao: mkRT(...dim(2)), ao2: mkRT(...dim(2)), a: mkRT(...dim(4)), b: mkRT(...dim(8)), c: mkRT(...dim(16)), g: mkRT(...dim(8)) };
        U.tColor.value = R.s.texture; U.tDepth.value = R.s.depthTexture; U.texel.value.set(1 / W, 1 / H);
        uBright.texel.value.set(2 / W, 2 / H);                                   // de pantalla completa a 1/4: pasos de 2 px
        uDownB.tSrc.value = R.a.texture; uDownB.texel.value.set(1 / R.a.width, 1 / R.a.height);
        uDownC.tSrc.value = R.b.texture; uDownC.texel.value.set(1 / R.b.width, 1 / R.b.height);
        uGI.texel.value.set(4 / W, 4 / H);                                       // a 1/8
        uBlur.tAO.value = R.ao.texture; uBlur.texelAO.value.set(1 / R.ao.width, 1 / R.ao.height);
        Object.keys(sets).forEach((k) => bindSet(sets[k]));
      }
      function bindSet(s) {
        s.uComp.tAO.value = R.ao2.texture; s.uComp.tBA.value = R.a.texture; s.uComp.tBB.value = R.b.texture; s.uComp.tBC.value = R.c.texture; s.uComp.tGI.value = R.g.texture;
        s.uComp.texelGI.value.set(1.5 / R.g.width, 1.5 / R.g.height);
        s.uAO.aoScale.value.set(W / R.ao.width, H / R.ao.height);
      }

      const sunDir = new THREE.Vector3(), lerp = (a, b, t) => a + (b - a) * t;
      return {
        // level: 1 = Ligero, 2 = Completo · blur: 0 = sin desenfoque de lejanía, 1 = suave, 2 = fuerte
        render(scene, camera, level, blur) {
          resize();
          const lv = level >= 2 ? 2 : 1, S = getSet(lv); if (!S.bound) { bindSet(S); S.bound = true; }
          const mood = (typeof Lighting !== 'undefined' && typeof Lighting.mood === 'number') ? Lighting.mood : 0;

          // 1) la escena, una sola vez
          if (scene.background && scene.background.isColor) renderer.setClearColor(scene.background, 1);
          renderer.setRenderTarget(R.s); renderer.clear(); renderer.render(scene, camera);

          const P = camera.projectionMatrix.elements;
          U.proj.value.set(P[0], P[5]); U.cNear.value = camera.near; U.cFar.value = camera.far; U.pxScale.value = P[5] * H * 0.5;

          // 2) AO (+ sombras de contacto) a media resolución y desruido
          const ua = S.uAO;
          ua.aoRadius.value = lv === 2 ? 1.1 : 0.9; ua.aoPower.value = lv === 2 ? 2.2 : 1.9;
          if (lv === 2 && sun) {
            sunDir.copy(sun.position).sub(sun.target.position).normalize().transformDirection(camera.matrixWorldInverse);
            ua.lightView.value.copy(sunDir);
            ua.shadowK.value = Math.min(1, Math.max(0, sun.intensity / 0.5)) * 0.85;   // adentro de la bodega y con el cielo rojo el sol casi no da sombra
          } else ua.shadowK.value = 0;
          pass(S.ao, R.ao); pass(mBlur, R.ao2);

          // 3) resplandor (solo lo muy brillante, sin contar el cielo) a 1/4, 1/8 y 1/16
          uBright.thr.value = lerp(0.92, 0.8, mood) + (window.__BLOOM_THR || 0);   // v148: el cap. 2 sube el umbral (menos resplandor)
          pass(mBright, R.a); pass(mDownB, R.b); pass(mDownC, R.c);

          // 4) rebote de luz: color promedio de los alrededores a 1/8
          if (lv === 2) pass(mGI, R.g);

          // 5) pase final
          const uc = S.uComp, bl = BLUR_LEVELS[blur] || null;
          uc.focus.value = bl ? bl[0] : 26; uc.range.value = bl ? Math.max(1, Math.min(bl[1], camera.far - bl[0])) : 80; uc.maxBlur.value = bl ? bl[2] * (H / 720) : 0;
          uc.aoK.value = lv === 2 ? 1 : 0.9; uc.shK.value = lv === 2 ? 1 : 0;
          uc.bloomK.value = (lv === 2 ? lerp(0.32, 0.85, mood) : lerp(0.22, 0.6, mood)) * (window.__BLOOM_MUL === undefined ? 1 : window.__BLOOM_MUL);   // v148
          uc.giK.value = lerp(0.22, 0.4, mood);
          uc.aoTint.value.set(lerp(0.58, 0.55, mood), lerp(0.54, 0.36, mood), lerp(0.66, 0.4, mood));   // oclusión fría de día, rojiza con el cielo rojo
          uc.shTint.value.set(lerp(0.62, 0.6, mood), lerp(0.6, 0.42, mood), lerp(0.74, 0.5, mood));
          pass(S.comp, null);
          renderer.setRenderTarget(null);
        },
      };
    } catch (e) { console.warn('[REFUGIO YA] Efectos RTX no disponibles:', e); return null; }
  }
  return { create, src: { VS, AO_FS, BLUR_FS, DOWN_FS, COMP_FS, DEFS, BLUR_LEVELS } };
})();
