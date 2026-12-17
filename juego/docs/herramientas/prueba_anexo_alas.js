// prueba_anexo_alas.js (v173 · PARTE 2 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba el corredor perimetral: las 4 alas ya no tienen valla, las esquinas norte/este son en L y las de oeste/sur en T; se recorre cada circuito completo con la colisión real (rotonda → ala → pasillo → ala → rotonda), las paredes frenan, el interior queda sellado (no se escapa al exterior) y todo el corredor es alcanzable desde la rotonda. Uso: node docs/herramientas/prueba_anexo_alas.js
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
// v191: las tapas este de los pasillos norte y sur tienen un vano de 8 m (pasarelas cortas a NOROESTE y a la Galería Suroeste)
const chk=(cond,msg)=>{console.log((cond?'OK  ':'MAL ')+msg); all=cond&&all;};
const loc=()=>[P.x-MX,P.z-MZ];
const pol=(a,r)=>[CX+r*Math.cos(a*Math.PI/180),CZ+r*Math.sin(a*Math.PI/180)];
// intenta ir de a (local) hacia b (local) y devuelve cuánto avanzó
function push(a,b){P.x=MX+a[0];P.z=MZ+a[1];P.y=0;let n=0;while(Math.hypot(MX+b[0]-P.x,MZ+b[1]-P.z)>0.25&&n++<3000)step(MX+b[0],MZ+b[1]);return loc();}

