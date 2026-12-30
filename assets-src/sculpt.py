"""Run from the game root with Blender Python 4.3. Coordinates below use game axes."""
from pathlib import Path
import bpy as b
import bmesh, base64
from mathutils import Vector, noise
from math import sin, cos, pi
b.ops.wm.read_factory_settings(use_empty=True)
out=Path('public/models').resolve()
def mat(name,color,metal,rough):
    m=b.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    return m
steel=mat('Blue steel',(.135,.201,.28),.72,.32)
trim=mat('Ground edges',(.38,.44,.5),.84,.27)
dark=mat('Carbide',(.024,.036,.055),.62,.49)
gold=mat('Ochre',(.66,.21,.036),.46,.41)
rock=mat('Basalt',(.125,.15,.18),.13,.66)
def obj(name,verts,faces,material):
    mesh=b.data.meshes.new(name)
    mesh.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    o=b.data.objects.new(name,mesh)
    b.context.collection.objects.link(o)
    b.context.view_layer.objects.active=o
    return o
# Swept panel profiles with a recessed border, chamfered lips and creased centre.
def plate(name,x,y,z,w,h,d,s,material=steel,slope=0):
    profile=[(-.5,.32),(-.29,.5),(.28,.5),(.5,.18),(.43,-.32),(.13,-.5),(-.32,-.41),(-.5,-.24)]
    vs=[]
    for size,depth in [(1,0),(1,.68),(.92,.9),(.86,.91),(.84,.84),(.79,.99)]:
        for u,v in profile:
            vs.append((s*(x+size*(u*w+v*slope)),y+v*h*size,z+d*(depth-.33*abs(u)-.23*v)))
    faces=[tuple(range(8)),tuple(range(40,48))]
    for k in range(0,40,8):
        for i in range(8):
            j=(i+1)%8
            faces.append((k+i,k+j,k+j+8,k+i+8))
    o=obj(name,vs,faces,material)
    o.data.materials.append(trim)
    o.data.materials.append(dark)
    for i,f in enumerate(o.data.polygons):
        if 10<=i<18:f.material_index=1
        if 18<=i<34:f.material_index=2
    return o
def merge(parts,name):
    b.ops.object.select_all(action='DESELECT')
    for p in parts:p.select_set(True)
    b.context.view_layer.objects.active=parts[0]
    b.ops.object.join()
    parts[0].name=name
# Machined side cheeks and concentric bearing housings along the transverse axis.
def cheek(name,x,y,z,w,h,d,s,material=steel,tilt=0):
    part=plate(name,z,y,x,w,h,d,1,material,tilt)
    for v in part.data.vertices:
        v.co.x,v.co.y=-s*v.co.y,-v.co.x
    if s>0:part.data.flip_normals()
    return part
def hub(x,y,z,r,s,metal=trim):
    parts=[]
    for k,(radius,depth,m) in enumerate([(r,.17,dark),(.85*r,.07,metal),(.65*r,.06,dark),(.36*r,.07,steel),(.17*r,.04,gold)]):
        b.ops.mesh.primitive_cylinder_add(vertices=16,radius=radius,depth=depth,
            location=(s*(x+[0,.094,.135,.17,.21][k]),-z,y),rotation=(0,pi/2,0))
        part=b.context.object
        part.data.materials.append(m)
        parts.append(part)
    return parts
for s in (-1,1):
    side='left' if s<0 else 'right'
    parts=[plate('pauldron',1.78,1.27,.49,1.58,1.25,.61,s,slope=-.49),
           plate('layer',2.14,.84,.45,.92,.78,.5,s,dark,-.29),
           plate('rim',2.32,.69,.78,.42,.4,.14,s,gold,-.16)]
    for i in range(4):
        parts.append(plate('fin',1.85+i*.09,1.47-i*.15,1.048,.68,.112,.16,s,dark))
    parts.extend([cheek('shell',2,1.23,0,2.03,1.29,.64,s,steel,.38),
                  cheek('inset',2.53,1.23,0,1.26,.65,.15,s,dark,.34),
                  plate('collar',1.82,1.33,-.66,1.49,1.11,-.51,s,steel,-.58)])
    for j in range(3):
        parts.append(cheek('louvre',2.65,1.4-.16*j,.12-.07*j,.77,.085,.08,s,trim))
    # Overlapping armour leaves the shoulder rails and hinges visible.
    for j in range(3):
        parts.append(plate('lamella',2.11+j*.095,1.46-j*.24,.98,.57,.24,.14,s,steel,-.19))
    merge(parts,side+'Mantle')
    merge(hub(2.02,-.19,-.08,.39,s)+[
           cheek('elbow',1.88,-.31,-.64,1.91,1.03,.29,s,steel,-.26),
           cheek('rail',2.14,-.4,-.93,1.06,.24,.1,s,dark),
           cheek('barrel',1.78,-.24,-1.76,1.24,.72,.22,s,dark),
           cheek('muzzle',1.82,-.24,-2.15,.33,.78,.21,s),
           plate('gauntlet',1.69,-.26,.41,1,1.09,.4,s,slope=-.26),
           plate('cuff',1.72,-.57,.72,.74,.25,.13,s,dark)],side+'Arm')
    cheek(side+'Thigh',.99,-1.13,.02,1.22,.87,.28,s,steel,-.27)
    merge(hub(1.23,-1.66,.02,.31,s)+[

           cheek('shin',1.18,-2.33,.08,1.23,1.07,.31,s,steel,.32),
           cheek('ankle',1.25,-2.88,-.24,1.72,.55,.18,s,dark,.44),
           plate('knee',.71,-1.76,-.39,.87,.82,-.54,s),
           plate('greave',.74,-2.33,-.44,.91,.84,-.33,s),
           plate('toe',.8,-2.83,-.71,1.04,.52,-.48,s,dark),
           plate('sleeve',.79,-2.31,.92,.56,.81,.11,s,dark),
           plate('band',.79,-2.49,1.03,.44,.074,.04,s,gold),
           plate('band',.79,-2.35,1.03,.44,.074,.04,s,trim),
           plate('calf',.8,-2.25,.53,1.08,1.24,.39,s,slope=-.13),
           plate('ankle',.81,-2.67,.77,.73,.25,.15,s,dark)],side+'Leg')
