import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,stops,route,trail,nearest,camps,point} from './game.js'
import {span,terrain} from './geography.js'
import {initial,routes,rank,reward,save,read} from './campaign.js'
import {tumble,flooded} from './stream.js'
import {wading,depth,tooDeep} from './wade.js'
import {climate,slab} from './stone.js'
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
test('steep water comes down in pools and drops, never uphill',()=>{
 const points=Array.from({length:120},(_,i)=>({x:Math.sin(i*.1),s:i*.6,y:40-i*.3,half:1})),{points:way,drops}=tumble(points)
 assert.ok(drops.length>8);assert.ok(drops.every(d=>d.fall>.2))
 for(let i=1;i<way.length;i++)assert.ok(way[i].y<=way[i-1].y+1e-6,'rises at '+i)
 const level=way.filter((q,i)=>i&&way[i-1].y-q.y<.02).length;assert.ok(level>way.length*.3,'has calm pools')
 // Down to the last pool, which the next stream or river takes over.
 assert.ok(Math.abs(way[0].y-40)<1&&way.at(-1).y<6)
})
test('water wets legs up to its surface, slows them, and they dry again',()=>{
 for(let x=-3;x<=3;x+=.4)for(let s=-3;s<=3;s+=.4)flooded(x,s,1)
 assert.ok(Math.abs(depth(0,0,.6)-.4)<1e-9);assert.equal(depth(0,0,1.2),0);assert.equal(depth(50,50,0),0)
 assert.equal(tooDeep(0,0,.6),false);assert.equal(tooDeep(0,0,0),true);assert.equal(tooDeep(0,0,.4,1),true);assert.equal(tooDeep(0,0,.4,3),false)
 const cues=[],puffs=[],w=wading({effects:{puff:(...a)=>puffs.push(a),cue:n=>cues.push(n)},floor:()=>.6})
 assert.equal(w.land(0,0,.6,0,1,1),true);assert.equal(w.land(50,50,0),false);assert.deepEqual(cues,['splash']);assert.ok(puffs.length)
 for(let i=0;i<60;i++)w.step(1/60,{x:0,s:0,y:.6,sunny:true})
 assert.ok(w.self.how>.99&&w.self.to>.4&&w.self.to<.5);assert.ok(w.drag<.9&&w.drag>.4)
 for(let i=0;i<120*30;i++)w.step(1/30,{x:50,s:50,y:0,sunny:true})
 assert.ok(w.self.how<.05);assert.equal(w.drag,1)
 // A dog that was in the water shakes itself.
 const dog={here:true,x:0,s:0,model:{size:1}}
 w.step(1/30,{x:50,s:50,y:0,pack:[dog]});assert.ok(dog.wet.how>0)
 dog.x=50;dog.s=50;for(let i=0;i<40;i++)w.step(1/30,{x:50,s:50,y:0,pack:[dog]})
 assert.ok(dog.shake>0);assert.ok(cues.includes('shake'))
})
test('stone takes after its place: moss by water and in woods, lichen and granite up high',()=>{
 const at=climate({forest:x=>x<-200?1:0,metres:y=>1500+y*10,rock:h=>h<3000?[.5,.4,.1,0]:[.1,.1,.1,.7]})
 const mean=(x0,y,s0)=>{const sum=[0,0,0],kinds=[0,0,0,0];for(let i=0;i<400;i++){const v=at(x0+i%20*1.3,y,s0+Math.floor(i/20)*1.3);kinds[Math.floor(v[0])]++;sum[0]+=v[0]%1;sum[1]+=v[1];sum[2]+=v[2]}return {moss:sum[0]/400,damp:sum[1]/400,lichen:sum[2]/400,kinds}}
 const open=mean(300,0,300),wood=mean(-400,0,300),high=mean(300,250,300)
 assert.ok(wood.moss>open.moss+.2);assert.ok(high.lichen>open.lichen+.4&&high.moss<.15);assert.ok(high.kinds[3]>180&&open.kinds[3]===0)
 for(let x=600;x<612;x+=.4)for(let s=600;s<612;s+=.4)flooded(x,s,0)
 let damp=0,moss=0;for(let i=0;i<100;i++){const v=at(601+i%10,.1,601+Math.floor(i/10));damp+=v[1]/100;moss+=v[0]%1/100}
 assert.ok(damp>.8&&moss>open.moss+.3)
 // A slab can lie where the kit's slabs lay.
 for(const seed of [37,848,1659]){const g=slab(seed);g.computeBoundingBox();const {min,max}=g.boundingBox;assert.ok(max.x>.45&&max.x<.56&&max.z<.6&&max.y<.07&&min.y>-.16);assert.ok(g.index.count/3<260);assert.ok(!g.attributes.normal.array.some(Number.isNaN))}
})
import {crisp} from './crisp.js'
test('a phone starts fairly sharp, gets finer when quick and coarser when slow, not while loading',()=>{
  globalThis.document??={hidden:false};globalThis.devicePixelRatio=3
  const run=(ratio,...parts)=>{const seen=[],c=crisp(k=>seen.push(k)),first=c.reset(ratio);let now=1000;for(const [ms,seconds] of parts)for(let t=0;t<seconds*1000;t+=ms){now+=ms;c.frame(now,ratio)}return [first,...seen]}
  assert.deepEqual(run(.65,[16.7,20]),[1.3,1.7,2.2],'a quick phone')
  assert.deepEqual(run(.65,[22,30]),[1.3],'a middling phone keeps its start')
  assert.deepEqual(run(.65,[40,30]),[1.3,1],'a slow phone steps back once')
  assert.deepEqual(run(.65,[60,4],[22,20]),[1.3],'loading does not count')
  assert.deepEqual(run(.65,[16.7,9.5],[40,1.4],[16.7,30]),[1.3,1.7,1.3],'what was too much is not tried again')
  assert.deepEqual(run(1,[16.7,20]),[1],'High is left alone')
})
import {addTrail,useTrail,pathX} from './kit/terrain.js'
test('on every trek the path runs straight on to its hanging bridges, between the pillars',async()=>{
 for(const id of ['south','north','tilicho','ebc','manaslu','phoksundo','langtang']){
  if(!['south','north','tilicho'].includes(id))addTrail(id,()=>import('./trails/'+id+'.js'))
  const {BRIDGES}=await useTrail(id);assert.ok(BRIDGES.length,id)
  for(const b of BRIDGES)for(const t of [-6,-4,-2,0,b.length/4,b.length/2,b.length,b.length+2,b.length+4])assert.ok(Math.abs(pathX(b.t0+t)-pathX(b.t0+b.length/2))<.3,id+' bridge '+b.t0+' at '+t)
 }
})
