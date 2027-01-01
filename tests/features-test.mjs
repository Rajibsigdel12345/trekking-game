// Covers menus, camp services, weather keys, presets, resume, rescue and touch defaults.
import {chromium,devices} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const hook=async page=>page.route('**/main.js*',async r=>{
 const response=await r.fetch()
 await r.fulfill({response,body:await response.text()+`
  const {point}=await import("/geography.js")
  window.T={
   state:()=>JSON.parse(JSON.stringify({p,c,energy,air,ride,jog,assist,user,fog:scene.fog.density,panel:!panel.hidden,text:article.innerText,toast:$('toast').textContent,ratio:renderer.getPixelRatio(),shadow:renderer.shadowMap.enabled,peaks:peaks.active})),
   go:at=>{Object.assign(p,point(at));walk=motion()},set:(k,v)=>{c[k]=v},give:v=>{user.credits=v},weather:w=>{air={...air,w}},done:()=>{p.next=stops.length}}
 `})
})
const ready=page=>page.waitForFunction(()=>!!window.T,null,{timeout:80000})
async function desktop(){
 const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
 await hook(page);await page.goto(url+'/?play',{timeout:80000});await ready(page)
 const get=()=>page.evaluate(()=>window.T.state()),key=k=>page.keyboard.press(k),click=name=>page.getByRole('button',{name}).first().click()
 const ok=(name,v)=>{assert.ok(v,name);console.log('pass',name)}
 await key('e');ok('guide talks at New Bridge',(await get()).text.includes('Modi Khola'))
 await click('Follow trail with W');ok('guide starts assist',(await get()).assist)
 await key('f');ok('F toggles assist off',!(await get()).assist)
 await key('c');ok('C toggles jog',(await get()).jog)
 await page.evaluate(()=>{T.set('fatigue',60);T.set('water',40);T.set('food',30);T.give(500)})
 await key('r');ok('R rests at camp',(await get()).c.fatigue<25&&(await get()).c.water>99)
 await key('i');ok('I opens pack',(await get()).text.includes('Trail pack')||(await get()).text.includes('credits'))
 const food=(await get()).c.food;await click('Use food');ok('use food',(await get()).c.food>food+40)
 let cr=(await get()).user.credits;await click(/^Buy food/);ok('buy supplies',(await get()).user.credits===cr-10)
 await click(/^Boots ↑/);ok('buy gear',(await get()).user.gear[0]===1&&(await get()).user.credits===cr-100)
 await click('Back');ok('pause menu',(await get()).text.includes('Trek paused'))
 await click('Journal');ok('journal opens',(await get()).text.includes('XP'));await click('Back')
 for(const [name,ratio,shadow] of [['Low',.65,false],['Medium',.85,false],['Epic',1.25,true],['High',1,true]]){
  await click('Settings');await click(name);const s=await get();ok('preset '+name,s.ratio===ratio&&s.shadow===shadow&&s.user.quality[0]===ratio);await key('Escape')
 }
 await key('Escape')
 await key('h');ok('H cycles fog',['on','off'].includes((await get()).user.fog))
 await key('g');ok('G opens peaks',(await get()).peaks)
 const labels=await page.evaluate(()=>{const out=[];for(let i=0;i<3;i++){out.push(...[...document.querySelectorAll('#lookout span')].map(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom>0&&r.bottom<innerHeight}));document.querySelectorAll('#lookout button')[1].click()}return out})
 await page.waitForTimeout(400);ok('peak labels',labels.length===4)
 const pts=[];for(let i=0;i<3;i++){pts.push(...await page.evaluate(()=>[...document.querySelectorAll('#lookout span')].map(e=>[parseFloat(e.style.left)/innerWidth,parseFloat(e.style.top)/100])));await key('ArrowRight');await page.waitForTimeout(350)}
 ok('peak labels on screen '+JSON.stringify(pts.map(p=>p.map(v=>+v.toFixed(2)))),pts.every(([a,b])=>a>.05&&a<.95&&b>.08&&b<.8))
 await key('g');ok('G closes peaks',!(await get()).peaks)
 await page.evaluate(()=>{T.go(4000)});await key('e');ok('guide only at start',(await get()).toast.includes('guide is at New Bridge'))
 await page.evaluate(()=>dispatchEvent(new Event('pagehide')))
 await page.reload();await ready(page);let s=await get();ok('reload resumes trek and gear',Math.abs(s.p.at-4000)<40&&s.user.gear[0]===1&&s.user.quality[0]===1)
 await page.evaluate(()=>T.done());await key('t');s=await get();ok('T toggles snow at base camp',[0,6].includes(s.air.w))
 await key('t');ok('T toggles back',(await get()).air.w!==s.air.w)
 await page.evaluate(()=>{T.set('health',.0001);T.set('strain',95);document.activeElement.blur()})
 // Survival is paused in free roam, so resume the trek first.
 await page.evaluate(()=>dispatchEvent(new Event('pagehide')));await page.reload();await ready(page)
 await page.evaluate(()=>{T.set('strain',99);T.set('health',.001)})
 await page.waitForFunction(()=>T.state().text.includes('Rescue'),null,{timeout:8000});ok('rescue at zero health',true)
 await click('Restart');s=await get();ok('restart returns to New Bridge',s.p.at===-3888&&s.c.health>99)
 assert.deepEqual(errors,[]);await page.close()
}
async function phone(){
 const context=await browser.newContext({...devices['Pixel 7 landscape']}),page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
 await hook(page);await page.goto(url+'/?play',{timeout:80000});await ready(page);await page.waitForTimeout(600)
 const s=await page.evaluate(()=>T.state())
 assert.equal(s.ratio,.65);assert.equal(s.shadow,false);assert.equal(s.user.quality,undefined);assert.deepEqual(errors,[])
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT})
 console.log('pass touch device starts on Low without saving it')
}
try{await Promise.all([desktop(),phone()]);console.log('Feature checks passed')}finally{await browser.close()}
