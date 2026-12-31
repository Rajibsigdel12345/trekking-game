import {murmur} from './speech.js'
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
  return {level:gain.gain,cutoff:filter.frequency,filter}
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
 // The freewheel: a click for every pawl, as sharp pulses.
 const clicks=ctx.createOscillator(),teeth=new Float32Array(48).fill(.06);teeth[0]=0
 clicks.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(48),teeth));clicks.frequency.value=20
 const freewheel=layer(clicks,3300);freewheel.filter.type='bandpass';freewheel.filter.Q.value=1.1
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
 // A voice made of two throats and breath through a mouth shape.
 function voice(t,notes,length,level,{mouth=[700,1500],breath=.35,wave='sawtooth',pan=0}={}){
  const out=ctx.createGain(),side=ctx.createStereoPanner();side.pan.value=pan;out.gain.value=1;out.connect(side).connect(ctx.destination)
  const shape=ctx.createGain();shape.gain.setValueAtTime(.0001,t);shape.gain.exponentialRampToValueAtTime(level,t+length*.14);shape.gain.setValueAtTime(level,t+length*.35);shape.gain.exponentialRampToValueAtTime(.0001,t+length)
  for(const f of mouth){const b=ctx.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=wave==='sine'?.3:2.2;shape.connect(b).connect(out)}
  for(const d of [1,1.013]){const o=ctx.createOscillator();o.type=wave;notes.forEach(([k,hz],i)=>i?o.frequency.exponentialRampToValueAtTime(hz*d,t+k*length):o.frequency.setValueAtTime(hz*d,t));o.connect(shape);o.start(t);o.stop(t+length)}
  if(breath){const n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=buffer;g.gain.value=breath;n.connect(g).connect(shape);n.start(t,Math.random()*2);n.stop(t+length)}
 }
 // Air through the mouth: a rush of noise that slides from one pitch to another.
 function gasp(t,from,to,length,level,q=.9){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=buffer;f.type='bandpass';f.Q.value=q
  f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+length)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+length*.35);g.gain.exponentialRampToValueAtTime(.0001,t+length)
  n.connect(f).connect(g).connect(ctx.destination);n.start(t,Math.random()*2);n.stop(t+length)
 }
 const cues={
  // Somebody speaks, in syllables made here. Returns how to stop them.
  speak:({text,...voice})=>murmur(ctx,buffer,text,voice),
  // The trekker's own breath: in through the nose, out through the mouth. effort 0 to 1.
  breathOut({effort=0}){const t=ctx.currentTime,level=.008+.13*effort*effort;gasp(t,900+300*effort,520,.62-.28*effort,level);gasp(t+.02,2100,1500,.42-.18*effort,level*.35)},
  breathIn({effort=0}){const t=ctx.currentTime;gasp(t,1250,2100+500*effort,.55-.25*effort,.006+.07*effort*effort,1.3)},
  // A short push of the voice on a high step.
  effort(){const t=ctx.currentTime,k=.94+Math.random()*.14;voice(t,[[0,128*k],[.3,146*k],[1,98*k]],.17,.13,{mouth:[480,1050],breath:.5});gasp(t+.13,900,560,.3,.05)},
  // Sitting down, or the last swallow: a long, contented breath.
  sigh(){const t=ctx.currentTime+.55;gasp(t,1500,1900,.5,.035,1.2);voice(t+.6,[[0,150],[.25,138],[1,92]],.85,.06,{mouth:[680,1180],breath:.9});gasp(t+.6,1000,480,1.1,.07)},
  ahh(){const t=ctx.currentTime+3.35;voice(t,[[0,168],[.2,160],[1,112]],.55,.075,{mouth:[760,1250],breath:.7});gasp(t+.05,1300,650,.7,.05)},
  // Cold: a trembling voice, and teeth that chatter.
  shiver(){const t=ctx.currentTime;for(let i=0;i<9;i++)voice(t+i*.075,[[0,150-i*3],[1,138-i*3]],.062,.06*(1-i*.07),{mouth:[380,1150],breath:.8});for(let i=0;i<11;i++)hit(t+.95+i*(.062+Math.random()*.012),2500+Math.random()*500,.05,.022,true)},
  // Bumped into something.
  oof(){const t=ctx.currentTime;voice(t,[[0,190],[.2,170],[1,88]],.24,.2,{mouth:[420,900],breath:.8});gasp(t+.05,1000,500,.3,.1)},
  // Out of breath: three hard gasps.
  pant(){for(let i=0;i<3;i++){const t=ctx.currentTime+i*.72;gasp(t,1300,2500,.3,.075,1.2);gasp(t+.33,1100,520,.36,.12)}},
  // A small tune with closed lips, for easy walking.
  hum(){const five=[0,2,4,7,9,12],base=147;let t=ctx.currentTime+.2,i=2;for(let n=0;n<9;n++){const hz=base*2**(five[i]/12),d=[.32,.32,.62][n%3];voice(t,[[0,hz*.985],[.15,hz],[1,hz*(n===8?.97:1)]],d*1.08,.045,{mouth:[260,820],breath:.12,wave:'triangle'});t+=d;i=Math.max(0,Math.min(5,i+[1,1,-1,-2,2,-1,1,-2][n%8]))}},
  // Other people's boots.
  step({far=5,snow=0}){const t=ctx.currentTime,level=1/(1+far/3),k=.9+Math.random()*.2;if(snow>.25)for(let i=0;i<4;i++)hit(t+i*.026,(1500+Math.random()*1900)*k,.075*level,.05,true);else{hit(t,122*k,.05*level,.08);hit(t,1200*k,.15*level,.11,true)}},
  // A deep mountain dog, one to three barks.
  bark({far=3,pan=0,deep=1}){const n=1+Math.floor(Math.random()*3),level=.5/(1+far/7);for(let i=0;i<n;i++){const t=ctx.currentTime+i*(.27+Math.random()*.07),k=deep*(.94+Math.random()*.12);voice(t,[[0,215*k],[.22,345*k],[1,150*k]],.17,level,{mouth:[620*k,1350*k],pan})}},
  whistle(){const t=ctx.currentTime;voice(t,[[0,1500],[.4,2250],[1,2050]],.3,.09,{wave:'sine',mouth:[2000],breath:.05});voice(t+.36,[[0,1650],[.5,2500],[1,1900]],.42,.09,{wave:'sine',mouth:[2100],breath:.05})},
  pet({far=1,pan=0}){const t=ctx.currentTime+.4;voice(t,[[0,640],[.4,980],[1,610]],.34,.035/(1+far/4),{wave:'triangle',mouth:[900],breath:.1,pan})},
  drink(){for(let i=0;i<4;i++){const t=ctx.currentTime+.75+i*.62;hit(t,260+Math.random()*50,.1,.11);hit(t+.03,620,.09,.09,true);hit(t+.09,190,.05,.08)}},
  bird({pan=0}){const t=ctx.currentTime,base=2600+Math.random()*1900,n=2+Math.floor(Math.random()*5);for(let i=0;i<n;i++)voice(t+i*(.11+Math.random()*.05),[[0,base],[.35,base*(1.12+Math.random()*.3)],[1,base*(.82+Math.random()*.2)]],.08+Math.random()*.05,.012+Math.random()*.012,{wave:'sine',mouth:[base],breath:0,pan})},
  thunder(){const t=ctx.currentTime+1+Math.random()*2.4;for(const [d,hz,level,length] of [[0,90,.9,2.6],[.5,60,.8,3.8],[1.3,120,.35,2.4]]){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=buffer;n.loop=true;f.type='lowpass';f.frequency.value=hz;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(level,t+d+.12);g.gain.exponentialRampToValueAtTime(.0001,t+d+length);n.connect(f).connect(g).connect(ctx.destination);n.start(t+d,Math.random());n.stop(t+d+length)}}
 }
 // o: what is underfoot, and how the machine is working.
 const go=(mode,phase,speed,paused,o={})=>{
  const t=ctx.currentTime
  const bike=mode===2,dirt=mode===3,rolling=(bike||dirt)&&speed>0
  const rpm=dirt&&o.rpm!=null?o.rpm:Math.min(1,speed/14),snow=o.snow??0,work=o.power??1
  bus.gain.setTargetAtTime(paused?0:.8,t,.015)
  grit.level.setTargetAtTime(rolling?(.042+.084*Math.min(1,speed/14))*(1+.5*snow):0,t,.045)
  grit.cutoff.setTargetAtTime((900+1700*Math.min(1,speed/14))*(1-.45*snow),t,.08)
  freewheel.level.setTargetAtTime(bike&&speed>.4&&work<.2?.05:0,t,.03)
  freewheel.cutoff.setTargetAtTime(3300,t,.1);clicks.frequency.setTargetAtTime(Math.max(6,speed*11),t,.03)
  engine.level.setTargetAtTime(dirt?.06+.05*rpm+.05*work:0,t,.04)
  exhaust.level.setTargetAtTime(dirt?.08+.13*rpm+.12*work:0,t,.055)
  motor.frequency.setTargetAtTime(19+52*rpm,t,.115)
  engine.cutoff.setTargetAtTime(260+720*rpm,t,.11)
  const beat=Math.floor(phase)
  // Sleeves brush and the pack creaks with the stride.
  if(!paused&&mode===0&&beat!==contact&&speed>0){hit(t+.06,5200+Math.random()*1500,.018+.008*Math.min(4,speed),.16,true);if(beat%4===0)hit(t+.1,(430+Math.random()*120),.022,.09)}
  if(!paused&&mode===previous&&beat!==contact&&speed>0){
   const pitch=.92+Math.random()*.16
   if(mode===0&&snow>.25){
    // Snow squeaks and packs as the boot goes down.
    hit(t,92*pitch,.05,.1)
    for(let i=0;i<5;i++)hit(t+i*.024+Math.random()*.012,(1500+Math.random()*2100)*pitch,.13*(1-i*.13),.05+Math.random()*.03,true)
   }else if(mode===0){
    hit(t,(o.wood?168:118)*pitch,o.wood?.16:.077,o.wood?.13:.088)
    hit(t,1150*pitch,.24,.15,true)
    if(o.wet>.4)hit(t+.02,2600*pitch,.13*o.wet,.12,true)
   }else if(mode===1){
    hit(t,155*pitch,.19,.12)
    hit(t,655*pitch,.24,.063,true)
    hit(t+.045,310*pitch,.082,.066)
    hit(t+.046,1600*pitch,.13,.065,true)
   }else if(bike&&work>.2){
    hit(t,3100*pitch,.063,.03,true)
    hit(t,1840*pitch,.014,.021)
   }
  }
  contact=beat
  previous=mode
 }
 go.cue=(name,o={})=>cues[name]?.(o)
 return go
}
