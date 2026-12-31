import {MathUtils as M} from 'three'
const {clamp,lerp,smoothstep}=M
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

export function motion(){
 return {x:0,s:0,turn:0,bank:0,shift:0,phase:0,time:0,dip:0,sway:0,fov:0,feet:[],hip:null}
}

export function steer(m,dt,facing,angle,target){
 const error=target?wrap(angle-facing):0
 const old=m.turn
 m.turn=damp(old,clamp(error*13,-9,9),22,dt)
 if(Math.abs(m.turn)<.001)m.turn=0
 const delta=m.turn*dt
 const speed=Math.hypot(m.x,m.s)
 // Brake through reversals before pushing away on the new heading.
 const goal=target*(1-smoothstep(Math.abs(error),1.25,2.55))
 const rate=goal<speed?12:7
 m.x=damp(m.x,goal*Math.sin(angle),rate,dt)
 m.s=damp(m.s,goal*Math.cos(angle),rate,dt)
 if(!goal&&Math.hypot(m.x,m.s)<.025)m.x=m.s=0
 m.shift=damp(m.shift,clamp((Math.hypot(m.x,m.s)-speed)/dt*.009,-.14,.13),14,dt)
 m.bank=damp(m.bank,clamp(-m.turn*speed*.019,-.21,.21),9,dt)
 return facing+delta
}

// Each half cycle ends in a contact. Blend forward, lateral and reverse
// step lengths across walk/run speeds in the rotating character frame.
// size: how tall the walker is next to the trekker.
export function gait(m,dt,p,facing,dx,ds,sprint,surface,size=1){
 const sin=Math.sin(facing),cos=Math.cos(facing)
 const dist=Math.hypot(dx,ds),speed=dist/dt
 const run=smoothstep(speed,1.6,5.8)
 const forward=dist?(dx*sin+ds*cos)/dist:0
 const lateral=dist?(dx*cos-ds*sin)/dist:0
 const grade=clamp(surface(p.x+sin*.5,p.s+cos*.5)-surface(p.x-sin*.5,p.s-cos*.5),-.5,.6)
 m.grade=damp(m.grade??0,grade,8,dt)
 const length=lerp(lerp(.46,.83,run),lerp(forward<0?.53:.67,forward<0?1.02:1.43,run),forward*forward)/(1+.46*Math.abs(m.grade))
 const pivot=Math.abs(m.turn)
 const prev=m.phase
 if(m.settle===prev||!m.time)m.starting=true
 m.phase+=Math.max(dist/length,pivot*dt*.52)*(m.starting?2:1)
 // Finish an interrupted swing even after reaching zero velocity.
 if(speed<.12&&pivot<.45){
  if(m.settle==null)m.settle=Math.ceil(prev)+(m.weight>.025?1:0)
  m.phase=Math.min(m.settle,prev+dt*4)
 }else m.settle=null
 const contact=Math.floor(m.phase)!==Math.floor(prev)
 if(contact)m.starting=false
 m.landed=0
 const support=Math.floor(m.phase)%2?1:-1
 if(contact)m.landed=support
 const u=m.phase%1
 m.time+=dt
 m.weight=damp(m.weight??0,clamp(speed/.9+pivot*.15,0,1),14,dt)
 m.run=run
 m.wave=support*(1-2*smoothstep(u,0,1))*m.weight
 m.twist=lateral*m.weight
 m.dip=contact?-.011*m.weight:m.dip*Math.exp(-13*dt)
 m.sway=damp(m.sway,m.wave*.012,9,dt)
 m.fov=damp(m.fov,sprint?run*3:0,5,dt)
 const base=surface(p.x,p.s)
 let hip=base+.87*size
 for(const side of [-1,1]){
  const stance=side===support
  const travel=lerp(.5,.22,run)
  const lead=length*travel*clamp(speed/1.35,0,1)
  const x=p.x+side*.104*cos+lead*(sin*forward+cos*lateral)
  const s=p.s-side*.104*sin+lead*(cos*forward-sin*lateral)
  const foot=m.feet[side]??={x,s,y:surface(x,s),yaw:facing}
  // Shorter ground contact at a run leaves time for recovery.
  const release=2*travel
  const swing=stance?u-release:1+u-release
  if(swing>0||contact&&stance){
   const t=contact&&stance?1:swing/(2-release)
   const blend=clamp((smoothstep(t,0,1)- (foot.last??0))/Math.max(.0001,1-(foot.last??0)),0,1)
   foot.last=t===1?0:smoothstep(t,0,1)
   // Aim ahead for the remaining swing time so the foot passes
   // under the hip at mid-swing even at sprint speed.
   const predict=(1-t)*(2-release)*length*clamp(speed/1.35,0,1)
   foot.x=lerp(foot.x,x+predict*(sin*forward+cos*lateral),blend)
   foot.s=lerp(foot.s,s+predict*(cos*forward-sin*lateral),blend)
   foot.yaw+=wrap(facing-foot.yaw)*blend
  }else foot.last=0
  const a=Math.sin(foot.yaw),b=Math.cos(foot.yaw)
  const toe=surface(foot.x+.16*a,foot.s+.16*b)
  const heel=surface(foot.x-.08*a,foot.s-.08*b)
  const pitch=clamp(Math.atan2(toe-heel,.24),-.48,.48)
  const level=Math.max(surface(foot.x,foot.s),toe-.16*Math.tan(pitch),heel+.08*Math.tan(pitch))
  const lift=(m.settle!=null?.4:1)*4*foot.last*(1-foot.last)*(.105+.12*run+.08*Math.abs(grade))
  foot.y=level+lift
  foot.pitch=pitch
  const X=foot.x-p.x,S=foot.s-p.s
  foot.cross=X*cos-S*sin-side*.104
  foot.reach=X*sin+S*cos
  hip=Math.min(hip,foot.y+.095*size+Math.sqrt(Math.max(.31*size*size,(.793*size)**2-foot.cross**2-foot.reach**2)))
 }
 m.hip=Math.min(hip,damp(m.hip??hip,hip,18,dt))
 m.height=m.hip-base-.025*Math.abs(m.shift)-.018*m.weight*(1-smoothstep(u,0,.42))
 m.base=base
 m.facing=facing
}

