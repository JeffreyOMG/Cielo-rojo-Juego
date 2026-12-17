// prueba_nivel4.js (v162 · paso 3) — verificación a fondo del nivel 4 (anillo de consultorios y oficinas): rampas de los 2 lados (subir y bajar), los 10 consultorios, barandas, puentes, bordes y personajes. Uso: node docs/herramientas/prueba_nivel4.js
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
console.log('locales:',JSON.stringify(D.stats),'| puertas con llave:',D.doors.length,'| llaves:',D.keys.map(k=>k.id).join(''),'| gente de locales:',D.npcSpecs.length,'| colisionadores:',w.colliders.length,'| pisos:',w.floors.length);
const tot=2*m.NB*4, acc=D.stats.open+D.stats.locked, vis=D.stats.counter;
console.log('largo del mall:',(m.XE-m.XW)+' m (v149: 68 m) | atrio:',2*VZ+' m de ancho (v149: 16 m) | locales:',tot);
console.log('recorrible (con llave incluida):',Math.round(100*acc/tot)+'%','| +vista por mostrador:',Math.round(100*(acc+vis)/tot)+'%');
// jugador simulado: misma colisión y piso que motor/player
const P={x:MX+15.5,y:0,z:MZ-1.0};
function collide(){const r=0.38;for(let pass=0;pass<3;pass++){for(const c of w.colliders){const py=P.y;if((c.y1!==undefined&&py>=c.y1-0.25)||(c.y0!==undefined&&py+1.7<=c.y0+0.25))continue;const cx=Math.max(c.minX,Math.min(P.x,c.maxX)),cz=Math.max(c.minZ,Math.min(P.z,c.maxZ));const dx=P.x-cx,dz=P.z-cz,d=Math.hypot(dx,dz);if(d<r){if(d>1e-4){P.x+=dx/d*(r-d);P.z+=dz/d*(r-d);}else{const l=P.x-c.minX,rr=c.maxX-P.x,t=P.z-c.minZ,b=c.maxZ-P.z,mm=Math.min(l,rr,t,b);if(mm===l)P.x=c.minX-r;else if(mm===rr)P.x=c.maxX+r;else if(mm===t)P.z=c.minZ-r;else P.z=c.maxZ+r;}}}}}
function step(tx,tz,dt=1/60){const dx=tx-P.x,dz=tz-P.z,d=Math.hypot(dx,dz);if(d>1e-6){const s=Math.min(3.3*dt,d);P.x+=dx/d*s;P.z+=dz/d*s;}collide();const gy=w.groundAt(P.x,P.z,P.y);P.y+=(gy-P.y)*Math.min(1,dt*16);if(Math.abs(gy-P.y)<0.002)P.y=gy;}
function walk(label,pts,expectY){let ok=true;for(const [x,z] of pts){let n=0;while(Math.hypot(MX+x-P.x,MZ+z-P.z)>0.25&&n++<4000)step(MX+x,MZ+z);if(n>=4000){ok=false;console.log('  ATASCADO en',label,'→',x,z,'quedó en',(P.x-MX).toFixed(1),(P.z-MZ).toFixed(1),'y',P.y.toFixed(2));break;}}
  const y=P.y;const good=ok&&(expectY===undefined||Math.abs(y-expectY)<0.15);console.log((good?'OK  ':'MAL ')+label+' · y='+y.toFixed(2)+' en ('+(P.x-MX).toFixed(1)+','+(P.z-MZ).toFixed(1)+')');return good;}
let all=true;const t=(...a)=>{all=walk(...a)&&all;};
const chk=(cond,msg)=>{console.log((cond?'OK  ':'MAL ')+msg);all=all&&cond;};
const L4=m.L4,YD=L4.YD,ZL=(L4.RZ0+L4.RZ1)/2,Y3=FY[3],DX0=L4.X0,DX1=L4.X1,BR=L4.BR;
const lx=(v)=>(P.x-MX).toFixed(1),lz=()=>(P.z-MZ).toFixed(1);
const put=(x,z,y)=>{P.x=MX+x;P.z=MZ+z;P.y=y;};
const push=(x,z,tx,tz,n=900)=>{put(x,z,P.y);let k=0;while(k++<n)step(MX+tx,MZ+tz);};
const lz_=()=>P.z-MZ,lx_=()=>P.x-MX;
const NAMES=[['MEDICINA GENERAL','ODONTOLOGÍA','DERMATOLOGÍA','OFTALMOLOGÍA','PEDIATRÍA','FISIOTERAPIA'],['ESTÉTICA Y SPA','ADMINISTRACIÓN','OFICINAS','NOTARÍA','PSICOLOGÍA','SERVICIOS TÉCNICOS']];
console.log('--- nivel 4: YD='+YD+' cubierta x '+DX0+'…'+DX1+' · puentes en x='+BR.join(', '));

// 1) rampas de los dos lados: subir y bajar
for(const s of [1,-1]){const lado=s>0?'norte':'sur';
  put(-126,s*(VZ-1),Y3);t('rampa '+lado+': del piso 3 a la cubierta',[[-126,s*ZL],[-112,s*ZL],[-100,s*ZL],[-92,s*ZL],[-86,s*ZL]],YD);
  t('rampa '+lado+': de la cubierta de vuelta al piso 3',[[-92,s*ZL],[-100,s*ZL],[-112,s*ZL],[-126,s*ZL]],Y3);
  put(-100,s*ZL,Y3+2.5);push(-100,s*ZL,-100,s*(ZL+4),600);chk(Math.abs(lz_())<ZL+0.95,'rampa '+lado+': el costado frena (z='+lz()+')');}

