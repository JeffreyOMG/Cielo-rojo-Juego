// prueba_anexo_banos_rotonda.js (v190 · PARTE 11 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba los 6 baños de la rotonda (HOMBRES y MUJERES en la planta baja y en los niveles 2 y 3): caben en la losa sin pisar locales, bocas de las alas, ascensores, puentes ni el mirador; a cada puerta se llega a pie (planta baja directo; niveles 2 y 3 desde las escaleras eléctricas); adentro se camina hasta el fondo del pasillo central; paredes laterales, fondo y frente frenan; los cubículos son macizos; la colisión es solo de su nivel; nadie de la gente queda dentro; el anillo de los niveles 2 y 3 sigue recorrible; sin luces nuevas; ANEXO.servicios.banos sigue siendo el par del pasillo oeste.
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

// ---- ayudas ----
const VC=2.75, YL=A.YL, rel=(u,v)=>[CX+u,CZ+v];
const setP=(u,v,y)=>{P.x=MX+CX+u;P.z=MZ+CZ+v;P.y=y||0;};
const uv=()=>[P.x-MX-CX,P.z-MZ-CZ];
const dentro=(poly,x,z)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c;}return c;};
function pushY(a,b,y,maxn){P.x=MX+a[0];P.z=MZ+a[1];P.y=y;let n=0;while(Math.hypot(MX+b[0]-P.x,MZ+b[1]-P.z)>0.25&&n++<(maxn||2500))step(MX+b[0],MZ+b[1]);return loc();}
const ang=(x,z)=>{let a=Math.atan2(z-CZ,x-CX)*180/Math.PI;return a<0?a+360:a;};
function anilloA(a1,y,r){ let a0=ang(P.x-MX,P.z-MZ); if(Math.hypot(P.x-MX-CX,P.z-MZ-CZ)<r-1) a0=a1; const pts=[]; const n=Math.max(1,Math.ceil(Math.abs(a1-a0)/6)); for(let k=1;k<=n;k++) pts.push(pol(a0+(a1-a0)*k/n,r)); return pts; }

