// The facts of the real treks on the start page and in the menu; selfies with the name of the trek, wide and tall,
// large and with a share button; and the anonymous counter, which is off without an address and when nobody wants it.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const phone={viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true},desk={viewport:{width:1280,height:720}}
async function start(options,path,setup){
 const context=await browser.newContext({...options,acceptDownloads:true}),page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{window.sent=[];navigator.canShare=d=>!!d.files?.length;navigator.share=async d=>{sent.push({name:d.files[0].name,text:d.text,bytes:d.files[0].size})}})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
 ;window.D={size:()=>[renderer.domElement.width,renderer.domElement.height,renderer.domElement.style.width],wanted:()=>[pane.w,pane.h].map(n=>Math.floor(n*detail*renderer.getPixelRatio())).concat(pane.w+'px'),busy:()=>room.busy,near(i){const q=spot(stops[i].at-3);Object.assign(p,{x:q.x,s:q.s,at:stops[i].at-3,next:i});yaw=aim(p,stops[i])},next:()=>p.next}`})})
 await setup?.(page,context)
 await page.goto(url+path,{timeout:80000})
 return {context,page,ready:()=>page.waitForFunction(()=>window.D&&!document.getElementById('cover'),null,{timeout:90000}),end:async()=>{assert.deepEqual(errors,[]);await context.close()}}
}
async function cards(){
 const a=await start(phone,'/'),{page}=a;await page.waitForSelector('#cover .trek')
 assert.equal(await page.locator('#cover [data-real]').count(),9);await page.tap('[data-real=manaslu]')
 const words=await page.textContent('#cover .facts');for(const part of [/5,106 m/,/Restricted area permit/,/NPR 3,000/,/Check before you travel/,/shortened/])assert.match(words,part)
 const links=await page.evaluate(()=>[...document.querySelectorAll('.facts a')].map(a=>[a.href,a.target,a.rel]));assert.ok(links.length>=4&&links.some(l=>l[0].startsWith('https://ntb.gov.np/'))&&links.every(l=>l[1]==='_blank'&&l[2]==='noopener'))
 // The card can be read to its end, and the trek started from it.
 const box=await page.evaluate(()=>{const c=document.getElementById('cover');c.scrollTop=9999;const r=document.querySelector('#cover .go').getBoundingClientRect();return [r.bottom<=innerHeight,r.width>40]});assert.deepEqual(box,[true,true])
 await page.tap('[data-back]');assert.equal(await page.locator('#cover .trek').count(),9);await a.end()
 const b=await start(desk,'/?play&trail=langtang');await b.ready();await b.page.keyboard.press('Escape');await b.page.click('article button:text-is("Trek facts")')
 assert.match(await b.page.textContent('article .facts'),/Syabrubesi/);assert.equal(await b.page.evaluate(()=>getComputedStyle(document.querySelector('article .facts dl')).display),'grid')
 await b.page.click('article button:text-is("Back")');await b.page.click('article button:text-is("Choose a trek")');assert.equal(await b.page.locator('article .tile').count(),9);await b.page.click('article .tile:nth-of-type(5) .real');assert.match(await b.page.textContent('article'),/Sagarmatha National Park/);await b.end()
 console.log('pass trek facts')
}
const png=async download=>{const b=await readFile(await (await download).path());assert.equal(b.toString('latin1',1,4),'PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)]}
// How much of the gold of the address stands in the lower part of a saved picture.
const gold=async(page,download)=>{const data=(await readFile(await (await download).path())).toString('base64');return page.evaluate(async data=>{const i=new Image();i.src='data:image/png;base64,'+data;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const y=Math.round(i.height*.84),d=g.getImageData(0,y,i.width,i.height-y).data;let n=0;for(let k=0;k<d.length;k+=4)if(Math.abs(d[k]-255)<4&&Math.abs(d[k+1]-202)<4&&Math.abs(d[k+2]-54)<6)n++;return n},data)}
async function selfie(){
 const a=await start(phone,'/?play&trail=south'),{page}=a;await a.ready()
 await page.tap('[data-more]');await page.tap('#touch [data-key=KeyP]');await page.waitForSelector('#photo:not([hidden])')
 assert.ok(!await page.locator('#photo [data-share]').isVisible(),'nothing to share yet')
 const take=async()=>{const d=page.waitForEvent('download');await page.tap('#capture');const size=await png(d);await page.waitForFunction(()=>!D.busy());return [size,d]}
 const [wide,one]=await take();assert.ok(wide[0]>=844*2&&Math.abs(wide[0]/wide[1]-844/390)<.02,'large '+wide);assert.ok(await gold(page,one)>300,'the address is on it')
 await page.tap('#photo [data-share]');const sent=await page.evaluate(()=>window.sent);assert.equal(sent.length,1);assert.match(sent[0].name,/^TrekQuest-.+\.png$/);assert.match(sent[0].text,/trekkinggame\.com\/\?trail=south/);assert.ok(sent[0].bytes>3e5)
 await page.tap('#photo [data-tall]');await page.tap('#photo [data-name]');const [tall,two]=await take();assert.deepEqual(tall,[1080,1920]);assert.ok(await gold(page,two)<60,'clean when asked')
 await page.tap('#exitPhoto');// A phone sets its own sharpness all the time, so the screen is compared with what the game wants at that moment.
 const [now,wanted]=await page.evaluate(()=>[D.size(),D.wanted()]);assert.deepEqual(now,wanted,'the screen has its own size again');assert.ok(!await page.evaluate(()=>document.body.classList.contains('tall')));await a.end()
 console.log('pass selfies to share')
}
async function counting(){
 const at='https://counter.test/count'
 const run=async(path,address,refuse)=>{
  const seen=[],a=await start(desk,path,async(page,context)=>{
   if(refuse)await page.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true}))
   await context.route(at+'*',r=>{const q=new URL(r.request().url()).searchParams;seen.push([q.get('p'),q.get('e'),Object.keys(r.request().headers()).includes('cookie')]);return r.fulfill({status:200,contentType:'image/gif',body:''})})
   if(address)await page.route('**/measure.js*',async r=>{const response=await r.fetch(),body=(await response.text()).replace(/import\.meta\.env\?\.VITE_COUNT_URL/,JSON.stringify(at));await r.fulfill({response,body})})
  });await a.ready()
  await a.page.evaluate(()=>D.near(1));await a.page.keyboard.down('w');await a.page.waitForFunction(()=>D.next()>1,null,{timeout:20000});await a.page.keyboard.up('w');await a.page.waitForTimeout(300)
  await a.page.keyboard.press('Escape');await a.page.click('article button:text-is("Settings")');const offered=await a.page.locator('article button:has-text("Anonymous counting")').count();await a.end();return [seen,offered]
 }
 const [seen,offered]=await run('/?play&trail=mardi',true);assert.deepEqual(seen.map(s=>s[0]),['start/mardi/computer','reach/mardi/02-forest-camp/computer']);assert.ok(seen.every(s=>s[1]==='true'&&!s[2]));assert.equal(offered,1)
 assert.deepEqual(await run('/?play&trail=mardi',false),[[],0],'silent without an address');assert.deepEqual(await run('/?play&trail=mardi',true,true),[[],0],'silent for those who do not want it')
 console.log('pass anonymous counting')
}
const jobs={cards,selfie,counting}
try{for(const name of (process.env.ONLY??Object.keys(jobs).join()).split(','))await jobs[name]();console.log('Sharing checks passed')}finally{await browser.close()}
