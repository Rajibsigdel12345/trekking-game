// Feet, paws, hooves and wheels in water: rings and drops where they come down, the sound of it, clothes and
// fur that stay dark up to where the water reached until they dry, and the drag of deep water.
import {MathUtils} from 'three'
import {waterLevel,shower,splash} from './stream.js'

const {clamp,smoothstep}=MathUtils
// Metres of water over a floor at height y, 0 on dry land.
export function depth(x,s,y){const d=waterLevel(x,s)-y;return d>.015&&d<3?d:0}
// How deep one can go: on foot to the hips, by bicycle, by motorcycle, on horseback.
const deepest=[.92,.45,.55,1.15]
export const tooDeep=(x,s,y,ride=0)=>depth(x,s,y)>deepest[ride]

// How wet somebody is: up to which height, how much there, and how much all over.
export const soaked=()=>({to:0,how:0,all:0})
function soak(w,dt,k,sky,sunny){
 if(k>.03){if(k+.03>w.to||w.how<.05)w.to=k+.03;w.how=Math.min(1,w.how+dt*3)}
 else w.how=Math.max(0,w.how-dt/(sky>.2?400:sunny?55:110))
 // Rain and the spray of a fall wet everything, slowly.
 w.all+=sky>w.all?(sky-w.all)*Math.min(1,dt*.07):-Math.min(w.all,dt/(sunny?50:100))
}
// Lets a material of someone who gets wet show it. Every point needs its height above the soles: a line of GLSL.
export const wetCloth=`{float dew=max(soak.y*smoothstep(soak.x+.05,soak.x-.04,vRise),soak.z*.8);diffuseColor.rgb*=1.-.5*dew;roughnessFactor=mix(roughnessFactor,.34,dew*.75);}`

export function wading({effects,floor}){
 const self=soaked();let quiet=0,walked=0,rest=0,deep=0,wasX=0,wasS=0
 // Something comes down at x, s on a floor at height y, moving with vx, vs. force: 1 a walking boot, 3 a
 // galloping hoof. True if that was in water.
 function land(x,s,y,vx=0,vs=0,force=1,o={}){
  const k=depth(x,s,y);if(!k)return false
  const top=y+k,shallow=smoothstep(k,.5,.03)
  splash(x,s,clamp(.45+.45*force,.45,1.5))
  effects.puff('splash',x,top,-s,vx*.35,.9+.7*force,-vs*.35,Math.round((9+11*force)*(.5+.5*shallow)),.5+.4*force,1)
  effects.puff('foam',x,top,-s,vx*.25,.7+.5*force,-vs*.25,Math.round(3+4*force),.25+.3*force,.9)
  if(quiet<=0){quiet=.08;effects.cue('splash',{force,deep:k,...o})}
  return true
 }
 return {land,self,
  // Depth of the water where the trekker is.
  get deep(){return deep},
  // What is left of the pace in water: it pulls at the legs from the shins up.
  get drag(){return 1-.55*smoothstep(deep,.08,.85)},
  // x, s and y of the trekker's floor; pack: the dogs; sunny: clothes dry fast; rain 0 to 1.
  step(dt,{x,s,y,ride=0,pack=[],rain=0,sunny=false}){
   quiet-=dt;deep=depth(x,s,y)
   const went=Math.hypot(x-wasX,s-wasS);wasX=x;wasS=s
   soak(self,dt,Math.max(0,deep-(ride?.45:0)),Math.max(rain,shower(x,s,y)),sunny)
   if(deep>.05){
    // The bow of whoever pushes through, and slow rings round whoever stands.
    walked+=Math.min(went,.5);rest+=dt
    if(walked>.38){walked=0;rest=0;splash(x,s,clamp(.35+.16*went/Math.max(dt,1e-3),.35,1.1))}
    else if(rest>1.7){rest=0;splash(x,s,.3)}
   }
   for(const d of pack){
    const w=d.wet??=soaked(),k=d.here?depth(d.x,d.s,floor(d.x,d.s)):0
    soak(w,dt,Math.min(k,.5),Math.max(rain,shower(d.x,d.s,y)),sunny)
    d.model.wet?.(w)
    // Out of the water a dog shakes itself dry.
    if(k>.12)d.dripping=.9
    else if(d.dripping>0&&(d.dripping-=dt)<=0){d.shake=1.15;effects.cue('shake',{far:Math.hypot(d.x-x,d.s-s)})}
    if(d.shake>0){
     d.shake-=dt;w.how=Math.max(0,w.how-dt*.4);w.all=Math.max(0,w.all-dt*.3)
     d.spent=(d.spent??0)+dt
     if(d.spent>.05){d.spent=0;const a=Math.random()*6.283;effects.puff('spray',d.x+.12*Math.sin(a),y+.42*(d.model.size??1),-d.s-.12*Math.cos(a),1.5*Math.sin(a),.8,-1.5*Math.cos(a),4,.5,1)}
    }
   }
  }
 }
}
