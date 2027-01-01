import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {trailBike,motorcycle} from './bike.js'
import {horse} from './horse.js'

export const modes=[
 {name:'On foot',lift:0},
 {name:'Horse',speed:4.6,fast:8.5,lift:.51,effort:.5},
 {name:'Bicycle',speed:5.7,fast:10,lift:.04,effort:1.1,freeSprint:true},
 {name:'Dirt bike',speed:8,fast:14,lift:.02,effort:.2,freeSprint:true}
]
// Ankle point for a foot whose ball rests at `at`, with the toes pitched up or down.
function sole(hero,at,pitch,side,out=.07){
 const ahead=hero.along(side*out,pitch,-1).normalize(),up=hero.along(0,1,pitch).normalize()
 return {point:at.clone().addScaledVector(up,.121).addScaledVector(ahead,-.132),ahead,up}
}
// The rider on a machine: contacts come from the machine, posture from what it is doing.
function rideBike(m,hero,r,kind,surface){
 const pedal=kind===2,up=r.up??0,crank=r.crank,dive=T.MathUtils.clamp(-r.slope*2.2,0,1),still=r.stand,push=r.power*(pedal?1:.3)
 m.pose({turn:-r.steer,sag:r.corner.map(c=>c.sag),roll:r.corner.map(c=>c.roll),spin:crank})
 m.root.updateMatrixWorld(true)
 const bounce=(r.corner[0].sag+r.corner[1].sag)*.5,rock=pedal?Math.sin(crank)*push:0
 const seat=m.seat.clone();seat.y+=.02+up*(pedal?.115:.1)-bounce*(up>.3?.5:.12);seat.z+=pedal?up*(dive*.17-(1-dive)*.13):up*(dive*.12-.05)
 seat.x+=.008*rock*(1-up)+.03*up*rock
 const feet=[-1,1].map((k,i)=>{
  const at=m.feet(k),ankling=pedal?(.10*Math.cos(crank+(k<0?Math.PI:0))-.12)*push-.05*up:.02
  const f=sole(hero,at,ankling-(pedal?0:.06*up),k)
  if(k<0&&still>.01){
   // The left foot comes down to hold the machine up.
   const q=hero.world(-.37,0,-.02);q.y=surface(q.x,-q.z)
   const g=sole(hero,q.addScaledVector(hero.along(0,0,-1).setY(0).normalize(),.13),0,k,.35)
   const s=still*still*(3-2*still);f.point.lerp(g.point,s);f.point.y+=.12*Math.sin(Math.PI*s);f.ahead.lerp(g.ahead,s);f.up.lerp(new T.Vector3(0,1,0),s)
  }
  return f
 })
 const hands=[-1,1].map(k=>({point:m.grips(k),out:hero.along(-k*.1,pedal?-.42:-.3,-1),palm:hero.along(0,-1,pedal?.1:.25)}))
 const lean=pedal?T.MathUtils.lerp(.62,dive>.5?.98:.74,up)+.035*Math.abs(rock):T.MathUtils.lerp(.3+Math.min(.12,r.v*.01),.62,up)
 hero.mount({seat,lean,sway:-r.lean*.18+(pedal?.03*rock:0),twist:pedal?.05*rock:0,look:.12+.3*up-r.pitch*.35,turn:T.MathUtils.clamp(-r.turn*.22,-.5,.5),
  feet,hands,knees:.2+up*.25,elbows:.5+up*.55})
}
function rideHorse(m,hero,r,surface,onStep){
 m.pose(r,surface,onStep)
 // The rider goes where the back goes, a little late.
 hero.root.position.copy(m.root.position);hero.root.quaternion.copy(m.root.quaternion);hero.root.updateMatrixWorld(true)
 const {gait:g,bob}=m,k=g.go,trot=k*g.trot*(1-g.run),run=k*g.run,rise=trot*Math.max(0,Math.sin(g.phase*Math.PI*2+.6))
 const feet=[-1,1].map(side=>sole(hero,m.feet(side),.14,side,.2))
 const hands=[-1,1].map(side=>({point:m.grips(side),out:hero.along(-side*.22,-.1,-1),palm:hero.along(-side,-.15,.1),squeeze:.85}))
 // Rising trot: out of the saddle every other beat; forward over the neck at a canter.
 const seat=m.seat.clone();seat.y+=.085*rise+.05*run-bob.y*.35;seat.z-=.03*rise+.05*run
 hero.mount({seat,lean:.05+.12*trot+.3*run+bob.pitch*.8,sway:-r.lean*.2,look:.05+.2*run,turn:T.MathUtils.clamp(-r.turn*.2,-.45,.45),feet,hands,knees:.75,elbows:.24})
 m.rein(m.grips)
}
export function transport(scene,surface){
 const models=[]
 // The horse is a big file: it is fetched when somebody thinks of riding, not before the trek can start.
 let asset=null,coming=null
 const fetch=()=>coming??=new GLTFLoader().loadAsync('/trail-horse.glb').then(a=>{asset=a}).catch(error=>{coming=null;throw error})
 // Place the ride under the trekker and seat them on it.
 const place=(index,hero,r,onStep)=>{
  if(index===1&&!asset){fetch().catch(error=>console.warn(error));index=0}
  if(index&&!models[index]){
   const model=index===1?horse(asset.scene):index===2?trailBike():motorcycle()
   model.root.userData.mover=true;scene.add(model.root);models[index]=model
  }
  models.forEach((m,i)=>{m.root.visible=i===index})
  if(!index)return
  const m=models[index],{root}=hero
  m.root.position.copy(root.position);m.root.quaternion.copy(root.quaternion)
  root.updateMatrixWorld(true)
  if(index===1)rideHorse(m,hero,r,surface,onStep)
  else rideBike(m,hero,r,index,surface)
  return m
 }
 return Object.assign(place,{fetch})
}
