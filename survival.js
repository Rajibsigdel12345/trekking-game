export const weather=['Clear','Cloudy','Fog','Strong wind','Rain','Heavy rain','Snow','Blizzard']
export const cap=n=>Math.min(100,Math.max(0,n))
export function condition(start){
 return {health:100,water:100,food:100,cold:0,fatigue:0,strain:0,adapted:start,clock:8}
}
// The times of day a player can choose.
export const hours={Morning:8,Day:12,Evening:17,Night:21}
// sky: the weather and hour the player chose. Snow needs frost, however low the trail is.
export function tick(c,dt,h,pace,jacket,sky={w:0,hour:8}){
 c.clock=sky.hour
 const w=sky.w,night=c.clock>18||c.clock<6
 const mild=24-(h-1780)*.007-w*1.5-(night?9:0),temp=w>5?Math.min(mild,w>6?-6:-2):mild
 c.water=cap(c.water-dt*(.038+.033*pace+Math.max(0,temp-20)*.003))
 c.food=cap(c.food-dt*(.028+.021*pace))
 c.fatigue=cap(c.fatigue+dt*(.012+.026*pace))
 c.cold=cap(c.cold+dt*((3-temp-6*jacket)*.008))
 const excess=Math.max(0,h-Math.max(2900,c.adapted)-240)
 c.strain=cap(c.strain+dt*(excess?(excess/1800)*(1+pace*.4+c.fatigue/150):-.26))
 if(c.strain>90||c.cold>90||!c.water||!c.food)c.health=cap(c.health-dt*.55)
 return {w,temp,night}
}
export function rest(c,h){
 c.fatigue=cap(c.fatigue-42);c.cold=cap(c.cold-50)
 c.adapted=Math.max(c.adapted,h);c.strain=cap(c.strain-60)
 c.water=cap(c.water-5);c.food=cap(c.food-4)
}
export const tiers=['Basic','Standard','Advanced','Professional','Expedition']
export const slots=['Boots','Jacket','Climbing kit']
export function price(u,i){return [90,120,150][i]*(u.gear[i]+1)}
export function purchase(u,i,repair=false){
 const cost=repair?20:price(u,i)
 if(u.credits<cost||(!repair&&u.gear[i]>=4)||repair&&u.wear[i]===100)return false
 u.credits-=cost;u.wear[i]=100
 if(!repair)u.gear[i]++
 return true
}

