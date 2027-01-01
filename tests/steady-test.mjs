// Walks each trek at 60 frames a second and measures how sharply the camera moves between frames.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??'http://localhost:5173'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
async function trek(id,places){
 const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
  const {point}=await import('/game.js')
  window.walkCamera=(at,first,assisted)=>{
   Object.assign(p,point(at));p.next=Math.max(0,stops.findIndex(q=>q.at>at));walk=motion();c=condition(route.start)
   firstPerson=first;assist=assisted;yaw=aim(p,stops[p.next]);hero.root.rotation.y=-yaw
   const draw=renderer.render,seen=[],from=p.distance
   renderer.render=()=>{};keys={KeyW:true}
   try{
    for(let i=0;i<960;i++){
     for(let t=1/60;t>1e-8;t-=1/90)update(Math.min(t,1/90))
     if(!assisted){const to=aim(p,{at:p.at+9});yaw+=Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw))*.02}
     energy=100;render()
     if(i>90){const e=camera.matrixWorld.elements;seen.push([camera.position.y*1000,Math.atan2(-e[9],Math.hypot(e[8],e[10]))*1000])}
    }
   }finally{renderer.render=draw;keys={};assist=false}
   const jerk=k=>{const d=seen.slice(2).map((v,i)=>v[k]-2*seen[i+1][k]+seen[i][k]);return Math.sqrt(d.reduce((n,v)=>n+v*v,0)/d.length)}
   return {walked:p.distance-from,height:jerk(0),tilt:jerk(1)}
  }`})
 })
 await page.goto(url+'/?play&trail='+id,{timeout:80000})
 await page.waitForFunction(()=>!!window.walkCamera,null,{timeout:80000})
 for(const at of places)for(const [name,first,assisted] of [['third person',false,false],['first person',true,false],['assisted',false,true]]){
  const r=await page.evaluate(a=>walkCamera(...a),[at,first,assisted])
  console.log(id,at+' m',name,'height '+r.height.toFixed(2)+' mm, tilt '+r.tilt.toFixed(2)+' mrad')
  assert.ok(r.walked>10,'did not walk')
  // The kit's own walker measures 1.7 mm. The village steps were 41 mm and 12 mrad before.
  assert.ok(r.height<1.75&&r.tilt<.5,id+' '+at+' '+name+' shakes')
 }
 assert.deepEqual(errors,[]);await page.close()
}
try{
 await Promise.all([trek('classic',[300,3000]),trek('south',[200,500]),trek('north',[60,700]),trek('tilicho',[60,500,900])])
 console.log('Steady camera checks passed')
}finally{await browser.close()}
