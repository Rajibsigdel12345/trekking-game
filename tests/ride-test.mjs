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
   window.checkRide=()=>{
    relocate(stops[0].at-180);p.next=0;energy=100
    for(let i=0;i<300&&p.next===0;i++){
     keys={ArrowUp:true,ShiftLeft:true}
     yaw=aim(p,stops[0])
     update(.08)
    }
    keys={};relocate(96);hero.root.rotation.y=0;rideSlope=0;yaw=1.36;pitch=.08;zoom=4.1
    $('toast').hidden=true;render()
    return [ride,p.next]
   }
   window.frameTest=(s,a,z)=>{relocate(s*8);yaw=a;zoom=z;pitch=.05;$('toast').hidden=true;render()}`})
 })
 await page.goto('http://localhost:5173/?play',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>document.getElementById('height').textContent,null,{timeout:45000})
 await page.screenshot({path:'test-results/preview.jpg'})
 for(const [i,name] of ['On foot','Horse','Bicycle','Dirt bike'].entries()){
  await page.keyboard.press('b')
  await page.getByRole('button',{name,exact:true}).click()
  const result=await page.evaluate(()=>window.checkRide())
  console.log(name,result)
  assert.deepEqual(result,[i,1])
  if(i===1){
   await page.evaluate(()=>window.frameTest(12,0,4.6))
   await page.screenshot({path:'test-results/horse-rear.jpg'})
   await page.evaluate(()=>window.frameTest(12,1.36,4.1))
  }
  if(i)await page.screenshot({path:'test-results/ride-'+i+'.jpg'})
 }
 await page.keyboard.press('p')
 await page.waitForTimeout(800)
 await page.screenshot({path:'test-results/rider-selfie.jpg'})
 await page.keyboard.press('Escape')
 await page.keyboard.press('b')
 await page.getByRole('button',{name:'On foot',exact:true}).click()
 await page.evaluate(()=>window.frameTest(145,0,4.5))
 await page.screenshot({path:'test-results/forest.jpg'})
 await page.evaluate(()=>window.frameTest(145,Math.PI,.68))
 await page.screenshot({path:'test-results/portrait.jpg'})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
