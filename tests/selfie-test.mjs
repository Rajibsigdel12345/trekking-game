import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:900,height:540}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
   const {point}=await import("/geography.js")
   function relocate(at){Object.assign(p,point(at));walk=motion()}
   window.readHiker=()=>({s:p.s,x:p.x,time:p.time,visible:hero.root.visible})
   window.forestTest=()=>{relocate(1160);render()}`})
 })
 await page.goto('http://localhost:5173/?play',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>document.getElementById('height').textContent,null,{timeout:45000})
 const state=()=>page.evaluate(()=>window.readHiker())
 await page.screenshot({path:'test-results/preview.jpg'})
 for(const [key,axis,sign] of [['ArrowUp','s',1],['ArrowDown','s',-1],['ArrowLeft','x',-1],['ArrowRight','x',1]]){
  const start=await state()
  await page.keyboard.down(key)
  await page.waitForFunction(([axis,sign,n])=>(window.readHiker()[axis]-n)*sign>0,[axis,sign,start[axis]])
  await page.keyboard.up(key)
 }
 await page.keyboard.press('v')
 await page.keyboard.press('p')
 const before=await state()
 assert.ok(before.visible)
 const download=page.waitForEvent('download')
 await page.keyboard.press('Space')
 await (await download).saveAs('test-results/selfie.png')
 await page.keyboard.press('ArrowRight')
 assert.deepEqual(await state(),before)
 await page.keyboard.press('Escape')
 assert.equal((await state()).visible,false)
 await page.keyboard.press('v')
 await page.evaluate(()=>window.forestTest())
 await page.screenshot({path:'test-results/forest.jpg'})
 assert.deepEqual(errors,[])
 console.log('Movement, selfie download and camera restoration passed')
}finally{await browser.close()}
