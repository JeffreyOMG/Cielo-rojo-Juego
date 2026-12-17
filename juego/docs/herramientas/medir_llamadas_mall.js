// medir_llamadas_mall.js (v206) — arma el mundo del cap. 2 con three.js REAL (sin GPU), muestra el mall (con StaticBatch) y estima las LLAMADAS DE DIBUJO
// por vista: 300 puntos al azar en las 4 plantas, con recorte por frustum y el recorte por distancia del motor (niebla 300 m, detalle 150 m).
// Uso: THREE_PATH=ruta/a/three node docs/herramientas/medir_llamadas_mall.js   (necesita three r128: `npm i three@0.128.0`). CELLS='const CELL = ...;' prueba otros tamaños de zona.
// Referencia (p50 / p90 / máx): v205 653/1036/1409 → v206 466/701/934 → v207 346/492/644 llamadas.
const fs=require('fs'),vm=require('vm'),path=require('path');
const R=path.join(__dirname,'..','..')+path.sep;
const THREE=require(process.env.THREE_PATH||'three');
const g2d=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):()=>{},set:()=>true});
const doc={createElement:()=>({style:{},width:0,height:0,getContext:g2d,addEventListener(){},appendChild(){}}),body:{appendChild(){}},getElementById:()=>null,fonts:{load:()=>Promise.resolve()},addEventListener(){}};
const win={addEventListener(){},innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:()=>({matches:false})};
const ctx={THREE,document:doc,window:win,console,Math,performance:{now:()=>0},setTimeout,clearTimeout,Promise,
 Fire:{make:()=>({update(){},g:new THREE.Group(),setLevel(){}})},Vehicles:{build:()=>new THREE.Group(),halfLength:()=>2.5},NPC:class extends THREE.Group{},Characters:new Proxy({},{get:()=>()=>new THREE.Group()}),
 LAYOUT2:{z0:300,laneZ:297,xStart:70,xCar0:34,stopX:-289,xAveEnd:-303,xJ:-312,plazaX0:-321,plazaX1:-396,refugeX:-397}};
ctx.self=ctx; vm.createContext(ctx);
const load=(f,extra='')=>vm.runInContext(fs.readFileSync(R+f,'utf8')+extra,ctx,{filename:f});
for(const f of ['motor/toon.js','motor/lightpool.js','motor/lighting.js']){ try{ load(f); }catch(e){ console.log('carga',f,e.message.slice(0,120)); } }
{ let src=fs.readFileSync(R+'dist/refugio_cap2_la_plaza_mundo.js','utf8');
  if(process.env.CELLS){ const a='const CELL = { x: 36, z: 40, y: 9.4 }, CELL_T = { x: 12, z: 14, y: 4.7 };'; if(!src.includes(a)) throw new Error('no CELL'); src=src.replace(a,process.env.CELLS); }
  vm.runInContext(src+';this.World=World;',ctx,{filename:'mundo'}); }
const scene=new THREE.Scene();
let t0=Date.now(); const w=ctx.World.build(scene); console.log('build',Date.now()-t0,'ms · hijos',scene.children.length);
t0=Date.now(); const M=w.mall.show(); console.log('mall.show',Date.now()-t0,'ms · hijos',scene.children.length, 'M.x,z', M.x, M.z, Object.keys(M).slice(0,20).join(','));



scene.updateMatrixWorld(true);
const vis=(o)=>{ for(let p=o;p;p=p.parent) if(p.visible===false) return false; return true; };
let meshes=[],lights=[],other={};
scene.traverse((o)=>{ if(o.isLight) lights.push(o); if((o.isMesh||o.isInstancedMesh||o.isSkinnedMesh)&&vis(o)) meshes.push(o); else if((o.isPoints||o.isLine||o.isSprite)&&vis(o)) other[o.type]=(other[o.type]||0)+1; });
const tri=(m)=>{const g=m.geometry; return (g.index?g.index.count:(g.attributes.position?g.attributes.position.count:0))/3; };
console.log('meshes visibles',meshes.length,'· luces',lights.length,lights.reduce((a,l)=>{a[l.type]=(a[l.type]||0)+1;return a;},{}),'· otros',JSON.stringify(other));
console.log('triángulos totales',Math.round(meshes.reduce((a,m)=>a+tri(m),0)/1000)+'k');
// por tamaño de geometría: cuántas mallas "chicas" quedan sueltas
const small=meshes.filter(m=>tri(m)<200), dyn=meshes.filter(m=>m.userData&&m.userData.dyn);
console.log('mallas <200 tri:',small.length,'· marcadas dyn:',dyn.length);
// materiales distintos
const mats=new Set(meshes.map(m=>Array.isArray(m.material)?m.material[0]:m.material)); console.log('materiales distintos',mats.size);
// top por padre (nombre/tipo) de mallas sueltas
const byParent={}; meshes.forEach(m=>{ const k=(m.parent&&m.parent!==scene?'grupo:'+(m.parent.name||m.parent.type)+'/'+(m.parent.children.length):'raíz')+(m.userData.dyn?' [dyn]':''); byParent[k]=(byParent[k]||0)+1; });
console.log(Object.entries(byParent).sort((a,b)=>b[1]-a[1]).slice(0,12));
// vistas: 400 puntos aleatorios en las 4 plantas
const MX=M.x,MZ=M.z; const cam=new THREE.PerspectiveCamera(70,16/9,0.1,300); const fr=new THREE.Frustum(), pm=new THREE.Matrix4(); const sph=new THREE.Sphere();
const res=[]; let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
meshes.forEach(m=>{ if(!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); });
for(let i=0;i<300;i++){
  const k=Math.floor(rnd()*4), x=MX-190+rnd()*200, z=MZ-70+rnd()*140, y=M.FY[k]+1.6, yaw=rnd()*Math.PI*2;
  cam.position.set(x,y,z); cam.lookAt(x+Math.cos(yaw)*10,y,z+Math.sin(yaw)*10); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
  let c=0,t=0; for(const m of meshes){ const u=m.userData; sph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
    if(u.batch!==undefined&&u.batch!=='big'){ const d=sph.center.distanceTo(cam.position)-sph.radius; if(d>300||(u.detail&&d>150)) continue; }
    if(m.frustumCulled!==false&&!fr.intersectsSphere(sph)) continue; c++; t+=tri(m); }
  res.push({k,c,t});
}
res.sort((a,b)=>a.c-b.c); const q=(p)=>res[Math.floor(p*(res.length-1))];
console.log('RESULTADO llamadas/vista (con recorte del motor): p50',q(.5).c,'p90',q(.9).c,'máx',q(1).c,'· tri p50',Math.round(q(.5).t/1000)+'k p90',Math.round(q(.9).t/1000)+'k · bloques',meshes.length);
const bat=meshes.filter(m=>m.userData.batch!==undefined);
const sig=(m)=>{const mt=Array.isArray(m.material)?m.material[0]:m.material; return mt.type.replace('Material','')+(mt.transparent?' T'+mt.opacity:'')+(mt.map?' map':'')+(mt.vertexColors?' vc':'')+(mt.side===2?' 2cara':'');};
const ms={}; bat.forEach(m=>{const k=sig(m); (ms[k]=ms[k]||{n:0,tri:0}); ms[k].n++; ms[k].tri+=tri(m);});
console.log('bloques',bat.length,'sin fusionar',meshes.length-bat.length); console.log(Object.entries(ms).sort((a,b)=>b[1].n-a[1].n).slice(0,10).map(([k,v])=>k+' → '+v.n+' bloques · '+Math.round(v.tri/1000)+'k tri'));
