import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:800}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
  window.cross=()=>{
   assist=true;keys={KeyW:true,ShiftLeft:true}
   for(let i=0;i<220000&&panel.hidden&&p.next<stops.length;i++){
    const next=p.next
    update(1/90)
    if(p.next!==next&&p.next<stops.length)camp()
   }
   render()
   return [p.next,p.at,p.x,p.s,c.health,article.innerText.slice(0,120)]
  }`})
 })
 await page.goto('http://localhost:5173')
 await page.waitForFunction(()=>!!window.cross,null,{timeout:60000})
 await page.screenshot({path:'abc-start.jpg'})
 await page.keyboard.press('m')
 await page.screenshot({path:'abc-map.jpg'})
 await page.getByText('Resume',{exact:true}).click()
 const result=await page.evaluate(()=>window.cross())
 console.log(result)
 assert.equal(result[0],7)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
