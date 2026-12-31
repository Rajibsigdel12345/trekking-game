// The kit's ground material, mountains and ground cover rules, fitted to the
// game's route. Walkable heights near the trail still come from the game.
import * as T from 'three'
import {camps,trail,datum,scale} from './geography.js'
import {snowfall,settled} from './materials.js'
import {features} from './mapped.js'
import {base} from './kit-models.js'
import {treadGround} from './tracks.js'
import {crags} from './crags.js'

const {lerp,clamp}=T.MathUtils
export const smooth=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}

// Match route chainage to the kit's one kilometre trail by landmark, so each
// stretch gets the kit scenery designed for that place.
const stages=[[-3888,250],[-2359,250],[-2150,100],[-1650,100],[-1450,215],[-450,215],[0,4],[900,168],[1368,199],[1445,262],[3862,330],[7329,404],[9570,500],[11513,560],[12407,645],[13540,700],[14394,750],[17809,840],[20906,996]]
export function kitT(at){
 let i=1
 while(i<stages.length-1&&at>stages[i][0])i++
 const [a,b]=[stages[i-1],stages[i]]
 return lerp(a[1],b[1],clamp((at-a[0])/(b[0]-a[0]),0,1))
}

const P=new Uint8Array(512)
{let s=7;for(let i=0;i<512;i++){s=(s*1103515245+12345)&0x7fffffff;P[i]=s>>16}}
function noise(x,y){
 const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy)
 const g=(a,b)=>P[(P[(xi+a)&255]+yi+b)&511]/127.5-1
 return lerp(lerp(g(0,0),g(1,0),u),lerp(g(0,1),g(1,1),u),v)
}
export const fbm=(x,y,o=4)=>{let a=.5,r=0;for(let i=0;i<o;i++){r+=noise(x,y)*a;x=x*2.03+11.3;y=y*2.03+4.7;a*=.5}return r}

// Kit mountains, moved so its Base Camp stands on the game's Base Camp.
const abc=camps.at(-1),size=384,span=15200,lift=52
const x0=abc.x-7600,z0=-abc.s-8000,low=-28.372798919677734,high=1453.385009765625
let field
function massifHeight(x,z){
 const u=clamp((x-x0)/span*size-.5,0,size-1.001),v=clamp((z-z0)/span*size-.5,0,size-1.001)
 const i=u|0,j=v|0,a=u-i,b=v-j,k=(high-low)/65535
 const y=low+k*lerp(lerp(field[j*size+i],field[j*size+i+1],a),lerp(field[(j+1)*size+i],field[(j+1)*size+i+1],a),b)
 return 2*(y>260?260+(y-260)*1.34:y)+lift
}
const spine=trail.filter((_,i)=>i%16===0).map(p=>({...p,y:(p.h-datum)/scale}))
const water=features.rivers.flatMap(r=>r.filter((_,i)=>i%2===0))
// Nearest route sample for places too far out for geography.nearest().
export function along(x,s){
 let best=Infinity,p
 for(const t of spine){const d=(t.x-x)**2+(t.s-s)**2;if(d<best){best=d;p=t}}
 return {at:p.at,y:p.y,distance:Math.sqrt(best)}
}
// Valley sides climb from the route into the kit's mountains.
export function mountain(x,s){
 let top=Infinity,floor=-Infinity
 for(const t of spine){
  const u=t.x-x,v=t.s-s,d=Math.sqrt(u*u+v*v)
  top=Math.min(top,t.y+d*(t.at<5000?.2:t.at<13000?.6:t.at<16000?.42:.24)+Math.max(0,d-1040)*1.6)
  floor=Math.max(floor,t.y-40-d*.3)
 }
 return Math.min(top,Math.max(floor,massifHeight(x,-s)))
}
// Keep the game's own relief beside the trail and its rivers. y is in scene units.
export function surround(x,s,y){
 let d=Infinity
 for(const t of spine)d=Math.min(d,(t.x-x)**2+(t.s-s)**2)
 d=Math.sqrt(d)
 // Obstacles are placed by testing slopes up to 80 units out, so relief there must not change.
 if(d<84)return y
 let r=Infinity
 for(const [a,b] of water)r=Math.min(r,(a-x)**2+(b-s)**2)
 const weight=smooth(84,330,Math.min(d,Math.sqrt(r)+75))
 return weight?lerp(y,mountain(x,s),weight):y
}

