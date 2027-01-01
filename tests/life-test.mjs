// Sitting, drinking, dogs, footprints, puddles of weather and bumping into things.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
async function open(trail){
 const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
  const print=(x,s)=>{const t=prints.target(),n=t.width,k=prints.span(),at=v=>((v/k%1+1)%1)*n,o=new Uint16Array(4*81);renderer.readRenderTargetPixels(t,Math.min(n-9,Math.max(0,Math.round(at(x))-4)),Math.min(n-9,Math.max(0,Math.round(at(-s))-4)),9,9,o);let low=0;for(let i=0;i<81;i++)low=Math.min(low,T.DataUtils.fromHalfFloat(o[i*4]));return low}
  window.L={
   go:at=>{Object.assign(p,spot(at));walk=motion();const n=stops.find(q=>q.at>at+2)??route.finish;yaw=aim(p,n);hero.root.rotation.y=-yaw;p.next=Math.max(0,stops.indexOf(n))},
   run:(n,k={},turn=0)=>{for(let i=0;i<n;i++){keys=k;if(k.KeyW)yaw=aim(p,stops.find(q=>q.at>p.at+3)??route.finish)+turn;update(1/90);if(i%2)render()}keys={}},
   state:()=>({x:p.x,s:p.s,at:p.at,v:travelSpeed,down:moment.down,drinking:moment.drinking,water:c.water,bottles:user.water,energy,friends:p.friends??0,phase:walk.phase,
    dogs:dogs.pack.map(d=>({here:d.here,met:d.met,far:Math.hypot(d.x-p.x,d.s-p.s),feet:d.feet?.filter(f=>!f.air).map(f=>Math.abs(f.y-footing(f.x,f.s))),stuck:walls.gap(d.x,d.s)<.1})),gap:walls.gap(p.x,p.s)}),
   set:o=>{if('water' in o)c.water=o.water;if('bottles' in o)user.water=o.bottles;if('energy' in o)energy=o.energy},
   print,feet:()=>[walk.feet[-1],walk.feet[1]].map(f=>({x:f.x+.06*Math.sin(f.yaw),s:f.s+.06*Math.cos(f.yaw)})),
   snow:(x,s)=>snowAt(x,s),
   tree:i=>obstacles.map(o=>({x:o.x,s:o.s,r:o.r,d:Math.abs(o.x-nearest(o.x,o.s).x)})).filter(o=>o.r>.25&&o.r<1.2&&nearest(o.x,o.s).distance<9&&nearest(o.x,o.s).distance>3)[i],
   put:(x,s,a)=>{const n=nearest(x,s);p.x=x;p.s=s;p.at=n.at;walk=motion();yaw=a;hero.root.rotation.y=-a},
   push:(n,a)=>{let worst=0;for(let i=0;i<n;i++){yaw=a;keys={KeyW:true};update(1/90);if(walls.gap(p.x,p.s)<.24)worst++}keys={};return worst},
   // Walk or ride at every wall, post, rock and house beside a stretch of trail. Returns how often a body got inside.
   bump:(from,to,step,kind=0)=>{let tried=0,inside=0,deepest=1;const was=ride;setRide(kind);const parts=bodies[kind];for(let at=from;at<to;at+=step)for(const turn of [1.57,-1.57,.7,-.7]){
     const q=spot(at),z=spot(at+2),a=Math.atan2(z.x-q.x,z.s-q.s)+turn;Object.assign(p,{x:q.x,s:q.s,at:q.at});walk=motion();machine=riding();yaw=a;hero.root.rotation.y=-a;keys={KeyW:true,ShiftLeft:true}
     for(let k=0;k<4;k++)updateForest(p.x,p.s,1)
     walls.scan();for(let i=0;i<230;i++){update(1/90);const f=-hero.root.rotation.y,g=Math.min(...parts.map(([o,r])=>walls.gap(p.x+Math.sin(f)*o,p.s+Math.cos(f)*o)-r));deepest=Math.min(deepest,g)
      // The middle of the body is what must never be inside something.
      if(walls.gap(p.x,p.s)<.05)inside++}tried++}
    keys={};setRide(was);return {tried,inside,deepest}},
   weather:(w,seconds,temp=-3,height=4100)=>{for(let i=0;i<seconds*4;i++)updateSnow(w,.25,temp,height);return [lying.value,snowfall.value]},
   camp:i=>visitCamp(camps.at(i)),dogsNear:()=>dogs.pack.map(d=>Math.hypot(d.x-p.x,d.s-p.s))
  };window.requestAnimationFrame=()=>{}`})})
 await page.goto(url+'/?play&trail='+trail,{timeout:80000});await page.waitForFunction(()=>!!window.L,null,{timeout:80000})
 return {page,errors,L:(name,...a)=>page.evaluate(([n,a])=>window.L[n](...a),[name,a])}
}
try{
 const one=(async()=>{
  const {page,errors,L}=await open('classic')
  // X sits down, W stands up again.
  await L('go',300);await L('set',{energy:50});await page.keyboard.press('x');await L('run',220)
  let s=await L('state');assert.ok(s.down>.98,'sits');assert.ok(s.energy>56,'rests')
  await L('run',120,{KeyW:true});s=await L('state');assert.ok(s.down<.02&&s.v>.5,'stands up and walks')
  console.log('pass sit and stand')
  // Q drinks a bottle, once.
  await L('run',90);await L('set',{water:30,bottles:2});await page.keyboard.press('q');await L('run',40)
  s=await L('state');assert.ok(s.drinking&&s.water<31&&s.bottles===2,'not before the bottle is up')
  await L('run',360);s=await L('state');assert.ok(!s.drinking);assert.equal(s.bottles,1);assert.ok(s.water>75&&s.water<=80)
  await L('set',{water:30,bottles:0});await page.keyboard.press('q');await L('run',60);assert.ok((await L('state')).water<31,'no water from nothing')
  console.log('pass drinking')
  // Walking into a tree: never inside it, and round it rather than stuck.
  // Straight at the trunk some still wedge, so most of a dozen must be passed.
  let past=0
  for(let i=0;i<12;i++){
   const o=await L('tree',i*9);await L('put',o.x-2.2,o.s-.12,Math.PI/2)
   assert.equal(await L('push',500,Math.PI/2),0,'never inside');s=await L('state')
   assert.ok(s.gap>=.24);if(s.x>o.x-o.r)past++
  }
  assert.ok(past>=9,'slides past '+past+' of 12')
  console.log('pass sliding round a tree')
  // Village walls, houses, signs and posts stop walkers and riders.
  for(const [kind,name] of [[0,'on foot'],[2,'bicycle']]){const r=await L('bump',60,1000,kind?47:31,kind);assert.equal(r.inside,0,name+' got into something');console.log('pass solid things,',name,r.tried,'tries, deepest',r.deepest.toFixed(2))}
  // A dog waits ahead of the start, joins and keeps up without going through things.
  await L('go',-3888);let worst=0,stuck=0
  for(let i=0;i<14;i++){await L('run',180,{KeyW:true});s=await L('state');const d=s.dogs[0];if(d.met){worst=Math.max(worst,d.far);stuck+=d.stuck;for(const f of d.feet)assert.ok(f<.12,'paw off the ground by '+f)}}
  assert.ok(s.friends>=1&&s.dogs[0].met,'a dog joins');assert.ok(worst<14,'keeps up: '+worst);assert.equal(stuck,0)
  await L('run',300);s=await L('state');assert.ok(s.dogs[0].far<7,'comes to the trekker who stops')
  // Jumping ahead on the map does not leave the dogs behind.
  await L('camp',-1);await L('run',700);for(const d of await L('dogsNear'))assert.ok(d<12,'dog follows to another camp: '+d)
  await page.keyboard.press('z');await L('run',200);console.log('pass dog joins and follows, at most',worst.toFixed(1),'away')
  assert.deepEqual(errors,[])
 })()
 const two=(async()=>{
  const {errors,L}=await open('tilicho')
  // Boots leave their print in snow, and only where they stood.
  await L('go',1060);await L('run',200,{KeyW:true});await L('run',60)
  const feet=await L('feet'),snow=await L('snow',feet[0].x,feet[0].s);assert.ok(snow>.5,'snow here')
  for(const f of feet)assert.ok(await L('print',f.x,f.s)<-.5,'boot print')
  const s=await L('state');assert.ok(await L('print',s.x+4.1,s.s)>-.05,'untouched snow stays smooth')
  console.log('pass boot prints in snow')
  // Prints are still there after walking away and coming back.
  await L('go',1160);await L('run',4);await L('go',1060);await L('run',4)
  assert.ok(await L('print',feet[0].x,feet[0].s)<-.4,'print kept');console.log('pass prints are kept')
  // Snow gathers, stays under cloud, and boots print it where the ground was bare. A clear sky takes it as fast as it came.
  await L('go',620);await L('run',20);let [lies,shows]=await L('weather',6,8);assert.ok(shows>.08&&shows<.6,'builds up slowly: '+shows)
  ;[lies]=await L('weather',6,60);assert.ok(lies>.95);[lies,shows]=await L('weather',1,600,3);assert.ok(shows>.85,'still there ten minutes later: '+shows)
  await L('run',160,{KeyW:true});await L('run',50);for(const f of await L('feet')){assert.ok(await L('snow',f.x,f.s)>.7);assert.ok(await L('print',f.x,f.s)<-.5,'print in fresh snow')}
  ;[lies]=await L('weather',5,120,6);assert.ok(lies<.05,'rain washes it away')
  ;[lies]=await L('weather',6,60);assert.ok(lies>.95);[lies,shows]=await L('weather',0,20,-3);assert.ok(lies===0&&shows<.05,'gone twenty seconds after the sky clears: '+shows)
  console.log('pass snow builds up, stays, takes prints and melts in the sun')
  assert.deepEqual(errors,[])
 })()
 await Promise.all([one,two]);console.log('Life checks passed')
}finally{await browser.close()}
