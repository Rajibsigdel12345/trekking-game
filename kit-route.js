// Presents a trail from the kit as a game route. Kit metres: s = t along the trail, x to the side.
import {useTrail,pathX,pathY,START} from './kit/terrain.js'
import {altitude,place} from './kit/world.js'
import {clamp,bearing} from './geography.js'

const plans={
 south:{id:1,xp:600,credits:120,guide:'Cross the long bridge to Jhinu Danda, then climb the stone staircase to Chhomrong. The path goes on past Bamboo and the Baraha shrine to Annapurna Base Camp.'},
 north:{id:2,xp:700,credits:150,guide:'Cross the dam bridge and climb through the forest. Before the flag bridge, stone steps on the right lead down to the beach at Phutphute Waterfall. Then go on to Panchakunda Lake and North Annapurna Base Camp.'},
 tilicho:{id:3,xp:800,credits:180,guide:'Pass the stupas and Tare Gumba to Shree Kharka, then cross the flag bridge. Keep to the wall on the cliff path and move steadily through the landslide area. Rest at Tilicho Base Camp before the climb to Tilicho Lake.'}
}
export async function kitRoute(id){
 const T=await useTrail(id),length=T.walkEnd-START,plan=plans[id]
 const point=at=>{
  at=clamp(at,0,length)
  const t=at+START
  return {at,x:pathX(t),s:t,h:altitude(t)}
 }
 const camps=T.stops.map((stop,i)=>({...point(i?stop.t-START:0),name:stop.name,short:T.short[stop.name]??stop.name,view:stop.view})).map(c=>({...c,h:Math.round(c.h/10)*10}))
 const trail=[]
 for(let at=0;at<length;at+=4)trail.push(point(at))
 const nearest=(x,s)=>{
  const p=point(s-START)
  return {...p,distance:Math.abs(x-pathX(s))}
 }
 // The walkable steps to the waterfall beach.
 const side=T.side&&T.sidePaths[0].map(([t,d])=>({x:pathX(t)+d,s:t}))
 let total=0
 side?.forEach((p,i)=>{if(i)total+=Math.hypot(p.x-side[i-1].x,p.s-side[i-1].s);p.along=total})
 const onSide=(x,s)=>!!side&&s>T.side.from&&s<346&&x-pathX(s)>1.6
 function sideAt(along){
  let i=1
  while(i<side.length-1&&along>side[i].along)i++
  const a=side[i-1],b=side[i],k=clamp((along-a.along)/(b.along-a.along),0,1)
  return {x:a.x+(b.x-a.x)*k,s:a.s+(b.s-a.s)*k}
 }
 function progress(p){
  let best=Infinity,along=0
  for(let i=1;i<side.length;i++){
   const a=side[i-1],b=side[i],u=b.x-a.x,v=b.s-a.s,k=clamp(((p.x-a.x)*u+(p.s-a.s)*v)/(u*u+v*v),0,1)
   const d=Math.hypot(p.x-a.x-k*u,p.s-a.s-k*v)
   if(d<best){best=d;along=a.along+k*(b.along-a.along)}
  }
  return along
 }
 // Along the side path the way on is back up the steps.
 const aim=(p,stop)=>onSide(p.x,p.s)?bearing(p,sideAt(progress(p)-2.5)):bearing(p,point(p.at+clamp(stop.at-p.at,-7,7)))
 const finish=camps.at(-1)
 return {
  id,T,point,trail,nearest,camps,aim,scale:1,side,total,onSide,sideAt,progress,guide:plan.guide,
  ground:pathY,
  coordinates:p=>place(p.s),
  elevation:(s,y)=>altitude(s)+y-pathY(s),
  route:{id:plan.id,name:T.name,start:altitude(START),end:finish.h,distanceMeters:finish.at,xp:plan.xp,credits:plan.credits,checkpoints:camps.slice(1,-1),finish}
 }
}
