import data from './data/annapurna.json' with {type:'json'}
import valley from './data/valley.json' with {type:'json'}
import {choice} from './choice.js'
// Metres of Nepal per game unit. People and houses are life-size, one unit to a metre.
export const scale=4
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>a+(b-a)*t
const {track}=data
const fsModule='node:fs/promises'
// Only the mapped trek walks on this map: the others do not wait for it.
const binary=typeof window!=='undefined'&&(choice.id??'classic')!=='classic'?new Uint8Array(459*651*2):typeof window==='undefined'
 ?await (await import(/* @vite-ignore */ fsModule)).readFile(new URL('./public/corridor.bin',import.meta.url))
 :new Uint8Array(await (await fetch('/corridor.bin')).arrayBuffer())
if(binary.byteLength!==459*651*2)throw Error('Incomplete corridor DEM')
const grid=new Int16Array(binary.buffer,binary.byteOffset,459*651)
// Chainage is 0 at Chhomrong, negative on the way up from New Bridge.
export const first=track[0][0],end=track.at(-1)[0],length=end-first

// Local east/north coordinates in game units. Chainage stays in mapped metres.
function sample(at){
 at=clamp(at,first,end)
 let lo=0,hi=track.length-1
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(track[mid][0]<at)lo=mid
  else hi=mid
 }
 const a=track[lo],b=track[hi],t=(at-a[0])/(b[0]-a[0])
 return {at,x:mix(a[1],b[1],t)/scale,s:mix(a[2],b[2],t)/scale}
}
export function terrain(x,s){
 const u=clamp(80+x*scale/32,0,457.999),v=clamp(160+s*scale/32,0,649.999)
 const i=Math.floor(u),j=Math.floor(v)
 const row=k=>mix(grid[k*459+i],grid[k*459+i+1],u-i)
 return mix(row(j),row(j+1),v-j)
}
// The long bridge hangs between its two rims instead of following the gorge.
export const span=(at,pad=0)=>data.spans.find(([a,b])=>at>a-pad&&at<b+pad)
function surface(at){
 const over=span(at)
 const h=at=>{const p=sample(at);return terrain(p.x,p.s)}
 return over?mix(h(over[0]),h(over[1]),(at-over[0])/(over[1]-over[0])):h(at)
}
function sag(at){
 const over=span(at)
 if(!over)return 0
 const u=(at-over[0])/(over[1]-over[0])
 return 4*over[2]*u*(1-u)
}
// Average over a short stretch along the route to suppress DEM stair steps.
function profile(at){
 let sum=0
 for(let i=-12;i<=12;i++){
  sum+=(13-Math.abs(i))*surface(at+i*12)
 }
 return sum/169
}
// Scene height 0.
export const datum=data.stops.find(s=>s[1]===0)[2]
export const camps=data.stops.map(([name,at,h])=>{
 const p=sample(at)
 return {...p,name,h,offset:h-profile(at)}
})
const points=[]
for(let d=first;d<end;d+=8)points.push(sample(d))
points.push(sample(end))
export const trail=points.map((p,i)=>{
 // Round corners within a boot path's width and smooth the elevation grid.
 const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
 const x=i&&i<points.length-1?(a.x+2*p.x+b.x)/4:p.x
 const s=i&&i<points.length-1?(a.s+2*p.s+b.s)/4:p.s
 const k=Math.max(1,camps.findIndex(c=>c.at>=p.at)),l=camps[k-1],r=camps[k]
 const h=profile(p.at)+mix(l.offset,r.offset,(p.at-l.at)/(r.at-l.at))-sag(p.at)
 return {x,s,h,at:p.at}
})
// Decks are straight, also where the mapped path dips into the gully and back.
for(const [from,to] of valley.bridges){
 if(to-from>70)continue
 const i=Math.floor((from-first)/8),j=Math.ceil((to-first)/8),a=trail[i],b=trail[j]
 for(let k=i+1;k<j;k++){const t=(k-i)/(j-i);trail[k]={x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),h:mix(a.h,b.h,t),at:trail[k].at}}
}
// The path comes to a hanging bridge in line with it, not round the corner of its gate.
for(const [from,to] of [...data.spans,...valley.bridges.filter(([a,b])=>b-a>70&&b-a<100)])for(const way of [-1,1]){
 const index=at=>Math.round((at-first)/8),e=index(way<0?from:to),n=9,o=e+way*n,inner=trail[e-way*2]
 if(!trail[o+way])continue
 const P0=trail[o],before=trail[o+way],P3=trail[e],l0=Math.hypot(P0.x-before.x,P0.s-before.s),l3=Math.hypot(P3.x-inner.x,P3.s-inner.s),c=Math.hypot(P3.x-P0.x,P3.s-P0.s)*.42
 const P1={x:P0.x+(P0.x-before.x)/l0*c,s:P0.s+(P0.s-before.s)/l0*c},P2={x:P3.x+(P3.x-inner.x)/l3*c,s:P3.s+(P3.s-inner.s)/l3*c}
 for(let k=1;k<n;k++){const t=k/n,u=1-t,w=[u*u*u,3*u*u*t,3*u*t*t,t*t*t],put=v=>w[0]*P0[v]+w[1]*P1[v]+w[2]*P2[v]+w[3]*P3[v];Object.assign(trail[o-way*k],{x:put('x'),s:put('s')})}
}
function between(a,b,t){
 return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),at:mix(a.at,b.at,t),h:mix(a.h,b.h,t)}
}
export function point(d){
 d=clamp(d,first,end)
 const i=Math.min(Math.floor((d-first)/8),trail.length-2),a=trail[i],b=trail[i+1]
 return between(a,b,(d-a.at)/(b.at-a.at))
}
const cells=new Map()
const key=(i,j)=>i+4096*j
for(let i=1;i<trail.length;i++){
 const p=trail[i]
 for(let x=Math.floor(p.x/16)-2;x<=Math.floor(p.x/16)+2;x++)
 for(let s=Math.floor(p.s/16)-2;s<=Math.floor(p.s/16)+2;s++){
  const id=key(x,s)
  if(!cells.has(id))cells.set(id,[])
  cells.get(id).push(i)
 }
}
export function nearest(x,s,around){
 let best=Infinity,index=1,f=0
 for(const i of cells.get(key(Math.floor(x/16),Math.floor(s/16)))??[]){
  const a=trail[i-1],b=trail[i]
  if(around!=null&&Math.abs(b.at-around)>120)continue
  const u=b.x-a.x,v=b.s-a.s
  const t=clamp(((x-a.x)*u+(s-a.s)*v)/(u*u+v*v||1),0,1)
  const d=(x-a.x-t*u)**2+(s-a.s-t*v)**2
  if(d<best){best=d;index=i;f=t}
 }
 return {...between(trail[index-1],trail[index],f),distance:Math.sqrt(best)}
}
export function bearing(p,target){
 return Math.atan2(target.x-p.x,target.s-p.s)
}
export function aim(p,stop,near=1){
 const delta=clamp(stop.at-p.at,-24*near,24*near)
 return bearing(p,point(p.at+delta))
}
export function coordinates(p){
 return (data.origin[0]+p.s*scale/110830).toFixed(5)+'° N · '+(data.origin[1]+p.x*scale/97900).toFixed(5)+'° E'
}
