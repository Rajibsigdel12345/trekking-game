import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:800}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
  window.metrics=()=>{
   renderer.info.autoReset=false
   const start=performance.now()
   for(let i=0;i<5;i++){renderer.info.reset();render()}
   renderer.info.autoReset=true
   renderer.getContext().finish()
   return {ms:(performance.now()-start)/5,heapMB:performance.memory?.usedJSHeapSize/1e6,...renderer.info.memory,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
  }
  window.readFog=()=>{render();return [scene.fog.density,air.w]}
  window.roam=()=>{
   const start={...p},xp=user.xp
   keys={KeyS:true}
   for(let i=0;i<90;i++)update(1/90)
   keys={}
   air.w=6
   updateSnow(6,3)
   render()
   return [Math.hypot(start.x-p.x,start.s-p.s),user.xp-xp,p.next]
  }
  window.cross=()=>{
   assist=true;keys={KeyW:true,ShiftLeft:true}
   for(let i=0;i<440000&&panel.hidden&&p.next<stops.length;i++){
    const next=p.next
    update(1/90)
    if(p.next!==next&&p.next<stops.length)camp()
   }
   render()
   return [p.next,p.at,p.x,p.s,c.health,article.innerText.slice(0,120)]
  }`})
 })
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.goto('http://localhost:5173/?play')
 await page.waitForFunction(()=>!!window.cross,null,{timeout:60000})
 await page.screenshot({path:'test-results/abc-start.jpg'})
 await page.keyboard.press('m')
 await page.screenshot({path:'test-results/abc-map.jpg'})
 for(let i=0;i<10;i++){
  await page.locator('[data-camp="'+i+'"] text').click({timeout:5000})
  await page.waitForFunction(()=>document.querySelector('#objective').textContent.includes('M to return'),null,{timeout:5000})
  await page.keyboard.press('m')
 }
 await page.getByText('Return to trek',{exact:true}).click()
 const result=await page.evaluate(()=>window.cross())
 console.log(result)
 console.log(await page.evaluate(()=>window.metrics()))
 assert.equal(result[0],9)
 await page.getByText('Explore base camp',{exact:true}).click()
 const [distance,reward,next]=await page.evaluate(()=>window.roam())
 assert.ok(distance>.2)
 assert.equal(reward,0)
 assert.equal(next,9)
 await page.screenshot({path:'test-results/abc-snow.jpg'})
 await page.keyboard.press('h')
 assert.deepEqual(await page.evaluate(()=>window.readFog()),[.006,6])
 await page.keyboard.press('h')
 assert.deepEqual(await page.evaluate(()=>window.readFog()),[0,6])
 await page.keyboard.press('Escape')
 await page.getByText('Explore base camp',{exact:true}).click()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
