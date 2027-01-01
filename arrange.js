// The player puts buttons and panels where they want them: unlock, drag, change the size, lock. Places are kept as
// shares of the screen, so they also fit another screen. Phones and computers each have their own set.
import {pane,across,hand} from './screen.js'
const list=hand?{stick:'#touch .stick',run:'#touch [data-run]',ride:'#touch .keys [data-key=KeyB]',look:'#touch .keys [data-key=KeyL]',photo:'#touch .keys [data-key=KeyO]',talk:'#touch .keys [data-key=KeyE]',more:'#touch [data-more]',menu:'#touch .pause',map:'body>section',sky:'body>.alt',goal:'body>header',health:'body>aside',words:'#talk'}
 :{map:'body>section',goal:'body>header',sky:'body>.alt',health:'body>aside',keys:'body>footer',words:'#talk'}
const thumbs=['stick','run','ride','look','photo','talk','more','menu'],least=.6,most=1.9
export function arranging({user,save,changed=()=>{}}){
 const kind=hand?'touch':'desk'
 let places=structuredClone(user.places?.[kind]??{}),bar=null,veil=null,picked=null,held=null,sample=null
 const part=name=>document.querySelector(list[name])
 // Where something is in the picture, also when the page lies turned on an upright phone.
 const box=el=>{const r=el.getBoundingClientRect();return pane.turned?{x:r.top,y:pane.h-r.right,w:r.height,h:r.width}:{x:r.left,y:r.top,w:r.width,h:r.height}}
 const shift=new Map()
 function put(name,x,y){const el=part(name);shift.set(name,[x,y]);el.style.translate=x||y?`${x.toFixed(1)}px ${y.toFixed(1)}px`:'';const k=places[name]?.[2]??1;el.style.scale=k===1?'':k}
 // Nothing leaves the screen: what would, is brought back to the edge.
 function inside(name){
  const el=part(name),b=box(el);if(!b.w)return
  const [x,y]=shift.get(name),dx=Math.max(0,-b.x)-Math.max(0,b.x+b.w-pane.w),dy=Math.max(0,-b.y)-Math.max(0,b.y+b.h-pane.h)
  if(dx||dy)put(name,x+dx,y+dy)
 }
 function apply(){
  for(const name in list)if(part(name)){const [x,y]=places[name]??[0,0];put(name,x*pane.w,y*pane.h);if(places[name])inside(name)}
  if(hand){const b=box(part('stick'));changed({size:places.stick?.[2]??1,right:b.w>0&&b.x+b.w/2>pane.w/2})}
 }
 function choose(name){if(picked)part(picked)?.classList.remove('picked');picked=name;if(name)part(name).classList.add('picked')}
 function under(x,y){
  let best=null,small=1e9
  for(const name in list){const el=part(name);if(!el)continue;const b=box(el);if(b.w&&x>b.x-8&&x<b.x+b.w+8&&y>b.y-8&&y<b.y+b.h+8&&b.w*b.h<small){small=b.w*b.h;best=name}}
  return best
 }
 const at=e=>pane.turned?[e.clientY,pane.h-e.clientX]:[e.clientX,e.clientY]
 const keep=name=>{const [x,y]=shift.get(name);places[name]=[+(x/pane.w).toFixed(4),+(y/pane.h).toFixed(4),places[name]?.[2]??1]}
 // With nothing chosen, all buttons for the thumbs (or all panels) grow together.
 function resize(by){
  for(const name of picked?[picked]:hand?thumbs:Object.keys(list)){if(!part(name))continue
   const now=places[name]??[0,0,1];places[name]=[now[0],now[1],+Math.max(least,Math.min(most,now[2]*by)).toFixed(3)];put(name,...shift.get(name)??[0,0]);inside(name);keep(name)}
 }
 const api={
  get on(){return !!bar},
  places:()=>structuredClone(places),apply,
  open(){
   if(bar)return
   document.body.classList.add('arranging')
   // Subtitles show only when somebody speaks: put a sample there to take hold of.
   const talk=part('words');if(talk?.hidden){sample=talk.innerHTML;talk.hidden=false;talk.innerHTML='<b>Guide</b><span>नमस्ते</span><i>The words of people you meet</i>'}
   veil=document.createElement('div');veil.className='unlocked'
   bar=document.createElement('div');bar.id='arrange';bar.setAttribute('role','toolbar')
   bar.innerHTML=`<p>${hand?'Drag a button to its new place':'Drag a panel to its new place'}. Touch one and change its size.</p><div><button data-less aria-label="Smaller">−</button><button data-grow aria-label="Bigger">+</button><button data-reset>Put all back</button><button data-lock>Lock</button></div>`
   document.body.append(veil,bar)
   veil.onpointerdown=e=>{e.preventDefault();const [x,y]=at(e),name=under(x,y);choose(name);if(!name)return;held=[e.pointerId,name,e.clientX,e.clientY,...shift.get(name)??[0,0]];veil.setPointerCapture(e.pointerId)}
   veil.onpointermove=e=>{if(held?.[0]!==e.pointerId)return;const [,name,x,y,a,b]=held,[dx,dy]=across(e.clientX-x,e.clientY-y);put(name,a+dx,b+dy);inside(name)}
   veil.onpointerup=veil.onpointercancel=e=>{if(held?.[0]===e.pointerId){const [,name,x,y]=held;if(Math.hypot(e.clientX-x,e.clientY-y)>2)keep(name);held=null}}
   bar.onclick=e=>{const b=e.target.closest('button');if(!b)return
    if('less' in b.dataset)resize(1/1.1);if('grow' in b.dataset)resize(1.1)
    if('reset' in b.dataset){places={};choose(null);apply()}
    if('lock' in b.dataset)api.lock()}
   apply()
  },
  lock(){
   if(!bar)return
   choose(null);held=null;veil.remove();bar.remove();bar=veil=null;document.body.classList.remove('arranging')
   const talk=part('words');if(sample!==null){talk.hidden=true;talk.innerHTML=sample;sample=null}
   user.places={...user.places,[kind]:places};save();apply()
  }
 }
 addEventListener('resize',()=>setTimeout(apply))
 apply()
 return api
}
