import sys,json,os; sys.path.insert(0,'.')
from bl import *
from mathutils import Vector
n=int(sys.argv[1]); Q=float(sys.argv[2]) if len(sys.argv)>2 else 1; SP=int(sys.argv[3]) if len(sys.argv)>3 else 90
L=json.load(open('levels.json'))['room'][n-1]; F0=1250*Q; W,H,HOR=int(1400*Q),int(2050*Q),int(700*Q)
OUT=os.getcwd()+'/out/'; FONT=APP+'/node_modules/@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'
SP=min(SP,20); s=reset(W,H,SP,False,'AgX - Medium High Contrast',.85); world((.75,.85,1),.3)
D=bpy.data
def P(x,y,z): return Vector((x/100,z/100,y/100))
# ---- materials
def mat(name,col,rough=.6,metal=0,spec=.4,bump=None,var=0,vscale=6,coat=0):
    m=D.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; c=lin(col) if isinstance(col,str) else col
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Coat Weight'].default_value=coat
    tc=nt.nodes.new('ShaderNodeTexCoord')
    if var:
        no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=vscale; no.inputs['Detail'].default_value=6; nt.links.new(tc.outputs['Object'],no.inputs['Vector'])
        r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=1-var; r.inputs['To Max'].default_value=1+var; nt.links.new(no.outputs[0],r.inputs['Value'])
        h=nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=(*c,1); nt.links.new(r.outputs[0],h.inputs['Value']); nt.links.new(h.outputs[0],b.inputs['Base Color'])
    if bump:
        no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=bump[0]; no.inputs['Detail'].default_value=8; nt.links.new(tc.outputs['Object'],no.inputs['Vector'])
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump[1]; bp.inputs['Distance'].default_value=.01; nt.links.new(no.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def wood(name,col,stretch=(1,1,1),planks=None,rough=.45,contrast=.45,coat=.15):
    m=D.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; N=nt.nodes.new; k=nt.links.new; c=lin(col) if isinstance(col,str) else col
    tc=N('ShaderNodeTexCoord'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; k(tc.outputs['Object'],mp.inputs['Vector'])
    no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3; no.inputs['Detail'].default_value=9; no.inputs['Distortion'].default_value=1.2; vec=mp.outputs[0]
    fac=None
    if planks:
        br=N('ShaderNodeTexBrick'); br.offset=.37; br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=planks[0]; br.inputs['Row Height'].default_value=planks[1]; br.inputs['Mortar Size'].default_value=.0022; br.inputs['Mortar Smooth'].default_value=.3
        br.inputs['Color1'].default_value=(0,0,0,1); br.inputs['Color2'].default_value=(1,1,1,1); br.inputs['Mortar'].default_value=(.5,.5,.5,1)
        ro=N('ShaderNodeMapping'); ro.inputs['Rotation'].default_value=(0,0,math.pi/2); k(tc.outputs['Object'],ro.inputs['Vector']); k(ro.outputs[0],br.inputs['Vector'])
        ad=N('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; k(br.outputs['Color'],ad.inputs[0]); ad.inputs[1].default_value=(7,3,11); k(mp.outputs[0],ad.inputs[2]); vec=ad.outputs[0]; fac=br
    k(vec,no.inputs['Vector'])
    cr=N('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.3; e[1].position=.72
    e[0].color=(*[x*(1-contrast) for x in c],1); e[1].color=(*[min(1,x*(1+contrast*.45)) for x in c],1); k(no.outputs[0],cr.inputs[0]); col_=cr.outputs[0]
    if fac:
        h=N('ShaderNodeHueSaturation'); mr=N('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.8; mr.inputs['To Max'].default_value=1.12; k(fac.outputs['Color'],mr.inputs['Value']); k(mr.outputs[0],h.inputs['Value']); k(col_,h.inputs['Color'])
        mx=N('ShaderNodeMix'); mx.data_type='RGBA'; k(fac.outputs['Fac'],mx.inputs[0]); k(h.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*[x*.25 for x in c],1); col_=mx.outputs[2]
    k(col_,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.3
    bp=N('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.004; k(no.outputs[0],bp.inputs['Height']); k(bp.outputs[0],b.inputs['Normal'])
    return m
def emit(name,col,st):
    m=D.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; c=lin(col) if isinstance(col,str) else col; b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=st; return m
# ---- shapes (cm, game axes)
def finish(o,m,bev=0,seg=3,smooth=True):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev/100; b.segments=seg; b.limit_method='ANGLE'
    if smooth:
        o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); 
        with bpy.context.temp_override(active_object=o,selected_editable_objects=[o],object=o): bpy.ops.object.shade_smooth_by_angle(angle=.6)
    return o
def cube(c,h,m,bev=.6,tilt=0,seg=3):
    bpy.ops.mesh.primitive_cube_add(size=2,location=P(*c)); o=bpy.context.object; o.scale=(h[0]/100,h[2]/100,h[1]/100); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.rotation_euler=(0,-tilt,0); return finish(o,m,bev,seg)
def cyl(a,b,r,m,r2=None,bev=0,v=48):
    a,b=P(*a),P(*b); d=b-a; bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r/100,radius2=(r if r2 is None else r2)/100,depth=d.length,location=(a+b)/2); o=bpy.context.object; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return finish(o,m,bev)
def torus(c,R,r,m,flat=True):
    bpy.ops.mesh.primitive_torus_add(major_radius=R/100,minor_radius=r/100,major_segments=96,minor_segments=16,location=P(*c)); o=bpy.context.object
    if not flat: o.rotation_euler=(math.pi/2,0,0)
    return finish(o,m)
def ball(c,r,m,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r/100,location=P(*c),segments=32,ring_count=16); o=bpy.context.object; o.scale=(sc[0],sc[2],sc[1]); return finish(o,m)
def text(t,c,size,m,rot=0,ex=.05,font=FONT):
    cu=D.curves.new('t','FONT'); cu.body=t; cu.font=D.fonts.load(font); cu.size=size/100; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=ex/100; o=D.objects.new('t',cu); bpy.context.collection.objects.link(o); o.location=P(*c); o.rotation_euler=(math.pi/2,rot,0); cu.materials.append(m); return o
def lathe(prof,c,m,a0=0,a1=2*math.pi,N=96,mod=None):
    """prof: (r,y); angle 0=+x, pi/2=away"""
    V=[];Fc=[];K=len(prof); full=abs(a1-a0-2*math.pi)<1e-6
    for i in range(N+1):
        a=a0+(a1-a0)*i/N
        for (r,y) in prof:
            rr=r+(mod(a,y) if mod else 0); V.append(P(c[0]+math.cos(a)*rr,c[1]+y,c[2]+math.sin(a)*rr))
    for i in range(N):
        for j in range(K-1): Fc.append((i*K+j,(i+1)*K+j,(i+1)*K+j+1,i*K+j+1))
    o=mesh('l',V,Fc,m); D.objects[o.name]; bpy.context.view_layer.objects.active=o; return finish(o,m)
groups={}
def grab(name,fn):
    before=set(D.objects); fn(); groups[name]=[o for o in D.objects if o not in before]
# ---- the room
R=L['room']; half,back,wh=R['half'],R['back'],R['wallH']; back+=0
wc=lin(R['wall']); mw=sum(wc)/3; wc=[max(0,mw+(x-mw)*2.1)*.74 for x in wc]; wall=mat('wall',wc,.85,bump=(60,.12),var=.02,vscale=1.2); fc=[x*k for x,k in zip(lin(R['floor']),(.52,.42,.30))]; floor=wood('floor',fc,(5,.55,5),(2.3,.15),.33,.42,.3)
trim=mat('trim','#F4F1EA',.4); ceil=mat('ceil','#FAF8F2',.9)
def quad(pts,m): return mesh('q',[P(*p) for p in pts],[(0,1,2,3)],m)
quad([(-half,0,-60),(half,0,-60),(half,0,back),(-half,0,back)],floor)
quad([(-half,0,back),(half,0,back),(half,wh,back),(-half,wh,back)],wall); quad([(-half,0,-60),(-half,0,back),(-half,wh,back),(-half,wh,-60)],wall); quad([(half,0,back),(half,0,-60),(half,wh,-60),(half,wh,back)],wall)
quad([(-half,wh,back),(half,wh,back),(half,wh,-60),(-half,wh,-60)],ceil)
cube((0,5,back-.8),(half,5,.8),trim,.4); 
for sx in(-1,1): cube((sx*(half-.8),5,back/2),(.8,5,back/2),trim,.4)
cube((0,wh-3,back-1.5),(half,3,1.5),trim,1.2)
for sx in(-1,1): cube((sx*(half-1.5),wh-3,back/2),(1.5,3,back/2),trim,1.2)
# ---- light
area(P(0,wh-4,back*.5),P(0,0,back*.55),1.5,24,(1,.94,.85)); area(P(-120,200,20),P(40,40,back*.8),1.2,20,(.86,.93,1))
# sun through a window behind you: a warm patch of light with the window's bars in it
sl=D.lights.new('sun','SPOT'); sl.energy=1500; sl.spot_size=1.0; sl.spot_blend=.05; sl.color=(1,.83,.6); sl.shadow_soft_size=.012; so=D.objects.new('sun',sl); bpy.context.collection.objects.link(so); sp_=P(-150,245,-30); tg=P(60,8,back*.72); so.location=sp_; dr=(tg-sp_).normalized(); so.rotation_euler=dr.to_track_quat('-Z','Y').to_euler()
gm=mat('gobo','#000000',1); r_=dr.cross(Vector((0,0,1))).normalized(); u_=r_.cross(dr); ct=sp_+dr*.3
def gq(x0,x1,y0,y1): 
    o=mesh('g',[ct+r_*x+u_*y for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))],[(0,1,2,3)],gm); o['gobo']=1
gw,gh=.058,.04
gq(-1,-gw,-1,1); gq(gw,1,-1,1); gq(-gw,gw,gh,1); gq(-gw,gw,-1,-gh); gq(-.003,.003,-gh,gh); gq(-gw,gw,-.003,.003)
# ---- decor
import random; rn=random.Random(n)
bw=back-1
def leaf(base,tip,w,m):
    b,t=Vector(base),Vector(tip); d=t-b; side=d.cross(Vector((0,0,1))).normalized() if abs(d.normalized().z)<.98 else Vector((1,0,0)); up=side.cross(d).normalized(); V=[];K=9
    for i in range(K+1):
        f=i/K; c=b+d*f+Vector((0,0,-.35*d.length*f*f))+up*0; ww=w/100*math.sin(math.pi*min(1,f*.93+.05))**.8
        V+=[c-side*ww+Vector((0,0,ww*.35)),c,c+side*ww+Vector((0,0,ww*.35))]
    Fc=[q for i in range(K) for q in((i*3,i*3+1,i*3+4,i*3+3),(i*3+1,i*3+2,i*3+5,i*3+4))]; o=mesh('leaf',V,Fc,m); finish(o,m); return o
for d in L['decor']:
    x,y=d['x'],d['y']; k=d['kind']; w=d.get('w')
    if k=='window':
        w=w or 80; h=w*.75
        sky=D.materials.new('sky'); sky.use_nodes=True; nt=sky.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(0,0,0,1); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2.2,2.2,4.5); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Detail'].default_value=8; no.inputs['Scale'].default_value=1.4; cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.47;e[1].position=.66; e[0].color=(.16,.42,.85,1); e[1].color=(1,1,1,1)
        nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],no.inputs[0]); nt.links.new(no.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1.5
        cube((x,y,bw+.3),(w/2,h/2,.4),sky,0)
        for sx in(-1,1): cube((x+sx*w/2,y,bw-1.5),(2.6,h/2+2.6,2.6),trim,.5)
        for sy in(-1,1): cube((x,y+sy*h/2,bw-1.7),(w/2+2.8,2.6,2.7),trim,.5)
        cube((x,y,bw-1),(1.2,h/2,1.4),trim,.3); cube((x,y,bw-1),(w/2,1.2,1.4),trim,.3); cube((x,y-h/2-3.5,bw-5),(w/2+7,1.3,6),trim,.5)
        l=area(P(x,y,bw-6),P(x*.4,0,back*.45),.7,16,(.82,.92,1))
    elif k=='clock':
        cyl((x,y,bw),(x,y,bw-4),17,mat('cr','#2F3440',.35),bev=.8); cyl((x,y,bw-3),(x,y,bw-4.2),15,mat('cf','#FBFBF8',.5)); dk=mat('ch','#22242A',.5)
        for i in range(12): a=i*math.pi/6; cube((x+math.sin(a)*12.6,y+math.cos(a)*12.6,bw-4.4),(.45,1.5 if i%3==0 else .8,.2),dk,0).rotation_euler=(0,a,0)
        cube((x,y+4.5,bw-4.8),(.55,5.5,.25),dk,.1); cube((x+3.8,y-1.5,bw-4.8),(4.4,.6,.25),dk,.1,-.37); ball((x,y,bw-5),1.1,mat('cc','#D8423D',.4))
    elif k=='frame':
        w=w or 60; h=w*.8; fr=wood('fr','#8A5A33',(3,3,3)); 
        for sx in(-1,1): cube((x+sx*w/2,y,bw-1.6),(2.2,h/2+2.2,1.8),fr,.5)
        for sy in(-1,1): cube((x,y+sy*h/2,bw-1.8),(w/2+2.4,2.2,1.9),fr,.5)
        cube((x,y,bw-.4),(w/2,h/2,.4),mat('mt','#FAF7EE',.8),0); iw,ih=w*.38,h*.36
        cube((x,y,bw-.9),(iw,ih,.2),mat('sk','#A9D3E8',.8),0); ball((x+iw*.5,y+ih*.45,bw-1),iw*.16,mat('sn','#FFD36B',.7),(1,1,.05))
        for q,(mx,mw,mh,c) in enumerate(((-.45,.75,1.05,'#6E93A8'),(.4,.8,.75,'#87AD8C'))):
            mesh('mo',[P(x+iw*max(-1,mx-mw),y-ih,bw-1.2-q*.1),P(x+iw*min(1,mx+mw),y-ih,bw-1.2-q*.1),P(x+iw*mx,y-ih+ih*mh*1.3,bw-1.2-q*.1)],[(0,1,2)],mat('mo'+str(q),c,.8))
    elif k=='poster':
        w=w or 70; h=w*1.25; cube((x,y,bw-.2),(w/2,h/2,.15),mat('po',{3:'#F2B8C6',8:'#F6C445',10:'#2D3142'}.get(n,'#FCE3EC'),.55),.05); ink=mat('pi',{10:'#F25C54'}.get(n,'#2B2F4A'),.6); T=d.get('text','').split(' ')
        for i,t in enumerate(T): text(t,(x,y+(len(T)-1)*w*.15-i*w*.3+(w*.12),bw-.5),w*.36 if len(t)<5 else w*.27,ink)
        torus((x,y-h*.27,bw-.6),w*.13,w*.025,ink,False); cyl((x,y-h*.27,bw-.3),(x,y-h*.27,bw-.8),w*.045,ink)
        for sx in(-1,1): ball((x+sx*(w/2-3),y+h/2-3,bw-.8),1.2,mat('pin','#D8423D',.3))
    elif k=='plant':
        z=d.get('z',back-40); lathe([(0,0),(12,0),(13,1),(16.5,27),(18,27),(18,31),(16,31),(15,27),(0,26)],(x,0,z),mat('pot','#C96F42',.75,bump=(40,.1))); cyl((x,24,z),(x,27.5,z),15,mat('soil','#3C2A1E',1)); 
        gs=[mat('g'+str(i),c,.45,spec=.5) for i,c in enumerate(('#3F8F4F','#2F7A45','#5AA85C'))]
        for i in range(26):
            a=i*2.4+rn.random(); r0=rn.uniform(16,34); hh=rn.uniform(34,78); leaf(P(x,28,z),P(x+math.cos(a)*r0,28+hh,z+math.sin(a)*r0),rn.uniform(4,6.5),gs[i%3])
    elif k=='lamp':
        z=d.get('z',back-40); mt=mat('lm','#2F3440',.35,.6); cyl((x,0,z),(x,2,z),14,mt,bev=.6); cyl((x,2,z),(x,140,z),1.1,mt); sh=D.materials.new('ls'); sh.use_nodes=True; b=sh.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin('#FFE9B8'),1); b.inputs['Emission Color'].default_value=(1,.72,.36,1); b.inputs['Emission Strength'].default_value=1.1
        lathe([(16,0),(10.5,26)],(x,139,z),sh); pl=D.lights.new('b','POINT'); pl.energy=6; pl.color=(1,.75,.45); pl.shadow_soft_size=.05; po=D.objects.new('b',pl); bpy.context.collection.objects.link(po); po.location=P(x,172,z)
    elif k=='rug':
        z=d.get('z',back/2); w=w or 120
        for i,(f,c) in enumerate(((1,'#D9708F'),(.82,'#F3E3D3'),(.7,'#E39BB0'),(.36,'#F3E3D3'),(.26,'#D9708F'))): cyl((x,0,z),(x,1.2+i*.12,z),w*f,mat('ru'+str(i),c,1,bump=(160,.8)),bev=.3,v=96)