const Q=A.Q, SW=A.SW, e=Q+SW/2, i=Q-SW/2;
const rel=(u,v)=>[CX+u,CZ+v];
console.log('circuito:',JSON.stringify(A.circuito),'| Q =',Q,'SW =',SW,'| luces:',A.lights+'/'+A.MAXL,'| colisionadores del anexo:',A.colls);
chk(A.built&&A.stats.circuito===1&&A.lights<=A.MAXL,'el circuito se armó una vez y las luces están dentro del tope');
chk(Q>0&&SW>=8&&SW<=12&&A.W>=8&&A.W<=12,'anchos de pasillo entre 8 y 12 m (alas '+A.W+' m, pasillos '+SW+' m)');
// 1 · cada circuito completo, con la colisión real: rotonda → ala → pasillo → ala vecina → rotonda
P.x=MX+CX+14;P.z=MZ+CZ;P.y=0;
t('circuito A · rotonda → ala norte → pasillo norte → ala oeste → rotonda',[pol(45,16),pol(45,32),pol(45,46),pol(45,55),rel(39.6,Q),rel(20,Q),rel(0,Q),rel(-20,Q),rel(-Q,Q),pol(135,55),pol(135,40),pol(135,24),pol(135,14)],0);
t('circuito B · rotonda → ala oeste → pasillo oeste → ala sur → rotonda',[pol(135,30),pol(135,50),rel(-Q,Q-4),rel(-Q,20),rel(-Q,0),rel(-Q,-20),rel(-Q,-Q+4),pol(225,50),pol(225,30),pol(225,14)],0);
t('circuito C · rotonda → ala sur → pasillo sur → ala este → rotonda',[pol(225,30),pol(225,50),rel(-Q,-Q),rel(-20,-Q),rel(0,-Q),rel(20,-Q),rel(39.6,-Q),pol(315,55),pol(315,40),pol(315,24),pol(315,14)],0);
P.x=MX+CX+39.6;P.z=MZ+CZ+Q;P.y=0;
t('vuelta completa al perímetro (sin pasar por la rotonda): norte → oeste → sur',[rel(39.6,Q),rel(0,Q),rel(-Q,Q),rel(-Q,0),rel(-Q,-Q),rel(0,-Q),rel(39.6,-Q)],0);
// 2 · lo que debe frenar
{ let q=push(rel(0,Q),rel(0,Q+12)); chk(q[1]-CZ<e+0.05&&q[1]-CZ>Q,'pared exterior norte frena (v = '+(q[1]-CZ).toFixed(2)+' < '+e+')');
  q=push(rel(0,-Q),rel(0,-Q-12)); chk(CZ-q[1]<e+0.05,'pared exterior sur frena (v = '+(q[1]-CZ).toFixed(2)+')');
  q=push(rel(-Q,16),rel(-Q-12,16)); chk(CX-q[0]<e+0.05,'pared exterior oeste frena (a v = 16, fuera de la ancla; u = '+(q[0]-CX).toFixed(2)+')');
  q=push(rel(28,Q),rel(28,Q-12)); chk(q[1]-CZ>i-0.45,'pared interior norte frena en el tramo macizo (u = 28): no se pasa al bloque central (v = '+(q[1]-CZ).toFixed(2)+' > '+i+')');
  q=push(rel(28,-Q),rel(28,-Q+12)); chk(CZ-q[1]>i-0.45,'pared interior sur frena en el tramo macizo (v = '+(q[1]-CZ).toFixed(2)+')');
  q=push(rel(-Q,28),rel(-Q+12,28)); chk(CX-q[0]>i-0.45,'pared interior oeste frena en el tramo macizo (u = '+(q[0]-CX).toFixed(2)+')');
  q=push(rel(Q+1,Q),rel(Q+12,Q)); chk(q[0]-CX>e+3,'el vano de 8 m de la tapa este del pasillo norte deja pasar a la pasarela (u = '+(q[0]-CX).toFixed(2)+')');
  q=push(rel(Q+1,e-0.6),rel(Q+12,e-0.6)); chk(q[0]-CX<e+0.05,'la tapa este del pasillo norte frena fuera del vano (u = '+(q[0]-CX).toFixed(2)+' < '+e+')');
  q=push(rel(Q+1,-Q),rel(Q+12,-Q)); chk(q[0]-CX>e+3,'el vano de la tapa este del pasillo sur deja pasar a la pasarela (u = '+(q[0]-CX).toFixed(2)+')');
  q=push(rel(Q+1,-e+0.6),rel(Q+12,-e+0.6)); chk(q[0]-CX<e+0.05,'la tapa este del pasillo sur frena fuera del vano (u = '+(q[0]-CX).toFixed(2)+')');
  // la pared derecha en diagonal de las esquinas en L: desde el triángulo no se sale hacia el exterior
  q=push(rel(40.3,34),rel(52,24)); chk(Math.hypot(q[0]-CX,q[1]-CZ)<80&&q[1]-CZ>25,'la pared diagonal del ala norte frena (queda en '+(q[0]-CX).toFixed(1)+','+(q[1]-CZ).toFixed(1)+')');
  q=push(rel(40.3,-34),rel(52,-24)); chk(q[1]-CZ<-25,'la pared diagonal del ala este frena (queda en '+(q[0]-CX).toFixed(1)+','+(q[1]-CZ).toFixed(1)+')'); }
