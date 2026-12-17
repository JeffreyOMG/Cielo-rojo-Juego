import math,random
ROUTE=[(-5,54),(1.5,50),(16,49.5),(32,48.5),(46,47.5)]
CAR_STOP=(54,47.5); CAR_FROM=(66,47.5)
FAKE=(14,43.2)
def seg_dir(P,wp):
    return wp
def sim(react=0.6,weave=0.0,speed_pl=5.8,seed=1,fake_r=6.5,fake_sp=(4.4,5.2),pack_cap=4.9,verbose=False):
    random.seed(seed)
    dt=0.05;t=0.0
    P=[-11.4,67.8]; wp=0
    shadows=[[ -12+(i%6)*2.4, 80+(i%3)*3 ] for i in range(10)]
    pack2=None; fk=None; fkT=None; revealT=None; carstate=0; carx=None; caught=None; boarded=None
    minfake=99; minpack=99
    while t<45:
        if t>=react:
            tx,tz=ROUTE[wp] if wp<len(ROUTE) else CAR_STOP
            if carstate>=1: tx,tz=CAR_STOP
            dx,dz=tx-P[0],tz-P[1]; d=math.hypot(dx,dz)
            if d<4.5 and wp<len(ROUTE) and carstate==0: wp+=1
            if d>0.5:
                ang=math.atan2(dz,dx)+random.uniform(-weave,weave)
                P[0]+=math.cos(ang)*speed_pl*dt; P[1]+=math.sin(ang)*speed_pl*dt
            P[1]=min(max(P[1],42.6),70) if P[0]>-8 else P[1]
        if t>1.8:
            for i,s in enumerate(shadows):
                if t<1.8+i*0.22: continue
                sp=min(pack_cap,3.7+(t-1.8)*0.12)*(0.92+(i%4)*0.04)
                dx,dz=P[0]-s[0],P[1]-s[1]; d=math.hypot(dx,dz)
                if d>0.01: s[0]+=dx/d*sp*dt; s[1]+=dz/d*sp*dt
                minpack=min(minpack,d)
                if d<0.95 and caught is None: caught=('pack',round(t,1))
        if wp>=2 and fk is None and revealT is None: fk='wait'; fkT=t
        if fk=='wait' and (math.hypot(P[0]-FAKE[0],P[1]-FAKE[1])<3.0 or P[0]>FAKE[0]+1.5 or t-fkT>12): fk=list(FAKE); revealT=t
        if isinstance(fk,list):
            sp=min(fake_sp[1],fake_sp[0]+(t-revealT)*0.1); dx,dz=P[0]-fk[0],P[1]-fk[1]; d=math.hypot(dx,dz)
            fk[0]+=dx/d*sp*dt; fk[1]+=dz/d*sp*dt; minfake=min(minfake,d)
            if d<0.95 and caught is None: caught=('falso',round(t,1))
        if wp>=3 and pack2 is None: pack2=[[-6+i*1.2,56+(i%2)*1.5] for i in range(4)]; p2t=t
        if pack2:
            for s in pack2:
                dx,dz=P[0]-s[0],P[1]-s[1]; d=math.hypot(dx,dz)
                s[0]+=dx/d*4.8*dt; s[1]+=dz/d*4.8*dt
                if d<0.95 and caught is None: caught=('pack2',round(t,1))
        if carstate==0 and revealT is not None and (P[0]>22 or t-revealT>4): carstate=1; carx=CAR_FROM[0]
        if carstate==1:
            d=carx-CAR_STOP[0]
            if d>0.05: carx-=min(14,math.sqrt(2*7*d)+0.8)*dt
            else: carstate=2; carT=t
        if carstate==2 and math.hypot(P[0]-CAR_STOP[0],P[1]-CAR_STOP[1])<3.6 and boarded is None: boarded=round(t,1)
        if boarded or caught: break
        t+=dt
    return dict(caught=caught,boarded=boarded,reveal=None if revealT is None else round(revealT,1),minfake=round(minfake,1),minpack=round(minpack,1))
if __name__=='__main__':
    for react in (0.4,1.5,3.0): print('reacción',react,sim(react=react))
    print('zigzag',[sim(react=1.0,weave=0.5,seed=s)['caught'] for s in range(6)])
    print('lento 4.5 m/s',sim(react=1.0,speed_pl=4.5))
    print('solo camina 3.3',sim(react=1.0,speed_pl=3.3))
    print('quieto 5 s',sim(react=5.0))
    FAKE=(14,48.0)
    print('(el jugador pasa a 1,5 m del falso: debería ser alcanzado)',sim(react=0.6))
