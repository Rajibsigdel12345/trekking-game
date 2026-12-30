import {updateSnow} from './materials.js'
import {lookout} from './lookout.js'
import {transport,modes} from './transport.js'
import {selfieMode} from './selfie.js'
import {graphics} from './graphics.js'
import {wind} from './kit-models.js'
import {skyline} from './skyline.js'
import {hud,atlasMap} from './hud.js'
import {ambience,soundOn} from './ambience.js'
import * as T from 'three'
import {save,rank,ranks,reward} from './campaign.js'
import {user,fresh,advance,nearest,stops,route,clamp,aim,scale,camps,point as spot,kit,trek,treks,reach} from './game.js'
import {motion,steer,gait} from './locomotion.js'
import {steady} from './steady.js'
import {trekker} from './character.js'
import {playerModel} from './player-model.js'
import {condition,tick,rest,weather,tiers,slots,price,purchase,cap} from './survival.js'
const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.08,9000)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.fog=new T.FogExp2(0xa9c3dc,.0003)
const sun=new T.DirectionalLight(0xffefd2,2.1)
scene.add(sun,sun.target)
renderer.shadowMap.enabled=true;sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-34,right:34,bottom:-34,top:34,near:1,far:260})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.06;sun.shadow.radius=2.4
$('toast').hidden=false
$('toast').textContent='Loading trekker?'
const model=playerModel(scene)
// Touch devices start on Low until a preset is chosen. Low also trims plants, trees and textures.
const preset=Array.isArray(user.quality)&&[.65,.85,1,1.25].includes(user.quality[0])?user.quality:matchMedia('(pointer:coarse)').matches?[.65,false]:[1,true]
const area=await (kit?import('./kit-scene.js').then(m=>m.kitScene(scene,preset[0],text=>{$('toast').textContent=text})):import('./classic-scene.js').then(m=>m.classicScene(scene,preset[0]))).catch(error=>{
 $('toast').textContent='Could not load the trail scenery. Reload to retry.'
 throw error
})
const {obstacles,floor,footing,updateForest}=area
// The kit has no drifting mist in clear weather.
scene.userData.clearAir=!!kit
// Metres above the sea for a spot on the walking surface.
const elevation=(s,y)=>kit?kit.elevation(s,y):route.start+scale*y
const hero=await model.catch(error=>{
 $('toast').textContent='Could not load character_new.glb. Reload to retry.'
 throw error
})
$('toast').hidden=true

