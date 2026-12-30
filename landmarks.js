import mapped from './data/sites.json' with {type:'json'}
const {sites}=mapped
﻿import {point,bearing} from './geography.js'
import {matrix} from './kit-models.js'

export const landmarks=[
 [sites[541645987].at,'Chhomrong Gumba'],
 [1336,'Chhomrong Khola Bridge'],
 [sites[1237496868].at,'Pojenhyam Baraha Temple'],
 [sites[1382932111].at,'Hinku Cave'],
 [sites[5375601203].at,'Boukreev / Sobolev Chorten']
]

export function buildLandmarks({ground,box,put,objects,sign}){
 for(const [at,name,subtitle] of landmarks){
  const p=point(at),a=bearing(point(at-16),point(at+16))
  const pos=(r,f)=>[p.x+r*Math.cos(a)+f*Math.sin(a),p.s-r*Math.sin(a)+f*Math.cos(a)]
  const [x,s]=pos(2.4,-2),y=ground(x,s)
  box('timber',x,y+.74,s,.12,1.55,.12,-a)
  box('timber',x,y+1.48,s,2.8,.87,.12,-a)
  sign({name,subtitle:subtitle||('KM '+(at/1000).toFixed(1))},a,x,y+1.48,-s)
  if(at===1336||at===sites[5375601203].at)continue
  if(at===sites[541645987].at){
   // Move the full-size facade back from the mapped path.
   const [u,v]=pos(-5,0),base=ground(u,v)
   objects.push({x:u,s:v,r:3.1,house:true})
   // The kit has no monastery, so the game's gumba keeps its shape in kit materials.
   box('stone',u,base-.4,v,5,6,6,-a)
   for(let i=0;i<2;i++){
    const top=base+2.6+i*1.16
    box('red',u,top,v,5.4-i*2,.45,6.3-i*2,-a)
    for(let j=0;j<5;j++)box(j===0?'timber':'slate',u,top+.32+j*.14,v,6-i*2-j*.63,.16,7-i*2-j*.63,-a)
   }
   box('gold',u,base+5,v,.22,.88,.22)
   for(const f of [-2,0,2]){
    const [X,S]=pos(-2.46,f)
    box('timber',X,base+1.37,S,.16,1.86,1.32,-a)
    box('dark',X+.1*Math.cos(a),base+1.37,S-.1*Math.sin(a),.12,1.51,1,-a)
   }
   continue
  }
  const temple=sites[1237496868]
  const [cx,cs]=at===temple.at?[temple.x,temple.s]:pos(-4,0)
  const h=at===temple.at?Math.max(ground(cx,cs),y-.55):ground(cx,cs)
  objects.push({x:cx,s:cs,r:1.65})
  if(at===temple.at){
   const foot=ground(cx,cs)-2,trail=point(at)
   box('drystone',cx,(foot+h)/2,cs,3.3,h-foot,3.1,-a)
   put('shrine',matrix(cx,h+.02,cs,Math.atan2(trail.x-cx,cs-trail.s),.56),700)
  }else{
   // The kit's rock overhang shelters the west side of the trail.
   const [u,v]=pos(-2.1,1.5)
   put('rock_overhang',matrix(u,Math.min(h,ground(u,v))-.7,v,-a+Math.PI,.62,.62,.62),500)
  }
 }
}
