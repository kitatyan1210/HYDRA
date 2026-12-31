"""Executed by Bake.py in Blender 4.3. Y up, +Z is the aft face of AEGIS."""
import bmesh
from math import sin,cos,pi
from mathutils import Euler
rng=random.Random(319)
dark=(31,36,42,132);steel=(128,133,132,185);chalk=(203,197,174,105)
red=(180,65,31,106);blue=(43,165,207,255);brass=(188,134,70,154)
# Cache beveled machined blanks, preserving flat landings between chamfers.
blanks={}
def panel(g,p,d,c,bevel=.02,rot=(0,0,0)):
    key=(d,bevel)
    if key not in blanks:
        bm=bmesh.new()
        bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:v.co=Vector([a*k for a,k in zip(v.co,d)])
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(min(d)*.36,bevel),segments=1,affect='EDGES')
        bmesh.ops.triangulate(bm,faces=list(bm.faces))
        blanks[key]=[[v.co.copy() for v in f.verts] for f in bm.faces]
        bm.free()
    m=Euler(rot).to_matrix();o=Vector(p)
    for t in blanks[key]:face(g,*(tuple(o+m@v) for v in t),c)
def tube(g,p,q,r,t,c,n=10):
    a=Vector(p);e=Vector(q);axis=(e-a).normalized()
    u=axis.orthogonal().normalized();v=axis.cross(u)
    ring=[u*cos(2*pi*k/n)+v*sin(2*pi*k/n) for k in range(n)]
    for i,h in enumerate(ring):
        j=ring[i-1]
        A,B,C,D=[tuple(x) for x in (a+r*j,a+r*h,e+t*h,e+t*j)]
        face(g,A,B,C,c);face(g,C,D,A,c)
        face(g,tuple(a),B,A,c);face(g,tuple(e),D,C,c)
for s,side in [(-1,'left'),(1,'right')]:
    x=s*.62
    # twin vectoring turbines, concentric throat and variable nozzle petals
    g='engine'
    def jet(z):return Vector((x,.12-(z-1.68)*.64,z))
    for z,r,t,c in [(1.56,.42,.51,dark),(1.88,.52,.52,steel),(1.94,.49,.47,dark),(2.03,.45,.49,brass),(2.08,.457,.46,dark),(2.14,.34,.33,blue),(2.17,.28,.26,dark),(2.20,.15,.08,steel)]:
        tube(g,jet(z),jet(z+(.34 if z==1.56 else .06)),r,t,c,32)
    for k in range(16):
        a=k*pi/8;u=Vector((cos(a),.842*sin(a),.54*sin(a)))
        tube(g,jet(1.94)+u*.48,jet(2.31)+u*.52,.082,.065,steel if k%2 else iron,6)
        tube(g,jet(2.18)+u*.12,jet(2.197)+Vector((cos(a+.32),.842*sin(a+.32),.54*sin(a+.32)))*.27,.019,.011,steel,5)
    panel(g,(x,1.14,1.69),(.95,1.36,.32),chalk,.105)
    panel(g,(x,1.11,1.86),(.74,.82,.055),dark)
    for i in range(7):panel(g,(x, .78+i*.109,1.915),(.68,.046,.125),steel,.01,(-.28,0,0))
    panel(g,(x,1.645,1.856),(.77,.115,.048),red)
    for j in (-1,1):
        for y in (.59,1.62):
            tube(g,(x+j*.39,y,1.81),(x+j*.39,y,1.87),.038,.032,dark,6)
        tube(g,(x+j*.49,.4,1.63),(x+j*.49,1.86,1.46),.056,.046,steel)
    # antenna masts, heat shields, hydraulic lines and exposed knee drives
    tube('head',(s*.38,1.86,.28),(s*.65,2.85,.51),.055,.016,dark)
    tube('head',(s*.62,2.72,.48),(s*.65,2.85,.51),.022,.018,red)
    g=side+'Mantle'
    panel(g,(s*1.84,1.22,1.16),(1.36,.74,.21),chalk,.08,(0,s*.09,-s*.16))
    panel(g,(s*2.23,1.16,1.245),(.22,.73,.045),red,.01,(0,s*.09,-s*.16))
    for i in range(3):panel(g,(s*(1.46+i*.16),1.28,1.302),(.085,.38,.042),dark,.01,(0,0,-s*.31))
    for j in (-1,1):
        for y in (.98,1.45):
            xx=s*(1.84+j*.55)
            tube(g,(xx,y-j*.09,1.18),(xx,y-j*.09,1.28-j*.05),.044,.038,steel,6)
    for g,x,y,z in [(side+'Leg',.8,-1.66,.51),(side+'Arm',1.69,.18,.63)]:
        for k in range(4):
            tube(g,(s*(x+.12*k),y,z),(s*(x+.12*k+.11),y,z),.24,.24,dark if k%2 else steel,16)
        for j in (-1,1):
            xx=s*x+j*.18
            tube(g,(xx,y+.22,z),(xx,y-.67,z+.31),.067,.067,steel)
            tube(g,(xx,y-.24,z+.16),(xx,y-.72,z+.34),.099,.088,brass)
        panel(g,(s*x,y-.86,z+.41),(.73,.52,.24),iron,.08)
        for k in range(3):panel(g,(s*x,y-.74-k*.105,z+.54),(.54,.055,.062),steel,.01)
    for j in range(5):
        panel('chest',(s*.26,-.28+j*.18,.84),(.47,.134,.27),steel,.035)
    for j in range(3):
        tube(side+'Arm',(s*(2.02+j*.085),-.22,-1.2),(s*(2.02+j*.085),-.22,-2.64),.071,.064,steel,8)
    panel(side+'Thigh',(s*.74,-1.06,.63),(.66,.63,.19),chalk,.06,(.13,0,0))
    panel(side+'Thigh',(s*.74,-1.15,.75),(.62,.085,.04),red)
