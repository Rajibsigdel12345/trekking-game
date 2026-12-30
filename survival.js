export const weather=['Clear','Cloudy','Fog','Strong wind','Rain','Heavy rain','Snow','Blizzard']
export const cap=n=>Math.min(100,Math.max(0,n))
export function condition(start){
 return {health:100,water:100,food:100,cold:0,fatigue:0,strain:0,adapted:start,clock:7,seed:Math.floor(Math.random()*10000)}
}
export function forecast(c,height){
 if(height<2000&&c.clock<7.5)return 0; const i=Math.floor(c.clock*2)
 const w=Math.floor(Math.abs(Math.sin((i+c.seed)*9.76))*6)
 return height>3600&&w>3?w+2:w
}
export function tick(c,dt,h,pace,jacket){
 c.clock+=dt/360
 const w=forecast(c,h),night=c.clock%24>18||c.clock%24<6
 const temp=24-(h-1780)*.007-w*1.5-(night?9:0)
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
 c.clock+=1;c.fatigue=cap(c.fatigue-42);c.cold=cap(c.cold-50)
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

