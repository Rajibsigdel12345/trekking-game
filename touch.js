// Controls for phones and tablets: a thumb stick on the left, buttons on the right.
// Buttons send the same keys as a keyboard, so everything behaves alike.
export function touchPad(press){
 const stick={x:0,y:0,run:false}
 if(!matchMedia('(pointer:coarse)').matches)return stick
 const pad=document.createElement('div');pad.id='touch'
 pad.innerHTML='<div class="stick" aria-label="Walk"><i></i></div><div class="keys"><button data-run aria-pressed="false">Run</button>'+
  [['KeyB','Ride'],['KeyX','Sit'],['KeyR','Rest'],['KeyQ','Drink'],['KeyZ','Dogs'],['KeyV','View'],['KeyI','Bag'],['KeyP','Photo'],['KeyM','Map'],['Escape','Menu'],['KeyF','Assist'],['KeyE','Talk']].map(([code,name])=>`<button data-key="${code}">${name}</button>`).join('')+'</div>'
 document.body.append(pad);document.body.classList.add('touching')
 const base=pad.querySelector('.stick'),knob=base.querySelector('i')
 let finger=null
 function move(e){
  const b=base.getBoundingClientRect(),r=b.width/2,x=(e.clientX-b.left-r)/r,y=(b.top+r-e.clientY)/r,d=Math.hypot(x,y),k=d>1?1/d:1
  // Small slips of the thumb do not turn or start the walker.
  stick.x=d<.22||Math.abs(x)<.16?0:x*k;stick.y=d<.22||Math.abs(y)<.16?0:y*k
  knob.style.transform=`translate(${x*k*r*.62}px,${-y*k*r*.62}px)`
 }
 const release=()=>{finger=null;stick.x=stick.y=0;knob.style.transform=''}
 base.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();finger=e.pointerId;base.setPointerCapture(finger);press('');move(e)})
 base.addEventListener('pointermove',e=>{if(e.pointerId===finger)move(e)})
 for(const type of ['pointerup','pointercancel','lostpointercapture'])base.addEventListener(type,e=>{e.stopPropagation();if(e.pointerId===finger||finger===null)release()})
 pad.querySelector('.keys').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if('run' in b.dataset){stick.run=!stick.run;b.setAttribute('aria-pressed',stick.run);return}
  release();press(b.dataset.key)
 })
 stick.release=release
 // The guide can be spoken to only from close by.
 const talk=pad.querySelector('[data-key=KeyE]');talk.hidden=true
 stick.near=close=>{if(talk.hidden===close)talk.hidden=!close}
 return stick
}
