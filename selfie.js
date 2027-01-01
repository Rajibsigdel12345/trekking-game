import * as T from 'three'
import {clamp} from './game.js'
import {hand,moved} from './screen.js'

export function selfieMode(canvas,camera,hero,room){
 const bar=document.getElementById('photo')
 const shutter=document.getElementById('capture')
 const status=document.getElementById('photoStatus')
 const option=n=>bar.querySelector(`[data-${n}]`),pressed=n=>option(n).getAttribute('aria-pressed')==='true',press=(n,v)=>option(n).setAttribute('aria-pressed',v)
 option('tall').onclick=e=>{if(room.busy)return;e.target.blur();press('tall',!room.tall);room.upright(!room.tall)}
 option('name').onclick=e=>{e.target.blur();press('name',!pressed('name'))}
 option('share').onclick=e=>{e.target.blur();room.share()}
 const savedRotation=new T.Euler()
 const target=new T.Vector3()
 let active=false,angle=0,tilt=0,distance=1.22,dragging=false
 const adjust=(dx,dy)=>{
  angle+=dx*.005
  tilt=clamp(tilt+dy*.004,-.28,.53)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!active||room.busy)return
  dragging=true
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(active&&dragging)adjust(...e.pointerType==='mouse'?[e.movementX,e.movementY]:moved(e))
 })
 canvas.addEventListener('lostpointercapture',()=>dragging=false)
 canvas.addEventListener('wheel',e=>{
  if(active)distance=clamp(distance+e.deltaY*.001,.72,2.25)
 })
 function open(yaw){
  if(document.pointerLockElement)document.exitPointerLock()
  savedRotation.copy(hero.root.rotation)
  active=true;angle=yaw;tilt=.08;distance=1.22
  hero.root.visible=true
  hero.step(0,false)
  hero.pose(true)
  camera.fov=55;camera.updateProjectionMatrix()
  document.body.classList.add('shooting')
  bar.hidden=false
  press('tall',false);option('share').hidden=true
  status.textContent=hand?'Drag to turn and tilt':'Drag to turn · Scroll to zoom'
 }
 function compose(){
  hero.root.rotation.set(0,Math.PI-angle,0)
  const pos=hero.root.position
  // Nearer to the middle of a tall picture.
  const lateral=.21*distance*(camera.aspect<1?camera.aspect*.5:1)
  const dx=Math.cos(angle)*lateral,dz=Math.sin(angle)*lateral
  target.set(pos.x+dx,pos.y+1.59,pos.z+dz)
  camera.position.set(target.x-Math.sin(angle)*distance,
    target.y+distance*tilt,target.z+Math.cos(angle)*distance)
  camera.lookAt(target)
 }
 function close(){
  if(room.busy)return
  active=false;dragging=false;room.close()
  hero.root.rotation.copy(savedRotation)
  hero.pose(false)
  document.body.classList.remove('shooting')
  bar.hidden=true
 }
 async function save(){
  if(!active||room.busy)return
  shutter.disabled=true;status.textContent='Smile…'
  let done=false
  try{done=await room.take(pressed('name'))}finally{shutter.disabled=false}
  status.textContent=done?'Selfie saved to your downloads':'The selfie could not be taken. Try again.'
  option('share').hidden=!room.shareable
 }
 return {get active(){return active},open,close,compose,save,adjust}
}
