import json,itertools,sys
B=json.load(open('/tmp/boxes.json'))
def aabb(b):
    w,h,d,c,x,y,z=b[:7]; return (x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2)
A=[aabb(b) for b in B]
def ov(a0,a1,b0,b1): return min(a1,b1)-max(a0,b0)
cop=[];pen=[]
for i,j in itertools.combinations(range(len(B)),2):
    a,b=A[i],A[j]
    ox,oy,oz=ov(a[0],a[1],b[0],b[1]),ov(a[2],a[3],b[2],b[3]),ov(a[4],a[5],b[4],b[5])
    if ox<-0.004 or oy<-0.004 or oz<-0.004: continue
    # coplanares
    for ax,(lo,hi) in enumerate([(0,1),(2,3),(4,5)]):
        for f in (lo,hi):
            if abs(a[f]-b[f])<0.004:
                others=[o for k,o in enumerate((ox,oy,oz)) if k!=ax]
                area=others[0]*others[1]
                if others[0]>0 and others[1]>0 and area>0.003 and not(ax==1 and f==2 and a[2]<0.01):
                    cop.append((area,i,j,'xyz'[ax]+('-' if f==lo else '+')))
    vol=max(ox,0)*max(oy,0)*max(oz,0)
    if vol>3e-4 and min(ox,oy,oz)>0.012:
        va=(a[1]-a[0])*(a[3]-a[2])*(a[5]-a[4]); vb=(b[1]-b[0])*(b[3]-b[2])*(b[5]-b[4])
        if vol<0.97*min(va,vb): pen.append((vol,i,j,(ox,oy,oz)))
def d(i): w,h,dd,c,x,y,z=B[i][:7]; return f"[{w:.2f}x{h:.2f}x{dd:.2f} c{int(c):06x} @({x:.2f},{y:.2f},{z:.2f})]"
print('COPLANARES',len(cop)); 
for a,i,j,f in sorted(cop,reverse=True)[:int(sys.argv[1])]: print(f"  {a:.3f}m² {f} {d(i)} ~ {d(j)}")
print('PENETRACIONES',len(pen))
for v,i,j,o in sorted(pen,reverse=True)[:int(sys.argv[2])]: print(f"  {v:.4f}m³ {d(i)} x {d(j)}")
