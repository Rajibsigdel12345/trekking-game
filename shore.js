// The stones that belong to running water, for any trek: ledges its falls drop over, stones that hold their
// sides, boulders washed bare in the bed and along the edge.
import {matrix} from './kit-models.js'

// course: {points:[{x,s,y,half}],drops} as tumble() makes them, y the water. rnd gives numbers from 0 to 1.
// free(x,s) says how far the path is, 0 where nothing may lie. kinds: names of the models to pick from.
export function shore(put,ground,{points,drops=[]},rnd,{free=()=>99,kinds=['boulder_a','boulder_b','boulder_c'],ledge='boulder_big',far=120,least=0}={}){
 const pick=()=>kinds[Math.floor(rnd()*kinds.length)]
 let gap=0
 for(let i=2;i<points.length-2;i++){
  const q=points[i],l0=Math.hypot(q.x-points[i-1].x,q.s-points[i-1].s),near=free(q.x,q.s);gap-=l0
  if(gap>0||near<3.4||near>70)continue
  gap=.9+rnd()*2.6+near*.03
  const dx=points[i+2].x-points[i-2].x,ds=points[i+2].s-points[i-2].s,l=Math.hypot(dx,ds)||1
  const out=(rnd()<.5?-1:1)*(rnd()<.35?rnd()*.5:.75+rnd()*.6)*(q.half-.2),x=q.x+ds/l*out,s=q.s-dx/l*out,size=(.22+rnd()*rnd()*.75)*(1+least)
  // Where the water leaves the ground there is nothing for a stone to lie on.
  if(q.y-.45-ground(x,s)>size*.6)continue
  put(pick(),matrix(x,Math.max(ground(x,s),q.y-.45)-size*.12,s,rnd()*6.28,size,size*(.75+rnd()*.4),size),far)
 }
 for(const {x,s,y,fall,dx,ds,half} of drops){
  const turn=Math.atan2(dx,-ds),wide=half*1.25
  put(ledge,matrix(x-dx*.42,y-fall*.5-.16,s-ds*.42,turn+rnd()*.3,wide*1.5,fall*.95+.35,.9),170)
  for(const side of [-1,1]){
   const size=.4+rnd()*.35+Math.min(.7,fall*.22),out=wide*.95+size*.35,X=x+ds*side*out-dx*.1,S=s-dx*side*out-ds*.1
   if(free(X,S)<1.6+size)continue
   // They lean on the bank; none of them hangs in the air.
   put(pick(),matrix(X,Math.min(y-size*.3-fall*.2,ground(X,S)+size*.35),S,rnd()*6.28,size,size*(.8+rnd()*.5)+fall*.25,size),130)
  }
 }
}