# ---- the things in the game
steel=mat('steel','#AEB6BF',.32,.9,bump=(9,.05)); dark=mat('dark','#2A2C33',.5); brass=mat('br','#C9A25B',.3,.9)
def make(b):
    c,h=b['c'],b['half']; c=(c['x'],c['y'],c['z']); h=(h['x'],h['y'],h['z']); t=b.get('tilt') or 0; k=b['kind']; x,y,z=c; fz=z-h[2]
    if k=='box':
        cb=mat('cb','#C08F58',.85,bump=(28,.12),var=.09,vscale=4); cube(c,h,cb,.7); tp=mat('tp','#D9B98A',.25,coat=.5); cube((x,y+h[1]+.05,z),(4.5,.12,h[2]+.1),tp,0); cube((x,y+h[1]*.72,fz-.05),(4.5,h[1]*.28,.12),tp,0); cube((x,y+h[1]+.02,z),(h[0]*.995,.1,.25),mat('sl','#5E4022',1),0)
        lbl=mat('lb','#8E2A22',.8); w=len(b.get('label','')); text(b.get('label',''),(x,y-h[1]*.1,fz-.15),min(34,h[0]*2.6/max(4,w)*1.15),lbl,.03)
        for i in(-1,1): 
            ax,ay=x+h[0]*.8,y-h[1]*.55; cube((ax+i*3.2-0,ay,fz-.12),(.9,6,.1),lbl,0); o=mesh('ar',[P(ax+i*3.2-3,ay+5,fz-.25),P(ax+i*3.2+3,ay+5,fz-.25),P(ax+i*3.2,ay+10,fz-.25)],[(0,1,2)],lbl)
    elif k=='books':
        cs=['#B5483A','#3F7F6E','#D9A441','#3E5C8A','#8A4F7D','#C96F42','#EFE6D2']; yy=y-h[1]; i=0; pg=mat('pg','#EFE7D2',.9,bump=(200,.4))
        while yy<y+h[1]-3:
            th=min([11,8,13,9.5,12][i%5],y+h[1]-yy); 
            if y+h[1]-(yy+th)<4: th=y+h[1]-yy
            sh=(i*37%5)*.6; hx=h[0]-sh; ox=(i%3-1)*sh*.6; cv=mat('bk'+str(i),cs[i%7],.45,coat=.2); cube((x+ox,yy+.5,z),(hx,.5,h[2]),cv,.2); cube((x+ox,yy+th-.5,z),(hx,.5,h[2]),cv,.2); cube((x+ox,yy+th/2,fz+.7),(hx,th/2,.7),cv,.5); cube((x+ox,yy+th/2,z+.5),(hx-1.2,th/2-.8,h[2]-1.4),pg,0)
            if th>8: cube((x+ox-hx*.1,yy+th/2,fz-.1),(hx*.5,.7,.1),mat('gd'+str(i),'#F0DFA8',.4),0)
            yy+=th; i+=1
    elif k=='shelf':
        blue=bool(b.get('move')); m=wood('sh'+b['id'],b['color'] if not blue else '#5E9CCB',(.8,4,4) ,None,.4,.3 if blue else .5); cube(c,h,m,.8,t)
        if not blue:
            for u in(-.7,.7):
                bx=x+math.cos(t)*u*h[0]; by=y+math.sin(t)*u*h[0]-h[1]; bk=mat('bk_','#2F3440',.4,.7); cube((bx,by-.5,z+2),(1.4,.5,h[2]-3),bk,.2); cube((bx,by-11,back-1),(1.4,11,.6),bk,.2); cyl((bx,by-20,back-1),(bx,by-1,z-h[2]*.5),.8,bk)
        else:
            for u in(-.9,.9):
                for w_ in(-.8,.8): cyl((x+u*h[0],y,z+w_*h[2]),(x+u*h[0],y+190,z+w_*h[2]),.35,dark,v=12); ball((x+u*h[0],y+h[1]+.6,z+w_*h[2]),1.3,brass)
    elif k=='cushion':
        cl=mat('cu','#E0578E',.95,bump=(260,.5),var=.05); cl.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.5
        bpy.ops.mesh.primitive_cube_add(size=2,location=P(*c)); o=bpy.context.object; o.scale=(h[0]/100,h[2]/100,h[1]/100); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); bv=o.modifiers.new('b','BEVEL'); bv.width=.085; bv.segments=6; finish(o,cl)
        for sy in(-.55,.55): pass
        for u in(-.5,0,.5):
            for w_ in(-.4,.4): ball((x+u*h[0],y+h[1]+.1,z+w_*h[2]),2.3,mat('bt','#B23A6C',.6),(1,.4,1))
        cube((x,y,z),(h[0]+.35,.55,h[2]+.35),mat('pp','#F7A8C6',.8),.5)
    elif k=='cabinet' and b['id']=='fridge':
        w_=mat('fw','#E9EDF0',.28,coat=.5); cube(c,h,w_,2.2,seg=5); sp=y+h[1]*.35; cube((x,sp,fz-.05),(h[0]-.5,.5,.3),dark,0); 
        for a0,a1 in((sp+7,sp+30),(sp-42,sp-7)): cyl((x+h[0]*.74,a0,fz-4),(x+h[0]*.74,a1,fz-4),1.1,steel); [cyl((x+h[0]*.74,q,fz),(x+h[0]*.74,q,fz-4),.8,steel) for q in(a0+2,a1-2)]
        for mx,my,cc in((-.4,.7,'#D8423D'),(-.15,.62,'#F4C542'),(-.3,.5,'#3FAE7A')): cyl((x+h[0]*mx,y+h[1]*my,fz),(x+h[0]*mx,y+h[1]*my,fz-1),2.4,mat('mg'+cc,cc,.35),bev=.3)
        cube((x-h[0]*.35,y+h[1]*.05,fz-.2),(9,11,.1),mat('nt','#FFF3B0',.8),0,.05)
    elif k=='cabinet':
        m=wood('cab','#A56E3F',(.9,4,4),None,.4,.5); cube(c,h,m,.8); m2=wood('cab2','#B57B49',(4,4,.9),None,.4,.45)
        for sx in(-1,1): cube((x+sx*h[0]*.49,y-1,fz-.8),(h[0]*.465,h[1]-5,.9),m2,.6); cube((x+sx*h[0]*.49,y-1,fz-1.9),(h[0]*.33,h[1]-13,.4),m,.5); ball((x+sx*h[0]*.12,y+4,fz-4),2.1,brass)
        cube((x,y+h[1]-1,z),(h[0]+1,1.4,h[2]+1),m,.6)
    elif k=='sign':
        cube(c,h,mat('sg','#F7C832',.4,coat=.3),1); cube((x,y,fz-.1),(h[0]-3,h[1]-3,.15),mat('sg2','#D8342E',.45),.3); text(b['label'],(x,y-1,fz-.6),34,mat('sgt','#FFF7DC',.5),0,.4)
        for u in(-.8,.8): cyl((x+u*h[0],y+h[1],z),(x+u*h[0],wh,z),.35,dark,v=12)
    elif k=='board':
        cube((x,y+h[1]-1.4,z),(h[0],1.4,h[2]*.62),mat('sk8','#D9573C',.45,coat=.4),1.2,seg=4); 
        for u in(-.62,.62):
            cyl((x+u*h[0],3.2,z-h[2]*.55),(x+u*h[0],3.2,z+h[2]*.55),1,steel)
            for w_ in(-.5,.5): cyl((x+u*h[0],3.2,z+w_*h[2]-2),(x+u*h[0],3.2,z+w_*h[2]+2),3.2,mat('wh','#F3EFE2',.4),bev=.6)
