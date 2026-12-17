# Uso: node docs/herramientas/auditoria_casas.js  &&  python3 docs/herramientas/prueba_pisos_y_escaleras.py
# v129 · Camina (simulado, con la misma regla que motor/player: groundAt + colisionadores con altura y radio 0,38) desde la vereda de cada
# casa/local y comprueba: se llega a TODAS las cajas (planta baja y piso de arriba), se sube y baja la escalera, no se puede pasar por debajo
# de los escalones ni caerse por el hueco desde arriba. Las puertas se consideran abiertas.
import json, math, sys
from collections import deque
C=[c for c in json.load(open('/tmp/colliders3d.json')) if all(v is not None for v in c[:4])]; F=json.load(open('/tmp/floors.json')); H=json.load(open('/tmp/homes.json'))
R=0.38; STEP=0.1
def ground(x,z,y):
    best=0.0
    for f in F:
        if x<f['minX'] or x>f['maxX'] or z<f['minZ'] or z>f['maxZ']: continue
        h=f.get('y')
        if 'ramp' in f:
            r=f['ramp']; t=x if r['axis']=='x' else z; k=max(0,min(1,(t-r['a'])/(r['b']-r['a']))); h=r['ya']+(r['yb']-r['ya'])*k
        if h<=y+0.6 and h>best: best=h
    return best
def blocked(x,z,y):
    for a,b,c,d,y0,y1 in C:
        if (y1 is not None and y>=y1-0.25) or (y0 is not None and y+1.7<=y0+0.25): continue
        cx=max(a,min(x,b)); cz=max(c,min(z,d))
        if math.hypot(x-cx,z-cz)<R: return True
    return False
homes=[(1,121,132,128.9,'MINIMARKET'),(-1,121,132,128.9,'CASA FAMILIAR'),(1,145,152,149.9,'FERRETERÍA'),(-1,145,152,149.9,'CASA DE NENA'),(1,177,184,181.9,'CONSULTORIO'),(-1,177,184,181.9,'SE VENDE')]
ok=True
for side,a,b,dz,name in homes:
    xs=(side*11.0,side*23.2); lo,hi=min(xs)-0.5,max(xs)+0.5
    start=(round(side*11.5/STEP),round(dz/STEP),0); seen={start:0.0}; q=deque([start]); falls=0; under=0
    while q:
        i,j,yq=q.popleft(); y=seen[(i,j,yq)]
        for di,dj in ((1,0),(-1,0),(0,1),(0,-1)):
            ni,nj=i+di,j+dj; x,z=ni*STEP,nj*STEP
            if not (lo<=x<=hi and a-1<=z<=b+1): continue
            ny=ground(x,z,y)
            if blocked(x,z,ny): continue
            k=(ni,nj,round(ny/0.05))
            if k in seen: continue
            if y-ny>0.7: falls+=1
            seen[k]=ny; q.append(k)
    pts=[(i*STEP,j*STEP,y) for (i,j,_),y in seen.items()]
    # debajo de los escalones: estados a nivel del piso (y<0.5) dentro de una rampa donde la rampa ya sube más de 1,3 m
    for f in F:
        if 'ramp' not in f or not (a<f['minZ']<b and (f['minX']>0)==(side>0)): continue
        r=f['ramp']
        for x,z,y in pts:
            if f['minX']<=x<=f['maxX'] and f['minZ']<=z<=f['maxZ'] and y<0.5:
                t=x; k=(t-r['a'])/(r['b']-r['a']); 
                if r['yb']*k>1.3: under+=1
    def reach(l):
        ly=l.get('y') or 0
        return any(math.hypot(x-l['x'],z-l['z'])<1.1 and abs(y-ly)<1.6 for x,z,y in pts)
    loot=[l for l in H['loot'] if a<l['z']<b and (l['x']>0)==(side>0)]
    bad=[(round(l['x'],1),round(l['z'],1),l.get('y') or 0) for l in loot if not reach(l)]
    up=sum(1 for l in loot if l.get('y')); maxy=max(y for _,_,y in pts)
    r_ok=not bad and falls==0 and under==0 and maxy>3.0
    print(f"{name:14s} cajas {len(loot)} (arriba {up}) sin acceso {bad} · altura máx {maxy:.2f} m · caídas {falls} · pasos bajo escalera {under}", 'OK' if r_ok else 'MAL')
    ok&=r_ok
print('TODO BIEN' if ok else 'HAY PROBLEMAS'); sys.exit(0 if ok else 1)
