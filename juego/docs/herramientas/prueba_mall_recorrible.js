// prueba_mall_recorrible.js (v149 → v150: mall triple, atrio ancho, plaza central, 2 núcleos de escaleras) — arma el mundo del cap. 2 con un THREE simulado y llama a world.mall.show(): comprueba que el interior del mall se construye sin errores. Uso: node docs/herramientas/prueba_mall_interior.js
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
// ---- sección original (v149), con la z corrida por el atrio más ancho ----
// v164: los tramos de escalera van al lado (par: z −3,4 · impar: z +3,4); el carril que sube queda 1,15 m hacia +z del centro del tramo
t('al REGISTRO (planta baja)',[[9,-8],[-26,-8],[-26,-(WZ-2.2)],[-28,-(WZ-2.2)]],0);
t('a la escalera 0→1 y piso 1',[[-20,-(WZ-2.2)],[-20,-8],[-6,-8],[-6,-2.25],[-12,-2.25],[-20,-2.25],[-26,-2.25],[-30,-2.25]],FY[1]);
t('piso 1 → escalera 1→2 → piso 2',[[-26,-2.25],[-26,4.55],[-16,4.55],[-9,4.55],[-4,4.55]],FY[2]);
t('piso 2 → escalera 2→3 → piso 3',[[-4,-2.25],[-16,-2.25],[-24,-2.25],[-30,-2.25]],FY[3]);
t('piso 3: galería sur hacia el DEPÓSITO',[[-30,-VZ+1],[-30,-ZG],[0,-ZG]],FY[3]);
const dep=D.doors.find(d=>d.keyId==='B'&&Math.abs(d.y-FY[3])<0.1);
P.x=dep.x;P.z=MZ-ZG;let n=0;while(n++<500)step(dep.x,MZ-WZ-4.4);chk((P.z-MZ)>-(WZ+0.3)-0.3,'puerta DEPÓSITO cerrada frena a Fede (z='+(P.z-MZ).toFixed(1)+')');
dep.locked=false;w.toggleDoor(dep);n=0;while(n++<700)step(dep.x,MZ-WZ-4.8);chk((P.z-MZ)<-(WZ+0.3+1.1),'con llave y abierta, Fede entra (z='+(P.z-MZ).toFixed(1)+')');
P.x=MX-2;P.z=MZ+WZ-1.5;P.y=0;n=0;while(n++<700)step(MX-2,MZ+WZ+12);chk((P.z-MZ)<WZ+0.7,'las paredes frenan (z='+(P.z-MZ).toFixed(1)+')');
P.x=MX+30;P.z=MZ;P.y=0;n=0;while(n++<400)step(MX+40,MZ);chk((P.x-MX)<34,'la entrada no deja salir (x='+(P.x-MX).toFixed(1)+')');
P.x=MX-16;P.z=MZ-ZG;P.y=FY[2];n=0;while(n++<800)step(MX-16,MZ+0);chk(P.y>FY[2]-0.1,'baranda piso 2 (y='+P.y.toFixed(2)+', z='+(P.z-MZ).toFixed(1)+')');
P.x=MX-4;P.z=MZ-3;P.y=FY[2];t('piso 2 → enfermería (donde están Laura y Benja)',[[-4,-ZG],[-25.85,-ZG],[-25.85,-ZG-3.6],[-27.4,-ZG-4.3]],FY[2]);
P.x=MX-28;P.z=MZ+ZG;P.y=FY[1];n=0;while(n++<600)step(MX-28,MZ+WZ+8);chk((P.z-MZ)<WZ+0.7,'cortina baja: no se entra (z='+(P.z-MZ).toFixed(1)+')');
P.x=MX+14.15;P.z=MZ-(WZ-1.6);P.y=0;t('planta baja → OBJETOS PERDIDOS hasta la llave A',[[14.15,-(WZ+2.6)],[11,-(WZ+2.6)],[9.8,-(WZ+2.8)]],0);
const kA=D.keys[0];chk(Math.hypot(kA.x-P.x,kA.z-P.z)<2.3,'llave A al alcance (dist '+Math.hypot(kA.x-P.x,kA.z-P.z).toFixed(2)+')');
const g=D.npcSpecs.find(q=>q.role==='guard'&&Math.abs(q.y-FY[3])<0.1);chk(Math.abs(g.x-(MX+28+2.15))<0.1,'el guardia del mando está justo en la puerta (x='+(g.x-MX).toFixed(2)+')');
// ---- v150: mall triple ----
P.x=MX+15.5;P.z=MZ-1.0;P.y=0;
t('planta baja: de la entrada a la plaza central (este)',[[15.5,9.5],[-30,9.5],[-40,2],[-58,0]],0);
t('alrededor de la fuente (por el costado norte) hasta el oeste de la plaza',[[-58,7],[-79,7],[-79,0],[-92,0]],0);
chk(!w.colliders.some(c=>c.minX<MX+PX&&c.maxX>MX+PX&&c.minZ<MZ&&c.maxZ>MZ&&(c.y1===undefined||c.y1>2))===false,'la fuente tiene colisión en el centro de la plaza');
P.x=MX+PX;P.z=MZ;P.y=0;n=0;while(n++<300)step(MX+PX-3,MZ);chk(Math.hypot(P.x-(MX+PX),P.z-MZ)>4.5,'no se camina por encima de la fuente (a '+Math.hypot(P.x-(MX+PX),P.z-MZ).toFixed(1)+' m del centro)');
P.x=MX-92;P.z=MZ;P.y=0;
t('segundo núcleo: escalera 0→1 (ala oeste)',[[-104,-2.25],[-112,-2.25],[-120,-2.25],[-126,-2.25]],FY[1]);
t('segundo núcleo: 1→2→3',[[-124,-2.25],[-124,4.55],[-112,4.55],[-104,4.55],[-100,4.55],[-100,-2.25],[-112,-2.25],[-120,-2.25],[-126,-2.25]],FY[3]);
P.x=MX-126;P.z=MZ;P.y=FY[3];n=0;while(n++<800)step(MX-150,MZ);chk(P.y>FY[3]-0.1&&(P.x-MX)>-130.5,'baranda del descanso del piso 3 (no se cae por el borde oeste): x='+(P.x-MX).toFixed(1)+' y='+P.y.toFixed(2));
P.x=MX-126;P.z=MZ;P.y=FY[3];t('piso 3 por la galería hasta el fondo oeste',[[-126,-(VZ-1)],[-126,-ZG],[-160,-ZG],[-166,-ZG]],FY[3]);
P.x=MX-166;P.z=MZ+ZG;P.y=FY[3];n=0;while(n++<600)step(MX-180,MZ+ZG);chk((P.x-MX)>m.XW,'la pared del fondo oeste frena en la galería norte (x='+(P.x-MX).toFixed(1)+', fondo en '+m.XW+')');
// ---- v151 paso 1: terraza occidental ----
const GZ=(m.GATE[0]+m.GATE[1])/2;
P.x=MX-160;P.z=MZ+GZ;P.y=FY[3];t('piso 3: por la puerta del muro oeste hasta la terraza',[[-166,GZ],[-172,GZ],[-174,GZ],[-174,-4.65]],FY[3]);
t('terraza: por el pasillo entre canchas hasta el bar',[[-191.5,-4.65],[-191.5,4.65],[-207,4.65],[-207,-2]],FY[3]);
P.x=MX-174;P.z=MZ+GZ;P.y=FY[3];n=0;while(n++<900)step(MX-174,MZ-40);chk((P.z-MZ)>-24.2&&P.y>FY[3]-0.1,'la baranda sur de la terraza no deja caer (z='+(P.z-MZ).toFixed(1)+')');
P.x=MX-186;P.z=MZ+4.6;P.y=FY[3];n=0;while(n++<600)step(MX-186,MZ+9.2);chk(Math.abs(P.z-MZ-9.2)>1.5,'la cancha de pádel está cercada (quedó en z='+(P.z-MZ).toFixed(1)+')');
P.x=MX-196;P.z=MZ+4.6;P.y=FY[3];n=0;while(n++<400)step(MX-196,MZ+9.2);chk(Math.abs(P.z-MZ-9.2)<0.6,'entrada de 1,8 m a la cancha (z='+(P.z-MZ).toFixed(1)+')');
P.x=MX-166;P.z=MZ+GZ;P.y=FY[2];n=0;while(n++<600)step(MX-180,MZ+GZ);chk((P.x-MX)>m.XW,'desde el piso 2 la puerta del muro oeste está tapada (x='+(P.x-MX).toFixed(1)+')');
// ---- v161 · verificación completa del paso 1 (bordes, suelo, canchas, camiones, bar, bancas, ida y vuelta) ----
{ const at=(x,z,y=FY[3])=>{P.x=MX+x;P.z=MZ+z;P.y=y;}, go=(tx,tz,n=900)=>{let i=0;while(i++<n)step(MX+tx,MZ+tz);};
  let fl=true;for(const [x,z] of [[-171,-23.5],[-171,23.5],[-213,-23.5],[-213,23.5],[-192,0],[-175,GZ]]){if(Math.abs(w.groundAt(MX+x,MZ+z,FY[3])-FY[3])>0.05)fl=false;}
  chk(fl,'suelo de la terraza a y=13,8 en las esquinas y junto a la puerta');
  chk(w.groundAt(MX-220,MZ,FY[3])<FY[3]-1,'fuera de la plataforma no hay suelo a 13,8 (no flota)');
  at(-183,15);go(-183,34);chk((P.z-MZ)<23.6&&(P.z-MZ)>15,'borde NORTE: el muro frena (z='+(P.z-MZ).toFixed(1)+')');
  at(-207,8);go(-230,8);chk((P.x-MX)>-213.7,'borde OESTE: el muro del fondo frena (x='+(P.x-MX).toFixed(1)+')');
  at(-172,18);go(-150,18);chk((P.x-MX)<-169.4,'borde ESTE (norte de la puerta): no se sale por el muro (x='+(P.x-MX).toFixed(1)+')');
  at(-172,-20);go(-150,-20);chk((P.x-MX)<-169.4,'borde ESTE (sur de la puerta): no se sale por el muro (x='+(P.x-MX).toFixed(1)+')');
  at(-190.5,-18);go(-190.5,-40);chk((P.z-MZ)>-24.2&&P.y>FY[3]-0.1,'borde SUR (entre bancas): la baranda frena (z='+(P.z-MZ).toFixed(1)+')');
  at(-198,-18);go(-198,-40);chk((P.z-MZ)>-21.4&&P.y>FY[3]-0.1,'las bancas tienen colisión (z='+(P.z-MZ).toFixed(1)+')');
  at(-187,0);go(-170,0);chk((P.x-MX)<-183.5,'la red de la cancha central no se cruza (x='+(P.x-MX).toFixed(1)+')');
  [[-178,'TACOS'],[-190,'AREPAS'],[-202,'HAMBURGUESAS']].forEach(([x,nm])=>{at(x,15);go(x,30);chk((P.z-MZ)<20.5,'food truck '+nm+' con colisión (z='+(P.z-MZ).toFixed(1)+')');});
  at(-205,0);go(-214,0);chk((P.x-MX)>-209.0,'el bar tiene colisión (x='+(P.x-MX).toFixed(1)+')');
  let cOK=0;for(const cx of [-184,-199])for(const cz of [-9.2,0,9.2]){at(cx-1.0,cz-2.2);go(cx-1.0,cz-6.5,500);const blocked=Math.abs(P.z-MZ-cz)<3.6;at(cx+3.0,cz-2.2);go(cx+3.0,cz-6.5,500);if(blocked&&(P.z-MZ)<cz-3.6)cOK++;}
  chk(cOK===6,'las 6 canchas: cercadas por el lado sin entrada y con salida por su entrada ('+cOK+'/6)');
  at(-207,-2);let vv=true;for(const [x,z] of [[-191.5,-4.65],[-174,-4.65],[-174,GZ],[-166,GZ],[-150,GZ]]){let n=0;while(Math.hypot(MX+x-P.x,MZ+z-P.z)>0.25&&n++<4000)step(MX+x,MZ+z);if(n>=4000)vv=false;}
  chk(vv&&Math.abs(P.y-FY[3])<0.15,'ida y vuelta: de la terraza a la galería del piso 3 (y='+P.y.toFixed(2)+')');
}