B=L['bin']
def binhalf(front):
    r,h=B['r'],B['h']; rb=r*.82; c=(B['x'],B['baseY'],B['z']); a=(math.pi,2*math.pi) if front else (0,math.pi)
    rad=lambda y:rb+(r-rb)*y/h
    ys=np.linspace(0,h,24); prof=[(rad(y)+.2,y) for y in ys]+[(rad(y)-.5,y) for y in ys[::-1]]
    ribs=lambda ang,y:(.55*max(0,math.cos(ang*28))**2 if 5<y<h-5 else 0)
    lathe(prof,c,steel,*a,N=220,mod=ribs)
    for y,rr in((h,1.35),(h-5,.5),(2.2,.8)):
        K=14; tube=[(rad(y)+math.cos(q)*rr,y+math.sin(q)*rr) for q in np.linspace(0,2*math.pi,K+1)]; lathe(tube,c,steel,*a,N=96)
    if not front: o=cyl((c[0],c[1]+.6,c[2]),(c[0],c[1]+1.2,c[2]),rb-.3,dark)
for b in L['boxes']: grab('box_'+b['id'],lambda:make(b))
grab('binBack',lambda:binhalf(False)); grab('binFront',lambda:binhalf(True))
moving={'box_'+b['id'] for b in L['boxes'] if b.get('move')}
# ---- camera
c=D.cameras.new('c'); co=D.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=P(0,150,0); co.rotation_euler=(math.pi/2,0,0); c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*F0/W; c.shift_y=-(H/2-HOR)/W; c.clip_start=.05; s.camera=co
only=sys.argv[4].split(',') if len(sys.argv)>4 else None
allo=[o for o in D.objects if o.type in('MESH','FONT')]; ingroup={o:g for g,os_ in groups.items() for o in os_}
def show(f):
    for o in allo: o.visible_camera=f(o) and 'gobo' not in o
