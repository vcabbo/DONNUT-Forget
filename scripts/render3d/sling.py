import sys,json,os; sys.path.insert(0,'.')
from bl import *
from mathutils import Vector
n=int(sys.argv[1]); Q=float(sys.argv[2]); SP=int(sys.argv[3])
L=json.load(open('levels.json'))['sling'][n-1]; K=2.4*Q; X0,Y0,WW,HH=-110,-220,620,940; W,H=round(WW*K),round(HH*K)
OUT=os.getcwd()+'/out/'; FONT=APP+'/node_modules/@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'
SP=min(SP,24); s=reset(W,H,SP,False,'AgX - Medium High Contrast',.55); world((.8,.88,1),.35)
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

U=lambda y:690-y   # game y (down) -> height
WALL=55; DC=1600
WC=['#E9DFC6','#BFD8E2','#E8CDB0','#EFC6D2','#BFDCC6','#F0DCA0','#D2C6E6','#BCD3EA','#CDBFE6','#E6BFA2'][n-1]
wc=[x*.62 for x in lin(WC)]; wall=mat('wall',wc,.85,bump=(60,.12),var=.02,vscale=1.2)
tab=wood('tab',(.36,.19,.085),(.5,4,4),None,.35,.45,.35); trim=mat('trim','#F1EDE3',.45); panel=mat('panel',[x*.55+.35 for x in wc],.5)
cube((200,300,WALL+5),(700,700,5),wall,0); cube((200,-30,-2),(700,30,62),tab,1.2)
cube((200,95,WALL-1),(700,95,1),panel,0); cube((200,192,WALL-3),(700,4,3.6),trim,1.4); cube((200,7,WALL-2),(700,7,2.4),trim,.8)
for i in range(-14,30): cube((i*30,98,WALL-2),(.55,90,.35),mat('gr','#8d8d88',1),0)
# light: a sun patch with window bars, a soft sky
area(P(-250,620,-700),P(200,250,0),3.5,330,(1,.96,.9)); area(P(700,500,-600),P(200,200,0),4,90,(.8,.9,1))
sl=D.lights.new('sun','SPOT'); sl.energy=7000; sl.spot_size=.75; sl.color=(1,.84,.62); sl.shadow_soft_size=.05; so=D.objects.new('sun',sl); bpy.context.collection.objects.link(so)
sp_=P(-230,900,-620); tg=P(215,300,50); so.location=sp_; dr=(tg-sp_).normalized(); so.rotation_euler=dr.to_track_quat('-Z','Y').to_euler()
gm=mat('gobo','#000000',1); r_=dr.cross(Vector((0,0,1))).normalized(); u_=r_.cross(dr); ct=sp_+dr*2
def gq(x0,x1,y0,y1): o=mesh('g',[ct+r_*x+u_*y for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))],[(0,1,2,3)],gm); o['gobo']=1
gw,gh=.34,.6
gq(-3,-gw,-3,3); gq(gw,3,-3,3); gq(-gw,gw,gh,3); gq(-gw,gw,-3,-gh); gq(-.02,.02,-gh,gh); gq(-gw,gw,-.02,.02); gq(-gw,gw,-.32,-.29); gq(-gw,gw,.29,.32)
# ---- things
steel=mat('steel','#AEB6BF',.3,.9,bump=(9,.05)); dark=mat('dark','#2A2C33',.5); brass=mat('br','#C9A25B',.3,.9); chrome=mat('chr','#D9DDE2',.15,1)
oak=wood('oak','#BC8550',(1.2,4,4),None,.4,.45); oakv=wood('oakv','#BC8550',(4,4,1.2),None,.4,.45)
groups={}
def grab(name,fn):
    before=set(D.objects); fn(); groups[name]=[o for o in D.objects if o not in before]
