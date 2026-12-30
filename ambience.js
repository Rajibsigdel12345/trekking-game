import {travelAudio} from './travel-audio.js'
import * as T from 'three'
let audio,wind,breeze,river,travel
export function soundOn(){
 if(!window.AudioContext)return
 if(audio){
  if(audio.state==='suspended')audio.resume()
  return
 }
 audio=new AudioContext()
 const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function noise(freq,offset=0){
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
  src.buffer=buffer;src.loop=true;filter.frequency.value=freq;gain.gain.value=0
  const pan=audio.createStereoPanner()
  src.connect(filter).connect(gain).connect(pan).connect(audio.destination)
  src.start(0,offset)
  return {level:gain.gain,cutoff:filter.frequency,pan:pan.pan}
 }
 wind=noise(530)
 breeze=noise(1050,1.37)
 river=noise(900,.7)
 travel=travelAudio(audio,buffer)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)audio.suspend()
  else audio.resume()
 })
}
export function ambience(scene){
 const points=new Float32Array(1300*3)
 for(let i=0;i<points.length;i++)points[i]=Math.random()*32-16
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(points,3))
 const rain=new T.Points(geo,new T.PointsMaterial({size:.065,color:0xffffff,transparent:true,opacity:.73}))
 scene.add(rain)
 return (p,hero,air,phase,paused,mode=0,speed=0,water=0)=>{
  rain.visible=air.w>=4
  if(rain.visible){
   rain.position.copy(hero)
   rain.material.size=air.w>5?.085:.035
   for(let i=1;i<points.length;i+=3)points[i]=16-((i*73.21+p.time*(air.w>5?3:13))%32)
   geo.attributes.position.needsUpdate=true
  }
  if(!audio)return
  const t=audio.currentTime
  // Overlapping swells keep the breeze moving even when the trekker stops.
  const swell=.5+.29*Math.sin(t*.81)+.15*Math.sin(t*1.39+.7)+.06*Math.sin(t*2.53)
  const exposure=T.MathUtils.smoothstep(hero.y,75,230)
  wind.level.setTargetAtTime(paused?0:.027+air.w*.018,t,.25)
  river.level.setTargetAtTime(paused?0:water*.5,t,.8)
  breeze.level.setTargetAtTime(paused?0:(.012+.05*swell)*(1+.45*exposure),t,.23)
  breeze.cutoff.setTargetAtTime(720+930*swell+250*exposure,t,.36)
  breeze.pan.setTargetAtTime(.38*Math.sin(.41*t)+.14*Math.sin(.73*t),t,.4)
  travel(mode,phase,speed,paused)
 }
}

