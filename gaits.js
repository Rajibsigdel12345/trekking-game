// Four-legged gaits with planted feet, for the dogs and the horse. Order of the feet: left fore,
// right fore, left hind, right hind. A foot on the ground stays where it landed.
import {MathUtils as M} from 'three'
const {lerp,smoothstep}=M,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),soft=k=>k*k*(3-2*k)

// spec: feet [{x,z}] in the body's own space facing -z, size, stride(v), beats, duty, trot and run
// speed ranges, lift.
export function gait(d,spec,dt,surface,onStep){
 const {size,feet,beats,duty:D}=spec,v=d.v/size,moving=v>.06||Math.abs(d.turn)>.25
 d.trot=damp(d.trot,smoothstep(v,...spec.trot),5,dt);d.run=damp(d.run,smoothstep(v,...spec.run),5,dt);d.go=damp(d.go,moving?M.clamp(v/.9+.35,0,1):0,6,dt)
 const stride=spec.stride(v)*size,duty=lerp(lerp(D[0],D[1],d.trot),D[2],d.run)
 const loose=d.feet.some((f,i)=>!f.air&&Math.hypot(...astray(d,spec,i,f))>spec.slack*size)
 const rate=moving?Math.max(d.v/stride,Math.abs(d.turn)*.32,spec.slow):loose||d.feet.some(f=>f.air)?spec.slow*1.5:0
 d.phase+=rate*dt
 const sin=Math.sin(d.yaw),cos=Math.cos(d.yaw),period=rate?1/rate:1
 d.feet.forEach((f,i)=>{
  const offset=lerp(lerp(beats[0][i],beats[1][i],d.trot),beats[2][i],d.run),u=((d.phase-offset)%1+1)%1
  const z=-feet[i].z*size,x=feet[i].x*size
  if(rate&&u>=duty){
   const t=(u-duty)/(1-duty)
   if(!f.air){f.air=true;f.fx=f.x;f.fs=f.s;f.fy=f.y}
   // Reach for where the foot will be needed when it lands.
   const ahead=(1-t)*(1-duty)*period*d.v+duty*period*d.v*.5,X=d.x+cos*x+sin*(z+ahead),S=d.s-sin*x+cos*(z+ahead),e=soft(t)
   f.x=lerp(f.fx,X,e);f.s=lerp(f.fs,S,e);f.t=t
   const ground=surface(f.x,f.s);f.y=Math.max(ground,lerp(f.fy,ground,e))+Math.sin(Math.PI*t)*size*(spec.lift[0]+spec.lift[1]*d.trot+spec.lift[2]*d.run)
  }else{
   if(f.air){f.air=false;f.y=surface(f.x,f.s);onStep?.(f.x,f.s,d.yaw,i,d)}
   f.t=0;f.y=f.y+(surface(f.x,f.s)-f.y)*Math.min(1,dt*20)
  }
 })
}
// How far a foot is from where it should stand.
function astray(d,{size,feet},i,f){
 const sin=Math.sin(d.yaw),cos=Math.cos(d.yaw),z=-feet[i].z*size,x=feet[i].x*size
 return [f.x-d.x-cos*x-sin*z,f.s-d.s+sin*x-cos*z]
}
// Stand square on the spot.
export function plant(d,spec,surface){
 d.feet=spec.feet.map((_,i)=>{const f={x:0,s:0,y:0,air:false,t:0},[a,b]=astray(d,spec,i,f);f.x=-a;f.s=-b;f.y=surface(f.x,f.s);return f});d.phase=0
}
