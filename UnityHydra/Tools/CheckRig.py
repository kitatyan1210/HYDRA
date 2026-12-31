"""Offline asset contract checks. Run from the repository root with Python 3."""
import json
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
assets = root / 'Assets/Resources'


def meshes(path):
    counts = {}
    with path.open('rb') as f:
        while length := f.read(1):
            name = f.read(length[0]).decode()
            vertices, = struct.unpack('<I', f.read(4))
            assert vertices % 3 == 0 and name not in counts
            assert len(f.read(vertices * 28)) == vertices * 28
            counts[name] = vertices // 3
    return counts


near, far = meshes(assets/'District.bytes'), meshes(assets/'Range.bytes')
for rig, path, parts in [
    ('Aegis', root.parent/'public/assembly/aegis-rig.glb',
     'head chest rightArm leftArm rightLeg leftLeg engine rightMantle leftMantle rightThigh leftThigh'),
    ('Ore', root/'Tools/Source/ore.glb', 'Mantle CoreGuard jaw claw0 claw1 foot0 foot1')
]:
    prefab = (assets/(rig+'Rig.prefab')).read_text()
    names = parts.split()
    with path.open('rb') as f:
        magic, version, size, length, chunk = struct.unpack('<4sIII4s', f.read(20))
        assert (magic, version, size, chunk) == (b'glTF', 2, path.stat().st_size, b'JSON')
        doc = json.loads(f.read(length))
    assert {n['name'] for n in doc['nodes']} == set(names)
    assert len(doc['materials']) == len(names)
    for material in doc['materials']:
        tex = material['pbrMetallicRoughness']['metallicRoughnessTexture']['index']
        assert 'bufferView' in doc['images'][doc['textures'][tex]['source']]
    for mesh in doc['meshes']:
        name = mesh['name']
        assert 'm_Name: '+name+'\n' in prefab
        primitive, = mesh['primitives']
        attrs = primitive['attributes']
        assert {'POSITION','NORMAL','TEXCOORD_0','COLOR_0'} <= attrs.keys()
        assert doc['accessors'][primitive['indices']]['count'] == near[name]*3
        assert 0 < far[name+'Far'] < near[name]
    print(rig, len(names), 'parts, triangles', sum(near[n] for n in names), '->', sum(far[n+'Far'] for n in names))
