import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:900,height:540}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1500))})
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
   const {point}=await import("/geography.js")
   function relocate(at){Object.assign(p,point(at));walk=motion()}
   window.inspectGraphics=(s,scale)=>{
    if(scale)quality(scale,scale>=1)
    relocate(s*8);pitch=s?.34:.105;yaw=s?.7:0
    render()

    return {shadow:renderer.shadowMap.enabled,hdr:renderer.extensions.has('EXT_color_buffer_float')}
   }`})
 })
 await page.goto('http://localhost:5173/?play',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>window.inspectGraphics!==undefined,null,{timeout:30000})
 for(const [s,scale,file] of [[0,1,'preview.jpg'],[273,1,'valley-preview.jpg'],[273,.65,null],[273,1.25,null]]){
  const state=await page.evaluate(([s,q])=>window.inspectGraphics(s,q),[s,scale])
  console.log(state)
  if(file)await page.screenshot({path:'test-results/'+file,timeout:60000})
  assert.equal(state.shadow,scale>=1)
 }
 await page.keyboard.press('Escape')
 await page.getByText('Settings',{exact:true}).click()
 await page.getByText('Motion blur on',{exact:true}).click()
 await page.getByText('Motion blur off',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
