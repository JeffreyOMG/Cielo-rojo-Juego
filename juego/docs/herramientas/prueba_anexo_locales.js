// prueba_anexo_locales.js (v175 · PARTE 4 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba los locales: 21 locales medianos y pequeños + 3 anclas + 10 islas; no se pisan entre sí ni invaden la rotonda, a cada local se entra por su puerta con la colisión real (desde el pasillo), las paredes del fondo y los costados frenan (ningún local se escapa al pasillo ni al exterior) y los quioscos no tapan el eje de pasillos y alas. Uso: node docs/herramientas/prueba_anexo_locales.js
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


const Q=A.Q, e=A.circuito.e, i=A.circuito.i, LO=A.locales;
const rel=(u,v)=>[CX+u,CZ+v];
console.log('locales:',LO.length,'| anclas:',A.stats.anclas,'| islas:',A.stats.islas,'| gente:',A.stats.gente,'| luces:',A.lights+'/'+A.MAXL,'| colisionadores del anexo:',A.colls);
chk(LO.length===24&&LO.filter(l=>l.ancla).length===3,'24 locales: 21 medianos/pequeños + 3 anclas ('+LO.length+')');
chk(new Set(LO.map(l=>l.kind)).size>=10,'rubros distintos: '+Array.from(new Set(LO.map(l=>l.kind))).length+' (≥ 10)');
chk(A.cantIslas===10,'10 islas/quioscos del anexo ('+A.cantIslas+'; las galerías del atrio suman otras)');
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
chk(LO.filter(l=>!l.ancla).every(l=>l.W>=5&&l.W<=10)&&LO.filter(l=>l.ancla).every(l=>l.W===22&&l.D===16),'medidas: locales de 5 a 10 m de frente, anclas de 22 × 16 m');
// ---- no se pisan entre sí ni invaden la rotonda ----
{ let bad=[]; for(let a=0;a<LO.length;a++)for(let b=a+1;b<LO.length;b++){ const p=LO[a].rect,q=LO[b].rect; if(p[0]<q[1]-0.3&&p[1]>q[0]+0.3&&p[2]<q[3]-0.3&&p[3]>q[2]+0.3) bad.push(LO[a].name+' × '+LO[b].name); } chk(bad.length===0,'ningún local se superpone con otro'+(bad.length?': '+bad.join(', '):'')); }
{ let bad=[]; LO.forEach(l=>{ const r=l.rect; const nx=Math.max(r[0],Math.min(CX,r[1])), nz=Math.max(r[2],Math.min(CZ,r[3])); const d=Math.hypot(nx-CX,nz-CZ); if(d<A.R+0.5) bad.push(l.name+' ('+d.toFixed(1)+')'); }); chk(bad.length===0,'ningún local toca el muro de la rotonda (R = '+A.R+')'+(bad.length?': '+bad.join(', '):'')); }
// ---- a cada local se entra por la puerta (desde el pasillo) y se frena al fondo y a los costados ----
LO.forEach((l)=>{
  const fr=l.front, ins=l.inside, dx=ins[0]-fr[0], dz=ins[1]-fr[1], dd=Math.hypot(dx,dz), dir=[dx/dd,dz/dd], lat=[dir[1],-dir[0]];
  // entrar: del pasillo (2,6 m frente a la puerta) a 0,9 m dentro
  P.x=MX+fr[0];P.z=MZ+fr[1];P.y=0; for(let k=0;k<420;k++)step(MX+ins[0],MZ+ins[1]); const d1=Math.hypot(P.x-MX-ins[0],P.z-MZ-ins[1]);
  chk(d1<0.7,'se entra a «'+l.name+'» ('+l.kind+', '+l.W+'×'+l.D+') por su puerta (queda a '+d1.toFixed(2)+' m)');
  const line=[fr[0]+dir[0]*2.6,fr[1]+dir[1]*2.6];
  let q=push(ins,[ins[0]+dir[0]*30,ins[1]+dir[1]*30]); const depth=(q[0]-line[0])*dir[0]+(q[1]-line[1])*dir[1];
  chk(depth<l.D+0.1,'«'+l.name+'»: la pared del fondo frena (profundidad '+depth.toFixed(1)+' ≤ '+l.D+')');
  [1,-1].forEach((s)=>{ q=push(ins,[ins[0]+lat[0]*s*(l.W+4),ins[1]+lat[1]*s*(l.W+4)]); const off=Math.abs((q[0]-ins[0])*lat[0]+(q[1]-ins[1])*lat[1]); if(!(off<l.W/2+0.1)) chk(false,'«'+l.name+'»: la pared lateral no frena (se corrió '+off.toFixed(1)+' m)'); });
});
chk(true,'las paredes laterales frenan en los '+LO.length+' locales');
const go=(msg,pts)=>{P.x=MX+pts[0][0];P.z=MZ+pts[0][1];P.y=0;t(msg,pts.slice(1),0);};
// ---- los quioscos no tapan el eje: el circuito sigue libre por el centro de los pasillos y de las alas ----
go('pasillo norte por el centro, de oeste a este (con 2 islas al costado)',[rel(-28,Q),rel(0,Q),rel(20,Q),rel(39.6,Q)]);
go('pasillo sur por el centro',[rel(39.6,-Q),rel(0,-Q),rel(-28,-Q)]);
go('pasillo oeste por el centro',[rel(-Q,-28),rel(-Q,0),rel(-Q,28)]);
go('ala norte por el eje (isla de información al costado)',[pol(45,34),pol(45,44),pol(45,52)]);
go('ala este por el eje',[pol(315,34),pol(315,44),pol(315,52)]);
go('ala oeste por el eje',[pol(135,34),pol(135,44),pol(135,50)]);
go('ala sur por el eje',[pol(225,34),pol(225,44),pol(225,50)]);
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
