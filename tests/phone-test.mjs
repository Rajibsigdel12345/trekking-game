// The game in a hand: sideways on every phone, controls that never lie on each other or on the subtitles, thumbs that
// walk, run and look round, full screen at the first touch.
import {chromium,devices} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
async function phone(name,trail,sideways){
 const context=await browser.newContext({...devices[name]}),page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{window.asked=[];Element.prototype.requestFullscreen=async function(){asked.push('full')};if(screen.orientation)screen.orientation.lock=async w=>{asked.push(w)}})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
 ;folk.parties.forEach(q=>{q.on=false;q.wait=1e9});window.P={state:()=>({x:p.x,s:p.s,at:p.at,yaw,speed:travelSpeed,zoom,stick:{...stick},w:pane.w,h:pane.h,turned:pane.turned}),
 say(){folk.greeted({name:'Guide',color:'#ffb27a',voice:{pitch:.9,rate:.97},x:p.x+1,s:p.s,head:()=>hero.root.position})},key:code=>onkeydown({code,preventDefault(){}}),glass:()=>({on:glass.on,power:glass.power,fov:camera.fov})}`})})
 await page.goto(url+'/?play&trail='+trail,{timeout:80000});await page.waitForFunction(()=>window.P,null,{timeout:80000});await page.waitForTimeout(500)
 const S=()=>page.evaluate(()=>P.state()),size=page.viewportSize(),first=await S()
 assert.ok(first.w>first.h,name+' shows the game sideways');assert.equal(first.turned,!sideways)
 // A place in the picture as a place on the glass.
 const glass=(x,y)=>first.turned?[size.width-y,x]:[x,y]
 const cdp=await context.newCDPSession(page),touch=(type,...at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at.map(([x,y],id)=>{const [X,Y]=glass(x,y);return {x:X,y:Y,id}})})
 // Whatever is on the screen: inside it, and nothing on top of another.
 const layout=()=>page.evaluate(()=>[...document.querySelectorAll('#touch .stick,#touch .keys button,#touch .pause,#touch .drawer,header,#stats,section,.alt,#talk')].filter(e=>e.offsetParent&&!e.hidden).map(e=>{const r=e.getBoundingClientRect();return {name:e.id||e.className||e.dataset.key||e.tagName+(e.textContent),l:r.left,t:r.top,r:r.right,b:r.bottom,round:getComputedStyle(e).borderRadius==='50%'}}))
 const clear=(q,o)=>q.r<=o.l+1||o.r<=q.l+1||q.b<=o.t+1||o.b<=q.t+1||q.round&&o.round&&Math.hypot((q.l+q.r-o.l-o.r)/2,(q.t+q.b-o.t-o.b)/2)>(q.r-q.l+o.r-o.l)/2
 const apart=list=>{for(const q of list){assert.ok(q.l>=-1&&q.t>=-1&&q.r<=size.width+1&&q.b<=size.height+1,q.name+' is on the screen '+JSON.stringify(q))
  for(const o of list)if(o!==q)assert.ok(clear(q,o),name+': '+q.name+' lies on '+o.name)}}
 await page.evaluate(()=>P.say());await page.waitForFunction(()=>!document.querySelector('#talk').hidden,null,{timeout:8000})
 const list=await layout();assert.ok(list.some(q=>q.name==='talk')&&list.length>=11);apart(list)
 const talk=list.find(q=>q.name==='talk'),tall=first.turned?talk.r-talk.l:talk.b-talk.t;assert.ok(tall<first.h*.2,'subtitle stays low: '+tall)
 // The left thumb lands anywhere on the left and pushes forward.
 const from=[first.w*.2,first.h*.62];await touch('touchStart',from);await touch('touchMove',[from[0],from[1]-30*first.h/390]);await page.waitForTimeout(1500)
 let now=await S();assert.ok(now.stick.y>.3&&!now.stick.x&&!now.stick.far,JSON.stringify(now.stick));assert.ok(Math.hypot(now.x-first.x,now.s-first.s)>.5,'walks');const walk=now.speed
 await touch('touchMove',[from[0],from[1]-110*first.h/390]);await page.waitForTimeout(900);now=await S();assert.ok(now.stick.far&&now.speed>walk*1.3,'runs when pushed far '+now.speed+' '+walk)
 await touch('touchEnd');now=await S();assert.equal(now.stick.y,0)
 assert.deepEqual(await page.evaluate(()=>asked.slice(0,2)),['full','landscape'],'full screen and sideways at the first touch')
 // Run answers the right thumb while the left one walks, and straight after a swipe; once for each touch.
 const raw=(type,...at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at.map(([x,y,id])=>({x,y,id}))}),pressed=()=>page.evaluate(()=>document.querySelector('#touch [data-run]').getAttribute('aria-pressed')==='true')
 const run=[...await page.evaluate(()=>{const r=document.querySelector('#touch [data-run]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}),2],left=[...glass(...from),1],right=[...glass(first.w*.6,first.h*.4),1],aside=[...glass(first.w*.68,first.h*.4),1]
 for(let i=0;i<4;i++){
  const was=await pressed()
  if(i<2){await raw('touchStart',left);await page.waitForTimeout(120);await raw('touchStart',left,run);await raw('touchEnd',run)}
  else {await raw('touchStart',right);await raw('touchMove',aside);await raw('touchEnd',aside);await raw('touchStart',run);await raw('touchEnd',run)}
  await page.waitForTimeout(400);assert.equal(await pressed(),!was,name+': Run answers '+(i<2?'while walking':'after a swipe'));if(i<2)await raw('touchEnd',left)
 }
 // The right thumb looks round, two fingers come closer.
 await page.waitForTimeout(500);const yaw=(await S()).yaw,mid=[first.w*.6,first.h*.45];await touch('touchStart',mid);for(let i=1;i<=6;i++)await touch('touchMove',[mid[0]+i*15,mid[1]]);await touch('touchEnd')
 now=await S();assert.ok(now.yaw-yaw>.3&&now.yaw-yaw<.6,'looks round '+(now.yaw-yaw))
 const near=now.zoom,a=[first.w*.55,first.h*.5],b=[first.w*.65,first.h*.5];await touch('touchStart',a,b);for(let i=1;i<=6;i++)await touch('touchMove',[a[0]-i*8,a[1]],[b[0]+i*8,b[1]]);await touch('touchEnd');now=await S();assert.ok(now.zoom<near*.8,'two fingers zoom '+near+' '+now.zoom)
 // Binoculars: a round picture, finer turning, nearer and further, and back.
 await page.locator('#touch [data-key=KeyL]').tap();await page.waitForTimeout(1200);const G=()=>page.evaluate(()=>P.glass());let g=await G();assert.ok(g.on&&g.power>5&&g.fov<14,JSON.stringify(g));assert.ok(!await page.locator('#touch .keys').isVisible())
 const was=(await S()).yaw;await touch('touchStart',mid);for(let i=1;i<=6;i++)await touch('touchMove',[mid[0]+i*15,mid[1]]);await touch('touchEnd');const fine=(await S()).yaw-was;assert.ok(fine>.04&&fine<.16,'turns finely '+fine)
 await page.waitForTimeout(600);await page.locator('#glass [data-z="1.35"]').tap();await page.waitForTimeout(900);{const n=await G();assert.ok(n.power>g.power*1.2,'nearer '+JSON.stringify([g,n]))};await page.locator('#glass [data-off]').tap();g=await G();assert.ok(!g.on);assert.ok(await page.locator('#touch .keys').isVisible())
 // The drawer opens over the buttons, closes after a choice, and the menu fits the screen.
 await page.locator('#touch [data-more]').tap();assert.ok(await page.locator('#touch .drawer').isVisible());await page.locator('#touch .drawer [data-key=KeyT]').tap()
 assert.ok(!await page.locator('#touch .drawer').isVisible()&&await page.locator('#sky').isVisible());await page.locator('#touch .pause').tap()
 const page_=await page.evaluate(()=>{const r=document.querySelector('article').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]});assert.ok(page_[0]>=0&&page_[1]>=0&&page_[2]<=size.width&&page_[3]<=size.height,'menu fits '+page_)
 assert.deepEqual(errors,[]);await context.close();console.log('pass',name,sideways?'held sideways':'held upright, picture turned')
}
try{await phone('Pixel 7 landscape','south',true);await phone('iPhone 13','north',false);await phone('iPhone SE','tilicho',false);await phone('Galaxy S9+ landscape','classic',true);console.log('Phone checks passed')}finally{await browser.close()}
