// prueba_anexo_vida.js (v186 · PARTE 10 del anexo «Plaza de las Américas») — público sentado y proyección en las 8 salas del cine, comensales sentados en la zona de comidas. Base copiada de prueba_anexo_cine.js (v177): — arma el mundo del cap. 2 con un THREE simulado y comprueba el cine: fachada con entrada de 14 m, lobby con boletería de 3 ventanillas y dulcería, control de boletos como único paso al pasillo de salas (se prueba bloqueando la puerta), 2 baños señalizados y 8 salas con 12 filas escalonadas (se sube por los pasillos laterales y el central a 3 m de altura, las butacas frenan, las paredes no se escapan). Uso: node docs/herramientas/prueba_anexo_cine.js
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

const V=A.vida, C=A.comidas, S=A.cine.salas;
chk(!!V,'existe ANEXO.vida');
chk(V.pantallas===8&&V.haces===8,'las 8 salas tienen proyección en la pantalla y haz del proyector ('+V.pantallas+' pantallas, '+V.haces+' haces)');
chk(V.publico.length===40,'hay 40 espectadores (5 por sala): '+V.publico.length);
let fuera=0, rep=0, enPasillo=0, vistos={};
V.publico.forEach(p=>{ const s=S[p.sala-1]; const dentro=(b)=>p.x>=b[0]+0.2&&p.x<=b[1]-0.2; if(!(dentro(s.blockA)||dentro(s.blockB))) fuera++;
  const k=p.sala+':'+p.fila+':'+p.x.toFixed(2); if(vistos[k]) rep++; vistos[k]=1;
  [s.aisleL,s.aisleC,s.aisleR].forEach(a=>{ if(Math.abs(p.x-a)<0.45) enPasillo++; });
  if(!(p.fila>=3&&p.fila<=11)) fuera++; });
chk(fuera===0,'cada espectador está dentro de un bloque de butacas y en las filas 3 a 11 ('+fuera+' fuera)');
chk(enPasillo===0,'nadie está sentado en un pasillo ('+enPasillo+')');
chk(rep===0,'no hay dos espectadores en la misma butaca ('+rep+' repetidos)');
let salasConPublico=new Set(V.publico.map(p=>p.sala)).size; chk(salasConPublico===8,'las 8 salas tienen público ('+salasConPublico+')');
chk(V.publico.every(p=>Math.abs(p.y-(0.25*(p.fila+1)+0.5))<1e-6),'cada espectador se sienta a la altura de su fila (peldaño + 0,5 m de asiento)');
// alturas de fila reales: la butaca del bloque debe tener colisión acotada ahí; el espectador no agrega colisión
chk(V.comensales.length===15&&V.bandejas===15,'hay 15 comensales sentados con su bandeja ('+V.comensales.length+' comensales, '+V.bandejas+' bandejas)');
let lejos=0; V.comensales.forEach(c=>{ const mesas=c.mesa==='redonda'?C.redondas:C.largas; const d=Math.min(...mesas.map(m=>Math.hypot(m[0]-c.x,m[1]-c.z))); if(d>(c.mesa==='redonda'?1.1:2.2)) lejos++; });
chk(lejos===0,'cada comensal está junto a una mesa ('+lejos+' lejos)');
chk(V.sentados===55,'55 personas sentadas en total: '+V.sentados);
// el mundo no gana colisiones por la gente sentada: los pasillos siguen igual de libres (las pruebas de cine y comidas lo comprueban a pie)
console.log(all?'\nTODO OK':'\nHAY FALLAS'); process.exit(all?0:1);
