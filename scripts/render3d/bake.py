import sys; sys.path.insert(0,'.')
from bl import grid_faces,APP
import numpy as np, math, base64, random
from mathutils.bvhtree import BVHTree
from mathutils import Vector
z=np.load('sim1.npz'); F=z['f'].astype(float); NX,NY=int(z['NX']),int(z['NY']); K=42
P=F[K]; c1=(P.max(0)+P.min(0))/2; R=np.percentile(np.linalg.norm(P-c1,axis=1),92); print('R',R)
Q=grid_faces(NX,NY); T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
idx=np.arange((NX+1)*(NY+1)).reshape(NY+1,NX+1)[::2,::2]; gy,gx=idx.shape; sel=idx.ravel()
ks=np.unique(np.round(np.linspace(0,K,32)).astype(int)); l=np.array([-3.2,5,4.6]); l/=np.linalg.norm(l)
rng=np.random.default_rng(1); hemi=rng.normal(size=(14,3)); hemi/=np.linalg.norm(hemi,axis=1)[:,None]
out=[]
for j,k in enumerate(ks):
    t=k/K; V=F[k]-c1*t
    if j==0: V[:,2]*=.2
    n=np.zeros_like(V); fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); 
    for q in range(3): np.add.at(n,T[:,q],fn)
    n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
    if j==0: print('front normal z',n[:,2].mean())
    b=BVHTree.FromPolygons([tuple(x) for x in V],[tuple(map(int,x)) for x in T]); sh=[]
    for sg in(1,-1):
        for i in sel:
            N=n[i]*sg; o=Vector(V[i]+N*.004); d=float(N@l); vis=0
            if d>0: vis=1 if b.ray_cast(o,Vector(l),2)[0] is None else 0
            a=0;w=0
            for h in hemi:
                h=h if h@N>0 else -h; q=float(h@N); w+=q
                hit=b.ray_cast(o,Vector(h),.25)
                a+=q*(1 if hit[0] is None else min(1,hit[3]/.25)*.8)
            sh.append(min(1,(.34*a/w+.9*max(0,d)*vis+.06*(1-t)+.12*t*a/w)*(1 if j else 1.1)))
    S=np.array(sh).reshape(2,gy,gx)
    if j==0: S[:]=1
    S=S.reshape(2,-1); p=V[sel]; zz=p[:,2]; 
    out.append((np.round(p[:,:2]*[1,-1]*30000).astype('<i2').tobytes(), np.round((zz-zz.min())/(np.ptp(zz)+1e-9)*255).astype(np.uint8).tobytes(), np.round(S*255).astype(np.uint8).tobytes()))
raw=b''.join(b''.join(o) for o in out); print('frames',len(ks),'grid',gx,gy,'bytes',len(raw),'mean shade last',S.mean())
open(APP+'/src/game/shared/crumpleData.ts','w').write(f'''/**
 * A real sheet of paper being crumpled, simulated once and stored (see scripts/render3d/README.md).
 * Per frame: x,y of every grid point (int16, page width = 30000), depth (uint8),
 * then how lit its front and its back are (uint8 each).
 */
export const CRUMPLE_COLS = {gx};
export const CRUMPLE_ROWS = {gy};
export const CRUMPLE_FRAMES = {len(ks)};
/** Radius of the finished ball, in page widths. */
export const CRUMPLE_BALL_R = {R:.4f};
export const CRUMPLE_DATA =
  '{base64.b64encode(raw).decode()}';
''')
