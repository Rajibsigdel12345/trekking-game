// Villagers: they stand and sit on the ground before the houses, leave the path free, come out while nobody looks,
// talk, pour tea, and are indoors at night.
//   URL=http://localhost:5174 node tests/home-test.mjs [trail ...]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??process.env.URL??'http://localhost:5173',trails=process.argv.slice(2).length?process.argv.slice(2):['ebc','langtang','classic']
for(const trail of trails){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
  const put=at=>{Object.assign(p,spot(at));walk=motion();p.next=Math.max(0,stops.findIndex(s=>s.at>at+2*scale));yaw=aim(p,stops[p.next]??stops.at(-1));hero.root.rotation.y=-yaw;energy=100;c.food=c.water=c.health=100}
  const quiet=()=>{for(const q of folk.parties){q.on=false;q.wait=1e4;for(const m of q.members){m.root.visible=false;m.body.r=0}}folk.stop()}
  const blind={position:new T.Vector3(1e6,0,0),getWorldDirection:v=>v.set(1,0,0)}
  const live=(n,o,from=blind)=>{for(let i=0;i<n;i++)locals.step(1/60,{x:p.x,s:p.s,speed:0,out:true,...o},from)}
  // Every village in turn: how each of them stands there.
  window.round=()=>{quiet();const out=[],v=new T.Vector3();for(const h of hamlets){
   const ats=h.houses.map(q=>q.at),mid=ats.sort((a,b)=>a-b)[ats.length>>1];put(clamp(mid,camps[0].at,route.finish.at));live(1,{x:p.x+1e4});live(90)
   for(const m of locals.cast)if(m.here&&m.root.visible){
    m.root.updateMatrixWorld(true);const foot=['LeftFoot','RightFoot'].map(n=>{let o;m.root.traverse(b=>{if(b.name==='mixamorig'+n)o=b});o.getWorldPosition(v);return v.y-.121*m.size-sod(v.x,-v.z)})
    out.push({at:mid|0,kind:m.kind,off:offPath(m.x,m.s),gap:walls.gap(m.x,m.s),in:blocked(m.x,m.s),up:Math.max(...foot),down:Math.min(...foot),apart:Math.min(...locals.cast.filter(q=>q!==m&&q.here).map(q=>Math.hypot(q.x-m.x,q.s-m.s)),99)})
   }}
   return {villages:hamlets.length,people:out}}
  // The camera looks at them: they may neither appear nor vanish.
  window.watched=()=>{const h=hamlets.find(h=>places_(h));put(clamp(h.houses[0].at,camps[0].at,route.finish.at));live(1,{x:p.x+1e4});live(60);const m=locals.cast.find(m=>m.here&&m.root.visible);if(!m)return null
   // From nearby: beyond 45 metres they may come out in full view.
   put(clamp(nearest(m.x,m.s,p.at).at,camps[0].at,route.finish.at));live(30)
   const seeing={position:new T.Vector3(p.x,m.root.position.y+1.6,-p.s),getWorldDirection:v=>v.set(m.x-p.x,0,-m.s+p.s).normalize()},was=m.here
   live(120,{out:false},seeing);const kept=m.here;live(120,{out:false});const gone=!m.here;live(120,{},seeing);const hidden=!m.here;live(60);return {was,kept,gone,hidden,back:m.here}}
  const places_=h=>{live(1,{x:h.x+1e4,s:h.s});put(clamp(h.houses[0].at,camps[0].at,route.finish.at));live(60);return locals.cast.some(m=>m.here&&m.root.visible)}
  window.chat=()=>{const h=hamlets.find(h=>{places_(h);return locals.cast[0].here});if(!h)return null;const m=locals.cast[0],n=spot(nearest(m.x,m.s,p.at).at);Object.assign(p,{x:m.x+Math.sin(m.yaw)*1.4,s:m.s+Math.cos(m.yaw)*1.4});c.cold=60;energy=20;quiet()
   const heard=[];let time=0;const found=locals.near(p.x,p.s)?.m.kind;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))
   while(time<40&&(folk.talk.busy||time<1)){folk.hear(1/20,false);live(3);time+=1/20;const t=$('subtitle')?.textContent||folk.talk.text;if(t&&heard.at(-1)!==t)heard.push(t)}
   return {found,lines:heard.length,first:heard[0]?.slice(0,60),cold:c.cold,energy,time:+time.toFixed(1)}}
  // Walking through the village as a player does.
  window.stroll=()=>{const h=hamlets.reduce((a,b)=>b.houses.length>a.houses.length?b:a),ats=h.houses.map(q=>q.at);put(clamp(Math.min(...ats)-6*scale,camps[0].at,route.finish.at));setRide(0);quiet();live(90);const from=p.at,to=Math.min(route.finish.at-2*scale,Math.max(...ats)+6*scale);let time=0,near=9
   while(time<150&&p.at<to){const g=spot(Math.min(nearest(p.x,p.s,p.at).at+4*scale,route.finish.at));yaw=Math.atan2(g.x-p.x,g.s-p.s);energy=100;keys={KeyW:true};update(1/60);live(1);time+=1/60;for(const m of locals.cast)if(m.here)near=Math.min(near,Math.hypot(m.x-p.x,m.s-p.s))}keys={};return {went:Math.round((p.at-from)/scale),want:Math.round((to-from)/scale),time:Math.round(time),near:+near.toFixed(2)}}
  // From village to village, always looking ahead: somebody must be there each time, and nobody may appear close by.
  window.tour=()=>{const order=[...hamlets].map(h=>({h,at:Math.min(...h.houses.map(q=>q.at))})).sort((a,b)=>a.at-b.at),out=[];locals.step(1/60,{x:p.x+1e5,s:p.s,speed:0,out:true},blind);let near=1e9,was=new Set();const eye={position:new T.Vector3(),getWorldDirection:v=>v.set(Math.sin(yaw),0,-Math.cos(yaw))}
   put(camps[0].at);const met=new Map(order.map(o=>[o.h,0]));for(let at=camps[0].at;at<route.finish.at-3*scale;at+=1.5/60*scale*4){const q=spot(at),n=spot(at+4*scale);p.x=q.x;p.s=q.s;p.at=at;yaw=Math.atan2(n.x-q.x,n.s-q.s);eye.position.set(q.x-4*Math.sin(yaw),q.y+2,-q.s+4*Math.cos(yaw));locals.step(4/60,{x:p.x,s:p.s,speed:1.5,out:true},eye)
    for(const m of locals.cast){if(m.root.visible){if(!was.has(m)&&(m.x-q.x)*Math.sin(yaw)+(m.s-q.s)*Math.cos(yaw)>0)near=Math.min(near,m.far);was.add(m);const h=hamlets.find(h=>h.houses.some(o=>Math.hypot(o.x-m.x,o.s-m.s)<12.5));if(h&&m.far<14)met.set(h,Math.max(met.get(h),1))}else was.delete(m)}}
   return {villages:order.length,met:[...met.values()].filter(Boolean).length,popped:+near.toFixed(0)}}
  window.setAnimationLoop=0;renderer.setAnimationLoop(null);window.ready=true
  `})})
  await page.goto(url+'/?play'+(trail==='classic'?'':'&trail='+trail));await page.waitForFunction(()=>window.ready,null,{timeout:60000})
  const r=await page.evaluate(()=>round());console.log(trail,r.villages,'villages,',r.people.length,'people')
  const worst=(k,f)=>+Math[f](...r.people.map(q=>q[k])).toFixed(2);console.log('  stand',{off:worst('off','min'),gap:worst('gap','min'),up:worst('up','max'),down:worst('down','min'),apart:worst('apart','min')})
  assert(r.people.length>=Math.min(3,r.villages*2),'only '+r.people.length+' people in '+r.villages+' villages')
  for(const q of r.people){const at=q.kind+' at '+q.at+': ';assert(!q.in,at+'inside something');assert(q.gap>.4,at+'in a wall, '+q.gap);assert(q.off>=2,at+'on the path, '+q.off);assert(q.up<.14&&q.down>-.14,at+'feet '+q.up+' '+q.down);assert(q.apart>2,at+'too close to another')}
  const w=await page.evaluate(()=>watched());console.log('  watched',JSON.stringify(w));assert.deepEqual(w,{was:true,kept:true,gone:true,hidden:true,back:true})
  const t=await page.evaluate(()=>chat());console.log('  talk',JSON.stringify(t));assert.equal(t.found,'Didi');assert(t.lines>=2);assert(t.cold<30&&t.energy>90,'no tea')
  const s=await page.evaluate(()=>stroll());console.log('  stroll',JSON.stringify(s));assert(s.went>s.want-3,'stopped after '+s.went+' of '+s.want+' m')
  const g=await page.evaluate(()=>tour());console.log('  tour',JSON.stringify(g));assert(g.met>=g.villages*.75,'people in only '+g.met+' of '+g.villages+' villages');assert(g.popped>38,'somebody appeared '+g.popped+' m ahead')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
console.log('Villager checks passed')
