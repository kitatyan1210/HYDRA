# Subset the locally installed OFL font for the Japanese hangar labels.
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
root=Path(__file__).resolve().parents[1]
f=TTFont('C:/Windows/Fonts/NotoSansJP-VF.ttf')
chars=(root/'Assets/Scripts/Hangar.cs').read_text(encoding='utf-8-sig')+''.join(map(chr,range(32,127)))
s=subset.Subsetter()
s.populate(text=chars,unicodes=list(range(0x3000,0x3100))+list(range(0x4e00,0xa000))+list(range(0xff00,0xffef))+[0x25c6,0x25b2,0x25cf,0x25a0,0x2014,0x301c,0x2192])
s.subset(f)
instantiateVariableFont(f,{'wght':600},inplace=True)
for i,val in [(1,'Hydra Deck'),(2,'Regular'),(4,'Hydra Deck Regular'),(6,'HydraDeck-Regular')]:
    f['name'].setName(val,i,3,1,1033)
f.save(root/'Assets/Resources/DeckJP.ttf')
