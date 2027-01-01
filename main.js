import {updateSnow,snowfall,lying,walkers,lamps,wetness} from './materials.js'
import {lookout,summits} from './lookout.js'
import {transport,modes} from './transport.js'
import {selfieMode} from './selfie.js'
import {photoMode} from './freecam.js'
import {darkroom} from './darkroom.js'
import {factCard} from './facts.js'
import {count,counting} from './measure.js'
import {arranging} from './arrange.js'
import {graphics} from './graphics.js'
import {wind} from './kit-models.js'
import {skyline} from './skyline.js'
import {hud,atlasMap} from './hud.js'
import {ambience,soundOn,soundReady,loudness} from './ambience.js'
import {flagsNear} from './nature.js'
import {slipOfPaper,advisor,allNotes} from './hints.js'
import {lesson} from './lesson.js'
import * as passport from './passport.js'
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
import {wading,tooDeep,depth} from './wade.js'
import {murmur,waterLevel,beside} from './stream.js'
import {touchPad} from './touch.js'
import {pane,hand,moved,watch} from './screen.js'
import {crisp} from './crisp.js'
import {pictures,small} from './pictures.js'
import {companions} from './dogs.js'
import {moods} from './mood.js'
import {opening} from './opening.js'
import {headlamp} from './headlamp.js'
import {hearths} from './hearth.js'
import {homes} from './homes.js'
import {trekkers} from './folk.js'
import {villagers} from './villagers.js'
import {caravans} from './caravan.js'
import {namaste} from './guide.js'
import {localGuide} from './guide.js'
import {solids} from './solids.js'
import {landmarks} from './landmarks.js'
import {binoculars} from './glass.js'
import {wildlife} from './wild.js'
import {topic,dogNames} from './stories.js'
import {playerModel} from './player-model.js'
import {condition,tick,rest,weather,tiers,slots,price,purchase,cap} from './survival.js'
const $=id=>document.getElementById(id)
// The picture shown while the trek loads: what is being done, and how far along it is.
const cover=$('cover'),say=(text,share)=>{cover.querySelector('p').textContent=text;if(share)cover.querySelector('progress').value=share}
cover.querySelector('h1').textContent=treks[trek].name
const renderer=new T.WebGLRenderer({antialias:true})
// Reading the error logs of the shaders takes half a second while loading; only developers need them.
renderer.debug.checkShaderErrors=import.meta.env.DEV
document.body.prepend(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.08,kit?9000:18000)
let detail=1
// The room where photos are made may ask for a tall picture, and for a larger one while it works.
let room=null
function resize(){if(room?.busy)return;const [w,h]=room?.frame()??[pane.w,pane.h];camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);if(detail>1)renderer.setSize(w*detail,h*detail,false)}
const sharpen=hand?crisp(k=>{detail=k;resize()}):null
watch(resize)
// isFog as well: then three.js hands the shaders two numbers, near (haze of the air) and far (mist in the woods, see kit-sky.js).
scene.fog=Object.defineProperties(new T.FogExp2(0xa9c3dc,.0003),{isFog:{value:true},woods:{value:0,writable:true},near:{get(){return this.density}},far:{get(){return this.woods}}})
const sun=new T.DirectionalLight(0xffefd2,2.1)
scene.add(sun,sun.target)
renderer.shadowMap.enabled=true;sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-34,right:34,bottom:-34,top:34,near:1,far:260})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.06;sun.shadow.radius=2.4
say('Waking the trekker',.2)
const model=playerModel(scene)
// Touch devices start on Low until a preset is chosen. Low also trims plants, trees and textures.
const preset=Array.isArray(user.quality)&&[.65,.85,1,1.25].includes(user.quality[0])?user.quality:hand?[.65,false]:[1,true]
await pictures(preset[0]<.8)
const area=await (kit?import('./kit-scene.js').then(m=>m.kitScene(scene,preset[0],text=>say(text,.34))):import('./classic-scene.js').then(m=>m.classicScene(scene,preset[0]))).catch(error=>{
 say('Could not load the trail scenery. Reload to retry.')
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
// Away from the path the ground is drawn coarser than it is reckoned. Animals out there stand on what one sees.
const sod=(x,s)=>{const y=soft(x,s),k=area.drawn?clamp((offPath(x,s)-3)/4,0,1):0;return k?y+(area.drawn(x,s)-y)*k:y}
const hero=await model.catch(error=>{
 say('Could not load the trekker. Check the connection and reload to try again.')
 throw error
})
say('Meeting the guide',.7)
const placeRide=transport(scene,soft)
const peaks=lookout(camera,kit)
const draw=graphics(renderer,scene,camera)
const film=opening({camera,spot,floor,trek,name:treks[trek].name,region:treks[trek].region,facts:treks[trek].about})
const horizon=skyline(scene,renderer,sun,kit,preset[0])
const effects=ambience(scene,floor)
// Phones on Low do without: a second light costs every pixel something.
const hearth=hearths(scene,area.roofs??[]),village=homes(area.roofs??[],area.shrines)
const lamp=preset[0]>=.8?headlamp(scene,camera):null,dark=()=>!!air.night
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
 const friend=folk.near(p.x,p.s),local=locals.near(p.x,p.s)
 if(local&&local.far<(friend?.far??9)&&(visit||local.far<Math.hypot(p.x-host.x,p.s-host.s)))return locals.ask(p.x,p.s,tea)
 if(friend&&(visit||friend.far<Math.hypot(p.x-host.x,p.s-host.s)))return folk.ask(p.x,p.s)
 if(Math.hypot(p.x-camps[0].x,p.s-camps[0].s)>12){note('The guide is at '+camps[0].name);return}
 menu(camps[0].name,kit?kit.guide+tip(' Press M for the route, R to rest at a stop and I for supplies.',' Behind the three dots: Map for the route, Rest at a stop and Bag for supplies.'):'Cross the long bridge to Jhinu Danda and climb the stone steps to Chhomrong. Follow the flags up the Modi Khola valley to Machhapuchhre Base Camp, then turn west for Annapurna Base Camp.'+tip(' Press M for the route, R to rest at a gate and I for supplies.',' Behind the three dots: Map for the route, Rest at a gate and Bag for supplies.'),[[tip('Follow trail with W','Keep me on the trail'),()=>{assist=true}],['Walk freely',()=>{assist=false}]])
}
let p=fresh(),yaw=aim(p,stops[0]),pitch=.105,zoom=4.45,stride=0,jog=false,energy=100,keys={},drag=false
let walk=motion()
const view=steady()
let ride=0,rideSlope=0,travelSpeed=0,machine=riding()
async function setRide(i){
 if(i===1){
  // The horse may still be on its way.
  const waiting=setTimeout(()=>note('Saddling the horse'),250)
  try{await placeRide.fetch()}catch{note('The horse could not come. Check the connection');return}finally{clearTimeout(waiting)}
 }
 walk=motion()
 ride=i;rideSlope=0;travelSpeed=0;machine=riding();moment.reset()
 p.ride=i
 hero.root.rotation.set(0,hero.root.rotation.y,0)
 hero.step()
 note(modes[i].name)
}
function rides(){
 placeRide.fetch().catch(()=>{})
 menu('Choose a ride',tip('WASD or arrows to travel. Hold Shift for speed. Press B to switch or dismount. Select On foot to walk.','Left thumb to travel, further out or Run for speed. Ride switches or gets you off again. Select On foot to walk.'),modes.map((mode,i)=>[mode.name,()=>setRide(i)]).concat([['Back',()=>{}]]))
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
 menu('Trail pack',user.credits+' credits · '+user.food+(user.food===1?' snack · ':' snacks · ')+user.water+(user.water===1?' bottle<br>':' bottles<br>')+slots.map((name,i)=>tiers[user.gear[i]]+' '+name+' · '+user.wear[i]+'%').join('<br>')+'<br>Food '+Math.round(c.food)+'% · Water '+Math.round(c.water)+'%<br>Fatigue '+Math.round(c.fatigue)+'% · Cold '+Math.round(c.cold)+'% · Altitude strain '+Math.round(c.strain)+'%<br>Shop and rest at flag gates. Each snack or bottle restores 50%.',buttons)
}
const panel=document.querySelector('main'),article=document.querySelector('article')
function menu(title,body,buttons){
 if(document.pointerLockElement)document.exitPointerLock()
 drag=false
 panel.hidden=false;keys={};article.className='';article.innerHTML='<small>Trekquest &nbsp; / &nbsp; '+route.name+'</small><h1>'+title+'</h1><p>'+body+'</p>'
 for(const [label,action] of buttons){
  const btn=document.createElement('button');btn.textContent=label
  btn.onclick=()=>{panel.hidden=true;action()};article.append(btn)
 }
}
let timeout
// On a phone a message names the button on the glass, not a key.
const tip=(keys,glass)=>hand?glass:keys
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
 note(camp.name+tip(' - M to change location or return',' - Map to change location or return'))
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
// The real trek behind this trail: distance, days, permits, with the sources.
function realTrek(id=trek,back=pause){
 menu(treks[id].name,'',[['Back',back]])
 const box=document.createElement('div');box.innerHTML=factCard(id);article.querySelector('p').replaceWith(box);article.className='card'
}
// How far the player has come on each trek.
function walked(id){
 const n=id==='classic'?user.clears[0]:user.kitClears?.[id],on=id==='classic'?user.run:user.kitRuns?.[id]
 return n?'Completed'+(n>1?' '+n+' times':''):on?.at!==undefined&&(on.next>0||on.distance>20)?'On the way':''
}
function chooseTrek(){
 menu('Choose a trek','Each trek keeps its own progress. Gear, credits and XP are shared.',
  Object.entries(treks).map(([id,t])=>[t.name,()=>{
   if(id===trek)return
   checkpoint();user.trek=id;persist();sessionStorage.setItem('sent',id)
   location.href=location.pathname
  }]).concat([['Back',()=>{}]]))
 article.className='grid'
 const cards=article.querySelectorAll('button')
 Object.entries(treks).forEach(([id,t],i)=>{
  const done=id===trek?'You are here':walked(id)
  cards[i].className='trek'+(id===trek?' here':'')
  cards[i].setAttribute('aria-label',t.name+(done?' ('+done+')':'')+': '+t.about)
  cards[i].innerHTML='<img alt="" decoding="async" src="/trail/images/small/'+id+'.webp"><span class="where">'+t.region+'</span>'+(done?'<span class="state">'+done+'</span>':'')+'<strong>'+t.name+'</strong><span>'+t.about+'</span>'
  const more=document.createElement('button');more.className='real';more.textContent='Trek facts';more.setAttribute('aria-label','Trek facts: '+t.name);more.onclick=()=>realTrek(id,chooseTrek)
  const tile=document.createElement('div');tile.className='tile';cards[i].before(tile);tile.append(cards[i],more)
 })
}
// The animals of the treks, and where to look for them.
const animals={danphe:['Danphe, the Himalayan monal','beside the path, where the forest gets high'],tahr:['Jharal, the Himalayan tahr','on the high slopes of Khumbu, Langtang and southern Annapurna'],
 naur:['Naur, the blue sheep','on the dry slopes of Manaslu, Phoksundo and Tilicho'],chough:['Yellow-billed chough','around the highest camps'],yak:['Yak','on the pastures above the last trees'],mule:['Mule','in the trains that carry the loads']}
// Everything seen for the first time goes into the journal and earns a little experience.
function spotted(name,kind){
 const list=user.spotted??=[];if(list.includes(name))return
 const worth=kind==='summit'?25:15;list.push(name);user.xp+=worth;persist();effects.cue('spot');note('Spotted: '+name+' · +'+worth+' XP')
}
function journal(){
 const seen=user.spotted??[],all=Object.values(animals),met=all.filter(([name])=>seen.includes(name)),peaksSeen=seen.filter(name=>!all.some(a=>a[0]===name)).length
 const found='<span class="found"><b>Animals '+met.length+' / '+all.length+'</b>'+all.map(([name,where])=>seen.includes(name)?'<span>'+name+'</span>':'<span class="not">'+name.split(',')[0]+': look '+where+'</span>').join('')+(peaksSeen?'<b>Summits named with the binoculars: '+peaksSeen+'</b>':'')+'</span>'
 menu(ranks[rank(user)],user.xp+' XP &middot; '+user.credits+' credits &middot; '+user.reputation+' reputation'+found+user.history.slice(-12).reverse().map(h=>h.name+' &middot; '+h.meters+' m &middot; +'+h.xp+' XP').join('<br>'),[['Trek passport: '+passport.count(user)+' of '+Object.keys(treks).length,stampsPage],['Notes from the trail',trailNotes],['Back',pause]])
}
function stampsPage(){
 const n=passport.count(user),all=Object.keys(treks).length
 menu('Trek passport',(n===all?'All '+all+' treks walked. Shabash!':n?n+' of '+all+' treks walked. A new stamp comes when you reach the end of a trek.':'Reach the end of a trek and it gets its stamp here.')+passport.pages(user),[['Choose a trek',chooseTrek],['Back',journal]])
}
function trailNotes(){
 menu('Notes from the trail','Advice for real treks, with where it comes from. It does not replace a doctor or your guide.'+allNotes(),[['Notes while walking: '+(user.notes===false?'off':'on'),()=>{user.notes=user.notes===false;persist();trailNotes()}],['Back',journal]])
}
function complete(){
 assist=false
 const h=kit?reward(user,trek,p,route,user.kitClears??={}):reward(user,route.id,p)
 user.wear=user.wear.map((v,i)=>Math.max(0,v-(i===2&&route.id<8?0:6+route.id)))
 const fresh=passport.stamp(user,trek)
 keep();persist()
 menu('Trek complete',(fresh?'<b>A new stamp in your trek passport: '+passport.count(user)+' of '+Object.keys(treks).length+'</b><br>':'')+h.meters+' m walked &middot; '+h.gain+' m ascent<br>'+(stops.length-1)+' checkpoints &middot; '+h.seconds+' seconds<br>+'+h.xp+' XP &middot; +'+h.credits+' credits<br>'+ranks[rank(user)]+' &middot; '+user.xp+' XP',[['Explore base camp',()=>note(tip('Free exploration - V for first person, G for peaks','Free exploration - behind the three dots: View for your own eyes, Peaks for their names'))],['Expedition map',atlas],['Choose a trek',chooseTrek],['Mountain views',()=>peaks.key('KeyG')],['Replay',reset],['Trek passport',stampsPage],['Journal',journal],['Gear shop',pack]])
}
function fogDensity(natural){
 return user.fog==='off'?0:user.fog==='on'?Math.max(.006,natural):natural
}
// Sound: on, quiet or off. J switches it off and on again.
const volume=()=>user.mute?0:user.quiet?.4:1
function hearing(){loudness(volume());persist()}
function toggleSound(){user.mute=!user.mute;hearing();note(user.mute?tip('Sound off - J brings it back','Sound off - the menu brings it back'):'Sound on')}
const soundNow=()=>'Sound: '+(user.mute?'off':user.quiet?'quiet':'on')
loudness(volume())
function toggleFog(){
 user.fog=user.fog==='on'||(!user.fog&&scene.fog.density>=.005)?'off':'on'
 persist()
 note('Fog '+user.fog)
}
function settings(){
 menu('Graphics','High and Epic enable soft shadows, bloom, volumetric fog and optional camera blur on HDR hardware.',[...[['Low',.65],['Medium',.85],['High',1],['Epic',1.25]].map(([name,k])=>[name+(renderer.getPixelRatio()===k?' ✓':''),()=>{quality(k,k>=1);if(k>=.8&&small())return sharper(name);note('Graphics: '+name)}]),[soundNow()+tip(' (J)',''),()=>{if(user.mute)user.mute=user.quiet=false;else if(user.quiet)user.mute=true;else user.quiet=true;hearing();settings()}],['Fog: '+(user.fog??'auto')+tip(' (H)',''),()=>{toggleFog();settings()}],['Notes while walking: '+(user.notes===false?'off':'on'),()=>{user.notes=user.notes===false;persist();settings()}],['Show me the controls',()=>teacher.start()],['Opening flight: '+(user.film===false?'off':'on'),()=>{user.film=user.film===false;persist();settings()}],['Automatic fog',()=>{delete user.fog;persist();settings()}],['Panels on the screen: '+(user.bare?'hidden':'shown')+tip(' (U)',''),()=>{clearView();settings()}],[tip('Move the panels','Move the buttons'),()=>desk.open()],...(counting()?[['Anonymous counting: '+(user.count===false?'off':'on'),()=>{user.count=user.count===false;persist();settings()}]]:[]),['Subtitles: '+(user.subtitles===false?'off':'on'),()=>{user.subtitles=user.subtitles===false;subtitles();persist();settings()}],['Motion blur '+(user.blur===false?'off':'on'),()=>{user.blur=user.blur===false;persist();settings()}],['Back',pause]])
}
// Low starts with small pictures. The full ones come when the trek is opened again.
function sharper(name){
 menu('Graphics: '+name,'The pictures of stone, ground and leaves were loaded small, for Low. Open the trek again to get the sharp ones. You go on where you are.',[['Open again now',()=>{checkpoint();sessionStorage.setItem('sent',trek);location.reload()}],['Later',()=>{}]])
}
// Map, goal, health and height can go away, for a clear view of the mountains.
function clearView(){user.bare=!user.bare;persist();panels()}
const panels=()=>document.body.classList.toggle('bare',!!user.bare)
panels()
const subtitles=()=>document.body.classList.toggle('silent',user.subtitles===false)
subtitles()
function quality(scale,shadows){
 applyQuality(scale,shadows)
 user.quality=[scale,shadows];persist()
}
function applyQuality(scale,shadows){
 detail=sharpen?.reset(scale)??1
 renderer.setPixelRatio(scale);renderer.shadowMap.enabled=shadows;resize()
 area.quality?.(scale);prints.quality(scale)
}
applyQuality(...preset)
// What the player reads about the controls: keys, or thumbs on a phone.
const howTo=()=>hand?'Put your left thumb anywhere on the left to walk; push further out to run. Drag on the right to look round, two fingers to move closer. The three dots hold everything else: sit, drink, rest, dogs, map, weather and more. Move there lets you put every button where you like it and lock it. Rest at the flags. The weather stays as you choose.'
 :'<span class="keys">'+[['W A S D','Walk'],['Shift','Run'],['Mouse','Look round, scroll to zoom'],['B','Bicycle, dirt bike, horse'],['E','Talk'],['L','Binoculars'],['O','Photo mode'],['P','Selfie'],['U','Hide the panels'],['V','Your own eyes'],['G','Names of the peaks'],['X','Sit down'],['Q','Drink'],['R','Rest at a camp'],['Z','Pet or call the dogs'],['K','Headlamp'],['T','Weather'],['Y','Time of day'],['H','Fog'],['J','Sound on and off'],['F','Steering help'],['I','Pack and shop'],['M','Map and stops'],['N','All treks'],['Esc','This menu']].map(([k,what])=>'<span><kbd>'+k+'</kbd>'+what+'</span>').join('')+'</span>Click the picture to hold the mouse. The weather and the time stay as you choose.'
function pause(){if(visit)return atlas();menu('Trek paused',howTo(),[[p.next===stops.length?'Explore base camp':'Resume',()=>{}],['Restart',reset],['Expedition map',atlas],['Choose a trek',chooseTrek],['Trek facts',()=>realTrek()],['Journal',journal],['Rides',rides],['Photo mode'+tip(' (O)',''),takePhotos],[tip('Move the panels','Move the buttons'),()=>desk.open()],['Weather: '+weather[mood.w]+', '+mood.time.toLowerCase()+(hand?'':' (T, Y)'),()=>mood.show(12)],[soundNow()+tip(' (J)',''),()=>{toggleSound();pause()}],['Pack / shop',pack],['Settings',settings]])}
room=darkroom({renderer,canvas:renderer.domElement,render:()=>render(),draw,resize,sound:()=>effects.cue('shutter')})
const photo=selfieMode(renderer.domElement,camera,hero,room)
function takePhotos(){
 if(peaks.active||photo.active)return
 if(glass.on)glass.close()
 keys={};drag=false;stick.release?.();mood.hide();studio.open(firstPerson)
}
function exitPhoto(){
 if(room.busy)return
 photo.close();viewMode()
}
$('capture').onclick=()=>photo.save()
$('exitPhoto').onclick=exitPhoto;if(hand){$('exitPhoto').textContent='Exit';$('capture').textContent='Take selfie'}
onkeydown=e=>{
 if(desk.on){if(e.code==='Escape'||e.code==='Enter')desk.lock();return}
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
  if(e.code==='Space'||e.code==='Enter')photo.save()
  return
 }
 if(studio.on){
  if(e.code==='Space')e.preventDefault()
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='KeyO')studio.close()
  else if(e.code==='Space'||e.code==='Enter')studio.take()
  else if(e.code==='KeyP'){studio.close();photo.open(yaw)}
  else if(!mood.key(e.code))keys[e.code]=true
  return
 }
 if(e.repeat)return
 soundOn()
 if(glass.on&&['Escape','KeyB','KeyP','KeyO','KeyV','KeyM','KeyI','KeyN'].includes(e.code)){glass.close();if(e.code==='Escape')return}
 if(e.code==='Escape'&&c.health>0){if(panel.hidden)pause();else panel.hidden=true;return}
 if(!panel.hidden)return
 if(e.code==='Enter'&&slip.open)return slip.press()
 if(e.code==='KeyB')return rides()
 if(e.code==='KeyO')return takePhotos()
 if(e.code==='KeyJ')return toggleSound()
 if(e.code==='KeyU'){clearView();note(user.bare?tip('Panels hidden - U brings them back','Panels hidden - Clear view brings them back'):'Panels shown');return}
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
 if(e.code==='KeyE'&&(!visit||folk.near(p.x,p.s)||locals.near(p.x,p.s)))return talk()
 if(mood.key(e.code))return
 if(e.code==='KeyF'){
  if(visit)return note(tip('Press M to return to your trek','Open Map to return to your trek'))
  if(p.next===stops.length)return note('Trek complete - explore freely')
  assist=!assist;note(assist?tip('Assisted steering on - hold W','Assisted steering on - push the stick forward'):'Free movement');return
 }
 if(visit&&['KeyI','KeyR','KeyE'].includes(e.code))return note(tip('Return to your trek through M to use camp services','Return to your trek through Map to use camp services'))
 if(e.code==='KeyI')return pack()
 if(e.code==='KeyR')return camp()
 if(e.code==='KeyM')return atlas()
 if(e.code==='KeyN')return chooseTrek()
 if(e.code==='KeyX'){
  if(ride)return note(tip('Get off with B before you sit','Get off with Ride before you sit'))
  if(moment.sit()){effects.cue('sigh');folk.tell('sit')}
  return
 }
 if(e.code==='KeyQ')return drinkUp()
 if(e.code==='KeyZ')return callDogs()
 if(e.code==='KeyL')return lookThrough()
 if(e.code==='KeyK')return note(lamp?'Headlamp '+(lamp.key(dark())?'on':'off'):'The headlamp needs Medium graphics or better')
 keys[e.code]=true
 if(e.code==='KeyC')jog=!jog
}
// Binoculars: whoever looks through them stands still.
const glass=binoculars({summits:summits(kit),floor,spot,note:msg=>note(msg),
 places:camps.map(t=>({name:t.name,x:t.x,s:t.s,y:floor(t.x,t.s)+3})),
 living:()=>[...folk.people.concat(locals.people).map(m=>({name:m.name??'Trekker',x:m.root.position.x,s:-m.root.position.z,y:m.root.position.y+1.2})),...dogs.pack.filter(d=>d.here).map((d,i)=>({name:dogNames[i]??'Mountain dog',x:d.x,s:d.s,y:floor(d.x,d.s)+.5})),
  ...wild.birds.map(b=>({name:animals[b.kind][0],kind:'animal',x:b.x,s:b.s,y:b.y+.3*b.size})),...naur.bodies.map(b=>({name:animals[goat][0],kind:'animal',x:b.x,s:b.s,y:b.y+.8})),...herds.bodies.map(b=>({name:animals[b.kind][0],kind:'animal',x:b.x,s:b.s,y:b.y+1.1}))],
 spotted})
