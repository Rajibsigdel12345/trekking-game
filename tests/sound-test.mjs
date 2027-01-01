// The sound of the land, and the switch for it. Measures what would reach the loudspeaker.
// Start the game first: npx vite --port 5175, then TREK_URL=http://localhost:5175 node tests/sound-test.mjs
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const base=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--autoplay-policy=no-user-gesture-required']})
const errors=[]
const page=await browser.newPage({viewport:{width:960,height:540}});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()))
await page.addInitScript(()=>{
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(to,...rest){
  if(to instanceof AudioDestinationNode){const a=window.meter=to.context.createAnalyser();a.fftSize=32768;window.ways=(window.ways??0)+1;connect.call(this,a)}
  return connect.call(this,to,...rest)
 }
 // The loudest of a few looks, as the root mean square.
 window.hear=()=>{const d=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(d);return Math.sqrt(d.reduce((n,v)=>n+v*v,0)/d.length)}
})
const got=[];page.on('response',r=>/\/sound\//.test(r.url())&&got.push([r.status(),r.url().split('/').pop()]))
await page.goto(base+'/?play&trail=south');await page.waitForFunction(()=>!document.getElementById('cover'),null,{timeout:80000})
assert.deepEqual(got,[],'recordings wait until the game is heard')
const level=async()=>{let most=0;for(let i=0;i<5;i++){await page.waitForTimeout(300);most=Math.max(most,await page.evaluate(()=>hear()))}return most}
await page.keyboard.press('w');await page.waitForFunction(()=>window.meter,null,{timeout:5000})
await page.waitForTimeout(4000)
assert.equal(await page.evaluate(()=>ways),1,'one way to the loudspeaker')
const names=got.map(g=>g[1]).sort();assert.ok(names.includes('birds.mp3'),'birds on a clear morning: '+names);for(const [status] of got)assert.ok(status===200||status===206,'found '+JSON.stringify(got))
const on=await level();assert.ok(on>.0015,'something is heard '+on);console.log('pass the land is heard',on.toFixed(4),names.join(' '))
// J switches everything off and on again, and the choice stays.
await page.keyboard.press('j');await page.waitForTimeout(900);const off=await level();assert.ok(off<1e-5,'silent '+off);assert.match(await page.textContent('#toast'),/Sound off/)
await page.reload();await page.waitForFunction(()=>!document.getElementById('cover'),null,{timeout:80000})
await page.keyboard.press('w');await page.waitForTimeout(2500);assert.ok(await level()<1e-5,'still silent after the game was opened again');console.log('pass off is silent, also the next time')
// On again in the menu, then quiet in the settings.
await page.keyboard.press('Escape');await page.getByRole('button',{name:/^Sound: off/}).click();await page.getByRole('button',{name:/^Sound: on/}).waitFor()
await page.getByRole('button',{name:'Settings'}).click();await page.getByRole('button',{name:/^Sound: on/}).click();await page.getByRole('button',{name:/^Sound: quiet/}).waitFor()
assert.deepEqual(await page.evaluate(()=>{const u=JSON.parse(localStorage.trek);return [!!u.mute,!!u.quiet]}),[false,true]);console.log('pass on, quiet and off in the menus')
assert.deepEqual(errors,[]);await browser.close();console.log('Sound checks passed')
