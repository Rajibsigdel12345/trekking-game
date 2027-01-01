// Mule trains and yaks: they come, their feet hold, bells sound, and nobody is ever stuck behind them.
//   URL=http://localhost:5174 node tests/caravan-test.mjs [trail ...]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.env.TREK_URL??process.env.URL??'http://localhost:5173',trails=process.argv.slice(2).length?process.argv.slice(2):['south','ebc','classic']
for(const trail of trails){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:900,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
  const put=at=>{Object.assign(p,spot(at));walk=motion();p.next=Math.max(0,stops.findIndex(s=>s.at>at+2*scale));yaw=aim(p,stops[p.next]??stops.at(-1));hero.root.rotation.y=-yaw;energy=100;c.food=c.water=c.health=100}
  const clearRoad=()=>{for(const q of folk.parties){q.on=false;q.wait=1e4;for(const m of q.members){m.root.visible=false;m.body.r=0}}}
  // Walk or ride against a train or from behind it; how far, how long, how near.
  window.pass=(at,way,kind,mode,seconds)=>{
   setRide(0);herds.leave();put(at);clearRoad();if(mode)setRide(mode);keys={};for(let i=0;i<60;i++)update(1/90)
   herds.bring(at+(way<0?16:26)*scale,way,kind);const train=herds.train,from=p.at;let time=0,close=9,slip=0,low=9,high=-9,bells=0,held=0,longest=0,last=p.at
   const cue=effects.cue;effects.cue=(n,o)=>{if(n==='bell')bells++;return cue(n,o)}
   while(time<seconds&&!(train.beasts.every(b=>(p.at-b.at)/scale>2.5))){
    const n=nearest(p.x,p.s,p.at),g=spot(Math.min(n.at+5*scale,route.finish.at));yaw=Math.atan2(g.x-p.x,g.s-p.s);energy=100
    const was=train.beasts.map(b=>b.feet?.map(f=>({...f})));keys={KeyW:true,ShiftLeft:way>0&&!mode};update(1/60);stepDogs();time+=1/60
    if(herds.train!==train)break
    // Seconds without getting anywhere.
    held+=1/60;if(p.at>last+.35*scale){last=p.at;held=0}longest=Math.max(longest,held)
    train.beasts.forEach((b,i)=>{close=Math.min(close,...b.bodies.map(q=>Math.hypot(q.x-p.x,q.s-p.s)));b.feet?.forEach((f,j)=>{const w=was[i]?.[j];if(w&&!w.air&&!f.air)slip=Math.max(slip,Math.hypot(f.x-w.x,f.s-w.s));if(!f.air){const d=f.y-soft(f.x,f.s);low=Math.min(low,d);high=Math.max(high,d)}})})
   }
   effects.cue=cue;keys={};return {gone:+((p.at-from)/scale).toFixed(1),time:+time.toFixed(1),close:+close.toFixed(2),slip:+slip.toFixed(3),low:+low.toFixed(3),high:+high.toFixed(3),bells,longest:+longest.toFixed(1),passed:herds.train!==train||train.beasts.every(b=>(p.at-b.at)/scale>2.5)}
  }
  window.place=()=>({camps:camps.map(c=>[c.name,c.at]),scale,from:camps[0].at,to:route.finish.at,pastures:pastures.length,height:camps.map(c=>Math.round(heightAt(c.at)))})
  window.bridge=()=>{for(let a=camps[0].at+30*scale;a<route.finish.at-60*scale;a+=2*scale)if(area.bridged(a,spot(a))&&area.bridged(a+12*scale,spot(a+12*scale)))return a;return null}
  window.comes=seconds=>{herds.leave();put(camps[1].at);clearRoad();let first=null;for(let t=0;t<seconds;t+=.1){keys={};update(.05);stepDogs();update(.05);stepDogs();if(herds.train&&first===null){first=+t.toFixed(0);break}}return first&&{first,kind:herds.train.kind,far:Math.round(Math.min(...herds.train.beasts.map(b=>Math.hypot(b.x-p.x,b.s-p.s))))}}
  window.stay=()=>{const g=pastures[0];if(!g)return null;const n=nearest(g.x,g.s);put(n.at);clearRoad();herds.leave();let far=0,low=9;for(let i=0;i<3000;i++){keys={};update(1/60);stepDogs();for(const b of herds.herd?.beasts??[]){far=Math.max(far,Math.hypot(b.x-g.x,b.s-g.s));low=Math.min(low,offPath(b.x,b.s))}}return {count:herds.herd?.beasts.length,far:+far.toFixed(1),low:+low.toFixed(1)}}
  window.requestAnimationFrame=()=>{}`})})
  await page.goto(url+'/?play&trail='+trail,{timeout:90000});await page.waitForFunction(()=>window.stay,null,{timeout:90000})
  const q=await page.evaluate(()=>place()),kind=h=>h>3350?'yak':'mule';console.log(trail,'pastures',q.pastures,'heights',q.height.join(' '))
  const mid=q.camps[1][1]+20*q.scale,k=kind(q.height[1]),bridge=await page.evaluate(()=>window.bridge())
  const runs=[['meet on foot',mid,-1,0],['overtake',mid,1,0],['meet by dirt bike',mid,-1,3],['meet on horseback',mid,-1,1],...bridge===null?[]:[['meet on a bridge',bridge-8*q.scale,-1,0],['bridge by dirt bike',bridge-8*q.scale,-1,3]]]
  for(const [name,at,way,mode] of runs){
   const r=await page.evaluate(a=>pass(...a),[at,way,k,mode,75]);console.log(' ',name,JSON.stringify(r))
   assert(r.passed,name+': still behind the animals after 75 s');assert(r.longest<9,name+': held up for '+r.longest+' s')
   assert(r.slip<.03,name+': a foot slides '+r.slip);assert(r.low>-.12&&r.high<.12,name+': feet off the ground');assert(r.bells>5,name+': no bells')
  }
  const come=await page.evaluate(()=>comes(240));console.log('  comes by itself',JSON.stringify(come));assert(come&&come.far>20,'a train appears out of sight')
  const stay=await page.evaluate(()=>stay());console.log('  pasture',JSON.stringify(stay));if(q.pastures){assert(stay.count>1);assert(stay.far<16);assert(stay.low>1.5)}
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
console.log('Caravan checks passed')
