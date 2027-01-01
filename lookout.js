import {camps,datum,scale} from './geography.js'
import {Vector3} from 'three'
import {pane} from './screen.js'

// Summits as they stand in public/land/heights.bin: name, surveyed elevation, x, s, scene height.
const south=['Annapurna South',7219,-288,2774,1253],main=['Annapurna I',8091,227,4930,1444],fish=['Machhapuchhre',6993,3134,2212,1172]
const classicViews=[
 {camp:-2,title:'Machhapuchhre Base Camp',yaw:2.23,tilt:.42,width:.98,peaks:[fish]},
 {camp:-1,title:'Annapurna Sanctuary',yaw:-1.13,tilt:.33,width:1.6,peaks:[south,main]},
 {camp:-1,title:'South face from Annapurna Base Camp',yaw:-.61,tilt:.29,width:.95,peaks:[main]}
]
// Kit trails: summits in the kit's own metres, seen from their camps.
function kitViews({id,camps,ground,T}){
 const look=(camp,title,width,peaks)=>{
  const eye={x:camp.x,s:camp.s,y:ground(camp.s)+9},mid=k=>peaks.reduce((n,p)=>n+p[k],0)/peaks.length
  const far=Math.hypot(mid(2)-eye.x,mid(3)-eye.s)
  return {eye,title,width,peaks,yaw:Math.atan2(mid(2)-eye.x,mid(3)-eye.s),tilt:Math.atan2(mid(4)-eye.y,far)*.72}
 }
 const at=name=>camps.find(c=>c.name===name)
 // The game's own treks list their views themselves.
 if(T.views)return T.views.map(([camp,title,width,...peaks])=>look(at(camp),title,width,peaks))
 if(id==='north'){
  const main=['Annapurna I',8091,1197,3189,1952]
  return [look(at('Panchakunda Lake'),'Panchakunda Lake',1.3,[main]),look(camps.at(-1),'North Annapurna Base Camp',1,[main])]
 }
 if(id==='tilicho'){
  const main=['Tilicho Peak',7134,-940,1860,1122]
  return [look(camps.at(-1),'Tilicho Lake',1.2,[main]),look(at('Tilicho Base Camp'),'Tilicho Base Camp',1,[main])]
 }
 const south=['Annapurna South',7219,-2147,616,1423],main=['Annapurna I',8091,-1811,3189,1859],fish=['Machhapuchhre',6993,2068,418,1179]
 return [look(at('Machhapuchhre Base Camp'),'Machhapuchhre Base Camp',.98,[fish]),look(camps.at(-1),'Annapurna South',1.1,[south]),look(camps.at(-1),'South face from Annapurna Base Camp',.95,[main])]
}
// Every named summit once: name, surveyed elevation and where it stands in the game.
export const summits=kit=>[...new Map((kit?kitViews(kit):classicViews).flatMap(v=>v.peaks).map(([name,h,x,s,y])=>[name,{name,h,x,s,y}])).values()]
export function lookout(camera,kit){
 const views=kit?kitViews(kit):classicViews
 const panel=document.createElement('div')
 panel.id='lookout'
 panel.hidden=true
 document.body.append(panel)
 let index=-1
 function show(i){
  index=i
  panel.hidden=i<0
  document.body.classList.toggle('shooting',i>=0)
  if(i<0)return
  const view=views[i]
  panel.innerHTML=view.peaks.map(([name,h])=>'<span>'+name+' &middot; '+h+' m</span>').join('')+
   '<div><button aria-label="Previous view">&larr;</button>'+view.title+'<button aria-label="Next view">&rarr;</button><button>'+(matchMedia('(pointer:coarse)').matches?'Exit':'Exit (G)')+'</button></div>'
  const [prev,next,exit]=panel.querySelectorAll('button')
  prev.onclick=()=>show((i+views.length-1)%views.length)
  next.onclick=()=>show((i+1)%views.length)
  exit.onclick=()=>show(-1)
  // Names stand at their summits at once, not only from the next picture on.
  compose()
 }
 function compose(){
  const {camp,eye,yaw,tilt,width,peaks}=views[index],p=eye??{...camps.at(camp),y:(camps.at(camp).h-datum)/scale+9}
  camera.position.set(p.x,p.y,-p.s)
  camera.rotation.set(tilt,-yaw,0,'YXZ')
  camera.fov=Math.max(34,Math.min(100,2*Math.atan(Math.tan(width/2)/camera.aspect)*180/Math.PI))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  peaks.forEach(([,,x,s,y],i)=>{
   const v=new Vector3(x,y,-s).project(camera)
   const el=panel.children[i]
   const edge=el.offsetWidth/2+6
   el.style.left=Math.max(edge,Math.min(pane.w-edge,(1+v.x)*pane.w/2))+'px'
   el.style.top=(1-v.y)*50+'%'
  })
 }
 return {
  get active(){return index>=0},
  key(code){
   if(code==='KeyG'||code==='Escape')show(index<0?0:-1)
   if(code==='ArrowRight')show((index+1)%views.length)
   if(code==='ArrowLeft')show((index+views.length-1)%views.length)
  },
  compose
 }
}