P.x=MX-126;P.z=MZ;P.y=FY[1];t('piso 1: a una SALA DE CINE del ala oeste y por el pasillo entre butacas',[[-126,-ZG],[-121.85,-ZG],[-121.85,-ZG-2.0],[-124.15,-ZG-2.6],[-124.15,-ZG-5]],FY[1]);
// ---- v152 paso 2: temas del nivel 2 y de la planta baja ----
const TH=D.themed;console.log('locales temáticos:',JSON.stringify(TH));
// v184: los 6 vanos de las rotondas ahora se abren en los 4 niveles; en el piso 1 reemplazan 1 local de cine, 1 de arcade y 3 de comidas (food ≥ 12, antes ≥ 14)
chk(TH.cinema>=8&&TH.arcade>=5&&TH.food>=12&&TH.market>=7&&TH.tech>=4,'hay cine, arcade, plazoleta de comidas, hipermercado y tienda de tecnología');
P.x=MX-126;P.z=MZ;P.y=FY[1];t('piso 1: al ARCADE (norte) y adentro, entre las máquinas',[[-126,ZG],[-118.15,ZG],[-118.15,ZG+3.0],[-116.2,ZG+3.1]],FY[1]);
P.x=MX-90;P.z=MZ;P.y=0;t('planta baja: al hipermercado (norte) y adentro',[[-86.15,0],[-86.15,ZG],[-86.15,ZG+3.2],[-85,ZG+3.4]],0);

