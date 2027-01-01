# Packs the step stones' surfaces into two strips the game reads as layers (public/trail/textures/stones.jpg and
# stones_n.jpg: normal in red and green, height in blue). Sources: Poly Haven, CC0, fetched into a cache folder.
# Usage: uv run --no-project --python 3.12 --with numpy --with pillow python build-stone.py <cache folder>
import json,os,sys,urllib.request
import numpy as np
from PIL import Image
SIZE=512
# name of the stone, source, target mean colour (sRGB), how much of the source's own colour stays, bands
LAYERS=[('gneiss','rock_surface',(128,126,121),.45,.13),('slate','seaside_rock',(103,104,105),.3,.07),
 ('quartzite','rock_05',(141,118,93),.9,.06),('granite','rock_boulder_dry',(171,167,159),.6,0),('moss','forest_leaves_02',(86,100,38),1,0)]
cache=sys.argv[1];os.makedirs(cache,exist_ok=True)
def get(url,name):
    path=os.path.join(cache,name)
    if not os.path.exists(path):
        request=urllib.request.Request(url,headers={'User-Agent':'texture-build/1.0'})
        with urllib.request.urlopen(request,timeout=60) as r,open(path,'wb') as f:f.write(r.read())
    return path
def picture(path,mode='RGB'):return np.asarray(Image.open(path).convert(mode).resize((SIZE,SIZE),Image.LANCZOS)).astype(float)
def bands(seed):
    # Tileable layers of light and dark, slightly folded, as in gneiss.
    r=np.random.default_rng(seed);y,x=np.mgrid[0:SIZE,0:SIZE]/SIZE*2*np.pi;v=np.zeros((SIZE,SIZE))
    fold=.35*np.sin(x+r.random()*6)+.18*np.sin(2*x+y+r.random()*6)+.1*np.sin(3*x-y+r.random()*6)
    fold*=.45
    # Thin layers that come and go along the stone.
    for f in (7,13,23,37,59,83):v+=np.sin(f*(y+fold)+r.random()*6)*(.55+.45*np.sin(2*x+r.random()*6)*np.sin(3*y+x+r.random()*6))/f**.3
    return v/np.abs(v).max()
colour,normal=[],[]
for i,(name,source,mean,own,band) in enumerate(LAYERS):
    with open(get('https://api.polyhaven.com/files/'+source,source+'.json')) as f:files=json.load(f)
    url=lambda kind:files[kind]['1k']['jpg']['url']
    c=picture(get(url('Diffuse'),source+'_diff.jpg'));n=picture(get(url('nor_gl'),source+'_nor.jpg'));h=picture(get(url('Displacement'),source+'_disp.jpg'),'L')
    grey=c.mean(axis=2,keepdims=True);c=grey+(c-grey)*own;c=c-c.mean(axis=(0,1))+np.array(mean)
    if band:c*=1+band*bands(i+3)[...,None]
    low,high=np.percentile(h,[1,99]);h=np.clip((h-low)/(high-low),0,1)*255
    colour.append(np.clip(c,0,255));normal.append(np.dstack([n[...,0],n[...,1],h]))
    print(name,'mean',colour[-1].mean(axis=(0,1)).round())
out='public/trail/textures/'
Image.fromarray(np.vstack(colour).astype('uint8')).save(out+'stones.jpg',quality=86)
Image.fromarray(np.vstack(normal).round().astype('uint8')).save(out+'stones_n.jpg',quality=88,subsampling=0)
print({f:os.path.getsize(out+f)//1024 for f in ('stones.jpg','stones_n.jpg')},'KB')
