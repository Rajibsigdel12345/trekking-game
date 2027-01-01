// Weather and time chosen by the player, the trekker's own sounds, and the people on the trail.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const low=JSON.stringify({xp:0,credits:0,clears:[0],reputation:0,gear:[0,0,0],wear:[100,100,100],food:2,water:1,active:0,history:[],quality:[.65,false]})
async function open(trail,options={viewport:{width:1366,height:768}}){
 const context=await browser.newContext(options),page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
 await page.addInitScript(u=>{if(!localStorage.trek)localStorage.trek=u},low)
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
  const sounds=[],cued=effects.cue;effects.cue=(n,o={})=>{sounds.push([n,o.effort??0]);return cued(n,o)}
  const text=()=>{const t=$('talk');return t.hidden?null:[t.children[0].textContent,t.children[1].textContent,t.children[2].textContent]}
  // Seconds of play without drawing. Returns every line that was said.
  const live=(seconds,k={},each)=>{const said=[];for(let i=0;i<seconds*20;i++){keys=k;if(k.KeyW)yaw=aim(p,stops.find(q=>q.at>p.at+2)??route.finish)+(k.back?Math.PI:0);for(let j=0;j<3;j++)update(1/60);hero.root.position.set(p.x,floor(p.x,p.s),-p.s);stepDogs();folk.hear(.05,false);c.water=c.food=100;c.cold=c.fatigue=c.strain=0;energy=100;const q=text();if(q&&(!said.length||said.at(-1)[1]!==q[1]))said.push(q);if(each?.(i))break}keys={};return said}
  const people=()=>folk.parties.map(q=>({kind:q.kind,on:q.on,mode:q.mode,way:q.way,here:q.here,ahead:(q.at-p.at)/scale,gaps:q.members.map(m=>walls.gap(m.x,m.s)),off:q.members.map(m=>nearest(m.x,m.s).distance),foot:q.members.map(m=>!m.m.feet[1]?0:Math.min(...[-1,1].map(k=>Math.abs(m.m.feet[k].y-soft(m.m.feet[k].x,m.m.feet[k].s)))))}))
  const only=(i,ahead,way,mode)=>{folk.talk.stop();folk.parties.forEach((q,n)=>{q.on=false;q.wait=1e9;q.met=-1e9;q.story=false;q.members.forEach(m=>{m.root.visible=false;m.body.r=0})});if(i!==null)folk.place(folk.parties[i],p.at+ahead*scale,way,mode)}
  const pair=(i,ahead,way)=>folk.place(folk.parties[i],p.at+ahead*scale,way)
  window.L={live,people,only,pair,text,sounds:()=>sounds.splice(0),
   go:at=>{Object.assign(p,spot(at));walk=motion();yaw=aim(p,stops.find(q=>q.at>at+2)??route.finish);hero.root.rotation.y=-yaw;p.next=Math.max(0,stops.findIndex(q=>q.at>at))},
   sky:()=>({w:air.w,time:mood.time,night:air.night,temp:air.temp,status:$('status').textContent,open:!$('sky').hidden,saved:JSON.parse(localStorage.trek).weather}),
   key:code=>onkeydown({code,repeat:false,preventDefault(){}}),at:()=>p.at,ride:setRide,done:()=>{p.next=stops.length},snow:()=>lying.value}`})})
 await page.goto(url+'/?play&trail='+trail);await page.waitForFunction(()=>document.querySelector('#height')?.textContent&&window.L,null,{timeout:80000})
 return {page,errors,L:(name,...a)=>page.evaluate(([n,a])=>L[n](...a),[name,a])}
}
const nepali=lines=>lines.every(([who,ne,en])=>who&&/[\u0900-\u097f]{2}/.test(ne)&&!/[\u0900-\u097f{}]/.test(en)&&en.length>3&&!/[{}]/.test(ne))
const one=(async()=>{
 const {page,errors,L}=await open('classic')
 // The logo leaves the picture free.
 const logo=await page.locator('.logo').boundingBox();assert.ok(logo.width<130&&logo.height<34&&logo.y<30,'small logo '+JSON.stringify(logo));console.log('pass small logo')
 // Nothing but the player changes the sky.
 let q=await L('sky');assert.equal(q.w,0);assert.equal(q.time,'Morning')
 await page.evaluate(()=>{L.live(400)});q=await L('sky');assert.equal(q.w,0,'still clear after seven minutes');assert.equal(q.time,'Morning')
 const met=[];for(let i=0;i<8;i++){await page.keyboard.press('t');q=await L('sky');met.push(q.w);assert.ok(q.open)}
 assert.deepEqual([...met].sort(),[0,1,2,3,4,5,6,7],'T reaches every weather');assert.equal(met[0],6);assert.equal(met[7],0)
 for(const [time,night] of [['Day',false],['Evening',false],['Night',true],['Morning',false],['Day',false]]){await page.keyboard.press('y');q=await L('sky');assert.equal(q.time,time);assert.equal(q.night,night)}
 await page.keyboard.press('2');q=await L('sky');assert.equal(q.w,6,'number keys');assert.ok(q.temp<=-2,'snow needs frost')
 await page.locator('#sky button[title="Fog"]').click();q=await L('sky');assert.equal(q.w,2);assert.equal(q.saved,2)
 await page.evaluate(()=>{L.go(9000);L.live(30,{KeyW:true})});assert.equal((await L('sky')).w,2,'stays along the way')
 await page.keyboard.press('m');await page.locator('[data-camp="7"]').dispatchEvent('click');assert.equal((await L('sky')).w,2,'and at a camp on the map')
 await page.reload();await page.waitForFunction(()=>document.querySelector('#height')?.textContent&&window.L,null,{timeout:80000})
 q=await L('sky');assert.equal(q.w,2);assert.equal(q.time,'Day');console.log('pass weather and time are the player\u2019s choice, everywhere, and saved')
 // The trekker is heard: breath by effort, a sigh, a drink, shivering.
 await L('key','KeyT');await L('key','Digit1');await page.evaluate(()=>{L.go(1500);L.only(null);L.live(16);L.sounds();L.live(9)});let heard=await L('sounds'),calm=Math.max(...heard.filter(s=>s[0]==='breathOut').map(s=>s[1]))
 await page.evaluate(()=>L.live(22,{KeyW:true,ShiftLeft:true}));heard=await L('sounds');const hard=Math.max(...heard.filter(s=>s[0]==='breathOut').map(s=>s[1]))
 assert.ok(calm<.25&&hard>.5,'breathing '+calm+' then '+hard);assert.ok(heard.some(s=>s[0]==='breathIn'))
 await page.evaluate(()=>L.live(2));await page.keyboard.press('x');await page.keyboard.press('q');await page.evaluate(()=>L.live(4));heard=(await L('sounds')).map(s=>s[0]);for(const n of ['sigh','drink','ahh'])assert.ok(heard.includes(n),n)
 await page.keyboard.press('t');await page.evaluate(()=>L.live(40));assert.ok((await L('sounds')).some(s=>s[0]==='shiver'),'shivers in the cold');await page.keyboard.press('1');console.log('pass breath, effort, sigh, drinking and shivering are heard')
 // A pair ahead greets, joins, and tells about the bridge when it comes.
 await page.evaluate(()=>{L.go(1200);L.only(null);L.live(3);L.only(0,12,1,'rest')});let said=await page.evaluate(()=>L.live(26,{KeyW:true}));assert.ok(said.length>=4&&nepali(said),JSON.stringify(said));assert.match(said[0][1],/^नमस्ते/);assert.ok(said.some(s=>s[0]==='You'))
 assert.ok(said.some(s=>/bridge|river/i.test(s[2])),'a story about the bridge: '+said.map(s=>s[2]).join(' / '));let who=await L('people');assert.equal(who[0].mode,'join');assert.ok(who[0].here<4)
 assert.deepEqual(errors,[]);console.log('pass a pair greets, walks along and tells of the bridge')
})()
const two=(async()=>{
 const {page,errors,L}=await open('tilicho')
 // Somebody is near from the very start, also after a jump on the map.
 let who=await L('people');assert.ok(who.some(q=>q.on&&q.here<16),'company at the start')
 // Coming the other way: they greet in passing, make room, and go on.
 for(const [at,i] of [[150,1],[420,2],[640,1]]){
  await page.evaluate(([at,i])=>{L.go(at);L.live(.2);L.only(i,20,-1)},[at,i]);const from=await L('at'),said=await page.evaluate(()=>L.live(17,{KeyW:true}))
  assert.ok((await L('at'))>from+22,'nobody blocks the way at '+at);assert.ok(said.length>=2&&nepali(said));assert.match(said[0][1],/नमस्ते/);who=await L('people');assert.ok(who[i].ahead<-3,'they went on '+who[i].ahead)
 }
 console.log('pass people coming the other way greet and make room, also on the bridge and the cliff')
 // They keep to the path, on their feet, out of walls.
 await page.evaluate(()=>{L.go(90);L.live(.2);L.only(0,25,1)});let worst=1,off=0,foot=0
 for(let i=0;i<6;i++){await page.evaluate(i=>{L.go(90+i*170);L.live(.1);L.only(i%3,14,i%2?-1:1);L.live(7)},i);const q=(await L('people'))[i%3];worst=Math.min(worst,...q.gaps);off=Math.max(off,...q.off);foot=Math.max(foot,...q.foot)}
 assert.ok(worst>.12,'clear of walls '+worst);assert.ok(off<3,'on the path '+off);assert.ok(foot<.03,'feet on the ground '+foot);console.log('pass they walk on the path')
 // Stopping to listen, asking with E, and a change of weather.
 await page.evaluate(()=>{L.go(1010);L.live(.2);L.only(2,5,-1)});let said=await page.evaluate(()=>L.live(5));assert.ok(said.length&&nepali(said));await page.evaluate(()=>L.live(14));await L('key','KeyE');said=await page.evaluate(()=>L.live(9));assert.ok(said.length>=2&&nepali(said),'a story when asked')
 await L('key','KeyT');said=await page.evaluate(()=>L.live(5));assert.ok(said.some(s=>/snow/i.test(s[2])),'they notice the snow');await L('key','Digit1')
 // Two pairs meet.
 await page.evaluate(()=>{L.go(200);L.live(.2);L.only(0,3,1,'rest');L.live(12);L.pair(1,11,-1)});said=await page.evaluate(()=>L.live(14));const names=new Set(said.map(s=>s[0]));assert.ok((names.has('Suman')||names.has('Maya'))&&(names.has('Bishnu')||names.has('Pemba')),'pairs greet each other '+[...names]);console.log('pass stories when asked, remarks on the weather, and pairs greet each other')
 assert.deepEqual(errors,[])
})()
const three=(async()=>{
 const {page,errors,L}=await open('south',{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 await page.locator('.alt').tap();assert.ok((await L('sky')).open);await page.locator('#sky button[title="Rain"]').tap();assert.equal((await L('sky')).w,4)
 await page.evaluate(()=>{L.only(0,4,1,'rest');L.live(1)});await page.waitForFunction(()=>!document.querySelector('#touch [data-key=KeyE]').hidden,null,{timeout:8000})
 const talk=await page.evaluate(()=>{L.live(.6);const r=document.querySelector('#talk').getBoundingClientRect(),hit=[...document.querySelectorAll('#touch .stick,#touch .keys button')].filter(b=>b.offsetParent).some(b=>{const q=b.getBoundingClientRect();return q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top});return {hidden:document.querySelector('#talk').hidden,hit,left:r.left,right:r.right,top:r.top,bottom:r.bottom}})
 assert.ok(!talk.hidden&&!talk.hit&&talk.left>=0&&talk.right<=844,'subtitle clear of the controls '+JSON.stringify(talk));assert.deepEqual(errors,[]);console.log('pass weather and talk on a phone')
})()
await Promise.all([one,two,three]);console.log('Folk checks passed');await browser.close()