// 2) los 10 consultorios: entrar por la puerta y llegar al fondo; paredes, vidriera y fondo frenan
let nEntran=0;
for(const s of [1,-1]){for(let n=0;n<5;n++){
  const xm=-76+8*n,name=NAMES[s<0?0:1][n],tag=(s>0?'N':'S')+(n+1)+' '+name;
  put(xm+1.6,s*13.5,YD);let ok=true,k=0;for(const z of [15,17,19.5]){k=0;while(Math.hypot(MX+xm+1.6-P.x,MZ+s*z-P.z)>0.25&&k++<2000)step(MX+xm+1.6,MZ+s*z);if(k>=2000)ok=false;}
  const entro=ok&&Math.abs(lz_())>19&&Math.abs(P.y-YD)<0.2;if(entro)nEntran++;chk(entro,'consultorio '+tag+': se entra por la puerta y se llega al fondo (z='+lz()+', y='+P.y.toFixed(2)+')');
  push(xm+1.6,s*19.5,xm+7,s*19.5,500);chk(Math.abs(lx_()-xm)<3.7,'  '+tag+': pared lateral este frena (x='+lx()+')');
  push(xm+1.6,s*19.5,xm-7,s*19.5,700);chk(Math.abs(lx_()-xm)<3.7,'  '+tag+': pared lateral oeste frena (x='+lx()+')');
  push(xm+1.6,s*19.5,xm+1.6,s*25,500);chk(Math.abs(lz_())<22.0&&P.y>YD-0.1,'  '+tag+': pared del fondo frena (z='+lz()+')');
  push(xm-0.8,s*14,xm-0.8,s*19,700);chk(Math.abs(lz_())<15.6,'  '+tag+': la vidriera no se atraviesa (z='+lz()+')');
}}
chk(nEntran===10,'se entra a los 10 consultorios y oficinas ('+nEntran+'/10)');

// 3) baranda del atrio a lo largo de todo el borde (salteando los puentes)
for(const s of [1,-1]){let mal=[];for(let x=DX0+1;x<=DX1-1;x+=2){if(BR.some(b=>Math.abs(x-b)<2.2))continue;put(x,s*14,YD);push(x,s*14,x,0,500);if(Math.abs(lz_())<11.8||P.y<YD-0.1)mal.push(x.toFixed(0)+'→z='+lz()+',y='+P.y.toFixed(1));}
  chk(mal.length===0,'baranda del atrio, lado '+(s>0?'norte':'sur')+': no deja caer en ningún punto'+(mal.length?'  FALLA en '+mal.join(' | '):''));}

// 4) puentes: se cruzan y las barandas laterales frenan
for(const bx of BR){put(bx,-ZL,YD);t('puente x='+bx+': de sur a norte',[[bx,-8],[bx,0],[bx,8],[bx,ZL]],YD);
  push(bx,0,bx+5,0,500);chk(Math.abs(lx_()-bx)<1.9&&P.y>YD-0.1,'puente x='+bx+': baranda este frena (x='+lx()+')');
  push(bx,0,bx-5,0,500);chk(Math.abs(lx_()-bx)<1.9&&P.y>YD-0.1,'puente x='+bx+': baranda oeste frena (x='+lx()+')');}

// 5) bordes de la cubierta: nadie cae por los extremos ni por el borde exterior
for(const s of [1,-1]){const lado=s>0?'norte':'sur';
  let mal=[];for(const x of [-86,-82,-76,-72,-68,-64,-60,-56,-52,-48,-44,-40,-37]){put(x,s*14,YD);push(x,s*14,x,s*30,700);if(P.y<YD-0.1)mal.push('x='+x+' cae a y='+P.y.toFixed(1)+' (z='+lz()+')');}
  chk(mal.length===0,'borde exterior '+lado+': no se cae por la pared de atrás'+(mal.length?'  FALLA: '+mal.join(' | '):''));
  put(-86,s*18,YD);push(-86,s*18,-100,s*18,700);chk(P.y>YD-0.1,'extremo OESTE de la cubierta '+lado+': no se cae (x='+lx()+', y='+P.y.toFixed(2)+')');
  put(-38,s*14,YD);push(-38,s*14,-20,s*14,700);chk(P.y>YD-0.1&&lx_()<-35,'extremo ESTE de la cubierta '+lado+': no se cae (x='+lx()+', y='+P.y.toFixed(2)+')');}

// 6) personajes del nivel 4: dentro de su consultorio y a nivel del piso
const npc4=D.npcSpecs.filter(q=>Math.abs(q.y-YD)<0.1);chk(npc4.length===2,'hay 2 personajes en el nivel 4 ('+npc4.length+')');
for(const q of npc4){const dentro=w.colliders.filter(c=>q.x>c.minX&&q.x<c.maxX&&q.z>c.minZ&&q.z<c.maxZ&&(c.y1===undefined||c.y1>YD+0.2)&&(c.y0===undefined||c.y0<YD+1.5));chk(dentro.length===0,'  '+q.name+' no queda dentro de un mueble/pared (x='+(q.x-MX).toFixed(1)+', z='+(q.z-MZ).toFixed(1)+')');}

// 7) lo que NO se debía tocar: llaves, puertas con llave, guardias
chk(D.keys.map(k=>k.id).join('')==='ABC'&&D.doors.length===6,'llaves ABC y 6 puertas con llave intactas');
chk(D.npcSpecs.filter(q=>q.role==='guard').length===D.stats.guard,'los guardias siguen siendo '+D.stats.guard);
console.log(all?'NIVEL 4: TODO OK':'NIVEL 4: HAY FALLAS');process.exit(all?0:1);
