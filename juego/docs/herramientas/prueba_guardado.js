// Prueba del fragmento de puntos de control (trama/17_guardado_y_reanudar) con un entorno simulado. Uso: node docs/herramientas/prueba_guardado.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const frag = fs.readFileSync(path.join(ROOT, 'historias/refugio/cap1_el_trebol/trama/17_guardado_y_reanudar/01_puntos_de_control.js'), 'utf8');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FALLA:', m); } else console.log('  ✓', m); };
function make(opts = {}) {
  const log = { vanish: [], follow: [], objective: [], toPharmacy: 0, hud: 0, removed: 0 };
  const mkNpc = (name) => ({ name, g: { parent: {}, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { x: 0, y: 0 } }, setExpression() {} });
  const npcs = ['Lucho', 'Marta', 'Nico', 'Doña Carmen', 'Don Héctor', 'Guardia Pérez', 'Don Beto', 'Doña Rosa'].map(mkNpc);
  const win = { PHONE_CHAT_RECEIVE() {}, GAME: {} };
  const src = `(function(){
    let phase='arrive', entered=false, chaosDone=false, streetContinuationStarted=false, alarmStarted=false, alarmTimer=null, phoneOpen=true, modal='x', hasMed=false, medBottle={visible:true}, medHalo={visible:true}, leaveT0=0;
    const NIGHT={gun:{}, gunTaken:false, fightOn:true, follow:false, pound:0}, RC={on:true}, GUN={mag:12,magMax:12,reserve:24}, PH_DOOR={x:-13.2,z:68.5};
    const player={pos:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}}, vel:{set(){}}, yaw:0, pitch:0};
    const G={scene:{remove(){ LOG.removed++; }}}, fadeEl={innerHTML:'x',style:{opacity:1}};
    const npcByName=(n)=>NPCS.find(x=>x.name===n), vanish=(n)=>LOG.vanish.push(n.name), setBars=()=>{}, setNoSignal=()=>{}, setFlash=()=>{}, streetFireAtmosphere=()=>{}, spawnStreetPeople=()=>{},
      showGunHUD=()=>{ if (OPTS.hudThrows) throw new Error('hud'); LOG.hud++; }, gunHudSet=()=>{}, objectiveSet=(t)=>LOG.objective.push(t),
      startFollow=(n,o)=>LOG.follow.push(n.name), startToPharmacy=()=>{ LOG.toPharmacy++; phase='toPharmacy'; };
    ${frag}
    return { setPhase:(p)=>{phase=p;}, getPhase:()=>phase, GUN, player, NIGHT, get hasMed(){return hasMed;}, get entered(){return entered;}, get medBottle(){return medBottle;}, get phoneOpen(){return phoneOpen;}, get leaveT0(){return leaveT0;} };
  })()`;
  const ctx = { window: win, LOG: log, NPCS: npcs, OPTS: opts, console: { error: (...a) => { if (process.env.DBG) console.log('ERR', ...a.map(String)); }, log: console.log }, performance: { now: () => 1234 }, clearInterval() {}, Math, Object };
  win.window = win; ctx.window = win;
  const api = vm.runInNewContext(src, ctx);
  return { api, win, log };
}
console.log('1) guardar el punto (STORY_CP)');
{
  const { api, win } = make();
  ok(win.STORY_CP === null || win.STORY_CP === undefined, 'en la tienda (arrive) todavía no hay punto de control');
  api.setPhase('street'); api.GUN.mag = 7; api.GUN.reserve = 15;
  let cp = win.STORY_CP; ok(cp && cp.id === 'calle' && cp.mag === 7 && cp.reserve === 15, 'en la calle: punto «calle» con munición 7/15');
  api.setPhase('pharmacy'); cp = win.STORY_CP; ok(cp.id === 'farmacia', 'en la farmacia: punto «farmacia»');
  api.setPhase('street'); ok(win.STORY_CP.id === 'farmacia', 'el punto no retrocede aunque la fase vuelva a «street»');
  api.setPhase('leavePharmacy'); api.GUN.mag = 3; cp = win.STORY_CP; ok(cp.id === 'medicina' && cp.mag === 3, 'con el jarabe: punto «medicina» y la munición se actualiza (3)');
  api.setPhase('runCar'); ok(win.STORY_CP.id === 'medicina', 'durante la huida se mantiene «medicina»');
  api.setPhase('busEnd'); ok(win.STORY_CP.id === 'medicina', 'al terminar la parte se mantiene «medicina» (CONTINUAR rejuega el final, no lo salta)');
}
console.log('2) retomar en «calle»');
{
  const { api, win, log } = make(); const r = win.STORY_RESUME({ id: 'calle', mag: 5, reserve: 9 });
  ok(r === true, 'STORY_RESUME devuelve true');
  ok(api.getPhase() === 'street' && api.entered, 'fase «street» y la tienda ya no vuelve a «greet» (entered=true)');
  ok(log.vanish.length === 7, 'los 7 NPC que se llevaron las sombras ya no están (' + log.vanish.join(', ') + ')');
  ok(api.GUN.mag === 5 && api.GUN.reserve === 9 && log.hud === 1, 'pistola y munición restauradas (5/9)');
  ok(api.NIGHT.gunTaken && api.NIGHT.gun === null && log.removed === 1, 'la pistola del suelo ya no está en el mundo');
  ok(api.player.pos.z > 41 && api.player.pos.z < 52, 'Fede aparece en la calle (z=' + api.player.pos.z + ')');
  ok(log.follow.join() === 'Don Beto,Doña Rosa', 'Beto y Rosa lo siguen');
  ok(!api.phoneOpen, 'sin teléfono/caja abiertos');
}
console.log('3) retomar en «farmacia»');
{
  const { api, win, log } = make(); win.STORY_RESUME({ id: 'farmacia', mag: 12, reserve: 24 });
  ok(api.getPhase() === 'toPharmacy' && log.toPharmacy === 1, 'fase «toPharmacy» (con su objetivo y el diálogo de Beto)');
  ok(api.player.pos.x < 0 && api.player.pos.z > 50, 'Fede cerca de la farmacia');
}
console.log('4) retomar en «medicina»');
{
  const { api, win, log } = make(); win.STORY_RESUME({ id: 'medicina', mag: 1, reserve: 0 });
  ok(api.getPhase() === 'leavePharmacy' && api.hasMed && api.medBottle.visible === false, 'tiene el jarabe (frasco oculto) y debe salir de la farmacia');
  ok(api.player.pos.x < -13.6 && api.player.pos.x > -21.8, 'Fede dentro de la farmacia (x=' + api.player.pos.x + ')');
  ok(api.GUN.mag === 1 && api.GUN.reserve === 0, 'munición 1/0 conservada (no se regala)');
  ok(api.leaveT0 === 1234, 'el temporizador de salida arranca ahora');
}
console.log('5) robustez');
{
  const a = make(); ok(a.win.STORY_RESUME(null) === false && a.win.STORY_RESUME({ id: 'inexistente' }) === false, 'punto nulo o desconocido → false (se juega desde el inicio)');
  const b = make({ hudThrows: true }); ok(b.win.STORY_RESUME({ id: 'calle' }) === false, 'si algo falla al reconstruir → false, sin lanzar excepción');
  const c = make(); c.win.STORY_RESUME({ id: 'calle', mag: 999, reserve: -5 }); ok(c.api.GUN.mag === 12 && c.api.GUN.reserve === 0, 'munición fuera de rango se limita (12/0)');
}
console.log(fails ? '\n' + fails + ' PRUEBAS FALLARON' : '\nTODAS LAS PRUEBAS PASAN');
process.exit(fails ? 1 : 0);
