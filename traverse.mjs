import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:900,height:540}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/main.js*',async r=>{
 const response=await r.fetch()
 const body=await response.text()
 await r.fulfill({response,body:body+`
 window.trekTest=(branch)=>{
  for(let i=0;i<24000&&p.next<stops.length;i++){
   if(!panel.hidden)throw Error(article.innerText)
   const direction=p.next===3?-1:1
   const tx=path(p.s+direction*.6,branch)
   yaw=Math.atan2(tx-p.x,direction*.6)
   keys={KeyW:true,ShiftLeft:true}
   const previous=p.s
   update(.1)
   if(previous===p.s)throw Error((c.health?'Blocked':'Rescued')+' at '+p.s+' on '+route.name+' '+JSON.stringify(c))
   if((c.strain>30||c.cold>50||c.fatigue>45||c.water<65)&&nearCamp())camp()
   for(const k of ['water','food'])if(c[k]<30&&user[k]){c[k]+=50;user[k]--}
  }
  render()
  return [route.name,p.next,user.xp,article.innerText.slice(0,20)]
 }
 window.nextTrail=depart
 `})
})
await page.goto('http://127.0.0.1:5173')
for(let i=0;i<11;i++){
 await page.waitForFunction(()=>!!window.trekTest,undefined,{timeout:12000})
 const result=await page.evaluate(b=>window.trekTest(b),i%2)
 console.log(result)
 assert.ok(result[3].startsWith('TREKQUEST')||result[3].startsWith('Trekquest'))
 assert.equal(result[1],i>=8?4:3)
 if(i===0){
 await page.getByText('Replay',{exact:true}).click()
 console.log(await page.evaluate(()=>window.trekTest(1)))
 }
 if(i===7){
 await page.getByText('Gear shop',{exact:true}).click()
 for(const name of ['Jacket','Climbing kit'])for(let j=0;j<2;j++)await page.getByRole('button',{name:new RegExp('^'+name)}).click({timeout:4000})
 }
 if(i<10)await Promise.all([page.waitForEvent('load',{timeout:15000}),page.evaluate(id=>window.nextTrail(id),i+1)])
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
