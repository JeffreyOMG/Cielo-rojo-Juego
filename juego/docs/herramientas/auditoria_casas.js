const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');   // raíz del proyecto (docs/herramientas/../..)
const src0=fs.readFileSync(path.join(ROOT,'dist/refugio_cap1_el_trebol_mundo.js'),'utf8');
const marker='const box = (w, h, d, color, x, y, z, o = {}) => {';
if(!src0.includes(marker)){console.log('NO MARKER');process.exit(1);}
const stmark='const p = { position: new THREE.Vector3(), rotation: { y: 0 } };';
if(!src0.includes(stmark)){console.log('NO STAT MARKER');process.exit(1);}
const src=src0.replace(stmark,'const p = { position: { x:0,y:0,z:0, set(a,b,c){ this.x=a; this.y=b; this.z=c; return this; } }, rotation: { y: 0 }, __t: type }; __PROD(p);').replace(marker,'const box = (...a) => { __REC(a); return __box(...a); };\n const __box = (w, h, d, color, x, y, z, o = {}) => {');
const recs=[]; const prods=[];
const prodSrc=fs.readFileSync(path.join(ROOT,'dist/motor_products.js'),'utf8');
let calls=0;
const mk=()=>{const f=function(){};const p=new Proxy(f,{get(t,k){if(k===Symbol.toPrimitive)return()=>NaN;if(k==='then')return undefined;if(k==='length')return 0;return p},apply(){if(++calls>2e6)throw new Error('too many calls');return p},construct(){return p},set(){return true},has(){return false}});return p;};
const D=mk();
const real=new Set(Object.getOwnPropertyNames(globalThis));
const P=new Proxy({}, {has(t,k){return typeof k==='string'&&!k.startsWith('__')&&!real.has(k);},
  get(t,k){if(k==='window')return __WIN;if(k===Symbol.unscopables)return undefined;if(k==='__SCENE')return D;if(k==='Products'&&REALP)return REALP;if(k==='__REC')return a=>recs.push(a.slice(0,8));return D},set(){return true}});
let REALP=null;
try{ const c0={__P:P,Math,console,Object,Array,Number,String,JSON,parseInt,parseFloat,Symbol,Set,Map,Error,Date,__SET:(v)=>{REALP=v;}}; vm.runInNewContext('with(__P){\n'+prodSrc+'\n__SET(Products);}',c0,{timeout:5000}); }catch(e){console.log('PRODUCTS ERR',String(e).slice(0,200));}
const wrapped='with(__P){\n'+src+'\ntry{ __OUT(World.build(__P.__SCENE)); }catch(e){ __ERR(e); }\n}';
const __WIN={};const ctx={__WIN,__P:P,__REC:a=>recs.push(a.slice(0,8)),Math,console,parseInt,parseFloat,JSON,Object,Array,Number,String,Date,Symbol,Set,Map,Error};
ctx.globalThis=ctx; ctx.__PROD=p=>prods.push(p); ctx.__OUT=(w)=>{ try{ fs.writeFileSync('/tmp/homes.json',JSON.stringify({loot:__WIN.HOME_LOOT,people:__WIN.HOME_PEOPLE,notes:Object.keys(__WIN.HOME_NOTES||{})}));const dc=new Set((w&&w.doors||[]).map(d=>d.col)), all=(w&&w.colliders||[]).filter(c=>!dc.has(c));   // v129: las puertas se abren, no cuentan como pared
fs.writeFileSync('/tmp/colliders.json',JSON.stringify(all.filter(c=>!(c.y0!==undefined&&1.7<=c.y0+0.25)&&!(c.y1!==undefined&&0>=c.y1-0.25)).map(c=>[c.minX,c.maxX,c.minZ,c.maxZ])));   // lo que frena en planta baja
fs.writeFileSync('/tmp/colliders3d.json',JSON.stringify(all.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.y0===undefined?null:c.y0,c.y1===undefined?null:c.y1])));
fs.writeFileSync('/tmp/mapinfo.json',JSON.stringify(w&&w.mapInfo||{}));
fs.writeFileSync('/tmp/floors.json',JSON.stringify(w&&w.floors||[]));
fs.writeFileSync('/tmp/doors.json',JSON.stringify((w&&w.doors||[]).map(d=>({x:d.x,z:d.z,y:d.y||0,name:d.name,open:!!d.open,col:[d.col.minX,d.col.maxX,d.col.minZ,d.col.maxZ]})))); }catch(e){} }; ctx.__ERR=e=>console.log('BUILD ERR',String(e&&e.stack||e).slice(0,400));
try{ vm.runInNewContext(wrapped,ctx,{timeout:15000}); }catch(e){ console.log('ERR',String(e).slice(0,200)); }
const nums=recs.filter(r=>r.slice(0,3).concat(r.slice(4,7)).every(v=>typeof v==='number'&&isFinite(v))).map(r=>r.slice(0,7).concat([!!(r[7]&&r[7].solid)]));
fs.writeFileSync('/tmp/boxes.json',JSON.stringify(nums));
fs.writeFileSync('/tmp/prods.json',JSON.stringify(prods.map(p=>{let s=REALP?REALP.size(p.__t):null;return {t:p.__t,x:p.position.x,y:p.position.y,z:p.position.z,r:p.rotation.y,w:s&&s.w,h:s&&s.h,d:s&&s.d};})));
console.log('products',prods.length,'realP',!!REALP);
console.log('records',recs.length,'numeric',nums.length);
