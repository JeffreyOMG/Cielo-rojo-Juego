import numpy as np, itertools
def ramp(d):
    return np.where(d < -1/3, 95/255, np.where(d < 1/3, 175/255, 1.0))
def unit(v): v=np.array(v,float); return v/np.linalg.norm(v,axis=-1,keepdims=True)
SUN_DIR = unit([6,12,8])
def hexc(h): return np.array([(h>>16)&255,(h>>8)&255,h&255])/255
def fac(d, cut, dec):
    return np.clip(1 - d/cut, 0, 1) ** dec if cut>0 and dec>0 else 1.0
def shade(p, n, color, toon, lights, amb, sun, emis=0.0):
    """p: Nx3 punto, n: Nx3 normal -> valor RGB linear (sin tope)"""
    p=np.atleast_2d(p); n=unit(np.atleast_2d(n))
    tot = np.zeros(len(p)) + amb
    dN = (n*SUN_DIR).sum(-1); tot += sun*(ramp(dN) if toon else np.clip(dN,0,1))
    for (lp,I,cut,dec) in lights:
        v = np.array(lp)-p; d = np.linalg.norm(v,axis=-1); l = v/d[:,None]
        dN = (n*l).sum(-1)
        tot += I*fac(d,cut,dec)*(ramp(dN) if toon else np.clip(dN,0,1))
    return color[None,:]*tot[:,None] + emis

def room(label, I, cut, dec, y, amb, sun, wallc, floorc, ceilc, ceile, spots=((-4,14.2),(4,14.2),(-4,18.4),(4,18.4)), show=True):
    lights=[((x,y,z),I,cut,dec) for x,z in spots]
    out={}
    # piso (Lambert), 0.73 textura * color
    gx,gz=np.meshgrid(np.linspace(-7.5,7.5,31),np.linspace(11.5,20.5,19)); P=np.c_[gx.ravel(),np.zeros(gx.size),gz.ravel()]
    F=shade(P,[[0,1,0]]*len(P),hexc(0xb9bcc0)*floorc,False,lights,amb,sun).max(-1); out['piso']=F
    # paredes (toon) a 1.0, 2.0 y 3.5 m en pared izq/der y fondo
    W=[]
    for h in (1.0,2.0,3.5):
        for z in np.linspace(11.5,20.5,10):
            W.append(([-7.9,h,z],[1,0,0])); W.append(([7.9,h,z],[-1,0,0]))
        for x in np.linspace(-7.5,7.5,10): W.append(([x,h,20.9],[0,0,-1]))
    P=np.array([w[0] for w in W]); N=np.array([w[1] for w in W])
    out['paredes']=shade(P,N,wallc,True,lights,amb,sun).max(-1)
    # techo toon con emisivo
    gx,gz=np.meshgrid(np.linspace(-7.5,7.5,15),np.linspace(11.5,20.5,10)); P=np.c_[gx.ravel(),np.full(gx.size,5.0),gz.ravel()]
    out['techo']=shade(P,[[0,-1,0]]*len(P),ceilc,True,lights,amb,sun,emis=ceile).max(-1)
    # cartones kraft (0.79,0.60,0.35) caras que miran a +z, y tapas
    P=np.array([[x,1.0,z] for x in (-6,-2,2,6) for z in (13,16,19.5)]); 
    out['carton_lado']=shade(P,[[0,0,-1]]*len(P),hexc(0xc9985a),True,lights,amb,sun).max(-1)
    P=np.array([[x,1.2,z] for x in (-6,-2,2,6) for z in (13,16,19.5)])
    out['carton_tapa']=shade(P,[[0,1,0]]*len(P),hexc(0xc9985a),True,lights,amb,sun).max(-1)
    if show:
        print(f'--- {label}')
        for k,v in out.items(): print(f'  {k:12s} min {v.min():.2f}  media {v.mean():.2f}  max {v.max():.2f}  quemado(>1.0): {(v>1.0).mean()*100:3.0f}%')
    return out

amb0=0.6*0.78; sun0=0.55*0.78
# --- uso: python simulacion_luz_bodega.py ---
# Réplica del cálculo de luz de three r128 (MeshToonMaterial / MeshLambertMaterial, sin tone mapping, salida lineal).
# valor_final = color × (ambiente + sol×rampa + Σ intensidad × caída × rampa); > 1.0 = se quema a blanco.
if __name__ == '__main__':
    amb0 = 0.6 * 0.78; sun0 = 0.55 * 0.78
    room('v102 (todo blanco)', 2.6, 26, 1.2, 4.5, amb0, sun0, hexc(0xf1eee3), 0.918, hexc(0xf4f4f0), 0.55)
    room('v103 (aún quemado)', 0.7, 22, 2, 4.1, amb0 * 0.8, sun0 * 0.15, hexc(0xd9d4c6), 0.81, hexc(0xe2e2dc), 0.31)
    room('v105 (calibrada)', 0.7, 11, 2, 3.6, amb0 * 0.65, sun0 * 0.03, hexc(0xd9d4c6), 0.81, hexc(0xe2e2dc), 0.0)
