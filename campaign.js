import cedar from './data/cedar-ridge.json' with {type:'json'}
export const ranks=['Beginner','Explorer','Trekker','Experienced Trekker','Mountain Explorer','Expedition Member','Mountaineer','Advanced Mountaineer','Expert','Himalayan Legend']
export const levels=[0,700,1500,3300,4300,6100,15000,18500,22500,27500]
export const routes=[
 ['Cedar Ridge',1780,1930,700,120,'forest'],
 ['Pine Gorge',1950,2410,800,180,'pine'],
 ['Juniper Base Camp',2440,3010,1800,300,'pine'],
 ['Stone Pass',2900,3570,1000,350,'mist'],
 ['Glacier Base Camp',3540,4140,1800,500,'ice'],
 ['Dry Valley',3890,4260,2800,600,'dry'],
 ['North Moraine',4230,4750,3000,700,'ice'],
 ['High Camp',4650,5170,3100,800,'snow'],
 ['Lantern Peak',5160,5760,3500,900,'snow'],
 ['Twin Col',5430,6090,4000,1000,'ice'],
 ['White Horizon',5900,6670,5000,1500,'snow']
].map(([name,start,end,xp,credits,zone],id)=>{
 const len=1200+id*82
 const profile=id?[[0,start],[276,start+20],[490,start+(end-start)*.25],[len*.68,start+(end-start)*.56],[len,end]]:cedar.profile
 return {...cedar,id,name,start,end,xp,credits,zone,profile,distanceMeters:len,
  checkpoints:id?[{name:id>=8?'Rope station':'River crossing',at:300},{name:'Rest camp',at:Math.round(len*.68)}]:cedar.checkpoints,
  finish:id?{at:len,name}:cedar.finish}
})
export const initial=()=>({xp:0,credits:0,clears:routes.map(()=>0),reputation:0,gear:[0,0,0],wear:[100,100,100],food:2,water:1,active:0,history:[]})
export function rank(user){
 const n=user.clears.findIndex(v=>!v)
 return Math.min(n<0?9:n>7?n-2:Math.min(n,5),levels.filter(x=>user.xp>=x).length-1)
}
export function locks(user,id){
 const required=id>7?id-2:Math.min(id,5),missing=[]
 if(rank(user)<required)missing.push('Rank '+(required+1)+' · '+user.xp+' / '+levels[required]+' XP')
 for(let i=0;i<id;i++)if(!user.clears[i])missing.push(routes[i].name)
 if(id>=8){
  if(user.gear[2]<2||user.wear[2]<20)missing.push('Advanced climbing kit')
  if(user.gear[1]<2||user.wear[1]<20)missing.push('Advanced jacket')
 }
 return missing
}
export function reward(user,id,run){
 if(user.history.some(h=>h.token===run.token))return
 const r=routes[id],n=user.clears[id]++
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
