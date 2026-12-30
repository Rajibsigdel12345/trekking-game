import * as T from 'three'
let audio,wind,steps,beat=0
export function soundOn(){
 if(audio||!window.AudioContext)return
 audio=new AudioContext()
 const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function noise(freq){
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
  src.buffer=buffer;src.loop=true;filter.frequency.value=freq;gain.gain.value=0
  src.connect(filter).connect(gain).connect(audio.destination);src.start()
  return gain.gain
 }
 wind=noise(530);steps=noise(1150)
}
export function ambience(scene){
 const points=new Float32Array(1300*3)
 for(let i=0;i<points.length;i++)points[i]=Math.random()*32-16
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(points,3))
 const rain=new T.Points(geo,new T.PointsMaterial({size:.065,color:0xffffff,transparent:true,opacity:.73}))
 scene.add(rain)
 return (p,hero,air,stride,paused)=>{
  rain.visible=air.w>=4
  if(rain.visible){
   rain.position.copy(hero)
   rain.material.size=air.w>5?.085:.035
   for(let i=1;i<points.length;i+=3)points[i]=16-((i*73.21+p.time*(air.w>5?3:13))%32)
   geo.attributes.position.needsUpdate=true
  }
  if(!audio)return
  const t=audio.currentTime
  wind.setTargetAtTime(paused?0:.035+air.w*.018+Math.max(0,1-Math.abs(p.s-276)/36)*.22,t,.25)
  if(Math.floor(stride/Math.PI)!==beat&&!paused){
   beat=Math.floor(stride/Math.PI)
   steps.setValueAtTime(.21,t);steps.exponentialRampToValueAtTime(.0001,t+.14)
  }
 }
}

