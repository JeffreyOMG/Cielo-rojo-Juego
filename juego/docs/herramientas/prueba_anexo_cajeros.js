// prueba_anexo_cajeros.js (v190) — ejecuta el bloque real «v190 · cajeros» de 05_explorar_el_mall.js con piezas simuladas: cada cajero es usable con [E], cerca y de frente, muestra aviso y no rompe nada.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','..','historias','refugio','cap2_la_plaza','trama','04_decision','05_explorar_el_mall.js'),'utf8');
const a=src.indexOf('const ATM_MSG'), b=src.indexOf('window.__CAJEROS');
if(a<0||b<0){console.log('MAL no se encontró el bloque de cajeros');process.exit(1);}
const useables=[],said=[];let all=true;const chk=(c,m)=>{console.log((c?'OK  ':'MAL ')+m);all=c&&all;};
const M={anexo:{servicios:{cajeros:Array.from({length:9},(_,k)=>({x:10*k,z:5,ry:0}))}},galerias:{data:{cajeros:[{x:100,z:100},{x:200,z:100}]}}};
const win={};
new Function('M','MX','MZ','useable','sayAs','tone','setTimeout','window',src.slice(a,b)+'window.__CAJEROS=cajeros.length;')(M,0,0,(o)=>{useables.push(o);return o;},(w,t)=>said.push([w,t]),()=>{},(f)=>f(),win);
chk(useables.length===11&&win.__CAJEROS===11,'11 cajeros usables (9 del anexo + 2 del atrio): '+useables.length);
useables.forEach((u,k)=>{const q=u.pos();chk(u.r>=2&&u.text.includes('[E]')&&Math.abs(q.y)<1.9,'cajero '+(k+1)+': radio '+u.r+', texto «'+u.text+'»');});
const u=useables[0];u.fn();u.fn();u.fn();
chk(said[0][0]==='CAJERO'&&/SIN SERVICIO/.test(said[0][1])&&said[1][0]==='CAJERO'&&said[2][0]==='FEDE','mensajes: sin servicio → error → frase de Fede');
chk(!useables.some(u=>u.off),'ninguno se desactiva ni entrega nada');
console.log(all?'\nTODO OK':'\nHAY FALLAS');process.exit(all?0:1);