function lookThrough(){
 if(glass.on)return glass.close()
 if(ride?machine.v>.4:travelSpeed>2.4)return note('Stop first, then look through the binoculars')
 keys={};stick.release?.();glass.open();effects.cue('case')
}
// The small card: the first lesson, and notes about real trekking.
const slip=slipOfPaper(),teacher=lesson({slip,hand,over(){user.guided=true;persist()}}),advice=advisor({slip,user,save:persist,hand})
let faced=[0,0]
function cardsStep(dt){
 const walking=panel.hidden&&!film.on&&!photo.active&&!studio.on&&!desk.on&&!peaks.active&&!glass.on&&!visit
 const turned=Math.abs(yaw-faced[0])+Math.abs(pitch-faced[1]);faced=[yaw,pitch]
 if(teacher.on)return teacher.step(dt,{moved:travelSpeed*dt,turned,ran:travelSpeed>1.4&&(keys.ShiftLeft||keys.ShiftRight||stick.run||stick.far)?dt:0},walking)
 const far=list=>list.reduce((d,q)=>Math.min(d,Math.hypot(q.x-p.x,q.s-p.s)),99)
 advice.step(dt,{walking,high:elevation(p.s,floor(p.x,p.s)),reached:p.next,energy,water:c.water,cold:c.cold,fatigue:c.fatigue,strain:c.strain,
  porters:()=>far(folk.people.filter(m=>m.party.on&&m.party.kind==='porters').map(m=>({x:m.root.position.x,s:-m.root.position.z}))),animals:()=>far(herds.train?.beasts??[])},
  !folk.talk.busy&&$('toast').hidden&&!mood.open&&p.time>5)
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag=false}
const canvas=renderer.domElement
const stick=touchPad(code=>code==='full'?note('For full screen on this phone: Share, then Add to Home Screen'):code==='move'?desk.open():code?onkeydown({code,repeat:false,preventDefault(){}}):soundOn())
// Where the player wants the buttons and panels.
const desk=arranging({user,save:persist,changed:now=>stick.fit?.(now)})
// The camera on its own, for pictures of the trek.
const studio=photoMode({canvas,camera,floor,blocked:(x,s,camera)=>blocked(x,s,camera),hero,stick,keys:()=>keys,room,selfie:()=>photo.open(yaw),sky:()=>mood.show(12),left(){keys={};mood.hide()}})
// Fingers on the picture: one looks round, two move the camera nearer or further away.
const fingers=new Map();let pinch=0
// On a phone, a tap on the weather opens the choices.
document.querySelector('.alt').onclick=()=>{soundOn();if(mood.open)mood.hide();else mood.show(12)}
canvas.onpointerdown=e=>{
 if(photo.active||studio.on)return
 if(!panel.hidden)return
 if(e.pointerType==='mouse'&&e.button===0){
  canvas.requestPointerLock?.()?.catch(()=>{})
 }else{
  drag=true;fingers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;stick.close?.()
  canvas.setPointerCapture(e.pointerId)
 }
}
const lift=e=>{fingers.delete(e.pointerId);pinch=0;if(!fingers.size)drag=false}
addEventListener('pointerup',lift,true);addEventListener('pointercancel',lift,true)
document.addEventListener('mousemove',e=>{
 if(hand&&e.sourceCapabilities?.firesTouchEvents||peaks.active||photo.active||studio.on||!panel.hidden||(!document.pointerLockElement&&e.target!==canvas))return
 if(!e.movementX&&!e.movementY)return
 yaw+=e.movementX*.003*glass.feel
 pitch=clamp(pitch+e.movementY*.0026*glass.feel,...tilts())
})
canvas.onpointermove=e=>{
 if(!drag||e.pointerType==='mouse'||!panel.hidden||!fingers.has(e.pointerId))return
 const [dx,dy]=moved(e);fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(fingers.size>1){
  const [a,b]=[...fingers.values()],wide=Math.hypot(a[0]-b[0],a[1]-b[1])
  if(pinch&&glass.on)glass.zoom(Math.max(20,wide)/pinch)
  else if(pinch&&!firstPerson)zoom=clamp(zoom*pinch/Math.max(20,wide),.68,10)
  pinch=wide;return
 }
 yaw+=dx*.005*glass.feel
 pitch=clamp(pitch+dy*.004*glass.feel,...tilts())
}
const tilts=()=>firstPerson||glass.on?[-1.42,1.42]:[-.55,1.1]
onwheel=e=>{if(glass.on)glass.zoom(Math.exp(-e.deltaY*.0016));else if(panel.hidden&&!peaks.active&&!photo.active&&!studio.on&&!firstPerson)zoom=clamp(zoom+e.deltaY*.004,.68,10)}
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
// Light and sky are known from here on: shaders are built while people, animals and walls are put in place.
air=outside();horizon(new T.Vector3(p.x,floor(p.x,p.s),-p.s),air,p.time,c.clock);draw.early()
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
// Dogs swim where they cannot stand.
const dogs=companions(scene,{surface:(x,s)=>{const y=soft(x,s);return depth(x,s,y)>.36?waterLevel(x,s)-.36:y},settle:lead,spot,nearest,scale,begin:camps[0].at,length:route.finish.at,narrow:!!kit})
for(const d of dogs.pack)d.model.root.userData.mover=true
const moment=moments(hero,()=>{effects.cue('drink');effects.cue('ahh');folk.tell('drink')})
const water=wading({effects,floor:footing}),sense=feel({effects,hero,snowAt,floor:footing,water})
// Other people on the trail, and the places they have something to tell about.
const places=camps.map(c=>({at:c.at,topic:topic(c.name)})).concat(kit?[]:landmarks.map(([at,name])=>({at,topic:topic(name)})))
const folk=trekkers(scene,hero,{surface:soft,around,spot,nearest,scale,begin:camps[0].at,length:route.finish.at,sites:places,trek,others,beasts:()=>herds.bodies.flatMap(a=>a.bodies.map(b=>({x:b.x,s:b.s,r:.82}))),cue:effects.cue,loud:volume,snowy:()=>snowfall.value>.55,
 // Far from the walker the middle of the path will do.
 settle:(px,ps,x,s)=>Math.hypot(x-p.x,s-p.s)<26?lead(px,ps,x,s,.27):kit?area.confine(px,ps,x,s):[x,s],
 tread(foot,side,far){if(water.land(foot.x,foot.s,footing(foot.x,foot.s),0,0,.6,{far}))return;const snow=snowAt(foot.x,foot.s);if(snow>=0)prints.press('boot',foot.x+.06*Math.sin(foot.yaw),foot.s+.06*Math.cos(foot.yaw),foot.yaw,.8,side<0);if(far<12)effects.cue('step',{far,snow})}})
