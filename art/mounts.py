"""Bake the spinning weapons with Blender 4.3, Cycles CPU.
blender -b -t 4 -P art/mounts.py -- /path/to/output/ [atlas...]
Each weapon has 32 orientations in an 8 x 4 grid, plus a 7-socket base strip.
"""
import bpy, math, sys, os
from math import sin,cos,pi,tau,radians
from mathutils import Vector, Matrix

argv=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=int(os.getenv('SAMPLES','36'))
sc.cycles.use_denoising=False
sc.cycles.max_bounces=3
sc.cycles.use_adaptive_sampling=False
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Very High Contrast'
sc.world=bpy.data.worlds.new('Sky')
sc.world.color=(.34,.39,.55)
cam=bpy.data.cameras.new('Camera')
cam.type='ORTHO'
camera=bpy.data.objects.new('Camera',cam)
sc.collection.objects.link(camera)
sc.camera=camera
alt=radians(42)
eye=Vector((0,-cos(alt),sin(alt)))
camera.location=eye*1800
camera.rotation_euler=(pi/2-alt,0,0)
cam.clip_end=5000
def light(vec,power,tint,angle):
    data=bpy.data.lights.new('light','SUN')
    data.energy=power
    data.color=tint
    data.angle=radians(angle)
    obj=bpy.data.objects.new('light',data)
    sc.collection.objects.link(obj)
    obj.rotation_euler=Vector(vec).to_track_quat('Z','Y').to_euler()
light((-1,-1,1.75),4.1,(1,.84,.67),21)
light((.5,1,1),3.6,(1,.89,.63),18)
light((1,-.9,.2),1.9,(.65,.82,1),32)

def mat(color,metal=.0,gloss=.32,emit=0):
    m=bpy.data.materials.new(color)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    rgb=tuple((int(color[i:i+2],16)/255.)**2.2 for i in range(0,6,2))+(1.,)
    p['Base Color'].default_value=rgb
    p['Roughness'].default_value=gloss
    p['Metallic'].default_value=metal
    p['Emission Color'].default_value=rgb
    p['Emission Strength'].default_value=emit
    return m
gold=mat('ffb729',.78,.24)
brass=mat('b35b16',.74,.3)
lightGold=mat('ffdb58',.66,.25)
red=mat('c5220a',.28)
iron=mat('272537',.54,.28)
steel=mat('4a4c64',.65)
dark=mat('0c0c19',.45,.36)
core=mat('030305',.04)
walnut=mat('8c3d15')
oak=mat('ab5019')
planks=[mat(c) for c in ['893713','b1571b','80300e','9d4211']]
acid=mat('61d900',.36,.23,.11)
mint=mat('93f300',.31,.25,.27)
leaf=mat('308116',.38,.33)
fire=mat('ee2802',.37,.2,.46)
flame=mat('fd7801',.35,.25,.54)
ember=mat('952108',.4)
violet=mat('6631a2',.43)
plasma=mat('a03aff',.36,.23,1.6)
stud=mat('fffba5',.55)
gems=[red,fire,red,plasma,acid,acid,mint]
objects=[]
def finish(m,bevel=0,smooth=False):
    o=bpy.context.object
    o.data.materials.append(m)
    if bevel:
        mod=o.modifiers.new('edge','BEVEL')
        mod.width=bevel
        mod.segments=3
        mod.harden_normals=True
    if smooth:
        for face in o.data.polygons:face.use_smooth=True
    objects.append(o)
    return o
def cyl(p,r,h,m,axis='z',b=1,n=32,r2=None):
    rot={'x':(0,pi/2,0),'y':(-pi/2,0,0),'z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h,location=p,rotation=rot)
    return finish(m,b)
def cube(p,size,m,b=1,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot)
    o=finish(m,b)
    o.data.transform(Matrix.Diagonal((*size,1)))
    return o
def ball(p,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=r,location=p)
    return finish(m,0,True)
def hoop(p,r,w,m,axis='z'):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=32,minor_segments=10,location=p,rotation=(0,pi/2 if axis=='x' else 0,0))
    return finish(m,0,True)
