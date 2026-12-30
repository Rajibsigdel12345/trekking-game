import {heritage} from './heritage.js'
import {chunks} from './chunks.js'
import {buildLandmarks} from './landmarks.js'
import {wayside,bunting,lodge,cascades} from './wayside.js'
import {bedAt,riverCell,trailWorks,village,footingHeight} from './valley.js'
import {forest} from './forest.js'
import {surface, terrainMaterial,paving} from './materials.js'
import * as T from 'three'
import {route,point,nearest,clamp,camps,bearing,scale} from './game.js'
import {terrain} from './geography.js'

// The mesh and IK sample identical triangles. Blend a narrow walking bench
// into the DEM, retaining the valley sides and ridgelines further away.
const heights=new Map()
function trailSign(scene,camp,angle,x,y,s){
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=224
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#164441';ctx.fillRect(0,0,768,224)
 ctx.strokeStyle='#dfd6aa';ctx.lineWidth=5;ctx.strokeRect(9,9,750,206)
 ctx.textAlign='center';ctx.fillStyle='#f5ce72';ctx.font='bold 26px sans-serif'
 ctx.fillText('ANNAPURNA   /   NEPAL',384,53)
 ctx.fillStyle='#fff9df';ctx.font='bold 55px sans-serif'
 ctx.fillText(camp.name.toUpperCase(),384,127,710)
 ctx.font='bold 36px sans-serif'
 ctx.fillText(camp.subtitle??(camp.h.toLocaleString('en-US')+' m'),384,184)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(2.72,.8),new T.MeshBasicMaterial({map}))
 sign.rotation.y=-angle
 sign.position.set(x-.16*Math.sin(angle),y,s+.16*Math.cos(angle))
 scene.add(sign)
}
function vertex(x,s){
 const key=x+4096*s
 if(!heights.has(key)){
  const p=nearest(x,s)
  const blend=T.MathUtils.smoothstep(p.distance,1.8,13)
  let h=T.MathUtils.lerp(p.h,terrain(x,s),blend)
  for(const camp of camps){
   const d=Math.hypot(x-camp.x,s-camp.s)
   const radius=camp.at===0?2:camp.at>17500?13:8
   if(d<radius+5)h=T.MathUtils.lerp(camp.h,h,T.MathUtils.smoothstep(d,radius,radius+5))
  }
  // Farm benches below Chhomrong and the stream bed under its footbridge.
  if(s<135&&s>0&&Math.abs(x)<95){
   const weight=T.MathUtils.smoothstep(p.distance,3,8)*(1-T.MathUtils.smoothstep(s,96,135))
   h+=weight*(Math.round(h/9)*9-h)*.85
  }
  const channel=Math.abs((x-39.6)*.85+(s-132.9)*.53)
  if(channel<4&&p.distance<9&&p.at>1320&&p.at<1490)
   h-=22*(1-T.MathUtils.smoothstep(channel,1,4))*(1-T.MathUtils.smoothstep(p.distance,5,9))
  h=bedAt(x,s,h,p.distance)
  heights.set(key,{y:(h-route.start)/scale,d:p.distance})
 }
 return heights.get(key)
}
export function ground(x,s){
 const i=Math.floor(x),j=Math.floor(s),u=x-i,v=s-j
 const b=vertex(i+1,j).y,c=vertex(i,j+1).y
 return u+v<=1?vertex(i,j).y*(1-u-v)+b*u+c*v:vertex(i+1,j+1).y*(u+v-1)+b*(1-v)+c*(1-u)
}
export const footing=(x,s)=>footingHeight(x,s,ground)
export const floor=footing
export function landscape(scene){
 let seed=567+route.id
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647

 const trees=[],objects=[],batch=new Map(),dummy=new T.Object3D()
 const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),cone=new T.ConeGeometry(1,1,8)
 function add(g,c,x,y,s,w,h,d,a=0,r=0,pitch=0){
  dummy.position.set(x,y,-s);dummy.scale.set(w,h,d);dummy.rotation.set(pitch,a,r);dummy.updateMatrix()
  if(!batch.has(g))batch.set(g,[])
  batch.get(g).push([dummy.matrix.clone(),new T.Color(c)])
 }
 const glass=new T.BoxGeometry()
 const boulder=new T.IcosahedronGeometry(1,5)
 const points=boulder.attributes.position
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
  const radius=1+.13*Math.sin(4*x+3*z)*Math.cos(5*y-z)+.045*Math.sin(13*z+9*x)
  points.setXYZ(i,x*radius,y*radius,z*radius)
 }
 boulder.computeVertexNormals()
 const timber=new T.BoxGeometry()
 const wood=new Set([0x53372a,0x573725,0x54301e,0x633524,0x986339,0x533328])
 const box=(...args)=>add(args[0]===0xf5b869?glass:wood.has(args[0])?timber:cube,...args)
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
 const waterCell=(x,s)=>riverCell(x,s)||(x>=704&&x<=760&&s>=784&&s<=848)
 const fine=(x,s)=>waterCell(x,s)||nearest(x+4,s+4).distance<20
 for(let x=-312;x<1504;x+=8)for(let s=-312;s<1632;s+=8){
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
 chunks(scene,geo,terrainMaterial(),true)
 function plant(x,y,s,h,angle,w,d){
  dummy.position.set(x,y,-s);dummy.rotation.set(0,angle,0)
  dummy.scale.set(h*w,h,h*d);dummy.updateMatrix()
  const variety=Math.abs(Math.floor(19*x+31*s))%10
  const type=variety<7?3:variety%3
  trees.push({x,s,type,matrix:dummy.matrix.clone()})
  return Math.min(3.45,h*Math.max(w,d)*[.28,.355,.23,.33][type])
 }
 for(let i=0;i<8500;i++){
  const t=point(rnd()*route.distanceMeters)
  const x=t.x+rnd()*110-55,s=t.s+rnd()*110-55
  const d=nearest(x,s).distance
  if(s<137&&Math.abs(x)<80&&rnd()<.93)continue
  const y=ground(x,s)
  if(Math.abs(ground(x+1,s)-y)>1.2||Math.abs(ground(x,s+1)-y)>1.2)continue
  if(d<3.1||camps.some(p=>Math.hypot(p.x-x,p.s-s)<16))continue
  const h=2+rnd()*7
  let crown=0
  if(y*scale+route.start>3190||rnd()<.12)add(d<10?boulder:rock,0x78796b,x,y,s,h*.19,h*.16,h*.17)
  else crown=plant(x,y,s,h,rnd()*6.28,1,1)
  if(d<16)objects.push({x,s,r:.75,crown})
 }
 const flags=bunting(scene)
 for(const camp of camps){
  const {x:cx,s:cs,at}=camp
  const angle=bearing(point(at-18),point(at+18))
  const dx=Math.cos(angle),ds=-Math.sin(angle)
  const sx=cx+dx*3,ss=cs+ds*3,sy=ground(sx,ss)+(at===0?.95:0)
  box(0x53372a,sx,sy+1.82,ss,2.8,.87,.12,-angle)
  trailSign(scene,camp,angle,sx,sy+1.82,-ss)
  const top=Math.max(ground(cx,cs),ground(cx+3*dx,cs+3*ds),ground(cx-3*dx,cs-3*ds))+3.7
  for(const k of [-3,3]){
   const x=cx+k*dx,s=cs+k*ds,y=ground(x,s)
   box(0x573725,x,(y+top)/2,s,.12,top-y+.4,.12)
  }
  const post=k=>new T.Vector3(cx+k*dx,top,-cs-k*ds)
  flags.strand(post(-3),post(3),.6)
  for(const k of [-1,1]){
   lodge(camp,k,angle,ground,box,objects,flags)
   if(at>17500){
    const end=post(3*k)
    end.x-=Math.sin(angle)*9;end.z+=Math.cos(angle)*9
    const h=ground(end.x,-end.z)
    end.y=h+1.32
    box(0x573725,end.x,h+.68,-end.z,.09,1.46,.09)
    flags.strand(post(3*k),end,.53)
   }
  }
 }
 buildLandmarks({ground,box,add,boulder,objects,sign:(...args)=>trailSign(scene,...args)})
 flags.finish()
 village(ground,box,nearest,objects)
 const slab=trailWorks(scene,ground,add,box,timber,rnd)
 cascades(scene,ground)
 const foliage=wayside(scene,ground,footing,box)
 for(let i=0;i<16500;i++){
  const p=point(rnd()*route.distanceMeters),x=p.x+rnd()*12-6,s=p.s+rnd()*12-6,y=ground(x,s)
  if(nearest(x,s).distance<1.52)continue
  if(p.at>2100&&p.at<11400&&rnd()<.17){
   for(let n=0;n<6;n++){
    const h=1+rnd()*2.4
    add(cone,0x67873b,x+rnd()*.6,y+h*.45,s+rnd()*.6,.048,h,.048,0,rnd()*.36-.18)
   }
  }else if(p.h>3500||rnd()<.24)add(rock,0x716659,x,y,s,.17+rnd()*.35,.1+rnd()*.18,.31)
  else add(cone,0x69733c,x,y+.1,s,.055,.14+rnd()*.36,.05)
 }
 for(const [g,list] of batch){
  const material=g===glass?new T.MeshStandardMaterial({emissive:0xff9835,emissiveIntensity:1.85}):g===slab?paving():g===rock||g===boulder?surface('rock_face_03',.85):g===timber?surface('weathered_planks',.64):new T.MeshStandardMaterial({flatShading:true})
  const cells=new Map()
  for(const item of list){
   const e=item[0].elements
   const key=Math.floor(e[12]/128)+64*Math.floor(e[14]/128)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(item)
  }
  for(const instances of cells.values()){
  const mesh=new T.InstancedMesh(g,material,instances.length)
  instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,g===rock||g===boulder||g===timber?c.clone().lerp(new T.Color(0xffffff),.42):c)})
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
  }
 }
 const heritageView=heritage(scene,ground,objects)
 const canopy=forest(scene,trees)
 return {obstacles:objects,updateForest(x,s,resolution){heritageView(x,s);foliage(x,s);canopy(x,s,resolution)}}
}
