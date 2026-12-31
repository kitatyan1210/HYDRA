"""Blender Python 4.3. Import the approved HYDRA art, build missing structures, bake a common mesh stream."""
import bpy as b, math, random, struct
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
art=root/'Assets/Resources'
random.seed(33)
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(root/'Tools/Source/district-seven.glb'))
parts={}
for ob in b.context.scene.objects:
    if ob.type!='MESH':continue
    ob.data.calc_loop_triangles()
    for f in ob.data.loop_triangles:
        m=ob.data.materials[f.material_index]
        sh=m.node_tree.nodes.get('Principled BSDF')
        rgb=sh.inputs['Base Color'].default_value
        color=tuple(int(255*min(1,v)**.455) for v in rgb[:3])+(255 if m.name in ('Core','Optic') else 120,)
        tri=[]
        for i in f.vertices:
            v=ob.data.vertices[i]
            x,y,z=ob.matrix_world@v.co
            nx,ny,nz=ob.matrix_world.to_3x3()@(v.normal if f.use_smooth else f.normal)
            tri.append(((x,z,-y),(nx,nz,-ny)))
        name=ob.name
        if name=='Mantle':
            x,y,z=map(lambda k:sum(p[0][k] for p in tri)/3,range(3))
            if abs(x)>8 and y<13:name='claw'+str(int(x>0))
            elif y<5.6:name='foot'+str(int(x>0))
        parts.setdefault(name,[]).append((tri,color))
iron=(54,68,86,140);metal=(113,133,153,160);ice=(63,214,255,255);fire=(255,132,42,255);stone=(57,61,72,50)
def face(group,a,b,c,col):
    n=tuple((Vector(b)-Vector(a)).cross(Vector(c)-Vector(a)).normalized())
    parts.setdefault(group,[]).append(([(a,n),(b,n),(c,n)],col))
def loft(group,rings,col,sides=8):
    pts=[]
    for x,y,z,w,d in rings:
        pts.append([(x+w*math.cos(2*math.pi*(k+.5)/sides),y,z+d*math.sin(2*math.pi*(k+.5)/sides)) for k in range(sides)])
    for a,b in zip(pts,pts[1:]):
        for k in range(sides):
            face(group,a[k-1],b[k-1],b[k],col);face(group,a[k-1],b[k],a[k],col)
    for k in range(2,sides):
        face(group,pts[0][0],pts[0][k-1],pts[0][k],col)
        face(group,pts[-1][0],pts[-1][k],pts[-1][k-1],col)
def box(g,x,y,z,w,h,d,c):
    loft(g,[(x,y-h/2,z,w*.7071,d*.7071),(x,y+h/2,z,w*.7071,d*.7071)],c,4)
loft('chest',[(0,-.8,0,.81,.6),(0,-.29,0,.68,.58),(0,.45,0,1.13,.74),(0,1.14,0,1.34,.79),(0,1.5,0,.8,.53)],iron)
loft('head',[(0,1.25,0,.31,.31),(0,1.78,0,.6,.5),(0,2.17,0,.45,.45)],iron)
for s in [-1,1]:
    side='left' if s<0 else 'right'
    arm=side+'Arm';leg=side+'Leg'
    box(side+'Mantle',s*1.62,1.1,0,1.24,.8,1.41,iron)
    loft(arm,[(s*1.61,-.71,-.29,.52,.88),(s*1.68,-.11,-.31,.53,.94),(s*1.56,.38,0,.31,.33),(s*1.56,1.21,0,.4,.42)],iron)
    box(arm,s*1.62,-.25,-1.37,.63,.6,1.8,iron)
    box(arm,s*1.62,-.25,-2.285,.41,.22,.06,ice)
    loft(side+'Thigh',[(s*.72,-1.87,0,.32,.39),(s*.68,-.88,0,.47,.49),(s*.56,-.4,0,.4,.4)],iron)
    loft(leg,[(s*.82,-3.12,-.14,.52,.94),(s*.81,-2.81,-.12,.57,.88),(s*.74,-2.31,0,.5,.6),(s*.72,-1.52,0,.35,.39)],iron)
    for j in [-1,1]:
        x=s*.74+j*.13
        loft(leg,[(x,-2.21,.57,.078,.078),(x,-1.55,.46,.066,.066)],metal)
    x=s*.62
    loft('engine',[(x,-.58,1.62,.33,.33),(x,.43,1.09,.49,.53),(x,1.61,1.02,.45,.56)],iron)
    for k in range(4):
        r=.39-k*.016
        loft('engine',[(x,-.61+k*.1,1.71-k*.04,r,r),(x,-.56+k*.1,1.69-k*.04,r,r)],metal)
    box('engine',x,-.61,1.77,.46,.09,.53,ice)
    box('engine',x+s*.48,1.28,1.45,.073,.88,.11,ice)
    for j in range(5):
        x=s*(3+2*j);y=18.2-j*.64
        loft('Mantle',[(x,y-3,0,2.2,2.3),(x,y,0,1.64,1.57),(x+s*2.8,y+5-j*.4,-2,.06,.06)],stone,6)
        loft('Mantle',[(s*(1.4+j*.38),13-j*.95,4,.28,.53),(s*(4.1+j*.31),14-j,3.51,3.27,1.33),(s*(6.8+j*.27),16-j,2,.09,.15)],stone,7)
        loft('jaw',[(s*(.32+j*.46),14,8,.28,.26),(s*(.32+j*.46),15.22,8.4,.04,.04)],metal,5)
    for j in range(3):
        x=s*(11.3+j*1.66)
        loft('claw'+str(int(s>0)),[(x,.24,7.13,.05,.05),(x,2.24,5.47,.93,.99),(x,3.72,5,.75,.72)],stone,6)
    loft('Mantle',[(s*1.35,16.46,8.36,.11,.15),(s*1.6,16.79,8.25,.99,.19),(s*2.43,17.3,8.17,.09,.07)],ice)
