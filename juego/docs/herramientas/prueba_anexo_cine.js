// prueba_anexo_cine.js (v177 · PARTE 6 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba el cine: fachada con entrada de 14 m, lobby con boletería de 3 ventanillas y dulcería, control de boletos como único paso al pasillo de salas (se prueba bloqueando la puerta), 2 baños señalizados y 8 salas con 12 filas escalonadas (se sube por los pasillos laterales y el central a 3 m de altura, las butacas frenan, las paredes no se escapan). Uso: node docs/herramientas/prueba_anexo_cine.js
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
const m=w.mall.show(); const MX=m.x, MZ=m.z, FY=m.FY, D=m.data, VZ=m.VZ, WZ=m.WZ, DZ=m.DZ, ZG=VZ+2.9, PX=m.PX;
const P={x:MX-247,y:0,z:MZ+0};
function collide(){const r=0.38;for(let pass=0;pass<3;pass++){for(const c of w.colliders){const py=P.y;if((c.y1!==undefined&&py>=c.y1-0.25)||(c.y0!==undefined&&py+1.7<=c.y0+0.25))continue;const cx=Math.max(c.minX,Math.min(P.x,c.maxX)),cz=Math.max(c.minZ,Math.min(P.z,c.maxZ));const dx=P.x-cx,dz=P.z-cz,d=Math.hypot(dx,dz);if(d<r){if(d>1e-4){P.x+=dx/d*(r-d);P.z+=dz/d*(r-d);}else{const l=P.x-c.minX,rr=c.maxX-P.x,t=P.z-c.minZ,b=c.maxZ-P.z,mm=Math.min(l,rr,t,b);if(mm===l)P.x=c.minX-r;else if(mm===rr)P.x=c.maxX+r;else if(mm===t)P.z=c.minZ-r;else P.z=c.maxZ+r;}}}}}
function step(tx,tz,dt=1/60){const dx=tx-P.x,dz=tz-P.z,d=Math.hypot(dx,dz);if(d>1e-6){const s=Math.min(3.3*dt,d);P.x+=dx/d*s;P.z+=dz/d*s;}collide();const gy=w.groundAt(P.x,P.z,P.y);P.y+=(gy-P.y)*Math.min(1,dt*16);if(Math.abs(gy-P.y)<0.002)P.y=gy;}
function walk(label,pts,expectY){let ok=true;for(const [x,z] of pts){let n=0;while(Math.hypot(MX+x-P.x,MZ+z-P.z)>0.25&&n++<4000)step(MX+x,MZ+z);if(n>=4000){ok=false;console.log('  ATASCADO en',label,'→',x,z,'quedó en',(P.x-MX).toFixed(1),(P.z-MZ).toFixed(1),'y',P.y.toFixed(2));break;}}
  const y=P.y;const good=ok&&(expectY===undefined||Math.abs(y-expectY)<0.15);console.log((good?'OK  ':'MAL ')+label+' · y='+y.toFixed(2)+' en ('+(P.x-MX).toFixed(1)+','+(P.z-MZ).toFixed(1)+')');return good;}
let all=true;const t=(...a)=>{all=walk(...a)&&all;};
// ---- ayudas del anexo ----
const A=m.anexo; const CX=A.cx, CZ=A.cz, R=A.R;
const chk=(cond,msg)=>{console.log((cond?'OK  ':'MAL ')+msg); all=cond&&all;};
const loc=()=>[P.x-MX,P.z-MZ];
const pol=(a,r)=>[CX+r*Math.cos(a*Math.PI/180),CZ+r*Math.sin(a*Math.PI/180)];
// intenta ir de a (local) hacia b (local) y devuelve cuánto avanzó
function push(a,b){P.x=MX+a[0];P.z=MZ+a[1];P.y=0;let n=0;while(Math.hypot(MX+b[0]-P.x,MZ+b[1]-P.z)>0.25&&n++<3000)step(MX+b[0],MZ+b[1]);return loc();}


