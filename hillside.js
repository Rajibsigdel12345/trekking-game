// The rest of a big village: the houses that fill the slope above and below the street, such as the bowl of Namche.
// Nobody walks up to them, so they are plain: a few shapes, drawn many times, each with its own walls and roof.
// A trek lists them as town:[[from,to,near,far,rows]]: metres along the path, metres from it (+ right) and rows of houses,
// and how it looks: 'namche', 'stone' or 'bright'.
import * as T from 'three'
import {library} from './kit-models.js'
import {lamps} from './materials.js'

const chance=seed=>()=>(seed=seed*16807%2147483647)/2147483647
// Length, depth and height of the walls, storeys and windows in a row.
const shapes=[[11,6.4,5.2,2,5],[8.4,6,2.9,1,3],[14.5,6.6,5.3,2,7],[12,7,7.9,3,5]]
// Painted walls: plaster or stone, blue and green window frames, and in a second picture the lamps behind them.
function wall([,,,floors,windows],seed){
 const W=512,H=128*floors,make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},day=make(),night=make(),g=day.getContext('2d'),n=night.getContext('2d'),r=chance(seed)
 g.fillStyle='#e9e6dc';g.fillRect(0,0,W,H);n.fillStyle='#000';n.fillRect(0,0,W,H)
 for(let i=0;i<260;i++){g.fillStyle=`rgba(${r()<.5?'90,84,74':'255,255,250'},${.05+.08*r()})`;const w=20+70*r();g.fillRect(r()*W-10,r()*H,w,4+12*r())}
 // Rain has washed the plaster off the stones at the foot.
 for(let i=0;i<150;i++){const y=H-r()*r()*46;g.fillStyle=`rgba(${100+40*r()|0},${94+36*r()|0},${84+30*r()|0},.55)`;g.fillRect(r()*W,y,12+20*r(),5+6*r())}
 for(let f=0;f<floors;f++)for(let i=0;i<windows;i++){
  const w=W/windows*.5,x=W*(i+.5)/windows-w/2,door=f===floors-1&&i===(windows>>1),y=f*128+(door?30:30),h=door?96:58
  g.fillStyle=door?'#6d4526':'#2f6d9e';g.fillRect(x-7,y-7,w+14,h+(door?7:14));g.fillStyle=door?'#4a2d18':'#1c242b';g.fillRect(x,y,w,h)
  if(!door){g.fillStyle='#d9e2e6';g.fillRect(x+w/2-2,y,4,h);g.fillRect(x,y+h*.42,w,4)}
  if(!door&&r()<.44){n.fillStyle=r()<.7?'#ffc778':'#ffe3b0';n.fillRect(x,y,w,h);n.fillStyle='#000';n.fillRect(x+w/2-2,y,4,h);n.fillRect(x,y+h*.42,w,4)}
 }
 const map=new T.CanvasTexture(day),emissiveMap=new T.CanvasTexture(night);map.colorSpace=emissiveMap.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshStandardMaterial({name:'town_wall',map,emissiveMap,emissive:'#ffb45c',emissiveIntensity:0,roughness:.92})
}
// Walls with gables and a stone foot that goes down into the slope; roof of two sheets with wide eaves.
function house([L,D,H]){
 const pos=[],uv=[],roof=[],ruv=[],l=L/2,d=D/2,up=D*.24,foot=-3.2
 const quad=(list,texts,a,b,c,e,t)=>{list.push(...a,...b,...c,...a,...c,...e);const [p,q,u,v]=t;texts.push(p,q,u,q,u,v,p,q,u,v,p,v)}
 for(const s of [1,-1])quad(pos,uv,[-l*s,0,d*s],[l*s,0,d*s],[l*s,H,d*s],[-l*s,H,d*s],[0,0,1,1])
 // The short sides show one bay of the same picture.
 for(const s of [1,-1]){quad(pos,uv,[l*s,0,d*s],[l*s,0,-d*s],[l*s,H,-d*s],[l*s,H,d*s],[0,0,.4,1]);pos.push(l*s,H,d*s,l*s,H,-d*s,l*s,H+up,0);uv.push(.02,.965,.1,.965,.06,.99)}
 // The foot takes the plain strip at the bottom of the picture.
 for(const [a,b] of [[[-l,d],[l,d]],[[l,d],[l,-d]],[[l,-d],[-l,-d]],[[-l,-d],[-l,d]]]){const k=1.03;quad(pos,uv,[a[0]*k,foot,a[1]*k],[b[0]*k,foot,b[1]*k],[b[0]*k,.12,b[1]*k],[a[0]*k,.12,a[1]*k],[0,.002,1,.055])}
 const e=.75,ll=l+e,dd=d+e,drop=up*e/d
 for(const s of [1,-1])quad(roof,ruv,[-ll*s,H-drop,dd*s],[ll*s,H-drop,dd*s],[ll*s,H+up+.05,0],[-ll*s,H+up+.05,0],[0,0,ll*2/3,dd*1.05/3])
 for(const s of [1,-1])quad(roof,ruv,[ll*s,H-drop-.07,dd*s],[-ll*s,H-drop-.07,dd*s],[-ll*s,H+up-.02,0],[ll*s,H+up-.02,0],[0,0,ll*2/3,dd*1.05/3])
 const shape=(p,t)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.computeVertexNormals();return g}
 return [shape(pos,uv),shape(roof,ruv)]
}
const stone=[.45,.42,.38],blue=[.05,.18,.42],green=[.035,.22,.15],red=[.33,.06,.045],grey=[.42,.44,.46],slate=[.17,.17,.18]
const looks={namche:{kinds:[0,1,0,2,1,3],walls:[[.86,.84,.79],[.80,.78,.73],[.52,.48,.43],[.45,.42,.38],[.84,.76,.58],[.60,.56,.50],[.80,.66,.60]],roofs:[blue,blue,green,green,red,[.10,.32,.44],grey]},
 stone:{kinds:[1,0,1,1,2],walls:[stone,stone,[.52,.48,.43],[.60,.56,.50],[.80,.78,.73]],roofs:[slate,slate,grey,blue,red]},
 bright:{kinds:[0,3,2,3,1],walls:[[.82,.52,.50],[.84,.74,.50],[.50,.66,.58],[.80,.78,.73],[.84,.60,.40],stone,stone],roofs:[blue,blue,blue,blue,green,[.10,.32,.44],red]}}
