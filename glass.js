// Binoculars. The world is seen through two round lenses, three to ten times nearer, with the small shake of the hands
// that hold them; what is looked at gets its name.
import {Vector3} from 'three'
import {pane,hand} from './screen.js'

const NEAR=3,FAR=10,open=2*Math.atan(Math.tan(61*Math.PI/360))
const fovAt=power=>2*Math.atan(Math.tan(open/2)/power)*180/Math.PI
export function binoculars({summits,places,living,floor,spot,note,spotted}){
 const box=document.createElement('div');box.id='glass';box.hidden=true
 box.innerHTML=`<svg preserveAspectRatio="none" aria-hidden="true"><defs>
  <radialGradient id="lens"><stop offset=".84" stop-color="#000"/><stop offset=".95" stop-color="#000" stop-opacity=".82"/><stop offset=".985" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <mask id="lenses"><rect width="100%" height="100%" fill="#fff"/><circle fill="url(#lens)"/><circle fill="url(#lens)"/></mask></defs>
  <rect width="100%" height="100%" fill="#04060a" mask="url(#lenses)"/></svg>
  <div class="names"></div><p role="status"></p><b></b>
  <div class="zoom"><button data-z="1.35" aria-label="Nearer">+</button><button data-z=".74" aria-label="Further">&minus;</button><button data-off aria-label="Put the binoculars away">&times;</button></div>`
 document.body.append(box)
 const names=box.querySelector('.names'),line=box.querySelector('p'),power_=box.querySelector('b'),v=new Vector3(),ahead=new Vector3()
 let on=false,power=6,shown=1,since=0,seen=[],told='',checked=-1,tremble=0
 // Where the lenses lie: two circles that overlap, as wide as the picture allows.
 function lay(){
  const {w,h}=pane,r=Math.min(h*.53,w*.34),d=Math.min(r*.62,w/2-r*.98);box.querySelector('svg').setAttribute('viewBox',`0 0 ${w} ${h}`)
  box.querySelectorAll('mask circle').forEach((c,i)=>{c.setAttribute('cx',w/2+(i?d:-d));c.setAttribute('cy',h/2);c.setAttribute('r',r)})
 }
 const clear=(from,x,s,y)=>{
  // Is anything in the way? The first steps are the ground one stands on, the last ones the thing itself.
  const n=70;for(let i=3;i<n-3;i++){const k=(i/n)**1.6,a=from.x+(x-from.x)*k,b=-from.z+(s+from.z)*k;if(floor(a,b)>from.y+(y-from.y)*k+.5)return false}
  return true
 }
 addEventListener('resize',()=>on&&setTimeout(lay))
 const zoom=k=>{power=Math.max(NEAR,Math.min(FAR,power*k))}
 box.querySelector('.zoom').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('off' in b.dataset)close();else zoom(+b.dataset.z)})
 function close(){on=false;box.hidden=true;document.body.classList.remove('glassing');told=''}
 return {
  get on(){return on},get power(){return shown},get seen(){return seen},
  // Turning is as much finer as the picture is nearer.
  get feel(){return on?1/Math.max(1,shown*.8):1},
  open(){on=true;since=0;shown=1;checked=-1;lay();box.hidden=false;document.body.classList.add('glassing');note(hand?'Drag to look, + and − to zoom':'Move the mouse to look, scroll to zoom, L to put them away')},
  close,zoom,lay,
  // Places the camera at the eyes and gives back the spot on the ground that is looked at.
  look(camera,yaw,pitch,dt,resting){
   since+=dt;shown+=(power*Math.min(1,since*2.4+.12)-shown)*(1-Math.exp(-dt*9))
   const fov=fovAt(Math.max(1,shown));if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
   // Hands shake; standing or sitting still for a while calms them.
   tremble+=((resting?.35:1)-tremble)*(1-Math.exp(-dt*.7));const t=since,k=.0011*tremble
   camera.rotation.set(-pitch+k*(Math.sin(t*2.1)+.6*Math.sin(t*5.3+1)+.25*Math.sin(t*13.7)),-yaw+k*(Math.sin(t*1.7+2)+.6*Math.sin(t*4.1)+.25*Math.sin(t*11.9+1)),0,'YXZ')
   camera.updateMatrixWorld();camera.getWorldDirection(ahead)
   box.style.setProperty('--in',Math.min(1,since*3.2))
   let target=null;const at=camera.position
   for(let d=8;d<900;d*=1.07){const x=at.x+ahead.x*d,s=-at.z-ahead.z*d;if(at.y+ahead.y*d<floor(x,s)+1){target={x,s,d};break}}
   if(since-checked>.22||checked<0){checked=since;name(camera,target)}
   for(const [el,q] of seen.map((q,i)=>[names.children[i],q])){v.set(q.x,q.y,-q.s).project(camera);el.style.left=(1+v.x)*50+'%';el.style.top=(1-v.y)*50+'%'}
   return target
  }
 }
 // What stands in the lenses, and what lies in the very middle.
 function name(camera,target){
  const from=camera.position,near=(x,y,s)=>{v.set(x,y,-s).project(camera);return v.z<1?Math.hypot(v.x*camera.aspect,v.y):9}
  seen=summits.filter(q=>near(q.x,q.y,q.s)<1.02&&clear(from,q.x,q.s,q.y))
  names.innerHTML=seen.map(q=>`<span>${q.name}<br>${q.h.toLocaleString('en-US')} m</span>`).join('')
  for(const q of seen)if(near(q.x,q.y,q.s)<.55)spotted(q.name,'summit')
  let best=null,least=.34
  for(const q of living()){const k=near(q.x,q.y,q.s),far=Math.hypot(q.x-from.x,q.s+from.z);if(far>3&&k<least&&clear(from,q.x,q.s,q.y)){least=k;best={...q,far}}}
  if(!best)for(const q of places){const k=near(q.x,q.y,q.s),far=Math.hypot(q.x-from.x,q.s+from.z);if(far>25&&far<900&&k<least){least=k;best={...q,far}}}
  if(best?.kind)spotted(best.name,best.kind)
  const mid=best??(target&&{name:'',far:target.d})
  told=mid?(mid.name?mid.name+' · ':'')+Math.round(mid.far)+' m away':seen.length?'':'Open sky'
  line.textContent=told;power_.textContent=shown.toFixed(shown<9.95?1:0)+'×'
 }
}
