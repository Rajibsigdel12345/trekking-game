// Controls for phones and tablets: a thumb stick on the left, a few buttons round the right thumb, the rest in a drawer.
// Buttons send the same keys as a keyboard, so everything behaves alike.
import {across,canFill,fill,filled,hand,leave} from './screen.js'
const icons={
 run:'M13.5 5.2a1.7 1.7 0 1 0 0-.1M7 10.5l4-2.6 3.4 2-2 4.2 3 2.6-1 4.6M11.4 13.8 9.6 17 5 18.4M14.6 9.6l1.7 2.6 3 .4',
 KeyB:'M6 17.5a3.2 3.2 0 1 0 0-.1M18 17.5a3.2 3.2 0 1 0 0-.1M6 17.4l3.4-6.4h5.2l3.4 6.4M9.4 11 12 17.4l2.6-6.4M8 9h3M14.6 11l-.8-3H16',
 KeyL:'M8.5 5v4M15.5 5v4M5.5 9h6v7.5a3 3 0 0 1-6 0zM12.5 9h6v7.5a3 3 0 0 1-6 0zM11.5 12h1',
 KeyE:'M4 5h16v10H11l-4 4v-4H4z',
 KeyO:'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10.2a3.2 3.2 0 1 0 .1 0',
 KeyV:'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12zM12 9.400a2.6 2.6 0 1 0 .1 0',
 KeyX:'M7 5a1.8 1.8 0 1 0 .1 0M7 9v6h6.500l2.5 5M7 12h5M4 20h6M4 9v6',
 KeyR:'M3 19 12 5l9 14zM12 5V3M9.5 19l2.5-5 2.5 5',
 KeyQ:'M10 3h4v3l1.5 2.500V21h-7V8.500L10 6zM8.5 13h7',
 KeyZ:'M12 12.500c-2.8 0-5 3-4.6 5 .4 1.8 2.6 1 4.6 1s4.2.8 4.6-1c.4-2-1.8-5-4.6-5zM6 9.500a1.3 1.6 0 1 0 .1 0M9.6 6a1.3 1.7 0 1 0 .1 0M14.4 6a1.3 1.7 0 1 0 .1 0M18 9.500a1.3 1.6 0 1 0 .1 0',
 KeyI:'M6 9a6 6 0 0 1 12 0v11H6zM9 9V5.500a3 3 0 0 1 6 0M9 14h6M9 14v3h6v-3',
 KeyM:'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
 KeyF:'M12 3a9 9 0 1 0 .1 0M15.5 8.500l-2 5-5 2 2-5z',
 KeyG:'M3 19l6-10 3.5 5.500L15 10l6 9zM7.5 11.5 9 13l1.5-1.5',
 KeyT:'M7 17h10a3.5 3.5 0 0 0 .5-7A5.5 5.5 0 0 0 7 9.5 3.8 3.8 0 0 0 7 17zM9 20v.500M13 20v.500',
 KeyN:'M6 21V4M6 5h11l-2.5 3.500L17 12H6',
 KeyP:'M12 11.5a3 3 0 1 0-.1 0M6 20c0-3.5 2.700-5.5 6-5.5s6 2 6 5.5M4 8V4h4M20 8V4h-4',
 KeyU:'M4 5h7v5H4zM15 5h5M15 9h5M4 15h5M4 19h5M21 13 13 21',
 move:'M12 3v18M3 12h18M9.5 5.500 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5',
 full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
 Escape:'M5 7h14M5 12h14M5 17h14',
 more:'M6 12h.1M12 12h.1M18 12h.1',
 close:'M6 6l12 12M18 6 6 18'
}
const draw=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`
export function touchPad(press){
 const stick={x:0,y:0,run:false}
 if(!hand)return stick
 const pad=document.createElement('div');pad.id='touch'
 const key=(code,name)=>`<button data-key="${code}" aria-label="${name}">${draw(code)}<span>${name}</span></button>`
 pad.innerHTML='<div class="zone"></div><div class="stick" aria-label="Walk"><i></i></div>'+
  `<div class="keys"><button data-run aria-pressed="false" aria-label="Run">${draw('run')}<span>Run</span></button>${key('KeyB','Ride')}${key('KeyL','Look')}${key('KeyO','Photo')}<button data-more aria-expanded="false" aria-label="More">${draw('more')}<span>More</span></button>${key('KeyE','Talk')}</div>`+
  `<button class="pause" data-key="Escape" aria-label="Menu">${draw('Escape')}</button>`+
  '<div class="drawer" hidden>'+[['KeyX','Sit'],['KeyQ','Drink'],['KeyR','Rest'],['KeyZ','Dogs'],['KeyI','Bag'],['KeyM','Map'],['KeyV','View'],['KeyF','Assist'],['KeyT','Weather'],['KeyG','Peaks'],['KeyN','Treks'],['KeyP','Selfie'],['KeyU','Clear view'],['move','Move']].map(([code,name])=>key(code,name)).join('')+
  `<button data-full aria-label="Full screen">${draw('full')}<span>Full screen</span></button></div>`
 document.body.append(pad);document.body.classList.add('touching')
 const base=pad.querySelector('.stick'),knob=base.querySelector('i'),zone=pad.querySelector('.zone'),drawer=pad.querySelector('.drawer'),more=pad.querySelector('[data-more]')
 let finger=null,middle=[0,0],size=1
 const open=on=>{drawer.hidden=!on;more.setAttribute('aria-expanded',on)}
 function move(e){
  const r=base.offsetWidth/2*size,[dx,dy]=across(e.clientX-middle[0],e.clientY-middle[1]),x=dx/r,y=-dy/r,d=Math.hypot(x,y),k=d>1?1/d:1
  // Small slips of the thumb do not turn or start the walker.
  stick.x=d<.22||Math.abs(x)<.16?0:x*k;stick.y=d<.22||Math.abs(y)<.16?0:y*k
  // Pushed well past the ring, the walker runs.
  stick.far=d>1.45;base.classList.toggle('far',stick.far)
  knob.style.transform=`translate(${x*k*r/size*.62}px,${-y*k*r/size*.62}px)`
 }
 const release=()=>{finger=null;stick.x=stick.y=0;stick.far=false;base.classList.remove('far');knob.style.transform='';base.style.transform=''}
 // The stick comes to the thumb, wherever it lands on the left of the picture.
 function take(e,at){
  e.preventDefault();e.stopPropagation();if(finger!==null)return
  open(false);finger=e.pointerId;e.currentTarget.setPointerCapture(finger)
  const b=base.getBoundingClientRect(),[x,y]=across(at[0]-b.left-b.width/2,at[1]-b.top-b.height/2);middle=at;base.style.transform=`translate(${x/size}px,${y/size}px)`
  press('');move(e)
 }
 // Also on the ring itself: a thumb on its edge would otherwise walk off sideways at once.
 for(const el of [base,zone])el.addEventListener('pointerdown',e=>take(e,[e.clientX,e.clientY]))
 for(const el of [base,zone]){
  el.addEventListener('pointermove',e=>{if(e.pointerId===finger)move(e)})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{e.stopPropagation();if(e.pointerId===finger||finger===null)release()})
 }
 const talk=pad.querySelector('[data-key=KeyE]'),run=pad.querySelector('[data-run]'),screen=pad.querySelector('[data-full]')
 pad.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b===run){stick.run=!stick.run;b.setAttribute('aria-pressed',stick.run);return}
  if(b===more){open(drawer.hidden);return}
  open(false);release()
  if(b===screen){if(filled()&&canFill)leave();else if(canFill)fill();else press('full');return}
  press(b.dataset.key)
 })
 stick.release=release;stick.close=()=>open(false)
 // Where the player has put the stick, and how big it is: the thumb may land anywhere on that side.
 stick.fit=now=>{size=now.size;zone.classList.toggle('right',now.right)}
 // Someone can be spoken to only from close by.
 talk.hidden=true
 stick.near=close=>{if(talk.hidden===close)talk.hidden=!close}
 return stick
}
