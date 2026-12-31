import {routes,read} from './campaign.js'
import * as classic from './geography.js'
export {clamp,bearing} from './geography.js'
export const user=read(globalThis.localStorage)

// Four treks: the mapped route from New Bridge and the trail kit's three walks.
export const treks={
 classic:{name:'New Bridge to Annapurna Base Camp',about:'The full mapped route by Jhinu and Chhomrong, 24.8 km'},
 south:{name:'Jhinu to Annapurna Base Camp',about:'Long bridge, Jhinu Danda and the stone staircase, 1.4 km'},
 north:{name:'Humkhola to North Annapurna Base Camp',about:'Phutphute Waterfall and Panchakunda Lake, 1.2 km'},
 tilicho:{name:'Khangsar to Tilicho Lake',about:'Tare Gumba, the cliff path, the landslide and the snow plateau, 1.2 km'}
}
const known=id=>typeof id==='string'&&Object.hasOwn(treks,id)
const asked=globalThis.location&&new URLSearchParams(location.search).get('trail')
export const trek=known(asked)?asked:known(user.trek)?user.trek:'classic'
export const kit=trek==='classic'?null:await (await import('./kit-route.js')).kitRoute(trek)
export const {point,trail,aim,coordinates,scale,nearest,camps}=kit??classic
export const route=kit?.route??routes[0]
// How far from the path the walk still counts. The kit limits movement itself.
export const reach=kit?60:12
export const stops=camps.slice(1)
export function fresh(){
 const {x,s,at}=camps[0]
 return {token:crypto.randomUUID(),x,s,at,next:0,distance:0,gain:0,time:0}
}
export function advance(p,x,s,location=nearest(x,s,p.at)){
 if(p.next>=stops.length||location.distance>reach)return
 p.distance+=Math.hypot(x-p.x,s-p.s)*scale
 p.gain+=Math.max(0,location.h-nearest(p.x,p.s,p.at).h)
 p.x=x;p.s=s;p.at=location.at
 const t=stops[p.next]
 if(kit?p.at>=t.at-1&&p.at-t.at<40:Math.hypot(x-t.x,s-t.s)<3&&Math.abs(t.at-p.at)<40){p.next++;return t}
}
