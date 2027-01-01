// What makes the villages live: crops on their terraces, kitchen smoke, sounds of the houses, and side brooks under the log bridges.
//   TREK_URL=http://localhost:5174 node tests/village-test.mjs [trail ...]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173',trails=process.argv.slice(2).length?process.argv.slice(2):['ebc','mardi','manaslu','phoksundo','langtang']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(const trail of trails){
  const page=await browser.newPage({viewport:{width:480,height:300}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
  ;window.requestAnimationFrame=()=>{};const land=(await import('/kit/terrain.js'))
  const stand=t=>{Object.assign(p,spot(t-land.START));updateForest(p.x,p.s,1);scene.updateMatrixWorld(true)}
  window.plots=()=>(kit.T.fields??[]).map(f=>{
   const [from,to,side,near,far]=f,mid=(from+to)/2,here=[],at=new T.Matrix4(),v=new T.Vector3(),ray=new T.Raycaster(),earth=[];stand(mid);scene.traverse(o=>{if(o.isMesh&&(o.name==='field'||o.geometry.attributes.wb))earth.push(o)})
   // The soil below a plant: the field's own, not the slope showing through it.
   const soil=p=>{ray.set(new T.Vector3(p.x,p.y+3,p.z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(earth,false)[0];return {own:hit?.object.name==='field',up:p.y-(hit?.point.y??-99)}}
   scene.traverse(o=>{if(o.name!=='crop')return;for(let i=0;i<o.count;i+=9){o.getMatrixAt(i,at);v.setFromMatrixPosition(at);const t=-v.z,d=(v.x-land.pathX(t))*side;if(t>from-1&&t<to+1&&d>near-1&&d<far+1)here.push([o.visible,soil(v),d])}})
   stand(mid+130);let left=0;scene.traverse(o=>{if(o.name==='crop'&&o.visible&&o.boundingSphere.center.distanceTo(new T.Vector3(land.pathX(mid),0,-mid))<(to-from)/2)left++})
   return {f,count:here.length,seen:here.filter(q=>q[0]).length,own:here.filter(q=>q[1].own).length,low:Math.min(...here.map(q=>q[1].up)),high:Math.max(...here.map(q=>q[1].up)),near:Math.min(...here.map(q=>q[2])),left}})
  window.smoke=()=>{const m=scene.getObjectByName('hearth_smoke');if(!m)return null;const g=m.geometry,a=g.getAttribute('at'),roofs=area.roofs;let far=0;for(let i=0;i<a.count;i+=17)far=Math.max(far,Math.min(...roofs.map(r=>Math.hypot(r.x-a.getX(i),r.s+a.getZ(i),r.y-a.getY(i)))))
   const much=hour=>{for(let i=0;i<900;i++)hearth.step(i/60,hour,0);return m.material.uniforms.much.value};return {roofs:roofs.length,uv:!!g.getAttribute('uv'),columns:a.count/17,far,morning:much('Morning'),day:much('Day')}}
  window.brooks=()=>(kit.T.brooks??[]).map(mid=>{
   stand(mid);const ray=new T.Raycaster(),out=[];let gap=0,tried=0
   for(let t=mid-3;t<=mid+3;t+=.5)for(const d of [-.7,-.35,0,.35,.7]){const x=land.pathX(t)+d,y=floor(x,t);ray.set(new T.Vector3(x,y+1.9,-t),new T.Vector3(0,-1,0));ray.far=2.2;const hit=ray.intersectObjects(scene.children.filter(o=>o!==hero.root),true).find(h=>h.object.visible&&h.object.material?.depthWrite!==false);tried++;if(hit)out.push(hit.point.y-y)}
   for(const d of [-2.6,2.6])gap=Math.max(gap,floor(land.pathX(mid),mid)-land.height(land.pathX(mid)+d,-mid))
   return {mid,hits:out.length/tried,low:Math.min(...out),high:Math.max(...out),gap}})
  // The houses on the slope: how many, how far from the path, whether a foot hangs in the air or a wall is buried.
  window.town=()=>{const at=new T.Matrix4(),v=new T.Vector3(),out=[];scene.traverse(o=>{if(o.name!=='town_wall')return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,at);const c=[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]].map(([x,z])=>{v.set(x,0,z).applyMatrix4(at);return {ground:land.height(v.x,v.z),y:v.y,off:Math.abs(v.x-land.pathX(-v.z))}})
    out.push({off:Math.min(...c.map(q=>q.off)),hang:Math.max(...c.map(q=>q.y+b.min.y-q.ground)),bury:Math.max(...c.map(q=>q.ground-q.y))/b.max.y,s:-v.z})}});return out}
  window.ready=true`})})
  await page.goto(url+'/?play&trail='+trail,{timeout:90000});await page.waitForFunction(()=>window.ready,null,{timeout:90000})
  const fields=await page.evaluate(()=>plots()),smoke=await page.evaluate(()=>window.smoke()),brooks=await page.evaluate(()=>window.brooks()),town=await page.evaluate(()=>window.town())
  if(['ebc','manaslu','langtang'].includes(trail))assert(town.length>20,trail+': only '+town.length+' houses on the slope')
  for(const q of town){const name=`${trail}, house on the slope at ${q.s.toFixed(0)}`;assert(q.off>18,name+': '+q.off.toFixed(1)+' m from the path');assert(q.hang<0,name+': hangs '+q.hang.toFixed(1)+' m in the air');assert(q.bury<.62,name+': buried')}
  for(const q of fields){const name=`${trail}, field at ${q.f[0]}`;assert(q.count>30,name+': '+q.count+' plants');assert(q.seen>q.count*.95,name+': plants hidden to somebody beside them');assert.equal(q.left,0,name+': still drawn from 130 m');assert(q.own>q.count*.97,`${name}: the slope covers the soil at ${q.count-q.own} of ${q.count} plants`);assert(q.low>-.3&&q.high<.3,`${name}: plants ${q.low.toFixed(2)} to ${q.high.toFixed(2)} m over the soil`);assert(q.near>1.5,name+': plants on the path')}
  assert(smoke&&smoke.uv&&smoke.columns>2,trail+': no smoke');assert(smoke.far<2.5,trail+': smoke away from the roofs '+smoke.far);assert(smoke.morning>smoke.day*1.5,trail+': as much smoke at noon as in the morning')
  for(const q of brooks){assert(q.hits>.6,`${trail}, log bridge at ${q.mid}: boards missing`);assert(q.low>-.15&&q.high<.15,`${trail}, log bridge at ${q.mid}: ${q.low.toFixed(2)} to ${q.high.toFixed(2)} m on the boards`);assert(q.gap>1,`${trail}, log bridge at ${q.mid}: only ${q.gap.toFixed(2)} m of gully`)}
  assert.deepEqual(errors,[]);console.log('pass',trail+':',fields.length,'fields,',smoke.columns,'fires on',smoke.roofs,'roofs,',brooks.length,'log bridges,',town.length,'houses on the slope')
  await page.close()
 }
}finally{await browser.close()}
// The houses are heard only at their hours, and from where they stand.
const {homes}=await import('../homes.js'),listen=(hour,weather,high,x=0)=>{const heard={},h=homes([{x:20,s:0}],[{x:-30,s:0}]);for(let i=0;i<9000;i++)h.step(1/30,x,0,0,{hour,weather,high},(n,o)=>{(heard[n]??=[]).push(o)});return heard}
const morning=listen('Morning',0,2600);assert(morning.rooster?.length>3&&morning.chop?.length>3&&morning.rite?.length>3);assert(morning.rooster.every(o=>o.pan>.5),'the rooster is on the right');assert(morning.rite.every(o=>o.pan<-.5),'the monastery is on the left')
assert(!listen('Night',0,2600).rooster&&!listen('Night',0,2600).chop,'quiet at night');assert(!listen('Morning',6,2600).chop,'nobody splits wood in snowfall');assert(!listen('Morning',0,4600).rooster,'no rooster that high');assert.deepEqual(listen('Morning',0,2600,500),{})
console.log('Village checks passed')
