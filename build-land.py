"""Bake land cover and the real mountains around the trek. Reads only the needed windows, over HTTPS."""
import json
from pathlib import Path
import numpy as np
import rasterio
from PIL import Image
from rasterio.transform import Affine
from rasterio.warp import reproject,Resampling
from scipy.ndimage import gaussian_filter,map_coordinates

lat,lon=json.loads(Path('data/annapurna.json').read_text())['origin']
DEM=['/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/'+f'{n}/{n}.tif' for n in
     ['Copernicus_DSM_COG_10_N28_00_E083_00_DEM','Copernicus_DSM_COG_10_N28_00_E084_00_DEM']]
COVER='/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N27E081_Map.tif'
SCENE='/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/44/R/QS/2026/10/S2B_44RQS_20261026_0_L2A/'
SUN=np.radians([158.8543,46.7523]) # azimuth, elevation of that scene
Path('public/land').mkdir(exist_ok=True)

def warp(files,shape,transform,how):
    out=np.full(shape,-9999,dtype='f4')
    for f in files:
        with rasterio.open(f) as src:
            reproject(rasterio.band(src,1),out,dst_transform=transform,dst_crs='EPSG:4326',
                      dst_nodata=-9999,init_dest_nodata=False,resampling=how)
    assert out.min()>-9999,'void in '+files[0]
    return out

# Shares of trees, fields with houses, and bare ground on corridor.bin's grid. The rest is grass and shrub.
# corridor.bin starts at column 320, row 240 of the 32 m lattice whose origin is column and row 400. Rows run north.
shape=(651,459)
grid=Affine(32/97900,0,lon+(-80*32-16)/97900,0,32/110830,lat+(-160*32-16)/110830)
fine=Affine(8/97900,0,grid.c,0,8/110830,grid.f)
kind=warp([COVER],(651*4,459*4),fine,Resampling.nearest)
print({int(k):round(float((kind==k).mean()),3) for k in np.unique(kind)})
def share(*classes):
    return (np.isin(kind,classes).reshape(651,4,459,4).mean((1,3))*255).round().astype('u1')
cover=np.stack([share(10),share(40,50),share(60,70)])
assert cover.shape==(3,*shape)
cover.tofile('public/land/cover.bin')

# The 48 km box in kit-ground.js: west edge x -4800, north edge s 8200, 12000 units wide, 4 m a unit. Rows run south.
def box(n): return Affine(48000/n/97900,0,lon-19200/97900,0,-48000/n/110830,lat+32800/110830)
warp(DEM,(512,512),box(512),Resampling.average).round().astype('<i2').tofile('public/land/heights.bin')
n=2048
h=warp(DEM,(n,n),box(n),Resampling.cubic)
# Ribs, gullies and ice flutes finer than the 30 m of the data, only on steep ground and most on the high faces. They go into
# the pictures alone: heights.bin, on which people walk, stays as measured.
rough=np.random.default_rng(1)
def noise(cells):
    v=np.linspace(0,cells,n)+1;return map_coordinates(rough.normal(size=(cells+3,cells+3)),np.meshgrid(v,v,indexing='ij'),order=3,mode='nearest')
def smooth(a,b,v):
    k=np.clip((v-a)/(b-a),0,1);return k*k*(3-2*k)
s,e=np.gradient(gaussian_filter(h,1.4),48000/n);steep=np.hypot(s,e);down=np.stack([s,e])/(steep+.05)
def ribs(cells): # ridged noise, drawn out down the slope by averaging along it
    r=1-np.abs(noise(cells));out=r.copy()
    for k in (-2,-1,1,2):out+=map_coordinates(r,[np.clip(np.arange(n)[:,None]+down[0]*k*2,0,n-1),np.clip(np.arange(n)[None,:]+down[1]*k*2,0,n-1)],order=1)
    return out/5
fine=ribs(230)*30+ribs(470)*17+ribs(900)*9;fine=(fine-fine.mean())*smooth(.4,1.15,steep)*(.55+1.0*smooth(3900,5400,h));fine[h<1]=0
plain=h;h=h+fine
south,east=np.gradient(h,48000/n)
normal=np.stack([-east,np.ones_like(h),-south],-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
Image.fromarray(((normal*.5+.5)*255).round().astype('u1')).save('public/land/mountains_n.jpg',quality=88)
rgb=np.stack([warp([SCENE+b+'.tif'],(n,n),box(n),Resampling.average) for b in ['B04','B03','B02']],-1)/10000
# The game lights the slopes itself, so take most of that morning's shading out.
az,el=SUN
lit=normal@np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)])
rgb/=.5+.5*np.clip(lit,.25,None)[...,None]/np.sin(el)
print('reflectance percentiles',np.percentile(rgb,[1,10,50,90,99],axis=(0,1)).round(3).tolist())
# Gullies lie in shade; the steepest ribs of the high faces are bare rock.
for r,k in ((2,.16),(6,.20),(16,.16)):
    hollow=np.clip((gaussian_filter(h,r)-h)/(r*13),-1,1);rgb=rgb*(1-(hollow*k*smooth(.1,.5,steep))[...,None]*np.array([1.,.94,.82]))
snow=smooth(.35,.6,rgb.mean(-1));bare=(snow*smooth(1.0,1.6,steep+fine*.012)*.8)[...,None];rgb=rgb*(1-bare)+np.array([.19,.175,.16])*bare
rgb=np.clip(rgb,0,1)
srgb=np.where(rgb<.0031308,rgb*12.92,1.055*rgb**(1/2.4)-.055)
Image.fromarray((srgb*255).round().astype('u1')).save('public/land/mountains.jpg',quality=86)

# Self-check: the grids must line up with corridor.bin.
c=np.fromfile('public/corridor.bin','<i2').reshape(shape)
probe=warp(DEM[:1]+DEM[1:],shape,grid,Resampling.bilinear)
assert np.abs(probe-c).mean()<2,('misaligned',np.abs(probe-c).mean())
print('ok',int(plain.min()),int(plain.max()))