def wallpiece(w):
    a,b=w['a'],w['b']; ax,ay,bx,by=a['x'],U(a['y']),b['x'],U(b['y']); mx,my=(ax+bx)/2,(ay+by)/2; ln=math.hypot(bx-ax,by-ay)/2; mv=w.get('move')
    if w.get('spin'):
        blue=mat('rod','#3F86C6',.3,coat=.6); wh=mat('rodw','#F4F1EA',.35,coat=.5)
        cyl((ax,ay,0),(bx,by,0),4.2,blue)
        for q in(ax,bx): ball((q,ay,0),5,mat('tip','#F4B63F',.35,coat=.5))
        for f in(-.55,.55): cyl((mx+f*ln-3,my,0),(mx+f*ln+3,my,0),4.5,wh)
        cyl((mx,my,-6),(mx,my,8),6,chrome,bev=1.2); 
    elif (w.get('bounce') or 0)>1:
        cube((mx,my+1.2,0),(ln+3,2.4,32),mat('pad','#E0487F',.55,bump=(200,.2)),2,seg=5); cube((mx,my+3.7,0),(ln-9,.15,24),mat('pad2','#F9B9CF',.6),0)
        for q in np.linspace(-ln+8,ln-8,9):
            V=[(mx+q+math.cos(t)*3.2,my-1-6.5*t/(5*math.pi),-26+math.sin(t)*3.2) for t in np.linspace(0,5*math.pi,40)]
            cu=D.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.006; sp=cu.splines.new('POLY'); sp.points.add(len(V)-1)
            for pp,v in zip(sp.points,V): pp.co=(*P(*v),1)
            o=D.objects.new('c',cu); bpy.context.collection.objects.link(o); cu.materials.append(chrome)
    elif abs(bx-ax)>abs(by-ay):
        z0,z1=(-38,WALL-1) if not mv else (-34,34); cube((mx,my,(z0+z1)/2),(ln+4,4,(z1-z0)/2),oak if not mv else wood('lift','#5E9CCB',(1.2,4,4),None,.4,.3),1.6,seg=5)
        if not mv and n!=9:
            for f in(-.7,.7): bk=mat('bk','#2F3440',.4,.7); cube((mx+f*ln,my-16,WALL-1.5),(1.6,13,1),bk,.4); cyl((mx+f*ln,my-27,WALL-2),(mx+f*ln,my-4,-14),1.1,bk)
        if mv:
            for f in(-.93,.93):
                for z in(-29,29): cyl((mx+f*ln,my,z),(mx+f*ln,my+1100,z),.7,dark,v=12); ball((mx+f*ln,my+4.6,z),2,brass)
    else:
        cube((mx,my,(WALL-38)/2),(4,ln-(2 if n==9 else -3),(WALL+37)/2),oakv,1.6,seg=5)
def bumper(b):
    x,y,r=b['c']['x'],U(b['c']['y']),b['r']; cyl((x,y,WALL),(x,y,6),r*.34,chrome); cyl((x,y,10),(x,y,-9),r*.86,mat('bc','#FFF6E2',.35,coat=.6),bev=2)
    torus((x,y,-1),r-4.2,4.2,mat('rub','#D8342E',.5,spec=.5),False); cyl((x,y,-8),(x,y,-12),r*.62,mat('bcap','#F6B32E',.25,coat=.8),bev=1.6); ball((x,y,-12),r*.2,mat('bn','#D8342E',.3,coat=.6),(1,1,.5))
B=L['bin']
def binhalf(front):
    r,rb,h=B['topW']/2,B['botW']/2,B['h']; c=(B['x'],U(B['floorY']),0); a=(math.pi,2*math.pi) if front else (0,math.pi); rad=lambda y:rb+(r-rb)*y/h
    ys=np.linspace(0,h,24); lathe([(rad(y)+.2,y) for y in ys]+[(rad(y)-.7,y) for y in ys[::-1]],c,steel,*a,N=220,mod=lambda ang,y:(.8*max(0,math.cos(ang*22))**2 if 9<y<h-10 else 0))
    for y,rr in((h,2.1),(h-9,.8),(4,1.3)): lathe([(rad(y)+math.cos(q)*rr,y+math.sin(q)*rr) for q in np.linspace(0,2*math.pi,15)],c,steel,*a,N=96)
    if not front: cyl((c[0],c[1]+1,c[2]),(c[0],c[1]+2,c[2]),rb-.5,dark)
def portal(p,col): 
    x,y,r=p['x'],U(p['y']),L['portals'][0]['r']; torus((x,y,2),r+1.5,3.4,mat('pc'+col,'#30343E',.3,.8),False); torus((x,y,-1.2),r,1.5,emit('pe'+col,col,9),False); l=area(P(x,y,-2),P(x,y,50),.4,7,lin(col))
