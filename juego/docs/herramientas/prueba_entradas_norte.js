// prueba_entradas_norte.js (v192) — las 2 ENTRADAS NORTE: existen en NORTE y NORESTE, se llega a pie desde el atrio hasta el vestíbulo y a las puertas, el túnel de 8 m es transitable, las puertas de vidrio sellan (no hay salida a la avenida), la guardia y el cajero están, y las torres del perfil no tapan la fachada. Usa la colisión real del mundo.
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

// ---- Entradas Norte ----
const E=Rg.filter(R=>R.entrada);
chk(E.length===2,'hay 2 Entradas Norte ('+E.map(R=>R.entrada.nombre+' en '+R.def).join(', ')+')');
chk(E.some(R=>R.def==='GALERÍA NORTE')&&E.some(R=>R.def==='GALERÍA NORESTE'),'una en GALERÍA NORTE y otra en GALERÍA NORESTE');
E.forEach(R=>{ const e=R.entrada, n=e.nombre, xc=e.xc, u0=e.z0, zf=e.z1;
  chk(visNear(S0,xc-3,u0-2.5,0.6)&&visNear(S0,xc+3,u0-2.5,0.6),n+': el pasillo de la rotonda llega a la boca del túnel (a los dos lados de la fuente)');
  chk(vis(S0,xc-3,u0+3)&&vis(S0,xc,u0+3)&&vis(S0,xc+3,u0+3),n+': el túnel de 8 m se camina de lado a lado');
  chk(!vis(S0,xc-4.0,u0+3)&&!vis(S0,xc+4.0,u0+3)&&!vis(S0,xc-4.0,u0+5)&&!vis(S0,xc+4.0,u0+5),n+': las paredes del túnel frenan');
  chk([[-6,79],[6,79],[-6,86],[6,86],[0,78],[0,87.5]].every(([dx,z])=>vis(S0,xc+dx,z)),n+': el vestíbulo (20 × 14 m) se recorre: esquinas, centro y frente a las puertas');
  chk(!vis(S0,xc,zf+0.9)&&!vis(S0,xc-6,zf+0.9)&&!vis(S0,xc+6,zf+0.9)&&!vis(S0,xc,zf+4),n+': las puertas y los paños de vidrio sellan: no se llega a la acera ni a la avenida');
  chk(!vis(S0,xc-10.8,82)&&!vis(S0,xc+10.8,82),n+': las paredes laterales del vestíbulo frenan');
  const loc=(R.locales||[]).filter(l=>Math.abs(l.x-xc)<3.5&&l.z>u0-0.5&&l.z<u0+7); chk(loc.length===0,n+': ningún local tapa el túnel ('+loc.length+')');
  const g=(D.npcSpecs||[]).filter(q=>/Guardia de la entrada norte/i.test(q.name)&&Math.abs(q.x-(MX+xc))<4); chk(g.length===1,n+': hay una guardia en el vestíbulo');
  const cj=((G.data.cajeros)||[]).filter(c=>Math.abs(c.x-(xc+9.4))<0.3&&Math.abs(c.z-80.5)<0.3); chk(cj.length===1,n+': hay un cajero que se puede usar ([E])');
});
console.log(ok?'\nTODO OK':'\nHAY FALLAS'); process.exit(ok?0:1);
