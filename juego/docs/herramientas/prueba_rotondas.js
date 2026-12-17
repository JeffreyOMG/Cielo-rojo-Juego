// prueba_rotondas.js (v179, reemplaza a prueba_galerias.js) — las 5 rotondas del mall: se entra por los vanos del atrio (NORTE, SUR, NORESTE), NOROESTE y SURESTE solo por pasarela, las pasarelas unen las rotondas entre sí (sin pasar por el atrio), no hay callejones sin salida, se llega a cada local y al ancla, y no hay escape al exterior. Usa la colisión real del mundo.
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
const RAD=0.38, CS=0.5;
const cols=w.colliders.filter(c=>!(c.y1!==undefined&&0>=c.y1-0.25)&&!(c.y0!==undefined&&0+1.7<=c.y0+0.25));
function libre(x,z,extra){ for(const c of cols){ if(x>c.minX-RAD&&x<c.maxX+RAD&&z>c.minZ-RAD&&z<c.maxZ+RAD) return false; } if(extra) for(const c of extra){ if(x>c.minX-RAD&&x<c.maxX+RAD&&z>c.minZ-RAD&&z<c.maxZ+RAD) return false; } return true; }
const X0=MX-230,X1=MX+60,Z0=MZ-125,Z1=MZ+125, NX=Math.round((X1-X0)/CS), NZ=Math.round((Z1-Z0)/CS);
const ix=x=>Math.round((x-X0)/CS), iz=z=>Math.round((z-Z0)/CS);
function rellenar(sx,sz,extra){ const seen=new Uint8Array(NX*NZ), q=[]; let a=ix(MX+sx), b=iz(MZ+sz); if(!libre(MX+sx,MZ+sz,extra)) return null; seen[a*NZ+b]=1; q.push(a,b);
  for(let h=0;h<q.length;h+=2){ const i=q[h], j=q[h+1]; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a2=i+di,b2=j+dj; if(a2<0||b2<0||a2>=NX||b2>=NZ||seen[a2*NZ+b2]) continue; if(!libre(X0+a2*CS,Z0+b2*CS,extra)) continue; seen[a2*NZ+b2]=1; q.push(a2,b2); } }
  return seen; }
