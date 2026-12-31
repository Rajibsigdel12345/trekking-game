import {updateSnow,snowfall,lying,walkers,lamps,wetness} from './materials.js'
import {lookout} from './lookout.js'
import {transport,modes} from './transport.js'
import {selfieMode} from './selfie.js'
import {graphics} from './graphics.js'
import {wind} from './kit-models.js'
import {skyline} from './skyline.js'
import {hud,atlasMap} from './hud.js'
import {ambience,soundOn,soundReady} from './ambience.js'
import * as T from 'three'
import {save,rank,ranks,reward} from './campaign.js'
import {datum,scale as unit} from './geography.js'
import {user,fresh,advance,nearest,stops,route,clamp,aim,scale,camps,point as spot,kit,trek,treks,reach} from './game.js'
import {motion,steer,gait} from './locomotion.js'
import {riding,place,drive,roll,knock} from './riding.js'
import {steady} from './steady.js'
import {moments} from './moments.js'
import {tracks} from './tracks.js'
import {feel} from './feel.js'
import {touchPad} from './touch.js'
import {crisp} from './crisp.js'
import {companions} from './dogs.js'
import {moods} from './mood.js'
import {trekkers} from './folk.js'
import {namaste} from './guide.js'
import {localGuide} from './guide.js'
import {solids} from './solids.js'
import {landmarks} from './landmarks.js'
import {topic,dogNames} from './stories.js'
import {playerModel} from './player-model.js'
import {condition,tick,rest,weather,tiers,slots,price,purchase,cap} from './survival.js'
const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.08,kit?9000:18000)
let detail=1
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(detail>1)renderer.setSize(innerWidth*detail,innerHeight*detail,false)}
const sharpen=matchMedia('(pointer:coarse)').matches?crisp(k=>{detail=k;resize()}):null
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
const elevation=(s,y)=>kit?kit.elevation(s,y):datum+scale*y
const prints=tracks(renderer)
// Snow underfoot, 0 to 1: what lies there and what is falling. Nothing on bridges.
const snowAt=(x,s)=>{const n=area.snowCover(x,s);return n<0?-1:Math.min(1,n+snowfall.value*.9)}
let sunk=0
// Snow gives way a little under paws, hooves and tyres.
const soft=(x,s)=>footing(x,s)-.05*Math.max(0,snowAt(x,s))
const hero=await model.catch(error=>{
 $('toast').textContent='Could not load character_new.glb. Reload to retry.'
 throw error
})
$('toast').hidden=true

