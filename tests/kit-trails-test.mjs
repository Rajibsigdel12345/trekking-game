// Walks the kit's trails and the game's own treks, the steps to Phutphute Waterfall and back, and the game's features on them.
// TREKS=ebc,mardi picks some.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
async function open(id){
 const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
 page.on('response',r=>{if(r.status()>399)errors.push(r.url())})
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
  const land=await import('/kit/terrain.js'),{point}=await import('/game.js')
  const side=()=>p.x-land.pathX(p.s)
  // Walk with the keys towards a spot. Reports the largest jump of the ground under the walker.
  function walkTo(x,s,limit=60){
   let jump=0,low=Infinity;keys={KeyW:true}
   for(let i=0;i<limit*90;i++){
    const y=floor(p.x,p.s)
    if(Math.hypot(x-p.x,s-p.s)<.5)break
    yaw=Math.atan2(x-p.x,s-p.s);update(1/90)
    jump=Math.max(jump,Math.abs(floor(p.x,p.s)-y));low=Math.min(low,floor(p.x,p.s))
   }
   keys={};return {left:Math.hypot(x-p.x,s-p.s),jump,low}
  }
  window.K={
   state:()=>JSON.parse(JSON.stringify({trek,p,c,ride,assist,user,air,side:kit?side():0,y:floor(p.x,p.s),names:camps.map(c=>c.name),finish:route.finish,panel:!panel.hidden,text:article.innerText,title:$('title').textContent,height:$('height').textContent,peaks:peaks.active,photo:photo.active})),
   go:(t,d=0)=>{Object.assign(p,point(t-camps[0].s));p.x+=d;walk=motion();c=condition(route.start)},
   path:t=>land.pathX(t),bridgeY:t=>land.bridgeY(t),floor:(x,s)=>floor(x,s),
   rested:()=>{c.water=c.food=100;c.fatigue=c.cold=c.strain=0;c.health=100;energy=100},walkTo,line:()=>kit.side,ride:setRide,fogDraw:()=>{render();return scene.fog.density},
   press:(yaw_,seconds)=>{keys={KeyW:true};for(let i=0;i<seconds*90;i++){yaw=yaw_;update(1/90)}keys={}},
   assistRun:()=>{
    assist=true;keys={KeyW:true,ShiftLeft:true};let beach=false,looked=0,worst=0
    for(let i=0;i<120000&&panel.hidden&&p.next<stops.length;i++){
     const y=floor(p.x,p.s),x=p.x,s=p.s
     update(1/90)
     if(i%900===0){c.water=c.food=100;c.fatigue=c.cold=c.strain=0;c.health=100}
     worst=Math.max(worst,Math.abs(floor(p.x,p.s)-y))
     if(kit.side&&side()>12){beach=true;if(x===p.x&&s===p.s)looked++}
    }
    keys={};render();return {next:p.next,stops:stops.length,at:p.at,beach,looked:looked/90,worst,distance:p.distance}
   }
  }`})
 })
 await page.goto(url+'/?play&trail='+id,{timeout:80000})
 await page.waitForFunction(()=>!!window.K,null,{timeout:80000})
 const get=()=>page.evaluate(()=>K.state()),click=name=>page.getByRole('button',{name}).first().click()
 const ok=(name,v)=>{assert.ok(v,id+': '+name);console.log('pass',id,name)}
 return {page,errors,get,click,ok,key:k=>page.keyboard.press(k)}
}
async function waterfall({page,ok,get}){
 // Down the steps with W only.
 await page.evaluate(()=>K.go(314))
 const start=await get(),line=await page.evaluate(()=>K.line()),way=async(list)=>{
  const out=[];for(const q of list)out.push(await page.evaluate(q=>K.walkTo(q.x,q.s),q));return out
 }
 const down=await way(line);let s=await get()
 ok('walks down every step to the beach',down.every(r=>r.left<.5)&&s.side>13&&Math.abs(s.y-(60-5.15))<.1)
 ok('steps are smooth ('+Math.max(...down.map(r=>r.jump)).toFixed(3)+' m)',down.every(r=>r.jump<.12))
 await page.evaluate(()=>K.press(Math.atan2(24,2),12));s=await get()
 ok('the water stops the walker',s.side<18&&s.p.s<344&&s.y>49)
 const at=[s.p.x,s.p.s];await page.evaluate(([x,s])=>K.walkTo(x-3,s-3),at);s=await get()
 ok('the beach can be walked around',Math.hypot(s.p.x-at[0],s.p.s-at[1])>2)
 const saved=await page.evaluate(()=>{dispatchEvent(new Event('pagehide'));const {p}=K.state(),run=JSON.parse(localStorage.trek).kitRuns.north;return [run.x-p.x,run.s-p.s]})
 ok('progress saves on the beach',saved.every(v=>v===0))
 await way([line.at(-1)])
 const up=await way([...line].reverse());s=await get()
 ok('walks back up to the main trail',up.every(r=>r.left<.5)&&Math.abs(s.side)<1.6&&Math.abs(s.y-start.y)<.6)
 for(const t of [322,326.8,344,362]){const r=await page.evaluate(t=>K.walkTo(K.path(t),t),t);assert.ok(r.left<.5,'bridge '+t)}
 await page.evaluate(()=>K.go(335));s=await get();const deck=await page.evaluate(()=>K.bridgeY(335))
 ok('the flag bridge above the beach is still walked on its deck',Math.abs(s.y-deck)<.01)
 // The kit's detour works on a ride too.
 await page.evaluate(()=>{K.go(314);K.ride(1)});const rode=await way(line);ok('horse reaches the beach',rode.every(r=>r.left<.5))
 await page.evaluate(()=>K.ride(0))
}
async function features({page,get,click,ok,key},id){
 let s=await get()
 ok('starts at '+s.names[0],s.trek===id&&s.p.at<1)
 await key('e');ok('guide talks',(await get()).text.includes({north:'Phutphute',south:'Jhinu',tilicho:'Tare Gumba',ebc:'Namche',mardi:'Machhapuchhre',manaslu:'Samagaun',phoksundo:'Ringmo',langtang:'Kyanjin'}[id]));await click('Walk freely')
 await key('m');s=await get()
 for(let i=0;i<s.names.length;i++){
  await page.locator('[data-camp="'+i+'"] text').click({timeout:5000})
  await page.waitForFunction(n=>document.querySelector('#objective').textContent===n+' - M to return',s.names[i],{timeout:5000})
  if(s.names[i]==='Phutphute Waterfall')ok('map visits the waterfall beach',(await get()).side>13)
  await key('m')
 }
 ok('map visits all '+s.names.length+' stops',true);await click('Return to trek')
 await key('r');await key('g');await page.waitForTimeout(300)
 const spots=await page.evaluate(()=>[...document.querySelectorAll('#lookout span')].map(e=>[parseFloat(e.style.left)/innerWidth,parseFloat(e.style.top)/100]))
 ok('peak view labels '+JSON.stringify(spots),spots.length&&spots.every(([a,b])=>a>.05&&a<.95&&b>.05&&b<.85))
 if(process.env.SHOT)for(let i=0;i<(id==='south'?3:2);i++){await page.waitForTimeout(250);await page.screenshot({path:process.env.SHOT+'/'+id+'-peak'+i+'.png'});await key('ArrowRight')}
 await key('g')
 await key('p');ok('selfie opens',(await get()).photo);await key('Escape')
 await key('v');ok('first person',(await get()).user.firstPerson);await key('v')
 await key('b');await click('Bicycle');ok('ride',(await get()).ride===2);await key('b');await click('On foot')
 await key('i');ok('pack',(await get()).text.includes('Trail pack'));await key('Escape')
}
async function tilicho({page,ok,get}){
 const walk=async(from,to,step=4)=>{
  let worst=0
  for(let t=from;t<=to;t+=step){const r=await page.evaluate(t=>K.walkTo(K.path(t),t,20),t);assert.ok(r.left<.5,'stuck at '+t);worst=Math.max(worst,r.jump)}
  return worst
 }
 await page.evaluate(()=>K.go(362))
 let worst=await walk(366,398);let s=await get();const deck=await page.evaluate(s=>K.bridgeY(s),s.p.s)
 ok('walks on the flag bridge deck',Math.abs(s.y-deck)<.01)
 worst=Math.max(worst,await walk(402,584));ok('crosses the bridge, cliff path and culvert ('+worst.toFixed(3)+' m)',worst<.12)
 // The railing and the rock wall keep the walker on the cliff path.
 await page.evaluate(()=>{K.go(480);K.press(-Math.PI/2,4)});s=await get();ok('railing holds on the cliff path',s.side>=-1.01&&s.side<-.5)
 await page.evaluate(()=>K.press(Math.PI/2,5));s=await get();ok('the cliff side holds too',s.side<=1.16&&s.side>.5)
 await page.evaluate(()=>K.go(578));worst=await walk(582,1120);ok('walks the landslide, Base Camp and snow plateau to the terrace',worst<.12)
 await page.evaluate(()=>K.press(0,8));s=await get();ok('stops at the terrace railing above the lake',s.p.s<=1123.41&&s.p.s>1122)
}
// With the keys over the whole path: nowhere stuck, no sudden step.
async function wholeWay({page,ok},id){
 const end=await page.evaluate(()=>{const {finish}=K.state();K.go(finish.s-finish.at);return finish.s})
 const stuck=[];let worst=0;for(let t=-40;t<end;t+=60){const list=await page.evaluate(([a,b])=>{K.rested();const out=[];for(let t=a;t<b;t+=6){const r=K.walkTo(K.path(t),t,20),{side}=K.state();out.push([t,{...r,side}]);if(r.left>=.5)K.go(t)}return out},[t,Math.min(end,t+60)]);for(const [at,r] of list){if(r.left>=.5)stuck.push(at+' (side '+r.side.toFixed(1)+', '+r.left.toFixed(1)+' m short)');worst=Math.max(worst,r.jump)}}
 assert.equal(stuck.join('; '),'',id+' stuck')
 ok('walks the whole path ('+worst.toFixed(3)+' m)',worst<.2)
}
async function trek(id){
 const t=await open(id),{page,ok,get,click,key,errors}=t
 if(!process.env.QUICK)await features(t,id)
 if(process.env.SHOT){await key('m');await page.screenshot({path:process.env.SHOT+'/'+id+'-map.png'});await key('Escape');await key('n');await page.waitForTimeout(500);await page.screenshot({path:process.env.SHOT+'/'+id+'-treks.png'});await key('Escape')}
 if(id==='north')await waterfall(t)
 else if(id==='tilicho')await tilicho(t)
 else if(id!=='south')await wholeWay(t,id)
 else{
  await page.evaluate(()=>K.go(-446));let r=await page.evaluate(()=>K.walkTo(K.path(-308),-308,120))
  ok('crosses the long Jhinu bridge',r.left<.5&&r.jump<.12)
  for(let a=-300;a<=6;a+=6){r=await page.evaluate(a=>K.walkTo(K.path(a),a),a);assert.ok(r.left<.5,'staircase '+a)}
  ok('climbs Jhinu Danda and the stone staircase to Chhomrong',true)
 }
 // Save, reload, and keep the other treks apart.
 await page.evaluate(()=>{K.go(120);dispatchEvent(new Event('pagehide'))})
 await page.reload();await page.waitForFunction(()=>!!window.K,null,{timeout:80000})
 ok('reload resumes this trek',Math.abs((await get()).p.s-120)<1&&(await get()).user.run===undefined)
 await page.evaluate(()=>K.go(K.state().finish.s-K.state().finish.at))
 const run=await page.evaluate(()=>{K.go(-1e4);return K.assistRun()});console.log(id,JSON.stringify(run))
 ok('assisted walk reaches the end',run.next===run.stops&&run.worst<.2)
 if(id==='north')ok('assist takes the waterfall detour and pauses',run.beach&&run.looked>7&&run.looked<12)
 let s=await get();ok('completion rewards once',s.text.includes('Trek complete')&&s.user.xp>0&&s.user.history.length===1&&s.user.clears[0]===0);ok('and gives a stamp',/stamp in your trek passport/.test(s.text)&&Object.keys(s.user.stamps).length===1)
 await click('Explore base camp');await key('t');ok('weather toggles at the end',[0,6].includes((await get()).air.w))
 // Switch through the menu.
 await key('n');await click(/^New Bridge to/);await page.waitForURL(u=>!u.search,{timeout:20000})
 await page.waitForFunction(()=>!!window.K,null,{timeout:80000});s=await get()
 ok('menu switches to the mapped trek and keeps XP',s.trek==='classic'&&s.names[0]==='New Bridge'&&s.user.xp>0&&s.p.at===-3888)
 assert.deepEqual(errors,[]);await page.close()
}
try{const ids=(process.env.TREKS??'north,south,tilicho,ebc,mardi,manaslu,phoksundo,langtang').split(',');for(let i=0;i<ids.length;i+=3)await Promise.all(ids.slice(i,i+3).map(trek));console.log('Kit trail checks passed')}finally{await browser.close()}
