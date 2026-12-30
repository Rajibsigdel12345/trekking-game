import {transport,modes} from './transport.js'
import {selfieMode} from './selfie.js'
import {graphics} from './graphics.js'
import {skyline} from './skyline.js'
import {hud} from './hud.js'
import {ambience,soundOn} from './ambience.js'
import * as T from 'three'
import {save,rank,ranks,routes,locks,reward} from './campaign.js'
import {altitude,user,fresh,advance,path,stops,route,clamp} from './game.js'
import {motion,steer,gait} from './locomotion.js'
import {landscape,floor,ground,footing} from './world.js'
import {trekker} from './character.js'
import {playerModel} from './player-model.js'
import {condition,tick,rest,weather,tiers,slots,price,purchase,cap} from './survival.js'
const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.06,1500)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.background=new T.Color(0x83addd);scene.fog=new T.FogExp2(0xc4dce2,.00195)
scene.add(new T.HemisphereLight(0xfffafa,0xc9c0ac,1.32))
const sun=new T.DirectionalLight(0xffefd2,2.1)
scene.add(sun,sun.target)
renderer.shadowMap.enabled=true;sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-23,right:23,bottom:-23,top:23,near:.1,far:105})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=.014;sun.shadow.radius=1.8
$('toast').hidden=false
$('toast').textContent='Loading trekker?'
const model=playerModel(scene)
const {obstacles,updateForest}=landscape(scene)
const hero=await model.catch(error=>{
 $('toast').textContent='Could not load man.glb. Reload to retry.'
 throw error
})
$('toast').hidden=true
const placeRide=transport(scene)
const draw=graphics(renderer,scene,camera,altitude(276)-1781.16)
const horizon=skyline(scene)
const effects=ambience(scene)
const guide=trekker(scene).root
guide.position.set(path(5)-3.4,floor(path(5)-3.4,5)+.12,-5)
guide.rotation.y=Math.PI
guide.children[0].material.color.setHex(0x228483)
let assist=false,branch=0
function talk(){
 if(p.s>12){note('The guide is at the village trailhead');return}
 menu('Trail guide','Pass under the flags at '+stops[0].name+' and '+stops[1].name+'. '+(route.id>=8?'Return to this camp after the summit. ':'')+'Press F to follow the trail while moving forward. Pick a branch below. Rest with R at flag gates to adjust to altitude. Use I to eat or drink.',[['Stone steps',()=>{branch=0;assist=true}],['Long path',()=>{branch=1;assist=true}],['Walk freely',()=>{assist=false}]])
}
let p=fresh(),yaw=0,pitch=.105,zoom=4.45,stride=0,jog=false,energy=100,keys={},drag=false
let walk=motion()
let ride=0,rideSlope=0
function setRide(i){
 walk=motion()
 ride=i;rideSlope=0
 p.ride=i
 hero.root.rotation.x=0
 hero.step(0,false)
 if(i)hero.ride(i,p.distance)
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
const run=user.run
if(run&&Number.isInteger(run.next)&&run.next>=0&&run.next<stops.length&&run.s>=-6&&run.s<=route.distanceMeters+10&&Math.abs(run.x)<95&&
 Object.keys(c).every(k=>Number.isFinite(run.c?.[k]))&&[run.distance,run.gain,run.time,run.energy].every(Number.isFinite)&&!user.history.some(h=>h.token===run.token)){
 p=run;c=run.c;energy=run.energy
 if(Number.isInteger(run.ride)&&modes[run.ride])ride=run.ride
}
air=tick(c,0,route.start,0,0)
function checkpoint(){
 if(p.next<stops.length&&c.health>0)user.run={...p,c,energy}
 persist()
}
onpagehide=checkpoint
function camp(){
 if(!nearCamp()){note('Rest under the flags or at the village');return}
 rest(c,floor(p.x,p.s)+1780);energy=100;c.water=100;checkpoint();note('Rested one hour · Water replenished at camp')
}
function nearCamp(){return p.s<20||stops.some(t=>Math.abs(t.at-p.s)<19)}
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
function reset(){p=fresh();setRide(0);c=condition(route.start);user.food=Math.max(user.food,2);user.water=Math.max(user.water,1);energy=100;yaw=0;pitch=.105;jog=false;hero.root.rotation.y=0;checkpoint();note('Follow the flags to '+stops[0].name)}
function persist(){
 try{save(localStorage,user)}catch{note('Storage unavailable. Progress may be lost.')}
}
function depart(id){
 if(locks(user,id).length)return
 user.active=id;delete user.run;onpagehide=null;user.food=Math.max(user.food,2);user.water=Math.max(user.water,1);persist();location.reload()
}
function atlas(){
 const buttons=routes.filter(r=>!locks(user,r.id).length).map(r=>['Start '+r.name,()=>depart(r.id)])
 const rows=routes.map(r=>{
 const missing=locks(user,r.id)
 return '<strong>'+r.name+'</strong> '+(user.clears[r.id]?'✓':'')+'<br>'+r.distanceMeters+' m · '+r.start+' → '+r.end+' m · '+r.xp+' XP<br>'+(missing.length?'Locked · '+missing.join(', '):'Open')}).join('<hr>')
 menu('Expedition map',rows,[['Back',pause],...buttons])
}
function journal(){
 menu(ranks[rank(user)],user.xp+' XP &middot; '+user.credits+' credits &middot; '+user.reputation+' reputation<br>'+user.history.slice(-12).reverse().map(h=>h.name+' &middot; '+h.meters+' m &middot; +'+h.xp+' XP').join('<br>'),[['Back',pause]])
}
function complete(){
 const h=reward(user,route.id,p)
 user.wear=user.wear.map((v,i)=>Math.max(0,v-(i===2&&route.id<8?0:6+route.id)))
 delete user.run;persist()
 menu('Trek complete',h.meters+' m walked &middot; '+h.gain+' m ascent<br>2 checkpoints &middot; '+h.seconds+' seconds<br>+'+h.xp+' XP &middot; +'+h.credits+' credits<br>'+ranks[rank(user)]+' &middot; '+user.xp+' XP',[['Expedition map',atlas],['Replay',reset],['Journal',journal],['Gear shop',pack]])
}
function settings(){
 menu('Graphics','High and Epic enable soft shadows, river reflections, bloom, volumetric fog and optional camera blur on HDR hardware.',[['Low',()=>quality(0.65,false)],['Medium',()=>quality(.85,false)],['High',()=>quality(1,true)],['Epic',()=>quality(1.25,true)],['Motion blur '+(user.blur===false?'off':'on'),()=>{user.blur=user.blur===false;persist();settings()}],['Back',pause]])
}
function quality(scale,shadows){
 renderer.setPixelRatio(scale);renderer.shadowMap.enabled=shadows;resize()
 user.quality=[scale,shadows];persist()
}
if(Array.isArray(user.quality)&&[.65,.85,1,1.25].includes(user.quality[0]))quality(...user.quality)
function pause(){menu('Trek paused','Use WASD or the arrow keys to walk. B opens rides. Press P for selfies. Move the mouse to look. Click the trail to capture the pointer. Press Esc to release it. V switches views. Scroll to zoom in third person. Follow the trail through both flag gates. At the fork, take the steps on the left or the longer path on the right.',[[p.next===stops.length?'Replay':'Resume',()=>{if(p.next===stops.length)reset()}],['Restart',reset],['Expedition map',atlas],['Journal',journal],['Rides',rides],['Pack / shop',pack],['Settings',settings]])}
const photo=selfieMode(renderer.domElement,camera,hero,route)
function exitPhoto(){
 photo.close();viewMode();if(ride)hero.ride(ride,p.distance)
}
$('capture').onclick=()=>photo.save(render)
$('exitPhoto').onclick=exitPhoto
onkeydown=e=>{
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
 if(e.code==='Escape'&&p.next<stops.length&&c.health>0){if(panel.hidden)pause();else panel.hidden=true;return}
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
 if(e.code==='KeyE')return talk()
 if(e.code==='KeyF'){
  assist=!assist;note(assist?'Assisted steering on - hold W':'Free movement');return
 }
 if(e.code==='KeyI')return pack()
 if(e.code==='KeyR')return camp()
 if(e.code==='KeyM')return atlas()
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
 if(photo.active||!panel.hidden||(!document.pointerLockElement&&e.target!==canvas))return
 if(!e.movementX&&!e.movementY)return
 yaw+=e.movementX*.003
 pitch=clamp(pitch+e.movementY*.0026,firstPerson?-1.42:-.55,firstPerson?1.42:1.1)
})
canvas.onpointermove=e=>{
 if(!drag||e.pointerType==='mouse'||!panel.hidden)return
 yaw+=e.movementX*.005
 pitch=clamp(pitch+e.movementY*.004,firstPerson?-1.42:-.55,firstPerson?1.42:1.1)
}
onwheel=e=>{if(panel.hidden&&!photo.active&&!firstPerson)zoom=clamp(zoom+e.deltaY*.004,.68,10)}
function blocked(x,s,camera=false){
 return obstacles.some(o=>Math.abs(s-o.s)<6&&Math.hypot(x-o.x,s-o.s)<(camera&&o.crown?o.crown:o.r))
}
function update(dt){
 const forward=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
 const side=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 if(assist&&forward>0&&!side){
  const dir=stops[p.next].at<p.s?-1:1
  const aim=Math.atan2(path(p.s+dir*1.6,branch)-p.x,dir*1.6)
  yaw+=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw))*Math.min(1,dt*10)
 }
 const angle=yaw+Math.atan2(side,forward),moving=!!(forward||side)
 if(energy<1)exhausted=true
 if(energy>20)exhausted=false
 const sprint=(keys.ShiftLeft||keys.ShiftRight)&&!exhausted
 const mode=modes[ride]
 const gear=i=>user.wear[i]>0?user.gear[i]:0
 air=tick(c,dt,floor(p.x,p.s)+1780,moving?ride?(sprint?3:1.6)*mode.effort:sprint?3:jog?2:1:0,gear(1))
 if(!c.health){
  delete user.run;persist()
  menu('Rescue','The team returned you to the village. Rest at checkpoints and use supplies from your pack.',[['Restart',reset]])
  return
 }
 const grade=clamp((floor(p.x+Math.sin(angle),p.s+Math.cos(angle))-floor(p.x,p.s)),-.45,.65)
 const load=user.food*.015+user.water*.025
 const pace=1/(1+Math.max(0,grade)*(.65+load)+Math.max(0,-grade-.15)*.45)
 const speed=ride?Math.min(Math.abs(p.s-276)<18?3.6:15,pace*(sprint?mode.fast:mode.speed)*(1-air.w*.025)):pace*(sprint?6:jog?3.7:1.65)*(1+gear(0)*.045)*(1-air.w*.025)*(1-c.fatigue*.002-c.strain*.002)
 p.time+=dt
 energy=clamp(energy+dt*(sprint&&moving?-(mode.effort??1)*(6+user.food*.1+user.water*.1)*(1-rank(user)*.01):3),0,100-c.fatigue*.25-c.cold*.22-c.strain*.2)
 const startX=p.x,startS=p.s
 if(!ride)hero.root.rotation.y=-steer(walk,dt,-hero.root.rotation.y,angle,moving?speed:0)
 if(ride?moving:walk.x||walk.s){
  const s=clamp(p.s+(ride?Math.cos(angle)*speed:walk.s)*dt,-6,route.distanceMeters+10)
  const x=p.x+(ride?Math.sin(angle)*speed:walk.x)*dt
  const margin=Math.abs(s-276)<16?1.58:20
  if(Math.min(Math.abs(x-path(s)),Math.abs(x-path(s,1)))<margin&&!blocked(x,s)){
   if(ride)rideSlope+=(Math.atan(grade)-rideSlope)*Math.min(1,dt*7)
   const reached=advance(p,x,s)
   if(reached){
    if(p.next===stops.length)complete()
    else {checkpoint();note(reached.name+' reached · R to rest · I for supplies')}
   }
   if(ride)stride+=speed*dt*2.7
  }else if(!ride)walk.x=walk.s=0
  if(ride){
   const turn=-angle-hero.root.rotation.y
   hero.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*11))
  }
 }
 if(ride)hero.ride(ride,p.distance)
 else{
  gait(walk,dt,p,-hero.root.rotation.y,p.x-startX,p.s-startS,sprint,footing)
  stride=walk.phase*Math.PI
  hero.walk(walk)
 }
}
const eyePosition=new T.Vector3()
function render(){
 const {x,s}=p,y=floor(x,s)
 const lift=photo.active?0:modes[ride].lift
 hero.root.position.set(x,ride||photo.active?y+.1+lift:(walk.base??footing(x,s)), -s)
 placeRide(photo.active?0:ride,hero.root,p.distance,rideSlope)
 updateForest(x,s,renderer.getPixelRatio())
 sun.target.position.copy(hero.root.position);sun.position.set(x-24,y+38,20-s)
 const fov=firstPerson?76+walk.fov:61
 if(!photo.active&&Math.abs(camera.fov-fov)>.005){camera.fov=fov;camera.updateProjectionMatrix()}
 if(photo.active)photo.compose()
 else if(firstPerson){
  const sway=walk.sway
  camera.position.set(x+sway*Math.cos(yaw),y+1.78+lift+walk.dip+.003*Math.sin(walk.time*1.9),-s+sway*Math.sin(yaw))
  if(!ride){
   // Stabilize the socket against the trail profile and keep look independent of banking.
   hero.eyes.getWorldPosition(eyePosition)
   camera.position.lerp(eyePosition,.13)
  }
  camera.rotation.set(-pitch,-yaw,0,'YXZ')
 }else{
 const offset=clamp((zoom-.9)/3,0,1)
 const focus=new T.Vector3(x+.67*offset*Math.cos(yaw),y+1.75+lift+walk.dip*.45-.4*offset,-s+.67*offset*Math.sin(yaw))
 camera.position.copy(focus).addScaledVector(new T.Vector3(-Math.sin(yaw),0,Math.cos(yaw)),.22)
 let r=.35
 for(;r<zoom;r+=.15){
  const X=focus.x-r*Math.sin(yaw)*Math.cos(pitch),S=-focus.z-r*Math.cos(yaw)*Math.cos(pitch)
  if(blocked(X,S,true)||focus.y+r*Math.sin(pitch)<ground(X,S)+.26)break
  camera.position.set(X,focus.y+r*Math.sin(pitch),-S)
 }
 camera.lookAt(focus)
 }
 camera.updateMatrixWorld()
 const target=stops[Math.min(stops.length-1,p.next)],t=target.at
 $('title').textContent=route.name+(ride?' / '+modes[ride].name:'')
 $('objective').textContent=target.name+'  ·  '+Math.round(Math.hypot(t-s,path(t)-x))+' m'
 $('height').textContent=Math.round(1780+y).toLocaleString('en-US')+' m'
 $('trail').value=clamp(s/route.distanceMeters,0,1);hud(p,c,energy,yaw)
 const risk=c.strain>55?'Altitude · Rest at camp':c.cold>55?'Cold · Seek shelter':c.water<25?'Drink water · I':c.food<25?'Eat food · I':''
 $('status').innerHTML=weather[air.w]+' · '+Math.round(air.temp)+'°C · '+Math.floor(c.clock%24)+'h'+(risk?'<br><b>'+risk+'</b>':'')
 scene.fog.density=air.w===2||air.w===7?.015:.00105+air.w*.00044
 sun.intensity=air.night?.1:2.1-air.w*.21
 scene.background.setHex(air.night?0x1b2840:air.w>1?0xabbec6:0x83addd)
 horizon(hero.root.position,air,p.time,renderer.getPixelRatio())
 effects(p,hero.root.position,air,stride,!panel.hidden)
 draw(air,p.time,photo.active||!panel.hidden,user.blur!==false)
}
let last=performance.now()
document.querySelector('footer').insertAdjacentHTML('afterbegin','<kbd>E</kbd> Guide ')
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 for(let left=dt;left>1e-8&&panel.hidden&&!photo.active&&p.next<stops.length;left-=1/90)update(Math.min(left,1/90))
 render();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

