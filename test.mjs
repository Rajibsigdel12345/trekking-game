import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,path,stops,route} from './game.js'
for(const b of [0,1])test('Cedar branch '+b,()=>{
 const p=fresh()
 for(let s=0;s<=1200;s++)advance(p,path(s,b),s)
 assert.equal(p.next,3)
 assert.ok(p.gain>160)
 assert.equal(advance(p,path(1200),1200),undefined)
 assert.equal(fresh().next,0)
})
test('Order and duplicate protection',()=>{
 const p=fresh()
 for(const i of [2,1,0,0])advance(p,path(stops[i].at),stops[i].at)
 assert.equal(p.next,1)
})
import {initial,routes,locks,rank,reward,save,read} from './campaign.js'
test('campaign requirements, rewards, recovery',()=>{
 const u=initial()
 assert.ok(locks(u,8).length)
 u.gear=[0,2,2]
 routes.forEach((r,id)=>{
 assert.deepEqual(locks(u,id),[])
 const run={token:id,distance:1300,gain:250,time:520}
 assert.equal(reward(u,id,run).xp,r.xp)
 assert.equal(reward(u,id,run),undefined)
 })
 assert.equal(rank(u),9)
 assert.equal(u.xp,27500)
 const store={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
 save(store,u);save(store,u);store.trek='broken'
 assert.equal(read(store).xp,27500)
})
import {condition,tick,rest,purchase} from './survival.js'
test('staged climb limits altitude strain and rest improves recovery',()=>{
 const a=condition(4000),b={...a}
 rest(b,4350)
 for(let i=0;i<200;i++){tick(a,1,4600,2,0);tick(b,1,4600,2,0)}
 assert.ok(a.strain>b.strain&&a.fatigue>0&&a.water<100)
 rest(a,4600)
 assert.equal(a.fatigue,0)
})
test('upgrade, wear, insufficient credits and repair',()=>{
 const u=initial()
 assert.equal(purchase(u,1),false)
 u.credits=150
 assert.equal(purchase(u,1),true)
 u.wear[1]=45
 assert.equal(purchase(u,1,true),true)
 assert.equal(u.credits,10)
 assert.equal(u.wear[1],100)
})

import {motion,steer,gait} from './locomotion.js'
test('inertia, pivot braking and settling both feet',()=>{
 const m=motion(),p={x:0,s:0},dt=1/90
 let yaw=0
 function frame(angle,target){
  yaw=steer(m,dt,yaw,angle,target)
  p.x+=m.x*dt;p.s+=m.s*dt
  gait(m,dt,p,yaw,m.x*dt,m.s*dt,true,()=>0)
  assert.ok(Number.isFinite(m.height))
 }
 frame(0,6)
 assert.ok(m.s>0&&m.s<1)
 for(let i=0;i<100;i++)frame(0,6)
 assert.ok(m.s>5.9&&m.fov>2)
 frame(Math.PI,6)
 assert.ok(m.s>0&&yaw>0&&yaw<.1)
 for(let i=0;i<100;i++)frame(Math.PI,6)
 assert.ok(m.s< -5.8&&Math.abs(yaw-Math.PI)<.01)
 frame(0,0)
 assert.ok(m.s<0&&m.shift<0)
 for(let i=0;i<180;i++)frame(0,0)
 assert.equal(m.s,0)
 assert.equal(m.phase%1,0)
 for(const k of [-1,1]){
  assert.equal(m.feet[k].y,0)
  assert.ok(Math.abs(m.feet[k].reach)<.05)
 }
})
test('uphill shortens steps and stance stays fixed in world space',()=>{
 const flat=motion(),hill=motion()
 for(let i=0;i<100;i++){
  const p={x:0,s:i*.015}
  const prev=hill.phase
  const k=Math.floor(prev)%2?1:-1
  const planted=hill.feet[k]?.s
  gait(hill,.01,p,0,0,.015,false,(_,s)=>.3*s)
  gait(flat,.01,p,0,0,.015,false,()=>0)
  if(i&&Math.floor(prev)===Math.floor(hill.phase)){
   assert.equal(hill.feet[k].s,planted)
   assert.ok(Math.abs(hill.feet[k].y-.3*planted)<1e-6)
  }
 }
 assert.ok(hill.phase>flat.phase)
})
