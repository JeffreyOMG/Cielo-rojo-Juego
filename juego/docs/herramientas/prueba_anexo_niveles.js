// prueba_anexo_niveles.js (v174 · PARTE 3 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba los niveles: se sube a pie por las escaleras eléctricas (suelo → nivel 2 → nivel 3) y se baja, se cruzan los 2 puentes y el anillo de cada nivel, las barandas frenan (no se cae al vacío ni a las alas), y los 2 ascensores panorámicos suben y bajan al jugador, abren la puerta solo cuando la cabina está en el piso y la mantienen cerrada si no. Uso: node docs/herramientas/prueba_anexo_niveles.js
const fs=require('fs'),vm=require('vm');
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}copy(o){this.x=o.x;this.y=o.y;this.z=o.z;return this}multiplyScalar(){return this}}
const col=()=>({copy(){return this},setHex(){return this},multiply(){return this},multiplyScalar(){return this},set(){return this},setRGB(){return this},setHSL(){return this}});
let meshes=0;
class O3{constructor(...a){this.position=new V3();this.rotation=new V3();this.scale=new V3(1,1,1);this.children=[];this.instanceMatrix={};this.visible=true;this.userData={};this.material={color:col(),opacity:1};this.color=col();this.intensity=1;this.args=a;this.repeat=new V3();this.offset=new V3();meshes++}
 add(...c){c.forEach(k=>{k.parent=this;this.children.push(k)});return this}remove(){}traverse(f){f(this);this.children.forEach(c=>c.traverse&&c.traverse(f))}lookAt(){}
 setAttribute(){return this}makeTranslation(){return this}setMatrixAt(){}setIndex(){return this}rotateX(){return this}rotateY(){return this}rotateZ(){return this}translate(){return this}clone(){return this}}
