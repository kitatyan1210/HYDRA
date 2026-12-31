from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
run=['Build/'+x for x in ['HYDRA.exe','raylib.dll','Raylib-LICENSE.txt','Bay.png','District.bytes','metal.frag','metal.vert']]
src=['README.md','.gitignore']+[p.relative_to(root).as_posix() for folder in ['Assets','Packages','ProjectSettings','Tools','Review'] for p in (root/folder).rglob('*') if p.is_file() and p.suffix not in ['.dll','.pyc']]
for name,paths in [('HYDRA-Windows-Preview',run+['README.md']),('HYDRA-AI-Review',src+run)]:
    target=root/(name+'.zip')
    with ZipFile(target,'w',compression=ZIP_DEFLATED) as z:
        for path in paths:z.write(root/path,'UnityHydra/'+path)
    with ZipFile(target) as z:assert z.testzip() is None
    print(name,len(paths),target.stat().st_size)
