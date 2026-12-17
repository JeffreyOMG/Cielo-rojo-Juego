// prueba_rejilla_colisiones.js (v189) — la rejilla de colisiones (world.colNear) da EXACTAMENTE el mismo resultado que recorrer todas las cajas: posiciones al azar, pegadas a los bordes y adentro de bloques, en los 5 niveles; puertas que se abren y cierran, cajas dinámicas (puertas de ascensor) y un muro que se achica y se restaura (apagón). Además mide el tiempo de cada una.
const fs=require('fs'),vm=require('vm');
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}copy(o){this.x=o.x;this.y=o.y;this.z=o.z;return this}multiplyScalar(){return this}}
const col=()=>({copy(){return this},setHex(){return this},multiply(){return this},multiplyScalar(){return this},set(){return this}});
let meshes=0;
class O3{constructor(...a){this.position=new V3();this.rotation=new V3();this.scale=new V3(1,1,1);this.children=[];this.instanceMatrix={};this.visible=true;this.userData={};this.material={color:col(),opacity:1};this.color=col();this.intensity=1;this.args=a;this.repeat=new V3();this.offset=new V3();meshes++}
 add(...c){c.forEach(k=>{k.parent=this;this.children.push(k)});return this}remove(){}traverse(f){f(this);this.children.forEach(c=>c.traverse&&c.traverse(f))}lookAt(){}
 setAttribute(){return this}makeTranslation(){return this}setMatrixAt(){}setIndex(){return this}rotateX(){return this}rotateY(){return this}rotateZ(){return this}translate(){return this}clone(){return this}}
const THREE=new Proxy({Vector3:V3,Color:O3},{get:(t,k)=>k in t?t[k]:(/^[A-Z]/.test(String(k))?(typeof k==='string'&&/Blending|Side|Wrapping/.test(k)?1:O3):undefined)});
const doc={createElement:()=>({style:{},getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})}),body:{}};
const toon=new Proxy({},{get:()=>(..._)=>new O3()});
const L={attach(){},halo(){},setMood(){},onChange(){},ambK:1,sunK:1,tintAmb:col(),tintSun:col(),shaft(){}};
const ctx={Fire:{make:()=>({update(){},g:new O3(),setLevel(){}})},Vehicles:{build:()=>new O3(),halfLength:()=>2.5},NPC:class extends O3{},Characters:new Proxy({},{get:()=>()=>new O3()}),THREE,document:doc,Toon:toon,Lighting:L,LAYOUT2:{z0:300,laneZ:297,xStart:70,xCar0:34,stopX:-289,xAveEnd:-303,xJ:-312,plazaX0:-321,plazaX1:-396,refugeX:-397},console,Math,performance:{now:()=>0},window:{}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','dist','refugio_cap2_la_plaza_mundo.js'),'utf8')+';this.World=World;',ctx);


const scene=new O3();
const w=ctx.World.build(scene);
const m=w.mall.show(); const MX=m.x, MZ=m.z;
let ok=true; const chk=(c,msg)=>{console.log((c?'OK  ':'MAL ')+msg); ok=ok&&c;};
const cols=w.colliders;
chk(typeof w.colNear==='function'&&typeof w.colTouch==='function','el mundo ofrece colNear y colTouch');
chk(cols.length>10000,'hay '+cols.length+' cajas de colisión');

// ---- el jugador, tal cual (motor/player/03_…): colisión estática en 3 pasadas, con y sin rejilla ----
function run(pos,r,near,x0,z0){ const py=pos.y||0, N=near?near.length:cols.length;
  for(let k=0;k<N;k++){ const c=cols[near?near[k]:k];
    if((c.y1!==undefined&&py>=c.y1-0.25)||(c.y0!==undefined&&py+1.7<=c.y0+0.25))continue;
    const cx=Math.max(c.minX,Math.min(pos.x,c.maxX)),cz=Math.max(c.minZ,Math.min(pos.z,c.maxZ)); const dx=pos.x-cx,dz=pos.z-cz,dist=Math.hypot(dx,dz);
    if(dist<r){ if(dist>0.0001){pos.x+=dx/dist*(r-dist);pos.z+=dz/dist*(r-dist);} else { const l=pos.x-c.minX,rr=c.maxX-pos.x,t=pos.z-c.minZ,bt=c.maxZ-pos.z,mm=Math.min(l,rr,t,bt); if(mm===l)pos.x=c.minX-r; else if(mm===rr)pos.x=c.maxX+r; else if(mm===t)pos.z=c.minZ-r; else pos.z=c.maxZ+r; }
      if(near&&(Math.abs(pos.x-x0)>0.8||Math.abs(pos.z-z0)>0.8)) return true; } }
  return false; }
function statico(pos,r,grid){ const near=grid?w.colNear(pos.x,pos.z,r):null, x0=pos.x,z0=pos.z; if(near&&run(pos,r,near,x0,z0)){ pos.x=x0; pos.z=z0; run(pos,r,null,x0,z0); } else if(!near) run(pos,r,null,x0,z0); }
const collide=(pos,grid)=>{ statico(pos,0.38,grid); statico(pos,0.38,grid); statico(pos,0.38,grid); };
let seed=12345; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const YS=[0,4.6,9.2,13.8,18.4];
function comparar(puntos,nombre){ let mal=0,peor=0,ej=null;
  for(const p of puntos){ const a={x:p.x,y:p.y,z:p.z}, b={x:p.x,y:p.y,z:p.z}; collide(a,false); collide(b,true); const d=Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z)); if(d>1e-9){mal++; if(d>peor){peor=d;ej=p;}} }
  chk(mal===0,nombre+': '+puntos.length+' posiciones, '+mal+' con diferencia'+(mal?' (peor '+peor.toFixed(3)+' m en '+JSON.stringify(ej)+')':'')); }
