// Water one can wade in, streams that are fine close by and plain from afar, stones that suit their place, and
// trees and bushes that stay there while you walk up to them.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
async function open(id,quality=1){
 const page=await browser.newPage({viewport:{width:640,height:400}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
 ;window.requestAnimationFrame=()=>{};applyQuality(${quality},${quality}>=1);folk.parties.forEach(q=>{q.on=false;q.wait=1e9})
 {const named=n=>{const list=[];scene.traverse(o=>{if([o.material].flat()[0]?.name===n)list.push(o)});return list}
 const stand=(x,s,face)=>{p.x=x;p.s=s;p.at=nearest(x,s,p.at).at;walk=motion();yaw=face;hero.root.rotation.y=-face;for(let i=0;i<20;i++)update(1/60);render()}
 window.K={
  // From dry land straight into the water and back out: depth, speed and wetness on the way.
  wade(from,to){
   const s0=stops.reduce((a,b)=>Math.hypot(b.x-from[0],b.s-from[1])<Math.hypot(a.x-from[0],a.s-from[1])?b:a);Object.assign(p,spot(s0.at))
   const cues=[],cue=effects.cue;effects.cue=(n,o)=>{cues.push(n);return cue(n,o)}
   stand(from[0],from[1],Math.atan2(to[0]-from[0],to[1]-from[1]));const out={start:water.deep,deep:0,dry:0,slow:9}
   const go=n=>{for(let i=0;i<n;i++){keys={KeyW:true};update(1/60);if(!water.deep)out.dry=Math.max(out.dry,travelSpeed);if(water.deep>.3&&i>30)out.slow=Math.min(out.slow,travelSpeed);out.deep=Math.max(out.deep,water.deep);if(i%6===0)render()}keys={}}
   go(300);out.wet={...water.self};out.soak=hero.soak.value.toArray();yaw+=Math.PI;go(420);out.end=water.deep;out.after={...water.self};out.cues=cues.filter(n=>n==='splash').length;effects.cue=cue
   return out},
  // Is there a way from the path down beside a bridge into the stream, and from there up to the path on either bank?
  // Looks at every place that steps of the game's own movement lead to.
  ford(at,side){
   const out={deep:0,rise:0,left:[]},m=spot(at),z=spot(at+4),dir=Math.atan2(z.x-m.x,z.s-m.s),wet=(x,s)=>depth(x,s,footing(x,s)),cell=(x,s)=>Math.round(x/.3)+','+Math.round(s/.3)
   const reach=(from,there)=>{const seen=new Set([cell(...from)]),list=[from];walk=motion();hero.root.rotation.y=0
    for(let n=0;n<list.length&&n<9000;n++){const [x,s]=list[n];if(there(x,s))return list[n]
     for(let k=0;k<8;k++){let q=[x,s];for(let i=0;i<9;i++){p.x=q[0];p.s=q[1];p.at=nearest(p.x,p.s,at).at;const h=floor(p.x,p.s);q=glide(p.x+Math.sin(k*Math.PI/4)*.045,p.s+Math.cos(k*Math.PI/4)*.045);out.rise=Math.max(out.rise,floor(...q)-h)}
      const id=cell(...q);if(!seen.has(id)){seen.add(id);list.push(q)}}}}
   const start=spot(at-9*scale);Object.assign(p,start);update(1/90)
   const place=reach([start.x,start.s],(x,s)=>{const off=(x-m.x)*Math.cos(dir)-(s-m.s)*Math.sin(dir);return off*side>1&&Math.hypot(x-m.x,s-m.s)<7&&wet(x,s)>.15});if(!place)return out
   out.deep=wet(...place)
   for(const way of [-9,9]){const e=spot(at+way*scale);out.left.push(!!reach(place,(x,s)=>Math.hypot(e.x-x,e.s-s)<.7))}
   return out},
  // Which pieces of running water are drawn, and how far they are.
  streams(at){Object.assign(p,spot(at));walk=motion();render();render()
   const all=named('stream').filter(m=>m.userData.sight),shown=all.filter(m=>m.visible),fine=all.filter(m=>m.userData.sight[0]<0),plain=all.filter(m=>m.userData.sight[0]>0)
   const holes=plain.filter(q=>{const round=q.userData.sight[2],d=Math.max(0,round.distanceToPoint(camera.position)),near=fine.filter(m=>m.userData.sight[2]===round);return d<1300&&!(d<110?near.length&&near.every(m=>m.visible)&&!q.visible:q.visible&&near.every(m=>!m.visible))}).length
   return {all:all.length,shown:shown.length,holes,close:fine.some(m=>m.visible)}},
  stones(){const kinds=[0,0,0,0];let all=0,moss=0,lichen=0,damp=0,bare=0;for(const m of named('step_stone')){const c=m.instanceColor?.array;if(!c){bare+=m.count;continue}for(let i=0;i<m.instanceMatrix.count;i++){all++;kinds[Math.floor(c[i*3])]++;if(c[i*3]%1>.4)moss++;if(c[i*3+1]>.35)damp++;if(c[i*3+2]>.5)lichen++}}return {all,bare,kinds:kinds.filter(Boolean).length,moss:moss/all,damp:damp/all,lichen:lichen/all}},
  // Walks up to a tree and measures how much of the picture around it is woods, by taking the woods away.
  approach(n){
   const woods=[];scene.traverse(o=>{if(o.isInstancedMesh&&/^fade/.test([o.material].flat()[0].customProgramCacheKey?.()??''))woods.push(o)})
   // Every tree that is drawn as a model somewhere along the trail.
   const found=new Map();for(let k=1;k<20;k++){const q=spot(stops[0].at+(route.finish.at-stops[0].at)*k/20);updateForest(q.x,q.s,renderer.getPixelRatio());for(const o of woods)if(o.castShadow&&o.count)for(let i=0;i<o.count;i++){const m=o.instanceMatrix.array,x=m[i*16+12],s=-m[i*16+14];found.set(x.toFixed(1)+s.toFixed(1),{x,s})}}
   const list=[...found.values()].map(t=>({...t,off:nearest(t.x,t.s).distance})).filter(t=>t.off>4&&t.off<16).sort((a,b)=>a.off-b.off),t=list[Math.floor(list.length*n)];if(!t)return null
   const way=nearest(t.x,t.s),from=spot(way.at),dx=(from.x-t.x)/Math.hypot(from.x-t.x,from.s-t.s),ds=(from.s-t.s)/Math.hypot(from.x-t.x,from.s-t.s),out=[]
   const gl=renderer.getContext(),w=renderer.domElement.width,h=renderer.domElement.height,shot=()=>{renderer.setRenderTarget(null);renderer.render(scene,camera);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
   const y=floor(t.x,t.s);Object.assign(p,from);render()
   for(let d=70;d>2.6;d*=.9){
    const x=t.x+dx*d,s=t.s+ds*d;camera.position.set(x,y+3+d*.25,-s);camera.lookAt(t.x,y+2.2,-t.s);camera.updateMatrixWorld();updateForest(x,s,renderer.getPixelRatio())
    const full=shot(),was=woods.map(o=>o.layers.mask);woods.forEach(o=>o.layers.disableAll());const none=shot();woods.forEach((o,i)=>o.layers.mask=was[i])
    // A box three metres wide and four high round the tree.
    const c=new T.Vector3(t.x,y+2.2,-t.s).project(camera),half=Math.min(w/2,1.5/d/Math.tan(camera.fov*Math.PI/360)*h/2),tall=Math.min(h/2,half*1.35),X=(c.x+1)*w/2,Y=(c.y+1)*h/2;let hit=0,all=0
    for(let j=Math.max(0,Math.floor(Y-tall));j<Math.min(h,Y+tall);j++)for(let i=Math.max(0,Math.floor(X-half));i<Math.min(w,X+half);i++){all++;const k=(j*w+i)*4;if(Math.abs(full[k]-none[k])+Math.abs(full[k+1]-none[k+1])+Math.abs(full[k+2]-none[k+2])>14)hit++}
    out.push([+d.toFixed(1),+(hit/all).toFixed(2)])
   }
   return out}
 }}`})})
 await page.goto(url+'/?play&trail='+id,{timeout:80000});await page.waitForFunction(()=>!!window.K,null,{timeout:80000})
 return {page,errors,run:(name,...a)=>page.evaluate(([n,a])=>K[n](...a),[name,a])}
}
const jobs={
 async wading(){
  const {page,errors,run}=await open('north'),r=await run('wade',[12,339.5],[12.8,345])
  assert.equal(r.start,0);assert.ok(r.deep>.5&&r.deep<.95,'wades to the thighs, not under '+r.deep);assert.ok(r.wet.how>.9&&Math.abs(r.wet.to-r.deep)<.12,JSON.stringify(r.wet))
  assert.deepEqual(r.soak.map(v=>+v.toFixed(2)),[r.wet.to,r.wet.how,r.wet.all].map(v=>+v.toFixed(2)));assert.ok(r.slow<r.dry*.85,'water slows '+r.slow+' '+r.dry)
  assert.equal(r.end,0);assert.ok(r.after.how<r.wet.how&&r.after.how>.5,'still wet on the bank, drying');assert.ok(r.cues>=3)
  assert.deepEqual(errors,[]);console.log('pass wading at the waterfall beach: '+r.deep.toFixed(2)+' m deep, '+r.cues+' splashes');await page.close()
 },
 async streams(){
  const {page,errors,run}=await open('classic');let most=0
  for(const at of [300,8284,14260,17800]){const r=await run('streams',at);most=Math.max(most,r.all);assert.equal(r.holes,0,'a stream has a gap at '+at);if(at!==300)assert.ok(r.close,'fine water at the ford '+at);assert.ok(r.shown<r.all*.35,r.shown+' of '+r.all+' pieces drawn')}
  // Stones are laid only near the walker: count them up at the alpine meadow and down on the staircase, and look at both together.
  const high=await run('stones');await run('streams',300);const low=await run('stones'),all=high.all+low.all,share=k=>(high[k]*high.all+low[k]*low.all)/all
  const s={all,bare:high.bare+low.bare,kinds:Math.min(high.kinds,low.kinds),moss:share('moss'),lichen:share('lichen')};assert.ok(s.all>300,JSON.stringify(s));assert.equal(s.bare,0);assert.equal(s.kinds,4);assert.ok(s.moss>.1&&s.moss<.9&&s.lichen>.02,JSON.stringify(s))
  assert.deepEqual(errors,[]);console.log('pass classic: '+most+' pieces of running water without gaps, step stones of '+s.kinds+' rocks');await page.close()
 },
 async fords(){
  const {page,errors,run}=await open('classic')
  for(const at of [5781,8285,9152,12366,15167])for(const side of [-1,1]){const r=await run('ford',at,side)
   assert.ok(r.deep>.15,'down to the stream at '+at+JSON.stringify(r));assert.ok(r.left.every(Boolean)&&r.left.length===2,'out of the stream at '+at+JSON.stringify(r));assert.ok(r.rise<.56,'no sudden step up at '+at+JSON.stringify(r))}
  assert.deepEqual(errors,[]);console.log('pass into the streams beside the fords and out again on both banks');await page.close()
 },
 async kitStones(){
  for(const id of ['south','north']){const {page,errors,run}=await open(id),s=await run('stones');assert.ok(s.all>3000);assert.equal(s.bare,0);assert.equal(s.kinds,4);assert.ok(s.moss>.01);assert.deepEqual(errors,[]);console.log('pass',id,'step stones suit their place',JSON.stringify(s));await page.close()}
 },
 async trees(){
  for(const id of (process.env.TREKS??'classic,south,north,tilicho').split(',')){
   const {page,errors,run}=await open(id)
   for(const n of [.2,.7]){const r=await run('approach',n);assert.ok(r,id+' has trees near the path');if(process.env.SHOW)console.log(id,JSON.stringify(r));const least=r.reduce((a,b)=>b[1]<a[1]?b:a);assert.ok(least[1]>.04,id+': a tree is gone at '+least[0]+' m '+JSON.stringify(r))
    for(let i=1;i<r.length;i++)assert.ok(r[i][1]>r[i-1][1]*.45,id+': a tree suddenly thins out at '+r[i][0]+' m '+JSON.stringify(r))}
   assert.deepEqual(errors,[]);console.log('pass',id,'trees stay while walking up to them');await page.close()
  }
 }
}
const wanted=(process.env.ONLY??Object.keys(jobs).join()).split(',')
try{for(const name of wanted)await jobs[name]()}finally{await browser.close()}
