// Counting, without knowing anybody: which trek is started and finished, which stops are reached, and whether on a
// phone or a computer. No cookie, no name, no place in the world, nothing that follows a person from visit to visit.
// It is off until the site is built with the address of a counter, VITE_COUNT_URL=https://NAME.goatcounter.com/count
// (GoatCounter's own address for this; it is described at https://www.goatcounter.com/help/pixel).
import {hand} from './screen.js'
const to=import.meta.env?.VITE_COUNT_URL
// Browsers can say that their owner does not want to be counted.
const unwanted=()=>navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true
export const counting=()=>!!to&&!unwanted()
const plain=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const said=new Set()
// Each thing counts once for each time the game is opened.
export function count(allowed,...what){
 const name=what.map(plain).join('/')
 if(!allowed||!counting()||said.has(name))return false
 said.add(name)
 const q=new URLSearchParams({p:name+'/'+(hand?'phone':'computer'),e:'true',rnd:Math.random().toString(36).slice(2)})
 fetch(to+'?'+q,{mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{})
 return true
}
