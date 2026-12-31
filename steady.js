// Eases the camera over steps, bumps and walls, as the trail kit's walker does.
import {MathUtils as M} from 'three'

// A critically damped spring: it follows without overshoot and never changes speed abruptly.
function spring(o,to,rate,dt){
 const k=Math.exp(-rate*dt),d=o.at-to,n=(o.speed+rate*d)*dt
 o.speed=(o.speed-rate*n)*k
 o.at=to+(d+n)*k
}
const part=()=>({at:0,speed:0})
export function steady(){
 const height=part(),length=part(),lift=part(),shoulder=part()
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 let x,s,time=0,boom=false,saddle=null
 const jump=(o,to)=>{o.at=to;o.speed=0}
 function settle(p,ground){
  if(p.x===x&&p.s===s)return
  // Moved by the map, a reset or a saved game: start again from here.
  x=p.x;s=p.s;jump(height,ground);boom=false
 }
 return {
  settle,
  follow(p,ground,dt){
   x=p.x;s=p.s;time+=dt
   spring(height,ground,11,dt)
   height.at=M.clamp(height.at,ground-1.2,ground+1.2)
  },
  get height(){return height.at},
  // One soft rise and fall in each step.
  bob:walk=>calm?0:.012*Math.sin(Math.PI*walk.phase)**2*(walk.weight??0),
  // Height of a rider's eyes, eased so that springs and bumps do not shake the view.
  seat(want){saddle=saddle===null||Math.abs(want-saddle)>.6?want:saddle+(want-saddle)*.12;return saddle},
  // The view arm: its length, how far it lifts over the ground, and the shoulder offset.
  arm(want,hold){
   const dt=time;time=0
   if(!boom||!dt&&!hold){jump(length,want.length);jump(lift,want.lift);jump(shoulder,want.shoulder);boom=true}
   else if(dt){
    spring(length,want.length,want.length<length.at?14:4,dt)
    spring(lift,want.lift,want.lift>lift.at?14:4,dt)
    spring(shoulder,want.shoulder,7,dt)
   }
   return {length:length.at,lift:lift.at,shoulder:shoulder.at}
  },
  rest(){boom=false;time=0}
 }
}