const azar=[]; for(let i=0;i<6000;i++) azar.push({x:MX-430+rnd()*480,y:YS[(rnd()*5)|0],z:MZ-130+rnd()*260});
comparar(azar,'puntos al azar por todo el mall y el anexo');
const bordes=[]; for(let i=0;i<8000;i++){ const c=cols[(rnd()*cols.length)|0]; if(!(c.maxX-c.minX<1e4)) continue; const y=c.y0!==undefined?c.y0+0.5:YS[(rnd()*5)|0]; const side=(rnd()*4)|0, t=rnd();
  const x=side<2?c.minX+(c.maxX-c.minX)*t:(side===2?c.minX-0.2+rnd()*0.3:c.maxX-0.1+rnd()*0.3), z=side>=2?c.minZ+(c.maxZ-c.minZ)*t:(side===0?c.minZ-0.2+rnd()*0.3:c.maxZ-0.1+rnd()*0.3); bordes.push({x,y,z}); }
comparar(bordes,'puntos pegados a los bordes de cajas reales');
const dentro=[]; for(let i=0;i<3000;i++){ const c=cols[(rnd()*cols.length)|0]; if(!(c.maxX-c.minX<60&&c.maxZ-c.minZ<60)) continue; dentro.push({x:c.minX+(c.maxX-c.minX)*rnd(),y:c.y0!==undefined?c.y0+0.5:0,z:c.minZ+(c.maxZ-c.minZ)*rnd()}); }
comparar(dentro,'puntos adentro de los bloques (empujón largo)');
// recorridos: caminar con pasos de 0,12 m por pasillos reales
const paseo=[]; { let x=MX-60,z=MZ; for(let i=0;i<4000;i++){ x+=(rnd()-0.5)*0.25; z+=(rnd()-0.5)*0.25; paseo.push({x,y:0,z}); } }
comparar(paseo,'paseo corto por el atrio');

