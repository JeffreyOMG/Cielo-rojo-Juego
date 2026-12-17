// ═══ MOTOR · npc · 04/04 ═══ contiene: sw, L, idle, a, head, rel, look, gx ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    const sw = Math.sin(this.phase) * (0.6 + Math.min(0.5, Math.max(0, (this.speed - 2.2) * 0.14))) * this.walk;   // v77: al correr (speed>2.2) braceo y zancada más amplios
    this.legs[0].rotation.x = sw;
    this.legs[1].rotation.x = -sw;
    const L = this.arms[0], R = this.arms[1];
    const idle = Math.sin(t * 1.6 + this.seed) * 0.03;
    if (this.carry === 'box' || this.carry === 'cart') {
      const a = this.carry === 'box' ? -1.25 : -1.04, z = this.carry === 'box' ? -0.2 : 0.04;
      L.rotation.x = R.rotation.x = a;
      L.rotation.z = -z; R.rotation.z = z;
    } else {
      L.rotation.x = -sw * 0.8 + idle;
      R.rotation.x = this.carry ? -0.1 + idle : sw * 0.8 - idle;
      L.rotation.z = -(0.12 + 0.6 * this.fear);
      R.rotation.z = 0.12 + 0.6 * this.fear;
      if (this.fear > 0.05) { L.rotation.x -= this.fear * 0.7; R.rotation.x -= this.fear * 0.7 * (this.carry ? 0 : 1); }
      // gesticula con la mano derecha al hablar
      if (this.speakT > 0 && !this.carry && this.fear < 0.5) {
        R.rotation.x = -0.9 + Math.sin(t * 7) * 0.25;
        R.rotation.z = 0.35;
      }
    }

    if (this.handsUp !== undefined) {                  // v146: manos arriba (se rinde / se entrega); handsUp = true los sube, false los baja suave
      const tgt = this.handsUp ? 1 : 0; this._hu = (this._hu || 0) + (tgt - (this._hu || 0)) * Math.min(1, dt * 4);
      if (this._hu > 0.002) { const k = this._hu;
        L.rotation.x += (-2.85 - L.rotation.x) * k; R.rotation.x += (-2.85 - R.rotation.x) * k;
        L.rotation.z += (-0.3 - L.rotation.z) * k; R.rotation.z += (0.3 - R.rotation.z) * k; }
    }
    if (this.armPose != null) { R.rotation.x = this.armPose; R.rotation.z = 0.12; }   // v54: brazo derecho fijo (linterna / apuntando)
    if (this.scanning) {                              // v47: cajero escaneando (brazos al frente, vaivén)
      L.rotation.x = -0.85 + Math.sin(t * 5.5) * 0.18; R.rotation.x = -0.85 + Math.sin(t * 5.5 + Math.PI) * 0.18;
      L.rotation.z = -0.22; R.rotation.z = 0.22;
    }
    // v70: el celular lo anima NPC.prototype._phoneAnim (transición suave, cabeza gacha, pantalla viva)

    // cuerpo y cabeza: respira, mira al jugador, asiente al hablar
    const head = this.head;
    head.position.y = this.headY + Math.abs(Math.sin(this.phase)) * 0.03 * this.walk + Math.sin(t * 1.8 + this.seed) * 0.008;
    const rel = wrapAngle(Math.atan2(pdx, pdz) - g.rotation.y);
    const look = pd < 7 && Math.abs(rel) < 1.7 ? Math.max(-0.45, Math.min(0.45, rel)) : 0;   // v89: la cabeza gira como mucho ~26° (antes hasta 57°: la cara quedaba de costado y deformada); si Fede está atrás no se tuerce
    head.rotation.y += (look - head.rotation.y) * Math.min(1, dt * 5);
    head.rotation.x = this.speakT > 0 ? Math.sin(t * 9) * 0.05 : 0;
    head.rotation.z = Math.sin(t * 31 + this.seed) * 0.03 * this.fear;
    const gx = Math.max(-0.6, Math.min(0.6, rel)) * 0.04;
    this.pupils.forEach((p) => { p.position.x += (gx - p.position.x) * Math.min(1, dt * 8); });

    // parpadeo
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 2.5 + Math.random() * 3; this.blink = 0.12; }
    if (this.blink > 0) this.blink -= dt;
    this.eyes.forEach((e) => { e.scale.y = this.blink > 0 ? 0.15 : 1.25; });

    // boca al hablar
    if (this.speakT > 0) {
      this.speakT -= dt;
      this.mouth.visible = false;
      this.mouthO.visible = true;
      this.mouthO.scale.y = 0.3 + 0.8 * Math.abs(Math.sin(t * 14));
      if (this.speakT <= 0) this.setExpression(this.expr);
    }
  }
}

