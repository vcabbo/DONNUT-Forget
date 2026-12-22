import sys; sys.path.insert(0,'.')
from bl import *
from PIL import Image, ImageDraw
z=np.load('sim1.npz'); F=z['f']; NX,NY=int(z['NX']),int(z['NY']); K=42
part=int(sys.argv[1]); of=int(sys.argv[2]); N=36; S=288
P=F[K].astype(float); c=(P.max(0)+P.min(0))/2; P-=c; R=np.percentile(np.linalg.norm(P,axis=1),92); P/=R
if part==0:
    r=np.random.default_rng(3); im=Image.new('RGB',(1000,1300),(255,255,255)); d=ImageDraw.Draw(im)
    for y in range(200,1300,94): d.line((0,y,1000,y),fill=(150,195,212),width=4)
    for x in(106,117): d.line((x,0,x,1300),fill=(226,140,140),width=4)
    for y in range(276,1100,94):
        x=150.;pts=[]
        for i in range(int(r.uniform(90,200))): pts.append((x,y+14*math.sin(i*.9+r.uniform(-.3,.3))*r.uniform(.4,1)-8)); x+=r.uniform(1.5,3.6)
        d.line(pts,fill=(38,56,150),width=6)
    im.save('inkpage.png')
s=reset(S,S,56,True,'AgX - Base Contrast'); world((.86,.93,1),.5)
m=bpy.data.materials.new('p'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.85
b.inputs['Specular IOR Level'].default_value=.25
import time
while part and not __import__('os').path.exists('inkpage.png'): time.sleep(.3)
time.sleep(.5)
tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(sys.path[0] and __import__('os').path.abspath('inkpage.png'))
geo=nt.nodes.new('ShaderNodeNewGeometry'); mix=nt.nodes.new('ShaderNodeMix'); mix.data_type='RGBA'; mix.inputs[7].default_value=(.93,.93,.92,1)
nt.links.new(geo.outputs['Backfacing'],mix.inputs[0]); nt.links.new(tx.outputs[0],mix.inputs[6]); nt.links.new(mix.outputs[2],b.inputs['Base Color'])
tc=nt.nodes.new('ShaderNodeTexCoord'); prev=None
for sc,st in((9,.55),(24,.3)):
    v=nt.nodes.new('ShaderNodeTexVoronoi'); v.feature='F1'; v.inputs['Scale'].default_value=sc; v.inputs['Randomness'].default_value=1; nt.links.new(tc.outputs['UV'],v.inputs['Vector'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=.12; nt.links.new(v.outputs['Distance'],bp.inputs['Height'])
    if prev: nt.links.new(prev.outputs[0],bp.inputs['Normal'])
    prev=bp
nt.links.new(prev.outputs[0],b.inputs['Normal'])
u,v=np.meshgrid(np.linspace(0,1,NX+1),np.linspace(1,0,NY+1)); 
o=mesh('p',P,grid_faces(NX,NY),m,True,np.stack([u.ravel(),v.ravel()],1))
from mathutils import Vector,Quaternion
area((-3.2,5,4.6),(0,0,0),1.6,1050,(1,.96,.9)); area((5,-1,3),(0,0,0),4,60,(.8,.9,1))
cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=2.5; co=bpy.data.objects.new('c',cd); bpy.context.collection.objects.link(co); co.location=(0,0,8); s.camera=co
ax=Vector((.62,.16,.77)).normalized(); o.rotation_mode='QUATERNION'
for i in range(part,N,of):
    o.rotation_quaternion=Quaternion(ax,-2*math.pi*i/N)   # clockwise on screen, like the physics angle
    render(f'{__import__("os").getcwd()}/out/ball{i:02d}.png')
