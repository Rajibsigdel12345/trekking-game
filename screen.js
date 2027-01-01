// The screen. Phones always show the game sideways: a phone that turns or fills the screen itself does so at the
// first touch; one that cannot gets the page laid out turned by a quarter.
export const hand=globalThis.matchMedia?.('(pointer:coarse)').matches??false
export const pane={w:1,h:1,turned:false}
const root=document.documentElement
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
