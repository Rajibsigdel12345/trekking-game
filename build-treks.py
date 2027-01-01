"""Turns real heights and satellite colours into the mountains of a kit-style trek.

uv run --no-project --python 3.12 --with numpy --with scipy --with pillow --with rasterio python build-treks.py <cache folder> <trek>...

Heights: Copernicus GLO-30. Colours: Sentinel-2 true colour of clear autumn days. Both are open data (public/credits.txt).
A trek of many days is walked here in some two kilometres, so the real land cannot simply be shrunk. Two things are done:
 * "scenes": round each named place of the trail the land is the real land of that place, turned and scaled (one unit = 5 m).
   Between two places one scene fades into the next.
 * "peaks": the famous summits are set down where they are seen from the trail in reality, each with its real shape.
Then a valley is opened for the path. trails/<trek>-heights.js, massif_<trek>.jpg and massif_<trek>_n.jpg are written."""
import base64,json,math,re,sys,urllib.request
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,maximum_filter

cache=Path(sys.argv[1]);cache.mkdir(parents=True,exist_ok=True)
FINE,COARSE=2048,512

# box: south, west, north, east of the region.  path: the kit's control points (t along the trail, height, sideways swing).
# scenes: t, lat, lon, real height there, compass direction that is "up the trail".
# peaks: lat, lon, radius in km, where it stands (side, t), height of the real land at trail level, trail level t, compass direction up the trail.
TREKS=json.loads(Path('trails/land.json').read_text(encoding='utf8'))

def smooth(a,b,v):
    k=np.clip((v-a)/(b-a),0,1);return k*k*(3-2*k)
def spline(xs,ys):
    # The same curve as kit/util.js.
    xs,ys=np.array(xs,float),np.array(ys,float);n=len(xs);m=np.zeros(n)
    for i in range(1,n-1):
        a=(ys[i]-ys[i-1])/(xs[i]-xs[i-1]);b=(ys[i+1]-ys[i])/(xs[i+1]-xs[i]);m[i]=0 if a*b<=0 else 2*a*b/(a+b)
    def f(x):
        x=np.clip(x,xs[0],xs[-1]);i=np.clip(np.searchsorted(xs,x,side='left')-1,0,n-2);h=xs[i+1]-xs[i];u=(x-xs[i])/h
        return (2*u**3-3*u**2+1)*ys[i]+(u**3-2*u**2+u)*h*m[i]+(3*u**2-2*u**3)*ys[i+1]+(u**3-u**2)*h*m[i+1]
    return f

def fetch(name,box):
    """One region as plain grids: heights every 28 m, colours every 12 m."""
    file=cache/f'{name}.npz'
    if file.exists(): return np.load(file)
    import rasterio
    from rasterio.transform import Affine
    from rasterio.warp import reproject,Resampling
    s,w,n,e=box;k=math.cos(math.radians((s+n)/2))*111320
    def warp(files,m,how,bands=1,dtype='f4'):
        shape,t=(round((n-s)*110830/m),round((e-w)*k/m)),Affine(m/k,0,w,0,-m/110830,n);out=np.zeros((bands,*shape),dtype)
        for f in files:
            part=np.zeros_like(out)
            with rasterio.open('/vsicurl/'+f) as src:
                for b in range(bands): reproject(rasterio.band(src,b+1),part[b],dst_transform=t,dst_crs='EPSG:4326',dst_nodata=0,src_nodata=0,init_dest_nodata=True,resampling=how)
            hole=(out==0).all(0);out[:,hole]=part[:,hole]
        return out
    tiles=[f'Copernicus_DSM_COG_10_N{y:02}_00_E{x:03}_00_DEM' for y in range(math.floor(s),math.ceil(n)) for x in range(math.floor(w),math.ceil(e))]
    h=warp([f'https://copernicus-dem-30m.s3.amazonaws.com/{c}/{c}.tif' for c in tiles],28,Resampling.cubic)[0]
    found=[]
    for y in range(2018,2027):
        ask={'collections':['sentinel-2-l2a'],'bbox':[w,s,e,n],'datetime':f'{y}-10-10T00:00:00Z/{y}-12-05T00:00:00Z','query':{'eo:cloud_cover':{'lt':6}},'limit':90}
        r=urllib.request.Request('https://earth-search.aws.element84.com/v1/search',data=json.dumps(ask).encode(),headers={'Content-Type':'application/json','User-Agent':'trek-map-builder/1.0'})
        for f in json.load(urllib.request.urlopen(r,timeout=40))['features']:
            p,b=f['properties'],f['bbox'];cover=max(0,min(b[2],e)-max(b[0],w))*max(0,min(b[3],n)-max(b[1],s))/((e-w)*(n-s))
            found.append((p['eo:cloud_cover']*1.5+p.get('s2:nodata_pixel_percentage',0)*.5+p.get('s2:snow_ice_percentage',0)*.3-cover*12,re.search(r'_(\d+[A-Z]{3})_',f['id'])[1],p['datetime'][:10],f))
    # The clearest day with little snow; the neighbouring tiles from the same day where there are any.
    found.sort(key=lambda q:q[0]);day=found[0][2];use={}
    for score,tile,date,f in sorted(found,key=lambda q:q[0]-(9 if q[2]==day else 0)): use.setdefault(tile,f)
    order=sorted(use.values(),key=lambda f:0 if f['properties']['datetime'][:10]==day else 1);print(name,[f['id'] for f in order],flush=True)
    rgb=np.concatenate([warp([f['assets'][c]['href'] for f in order],12,Resampling.average,1,'f4') for c in ('red','green','blue')])/10000
    use=[(0,0,order[0]['properties']['view:sun_azimuth'],order[0]['properties']['view:sun_elevation'])]
    np.savez_compressed(file,h=h.astype('f4'),rgb=(np.clip(rgb,0,1.3)*50000).astype('u2'),box=np.array(box),sun=np.array(use[0][2:4],'f8'));return np.load(file)

