import {routes,read} from './campaign.js'
import {nearest,camps,scale} from './geography.js'
export {clamp,point,trail,aim,coordinates,scale,bearing,nearest,camps} from './geography.js'
export const user=read(globalThis.localStorage)
export const route=routes[0]
export const stops=camps.slice(1)
export function fresh(){return {token:crypto.randomUUID(),x:0,s:0,at:0,next:0,distance:0,gain:0,time:0}}
export function advance(p,x,s,location=nearest(x,s,p.at)){
 if(p.next>=stops.length||location.distance>12)return
 p.distance+=Math.hypot(x-p.x,s-p.s)*scale
 p.gain+=Math.max(0,location.h-nearest(p.x,p.s,p.at).h)
 p.x=x;p.s=s;p.at=location.at
 const t=stops[p.next]
 if(Math.hypot(x-t.x,s-t.s)<3&&Math.abs(t.at-p.at)<40){p.next++;return t}
}
