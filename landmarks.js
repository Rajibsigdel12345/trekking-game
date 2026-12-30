import mapped from './data/sites.json' with {type:'json'}
const {sites}=mapped
﻿import {point,bearing} from './geography.js'

export const landmarks=[
 [sites[541645987].at,'Chhomrong Gumba'],
 [1336,'Chhomrong Khola Bridge'],
 [sites[1237496868].at,'Pojenhyam Baraha Temple'],
 [sites[1382932111].at,'Hinku Cave'],
 [sites[5375601203].at,'Boukreev / Sobolev Chorten']
]

export function buildLandmarks({ground,box,add,boulder,objects,sign}){
 for(const [at,name,subtitle] of landmarks){
  const p=point(at),a=bearing(point(at-16),point(at+16))
  const pos=(r,f)=>[p.x+r*Math.cos(a)+f*Math.sin(a),p.s-r*Math.sin(a)+f*Math.cos(a)]
  const [x,s]=pos(2.4,-2),y=ground(x,s)
  box(0x53372a,x,y+.74,s,.12,1.55,.12,-a)
  box(0x53372a,x,y+1.48,s,2.8,.87,.12,-a)
  sign({name,subtitle:subtitle||('KM '+(at/1000).toFixed(1))},a,x,y+1.48,-s)
  if(at===1336||at===sites[5375601203].at)continue
  if(at===sites[541645987].at){
   // Move the full-size facade back from the mapped path.
   const [u,v]=pos(-5,0),base=ground(u,v)
   objects.push({x:u,s:v,r:3.1,house:true})
   box(0xe9d9b5,u,base-.4,v,5,6,6,-a)
   for(let i=0;i<2;i++){
    const top=base+2.6+i*1.16
    box(0x932d20,u,top,v,5.4-i*2,.45,6.3-i*2,-a)
    for(let j=0;j<5;j++)box(j===0?0xe7b660:0x363e48,u,top+.32+j*.14,v,6-i*2-j*.63,.16,7-i*2-j*.63,-a)
   }
   box(0xc9963c,u,base+5,v,.22,.88,.22)
   for(const f of [-2,0,2]){
    const [X,S]=pos(-2.46,f)
    box(0x872c20,X,base+1.37,S,.16,1.86,1.32,-a)
    box(0x243440,X+.1*Math.cos(a),base+1.37,S-.1*Math.sin(a),.12,1.51,1,-a)
   }
   continue
  }
  const temple=sites[1237496868]
  const [cx,cs]=at===temple.at?[temple.x,temple.s]:pos(-4,0)
  const h=at===temple.at?Math.max(ground(cx,cs),y-.55):ground(cx,cs)
  objects.push({x:cx,s:cs,r:1.65})
  if(at===temple.at){
   const foot=ground(cx,cs)-2
   box(0x776e60,cx,(foot+h)/2,cs,2.95,h-foot,2.95,-a)
   for(let i=0;i<3;i++)box(0x8e8779,cx,h-.52+i*.19,cs,3-i*.36,1.2,3-i*.36,-a)
   box(0xc85030,cx,h+1.15,cs,1.64,1.42,1.64,-a)
   const u=cx-.85*Math.sin(a),v=cs-.85*Math.cos(a)
   box(0x45201a,u,h+1.1,v,.81,1.18,.1,-a)
   box(0xffb232,u,h+1.34,v,.32,.33,.16,-a)
   for(let i=0;i<7;i++)box(i%2?0x9c3720:0x623629,cx,h+1.91+i*.12,cs,2.7-i*.35,.15,2.7-i*.35,-a)
   box(0xe6ac39,cx,h+2.84,cs,.16,.48,.16)
  }else{
   // Open rock shelter facing the path.
   for(const f of [-1.45,4.45]){
    const [u,v]=pos(-4.6,f)
    const foot=Math.min(h-3,ground(u,v)-5)
    add(boulder,0x504e46,u,(foot+h+4)/2,v,2.35,(h+4-foot)/2,1.5,-a)
   }
   add(boulder,0x393a38,cx-2*Math.cos(a),h-3,cs+2*Math.sin(a),1.6,7.3,5,-a)
   add(boulder,0x686460,cx,h+3.42,cs,3.72,1.25,5.3,-a,.13)
  }
 }
}