// ---- puertas del mall: abrir y cerrar mueven la caja (splice/push) ----
const puertas=(w.doors||[]).filter(d=>d&&d.col); chk(puertas.length>0,'hay '+puertas.length+' puertas con caja de colisión');
let malP=0; for(const d of puertas.slice(0,6)){ const c=d.col; const pts=[]; for(let i=0;i<300;i++) pts.push({x:c.minX-0.6+rnd()*(c.maxX-c.minX+1.2),y:c.y0!==undefined?c.y0+0.5:0,z:c.minZ-0.6+rnd()*(c.maxZ-c.minZ+1.2)});
  for(let est=0;est<3;est++){ w.toggleDoor(d); for(const p of pts){const a={...p},b={...p};collide(a,false);collide(b,true); if(Math.abs(a.x-b.x)>1e-9||Math.abs(a.z-b.z)>1e-9) malP++;} } }
chk(malP===0,'puertas abiertas/cerradas: la rejilla se rearma y coincide ('+malP+' diferencias)');
// ---- cajas dinámicas (puertas de ascensor: se mueven a 1e9 y vuelven) ----
const dinam=cols.filter(c=>c.dyn); chk(dinam.length>=3,'cajas marcadas dyn (puertas de ascensor): '+dinam.length);
let malD=0; for(const c of dinam){ const o={minX:c.minX,maxX:c.maxX,minZ:c.minZ,maxZ:c.maxZ}; const pts=[]; for(let i=0;i<200;i++) pts.push({x:o.minX-0.6+rnd()*(o.maxX-o.minX+1.2),y:c.y0+0.5,z:o.minZ-0.6+rnd()*(o.maxZ-o.minZ+1.2)});
  for(const ab of [true,false,true,false]){ if(ab){c.minX=c.maxX=c.minZ=c.maxZ=1e9;}else{c.minX=o.minX;c.maxX=o.maxX;c.minZ=o.minZ;c.maxZ=o.maxZ;}
    for(const p of pts){const a={...p},b={...p};collide(a,false);collide(b,true); if(Math.abs(a.x-b.x)>1e-9||Math.abs(a.z-b.z)>1e-9) malD++;} } }
chk(malD===0,'puertas de ascensor abriendo/cerrando cada cuadro: coincide ('+malD+' diferencias)');
// ---- muro del apagón: se achica, se agrega otro y se restaura ----
{ const wl=cols.find(q=>Math.abs(q.minX-(MX+33.85))<0.05&&q.minZ<MZ-10&&q.maxZ>MZ+10); chk(!!wl,'existe el muro del apagón (x = MX+33,85)');
  if(wl){ const a0=wl.minZ,b0=wl.maxZ; const pts=[]; for(let i=0;i<800;i++) pts.push({x:wl.minX-0.8+rnd()*(wl.maxX-wl.minX+1.6),y:0,z:MZ-22+rnd()*44}); let mal=0;
    const cmp=()=>{ for(const p of pts){const a={...p},b={...p};collide(a,false);collide(b,true); if(Math.abs(a.x-b.x)>1e-9||Math.abs(a.z-b.z)>1e-9) mal++;} };
    cmp(); wl.minZ=MZ-17.3; wl.maxZ=MZ-2.9; const w2={minX:wl.minX,maxX:wl.maxX,minZ:MZ+2.9,maxZ:MZ+17.3}; cols.push(w2); w.colTouch(); cmp();
    wl.minZ=a0; wl.maxZ=b0; cols.splice(cols.indexOf(w2),1); w.colTouch(); cmp();
    chk(mal===0,'muro del apagón: achicado, con muro nuevo y restaurado coincide ('+mal+' diferencias)'); } }
// ---- tiempos ----
{ const N=3000, pts=[]; for(let i=0;i<N;i++) pts.push({x:MX-100+(i%50),y:0,z:MZ-10+(i%7)});
  const t=(g)=>{ const s=process.hrtime.bigint(); for(const p of pts){ const q={...p}; collide(q,g);} return Number(process.hrtime.bigint()-s)/1e6/N; };
  t(false);t(true); const a=t(false), b=t(true); console.log('     tiempo por cuadro (3 pasadas): recorrer todo '+a.toFixed(3)+' ms · con rejilla '+b.toFixed(4)+' ms ('+(a/b).toFixed(0)+'×)'); chk(b<a/5,'la rejilla es al menos 5× más rápida'); }
console.log(ok?'\nTODO OK':'\nHAY FALLAS'); process.exit(ok?0:1);
