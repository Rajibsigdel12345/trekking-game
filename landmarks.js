import {point,bearing} from './geography.js'

export const landmarks=[
 [1336,'Chhomrong Khola Bridge'],
 [10850,'Pojenhyam Baraha Temple','108 Waterfalls'],
 [13400,'Hinku Cave'],
 [20560,'Climbers\' Memorial']
]

export function buildLandmarks({ground,box,add,boulder,objects,sign}){
 for(const [at,name,subtitle] of landmarks){
  const p=point(at),a=bearing(point(at-16),point(at+16))
  const pos=(r,f)=>[p.x+r*Math.cos(a)+f*Math.sin(a),p.s-r*Math.sin(a)+f*Math.cos(a)]
  const [x,s]=pos(2.4,-2),y=ground(x,s)
  box(0x53372a,x,y+.74,s,.12,1.55,.12,-a)
  box(0x53372a,x,y+1.48,s,2.8,.87,.12,-a)
  sign({name,subtitle:subtitle||('KM '+(at/1000).toFixed(1))},a,x,y+1.48,-s)
  if(at===1336)continue
  const [cx,cs]=pos(at===13400?-4:3.9,1.5)
  const h=ground(cx,cs)
  objects.push({x:cx,s:cs,r:1.65})
  if(at===10850){
   for(let i=0;i<3;i++)box(0x8e8779,cx,h-.52+i*.19,cs,3-i*.36,1.2,3-i*.36,-a)
   box(0xc85030,cx,h+1.15,cs,1.64,1.42,1.64,-a)
   const [u,v]=pos(3.9,.65)
   box(0x45201a,u,h+1.1,v,.81,1.18,.1,-a)
   box(0xffb232,u,h+1.34,v,.32,.33,.16,-a)
   for(let i=0;i<7;i++)box(i%2?0x9c3720:0x623629,cx,h+1.91+i*.12,cs,2.7-i*.35,.15,2.7-i*.35,-a)
   box(0xe6ac39,cx,h+2.84,cs,.16,.48,.16)
  }else if(at===13400){
   // Open rock shelter facing the path.
   for(const f of [-1.45,4.45]){
    const [u,v]=pos(-4.6,f)
    const foot=Math.min(h-3,ground(u,v)-5)
    add(boulder,0x504e46,u,(foot+h+4)/2,v,2.35,(h+4-foot)/2,1.5,-a)
   }
   add(boulder,0x393a38,cx-2*Math.cos(a),h-3,cs+2*Math.sin(a),1.6,7.3,5,-a)
   add(boulder,0x686460,cx,h+3.42,cs,3.72,1.25,5.3,-a,.13)
  }else{
   for(let k=-1;k<=1;k++){
    const [u,v]=pos(3.9,1.5+2*k),base=ground(u,v)
    for(let i=0;i<10-4*Math.abs(k);i++){
     const r=.87-.074*i
     add(boulder,0x827c70,u,base+.2*i,v,r,.17,r*.87,i*1.42)
    }
   }
   box(0x253235,cx-.69*Math.cos(a),h+.68,cs+.69*Math.sin(a),.1,.49,.73,-a)
  }
 }
}