// Crea a todos los personajes del supermercado
// v98 · CELULAR DE LOS NPC, en etapas (k va de 0 a 1 al sacarlo y de 1 a 0 al guardarlo):
//   0 → 0,38  la mano derecha baja al bolsillo (brazo un poco hacia atrás, el celular todavía no se ve)
//   0,38 → 1  saca el celular y lo sube hasta el pecho (el brazo se «dobla»: se acorta, y la mano izquierda viene a sostenerlo), baja la cabeza y lee
//   al guardarlo se hace el camino inverso: baja la mano, lo mete en el bolsillo (el celular desaparece) y el brazo vuelve a su pose normal.
// El brazo es una sola pieza rígida, así que el codo se simula acortando el brazo (scale.y) mientras sube.
NPC.prototype._phoneAnim = function (dt, t) {
  let want = this.phoneWant;
  const sm = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  if (want && this.phoneDelay > 0) { this.phoneDelay -= dt; if (this.phoneDelay < 0.4) this.arms[1].rotation.x += Math.sin(t * 55) * 0.05; if (this.phoneDelay > 0) return; }   // vibra el bolsillo antes de sacarlo
  // lo guardan solos: pasado el tiempo de lectura, o si entran en pánico / salen corriendo
  const running = this.panic || (this.walk > 0.4 && this.speed > 2.2);
  let quick = false;
  if (want && (running || (this.phoneK || 0) >= 0.999 && (this._phoneHeld += dt) > (this.phoneHold === undefined ? 5 : this.phoneHold))) {
    quick = running; want = 0; this.phoneWant = 0; this.checkingPhone = false;
  }
  const k0 = this.phoneK || 0;
  const dur = want ? 1.7 : (quick ? 0.7 : 1.3);                 // sacarlo tarda más que guardarlo; si corren, lo guardan rápido
  const k = Math.max(0, Math.min(1, k0 + (want ? dt / dur : -dt / dur))); this.phoneK = k;
  const p = this.phoneProp, R = this.arms[1], L = this.arms[0];
  if (k < 0.002 && !want) {
    if (this._phoneOn) { this._phoneOn = false; this._phoneRead = false; R.scale.y = 1; L.scale.y = 1; if (p) p.visible = false; }
    return;
  }
  this._phoneOn = true;
  const a = sm(k / 0.38), b = sm((k - 0.38) / 0.62), c = sm((k - 0.5) / 0.5);   // a: mano al bolsillo · b: sube con el celular · c: la otra mano ayuda
  // brazo derecho: bolsillo (x +0,3 hacia atrás) → pecho (x −1,2 hacia adelante, z −0,32 hacia el centro)
  const rx = 0.3 + (-1.2 - 0.3) * b + Math.sin(t * 2.3 + this.seed) * 0.03 * b, rz = 0.04 + (-0.32 - 0.04) * b;
  R.rotation.x += (rx - R.rotation.x) * a; R.rotation.z += (rz - R.rotation.z) * a;
  R.scale.y = 1 - 0.3 * b;                                          // codo doblado
  // brazo izquierdo: viene a sostener el celular
  L.rotation.x += (-1.0 - L.rotation.x) * c * 0.85; L.rotation.z += (0.3 - L.rotation.z) * c * 0.85;
  L.scale.y = 1 - 0.26 * c;
  this.head.rotation.x = 0.42 * b + 0.06 * a * (1 - b);             // mira al bolsillo y después a la pantalla
  if (p) {
    const out = k > 0.4;                                              // sale del bolsillo a partir de acá
    p.visible = out;
    const s = (0.55 + 0.45 * Math.min(1, (k - 0.4) / 0.25)) * 1.05;
    p.scale.set(s, s / Math.max(0.5, R.scale.y), s);                  // el celular no se achata con el brazo
    p.position.set(0, -0.58, 0.05 + 0.02 * (1 - b));
    p.rotation.x = -0.5 + (-1.45 + 0.5) * b;                          // de costado en la mano → pantalla mirando a la cara
    const u = p.userData; if (!u || !u.screenMat) return;
    u.screenMat.color.setHex(Math.sin(t * 9 + this.seed) > 0.97 ? 0xd8f2ff : 0x9fdcff);
    u.bars.forEach((br, i) => { br.position.y = ((t * 0.35 + i / 3) % 1) * 0.12 - 0.06; br.position.x = -0.01; br.scale.x = 0.7 + 0.3 * Math.sin(t * 2 + i * 2); });
  }
  if (b > 0.9 && !this._phoneRead) { this._phoneRead = true; this.setExpression('worried'); }
};
(function () { const u = NPC.prototype.update; NPC.prototype.update = function (dt, t, pl) { u.call(this, dt, t, pl); if (this.phoneWant !== undefined) this._phoneAnim(dt, t); }; })();

