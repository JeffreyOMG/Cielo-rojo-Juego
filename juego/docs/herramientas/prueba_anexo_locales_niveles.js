// prueba_anexo_locales_niveles.js (v182 · PARTE 9 del anexo «Plaza de las Américas») — arma el mundo del cap. 2 con un THREE simulado y comprueba los 11 locales de los niveles 2 y 3 de la rotonda: caben en el anillo sin tapar escaleras, ascensores, puentes ni bocas de las alas; a cada puerta se llega a pie desde las escaleras eléctricas por el anillo; adentro se camina hasta el fondo; paredes y frente frenan; la colisión es solo de su nivel (bajo el anillo y sobre los locales del 2 se pasa); los dependientes están dentro de su local; el anillo y los puentes siguen recorribles; sin luces nuevas.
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
const LN=A.localesNiveles||[];
console.log('locales de niveles:',LN.length,'| luces:',A.lights+'/'+A.MAXL,'| objetos de gente nuevos:',LN.filter(l=>l.npc).length);
// ---- 1 · cantidad, rubros y tope de luces ----
chk(LN.length===11,'hay 11 locales en los niveles 2 y 3 ('+LN.length+')');
chk(LN.filter(l=>l.nivel===2).length===6&&LN.filter(l=>l.nivel===3).length===5,'6 en el nivel 2 y 5 en el nivel 3');
chk(new Set(LN.map(l=>l.kind)).size===11&&new Set(LN.map(l=>l.name)).size===11,'11 rubros y 11 letreros distintos: '+LN.map(l=>l.kind).join(', '));
['gym','academy','clinic','bank','travel','toys'].forEach(k=>chk(LN.some(l=>l.kind===k&&l.nivel===2),'nivel 2 tiene '+k));
['tech','optics','jewel','salon','phones'].forEach(k=>chk(LN.some(l=>l.kind===k&&l.nivel===3),'nivel 3 tiene '+k));
chk(A.lights<=A.MAXL,'las luces siguen dentro del tope ('+A.lights+'/'+A.MAXL+')');
// ---- 2 · geometría: dentro de la losa del anillo, sin pisarse y lejos de los obstáculos de su nivel ----
LN.forEach((l)=>{
  const rs=l.corners.map(c=>Math.hypot(c[0]-CX,c[1]-CZ)), an=l.corners.map(c=>ang(c[0],c[1]));
  chk(Math.min(...rs)>=28.0&&Math.max(...rs)<=A.R1+0.2,l.name+': cabe en el borde exterior del anillo (r '+Math.min(...rs).toFixed(2)+' → '+Math.max(...rs).toFixed(2)+', losa hasta '+A.R1+')');
  const a0=Math.min(...an),a1=Math.max(...an);
  const prohibido=[[34,56],[124,146],[214,236],[304,326],[84,96],[264,276],[0,13],[347,360]].concat(l.nivel===2?[[107,116],[244,253],[182,190]]:[[64,73],[287,296],[169,178.5]]);
  const choca=prohibido.filter(([p,q])=>a1>p&&a0<q);
  chk(choca.length===0,l.name+': sus ángulos ('+a0.toFixed(1)+'° → '+a1.toFixed(1)+'°) no tocan bocas de las alas, ascensores, puentes ni escaleras'+(choca.length?' · choca con '+JSON.stringify(choca):''));
});
for(let i=0;i<LN.length;i++)for(let j=i+1;j<LN.length;j++){ if(LN[i].nivel!==LN[j].nivel) continue; const a=LN[i],b=LN[j]; let hit=false; for(let s=0;s<=10&&!hit;s++)for(let q=0;q<=10&&!hit;q++){ const p=[a.rect[0]+(a.rect[1]-a.rect[0])*s/10,a.rect[2]+(a.rect[3]-a.rect[2])*q/10]; if(dentro(a.corners,p[0],p[1])&&dentro(b.corners,p[0],p[1])) hit=true; } if(hit) chk(false,a.name+' y '+b.name+' se pisan'); }
chk(true,'ningún par de locales del mismo nivel se pisa');
// los pozos de los ascensores, la torre de escaleras, los puentes y el descanso quedan fuera de todos los locales
{ const obst=[]; [1,-1].forEach(s=>obst.push(['pozo ascensor '+(s>0?'norte':'sur'),[CX-1.7,CX+1.7,CZ+Math.min(s*28.4,s*32.6),CZ+Math.max(s*28.4,s*32.6)]]));
  obst.push(['escalera tramo A/B',[CX-25.2,CX-7.4,CZ+VC-1.6,CZ+VC+1.6]]); obst.push(['descanso P1',[CX-24.9,CX-14.9,CZ-4,CZ+4.5]]); obst.push(['puente u=−9',[CX-10.6,CX-7.4,CZ-24,CZ+24]]); obst.push(['puente u=+9',[CX+7.4,CX+10.6,CZ-24,CZ+24]]);
  let mal=[]; LN.forEach(l=>{ for(let s=0;s<=14;s++)for(let q=0;q<=14;q++){ const p=[l.rect[0]+(l.rect[1]-l.rect[0])*s/14,l.rect[2]+(l.rect[3]-l.rect[2])*q/14]; if(!dentro(l.corners,p[0],p[1])) continue; obst.forEach(([n,r])=>{ if(p[0]>=r[0]&&p[0]<=r[1]&&p[1]>=r[2]&&p[1]<=r[3]) mal.push(l.name+' sobre '+n); }); } });
  chk(mal.length===0,'ningún local tapa los ascensores, las escaleras, el descanso ni los puentes'+(mal.length?' · '+[...new Set(mal)].join(' | '):'')); }