# Asymmetric basalt scutes built around a curved tendon. Unequal rings leave fractured lips.
def scute(g,p,q,w,d,c):
    a=Vector(p);b1=Vector(q);axis=(b1-a).normalized()
    u=axis.cross(Vector((0,0,1))).normalized();v=u.cross(axis)
    prev=None
    phase=rng.random()
    for h,r in [(0,.33),(.21,.89),(.55,1),(.84,.64),(1,.035)]:
        mid=a.lerp(b1,h)+v*(sin(pi*h)*d*.38)
        row=[]
        for i in range(9):
            theta=2*pi*i/9+phase+.25*h
            row.append(tuple(mid+(u*w*cos(theta)+v*d*sin(theta))*r*rng.uniform(.82,1.16)))
        if prev:
            for i in range(9):
                face(g,prev[i-1],prev[i],row[i],c);face(g,row[i],row[i-1],prev[i-1],c)
        prev=row
for s in [-1,1]:
    claw='claw'+str(int(s>0))
    for j in range(5):
        # bundled pectorals, deltoids and forearm flexors
        scute('Mantle',(s*(1.1+j*.46),9.8+j*.39,4.25),(s*(6.7+j*.53),14.7+j*.34,2.64),.79,.87,(97,66+j*3,59,26))
        scute(claw,(s*(9.9+j*.52),11.6,1.5),(s*(12+j*.55),3.5,4.3),.71,.92,(86,59+j*4,55,26))
    for j in range(7):
        x=2.8+1.48*j
        y=16.7-.43*j
        for k in range(3):
            scute('Mantle',(s*x,y-2-k*.92,2.52+k*.52),(s*(x+2.25),y+2.8-k*1.45,1.4+k*.94),1.08,.86,(89+j*3,85+j*3,78+j*3,46))
        scute(claw,(s*(11+j*.43),6.9-j*.53,3.48),(s*(12.8+j*.48),9.7-j*.56,3.8),.98,.78,(82,82,76,48))
    for j in range(5):
        scute('Mantle',(s*(.62+j*.39),16.98,7.96-j*.095),(s*(2.34+j*.54),18.84+j*.38,6.8-j*.46),.68,.64,(118,109,94,56))
        scute('jaw',(s*(.32+j*.43),13.6,8.21-j*.04),(s*(.4+j*.44),15.18+rng.random()*.58,8.9-j*.08),.28,.29,(189,170,136,54))
        scute('Mantle',(s*(.32+j*.46),16.42,8.15-j*.04),(s*(.46+j*.46),15.39-rng.random()*.4,8.86-j*.09),.28,.27,(168,149,117,54))
    for j in range(6):
        scute('Mantle',(s*1.8,13.7-j*.86,4.9),(s*5.1,15.1-j*.8,4.14),.61,.59,(103,96,85,60))
    tube('Mantle',(s*.84,16.59,8.52),(s*2.32,16.98,8.23),.13,.055,blue)
    for j in range(3):
        scute(claw,(s*(11.4+j*1.6),3.34,5),(s*(11.56+j*1.65),.16,7.98),.72,.7,(136,124,104,55))
