// Photo mode: the world stands still, every panel goes, and the camera comes off the trekker's shoulder. The pictures
// themselves are made in darkroom.js.
import * as T from 'three'
import {clamp} from './game.js'
import {across,hand} from './screen.js'
const reach=45
export function photoMode({canvas,camera,floor,blocked,hero,stick,keys,room,selfie,sky,left=()=>{}}){
 const bar=document.createElement('div');bar.id='shots';bar.hidden=true;bar.setAttribute('role','toolbar')
 const key=k=>hand?'':` <kbd>${k}</kbd>`
 bar.innerHTML=`<p role="status"></p><div><button data-take>Take photo${key('Space')}</button><button data-who aria-pressed="true">Trekker</button><button data-tall aria-pressed="false">Tall 9:16</button><button data-name aria-pressed="false">Trek name</button><button data-sky>Weather</button><button data-self>Selfie${key('P')}</button><button data-share hidden>Share</button><button data-out>Exit${key('Esc')}</button></div>`
 document.body.append(bar)
 const words=bar.querySelector('p'),button=n=>bar.querySelector(`[data-${n}]`),help=hand?'Drag to look, two fingers for the lens, the stick moves the camera':'Drag to look · W A S D to move · Q E down and up · scroll for the lens'
 const at=new T.Vector3(),home=new T.Vector3(),way=new T.Euler(0,0,0,'YXZ'),ahead=new T.Vector3()
 let on=false,who=true,lens=61,calm=0,wide=0
 const fingers=new Map()
 const wake=()=>{calm=0;document.body.classList.remove('calm')}
 function open(own){
  if(on)return
  if(document.pointerLockElement)document.exitPointerLock()
  on=true;who=true;lens=clamp(camera.fov,20,70);button('who').setAttribute('aria-pressed',true);button('tall').setAttribute('aria-pressed',false)
  camera.getWorldDirection(ahead);way.set(Math.asin(clamp(ahead.y,-1,1)),Math.atan2(-ahead.x,-ahead.z),0)
  at.copy(camera.position);home.copy(hero.root.position);home.y+=1.5
  // Seen through the trekker's own eyes: step back, so that they are in the picture.
  if(own){at.addScaledVector(ahead,-3.2);at.y=Math.max(at.y+.25,floor(at.x,-at.z)+1.2);lens=61}
  document.body.classList.add('studio');bar.hidden=false;words.textContent=help;button('share').hidden=true;wake()
 }
 function close(){
  if(!on||room.busy)return
  on=false;fingers.clear();document.body.classList.remove('studio','calm');bar.hidden=true;room.close();stick.release?.();left()
 }
 // Moves with keys or the thumb stick, in the direction one looks; never into the ground or a wall, never far away.
 function step(dt){
  calm+=dt;if(calm>(hand?4:6)&&!room.busy)document.body.classList.add('calm')
  if(room.busy)return
  const k=keys(),f=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+stick.y,r=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+stick.x,u=(k.KeyE?1:0)-(k.KeyQ?1:0)
  if(!f&&!r&&!u)return
  wake()
  const v=(k.ShiftLeft||k.ShiftRight||stick.far||stick.run?8:2.6)*(lens/61)*dt,cos=Math.cos(way.y),sin=Math.sin(way.y),flat=Math.cos(way.x)
  const x=at.x+(r*cos-f*sin*flat)*v,z=at.z+(-r*sin-f*cos*flat)*v,y=at.y+(u+f*Math.sin(way.x))*v
  const walls=(a,b)=>at.y<floor(a,-b)+3.4&&blocked(a,-b,true)
  if(walls(at.x,at.z)||!walls(x,at.z))at.x=x
  if(walls(at.x,at.z)||!walls(at.x,z))at.z=z
  at.y=y
  const d=at.distanceTo(home);if(d>reach)at.sub(home).multiplyScalar(reach/d).add(home)
 }
 function compose(){
  at.y=Math.max(at.y,floor(at.x,-at.z)+.22)
  camera.position.copy(at);camera.rotation.copy(way)
  if(Math.abs(camera.fov-lens)>.005){camera.fov=lens;camera.updateProjectionMatrix()}
 }
 // As in the game: dragging to the right looks to the right.
 function look(dx,dy){const k=.0042*lens/61;way.y-=dx*k;way.x=clamp(way.x-dy*k,-1.5,1.5);wake()}
 const zoom=k=>{lens=clamp(lens*k,14,82);wake()}
 canvas.addEventListener('pointerdown',e=>{if(!on||room.busy)return;fingers.set(e.pointerId,[e.clientX,e.clientY]);wide=0;canvas.setPointerCapture(e.pointerId);wake()})
 canvas.addEventListener('pointermove',e=>{
  const was=fingers.get(e.pointerId);if(!on||!was)return
  const [dx,dy]=across(e.clientX-was[0],e.clientY-was[1]);fingers.set(e.pointerId,[e.clientX,e.clientY])
  if(fingers.size>1){const [a,b]=[...fingers.values()],d=Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]));if(wide)zoom(wide/d);wide=d;return}
  look(dx,dy)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{fingers.delete(e.pointerId);wide=0})
 addEventListener('wheel',e=>{if(on&&!room.busy)zoom(Math.exp(e.deltaY*.0009))},{passive:true})
 addEventListener('pointermove',()=>{if(on)wake()},{passive:true})
 const pressed=n=>button(n).getAttribute('aria-pressed')==='true',press=(n,v)=>button(n).setAttribute('aria-pressed',v)
 async function take(){
  if(!on||room.busy)return
  wake();words.textContent='Hold still…';bar.classList.add('busy')
  let done=false
  try{done=await room.take(pressed('name'))}finally{bar.classList.remove('busy');wake()}
  words.textContent=done?'Photo saved to your downloads':'The photo could not be taken. Try again.'
  button('share').hidden=!room.shareable
 }
 const swap=()=>{who=!who;button('who').setAttribute('aria-pressed',who)}
 bar.onclick=e=>{
  const b=e.target.closest('button');if(!b||room.busy)return;b.blur();wake()
  if('take' in b.dataset)take();else if('who' in b.dataset)swap();else if('sky' in b.dataset)sky()
  else if('tall' in b.dataset){press('tall',!room.tall);room.upright(!room.tall)}else if('name' in b.dataset)press('name',!pressed('name'))
  else if('self' in b.dataset){close();selfie()}else if('out' in b.dataset)close()
  else if('share' in b.dataset)room.share()
 }
 return {get on(){return on},get who(){return who},get x(){return at.x},get s(){return -at.z},get lens(){return lens},at,open,close,step,compose,take,swap,look,zoom}
}
