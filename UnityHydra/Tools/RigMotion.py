"""Non-destructive mechanical animation study on the UV revision."""
import bpy as b
import sys
from math import radians
from pathlib import Path

source, out = (Path(p).resolve() for p in sys.argv[-2:])
if out.exists():
    raise FileExistsError(out)
b.ops.wm.open_mainfile(filepath=str(source))
scene = b.context.scene
scene.render.fps = 30


def empty(name, location, parent=None):
    obj = b.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    obj.empty_display_size = .18
    return obj


def attach(obj, parent):
    obj.parent = parent
    obj.location = -parent.location


root = empty('AEGIS-01', (0,0,3.18))
pivots = {
    'head': (0,0,1.65), 'chest': (0,0,0),
    'rightArm': (1.58,0,1), 'leftArm': (-1.58,0,1),
    'rightLeg': (.65,0,-.73), 'leftLeg': (-.65,0,-.73),
    'engine': (0,-1.4,.45)
}
joints = {}
for index, (name, coord) in enumerate(pivots.items()):
    joint = empty('Mount.'+name, coord, root)
    joint['kit_bit'] = index
    joints[name] = joint
    attach(scene.objects[name], joint)
    if name.endswith('Arm'):
        attach(scene.objects[name[:-3]+'Mantle'], joint)
    if name.endswith('Leg'):
        attach(scene.objects[name[:-3]+'Thigh'], joint)

ore = empty('ORE-EATER', (24,0,0))
for name in 'Mantle CoreGuard jaw claw0 claw1 foot0 foot1'.split():
    obj = scene.objects[name]
    obj.parent = ore
    obj.location = (0,0,0)

# Each span begins and ends in the bind pose for independent review.
for start, label in [(1,'Walk'),(31,'Flight'),(61,'Land'),(91,'Attack'),(121,'Impact')]:
    scene.timeline_markers.new(label, frame=start)
    for offset, pulse in [(0,0),(7,.8),(14,1),(21,.42),(29,0)]:
        frame = start + offset
        gait = {7:1,21:-1}.get(offset,0) if label=='Walk' else 0
        air = pulse if label=='Flight' else 0
        land = pulse if label=='Land' else 0
        hit = pulse if label=='Impact' else 0
        attack = pulse if label=='Attack' else 0
        root.location.z = 3.18 + air*1.75 - land*.24 + abs(gait)*.065
        root.keyframe_insert('location',frame=frame)
        for name, joint in joints.items():
            sign = 1 if name.startswith('right') else -1
            pitch = -hit*9
            if name.endswith('Leg'):
                pitch += sign*18*gait - (25+sign*9)*air + 16*land
            if name.endswith('Arm'):
                pitch += -sign*10*gait + (64 if sign>0 else -20)*attack
            if name=='engine':
                pitch -= 18*air
            joint.rotation_euler.x = radians(pitch)
            joint.keyframe_insert('rotation_euler',frame=frame)
        for name in ['jaw','foot0','foot1','claw0','claw1','CoreGuard','Mantle']:
            obj=scene.objects[name]
            side=1 if name.endswith('0') else -1
            obj.location.z = -.7*attack if name=='jaw' else max(0,gait*side)*.56 if name.startswith('foot') else attack if name.startswith('claw') else 0
            obj.location.y = .65*gait*side if name.startswith('foot') else -attack*1.1 if name.startswith('claw') else hit*.3
            obj.keyframe_insert('location',frame=frame)
scene.frame_end=150
scene.frame_set(1)
b.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
