// Lakes: real depth, a mirror image of the mountains, ice with snow, nothing drawn when far away.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
// places: number in the list, name, where to stand (metres along, metres aside), least depth in the middle. On classic: metres of the mapped path.
// 650 m along is more than 200 m from any lake on both treks.
// The middle of the Phutphute pool lies close to the beach, so it is shallow there.
async function trek(id,places,count){
 const page=await browser.newPage({viewport:{width:900,height:560}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
 ;window.requestAnimationFrame=()=>{}
 {const L=scene.userData.lakes,half=v=>{const s=v>>15?-1:1,e=v>>10&31,f=v&1023;return e?s*2**(e-15)*(1+f/1024):s*2**-14*f/1024}
 window.K={
  names:()=>L?.list.map(q=>q.mesh.material.customProgramCacheKey()),
  bed(i){const q=L.list[i],w=q.map.width,h=q.map.height,a=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(q.map,0,0,w,h,a)
   const deep=(x,y)=>a[(y*w+x)*4+1]/255*24;let shore=0,wet=0;for(let k=0;k<a.length;k+=4){if(a[k]<60)shore++;if(a[k]>95)wet++}
   return {middle:deep(w>>1,h>>1),shore:shore/w/h,wet:wet/w/h}},
  look(i,s,d){const q=L.list[i];Object.assign(p,spot(kit?stops.reduce((a,b)=>Math.abs(b.s-s)<Math.abs(a.s-s)?b:a).at:s));if(!kit)s=p.s;render()
   camera.position.set(p.x+d,Math.max(floor(p.x+d,s),q.y)+3,-s);camera.lookAt(q.x,q.y+1,q.z);camera.updateMatrixWorld()
   for(let k=0;k<4;k++)draw(air,p.time+k*.02,true,false)
   const t=L.image,w=t.width,h=t.height,a=new Uint16Array(w*h*4);renderer.readRenderTargetPixels(t,0,0,w,h,a)
   let n=0,sum=0,square=0;for(let k=0;k<a.length;k+=404){const v=(half(a[k])+half(a[k+1])+half(a[k+2]))/3;n++;sum+=v;square+=v*v}
   return {seen:q.own.seen.value,mean:sum/n,spread:Math.sqrt(square/n-(sum/n)**2)}},
  far(s){Object.assign(p,spot(s));render();render();return L.list.map(q=>q.own.seen.value)}
 }}`})})
 await page.goto(url+'/?play&trail='+id,{timeout:80000});await page.waitForFunction(()=>!!window.K,null,{timeout:80000})
 const names=await page.evaluate(()=>K.names())
 if(!count){assert.equal(names,undefined);console.log('pass',id,'has no still water');await page.close();return}
 assert.equal(names.length,count);assert.ok(names.every(n=>n.startsWith('water')));console.log('pass',id,'every lake has the new water ('+count+')')
 for(const [i,name,s,d,least] of places){
  const bed=await page.evaluate(i=>K.bed(i),i)
  assert.ok(bed.middle>least,name+' is '+bed.middle.toFixed(1)+' m deep in the middle');assert.ok(bed.shore>.01&&bed.wet>.2,name+' has a shore and water '+JSON.stringify(bed))
  const image=await page.evaluate(([i,s,d])=>K.look(i,s,d),[i,s,d])
  assert.ok(image.seen>.5&&image.mean>.02&&image.spread>.02,name+' mirrors its surroundings '+JSON.stringify(image))
  console.log('pass',name,bed.middle.toFixed(1)+' m deep, mirrors the scene')
 }
 assert.ok((await page.evaluate(()=>K.far(650))).every(v=>v===0));console.log('pass',id,'no mirror picture away from the lakes')
 assert.deepEqual(errors,[]);await page.close()
}
await Promise.all([
 trek('tilicho',[[0,'tarn',1034,-12,1],[1,'Tilicho Lake',1119,-2,8]],2),
 trek('north',[[2,'Panchakunda Lake',1066,-9,1.5],[0,'dam pond',14,-3.5,1.5],[1,'Phutphute pool',334,13,.5]],3)
])
await Promise.all([trek('south',[[0,'the small lake before ABC',957,3,1]],1),trek('classic',[[0,'the small lake before ABC',19356,0,1]],1)])
await browser.close();console.log('Lake checks passed')