def connect(a,b,r,m):
    d=Vector(b)-Vector(a)
    o=cyl((Vector(a)+Vector(b))*.5,r,d.length,m,n=12,b=.25)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def transform(start,mat):
    bpy.context.view_layer.update()
    for o in objects[start:]:
        o.matrix_world=mat@o.matrix_world

def base(i):
    cyl((0,0,13),38,25,walnut,b=2)
    for k in range(16):
        a=tau*k/16
        cube((36*cos(a),36*sin(a),15),(9,15,29),planks[k%4],1,(0,0,a))
    cyl((0,0,4),42,8,brass,b=1.3)
    cyl((0,0,7),42.2,4,gold,b=1)
    cyl((0,0,23),42,10,gold,b=2)
    cyl((0,0,30),36,12,iron,b=2)
    cyl((0,0,37),33,10,red if i<3 else violet if i==3 else leaf,b=2)
    cyl((0,0,43),35,7,brass,b=1)
    cyl((0,0,46),35,4,gold,b=1)
    for k in range(10):
        a=(k+.5)*tau/10
        ball((41*cos(a),41*sin(a),22),2.9,lightGold)
    cube((0,-42,21),(17,6,17),brass,1,(0,pi/4,0))
    cube((0,-45,21),(14,3,14),gold,1,(0,pi/4,0))
    cube((0,-47,21),(9,3,9),gems[i],.8,(0,pi/4,0))

def barrel(i,y,z,scale):
    start=len(objects)
    # Dark inset muzzle, stepped gold lip and flared cast body.
    cyl((4,0,0),22,64,iron,'x',3,r2=18)
    cyl((-8,0,0),23,9,steel,'x',1.5)
    cyl((23,0,0),19,5,brass,'x')
    cyl((-23,0,0),22,6,brass,'x')
    cyl((38,0,0),22,12,gold,'x',1.9,r2=23)
    cyl((44,0,0),17,2,dark,'x',.7)
    cyl((45,0,0),14,1,core,'x',.25)
    hoop((44,0,0),19.5,1.6,lightGold,'x')
    for k in range(10):
        a=tau*k/10
        ball((-8,22*cos(a),22*sin(a)),2.6,gold)
    if i==1:
        for k in range(9):
            a=tau*k/9
            for j in (-19,4,17):
                cube((j,21*cos(a),21*sin(a)),(14,4,4),fire,1,(a,.19,.44*(-1)**k))
        hoop((45,0,0),15,2.4,fire,'x')
        hoop((46,0,0),7,1.8,flame,'x')
        for x in (-18,-4,10):
            cyl((x,0,24),9,21,ember,n=6,r2=2).rotation_euler.y=-.45
            ball((x,0,22),6,flame)
    if i==3:
        hoop((45,0,0),13,2.2,plasma,'x')
        hoop((45,0,0),7,1,violet,'x')
        hoop((14,0,0),20,3,plasma,'x')
        for j in (-1,1):
            cube((-7,j*22,12),(39,6,13),gold,2,(0,.6,0))
    transform(start,Matrix.Translation((0,y,z))@Matrix.Scale(scale,4))

def cannon(i):
    cyl((0,0,-23),29,9,iron,b=2)
    for sign in (1,-1):
        m=violet if i==3 else red
        cube((0,24*sign,-10),(32,10,33),m,4)
        cyl((0,24*sign,2),16,10,m,'y',2)
        cyl((0,30*sign,0),9,6,brass,'y',2)
        cyl((0,34*sign,0),7,5,gold,'y',1,8)
    start=len(objects)
    if i==2:
        cyl((-10,0,0),24,38,iron,'x',2)
        for x in (-22,6):
            cyl((x,0,0),25,6,gold,'x')
        for y,z in ((-12,-6),(12,-6),(0,13)):
            barrel(i,y,z,.5)
            cyl((21,y,z),9,35,iron,'x')
            cyl((38,y,z),11,7,gold,'x')
            cyl((42,y,z),8,2,core,'x')
    else:
        barrel(i,0,0,1)
    transform(start,Matrix.Rotation(radians(-17),4,'Y'))

