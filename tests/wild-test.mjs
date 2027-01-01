// Wild animals: danphe and choughs peck, take off and come back; blue sheep keep their distance; binoculars name them.
//   TREK_URL=http://localhost:5174 node tests/wild-test.mjs [trail ...]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173',trails=process.argv.slice(2).length?process.argv.slice(2):['ebc','south','manaslu','classic']
const kinds=new Set
for(const trail of trails){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
  const put=(at,side=0)=>{Object.assign(p,spot(at));if(side){const q=abreast(at,side);p.x=q.x;p.s=q.s}walk=motion()}
  const quiet=()=>{for(const q of folk.parties){q.on=false;q.wait=1e4;for(const m of q.members){m.root.visible=false;m.body.r=0}}}
  const live=(seconds,o,each)=>{for(let t=0;t<seconds;t+=1/60){wild.step(1/60,o);naur.step(1/60,o);each?.(t)}}
  const from=(q,d,more={})=>({x:q.x+d,s:q.s,at:q.at,way:1,speed:0,moves:false,...more})
  window.count=()=>({goat,danphe:nests.filter(n=>n.kind==='danphe').length,chough:nests.filter(n=>n.kind==='chough').length,naur:ledges.length,high:camps.map(c=>Math.round(heightAt(c.at)))})
  window.birds=kind=>{
   const q=nests.find(n=>n.kind===kind);put(q.at);quiet();wild.step(1/60,from(q,300));live(6,from(q,26))
   const here=wild.birds.length,own=wild.birds.slice();let off=0;for(const b of own)off=Math.max(off,Math.abs(b.y-sod(b.x,b.s)))
   const still=own.every(b=>b.mode!=='fly');wild.events.length=0
   let up=0,flushed=0,called=0;const flew=new Set,seen=()=>{for(const b of wild.birds)if(b.mode==='fly')flew.add(b);for(const e of wild.events.splice(0))e.type==='flush'?flushed++:called++;for(const b of wild.birds)up=Math.max(up,b.y-sod(b.x,b.s))}
   for(const b of own){live(.6,{...from(q,0),x:b.x+1.2,s:b.s,speed:1.5,moves:true},seen)}
   live(2,{...from(q,3),speed:1.5,moves:true},seen);const flown=flew.size
   live(16,from(q,24),seen);const after=wild.birds.length,landed=wild.birds.every(b=>b.mode!=='fly'&&Math.abs(b.y-sod(b.x,b.s))<.12)
   live(.1,from(q,300));live(1,from(q,26));const back=wild.birds.length
   live(.1,from(q,300));live(1,from(q,26,{night:true}));const night=wild.birds.length;live(1,from(q,26));const morning=wild.birds.length;live(.1,from(q,300))
   return {here,still,off:+off.toFixed(3),flushed,flown,up:+up.toFixed(1),after,landed,back,night,morning}
  }
  window.sheep=()=>{
   const q=ledges[0];put(q.at);quiet();live(4,from(q,45));const own=naur.bodies.slice(),n=own.length;let slip=0,low=9,high=-9,near=99
   const was=own.map(b=>({x:b.x,s:b.s})),o=from(q,0,{speed:1.5,moves:true});o.x=own[0].x+9;o.s=own[0].s
   let feet=null;live(9,o,()=>{own.forEach((b,i)=>{b.feet?.forEach((f,j)=>{const w=feet?.[i]?.[j];if(w&&!w.air&&!f.air)slip=Math.max(slip,Math.hypot(f.x-w.x,f.s-w.s));if(!f.air){const g=f.y-sod(f.x,f.s);low=Math.min(low,g);high=Math.max(high,g)}})});feet=own.map(b=>b.feet?.map(f=>({...f})))})
   for(const b of own)near=Math.min(near,Math.hypot(b.x-o.x,b.s-o.s))
   // Somebody far away with binoculars sees them on the ground too, also after they have wandered up and down the slope.
   let hang=0;live(45,from(q,66),()=>{for(const b of naur.bodies)hang=Math.max(hang,Math.abs(b.y-sod(b.x,b.s)))})
   // The height they stand on is really that of the ground one sees: look down at it.
   const earth=[],ray=new T.Raycaster();scene.updateMatrixWorld(true);scene.traverse(m=>{if(m.isMesh&&m.geometry.attributes.wb)earth.push(m)});let miss=0,looked=0
   for(const b of naur.bodies){ray.set(new T.Vector3(b.x,b.y+25,-b.s),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(earth,false)[0];if(hit){looked++;miss=Math.max(miss,Math.abs(hit.point.y-sod(b.x,b.s)))}}
   return {n,moved:own.map((b,i)=>+Math.hypot(b.x-was[i].x,b.s-was[i].s).toFixed(1)),near:+near.toFixed(1),slip:+slip.toFixed(3),low:+low.toFixed(3),high:+high.toFixed(3),hang:+hang.toFixed(2),looked,miss:+miss.toFixed(2)}
  }
  window.spy=()=>{
   const q=ledges[0];put(q.at);quiet();live(3,from(q,45));const xp=user.xp;user.spotted=[];glass.open()
   const b=naur.bodies[0],eye=new T.Vector3(b.x+16,floor(b.x+16,b.s)+6,-b.s),d=new T.Vector3(b.x,b.y+.8,-b.s).sub(eye).normalize()
   // From a little above, so that no bush hides it.
   for(let i=0;i<40;i++){camera.position.copy(eye);glass.look(camera,Math.atan2(d.x,-d.z),-Math.asin(d.y),.05,true)}
   const text=document.querySelector('#glass p').textContent;glass.close();return {text,spotted:user.spotted,xp:user.xp-xp}
  }
  window.cost=()=>{const t=performance.now();let n=0;for(let i=0;i<600;i++)live(1/60,from(nests[0]??ledges[0],20));return +((performance.now()-t)/600).toFixed(3)}
  for(const s of scout);window.requestAnimationFrame=()=>{};window.ready=true`})})
  await page.goto(url+'/?play&trail='+trail,{timeout:90000});await page.waitForFunction(()=>window.ready,null,{timeout:90000,polling:300}).catch(e=>{throw errors.length?Error(errors.join('; ')):e})
  const n=await page.evaluate(()=>count());console.log(trail,JSON.stringify(n))
  // Danphe need a forest close by; Tilicho has only bare high slopes.
  if(trail!=='tilicho')assert(n.danphe>0,'danphe live on '+trail)
  for(const kind of ['danphe','chough'])if(n[kind]){
   kinds.add(kind);const r=await page.evaluate(k=>birds(k),kind);console.log(' ',kind,JSON.stringify(r))
   assert(r.here>=2,'some '+kind+' are there');assert(r.still,'nobody near: they stay');assert(r.off<.1,'on the ground')
   assert(r.flown>=r.here-1&&r.flushed>=r.here-1,'they fly up');assert(r.up>1.8,'well off the ground')
   if(kind==='danphe')assert.equal(r.after,0,'danphe leave');else assert(r.after===r.here&&r.landed,'choughs land again')
   assert(r.back>=2,'and are back another time');assert.equal(r.night,0,'birds sleep at night');assert(r.morning>=2,'and wake again')
  }
  if(n.naur){
   kinds.add(n.goat);const r=await page.evaluate(()=>sheep());console.log('  '+n.goat,JSON.stringify(r));assert(r.n>=3);assert(Math.max(...r.moved)>7,'they run');assert(r.near>8,'and keep away');assert(r.slip<.03);assert(r.low>-.15&&r.high<.15,'feet on the ground');assert(r.hang<.4,'far away they hang '+r.hang+' m over the ground');if(trail!=='classic'){assert(r.looked>2);assert(r.miss<.16,'their ground is '+r.miss+' m off the one that is drawn')}
   const s=await page.evaluate(()=>spy());console.log('  binoculars',JSON.stringify(s));const name=n.goat==='tahr'?'Jharal, the Himalayan tahr':'Naur, the blue sheep';assert(s.text.startsWith(name));assert(s.spotted.includes(name));assert.equal(s.xp,15)
  }
  const ms=await page.evaluate(()=>cost());console.log('  a step takes',ms,'ms');assert(ms<1.5)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
if(trails.length>3)assert.equal(kinds.size,4,'all four kinds were met')
console.log('Wildlife checks passed')