const CN=A.cine, e=A.circuito.e, rel=(u,v)=>[CX+u,CZ+v];
const go=(msg,pts,y)=>{P.x=MX+pts[0][0];P.z=MZ+pts[0][1];P.y=0;t(msg,pts.slice(1),y||0);};
const gY=(x,z)=>w.groundAt(MX+x,MZ+z,9);
console.log('cine: salas',CN.salas.length,'| baños',CN.banos.length,'| taquillas',CN.boleteria.length,'| luces:',A.lights+'/'+A.MAXL,'| colisionadores del anexo:',A.colls,'| pisos:',w.floors.length);
chk(CN.salas.length===8&&CN.salas.every(s=>s.rows===12&&Math.abs(s.topY-3)<1e-9),'8 salas de 12 filas escalonadas, la última a 3,0 m');
chk(new Set(CN.salas.map(s=>s.title)).size===8,'8 películas distintas en cartelera');
chk(CN.boleteria.length===3&&CN.banos.length===2&&CN.banos.map(b=>b.nombre).join('|')==='HOMBRES ♂|MUJERES ♀','boletería de 3 ventanillas y 2 baños señalizados');
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
// ---- fachada y lobby ----
[11,13,17,21,23].forEach((u)=>{ P.x=MX+CX+u;P.z=MZ+CZ-48.5;P.y=0; for(let k=0;k<200;k++)step(MX+CX+u,MZ+CZ-54); chk(Math.abs(P.z-MZ-CZ+54)<0.6,'se entra al cine por u = '+u+' (llega a v = '+(P.z-MZ-CZ).toFixed(1)+')'); });
{ let q=push(rel(5,-48.5),rel(5,-56)); chk(q[1]-CZ>-50.3,'la fachada (u 0…10) frena (v = '+(q[1]-CZ).toFixed(2)+')'); q=push(rel(30,-48.5),rel(30,-56)); chk(q[1]-CZ>-50.3,'la fachada (u 24…35) frena'); }
go('del pasillo sur al lobby y a la boletería',[rel(17,-45.3),rel(17,-52),rel(17,-57),rel(8,-57),CN.boleteria[1]]);
CN.boleteria.forEach((b,k)=>go('se llega a la taquilla '+(k+1),[rel(17,-57),rel(8,-57),b]));
{ let q=push(CN.boleteria[1],[CN.boleteria[1][0]-6,CN.boleteria[1][1]]); chk(q[0]-CX>2.9,'el mostrador de la boletería frena (u = '+(q[0]-CX).toFixed(2)+')'); q=push(rel(31.9,-57),rel(40,-57)); chk(q[0]-CX<33.2,'el mostrador de la dulcería frena (u = '+(q[0]-CX).toFixed(2)+')'); }
go('se llega a la dulcería',[rel(17,-57),rel(25,-57),CN.dulceria]);
// ---- control de boletos: única puerta al pasillo de salas ----
go('control de boletos: del lobby a la puerta de 3 m y al pasillo de salas',[rel(18,-55),CN.control.before,CN.control.door,CN.control.after,rel(18,-67.5)]);
{ let q=push(rel(8,-62),rel(8,-72)); chk(q[1]-CZ>-64.2,'la pared del control frena fuera de la puerta (v = '+(q[1]-CZ).toFixed(2)+')'); q=push(rel(30,-60),rel(48,-60)); chk(q[0]-CX<36.1,'la pared este del lobby frena (u = '+(q[0]-CX).toFixed(2)+')'); q=push(rel(2,-57),rel(-8,-57)); chk(q[0]-CX>-0.1,'la pared oeste del lobby frena'); }
// única entrada: con la puerta del control bloqueada, el pasillo de salas, los baños y las salas NO se alcanzan desde el pasillo sur
{ const gate={minX:MX+CX+16.5,maxX:MX+CX+19.5,minZ:MZ+CZ-64.3,maxZ:MZ+CZ-63.7}; w.colliders.push(gate);
  const X0=CX-3,X1=CX+72,Z0=CZ-95,Z1=CZ-44, s05=0.5, nx=Math.floor((X1-X0)/s05)+1, nz=Math.floor((Z1-Z0)/s05)+1, seen=new Uint8Array(nx*nz), idx=(a,b)=>a*nz+b;
  const cols=w.colliders.filter(c=>!(c.y1!==undefined&&0>=c.y1-0.25)&&!(c.y0!==undefined&&1.7<=c.y0+0.25)&&c.maxX>MX+X0&&c.minX<MX+X1&&c.maxZ>MZ+Z0&&c.minZ<MZ+Z1);
  const free=(x,z)=>{ const XX=MX+x,ZZ=MZ+z; for(const c of cols){ const dx=Math.max(c.minX-XX,0,XX-c.maxX),dz=Math.max(c.minZ-ZZ,0,ZZ-c.maxZ); if(dx*dx+dz*dz<0.38*0.38) return false; } return true; };
  const toI=(x,z)=>[Math.round((x-X0)/s05),Math.round((z-Z0)/s05)], st=[toI(CX+17,CZ-45.3)]; seen[idx(st[0][0],st[0][1])]=1;
  while(st.length){ const [a,b]=st.pop(); for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a2=a+da,b2=b+db; if(a2<0||b2<0||a2>=nx||b2>=nz||seen[idx(a2,b2)]||!free(X0+a2*s05,Z0+b2*s05)) continue; seen[idx(a2,b2)]=1; st.push([a2,b2]); } }
  const reach=(u,v)=>{ const [a,b]=toI(CX+u,CZ+v); return !!seen[idx(a,b)]; };
  chk(reach(17,-57),'(prueba del paso) con la puerta del control cerrada: el lobby SÍ se alcanza');
  chk(!reach(34,-67)&&!reach(2,-67)&&!reach(60,-67),'con la puerta del control cerrada: el pasillo de salas NO se alcanza');
  chk(CN.salas.every(s=>!reach(s.front[0]-CX,s.front[1]-CZ)),'con la puerta del control cerrada: ninguna de las 8 salas se alcanza');
  chk(CN.banos.every(b=>!reach(b.inside[0]-CX,b.inside[1]-CZ)),'con la puerta del control cerrada: los baños del cine no se alcanzan');
  w.colliders.splice(w.colliders.indexOf(gate),1); }
