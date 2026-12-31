"""Write independent, static inspection GLBs from the exact runtime geometry."""
import struct, json, pathlib
root=pathlib.Path(__file__).resolve().parents[1]
bundle=(root/'Assets/Resources/District.bytes').read_bytes()
meshes={}
i=0
while i<len(bundle):
    n=bundle[i]
    name=bundle[i+1:i+1+n].decode()
    i+=n+1
    count,=struct.unpack_from('<I',bundle,i)
    i+=4
    meshes[name]=bundle[i:i+28*count]
    i+=28*count
for file,selection in [('AEGIS-01',['head','chest','engine']+[s+p for s in ('right','left') for p in ('Mantle','Arm','Leg','Thigh')]),
                       ('ORE-EATER',['Mantle','jaw','claw0','claw1','foot0','foot1','CoreGuard'])]:
    data=bytearray()
    doc={'asset':{'version':'2.0','generator':'HYDRA review export'},'scene':0,'scenes':[{'nodes':list(range(len(selection)))}],
        'nodes':[],'meshes':[],'bufferViews':[],'accessors':[],
        'materials':[{'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':.65 if file.startswith('A') else .12,'roughnessFactor':.47}}]}
    for idx,name in enumerate(selection):
        vs=meshes[name];start=len(data)
        low=[1e8]*3;high=[-1e8]*3
        for row in struct.iter_unpack('<6f4B',vs):
            for k in range(3):
                low[k]=min(low[k],row[k]);high[k]=max(high[k],row[k])
            data.extend(struct.pack('<6f4B',*row[:6],*[round(255*(c/255)**2.2) for c in row[6:9]],255))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=len(vs),byteStride=28,target=34962))
        attrib={}
        for label,offset in [('POSITION',0),('NORMAL',12),('COLOR_0',24)]:
            attrib[label]=len(doc['accessors'])
            a=dict(bufferView=idx,byteOffset=offset,count=len(vs)//28,componentType=5126,type='VEC3')
            if offset==0:a.update(min=low,max=high)
            if offset==24:a.update(componentType=5121,normalized=True,type='VEC4')
            doc['accessors'].append(a)
        doc['nodes'].append(dict(name=name,mesh=idx))
        doc['meshes'].append(dict(primitives=[dict(attributes=attrib,material=0)]))
    doc['buffers']=[dict(byteLength=len(data))]
    desc=json.dumps(doc).encode()
    desc+=b' '*(-len(desc)%4)
    (root/'Review'/(file+'.glb')).write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(desc)+len(data),len(desc),0x4e4f534a)+desc+struct.pack('<II',len(data),0x004e4942)+data)
