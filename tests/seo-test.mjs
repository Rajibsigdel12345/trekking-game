// What search engines, shared links and phones read: before any script runs, and with the trek's own words after.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const html=await (await fetch(url+'/')).text()
assert.match(html,/<title>TrekQuest \|[^<]{20,}<\/title>/);assert.match(html,/<meta [^>]*name="description" content="[^"]{80,320}">/);assert.ok(!html.includes('{{site}}'))
for(const name of ['og:title','og:description','og:image','twitter:card'])assert.ok(html.includes(`"${name}"`),name)
for(const file of ['/icon.svg','/icons/icon-32.png','/icons/icon-180.png','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable.png','/social.jpg']){const r=await fetch(url+file);assert.ok(r.ok&&r.headers.get('content-type').startsWith('image/'),file)}
const app=await (await fetch(url+'/manifest.webmanifest')).json();assert.equal(app.display,'fullscreen');assert.equal(app.orientation,'landscape');for(const i of app.icons)assert.ok((await fetch(url+i.src)).ok,i.src)
console.log('pass page head, icons and app file without scripts')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:640,height:400}}),errors=[]
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.goto(url+'/?play&trail=tilicho',{timeout:80000});await page.waitForFunction(()=>document.title.includes('Tilicho'),null,{timeout:80000})
const head=await page.evaluate(()=>{const all=s=>[...document.querySelectorAll(s)].map(e=>e.content??e.href??e.textContent);return {title:document.title,titles:all('title').length,text:all('meta[name=description]'),og:all('meta[property="og:title"]'),link:all('link[rel=canonical]'),facts:JSON.parse(all('script[type="application/ld+json"]')[0])}})
assert.equal(head.titles,1);assert.equal(head.text.length,1,'one description');assert.match(head.text[0],/Tilicho Lake/);assert.equal(head.og.length,1);assert.match(head.og[0],/Tilicho/);assert.deepEqual(head.link,[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(match=>match[1]));assert.equal(head.facts['@type'],'VideoGame')
assert.deepEqual(errors,[]);console.log('pass the trek\'s own title, description and link:',head.title);await browser.close();console.log('SEO checks passed')
