// Small things that go with moving: snow and dust kicked up, splashes, breath on cold air.
import * as T from 'three'
import {wetness} from './materials.js'

export function feel({effects,hero,snowAt,floor,water}){
 const mouth=new T.Vector3(),{clamp}=T.MathUtils
 let breath=1.5,inhale=9,smoke=0,winded=0
 // Something lands at x, s moving with vx, vs. force: 1 a walking boot, 3 a galloping hoof.
 function strike(x,s,y,vx,vs,force=1){
  if(water.land(x,s,y,vx,vs,force))return
  const snow=snowAt(x,s),z=-s,k=clamp(force,0,3)
  if(snow>.25)effects.puff('snow',x,y+.015,z,vx*.22,.25+.2*k,-vs*.22,Math.round(2+3*k),.22+.12*k,.55+.2*k)
  else if(snow<0)return
  else if(wetness.value>.35){if(k>.8)effects.puff('spray',x,y+.01,z,vx*.3,.5+.35*k,-vs*.3,Math.round(2+2.5*k),.4+.2*k,.8)}
  else if(k>1.1)effects.puff('dust',x,y+.03,z,vx*.16,.12*k,-vs*.16,Math.round(k),.16*k,.55+.2*k)
 }
 return {strike,
  // Wheels throw up what they roll over.
  wheels(r,kind,x,s,facing,dt){
   if(r.v<2)return
   const amount=(kind===3?1.6:1)*(r.v/8)*(1+r.power*.6)*dt*(water.deep?60:snowAt(x,s)>.25?34:wetness.value>.35?46:13)
   if(Math.random()>amount)return
   const at=r.base[0],X=x-Math.sin(facing)*at,S=s-Math.cos(facing)*at
   if(r.corner[0].air<.05)strike(X,S,floor(X,S),-Math.sin(facing)*r.v*.5,-Math.cos(facing)*r.v*.5,1.2+r.v/9)
  },
  // How hard the trekker is breathing, 0 to 1. It builds up on a climb and settles slowly.
  get winded(){return winded},
  // Breath is heard when working hard, and shows below about 6 °C.
  breathe(dt,temp,effort,facing,o){
   winded+=(clamp(effort*.85+o.tired*.5,0,1)-winded)*(1-Math.exp(-dt*(effort>winded?.35:.14)))
   effort=Math.max(effort*.5,winded)
   breath-=dt*(1+effort*1.5);inhale-=dt
   if(inhale<0){inhale=9;if(!o.drinking&&!o.talking)effects.cue('breathIn',{effort})}
   if(breath<0){
    breath=3.1;inhale=1.65/(1+effort*1.5)
    if(!o.drinking&&!o.talking)effects.cue('breathOut',{effort})
    if(temp<6&&!o.drinking){
     hero.eyes.getWorldPosition(mouth)
     const f=.6+.35*effort,sin=Math.sin(facing),cos=Math.cos(facing),k=clamp(.45+(6-temp)/20,.45,1)
     for(let i=0;i<3;i++)effects.puff('breath',mouth.x+sin*(.03+.03*i),mouth.y-.085,mouth.z-cos*(.03+.03*i),sin*f*(1-.2*i)+o.vx,-.08,-cos*f*(1-.2*i)-o.vs,2,.05,k)
     for(const d of o.dogs)effects.puff('breath',d.x,d.y,d.z,Math.sin(d.yaw)*.5,-.03,-Math.cos(d.yaw)*.5,2,.05,k*.8)
    }
   }
   if(o.exhaust&&(smoke-=dt)<0){smoke=.12;effects.puff('smoke',o.exhaust.x,o.exhaust.y,o.exhaust.z,-Math.sin(facing)*.5,.1,Math.cos(facing)*.5,1,.06,.6+.6*o.load)}
  }
 }
}
