// Over every bridge on every trek, both ways, on foot and with every ride, holding W as a player does.
// TREKS=classic,south,... and RIDES=0,1,2,3 pick; TREK_URL sets the server.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173',treks=(process.env.TREKS??'classic,south,north,tilicho,ebc,mardi,manaslu,phoksundo,langtang').split(','),rides=(process.env.RIDES??'0,1,2,3').split(',').map(Number)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(const trek of treks){
  const page=await browser.newPage({viewport:{width:480,height:300}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
;window.requestAnimationFrame=()=>{};const kitTrail=kit&&await import('/kit/terrain.js'),mapLines=(await import('/mapped.js')).features
window.crossings=()=>kit?[...kitTrail.BRIDGES.map(b=>[b.t0,b.t0+b.length]),...(kit.T.brooks??[]).map(t=>[t-4.6,t+4.6])].map(l=>l.map(t=>t-kitTrail.START)):[...mapLines.bridges,...mapLines.fords]
// From two metres beside the path, looking ahead and correcting three times a second, as a player does.
window.beside_=(a,z,kind,way,off)=>{
 const unit=kit?1:scale,from=way>0?a-12*unit:z+12*unit,to=way>0?z+6*unit:a-6*unit,q=spot(from),n=spot(from+way*2*unit),h=Math.atan2(n.x-q.x,n.s-q.s)
 Object.assign(p,{x:q.x+off*Math.cos(h),s:q.s-off*Math.sin(h),at:q.at});ride=kind;walk=motion();machine.v=0;energy=c.health=100;p.next=Math.max(1,stops.findIndex(s=>s.at>p.at+4));assist=false
 let best=p.at,still=0
 for(let i=0;i<60*(40+(z-a)/unit)&&way*(to-p.at)>0&&still<260;i++){
  if(i%20===0){const e=spot(p.at+way*6*unit);yaw=Math.atan2(e.x-p.x,e.s-p.s);if(!i)hero.root.rotation.y=-yaw;updateForest(p.x,p.s,.65)}
  keys={KeyW:true};energy=c.health=100;update(1/60)
  if(way*(p.at-best)>.1*unit){best=p.at;still=0}else still++}
 keys={};return way*(to-p.at)<=0?null:(still<260?'too slow at ':'stuck at ')+p.at.toFixed(1)}
window.logs_=()=>kit?(kit.T.brooks??[]).map(t=>[t-4.6,t+4.6].map(t=>t-kitTrail.START)):[]
// Pushing sideways on a log bridge: how far from the middle of the boards, and how far below them, one gets.
window.lean_=(a,z,kind,side)=>{
 const q=spot(a+1),n=spot(a+3),h=Math.atan2(n.x-q.x,n.s-q.s);Object.assign(p,{x:q.x,s:q.s,at:q.at});ride=kind;walk=motion();machine.v=0;assist=false;yaw=h+side*.9;hero.root.rotation.y=-h
 let off=0,low=0
 for(let i=0;i<600&&p.at<z-1;i++){keys={KeyW:true};energy=c.health=100;update(1/60);const e=spot(p.at);off=Math.max(off,Math.hypot(p.x-e.x,p.s-e.s));low=Math.min(low,floor(p.x,p.s)-floor(e.x,e.s))}
 keys={};return [off,low]}
// Loose rock in the way: how high it stands over the floor, less than .9 m from the middle of the path.
window.lumps_=()=>{
 const out=[],V=new T.Vector3(),M=new T.Matrix4(),N=new T.Matrix4();scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isInstancedMesh||!/^boulder/.test(o.parent?.name||o.name))return
  const g=o.geometry.attributes.position;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,M);N.copy(o.matrixWorld).multiply(M);V.copy(o.geometry.boundingSphere.center).applyMatrix4(N)
   const e=nearest(V.x,-V.z);if(e.distance>o.geometry.boundingSphere.radius*N.getMaxScaleOnAxis()+.9)continue
   for(let k=0;k<g.count;k++){V.fromBufferAttribute(g,k).applyMatrix4(N);const q=nearest(V.x,-V.z,e.at),h=V.y-floor(V.x,-V.z);if(q.distance<.9&&h>.25&&h<2){out.push((o.parent?.name||o.name)+' at '+q.at.toFixed(1)+', '+h.toFixed(2)+' m high');break}}
  }})
 return out}
window.hanging_=()=>kit?kitTrail.BRIDGES.map(b=>[b.t0,b.t0+b.length].map(t=>t-kitTrail.START)):mapLines.bridges.filter(([a,b])=>b-a>70)
window.cross=(a,z,kind,way,help)=>{
 const unit=kit?1:scale,from=way>0?a-10*unit:z+10*unit,to=way>0?z+10*unit:a-10*unit,q=spot(from),n=spot(from+way*2*unit)
 Object.assign(p,{x:q.x,s:q.s,at:q.at});ride=kind;walk=motion();energy=c.health=100;p.next=Math.max(1,stops.findIndex(s=>s.at>p.at+4))
 yaw=Math.atan2(n.x-q.x,n.s-q.s);hero.root.rotation.y=-yaw;assist=help
 let best=p.at,still=0
 for(let i=0;i<12600&&way*(to-p.at)>0&&still<260;i++){
  if(!help){const e=spot(p.at+way*3*unit);yaw=Math.atan2(e.x-p.x,e.s-p.s)}
  keys={KeyW:true};if(i%20===0)updateForest(p.x,p.s,.65);update(1/90)
  if(way*(p.at-best)>.02*unit){best=p.at;still=0}else still++}
 keys={};return way*(to-p.at)<=0?null:'stuck at '+p.at.toFixed(1)}`})})
  await page.goto(url+'/?play&trail='+trek,{timeout:90000});await page.waitForFunction(()=>window.cross,null,{timeout:90000})
  const list=await page.evaluate(()=>crossings());assert.ok(list.length)
  for(const [a,z] of list)for(const kind of rides)for(const [way,help] of [[1,false],[-1,false],[1,true]]){
   // With assistance the walker turns off to the beach at Phutphute before this bridge.
   if(trek==='north'&&!kind&&help&&a===361)continue
   assert.equal(await page.evaluate(v=>cross(...v),[a,z,kind,way,help]),null,`${trek}, bridge ${a}, ride ${kind}, way ${way}, ${help?'assisted':'by hand'}`)
  }
  if(trek!=='classic')assert.deepEqual(await page.evaluate(()=>lumps_()),[],trek+': boulders on the path')
  const logs=await page.evaluate(()=>logs_())
  for(const [a,z] of logs)for(const kind of rides)for(const side of [-1,1]){
   const [off,low]=await page.evaluate(v=>lean_(...v),[a,z,kind,side]);assert.ok(off<1&&low>-.3,`${trek}, log bridge ${a}, ride ${kind}: off the boards, ${off.toFixed(2)} m beside and ${low.toFixed(2)} m below`)
  }
  for(const [a,z] of [...logs,...await page.evaluate(()=>hanging_())])for(const kind of rides)for(const way of [1,-1])for(const off of [-2,2])
   assert.equal(await page.evaluate(v=>beside_(...v),[a,z,kind,way,off]),null,`${trek}, bridge ${a}, ride ${kind}, way ${way}, from ${off} m beside the path`)
  assert.deepEqual(errors,[]);console.log('pass',trek+':',list.length,'bridges, both ways, rides',rides.join());await page.close()
 }
}finally{await browser.close()}
