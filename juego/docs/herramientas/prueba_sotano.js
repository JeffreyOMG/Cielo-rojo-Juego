// prueba_sotano.js (v193) — PARQUEADERO SUBTERRÁNEO bajo la Galería Suroeste: se baja por las 2 escaleras (y baja de 0 a −4,6 sin frenar), se camina abajo por la vía y se vuelve a subir; las paredes laterales, las tapas, las columnas, los carros y los muros frenan; las colisiones de la planta baja no frenan abajo y viceversa; arriba el piso sigue a y = 0 (no se cae por la losa). Usa groundAt y los colliders reales.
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
const S=m.galerias.data.sotano; let ok=true; const chk=(c,msg)=>{console.log((c?'OK  ':'MAL ')+msg); ok=ok&&c;};
chk(!!S&&S.tubos.length===2,'el sótano existe con 2 escaleras ('+(S?S.tubos.map(t=>t.n).join(', '):'—')+')');
const RAD=0.38, zc=S.zc;
const colsAt=(y)=>w.colliders.filter(c=>!(c.y1!==undefined&&y>=c.y1-0.25)&&!(c.y0!==undefined&&y+1.7<=c.y0+0.25));
const bloq=(x,z,y)=>colsAt(y).some(c=>x>c.minX-RAD&&x<c.maxX+RAD&&z>c.minZ-RAD&&z<c.maxZ+RAD);
function walk(xa,za,xb,zb,y,paso=0.1){ const n=Math.ceil(Math.hypot(xb-xa,zb-za)/paso); let ymin=y,ymax=y,xl=xa,zl=za; for(let i=1;i<=n;i++){ const x=xa+(xb-xa)*i/n, z=za+(zb-za)*i/n; if(bloq(MX+x,MZ+z,y)) return {ok:false,x:xl,z:zl,y,ymin,ymax}; const g=w.groundAt(MX+x,MZ+z,y); if(Math.abs(g-y)>1.6) return {ok:false,salto:g-y,x,z,y,ymin,ymax}; y=g; ymin=Math.min(ymin,y); ymax=Math.max(ymax,y); xl=x; zl=z; } return {ok:true,x:xl,z:zl,y,ymin,ymax}; }
const O=S.tubos[0], E=S.tubos[1];
// 1) bajar por la escalera OESTE, salir por el costado abierto de abajo, cruzar por la vía y volver a subir por la ESTE
let r=walk(O.xt+5.5,zc,O.xb+0.6,zc,0); chk(r.ok&&Math.abs(r.y+4.6)<0.35,'escalera OESTE: se baja de lado a lado sin frenar hasta abajo (y = '+r.y.toFixed(2)+')');
r=walk(O.xb+0.6,zc,O.xb+0.6,-32.6,r.y); chk(r.ok&&Math.abs(r.y+4.6)<0.05,'abajo: se sale de la escalera por el costado abierto (y = '+r.y.toFixed(2)+')'); const yA=r.y;
r=walk(O.xb+0.6,-32.6,E.xb+2,-32.6,yA); chk(r.ok&&r.ymin>-4.7&&r.ymax<-4.5,'la vía A se recorre de punta a punta por debajo de las jardineras (y '+r.ymin.toFixed(2)+' … '+r.ymax.toFixed(2)+')');
r=walk(E.xb+2,-32.6,E.xb+2,zc,r.y); chk(r.ok,'abajo, frente a la escalera ESTE');
r=walk(E.xb+2,zc,E.xt-2.5,zc,r.y); chk(r.ok&&Math.abs(r.y)<0.05,'escalera ESTE: se sube hasta la galería sin frenar y se sigue por el piso (y = '+r.y.toFixed(2)+')');
// 2) la escalera ESTE hacia abajo y la OESTE hacia arriba
r=walk(E.xt-1.5,zc,E.xb+0.8,zc,0); chk(r.ok&&Math.abs(r.y+4.6)<0.05,'escalera ESTE: se baja (y = '+r.y.toFixed(2)+')');
r=walk(O.xb+0.3,zc,O.xt+3,zc,-4.6); chk(r.ok&&Math.abs(r.y)<0.05,'escalera OESTE: se sube hasta la galería (y = '+r.y.toFixed(2)+')');
// 3) arriba el suelo sigue a ras (la losa no se hunde) y la baldosa no se hunde fuera de los huecos
for(const [x,z] of [[-150,-45],[-150,-30],[-130,-35.4],[-190,-30],[O.xb-1,zc],[E.xb+1,zc],[(O.xt+O.xs)/2,-38.5],[(E.xt+E.xs)/2,-31.5]]){ chk(Math.abs(w.groundAt(MX+x,MZ+z,0))<1e-6,'galería: y = 0 en ('+x.toFixed(1)+', '+z+')'); }
// 4) lo que frena y lo que no
r=walk(-195.2,-38.7,-195.2,zc,0); chk(!r.ok,'arriba: la pared lateral de la escalera OESTE frena (no se cae al hueco por el costado)');
r=walk(-203,zc,-195,zc,0); chk(!r.ok&&r.x<O.xs,'arriba: la tapa del extremo de la escalera OESTE frena (x = '+(r.x||0).toFixed(1)+')');
r=walk(-118,-38.7,-118,zc,0); chk(!r.ok,'arriba: la pared lateral de la escalera ESTE frena');
r=walk(-150,-32.6,-150,-24.5,-4.6); chk(!r.ok&&r.z<S.z1,'abajo: el muro norte frena (z = '+(r.z||0).toFixed(1)+')');
r=walk(-150,-57,-150,-61,-4.6); chk(!r.ok,'abajo: el muro sur frena');
r=walk(-110,-32.6,-103,-32.6,-4.6); chk(!r.ok,'abajo: el muro este frena');
r=walk(-197.8,-32.6,-197.8,-27,-4.6); chk(!r.ok,'abajo: un carro estacionado frena (bahía A1)');
r=walk(-193.6,-30,-193.6,-34,-4.6); chk(!r.ok,'abajo: una columna frena');
r=walk(-176,-33.2,-176,-31.5,-4.6); chk(r.ok,'abajo: pasan los pasillos entre bahías sin chocar con las jardineras de arriba');
// 5) v197 · RAMPA DE CARROS a la avenida sur: se baja desde la calle (z −98) y se llega al sótano; se vuelve a subir; los muros laterales frenan; la losa no tapa la calle
const RA=S.rampa; chk(!!RA,'la rampa existe en los datos del sótano'); const rx=(RA.xa+RA.xb)/2;
r=walk(rx,RA.zTop-1,rx,-57.5,0); chk(r.ok&&Math.abs(r.y+4.6)<0.05,'rampa: se baja desde la avenida hasta el sótano (y = '+r.y.toFixed(2)+', sin saltos mayores a 1,6 m por paso)');
r=walk(rx,-57.5,rx,RA.zTop-1,-4.6); chk(r.ok&&Math.abs(r.y)<0.05,'rampa: se sube hasta la avenida sin frenar (y = '+r.y.toFixed(2)+')');
r=walk(RA.xa-1.2,-85,RA.xa+1,-85,0); chk(!r.ok,'rampa: el muro lateral oeste frena desde la calle');
r=walk(RA.xb+1.2,-85,RA.xb-1,-85,0); chk(!r.ok,'rampa: el muro lateral este frena desde la calle');
r=walk(rx,-57.5,rx,-50.4,-4.6); chk(r.ok,'abajo: de la boca de la rampa a la vía B sin choques (sin carros en la boca)');
r=walk(rx,-62,rx,-70,-4.6); chk(r.ok&&r.y>-4.65&&r.y<=-3.6,'rampa: subiendo bajo la losa, el piso va subiendo (y = '+r.y.toFixed(2)+')');
const cb=w.colliders.filter(c=>c.y0!==undefined&&c.y0<-3&&c.minX>MX+S.x0-2&&c.maxX<MX+S.x1+2).length; chk(cb>=40,'colisiones del sótano con altura propia: '+cb);
console.log(ok?'\nTODO OK':'\nHAY FALLAS'); process.exit(ok?0:1);
