// prueba_rotondas_niveles.js (v184) — las rotondas en los pisos 1, 2 y 3. Base copiada de prueba_rotondas.js (v179): — las 5 rotondas del mall: se entra por los vanos del atrio (NORTE, SUR, NORESTE), NOROESTE y SURESTE solo por pasarela, las pasarelas unen las rotondas entre sí (sin pasar por el atrio), no hay callejones sin salida, se llega a cada local y al ancla, y no hay escape al exterior. Usa la colisión real del mundo.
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

const G=m.galerias; const Rg=G.data.anillos, Pu=G.data.puentes;
// v181/v191: NOROESTE tiene además un vano oeste que lleva a la pasarela (corta, ~20 m) del anexo «Plaza de las Américas»; esta prueba mide solo las rotondas y sus pasarelas, así que ese vano se tapa (la pasarela se prueba en prueba_anexo_plaza.js)
{ const PW=m.PORTAL?m.PORTAL.hw:8; w.colliders.push({minX:MX+m.XW-1,maxX:MX+m.XW+0.15,minZ:MZ-PW,maxZ:MZ+PW}); }   // v191: el portal del muro oeste del atrio (a la Entrada Oeste) también se tapa: esta prueba mide solo las rotondas
if(m.anexo&&m.anexo.conexion){ const K=m.anexo.conexion; w.colliders.push({minX:MX+K.x1-0.15,maxX:MX+K.x1+0.15,minZ:MZ+K.z-4.2,maxZ:MZ+K.z+4.2}); }
let ok=true; const chk=(c,msg)=>{console.log((c?'OK  ':'MAL ')+msg); ok=ok&&c;};
chk(!!G&&Rg.length===5,'hay 5 rotondas construidas ('+Rg.map(r=>r.def).join(', ')+')');
chk(Pu.length===3,'hay 3 pasarelas ('+Pu.map(p=>p.a.replace('GALERÍA ','')+'⇄'+p.b.replace('GALERÍA ','')+' '+p.largo.toFixed(0)+' m').join(', ')+')');

const RAD=0.38, CS=0.5, HW=G.HW; const PLUGW=w.colliders[w.colliders.length-1];   // el tapón del vano al anexo que pone la cabecera (copiada de prueba_rotondas)
chk(Array.isArray(G.niveles)&&G.niveles.length===3,'hay 3 niveles de rotondas construidos (pisos 1, 2 y 3)');
const X0=MX-230,X1=MX+60,Z0=MZ-125,Z1=MZ+125, NX=Math.round((X1-X0)/CS), NZ=Math.round((Z1-Z0)/CS);
const ix=x=>Math.round((x-X0)/CS), iz=z=>Math.round((z-Z0)/CS);
const PLUG=[{minX:MX+m.XW-1.0,maxX:MX+m.XW+0.6,minZ:MZ-WZ-1,maxZ:MZ+WZ+1}];   // la puerta a la terraza oeste (piso 3) es una salida legítima: se tapa para medir fugas
const colsAt=(y)=>w.colliders.filter(c=>!(c.y1!==undefined&&y>=c.y1-0.25)&&!(c.y0!==undefined&&y+1.7<=c.y0+0.25));
function mk(y,extra){ const cols=colsAt(y); const libre=(x,z)=>{ for(const c of cols){ if(x>c.minX-RAD&&x<c.maxX+RAD&&z>c.minZ-RAD&&z<c.maxZ+RAD) return false; } if(extra) for(const c of extra){ if(x>c.minX-RAD&&x<c.maxX+RAD&&z>c.minZ-RAD&&z<c.maxZ+RAD) return false; } return true; };
  const rellenar=(sx,sz)=>{ const seen=new Uint8Array(NX*NZ), q=[]; if(!libre(MX+sx,MZ+sz)) return null; seen[ix(MX+sx)*NZ+iz(MZ+sz)]=1; q.push(ix(MX+sx),iz(MZ+sz));
    for(let h=0;h<q.length;h+=2){ const i=q[h], j=q[h+1]; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=i+di,b=j+dj; if(a<0||b<0||a>=NX||b>=NZ||seen[a*NZ+b]) continue; if(!libre(X0+a*CS,Z0+b*CS)) continue; seen[a*NZ+b]=1; q.push(a,b); } } return seen; };
  return {libre,rellenar}; }
