// prueba_anexo_plaza.js (v191 · ENTRADA OESTE) — el anexo «Plaza de las Américas» está pegado al atrio: salón cubierto de 24 m (z ±12) de la rotonda al portal del muro oeste del atrio (Plaza de las Flores), Galería Suroeste (planta baja) al sur y pasarelas cortas del anexo a NOROESTE y a la Galería Suroeste. Recorrido con la colisión real, bordes sellados, piso a ras, sin pasarela, y el metro y la avenida oeste en el borde exterior.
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
const Q=A.Q, ZN=A.PLAZA_ZN, XW=m.XW, G=m.galerias, S=A.GSO;
console.log('v191 · salón: x '+A.PLAZA_X0+' … '+A.PLAZA_X1+' · z ±'+ZN+' · rotonda en x '+CX+' · Galería Suroeste x '+S.x0+' … '+S.x1+', z '+S.z0+' … −22,8');
const GARDEN=[[-144,4],[-145,7.2],[-151,9],[-158.5,8.5],[-160.5,6.5],[-168,6],[-168,2]], GARDEN_R=GARDEN.slice().reverse();
// 0 · estructura
chk(CX===-275,'el anexo está en cx = −275 (antes −349, +15 m respecto de v191 previa)');
chk(A.FACHADA_X===undefined,'ya no hay fachada ni plaza exterior (ANEXO.FACHADA_X)');
chk(ZN===12,'el salón mide 24 m de ancho (z ±12)');
chk(!!A.conexion&&!!A.conexionSur,'hay dos pasarelas cortas: anexo → NOROESTE y anexo → Galería Suroeste');
chk(A.conexion&&A.conexion.largo<26&&A.conexionSur&&A.conexionSur.largo<26,'las pasarelas miden ~20 m (largo '+(A.conexion?A.conexion.largo.toFixed(1):'?')+' y '+(A.conexionSur?A.conexionSur.largo.toFixed(1):'?')+')');
chk(A.stats.salon===1&&A.stats.entrada===1&&A.stats.galeria_suroeste===1,'se armaron el salón, la entrada y la Galería Suroeste');
// 1 · recorrido atrio ⇄ rotonda por el eje del salón
P.x=MX-132; P.z=MZ+0; P.y=0;
t('1 · Plaza Central (atrio) → rodea el jardín de las Flores → portal del atrio (z ±8)',[...GARDEN,[-172,0]],0);
t('2 · salón: del portal a la boca de la rotonda por el eje',[[-190,0],[-212,0],[-228,0],[CX+33,0],[CX+25,0]],0);
t('3 · vuelta: rotonda → salón → portal → atrio',[[CX+33,0],[-228,0],[-205,0],[-176,0],...GARDEN_R,[-132,0]],0);
// 2 · galería suroeste: por la abertura del salón, por la pasarela del anexo, y salida al parqueadero
P.x=MX-190; P.z=MZ+0; P.y=0;
t('4 · salón → abertura sur (x −190) → vestíbulo → Galería Suroeste (entre la 1.ª y 2.ª jardinera, hacia el este)',[[-190,-8],[-190,-14],[-190,-28],[-176,-29],[-160,-29]],0);
P.x=MX-190; P.z=MZ-29; P.y=0;
t('5 · galería → fondo → puerta sur al parqueadero (x −150)',[[-192,-38],[-192,-56],[-150,-58],[-150,-66]],0);
P.x=MX-150; P.z=MZ-66; P.y=0;
t('6 · de vuelta: parqueadero → galería → pasarela → pasillo sur del anexo',[[-150,-58],[-192,-56],[-196,-45.3],[-205,-45.3],[-215,-45.3],[A.cx+A.circuito.e-2,-45.3]],0);
P.x=MX+A.cx+A.circuito.e-6; P.z=MZ+45.3; P.y=0;
t('7 · pasillo norte del anexo → pasarela → NOROESTE',[[A.cx+A.circuito.e-4,45.3],[-215,45.3],[-203,45.3]],0);
// 3 · piso a ras en todo el recorrido
{ let bad=[]; for(let x=CX+30;x<=XW+6;x+=1.5)for(const z of [-10,-4,0,4,10]){ const g=w.groundAt(MX+x,MZ+z,0); if(Math.abs(g)>0.01) bad.push([x,z,g]); }
  for(let x=S.x0+2;x<=S.x1-2;x+=4)for(const z of [-22,-30,-40,-55]){ const g=w.groundAt(MX+x,MZ+z,0); if(Math.abs(g)>0.01) bad.push([x,z,g]); }
  chk(bad.length===0,'el piso está a ras (y = 0) en el salón, el portal y la galería'+(bad.length?' · fallas: '+JSON.stringify(bad.slice(0,4)):'')); }
// 4 · lo que debe frenar
{ let q;
  q=push([-160,14],[-182,14]); chk(q[0]>XW,'el muro del atrio frena fuera del portal (z = 14) · x = '+q[0].toFixed(1));
  [-236,-226,-206,-176].forEach(x=>{ q=push([x,8],[x,30]); chk(q[1]<ZN,'el vidrio norte frena en x = '+x+' (z = '+q[1].toFixed(1)+')'); });
  [-236,-226,-206,-176].forEach(x=>{ q=push([x,-8],[x,-30]); chk(q[1]>-ZN,'el vidrio sur frena en x = '+x+' (z = '+q[1].toFixed(1)+')'); });
  q=push([-198,-8],[-198,-30]); chk(q[1]>-ZN,'el vidrio sur frena a 1 m de la abertura (x −198)');
  q=push([-215,0],[-215,30]); chk(q[1]<ZN,'el vidrio norte frena frente a la 3.ª columna');
  q=push([-150,-30],[-150,-45]); chk(q[1]>-34,'la jardinera central frena (z = '+q[1].toFixed(1)+')');
  q=push([S.x0+3,-30],[S.x0-8,-30]); chk(q[0]>S.x0,'la pared oeste de la galería frena fuera del vano (z −30) · x = '+q[0].toFixed(1));
  q=push([-120,-30],[-100,-30]); chk(q[0]<S.x1,'la pared este de la galería frena (x = '+q[0].toFixed(1)+')'); }
// 5 · el metro y la avenida oeste, en el borde exterior
{ const src=require('fs').readFileSync(require('path').join(__dirname,'..','..','dist','refugio_cap2_la_plaza_mundo.js'),'utf8');
  chk(/const AVX = -374, VX = -400/.test(src),'la avenida oeste (x −374) y el metro (x −400) están en el borde exterior, al oeste del anexo (llega a x ≈ −341)');
  chk(!/VX = -234/.test(src),'el metro ya no está en x = −234 (en el medio)');
  chk(/avenue\(300, 24, AVX, 0, true\)/.test(src),'la avenida oeste se dibuja'); }
console.log(all?'\nTODO OK: la Entrada Oeste une el anexo con el atrio':'\nHAY FALLAS');process.exit(all?0:1);