// ---- v153 paso 3: nivel 4 (anillo de servicios) ----
const L4=m.L4,YD=L4.YD,ZL=(L4.RZ0+L4.RZ1)/2;
P.x=MX-126;P.z=MZ;P.y=FY[3];t('nivel 4: del piso 3 por la galería norte, la rampa y arriba',[[-126,VZ-1],[-126,ZL],[-110,ZL],[-104,ZL],[-96,ZL],[-88,ZL],[-84,ZL]],YD);
t('nivel 4: por la cubierta hasta el consultorio 3 y adentro',[[-58.4,ZL],[-58.4,17.5],[-58.4,19.5]],YD);
t('nivel 4: de vuelta al pasillo y por el puente oeste hasta el lado sur',[[-58.4,ZL],[-84,ZL],[-84,8],[-84,0],[-84,-8],[-84,-ZL]],YD);
t('nivel 4: por el puente este de vuelta al lado norte',[[-70,-ZL],[-44,-ZL],[-44,-8],[-44,0],[-44,8],[-44,ZL]],YD);
P.x=MX-70;P.z=MZ+ZL;P.y=YD;n=0;while(n++<600)step(MX-70,MZ+4);chk((P.z-MZ)>11.8&&P.y>YD-0.1,'la baranda del nivel 4 no deja caer al atrio (z='+(P.z-MZ).toFixed(1)+', y='+P.y.toFixed(2)+')');
P.x=MX-86;P.z=MZ+ZL;P.y=FY[3];n=0;while(n++<600)step(MX-100,MZ+ZL);chk((P.x-MX)>-88.3,'no se pasa a pie por debajo de la rampa (x='+(P.x-MX).toFixed(1)+')');
P.x=MX-80;P.z=MZ+15.9;P.y=FY[3];t('piso 3: se puede pasar por el costado de la rampa (hasta las puertas de los locales)',[[-95,15.9],[-110,15.9]],FY[3]);
// ---- v154 paso 4: exterior (puente peatonal terraza → parqueadero) ----
P.x=MX-160;P.z=MZ+GZ;P.y=FY[3];t('exterior: de la terraza por el puente cubierto hasta el parqueadero (nivel 3)',[[-166,GZ],[-172,GZ],[-174,GZ],[-174,-4.65],[-174,-20],[-180,-20],[-180,-24],[-180,-43],[-180,-60],[-180,-70]],FY[3]);
t('parqueadero: por el pasillo entre autos',[[-180,-78],[-200,-78],[-200,-98]],FY[3]);
P.x=MX-180;P.z=MZ-43;P.y=FY[3];n=0;while(n++<500)step(MX-192,MZ-43);chk(Math.abs(P.x-MX+180)<2.3&&P.y>FY[3]-0.1,'el puente tiene barandas a los lados (x='+(P.x-MX).toFixed(1)+')');
P.x=MX-150;P.z=MZ-78;P.y=FY[3];n=0;while(n++<900)step(MX-120,MZ-78);chk((P.x-MX)<-121.6&&P.y>FY[3]-0.1,'el borde este del parqueadero tiene baranda (x='+(P.x-MX).toFixed(1)+')');
console.log(all?'TODO OK':'HAY FALLAS');
