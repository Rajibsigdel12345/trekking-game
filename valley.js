import mapped from './data/sites.json' with {type:'json'}
import {water} from './materials.js'
import {matrix,parts,foundation} from './kit-models.js'
import {terrain} from './geography.js'
import * as T from 'three'
import features from './data/valley.json' with {type:'json'}
import {point,bearing,nearest,datum,span,scale} from './classic.js'

const decks=new Map()
const key=(x,s)=>Math.floor(x)+4096*Math.floor(s)
// Keep connected waterways descending, even where the coarse DEM samples
// an adjacent cliff. Store the channel only within a few metres of the banks.
const beds=new Map(),riverCells=new Set()
export const riverCell=(x,s)=>riverCells.has(key(x,s))
export function bedAt(x,s,h,d){
 const bed=beds.get(key(x,s))
 if(!bed)return h
 const cut=T.MathUtils.smoothstep(bed.distance,bed.width,6)
 return T.MathUtils.lerp(h,bed.h-3,(1-cut)*T.MathUtils.smoothstep(d,1.35,2.35))
}
function channel(line){
 const samples=[]
 for(let i=1;i<line.length;i++){
  const [x0,s0]=line[i-1],[x1,s1]=line[i]
  const dx=x1-x0,ds=s1-s0,len=Math.hypot(dx,ds)
  const n=Math.ceil(len/.8)
  for(let j=0;j<n;j++){
   const x=x0+dx*j/n,s=s0+ds*j/n
   const width=(line.length>200?1.12:1.54)+.18*Math.sin(.55*x+s)
   const p=nearest(x,s)
   const h=Math.min(terrain(x,s)-5,p.distance<12?p.h-14:Infinity)
   samples.push({x,s,width,h})
  }
 }
 let level=Infinity
 for(const t of samples){
  level=Math.min(level-.025,t.h)
  t.h=level
 }
 for(let i=samples.length-2;i>=0;i--)samples[i].h=Math.min(samples[i].h,samples[i+1].h+2.6)
 for(const t of samples){
  const {x,s,h,width}=t
  const a=Math.floor(x/8)*8,b=Math.floor(s/8)*8
  for(let u=a-8;u<=a+8;u+=8)for(let v=b-8;v<=b+8;v+=8)riverCells.add(key(u,v))
  for(let u=Math.ceil(x-6);u<=x+6;u++)for(let v=Math.ceil(s-6);v<=s+6;v++){
   const distance=Math.hypot(u-x,v-s),id=key(u,v)
   if(distance<6&&distance<(beds.get(id)?.distance??Infinity))beds.set(id,{distance,h,width})
  }
 }
 return samples
}
const channels=features.rivers.map(channel)
export function footingHeight(x,s,ground){
 let h=ground(x,s)
 for(const t of decks.get(key(x,s))??[]){
  const dx=x-t.x,ds=s-t.s
  if(Math.abs(dx*t.cos-ds*t.sin)<t.w&&Math.abs(dx*t.sin+ds*t.cos)<t.d)h=Math.max(h,t.y)
 }
 return h
}
export function trailWorks(scene,ground,box,put,rnd){
 for(const [start,end] of [[0,192],...features.stairs,...features.bridges]){
  // Suspension bridges: Chhomrong Khola and the long one below Jhinu.
  const hung=start===1368||!!span(start+1)
  const bridge=features.bridges.some(([a])=>a===start)
  const count=Math.ceil((end-start)/scale/(bridge?.24:.51))
  const step=(end-start)/count
  for(let i=0;i<count;i++){
   const at=start+(i+.5)*step
   // Tight switchbacks occupy less than one slab at game scale.
   // Use the chord for the last short flight above Chhomrong Khola.
   const tight=at>=1290&&at<1368
   const a=point(1290),b=point(1368),f=(at-1290)/78
   const {x,s}=tight?{x:a.x+(b.x-a.x)*f,s:a.s+(b.s-a.s)*f}:point(at)
   const angle=tight?bearing(a,b):bearing(point(at-8),point(at+8))
   const sin=Math.sin(angle),cos=Math.cos(angle)
   const corner=Math.hypot(point(at+8).x-point(at-8).x,point(at+8).s-point(at-8).s)
   const w=tight?.88:bridge?.99:(1.04+rnd()*.15)*T.MathUtils.clamp(corner*.58,.58,1)
   const d=step/scale*.54
   const y=hung?(point(at).h-datum)/scale+.22:ground(x,s)+(bridge?.22:.11)
   const t={x,s,sin,cos,y,w,d}
   const climb=hung?(point(at+8).h-point(at-8).h)/16:0
   for(let u=Math.floor(x-2);u<=x+2;u++)for(let v=Math.floor(s-2);v<=s+2;v++){
    const k=key(u,v)
    if(!decks.has(k))decks.set(k,[])
    decks.get(k).push(t)
   }
   if(bridge){
    box('timber',x,y-.1,s,2*w,.2,2*d,-angle)
    for(const side of [-1,1]){
     const X=x+side*cos*w,S=s-side*sin*w
     if(hung){
      // Main cables rise from mid-span to the kit's portal towers.
      const t=(i+.5)/count,h=1.25+2.95*(2*t-1)**2,slope=Math.atan(11.8*(2*t-1)/(count*step/scale)+climb)
      box('steel',X,y+h,S,.06,.06,(2*d+.05)/Math.cos(slope),-angle,0,slope)
      if(i%2===0)box('steel',X,y+h/2,S,.018,h,.018)
     }
     if(!hung&&i%4===0)box('timber',X,y+.48,S,.055,1.13,.055)
     for(const h of [.43,.98])box(hung?'steel':'timber',X,y+h,S,hung?.03:.055,hung?.03:.055,2*d+.14,-angle,0,Math.atan(climb))
    }
   }else{
    const split=(rnd()-.5)*w
    for(const side of [-1,1]){
     const a=(split+side*w)/2
     // Kit slabs sit exactly on the walkable step.
     const wide=Math.abs(side*w-split)-.015,pick='abcd'[Math.floor(4*rnd())]
     // Elsewhere wayside.js draws level kit steps on these walkable decks.
     if(tight)put('slab_'+pick,matrix(x+a*cos,y-.055*2.2,s-a*sin,-angle,wide,2.2,d*1.89),110)
    }
   }
  }
  if(hung)towers(point(start),point(end))
 }

 // Fit water ribbons to mapped river bends. Subdivide for the fine valley floor.
 const vertices=[],uv=[],index=[]
 for(const line of channels){
  let run=0
  for(let i=1;i<line.length-1;i++){
   const {x,s,width,h}=line[i]
   const dx=line[i+1].x-line[i-1].x,ds=line[i+1].s-line[i-1].s
   const len=Math.hypot(dx,ds)||1,w=width*1.3
   run+=Math.hypot(x-line[i-1].x,s-line[i-1].s)
   for(const f of [-1,-.5,0,.5,1]){
    vertices.push(x+ds/len*w*f,(h-datum)/scale,-s+dx/len*w*f)
    uv.push(f*2.7,-run)
   }
   const n=vertices.length/3
   if(i>1)for(let k=0;k<4;k++)index.push(n-10+k,n-9+k,n-5+k,n-5+k,n-9+k,n-4+k)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index)
 geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,water(false)))

 // Full-size kit portals at both ends of the shortened span.
 function towers(a,b){
  const turn=-bearing(a,b)
  for(const [p,flip] of [[a,0],[b,Math.PI]])for(const {geometry,material} of parts('suspension_bridge')){
   if(material.name==='timber')continue
   const src=geometry.index?geometry.toNonIndexed():geometry,pos=src.attributes.position,keep=[]
   for(let i=0;i<pos.count;i+=3)if([0,1,2].every(k=>pos.getZ(i+k)>-1.3&&pos.getZ(i+k)<2.2))keep.push(i,i+1,i+2)
   if(!keep.length)continue
   const g=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(src.attributes)){
    const values=[]
    for(const i of keep)for(let c=0;c<attr.itemSize;c++)values.push(attr.array[i*attr.itemSize+c])
    g.setAttribute(name,new T.Float32BufferAttribute(values,attr.itemSize))
   }
   const mesh=new T.Mesh(g,material)
   mesh.castShadow=mesh.receiveShadow=true
   mesh.applyMatrix4(matrix(p.x,(p.h-datum)/scale+.2,p.s,turn+flip,1.24,1,1))
   scene.add(mesh)
  }
 }
}

// OSM lodge centroids are closer together than full-size game buildings.
// Thin the cluster and keep the walking corridor clear.
export function village(ground,box,nearest,objects,put){
 for(const [x,s] of mapped.buildings){
  if(nearest(x,s).distance>45||nearest(x,s).distance<5||objects.some(o=>o.house&&Math.hypot(o.x-x,o.s-s)<8))continue
  const y=ground(x,s)
  if(Math.max(...[-3,3].flatMap(u=>[-2,2].map(v=>Math.abs(ground(x+u,s+v)-y))))>4.2)continue
  objects.push({x,s,r:3.8,house:true})
  // Kit houses face the trail and shrink slightly where the path runs close by.
  const p=nearest(x,s),turn=Math.atan2(p.x-x,s-p.s),size=Math.min(1,Math.max(.76,(p.distance-1.8)/4))
  const kind=Math.floor(Math.abs(x*7+s*13))%5
  const [name,wide]=p.at>13000?['lodge_teal',.78]:kind<2?['house_a',.84]:kind<4?['house_b',1]:['house_c',.7]
  put(name,matrix(x,y+.05,s,turn,size*wide,size,size),p.distance>25?420:700)
  foundation(ground,box,x,y-.1,s,7*size,6.6*size,turn)
 }
}