from PIL import Image
if not only or 'bg' in only:
    for o in allo: o.hide_render=ingroup.get(o) in ('binBack','binFront') or ingroup.get(o) in moving
    show(lambda o:True); render(f'{OUT}room{n}_bg.png')
    for o in allo: o.hide_render=False
man=json.load(open(f'{OUT}room{n}.json')) if only else {}
s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
for g,os_ in groups.items():
    if only and g not in only: continue
    # the bin and other moving things must not leave their shadow on something that stays put
    for o in allo: o.hide_render=g.startswith('box_') and g not in moving and ingroup.get(o)!=g and (ingroup.get(o) in moving or ingroup.get(o) in('binBack','binFront'))
    show(lambda o:ingroup.get(o)==g); xs=[];ys=[]; bpy.context.view_layer.update()
    for o in os_:
        for q in o.bound_box:
            v=o.matrix_world@Vector(q); xs.append(W/2+F0*v.x/v.y); ys.append(HOR+F0*(1.5-v.z)/v.y)
    x0,x1=max(0,int(min(xs))-6),min(W,int(max(xs))+7); y0,y1=max(0,int(min(ys))-6),min(H,int(max(ys))+7)
    if g=='box_lift': y0=max(0,int(HOR-F0*(260+60-150)/420))
    s.render.use_border=True; s.render.use_crop_to_border=True; s.render.border_min_x=x0/W; s.render.border_max_x=x1/W; s.render.border_min_y=1-y1/H; s.render.border_max_y=1-y0/H
    render(f'{OUT}room{n}_{g}.png'); iw,ih=Image.open(f'{OUT}room{n}_{g}.png').size; man[g]=[(x0-W/2)/F0,(y0-HOR)/F0,iw/F0,ih/F0]
json.dump(man,open(f'{OUT}room{n}.json','w'))