// Villagers, before the houses that stand within sight of the path and on level ground there.
const hamlets=[]
for(const r of area.roofs??[]){
 const n=nearest(r.x,r.s);if(n.distance>24)continue
 const h=hamlets.find(h=>h.houses.some(q=>Math.hypot(q.x-r.x,q.s-r.s)<34));if(h)h.houses.push({x:r.x,s:r.s,at:n.at});else hamlets.push({x:r.x,s:r.s,houses:[{x:r.x,s:r.s,at:n.at}]})
}
const locals=villagers(scene,hero,{sites:hamlets,surface:soft,others,talk:folk.talk,you:folk.you,trek:kit?trek:'classic',light:preset[0]<.8,places(site){
 // Only where the ground one sees is as high as the ground one walks on.
 const true_=(x,s)=>!area.drawn||Math.abs(area.drawn(x,s)-soft(x,s))<.07
 const found=[],ats=site.houses.map(h=>h.at),tried=new Set()
 for(let at=Math.min(...ats)-10*scale;at<=Math.max(...ats)+10*scale;at+=1.8*scale)for(const side of [2.4,3,3.7,4.6,5.6,-2.4,-3,-3.7,-4.6,-5.6]){
  const q=abreast(clamp(at,camps[0].at,route.finish.at-3*scale),side),off=offPath(q.x,q.s);if(off<2.1||off>6.5||!even(q.x,q.s,.26)||!true_(q.x,q.s)||walls.gap(q.x,q.s)<.5||blocked(q.x,q.s))continue
  const house=Math.min(...site.houses.map(h=>Math.hypot(h.x-q.x,h.s-q.s)));if(house>12||Math.hypot(q.x-host.x,q.s-host.s)<10||slim.some(o=>Math.hypot(o.x-q.x,o.s-q.s)<1.4)||area.bridged(at,spot(at)))continue
  const way=spot(nearest(q.x,q.s,at).at),yaw=Math.atan2(way.x-q.x,way.s-q.s);if(!true_(q.x+.5*Math.sin(yaw),q.s+.5*Math.cos(yaw)))continue
  found.push({...q,yaw,off,shelter:(walls.gap(q.x-1.15*Math.sin(yaw),q.s-1.15*Math.cos(yaw))<.6?1:0)-house*.05})
 }
 return found
}})
// A cup of tea warms and refreshes, but only one every five minutes.
let served=-1e9,introduced=false
function tea(){if(p.time-served<300)return;served=p.time;c.cold=Math.max(0,c.cold-40);c.water=cap(c.water+15);energy=100;effects.cue('ahh');note('A cup of hot tea · warm and rested again');checkpoint()}
// Pack animals. High pastures lie near the camps above the last trees, on gentle ground away from the path.
const heightAt=at=>{const q=spot(at);return elevation(q.s,floor(q.x,q.s))}
const even=(x,s,most)=>{const y=floor(x,s);return Math.abs(floor(x+1.2,s)-y)<most&&Math.abs(floor(x-1.2,s)-y)<most&&Math.abs(floor(x,s+1.2)-y)<most&&Math.abs(floor(x,s-1.2)-y)<most&&!depth(x,s,y)}
const meadow=(x,s)=>even(x,s,.52)&&walls.gap(x,s)>.9&&!blocked(x,s,true)&&offPath(x,s)>3.2
const pastures=[];for(const c of camps)if(heightAt(c.at)>3400)search:for(const off of [34,-34,52,-52,75])for(const side of [13,-13,20,-20,28,-28]){
 const at=c.at+off*scale;if(at<camps[0].at||at>route.finish.at)continue
 const a=spot(at),b=spot(at+2*scale),q=Math.atan2(b.x-a.x,b.s-a.s),x=a.x+Math.cos(q)*side,s=a.s-Math.sin(q)*side;let room=0
 if(!meadow(x,s)||pastures.some(q=>Math.hypot(q.x-x,q.s-s)<110))continue
 for(let i=0;i<12;i++)for(const r of [3.5,7.5])room+=meadow(x+Math.cos(i*.5236)*r,s+Math.sin(i*.5236)*r)
 if(room>17){pastures.push({x,s});break search}
}
const herds=caravans(scene,{surface:sod,spot,scale,begin:camps[0].at,length:route.finish.at,altitude:heightAt,bridged:at=>area.bridged(at,spot(at)),free:meadow,pastures,others,light:preset[0]<.8,riding:()=>ride===1,
 tread(x,s,yaw){if(snowAt(x,s)>=0&&!depth(x,s,footing(x,s)))prints.press('hoof',x,s,yaw,.75)}})
