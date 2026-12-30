import mapped from './data/sites.json' with {type:'json'}
import {whitewater} from './materials.js'
import {terrain} from './geography.js'
import * as T from 'three'
import features from './data/valley.json' with {type:'json'}
import {point,bearing,nearest,route,scale} from './game.js'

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
export function trailWorks(scene,ground,add,box,timber,rnd){
 const slab=new T.BoxGeometry()
 for(const [start,end] of [[0,192],...features.stairs,...features.bridges]){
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
   const y=start===1368?(point(at).h-route.start)/scale+.22:ground(x,s)+(bridge?.22:.11)
   const t={x,s,sin,cos,y,w,d}
   for(let u=Math.floor(x-2);u<=x+2;u++)for(let v=Math.floor(s-2);v<=s+2;v++){
    const k=key(u,v)
    if(!decks.has(k))decks.set(k,[])
    decks.get(k).push(t)
   }
   if(bridge){
    add(timber,0x986339,x,y-.1,s,2*w,.2,2*d,-angle)
    for(const side of [-1,1]){
     const X=x+side*cos*w,S=s-side*sin*w
     if(start===1368){
      const t=i/count,h=1.19+1.48*(2*t-1)**2
      box(0x363f43,X,y+h,S,.065,.069,2*d+.15,-angle,0,-Math.atan(5.92*(2*t-1)/(count*step/scale)))
      if(i%3===0)box(0x667174,X,y+h/2,S,.03,h,.03)
     }
     if(i%4===0)box(0x49535a,X,y+.48,S,.055,1.13,.055)
     for(const h of [.43,.98])box(0x68777b,X,y+h,S,.055,.055,2*d+.14,-angle)
    }
   }else{
    const split=(rnd()-.5)*w
    for(const side of [-1,1]){
     const a=(split+side*w)/2
     add(slab,[0xa49e93,0xb8b4a7,0x908e88,0xbab5a9][Math.floor(4*rnd())],x+a*cos,y-.16,s-a*sin,Math.abs(side*w-split)-.015,.32,d*1.89,-angle)
    }
   }
  }
 }

 // Fit water ribbons to mapped river bends. Subdivide for the fine valley floor.
 const vertices=[],colors=[]
 for(const line of channels){
  let prev
  for(let i=1;i<line.length-1;i++){
   const {x,s,width,h}=line[i]
   const dx=line[i+1].x-line[i-1].x,ds=line[i+1].s-line[i-1].s
   const len=Math.hypot(dx,ds)||1
   const row=[-1,-.66,0,.66,1].map(f=>[x+ds/len*width*f,(h-route.start)/scale,-s+dx/len*width*f])
   if(prev)for(let k=0;k<4;k++){
    const color=new T.Color(k===0||k===3?0x447f80:0x66a6aa)
    for(const p of [prev[k],prev[k+1],row[k],row[k],prev[k+1],row[k+1]]){
     vertices.push(...p);colors.push(color.r,color.g,color.b)
    }
   }
   prev=row
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,whitewater()))
 return slab
}

// OSM lodge centroids are closer together than full-size game buildings.
// Thin the cluster and keep the walking corridor clear.
export function village(ground,box,nearest,objects){
 for(const [x,s] of mapped.buildings){
  if(nearest(x,s).distance>45||nearest(x,s).distance<5||objects.some(o=>o.house&&Math.hypot(o.x-x,o.s-s)<8))continue
  const y=ground(x,s)
  if(Math.max(...[-3,3].flatMap(u=>[-2,2].map(v=>Math.abs(ground(x+u,s+v)-y))))>4.2)continue
  objects.push({x,s,r:3.8,house:true})
  box(0xd6c8aa,x,y-1.4,s,6,8,4.6)
  const roof=s%3>1?0x3b8292:0x364f61
  for(const k of [-1,1]){
   box(roof,x,y+3.12,s+k*1.34,6.8,.16,2.91,0,0,-k*.31)
   box(0x32657a,x,y+2.45,s+k*2.32,6,.19,.14)
   for(const a of [-2,0,2]){
    box(0x214556,x+a,y+1.35,s+k*2.33,1.25,1.35,.12)
    box(0x83aab5,x+a,y+1.35,s+k*2.4,1.05,1.12,.06)
    box(0x24485a,x+a,y+1.35,s+k*2.46,.08,1.12,.07)
   }
  }
 }
}

