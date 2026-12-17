# Uso: node docs/herramientas/auditoria_casas.js  &&  python3 docs/herramientas/prueba_casas_accesibles.py   (comprueba que se llega caminando a cada caja y persona de las casas/tiendas explorables)
import json,math
from collections import deque
c=[b for b in json.load(open('/tmp/colliders.json')) if all(v is not None for v in b)]
h=json.load(open('/tmp/homes.json'))
h['loot']=[l for l in h['loot'] if not l.get('y')]   # v129: las cajas del piso de arriba las prueba prueba_pisos_y_escaleras.py
for l in h['loot']: c.append([l['x']-.27,l['x']+.27,l['z']-.35,l['z']+.35])
R=0.30; step=0.1
def blocked(x,z): return any(b[0]-R<x<b[1]+R and b[2]-R<z<b[3]+R for b in c)
homes=[(1,121,132,128.9,'MINIMARKET'),(-1,121,132,128.9,'CASA FAMILIAR'),(1,145,152,149.9,'FERRETERÍA'),(-1,145,152,149.9,'CASA DE NENA'),(1,177,184,181.9,'CONSULTORIO'),(-1,177,184,181.9,'SE VENDE')]
ok=True
for side,a,b,dz,name in homes:
    xs=[side*11.0,side*23.2]; start=(side*11.5,dz)
    seen={}; q=deque([(round(start[0]/step),round(start[1]/step))]); seen[q[0]]=1
    while q:
        i,j=q.popleft()
        for di,dj in ((1,0),(-1,0),(0,1),(0,-1)):
            ni,nj=i+di,j+dj
            if (ni,nj) in seen: continue
            nx,nz=ni*step,nj*step
            if not (min(xs)-0.5<=nx<=max(xs)+0.5 and a-1<=nz<=b+1) or blocked(nx,nz): continue
            seen[(ni,nj)]=1; q.append((ni,nj))
    inside=[(i,j) for (i,j) in seen if abs(i*step)>13.4 and a<j*step<b]
    reach=lambda tx,tz,r=1.1: any(math.hypot(i*step-tx,j*step-tz)<r for (i,j) in inside)
    loot=[l for l in h['loot'] if a<l['z']<b and (l['x']>0)==(side>0)]; ppl=[p for p in h['people'] if a<p['z']<b and (p['x']>0)==(side>0)]
    bad=[(round(l['x'],1),round(l['z'],1)) for l in loot if not reach(l['x'],l['z'])]; badp=[p['name'] for p in ppl if not reach(p['x'],p['z'],1.3)]
    print(f"{name:14s} {len(inside)*step*step:5.1f} m2 · cajas {len(loot)} sin acceso {bad} · gente {len(ppl)} sin acceso {badp}"); ok&=not bad and not badp
print('TODO ACCESIBLE' if ok else 'HAY PROBLEMAS')
