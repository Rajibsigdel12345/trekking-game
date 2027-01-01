// The trek passport: a stamp for every trek that was finished, with the day of the first time.
import {treks} from './treks.js'
import {facts} from './facts.js'
const inks={ANNAPURNA:'#ff9d5c',MANANG:'#63c7ff',KHUMBU:'#ffd34d',GORKHA:'#c79bff',DOLPA:'#3fe0cf',RASUWA:'#8fe07a'}
// Treks finished before there was a passport count too, without a day.
export const finished=(user,id)=>!!user.stamps?.[id]||(id==='classic'?user.clears[0]:user.kitClears?.[id])>0
// True the first time.
export function stamp(user,id,day=new Date()){
 user.stamps??={}
 if(user.stamps[id])return false
 user.stamps[id]=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
 return true
}
const goal=id=>treks[id].name.split(' to ').pop().split(',')[0]
const day=s=>new Date(s+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
function picture(user,id,i){
 const t=treks[id],ink=inks[t.region],height=facts[id].high.match(/([\d,]+) m/)[0],when=user.stamps?.[id],turn=[-7,5,-3,8,-5,3,-8,6,-4][i]
 const ring=(r,more='')=>`<circle cx="60" cy="60" r="${r}" fill="none" stroke="currentColor" ${more}/>`
 // Letters round the ring, above and below.
 const arcs=`<path id="up${i}" d="M17 60a43 43 0 0 1 86 0" fill="none"/><path id="low${i}" d="M10.500 60a49.500 49.500 0 0 0 99 0" fill="none"/>`
 const words=(path,text)=>`<text font-size="9.500" font-weight="700" letter-spacing="1.3" text-anchor="middle"><textPath href="#${path}${i}" startOffset="50%">${text}</textPath></text>`
 return finished(user,id)?`<svg viewBox="0 0 120 120" style="color:${ink};transform:rotate(${turn}deg)" aria-hidden="true"><defs>${arcs}</defs>${ring(57,'stroke-width="2.500"')+ring(37,'stroke-width="1.200"')}<g fill="currentColor">${words('up',t.region+' · NEPAL')+words('low',when?day(when).toUpperCase():'FINISHED')}<path d="M33 68 48 49l5 5 10-13 24 27-9-5-6 3-9-12-6 8-5-3-8 6-5-1z"/><text x="60" y="81" font-size="10.500" font-weight="700" text-anchor="middle">${height}</text></g></svg>`
  :`<svg viewBox="0 0 120 120" aria-hidden="true">${ring(56,'stroke-width="1.500" stroke-dasharray="5 6"')}<path d="M33 72 48 53l5 5 10-13 24 27-9-5-6 3-9-12-6 8-5-3-8 6-5-1z" fill="currentColor" opacity=".35"/></svg>`
}
export const count=user=>Object.keys(treks).filter(id=>finished(user,id)).length
export const pages=user=>'<span class="passport">'+Object.keys(treks).map((id,i)=>{
 const done=finished(user,id)
 return `<span class="${done?'got':'not'}">${picture(user,id,i)}<b>${goal(id)}</b><span>${done?'from '+treks[id].name.split(' to ')[0]:'from '+treks[id].name.split(' to ')[0]+', not yet walked'}</span></span>`
}).join('')+'</span>'
