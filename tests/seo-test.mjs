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
// A readable page for every trek: words, facts with sources, pictures and links that work, all without scripts.
const links=new Set,list=await (await fetch(url+'/treks/')).text(),open=[...list.matchAll(/href="(\/treks\/[a-z-]+\/)"/g)].map(m=>m[1])
assert.equal(new Set(open).size,9,'nine treks');const titles=new Set,texts=new Set
for(const path of open){
 const text=await (await fetch(url+path)).text(),title=text.match(/<title>([^<]{20,})<\/title>/)?.[1],about=text.match(/name="description" content="([^"]{80,330})"/)?.[1]
 assert.ok(title&&about,path+' title and description');titles.add(title);texts.add(about)
 assert.match(text,new RegExp('rel="canonical" href="[^"]*'+path+'"'));assert.match(text,/Check before you travel/);assert.match(text,/For a real trek in Nepal/);assert.match(text,/ntb\.gov\.np/);assert.ok((text.match(/<li><b>/g)??[]).length>=8,path+' stops')
 assert.match(text,/href="\/\?trail=[a-z]+">Walk this trek in 3D/);assert.ok(!/<script src|type="module"/.test(text),'no scripts');JSON.parse(text.match(/ld\+json">(.*?)<\/script>/)[1])
 for(const m of text.matchAll(/(?:href|src)="(\/[^"?]*)"/g))links.add(m[1])
}
assert.equal(titles.size,9);assert.equal(texts.size,9)
// A page that is not there would come back as the game itself.
await Promise.all([...links].filter(p=>p!=='/').map(async p=>{const r=await fetch(url+p),kind=r.headers.get('content-type');assert.ok(r.ok&&(/\.(webp|jpg|png|svg)$/.test(p)?kind.startsWith('image/'):/\.txt$/.test(p)?kind.startsWith('text/plain'):!(await r.text()).includes('id="cover"')),p+' '+kind)}))
console.log('pass a readable page for each trek,',links.size,'links work')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:640,height:400}}),errors=[]
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.goto(url+'/?play&trail=tilicho',{timeout:80000});await page.waitForFunction(()=>document.title.includes('Tilicho'),null,{timeout:80000})
const head=await page.evaluate(()=>{const all=s=>[...document.querySelectorAll(s)].map(e=>e.content??e.href??e.textContent);return {title:document.title,titles:all('title').length,text:all('meta[name=description]'),og:all('meta[property="og:title"]'),link:all('link[rel=canonical]'),facts:JSON.parse(all('script[type="application/ld+json"]')[0])}})
assert.equal(head.titles,1);assert.equal(head.text.length,1,'one description');assert.match(head.text[0],/Tilicho Lake/);assert.equal(head.og.length,1);assert.match(head.og[0],/Tilicho/);assert.deepEqual(head.link,[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(match=>match[1]));assert.equal(head.facts['@type'],'VideoGame')
assert.deepEqual(errors,[]);console.log('pass the trek\'s own title, description and link:',head.title);await browser.close();console.log('SEO checks passed')
