"""Build from GLO-30 GeoTIFFs and Overpass out geom JSON."""
import json,sys,math
from pathlib import Path
import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.transform import Affine
from rasterio.warp import reproject,Resampling

route=json.loads(Path('data/annapurna.json').read_text())
lat,lon=route['origin']
def xy(p):
    return [round((p['lon']-lon)*97900/8,3),round((p['lat']-lat)*110830/8,3)]
raw=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
buildings=[]
sites={}
ice=[]
track=np.array(route['track'])
for e in raw['elements']:
    t=e.get('tags',{})
    coords=[xy(p) for p in e.get('geometry',[e] if 'lat' in e else []) if p]
    if not coords: continue
    if t.get('natural')=='glacier' and coords[0]==coords[-1]:
        ice.append(dict(type='Polygon',coordinates=[coords]))
    x,s=np.mean(coords[:-1] or coords,axis=0).round(3)
    if 'building' in t and 'amenity' not in t: buildings.append([x,s,e['id']])
    if e['id'] in [5375601203,1382932111,1237496868,541645987,727090665,727108156]:
        d=np.hypot(track[:,1]/8-x,track[:,2]/8-s)
        sites[e['id']]=dict(x=x,s=s,at=float(track[d.argmin(),0]),offset=round(d.min(),2))
print(sites,len(buildings),len(ice))
Path('data/sites.json').write_text(json.dumps(dict(date=raw['osm3s']['timestamp_osm_base'],sites=sites,buildings=buildings),separators=(',',':')))
# Pixel centres at original game lattice points. Rows increase northward.
grid=np.full((1251,1051),-9999,dtype='<i2')
transform=Affine(32/97900,0,lon-12816/97900,0,32/110830,lat-12816/110830)
for file in sys.argv[2:]:
    with rasterio.open(file) as src:
        reproject(rasterio.band(src,1),grid,dst_transform=transform,dst_crs='EPSG:4326',dst_nodata=-9999,init_dest_nodata=False,resampling=Resampling.bilinear)
assert grid.min()>0 and grid.max()<8900
print(grid.min(),grid.max())
grid[::2,::2].tofile('public/annapurna-heights.bin')
grid[:501:2,::2].tofile('public/foothills.bin')
grid[320:891,320:779].tofile('public/corridor.bin')
rasterize(ice,out_shape=grid.shape,transform=Affine(4,0,-1602,0,4,-1602),default_value=255,dtype='uint8').tofile('public/glacier.bin')
for j in range(2,5):
    grid[j*250:j*250+251].tofile(f'public/ridge-{j}.bin')
