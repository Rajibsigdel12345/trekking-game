import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:850,height:540}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
  const {point}=await import('/geography.js')
  window.inspectTerrain=(at,angle,vertical)=>{
   if(at<0){peaks.key(at===-1?"KeyG":"ArrowRight");render();return renderer.domElement.toDataURL("image/jpeg",.9)}
   Object.assign(p,point(at));walk=motion();yaw=angle??aim(p,route.finish);pitch=vertical
   hero.root.rotation.y=-yaw;air.w=0;air.night=false;hero.step()
   render()
   return renderer.domElement.toDataURL('image/jpeg',.89)
  }`})
 })
 await page.goto('http://localhost:5173/?play',{timeout:90000})
 await page.waitForFunction(()=>!!window.inspectTerrain,null,{timeout:90000})
 for(const args of [[0,null,.17],[335,null,.32],[1330,.98,.25],[7500,null,.17],[10850,-.54,-.45],[2025,null,.18],[11470,1.6,.08],[13490,-.34,.04],[405,.06,.06],[14800,null,.03],[20700,-.96,-.14],[20850,-1.38,-.08],[-1],[-2],[-3]]){
  if(args[0]===20700){
   await page.evaluate(()=>window.inspectTerrain(20700,0,0))
   await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('chorten.glb')),null,{timeout:10000})
  }
  const data=await page.evaluate(a=>window.inspectTerrain(...a),args)
  await writeFile('test-results/valley-'+args[0]+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  if(args[0]===-2)await page.screenshot({path:'test-results/sanctuary.jpg'})
  console.log(args[0])
 }
 if(errors.length)throw Error(errors.join(" "))
}finally{await browser.close()}