def surface(name,d):
    """The colour of the ground itself: the light and the shadows of that morning are taken out."""
    file=cache/f'{name}-ground.npy'
    if file.exists(): return np.load(file)
    h,rgb=d['h'],d['rgb'].astype('f4')/50000;rgb=np.clip(rgb-np.percentile(rgb[:,::9,::9],1.5,axis=(1,2))[:,None,None]*.92,0,None);az,el=np.radians(d['sun']);shape=rgb.shape[1:]
    v,u=np.mgrid[0:shape[0],0:shape[1]].astype('f4');at=[(v+.5)*12/28-.5,(u+.5)*12/28-.5]
    low=map_coordinates(gaussian_filter(h,.7),at,order=1,mode='nearest');south,east=np.gradient(low,12.);n=np.stack([-east,south,np.ones_like(low)]);n/=np.linalg.norm(n,axis=0) # east, north, up
    lit=np.clip(n[0]*np.sin(az)*np.cos(el)+n[1]*np.cos(az)*np.cos(el)+n[2]*np.sin(el),0,1)
    # Cast shadows: walk towards the sun and see whether the land rises above the ray.
    step=28.;top=np.full(h.shape,-1e9,'f4')
    for k in range(1,150):
        dist=k*step*(1+k*.012);dy,dx=-np.cos(az)*dist/28,np.sin(az)*dist/28;i,j=int(round(dy)),int(round(dx));rolled=np.full(h.shape,-1e9,'f4')
        a=slice(max(0,-i),min(h.shape[0],h.shape[0]-i));b=slice(max(0,-j),min(h.shape[1],h.shape[1]-j));rolled[a,b]=h[slice(a.start+i,a.stop+i),slice(b.start+j,b.stop+j)]-dist*np.tan(el);np.maximum(top,rolled,out=top)
    open_=gaussian_filter(np.clip(1-(top-h)/25,0,1),.8);sunny=map_coordinates(open_,at,order=1,mode='nearest')
    light=.2+.93*lit*sunny
    bright=rgb/light*np.array([1.,.97,.86])[:,None,None] # the sky lights the shadows blue
    lum=bright.mean(0);snow=smooth(.36,.52,lum)*smooth(2600,3600,low)
    # Shadows keep some blue; pull weak colours towards their grey there.
    dark=(1-np.clip(lit*sunny*3,0,1))*.65;bright=bright*(1-dark)+lum*dark
    lum=np.clip(lum,.02,None);bright=bright/lum*np.where(lum>.5,.5+(lum-.5)*.5,lum);bright=bright*(1-snow*.6)+np.array([.76,.79,.83])[:,None,None]*(snow*.6)
    out=np.clip(bright,.004,.9).astype('f4');np.save(file,out);return out

