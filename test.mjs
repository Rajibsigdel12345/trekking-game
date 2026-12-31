import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,stops,route,trail,nearest,camps,point} from './game.js'
import {span,terrain} from './geography.js'
import {initial,routes,rank,reward,save,read} from './campaign.js'
test('mapped trek follows the valley and turns west into the sanctuary',()=>{
 const p=fresh(),passed=[]
 for(const t of trail){
  const stop=advance(p,t.x,t.s)
  if(stop)passed.push(stop.name)
 }
 assert.deepEqual(passed,['Jhinu Danda','Chhomrong','Sinuwa','Bamboo','Dovan','Himalaya','Deurali','Machhapuchhre Base Camp','Annapurna Base Camp'])
 assert.ok(route.distanceMeters>24700&&route.distanceMeters<24900)
 assert.ok(p.gain>2650&&p.gain<4500)
 assert.ok(stops.at(-1).x<stops.at(-2).x)
 assert.equal(point(route.finish.at).h,4130)
 for(const t of camps)assert.ok(Math.abs(nearest(t.x,t.s).at-t.at)<10)
 assert.equal(routes.length,1)
})
test('the trek starts at New Bridge and the long bridge hangs over its gorge',()=>{
 assert.deepEqual(camps.slice(0,3).map(c=>[c.name,c.h]),[['New Bridge',1480],['Jhinu Danda',1720],['Chhomrong',2160]])
 // Places measured from Chhomrong keep their numbers.
 assert.equal(camps[2].at,0)
 const [a,b]=span(-2500),middle=point((a+b)/2)
 assert.ok(middle.h-terrain(middle.x,middle.s)>40)
 for(let at=a;at<b;at+=8)assert.ok(Math.abs(point(at+8).h-point(at).h)<3)
 for(let i=1;i<trail.length;i++)assert.ok(trail[i].at>trail[i-1].at)
})
test('out of order visits and off-trail movement do not advance the trek',()=>{
 const p=fresh()
 advance(p,stops[1].x,stops[1].s)
 assert.equal(p.next,0)
 advance(p,5000,5000)
 assert.equal(p.at,camps[0].at)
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

import {riding,place,drive,roll,knock} from './riding.js'
import {gait as paces,plant} from './gaits.js'
test('rides build speed, coast to a stop, turn within their grip and stay on their springs',()=>{
 const dt=1/90,ground=(x,s)=>.05*Math.sin(s*1.7)+.03*Math.sin(x*2.3)
 for(const [kind,target] of [[1,4.6],[2,5.7],[3,8]]){
  const r=riding();let x=0,s=0,yaw=0
  const go=(n,angle,speed)=>{for(let i=0;i<n;i++){
   place(r,kind,x,s,yaw,ground);const was=yaw;yaw=drive(r,dt,kind,yaw,angle,speed)
   assert.ok(Math.abs(yaw-was)/dt<4.3,'turn rate')
   assert.ok(Math.abs(yaw-was)/dt*r.v<25,'sideways grip')
   x+=Math.sin(yaw)*r.v*dt;s+=Math.cos(yaw)*r.v*dt;roll(r,dt,kind,x,s,yaw,r.v*dt,ground)
   assert.ok(Number.isFinite(r.height)&&Math.abs(r.height-ground(x,s))<.5,'height')
   for(const c of r.corner)assert.ok(c.sag>-.06&&c.sag<.2,'spring travel '+c.sag)
  }}
  go(9,0,target);assert.ok(r.v<target*.4,'no instant speed')
  go(540,0,target);assert.ok(Math.abs(r.v-target)<.05)
  go(20,0,0);assert.ok(r.v>0,'rolls on when you let go')
  go(700,0,0);assert.equal(r.v,0)
  go(200,0,target);const fast=r.v;knock(r);assert.ok(r.v<fast*.3)
  go(400,2,target);assert.ok(Math.abs(yaw-2)<.02,'comes round to the new heading')
 }
})
test('planted feet do not slide in any pace',()=>{
 const spec={size:1,feet:[{x:-.15,z:-.47},{x:.15,z:-.47},{x:-.16,z:.74},{x:.16,z:.74}],beats:[[0,.5,.75,.25],[0,.5,.5,0],[0,.27,.7,0]],duty:[.62,.43,.34],trot:[2.1,2.9],run:[5.9,7.2],stride:v=>1.05+.42*v,lift:[.07,.08,.06],slack:.09,slow:.55}
 for(const v of [1.4,3.4,8]){
  const d={x:0,s:0,yaw:0,v,turn:0,trot:0,run:0,go:0,phase:0},dt=1/90;let steps=0
  plant(d,spec,()=>0)
  for(let i=0;i<900;i++){
   d.s+=v*dt;const before=d.feet.map(f=>({...f}));paces(d,spec,dt,()=>0,()=>steps++)
   d.feet.forEach((f,k)=>{if(!f.air&&!before[k].air){assert.equal(f.s,before[k].s);assert.equal(f.y,0)}assert.ok(f.y>=0)})
   if(i>200)d.feet.forEach((f,k)=>assert.ok(Math.abs(f.s-d.s+spec.feet[k].z)<1.6,'foot stays near its shoulder'))
  }
  assert.ok(steps>20)
 }
})
