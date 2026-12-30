import {camps,length} from './geography.js'
export const ranks=['Beginner','Explorer','Trekker','Experienced Trekker','Mountain Explorer','Expedition Member','Mountaineer','Advanced Mountaineer','Expert','Himalayan Legend']
export const levels=[0,700,1500,3300,4300,6100,15000,18500,22500,27500]
export const routes=[{id:0,name:'Annapurna Base Camp',start:camps[0].h,end:camps.at(-1).h,
 distanceMeters:length,xp:1800,credits:300,checkpoints:camps.slice(1,-1),finish:camps.at(-1)}]
export const initial=()=>({xp:0,credits:0,clears:routes.map(()=>0),reputation:0,gear:[0,0,0],wear:[100,100,100],food:2,water:1,active:0,history:[]})
export function rank(user){
 return levels.filter(x=>user.xp>=x).length-1
}
export function locks(user,id){return routes[id]?[]:['Unavailable']}
export function reward(user,id,run,r=routes[id],clears=user.clears){
 if(user.history.some(h=>h.token===run.token))return
 const n=clears[id]??0
 clears[id]=n+1
 const xp=Math.round(r.xp*([1,.25][n]??0)),credits=Math.round(r.credits*(n?.4:1))
 user.xp+=xp;user.credits+=credits
 if(!n)user.reputation+=10
 const entry={token:run.token,name:r.name,xp,credits,meters:Math.round(run.distance),gain:Math.round(run.gain),seconds:Math.round(run.time)}
 user.history.push(entry)
 return entry
}
export function read(store){
 for(const k of ['trek','trekBackup']){
  try{
   const u=JSON.parse(store.getItem(k))
   if(u?.clears?.length===11){
    // Carry inventory and achievements forward without resuming fictional coordinates.
    u.active=0;u.clears=[0];delete u.run
   }
   if(u&&routes[u.active]&&[u.xp,u.credits,u.food,u.water,u.reputation].every(n=>Number.isFinite(n)&&n>=0)&&Array.isArray(u.history)&&u.clears.length===routes.length&&u.clears.every(n=>Number.isInteger(n)&&n>=0)&&[u.gear,u.wear].every((a,i)=>a.length===3&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=(i?100:4))))return u
  }catch{}
 }
 return initial()
}
export function save(store,u){
 const old=store.getItem('trek')
 if(old)store.setItem('trekBackup',old)
 store.setItem('trek',JSON.stringify(u))
}
