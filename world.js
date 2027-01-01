import {heritage} from './heritage.js'
import {chunks} from './chunks.js'
import {buildLandmarks} from './landmarks.js'
import {wayside,bunting,lodge,cascades,stepHeight} from './wayside.js'
import {bedAt,washed,pondAt,riverCell,trailWorks,village,footingHeight} from './valley.js'
import {forest} from './forest.js'
import {wet,pour} from './stream.js'
import {boxMaterial,matrix,scenery,board} from './kit-models.js'
import {terrainMaterial,weights,along,cover} from './kit-ground.js'
import {climate,setClimate,weathered} from './stone.js'
import {street} from './kit-village.js'
import {bridgesNear} from './spans.js'
import {features} from './mapped.js'
import * as T from 'three'
import {route,point,nearest,clamp,camps,bearing,scale,first,end,datum,span} from './classic.js'
import {terrain} from './geography.js'

// The mesh and IK sample identical triangles. Blend a narrow walking bench
// into the DEM, retaining the valley sides and ridgelines further away.
const heights=new Map()
export const block=[-624,3008,-944,3776]
function vertex(x,s){
 const key=x+4096*s
 if(!heights.has(key)){
  const p=nearest(x,s)
  const blend=T.MathUtils.smoothstep(p.distance,1.8,26)
  let h=T.MathUtils.lerp(p.h,terrain(x,s),blend),d=p.distance
  const over=span(p.at)
  // Open air under the long bridge, falling away from both rims.
  if(over){
   const rim=T.MathUtils.smoothstep(Math.min(p.at-over[0],over[1]-p.at),0,24)
   h=Math.min(terrain(x,s),p.h-2-14*rim);d=Math.max(8,d)
  }
  for(const camp of camps){
   const away=Math.hypot(x-camp.x,s-camp.s)
   const radius=camp.at===0?2:camp.at>17500?15:13
   if(away<radius+14)h=T.MathUtils.lerp(camp.h,h,T.MathUtils.smoothstep(away,radius,radius+14))
  }
  // Farm benches below Chhomrong and the stream bed under its footbridge.
  if(s<270&&s>0&&Math.abs(x)<190){
   const weight=T.MathUtils.smoothstep(p.distance,3,8)*(1-T.MathUtils.smoothstep(s,192,270))
   h+=weight*(Math.round(h/9)*9-h)*.85
  }
  const channel=Math.abs((x-79.2)*.85+(s-265.8)*.53)
  if(channel<8&&p.distance<9&&p.at>1320&&p.at<1490)
   h-=22*(1-T.MathUtils.smoothstep(channel,2,8))*(1-T.MathUtils.smoothstep(p.distance,5,9))
  const bank=h
  h=pondAt(x,s,bedAt(x,s,h,p.distance,p.at),p.distance)
  // No trodden earth in the stream bed under a bridge.
  if(bank-h>2)d=Math.max(8,d)
  heights.set(key,{y:(h-datum)/scale,d})
 }
 return heights.get(key)
}
export function ground(x,s){
 const i=Math.floor(x),j=Math.floor(s),u=x-i,v=s-j
 const b=vertex(i+1,j).y,c=vertex(i,j+1).y
 return u+v<=1?vertex(i,j).y*(1-u-v)+b*u+c*v:vertex(i+1,j+1).y*(u+v-1)+b*(1-v)+c*(1-u)
}
// Movement, altitude and saves use floor. Feet also land on the kit's stone steps.
export const floor=(x,s)=>footingHeight(x,s,ground)
export const footing=(x,s)=>Math.max(floor(x,s),stepHeight(x,s))
// Grey gneiss and slate below; from the gorge up more and more pale granite.
const stones=climate({forest:(x,s)=>cover(x,s)[0],metres:y=>datum+y*scale,rock:h=>{const k=T.MathUtils.smoothstep(h,2700,3500);return [.5-.22*k,.32-.2*k,.18,.04+.45*k]}})
export function landscape(scene){
 setClimate(stones)
 let seed=567+route.id
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647

 const trees=[],objects=[],batch=new Map(),dummy=new T.Object3D()
 const cube=new T.BoxGeometry(),props=scenery(scene),put=props.put
 function box(kind,x,y,s,w,h,d,a=0,r=0,pitch=0){
  dummy.position.set(x,y,-s);dummy.scale.set(w,h,d);dummy.rotation.set(pitch,a,r,'YXZ');dummy.updateMatrix()
  if(!batch.has(kind))batch.set(kind,[])
  batch.get(kind).push(dummy.matrix.clone())
 }
 const xyz=[],offsets=[],indices=[]
 function triangle(a,b,c){
  for(const p of [a,b,c]){
   if(p.index===undefined){
    p.index=offsets.length
    xyz.push(p.x,p.y,-p.s)
    offsets.push(Math.min(8,p.d))
   }
   indices.push(p.index)
  }
 }
 function node(x,s){
  const p=vertex(x,s)
  p.x=x;p.s=s
  return p
 }
 // Meter grid around the walkable corridor, stitched to 64 m DEM cells outside.
 const waterCell=(x,s)=>riverCell(x,s)||(x>=1408&&x<=1520&&s>=1568&&s<=1696)
 const fine=(x,s)=>waterCell(x,s)||nearest(x+4,s+4).distance<20
 for(let x=block[0];x<block[1];x+=8)for(let s=block[2];s<block[3];s+=8){
  if(fine(x,s)){
   for(let i=x;i<x+8;i++)for(let j=s;j<s+8;j++){
    const a=node(i,j),b=node(i+1,j),c=node(i,j+1)
    triangle(a,b,c);triangle(b,node(i+1,j+1),c)
   }
  }else{
   const a=node(x,s),b=node(x+8,s),c=node(x,s+8),d=node(x+8,s+8)
   if(Math.min(a.d,b.d,c.d,d.d)>34&&![waterCell(x+8,s),waterCell(x-8,s),waterCell(x,s+8),waterCell(x,s-8)].some(Boolean)){
    triangle(a,b,c);triangle(b,d,c);continue
   }
   const middle=node(x+4,s+4)
   function edge(p,q,split){
    const n=split?8:1
    let last=p
    for(let i=1;i<=n;i++){
     const next=node(p.x+(q.x-p.x)*i/n,p.s+(q.s-p.s)*i/n)
     triangle(last,next,middle);last=next
    }
   }
   edge(a,b,fine(x,s-8));edge(b,d,fine(x+8,s));edge(d,c,fine(x,s+8));edge(c,a,fine(x-8,s))
  }
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('offsetTrail',new T.Float32BufferAttribute(offsets,1))
 geo.computeVertexNormals()
 // Ground cover blend per vertex, stored as half weights in bytes.
 const wa=new Uint8Array(offsets.length*4),wb=new Uint8Array(offsets.length*4),normal=geo.attributes.normal
 for(let i=0;i<offsets.length;i++){
  const x=xyz[3*i],y=xyz[3*i+1],s=-xyz[3*i+2]
  const p=offsets[i]<8?nearest(x,s):null,q=p?{at:p.at,y:(p.h-datum)/scale}:along(x,s)
  const w=weights(x,y,s,normal.getY(i),q.at,q.y,p?p.distance:q.distance),bare=Math.min(1,washed(x,s)*1.6)*T.MathUtils.smoothstep(normal.getY(i),.42,.66)
  for(let k=0;k<8;k++)w[k]*=1-bare
  w[3]+=bare
  for(let k=0;k<4;k++){wa[4*i+k]=Math.min(255,w[k]*127.5);wb[4*i+k]=Math.min(255,w[4+k]*127.5)}
 }
 geo.setAttribute('wa',new T.BufferAttribute(wa,4,true));geo.setAttribute('wb',new T.BufferAttribute(wb,4,true))
 chunks(scene,geo,terrainMaterial(),true)
 // The crown radius keeps the camera where it always stopped.
 function plant(x,y,s,h){
  const variety=Math.abs(Math.floor(19*x+31*s))%10
  const type=variety<7?3:variety%3
  trees.push({x,s,y,h})
  return Math.min(3.45,h*[.28,.355,.23,.33][type])
 }
 function stone(x,y,s,w,h,d,turn,small){
  const n=Math.floor(Math.abs(x*17+s*29))
  const high=y*scale+datum,alpine=high>3060
  // Washed pale boulders fill the gorge from Hinku to Machhapuchhre Base Camp.
  const name=alpine?high<3700?'boulder_pale_'+'ab'[n%2]:'boulder_alpine':w>.95?'boulder_big':'boulder_'+'abc'[n%3]
  // On a slope or at the edge of a gully it sits as deep as its lower side needs, so nothing hangs in the air.
  let low=y;for(let i=0;i<8;i++)low=Math.min(low,ground(x+Math.cos(i*.785)*w*.95,s+Math.sin(i*.785)*w*.95))
  put(name,matrix(x,y-h*.25-Math.min((y-low)*.85,h*1.25),s,turn+n%6,w*2.1,h*2.4,d*2.1),small?90:w>.9?330:200)
 }
 for(let i=0;i<20200;i++){
  const t=point(first+rnd()*(end-first))
  const x=t.x+rnd()*110-55,s=t.s+rnd()*110-55
  const d=nearest(x,s).distance
  if(s>0&&s<274&&Math.abs(x)<160&&rnd()<.93)continue
  const y=ground(x,s)
  if(Math.abs(ground(x+1,s)-y)>1.2||Math.abs(ground(x,s+1)-y)>1.2)continue
  if(d<3.1||camps.some(p=>Math.hypot(p.x-x,p.s-s)<16))continue
  const h=2+rnd()*7
  let crown=0
  // The land cover map and photographs agree: no trees above Hinku Cave.
  if(y*scale+datum>3060||rnd()<.12)stone(x,y,s,h*.19,h*.16,h*.17,0)
  else {rnd();crown=plant(x,y,s,h)}
  if(d<16)objects.push({x,s,r:.75,crown})
 }
 const flags=bunting(scene)
 // Gate and flag posts: thin, but nobody walks or looks through them.
 const posts=[]
 for(const camp of camps){
  const {x:cx,s:cs,at}=camp
  const angle=bearing(point(at-18),point(at+18))
  const dx=Math.cos(angle),ds=-Math.sin(angle)
  const size=at===0?.66:.8,off=at===0?3.1:3.2,sx=cx+dx*off-Math.sin(angle)*.55,ss=cs+ds*off-Math.cos(angle)*.55
  board(scene,camp.name.toUpperCase(),camp.h.toLocaleString('en-US')+' m',sx,Math.max(ground(sx,ss),ground(cx,cs)-.5),ss,-angle,size)
  const top=Math.max(ground(cx,cs),ground(cx+3*dx,cs+3*ds),ground(cx-3*dx,cs-3*ds))+3.7
  for(const k of [-3,3]){
   const x=cx+k*dx,s=cs+k*ds,y=ground(x,s)
   box('timber',x,(y+top)/2,s,.12,top-y+.4,.12);posts.push({x,s,r:.3,crown:.34,kit:true})
  }
  const post=k=>new T.Vector3(cx+k*dx,top,-cs-k*ds)
  flags.strand(post(-3),post(3),.6)
  for(const k of [-1,1]){
   lodge(camp,k,angle,ground,box,objects,flags,put)
   if(at>17500){
    const end=post(3*k)
    end.x-=Math.sin(angle)*9;end.z+=Math.cos(angle)*9
    const h=ground(end.x,-end.z)
    end.y=h+1.32
    box('timber',end.x,h+.68,-end.z,.09,1.46,.09);posts.push({x:end.x,s:-end.z,r:.28,kit:true})
    flags.strand(post(3*k),end,.53)
   }
  }
 }
 buildLandmarks({ground,box,put,objects,flags,sign:(...args)=>board(scene,...args)})
 village(ground,box,nearest,objects,put)
 trailWorks(scene,ground,box,put,rnd)
 cascades(scene,ground)
 pour(scene)
 for(const list of [trees,objects])for(let i=list.length;i--;)if((list===trees||list[i].crown)&&wet(list[i].x,list[i].s,ground(list[i].x,list[i].s),.9))list.splice(i,1)
 const added=[]
 const foliage=wayside(scene,ground,floor,()=>[...objects,...added])
 // Loose stones between the obstacles.
 for(let i=0;i<12400;i++){
  const p=point(first+rnd()*(end-first)),x=p.x+rnd()*14-7,s=p.s+rnd()*14-7
  if(nearest(x,s).distance<1.75||p.h<3300&&rnd()<.55)continue
  const w=.1+rnd()**2*.34
  stone(x,ground(x,s),s,w,w*.8,w*.9,rnd()*6,true)
 }
 heritage(ground,objects,put,flags,box)
 // Cairns on the last climb to Base Camp.
 for(const at of [18320,18900,19650,20120,20480,20700]){
  const p=point(at),a=bearing(point(at-8),point(at+8)),k=at%3-1||1,x=p.x+k*3.4*Math.cos(a),s=p.s-k*3.4*Math.sin(a)
  put('cairn',matrix(x,ground(x,s),s,at,1.1),200)
 }
 // Kit buildings that the game never had. They are solid, and stand clear of the path.
 street({ground,box,put,flags,objects,added})
 flags.finish()
 for(const [kind,list] of batch){
  // What people walk on is no wall.
  const material=boxMaterial(kind==='deck'?'timber':kind),shape=kind==='deck'?cube.clone():cube,cells=new Map()
  if(kind==='deck')shape.userData={step:true}
  for(const m of list){
   const key=Math.floor(m.elements[12]/128)+64*Math.floor(m.elements[14]/128)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(m)
  }
  for(const group of cells.values()){
   const mesh=new T.InstancedMesh(shape,material,group.length)
   group.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.castShadow=mesh.receiveShadow=true;scene.add(weathered(mesh))
  }
 }
 props.finish()
 const canopy=forest(scene,trees,ground,point,nearest,[first,end],(x,s)=>!wet(x,s,ground(x,s),.9)&&!objects.some(o=>o.house&&Math.hypot(o.x-x,o.s-s)<9)&&!added.some(o=>Math.hypot(o.x-x,o.s-s)<o.r+3.5),(x,s)=>!added.some(o=>Math.hypot(o.x-x,o.s-s)<o.r+1.4))
 return {roofs:objects.filter(o=>o.roof).map(o=>o.roof),bridged:at=>[...features.bridges,...features.fords].some(([a,b])=>at>a-2&&at<b+2),trees:canopy.trees,obstacles:objects.concat(added,posts.filter(o=>nearest(o.x,o.s).distance-o.r>2.4)),posts,updateForest(x,s,resolution){props.update(x,s);bridgesNear(x,s);foliage(x,s,resolution);canopy(x,s,resolution)}}
}
