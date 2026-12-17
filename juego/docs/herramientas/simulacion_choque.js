// simulacion_choque.js (v106) — prueba SIN navegador del accidente de la calle: stubs mínimos de THREE; revisa tiempos, sonidos y que los 3 autos no se atraviesen
// uso: node docs/herramientas/simulacion_choque.js
const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'../../historias/refugio/cap1_el_trebol/mundo/17_avenida/03_accidente_de_la_calle.js'),'utf8');
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
class Eul{constructor(){this.x=0;this.y=0;this.z=0;this.order='XYZ'}set(x,y,z,o){this.x=x;this.y=y;this.z=z;if(o)this.order=o}}
class O3{constructor(){this.position=new V3();this.rotation=new Eul();this.scale={x:1,y:1,z:1,setScalar(s){this.x=this.y=this.z=s},set(x,y,z){this.x=x;this.y=y;this.z=z}};this.visible=true;this.userData={};this.children=[]}add(c){this.children.push(c)}}
class Mesh extends O3{constructor(g,m){super();this.geometry=g;this.material=m}}
const geo=()=>class{constructor(){} rotateX(){}};
const THREE={Group:O3,Mesh,BoxGeometry:geo(),PlaneGeometry:geo(),SphereGeometry:geo(),ConeGeometry:geo(),MeshBasicMaterial:class{constructor(o){Object.assign(this,o)}}};
const scene={add(){}};
const Toon={make:(g,c)=>new Mesh(g,{})};
const decal=m=>m; const STREET_ZC=-23.9;
const mk=(x,z,dir,role,crash)=>{const g=new O3();g.position.set(x,0,z);g.rotation.y=dir<0?Math.PI:0;if(role)g.userData.crashRole=role;return{g,dir,crash,hl:2.4,hw:.95,v:2,speed:2}};
function run(xs,label){
  const movers=[mk(xs.A,STREET_ZC+2.5,1,'A',true),mk(xs.B,STREET_ZC-2.5,-1,'B',true),mk(xs.C,STREET_ZC-2.5,-1,'C',true),mk(30,STREET_ZC+2.5,1,null,false)];
  const Lighting={halo:()=>({s:new O3(),on:false})};
  const API={watch:{z:0},onCrash:null}; const evs=[];
  API.onCrash=n=>evs.push(n+'@'+CRt());
  let CRt=()=>0;
  const code=src+'\nreturn {CR,crashStart,crashUpdate,crRig,crBits};';
  const f=new Function('THREE','scene','Toon','decal','STREET_ZC','movers','Lighting','API',code);
  const R=f(THREE,scene,Toon,decal,STREET_ZC,movers,Lighting,API); CRt=()=>R.CR.t.toFixed(2);
  const T1=R.crashStart({}); const frames=[];
  for(let t=0;t<14;t+=1/60){R.crashUpdate(1/60);
    if(Math.abs(t*60%6)<1) frames.push({t:+t.toFixed(2),cars:['A','B','C'].map(k=>{const g=movers.find(m=>m.g.userData.crashRole===k).g;return{k,x:g.position.x,z:g.position.z,yaw:g.rotation.y,sx:g.scale.x}})});}
  return {R,T1,frames,movers,evs};
}
// SAT rectángulos
function rect(c){const hl=2.4*c.sx,hw=.95,cs=Math.cos(c.yaw),sn=-Math.sin(c.yaw);const ax={x:cs,z:sn},bx={x:-sn,z:cs};
 const P=[];for(const a of[-1,1])for(const b of[-1,1])P.push({x:c.x+a*hl*ax.x+b*hw*bx.x,z:c.z+a*hl*ax.z+b*bx.z*hw});return{P,axes:[ax,bx]}}
function overlap(r1,r2){let min=1e9;for(const ax of[...r1.axes,...r2.axes]){const pr=r=>{let lo=1e9,hi=-1e9;for(const p of r.P){const d=p.x*ax.x+p.z*ax.z;lo=Math.min(lo,d);hi=Math.max(hi,d)}return[lo,hi]};
 const a=pr(r1),b=pr(r2);const o=Math.min(a[1],b[1])-Math.max(a[0],b[0]);if(o<=0)return 0;min=Math.min(min,o)}return min}
module.exports={run,rect,overlap};
if(require.main===module){
 const cases={'normal':{A:-24,B:30,C:-85},'A pasó':{A:20,B:30,C:-85},'B pasó':{A:-24,B:-20,C:-85},'todo lejos':{A:-120,B:100,C:130},'B cerca':{A:-30,B:12,C:40}};
 for(const [label,xs] of Object.entries(cases)){
  const r=run(xs,label);console.log('\n==',label,'T1=',r.T1.toFixed(2),'T2=',r.R.CR.T2.toFixed(2),'eventos',r.evs.join(' '));
  let maxOv={AB:0,BC:0,AC:0},when={};
  for(const f of r.frames){const m=Object.fromEntries(f.cars.map(c=>[c.k,c]));
    for(const [n,a,b] of [['AB','A','B'],['BC','B','C'],['AC','A','C']]){const o=overlap(rect(m[a]),rect(m[b]));if(o>maxOv[n]){maxOv[n]=o;when[n]=f.t}}}
  console.log('solape máx (m) y cuándo:',JSON.stringify(maxOv),JSON.stringify(when));
  const last=r.frames[r.frames.length-1];console.log('reposo:',last.cars.map(c=>`${c.k}(${c.x.toFixed(1)},${c.z.toFixed(1)}) yaw ${c.yaw.toFixed(2)} sx ${c.sx.toFixed(2)}`).join(' | '));
 }
}
