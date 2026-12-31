"""Tileable material data, no photo inputs. R stone height G fracture B grit A paint scuff."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
N=1024
rng=np.random.default_rng(73)
y,x=np.mgrid[:N,:N].astype('f')/N
def noise(n):
    a=rng.random((n,n),dtype='f')
    u=x*n;v=y*n;i=u.astype(int);j=v.astype(int)
    u-=i;v-=j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return ((1-u)*a[j,i]+u*a[j,(i+1)%n])*(1-v)+((1-u)*a[(j+1)%n,i]+u*a[(j+1)%n,(i+1)%n])*v
def warp():
    return sum((noise(k)-.5)*.52/k for k in [4,9,20,39,93,210])
u=x+warp();v=y+warp()
def cells(n):
    seeds=rng.random((n,n,2),dtype='f')*.83+.085
    i=np.floor(u*n).astype(int);j=np.floor(v*n).astype(int)
    a=b=100
    for dx in [-1,0,1]:
        for dy in [-1,0,1]:
            px,py=seeds[(i+dx)%n,(j+dy)%n].transpose(2,0,1)
            d=np.hypot(i+dx+px-u*n,j+dy+py-v*n)
            b=np.minimum(b,np.maximum(a,d));a=np.minimum(a,d)
    return b-a
grain=sum(noise(n)*k for n,k in [(5,.28),(18,.21),(51,.16),(116,.11),(355,.10),(1024,.14)])
d=cells(6);e=cells(19)
height=.42*np.minimum(.68,d**.6)+.21*np.minimum(.6,e**.61)+.57*grain
crack=np.clip(1-d*22,0,1)*np.clip((noise(7)-.23)*2,0,1)+np.clip(1-e*17,0,1)*np.clip(.77-d*3,0,1)
scratch=Image.new('L',(N,N));draw=ImageDraw.Draw(scratch)
for k in range(360):
    a,b=rng.uniform(32,N-32,2)
    l=rng.uniform(2,26);r=rng.normal(.3,.88)
    for j in range(rng.integers(1,5)):
        z=rng.normal(0,4)
        draw.line((a,b+z,a+l*np.cos(r),b+z+l*np.sin(r)),int(rng.uniform(50,255)),width=int(rng.choice([1,1,2])))
data=np.stack([height,crack,grain,np.asarray(scratch)/255],axis=-1)
# Raw RGBA keeps all four channels linear, uncompressed and independent.
(Path(__file__).resolve().parents[1]/'Assets/Resources/Weather.bytes').write_bytes(np.uint8(np.clip(data,0,1)*255).tobytes())