const near=(seen,x,z,r=1.0)=>{ for(let dx=-r;dx<=r;dx+=CS)for(let dz=-r;dz<=r;dz+=CS){ const a=ix(MX+x+dx),b=iz(MZ+z+dz); if(a>=0&&b>=0&&a<NX&&b<NZ&&seen[a*NZ+b]) return true; } return false; };
const exact=(seen,x,z)=>{ const a=ix(MX+x),b=iz(MZ+z); return a>=0&&b>=0&&a<NX&&b<NZ&&seen[a*NZ+b]===1; };
const ejeFalt=(seen,R)=>{ let miss=0,tot=0; for(let i=0;i<R.eje.length-1;i++){ const a=R.eje[i],b=R.eje[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]); for(let t=(i===0&&!R.hall?1:0);t<=len;t+=1){ const x=a[0]+(b[0]-a[0])*t/len, z=a[1]+(b[1]-a[1])*t/len; tot++; if(!near(seen,x,z,0.8)) miss++; } } return [miss,tot]; };
G.niveles.forEach((N)=>{
  const k=N.k, Y=N.y, tag='piso '+k+' (y='+Y.toFixed(1)+')'; const {rellenar}=mk(Y,PLUG); const S=rellenar(-110,14.8);
  chk(!!S,tag+': el punto de partida (galería del atrio) es transitable');
  if(!S) return;
  chk(N.anillos.length===5,tag+': 5 rotondas');
  // 1) por los vanos del atrio y por todo el eje de cada anillo (NOROESTE y SURESTE por pasarela)
  N.anillos.forEach((R)=>{ const [m1,t1]=ejeFalt(S,R); chk(m1===0,tag+' · '+R.def+': todo el eje se alcanza a pie desde la galería del atrio ('+t1+' puntos, '+m1+' bloqueados)'); });
  Rg.filter(R=>R.hall).forEach((R)=>{ const s=R.s; R.vanos.forEach((v,n)=>chk(exact(S,v.x,s*15.8)&&exact(S,v.x,s*19)&&exact(S,v.x,s*(Math.abs(v.z)+3)),tag+' · '+R.def+': se entra a pie por el vano '+(n?'B':'A')+' (galería → pasillo → anillo)')); });
  // 2) pasarelas
  Pu.forEach((P)=>{ let miss=0,tot=0; for(let x=P.x0+1;x<=P.x1-1;x+=1){ tot++; if(!near(S,x,P.z,1.6)) miss++; } chk(miss===0,tag+' · pasarela '+P.a.replace('GALERÍA ','')+' ⇄ '+P.b.replace('GALERÍA ','')+': se recorre de punta a punta'); });
  // 3) puertas de los locales
  N.anillos.forEach((R)=>{ let ml=0; R.puertas.forEach(p=>{ if(!near(S,p.x,p.z,1.2)) ml++; }); chk(R.locales.length>0&&ml===0,tag+' · '+R.def+': a las puertas de los '+R.locales.length+' locales se llega a pie ('+ml+' inalcanzables)'); });
  // 4) la manzana del centro queda cerrada y el vano a la pasarela del anexo también
  N.anillos.forEach((R)=>{ const s=R.s, an=R.ancla; chk(!!an&&near(S,an.puerta.x,an.puerta.z,1.2)&&exact(S,an.x,s*(Math.abs(an.z)-12)),tag+' · '+R.def+': se entra al ancla «'+(an&&an.name)+'» y se camina hasta el medio de su fondo'); });
  { const R=N.anillos.find(q=>q.def==='GALERÍA NOROESTE'), l=R.links.find(q=>q.to==='PLAZA DE LAS AMÉRICAS'); chk(!!l&&!near(S,l.x-1.5,l.z,0.3)&&!near(S,l.x-6,l.z,0.3),tag+' · NOROESTE: el vano oeste (pasarela al anexo) está cerrado arriba'); }
  // 5) sellado
  let fuga=0; const xsA=[],zsA=[]; Rg.forEach(R=>R.exterior.forEach(p=>{xsA.push(p[0]);zsA.push(Math.abs(p[1]));}));
  const bx0=Math.min(...xsA)-7.5,bx1=Math.max(...xsA)+7.5,bz=Math.max(...zsA)+7.5;
  for(let a=0;a<NX;a++)for(let b=0;b<NZ;b++){ if(!S[a*NZ+b]) continue; const x=X0+a*CS-MX, z=Z0+b*CS-MZ; if(x>34.5||Math.abs(z)<16.9) continue; if(Math.abs(z)>bz||x<bx0||x>bx1) fuga++; }
  chk(fuga===0,tag+': sellado, nada alcanzable sale de las rotondas ('+fuga+' fugas)');
  // 6) no se cae: hay piso a esta altura en todo el eje y en las pasarelas
  let caidas=0,tp=0; N.anillos.forEach(R=>{ for(let i=0;i<R.eje.length-1;i++){ const a=R.eje[i],b=R.eje[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]); for(let t=0;t<=len;t+=2){ tp++; const x=MX+a[0]+(b[0]-a[0])*t/len, z=MZ+a[1]+(b[1]-a[1])*t/len; if(Math.abs(w.groundAt(x,z,Y)-Y)>0.05) caidas++; } } });
  Pu.forEach(P=>{ for(let x=P.x0;x<=P.x1;x+=2){ tp++; if(Math.abs(w.groundAt(MX+x,MZ+P.z,Y)-Y)>0.05) caidas++; } });
  Rg.filter(R=>R.hall).forEach(R=>R.vanos.forEach(v=>{ for(let u=15;u<=Math.abs(v.z)+1;u+=1){ tp++; if(Math.abs(w.groundAt(MX+v.x,MZ+R.s*u,Y)-Y)>0.05) caidas++; } }));
  chk(caidas===0,tag+': hay piso bajo todo el recorrido ('+tp+' puntos, '+caidas+' sin piso)');
});
// la planta baja no cambió: las colisiones de abajo están acotadas y no frenan arriba (un punto del eje de NORTE: libre abajo y arriba)
{ const R=Rg.find(q=>q.def==='GALERÍA NORTE'); const pa=R.eje[2], pb=R.eje[3]; const x=MX+(pa[0]+pb[0])/2, z=MZ+(pa[1]+pb[1])/2;
  const bloq=(y)=>colsAt(y).some(c=>x>c.minX-RAD&&x<c.maxX+RAD&&z>c.minZ-RAD&&z<c.maxZ+RAD);
  chk(!bloq(0)&&!bloq(FY[1])&&!bloq(FY[2])&&!bloq(FY[3]),'un punto del pasillo de NORTE está libre en los 4 niveles'); }
// ninguna colisión de las rotondas queda infinita en altura (tapa los pisos de abajo/arriba)
{ let inf=0; const lim=m.galerias; w.colliders.forEach(c=>{ if(c.minZ>MZ+23&&c.maxZ<MZ+80&&c.minX>MX-215&&c.maxX<MX-5&&(c.y0===undefined||c.y1===undefined)&&c!==PLUGW) {inf++; console.log('  sin acotar:',JSON.stringify(c));} }); chk(inf===0,'las colisiones de las rotondas norte tienen altura ('+inf+' sin acotar)'); }
console.log(ok?'\nTODO OK':'\nHAY FALLAS'); process.exit(ok?0:1);