loft('jaw',[(0,13.15,5.9,1.73,1.74),(0,14.12,6.43,2.77,2.61),(0,14.75,6.4,2.48,2.21)],stone)
loft('Mantle',[(0,10,4.91,.13,.12),(0,12,4.99,1.45,.62),(0,13.77,4.7,.08,.12)],ice)
# Three distinct facade grids in normalized lot coordinates. Keep each tower a single draw.
for style in range(3):
    g='tower'+str(style)
    box(g,0,.5,0,.95,1,.95,(33,47,64,65))
    for i in range(12):
        for s in [-1,1]:
            for k in range(6):
                x=(k-2.5)*.152
                c=random.choice([(44,59,75,66),(25,37,52,60),(68,84,98,66),fire if random.random()<.11 else (22,28,40,44)])
                if random.random()>.16:
                    box(g,x,(i+.5)/12,s*.477,.128,.054,.017,c)
                    box(g,s*.477,(i+.5)/12,x,.017,.054,.128,c)
        if i%(style+1)==0:box(g,0,i/12,0,1,.012,1,stone)
    for s in [-1,1]:
        for k in range(style+2):
            box(g,s*.49,.5,k/(style+1)*.92-.46,.041,1,.041,metal)
    box(g,0,1,0,1,.014,1,iron)
    box(g,.19,1.03,-.22,.3,.065,.28,stone)
    box(g,.19,1.1,-.22,.015,.116,.015,metal)
    box(g,.19,1.16,-.22,.032,.01,.032,fire)
# Charred fragments sit at the perimeter of the traffic lanes.
for i in range(140):
    x=random.choice([-1,1])*random.uniform(7.4,11.1)
    z=random.uniform(-68,68)
    w=random.uniform(.11,.8)
    loft('Debris',[(x,-.02,z,w,w*.7),(x+.14,w*.41,z,w*.81,w*.51),(x-.14,w*.71,z,.12,.11)],stone,5)
for j in range(8):
    a=j*math.pi/4
    x=1.38*math.cos(a)
    y=12+1.67*math.sin(a)
    loft('CoreGuard',[(x*.73,y-.94,5.25,.08,.1),(x,y,5.45,.64,.74),(x*1.21,y+.77,5.51,.1,.3)],stone,6)
box('Road',0,-.12,0,340,.19,340,(52,62,76,70))
for s in [-1,1]:
    for i in range(3):
        x=s*(3.1+i*1.44)
        loft('foot'+str(int(s>0)),[(x,.04,4.77,.29,.49),(x,.58,3.6,.76,1.64),(x,1.66,2.81,.54,1.09)],stone)
    for i in range(9):
        x=s*(1.22+i*.33)
        loft('CoreGuard',[(x,10+i*.17,4.82,.06,.15),(x,12.4+i*.2,5.1,.51,.56),(x,13+i*.34,4.2,.09,.21)],iron)
exec((root/'Tools/Foundry.py').read_text(encoding='utf-8-sig'))
with (art/'District.bytes').open('wb') as file:
    for name,faces in parts.items():
        if name=='MantleFar':continue
        file.write(bytes([len(name)])+name.encode()+struct.pack('<I',len(faces)*3))
        for tri,col in faces:
            for v,n in tri:file.write(struct.pack('<6f4B',*v,*n,*col))
print([(k,len(v)) for k,v in parts.items()])
