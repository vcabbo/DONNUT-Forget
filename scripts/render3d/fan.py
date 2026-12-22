# a desk fan, 8 frames of its blades turning; "stand" for the rooms, "wall" for the slingshot
import sys; src=open('room.py').read(); a=src.index("D=bpy.data\n"); b=src.index("# ---- the room")
import json,os; sys.path.insert(0,'.')
from bl import *
from mathutils import Vector
kind=sys.argv[1]; FONT=APP+'/node_modules/@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'
W,H=(260,440) if kind=='stand' else (300,300); s=reset(W,H,48,True,'AgX - Medium High Contrast',.7); world((.8,.88,1),.6); exec(src[a:b])
wh=mat('w','#EFF1F2',.3,coat=.5); bl=mat('b','#5FA3D9',.25,coat=.6); chrome=mat('c','#C9CED4',.2,1); dk=mat('d','#2F3440',.4)
yaw=.75; cy=70; piv=D.objects.new('piv',None); bpy.context.collection.objects.link(piv); piv.location=P(0,cy,0)
before=set(D.objects)
for z in(-7,5): 
    for r in(8,13,18,22.5,26): torus((0,cy,z*(1-(r/26)**2*.55) if z<0 else z),r,.32 if r<26 else .8,chrome,False)
    for i in range(20): q=i*math.pi/10; cyl((math.cos(q)*5,cy+math.sin(q)*5,z),(math.cos(q)*26,cy+math.sin(q)*26,z*.45 if z<0 else z),.22,chrome,v=8)
cyl((0,cy,-7),(0,cy,-8.6),5.5,wh,bev=.8); cyl((0,cy,4),(0,cy,17),8,wh,6,bev=1.5)
blades=[]
for i in range(3):
    V=[];K=10
    for j in range(K+1):
        r=4+19.5*j/K; w0=.5+.28*math.sin(math.pi*j/K)
        for q in range(7): t=(q/6-.5)*2*w0; ang=i*2*math.pi/3+t+.25*j/K; V.append(P(math.cos(ang)*r,cy+math.sin(ang)*r,-1+t*4.2))
    o=mesh('bl',V,[(j*7+q,j*7+q+1,(j+1)*7+q+1,(j+1)*7+q) for j in range(K) for q in range(6)],bl); finish(o,bl); o.modifiers.new('s','SOLIDIFY').thickness=.006; blades.append(o)
for o in set(D.objects)-before: o.parent=piv; o.matrix_parent_inverse=piv.matrix_world.inverted() if False else __import__('mathutils').Matrix.Translation(-P(0,cy,0))
piv.rotation_euler=(0,0,yaw)
if kind=='stand': cyl((0,0,0),(0,2.5,0),17,wh,bev=1); cyl((0,2,8),(0,cy-6,8),1.7,chrome); cyl((0,2,8),(0,22,8),2.4,wh)
else: cyl((-14,cy,30),(-14,cy,33),9,wh,bev=1); cyl((-14,cy,31),(-6,cy,12),2,chrome)
area(P(-120,240,-160),P(0,60,0),1.3,95,(1,.95,.88)); area(P(200,90,-140),P(0,60,0),2,25,(.8,.9,1))
c=D.cameras.new('c'); co=D.objects.new('c',c); bpy.context.collection.objects.link(co); c.type='ORTHO'; c.sensor_fit='HORIZONTAL'
c.ortho_scale=.62 if kind=='stand' else .66; co.location=P(0,49 if kind=='stand' else cy,-500); 
if kind=='stand': co.location=P(0,150,-500); co.rotation_euler=(math.pi/2-math.atan2(101,500),0,0)
else: co.rotation_euler=(math.pi/2,0,0)
s.camera=co; bpy.context.view_layer.update(); base=[o.matrix_parent_inverse.copy() for o in blades]
from mathutils import Matrix
for f in range(8):
    for o,m0 in zip(blades,base): o.matrix_parent_inverse=Matrix.Rotation(f/8*2*math.pi/3,4,'Y')@m0
    render(f'{os.getcwd()}/out/fan_{kind}{f}.png')
