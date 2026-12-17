// prueba_anexo_rotonda.js (v172 · PARTE 1 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado, abre el mall y comprueba el anexo: se llega a pie desde la avenida por la plaza exterior, el portal y el corredor abovedado hasta la rotonda; se da la vuelta a la rotonda; se entra a las 4 alas (v173: sin vallas, siguen hasta el circuito: ver prueba_anexo_alas.js); los muros y la fachada frenan; la fuente frena; las luces no pasan del tope. Uso: node docs/herramientas/prueba_anexo_rotonda.js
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
console.log('anexo:',JSON.stringify(A.stats),'| colisionadores del anexo:',A.colls,'| luces:',A.lights+'/'+A.MAXL,'| total colisionadores del mundo:',w.colliders.length);
chk(A.built&&A.lights<=A.MAXL,'el anexo se armó y las luces están dentro del tope');
chk(A.stats.alas===4&&A.stats.rotonda===1&&A.stats.entrada===1,'hay 4 alas, 1 rotonda y 1 entrada');
// 1 · de la avenida al centro de la rotonda, por el portal
P.x=MX-215;P.z=MZ+4;P.y=0;
t('salón → boca de la rotonda',[[-228,6],[-238,2],[CX+33,0]],0);
t('boca → borde de la fuente (a 7 m del centro)',[[CX+10,0],[CX+7,0]],0);
// 2 · vuelta completa por el anillo central (r = 16), sin trabarse
{ const pts=[];for(let a=0;a<=360;a+=10)pts.push(pol(a,16));t('vuelta por la rotonda (r = 16)',pts,0);
  const pts2=[];for(let a=0;a<=360;a+=10)pts2.push(pol(a,28));t('vuelta por el anillo de galería (r = 28)',pts2,0); }
// 3 · cada ala: de la rotonda hasta el final del primer tramo y de vuelta
A.alas.forEach(al=>{ const a=al.ang; t('entrar al '+al.nombre,[pol(a,14),pol(a,R-2),pol(a,R+A.STUB-3)],0); t('volver de '+al.nombre,[pol(a,R),pol(a,14)],0); });
// 4 · lo que debe frenar
{ let q=push(pol(20,16),pol(20,R+10)); chk(Math.hypot(q[0]-CX,q[1]-CZ)<R+0.1,'el muro de la rotonda frena a 20° (queda a r = '+Math.hypot(q[0]-CX,q[1]-CZ).toFixed(1)+' m)');
  q=push(pol(90,16),pol(90,R+10)); chk(Math.hypot(q[0]-CX,q[1]-CZ)<R+0.1,'el muro frena a 90°');
  q=push(pol(180,16),pol(180,R+10)); chk(Math.hypot(q[0]-CX,q[1]-CZ)<R+0.1,'el muro frena a 180°');
  q=push(pol(270,16),pol(270,R+10)); chk(Math.hypot(q[0]-CX,q[1]-CZ)<R+0.1,'el muro frena a 270°');
  A.alas.forEach(al=>{ const a=al.ang; q=push(pol(a,R+A.STUB-6),pol(a,R+A.STUB+4)); const r=Math.hypot(q[0]-CX,q[1]-CZ); chk(r>R+A.STUB,'el '+al.nombre+' ya no tiene valla: sigue más allá de r = '+(R+A.STUB)+' (r = '+r.toFixed(1)+')');
    const d=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)], nn=[-d[1],d[0]], s0=pol(a,R+8), s1=[s0[0]+nn[0]*14,s0[1]+nn[1]*14]; q=push(s0,s1); const side=Math.abs((q[0]-s0[0])*nn[0]+(q[1]-s0[1])*nn[1]); chk(side<6.2,'las paredes del '+al.nombre+' frenan de costado (se corrió '+side.toFixed(1)+' m, ancho 12)'); });
  q=push([CX+10,0],[CX-10,0]); chk(Math.abs(q[1]-CZ)<0.6&&q[0]>CX+4.3,'la fuente frena en el centro (queda en x = '+(q[0]-CX).toFixed(1)+' m del centro)');
  q=push([-226,8],[-226,30]); chk(q[1]<A.PLAZA_ZN,'el vidrio norte del salón frena (z = '+q[1].toFixed(1)+' < '+A.PLAZA_ZN+')');
  q=push([-226,-8],[-226,-30]); chk(q[1]>-A.PLAZA_ZN,'el vidrio sur del salón frena (z = '+q[1].toFixed(1)+' > −'+A.PLAZA_ZN+')'); }
// 5 · la gente del anexo y el piso
chk(P.y===0||Math.abs(P.y)<0.2,'el piso es plano (y = '+P.y.toFixed(2)+')');
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
