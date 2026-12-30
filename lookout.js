import {camps} from './geography.js'
import {Vector3} from 'three'

// Summit grid points in the same east/north frame as massif.js.
const views=[
 {camp:6,title:'Machhapuchhre Base Camp',yaw:2.22,tilt:.39,width:.98,peaks:[['Machhapuchhre',6993,1568,1104]]},
 {camp:7,title:'Annapurna Sanctuary',yaw:-1.17,tilt:.22,width:1.52,peaks:[['Annapurna South',7219,-144,1384],['Annapurna I',8091,112,2464]]},
 {camp:7,title:'South face from Annapurna Base Camp',yaw:-.62,tilt:.31,width:.95,peaks:[['Annapurna I',8091,112,2464]]}
]
export function lookout(camera,onExit){
 const panel=document.createElement('div')
 panel.id='lookout'
 panel.hidden=true
 document.body.append(panel)
 let index=-1
 function show(i){
  index=i
  panel.hidden=i<0
  document.body.classList.toggle('shooting',i>=0)
  if(i<0)return onExit()
  const view=views[i]
  panel.innerHTML=view.peaks.map(([name,h])=>'<span>'+name+' &middot; '+h+' m</span>').join('')+
   '<div><button aria-label="Previous view">&larr;</button>'+view.title+'<button aria-label="Next view">&rarr;</button><button>Exit (G)</button></div>'
  const [prev,next,exit]=panel.querySelectorAll('button')
  prev.onclick=()=>show((i+views.length-1)%views.length)
  next.onclick=()=>show((i+1)%views.length)
  exit.onclick=()=>show(-1)
 }
 return {
  get active(){return index>=0},
  key(code){
   if(code==='KeyG'||code==='Escape')show(index<0?0:-1)
   if(code==='ArrowRight')show((index+1)%views.length)
   if(code==='ArrowLeft')show((index+views.length-1)%views.length)
  },
  compose(){
   const {camp,yaw,tilt,width,peaks}=views[index],p=camps[camp]
   camera.position.set(p.x,(p.h-2160)/8+9,-p.s)
   camera.rotation.set(tilt,-yaw,0,'YXZ')
   camera.fov=Math.max(34,Math.min(100,2*Math.atan(Math.tan(width/2)/camera.aspect)*180/Math.PI))
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
   peaks.forEach(([,h,x,s],i)=>{
    const v=new Vector3(x,(h-2160)/8,-s).project(camera)
    const el=panel.children[i]
    const edge=el.offsetWidth/2+6
    el.style.left=Math.max(edge,Math.min(innerWidth-edge,(1+v.x)*innerWidth/2))+'px'
    el.style.top=(1-v.y)*50+'%'
   })
  }
 }
}
