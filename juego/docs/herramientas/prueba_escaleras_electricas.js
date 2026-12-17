// prueba_escaleras_electricas.js (v163) — las 6 escaleras eléctricas del mall (2 por tramo: una sube, otra baja): escalones que se mueven y transporte del jugador. Uso: node docs/herramientas/prueba_escaleras_electricas.js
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
let fails=0;const ok=(c,msg)=>{if(c)console.log('OK  '+msg);else{fails++;console.log('FALLA '+msg);}};
const R=(x)=>Math.round(x*100)/100;
// 12 carriles = 2 núcleos × 3 tramos × 2 (z<0 baja · z>0 sube); cada uno son 3 InstancedMesh (contrahuella, huella, borde)
ok(inst.length===36+12,'48 InstancedMesh (12 carriles del mall + 4 del anexo (v174), × 3 piezas): '+inst.length);
const FYs=FY, cores=m.cores||[0,-96], S=0.9;
// jugador simulado: el mismo seguimiento de piso que motor/player; world.update lo mueve como a Fede
const P={x:0,y:0,z:0}; w.watch=P;
function tick(sec){for(let i=0;i<Math.round(sec*60);i++){__NOW+=1000/60;w.update(1/60);const gy=w.groundAt(P.x,P.z,P.y);P.y+=(gy-P.y)*Math.min(1,16/60);}}
for(const eo of cores)for(let k=0;k<3;k++){
  const x0=eo+(k%2===0?-8:-24), x1=eo+(k%2===0?-24:-8), sx=Math.sign(x1-x0), run=Math.abs(x1-x0), tag='núcleo '+(eo===0?'este':'oeste')+' tramo '+k, zc=(k%2===0?-3.4:3.4);   // v164: cada tramo va al lado del anterior
  // SUBE (z>0): parado en el pie de la escalera llega arriba solo
  P.x=MX+x0+sx*0.3;P.z=MZ+zc+1.14;P.y=FYs[k];tick(1);
  const xa=P.x;tick(2);
  ok(R(Math.abs(P.x-xa)/2)>=S*0.9&&R(Math.abs(P.x-xa)/2)<=S*1.1&&Math.sign(P.x-xa)===sx,tag+' · SUBE: lo lleva a '+R(Math.abs(P.x-xa)/2)+' m/s hacia '+(sx>0?'+X':'−X')+' (esperado '+S+')');
  tick(run/S);
  ok(Math.abs(P.y-FYs[k+1])<0.15&&(P.x-(MX+x1))*sx>-0.01,tag+' · SUBE: termina arriba (y='+R(P.y)+', piso '+FYs[k+1]+') y lo suelta en el descanso');
  const xe=P.x;tick(3);ok(Math.abs(P.x-xe)<0.01,tag+' · en el descanso ya no lo mueve');
  // BAJA (z<0): parado arriba llega abajo solo
  P.x=MX+x1-sx*0.3;P.z=MZ+zc-1.14;P.y=FYs[k+1];tick(1);
  const xb=P.x;tick(2);
  ok(Math.sign(P.x-xb)===-sx&&R(Math.abs(P.x-xb)/2)>=S*0.9,tag+' · BAJA: lo lleva a '+R(Math.abs(P.x-xb)/2)+' m/s hacia '+(sx>0?'−X':'+X'));
  tick(run/S);
  ok(Math.abs(P.y-FYs[k])<0.15,tag+' · BAJA: termina abajo (y='+R(P.y)+', piso '+FYs[k]+')');
  // en la divisoria / fuera del carril no lo lleva
  P.x=MX+(x0+x1)/2;P.z=MZ+zc+2.6;P.y=w.groundAt(P.x,P.z,FYs[k+1]);const xc=P.x;tick(2);ok(Math.abs(P.x-xc)<0.01,tag+' · fuera del carril (en el vidrio) no lo mueve');
}
// los escalones se mueven: dos instantes distintos dan posiciones distintas, y todos quedan dentro del tramo (o hundidos bajo el descanso)
P.x=MX-16;P.z=MZ+6;P.y=0;   // cerca del primer tramo del núcleo este (lejos los escalones no se animan)
{ const im=inst[1]; tick(0.1); const a=im.pos.map((p)=>p.slice()); tick(0.4);
  const moved=im.pos.some((p,i)=>Math.abs(p[0]-a[i][0])>0.05); ok(moved,'los escalones cambian de lugar con el tiempo (carril 0, huellas)'); }
// sentido: en un carril que sube, el escalón se acerca a x1; en el que baja, a x0 (comparo carril 0 = baja y carril 1 = sube del primer tramo, x0=-8 → x1=-24)
{ const lo=inst[1],up=inst[4]; const L=(im)=>im.pos.map((p)=>p[0]); tick(0.1); const a0=L(lo),a1=L(up); tick(0.2); const b0=L(lo),b1=L(up);
  const dl=b0.filter((v,i)=>Math.abs(v-a0[i])<3).map((v,i)=>v); const sg=(a,b)=>{let s=0;a.forEach((v,i)=>{const d=b[i]-v;if(Math.abs(d)<3)s+=d;});return s;};
  ok(sg(a1,b1)*sg(a0,b0)<0,'carril que sube y carril que baja se mueven en sentidos contrarios'); }
console.log(fails?'HAY FALLAS':'TODO OK');process.exit(fails?1:0);