const vis=(seen,x,z)=>{ const a=ix(MX+x),b=iz(MZ+z); return a>=0&&b>=0&&a<NX&&b<NZ&&seen[a*NZ+b]===1; };
const visNear=(seen,x,z,r=1.0)=>{ for(let dx=-r;dx<=r;dx+=CS)for(let dz=-r;dz<=r;dz+=CS){ const a=ix(MX+x+dx),b=iz(MZ+z+dz); if(a>=0&&b>=0&&a<NX&&b<NZ&&seen[a*NZ+b]) return true; } return false; };
const S0=rellenar(-110,5); chk(!!S0,'el punto de partida del atrio es transitable');
const ejeOk=(S,R,skip0)=>{ const fx=(R.eje[4][0]+R.eje[5][0])/2, fz=R.eje[4][1]; const skip=(px,pz)=>Math.hypot(px-fx,pz-fz)<2.4||(skip0&&skip0(px,pz)); /* el centro del tramo de arriba es la fuente (sólida): se rodea */ let miss=0,tot=0; for(let i=0;i<R.eje.length-1;i++){ const a=R.eje[i],b=R.eje[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]); for(let t=0;t<=L;t+=2){ const px=a[0]+(b[0]-a[0])*t/L,pz=a[1]+(b[1]-a[1])*t/L; if(skip&&skip(px,pz)) continue; tot++; if(!visNear(S,px,pz,1.6)) miss++; } } return [miss,tot]; };
// 1) desde el atrio se llega a todo el eje de cada rotonda (con las pasarelas) y a las 2 pasarelas enteras
Rg.forEach((R)=>{ const [m1,t1]=ejeOk(S0,R); chk(m1===0,R.def+': todo el eje se alcanza a pie desde el atrio ('+t1+' puntos, '+m1+' bloqueados)'); });
Pu.forEach((P)=>{ let miss=0,tot=0; for(let x=P.x0+1;x<=P.x1-1;x+=1){ tot++; if(!visNear(S0,x,P.z,1.6)) miss++; } chk(miss===0,'pasarela '+P.a.replace('GALERÍA ','')+' ⇄ '+P.b.replace('GALERÍA ','')+': se recorre de punta a punta ('+tot+' puntos, '+miss+' bloqueados)'); });
// 2) los vanos del atrio
Rg.filter(R=>R.hall).forEach((R)=>{ const s=R.s; R.vanos.forEach((v,n)=>chk(vis(S0,v.x,s*14)&&vis(S0,v.x,s*(Math.abs(v.z)-3))&&vis(S0,v.x,s*(Math.abs(v.z)+3)),R.def+': se entra a pie por el vano '+(n?'B':'A')+' (x='+v.x+')')); });
// 3) circuitos: tapando los vanos del atrio de una rotonda, sigue alcanzándose por el resto (pasarelas) y dentro del anillo no hay callejón sin salida
const tapaVano=(v,s)=>({minX:MX+v.x-4,maxX:MX+v.x+4,minZ:MZ+s*(Math.abs(v.z)+0.6)-0.3,maxZ:MZ+s*(Math.abs(v.z)+0.6)+0.3});
Rg.filter(R=>R.hall).forEach((R)=>{ const s=R.s; [[0,1,'A','B'],[1,0,'B','A']].forEach(([c,a,nc,na])=>{ const cerrado=R.vanos[c]; const Sx=rellenar(-110,5,[tapaVano(cerrado,s)]); const [mm,tt]=ejeOk(Sx,R,(px,pz)=>Math.hypot(px-cerrado.x,pz-cerrado.z)<5); chk(mm===0,R.def+': con el vano '+nc+' tapado se alcanza todo el anillo por el '+na+' ('+mm+'/'+tt+' bloqueados)'); }); });
// la rotonda sin salida al atrio: sin pasarela no se llega (prueba de que la pasarela es el único camino) y con ella sí
Rg.filter(R=>!R.hall).forEach((R)=>{ const l=R.links[0]; const P=Pu.find(p=>p.a===R.def||p.b===R.def); const tapa=[{minX:MX+P.x0-0.3,maxX:MX+P.x0+0.3,minZ:MZ+P.z-5,maxZ:MZ+P.z+5},{minX:MX+P.x1-0.3,maxX:MX+P.x1+0.3,minZ:MZ+P.z-5,maxZ:MZ+P.z+5},{minX:MX+P.x0,maxX:MX+P.x1,minZ:MZ+P.z-5,maxZ:MZ+P.z-3.7},{minX:MX+P.x0,maxX:MX+P.x1,minZ:MZ+P.z+3.7,maxZ:MZ+P.z+5}]; const Sx=rellenar(-110,5,tapa); const [mm,tt]=ejeOk(Sx,R); chk(mm>tt*0.8,R.def+': sin la pasarela queda aislada del atrio (solo se llega por ahí; '+mm+'/'+tt+' puntos inalcanzables)'); });
// 4) cada local y cada ancla
Rg.forEach((R)=>{ let ml=0; R.puertas.forEach((p)=>{ if(!visNear(S0,p.x,p.z,1.2)) ml++; }); chk(ml===0,R.def+': a las puertas de los '+R.locales.length+' locales se llega a pie ('+ml+' inalcanzables)');
  const s=R.s; chk(visNear(S0,R.ancla.puerta.x,R.ancla.puerta.z,1.2)&&vis(S0,R.ancla.x,s*(Math.abs(R.ancla.z)-12)),R.def+': se entra al ancla «'+R.ancla.name+'» ('+R.ancla.kind+') y se camina hasta el medio de su fondo'); });
// 5) sellado: nada del relleno sale de la unión de las rotondas (más 7,5 m) ni del atrio (salvo la puerta este de siempre)
const EN=Rg.filter(R=>R.entrada).map(R=>R.entrada);
let fuga=0; const xsA=[],zsA=[]; Rg.forEach(R=>R.exterior.forEach(p=>{xsA.push(p[0]);zsA.push(Math.abs(p[1]));}));
const bx0=Math.min(...xsA)-7.5,bx1=Math.max(...xsA)+7.5,bz=Math.max(...zsA)+7.5;
for(let a=0;a<NX;a++)for(let b=0;b<NZ;b++){ if(!S0[a*NZ+b]) continue; const x=X0+a*CS-MX, z=Z0+b*CS-MZ; if(x>34.5||Math.abs(z)<23.5) continue; if(EN.some(e=>x>=e.x0-0.5&&x<=e.x1+0.5&&z>=e.z0-0.5&&z<=e.z1+0.3)) continue; /* v192: el túnel y el vestíbulo de las Entradas Norte son parte del mall (las puertas de vidrio las sellan: cualquier celda más allá de z1 sí es fuga) */ if(Math.abs(z)>bz||x<bx0||x>bx1) fuga++; }
chk(fuga===0,'sellado: ninguna celda alcanzable queda fuera de las rotondas ('+fuga+' fugas)');
// 6) lo que ya existía sigue: el atrio y las rotondas viejas
chk(vis(S0,-68,14),'el atrio se recorre (plaza central)');
console.log('celdas alcanzables:',S0.reduce((a,b)=>a+b,0));
// plano para dibujar: colisionadores a JSON
if(process.argv[2]) require('fs').writeFileSync(process.argv[2],JSON.stringify({MX,MZ,cols:cols.map(c=>[+(c.minX-MX).toFixed(2),+(c.maxX-MX).toFixed(2),+(c.minZ-MZ).toFixed(2),+(c.maxZ-MZ).toFixed(2)]),anillos:Rg.map(r=>({n:r.def,eje:r.eje})),puentes:Pu}));
console.log(ok?'\nTODO OK':'\nHAY FALLAS'); process.exit(ok?0:1);
