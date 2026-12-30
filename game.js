import {routes,read,locks} from './campaign.js'
export const user=read(globalThis.localStorage)
if(locks(user,user.active).length)user.active=0
export const route=routes[user.active]
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const center=s=>(9+route.id)*Math.sin(s/(42+route.id))+4*Math.sin(s/17)
export function fork(s){
 const t=clamp((s-route.fork.start)/(route.fork.end-route.fork.start),0,1)
 return Math.sin(t*Math.PI)**2
}
export const path=(s,b=0)=>center(s)+fork(s)*(b?34:-8)
export function altitude(s){
 const p=route.profile
 for(let i=1;i<p.length;i++){
  const [a,h]=p[i-1],[b,k]=p[i]
  if(s<=b)return h+(k-h)*clamp((s-a)/(b-a),0,1)
 }
 return p.at(-1)[1]
}
export const stops=[...route.checkpoints,route.finish]
if(route.id>=8)stops.push({name:'Return to high camp',at:0})
export function fresh(){return {token:crypto.randomUUID(),x:0,s:0,next:0,distance:0,gain:0,time:0}}
export function advance(p,x,s){
 if(p.next>=stops.length)return
 p.distance+=Math.hypot(x-p.x,s-p.s)
 p.gain+=Math.max(0,altitude(s)-altitude(p.s))
 p.x=x;p.s=s
 const t=stops[p.next]
 if(Math.hypot(x-path(t.at),s-t.at)<5){p.next++;return t}
}
