// Weight, steering, wheels and springs for the horse and the two bikes.
import {MathUtils as M} from 'three'
const {clamp,lerp,smoothstep}=M,G=9.81
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// accel, coast and brake in m/s². turn is the tightest turn in rad/s and hold the sideways
// grip in m/s². base is where the axles stand (rear, front), sit is how far each spring
// sinks under the rider and travel how far it can go.
const machines=[null,
 {accel:3.4,coast:3.4,brake:6.5,turn:4.2,hold:24,quick:10,radius:.05,base:[.62,-.62],sit:.05,travel:.12,firm:1,lean:.32,shift:.25},
 {accel:2.7,coast:1.5,brake:6,turn:3.6,hold:14,quick:8,radius:.371,base:[.437,-.783],sit:.04,travel:.145,firm:.42,lean:1,shift:1.1},
 {accel:5.4,coast:2.4,brake:8,turn:3.4,hold:14,quick:7,radius:.34,base:[.68,-.78],sit:.055,travel:.195,firm:.36,lean:1,shift:1}
]
export function riding(){
 return {base:[0,0],v:0,turn:0,lean:0,steer:0,power:0,force:0,stand:1,brake:0,travel:0,crank:Math.PI/2,gear:3.4,rpm:0,slot:0,bump:0,rough:0,rise:0,
  corner:[0,1].map(()=>({y:null,speed:0,ground:0,sag:0,roll:0,air:0})),height:null,pitch:0,time:0,phase:0}
}
// Moved by the map, a reset or a saved game: stand still on the new ground.
export function place(r,kind,x,s,facing,surface){
 if(r.x===x&&r.s===s)return
 const k=machines[kind],sin=Math.sin(facing),cos=Math.cos(facing)
 r.base=k.base;r.v=r.turn=r.lean=r.steer=r.force=0;r.corner.forEach((c,i)=>{c.y=c.ground=under(surface,x,s,sin,cos,k.base[i],k.radius);c.speed=c.sag=c.air=0})
 level(r,k);r.slope=r.pitch;r.x=x;r.s=s
}
function level(r,k){
 const [rear,front]=r.corner,L=k.base[0]-k.base[1]
 r.pitch=Math.atan2(front.y-rear.y,L);r.height=lerp(rear.y,front.y,k.base[0]/L)
}
// Turn and push. Returns the new facing.
export function drive(r,dt,kind,facing,angle,target){
 const k=machines[kind],error=target?wrap(angle-facing):0,off=Math.abs(error),old=r.v
 // A tighter turn needs a lower speed, so ease off into corners and stop before turning back.
 const goal=target*(1-.86*smoothstep(off,.3,1.35))*(off>2.3&&r.v>2?0:1)
 const rate=goal>r.v?k.accel*(1-.55*smoothstep(r.v/Math.max(.1,target),.45,1)):target?k.brake*.8:k.coast
 r.v=goal>r.v?Math.min(goal,r.v+rate*dt):Math.max(goal,r.v-rate*dt)
 const most=Math.min(k.turn,k.hold/Math.max(1,r.v)),want=clamp(error*5.2,-most,most)*(target?1:0)
 r.turn=damp(r.turn,want,k.quick,dt)
 if(!target&&Math.abs(r.turn)<.004)r.turn=0
 // Do not swing past the way the rider is looking.
 const step=r.turn*dt,turned=target&&Math.sign(step)===Math.sign(error)&&Math.abs(step)>off?error:step
 r.force=damp(r.force,clamp((r.v-old)/dt,-9,7),12,dt)
 r.power=damp(r.power,target&&goal>r.v-.25?1:0,target?9:6,dt)
 r.brake=damp(r.brake,!target&&r.v>.4||goal<r.v-.4?1:0,8,dt)
 return facing+turned
}
// Highest point a round wheel can rest on.
function under(surface,x,s,sin,cos,at,R){
 let y=-Infinity
 for(const f of [-.66,-.33,0,.33,.66]){
  const d=f*R,q=-at+d
  y=Math.max(y,surface(x+sin*q,s+cos*q)+Math.sqrt(R*R-d*d)-R)
 }
 return y
}
// Roll the wheels over the ground and let the springs carry the frame. moved is the distance covered.
export function roll(r,dt,kind,x,s,facing,moved,surface){
 const k=machines[kind],sin=Math.sin(facing),cos=Math.cos(facing),v=moved/dt
 r.time+=dt;r.travel+=moved;r.x=x;r.s=s
 const omega=Math.sqrt(G/k.sit),damping=2*k.firm*omega,steps=Math.ceil(dt*200),h=dt/steps
 const next=[0,1].map(i=>under(surface,x,s,sin,cos,k.base[i],k.radius))
 let rough=0
 r.corner.forEach((c,i)=>{
  const g=next[i]
  if(c.y===null||Math.abs(g-c.ground)>1.6){c.y=c.ground=g;c.speed=0}
  const from=c.ground,rise=clamp((g-from)/dt,-3.2,3.2)
  rough+=Math.abs(g-from)
  for(let n=1;n<=steps;n++){
   const ground=lerp(from,g,n/steps),squash=k.sit+ground-c.y
   let a=-G+(i?1:-1)*r.force*k.shift
   if(squash>0)a+=G*squash/k.sit+damping*(rise-c.speed)
   c.speed+=a*h;c.y+=c.speed*h
   // Fully compressed: the frame rests on the bump stop.
   const low=ground+k.sit-k.travel
   if(c.y<low){if(c.speed<rise-1.2)r.bump=Math.max(r.bump,Math.min(1,(rise-c.speed)/5));c.y=low;c.speed=Math.max(c.speed,rise*.4)}
   if(c.y>ground+.55){c.y=ground+.55;c.speed=Math.min(0,c.speed)}
   c.air=squash>0?0:c.air+h
  }
  c.ground=g;c.sag=Math.max(-k.sit,g-c.y)
  // Brakes lock nothing; a wheel in the air keeps spinning.
  c.roll+=moved/k.radius
 })
 const [rear,front]=r.corner,L=k.base[0]-k.base[1]
 r.rough=damp(r.rough,clamp(rough/dt*.12,0,1),5,dt);r.bump*=Math.exp(-7*dt)
 level(r,k)
 r.slope=damp(r.slope??0,Math.atan2(front.ground-rear.ground,L),6,dt)
 // Balance: lean until gravity and the turn agree. Standing still, rest on the left foot.
 r.stand=damp(r.stand,v<.35&&r.power<.3?1:0,v<.35?5:9,dt)
 const rock=kind===2&&r.up>.3?.075*r.up*r.power*Math.cos(r.crank):0
 r.lean=damp(r.lean,clamp(Math.atan(v*r.turn/G),-.72,.72)*k.lean-(kind>1?.1*r.stand:0)+rock,7,dt)
 r.steer=damp(r.steer,clamp(Math.atan(L*r.turn/Math.max(1.1,v)),-.62,.62)-(kind>1?.22*r.stand:0)+.012*Math.sin(r.time*2.6)*(1-r.stand)*(kind===2?1:0),10,dt)
 // On the pedals to climb or sprint, and on rough ground.
 r.up=damp(r.up??0,kind===1?0:Math.max(kind===2?smoothstep(r.slope,.1,.2)*r.power:0,smoothstep(-r.slope,.12,.25)*(v>1.5?1:0),kind===2&&r.fast?r.power:0,smoothstep(r.rough,.3,.6)*(v>2?.8:0)),3.2,dt)
 if(kind===2){
  // Change gear to keep the legs near 80 turns a minute.
  r.gear=damp(r.gear,clamp(v/(r.fast?1.55:1.25),2,7.4),1.6,dt)
  if(r.power>.25&&v>.15)r.crank+=v*dt/r.gear*Math.PI*2*Math.min(1,r.power*1.6)
  else{
   // Coasting: bring the pedals level, right foot ahead.
   const level=Math.PI/2+Math.PI*2*Math.round((r.crank-Math.PI/2+.8)/(Math.PI*2))
   if(level>r.crank)r.crank=Math.min(level,r.crank+dt*3.4)
  }
 }
 if(kind===3){
  const tops=[4.2,7.4,10.8,15.5]
  if(v>tops[r.slot]*.93&&r.slot<3){r.slot++;r.shift=.16}
  if(r.slot&&v<tops[r.slot-1]*.62){r.slot--;r.shift=.1}
  r.shift=Math.max(0,(r.shift??0)-dt)
  r.rpm=damp(r.rpm,.14+.8*clamp(v/tops[r.slot],0,1)*(r.shift?.72:1)+.08*r.power,r.shift?20:9,dt)
 }
}
// A knock against something solid.
export function knock(r,hard=1){
 r.bump=Math.max(r.bump,Math.min(1,r.v/6)*hard)
 r.corner[1].speed-=Math.min(1.6,r.v*.35)*hard
 r.v*=.18
}
