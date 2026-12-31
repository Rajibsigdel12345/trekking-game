import {mapped,features} from './mapped.js'
import {streams} from './stream.js'
import {matrix,parts,foundation} from './kit-models.js'
import {terrain} from './geography.js'
import * as T from 'three'
import {point,bearing,nearest,datum,span,scale} from './classic.js'

const decks=new Map()
// Lodge by stretch, after photographs: blue roofs at Bamboo, Himalaya and MBC, red at ABC. Model, width, half length.
export const roof=at=>at>20000?['lodge_red',.68,5.7]:at>17500||at>12000&&at<14000||at>7000&&at<9000?['lodge_blue',.6,4.5]:['lodge_teal',.82,4]
// Water level of a mapped pond in metres, just under the path beside it.
export const pondLevel=(x,s)=>nearest(x,s).h-2.4
export function pondAt(x,s,h,d){
 for(const [px,ps,size] of features.ponds){
  const r=size*.8,away=Math.hypot(x-px,s-ps)
  if(away>r+9)continue
  const level=pondLevel(px,ps),rim=Math.max(h,level+1.6)
  const shaped=T.MathUtils.lerp(T.MathUtils.lerp(level-5,rim,T.MathUtils.smoothstep(away,r-2,r+2)),h,T.MathUtils.smoothstep(away,r+4,r+9))
  h=T.MathUtils.lerp(h,shaped,T.MathUtils.smoothstep(d,1.35,3))
 }
 return h
}
const key=(x,s)=>Math.floor(x)+4096*Math.floor(s)
// Keep connected waterways descending, even where the coarse DEM samples
// an adjacent cliff. Store the channel only within a few metres of the banks.
const beds=new Map(),riverCells=new Set()
export const riverCell=(x,s)=>riverCells.has(key(x,s))
// Where a bridge or stepping stones carry the path, the bed runs on underneath. The banks under
// both deck ends stay whole: ground is drawn in metre steps, so a cut there would open a hole in the path.
const crossings=[...features.bridges.filter(([a,b])=>b-a<70),...features.fords]
// How far a place lies in a stream bed, 0 to 1: there the water has washed the ground down to pebbles.
export const washed=(x,s)=>{const b=beds.get(key(x,s));return b?1-T.MathUtils.smoothstep(b.distance,b.width,b.reach):0}
// Whether a building of this radius would stand clear of the streams.
export function dry(x,s,r){
 for(let u=-r;u<=r;u+=.5)for(let v=-r;v<=r;v+=.5){
  const b=u*u+v*v<=r*r&&beds.get(key(x+u,s+v))
  if(b&&b.distance<b.width*1.3+1)return false
 }
 return true
}
export function bedAt(x,s,h,d,at){
 const bed=beds.get(key(x,s))
 if(!bed)return h
 const cut=T.MathUtils.smoothstep(bed.distance,bed.width,bed.reach)
 const open=crossings.some(([a,b])=>at>a+5&&at<b-5)?1:bed.reach<6?T.MathUtils.smoothstep(d,1.9,3):T.MathUtils.smoothstep(d,1.35,2.35)
 return T.MathUtils.lerp(h,Math.min(h,bed.h-(bed.side?1.5:3)),(1-cut)*open)
}
function channel(line,w){
 // Maps draw side streams straight. On the ground they wander, except where the path crosses.
 if(w){
  const wander=[];let run=0
  line.forEach(([x,s],i)=>{
   const [a,b]=[line[Math.max(0,i-1)],line[Math.min(line.length-1,i+1)]],from=line[i-1],n=from?Math.ceil(Math.hypot(x-from[0],s-from[1])/2):1
   for(let j=1;j<=n;j++){
    const X=from?from[0]+(x-from[0])*j/n:x,S=from?from[1]+(s-from[1])*j/n:s,dx=b[0]-a[0],ds=b[1]-a[1],l=Math.hypot(dx,ds)||1
    run+=from?Math.hypot(x-from[0],s-from[1])/n:0
    const off=T.MathUtils.smoothstep(nearest(X,S).distance,5,14)*(.9*Math.sin(run*.42+x*.1)+.5*Math.sin(run*.97+2))*(i&&i<line.length-1?1:0)
    wander.push([X+ds/l*off,S-dx/l*off])
   }
  })
  line=wander
 }
 const samples=[]
 for(let i=1;i<line.length;i++){
  const [x0,s0]=line[i-1],[x1,s1]=line[i]
  const dx=x1-x0,ds=s1-s0,len=Math.hypot(dx,ds)
  const n=Math.ceil(len/.8)
  for(let j=0;j<n;j++){
   const x=x0+dx*j/n,s=s0+ds*j/n
   const width=(w??(line.length>200?1.12:1.54))+(w?.1:.18)*Math.sin(.55*x+s)
   const p=nearest(x,s)
   // Side streams lie in the slope as drawn beside the path, and pass well below the deck.
   const h=w?Math.min(T.MathUtils.lerp(p.h??0,terrain(x,s),T.MathUtils.smoothstep(p.distance,1.8,26))-5,p.distance<3?p.h-9:Infinity)
    :Math.min(terrain(x,s)-5,p.distance<12?p.h-14:Infinity)
   samples.push({x,s,width,h,w})
  }
 }
 let level=Infinity
 for(const t of samples){
  level=Math.min(level-.025,t.h)
  t.h=level
 }
 for(let i=samples.length-2;i>=0;i--)samples[i].h=Math.min(samples[i].h,samples[i+1].h+(w?9:2.6))
 for(const t of samples){
  const {x,s,h,width}=t
  const reach=w?w+1.9:6,near=w?reach:8
  for(const u of [x-near,x,x+near])for(const v of [s-near,s,s+near])riverCells.add(key(Math.floor(u/8)*8,Math.floor(v/8)*8))
  for(let u=Math.ceil(x-reach);u<=x+reach;u++)for(let v=Math.ceil(s-reach);v<=s+reach;v++){
   const distance=Math.hypot(u-x,v-s),id=key(u,v)
   if(distance<reach&&distance<(beds.get(id)?.distance??Infinity))beds.set(id,{distance,h,width,reach,side:!!w})
  }
 }
 return samples
}
// The Modi Khola carries glacier silt; the side streams run clear.
const channels=[...features.rivers.map(line=>({silt:1,line:channel(line)})),...features.streams.map(({w,line})=>({silt:.12,line:channel(line,w)}))]
export function footingHeight(x,s,ground){
 let h=ground(x,s)
 for(const t of decks.get(key(x,s))??[]){
  const dx=x-t.x,ds=s-t.s
  if(Math.abs(dx*t.cos-ds*t.sin)<t.w&&Math.abs(dx*t.sin+ds*t.cos)<t.d)h=Math.max(h,t.y)
 }
 return h
}
export function trailWorks(scene,ground,box,put,rnd){
 for(const [start,end] of [[0,192],...features.stairs,...features.bridges,...features.fords]){
  // Suspension bridges: Chhomrong Khola and the long one below Jhinu.
  const hung=start===1368||!!span(start+1)
  const bridge=features.bridges.some(([a])=>a===start),ford=features.fords.some(([a])=>a===start)
  const count=Math.ceil((end-start)/scale/(bridge?.24:ford?.8:.51))
  const step=(end-start)/count
  // Decks rest on the ground as drawn, which near a camp is levelled.
  const bank=at=>{const p=point(at);return ground(p.x,p.s)}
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
   const w=tight?.88:bridge||ford?.99:(1.04+rnd()*.15)*T.MathUtils.clamp(corner*.29,.58,1)
   const d=step/scale*.54
   const y=hung||bridge||ford?(hung?(point(at).h-datum)/scale:T.MathUtils.lerp(bank(start-3),bank(end+3),(i+.5)/count))+(ford?.1:.22):ground(x,s)+.11
   const t={x,s,sin,cos,y,w,d}
   const climb=hung?(point(at+8).h-point(at-8).h)/16:0
   for(let u=Math.floor(x-2);u<=x+2;u++)for(let v=Math.floor(s-2);v<=s+2;v++){
    const k=key(u,v)
    if(!decks.has(k))decks.set(k,[])
    decks.get(k).push(t)
   }
   if(ford){
    // Stepping stones stand on the bed, with the water between them.
    const low=Math.min(...[-1,0,1].flatMap(u=>[-1,1].map(v=>ground(x+u*.8,s+v*.4))),y-.3)-.3
    box('drystone',x,(y+low)/2,s,1.55+rnd()*.4,y-low,.62,-angle+(rnd()-.5)*.2)
   }else if(bridge){
    // Dry stone abutments hold up both ends.
    if(!hung&&(i===0||i===count-1))box('drystone',x,y-1.35,s,2.5,2.3,.9,-angle)
    // Logs across the forest streams, steel gratings in the gorge. Neither has rails.
    const steel=at>13000&&!hung
    box(steel?'steel':'timber',x,y-.1,s,2*w,.2,2*d*(hung?1:steel?.72:.86),-angle)
    for(const side of [-1,1]){
     const X=x+side*cos*w,S=s-side*sin*w
     if(hung){
      // Main cables rise from mid-span to the kit's portal towers.
      const t=(i+.5)/count,h=1.25+2.95*(2*t-1)**2,slope=Math.atan(11.8*(2*t-1)/(count*step/scale)+climb)
      box('steel',X,y+h,S,.06,.06,(2*d+.05)/Math.cos(slope),-angle,0,slope)
      if(i%2===0)box('steel',X,y+h/2,S,.018,h,.018)
     }
     if(hung)for(const h of [.43,.98])box('steel',X,y+h,S,.03,.03,2*d+.14,-angle,0,Math.atan(climb))
     else box(steel?'red':'timber',X,y-.03,S,steel?.09:.26,steel?.2:.26,2*d+.1,-angle)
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

 // The water lies a little wider than its bed, so that the banks draw its edge.
 streams(scene,channels.map(({silt,line})=>({silt,points:line.map(({x,s,h,width})=>({x,s,y:(h-datum)/scale,half:width*1.3+.35}))})))

 // Boulders the stream has washed bare: in the water, and along its edge. Own random numbers, so nothing else moves.
 let seed=6151
 const r=()=>(seed=seed*16807%2147483647)/2147483647
 for(const {silt,line} of channels)if(silt<1){
  let gap=0
  for(let i=2;i<line.length-2;i++){
   const q=line[i],near=nearest(q.x,q.s).distance;gap-=.8
   if(gap>0||near<3.4||near>70)continue
   gap=.9+r()*2.6+near*.03
   const dx=line[i+2].x-line[i-2].x,ds=line[i+2].s-line[i-2].s,l=Math.hypot(dx,ds)||1
   const side=(r()<.5?-1:1)*(r()<.35?r()*.5:.75+r()*.6)*q.width*1.25,X=q.x+ds/l*side,S=q.s-dx/l*side,size=.22+r()*r()*.75
   put('boulder_'+'abc'[Math.floor(r()*3)],matrix(X,Math.max(ground(X,S),(q.h-datum)/scale-.45)-size*.12,S,r()*6.28,size,size*(.75+r()*.4),size),120)
  }
 }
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
 for(let [x,s] of mapped.buildings){
  // Trail lodges stand right on the path. At this scale they need to step back from it.
  const q=nearest(x,s)
  if(q.at>1929&&q.distance<6.4){
   const a=bearing(point(q.at-8),point(q.at+8)),side=(x-q.x)*Math.cos(a)-(s-q.s)*Math.sin(a)<0?-1:1
   const at=d=>[q.x+side*d*Math.cos(a),q.s-side*d*Math.sin(a)]
   // Far enough that neither end of the roof reaches a bend in the path.
   const free=d=>{const [u,v]=at(d);return [-5,0,5].every(k=>nearest(u-side*4*Math.cos(a)+k*Math.sin(a),v+side*4*Math.sin(a)+k*Math.cos(a)).distance>2.1)}
   const d=[6.6,7.6,8.8,10].find(free)
   if(!d)continue
   ;[x,s]=at(d)
  }
  if(nearest(x,s).distance>80||nearest(x,s).distance<5||objects.some(o=>o.house&&Math.hypot(o.x-x,o.s-s)<8)||!dry(x,s,3.8))continue
  const y=ground(x,s)
  if(Math.max(...[-3,3].flatMap(u=>[-2,2].map(v=>Math.abs(ground(x+u,s+v)-y))))>4.2)continue
  objects.push({x,s,r:3.8,house:true})
  // Kit houses face the trail and shrink slightly where the path runs close by.
  const p=nearest(x,s),turn=Math.atan2(p.x-x,s-p.s),size=Math.min(1,Math.max(.76,(p.distance-1.8)/4))
  const kind=Math.floor(Math.abs(x*7+s*13))%5
  const [name,wide]=p.at>3000||p.at>1929&&kind>2?roof(p.at):kind<2?['house_a',.84]:kind<4?['house_b',1]:['house_c',.7]
  put(name,matrix(x,y+.05,s,turn,size*wide,size,size),p.distance>25?420:700)
  foundation(ground,box,x,y-.1,s,7*size,6.6*size,turn)
 }
}
