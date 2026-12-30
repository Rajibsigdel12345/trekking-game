// Procedural travel sounds. Only the continuous layers run between contacts.
export function travelAudio(ctx,buffer){
 const bus=ctx.createGain()
 bus.gain.value=0
 bus.connect(ctx.destination)
 function layer(source,freq){
  const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  filter.frequency.value=freq
  gain.gain.value=0
  source.connect(filter).connect(gain).connect(bus)
  source.start()
  return {level:gain.gain,cutoff:filter.frequency}
 }
 function noise(freq){
  const src=ctx.createBufferSource()
  src.buffer=buffer
  src.loop=true
  return layer(src,freq)
 }
 const grit=noise(1700),exhaust=noise(300)
 // Unequal harmonics give the single-cylinder engine a pulsing exhaust.
 const motor=ctx.createOscillator()
 const harmonics=new Float32Array([0,.3,.86,.5,.74,.33,.24,.32,.15,.11,.19,.08,.05])
 motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics))
 motor.frequency.value=19
 const engine=layer(motor,360)
 function hit(t,hz,level,duration,rough=false){
  const gain=ctx.createGain()
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(level,t+.003)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  gain.connect(bus)
  const src=rough?ctx.createBufferSource():ctx.createOscillator()
  if(rough){
   const filter=ctx.createBiquadFilter()
   filter.type='bandpass'
   filter.frequency.value=hz
   src.buffer=buffer
   src.connect(filter).connect(gain)
   src.start(t,Math.random()*2)
  }else{
   src.frequency.setValueAtTime(hz,t)
   src.frequency.exponentialRampToValueAtTime(hz*.55,t+duration)
   src.connect(gain)
   src.start(t)
  }
  src.stop(t+duration)
 }
 let previous=-1,contact=0
 return (mode,phase,speed,paused)=>{
  const t=ctx.currentTime
  const bike=mode===2,dirt=mode===3,rolling=(bike||dirt)&&speed>0
  const rpm=Math.min(1,speed/14)
  bus.gain.setTargetAtTime(paused?0:.8,t,.015)
  grit.level.setTargetAtTime(rolling?.042+.084*rpm:0,t,.045)
  grit.cutoff.setTargetAtTime(900+1700*rpm,t,.08)
  engine.level.setTargetAtTime(dirt?.079+.075*rpm:0,t,.04)
  exhaust.level.setTargetAtTime(dirt?.1+.22*rpm:0,t,.055)
  motor.frequency.setTargetAtTime(19+52*rpm,t,.115)
  engine.cutoff.setTargetAtTime(260+720*rpm,t,.11)
  const beat=Math.floor(phase)
  if(!paused&&mode===previous&&beat!==contact&&speed>0){
   const pitch=.92+Math.random()*.16
   if(mode===0){
    hit(t,118*pitch,.077,.088)
    hit(t,1150*pitch,.24,.15,true)
   }else if(mode===1){
    hit(t,155*pitch,.19,.12)
    hit(t,655*pitch,.24,.063,true)
    hit(t+.045,310*pitch,.082,.066)
    hit(t+.046,1600*pitch,.13,.065,true)
   }else if(bike){
    hit(t,3100*pitch,.063,.03,true)
    hit(t,1840*pitch,.014,.021)
   }
  }
  contact=beat
  previous=mode
 }
}
