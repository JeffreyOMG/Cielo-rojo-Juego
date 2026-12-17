// depthblur.js — desenfoque de lejanía (profundidad de campo simple).
// Lo cercano se ve nítido y lo lejano se va desenfocando de forma progresiva, sin niebla de color.
// Dibuja el mundo en un render target con textura de profundidad y lo recompone con un solo pase de pantalla completa.
// Si el equipo no lo soporta (o el shader no compila), create() devuelve null y el juego dibuja normal.
const DepthBlur = (() => {
  const VS = 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FS = [
    'uniform sampler2D tColor;',
    'uniform sampler2D tDepth;',
    'uniform vec2 texel;',
    'uniform float cNear;',
    'uniform float cFar;',
    'uniform float focus;',
    'uniform float range;',
    'uniform float maxBlur;',
    'varying vec2 vUv;',
    'float lin(float z) { float n = z * 2.0 - 1.0; return 2.0 * cNear * cFar / (cFar + cNear - n * (cFar - cNear)); }',
    'void main() {',
    '  vec4 c0 = texture2D(tColor, vUv);',
    '  float d0 = lin(texture2D(tDepth, vUv).x);',
    '  float k = clamp((d0 - focus) / range, 0.0, 1.0);',
    '  float rad = k * k * (3.0 - 2.0 * k) * maxBlur;',
    '  if (rad < 0.6) { gl_FragColor = vec4(c0.rgb, 1.0); return; }',
    '  vec3 acc = c0.rgb; float wsum = 1.0;',
    '  for (int i = 1; i <= 12; i++) {',
    '    float fi = float(i);',
    '    float a = fi * 2.39996323;',
    '    float r = sqrt(fi / 12.0) * rad;',
    '    vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;',
    '    float ds = lin(texture2D(tDepth, uv).x);',
    '    float w = ds < d0 * 0.6 ? 0.0 : 1.0;',
    '    acc += texture2D(tColor, uv).rgb * w; wsum += w;',
    '  }',
    '  gl_FragColor = vec4(acc / wsum, 1.0);',
    '}',
  ].join('\n');

  // Niveles: [dónde empieza el desenfoque (m), en cuántos metros llega al máximo, radio máximo en px a 720p]
  const LEVELS = { 1: [26, 80, 4.5], 2: [18, 60, 9] };

  // Comprueba que el shader compila y enlaza en este equipo antes de usarlo (evita pantalla negra)
  function validate(gl) {
    try {
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const v = mk(gl.VERTEX_SHADER, 'attribute vec3 position;\n' + VS);
      const f = mk(gl.FRAGMENT_SHADER, 'precision highp float;\n' + FS);
      const ok = gl.getShaderParameter(v, gl.COMPILE_STATUS) && gl.getShaderParameter(f, gl.COMPILE_STATUS);
      let linked = false;
      if (ok) { const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); linked = !!gl.getProgramParameter(p, gl.LINK_STATUS); gl.deleteProgram(p); }
      gl.deleteShader(v); gl.deleteShader(f);
      return ok && linked;
    } catch (e) { return false; }
  }

  function create(renderer) {
    try {
      const gl = renderer.getContext();
      if (!(renderer.capabilities.isWebGL2 || renderer.extensions.has('WEBGL_depth_texture'))) return null;
      if (!validate(gl)) return null;
      const U = { tColor: { value: null }, tDepth: { value: null }, texel: { value: new THREE.Vector2(1, 1) }, cNear: { value: 0.1 }, cFar: { value: 100 }, focus: { value: 26 }, range: { value: 80 }, maxBlur: { value: 4 } };
      const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, depthTest: false, depthWrite: false });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
      const sc = new THREE.Scene(); sc.add(quad);
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const sz = new THREE.Vector2();
      let rt = null, pxScale = 1;
      function resize() {
        renderer.getDrawingBufferSize(sz);
        const w = Math.max(2, Math.floor(sz.x)), h = Math.max(2, Math.floor(sz.y));
        if (rt && rt.width === w && rt.height === h) return;
        if (rt) { rt.depthTexture.dispose(); rt.dispose(); }
        const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
        rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false, depthTexture: dt });
        U.tColor.value = rt.texture; U.tDepth.value = rt.depthTexture; U.texel.value.set(1 / w, 1 / h);
        pxScale = h / 720;
      }
      return {
        // level: 1 = suave, 2 = fuerte
        render(scene, camera, level) {
          resize();
          const L = LEVELS[level] || LEVELS[1];
          U.cNear.value = camera.near; U.cFar.value = camera.far; U.focus.value = L[0]; U.range.value = Math.min(L[1], camera.far - L[0]); U.maxBlur.value = L[2] * pxScale;
          renderer.setRenderTarget(rt);
          renderer.clear();
          renderer.render(scene, camera);
          renderer.setRenderTarget(null);
          renderer.clear();
          renderer.render(sc, cam);
        },
      };
    } catch (e) { console.warn('[REFUGIO YA] Desenfoque de lejanía no disponible:', e); return null; }
  }
  return { create };
})();