// ---- pasillo de salas y baños ----
go('pasillo de salas de punta a punta',[rel(1.5,-67),rel(34,-67),rel(66.5,-67)]);
CN.banos.forEach((b)=>{ go('se entra al baño '+b.nombre+' desde el pasillo de salas',[[b.door[0],CZ-67],b.door,b.inside]); const q=push(b.inside,[b.inside[0],b.inside[1]+12]); chk(q[1]<b.rect[3]+0.01,b.nombre+': la pared norte frena'); });
// ---- las 8 salas ----
CN.salas.forEach((s)=>{
  const tag='SALA '+s.n+' «'+s.title+'»';
  go(tag+': del pasillo por la puerta al frente de la sala',[[s.door[0],CZ-67],[s.door[0],CZ-69.2],s.front]);
  go(tag+': por el pasillo lateral hasta la última fila (y = 3,0)',[s.front,[s.aisleL,CZ-72.4],[s.aisleL,CZ-87.2]],3.0);
  go(tag+': por el pasillo central hasta la última fila (y = 3,0)',[[s.aisleC,CZ-71.8],[s.aisleC,CZ-73],[s.aisleC,CZ-87.2]],3.0);
  let prev=gY(s.aisleC,CZ-73),maxJump=0,mono=true; for(let v=-73;v>=-87.2;v-=0.05){ const y=gY(s.aisleC,CZ+v); maxJump=Math.max(maxJump,y-prev); if(y<prev-1e-6) mono=false; prev=y; }
  chk(mono&&maxJump<=0.26&&Math.abs(prev-3)<1e-6,tag+': la grada sube sin bajadas ni escalones de más de 0,25 m (salto máx. '+maxJump.toFixed(2)+', arriba '+prev.toFixed(2)+')');
  const bc=(s.blockA[0]+s.blockA[1])/2; P.x=MX+bc;P.z=MZ+CZ-71.8;P.y=0; for(let k=0;k<300;k++)step(MX+bc,MZ+CZ-88); chk(P.z-MZ-CZ>-74.0&&P.y<0.3,tag+': las butacas frenan desde el frente (v = '+(P.z-MZ-CZ).toFixed(2)+', y = '+P.y.toFixed(2)+')');
  const ax=s.aisleC; let q=push([ax,CZ-80],[s.rect[0]-6,CZ-80]); chk(q[0]>=s.rect[0]-0.05,tag+': la pared oeste frena'); q=push([ax,CZ-80],[s.rect[1]+6,CZ-80]); chk(q[0]<=s.rect[1]+0.05,tag+': la pared este frena'); q=push([ax,CZ-86],[ax,CZ-100]); chk(q[1]>=CZ-90.1,tag+': la pared del fondo frena (v = '+(q[1]-CZ).toFixed(2)+')');
});
go('el pasillo de salas sigue libre pasando por las 8 puertas',[rel(1.2,-67),rel(24,-67),rel(48,-67),rel(65,-67)]);
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