// Forest floor, grass, meadow, moraine, rock, dirt, paving, snow.
const layers=['forest_floor','grass','meadow','moraine','rock','dirt','paving','snow'],metres=[4,3,3,4,4,3,3,4]
export function weights(x,y,s,ny,at,routeY,d){
 const t=kitT(at),z=-s,n=fbm(x*.07+5,z*.07,4),n2=fbm(x*.45,z*.45,3),w=[0,0,0,0,0,0,0,0]
 const forest=smooth(168,200,t)*smooth(775,700,t),alpine=smooth(700,775,t),camp=smooth(815,905,t+n*70)
 w[0]=forest;w[1]=smooth(200,168,t)+forest*smooth(.1,.5,n)*.5;w[2]=alpine*(1-camp*.62);w[3]=camp*.75+alpine*smooth(.05,.4,n2)*.5
 const rock=smooth(lerp(.64,.78,smooth(560,760,t)),.46,ny+n2*.16);w[4]=rock*1.6
 for(let i=0;i<4;i++)w[i]*=1-rock
 const snow=smooth(.02,.3,n+.1+(t-985)*.0021+(y-routeY)*.003)*smooth(840,930,t)*smooth(.62,.8,ny)*smooth(1,3.2,d);w[7]=snow*1.5
 for(let i=0;i<5;i++)w[i]*=1-snow*.9
 let paved=0
 for(const c of camps)if(c.at<17000)paved=Math.max(paved,smooth(6.5,4,Math.hypot(c.x-x,c.s-s)+n2*2))
 for(let i=0;i<8;i++)w[i]*=1-paved*.85
 w[6]+=paved*.85
 return w
}

