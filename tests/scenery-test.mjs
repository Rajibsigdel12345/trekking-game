// Guards gameplay while scenery changes: walkable heights and obstacles must
// match the recording made before the trail kit was added. Use --record to renew it.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const url=process.env.TREK_URL??'http://localhost:5173'
const file=new URL('./scenery-golden.json',import.meta.url)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:400}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1500))})
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
   const {point}=await import("/geography.js")
   window.gameplay=async()=>{
    const hash=async list=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(list.join('|'))))].map(b=>b.toString(16).padStart(2,'0')).join('')
    const heights=[]
    for(let at=0;at<=route.distanceMeters;at+=4){
     const p=point(at),q=point(at+8),a=Math.atan2(q.x-p.x,q.s-p.s)
     for(const d of [-11,-6,-3,-1,-.5,0,.5,1,3,6,11])heights.push(floor(p.x+d*Math.cos(a),p.s-d*Math.sin(a)).toFixed(4))
    }
    const solid=obstacles.map(o=>[o.x.toFixed(4),o.s.toFixed(4),o.r,(o.crown??-1).toFixed(4),!!o.house].join())
    return {heights:heights.length,heightsHash:await hash(heights),obstacles:solid.length,obstaclesHash:await hash(solid)}
   }`})
 })
 await page.goto(url,{timeout:90000})
 await page.waitForFunction(()=>!!window.gameplay,null,{timeout:90000})
 const state=await page.evaluate(()=>window.gameplay())
 console.log(state)
 if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(state,null,1)+'\n')
 else assert.deepEqual(state,JSON.parse(await readFile(file,'utf8')))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
