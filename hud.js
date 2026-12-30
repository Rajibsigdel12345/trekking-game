import {user,route,stops,path,clamp} from './game.js'
import {rank,levels} from './campaign.js'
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
 for(let s=Math.floor(p.s/4)*4-76;s<=p.s+76;s+=4){
  for(let a=-88;a<112;a+=4){
   const v=Math.cos(s*.21+a*.12)+Math.sin(a*.2-s*.09)+Math.sin(a*s*.012)*.3
   m.fillStyle=['#223032','#354038','#495443','#636548','#777251'][clamp(Math.floor(v+2.5),0,4)]
   m.fillRect(x(a),y(s),8.3,8.3)
  }
 }
 m.fillStyle='#4b899c';m.fillRect(0,y(286),280,40)
 for(let b=0;b<2;b++){
  m.beginPath()
  for(let s=Math.max(0,p.s-75);s<=Math.min(route.distanceMeters,p.s+75);s++)m.lineTo(x(path(s,b)),y(s))
  m.strokeStyle='#1a1b20';m.lineWidth=9;m.stroke()
  m.strokeStyle=b?'#ffe593':'#fff';m.lineWidth=4;m.stroke()
 }
 stops.forEach((t,i)=>{
  m.fillStyle=i<p.next?'#29ce8a':'#ffbb14';m.beginPath();m.arc(x(path(t.at)),y(t.at),9,0,7);m.fill()
 })
 m.save();m.translate(140,140);m.rotate(yaw)
 m.beginPath();m.moveTo(0,-18);m.lineTo(-12,12);m.lineTo(0,7);m.lineTo(12,12);m.closePath()
 m.strokeStyle='#101724';m.lineWidth=5;m.stroke();m.fillStyle='#ffc41e';m.fill();m.restore()
}
