// prueba_timewarp.js (v164) — mantener una tecla durante una cinemática acelera el tiempo; fuera de cinemática no. Uso: node docs/herramientas/prueba_timewarp.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const L={};const win={__CUTSCENE:false,addEventListener:(t,f)=>{(L[t]=L[t]||[]).push(f)},setTimeout,setInterval,clearTimeout,clearInterval,requestAnimationFrame:(f)=>setTimeout(()=>f(performance.now()),4)};
const ctx={window:win,performance:{now:()=>performance.now()},document:{body:{appendChild(){}},createElement:()=>({style:{}})},navigator:{},console,setInterval,setTimeout};
const real=performance; ctx.performance={now:()=>real.now()}; win.performance=ctx.performance;
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','..','motor','timewarp.js'),'utf8'),ctx);
const fire=(t,e)=>(L[t]||[]).forEach(f=>f(e));
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'OK  ':'FALLA ')+m);if(!c)fails++;};
(async()=>{
  // 1) sin tecla: un setTimeout de 400 ms tarda ~400 ms
  let t0=real.now();await new Promise(r=>win.setTimeout(r,400));let d=real.now()-t0;ok(d>350&&d<600,'sin tecla: 400 ms tardan '+Math.round(d)+' ms');
  // 2) tecla apretada FUERA de cinemática: no acelera
  fire('keydown',{code:'KeyW',repeat:false});win.__CUTSCENE=false;await sleep(700);
  t0=real.now();await new Promise(r=>win.setTimeout(r,400));d=real.now()-t0;ok(d>350,'tecla fuera de cinemática: no acelera ('+Math.round(d)+' ms)');fire('keyup',{code:'KeyW'});
  // 3) tecla apretada ANTES de la cinemática y mantenida: tampoco
  fire('keydown',{code:'KeyD',repeat:false});win.__CUTSCENE=true;await sleep(700);
  t0=real.now();await new Promise(r=>win.setTimeout(r,400));d=real.now()-t0;ok(d>350,'tecla que ya estaba apretada al empezar la cinemática: no acelera ('+Math.round(d)+' ms)');fire('keyup',{code:'KeyD'});
  // 4) tecla apretada DURANTE la cinemática y mantenida: acelera (3000 ms virtuales en ~0,5 s + 2500/5)
  fire('keydown',{code:'Space',repeat:false});await sleep(600);
  t0=real.now();let v0=win.performance.now();await new Promise(r=>win.setTimeout(r,3000));d=real.now()-t0;ok(d<900,'cinemática + tecla mantenida: 3000 ms pasan en '+Math.round(d)+' ms (×'+(3000/d).toFixed(1)+')');
  ok(win.__TIMEWARP.warping(),'__TIMEWARP.warping() = true');
  // 5) soltar: vuelve a velocidad normal
  fire('keyup',{code:'Space'});t0=real.now();await new Promise(r=>win.setTimeout(r,400));d=real.now()-t0;ok(d>350,'al soltar vuelve a lo normal ('+Math.round(d)+' ms)');
  // 6) setInterval y clearTimeout
  let n=0;const id=win.setInterval(()=>n++,100);await sleep(550);win.clearInterval(id);const n1=n;await sleep(300);ok(n1>=4&&n===n1,'setInterval corre y clearInterval lo corta ('+n1+' veces)');
  let fired=false;const tid=win.setTimeout(()=>fired=true,50);win.clearTimeout(tid);await sleep(120);ok(!fired,'clearTimeout cancela');
  // 7) pausa: no acelera
  win.__PAUSED=true;fire('keydown',{code:'KeyQ',repeat:false});await sleep(600);t0=real.now();await new Promise(r=>win.setTimeout(r,400));d=real.now()-t0;ok(d>350,'en pausa no acelera');fire('keyup',{code:'KeyQ'});
  console.log(fails?'HAY FALLAS':'TODO OK');process.exit(fails?1:0);
})();
