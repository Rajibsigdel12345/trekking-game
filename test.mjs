import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,stops,route,trail,nearest,camps,point} from './game.js'
import {initial,routes,rank,reward,save,read} from './campaign.js'
test('mapped trek follows the valley and turns west into the sanctuary',()=>{
 const p=fresh(),passed=[]
 for(const t of trail){
  const stop=advance(p,t.x,t.s)
  if(stop)passed.push(stop.name)
 }
 assert.deepEqual(passed,['Sinuwa','Bamboo','Dovan','Himalaya','Deurali','Machhapuchhre Base Camp','Annapurna Base Camp'])
 assert.ok(route.distanceMeters>20900&&route.distanceMeters<21000)
 assert.ok(p.gain>1970&&p.gain<3500)
 assert.ok(stops.at(-1).x<stops.at(-2).x)
 assert.equal(point(route.distanceMeters).h,4130)
 for(const t of camps)assert.ok(Math.abs(nearest(t.x,t.s).at-t.at)<10)
 assert.equal(routes.length,1)
})
test('out of order visits and off-trail movement do not advance the trek',()=>{
 const p=fresh()
 advance(p,stops[1].x,stops[1].s)
 assert.equal(p.next,0)
 advance(p,5000,5000)
 assert.equal(p.at,0)
})
test('rewards, save recovery and fictional trail migration',()=>{
 const u=initial()
 const run={token:1,distance:20000,gain:2500,time:520}
 assert.equal(reward(u,0,run).xp,route.xp)
 assert.equal(reward(u,0,run),undefined)
 assert.equal(rank(u),2)
 const store={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
 save(store,u);save(store,u);store.trek='broken'
 assert.equal(read(store).xp,route.xp)
 store.trek=JSON.stringify({...u,active:4,clears:Array(11).fill(1),run})
 const migrated=read(store)
 assert.equal(migrated.xp,route.xp)
 assert.equal(migrated.run,undefined)
 assert.deepEqual(migrated.clears,[0])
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