const BR=A.banosRotonda||[], LN=A.localesNiveles||[];
console.log('baños de la rotonda:',BR.length,'| luces:',A.lights+'/'+A.MAXL);
// ---- 1 · cantidad, tipos y letreros ----
chk(BR.length===6,'hay 6 baños en la rotonda ('+BR.length+')');
[1,2,3].forEach(n=>{ const q=BR.filter(b=>b.nivel===n); chk(q.length===2&&q.some(b=>b.tipo==='H'&&b.nombre==='HOMBRES ♂')&&q.some(b=>b.tipo==='M'&&b.nombre==='MUJERES ♀'),'nivel '+n+': un baño HOMBRES ♂ y uno MUJERES ♀ señalizados'); });
chk(A.servicios.banos.length===2,'ANEXO.servicios.banos sigue siendo el par del pasillo oeste ('+A.servicios.banos.length+')');
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
chk(A.stats.banosRotonda===6,'recuento en ANEXO.stats.banosRotonda = 6');
// ---- 2 · geometría: dentro de la losa, sin pisar locales ni obstáculos de su nivel ----
BR.forEach((b)=>{
  const rs=b.corners.map(c=>Math.hypot(c[0]-CX,c[1]-CZ)), an=b.corners.map(c=>ang(c[0],c[1])), a0=Math.min(...an), a1=Math.max(...an), nm='nivel '+b.nivel+' · '+b.nombre;
  chk(Math.min(...rs)>=28.0&&Math.max(...rs)<=A.R1+0.2,nm+': cabe en el borde exterior (r '+Math.min(...rs).toFixed(2)+' → '+Math.max(...rs).toFixed(2)+', losa hasta '+A.R1+')');
  const prohibido=[[34,56],[124,146],[214,236],[304,326],[84,96],[264,276],[0,13],[347,360]].concat(b.nivel===3?[[64,73],[287,296]]:b.nivel===2?[[107,116],[244,253]]:[]);
  const choca=prohibido.filter(([p,q])=>a1>p&&a0<q);
  chk(choca.length===0,nm+': ángulos '+a0.toFixed(1)+'° → '+a1.toFixed(1)+'° sin tocar bocas, ascensores, puentes ni mirador');
  const lc=LN.filter(l=>l.nivel===b.nivel).filter(l=>{ const la=l.corners.map(c=>ang(c[0],c[1])); return Math.max(...la)+0.3>a0&&Math.min(...la)-0.3<a1&&Math.abs(l.ang-b.ang)<30; });
  chk(lc.length===0,nm+': no pisa ningún local de su nivel'+(lc.length?' (pisa '+lc.map(l=>l.name).join(', ')+')':''));
});
BR.forEach((b,i)=>BR.slice(i+1).filter(c=>c.nivel===b.nivel).forEach(c=>{ const ab=b.corners.map(p=>ang(p[0],p[1])), ac=c.corners.map(p=>ang(p[0],p[1])); chk(Math.max(...ab)<=Math.min(...ac)||Math.max(...ac)<=Math.min(...ab),'nivel '+b.nivel+': '+b.nombre+' y '+c.nombre+' no se pisan entre sí'); }));
// ---- 3 · planta baja: del paseo a cada puerta, adentro, paredes y vuelta ----
function visita(b,pre){
  const y=b.y, nm='nivel '+b.nivel+' · '+b.nombre;
  if(Math.hypot(P.x-MX-CX,P.z-MZ-CZ)>25.5) t(nm+': de un baño al siguiente por el paseo',[pol(ang(P.x-MX,P.z-MZ),26.3)],y);
  t(nm+': por el paseo hasta su frente',anilloA(b.ang,y,26.3),y);
  t(nm+': por el paseo hasta la puerta y adentro',[pol(b.ang,26.3),b.front,b.door,b.inside],y);
  t(nm+': hasta el fondo del pasillo central',[b.deep],y);
  chk(dentro(b.corners,P.x-MX,P.z-MZ),nm+': está dentro del baño (en ('+loc().map(v=>v.toFixed(1)).join(', ')+'))');
  const er=b.er, et=b.et, q0=[P.x-MX,P.z-MZ];
  let q=pushY(q0,[q0[0]+er[0]*8,q0[1]+er[1]*8],y,900); chk(dentro(b.corners,q[0],q[1]),nm+': el fondo (cubículos y pared) frena');
  q=pushY(b.inside,[b.inside[0]+et[0]*9,b.inside[1]+et[1]*9],y,900); chk(dentro(b.corners,q[0],q[1]),nm+': la pared lateral derecha frena');
  q=pushY(b.inside,[b.inside[0]-et[0]*9,b.inside[1]-et[1]*9],y,900); chk(dentro(b.corners,q[0],q[1]),nm+': la pared lateral izquierda frena');
  [-1,1].forEach(sg=>{ const f=[b.door[0]+et[0]*2.2*sg-er[0]*1.6, b.door[1]+et[1]*2.2*sg-er[1]*1.6]; q=pushY(f,[f[0]+er[0]*3,f[1]+er[1]*3],y,900); chk(!dentro(b.corners,q[0],q[1]),nm+': el frente macizo frena a '+(sg<0?'la izquierda':'la derecha')+' de la puerta'); });
  // los 3 cubículos: desde adentro, apuntando a cada puerta de cubículo, no se entra
  [-1.3,0,1.3].forEach((tt,k)=>{ const s0=[b.door[0]+er[0]*0.9+et[0]*tt, b.door[1]+er[1]*0.9+et[1]*tt]; q=pushY(s0,[s0[0]+er[0]*6,s0[1]+er[1]*6],y,900); const dv=(q[0]-b.door[0])*er[0]+(q[1]-b.door[1])*er[1]; chk(dv<b.D-1.0,nm+': el cubículo '+(k+1)+' es macizo (llegó a v = '+dv.toFixed(2)+' de '+b.D+')'); });
  t(nm+': de vuelta al paseo',[b.inside,b.door,b.front,pol(b.ang,26.3)],y);
}
setP(-26.3,-6,0);
// planta baja: se entra desde el paseo del atrio de la rotonda (r = 26,3, a nivel del suelo)
BR.filter(b=>b.nivel===1).forEach(b=>visita(b));
// ---- 4 · nivel 2: subir por la escalera eléctrica A, descanso, puente corto y paseo ----
setP(-5,VC+0.7,0);
t('subir · tramo A (suelo → nivel 2) por el carril que sube',[rel(-9,VC+0.7),rel(-14.5,VC+0.7),rel(-16.5,VC+0.7)],YL[1]);
t('nivel 2 · del descanso por el puente corto al anillo',[rel(-21,-2.5),rel(-24.5,-2.5),pol(190,26.5)],YL[1]);
BR.filter(b=>b.nivel===2).sort((a,b)=>Math.abs(a.ang-190)-Math.abs(b.ang-190)).forEach(b=>visita(b));
{ const pts=[]; for(let a=20;a<=340;a+=10) pts.push(pol(a,26.5)); setP(pts[0][0]-CX,pts[0][1]-CZ,YL[1]); t('nivel 2 · vuelta completa al paseo (20° → 340°) con los baños puestos',pts.slice(1),YL[1]); }
// ---- 5 · nivel 3 ----
setP(-5,VC+0.7,0);
t('subir · tramo A y descanso',[rel(-9,VC+0.7),rel(-14.5,VC+0.7),rel(-16.5,VC+0.7)],YL[1]);
t('subir · tramo B → anillo del nivel 3',[rel(-18.5,VC+0.7),rel(-24,VC+0.7),rel(-27.5,VC+0.7)],YL[2]);
t('nivel 3 · salir al paseo del anillo',[pol(185,26.5)],YL[2]);
BR.filter(b=>b.nivel===3).sort((a,b)=>Math.abs(a.ang-190)-Math.abs(b.ang-190)).forEach(b=>visita(b));
{ const pts=[]; for(let a=20;a<=340;a+=10) pts.push(pol(a,26.5)); setP(pts[0][0]-CX,pts[0][1]-CZ,YL[2]); t('nivel 3 · vuelta completa al paseo (20° → 340°) con los baños puestos',pts.slice(1),YL[2]); }
// ---- 6 · la colisión es solo de su nivel ----
BR.filter(b=>b.nivel>1).forEach(b=>{ const inner=pol(b.ang,20), deep=b.deep; setP(inner[0]-CX,inner[1]-CZ,0); let n=0; while(Math.hypot(MX+deep[0]-P.x,MZ+deep[1]-P.z)>0.25&&n++<3000) step(MX+deep[0],MZ+deep[1]); chk(Math.hypot(P.x-MX-deep[0],P.z-MZ-deep[1])<0.4&&Math.abs(P.y)<0.1,'suelo · bajo '+b.nombre+' (nivel '+b.nivel+') se camina libre (y = '+P.y.toFixed(2)+')'); });
BR.filter(b=>b.nivel===2).filter(b=>{ const ab=b.corners.map(p=>ang(p[0],p[1])); const tapa=LN.filter(l=>l.nivel===3).filter(l=>{ const la=l.corners.map(c=>ang(c[0],c[1])); return Math.max(...la)>Math.min(...ab)&&Math.min(...la)<Math.max(...ab); }); if(tapa.length) console.log('NOTA · '+b.nombre+' (nivel 2) queda justo debajo de '+tapa.map(l=>l.name).join(', ')+' (nivel 3): se apilan, no se prueba el paso por encima'); return !tapa.length; }).forEach(b=>{ setP(b.front[0]-CX,b.front[1]-CZ,YL[2]); let n=0; while(Math.hypot(MX+b.deep[0]-P.x,MZ+b.deep[1]-P.z)>0.25&&n++<3000) step(MX+b.deep[0],MZ+b.deep[1]); chk(Math.hypot(P.x-MX-b.deep[0],P.z-MZ-b.deep[1])<0.4&&Math.abs(P.y-YL[2])<0.1,'nivel 3 · se pasa por encima de '+b.nombre+' (nivel 2) sin chocar (y = '+P.y.toFixed(2)+')'); });
// ---- 7 · los puentes, las escaleras y los ascensores siguen libres ----
setP(-9,-21,YL[1]); t('puente del nivel 2 (u = −9) de punta a punta',[rel(-9.3,-10),rel(-9.3,10),rel(-9.3,21)],YL[1]);
setP(9,21,YL[2]); t('puente del nivel 3 (u = +9) de punta a punta',[rel(8.7,10),rel(8.7,-10),rel(8.7,-21)],YL[2]);
// ---- 8 · la gente: nadie dentro de un baño ----
{ const dentroDeBano=D.npcSpecs.filter(n=>BR.some(b=>Math.abs((n.y||0)-b.y)<0.5&&dentro(b.corners,n.x-MX,n.z-MZ)));
  chk(dentroDeBano.length===0,'ninguna persona de las especificaciones de gente quedó dentro de un baño'+(dentroDeBano.length?' ('+dentroDeBano.map(n=>n.label||n.name).join(', ')+')':'')); }
console.log(all?'\nTODO OK':'\nHAY FALLAS');
process.exit(all?0:1);
