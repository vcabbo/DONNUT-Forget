import bpy,numpy as np,math,os
APP=os.path.abspath(os.path.join(os.path.dirname(__file__),"..",".."))  # the app folder
def reset(W,H,samples=48,transparent=False,look='AgX - Medium High Contrast',exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
    s.render.engine='CYCLES'; s.render.resolution_x=W; s.render.resolution_y=H; s.render.resolution_percentage=100
    s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=6; s.cycles.use_adaptive_sampling=True
    s.render.film_transparent=transparent; s.view_settings.view_transform='AgX'; s.view_settings.look=look; s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
    return s
def world(col,strength):
    b=bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=strength
def lin(hexs):
    h=hexs.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def area(loc,target,size,power,col=(1,1,1)):
    from mathutils import Vector
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def mesh(name,v,f,mat=None,smooth=False,uv=None):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]); m.update()
    if uv is not None:
        L=m.uv_layers.new(name='uv'); li=np.zeros(len(m.loops),dtype=np.int32); m.loops.foreach_get('vertex_index',li); L.data.foreach_set('uv',np.asarray(uv,dtype=np.float32)[li].ravel())
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    if mat: m.materials.append(mat)
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    return o
def render(path):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def grid_faces(NX,NY):
    i=np.arange((NX+1)*(NY+1)).reshape(NY+1,NX+1); a=i[:-1,:-1].ravel();b=i[:-1,1:].ravel();c=i[1:,1:].ravel();d=i[1:,:-1].ravel(); return np.stack([a,d,c,b],1)
