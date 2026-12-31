"""Run with Blender 4.3 bpy. Use a new directory for every revision."""
import sys, struct
from pathlib import Path
import bpy as b
import numpy as np

out = Path(sys.argv[-1]).resolve()
out.mkdir(parents=True, exist_ok=False)
b.ops.wm.open_mainfile(filepath=str(Path(__file__).parent/'Source/Bay07.blend'))
scene = b.context.scene
groups = {
    'aegis': 'head chest rightArm leftArm rightLeg leftLeg engine rightMantle leftMantle rightThigh leftThigh',
    'ore': 'Mantle CoreGuard jaw claw0 claw1 foot0 foot1'
}
rng = np.random.default_rng(707)
for kind, names in groups.items():
    # Grain and pits share a packed roughness/metallic map across part materials.
    rock = kind == 'ore'
    noise = rng.standard_normal((1024,1024))
    for scale in (4,16,64):
        field = rng.standard_normal((1024//scale,)*2).repeat(scale,0).repeat(scale,1)
        for step in (1,2,4,8,16,32):
            if step >= scale: break
            field = sum(np.roll(field,d,a) for d in (-step,step) for a in (0,1))*.25
        noise += field
    pixels = np.ones((1024,1024,4),'f')
    pixels[:,:,1] = np.clip((.78 if rock else .38)+noise*.081,.18,.96)
    pixels[:,:,2] = .015 if rock else np.clip(.82-noise*.066,.38,.98)
    image = b.data.images.new(kind+'-ORM',1024,1024)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    b.ops.object.select_all(action='DESELECT')
    objects = [scene.objects[name] for name in names.split()]
    for obj in objects:
        obj.location=(0,0,0)
        obj.select_set(True)
        mesh=obj.data
        paint=mesh.color_attributes['Paint']
        rgba=np.empty(len(paint.data)*4,'f')
        paint.data.foreach_get('color_srgb',rgba)
        rgba[3::4]=1
        paint.data.foreach_set('color_srgb',rgba)
        mat=b.data.materials.new(kind+'_'+obj.name)
        mesh.materials.append(mat)
        mat.use_nodes=True
        nodes, link=mat.node_tree.nodes,mat.node_tree.links.new
        shader=nodes.get('Principled BSDF')
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=image
        sep=nodes.new('ShaderNodeSeparateColor')
        link(tex.outputs[0],sep.inputs[0])
        link(sep.outputs[1],shader.inputs['Roughness'])
        link(sep.outputs[2],shader.inputs['Metallic'])
        color=nodes.new('ShaderNodeVertexColor')
        color.layer_name='Paint'
        link(color.outputs[0],shader.inputs['Base Color'])
    b.context.view_layer.objects.active=objects[0]
    b.ops.object.mode_set(mode='EDIT')
    b.ops.mesh.select_all(action='SELECT')
    b.ops.uv.smart_project(angle_limit=1.12,island_margin=.00045,margin_method='FRACTION')
    b.ops.object.mode_set(mode='OBJECT')
    b.ops.export_scene.gltf(filepath=str(out/(kind+'.glb')),use_selection=True,export_format='GLB',export_animations=False)
b.ops.wm.save_as_mainfile(filepath=str(out/'BayRig.blend'),compress=True)
# Preserve source alpha (light and tissue masks) for the custom Unity shader.
b.ops.wm.open_mainfile(filepath=str(Path(__file__).parent/'Source/Bay07.blend'))
with (out/'Range.bytes').open('xb') as stream:
    for names in groups.values():
        for name in names.split():
            obj=b.context.scene.objects[name]
            mod=obj.modifiers.new('Range','DECIMATE')
            mod.ratio=.43
            mod.use_collapse_triangulate=True
            mesh=obj.evaluated_get(b.context.evaluated_depsgraph_get()).data
            key=(name+'Far').encode()
            stream.write(bytes([len(key)])+key+struct.pack('<I',len(mesh.loop_triangles)*3))
            colors=mesh.color_attributes['Paint'].data
            for tri in mesh.loop_triangles:
                nx,ny,nz=tri.normal
                for vi,li in zip(tri.vertices,tri.loops):
                    x,y,z=mesh.vertices[vi].co
                    stream.write(struct.pack('<6f4B',x,z,-y,nx,nz,-ny,*(round(c*255) for c in colors[li].color_srgb)))
