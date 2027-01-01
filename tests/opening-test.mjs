// The opening flight: it runs by itself, ends in the player's own view, any key or tap ends it, and it can be switched off.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??process.env.URL??'http://localhost:5173',browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const ok=(name,value,more='')=>{assert.ok(value,name+' '+more);console.log('ok',name,more)}
async function open(query,{phone,save}={}){
 const context=await browser.newContext(phone?{viewport:phone,hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:720}})
 if(save)await context.addInitScript(s=>localStorage.getItem('trek')||localStorage.setItem('trek',s),JSON.stringify(save))
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
window.O={state:()=>({now:performance.now(),on:film.on,shot:film.shot,landing:film.landing,cam:camera.position.toArray(),turn:camera.quaternion.toArray(),fov:camera.fov,near:camera.near,x:p.x,s:p.s,panel:!panel.hidden,hud:getComputedStyle(document.querySelector('header')).display!=='none',words:document.querySelector('#film .words').innerText,veil:+document.querySelector('#film .veil').style.opacity,box:!document.querySelector('#film').hidden,cover:!!document.querySelector('#cover')})}`})})
 await page.goto(url+query,{timeout:90000});if(phone)await page.tap('#cover .go') // phones begin with a touch, for the full screen
 await page.waitForFunction(()=>window.O,null,{timeout:90000})
 return {page,context,errors,state:()=>page.evaluate(()=>O.state())}
}
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
{
 const {page,context,errors,state}=await open('/?trail=ebc'),seen=[]
 let a=await state();ok('it starts by itself',a.on&&!a.landing);ok('nothing of the game lies over it',!a.hud)
 await page.waitForFunction(()=>!O.state().cover,null,{timeout:20000});ok('the loading picture goes away',true)
 // Follow the camera: it never jumps inside one flight, and comes to rest where the game wants it.
 let last=a,jump=0,landed=null
 for(let i=0;i<1200;i++){
  const b=await state();if(!b.on)break
  if(b.shot===last.shot&&b.shot>=0)jump=Math.max(jump,far(b.cam,last.cam)/Math.max(.1,(b.now-last.now)/1000))
  if(b.words&&!seen.includes(b.words))seen.push(b.words);if(b.landing)landed=b
  last=b;await page.waitForTimeout(40)
 }
 ok('three flights with words',seen.length===3&&/Everest Base Camp/i.test(seen[0])&&/Lukla/i.test(seen[2]),JSON.stringify(seen))
 ok('it moves without jumps',jump<90,jump.toFixed(0)+' m a second at most')
 await page.waitForTimeout(900);const c=await state()
 ok('it ends in the game',!c.on&&c.hud&&!c.box&&Math.abs(c.fov-61)<.5&&c.near<.1,JSON.stringify([c.fov,c.near]))
 ok('the last picture of the flight is the first of the game',far(landed.cam,c.cam)<.6,far(landed.cam,c.cam).toFixed(2)+' m')
 ok('no errors',!errors.length,errors.join());await context.close()
}
{
 const {page,context,state}=await open('/?trail=mardi');await page.waitForTimeout(700)
 const a=await state();await page.keyboard.down('KeyW');await page.waitForTimeout(2500);const b=await state();await page.keyboard.up('KeyW')
 ok('a walking key ends it and already walks',a.on&&!b.on&&Math.hypot(b.x-a.x,b.s-a.s)>.8,Math.hypot(b.x-a.x,b.s-a.s).toFixed(1)+' m')
 await page.waitForTimeout(800);ok('and the dark goes away',!(await state()).box);await context.close()
}
{
 const {page,context,state}=await open('/?trail=mardi');await page.waitForTimeout(500);await page.keyboard.press('Escape');await page.waitForTimeout(1500)
 const b=await state();ok('Esc ends it without opening the menu',!b.on&&!b.panel);await context.close()
}
{
 const {page,context,state,errors}=await open('/?trail=langtang',{phone:{width:844,height:390}});await page.waitForTimeout(600)
 const a=await state();ok('on a phone too, without buttons over it',a.on&&await page.evaluate(()=>getComputedStyle(document.querySelector('#touch')).display==='none'))
 const button=await page.locator('#film button').boundingBox();ok('Skip can be reached',button.x>0&&button.x+button.width<=844&&button.y+button.height<=390,JSON.stringify(button))
 await page.touchscreen.tap(422,150);await page.waitForTimeout(1500);const b=await state()
 ok('a tap ends it and the buttons come',!b.on&&await page.evaluate(()=>getComputedStyle(document.querySelector('#touch')).display!=='none'));ok('no errors on the phone',!errors.length,errors.join());await context.close()
}
{
 const {context,state}=await open('/?trail=mardi&play');ok('?play starts on the ground',!(await state()).on);await context.close()
}
await browser.close();console.log('Opening checks passed')