const placeRide=await transport(scene)
const peaks=lookout(camera,kit)
const draw=graphics(renderer,scene,camera)
const horizon=skyline(scene,renderer,sun,kit)
const effects=ambience(scene)
const guide=trekker(scene).root
const host=kit?{x:spot(6).x+2.4,s:spot(6).s}:{x:3.4,s:5}
guide.position.set(host.x,floor(host.x,host.s)+.02,-host.s)
guide.rotation.y=Math.PI
guide.children[0].material.color.setHex(0x228483)
let assist=false
function talk(){
 if(Math.hypot(p.x-camps[0].x,p.s-camps[0].s)>12){note('The guide is at '+camps[0].name);return}
 menu(camps[0].name,kit?kit.guide+' Press M for the route, R to rest at a stop and I for supplies.':'Follow the flags up the Modi Khola valley to Machhapuchhre Base Camp, then turn west for Annapurna Base Camp. Press M for the route, R to rest at a gate and I for supplies.',[['Follow trail with W',()=>{assist=true}],['Walk freely',()=>{assist=false}]])
}
let p=fresh(),yaw=aim(p,stops[0]),pitch=.105,zoom=4.45,stride=0,jog=false,energy=100,keys={},drag=false
let walk=motion()
const view=steady()
let ride=0,rideSlope=0,travelSpeed=0
function setRide(i){
 walk=motion()
 ride=i;rideSlope=0;travelSpeed=0
 p.ride=i
 hero.root.rotation.x=0
 hero.step(0,false)
 if(i)hero.ride(i,p.distance/scale)
 note(modes[i].name)
}
function rides(){
 menu('Choose a ride','WASD or arrows to travel. Hold Shift for speed. Press B to switch or dismount. Select On foot to walk.',modes.map((mode,i)=>[mode.name,()=>setRide(i)]).concat([['Back',()=>{}]]))
}
let firstPerson=user.firstPerson===true
function viewMode(){
 hero.root.visible=!firstPerson
 camera.fov=firstPerson?76:61
 camera.updateProjectionMatrix()
 pitch=clamp(pitch,firstPerson?-1.42:-.55,firstPerson?1.42:1.1)
 document.querySelector('#viewMode').textContent=firstPerson?'Third person':'First person'
}
viewMode()
let c=condition(route.start),air,exhausted=false
const run=kit?user.kitRuns?.[trek]:user.run
function keep(run){
 if(!kit){if(run)user.run=run;else delete user.run;return}
 user.kitRuns={...user.kitRuns,[trek]:run}
}
if(run&&Number.isInteger(run.next)&&run.next>=0&&run.next<stops.length&&Number.isFinite(run.at)&&run.at>=0&&run.at<=route.distanceMeters&&
 Number.isFinite(run.x)&&Number.isFinite(run.s)&&nearest(run.x,run.s,run.at).distance<=reach&&
 Object.keys(c).every(k=>Number.isFinite(run.c?.[k]))&&[run.distance,run.gain,run.time,run.energy].every(Number.isFinite)&&!user.history.some(h=>h.token===run.token)){
 p=run;c=run.c;energy=run.energy;yaw=aim(p,stops[p.next])
 if(Number.isInteger(run.ride)&&modes[run.ride])ride=run.ride
}
hero.root.rotation.y=-yaw
air=tick(c,0,route.start,0,0)
function checkpoint(){
 if(!visit&&p.next<stops.length&&c.health>0)keep({...p,c,energy})
 persist()
}
onpagehide=checkpoint
function camp(){
 if(!nearCamp()){note('Rest under the flags or at the village');return}
 rest(c,elevation(p.s,floor(p.x,p.s)));energy=100;c.water=100;checkpoint();note('Rested one hour · Water replenished at camp')
}
function nearCamp(){return camps.some(t=>Math.hypot(t.x-p.x,t.s-p.s)<12)}
function pack(){
 const buttons=[['Back',pause]]
 for(const key of ['water','food']){
  if(user[key]&&c[key]<100)buttons.push(['Use '+key,()=>{user[key]--;c[key]=cap(c[key]+50);checkpoint();pack()}])
  if(nearCamp()&&user[key]<5&&user.credits>=10)buttons.push(['Buy '+key+' · 10',()=>{user.credits-=10;user[key]++;checkpoint();pack()}])
 }
 slots.forEach((name,i)=>{
  if(!nearCamp())return
  if(user.gear[i]<4)buttons.push([name+' ↑ '+price(user,i),()=>{if(!purchase(user,i))note('Insufficient credits');checkpoint();pack()}])
  if(user.wear[i]<100)buttons.push(['Repair '+name+' · 20',()=>{if(!purchase(user,i,true))note('Insufficient credits');checkpoint();pack()}])
 })
 menu('Trail pack',user.credits+' credits · '+user.food+' snacks · '+user.water+' bottles<br>'+slots.map((name,i)=>tiers[user.gear[i]]+' '+name+' · '+user.wear[i]+'%').join('<br>')+'<br>Food '+Math.round(c.food)+'% · Water '+Math.round(c.water)+'%<br>Fatigue '+Math.round(c.fatigue)+'% · Cold '+Math.round(c.cold)+'% · Altitude strain '+Math.round(c.strain)+'%<br>Shop and rest at flag gates. Each snack or bottle restores 50%.',buttons)
}
const panel=document.querySelector('main'),article=document.querySelector('article')
function menu(title,body,buttons){
 if(document.pointerLockElement)document.exitPointerLock()
 drag=false
 panel.hidden=false;keys={};article.innerHTML='<small>Trekquest &nbsp; / &nbsp; '+route.name+'</small><h1>'+title+'</h1><p>'+body+'</p>'
 for(const [label,action] of buttons){
  const btn=document.createElement('button');btn.textContent=label
  btn.onclick=()=>{panel.hidden=true;action()};article.append(btn)
 }
}
let timeout
function note(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,3600)}
function reset(){visit=null;p=fresh();setRide(0);c=condition(route.start);user.food=Math.max(user.food,2);user.water=Math.max(user.water,1);energy=100;yaw=aim(p,stops[0]);pitch=.105;jog=false;hero.root.rotation.y=-yaw;checkpoint();note('Follow the flags to '+stops[0].name)}
function persist(){
 try{save(localStorage,user)}catch{note('Storage unavailable. Progress may be lost.')}
}
let visit=null
function visitCamp(camp){
 if(!visit){
  checkpoint()
  visit={p,c,air,energy,yaw,pitch,ride,rideSlope,assist,walk,stride,jog,exhausted}
 }
 visit.camp=camp
 p={...visit.p,x:camp.x,s:camp.s,at:camp.at,visiting:true}
 c=condition(camp.h)
 air=tick(c,0,camp.h,0,0)
 air.w=0
 energy=100
 assist=false
 yaw=kit?aim(p,camp===route.finish?{at:camp.at+7}:route.finish):camp===route.finish?-1.17:aim(p,route.finish)
 pitch=!kit&&camp===route.finish?-.18:.08
 if(camp.view){
  // Stand on the beach, facing the waterfall.
  const [t,d]=camp.view.look
  p.x+=camp.view.d
  yaw=Math.atan2(spot(t-camp.s+camp.at).x+d-p.x,t-p.s)
  pitch=-.02
 }
 setRide(0)
 hero.root.rotation.y=-yaw
 panel.hidden=true
 note(camp.name+' - M to change location or return')
}
function returnFromVisit(){
 ;({p,c,air,energy,yaw,pitch,ride,rideSlope,assist,walk,stride,jog,exhausted}=visit)
 visit=null
 hero.root.rotation.y=-yaw
 hero.step(0,false)
 if(ride)hero.ride(ride,p.distance/scale)
}
function atlas(){
 const buttons=[[visit?'Keep exploring':p.next===stops.length?'Explore base camp':'Resume',()=>{}]]
 if(visit)buttons.unshift([visit.p.next===stops.length?'Return to base camp':'Return to trek',returnFromVisit])
 else buttons.push(['Restart at '+camps[0].name,reset])
 buttons.push(['Choose a trek',chooseTrek])
 menu(route.name,atlasMap(p),buttons)
 for(const marker of article.querySelectorAll('[data-camp]')){
  marker.onclick=()=>visitCamp(camps[Number(marker.dataset.camp)])
  marker.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){
    e.preventDefault()
    e.stopPropagation()
    marker.onclick()
   }
  }
 }
}
function chooseTrek(){
 menu('Choose a trek','Each trek keeps its own progress. Gear, credits and XP are shared.',
  Object.entries(treks).map(([id,t])=>[(id===trek?'Continue: ':'')+t.name,()=>{
   if(id===trek)return
   checkpoint();user.trek=id;persist()
   location.href=location.pathname
  }]).concat([['Back',()=>{}]]))
 const cards=article.querySelectorAll('button')
 Object.entries(treks).forEach(([id,t],i)=>{
  cards[i].className='trek'
  cards[i].insertAdjacentHTML('afterbegin','<img alt="" src="/trail/images/'+id+'.jpg">')
  cards[i].insertAdjacentHTML('beforeend','<span>'+t.about+'</span>')
 })
}
function journal(){
 menu(ranks[rank(user)],user.xp+' XP &middot; '+user.credits+' credits &middot; '+user.reputation+' reputation<br>'+user.history.slice(-12).reverse().map(h=>h.name+' &middot; '+h.meters+' m &middot; +'+h.xp+' XP').join('<br>'),[['Back',pause]])
}
function complete(){
 assist=false
 const h=kit?reward(user,trek,p,route,user.kitClears??={}):reward(user,route.id,p)
 user.wear=user.wear.map((v,i)=>Math.max(0,v-(i===2&&route.id<8?0:6+route.id)))
 keep();persist()
 menu('Trek complete',h.meters+' m walked &middot; '+h.gain+' m ascent<br>'+(stops.length-1)+' checkpoints &middot; '+h.seconds+' seconds<br>+'+h.xp+' XP &middot; +'+h.credits+' credits<br>'+ranks[rank(user)]+' &middot; '+user.xp+' XP',[['Explore base camp',()=>note('Free exploration - V for first person, G for peaks')],['Expedition map',atlas],['Choose a trek',chooseTrek],['Mountain views',()=>peaks.key('KeyG')],['Replay',reset],['Journal',journal],['Gear shop',pack]])
}
function fogDensity(natural){
 return user.fog==='off'?0:user.fog==='on'?Math.max(.006,natural):natural
}
function toggleFog(){
 user.fog=user.fog==='on'||(!user.fog&&scene.fog.density>=.005)?'off':'on'
 persist()
 note('Fog '+user.fog)
}
function settings(){
 menu('Graphics','High and Epic enable soft shadows, bloom, volumetric fog and optional camera blur on HDR hardware.',[['Low',()=>quality(0.65,false)],['Medium',()=>quality(.85,false)],['High',()=>quality(1,true)],['Epic',()=>quality(1.25,true)],['Fog: '+(user.fog??'auto')+' (H)',()=>{toggleFog();settings()}],['Automatic fog',()=>{delete user.fog;persist();settings()}],['Motion blur '+(user.blur===false?'off':'on'),()=>{user.blur=user.blur===false;persist();settings()}],['Back',pause]])
}
function quality(scale,shadows){
 applyQuality(scale,shadows)
 user.quality=[scale,shadows];persist()
}
function applyQuality(scale,shadows){
 renderer.setPixelRatio(scale);renderer.shadowMap.enabled=shadows;resize()
 area.quality?.(scale)
}
applyQuality(...preset)
function pause(){if(visit)return atlas();menu('Trek paused','Use WASD or the arrow keys to walk. B opens rides. Press P for selfies. Move the mouse to look. Click the trail to capture the pointer. Press Esc to release it. V switches views. H toggles fog. Scroll to zoom in third person. Press M to see the route from '+camps[0].name+'. N changes trek. F enables assisted steering. Rest at the flags with R.',[[p.next===stops.length?'Explore base camp':'Resume',()=>{}],['Restart',reset],['Expedition map',atlas],['Choose a trek',chooseTrek],['Journal',journal],['Rides',rides],['Pack / shop',pack],['Settings',settings]])}
const photo=selfieMode(renderer.domElement,camera,hero,route)
function exitPhoto(){
 photo.close();viewMode();if(ride)hero.ride(ride,p.distance/scale)
}
$('capture').onclick=()=>photo.save(render)
$('exitPhoto').onclick=exitPhoto
onkeydown=e=>{
 if(panel.hidden&&e.code==='KeyH'){
  if(!e.repeat)toggleFog()
  return
 }
 if(peaks.active||(!photo.active&&panel.hidden&&e.code==='KeyG')){
  e.preventDefault()
  if(!e.repeat){
   keys={};drag=false
   if(document.pointerLockElement)document.exitPointerLock()
   peaks.key(e.code)
  }
  return
 }
 if(panel.hidden&&e.code.startsWith('Arrow'))e.preventDefault()
 if(photo.active){
  e.preventDefault()
  if(e.code==='ArrowLeft')photo.adjust(-24,0)
  if(e.code==='ArrowRight')photo.adjust(24,0)
  if(e.code==='ArrowUp')photo.adjust(0,16)
  if(e.code==='ArrowDown')photo.adjust(0,-16)
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='KeyP')exitPhoto()
  if(e.code==='Space'||e.code==='Enter')photo.save(render)
  return
 }
 if(e.repeat)return
 soundOn()
 if(e.code==='Escape'&&c.health>0){if(panel.hidden)pause();else panel.hidden=true;return}
 if(!panel.hidden)return
 if(e.code==='KeyB')return rides()
 if(e.code==='KeyP'){
  keys={};drag=false;photo.open(yaw);return
 }
 if(e.code==='KeyV'){
  firstPerson=!firstPerson
  user.firstPerson=firstPerson
  viewMode();persist()
  note(firstPerson?'First person':'Third person')
  return
 }
 if(e.code==='KeyE'&&!visit)return talk()
 if(e.code==='KeyT'&&(visit||p.next===stops.length)){
  air={...air,w:air.w===0?6:0,night:false}
  note(weather[air.w]+' at base camp')
  return
 }
 if(e.code==='KeyF'){
  if(visit)return note("Press M to return to your trek")
  if(p.next===stops.length)return note('Trek complete - explore freely')
  assist=!assist;note(assist?'Assisted steering on - hold W':'Free movement');return
 }
 if(visit&&['KeyI','KeyR','KeyE'].includes(e.code))return note('Return to your trek through M to use camp services')
 if(e.code==='KeyI')return pack()
 if(e.code==='KeyR')return camp()
 if(e.code==='KeyM')return atlas()
 if(e.code==='KeyN')return chooseTrek()
 keys[e.code]=true
 if(e.code==='KeyC')jog=!jog
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag=false}
const canvas=renderer.domElement
canvas.onpointerdown=e=>{
 if(photo.active)return
 if(!panel.hidden)return
 if(e.pointerType==='mouse'&&e.button===0){
  canvas.requestPointerLock?.()?.catch(()=>{})
 }else{
  drag=true
  canvas.setPointerCapture(e.pointerId)
 }
}
onpointerup=onpointercancel=()=>drag=false
document.addEventListener('mousemove',e=>{
 if(peaks.active||photo.active||!panel.hidden||(!document.pointerLockElement&&e.target!==canvas))return
 if(!e.movementX&&!e.movementY)return
 yaw+=e.movementX*.003
 pitch=clamp(pitch+e.movementY*.0026,firstPerson?-1.42:-.55,firstPerson?1.42:1.1)
})
canvas.onpointermove=e=>{
 if(!drag||e.pointerType==='mouse'||!panel.hidden)return
 yaw+=e.movementX*.005
 pitch=clamp(pitch+e.movementY*.004,firstPerson?-1.42:-.55,firstPerson?1.42:1.1)
}
onwheel=e=>{if(panel.hidden&&!peaks.active&&!photo.active&&!firstPerson)zoom=clamp(zoom+e.deltaY*.004,.68,10)}
function blocked(x,s,camera=false){
 if(kit)return area.blocked(x,s,camera)
 return obstacles.some(o=>!(o.kit&&Math.hypot(p.x-o.x,p.s-o.s)<o.r)&&Math.abs(s-o.s)<6&&Math.hypot(x-o.x,s-o.s)<(camera&&o.crown?o.crown:o.r))
}
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
let course=null,swing=0
function update(dt){
 view.settle(p,floor(p.x,p.s))
 let forward=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
 const side=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 const exploring=!!visit||p.next===stops.length
 if(!exploring&&assist&&forward>0&&!side){
  const detour=area.detour?.(p,dt),heading=detour?.heading??aim(p,stops[p.next])
  if(detour?.stop)forward=0
  course??=yaw
  course+=turn(heading-course)*Math.min(1,dt*10)
  // The view comes round gently behind the walker, so corners do not swing it.
  swing+=(turn(course-yaw)*20-swing*9)*dt
  yaw+=swing*dt
 }else{course=null;swing=0}
 const angle=(course??yaw)+Math.atan2(side,forward),moving=!!(forward||side)
 if(energy<1)exhausted=true
 if(energy>20)exhausted=false
 const mode=modes[ride]
 const sprint=(keys.ShiftLeft||keys.ShiftRight)&&(mode.freeSprint||!exhausted)
 const gear=i=>user.wear[i]>0?user.gear[i]:0
 if(!exploring)air=tick(c,dt,elevation(p.s,floor(p.x,p.s)),moving?ride?(sprint?3:1.6)*mode.effort:sprint?3:jog?2:1:0,gear(1))
 if(!c.health){
  keep();persist()
  menu('Rescue','The team returned you to the village. Rest at checkpoints and use supplies from your pack.',[['Restart',reset]])
  return
 }
 const grade=clamp((floor(p.x+Math.sin(angle),p.s+Math.cos(angle))-floor(p.x,p.s)),-.45,.65)
 const load=user.food*.015+user.water*.025
 const pace=1/(1+Math.max(0,grade)*(.65+load)+Math.max(0,-grade-.15)*.45)
 const speed=ride?Math.min(15,pace*(sprint?mode.fast:mode.speed)*(1-air.w*.025)):pace*(sprint?6:jog?3.7:1.65)*(1+gear(0)*.045)*(1-air.w*.025)*(1-c.fatigue*.002-c.strain*.002)
 p.time+=dt
 energy=exploring||mode.freeSprint?Math.min(100,energy+dt*3):clamp(energy+dt*(sprint&&moving?-(mode.effort??1)*(6+user.food*.1+user.water*.1)*(1-rank(user)*.01):3),0,100-c.fatigue*.25-c.cold*.22-c.strain*.2)
 travelSpeed=0
 const startX=p.x,startS=p.s
 if(!ride)hero.root.rotation.y=-steer(walk,dt,-hero.root.rotation.y,angle,moving?speed:0)
 if(ride?moving:walk.x||walk.s){
  let s=p.s+(ride?Math.cos(angle)*speed:walk.s)*dt
  let x=p.x+(ride?Math.sin(angle)*speed:walk.x)*dt
  if(kit)[x,s]=area.confine(p.x,p.s,x,s)
  const location=nearest(x,s,p.at)
  const center=visit?.camp??route.finish
  const inBounds=kit?true:exploring?Math.hypot(x-center.x,s-center.s)<=36:location.distance<=12
  if(inBounds&&!blocked(x,s)){
   if(ride)rideSlope+=(Math.atan(grade)-rideSlope)*Math.min(1,dt*7)
   if(exploring){p.roam=(p.roam??0)+Math.hypot(x-p.x,s-p.s);p.x=x;p.s=s;if(kit)p.at=location.at}
   const reached=!exploring&&advance(p,x,s,location)
   if(reached){
    if(p.next===stops.length)complete()
    else {checkpoint();note(reached.name+' reached · R to rest · I for supplies')}
   }
   travelSpeed=Math.hypot(x-startX,s-startS)/dt
   if(ride)stride+=travelSpeed*dt
  }else if(!ride)walk.x=walk.s=0
  if(ride){
   hero.root.rotation.y+=turn(-angle-hero.root.rotation.y)*(1-Math.exp(-dt*11))
  }
 }
 if(ride)hero.ride(ride,p.distance/scale)
 else{
  gait(walk,dt,p,-hero.root.rotation.y,p.x-startX,p.s-startS,sprint,footing)
  stride=walk.phase
  hero.walk(walk)
 }
 view.follow(p,floor(p.x,p.s),dt)
}
const eyePosition=new T.Vector3()
function render(){
 if(peaks.active){
  peaks.compose()
  const clear={w:0,night:false}
  scene.fog.density=fogDensity(.00023)
  updateForest(camera.position.x,-camera.position.z,renderer.getPixelRatio())
  horizon(camera.position,clear,p.time,c.clock)
  effects(p,camera.position,clear,0,true)
  draw(clear,p.time,true,false)
  return
 }
 const {x,s}=p,y=floor(x,s)
 const lift=photo.active?0:modes[ride].lift
 view.settle(p,y)
 const level=view.height+(ride?0:view.bob(walk))
 hero.root.position.set(x,ride||photo.active?y+.1+lift:(walk.base??footing(x,s)), -s)
 placeRide(photo.active?0:ride,hero.root,p.distance/scale+(p.roam??0),rideSlope)
 updateForest(x,s,renderer.getPixelRatio())
 const fov=firstPerson?76+walk.fov:61
 if(!photo.active&&Math.abs(camera.fov-fov)>.005){camera.fov=fov;camera.updateProjectionMatrix()}
 if(photo.active)photo.compose()
 else if(firstPerson){
  const sway=walk.sway
  camera.position.set(x+sway*Math.cos(yaw),level+1.78+lift+.003*Math.sin(walk.time*1.9),-s+sway*Math.sin(yaw))
  if(!ride){
   // Stabilize the socket against the trail profile and keep look independent of banking.
   hero.eyes.getWorldPosition(eyePosition)
   eyePosition.y=camera.position.y
   camera.position.lerp(eyePosition,.13)
  }
  camera.rotation.set(-pitch,-yaw,0,'YXZ')
  view.rest()
 }else{
 const offset=clamp((zoom-.9)/3,0,1)
 const eye=level+1.75+lift-.4*offset,tilt=Math.sin(pitch),sin=Math.sin(yaw),cos=Math.cos(yaw)
 // Center the view when a switchback puts the shoulder against the bank.
 let shoulder=.67*offset
 if(floor(x+shoulder*cos,s-shoulder*sin)>y+.4)shoulder=0
 const X=x+shoulder*cos,S=s-shoulder*sin
 let rise=tilt,length=.35
 for(let r=.35;r<zoom;r+=.15){
  const a=X-r*sin*Math.cos(pitch),b=S-r*cos*Math.cos(pitch)
  if(blocked(a,b,true))break
  const slope=(floor(a,b)+.52-eye)/r
  if(slope>1.3&&r>1.8)break
  rise=Math.max(rise,Math.min(slope,1.2));length=r
 }
 const arm=view.arm({length,lift:rise-tilt,shoulder},!panel.hidden)
 const focus=new T.Vector3(x+arm.shoulder*cos,eye,-s+arm.shoulder*sin)
 const a=focus.x-arm.length*sin*Math.cos(pitch),b=-focus.z-arm.length*cos*Math.cos(pitch)
 camera.position.set(a,Math.max(eye+arm.length*(tilt+arm.lift),floor(a,b)+.16),-b)
 camera.lookAt(focus)
 }
 camera.updateMatrixWorld()
 const target=stops[Math.min(stops.length-1,p.next)],t=target.at
 $('title').textContent=route.name+(ride?' / '+modes[ride].name:'')
 $('objective').textContent=visit?visit.camp.name+' - M to return':p.next===stops.length?'Explore - T clear/snow - H fog':target.name+'  ·  '+Math.round(Math.max(Math.abs(t-p.at),scale*Math.hypot(target.x-x,target.s-s)))+' m'
 $('height').textContent=Math.round(elevation(s,y)).toLocaleString('en-US')+' m'
 $('trail').value=clamp(p.at/route.distanceMeters,0,1);hud(p,c,energy,yaw)
 const risk=c.strain>55?'Altitude · Rest at camp':c.cold>55?'Cold · Seek shelter':c.water<25?'Drink water · I':c.food<25?'Eat food · I':''
 $('status').innerHTML=weather[air.w]+' · '+Math.round(air.temp)+'°C · '+Math.floor(c.clock%24)+'h'+(risk?'<br><b>'+risk+'</b>':'')
 scene.fog.density=air.w===2||air.w===7?.015:.00024+air.w*.00017
 const woods=kit?area.woods(p):T.MathUtils.smoothstep(p.at,2650,4500)*(1-T.MathUtils.smoothstep(p.at,11900,14300))
 scene.fog.density=fogDensity(scene.fog.density+woods*.0016)
 horizon(hero.root.position,air,p.time,c.clock)
 const phase=ride===1?(p.distance/scale+(p.roam??0))*3.5/Math.PI:ride===2?stride*2:stride
 effects(p,hero.root.position,air,phase,photo.active||!panel.hidden,ride,travelSpeed,kit?area.river(p):0)
 draw(air,p.time,photo.active||!panel.hidden,user.blur!==false)
}
let last=performance.now()
document.querySelector('footer').insertAdjacentHTML('afterbegin','<kbd>E</kbd> Guide <kbd>N</kbd> Treks ')
function frame(now){
 // The first frame can be stamped before the page finished loading.
 const dt=clamp((now-last)/1000,0,.1);last=now
 for(let left=dt;left>1e-8&&panel.hidden&&!peaks.active&&!photo.active;left-=1/90)update(Math.min(left,1/90))
 wind.value+=dt
 updateSnow(peaks.active?0:air.w,dt)
 render();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)


