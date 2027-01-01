// The first lesson (by doing it, with keys and with thumbs) and the notes about real trekking.
// Start the game first: npx vite --port 5175, then TREK_URL=http://localhost:5175 node tests/notes-test.mjs (ONLY=keys,thumbs,notes,passport)
import {chromium,devices} from 'playwright-core'
import assert from 'node:assert/strict'
const base=process.env.TREK_URL??'http://localhost:5173',only=process.env.ONLY?.split(','),shots=process.env.SHOTS
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11']})
const errors=[]
// Who wants less motion gets no opening flight, so that the lesson begins at once.
async function open(options,saved){
 const context=await browser.newContext({...options,reducedMotion:'reduce'}),page=await context.newPage()
 if(saved)await page.addInitScript(saved=>{if(!localStorage.trek)localStorage.trek=JSON.stringify(saved)},saved)
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()))
 return page
}
const ready=page=>page.waitForFunction(()=>!document.getElementById('cover'),null,{timeout:80000})
const title=(page,t)=>page.waitForFunction(t=>{const q=document.getElementById('tip');return q&&!q.hidden&&q.querySelector('b').textContent===t},t,{timeout:20000})
const closed=page=>page.waitForFunction(()=>document.getElementById('tip').hidden,null,{timeout:20000})
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.trek))
const shot=(page,name)=>shots?page.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:88}):0
const parts={
 async keys(){
  const page=await open({viewport:{width:1280,height:720}});await page.goto(base);await page.locator('#cover .trek[data-id=south]').click();await ready(page)
  await title(page,'Walk');await shot(page,'lesson-1');await page.keyboard.down('w');await title(page,'Look round');await page.keyboard.up('w')
  await page.mouse.move(600,400);for(let i=0;i<8;i++){await page.mouse.move(600+i*50,400);await page.waitForTimeout(60)}
  await title(page,'Run');await page.keyboard.down('Shift');await page.keyboard.down('w');await title(page,'Everything else');await page.keyboard.up('w');await page.keyboard.up('Shift')
  await shot(page,'lesson-4');await page.keyboard.press('Enter');await closed(page);assert.equal((await saved(page)).guided,true)
  await page.reload();await ready(page);await page.waitForTimeout(1500);assert.ok(await page.locator('#tip').isHidden(),'not a second time')
  // Again when asked for.
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'Settings'}).click();await page.getByRole('button',{name:'Show me the controls'}).click();await title(page,'Walk')
  await page.keyboard.press('Enter');await closed(page);console.log('pass the first lesson with keys')
 },
 async thumbs(){
  const page=await open({...devices['Pixel 7 landscape']});await page.goto(base);await page.locator('#cover .trek').first().tap();await ready(page)
  await title(page,'Walk');await page.waitForTimeout(500);await shot(page,'lesson-phone')
  const cdp=await page.context().newCDPSession(page),touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))})
  const b=await page.locator('#touch .stick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
  await touch('touchStart',[x,y,1]);await touch('touchMove',[x,y-45,1]);await title(page,'Look round')
  // The other thumb looks round while the first one walks on.
  await touch('touchStart',[x,y-45,1],[520,150,2]);for(let i=1;i<9;i++){await touch('touchMove',[x,y-45,1],[520+i*24,150,2]);await page.waitForTimeout(50)}
  await title(page,'Run');await touch('touchEnd',[x,y-45,1],[712,150,2]);await touch('touchStart',[x,y,3]);await touch('touchMove',[x,y-130,3]);await title(page,'Everything else');await touch('touchEnd',[x,y-130,3])
  await page.locator('#tip button').tap();await closed(page);console.log('pass the first lesson with thumbs')
 },
 async notes(){
  // Lukla lies at 2,850 metres: reason enough for the note about thin air.
  const page=await open({viewport:{width:1280,height:720}});await page.goto(base+'/?play&trail=ebc');await ready(page)
  assert.ok(await page.locator('#tip').isHidden(),'no lesson on a straight link')
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.keyboard.down('w');await page.waitForTimeout(1500);await page.keyboard.up('w')
  await page.waitForFunction(()=>{const q=document.getElementById('tip');return q&&!q.hidden},null,{timeout:45000})
  assert.equal(await page.textContent('#tip b'),'Thin air begins');assert.match(await page.textContent('#tip small'),/Real trekking · CDC/);await shot(page,'note')
  // It does not stop the walker, and a key closes it.
  const before=await page.textContent('#objective');await page.keyboard.down('w');await page.waitForTimeout(2500);await page.keyboard.up('w');assert.notEqual(await page.textContent('#objective'),before)
  await page.keyboard.press('Enter');await closed(page);assert.deepEqual((await saved(page)).noted,['height'])
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'Journal'}).click();await page.getByRole('button',{name:'Notes from the trail'}).click()
  assert.equal(await page.locator('.advice>span').count(),8);assert.ok(await page.locator('.advice a[href^="https://"]').count()>=8);await shot(page,'notes')
  await page.getByRole('button',{name:'Notes while walking: on'}).click();await page.getByRole('button',{name:'Notes while walking: off'}).waitFor();assert.equal((await saved(page)).notes,false);console.log('pass notes about real trekking')
 },
 async passport(){
  // Somebody who walked three treks, one of them before there was a passport.
  const user={xp:900,credits:50,clears:[0],reputation:20,gear:[0,0,0],wear:[100,100,100],food:2,water:1,active:0,history:[],guided:true,kitClears:{south:1,ebc:1,mardi:1},stamps:{ebc:'2026-12-30',mardi:'2027-01-01'}}
  const page=await open({...devices['Pixel 7 landscape']},user);await page.goto(base+'/?play&trail=mardi');await ready(page)
  await page.locator('#touch .pause').tap();await page.getByRole('button',{name:'Journal'}).tap();await page.getByRole('button',{name:'Trek passport: 3 of 9'}).tap()
  assert.equal(await page.locator('.passport>span').count(),9);assert.equal(await page.locator('.passport .got').count(),3)
  const wide=await page.evaluate(()=>{const a=document.querySelector('article');return a.scrollWidth-a.clientWidth});assert.ok(wide<2,'fits the card '+wide);await page.waitForTimeout(400);await shot(page,'passport');console.log('pass the trek passport')
 }
}
// Two at a time: four games at once are too much for one graphics card.
const todo=Object.keys(parts).filter(n=>!only||only.includes(n)),lane=async()=>{for(let n;n=todo.shift();)await parts[n]()}
await Promise.all([lane(),lane()])
assert.deepEqual(errors,[]);await browser.close();console.log('Notes checks passed')
