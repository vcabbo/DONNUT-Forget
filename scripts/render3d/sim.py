# a stiff sheet squeezed into a ball (position based dynamics)
import numpy as np, time
from scipy.spatial import cKDTree
import sys
SEED=int(sys.argv[1]); rng=np.random.default_rng(SEED)
NX,NY=68,88; w,h=1.0,1.3
u,v=np.meshgrid(np.linspace(-.5,.5,NX+1),np.linspace(-.5,.5,NY+1)); n=u.size
p=np.stack([u.ravel()*w,-v.ravel()*h,np.zeros(n)],1)
idx=np.arange(n).reshape(NY+1,NX+1)
cons=[]
def add(a,b,k,bend=False):
    a=a.ravel();b=b.ravel(); cons.append([a,b,np.linalg.norm(p[a]-p[b],axis=1),k,bend])
for s in(0,1):
    add(idx[:,s:-1:2],idx[:,s+1::2],1); add(idx[s:-1:2,:],idx[s+1::2,:],1)
    add(idx[s:-1:2,:-1],idx[s+1::2,1:],.6); add(idx[s:-1:2,1:],idx[s+1::2,:-1],.6)
for g in(2,4):
    for s in range(2*g):
        for A,B in((idx[:,s:-g:2*g],idx[:,s+g::2*g]),(idx[s:-g:2*g,:],idx[s+g::2*g,:])):
            m=min(A.shape[0],B.shape[0]);q=min(A.shape[1],B.shape[1]); add(A[:m,:q],B[:m,:q],.22 if g==2 else .12,True)
# gentle start: a few random dents
for _ in range(9):
    a=rng.uniform(0,np.pi);c=rng.uniform(-.5,.5); d=p[:,0]*np.cos(a)+p[:,1]*np.sin(a)-c
    p[:,2]+=rng.uniform(-.03,.03)*np.exp(-(d/.16)**2)
p0=p.copy(); vel=np.zeros_like(p); T=380; keep=[]; t0=time.time(); th=.0115
nb=set()
gx,gy=np.meshgrid(np.arange(NX+1),np.arange(NY+1)); gx=gx.ravel();gy=gy.ravel()

# the hand: flat-ish pushes from many directions, uneven
PN=rng.normal(size=(30,3)); PN/=np.linalg.norm(PN,axis=1)[:,None]; PD=rng.uniform(.74,1.16,30)
wav=[(rng.normal(size=2)*rng.choice([4,8,14]),rng.uniform(0,6.28),rng.uniform(.5,1)) for _ in range(12)]
uv0=np.stack([u.ravel(),v.ravel()],1)
for step in range(T):
    f=step/(T-1); R=.84+( .150-.84)*min(1,f/.93)**.85
    old=p.copy(); p=p+vel*.92
    # every patch is dragged inwards at its own speed: it buckles everywhere, not just at the edge
    if f<.93:
        nz=sum(A*np.sin(uv0@k+ph+f*5) for k,ph,A in wav)/4
        p*=(1-.00062*(1+1.6*nz))[:,None]
        p[:,2]+=nz*.0011*(1-f)
    if step%2==0:
        prs=cKDTree(p).query_pairs(th,output_type='ndarray')
        if len(prs): prs=prs[(np.abs(gx[prs[:,0]]-gx[prs[:,1]])>1)|(np.abs(gy[prs[:,0]]-gy[prs[:,1]])>1)]
    for it in range(15):
        for a,b,L,k,bend in cons:
            d=p[b]-p[a]; l=np.linalg.norm(d,axis=1)+1e-9; c=(l-L)/l*.5*k
            if bend: c=np.minimum(c,0)
            d*=c[:,None]; p[a]+=d; p[b]-=d
        if it%4==0 and len(prs):
            d=p[prs[:,1]]-p[prs[:,0]]; l=np.linalg.norm(d,axis=1)+1e-9; c=np.minimum(l-th,0)/l*.5
            np.add.at(p,prs[:,0],d*c[:,None]*.7); np.add.at(p,prs[:,1],-d*c[:,None]*.7)
        if it%2==0:
            r=np.linalg.norm(p,axis=1); m=r>R*1.12; p[m]*=(R*1.12/r[m])[:,None]
            ex=p@PN.T-PD[None]*R; j=ex.argmax(1); e=np.maximum(ex[np.arange(n),j],0); p-=PN[j]*(e*.6)[:,None]
    vel=(p-old); s=np.linalg.norm(vel,axis=1); vel*=np.minimum(1,.02/np.maximum(s,1e-9))[:,None]
    for c in cons:
        if c[4]:
            l=np.linalg.norm(p[c[0]]-p[c[1]],axis=1); m=l<c[2]*.86; c[2][m]+=(l[m]-c[2][m])*.06
    if step%8==0 or step==T-1: keep.append(p.copy())
e=[np.abs(np.linalg.norm(p[c[0]]-p[c[1]],axis=1)/c[2]-1).mean() for c in cons if not c[4]]
print('time',time.time()-t0,'frames',len(keep),'stretch',np.round(e,3),'R99',SEED,np.percentile(np.linalg.norm(p,axis=1),99))
np.savez(f'sim{SEED}.npz',f=np.array(keep,dtype=np.float32),NX=NX,NY=NY)
