// The way in and the controls: a light start page that loads one trek only, buttons and panels that can be moved,
// resized and locked and stay there, room at the bottom edge, a clear view, and photo mode with a clean large picture.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const phone={viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true},upright={...phone,viewport:{width:390,height:844}},desk={viewport:{width:1280,height:720}}
async function start(options,path){
 const context=await browser.newContext({...options,acceptDownloads:true}),page=await context.newPage(),errors=[],asked=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>asked.push(new URL(r.url()).pathname))
 await page.addInitScript(()=>{window.full=0;Element.prototype.requestFullscreen=async function(){full++}})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
 ;window.C={state:()=>({x:p.x,s:p.s,time:p.time,stick:stick.y,yaw,desk:desk.on,places:user.places,bare:!!user.bare,photo:studio.on,w:pane.w,h:pane.h,cam:camera.position.toArray(),fov:camera.fov,size:[renderer.domElement.width,renderer.domElement.height]})}`})})
 await page.goto(url+path,{timeout:80000})
 const ready=async()=>{await page.waitForFunction(()=>window.C&&!document.getElementById('cover'),null,{timeout:90000})}
 return {context,page,errors,asked,ready,S:()=>page.evaluate(()=>C.state()),end:async()=>{assert.deepEqual(errors,[]);await context.close()}}
}
// Where something is in the picture, also on a phone held upright.
const where=(page,q)=>page.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect(),t=document.documentElement.classList.contains('turned');return t?{x:r.top,y:innerWidth-r.right,w:r.height,h:r.width}:{x:r.left,y:r.top,w:r.width,h:r.height}},q)
const parts=list=>[...new Set(list.map(p=>/\/trails\/(\w+)\.js/.exec(p)?.[1]).filter(Boolean))].filter(n=>!['common','real'].includes(n)) // shared by all

async function wayIn(){
 const a=await start(phone,'/')
 await a.page.waitForSelector('#cover .trek');await a.page.waitForTimeout(600)
 assert.equal(await a.page.locator('#cover .trek').count(),9);assert.ok(!a.asked.some(p=>/\/main\.js|\/three/.test(p)),'the start page does not load the 3D world')
 await a.page.tap('[data-id=langtang]');assert.ok(await a.page.evaluate(()=>full)>0,'the first touch asks for the full screen')
 await a.ready();assert.deepEqual(parts(a.asked),['langtang'],'one trek only');assert.ok(!a.asked.some(p=>/corridor\.bin|trail-horse/.test(p)))
 assert.ok(a.asked.some(p=>p.startsWith('/pics/small/'))&&!a.asked.some(p=>p.startsWith('/pics/full/')),'small pictures on a phone')
 // The next visit knows the trek and asks for one touch.
 await a.page.goto(url+'/');await a.page.waitForSelector('#cover .go');assert.match(await a.page.textContent('#cover .go'),/Continue/);await a.page.tap('#cover .other');assert.equal(await a.page.locator('#cover .trek').count(),9);await a.end()
 const b=await start(desk,'/?trail=mardi');await b.ready();assert.ok(b.asked.some(p=>/\/main\.js/.test(p)),'a link to a trek starts on a computer by itself');assert.deepEqual(parts(b.asked),['mardi']);await b.end()
 console.log('pass the way in')
}
async function moving(name,options){
 const a=await start(options,'/?play&trail=south'),{page}=a;await a.ready();let now=await a.S()
 const glass=(x,y)=>options===upright?[now.h-y,x]:[x,y],cdp=await a.context.newCDPSession(page),touch=(type,at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at?[{x:glass(...at)[0],y:glass(...at)[1],id:1}]:[]})
 // Room for the line of the host under every button.
 for(const q of ['#touch .stick','#touch [data-run]','#touch [data-more]']){const r=await where(page,q);assert.ok(now.h-r.y-r.h>=.1*now.h,q+' leaves room below: '+(now.h-r.y-r.h))}
 const middle=r=>[r.x+r.w/2,r.y+r.h/2],drag=async(from,to)=>{await touch('touchStart',from);for(let i=1;i<=8;i++)await touch('touchMove',[from[0]+(to[0]-from[0])*i/8,from[1]+(to[1]-from[1])*i/8]);await touch('touchEnd')}
 await page.tap('[data-more]');await page.tap('#touch [data-key=move]');await page.waitForFunction(()=>C.state().desk,null,{timeout:3000})
 // Unlocked buttons are taken hold of, they do nothing else.
 const ride=await where(page,'#touch [data-key=KeyB]');await drag(middle(ride),[now.w*.5,now.h*.6]);let r=await where(page,'#touch [data-key=KeyB]');assert.ok(Math.hypot(middle(r)[0]-now.w*.5,middle(r)[1]-now.h*.6)<4,'moved '+JSON.stringify(r));assert.ok(!await page.locator('main').isVisible())
 await page.tap('[data-grow]');await page.tap('[data-grow]')
 // A touch becomes a click a moment later.
 let big;for(let i=0;i<20;i++){big=await where(page,'#touch [data-key=KeyB]');if(big.w>r.w*1.18)break;await page.waitForTimeout(50)}
 assert.ok(big.w>r.w*1.18,'bigger '+JSON.stringify([r,big]))
 // Nothing can be dragged off the screen, and the stick may change sides.
 const pause=await where(page,'#touch .pause');await drag(middle(pause),[-200,-200]);r=await where(page,'#touch .pause');assert.ok(r.x>=-1&&r.y>=-1)
 const stick=await where(page,'#touch .stick');await drag(middle(stick),[now.w*.8,now.h*.62]);await page.tap('[data-lock]');await page.waitForFunction(()=>!C.state().desk,null,{timeout:3000})
 const before=await a.S();await touch('touchStart',[now.w*.72,now.h*.45]);await touch('touchMove',[now.w*.72,now.h*.45-34*now.h/390]);await page.waitForTimeout(900);now=await a.S();assert.ok(now.stick>.3&&Math.hypot(now.x-before.x,now.s-before.s)>.3,'walks with the stick on the right '+now.stick);await touch('touchEnd')
 // Kept for the next visit.
 const places=(await a.S()).places.touch;assert.ok(places.ride&&places.stick);await page.reload();await a.ready();r=await where(page,'#touch [data-key=KeyB]');assert.ok(Math.abs(r.x-big.x)<3&&Math.abs(r.w-big.w)<2,'kept after opening the game again '+JSON.stringify([r,big]))
 await page.tap('[data-more]');await page.tap('#touch [data-key=move]');await page.tap('[data-reset]');await page.tap('[data-lock]');await page.waitForFunction(()=>!C.state().desk,null,{timeout:3000});r=await where(page,'#touch [data-key=KeyB]');assert.ok(Math.abs(r.x-ride.x)<2&&Math.abs(r.y-ride.y)<2,'put back');await a.end();console.log('pass moving the buttons,',name)
}
const png=async download=>{const b=await readFile(await (await download).path());assert.equal(b.toString('latin1',1,4),'PNG');return [b.readUInt32BE(16),b.readUInt32BE(20),b.length]}
async function pictures(){
 const a=await start(desk,'/?play&trail=south'),{page}=a;await a.ready()
 const hud=()=>page.evaluate(()=>[...document.querySelectorAll('body>:is(header,section,aside,.alt,footer,.logo,#toast,#talk)')].filter(e=>e.offsetWidth).length),shown=await hud();assert.ok(shown>=5)
 // A clear view and back.
 await page.keyboard.press('u');assert.ok(await hud()<=1&&(await a.S()).bare);await page.keyboard.press('u');assert.ok(await hud()>=5)
 // Photo mode: no panels, a still world, a camera of its own.
 await page.waitForTimeout(400);await page.keyboard.press('o');const first=await a.S();assert.ok(first.photo);assert.equal(await hud(),0)
 await page.keyboard.down('a');await page.waitForTimeout(700);await page.keyboard.up('a');const aside=await a.S();assert.ok(Math.hypot(aside.cam[0]-first.cam[0],aside.cam[2]-first.cam[2])>.5,'the camera moves');assert.deepEqual([aside.x,aside.s,aside.time],[first.x,first.s,first.time],'the trekker and the time stand still')
 for(let i=0;i<5;i++)await page.mouse.wheel(0,-240);await page.waitForTimeout(200);assert.ok((await a.S()).fov<first.fov-5,'a longer lens')
 await page.keyboard.down('q');await page.waitForTimeout(2500);await page.keyboard.up('q');const low=await a.S();assert.ok(low.cam[1]>first.cam[1]-4,'never under the ground')
 let down=page.waitForEvent('download');await page.keyboard.press('Space');const [w,h,bytes]=await png(down);assert.ok(w>=2*1280*.95&&Math.abs(w/h-16/9)<.02&&bytes>1e6,'a large picture '+[w,h,bytes]);await page.waitForTimeout(300);assert.deepEqual((await a.S()).size,first.size,'the screen is back to its size')
 await page.keyboard.press('Escape');assert.ok(!(await a.S()).photo&&await hud()>=5);await page.waitForTimeout(400);assert.ok(Math.abs((await a.S()).fov-first.fov)<1);await a.end()
 const b=await start(phone,'/?play&trail=south');await b.ready();await b.page.tap('#touch [data-key=KeyO]');await b.page.waitForFunction(()=>C.state().photo,null,{timeout:3000});assert.ok(!await b.page.locator('#touch .keys').isVisible()&&await b.page.locator('#touch .stick').isVisible())
 down=b.page.waitForEvent('download');await b.page.tap('#shots [data-take]');const small=await png(down);assert.ok(small[0]>=844*2,'large on a phone too '+small);await b.page.tap('#shots [data-self]');await b.page.waitForFunction(()=>!C.state().photo,null,{timeout:3000});assert.ok(await b.page.locator('#photo').isVisible()&&!(await b.S()).photo);await b.page.tap('#exitPhoto');await b.end()
 console.log('pass clear view and photo mode')
}
const jobs={wayIn,moving:()=>moving('held sideways',phone),upright:()=>moving('held upright',upright),pictures}
try{for(const name of (process.env.ONLY??Object.keys(jobs).join()).split(','))await jobs[name]();console.log('Controls checks passed')}finally{await browser.close()}