class Land:
    def __init__(self,name,box):
        d=fetch(name,box);self.h=d['h'];self.c=surface(name,d);self.box=box;s,w,n,e=box;self.k=math.cos(math.radians((s+n)/2))*111320
    def at(self,lat,lon,east,north):
        s,w,n,e=self.box;y=(n-lat)*110830-north;x=(lon-w)*self.k+east
        h=map_coordinates(self.h,[y/28-.5,x/28-.5],order=1,mode='mirror');at=[y/12-.5,x/12-.5]
        return h,np.stack([map_coordinates(c,at,order=1,mode='mirror') for c in self.c])
    def view(self,lat,lon,turn,x,z,gx,gz,scale):
        """Real land round lat, lon laid on the game's ground round gx, gz, so that the compass direction `turn` points up the trail (-z)."""
        a=math.radians(turn);f,r=(gz-z)/scale,(x-gx)/scale
        return self.at(lat,lon,f*math.sin(a)+r*math.cos(a),f*math.cos(a)-r*math.sin(a))

def noise(shape,cells,seed):
    r=np.random.default_rng(seed).normal(size=(cells+3,cells+3));v,u=[np.linspace(0,cells,s)+1 for s in shape];return map_coordinates(r,np.meshgrid(v,u,indexing='ij'),order=3,mode='nearest')