parts=[]
for s in (-1,1):
    parts.extend([plate('shroud',.63,1.14,1.36,1.12,1.87,.48,s,slope=.25),
                  plate('vent',.64,1.18,1.78,.74,1.03,.12,s,dark,.14)])
    for i in range(7):
        parts.append(plate('blade',.69-i*.017,1.57-i*.13,1.88,.55,.085,.11,s,trim if i!=5 else gold))
    # Segmented heat shielding around the two inclined nozzles.
    for j in range(14):
        a=2*pi*j/14
        vs=[]
        for t,r in [(0,.31),(.24,.4),(.82,.44),(1,.415)]:
            for w in [-.197,.197]:
                for dr in [0,.042]:
                    v=(r+dr)*cos(a+w)
                    vs.append((s*.59+(r+dr)*sin(a+w),.11-.68*t+.37*v,1.45+.27*t+.93*v))
        faces=[(0,1,3,2),(12,14,15,13)]
        for k in (0,4,8):
            for u,v in [(0,1),(1,3),(3,2),(2,0)]:
                faces.append((k+u,k+v,k+4+v,k+4+u))
        parts.append(obj('shield',vs,faces,dark if j%3==0 else steel))
merge(parts,'engine')
def luminous(name,rgb):
    m=mat(name,rgb,.18,.24)
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Emission Color'].default_value=(*rgb,1)
    shader.inputs['Emission Strength'].default_value=3.2
    return m
optic=luminous('Optic',(.01,.55,1))
ember=luminous('Core',(1,.27,.012))
parts=[plate('hood',0,2.07,-.31,1.08,.56,-.31,1),
       plate('mask',0,1.79,-.47,.95,.41,-.18,1,dark),
       plate('chin',0,1.54,-.47,.52,.4,-.23,1)]
for s in (-1,1):
    parts+=[plate('visor',.19,1.83,-.66,.39,.103,-.07,s,optic,.09),
            plate('temple',.42,1.7,-.42,.22,.53,-.22,s,steel,.14)]
merge(parts,'head')
parts=[plate('sternum',0,.69,-.57,2.36,1.5,-.43,1,dark)]
for s in (-1,1):
    parts.append(plate('pectoral',.79,.97,-.92,1.03,.73,-.4,s,steel,.41))
    parts.append(plate('stripe',.84,.99,-1.28,.42,.066,-.07,s,trim,.054))
    for i in range(4):
        parts.append(plate('rib',.61-i*.028,.46-i*.237,-.91+i*.052,.52,.29,-.26,s,steel,.14))
    parts.append(plate('fauld',.44,-.57,-.45,.94,.64,-.35,s,steel,-.18))
def ring(r0,r1,z,matl,n=32):
    vs=[]
    for r,d in [(r0,z+.14),(r0,z),(r1,z-.045),(r1,z+.14)]:
        for j in range(n):
            a=2*pi*j/n
            vs.append((r*cos(a),.8+r*sin(a),d))
    faces=[]
    for j in range(n):
        for k in range(4):
            q=(k+1)%4
            faces.append((k*n+j,k*n+(j+1)%n,q*n+(j+1)%n,q*n+j))
    parts.append(obj('housing',vs,faces,matl))
