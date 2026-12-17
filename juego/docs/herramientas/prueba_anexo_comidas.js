// prueba_anexo_comidas.js (v176 · PARTE 5 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba la zona de comidas: 8 puestos, 15 mesas con sus sillas, estación de bandejas, 2 baños señalizados y el salón de 35 m abierto al pasillo norte. Con la colisión real: se entra por todo el frente, se llega a cada puesto y a la estación por los pasillos libres, los mostradores no se atraviesan, las mesas frenan, los baños son recintos sellados con su puerta al pasillo y el salón no se escapa por las paredes. Uso: node docs/herramientas/prueba_anexo_comidas.js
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


const C=A.comidas, Q=A.Q, e=A.circuito.e, rel=(u,v)=>[CX+u,CZ+v];
const go=(msg,pts)=>{P.x=MX+pts[0][0];P.z=MZ+pts[0][1];P.y=0;t(msg,pts.slice(1),0);};
console.log('comidas: puestos',C.puestos.length,'| mesas',C.mesas,'(redondas',C.redondas.length+', largas',C.largas.length+')| sillas',C.sillas,'| baños',C.banos.length,'| comensales',C.diners,'| luces:',A.lights+'/'+A.MAXL,'| colisionadores del anexo:',A.colls);
chk(C.puestos.length===8,'8 puestos de comida ('+C.puestos.length+')');
chk(C.redondas.length===12&&C.largas.length===3&&C.mesas===15,'15 mesas: 12 redondas y 3 largas ('+C.mesas+')');
chk(C.sillas>=80,'sillas y bancas del comedor ('+C.sillas+' lugares)');
chk(C.banos.length===2&&C.banos.map(b=>b.nombre).join('|')==='HOMBRES ♂|MUJERES ♀','2 baños señalizados: '+C.banos.map(b=>b.nombre).join(' · '));
chk(C.diners>=6,'hay comensales ('+C.diners+')');
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
// ---- el frente de 35 m está abierto: se entra desde el pasillo por cualquier punto ----
[2,10,17,23,30,34].forEach((u)=>{ P.x=MX+CX+u;P.z=MZ+CZ+48.5;P.y=0; for(let k=0;k<200;k++)step(MX+CX+u,MZ+CZ+53); chk(Math.abs(P.z-MZ-CZ-53)<0.6,'se entra al salón por u = '+u+' (llega a v = '+(P.z-MZ-CZ).toFixed(1)+')'); });
// ---- pasillos libres hasta el fondo ----
go('pasillo libre u = 15,5 desde el pasillo norte hasta el fondo',[rel(15.5,45.3),rel(15.5,52),rel(15.5,65.2)]);
go('pasillo libre u = 25,5 desde el pasillo norte hasta el fondo',[rel(25.5,45.3),rel(25.5,52),rel(25.5,65.2)]);
go('franja libre v = 65,2 de punta a punta del salón',[rel(3,65.2),rel(17,65.2),rel(33,65.2)]);
go('franja libre v = 56,5 entre las filas de mesas',[rel(33,56.5),rel(15.5,56.5),rel(4.2,56.5)]);
// ---- a cada puesto se llega por el pasillo, el mostrador frena y no se entra a la cocina ----
C.puestos.forEach((p,k)=>{
  const fr=p.front, wall=k<7;
  go('se llega al puesto «'+p.name+'»',wall?[rel(15.5,45.3),rel(15.5,52),rel(15.5,65.2),[fr[0],CZ+65.2],fr]:[rel(15.5,45.3),rel(15.5,52),rel(15.5,56.5),fr]);
  const q=push(fr, wall?[fr[0],fr[1]+6]:[fr[0]-6,fr[1]]); const d=wall?(CZ+70-q[1]):(q[0]-CX);
  chk(d>3.2,'«'+p.name+'»: el mostrador frena, no se entra a la cocina (a '+d.toFixed(2)+' m de la pared)');
});
go('estación de bandejas y reciclaje',[rel(15.5,52),rel(15.5,65.2),rel(2.3,65.2),rel(2.3,64)]);
// ---- las mesas frenan ----
{ let q=push(rel(8,52),rel(8,57)); chk(q[1]-CZ<54.5-0.5,'la mesa redonda frena (llega a v = '+(q[1]-CZ).toFixed(2)+' < 54)'); q=push(rel(20.5,55.5),rel(20.5,61)); chk(q[1]-CZ<58.5-0.4,'la mesa larga frena (v = '+(q[1]-CZ).toFixed(2)+')'); }
// ---- el salón no se escapa por las paredes (oeste, este, norte) ----
{ let q=push(rel(10,52),rel(-12,52)); chk(q[0]-CX>-0.05,'pared oeste frena (u = '+(q[0]-CX).toFixed(2)+')'); q=push(rel(20,52),rel(48,52)); chk(q[0]-CX<35.1,'pared este frena (u = '+(q[0]-CX).toFixed(2)+')'); q=push(rel(17.5,65.2),rel(17.5,80)); chk(q[1]-CZ<70.1,'pared norte frena (v = '+(q[1]-CZ).toFixed(2)+')'); }
// ---- los baños: se entra por el pasillo, son recintos sellados ----
C.banos.forEach((b)=>{
  go('se entra al baño '+b.nombre+' desde el pasillo norte',[[b.door[0],CZ+45.3],b.door,b.inside]);
  const x0=b.rect[0],x1=b.rect[1],z1=b.rect[3];
  let q=push(b.inside,[b.inside[0]-10,b.inside[1]]); chk(q[0]>x0-0.01,b.nombre+': la pared oeste frena (x = '+(q[0]-CX).toFixed(2)+')');
  q=push(b.inside,[b.inside[0]+10,b.inside[1]]); chk(q[0]<x1+0.01,b.nombre+': la pared este frena');
  q=push(b.inside,[b.inside[0],b.inside[1]+12]); chk(q[1]<z1+0.01,b.nombre+': la pared norte frena (v = '+(q[1]-CZ).toFixed(2)+' ≤ '+(z1-CZ).toFixed(1)+')');
});
// ---- el circuito del pasillo norte y las alas sigue libre ----
go('pasillo norte por el centro, de oeste a este (con el salón y los baños al costado)',[rel(-28,Q),rel(0,Q),rel(20,Q),rel(39.6,Q)]);
go('del ala norte al pasillo norte y de ahí a la puerta de los baños',[pol(45,40),pol(45,52),rel(39.6,Q),rel(39,45.3)]);
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