def build(name):
    T=TREKS[name];P=T['path'];X0,Z0,SPAN=T.get('frame',[-3000,-4500,6000]);pathY,pathX=spline(P['t'],P['y']),spline(P['xt'],P['x']);scale,tall=T.get('scale',.2),T.get('tall',.2)
    land=Land(T.get('region',name),T['box']);c=(np.arange(FINE)+.5)*SPAN/FINE;x,z=np.meshgrid(X0+c,Z0+c);t=-z
    y=None
    S=T['scenes']
    for i,(at,lat,lon,alt,turn) in enumerate(S):
        real,col=land.view(lat,lon,turn,x,z,float(pathX(at)),-at,scale);h=float(pathY(at))+(real-alt)*tall
        if y is None: y,colour,metres=h,col,real;continue
        a=S[i-1][0];gap=at-a;w=smooth(a+gap*.12,at-gap*.12,t+noise(t.shape,18,i)*(18+.13*np.clip(np.abs(x)-500,0,None)));y=y+(h-y)*w;colour=colour+(col-colour)*w;metres=metres+(real-metres)*w
    # Forest seen from above in autumn is almost black, and its sunny side pale with haze. `lush` paints it as green as the trees that stand on it.
    if 'lush' in T:
        lum=colour.mean(0);wood=smooth(T['lush'][1],T['lush'][0],metres+noise(t.shape,160,31)*110)*(1-.7*smooth(.008,.04,colour[0]-colour[1]))*.82
        green=np.array([.050,.074,.021])[:,None,None]*np.clip(.55+gaussian_filter(lum,1.2)*8,.6,1.6)*(1+noise(t.shape,240,32)*.10);colour=colour*(1-wood)+green*wood
    # Open the valley along the path: no wall nearer than the slope the trail file draws, no hole beside it.
    d=x-pathX(t);ad=np.abs(d);base=pathY(np.clip(t,P['t'][0],P['t'][-1]));inside=smooth(T['open'][0]-260,T['open'][0],t)*smooth(T['open'][1]+260,T['open'][1],t)
    prof=T.get('valley',{});L,R=prof.get('left',[-14,.95]),prof.get('right',[16,.95]) # height at 100 m from the path, slope beyond, and how much steeper it gets further out
    at=lambda side,k:np.interp(t,side['t'],[v[k] if k<len(v) else 0 for v in side['v']]) if isinstance(side,dict) else side[k] if k<len(side) else 0
    level=np.where(d<0,at(L,0),at(R,0));steep=np.where(d<0,at(L,1),at(R,1));bow=np.where(d<0,at(L,2),at(R,2))
    roof=base+level+22+steep*np.clip(ad-105,0,None)+bow*np.clip(ad-105,0,None)**2/1000;floor=base+level-26-.55*np.clip(ad-105,0,None)
    soft=lambda a,b,k:a-k*np.logaddexp(0,(a-b)/k) # smooth minimum of a and b
    # What is cut down keeps some of its ridges (`relief`, in units), or the slope would be as smooth as a dome.
    if 'relief' in T:
        k=T['relief']*smooth(110,320,ad);roof=roof+k*(1-np.exp(-np.clip(y-roof,0,None)/(4*T['relief'])))+k*(noise(t.shape,70,41)*.16+noise(t.shape,150,42)*.10)
    cut=soft(y,roof,14);cut=-soft(-cut,-floor,14);y=y+(cut-y)*inside*smooth(1900,1300,ad)
    for k,(lat,lon,km,side,at,alt,level,turn,*size) in enumerate(T['peaks']):
        big=size[0] if size else 1
        h,col=land.view(lat,lon,turn,x,z,side,-at,scale*big);h=float(pathY(level))+(h-alt)*tall*big
        r=np.hypot(x-side,t-at)/(km*1000*scale*big)*(1+noise(t.shape,26,50+k)*.05);w=smooth(1,.55,r)
        # A summit never sinks into its neighbours: the higher of the two stays near the middle.
        y=y+(np.where(r<.45,np.maximum(h,y*.0+h),h)-y)*w;colour=colour+(col-colour)*w
    # The feet of the peaks keep off the path.
    cut=soft(y,roof,14);y=y+(cut-y)*inside*smooth(430,240,ad)
    # A lake basin: t, side, half length, half width, height of the water, and how much deeper than 5 it is in the middle.
    for at,side,rt,rd,level,*deep in T.get('basins',[]):
        e=np.hypot((t-at)/rt,(x-side)/rd);y=y+(np.minimum(y,level-5-(deep[0] if deep else 0)*np.clip(1-e*e,0,1))-y)*smooth(1.12,.95,e);y=np.where((e<1.7)&(e>=1),np.maximum(y,level+1+(e-1)*9),y)
    # Ribs, gullies and ledges finer than the 30 m of the data, only where the land is steep.
    m=SPAN/FINE;s,e=np.gradient(gaussian_filter(y,2),m);steepness=np.hypot(s,e);cliff=smooth(.35,1.1,steepness)
    down=np.stack([s,e])/(steepness+.05);warp=[(np.arange(FINE)[:,None]+noise(y.shape,90,3)*14)/FINE,(np.arange(FINE)[None,:]+noise(y.shape,90,4)*14)/FINE]
    def ribs(cells,seed): # ridged noise, drawn out down the slope by averaging along it
        n=1-np.abs(noise(y.shape,cells,seed));out=n.copy()
        for k in (-2,-1,1,2):
            i=np.clip(np.arange(FINE)[:,None]+down[0]*k*2.2+warp[0]*0,0,FINE-1);j=np.clip(np.arange(FINE)[None,:]+down[1]*k*2.2,0,FINE-1);out+=map_coordinates(n,[i,j],order=1)
        return out/5
    fine=ribs(170,11)*8+ribs(380,12)*4.5+ribs(760,13)*2.4;fine-=fine.mean()
    # Flutes in the ice and rock of the high faces, which the 30 m of the data smooth away.
    if 'carved' in T: fine*=1+T['carved']*smooth(4500,5700,metres)
    y+=fine*cliff+noise(y.shape,420,7)*.9*(1-cliff)+noise(y.shape,900,8)*.5
    grain=1+(np.clip(fine/7,-1,1)*.42+noise(y.shape,1000,9)*.10)*cliff;layers=.5+.5*np.sin(y*.55+noise(y.shape,60,21)*5);grain*=1+(layers-.5)*.22*cliff
    bright=smooth(.35,.6,colour.mean(0));colour=colour*(grain*(1-bright*.82)+bright*.82)
    # Snow does not hold on the steepest ribs.
    bare=bright*smooth(1.02,1.6,steepness+fine*.10)*.86;colour=colour*(1-bare)+np.array([.17,.155,.14])[:,None,None]*grain*bare
    # The wind of the highest summits blows their dark rock free of snow, all but the hollows and ledges (`blown`: from, to metres, how much).
    if 'blown' in T:
        lo,hi,much=T['blown'];ledge=np.clip(noise(y.shape,240,51)*.5+noise(y.shape,620,52)*.35,-1,1)-np.clip((gaussian_filter(y,8)-y)/5,-1,1)*.6
        dark=smooth(lo,hi,metres)*smooth(-.35,.25,ledge+(steepness-.9)*1.1)*much;colour=colour*(1-dark)+np.array([.066,.057,.052])[:,None,None]*(1+(layers-.5)*.5)*np.clip(grain,.5,1.6)*dark
    # Gullies lie in shade and ridges in the light, more than the sun alone would show from afar.
    if 'carved' in T:
        for r,k in ((3,.16),(9,.20),(24,.16)):
            hollow=np.clip((gaussian_filter(y,r)-y)/(r*.55),-1,1);colour=colour*(1-hollow*k*np.array([1.,.94,.82])[:,None,None]*smooth(0,.4,steepness))
    # Heights for the mesh, summits kept.
    g=gaussian_filter(y,.42*FINE/COARSE);tops=maximum_filter(y,int(FINE/COARSE));q=(np.arange(COARSE)+.5)*FINE/COARSE-.5;v,u=np.meshgrid(q,q,indexing='ij')
    grid=map_coordinates(g+np.clip(tops-g,0,60)*.45*smooth(0,60,tops-g),[v,u],order=1,mode='nearest');lo,hi=float(grid.min()),float(grid.max())
    data=base64.b64encode(((grid-lo)/(hi-lo)*65535).round().astype('<u2').tobytes()).decode()
    Path(f'trails/{name}-heights.js').write_text('// Written by build-treks.py from Copernicus GLO-30 heights.\nexport const HEIGHT='+json.dumps({'size':COARSE,'x0':X0,'z0':Z0,'span':SPAN,'min':lo,'max':hi,'data':data},separators=(',',':'))+'\nexport const PATH='+json.dumps(P,separators=(',',':'))+'\n',encoding='utf8',newline='\n')
    s,e=np.gradient(y,m);n=np.stack([-e,np.ones_like(y),-s],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    out=Path('public/trail/textures');Image.fromarray(((n*.5+.5)*255).round().astype('u1')).save(out/f'massif_{name}_n.jpg',quality=84)
    # Rock keeps a little of its own grain; colours are brought near to the kit's ground.
    tone=np.array(T.get('tone',[1.12,1.04,.92]))[:,None,None];colour=colour*(1+(tone-1)*smooth(.5,.2,colour.mean(0)))*T.get('gain',1.25)
    rgb=np.clip(colour,0,.94);rgb=np.where(rgb<.0031308,rgb*12.92,1.055*rgb**(1/2.4)-.055);Image.fromarray((rgb.transpose(1,2,0)*255).round().astype('u1')).save(out/f'massif_{name}.jpg',quality=84)
    # Where the named summits ended up, for the lookout and the binoculars.
    for lat,lon,label in T.get('names',[]):
        best=None;home=S[-1]
        for plat,plon,km,side,at,alt,lev,turn,*size in [*T['peaks'],(home[1],home[2],80,float(pathX(home[0])),home[0],home[3],home[0],home[4])]:
            far=math.hypot((lat-plat)*110.83,(lon-plon)*land.k/1000)
            if far<km*.5 and (best is None or far<best[0]):
                a=math.radians(turn);E,N=(lon-plon)*land.k,(lat-plat)*110830;big=scale*(size[0] if size else 1);best=(far,side+(E*math.cos(a)-N*math.sin(a))*big,at+(E*math.sin(a)+N*math.cos(a))*big)
        if best:
            i,j=int((-best[2]-Z0)/m),int((best[1]-X0)/m);win=y[max(0,i-22):i+23,max(0,j-22):j+23];q=np.unravel_index(win.argmax(),win.shape);print(' ',label,'x',round(X0+(max(0,j-22)+q[1]+.5)*m),'t',round(-(Z0+(max(0,i-22)+q[0]+.5)*m)),'y',round(float(win.max())))
    print(name,'heights',round(lo),round(hi))
    if len(sys.argv)>1 and (cache/'preview').exists() is False: (cache/'preview').mkdir()
    sun=np.array([-.5,.62,.6]);shade=np.clip(n@sun,0,1)[...,None];Image.fromarray((np.clip(rgb.transpose(1,2,0)*(.35+.9*shade),0,1)*255).astype('u1')).resize((1024,1024)).save(cache/'preview'/f'{name}.jpg')

for name in sys.argv[2:]: build(name)