const placeRide=await transport(scene,soft)
const peaks=lookout(camera,kit)
const draw=graphics(renderer,scene,camera)
const horizon=skyline(scene,renderer,sun,kit)
const effects=ambience(scene,floor)
const local=localGuide(scene,hero),guide=local.root
const host=kit?{x:spot(6).x+2.4,s:spot(6).s}:byPath(camps[0].at+20,3.4)
guide.position.set(host.x,floor(host.x,host.s)+.02,-host.s)
guide.rotation.y=Math.PI
let assist=false
function byPath(at,side){
 const a=spot(at),b=spot(at+8),q=Math.atan2(b.x-a.x,b.s-a.s)
 return {x:a.x+side*Math.cos(q),s:a.s-side*Math.sin(q)}
}
function talk(){
 // Whoever is nearer: people on the trail, or the guide in the village.
 const friend=folk.near(p.x,p.s)
 if(friend&&(visit||friend.far<Math.hypot(p.x-host.x,p.s-host.s)))return folk.ask(p.x,p.s)
 if(Math.hypot(p.x-camps[0].x,p.s-camps[0].s)>12){note('The guide is at '+camps[0].name);return}
 menu(camps[0].name,kit?kit.guide+' Press M for the route, R to rest at a stop and I for supplies.':'Cross the long bridge to Jhinu Danda and climb the stone steps to Chhomrong. Follow the flags up the Modi Khola valley to Machhapuchhre Base Camp, then turn west for Annapurna Base Camp. Press M for the route, R to rest at a gate and I for supplies.',[['Follow trail with W',()=>{assist=true}],['Walk freely',()=>{assist=false}]])
}
let p=fresh(),yaw=aim(p,stops[0]),pitch=.105,zoom=4.45,stride=0,jog=false,energy=100,keys={},drag=false
let walk=motion()
const view=steady()
let ride=0,rideSlope=0,travelSpeed=0,machine=riding()
function setRide(i){
 walk=motion()
 ride=i;rideSlope=0;travelSpeed=0;machine=riding();moment.reset()
 p.ride=i
 hero.root.rotation.set(0,hero.root.rotation.y,0)
 hero.step()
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
// What the player chose for the sky. The haze drifts from the old weather to the new.
let hazeWas=0,clearing=1
const mood=moods(user,changed=>{hazeWas=scene.fog.density;clearing=0;air=outside();persist();folk.sky(mood.w,mood.time,changed)})
const outside=()=>tick(c,0,visit?.camp.h??elevation(p.s,floor(p.x,p.s)),0,gear(1),mood)
// Worn-out gear gives nothing.
const gear=i=>user.wear[i]>0?user.gear[i]:0
const run=kit?user.kitRuns?.[trek]:user.run
// Runs saved when the trek began at Chhomrong count two stops fewer.
if(!kit&&run&&!run.stops)run.next+=2
// Places are saved in game units: find them again when the scale has changed.
if(!kit&&run&&run.unit!==unit&&Number.isFinite(run.at)){const {x,s}=spot(run.at);Object.assign(run,{x,s})}
function keep(run){
 if(!kit){if(run)user.run=run;else delete user.run;return}
 user.kitRuns={...user.kitRuns,[trek]:run}
}
if(run&&Number.isInteger(run.next)&&run.next>=0&&run.next<stops.length&&Number.isFinite(run.at)&&run.at>=camps[0].at&&run.at<=route.finish.at&&
 Number.isFinite(run.x)&&Number.isFinite(run.s)&&nearest(run.x,run.s,run.at).distance<=reach&&
 Object.keys(c).every(k=>Number.isFinite(run.c?.[k]))&&[run.distance,run.gain,run.time,run.energy].every(Number.isFinite)&&!user.history.some(h=>h.token===run.token)){
 p=run;c=run.c;energy=run.energy;yaw=aim(p,stops[p.next])
 if(Number.isInteger(run.ride)&&modes[run.ride])ride=run.ride
}
hero.root.rotation.order='YXZ'
hero.root.rotation.y=-yaw
air=tick(c,0,route.start,0,0,mood)
function checkpoint(){
 if(!visit&&p.next<stops.length&&c.health>0)keep({...p,c,energy,stops:stops.length,unit})
 persist()
}
onpagehide=checkpoint
function camp(){
 if(!nearCamp()){note('Rest under the flags or at the village');return}
 rest(c,elevation(p.s,floor(p.x,p.s)));energy=100;c.water=100;checkpoint();note('Rested one hour · Water replenished at camp')
 if(!ride&&moment.sit(true))moment.drink(()=>{},1.7)
}
function nearCamp(){return camps.some(t=>Math.hypot(t.x-p.x,t.s-p.s)<12)}
function pack(){
 const buttons=[['Back',pause]]
 for(const key of ['water','food']){
  if(user[key]&&c[key]<100)buttons.push(['Use '+key,()=>{user[key]--;c[key]=cap(c[key]+50);checkpoint();pack();if(key==='water'&&!ride)moment.drink(()=>{})}])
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
function reset(){visit=null;p=fresh();news.length=0;lying.value=0;setRide(0);dogs.place(p,0);c=condition(route.start);user.food=Math.max(user.food,2);user.water=Math.max(user.water,1);energy=100;yaw=aim(p,stops[0]);pitch=.105;jog=false;hero.root.rotation.y=-yaw;checkpoint();note('Follow the flags to '+stops[0].name)}
function persist(){
 try{save(localStorage,user)}catch{note('Storage unavailable. Progress may be lost.')}
}
let visit=null
function visitCamp(camp){
 if(!visit){
  checkpoint()
  visit={p,c,air,energy,yaw,pitch,ride,rideSlope,assist,walk,stride,jog,exhausted,machine}
 }
 visit.camp=camp
 p={...visit.p,x:camp.x,s:camp.s,at:camp.at,visiting:true}
 c=condition(camp.h)
 air=tick(c,0,camp.h,0,0,mood)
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
 ;({p,c,air,energy,yaw,pitch,ride,rideSlope,assist,walk,stride,jog,exhausted,machine}=visit)
 visit=null;air=outside()
 hero.root.rotation.set(0,-yaw,0)
 hero.step()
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
 menu('Graphics','High and Epic enable soft shadows, bloom, volumetric fog and optional camera blur on HDR hardware.',[...[['Low',.65],['Medium',.85],['High',1],['Epic',1.25]].map(([name,k])=>[name+(renderer.getPixelRatio()===k?' ✓':''),()=>{quality(k,k>=1);note('Graphics: '+name)}]),['Fog: '+(user.fog??'auto')+' (H)',()=>{toggleFog();settings()}],['Automatic fog',()=>{delete user.fog;persist();settings()}],['Motion blur '+(user.blur===false?'off':'on'),()=>{user.blur=user.blur===false;persist();settings()}],['Back',pause]])
}
function quality(scale,shadows){
 applyQuality(scale,shadows)
 user.quality=[scale,shadows];persist()
}
function applyQuality(scale,shadows){
 detail=1;sharpen?.reset()
 renderer.setPixelRatio(scale);renderer.shadowMap.enabled=shadows;resize()
 area.quality?.(scale);prints.quality(scale)
}
applyQuality(...preset)
function pause(){if(visit)return atlas();menu('Trek paused','Use WASD or the arrow keys to walk. B opens rides. Press P for selfies. X sits down, Q drinks from your bottle and Z pets or calls the dogs. E talks to people on the trail. Move the mouse to look. Click the trail to capture the pointer. Press Esc to release it. V switches views. H toggles fog. T changes the weather and Y the time of day; both stay as you choose. Scroll to zoom in third person. Press M to see the route from '+camps[0].name+'. N changes trek. F enables assisted steering. Rest at the flags with R.',[[p.next===stops.length?'Explore base camp':'Resume',()=>{}],['Restart',reset],['Expedition map',atlas],['Choose a trek',chooseTrek],['Journal',journal],['Rides',rides],['Weather: '+weather[mood.w]+', '+mood.time.toLowerCase()+' (T, Y)',()=>mood.show(12)],['Pack / shop',pack],['Settings',settings]])}
const photo=selfieMode(renderer.domElement,camera,hero,route)
function exitPhoto(){
 photo.close();viewMode()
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
  keys={};drag=false;photo.open(yaw);folk.tell('photo');return
 }
 if(e.code==='KeyV'){
  firstPerson=!firstPerson
  user.firstPerson=firstPerson
  viewMode();persist()
  note(firstPerson?'First person':'Third person')
  return
 }
 if(e.code==='KeyE'&&(!visit||folk.near(p.x,p.s)))return talk()
 if(mood.key(e.code))return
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
 if(e.code==='KeyX'){
  if(ride)return note('Get off with B before you sit')
  if(moment.sit()){effects.cue('sigh');folk.tell('sit')}
  return
 }
 if(e.code==='KeyQ')return drinkUp()
 if(e.code==='KeyZ')return callDogs()
 keys[e.code]=true
 if(e.code==='KeyC')jog=!jog
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag=false}
const canvas=renderer.domElement
const stick=touchPad(code=>code?onkeydown({code,repeat:false,preventDefault(){}}):soundOn())
// On a phone, a tap on the weather opens the choices.
document.querySelector('.alt').onclick=()=>{soundOn();if(mood.open)mood.hide();else mood.show(12)}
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
// Obstacles sorted into strips along the trail, so only the near ones are checked.
const strips=new Map()
for(const o of obstacles)for(let i=Math.floor((o.s-6)/12);i<=Math.floor((o.s+6)/12);i++)strips.set(i,[...strips.get(i)??[],o])
function solid(x,s,camera=false){
 return strips.get(Math.floor(s/12))?.find(o=>!(o.kit&&Math.hypot(p.x-o.x,p.s-o.s)<o.r)&&Math.abs(s-o.s)<6&&Math.hypot(x-o.x,s-o.s)<(camera&&o.crown?o.crown:o.r))
}
// Gate posts beside the path only turn the camera aside.
const slim=area.posts??[]
// The camera keeps out of tree crowns, houses and posts.
const blocked=(x,s,camera=false)=>kit?area.blocked(x,s,camera):!camera?!!solid(x,s):!!strips.get(Math.floor(s/12))?.some(o=>o.crown&&!o.kit&&Math.hypot(x-o.x,s-o.s)<o.crown)||walls.view(x,s)<.2||slim.some(o=>Math.abs(s-o.s)<.34&&Math.hypot(x-o.x,s-o.s)<.34)
// People on the trail: {x,s,r}.
const others=[{...host,r:.42}]
hero.root.userData.mover=guide.userData.mover=true
// Metres to the middle of the nearest path, the steps down to the waterfall included.
function offPath(x,s){
 let d=nearest(x,s).distance
 for(let i=1,q=kit?.side;q&&i<q.length;i++){
  const a=q[i-1],b=q[i],u=b.x-a.x,v=b.s-a.s,k=clamp(((x-a.x)*u+(s-a.s)*v)/(u*u+v*v),0,1)
  d=Math.min(d,Math.hypot(x-a.x-k*u,s-a.s-k*v))
 }
 return d
}
const walls=solids(scene,floor,offPath,area.trees)
// Round parts of a body: metres ahead of the middle, radius. The front wheel meets the wall first.
const bodies=[[[0,.28]],[[.78,.3],[.1,.4],[-.55,.36]],[[.8,.17],[.3,.33],[-.42,.18]],[[.8,.2],[.35,.4],[-.62,.22]]]
// Keep a dog clear of walls and trees and near the path.
function lead(px,ps,x,s,r=.2){
 if(kit)[x,s]=area.confine(px,ps,x,s)
 ;[x,s]=walls.push(x,s,r)
 if(kit)[x,s]=area.confine(px,ps,x,s)
 const gap=walls.gap(x,s)
 return gap<.14&&gap<=walls.gap(px,ps)?[px,ps]:[x,s]
}
const dogs=companions(scene,{surface:soft,settle:lead,spot,nearest,scale,begin:camps[0].at,length:route.finish.at,narrow:!!kit})
for(const d of dogs.pack)d.model.root.userData.mover=true
const moment=moments(hero,()=>{effects.cue('drink');effects.cue('ahh');folk.tell('drink')})
const sense=feel({effects,hero,snowAt,floor:footing})
// Other people on the trail, and the places they have something to tell about.
const places=camps.map(c=>({at:c.at,topic:topic(c.name)})).concat(kit?[]:landmarks.map(([at,name])=>({at,topic:topic(name)})))
const folk=trekkers(scene,hero,{surface:soft,around,spot,nearest,scale,begin:camps[0].at,length:route.finish.at,sites:places,trek,others,cue:effects.cue,snowy:()=>snowfall.value>.55,
 // Far from the walker the middle of the path will do.
 settle:(px,ps,x,s)=>Math.hypot(x-p.x,s-p.s)<26?lead(px,ps,x,s,.27):kit?area.confine(px,ps,x,s):[x,s],
 tread(foot,side,far){const snow=snowAt(foot.x,foot.s);if(snow>=0)prints.press('boot',foot.x+.06*Math.sin(foot.yaw),foot.s+.06*Math.cos(foot.yaw),foot.yaw,.8,side<0);if(far<12)effects.cue('step',{far,snow})}})
const greet=namaste(hero.root,hero.body)
let idle=0,shaking=12,tune=60,welcomed=false
// The trekker's own voice: shivering, humming, and words about how the day is going.
function murmurs(dt){
 idle=travelSpeed<.15&&(!ride||machine.v<.15)?idle+dt:0
 const quiet=!folk.talk.busy
 if((air.temp<-1||c.cold>45)&&!moment.drinking&&quiet&&(shaking-=dt*(idle>1?1.6:.7))<0){shaking=16+Math.random()*14;effects.cue('shiver')}
 if(!ride&&travelSpeed>.8&&travelSpeed<2&&sense.winded<.4&&air.w<2&&c.fatigue<50&&folk.talk.quiet>12&&(tune-=dt)<0){tune=150+Math.random()*90;effects.cue('hum')}
 if(quiet&&p.time>20){
  const need=c.strain>55?'height':c.cold>55?'cold':c.water<25?'thirst':c.food<25?'hunger':''
  if(need)folk.self(need)
 }
 if(!welcomed&&!visit&&Math.hypot(p.x-host.x,p.s-host.s)<4.4&&p.time>1.2)welcomed=folk.greeted({name:'Guide',color:'#ffb27a',voice:{pitch:.9,rate:.97},x:host.x,s:host.s,head:()=>guide.localToWorld(new T.Vector3(0,1.7,0))})
}
// Whoever moves by themselves, so that gathered frames follow them.
const upper={...hero.trunk,mid:new T.Vector3(0,1.5,.05),half:new T.Vector3(.6,.5,.6)},trail3={mid:new T.Vector3(0,.99,0),half:new T.Vector3(.5,.95,.7)},mounted={mid:new T.Vector3(0,1.3,0),half:new T.Vector3(.85,1.26,1.5)},furry={mid:new T.Vector3(0,.5,0),half:new T.Vector3(.4,.46,.8)}
scene.userData.movers=()=>peaks.active?[]:[upper,{object:hero.root,...(ride?mounted:trail3)},...dogs.pack.filter(d=>d.here).map(d=>({object:d.model.root,...furry})),...folk.people.filter(m=>m.party.here<15).slice(0,4).map(m=>({object:m.root,...trail3}))]
lying.value=clamp(Number(p.snow)||0,0,1)
let dogTime=0,way=1,overSide=1,overSince=0
dogs.place(p,p.friends??0)
function callDogs(){
 if(ride)return note('Get off with B first')
 const close=dogs.nearest(p.x,p.s)
 if(close&&close.far<2.4&&walk.weight<.3){moment.pet(close.d);dogs.events.push({type:'pet',dog:close.d})}
 else{dogs.call();dogs.events.push({type:'whistle'});if(!close)note('You whistle. The dogs are on their way')}
}
function drinkUp(){
 if(ride)return note('Get off with B before you drink')
 if(moment.drinking)return
 // A full trekker only takes a sip.
 if(c.water>94)return moment.drink(()=>{})
 if(!user.water&&!nearCamp())return note('Your bottles are empty. Rest at a camp or buy water in the pack')
 moment.drink(()=>{if(nearCamp())c.water=100;else if(user.water){user.water--;c.water=cap(c.water+50)}checkpoint()})
}
// News about the dogs waits until no other message is showing.
const news=[]
function stepDogs(){
 if(news.length&&$('toast').hidden&&panel.hidden&&!photo.active)note(news.shift())
 const y=hero.root.position.y,facing=-hero.root.rotation.y
 hero.eyes.getWorldPosition(eyePosition)
 dogs.step(Math.min(.1,dogTime),{x:p.x,s:p.s,at:p.at,facing,speed:ride?machine.v:travelSpeed,ride,seated:moment.sitting,photo:photo.active,pet:moment.friend,way,forward:true,
  side:!!kit?.side&&kit.onSide(p.x,p.s),roaming:!kit&&(!!visit||p.next===stops.length),head:eyePosition.clone().setY(Math.max(eyePosition.y,y+.9)),wind:.15+.08*air.w,snow:air.w>5?.75:0,light:renderer.getPixelRatio()<1},camera)
 murmurs(dogTime)
 folk.step(Math.min(.1,dogTime),{x:p.x,s:p.s,at:!kit&&(visit||p.next===stops.length)?nearest(p.x,p.s,p.at).at:p.at,facing,look:yaw,way,speed:ride?machine.v:travelSpeed,still:idle,ride,photo:photo.active,wants:!!(keys.KeyW||keys.ArrowUp||stick.y),
  side:!!kit?.side&&kit.onSide(p.x,p.s),roaming:!kit&&(!!visit||p.next===stops.length),light:renderer.getPixelRatio()<.8},camera)
 dogTime=0
 for(const e of dogs.events.splice(0)){
  if(e.type==='meet'){p.friends=(p.friends??0)+1;news.push(e.dog.name+', a mountain dog, joins your trek · Z to pet or call')}
  if(e.type==='come')news.push(e.dog.name+', a mountain dog, has seen you and is coming over')
  if(e.type==='paw'&&snowAt(e.x,e.s)>=0)prints.press('paw',e.x,e.s,e.yaw+(e.i%2?.08:-.08),.75)
  // Sounds come from where the dog is.
  if(e.type==='bark'||e.type==='pet'||e.type==='whistle'){const q=e.dog,a=q?Math.atan2(q.x-p.x,q.s-p.s)-yaw:0;effects.cue(e.type,q?{far:Math.hypot(q.x-p.x,q.s-p.s),pan:.8*Math.sin(a),deep:q.i?1.14:1}:{})}
  if(e.type==='pet'){note(e.dog.name+' is happy to see you');folk.self('dog',60)}
  // Whoever walks along asks about the dog.
  if(e.type==='bark'&&e.dog.met)folk.tell('dog',{ne:dogNames[e.dog.name],en:e.dog.name,every:240})
 }
}
// The nearest heading that is free for the next steps, so that nobody walks on against a post.
function around(x,s,heading,need=.29,far=1.3,side=1){
 const free=a=>{for(let d=.35;d<=far;d+=.3)if(walls.gap(x+Math.sin(a)*d,s+Math.cos(a)*d)<need)return d;return 9}
 let best=heading,open=free(heading)
 if(open<9)for(const turn of [.35,.7,1.05,1.4])for(const k of [side,-side]){
  const d=free(heading+k*turn);if(d>open+.2){open=d;best=heading+k*turn}
  if(d===9)return best
 }
 return best
}
let veer=1
// Slide round trees, walls, people and the edge of the valley instead of stopping dead.
let bend=0,nudged=0
function glide(x,s,center,facing=0){
 const push=(o,r)=>{
  const d=Math.hypot(x-o.x,s-o.s)
  if(d>=r)return
  // Straight at the middle: step off to one side.
  const a=d>1e-4?Math.atan2(x-o.x,s-o.s):0
  x=o.x+Math.sin(a)*(r+.002);s=o.s+Math.cos(a)*(r+.002)
 }
 for(const o of others)if(Math.hypot(p.x-o.x,p.s-o.s)>o.r*.6)push(o,o.r)
 // Dogs that sit or lie are walked round too, unless there is no room: then they make way.
 const wasX=x,wasS=s
 if(!ride&&nudged<.6&&area.snowCover(p.x,p.s)>=0)for(const d of dogs.pack)if(d.here&&d.v<.25&&d!==moment.friend&&Math.hypot(p.x-d.x,p.s-d.s)>.3)push(d,.42)
 nudged=x!==wasX||s!==wasS?nudged+1/90:Math.max(0,nudged-1/180)
 const limit=()=>{
  if(kit){[x,s]=area.confine(p.x,p.s,x,s);return}
  const edge=center??nearest(x,s,p.at),far=center?36:12,d=Math.hypot(x-edge.x,s-edge.s)
  if(d>far){x=edge.x+(x-edge.x)*(far-.01)/d;s=edge.s+(s-edge.s)*(far-.01)/d}
 }
 limit()
 ;[x,s]=foothold(x,s)
 const sin=Math.sin(facing),cos=Math.cos(facing),parts=bodies[ride]
 bend=0
 for(let n=0,moved=1;n<4&&moved>.002;n++){
  moved=0
  for(const [at,r] of parts){
   const a=x+sin*at,b=s+cos*at,q=walls.push(a,b,r)
   if(!q[2])continue
   x+=q[0]-a;s+=q[1]-b;moved+=q[2]
   // A wheel that is pushed aside turns the machine along the wall.
   if(at>.5)bend+=(q[0]-a)*cos-(q[1]-b)*sin
  }
  limit()
 }
 // Wedged in: stay, unless this step leads out.
 const room=(x,s)=>Math.min(...parts.map(([at,r])=>walls.gap(x+sin*at,s+cos*at)-r)),left=room(x,s)
 return left<-.06&&left<=room(p.x,p.s)+1e-4?[p.x,p.s]:[x,s]
}
// Nobody walks up a cliff or steps off a ledge. Beside the trail, steep ground turns the walker along it.
function foothold(x,s){
 const near=offPath(p.x,p.s)
 if(near<1.7||area.snowCover(p.x,p.s)<0)return [x,s]
 const e=.45,gx=(floor(p.x+e,p.s)-floor(p.x-e,p.s))/(2*e),gs=(floor(p.x,p.s+e)-floor(p.x,p.s-e))/(2*e),g=Math.hypot(gx,gs)
 if(g<.95)return [x,s]
 const ux=gx/g,us=gs/g,along=(x-p.x)*ux+(s-p.s)*us,from=along>0?.95:1.35,stay=along*T.MathUtils.smoothstep(g,from,from+.5)
 // Back towards the trail is always possible.
 if(offPath(x,s)<near-1e-5)return [x,s]
 return [x-ux*stay,s-us*stay]
}
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
let course=null,swing=0,way0=null
// A boot comes down.
function tread(foot,side){
 if((walk.grade??0)>.3&&Math.random()<.13)effects.cue('effort')
 const snow=snowAt(foot.x,foot.s)
 sense.strike(foot.x,foot.s,foot.y,walk.x,walk.s,.5+1.1*walk.run)
 if(snow<0)return
 prints.press('boot',foot.x+.06*Math.sin(foot.yaw),foot.s+.06*Math.cos(foot.yaw),foot.yaw,.8+.2*walk.run,side<0)
}
function update(dt){
 view.settle(p,floor(p.x,p.s))
 dogTime+=dt
 let forward=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
 let side=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 if(stick.x||stick.y){forward=stick.y;side=stick.x}
 const exploring=!!visit||p.next===stops.length
 if(!exploring&&assist&&forward>0&&!side){
  const detour=area.detour?.(p,dt),heading=detour?.heading??aim(p,stops[p.next])
  if(detour?.stop)forward=0
  const open=around(p.x,p.s,heading,ride?.42:.29,ride?2:1.3,veer);if(open!==heading)veer=Math.sign(turn(open-heading))
  course??=yaw
  course+=turn(open-course)*Math.min(1,dt*10)
  // The view comes round gently behind the walker, so corners do not swing it.
  swing+=(turn(course-yaw)*20-swing*9)*dt
  yaw+=swing*dt
 }else{course=null;swing=0}
 const angle=(course??yaw)+Math.atan2(side,forward),moving=!!(forward||side)
 if(moving)moment.stop()
 const friend=moment.friend
 const up=moment.down
 moment.update(dt,friend?.sit>.7)
 if(up<.96&&moment.down>=.96&&snowAt(p.x,p.s)>=0)prints.press('seat',p.x-Math.sin(-hero.root.rotation.y)*.47,p.s-Math.cos(hero.root.rotation.y)*.47,-hero.root.rotation.y,.9)
 sunk+=((moment.down>.5||ride?0:.05*Math.max(0,snowAt(p.x,p.s)))-sunk)*Math.min(1,dt*5)
 if(energy<1&&!exhausted){exhausted=true;effects.cue('pant');folk.self('tired',90)}
 if(energy>20)exhausted=false
 const mode=modes[ride]
 const sprint=(keys.ShiftLeft||keys.ShiftRight||stick.run)&&(mode.freeSprint||!exhausted)
 // Hunger, cold and strain were balanced at 8 m to a unit: a leg costs the same at any scale.
 if(!exploring)air=tick(c,kit?dt:dt*unit/8,elevation(p.s,floor(p.x,p.s)),moving?ride?(sprint?3:1.6)*mode.effort:sprint?3:jog?2:1:0,gear(1),mood)
 if(!c.health){
  keep();persist()
  menu('Rescue','The team returned you to the village. Rest at checkpoints and use supplies from your pack.',[['Restart',reset]])
  return
 }
 const grade=clamp((floor(p.x+Math.sin(angle),p.s+Math.cos(angle))-floor(p.x,p.s)),-.45,.65)
 const load=user.food*.015+user.water*.025
 const pace=1/(1+Math.max(0,grade)*(.65+load)+Math.max(0,-grade-.15)*.45)
 const speed=ride?Math.min(15,pace*(sprint?mode.fast:mode.speed)*(1-air.w*.025)):pace*(sprint?6:jog?3.7:1.65)*(1+gear(0)*.045)*(1-air.w*.025)*(1-c.fatigue*.002-c.strain*.002)*(1-moment.down)
 p.time+=dt
 // Sitting rests the legs.
 if(moment.down>.9){energy=Math.min(100,energy+dt*4);c.fatigue=cap(c.fatigue-dt*.12)}
 energy=exploring||mode.freeSprint?Math.min(100,energy+dt*3):clamp(energy+dt*(sprint&&moving?-(mode.effort??1)*(6+user.food*.1+user.water*.1)*(1-rank(user)*.01):3),0,100-c.fatigue*.25-c.cold*.22-c.strain*.2)
 travelSpeed=0
 const startX=p.x,startS=p.s
 machine.fast=!!sprint
 if(ride)place(machine,ride,p.x,p.s,-hero.root.rotation.y,soft)
 const facing=ride?drive(machine,dt,ride,-hero.root.rotation.y,angle,moving?speed:0):steer(walk,dt,-hero.root.rotation.y,friend&&!moving?Math.atan2(friend.x-p.x,friend.s-p.s):angle,moving?speed:friend&&!moving?1e-4:0)
 hero.root.rotation.y=-facing
 const goX=ride?Math.sin(facing)*machine.v:walk.x,goS=ride?Math.cos(facing)*machine.v:walk.s
 if(goX||goS){
  const center=visit?.camp??route.finish
  const [x,s]=glide(p.x+goX*dt,p.s+goS*dt,!kit&&exploring?center:null,facing)
  if(ride&&bend)hero.root.rotation.y-=clamp(bend*.9,-.05,.05)
  const location=nearest(x,s,p.at),went=Math.hypot(x-startX,s-startS)/dt,wanted=Math.hypot(goX,goS)
  if(kit||(exploring?Math.hypot(x-center.x,s-center.s)<=36:location.distance<=12)){
   if(exploring){p.roam=(p.roam??0)+Math.hypot(x-p.x,s-p.s);p.x=x;p.s=s;if(kit)p.at=location.at}
   const reached=!exploring&&advance(p,x,s,location)
   if(reached){
    if(p.next===stops.length){complete();folk.self('finish',0)}
    else {folk.self('reached',20);checkpoint();note(reached.name+' reached · R to rest · I for supplies')}
   }
  }
  travelSpeed=Math.hypot(p.x-startX,p.s-startS)/dt
  if(kit||!exploring)way=location.at>=(way0??location.at)?1:-1;way0=location.at
  // Something solid takes the speed out of the push against it.
  if(travelSpeed<wanted*.97){
   if(ride){
    if(travelSpeed<wanted*.45&&machine.v>2.4){knock(machine);effects.cue('oof')}
    else machine.v=Math.max(travelSpeed,machine.v-(machine.v-travelSpeed)*Math.min(1,dt*8))
   }else if(!kit||went<wanted*.2){walk.x=(p.x-startX)/dt;walk.s=(p.s-startS)/dt}
  }
 }
 if(ride){
  roll(machine,dt,ride,p.x,p.s,facing,travelSpeed*dt,soft)
  rideSlope=machine.slope;stride=machine.travel
  if(ride>1)sense.wheels(machine,ride,p.x,p.s,facing,dt)
  if(ride>1)machine.corner.forEach((w,i)=>{const at=machine.base[i];if(w.air>.05||machine.v<.45||snowAt(p.x,p.s)<0)prints.lift(i);else prints.roll(i,ride===2?'knobby':'block',p.x-Math.sin(facing)*at,p.s-Math.cos(facing)*at,i?.8:1)})
 }else{
  gait(walk,dt,p,facing,p.x-startX,p.s-startS,sprint,footing)
  stride=walk.phase
  if(walk.landed)tread(walk.feet[walk.landed],walk.landed)
  hero.walk(walk)
 }
 sense.breathe(dt,air.temp,clamp(ride===1||ride===3?.15:travelSpeed/6+Math.max(0,grade)*2*Math.min(1,travelSpeed),0,1),facing,{vx:p.x-startX?(p.x-startX)/dt:0,vs:p.s-startS?(p.s-startS)/dt:0,drinking:moment.drinking,tired:clamp(1-energy/70+c.strain*.004,0,1),talking:folk.talk.speaker?.name==='You',
  dogs:dogs.pack.filter(d=>d.here&&Math.hypot(d.x-p.x,d.s-p.s)<14).map(d=>({...dogs.head(d),yaw:d.yaw+d.lookYaw})),
  exhaust:ride===3&&hero.root.localToWorld(new T.Vector3(.171,.79,.74)),load:machine.power})
 local.update(walk.time,hero.root.position)
 stick.near?.(!ride&&Math.hypot(p.x-host.x,p.s-host.s)<7||!!folk.near(p.x,p.s))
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
 if(ride&&!photo.active){
  place(machine,ride,x,s,-hero.root.rotation.y,soft)
  hero.root.rotation.set(machine.pitch,hero.root.rotation.y,-machine.lean)
 }
 hero.root.position.set(x,photo.active?y+.1:ride?machine.height:(walk.base??footing(x,s))-sunk,-s)
 placeRide(photo.active?0:ride,hero,machine,(x,s,yaw)=>{if(snowAt(x,s)>=0)prints.press('hoof',x,s,yaw,1);sense.strike(x,s,footing(x,s),Math.sin(yaw)*machine.v,Math.cos(yaw)*machine.v,.8+machine.v/5)})
 if(!ride&&!photo.active&&walk.feet[1]){hero.walk(walk);moment.apply(walk.time,moment.friend&&dogs.head(moment.friend));if(!moment.drinking&&!moment.friend)greet(folk.salute)}
 if(dogTime)stepDogs()
 walls.ready(x,s,ride?9:4,-hero.root.rotation.y)
 prints.step(x,s,1/60)
 // Plants bend away from the trekker and the dogs.
 walkers.value[0].set(x,hero.root.position.y,-s,ride?1:.62)
 dogs.pack.forEach((d,i)=>d.here&&walkers.value[i+1]?.set(d.x,hero.root.position.y,-d.s,.5))
 updateForest(x,s,renderer.getPixelRatio())
 const fov=firstPerson?76+walk.fov:61
 if(!photo.active&&Math.abs(camera.fov-fov)>.005){camera.fov=fov;camera.updateProjectionMatrix()}
 // Looking through the trekker's eyes, their arms show when they hold or do something.
 const arms=firstPerson&&!photo.active&&(ride>0||moment.down>.02||moment.drinking||!!moment.friend)
 if(!photo.active)hero.root.visible=!firstPerson||arms
 hero.peel.value=arms?moment.drinking?.155:.25:0
 if(photo.active)photo.compose()
 else if(firstPerson){
  const sway=walk.sway
  camera.position.set(x+sway*Math.cos(yaw),level+1.78+lift+.003*Math.sin(walk.time*1.9),-s+sway*Math.sin(yaw))
  if(ride){
   // From the saddle: sit where the rider's eyes are, steadied against bumps.
   hero.eyes.getWorldPosition(eyePosition)
   camera.position.set(eyePosition.x,level+view.seat(eyePosition.y-level),eyePosition.z)
  }else{
   // Stabilize the socket against the trail profile and keep look independent of banking.
   hero.eyes.getWorldPosition(eyePosition)
   const low=moment.down
   eyePosition.y=T.MathUtils.lerp(camera.position.y,eyePosition.y,low)
   camera.position.lerp(eyePosition,.13+.87*low)
  }
  camera.rotation.set(-pitch,-yaw,ride?-machine.lean*.3:0,'YXZ')
  view.rest()
 }else{
 const offset=clamp((zoom-.9)/3,0,1)
 const eye=level+1.75+lift-.4*offset-.74*moment.down,tilt=Math.sin(pitch),sin=Math.sin(yaw),cos=Math.cos(yaw)
 // Center the view when a switchback puts the shoulder against the bank.
 const look=shoulder=>{
  if(floor(x+shoulder*cos,s-shoulder*sin)>y+.4||area.snowCover(x,s)<0)shoulder=0
  const X=x+shoulder*cos,S=s-shoulder*sin
  let rise=tilt,length=.35
  for(let r=.35;r<zoom;r+=.15){
   const a=X-r*sin*Math.cos(pitch),b=S-r*cos*Math.cos(pitch)
   if(blocked(a,b,true))break
   const slope=(floor(a,b)+.52-eye)/r
   if(slope>1.3&&r>1.8)break
   rise=Math.max(rise,Math.min(slope,1.2));length=r
  }
  return {shoulder,rise,length}
 }
 // Something in the way over this shoulder: look over the other one if that is clear.
 let seen=look(.67*offset*overSide)
 if(offset>.3&&seen.length<zoom*.72){
  const other=look(-.67*offset*overSide)
  if(other.length>seen.length+.9){overSide*=-1;overSince=walk.time;seen=other}
 }else if(overSide<0&&walk.time-overSince>2){
  const usual=look(.67*offset)
  if(usual.length>zoom-.2){overSide=1;seen=usual}
 }
 const {shoulder,rise,length}=seen
 const arm=view.arm({length,lift:rise-tilt,shoulder},!panel.hidden)
 const focus=new T.Vector3(x+arm.shoulder*cos,eye,-s+arm.shoulder*sin)
 const a=focus.x-arm.length*sin*Math.cos(pitch),b=-focus.z-arm.length*cos*Math.cos(pitch)
 camera.position.set(a,Math.max(eye+arm.length*(tilt+arm.lift),floor(a,b)+.16),-b)
 camera.lookAt(focus)
 }
 camera.updateMatrixWorld()
 const target=stops[Math.min(stops.length-1,p.next)],t=target.at
 $('title').textContent=route.name+(ride?' / '+modes[ride].name:'')
 $('objective').textContent=visit?visit.camp.name+' - M to return':p.next===stops.length?'Explore - T weather - Y time - H fog':target.name+'  ·  '+Math.round(Math.max(Math.abs(t-p.at),scale*Math.hypot(target.x-x,target.s-s)))+' m'
 $('height').textContent=Math.round(elevation(s,y)).toLocaleString('en-US')+' m'
 $('trail').value=clamp((p.at-camps[0].at)/route.distanceMeters,0,1);hud(p,c,energy,yaw)
 const risk=c.strain>55?'Altitude · Rest at camp':c.cold>55?'Cold · Seek shelter':c.water<25?'Drink water · I':c.food<25?'Eat food · I':''
 $('status').innerHTML=mood.badge+weather[air.w]+' · '+Math.round(air.temp)+'°C · '+mood.time+(risk?'<br><b>'+risk+'</b>':'')
 scene.fog.density=air.w===2||air.w===7?.015:.00024+air.w*.00017
 const woods=kit?area.woods(p):T.MathUtils.smoothstep(p.at,2650,4500)*(1-T.MathUtils.smoothstep(p.at,11900,14300))
 scene.fog.density=fogDensity(scene.fog.density+woods*.0016)
 if(clearing<1)scene.fog.density=T.MathUtils.lerp(hazeWas,scene.fog.density,T.MathUtils.smoothstep(clearing,0,1))
 horizon(hero.root.position,air,p.time,c.clock)
 const phase=ride===1?stride*3.5/Math.PI:ride===2?stride*2:stride
 effects(p,hero.root.position,air,phase,photo.active||!panel.hidden,ride,travelSpeed,kit?area.river(p):0,camera.position,{snow:Math.max(0,snowAt(x,s)),wood:snowAt(x,s)<0,wet:wetness.value,rpm:machine.rpm,power:machine.power,woods})
 scene.userData.flash=effects.flash
 if(drawn)draw(air,p.time,photo.active||!panel.hidden,user.blur!==false)
}
// Set everything in place once, get the shaders ready, then start.
let drawn=false
update(1/90);render()
// No readings over an empty picture.
$('height').textContent='';$('toast').textContent='Preparing the trail';$('toast').hidden=false
await draw.prepare()
soundReady()
drawn=true
// The first pictures still send textures and shadows to the graphics card: do that behind the note.
for(let i=0;i<3;i++){render();$('height').textContent='';await new Promise(requestAnimationFrame)}
$('toast').hidden=true
let last=performance.now()
document.querySelector('footer').insertAdjacentHTML('afterbegin','<kbd>T</kbd> Weather <kbd>E</kbd> Talk <kbd>N</kbd> Treks <kbd>X</kbd> Sit <kbd>Q</kbd> Drink <kbd>Z</kbd> Dogs ')
function frame(now){
 // The first frame can be stamped before the page finished loading.
 const dt=clamp((now-last)/1000,0,.1);last=now
 for(let left=dt;left>1e-8&&panel.hidden&&!peaks.active&&!photo.active;left-=1/90)update(Math.min(left,1/90))
 if(photo.active)dogTime+=dt
 folk.hear(dt,!panel.hidden||peaks.active)
 if(effects.flash===1)folk.tell('thunder',{every:120})
 wind.value+=dt;clearing=Math.min(1,clearing+dt/2.6)
 updateSnow(peaks.active?0:air.w,dt,air.temp);p.snow=+lying.value.toFixed(3)
 lamps.value+=((air.night||c.clock%24>=17||c.clock%24<6?1:0)-lamps.value)*Math.min(1,dt*.8)
 render();sharpen?.frame(now,renderer.getPixelRatio());requestAnimationFrame(frame)
}
requestAnimationFrame(frame)


