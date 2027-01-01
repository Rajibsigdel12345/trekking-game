import * as T from 'three'
import {clamp} from './game.js'
import {moved} from './screen.js'

export function selfieMode(canvas,camera,hero,route){
 const bar=document.getElementById('photo')
 const shutter=document.getElementById('capture')
 const status=document.getElementById('photoStatus')
 const savedRotation=new T.Euler()
 const target=new T.Vector3()
 let active=false,angle=0,tilt=0,distance=1.22,dragging=false
 const adjust=(dx,dy)=>{
  angle+=dx*.005
  tilt=clamp(tilt+dy*.004,-.28,.53)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!active)return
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
  status.textContent='Drag to rotate · Scroll to zoom'
 }
 function compose(){
  hero.root.rotation.set(0,Math.PI-angle,0)
  const pos=hero.root.position
  const lateral=.21*distance*Math.min(camera.aspect,1)
  const dx=Math.cos(angle)*lateral,dz=Math.sin(angle)*lateral
  target.set(pos.x+dx,pos.y+1.59,pos.z+dz)
  camera.position.set(target.x-Math.sin(angle)*distance,
    target.y+distance*tilt,target.z+Math.cos(angle)*distance)
  camera.lookAt(target)
 }
 function close(){
  active=false;dragging=false
  hero.root.rotation.copy(savedRotation)
  hero.pose(false)
  document.body.classList.remove('shooting')
  bar.hidden=true
 }
 function save(render){
  if(!active||shutter.disabled)return
  shutter.disabled=true
  render()
  canvas.toBlob(blob=>{
   shutter.disabled=false
   if(!blob){status.textContent='Capture failed. Try again.';return}
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob)
   link.download='TrekQuest-'+route.name.replaceAll(' ','-')+'-'+Date.now()+'.png'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   status.textContent='Photo captured · PNG download requested'
  },'image/png')
 }
 return {get active(){return active},open,close,compose,save,adjust}
}
