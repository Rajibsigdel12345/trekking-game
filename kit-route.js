// Presents a trail from the kit as a game route. Kit metres: s = t along the trail, x to the side.
import {useTrail,addTrail,pathX,pathY,START} from './kit/terrain.js'
import {altitude,place} from './kit/world.js'
import {clamp,bearing} from './geography.js'
import './trails/real.js'

// The game's own treks, in the kit's format.
addTrail('ebc',()=>import('./trails/ebc.js'))
addTrail('mardi',()=>import('./trails/mardi.js'))
addTrail('manaslu',()=>import('./trails/manaslu.js'))
addTrail('phoksundo',()=>import('./trails/phoksundo.js'))
addTrail('langtang',()=>import('./trails/langtang.js'))

const plans={
 south:{id:1,xp:600,credits:120,guide:'Cross the long bridge to Jhinu Danda, then climb the stone staircase to Chhomrong. The path goes on past Bamboo and the Baraha shrine to Annapurna Base Camp.'},
 north:{id:2,xp:700,credits:150,guide:'Cross the dam bridge and climb through the forest. Before the flag bridge, stone steps on the right lead down to the beach at Phutphute Waterfall. Then go on to Panchakunda Lake and North Annapurna Base Camp.'},
 tilicho:{id:3,xp:800,credits:180,guide:'Pass the stupas and Tare Gumba to Shree Kharka, then cross the flag bridge. Keep to the wall on the cliff path and move steadily through the landslide area. Rest at Tilicho Base Camp before the climb to Tilicho Lake.'},
 ebc:{id:7,xp:1200,credits:260,guide:'Follow the Dudh Koshi to Phakding and the park gate, cross the high Hillary Bridge and climb to Namche Bazaar. Past Tengboche monastery the trees end. Walk slowly from Dingboche on: the air is thin. The trail ends among the tents on the Khumbu Glacier.'},
 mardi:{id:4,xp:900,credits:190,guide:'Climb through the rhododendron forest to Forest Camp. After Low Camp the trees end and the path runs along the ridge, often above the clouds, to High Camp. Keep to the crest: both sides are steep. Machhapuchhre stands over the base camp.'},
 manaslu:{id:6,xp:1100,credits:240,guide:'Follow the Budhi Gandaki up its gorge and cross the bridge to Philim. From Namrung on the villages are Tibetan. Rest a day at Samagaun and see Birendra Lake. Start early from Dharamsala: the way over Larke Pass is long and there is snow.'},
 phoksundo:{id:5,xp:1000,credits:220,guide:'From Dunai walk up the dry gorge of the Suligad. Stop at the viewpoint above the great waterfall, then go through Ringmo to the turquoise lake. The cliff path over the water is narrow: walk on the wall side.'},
 langtang:{id:5,xp:950,credits:200,guide:'Go up the forest gorge of the Langtang Khola by Bamboo and Lama Hotel. At Ghoda Tabela the valley opens. Pass the long mani walls on their left side. Kyanjin Gompa lies under Langtang Lirung; climb Kyanjin Ri for the widest view.'}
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
 const aim=(p,stop,near=1)=>onSide(p.x,p.s)?bearing(p,sideAt(progress(p)-2.5)):bearing(p,point(p.at+clamp(stop.at-p.at,-7*near,7*near)))
 const finish=camps.at(-1)
 return {
  id,T,point,trail,nearest,camps,aim,scale:1,side,total,onSide,sideAt,progress,guide:plan.guide,
  ground:pathY,
  coordinates:p=>place(p.s),
  elevation:(s,y)=>altitude(s)+y-pathY(s),
  route:{id:plan.id,name:T.name,start:altitude(START),end:finish.h,distanceMeters:finish.at,xp:plan.xp,credits:plan.credits,checkpoints:camps.slice(1,-1),finish}
 }
}