export function hillside(scene,towns=[],{height,pathX,free=()=>true}){
 if(!towns.length)return {step(){},roofs:[]}
 const r=chance(90127),list=shapes.map(()=>[]),roofs=[],taken=[]
 for(const [from,to,near,far,rows,style='namche'] of towns)for(let row=0;row<rows;row++){
  const d0=near+(far-near)*(rows>1?row/(rows-1):0);let t=from+r()*9
  while(t<to){
   const {kinds}=looks[style],kind=kinds[Math.floor(r()*kinds.length)],[L,D,H]=shapes[kind],middle=t+L/2,d=d0+(r()-.5)*3.4,x=pathX(middle)+d;t+=L+1.9+r()*r()*9
   // Its long side follows the slope.
   const e=5,gx=height(x+e,-middle)-height(x-e,-middle),gz=height(x,-middle+e)-height(x,-middle-e),steep=Math.hypot(gx,gz)/(2*e)
   if(steep>.95||!free(middle,d))continue
   const turn=(steep>.05?Math.atan2(gx,gz):Math.PI/2)+Math.PI+(r()-.5)*.22,c=Math.cos(turn),s=Math.sin(turn)
   if(taken.some(([a,b,l])=>Math.hypot(a-x,b+middle)<(l+L)/2+.6))continue
   // It stands on the middle of its ground; the uphill side is dug in, the downhill side has a stone foot.
   const ys=[[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].map(([i,j])=>height(x+c*i*L/2+s*j*D/2,-middle-s*i*L/2+c*j*D/2)),low=Math.min(...ys),high=Math.max(...ys)
   if(high-low>5.4)continue
   const y=Math.min(low+2.6,(low+high)/2+.25);if(high-y>H*.45)continue
   taken.push([x,-middle,L])
   list[kind].push([new T.Matrix4().makeRotationY(turn).setPosition(x,y,-middle),looks[style]]);roofs.push({x:x+c*L*.2,s:middle+s*L*.2,y:y+H+D*.2})
  }
 }
 // The kit's roof sheet, with the paint of each house instead of its own; snow settles on it as on the others.
 const sheet=library.lodge_blue.find(p=>/^roof/.test(p.material.name)).material,tin=sheet.clone();tin.color.set('#fff');tin.customProgramCacheKey=()=>'town_roof'
 // The instance colour already tells the kit's stone and tin where they stand (stone.js), so the paint comes on its own.
 tin.onBeforeCompile=s=>{sheet.onBeforeCompile(s);s.vertexShader='attribute vec3 paint;varying vec3 vPaint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPaint=paint;');s.fragmentShader='varying vec3 vPaint;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vPaint;')}
 const walls=[],meshes=[],colour=new T.Color()
 shapes.forEach((shape,k)=>{
  if(!list[k].length)return
  const [body,cover]=house(shape),look=wall(shape,331+k*77);walls.push(look)
  for(const [g,m,part,spread] of [[body,look,'walls',.12],[cover,tin,'roofs',.3]]){
   const mesh=new T.InstancedMesh(g,m,list[k].length),coat=[];mesh.name=m.name
   list[k].forEach(([q,style],i)=>{mesh.setMatrixAt(i,q);const paints=style[part],c=paints[Math.floor(r()*paints.length)],v=1-spread+2*spread*r();if(m===tin)coat.push(c[0]*v,c[1]*v,c[2]*v);else mesh.setColorAt(i,colour.setRGB(c[0]*v,c[1]*v,c[2]*v))})
   if(coat.length)g.setAttribute('paint',new T.InstancedBufferAttribute(new Float32Array(coat),3))
   mesh.receiveShadow=true;mesh.castShadow=true;mesh.computeBoundingSphere();scene.add(mesh);meshes.push(mesh)
  }
 })
 return {roofs,meshes,count:roofs.length,step(s){const on=towns.some(([a,b])=>s>a-420&&s<b+420);for(const m of meshes)m.visible=on;for(const m of walls)m.emissiveIntensity=lamps.value*1.5}}
}
