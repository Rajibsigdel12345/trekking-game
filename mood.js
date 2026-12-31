// Weather and time of day belong to the player: they change only when the player says so, and stay.
// T goes to the next weather, Y to the next time of day. The strip shows every choice, for a
// click, a tap or the number keys.
import {weather,hours} from './survival.js'

// Clear and snow come first, so one press of T still turns one into the other.
const order=[0,6,7,1,4,5,2,3],times=Object.keys(hours)
const cloud='<path d="M6.5 15h10a3.6 3.6 0 0 0 .5-7.1A5.2 5.2 0 0 0 7 8.7 3.2 3.2 0 0 0 6.5 15z"/>',sun=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`+[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return `<path d="M${(x+c*(r+2)).toFixed(1)} ${(y+s*(r+2)).toFixed(1)}l${(c*2.2).toFixed(1)} ${(s*2.2).toFixed(1)}"/>`}).join('')
const star=(x,y)=>`<path d="M${x-2} ${y}h4M${x-1} ${y-1.7}l2 3.4M${x+1} ${y-1.7}l-2 3.4"/>`,horizon='<path d="M3 18h18"/>'
const icons=[
 sun(12,12,4),cloud,'<path d="M4 8h13M7 12h13M4 16h12"/>','<path d="M3 9h11a2.6 2.6 0 1 0-2.5-3.4M3 13h15a2.6 2.6 0 1 1-2.5 3.4M3 17h7"/>',
 cloud+'<path d="M9 18l-1 2.4M14 18l-1 2.4"/>',cloud+'<path d="M7.5 17.5l-1.6 4M11.5 17.5l-1.6 4M15.5 17.5l-1.6 4"/>',
 cloud+star(8.5,19.5)+star(15,19.5),'<path d="M2.5 6.5h9a2 2 0 1 0-2-2.6M2.5 10.5h14"/>'+star(7,16)+star(13,19)+star(18,15)
].concat([horizon+'<path d="M7 18a5 5 0 0 1 10 0M12 5v5M9.6 7.4 12 5l2.4 2.4"/>',sun(12,12,4),horizon+'<path d="M7 18a5 5 0 0 1 10 0M12 5v5M9.6 7.6 12 10l2.4-2.4"/>','<path d="M19 14.5A7.6 7.6 0 0 1 9.5 5a7.6 7.6 0 1 0 9.5 9.5z"/>'])
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[i]+'</svg>'

export function moods(user,changed){
 let w=Number.isInteger(user.weather)&&weather[user.weather]?user.weather:0,time=Math.max(0,times.indexOf(user.time)),timer
 const bar=document.createElement('div');bar.id='sky';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Weather and time of day')
 const chip=(kind,i,name,key)=>`<button data-${kind}="${i}" title="${name}">${icon(kind==='time'?i+8:i)}<span>${name}</span>${key?`<kbd>${key}</kbd>`:''}</button>`
 bar.innerHTML='<div>'+order.map((k,i)=>chip('weather',k,weather[k],i+1)).join('')+'</div><div>'+times.map((n,i)=>chip('time',i,n)).join('')+'<small><kbd>T</kbd>weather <kbd>Y</kbd>time</small></div>'
 document.body.append(bar)
 const mark=()=>{for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.weather?+b.dataset.weather===w:+b.dataset.time===time)}
 const show=(seconds=6)=>{bar.hidden=false;clearTimeout(timer);timer=setTimeout(()=>bar.hidden=true,seconds*1000)}
 function set(next,at=time){const was=w;w=next;time=at;user.weather=w;user.time=times[time];mark();changed(was!==w)}
 bar.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.weather)set(+b.dataset.weather);else set(w,+b.dataset.time)
  b.blur();show()
 }
 mark()
 return {
  get w(){return w},get hour(){return hours[times[time]]},get time(){return times[time]},
  get badge(){return icon(w)},get open(){return !bar.hidden},
  show,hide(){bar.hidden=true},set,
  key(code){
   if(code==='KeyT'){set(order[(order.indexOf(w)+1)%order.length]);show();return true}
   if(code==='KeyY'){set(w,(time+1)%times.length);show();return true}
   const n=/^(?:Digit|Numpad)([1-8])$/.exec(code)
   if(n&&!bar.hidden){set(order[n[1]-1]);show();return true}
   return false
  }
 }
}
