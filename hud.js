import {mapped} from './mapped.js'
import {landmarks} from './landmarks.js'
﻿import {kit,user,route,stops,trail,camps,coordinates,aim,point} from './game.js'
import {rank,levels} from './campaign.js'
import {treks} from './treks.js'
const el=id=>document.getElementById(id)
const meters=[
 ['♥','Health','#ff4941'],['ϟ','Stamina','#ffad29'],['♨','Hunger','#8bd950'],
 ['◉','Hydration','#18c5ff'],['♧','Warmth','#86e6ff'],['☾','Fatigue','#b176ff']
]
el('stats').innerHTML=meters.map(([icon,label,color])=>'<div style="--tone:'+color+'"><i>'+icon+'</i>'+label+'<progress aria-label="'+label+'" max="100"></progress></div>').join('')
const bars=document.querySelectorAll('#stats progress')
const m=el('radar').getContext('2d')
export function hud(p,c,energy,yaw){
 const values=[c.health,energy,100-c.food,c.water,100-c.cold,c.fatigue]
 bars.forEach((bar,i)=>bar.value=values[i])
 const level=rank(user),next=levels[level+1]
 el('level').innerHTML='<b>Lv. '+(level+1)+'</b> &nbsp; '+user.xp+(next?' / '+next:'')+' XP'
 el('xp').value=next?(user.xp-levels[level])/(next-levels[level]):1
 const x=n=>140+(n-p.x)*2,y=n=>140-(n-p.s)*2
 m.fillStyle='#202e32';m.fillRect(0,0,280,280)
 m.strokeStyle='#ffffff14';m.lineWidth=1
 for(let i=0;i<280;i+=40){
  m.beginPath();m.moveTo(i,0);m.lineTo(i,280);m.moveTo(0,i);m.lineTo(280,i);m.stroke()
 }
 m.beginPath()
 for(const t of trail)m.lineTo(x(t.x),y(t.s))
 if(kit?.side)kit.side.forEach((t,i)=>i?m.lineTo(x(t.x),y(t.s)):m.moveTo(x(t.x),y(t.s)))
 m.strokeStyle='#12191b';m.lineWidth=9;m.stroke()
 m.strokeStyle='#ffe593';m.lineWidth=4;m.stroke()
 if(!p.visiting&&p.next<stops.length){
  m.save();m.translate(140,140);m.rotate(aim(p,stops[p.next]))
  m.beginPath();m.moveTo(-9,-106);m.lineTo(0,-117);m.lineTo(9,-106)
  m.strokeStyle='#5effbd';m.lineWidth=5;m.stroke();m.restore()
 }
 stops.forEach((t,i)=>{
  m.fillStyle=i<p.next?'#29ce8a':'#ffbb14';m.beginPath();m.arc(x(t.x),y(t.s),9,0,7);m.fill()
 })
 m.save();m.translate(140,140);m.rotate(yaw)
 m.beginPath();m.moveTo(0,-18);m.lineTo(-12,12);m.lineTo(0,7);m.lineTo(12,12);m.closePath()
 m.strokeStyle='#101724';m.lineWidth=5;m.stroke();m.fillStyle='#ffc41e';m.fill();m.restore()
}
// Kit trails run nearly straight, so their map is the kit's height profile.
function profileMap(p){
 const last=route.distanceMeters,hs=trail.map(t=>t.h),low=Math.min(...hs),high=Math.max(...hs)
 const x=at=>30+at/last*392,y=h=>250-(h-low)/(high-low)*118
 const line=trail.filter(t=>t.at<=last).map(t=>x(t.at).toFixed(1)+','+y(t.h).toFixed(1)).join(' ')
 // Names stand above the line; where two would touch, the second hangs below it.
 const room=[-99,-99]
 const marks=camps.map((t,i)=>{
  const color=i<=p.next?'#65e5ba':'#ffd47e',h=point(t.at).h,lane=x(t.at)*.788+y(h)*.616,under=lane-room[0]<14&&lane-room[1]>=lane-room[0]?1:0;room[under]=lane
  return `<g data-camp="${i}" role="button" tabindex="0" aria-label="Visit ${t.name}"><circle cx="${x(t.at)}" cy="${y(h)}" r="11" fill="transparent"/><circle cx="${x(t.at)}" cy="${y(h)}" r="4" fill="${color}"/>
  <text transform="translate(${x(t.at)+(under?1:3)} ${y(h)+(under?15:-10)}) rotate(-52)" text-anchor="${under?'end':'start'}" fill="${color}">${t.short}</text></g>`
 }).join('')
 return `<b>NEPAL &nbsp; / &nbsp; ${treks[kit.id]?.region??'ANNAPURNA'}</b><br>${Math.round(p.at)} of ${Math.round(last)} m &middot; ${coordinates(p)}
 <svg viewBox="0 40 460 240" style="display:block;width:100%;margin:12px 0;background:#10292c;border-radius:10px;font:12px system-ui" aria-label="Trail height profile">
 <polygon points="30,266 ${line} 422,266" fill="#ffd47e22"/><polyline points="${line}" fill="none" stroke="#ffd47e" stroke-width="2.5" stroke-linejoin="round"/>
 <g fill="#ffffff99" font-size="10"><text x="8" y="56">Highest point ${Math.round(high).toLocaleString('en')} m</text><text x="452" y="275" text-anchor="end">Lowest ${Math.round(low).toLocaleString('en')} m</text></g>
 ${marks}<circle pointer-events="none" cx="${x(Math.min(last,p.at))}" cy="${y(point(p.at).h)}" r="6" fill="#10adff" stroke="white" stroke-width="2"/></svg>
 Select a stop to explore it. Your trek stays paused. Blue marks your position.<br><small>Shortened trail &middot; Approximate altitudes &middot; For play only</small>`
}
export function atlasMap(p){
 if(kit)return profileMap(p)
 const x=t=>42+t.x*.103,y=t=>355-t.s*.103
 const line=trail.map(t=>x(t).toFixed(1)+','+y(t).toFixed(1)).join(' ')
 const labels=camps.map((t,i)=>{
  const left=i===camps.length-1
  const color=i<=p.next?'#65e5ba':'#ffd47e'
  const tx=left?x(t)-10:x(t)+11
  const label=i===camps.length-2?'Machhapuchhre<tspan x="'+tx+'" dy="15">Base Camp &middot; '+t.h+' m</tspan>':t.name+' &middot; '+t.h+' m'
  return `<g data-camp="${i}" role="button" tabindex="0" aria-label="Visit ${t.name}"><circle cx="${x(t)}" cy="${y(t)}" r="11" fill="transparent"/><circle cx="${x(t)}" cy="${y(t)}" r="4" fill="${color}"/>
  <text x="${tx}" y="${y(t)+4}" text-anchor="${left?'end':'start'}" fill="${color}">${label}</text></g>`
 }).join('')
 const progress=((p.at-camps[0].at)/1000).toFixed(1)
 return `<b>NEPAL &nbsp; / &nbsp; ANNAPURNA SANCTUARY</b><br>${progress} of ${(route.distanceMeters/1000).toFixed(1)} km &middot; ${coordinates(p)}
 <svg viewBox="0 0 460 432" style="display:block;width:100%;margin:12px 0;background:#10292c;border-radius:10px;font:12px system-ui" aria-label="Annapurna trek map">
 <defs><pattern id="km" width="25.75" height="25.75" patternUnits="userSpaceOnUse"><path d="M0 26V0H26" stroke="white" opacity=".08" fill="none"/></pattern></defs>
 <rect width="100%" height="100%" fill="url(#km)"/>
 <path d="M423 54V22l-6 12m6-12 6 12M350 356h51.5" stroke="white" stroke-width="2" fill="none"/>
 <text x="418" y="17" fill="white">N</text><text x="362" y="348" fill="white">2 km</text>
 <polyline points="${line}" fill="none" stroke="#ffd47e" stroke-width="2.5" stroke-linejoin="round"/>
 ${landmarks.map(([at],i)=>{
  const t=i===4?mapped.sites[5375601203]:point(at)
  return '<g transform="translate('+x(t)+' '+y(t)+')"><circle r="8" fill="#fff3cb"/><text text-anchor="middle" y="4" fill="#183934">'+(i+1)+'</text></g>'
 }).join('')}
 ${labels}<circle pointer-events="none" cx="${x(p)}" cy="${y(p)}" r="6" fill="#10adff" stroke="white" stroke-width="2"/></svg>
 <small>${landmarks.map(([,name,extra],i)=>(i+1)+' '+name+(extra?' / '+extra:'')).join(' &middot; ')}</small><br>
 Select a camp name or marker to explore it. Your trek stays paused. Blue marks your position.<br>
 <small>1:4 game scale &middot; Approximate elevations &middot; For play only<br>
 <a style="color:inherit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">&copy; OpenStreetMap contributors &middot; ODbL</a>
 &middot; <a style="color:inherit" href="/credits.txt" target="_blank" rel="noopener">Copernicus DEM &middot; Credits</a></small>`
}
