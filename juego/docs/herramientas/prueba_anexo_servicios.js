// prueba_anexo_servicios.js (v180 · PARTE 7 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba los servicios: 9 cajeros (a cada uno se llega a pie y frena), 2 baños en el pasillo oeste (se entran por el pasillo y están sellados), mobiliario y letreros, anillos de los niveles 2 y 3 todavía recorribles con las bancas, y la gente: 17 personas nuevas, ninguna dentro de un mueble o pared, y todos los dependientes de locales dentro de su local (corrige el z = 0 de nxLocal). Uso: node docs/herramientas/prueba_anexo_servicios.js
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


const S=A.servicios, Q=A.Q, YL=A.YL, VC=2.75, rel=(u,v)=>[CX+u,CZ+v];
const go=(msg,pts,y)=>{P.x=MX+pts[0][0];P.z=MZ+pts[0][1];P.y=(y&&pts.length&&P.y===y)?y:0;t(msg,pts.slice(1),y||0);};
console.log('servicios: cajeros',S.cajeros.length,'| baños',S.banos.length,'| bancas',S.bancas,'| materas',S.materas,'| papeleras',S.papeleras,'| letreros',S.letreros,'| gente',S.gente,'| luces:',A.lights+'/'+A.MAXL);
chk(S.cajeros.length===9,'9 cajeros automáticos ('+S.cajeros.length+')');
chk(S.banos.length===2&&S.banos.map(b=>b.nombre).join('|')==='HOMBRES ♂|MUJERES ♀','2 baños señalizados en el pasillo oeste');
chk(S.bancas>=20&&S.materas>=9&&S.papeleras>=10,'mobiliario: '+S.bancas+' bancas, '+S.materas+' materas, '+S.papeleras+' papeleras');
chk(S.gente===17,'17 personas nuevas ('+S.gente+')');
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
// ---- a cada cajero se llega por el pasillo, y frena ----
const via=[rel(30.4,45.3),rel(30.4,-45.3),rel(-45.3,30.4)];
S.cajeros.forEach((c,k)=>{
  const f=c.front; let path;
  if(k<3) path=[via[k],f];
  else if(k<7){ const a=(k<5?22.5:337.5)*Math.PI/180; path=[pol(k<5?22.5:337.5,20),f]; }
  else if(k===7) path=[rel(17,-57),rel(8,-62.6),f];
  else path=[rel(15.5,52),f];
  go('se llega al cajero '+(k+1)+' (frente a ('+(f[0]-CX).toFixed(1)+', '+(f[1]-CZ).toFixed(1)+'))',path);
  const dx=c.x-f[0],dz=c.z-f[1],d=Math.hypot(dx,dz); const q=push(f,[f[0]+dx/d*4,f[1]+dz/d*4]); const dist=Math.hypot(q[0]-c.x,q[1]-c.z);
  chk(dist>0.55,'el cajero '+(k+1)+' frena: no se lo atraviesa (queda a '+dist.toFixed(2)+' m de su centro)');
});
// ---- baños del pasillo oeste ----
S.banos.forEach((b)=>{
  go('se entra al baño '+b.nombre+' desde el pasillo oeste',[[b.door[0]+3,b.door[1]],b.door,b.inside]);
  const x0=b.rect[0],z1=b.rect[3],z0=b.rect[2];
  let q=push(b.inside,[b.inside[0]-12,b.inside[1]]); chk(q[0]>x0-0.01,b.nombre+': la pared oeste frena (u = '+(q[0]-CX).toFixed(2)+')');
  q=push(b.inside,[b.inside[0],b.inside[1]+12]); chk(q[1]<z1+0.01,b.nombre+': la pared norte frena'); q=push(b.inside,[b.inside[0],b.inside[1]-12]); chk(q[1]>z0-0.01,b.nombre+': la pared sur frena');
});
go('pasillo oeste por el centro, pasando frente a los baños y a los muebles',[rel(-45.3,-28),rel(-45.3,0),rel(-45.3,22),rel(-45.3,28)]);
go('pasillo norte por el centro con las bancas, la matera y el cajero al costado',[rel(-28,45.3),rel(0,45.3),rel(30,45.3),rel(39.6,45.3)]);
go('pasillo sur por el centro',[rel(39.6,-45.3),rel(0,-45.3),rel(-28,-45.3)]);
A.alas.forEach((al)=>go('el '+al.nombre+' por el eje, con sus materas, banca y papelera a los costados',[pol(al.ang,34),pol(al.ang,42),pol(al.ang,50)]));
// ---- niveles 2 y 3: el anillo sigue recorrible con las bancas (a r = 28) ----
[[YL[1],'nivel 2'],[YL[2],'nivel 3']].forEach(([y,nm])=>{ const pts=[]; for(let a=30;a<=330;a+=15){ if(a>=75&&a<=105) pts.push(pol(a,27)); else pts.push(pol(a,28)); } P.x=MX+pts[0][0];P.z=MZ+pts[0][1];P.y=y; t('vuelta al anillo del '+nm+' (30° → 330°) con sus bancas',pts.slice(1),y); });
// ---- los puentes siguen libres con su banca ----
P.x=MX+CX-9;P.z=MZ+CZ-21;P.y=YL[1]; t('puente del nivel 2 (u = −9) de punta a punta con su banca',[rel(-9.3,-10),rel(-9.3,10),rel(-9.3,21)],YL[1]);
P.x=MX+CX+9;P.z=MZ+CZ+21;P.y=YL[2]; t('puente del nivel 3 (u = +9) de punta a punta con su banca',[rel(8.7,10),rel(8.7,-10),rel(8.7,-21)],YL[2]);
// ---- la gente: ninguna dentro de un mueble o una pared ----
{ const D2=D.npcSpecs, nuevos=D2.slice(S.npc[0],S.npc[1]);
  chk(nuevos.length===17&&nuevos.every(n=>n.label),'las 17 personas nuevas están en las especificaciones de gente ('+nuevos.length+')');
  const cols=w.colliders; const dentro=nuevos.filter(n=>{ const y=n.y||0; for(const c of cols){ if(c.y1!==undefined&&y>=c.y1-0.25) continue; if(c.y0!==undefined&&y+1.7<=c.y0+0.25) continue; const dx=Math.max(c.minX-n.x,0,n.x-c.maxX),dz=Math.max(c.minZ-n.z,0,n.z-c.maxZ); if(dx*dx+dz*dz<0.3*0.3) return true; } return false; });
  chk(dentro.length===0,'ninguna de las 17 personas queda dentro de un mueble o una pared'+(dentro.length?': '+dentro.map(n=>n.label+' ('+(n.x-MX-CX).toFixed(1)+', '+(n.z-MZ-CZ).toFixed(1)+')').join(' · '):''));
  const FL=w.floors; const sobre=nuevos.filter(n=>{ const y=n.y||0; if(y===0) return false; return !FL.some(f=>Math.abs(f.y-y)<0.01&&n.x>=f.minX&&n.x<=f.maxX&&n.z>=f.minZ&&n.z<=f.maxZ&&(!f.ring||(()=>{ const dx=n.x-f.ring.cx,dz=n.z-f.ring.cz,r=Math.hypot(dx,dz); let an=Math.atan2(dz,dx)*180/Math.PI; if(an<0)an+=360; return r>=f.ring.r0&&r<=f.ring.r1&&an>=f.ring.a0&&an<=f.ring.a1; })())); });
  chk(sobre.length===0,'las personas de los niveles 2 y 3 y de las salas están sobre un piso a su altura'+(sobre.length?': '+sobre.map(n=>n.label).join(','):''));
  // los dependientes de los locales (nxLocal) quedan dentro de su local (antes: z = 0)
  const dep=D2.filter(n=>n.label==='DEPENDIENTE'&&Math.abs(n.x-MX-CX)<80&&n.z-MZ-CZ>-100&&n.z-MZ-CZ<75);
  const fuera=dep.filter(n=>!A.locales.some(l=>n.x-MX>=l.rect[0]-0.01&&n.x-MX<=l.rect[1]+0.01&&n.z-MZ>=l.rect[2]-0.01&&n.z-MZ<=l.rect[3]+0.01));
  chk(dep.length>=7&&fuera.length===0,'los '+dep.length+' dependientes de los locales del anexo están dentro de su local'+(fuera.length?' (fuera: '+fuera.map(n=>(n.x-MX-CX).toFixed(1)+','+(n.z-MZ-CZ).toFixed(1)).join(' · ')+')':'')); }
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
