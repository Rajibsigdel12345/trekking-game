import {mapped,features} from './mapped.js'
import {streams,tumble} from './stream.js'
import {shore} from './shore.js'
import {footbridge,room} from './spans.js'
import {matrix,parts,foundation} from './kit-models.js'
import {terrain} from './geography.js'
import * as T from 'three'
import {point,bearing,nearest,datum,span,scale} from './classic.js'

const decks=new Map()
const lay=t=>{for(let u=Math.floor(t.x-2);u<=t.x+2;u++)for(let v=Math.floor(t.s-2);v<=t.s+2;v++){const k=key(u,v);if(!decks.has(k))decks.set(k,[]);decks.get(k).push(t)}}
// Lodge by stretch, after photographs: blue roofs at Bamboo, Himalaya and MBC, red at ABC. Model, width, half length.
export const roof=at=>at>20000?['lodge_red',.68,5.7]:at>17500||at>12000&&at<14000||at>7000&&at<9000?['lodge_blue',.6,4.5]:['lodge_teal',.82,4]
// Mapped ponds. The map gives the place; the lake lies along the path, a few steps from it, its water just under
// the trail (level in metres), twice as long as wide.
export const tarns=features.ponds.map(([px,ps,size])=>{
 const q=nearest(px,ps),a=bearing(point(q.at-16),point(q.at+16)),ux=Math.sin(a),us=Math.cos(a),side=Math.sign((px-q.x)*us-(ps-q.s)*ux)||1
 const long=Math.max(15,size*2),wide=long*.6,off=side*(wide+2.4)
 return {x:q.x+us*off,s:q.s-ux*off,ux,us,long,wide,level:q.h-2.4,reach:long*1.16}
})
// How far out in a pond a place lies: less than 1 is water. Shores are never round.
export function shoreAt(L,x,s){const u=((x-L.x)*L.ux+(s-L.s)*L.us)/L.long,v=((x-L.x)*L.us-(s-L.s)*L.ux)/L.wide,a=Math.atan2(v,u);return Math.hypot(u,v)*(1+.07*Math.sin(3*a+1)+.05*Math.sin(5*a+2))}
export function pondAt(x,s,h,d){
 const {smoothstep,lerp}=T.MathUtils
 for(const L of tarns){
  const away=Math.hypot(x-L.x,s-L.s);if(away>L.reach+9)continue
  const e=shoreAt(L,x,s),bed=lerp(L.level-8,L.level+1.3,smoothstep(e,.25,1.1)),shaped=lerp(bed,Math.max(h,L.level+1.4),smoothstep(e,1.04,1.24))
  h=lerp(h,lerp(shaped,h,smoothstep(away,L.reach+1,L.reach+9)),smoothstep(d,1.35,3))
 }
 return h
}
const key=(x,s)=>Math.floor(x)+4096*Math.floor(s)
// Keep connected waterways descending, even where the coarse DEM samples
// an adjacent cliff. Store the channel only within a few metres of the banks.
const beds=new Map(),riverCells=new Set()
export const riverCell=(x,s)=>riverCells.has(key(x,s))
// Where a bridge carries the path, the bed runs on underneath. The banks under
// both deck ends stay whole: ground is drawn in metre steps, so a cut there would open a hole in the path.
const crossings=[...features.bridges.filter(([a,b])=>b-a<70),...features.fords]
// How far a place lies in a stream bed, 0 to 1: there the water has washed the ground down to pebbles.
export const washed=(x,s)=>{
 const b=beds.get(key(x,s)),L=tarns.find(L=>Math.hypot(x-L.x,s-L.s)<L.reach+3)
 return Math.max(b?1-T.MathUtils.smoothstep(b.distance,b.width,b.reach):0,L?1-T.MathUtils.smoothstep(shoreAt(L,x,s),1.02,1.3):0)
}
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
 const cutIn=T.MathUtils.lerp(h,Math.min(h,bed.h-(bed.side?1.5:3)),(1-cut)*open)
 // Where the slope falls away beside the water, a bank of stones holds it in.
 const edge=bed.width*1.3+.35
 return bed.distance<edge?cutIn:Math.max(cutIn,T.MathUtils.lerp(cutIn,bed.h+Math.min(1.2,bed.level-bed.h+.6),open*T.MathUtils.smoothstep(bed.distance,edge,edge+.5)*(1-T.MathUtils.smoothstep(bed.distance,bed.reach-.35,bed.reach))))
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
 // Steep water comes down in pools and falls. The ground gets the same steps.
 {
  const y=h=>(h-datum)/scale,{points,bed,level,drops}=tumble(samples.map(t=>({x:t.x,s:t.s,y:y(t.h),half:t.width*1.3+.35})),{calm:q=>nearest(q.x,q.s).distance<2.2,most:w?3.4:2.6})
  samples.forEach((t,i)=>{t.h=bed[i]*scale+datum;t.level=level[i]*scale+datum});Object.assign(samples,{points,drops})
 }
 for(const t of samples){
  const {x,s,h,width,level}=t
  const reach=w?w+1.9:6,near=w?reach:8
  for(const u of [x-near,x,x+near])for(const v of [s-near,s,s+near])riverCells.add(key(Math.floor(u/8)*8,Math.floor(v/8)*8))
  for(let u=Math.ceil(x-reach);u<=x+reach;u++)for(let v=Math.ceil(s-reach);v<=s+reach;v++){
   const distance=Math.hypot(u-x,v-s),id=key(u,v)
   if(distance<reach&&distance<(beds.get(id)?.distance??Infinity))beds.set(id,{distance,h,width,reach,level,side:!!w})
  }
 }
 return samples
}
// The Modi Khola carries glacier silt; the side streams run clear.
const channels=[...features.rivers.map(line=>({silt:1,line:channel(line)})),...features.streams.map(({w,line})=>({silt:.12,line:channel(line,w)}))]
// Boards underfoot.
export const onWood=(x,s)=>(decks.get(key(x,s))??[]).some(t=>{const dx=x-t.x,ds=s-t.s;return t.wood&&Math.abs(dx*t.cos-ds*t.sin)<t.w&&Math.abs(dx*t.sin+ds*t.cos)<t.d})
export function footingHeight(x,s,ground){
 let h=ground(x,s)
 for(const t of decks.get(key(x,s))??[]){
  const dx=x-t.x,ds=s-t.s
  if(Math.abs(dx*t.cos-ds*t.sin)<t.w&&Math.abs(dx*t.sin+ds*t.cos)<t.d)h=Math.max(h,t.y)
 }
 return h
}
export function trailWorks(scene,ground,box,put,rnd){
 // The mapped fords cross gullies too deep for stepping stones: they get a bridge as well.
 for(const [start,end] of crossings){
  const rest=at=>{const p=point(at);return ground(p.x,p.s)+.06},from=start-3,to=end+3,low=rest(from),high=rest(to),n=Math.ceil((to-from)/scale/.25),line=[]
  for(let i=0;i<=n;i++){
   const u=i/n,p=point(from+(to-from)*u),near=Math.min(u,1-u)*(to-from)/scale
   // Up a little in the middle, and never under the banks at its ends.
   line.push({x:p.x,s:p.s,y:Math.max(T.MathUtils.lerp(low,high,u)+.14*Math.sin(Math.PI*u),near<1.6?ground(p.x,p.s)+.05:-Infinity)})
  }
  for(let k=0;k<6;k++)for(let i=1;i<n;i++)line[i].y=Math.max(line[i].y,(line[i-1].y+line[i+1].y)/2)
  const half=room(line);footbridge(scene,line,{half,ground,seed:start})
  for(let i=0;i<n;i++){const a=line[i],b=line[i+1],w=bearing(a,b);lay({x:(a.x+b.x)/2,s:(a.s+b.s)/2,sin:Math.sin(w),cos:Math.cos(w),y:(a.y+b.y)/2,w:half+.2,wood:true,d:Math.hypot(b.x-a.x,b.s-a.s)*.56})}
 }
 for(const [start,end] of [[0,192],...features.stairs,...features.bridges.filter(([a,b])=>a===1368||b-a>70)]){
  // Suspension bridges: Chhomrong Khola and the long one below Jhinu.
  const hung=start===1368||!!span(start+1)
  const count=Math.ceil((end-start)/scale/(hung?.24:.51))
  const step=(end-start)/count
  for(let i=0;i<count;i++){
   const at=start+(i+.5)*step
   const {x,s}=point(at),angle=bearing(point(at-8),point(at+8))
   const sin=Math.sin(angle),cos=Math.cos(angle)
   const corner=Math.hypot(point(at+8).x-point(at-8).x,point(at+8).s-point(at-8).s)
   const w=hung?.99:(1.04+rnd()*.15)*T.MathUtils.clamp(corner*.29,.58,1)
   const d=step/scale*.54
   const y=hung?(point(at).h-datum)/scale+.22:ground(x,s)+.11
   const t={x,s,sin,cos,y,w,d,wood:hung}
   const climb=hung?(point(at+8).h-point(at-8).h)/16:0
   lay(t)
   if(hung){
    box('deck',x,y-.1,s,2*w,.2,2*d,-angle)
    for(const side of [-1,1]){
     const X=x+side*cos*w,S=s-side*sin*w
     // Main cables rise from mid-span to the kit's portal towers.
     const t=(i+.5)/count,h=1.25+2.95*(2*t-1)**2,slope=Math.atan(11.8*(2*t-1)/(count*step/scale)+climb)
     box('steel',X,y+h,S,.06,.06,(2*d+.05)/Math.cos(slope),-angle,0,slope)
     if(i%2===0)box('steel',X,y+h/2,S,.018,h,.018)
     for(const h of [.43,.98])box('steel',X,y+h,S,.03,.03,2*d+.14,-angle,0,Math.atan(climb))
     box('timber',X,y-.03,S,.26,.26,2*d+.1,-angle)
    }
   }else for(let k=3;k--;)rnd()
   // wayside.js draws level kit steps on these walkable decks.
  }
  if(hung){
   towers([start,1],[end,-1])
   // Two wooden steps up to the boards at each end: the ground there lies a little lower.
   for(const [edge,way] of [[start,-1],[end,1]])for(const [out,low] of [[.22,.13],[.62,.27]]){
    const {x,s}=point(edge+way*out*scale),angle=bearing(point(edge-8),point(edge+8)),y=(point(edge).h-datum)/scale+.22-low
    lay({x,s,sin:Math.sin(angle),cos:Math.cos(angle),y,w:.99,d:.24,wood:true})
    box('deck',x,y-.1,s,1.98,.2,.44,-angle)
   }
  }
 }
 // Stones placed after this keep the places they always had.
 for(const [a,b] of features.fords)for(let n=2*Math.ceil((b-a)/scale/.8);n--;)rnd()

 // The water lies a little wider than its bed, so that the banks draw its edge.
 streams(scene,channels.map(({silt,line})=>({silt,free:true,points:line.points})))

 // Own random numbers, so nothing else moves.
 let seed=6151
 const r=()=>(seed=seed*16807%2147483647)/2147483647
 for(const {silt,line} of channels)shore(put,ground,silt<1?line:{points:[],drops:line.drops},r,{free:(x,s)=>nearest(x,s).distance})
 // Full-size kit portals at both ends of the shortened span.
 function towers(...ends){
  for(const [at,way] of ends){
  const p=point(at),turn=-bearing(p,point(at+way*24))
  for(const {geometry,material} of parts('suspension_bridge')){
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
   // The paved landing is walked on, so it is no wall.
   if(material.name==='paving')g.userData.step=true
   const mesh=new T.Mesh(g,material)
   mesh.castShadow=mesh.receiveShadow=true
   mesh.applyMatrix4(matrix(p.x,(p.h-datum)/scale+.2,p.s,turn,1.24,1,1))
   scene.add(mesh)
  }}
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