// ---- 3 · subir a pie: suelo → nivel 2 y a cada local del nivel 2 (entrar, ir al fondo y volver) ----
setP(-5,VC+0.7,0);
t('subir · tramo A (suelo → nivel 2) por el carril que sube',[rel(-9,VC+0.7),rel(-14.5,VC+0.7),rel(-16.5,VC+0.7)],YL[1]);
t('nivel 2 · del descanso por el puente corto al anillo',[rel(-21,-2.5),rel(-24.5,-2.5),pol(190,26.5)],YL[1]);
function anilloA(a1,y,r){ let a0=ang(P.x-MX,P.z-MZ); if(Math.hypot(P.x-MX-CX,P.z-MZ-CZ)<r-1) a0=a1; const pts=[]; const n=Math.max(1,Math.ceil(Math.abs(a1-a0)/6)); for(let k=1;k<=n;k++) pts.push(pol(a0+(a1-a0)*k/n,r)); return pts; }   // el anillo no da la vuelta por el frente (C abierta): se camina por ángulos crecientes o decrecientes
function visita(l){
  const y=l.y, nm='nivel '+l.nivel+' · '+l.name;
  if(Math.hypot(P.x-MX-CX,P.z-MZ-CZ)>25.5) t(nm+': de un local al siguiente por el paseo',[pol(ang(P.x-MX,P.z-MZ),26.3)],y);
  t(nm+': por el paseo del anillo hasta su frente',anilloA(l.ang,y,26.3),y);
  t(nm+': por el anillo hasta la puerta',[pol(l.ang,26.3),l.front,l.door,l.inside],y);
  t(nm+': hasta el fondo del pasillo central',[l.deep],y);
  chk(dentro(l.corners,P.x-MX,P.z-MZ),nm+': está dentro de su local (en ('+loc().map(v=>v.toFixed(1)).join(', ')+'))');
  // las paredes frenan: hacia el fondo, y hacia cada lado
  const er=l.er, et=l.et, q0=[P.x-MX,P.z-MZ];
  let q=pushY(q0,[q0[0]+er[0]*8,q0[1]+er[1]*8],y,900); chk(dentro(l.corners,q[0],q[1]),nm+': la pared del fondo frena');
  q=pushY(l.inside,[l.inside[0]+et[0]*9,l.inside[1]+et[1]*9],y,900); chk(dentro(l.corners,q[0],q[1]),nm+': la pared lateral derecha frena');
  q=pushY(l.inside,[l.inside[0]-et[0]*9,l.inside[1]-et[1]*9],y,900); chk(dentro(l.corners,q[0],q[1]),nm+': la pared lateral izquierda frena');
  // el frente (zócalo y vitrina) frena a ambos lados de la puerta
  [-1,1].forEach(sg=>{ const f=[l.door[0]+et[0]*3.4*sg-er[0]*1.6, l.door[1]+et[1]*3.4*sg-er[1]*1.6]; q=pushY(f,[f[0]+er[0]*3,f[1]+er[1]*3],y,900); chk(!dentro(l.corners,q[0],q[1]),nm+': el frente de vidrio frena a '+(sg<0?'la izquierda':'la derecha')+' de la puerta'); });
  // salir otra vez al anillo
  t(nm+': de vuelta al anillo',[l.inside,l.door,l.front,pol(l.ang,26.3)],y);
}
LN.filter(l=>l.nivel===2).sort((a,b)=>Math.abs(a.ang-190)-Math.abs(b.ang-190)).forEach(visita);
// ---- 4 · el anillo del nivel 2 sigue recorrible (paseo interior, r = 26,5) ----
{ const pts=[]; for(let a=20;a<=340;a+=10) pts.push(pol(a,26.5)); setP(pts[0][0]-CX,pts[0][1]-CZ,YL[1]); t('nivel 2 · vuelta completa al anillo por el paseo interior (20° → 340°)',pts.slice(1),YL[1]); }
// ---- 5 · nivel 3: subir por la escalera B y visitar cada local ----
setP(-5,VC+0.7,0);
t('subir · tramo A y descanso',[rel(-9,VC+0.7),rel(-14.5,VC+0.7),rel(-16.5,VC+0.7)],YL[1]);
t('subir · tramo B → anillo del nivel 3',[rel(-18.5,VC+0.7),rel(-24,VC+0.7),rel(-27.5,VC+0.7)],YL[2]);
t('nivel 3 · salir al paseo del anillo',[pol(185,26.5)],YL[2]);
LN.filter(l=>l.nivel===3).sort((a,b)=>Math.abs(a.ang-190)-Math.abs(b.ang-190)).forEach(visita);
{ const pts=[]; for(let a=20;a<=340;a+=10) pts.push(pol(a,26.5)); setP(pts[0][0]-CX,pts[0][1]-CZ,YL[2]); t('nivel 3 · vuelta completa al anillo por el paseo interior (20° → 340°)',pts.slice(1),YL[2]); }
// ---- 6 · colisión solo en su nivel: bajo el anillo y por encima de los locales del 2 se pasa libre ----
LN.forEach(l=>{
  const inner=pol(l.ang,20), deep=[l.deep[0],l.deep[1]];
  setP(inner[0]-CX,inner[1]-CZ,0); let n=0; while(Math.hypot(MX+deep[0]-P.x,MZ+deep[1]-P.z)>0.25&&n++<3000) step(MX+deep[0],MZ+deep[1]);
  chk(Math.hypot(P.x-MX-deep[0],P.z-MZ-deep[1])<0.4&&Math.abs(P.y)<0.1,'suelo · bajo '+l.name+' (nivel '+l.nivel+') se camina libre, sin chocar con su colisión (y = '+P.y.toFixed(2)+')');
});
LN.filter(l=>l.nivel===2).forEach(l=>{ const deep=l.deep; setP(l.front[0]-CX,l.front[1]-CZ,YL[2]); let n=0; while(Math.hypot(MX+deep[0]-P.x,MZ+deep[1]-P.z)>0.25&&n++<3000) step(MX+deep[0],MZ+deep[1]); chk(Math.hypot(P.x-MX-deep[0],P.z-MZ-deep[1])<0.4&&Math.abs(P.y-YL[2])<0.1,'nivel 3 · se pasa por encima de '+l.name+' (nivel 2) sin chocar (y = '+P.y.toFixed(2)+')'); });
// ---- 7 · los puentes, las escaleras y las bocas siguen libres ----
setP(-9,-21,YL[1]); t('puente del nivel 2 (u = −9) de punta a punta',[rel(-9.3,-10),rel(-9.3,10),rel(-9.3,21)],YL[1]);
setP(9,21,YL[2]); t('puente del nivel 3 (u = +9) de punta a punta',[rel(8.7,10),rel(8.7,-10),rel(8.7,-21)],YL[2]);
// ---- 8 · los dependientes: dentro de su local, a su altura y no dentro de un mueble ----
{ const sp=D.npcSpecs.filter(n=>n.y>0&&LN.some(l=>l.npc&&Math.abs(n.x-MX-l.npc[0])<0.01&&Math.abs(n.z-MZ-l.npc[1])<0.01));
  chk(sp.length===LN.filter(l=>l.npc).length&&sp.length>=6,'hay '+sp.length+' dependientes nuevos en las especificaciones de gente');
  const fuera=LN.filter(l=>l.npc&&!dentro(l.corners,l.npc[0],l.npc[1])); chk(fuera.length===0,'todos los dependientes están dentro de su local'+(fuera.length?' (fuera: '+fuera.map(l=>l.name).join(', ')+')':''));
  const malY=LN.filter(l=>l.npc).filter(l=>!sp.some(n=>Math.abs(n.x-MX-l.npc[0])<0.01&&Math.abs(n.y-l.y)<0.01)); chk(malY.length===0,'cada dependiente está a la altura de su nivel');
  const cols=w.colliders; const en=sp.filter(n=>{ for(const c of cols){ if(c.y1!==undefined&&n.y>=c.y1-0.25) continue; if(c.y0!==undefined&&n.y+1.7<=c.y0+0.25) continue; const dx=Math.max(c.minX-n.x,0,n.x-c.maxX),dz=Math.max(c.minZ-n.z,0,n.z-c.maxZ); if(dx*dx+dz*dz<0.3*0.3) return true; } return false; });
  chk(en.length===0,'ningún dependiente queda dentro de un mueble o una pared'+(en.length?' ('+en.map(n=>n.label+' '+(n.x-MX-CX).toFixed(1)+','+(n.z-MZ-CZ).toFixed(1)).join(' · ')+')':'')); }
// la gente de los niveles (17 de la parte 7) tampoco quedó dentro de un local
{ const S=A.servicios, nuevos=D.npcSpecs.slice(S.npc[0],S.npc[1]).filter(n=>n.y>0); const d2=nuevos.filter(n=>LN.some(l=>Math.abs(l.y-n.y)<0.01&&dentro(l.corners,n.x-MX,n.z-MZ))); chk(d2.length===0,'ninguna de las personas de los niveles 2 y 3 quedó dentro de un local'); }
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
