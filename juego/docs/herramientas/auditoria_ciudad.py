# Uso: node docs/herramientas/auditoria_casas.js && python3 docs/herramientas/auditoria_ciudad.py [N]
# v130 · Busca edificios cuyas huellas (mapInfo.buildings) se pisan entre sí; solo cuenta pisadas de más de 0,3 m en los dos ejes.
import json,math,sys
B=json.load(open('/tmp/mapinfo.json'))['buildings']
def rect(b):
    ry=b['ry']; w=b['w']; d=b['d']; p=[]
    for lx,lz in [(-w/2,0),(w/2,0),(w/2,-d),(-w/2,-d)]:
        p.append((b['x']+lx*math.cos(ry)+lz*math.sin(ry), b['z']-lx*math.sin(ry)+lz*math.cos(ry)))
    xs=[a for a,_ in p]; zs=[c for _,c in p]; return min(xs),max(xs),min(zs),max(zs)
R=[(rect(b),b) for b in B]; out=[]
for i in range(len(R)):
    for j in range(i+1,len(R)):
        a,A=R[i]; c,C=R[j]; ox=min(a[1],c[1])-max(a[0],c[0]); oz=min(a[3],c[3])-max(a[2],c[2])
        if ox>0.3 and oz>0.3: out.append((round(ox*oz,1),'cerca' if not (A.get('far') or C.get('far')) else 'lejos',[round(v) for v in a],[round(v) for v in c]))
out.sort(reverse=True); near=[o for o in out if o[1]=='cerca']
print('pisadas totales',len(out),'· entre edificios cercanos',len(near))
for o in out[:int(sys.argv[1]) if len(sys.argv)>1 else 15]: print(o)
