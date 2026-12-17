// prueba_anexo_completo.js (v180 · PARTE 7 del anexo «Plaza de las Américas») — RECORRIDO DE PUNTA A PUNTA con la colisión real, sin teletransportes: del exterior por la entrada monumental a la rotonda, sube por las escaleras eléctricas al nivel 3, cruza el puente y vuelve a bajar; ala norte → pasillo norte → zona de comidas → pasillo oeste (baños) → pasillo sur → cine (control de boletos, sala 3 hasta la última fila) → de vuelta → ala este → rotonda → entrada. Cada tramo empieza donde terminó el anterior. Uso: node docs/herramientas/prueba_anexo_completo.js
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


const Q=A.Q, YL=A.YL, VC=2.75, rel=(u,v)=>[CX+u,CZ+v], S=A.servicios, CN=A.cine;
P.x=MX-132; P.z=MZ+0; P.y=0;
t('1 · atrio (Plaza Central) → portal → salón cubierto → salón de 24 m → boca de la rotonda',[[-144,4],[-145,7.2],[-151,9],[-158.5,8.5],[-160.5,6.5],[-168,6],[-168,2],[-176,0],[-195,0],[-212,0],[-228,0],rel(33,0),rel(12,0)],0);
t('2 · rotonda: de la boca a las escaleras eléctricas (por el norte de la fuente)',[rel(10,10),rel(-6.5,10),rel(-6.5,VC+0.7)],0);
t('3 · sube por el tramo A y el tramo B al anillo del nivel 3',[rel(-9,VC+0.7),rel(-14.5,VC+0.7),rel(-16.5,VC+0.7)],YL[1]);
t('3b · tramo B hasta el anillo del nivel 3',[rel(-18.5,VC+0.7),rel(-24,VC+0.7),rel(-27.5,VC+0.7)],YL[2]);
t('4 · nivel 3: anillo, puente largo (u = +9) de norte a sur y anillo del sur',[pol(160,28),pol(135,28),pol(112,28),pol(90,27),pol(70,27),rel(8.7,22),rel(8.7,0),rel(8.7,-22),pol(292,27),pol(270,27),pol(225,28),pol(200,28),pol(175,28),rel(-27.5,VC+0.7)],YL[2]);
t('5 · baja por el carril que baja hasta el suelo',[rel(-24,VC-0.7),rel(-19,VC-0.7),rel(-16.5,VC-0.7)],YL[1]);
t('5b · tramo A hasta el suelo',[rel(-15.5,VC-0.7),rel(-9,VC-0.7),rel(-5,VC-0.7)],0);
t('6 · del pie de la escalera al ala norte (entra por la rotonda) y por el eje hasta el pasillo norte',[rel(-6.5,8),rel(6,10),pol(45,16),pol(45,30),pol(45,44),pol(45,52),rel(39.6,Q)],0);
t('7 · pasillo norte hacia el oeste y a la zona de comidas: llega a un puesto',[rel(30,Q),rel(25.5,Q),rel(25.5,52),rel(25.5,65.2),[CX+22.5,CZ+65.2],A.comidas.puestos[4].front],0);
t('7b · de vuelta al pasillo norte y hasta la esquina oeste',[rel(25.5,65.2),rel(25.5,52),rel(25.5,Q),rel(0,Q),rel(-28,Q),rel(-Q,Q)],0);
t('8 · pasillo oeste hacia el sur, entra y sale del baño de hombres',[rel(-Q,28),rel(-Q,21.75),S.banos[0].door,S.banos[0].inside,S.banos[0].door,rel(-Q,21.75),rel(-Q,0)],0);
t('9 · pasillo oeste hasta la esquina sur y pasillo sur hacia el cine',[rel(-Q,-28),rel(-Q,-Q),rel(-20,-Q),rel(17,-Q)],0);
t('10 · cine: entrada de 14 m, lobby, control de boletos y pasillo de salas',[rel(17,-52),rel(18,-58),CN.control.before,CN.control.door,CN.control.after,rel(18,-67)],0);
{ const s=CN.salas[2];
  t('11 · sala 3: puerta, frente a la pantalla y por el pasillo lateral hasta la última fila',[[s.door[0],CZ-67],[s.door[0],CZ-69.2],s.front,[s.aisleL,CZ-72.4],[s.aisleL,CZ-87.2]],3.0);
  t('11b · baja por el pasillo central de la sala y sale al pasillo de salas',[[s.aisleC,CZ-87.2],[s.aisleC,CZ-73],[s.aisleC,CZ-71.8],s.front,[s.door[0],CZ-69.2],[s.door[0],CZ-67]],0); }
t('12 · de vuelta por el control de boletos al lobby y al pasillo sur',[rel(18,-67),CN.control.after,CN.control.door,CN.control.before,rel(18,-52),rel(17,-Q)],0);
t('13 · pasillo sur hacia el este, ala este por el eje y de vuelta a la rotonda',[rel(30,-Q),rel(39.6,-Q),pol(315,52),pol(315,40),pol(315,24),pol(315,14)],0);
t('14 · rotonda → plaza grande → portal → atrio (se sale por donde se entró)',[rel(12,3),rel(33,0),[-228,0],[-212,0],[-195,0],[-176,0],[-168,2],[-168,6],[-160.5,6.5],[-158.5,8.5],[-151,9],[-145,7.2],[-144,4],[-132,0]],0);
console.log(all?'\nTODO OK: el anexo se recorre de punta a punta':'\nHAY FALLAS');process.exit(all?0:1);