const THREE=new Proxy({Vector3:V3,Color:O3},{get:(t,k)=>k in t?t[k]:(/^[A-Z]/.test(String(k))?(typeof k==='string'&&/Blending|Side|Wrapping/.test(k)?1:O3):undefined)});
const doc={createElement:()=>({style:{},getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})}),body:{}};
const toon=new Proxy({},{get:()=>(..._)=>new O3()});
const L={attach(){},halo(){},setMood(){},onChange(){},ambK:1,sunK:1,tintAmb:col(),tintSun:col(),shaft(){}};
let __NOW=0;const inst=[];class IM extends O3{constructor(g,m,n){super(g,m);this.n=n;this.pos=[];inst.push(this);}setMatrixAt(i,mt){this.pos[i]=[mt.x,mt.y,mt.z];}}
class M4{makeTranslation(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
const ctx={Fire:{make:()=>({update(){},g:new O3(),inner:new O3(),setLevel(){}})},Vehicles:{build:()=>new O3(),halfLength:()=>2.5},NPC:class extends O3{},Characters:new Proxy({},{get:()=>()=>new O3()}),THREE:new Proxy(THREE,{get:(t,k)=>k==='InstancedMesh'?IM:k==='Matrix4'?M4:t[k]}),document:doc,Toon:toon,Lighting:L,LAYOUT2:{z0:300,laneZ:297,xStart:70,xCar0:34,stopX:-289,xAveEnd:-303,xJ:-312,plazaX0:-321,plazaX1:-396,refugeX:-397},console,Math,performance:{now:()=>__NOW},window:{}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','dist','refugio_cap2_la_plaza_mundo.js'),'utf8')+';this.World=World;',ctx);

const scene=new O3();
const w=ctx.World.build(scene);
const m=w.mall.show(); const MX=m.x, MZ=m.z, FY=m.FY, D=m.data, VZ=m.VZ, WZ=m.WZ, DZ=m.DZ, ZG=VZ+2.9, PX=m.PX;
const P={x:MX-247,y:0,z:MZ+0}; w.watch=P;
function collide(){const r=0.38;for(let pass=0;pass<3;pass++){for(const c of w.colliders){const py=P.y;if((c.y1!==undefined&&py>=c.y1-0.25)||(c.y0!==undefined&&py+1.7<=c.y0+0.25))continue;const cx=Math.max(c.minX,Math.min(P.x,c.maxX)),cz=Math.max(c.minZ,Math.min(P.z,c.maxZ));const dx=P.x-cx,dz=P.z-cz,d=Math.hypot(dx,dz);if(d<r){if(d>1e-4){P.x+=dx/d*(r-d);P.z+=dz/d*(r-d);}else{const l=P.x-c.minX,rr=c.maxX-P.x,t=P.z-c.minZ,b=c.maxZ-P.z,mm=Math.min(l,rr,t,b);if(mm===l)P.x=c.minX-r;else if(mm===rr)P.x=c.maxX+r;else if(mm===t)P.z=c.minZ-r;else P.z=c.maxZ+r;}}}}}
function step(tx,tz,dt=1/60){__NOW+=1000*dt;w.update(dt);const dx=tx-P.x,dz=tz-P.z,d=Math.hypot(dx,dz);if(d>1e-6){const s=Math.min(3.3*dt,d);P.x+=dx/d*s;P.z+=dz/d*s;}collide();const gy=w.groundAt(P.x,P.z,P.y);P.y+=(gy-P.y)*Math.min(1,dt*16);if(Math.abs(gy-P.y)<0.002)P.y=gy;}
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

const VC=2.75, YL=A.YL, rel=(u,v)=>[CX+u,CZ+v];
const setP=(u,v,y)=>{P.x=MX+CX+u;P.z=MZ+CZ+v;P.y=y||0;};
const idle=(sec)=>{for(let k=0;k<Math.round(sec*60);k++)step(P.x,P.z);};
const toTime=(sec)=>{ __NOW=sec*1000; };
const uv=()=>[P.x-MX-CX,P.z-MZ-CZ];
console.log('niveles:',JSON.stringify(A.niveles.escaleras),'| puentes:',JSON.stringify(A.niveles.puentes),'| luces:',A.lights+'/'+A.MAXL);
chk(A.niveles.escaleras.length===2&&A.niveles.puentes.length===2&&A.niveles.ascensores.length===2,'hay 2 tramos de escalera eléctrica, 2 puentes y 2 ascensores');
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
chk(A.niveles.cabinas.length===2,'las 2 cabinas existen');
// ---- 1 · subir a pie por las escaleras eléctricas: suelo → nivel 2 → nivel 3 ----
setP(-5,VC+0.7,0);
t('subir · tramo A (suelo → nivel 2), por el carril que sube',[rel(-9,VC+0.7),rel(-14.5,VC+0.7),rel(-16.5,VC+0.7)],YL[1]);
t('subir · descanso → tramo B → anillo del nivel 3',[rel(-18.5,VC+0.7),rel(-24,VC+0.7),rel(-27.5,VC+0.7)],YL[2]);
// ---- 2 · nivel 3: dar la vuelta al anillo y cruzar el puente largo (u = +9) de norte a sur ----
t('nivel 3 · anillo: oeste → norte, pasando sobre las bocas de las alas',[pol(160,28),pol(135,28),pol(112,28),pol(90,27),pol(70,27)],YL[2]);
t('nivel 3 · puente largo (u = +9) de norte a sur',[rel(9,22),rel(9,0),rel(9,-22),pol(292,27)],YL[2]);
t('nivel 3 · seguir por el anillo del sur hasta el lado oeste',[pol(270,27),pol(225,28),pol(200,28),pol(175,28),rel(-27.5,VC+0.7)],YL[2]);
// ---- 3 · bajar por el carril que baja ----
t('bajar · tramo B (nivel 3 → nivel 2), por el carril que baja',[rel(-24,VC-0.7),rel(-19,VC-0.7),rel(-16.5,VC-0.7)],YL[1]);
t('bajar · tramo A (nivel 2 → suelo)',[rel(-15.5,VC-0.7),rel(-9,VC-0.7),rel(-5,VC-0.7)],0);
// ---- 4 · nivel 2: puente corto del descanso al anillo y puente largo (u = −9) ----
setP(-16.5,-2.5,YL[1]);
t('nivel 2 · del descanso por el puente corto al anillo',[rel(-21,-2.5),rel(-24.5,-2.5),rel(-27,-2.5)],YL[1]);
t('nivel 2 · anillo hacia el sur y puente largo (u = −9) de sur a norte',[pol(205,28),pol(235,28),pol(249,27),rel(-9,-22),rel(-9,0),rel(-9,22),pol(111,27)],YL[1]);
// ---- 5 · lo que frena ----
{ let q;
  setP(9,0,YL[2]); for(let k=0;k<240;k++)step(P.x+8,P.z); chk(Math.abs(uv()[0]-9)<1.5&&Math.abs(P.y-YL[2])<0.05,'puente (u = +9): la baranda lateral frena, no se cae (u = '+uv()[0].toFixed(2)+', y = '+P.y.toFixed(2)+')');
  setP(-9,0,YL[1]); for(let k=0;k<240;k++)step(P.x-8,P.z); chk(Math.abs(uv()[0]+9)<1.5&&Math.abs(P.y-YL[1])<0.05,'puente (u = −9): la baranda lateral frena (u = '+uv()[0].toFixed(2)+')');
  [YL[1],YL[2]].forEach((y,i)=>{ const a=30; let p0=pol(a,28),p1=pol(a,14); setP(p0[0]-CX,p0[1]-CZ,y); for(let k=0;k<400;k++)step(MX+p1[0],MZ+p1[1]); const r=Math.hypot(P.x-MX-CX,P.z-MZ-CZ); chk(r>23.9&&Math.abs(P.y-y)<0.05,'nivel '+(i+2)+': la baranda interior frena (r = '+r.toFixed(2)+' > 23,9, y = '+P.y.toFixed(2)+')'); });
  [YL[1],YL[2]].forEach((y,i)=>{ [45,135,225,315].forEach((a)=>{ let p0=pol(a,29),p1=pol(a,42); setP(p0[0]-CX,p0[1]-CZ,y); for(let k=0;k<400;k++)step(MX+p1[0],MZ+p1[1]); const r=Math.hypot(P.x-MX-CX,P.z-MZ-CZ); chk(r<33.0&&Math.abs(P.y-y)<0.05,'nivel '+(i+2)+': la baranda sobre la boca del ala a '+a+'° frena (r = '+r.toFixed(2)+')'); }); });
  // la C está abierta frente a la entrada pero con tapa: no se sale por el frente
  [YL[1],YL[2]].forEach((y,i)=>{ let p0=pol(25,28),p1=pol(0,28); setP(p0[0]-CX,p0[1]-CZ,y); for(let k=0;k<400;k++)step(MX+p1[0],MZ+p1[1]); const an=Math.atan2(P.z-MZ-CZ,P.x-MX-CX)*180/Math.PI; chk(an>12&&Math.abs(P.y-y)<0.05,'nivel '+(i+2)+': la tapa frente a la entrada frena (ángulo = '+an.toFixed(1)+'° > 12°)'); });
}
// ---- 6 · bajo el anillo se camina a nivel del suelo; el domo y las alas siguen abiertos ----
setP(0,0,0); t('suelo · bajo el anillo y las bocas siguen abiertas',[pol(300,20),pol(300,29),pol(60,29),pol(135,29)],0);
t('suelo · de la rotonda a la entrada sigue libre (sin tapas bajo los puentes)',[pol(0,10),pol(0,25),rel(33,0)],0);
// ---- 7 · ascensores panorámicos: ciclo de 28 s (0 → 4,6 → 9,2 → 4,6 → 0, 5 s parado en cada piso) ----
{ const zA=29.0, zin=30.7;
  // puerta del suelo cerrada con la cabina arriba (t = 14 s)
  toTime(14.2); setP(0,25,0); for(let k=0;k<150;k++)step(MX+CX,MZ+CZ+31.5); chk(uv()[1]<zA,'ascensor norte: con la cabina arriba la puerta del suelo está cerrada (v = '+uv()[1].toFixed(2)+' < '+zA+')');
  // puerta del nivel 2 cerrada con la cabina lejos (t = 14 s: cabina parada en el nivel 3)
  toTime(14.2); setP(0,25,YL[1]); for(let k=0;k<150;k++)step(MX+CX,MZ+CZ+31.5); chk(uv()[1]<zA&&Math.abs(P.y-YL[1])<0.05,'ascensor norte: con la cabina en otro piso la puerta del nivel 2 está cerrada y no se cae al pozo (v = '+uv()[1].toFixed(2)+')');
  // viaje completo dentro de la cabina
  toTime(28+1.8); setP(0,25,0); let reached=false; for(let k=0;k<300;k++){step(MX+CX,MZ+CZ+zin); if(uv()[1]>zA+0.4) reached=true;} chk(reached,'ascensor norte: con la cabina abajo y la puerta abierta se entra (v = '+uv()[1].toFixed(2)+')');
  const stay=()=>step(P.x,P.z); const until=(sec)=>{ while(__NOW<sec*1000) stay(); };
  const mk=(sec,esp,msg)=>{ until(sec); chk(Math.abs(P.y-esp)<0.12&&uv()[1]>zA,msg+' (y = '+P.y.toFixed(2)+', esperado '+esp+')'); };
  mk(28+9.5,YL[1],'ascensor norte: sube con el jugador al nivel 2');
  mk(28+16.5,YL[2],'ascensor norte: sube al nivel 3');
  // sale al anillo del nivel 3 con la puerta abierta
  let out=false; for(let k=0;k<300;k++){step(MX+CX,MZ+CZ+25.5); if(uv()[1]<zA-0.3) out=true;} chk(out&&Math.abs(P.y-YL[2])<0.1,'ascensor norte: en el nivel 3 la puerta se abre y se sale al anillo (y = '+P.y.toFixed(2)+')');
  // vuelve a entrar en el nivel 3 y baja hasta el suelo (la cabina vuelve al 3 en el próximo ciclo)
  toTime(2*28+14.8); setP(0,25.5,YL[2]); for(let k=0;k<200;k++)step(MX+CX,MZ+CZ+zin); mk(2*28+23.5,YL[1],'ascensor norte: baja con el jugador al nivel 2'); mk(2*28+29.5,0,'ascensor norte: baja hasta el suelo');
  // el ascensor sur anda desfasado 14 s: a los 14 s está abajo
  toTime(14+1.8); setP(0,-25,0); let r2=false; for(let k=0;k<300;k++){step(MX+CX,MZ+CZ-zin); if(uv()[1]<-zA-0.4) r2=true;} chk(r2,'ascensor sur: desfasado 14 s, también se entra y la puerta se abre en su momento (v = '+uv()[1].toFixed(2)+')');
}
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
