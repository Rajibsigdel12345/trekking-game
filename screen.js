// The screen. Phones always show the game sideways: a phone that turns or fills the screen itself does so at the
// first touch; one that cannot gets the page laid out turned by a quarter.
export const hand=globalThis.matchMedia?.('(pointer:coarse)').matches??false
export const pane={w:1,h:1,turned:false}
const root=document.documentElement
root.classList.toggle('touch',hand)
function measure(){
 const w=innerWidth,h=innerHeight
 pane.turned=hand&&h>w*1.05
 pane.w=pane.turned?h:w;pane.h=pane.turned?w:h
 root.classList.toggle('turned',pane.turned)
 // Everything on a phone is sized by the height of the picture: --u is one pixel on a screen 390 high.
 root.style.setProperty('--w',pane.w+'px');root.style.setProperty('--h',pane.h+'px')
 root.style.setProperty('--u',Math.max(.78,Math.min(1.5,pane.h/390)).toFixed(3)+'px')
}
measure()
addEventListener('resize',measure)
export function watch(change){
 const again=()=>{measure();change()}
 onresize=again
 // Some phones tell the new size only a moment after they were turned.
 screen.orientation?.addEventListener?.('change',()=>{again();setTimeout(again,350)})
 change()
}
// A movement or place on the glass, as the picture sees it.
export const across=(dx,dy)=>pane.turned?[dy,-dx]:[dx,dy]
const last=new Map()
export function moved(e){
 const was=last.get(e.pointerId);last.set(e.pointerId,[e.clientX,e.clientY])
 return was?across(e.clientX-was[0],e.clientY-was[1]):[0,0]
}
if(hand){
 addEventListener('pointerdown',e=>last.set(e.pointerId,[e.clientX,e.clientY]),true)
 for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>setTimeout(()=>last.delete(e.pointerId)),true)
 // Browsers make no click of a touch while another finger is down (the thumb on the stick), and often none right after
 // a swipe. A button that was touched and let go in place is pressed all the same, and never twice.
 const presses=new Map();let made=null
 const button=e=>e.target.closest?.('button,[data-camp]'),click=el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))
 addEventListener('pointerdown',e=>{made=null;const el=button(e);if(el&&e.pointerType!=='mouse')presses.set(e.pointerId,{el,x:e.clientX,y:e.clientY,wait:0})},true)
 addEventListener('pointercancel',e=>presses.delete(e.pointerId),true)
 addEventListener('pointerup',e=>{
  const press=presses.get(e.pointerId);if(!press)return
  if(button(e)!==press.el||Math.hypot(e.clientX-press.x,e.clientY-press.y)>16){presses.delete(e.pointerId);return}
  // The browser's own click comes within a few hundredths of a second, if it comes.
  press.wait=setTimeout(()=>{presses.delete(e.pointerId);if(press.el.isConnected&&!press.el.disabled){made=performance.now();click(press.el)}},90)
 },true)
 addEventListener('click',e=>{
  if(!e.isTrusted)return
  // One that comes after all, late, would press a second time, or press what now lies under the finger.
  if(made!==null&&performance.now()-made<700){made=null;e.stopImmediatePropagation();e.preventDefault();return}
  for(const [id,press] of presses)if(press.wait&&(press.el===button(e)||presses.size===1)){clearTimeout(press.wait);presses.delete(id)}
 },true)
 // No page zoom, no long-press menu.
 addEventListener('contextmenu',e=>e.preventDefault())
 for(const type of ['gesturestart','dblclick'])addEventListener(type,e=>e.preventDefault())
}

// Full screen. Browsers allow it only right after a touch, so the first one asks for it.
const full=()=>document.fullscreenElement??document.webkitFullscreenElement,ask=root.requestFullscreen??root.webkitRequestFullscreen
export const canFill=!!ask,filled=()=>!!full()||matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches
let declined=false,awake=null
export async function fill(){
 declined=false
 if(!full()&&ask)try{await ask.call(root,{navigationUI:'hide'})}catch{}
 try{await screen.orientation.lock('landscape')}catch{}
}
export const leave=()=>{declined=true;(document.exitFullscreen??document.webkitExitFullscreen)?.call(document)}
if(hand){
 let mine=false
 for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>{if(full())mine=true;else if(mine){mine=false;declined=true}})
 addEventListener('pointerup',()=>{if(!declined&&!filled())fill();stay()},true)
 // The screen stays lit while the walker walks by itself.
 const stay=async()=>{if(!awake&&!document.hidden)try{awake=await navigator.wakeLock.request('screen');awake.addEventListener('release',()=>awake=null)}catch{}}
}