const image=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Could not load '+src));i.src=src})
async function layerArray(suffix,px,flat,colour){
 const c=document.createElement('canvas');c.width=c.height=px
 const g=c.getContext('2d',{willReadFrequently:true}),data=new Uint8Array(px*px*4*layers.length)
 const images=await Promise.all(layers.map(n=>n==='snow'?null:image(base+'textures/'+n+suffix+'.jpg')))
 images.forEach((img,i)=>{
  if(img)g.drawImage(img,0,0,px,px);else{g.fillStyle=flat;g.fillRect(0,0,px,px)}
  data.set(g.getImageData(0,0,px,px).data,i*px*px*4)
 })
 const t=new T.DataArrayTexture(data,px,px,layers.length)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.anisotropy=4
 if(colour)t.colorSpace=T.SRGBColorSpace
 t.needsUpdate=true
 return t
}
const colours={value:null},normals={value:null}
let current=0
export async function groundDetail(px){
 if(px===current)return
 current=px
 const [c,n]=await Promise.all([layerArray('',px,'#eef2f7',true),layerArray('_n',px,'rgb(128,128,255)')])
 if(px!==current){c.dispose();n.dispose();return}
 const old=[colours.value,normals.value]
 colours.value=c;normals.value=n
 for(const t of old)t?.dispose()
}
let groundLook,massifLook
export async function loadGround(px){
 const L=new T.TextureLoader()
 const [heights,map,nm,rock]=await Promise.all([
  fetch(base+'heights.bin').then(r=>{if(!r.ok)throw Error('Could not load mountains');return r.arrayBuffer()}),
  ...['massif','massif_n','rock'].map(n=>L.loadAsync(base+'textures/'+n+'.jpg')),groundDetail(px)])
 field=new Uint16Array(heights)
 if(field.length!==size*size)throw Error('Incomplete mountain heights')
 rock.wrapS=rock.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 map.anisotropy=nm.anisotropy=rock.anisotropy=4
 massifLook=new T.MeshStandardMaterial({map,normalMap:nm,normalMapType:T.ObjectSpaceNormalMap,roughness:.95})
 massifLook.onBeforeCompile=s=>{
  s.uniforms.uRock={value:rock}
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRock;').replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb*=mix(vec3(1.75,1.6,1.3),vec3(1.),smoothstep(.06,.26,diffuseColor.g));
   float gr=texture(uRock,vMapUv*52.).g*.55+texture(uRock,vMapUv.yx*173.).g*.45;
   diffuseColor.rgb*=mix(clamp(.35+gr*4.6,.45,1.5),1.,smoothstep(.55,.9,diffuseColor.g)*.75);`)
  if(px>512)crags(s)
 }
 groundLook=new T.MeshStandardMaterial({roughness:.95})
 groundLook.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{gCol:colours,gNor:normals,gS:{value:metres},gFar:{value:map},gBox:{value:new T.Vector3(x0,z0,span)},snowfall})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wa;attribute vec4 wb;attribute float offsetTrail;varying vec4 vA;varying vec4 vB;varying vec3 vW;varying vec3 vN;varying float vTrail;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvA=wa*2.;vB=wb*2.;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vTrail=offsetTrail;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   precision highp sampler2DArray; uniform sampler2DArray gCol,gNor; uniform float gS[8]; uniform sampler2D gFar; uniform vec3 gBox; uniform float snowfall;
   ${settled}
   varying vec4 vA;varying vec4 vB;varying vec3 vW;varying vec3 vN;varying float vTrail; vec3 gN;`)
   .replace('#include <map_fragment>',`
   float w[8]; w[0]=vA.x;w[1]=vA.y;w[2]=vA.z;w[3]=vA.w;w[4]=vB.x;w[5]=vB.y;w[6]=vB.z;w[7]=vB.w;
   vec3 cSum=vec3(0.),nSum=vec3(0.); float tot=0.; vec3 an=abs(normalize(vN)); vec2 xz=vW.xz; vec2 side=an.x>an.z?vec2(vW.z,-vW.y):vec2(vW.x,-vW.y);
   vec2 dx=dFdx(xz),dy=dFdy(xz);
   // Textures that would not show are not read.
   float ragged=vTrail>1.8?.35:textureGrad(gCol,vec3(xz*.21,0.),dx*.21,dy*.21).g+textureGrad(gCol,vec3(xz*.53,4.),dx*.53,dy*.53).g;
   float core=1.-smoothstep(.72,1.3,vTrail+(ragged-.35)*.9);
   float powder=laidSnow(vW.xz)*smoothstep(.36,.6,an.y+(layNoise(vW.xz*1.3+vW.y)-.5)*.3);
   for(int i=0;i<8;i++)w[i]*=(1.-core);
   if(vW.z>-216.&&vW.z<260.)w[6]+=core;else w[5]+=core;
   for(int i=0;i<7;i++)w[i]*=1.-powder*.97;
   w[7]+=powder*1.6;
   vec3 X=vec3(1.,0.,0.),B=vec3(0.,0.,-1.); vec3 Ts=an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.),Bs=vec3(0.,1.,0.);
   vec2 sx=dFdx(side),sy=dFdy(side); float steep=smoothstep(.78,.6,an.y);
   float dist=length(vW-cameraPosition),wide=smoothstep(30.,130.,dist);
   for(int i=0;i<8;i++){ if(w[i]<.02) continue; float k=1./gS[i]; bool wall=(i<5)&&steep>.5;
    vec2 p=(wall?side:xz)*k, px_=(wall?sx:dx)*k, py_=(wall?sy:dy)*k;
    vec3 c=textureGrad(gCol,vec3(p,float(i)),px_,py_).rgb; vec3 c2=textureGrad(gCol,vec3(p*.21+.37,float(i)),px_*.21,py_*.21).rgb;
    float l=dot(c,vec3(.33)); c=mix(c,c2*(.5+l/(dot(c2,vec3(.33))+.02)*.5),mix(.4,.85,wide));
    // Far off, one average colour instead of a repeating tile.
    if(wide>0.)c=mix(c,textureLod(gCol,vec3(p,float(i)),20.).rgb,wide*.8);
    vec3 n=dist>85.?vec3(0.,0.,1.):textureGrad(gNor,vec3(p,float(i)),px_,py_).xyz*2.-1.;
    float a=w[i]*(.35+l*1.6); a*=a; tot+=a; cSum+=c*a; nSum+=((wall?Ts:X)*n.x+(wall?Bs:B)*n.y)*a; }
   tot=max(tot,1e-4); float macro=.86+.28*texture(gCol,vec3(vW.xz*.013,4.)).g*2.; vec3 nearC=cSum/tot*macro*1.15;
   vec3 farC=nearC;
   if(dist>28.){vec2 fu=(vW.xz-gBox.xy)/gBox.z; farC=textureGrad(gFar,vec2(fu.x,1.-fu.y),vec2(dx.x,-dx.y)/gBox.z,vec2(dy.x,-dy.y)/gBox.z).rgb*(.75+.5*dot(nearC,vec3(.9)));
   farC*=mix(vec3(1.75,1.6,1.3),vec3(1.),smoothstep(.06,.26,farC.g));
   float gr=textureGrad(gCol,vec3(vW.xz/146.,4.),dx/146.,dy/146.).g*.55+textureGrad(gCol,vec3(vW.zx/44.,4.),dx.yx/44.,dy.yx/44.).g*.45;
   farC*=mix(clamp(.35+gr*4.6,.45,1.5),1.,smoothstep(.55,.9,farC.g)*.75);
   // The far picture was painted for higher ground: keep its snow and scree off the low valley sides.
   vec3 turf=nearC*vec3(.95,1.12,.72)*1.25;
   farC=mix(farC,turf,max(smoothstep(.22,.45,farC.b)*(1.-smoothstep(600.,860.,vW.y)),.8*(1.-smoothstep(140.,380.,vW.y))));}
   float path=w[5]+w[6]+w[7]; diffuseColor.rgb*=mix(nearC,farC,smoothstep(28.,120.,dist)*(1.-min(path+w[4]*.75*(1.-.7*wide),1.))*.85);
   gN=nSum/tot*(1.-.96*smoothstep(18.,85.,dist));`)
   .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(normalize(vN)+gN*1.15),0.)).xyz);')
  treadGround(s)
 }
}
export const terrainMaterial=()=>groundLook