# the slingshot: a real forked branch
br=wood('br','#7A4B28',(5,5,1.2),None,.7,.55,0); sx,sy=L['sling']['x'],U(L['sling']['y'])
def tube(pts,m):
    cu=D.curves.new('s','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.01; cu.bevel_resolution=8; cu.use_fill_caps=True; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for q,(x,y,z,r) in zip(sp.bezier_points,pts): q.co=P(x,y,z); q.radius=r; q.handle_left_type=q.handle_right_type='AUTO'
    o=D.objects.new('s',cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
tube([(sx,-1,8,6.2),(sx-.8,14,8,5),(sx,sy-26,8,5.2)],br); tube([(sx,sy-33,8,5),(sx-11,sy-20,8,4.3),(sx-15,sy-4,8,3.8),(sx-14.5,sy+11,8,3.6)],br); tube([(sx,sy-33,8,5),(sx+11,sy-20,8,4.3),(sx+15,sy-4,8,3.8),(sx+14.5,sy+11,8,3.6)],br)
for q in(-1,1): torus((sx+q*14.6,sy+6,8),3.4,1.1,mat('tie','#A52C28',.7)); torus((sx+q*14.6,sy+4,8),3.4,1.1,mat('tie','#A52C28',.7))
cyl((sx,0,8),(sx,2.4,8),17,wood('base','#8A5A33',(4,4,4)),bev=1)
for i,w in enumerate(L['walls']): 
    if w.get('move') or w.get('spin'): grab(f'wall{i}',lambda:wallpiece(w))
    else: wallpiece(w)
for i,b in enumerate(L['bumpers']):
    if b.get('move'): grab(f'bumper{i}',lambda:bumper(b))
    else: bumper(b)
for p in L['portals']: portal(p['a'],'#2E7BFF'); portal(p['b'],'#FF8A1E')
grab('binBack',lambda:binhalf(False)); grab('binFront',lambda:binhalf(True))
c=D.cameras.new('c'); co=D.objects.new('c',c); bpy.context.collection.objects.link(co); CX,CY=200,430; co.location=P(CX,U(CY),-DC); co.rotation_euler=(math.pi/2,0,0); c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*DC/WW; c.shift_y=(CY-(Y0+HH/2))/WW; c.clip_start=.5; c.clip_end=60; s.camera=co
allo=[o for o in D.objects if o.type in('MESH','FONT','CURVE')]; ingroup={o:g for g,os_ in groups.items() for o in os_}
def show(f):
    for o in allo: o.visible_camera=f(o) and 'gobo' not in o
from PIL import Image, ImageFilter
for o in allo: o.hide_render=o in ingroup
show(lambda o:True); bgf=f'{OUT}sling{n}_bg.png'
if len(sys.argv)>4: # 'table': only the strip with the table again
    top=round((686-Y0)*K); s.render.use_border=True; s.render.use_crop_to_border=True; s.render.border_min_x=0; s.render.border_max_x=1; s.render.border_min_y=0; s.render.border_max_y=1-top/H
    render(OUT+f'strip{n}.png'); a=Image.open(bgf); b=Image.open(OUT+f'strip{n}.png').convert('RGB'); a.paste(b,(0,a.height-b.height)); a.save(bgf); sys.exit()
render(bgf)
for o in allo: o.hide_render=False
man={}; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; bpy.context.view_layer.update()
for g,os_ in groups.items():
    show(lambda o:ingroup.get(o)==g); xs=[];ys=[]
    for o in os_:
        for q in o.bound_box: v=o.matrix_world@Vector(q); f=DC/100/(v.y+DC/100); xs.append(CX+(v.x*100-CX)*f); ys.append(CY-(v.z*100-U(CY))*f)
    x0,x1,y0,y1=max(X0,min(xs)-3),min(X0+WW,max(xs)+3),max(Y0-(0),min(ys)-3),min(Y0+HH,max(ys)+3)
    px0,px1,py0,py1=int((x0-X0)*K),int((x1-X0)*K),int((y0-Y0)*K),int((y1-Y0)*K)
    s.render.use_border=True; s.render.use_crop_to_border=True; s.render.border_min_x=px0/W; s.render.border_max_x=px1/W; s.render.border_min_y=1-py1/H; s.render.border_max_y=1-py0/H
    fn=f'{OUT}sling{n}_{g}.png'; render(fn); iw,ih=Image.open(fn).size; man[g]=[X0+px0/K,Y0+py0/K,iw/K,ih/K]
json.dump(man,open(f'{OUT}sling{n}.json','w'))