// 3 · el interior es un solo espacio sellado y se alcanza todo: relleno por celdas de 0,5 m con la colisión real (el jugador es un círculo de 0,38 m)
{ const step05=0.5, X0=CX-62, X1=CX+51, Z0=CZ-62, Z1=CZ+62;
  const cols=w.colliders.filter(c=>!(c.y1!==undefined&&0>=c.y1-0.25)&&!(c.y0!==undefined&&1.7<=c.y0+0.25));
  const free=(x,z)=>{ const X=MX+x,Z=MZ+z; for(const c of cols){ const dx=Math.max(c.minX-X,0,X-c.maxX),dz=Math.max(c.minZ-Z,0,Z-c.maxZ); if(dx*dx+dz*dz<0.38*0.38) return false; } return true; };
  const nx=Math.floor((X1-X0)/step05)+1, nz=Math.floor((Z1-Z0)/step05)+1, seen=new Uint8Array(nx*nz), idx=(a,b)=>a*nz+b;
  const toI=(x,z)=>[Math.round((x-X0)/step05),Math.round((z-Z0)/step05)];
  // semilla: el borde de la rotonda a 16 m del centro, a 90° (lejos de la fuente)
  const s=toI(...pol(90,16)); const st=[s]; seen[idx(s[0],s[1])]=1; let n=0;
  while(st.length){ const [a,b]=st.pop(); n++; for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a2=a+da,b2=b+db; if(a2<0||b2<0||a2>=nx||b2>=nz||seen[idx(a2,b2)]) continue; if(!free(X0+a2*step05,Z0+b2*step05)) continue; seen[idx(a2,b2)]=1; st.push([a2,b2]); } }
  const reach=(x,z)=>{ const [a,b]=toI(x,z); return a>=0&&b>=0&&a<nx&&b<nz&&!!seen[idx(a,b)]; };
  console.log('relleno: '+n+' celdas alcanzables desde la rotonda (m² ≈ '+(n*step05*step05).toFixed(0)+')');
  const mustReach=[['rotonda r = 28 a 0°',pol(0,28)],['salón de 24 m (a 14 m de la boca)',[CX+R+14,6]],['ala norte (r = 40)',pol(45,40)],['ala oeste (r = 40)',pol(135,40)],['ala sur (r = 40)',pol(225,40)],['ala este (r = 40)',pol(315,40)],
    ['esquina en L del ala norte',rel(40,Q)],['esquina en L del ala este',rel(40,-Q)],['esquina en T del ala oeste',rel(-Q,Q)],['esquina en T del ala sur',rel(-Q,-Q)],
    ['centro del pasillo norte',rel(0,Q)],['centro del pasillo sur',rel(0,-Q)],['centro del pasillo oeste',rel(-Q,0)],['triángulo de la boca norte',rel(40,38)],['triángulo de la boca este',rel(40,-38)],['rincón de la boca oeste',rel(-37,37)],['rincón de la boca sur',rel(-37,-37)],
    ['punta este del pasillo norte (tapa)',rel(e-1,Q)],['punta este del pasillo sur (tapa)',rel(e-1,-Q)],['punta norte del pasillo oeste',rel(-Q,e-1)],['punta sur del pasillo oeste',rel(-Q,-e+1)]];
  mustReach.forEach(([nm,p])=>chk(reach(p[0],p[1]),'se alcanza: '+nm));
  const mustNot=[['bolsón macizo del bloque central (norte)',rel(28,36.5)],['bolsón macizo del bloque central (sur)',rel(28,-36.5)],['bolsón macizo del bloque central (oeste)',rel(-36.5,28)],
    ['afuera del pasillo norte',rel(0,e+3)],['afuera del pasillo sur',rel(0,-e-3)],['afuera del pasillo oeste',rel(-e-3,16)],['afuera de la esquina NO',rel(-e-3,e+3)],['afuera de la esquina SO',rel(-e-3,-e-3)]];
  mustNot.forEach(([nm,p])=>chk(!reach(p[0],p[1]),'NO se alcanza (sellado): '+nm));
  // callejones sin salida: toda celda alcanzable de la franja del circuito tiene salida por al menos 2 caminos distintos → se comprueba que quitando la rotonda del medio (bloque r < 34) el perímetro + las alas siguen conectados entre sí
  const seen2=new Uint8Array(nx*nz); const s2=toI(...rel(0,Q)); const st2=[s2]; seen2[idx(s2[0],s2[1])]=1;
  while(st2.length){ const [a,b]=st2.pop(); for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a2=a+da,b2=b+db; if(a2<0||b2<0||a2>=nx||b2>=nz||seen2[idx(a2,b2)]||!seen[idx(a2,b2)]) continue; const X=X0+a2*step05,Z=Z0+b2*step05; if(Math.hypot(X-CX,Z-CZ)<A.R+1) continue; seen2[idx(a2,b2)]=1; st2.push([a2,b2]); } }
  const reach2=(x,z)=>{ const [a,b]=toI(x,z); return !!seen2[idx(a,b)]; };
  [['ala norte',pol(45,45)],['ala oeste',pol(135,45)],['ala sur',pol(225,45)],['ala este',pol(315,45)]].forEach(([nm,p])=>chk(reach2(p[0],p[1]),'sin pasar por la rotonda, el '+nm+' se alcanza desde el pasillo (circuito cerrado, no es un callejón)')); }
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