def bolt(y,z,w):
    cyl((-3,y,z),3.2,71,walnut,'x')
    for x in (22,-22):
        cyl((x,y,z),4.4,7,gold,'x')
    cyl((38,y,z),w,25,acid,'x',.6,5,0)
    cyl((32,y,z),w+.6,4,mint,'x',.4,5,w*.68)
def bow(i):
    cyl((0,0,-21),25,13,iron,b=2)
    cube((-2,0,-8),(54,32,22),walnut,3)
    for x in (-17,10):
        cube((x,0,-8),(6,34,24),gold,1)
    width=48 if i==5 else 42
    for sign in (-1,1):
        pts=[(17,0,0),(15,sign*21,0),(5,sign*(width-6),0),(-6,sign*width,0)]
        for n,(a,b) in enumerate(zip(pts,pts[1:])):
            connect(a,b,5.4,leaf if n==1 else gold)
            ball(b,5,gold)
        connect(pts[-1],(-29,0,4),1.55,stud)
        cube((-14,sign*15,1),(21,10,7),leaf,2,(0,-.25,-sign*.5))
    for y in ((-13,0,13) if i==6 else (0,)):
        bolt(y,6,7 if i==6 else 11)
    if i==5:
        cube((-12,0,12),(11,11,16),iron,2)
        cyl((-11,0,23),8,34,iron,'x')
        for x in (-25,3):
            cyl((x,0,23),10,6,gold,'x')
        cyl((7,0,23),8,2,acid,'x')
        ball((8,-3,26),2,mint)
    if i==4:
        ball((-18,-20,-7),10,acid)
        cyl((-18,-20,1),6,9,brass)
        cyl((-18,-20,7),5,6,oak)

def bake(name,sources,rows,cols,rotating):
    # Rasterize an orthographic atlas in one pass. Separate rows on world Y.
    bpy.context.view_layer.update()
    meshes=[]
    deps=bpy.context.evaluated_depsgraph_get()
    for o in sources:
        m=bpy.data.meshes.new_from_object(o.evaluated_get(deps))
        meshes.append((m,o.matrix_world.copy()))
    for o in sources:bpy.data.objects.remove(o,do_unlink=True)
    objects.clear()
    cells=[]
    for n in range(rows*cols):
        shift=Vector(((n%cols-(cols-1)/2)*160,((rows-1)/2-n//cols)*160/sin(alt),0))
        if not rotating:shift.z=-24
        tr=Matrix.Translation(shift)@Matrix.Rotation(-n*tau/(rows*cols) if rotating else 0,4,'Z')
        for j,(mesh,pose) in enumerate(meshes):
            if not rotating and not cuts[n]<=j<cuts[n+1]:continue
            item=bpy.data.objects.new('part',mesh)
            sc.collection.objects.link(item)
            item.matrix_world=tr@pose
            cells.append(item)
    cam.ortho_scale=160*cols
    sc.render.resolution_x=cols*192
    sc.render.resolution_y=rows*192
    sc.render.filepath=os.path.join(os.path.abspath(argv[0]),name+'.png')
    bpy.ops.render.render(write_still=True)
    for o in cells:bpy.data.objects.remove(o,do_unlink=True)
    for m,_ in meshes:bpy.data.meshes.remove(m)

for name in argv[1:] or ['mount'+str(i) for i in range(7)]+['bases']:
    if name=='bases':
        cuts=[0]
        for i in range(7):
            base(i)
            cuts.append(len(objects))
        bake(name,list(objects),1,7,False)
    else:
        i=int(name[-1])
        (cannon if i<4 else bow)(i)
        bake(name,list(objects),4,8,True)