# Ruined reinforced concrete. Actual open bays, stepped exposed decks and torn glass.
concrete=(121,116,106,66);glass=(51,71,78,90)
for style in range(3):
    g='tower'+str(style);parts[g]=[]
    box(g,0,.46,0,.53,.92,.53,(61,60,58,62))
    levels=10+style
    for i in range(levels):
        y=i/levels;h=1/levels
        loss=max(0,i-levels+4)*.095
        box(g,-loss*.5,y,0,1-loss,.008,1,concrete)
        for s in [-1,1]:
            for k in range(7):
                x=(k-3)*.137
                for axis in range(2):
                    def wall(x,y,z,w,t,d,c):
                        if axis:box(g,z,y,x,d,t,w,c)
                        else:box(g,x,y,z,w,t,d,c)
                    if (x if not axis else s*.47)>.5-loss:continue
                    damage=(k-2-style)**2+(i-levels+3)**2<5 or rng.random()<.075
                    if not damage or rng.random()<.33:
                        wall(x-.061,y+h*.51,s*.471,.013,h,.028,concrete)
                    if damage:
                        wall(x-.055,y+h*.15,s*.459,.003,h*.49,.004,metal)
                        continue
                    wall(x,y+h*.19,s*.469,.135,h*.32,.03,concrete if style!=1 else iron)
                    if rng.random()<.24:
                        a=[(x-.057,y+h*.35,s*.47),(x+.056,y+h*.37,s*.47),(x-.046,y+h*rng.uniform(.47,.94),s*.47)]
                        face(g,*[(z,y,x) if axis else (x,y,z) for x,y,z in a],glass)
                    else:
                        wall(x,y+h*.65,s*.464,.119,h*.59,.009,rng.choice([glass,dark,iron,(77,89,90,82),fire if rng.random()<.09 else dark]))
    for i in range(15):
        x=rng.uniform(-.48,.17);z=rng.uniform(-.46,.46)
        tube(g,(x,.91,z),(x+.025,.97+rng.random()*.084,z),.004,.003,metal,5)
    box(g,-.19,.958,-.18,.27,.097,.22,concrete)
    for k in range(3):box(g,-.32+k*.11,1.026,-.15,.008,.105,.009,steel)
# Piled masonry, broken pavement, road paint and skeletal street lights.
for s in [-1,1]:
    for j in range(22):
        z=rng.uniform(-76,76);x=rng.uniform(7.9,11.6)
        for k in range(15):
            w=rng.uniform(.12,1.08)
            panel('Debris',(s*(x+rng.uniform(-1.43,1.43)),w*.22,z+rng.uniform(-2,2)),(w,.4*w,1.37*w),rng.choice([concrete,iron,stone]),.067,(rng.uniform(-.48,.48),j,k*.34))
    for j in range(-7,8):
        z=j*10
        box('Debris',s*3.37,-.018,z,.128,.01,4.6,(166,158,132,53))
        box('Debris',s*.14,-.019,z,.088,.008,9.96,(184,130,60,54))
        if j%2:continue
        x=s*8.45;dx=rng.uniform(-2,2)
        tube('Debris',(x,0,z),(x+dx,6,z),.105,.056,steel)
        tube('Debris',(x+dx,6,z),(x+dx-s*1.9,6.46,z),.06,.04,steel)
        box('Debris',x+dx-s*1.9,6.4,z,1,.13,.34,fire)
for j in range(78):
    x=rng.uniform(-8,8);z=rng.uniform(-65,65)
    for k in range(8):
        q=x+rng.uniform(-.68,.68);t=z+rng.uniform(.2,.86)
        tube('Debris',(x,-.024,z),(q,-.024,t),.033,.019,(18,19,22,35),4)
        x,z=q,t
exec((root/'Tools/Finish.py').read_text(encoding='utf-8-sig'))
# Save editable part meshes in native Blender coordinates with face paint.
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.save_version=0
for name,faces in parts.items():
    if name=='MantleFar':continue
    mesh=b.data.meshes.new(name)
    points={};polys=[]
    for tri,col in faces:
        polys.append([points.setdefault((x,-z,y),len(points)) for (x,y,z),n in tri])
    mesh.from_pydata(list(points),[],polys)
    paint=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='CORNER')
    import numpy as np
    rgba=np.repeat(np.array([col for tri,col in faces],dtype='f')/255,3,axis=0)
    paint.data.foreach_set('color_srgb',rgba.ravel())
    obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj)
    if name in ('Mantle','jaw','CoreGuard') or name.startswith(('foot','claw')):obj.location.x=25
    elif name.startswith('tower'):obj.location=(-15-16*int(name[-1]),0,0);obj.scale=(13,13,29)
    elif name in ('Road','Debris','PatrolCar'):obj.hide_set(True)
    else:obj.location.z=3.18
b.ops.wm.save_as_mainfile(filepath=str(root/'Tools/Source/Bay07.blend'),compress=True)
