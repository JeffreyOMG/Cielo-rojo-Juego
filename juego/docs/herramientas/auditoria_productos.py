import json,math,collections,itertools
B=json.load(open('/tmp/boxes.json')); P=json.load(open('/tmp/prods.json'))
def bb(b):
    w,h,d,c,x,y,z=b; return (x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2)
BA=[bb(b) for b in B]
def pb(p):
    sw=abs(math.sin(p['r']))>0.7
    w,d=(p['d'],p['w']) if sw else (p['w'],p['d'])
    return (p['x']-w/2,p['x']+w/2,p['y'],p['y']+p['h'],p['z']-d/2,p['z']+d/2)
PA=[pb(p) for p in P]
def ov(a,b):
    return (min(a[1],b[1])-max(a[0],b[0]),min(a[3],b[3])-max(a[2],b[2]),min(a[5],b[5])-max(a[4],b[4]))
# producto vs estructura
hit=collections.defaultdict(list)
for i,a in enumerate(PA):
    for j,b in enumerate(BA):
        if B[j][0]>6 or B[j][2]>6 or B[j][1]>4: continue
        o=ov(a,b)
        if min(o)>0.006: hit[j].append((P[i]['t'],round(o[0]*o[1]*o[2],6),o))
print('ESTRUCTURAS atravesadas por productos:',len(hit))
for j,l in sorted(hit.items(),key=lambda kv:-len(kv[1]))[:25]:
    w,h,d,c,x,y,z=B[j]; print(f"  {len(l):3d} prod. x [{w:.2f}x{h:.2f}x{d:.2f} c{int(c):06x} @({x:.2f},{y:.2f},{z:.2f})] ej:{l[0][0]} sol:{tuple(round(v,3) for v in l[0][2])}")
# producto vs producto
pp=[];cnt=collections.Counter()
for i,j in itertools.combinations(range(len(PA)),2):
    a,b=PA[i],PA[j]
    if abs(a[0]-b[0])>1 or abs(a[4]-b[4])>1: continue
    o=ov(a,b)
    if min(o)>0.008: pp.append((o[0]*o[1]*o[2],i,j)); cnt[(P[i]['t'],P[j]['t'])]+=1
print('PRODUCTO x PRODUCTO:',len(pp))
for v,i,j in sorted(pp,reverse=True)[:12]:
    print(f"  {v:.5f} {P[i]['t']}@({P[i]['x']:.2f},{P[i]['y']:.2f},{P[i]['z']:.2f}) x {P[j]['t']}@({P[j]['x']:.2f},{P[j]['y']:.2f},{P[j]['z']:.2f})")
# productos flotando (sin superficie debajo en 0.02)
fl=[]
for i,a in enumerate(PA):
    if a[2]<0.02: continue
    sup=False
    for j,b in enumerate(BA):
        if abs(b[3]-a[2])<0.035 and ov(a,b)[0]>0.01 and ov(a,b)[2]>0.01: sup=True;break
    if not sup:
        for j2,b2 in enumerate(PA):
            if j2!=i and abs(b2[3]-a[2])<0.035 and ov(a,b2)[0]>0.005 and ov(a,b2)[2]>0.005: sup=True;break
    if not sup: fl.append(i)
print('PRODUCTOS SIN APOYO (posible flotando):',len(fl))
for i in fl[:12]: p=P[i]; print(f"  {p['t']}@({p['x']:.2f},{p['y']:.2f},{p['z']:.2f})")