// Wild ones: blue sheep on the open slopes, danphe at the edge of the forest, choughs at the high camps.
const abreast=(at,side)=>{const a=spot(at),b=spot(at+2*scale),q=Math.atan2(b.x-a.x,b.s-a.s);return {x:a.x+Math.cos(q)*side,s:a.s-Math.sin(q)*side}}
const seenFrom=(at,x,s)=>{const a=spot(at),y=floor(a.x,a.s)+1.6,h=floor(x,s)+.8;for(let i=1;i<12;i++){const k=i/12;if(floor(a.x+(x-a.x)*k,a.s+(s-a.s)*k)>y+(h-y)*k)return false}return true}
const slope=(x,s)=>even(x,s,1.15)&&walls.gap(x,s)>.6&&!blocked(x,s,true)&&offPath(x,s)>9
const ledges=[],nests=[]
// The places are looked for little by little while one walks, the nearest first.
const scout=function*(){
 const along=[];for(let at=camps[0].at+60*scale;at<route.finish.at-30*scale;at+=12*scale)along.push(at)
 for(const at of along.sort((a,b)=>Math.abs(a-p.at)-Math.abs(b-p.at))){
  const high=heightAt(at),camp=camps.some(c=>Math.abs(c.at-at)<22*scale)
  if(high>3450&&!ledges.some(q=>Math.abs(q.at-at)<230*scale))for(const side of [30,-30,40,-40,24,-24]){const q=abreast(at,side);if(slope(q.x,q.s)&&!camps.some(c=>Math.hypot(c.x-q.x,c.s-q.s)<60)&&[0,1,2,3,4,5,6,7].every(i=>!blocked(q.x+7*Math.cos(i*.785),q.s+7*Math.sin(i*.785),true))&&[[4,0],[-4,0],[0,4],[0,-4]].filter(([a,b])=>slope(q.x+a,q.s+b)).length>2&&!pastures.some(o=>Math.hypot(o.x-q.x,o.s-q.s)<70)&&seenFrom(at,q.x,q.s)){ledges.push({...q,at});break}}
  if(high>2250&&high<4250&&!camp&&!nests.some(q=>Math.abs(q.at-at)<150*scale))for(const far of [4.6,5.8,7.2,9])for(const k of Math.random()<.5?[1,-1]:[-1,1]){const q=abreast(at,far*k);if(even(q.x,q.s,.85)&&Math.abs(floor(q.x,q.s)-floor(spot(at).x,spot(at).s))<far*.4&&walls.gap(q.x,q.s)>.6&&!blocked(q.x,q.s,true)&&offPath(q.x,q.s)>3&&[0,1,2,3,4,5,6,7].every(i=>!blocked(q.x+2.5*Math.cos(i*.785),q.s+2.5*Math.sin(i*.785),true))&&!nests.some(n=>Math.abs(n.at-at)<150*scale)&&seenFrom(at,q.x,q.s)){nests.push({...q,at,kind:'danphe'});break}}
  yield
 }
}()
for(const c of camps)if(heightAt(c.at)>3600)for(const [off,side] of [[9,8],[-9,8],[9,-8],[-9,-8],[16,11],[-16,-11]]){const at=clamp(c.at+off*scale,camps[0].at,route.finish.at),q=abreast(at,side);if(meadow(q.x,q.s)){nests.push({...q,at,kind:'chough'});break}}
// Jharal live on the rainy side of the great range, naur behind it.
const goat=['naur','tahr'][+['classic','south','mardi','ebc','langtang'].includes(kit?trek:'classic')]
const naur=caravans(scene,{surface:sod,spot,scale,begin:camps[0].at,length:route.finish.at,altitude:heightAt,bridged:()=>false,free:slope,pastures:ledges,others,light:preset[0]<.8,grazer:goat,flock:preset[0]<.8?4:7,trains:false,shy:17})
const wild=wildlife(scene,{surface:sod,free:(x,s)=>meadow(x,s)||!blocked(x,s,true)&&offPath(x,s)>1.6&&!depth(x,s,floor(x,s)),spots:nests,light:preset[0]<.8})
herds.warm([...new Set(camps.map(c=>heightAt(c.at)>3350?'yak':'mule'))]);if(camps.some(c=>heightAt(c.at)>3450))naur.warm();wild.warm()
const greet=namaste(hero.root,hero.body)
let gazed=0,idle=0,shaking=12,tune=60,welcomed=false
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
scene.userData.movers=()=>peaks.active?[]:[upper,{object:hero.root,...(ride?mounted:trail3)},...dogs.pack.filter(d=>d.here).map(d=>({object:d.model.root,...furry})),...folk.people.filter(m=>m.party.here<15).slice(0,4).map(m=>({object:m.root,...trail3})),...locals.people.filter(m=>m.far<15).map(m=>({object:m.root,...trail3})),...herds.movers(p)]
lying.value=clamp(Number(p.snow)||0,0,1)
let dogTime=0,way=1,overSide=1,overSince=0
dogs.place(p,p.friends??0)
function callDogs(){
 if(ride)return note(tip('Get off with B first','Get off with Ride first'))
 const close=dogs.nearest(p.x,p.s)
 if(close&&close.far<2.4&&walk.weight<.3){moment.pet(close.d);dogs.events.push({type:'pet',dog:close.d})}
 else{dogs.call();dogs.events.push({type:'whistle'});if(!close)note('You whistle. The dogs are on their way')}
}
function drinkUp(){
 if(ride)return note(tip('Get off with B before you drink','Get off with Ride before you drink'))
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
 locals.step(Math.min(.1,dogTime),{x:p.x,s:p.s,speed:ride?machine.v:travelSpeed,out:c.clock%24>5.5&&c.clock%24<18.8&&air.w<4},camera)
 if(!introduced&&!folk.talk.busy&&!ride){const q=locals.near(p.x,p.s,3.2);if(q){introduced=true;note(tip('Press E to talk with '+q.m.name,'Press Talk to speak with '+q.m.name))}}
 herds.step(Math.min(.1,dogTime),{x:p.x,s:p.s,at:!kit&&(visit||p.next===stops.length)?nearest(p.x,p.s,p.at).at:p.at,way,ride,wants:!!(keys.KeyW||keys.ArrowUp||stick.y),side:!!kit?.side&&kit.onSide(p.x,p.s)})
 {
  const going=ride?machine.v:travelSpeed,o={x:p.x,s:p.s,at:p.at,way,ride,speed:going,moves:going>.3,night:!!air.night||air.w>6},dt=Math.min(.1,dogTime)
  for(const t=performance.now();performance.now()-t<1.2&&!scout.next().done;);
  naur.step(dt,{...o,wants:false,side:true});naur.events.length=0;wild.step(dt,o)
  if(naur.herd?.beasts.some(b=>Math.hypot(b.x-p.x,b.s-p.s)<34))folk.self(goat,400)
  for(const e of wild.events.splice(0)){
   const b=e.bird,far=Math.hypot(b.x-p.x,b.s-p.s),pan=.8*Math.sin(Math.atan2(b.x-p.x,b.s-p.s)-yaw);effects.cue(b.kind,{far,pan,alarm:e.type==='flush'})
   if(e.type==='flush'){effects.cue('wings',{far,pan,small:b.kind==='chough'});if(b.kind==='danphe'&&far<16){folk.self('danphe',300);spotted(animals.danphe[0],'animal')}}
  }
 }
 village.step(Math.min(.1,dogTime),p.x,p.s,yaw,{hour:mood.time,weather:c.w,high:elevation(p.s,floor(p.x,p.s))},effects.cue)
 dogTime=0
 let bells=0
 for(const e of herds.events.splice(0)){
  if(e.say){if(e.first)news.push(e.say==='yak'?'Yaks on the trail · Stand on the hill side and let them pass':'A mule train · Stand on the hill side and let it pass');continue}
  if(bells++<2){const a=Math.atan2(e.x-p.x,e.s-p.s)-yaw;effects.cue('bell',{far:e.far,tone:e.tone,pan:.8*Math.sin(a)})}
 }
 for(const e of dogs.events.splice(0)){
  if(e.type==='meet'){p.friends=(p.friends??0)+1;news.push(e.dog.name+', a mountain dog, joins your trek · '+tip('Z','Dogs')+' to pet or call')}
  if(e.type==='come')news.push(e.dog.name+', a mountain dog, has seen you and is coming over')
  if(e.type==='paw'&&!water.land(e.x,e.s,footing(e.x,e.s),0,0,.25+.12*e.dog.v,{far:2+Math.hypot(e.x-p.x,e.s-p.s)})&&snowAt(e.x,e.s)>=0)prints.press('paw',e.x,e.s,e.yaw+(e.i%2?.08:-.08),.75)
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
// Held up by a tree, a post or a rock on foot: the first heading that leads past it. A wall has none, so there one stops.
let shove=0,aside=1
function past(heading){
 const free=a=>{for(let d=.35;d<=1.5;d+=.23)if(walls.gap(p.x+Math.sin(a)*d,p.s+Math.cos(a)*d)<.279)return false;return true}
 if(free(heading))return heading
 for(const turn of [.3,.6,.9,1.15,1.4])for(const k of [aside,-aside])if(free(heading+k*turn)){aside=k;return heading+k*turn}
 return heading
}
const hanging=kit?[]:(await import('./mapped.js')).features.bridges.filter(([a,b])=>b-a>70)
// Slide round trees, walls, people and the edge of the valley instead of stopping dead.
let bend=0,nudged=0,warned=0,wedged=0,caught=0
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
  // Before a hanging bridge the way narrows to its boards: beside it one would only end up in the gorge.
  const span=center?null:hanging.find(([a,b])=>p.at>a-15*scale&&p.at<b+15*scale),edge=center??nearest(x,s,p.at)
  // Who stands below the boards is not led to them.
  const far=center?36:!span||floor(p.x,p.s)<floor(edge.x,edge.s)-1.4?12:Math.min(12,Math.max(.5+Math.max(0,Math.max(span[0]-edge.at,edge.at-span[1])/scale-4)*.6,Math.hypot(p.x-edge.x,p.s-edge.s)-Math.hypot(wasX-p.x,wasS-p.s)*.8)),d=Math.hypot(x-edge.x,s-edge.s)
  if(d>far){x=edge.x+(x-edge.x)*(far-.01)/d;s=edge.s+(s-edge.s)*(far-.01)/d}
 }
 limit()
 ;[x,s]=foothold(x,s)
 // A bridge stands high over the water: nobody steps up on it from the stream, or jumps far down from it.
 const here=floor(p.x,p.s),ledge=(x,s)=>{const h=floor(x,s),d=h-here;return !kit&&(d>.55||d<-1.3&&beside(x,s,h))}
 // Along the edge in whatever direction it runs, never dead against it.
 const skirt=(x,s)=>{
  const a=Math.atan2(x-p.x,s-p.s),l=Math.hypot(x-p.x,s-p.s)
  for(const t of [.15,.35,.6,.9,1.2,1.45])for(const k of [1,-1]){const u=p.x+Math.sin(a+k*t)*l*Math.cos(t),v=p.s+Math.cos(a+k*t)*l*Math.cos(t);if(!ledge(u,v))return [u,v]}
  return [p.x,p.s]
 }
 if(ledge(x,s))[x,s]=skirt(x,s)
 // Not further in than one can stand: along the edge, or not at all.
 const drowns=(x,s)=>tooDeep(x,s,footing(x,s),ride)&&depth(x,s,footing(x,s))>=depth(p.x,p.s,footing(p.x,p.s))
 if(drowns(x,s)){[x,s]=!drowns(p.x,s)?[p.x,s]:!drowns(x,p.s)?[x,p.s]:[p.x,p.s];if(p.time>warned){warned=p.time+25;note('The water is too deep here')}}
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
 // A wheel caught on a stone: slowly back towards the path, as far as there is room.
 const held=ride&&caught>.6?room(p.x,p.s):1
 if(held<.03){
  const home=nearest(p.x,p.s,p.at),d=Math.hypot(home.x-p.x,home.s-p.s),u=p.x+(home.x-p.x)/(d||1)*.012,v=p.s+(home.s-p.s)/(d||1)*.012
  // Who already stands in the stone may graze it a little more on the way out.
  if(d>.3&&room(u,v)>=(held<-.04?-.14:Math.min(0,held)-1e-4)&&!ledge(u,v))return [u,v]
 }
 if(left<-.06&&left<=room(p.x,p.s)+1e-4){
  // Mounted between rocks there may be no step that leads out: after a moment the way goes back towards the path.
  if(room(p.x,p.s)>-.06||(wedged+=1/90)<.5)return [p.x,p.s]
  const home=nearest(p.x,p.s,p.at),far=Math.hypot(home.x-p.x,home.s-p.s),l=Math.min(far,.02);return far<.05?[x,s]:[p.x+(home.x-p.x)/far*l,p.s+(home.s-p.s)/far*l]
 }
 wedged=Math.max(0,wedged-1/45)
 return ledge(x,s)?skirt(x,s):[x,s]
}
// Nobody walks up a cliff or steps off a ledge. Beside the trail, steep ground turns the walker along it.
function foothold(x,s){
 const near=offPath(p.x,p.s)
 if(near<1.7||area.snowCover(p.x,p.s)<0)return [x,s]
 const e=.45,gx=(floor(p.x+e,p.s)-floor(p.x-e,p.s))/(2*e),gs=(floor(p.x,p.s+e)-floor(p.x,p.s-e))/(2*e),g=Math.hypot(gx,gs)
 // Down to a stream and out of it again one may scramble.
 const scramble=!ride&&g>=.95&&g<2.6&&beside(p.x,p.s,floor(p.x,p.s))
 if(g<.95||scramble)return [x,s]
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
 if(snow<0||depth(foot.x,foot.s,foot.y))return
 prints.press('boot',foot.x+.06*Math.sin(foot.yaw),foot.s+.06*Math.cos(foot.yaw),foot.yaw,.8+.2*walk.run,side<0)
}
let steps=0
function update(dt){
 view.settle(p,floor(p.x,p.s))
 dogTime+=dt
 let forward=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
 let side=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 if(stick.x||stick.y){forward=stick.y;side=stick.x}
 // A step puts the binoculars down.
 if(glass.on&&!panel.hidden)glass.close()
 if(glass.on&&(forward||side)){if((steps+=dt)>.35){steps=0;glass.close();viewMode()}forward=side=0}else steps=0
 const exploring=!!visit||p.next===stops.length
 if(!exploring&&assist&&forward>0&&!side){
  const detour=ride?null:area.detour?.(p,dt);let heading=detour?.heading??aim(p,stops[p.next])
  if(detour?.stop)forward=0
  const way=h=>around(p.x,p.s,h,ride?.42:.29,ride?2:1.3,veer);let open=way(heading)
  // Something stands in the corner the path goes round: keep closer to the path.
  if(open!==heading&&!detour)for(const near of [.5,.25]){const h=aim(p,stops[p.next],near);if(way(h)===h){heading=open=h;break}}
  if(open!==heading)veer=Math.sign(turn(open-heading))
  course??=yaw
  course+=turn(open-course)*Math.min(1,dt*10)
  // The view comes round gently behind the walker, so corners do not swing it.
  swing+=(turn(course-yaw)*20-swing*9)*dt
  yaw+=swing*dt
 }else{course=null;swing=0}
 let angle=(course??yaw)+Math.atan2(side,forward);const moving=!!(forward||side)
 // A narrow bridge keeps a machine or a horse straight; who wants to turn round still can.
 if(ride&&moving&&(kit?area.narrow(p.s):hanging.some(([a,b])=>p.at>a-5*scale&&p.at<b+5*scale))){
  const e=spot(p.at-scale),f=spot(p.at+scale),on=Math.atan2(f.x-e.x,f.s-e.s),axis=Math.cos(angle-on)>0?on:on+Math.PI,off=turn(angle-axis);if(Math.abs(off)<1)angle=axis+clamp(off,-.08,.08)}
 if(!moving||ride)shove=0;else if(shove>.15&&course===null)angle=past(angle)
 if(moving)moment.stop()
 const friend=moment.friend
 const up=moment.down
 moment.update(dt,friend?.sit>.7)
 if(up<.96&&moment.down>=.96&&snowAt(p.x,p.s)>=0)prints.press('seat',p.x-Math.sin(-hero.root.rotation.y)*.47,p.s-Math.cos(hero.root.rotation.y)*.47,-hero.root.rotation.y,.9)
 sunk+=((moment.down>.5||ride?0:.05*Math.max(0,snowAt(p.x,p.s)))-sunk)*Math.min(1,dt*5)
 if(energy<1&&!exhausted){exhausted=true;effects.cue('pant');folk.self('tired',90)}
 if(energy>20)exhausted=false
 const mode=modes[ride]
 const sprint=(keys.ShiftLeft||keys.ShiftRight||stick.run||stick.far)&&(mode.freeSprint||!exhausted)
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
 const speed=ride?Math.min(15,pace*(sprint?mode.fast:mode.speed)*(1-air.w*.025)*water.drag):pace*(sprint?6:jog?3.7:1.65)*(1+gear(0)*.045)*(1-air.w*.025)*(1-c.fatigue*.002-c.strain*.002)*(1-moment.down)*water.drag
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
    if(p.next===stops.length){complete();folk.self('finish',0);count(user.count!==false,'finish',trek)}
    else {count(user.count!==false,'reach',trek,String(p.next).padStart(2,'0')+' '+reached.name);folk.self('reached',20);checkpoint();note(reached.name+tip(' reached · R to rest · I for supplies',' reached · Rest here, Bag for supplies'))}
   }
  }
  travelSpeed=Math.hypot(p.x-startX,p.s-startS)/dt
  caught=ride&&moving&&(travelSpeed<.25||caught>.6&&travelSpeed<1.2)?Math.min(3,caught+dt):Math.max(0,caught-dt*3)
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
  if(ride>1)machine.corner.forEach((w,i)=>{const at=machine.base[i];if(w.air>.05||machine.v<.45||water.deep||snowAt(p.x,p.s)<0)prints.lift(i);else prints.roll(i,ride===2?'knobby':'block',p.x-Math.sin(facing)*at,p.s-Math.cos(facing)*at,i?.8:1)})
 }else{
  gait(walk,dt,p,facing,p.x-startX,p.s-startS,sprint,footing)
  if(moving)shove=clamp(shove+(Math.hypot(p.x-startX,p.s-startS)<speed*dt*.4?dt:-dt*.5),0,.6)
  stride=walk.phase
  if(walk.landed)tread(walk.feet[walk.landed],walk.landed)
  hero.walk(walk)
 }
 sense.breathe(dt,air.temp,clamp(ride===1||ride===3?.15:travelSpeed/6+Math.max(0,grade)*2*Math.min(1,travelSpeed),0,1),facing,{vx:p.x-startX?(p.x-startX)/dt:0,vs:p.s-startS?(p.s-startS)/dt:0,drinking:moment.drinking,tired:clamp(1-energy/70+c.strain*.004,0,1),talking:folk.talk.speaker?.name==='You',
  dogs:dogs.pack.filter(d=>d.here&&Math.hypot(d.x-p.x,d.s-p.s)<14).map(d=>({...dogs.head(d),yaw:d.yaw+d.lookYaw})),
  exhaust:ride===3&&hero.root.localToWorld(new T.Vector3(.171,.79,.74)),load:machine.power})
 water.step(dt,{x:p.x,s:p.s,y:footing(p.x,p.s),ride,pack:dogs.pack,rain:air.w===5?.85:air.w===4?.5:0,sunny:!air.night&&air.w<2})
 hero.soak.value.set(water.self.to,water.self.how,water.self.all)
 local.update(walk.time,hero.root.position)
 stick.near?.(!ride&&Math.hypot(p.x-host.x,p.s-host.s)<7||!!folk.near(p.x,p.s)||!!locals.near(p.x,p.s))
 view.follow(p,floor(p.x,p.s),dt)
}
const eyePosition=new T.Vector3()
function render(){
 if(peaks.active){
  peaks.compose()
  const clear={w:0,night:false}
  scene.fog.density=fogDensity(.00023);scene.fog.woods=0
  updateForest(camera.position.x,-camera.position.z,renderer.getPixelRatio(),c.w)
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
 placeRide(photo.active?0:ride,hero,machine,(x,s,yaw)=>{if(snowAt(x,s)>=0&&!depth(x,s,footing(x,s)))prints.press('hoof',x,s,yaw,1);sense.strike(x,s,footing(x,s),Math.sin(yaw)*machine.v,Math.cos(yaw)*machine.v,.8+machine.v/5)})
 if(!ride&&!photo.active&&walk.feet[1]){hero.walk(walk);moment.apply(walk.time,moment.friend&&dogs.head(moment.friend));if(!moment.drinking&&!moment.friend)greet(folk.salute)}
 if(dogTime)stepDogs()
 hearth.step(p.time,mood.time,c.w)
 walls.ready(x,s,ride?9:4,-hero.root.rotation.y)
 prints.step(x,s,1/60)
 // Plants bend away from the trekker and the dogs.
 walkers.value[0].set(x,hero.root.position.y,-s,ride?1:.62)
 dogs.pack.forEach((d,i)=>d.here&&walkers.value[i+1]?.set(d.x,hero.root.position.y,-d.s,.5))
 const fov=firstPerson?76+walk.fov:61
 if(!glass.on)updateForest(film.on?film.centre.x:studio.on?studio.x:x,film.on?-film.centre.z:studio.on?studio.s:s,renderer.getPixelRatio(),c.w)
 if(!photo.active&&!glass.on&&!studio.on&&Math.abs(camera.fov-fov)>.005){camera.fov=fov;camera.updateProjectionMatrix()}
 // Looking through the trekker's eyes, their arms show when they hold or do something.
 const arms=firstPerson&&!photo.active&&!studio.on&&(ride>0||moment.down>.02||moment.drinking||!!moment.friend)
 if(!photo.active)hero.root.visible=!glass.on&&(!firstPerson||arms)
 hero.peel.value=arms?moment.drinking?.155:.25:0
 if(photo.active)photo.compose()
 else if(studio.on){studio.compose();hero.root.visible=studio.who;view.rest()}
 else if(glass.on){
  camera.position.set(x,level+1.72+lift-.74*moment.down,-s)
  const now=performance.now(),target=glass.look(camera,yaw,pitch,Math.min(.1,(now-gazed)/1000),idle>4||moment.down>.5);gazed=now
  // What lies in the lenses is drawn as carefully as if one stood there.
  updateForest(target?.x??x,target?.s??s,renderer.getPixelRatio(),c.w);view.rest()
 }else if(firstPerson){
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
 if(film.on){film.compose({x,y,s,yaw});hero.root.visible=true}
 camera.updateMatrixWorld()
 const target=stops[Math.min(stops.length-1,p.next)],t=target.at
 $('title').textContent=route.name+(ride?' / '+modes[ride].name:'')
 $('objective').textContent=visit?visit.camp.name+tip(' - M to return',' - Map to return'):p.next===stops.length?tip('Explore - T weather - Y time - H fog','Explore freely'):target.name+'  ·  '+Math.round(Math.max(Math.abs(t-p.at),scale*Math.hypot(target.x-x,target.s-s)))+' m'
 $('height').textContent=Math.round(elevation(s,y)).toLocaleString('en-US')+' m'
 $('trail').value=clamp((p.at-camps[0].at)/route.distanceMeters,0,1);hud(p,c,energy,yaw)
 const risk=c.strain>55?'Altitude · Rest at camp':c.cold>55?'Cold · Seek shelter':c.water<25?'Drink water · I':c.food<25?'Eat food · I':''
 $('status').innerHTML=mood.badge+weather[air.w]+' · '+Math.round(air.temp)+'°C · '+mood.time+(risk?'<br><b>'+risk+'</b>':'')
 scene.fog.density=air.w===2||air.w===7?.015:.00024+air.w*.00017
 const woods=kit?area.woods(p):T.MathUtils.smoothstep(p.at,2650,4500)*(1-T.MathUtils.smoothstep(p.at,11900,14300))
 scene.fog.density=fogDensity(scene.fog.density);scene.fog.woods=scene.fog.density?woods*.0016:0
 if(clearing<1)scene.fog.density=T.MathUtils.lerp(hazeWas,scene.fog.density,T.MathUtils.smoothstep(clearing,0,1))
 horizon(film.on?film.centre:studio.on?studio.at:hero.root.position,air,p.time,c.clock)
 const phase=ride===1?stride*3.5/Math.PI:ride===2?stride*2:stride
 effects(p,hero.root.position,air,phase,photo.active||studio.on||!panel.hidden,ride,travelSpeed,Math.max(kit?area.river(p):0,murmur(x,s)),camera.position,{deep:water.deep,snow:Math.max(0,snowAt(x,s)),wood:snowAt(x,s)<0,wet:wetness.value,rpm:machine.rpm,power:machine.power,woods,high:elevation(s,y),hour:c.clock,flags:flagsNear(x,s)})
 scene.userData.flash=effects.flash
 if(drawn)draw(air,p.time,photo.active||studio.on||!panel.hidden,user.blur!==false&&!glass.on&&(!film.on||!!film.blur))
}
// Set everything in place once, get the shaders ready, then start.
let drawn=false
update(1/90);render()
// No readings over an empty picture.
$('height').textContent='';say('Preparing the trail',.84)
if(ride===1)await placeRide.fetch().catch(()=>{ride=0})
await draw.prepare()
soundReady()
// Subtitles exist by now: everything the player has moved goes to its place.
desk.apply()
drawn=true
// The first pictures still send textures and shadows to the graphics card: do that behind the note.
for(let i=0;i<3;i++){render();$('height').textContent='';await new Promise(requestAnimationFrame)}
say('Ready',1)
// The next visit goes on with this trek.
if(user.trek!==trek){user.trek=trek;persist()}
count(user.count!==false,p.next?'continue':'start',trek)
if(!hand&&!navigator.connection?.saveData)setTimeout(()=>placeRide.fetch().catch(()=>{}),6000)
// The flight down to the trekker. Links that end in ?play, and players who switched it off, start on the ground.
const still=new URLSearchParams(location.search).has('play')||user.film===false||matchMedia('(prefers-reduced-motion: reduce)').matches
// Somebody's first walk: show the controls while they begin.
if(!new URLSearchParams(location.search).has('play')&&!user.guided&&!user.xp&&p.next===0)teacher.start()
if(!still)film.start({whole:p.next===0&&p.at-camps[0].at<30,...hereNow()})
cover.classList.add('gone');setTimeout(()=>cover.remove(),900)
// The page tells search engines and the tab which trek this is; that can wait until the game runs.
setTimeout(()=>import('./seo.js').then(m=>m.describe(trek,treks[trek])).catch(error=>console.warn(error)),1500)
let last=performance.now()
document.querySelector('footer').insertAdjacentHTML('afterbegin','<kbd>T</kbd> Weather <kbd>E</kbd> Talk <kbd>N</kbd> Treks <kbd>X</kbd> Sit <kbd>Q</kbd> Drink <kbd>Z</kbd> Dogs <kbd>L</kbd> Look <kbd>O</kbd> Photo <kbd>U</kbd> Hide <kbd>J</kbd> Sound ')
function hereNow(){
 const goal=stops[p.next]
 return {stop:[...camps].reverse().find(c=>c.at<=p.at+3)?.name??camps[0].name,height:Math.round(elevation(p.s,floor(p.x,p.s))),goal:goal?'Next: '+goal.name:'Explore the base camp'}
}
function frame(now){
 // The first frame can be stamped before the page finished loading.
 const dt=clamp((now-last)/1000,0,.1);last=now
 for(let left=dt;left>1e-8&&panel.hidden&&!peaks.active&&!photo.active&&!studio.on&&!desk.on;left-=1/90)update(Math.min(left,1/90))
 if(photo.active&&!room.busy)dogTime+=dt
 if(studio.on)studio.step(dt)
 folk.hear(dt,!panel.hidden||peaks.active||studio.on||desk.on)
 if(effects.flash===1)folk.tell('thunder',{every:120})
 // While a photo is being gathered, not a leaf moves.
 if(!room.busy)wind.value+=dt
 clearing=Math.min(1,clearing+dt/2.6)
 updateSnow(peaks.active?0:air.w,dt,air.temp);p.snow=+lying.value.toFixed(3)
 lamps.value+=((air.night||c.clock%24>=17||c.clock%24<6?1:0)-lamps.value)*Math.min(1,dt*.8)
 film.step(dt)
 cardsStep(dt)
 lamp?.step(dt,dark(),hero,firstPerson?yaw:-hero.root.rotation.y,pitch,firstPerson)
 render();if(!room.busy)sharpen?.frame(now,renderer.getPixelRatio());requestAnimationFrame(frame)
}
requestAnimationFrame(frame)