// Everything beyond the detailed valley block, with the kit's own texture.
export function massif(scene,box,step=1){
 const n=Math.floor(size/step),cs=span/(n-1),pos=[],uv=[]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=x0+i*cs,z=z0+j*cs,s=-z
  const inside=Math.min(x-box[0],box[1]-x,s-box[2],box[3]-s)
  const y=inside>90?-600:mountain(x,s)-(inside>0?2+inside*.4:0)
  pos.push(x,y,z);uv.push(i/(n-1),1-j/(n-1))
 }
 const geo=new T.BufferGeometry(),all=[]
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const tiles=new Map()
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
  const a=j*n+i
  const hidden=k=>Math.min(pos[3*k]-box[0],box[1]-pos[3*k],-pos[3*k+2]-box[2],box[3]+pos[3*k+2])>cs*1.5
  const quad=[a,a+n,a+1,a+1,a+n,a+n+1]
  all.push(...quad)
  if([a,a+1,a+n,a+n+1].every(hidden))continue
  const key=Math.floor(i/n*5)+5*Math.floor(j/n*5)
  if(!tiles.has(key))tiles.set(key,[])
  tiles.get(key).push(...quad)
 }
 geo.setIndex(all);geo.computeVertexNormals()
 for(const index of tiles.values()){
  const g=new T.BufferGeometry()
  for(const k of ['position','uv','normal'])g.setAttribute(k,geo.attributes[k])
  g.setIndex(index)
  const bounds=new T.Box3(),p=new T.Vector3()
  for(const i of index)bounds.expandByPoint(p.fromBufferAttribute(geo.attributes.position,i))
  g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  scene.add(new T.Mesh(g,massifLook))
 }
}
