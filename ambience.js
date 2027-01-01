import {travelAudio} from './travel-audio.js'
import * as T from 'three'
import {particles} from './particles.js'
import {mix,recordings} from './nature.js'
let audio,wind,breeze,river,travel,shower,device,land
// Everything that can be heard goes through one gain, so that one switch silences all of it.
let ears=null,wanted=1
export function loudness(k){
 wanted=k
 if(ears)ears.gain.setTargetAtTime(k,audio.currentTime,.05)
}
// Opening the sound device takes a moment, so do it while loading. It stays silent until a key or touch.
export function soundReady(){if(window.AudioContext)device??=new AudioContext()}
export function soundOn(){
 if(!window.AudioContext)return
 if(audio){
  if(audio.state==='suspended')audio.resume()
  return
 }
 soundReady()
 audio=device
 if(audio.state==='suspended')audio.resume()
 ears=audio.createGain();ears.gain.value=wanted;ears.connect(audio.destination)
 const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function noise(freq,offset=0){
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
  src.buffer=buffer;src.loop=true;filter.frequency.value=freq;gain.gain.value=0
  const pan=audio.createStereoPanner()
  src.connect(filter).connect(gain).connect(pan).connect(ears)
  src.start(0,offset)
  return {level:gain.gain,cutoff:filter.frequency,pan:pan.pan}
 }
 wind=noise(530)
 breeze=noise(1050,1.37)
 river=noise(900,.7)
 shower=noise(5200,2.1)
 travel=travelAudio(audio,buffer,ears)
 land=recordings(audio,ears)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)audio.suspend()
  else audio.resume()
 })
}
export function ambience(scene,floor){
 const motes=particles(scene,floor)
 let then=0,call=0,storm=0
 const run=(p,hero,air,phase,paused,mode=0,speed=0,water=0,eye=null,o={})=>{
  // Rain, snow and puffs keep moving behind a menu.
  const now=performance.now()/1000,dt=then?now-then:0;then=now
  run.flash=Math.max(0,run.flash-dt*2.2)
  motes.step(dt,air,eye??hero,scene.fog.color)
  if(!audio)return
  const t=audio.currentTime
  // Overlapping swells keep the breeze moving even when the trekker stops.
  const swell=.5+.29*Math.sin(t*.81)+.15*Math.sin(t*1.39+.7)+.06*Math.sin(t*2.53)
  const exposure=T.MathUtils.smoothstep(hero.y,75,230),here=mix({high:o.high??2000,w:air.w,hour:o.hour,woods:o.woods,near:o.flags})
  wind.level.setTargetAtTime(paused?0:(.027+air.w*.018)*here.wind,t,.25)
  river.level.setTargetAtTime(paused?0:water*.5,t,.8)
  breeze.level.setTargetAtTime(paused?0:(.012+.05*swell)*(1+.45*exposure),t,.23)
  breeze.cutoff.setTargetAtTime(720+930*swell+250*exposure,t,.36)
  breeze.pan.setTargetAtTime(.38*Math.sin(.41*t)+.14*Math.sin(.73*t),t,.4)
  shower.level.setTargetAtTime(paused?0:air.w===5?.085:air.w===4?.045:0,t,.6)
  travel(mode,phase,speed,paused,o)
  // Switched off, nothing is fetched either.
  land.step(here,paused||!wanted)
  // Birds call in the woods on dry days; thunder follows heavy rain.
  if(!paused&&t>call){
   if(call&&!air.night&&air.w<4&&o.woods>.15&&!land.playing('birds'))travel.cue('bird',{pan:Math.random()*1.6-.8})
   call=t+3+Math.random()*9
  }
  if(!paused&&air.w===5&&t>storm){if(storm){run.flash=1;travel.cue('thunder')}storm=t+14+Math.random()*26}
 }
 run.puff=motes.puff
 // Single sounds: bark, whistle, pet, drink, and the voices of people.
 run.cue=(name,o)=>audio?.state==='running'?travel.cue(name,o):undefined
 run.flash=0
 return run
}

