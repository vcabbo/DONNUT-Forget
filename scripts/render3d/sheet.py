import sys; sys.path.insert(0,'.')
from bl import *
import os; from scipy.interpolate import LinearNDInterpolator; from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw
sd=int(sys.argv[1]); r=np.random.default_rng(100+sd); W,H=640,832; M=24
gx,gy=np.meshgrid(np.linspace(0,1,481),np.linspace(0,1.3,625)); z=np.zeros_like(gx); layers=[]
for n,a in((46,.027),(170,.0135),(900,.0042),(4000,.0012)):
    q=np.concatenate([r.uniform((-.15,-.15),(1.15,1.45),(n,2)),[(-1,-1),(2,-1),(2,2.3),(-1,2.3)]]); hh=np.append(r.uniform(-1,1,n),[0]*4)*a
    l=LinearNDInterpolator(q,hh)(gx,gy); layers.append(l); z+=l
dzdy,dzdx=np.gradient(z,1.3/624,1/480)
sx=gaussian_filter(dzdx,6)*.008; sy=gaussian_filter(dzdy,6)*.008; x=gx+sx; y=gy+sy
V=np.stack([(x-.5).ravel(),-(y-.65).ravel(),z.ravel()],1)
s=reset(W+2*M,H+2*M,64,False,'None'); s.view_settings.view_transform='Standard'; world((.9,.95,1),.42)
m=bpy.data.materials.new('p'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.8,.8,.8,1); b.inputs['Roughness'].default_value=.75; b.inputs['Specular IOR Level'].default_value=.3
o=mesh('p',V,grid_faces(480,624),m,False); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); 
area((-1.5,1.9,1.35),(0,0,0),.35,46,(1,.985,.96))
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=1.3*(H+2*M)/H; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=(0,0,5); s.camera=co
render(os.getcwd()+f'/out/sh{sd}.png')
im=np.asarray(Image.open(f'out/sh{sd}.png').convert('RGB')).astype(float)/255
g=im.mean(2); inner=g[M+8:-M-8,M+8:-M-8]; print(sd,'pct',np.percentile(inner,[1,10,50,90,99]).round(3))
ill=gaussian_filter(np.pad(inner,80,mode="reflect"),70)[80:-80,80:-80]; ill=np.pad(ill,M+8,mode="edge"); im=np.clip(im/ill[...,None]*.93,0,1)
# outline: slightly uneven, small tears, one missing corner
S=4; al=Image.new('L',((W+2*M)*S,(H+2*M)*S),0); d=ImageDraw.Draw(al); pts=[]
def pt(i,j): return ((M+x[j,i]*W)*S,(M+y[j,i]*W)*S)
for i in range(0,481,4): pts.append(pt(i,0))
for j in range(0,625,4): pts.append(pt(480,j))
for i in range(480,-1,-4): pts.append(pt(i,624))
for j in range(624,-1,-4): pts.append(pt(0,j))
pts=[(px+r.normal(0,1.2),py+r.normal(0,1.2)) for px,py in pts]; d.polygon(pts,fill=255)
for _ in range(3+sd%2):
    e=r.integers(4); t=r.uniform(.15,.85); L=r.uniform(26,62)*S; w=r.uniform(3,8)*S
    bx,by,dx,dy=[(M+t*W,M-3,0,1),(M+W+3,M+t*H,-1,0),(M+t*W,M+H+3,0,-1),(M-3,M+t*H,1,0)][e]; bx*=S;by*=S; a=math.atan2(dy,dx)+r.uniform(-.6,.6)
    tri=[(bx-dy*w,by+dx*w)]; 
    for k in range(1,6): q=k/6; tri.append((bx+math.cos(a)*L*q-dy*w*(1-q)+r.normal(0,5),by+math.sin(a)*L*q+dx*w*(1-q)+r.normal(0,5)))
    tri.append((bx+math.cos(a)*L,by+math.sin(a)*L))
    for k in range(5,0,-1): q=k/6; tri.append((bx+math.cos(a)*L*q+dy*w*(1-q)+r.normal(0,5),by+math.sin(a)*L*q-dx*w*(1-q)+r.normal(0,5)))
    tri.append((bx+dy*w,by-dx*w)); d.polygon(tri,fill=0)
al=al.resize((W+2*M,H+2*M),Image.LANCZOS)
out=np.dstack([im*255,np.asarray(al)]).astype(np.uint8); Image.fromarray(out,'RGBA').save(f'out/sheet{sd}.webp',quality=86,method=6)
# where the ink cracked off: along the sharp folds
zz=layers[0]+layers[1]; lap=np.abs(np.gradient(np.gradient(zz,axis=0),axis=0))+np.abs(np.gradient(np.gradient(zz,axis=1),axis=1)); lap=lap/np.percentile(lap,99); nz=gaussian_filter(r.normal(size=lap.shape),3); nz/=nz.std()
wear=np.clip((lap-.35)*1.6,0,1)*np.clip(.55+nz*.5,0,1); wi=np.zeros((H+2*M,W+2*M)); wi[M:M+H,M:M+W]=np.asarray(Image.fromarray((wear*255).astype(np.uint8)).resize((W,H),Image.BICUBIC))
w8=wi.astype(np.uint8); Image.fromarray(np.dstack([np.full_like(w8,255)]*3+[w8]),'RGBA').save(f'out/wear{sd}.webp',quality=70,method=6)