ring(.56,.473,-1.31,steel,12)
ring(.46,.395,-1.355,trim,16)
ring(.39,.33,-1.36,dark)
ring(.319,.255,-1.34,ember)
ring(.248,.184,-1.335,gold)
ring(.18,.001,-1.36,ember)
merge(parts,'chest')
# Fuse the shoulder girdle, spine, pectorals, neck and cranium into one surface.
parts=[]
def muscle(x,y,z,w,h,d,angle=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=(x,-z,y))
    o=b.context.object
    o.scale=(w,d,h)
    o.rotation_euler.y=angle
    parts.append(o)
muscle(0,12,-1,5.85,6.25,4.76)
muscle(0,15,-1.7,8,5.47,5.45)
muscle(0,16.9,2,4.2,3.53,4.75)
muscle(0,17,5.34,3.22,2.6,3.05)
for s in (-1,1):
    muscle(7.8*s,14.6,-.83,4.12,5.56,4.32,-s*.53)
    muscle(4*s,14,2,4.53,2.89,2.33,s*.6)
    muscle(1.58*s,17.76,6.4,2.14,1.16,1.96,-s*.46)
    for j in range(4):
        muscle(s*(3.65-.18*j),12-j*1.31,1.85-j*.14,2.81,1.3,1.8,-s*.6)
    # Forearms, digit tendons and haunches are part of the same voxel surface.
    muscle(s*10.1,12.4,.08,3.52,4.65,3.36,-s*.51)
    muscle(s*11.91,8.08,1.72,3.05,5.77,3.29,-s*.29)
    muscle(s*13,4.39,3.73,3.06,3.02,2.98)
    for j in range(3):
        muscle(s*(11.31+j*1.67),3.09,5.1,.97,2.33,1.63,-s*.19)
        muscle(s*(11.06+j*1.01),8.68,3.8,.92,3.17,1.13,-s*.29)
    muscle(s*4.12,6.76,-1,3.14,4.46,3.4,-s*.21)
    muscle(s*4.55,3.59,-.96,2.73,3.87,2.59,-s*.08)
    muscle(s*4.55,1.31,.64,3.02,1.52,3.65)
merge(parts,'Mantle')
o=parts[0]
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
o.data.remesh_voxel_size=.215
b.ops.object.voxel_remesh()
o.data.materials.clear()
o.data.materials.append(rock)
noise.seed_set(76)
for v in o.data.vertices:
    p=v.co.copy()
    p.z*=1.6
    ridge=noise.turbulence(p*.5,3,False)
    v.co+=v.normal*(.43*ridge+.11*noise.noise(p*2.4))
for f in o.data.polygons:f.use_smooth=True
b.ops.object.modifier_add(type='DECIMATE')
o.modifiers[-1].ratio=.62
b.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
b.ops.object.mode_set(mode='EDIT')
b.ops.mesh.select_all(action='SELECT')
b.ops.uv.cube_project(cube_size=6)
b.ops.object.mode_set(mode='OBJECT')
# Lower density surface carries the same bind coordinates for mobile and distance LOD.
low=o.copy()
low.data=o.data.copy()
low.name='MantleFar'
b.context.collection.objects.link(low)
b.ops.object.select_all(action='DESELECT')
low.select_set(True)
b.context.view_layer.objects.active=low
dec=low.modifiers.new('Distance','DECIMATE')
dec.ratio=.26
b.ops.object.modifier_apply(modifier=dec.name)
# Bay patrol vehicles. Cross sections along length, with inset armoured windows.
def coach(rings,material):
    vs=[]
    for z,w,base,top in rings:
        for x,y in [(-w,base),(-w,top-.13),(-w*.81,top),(w*.81,top),(w,top-.13),(w,base)]:
            vs.append((x,y,z))
    end=len(vs)-6
    faces=[tuple(range(6)),tuple(range(end,end+6))]
    for k in range(0,end,6):
        for j in range(6):
            n=(j+1)%6
            faces.append((k+j,k+n,k+n+6,k+j+6))
    return obj('Patrol',vs,faces,material)
parts=[coach([(-2.54,.78,.37,.83),(-2,.97,.31,1.07),(1.96,1,.32,1.22),(2.39,.88,.47,1.06)],steel),
       coach([(-1.26,.87,.91,1.11),(-.49,.78,1,1.69),(1.56,.77,1,1.67),(2.11,.86,1,1.19)],dark),
       coach([(-.61,.8,1.62,1.76),(1.62,.8,1.6,1.74)],steel)]
for side in [-1,1]:
    for axle in [-1.58,1.61]:
        parts.extend(hub(.95,.45,axle,.45,side,dark))
    parts.extend([cheek('door',.92,.83,.14,1.81,.72,.09,side),
                  cheek('pillar',.78,1.36,.37,.13,.81,.08,side),
                  plate('tail',.64,.86,2.35,.31,.19,.07,side,gold)])
merge(parts,'PatrolCar')
path=out/'district-seven.glb'
b.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True)
(out/'district-local.js').write_text('const districtLocal="'+base64.b64encode(path.read_bytes()).decode()+'";\n')
