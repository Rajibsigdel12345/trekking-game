// The sounds of the land itself: birds, cicadas and prayer flags, as recordings made in the Himalaya (public/credits.txt).
// mix() says how loud everything is from height, weather, time and place; recordings() plays the loops.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const ramp=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
// Middles of all strings of prayer flags of this trek, as [x, s].
export const strung=[]
// 1 under the flags, 0 from twenty metres away.
export function flagsNear(x,s){
 let d=20
 for(const q of strung)d=Math.min(d,Math.hypot(q[0]-x,q[1]-s))
 return (1-d/20)**1.4
}
// How hard the wind blows in each weather: clear, cloudy, fog, strong wind, rain, heavy rain, snow, blizzard.
const gusts=[.25,.4,.12,1,.45,.6,.3,1]
// high: metres above the sea. woods: 0 to 1. near: how close the prayer flags are.
export function mix({high,w=0,hour=8,woods=0,near=0}){
 const night=hour>18||hour<6,evening=!night&&hour>15.5,wet=w>3,gust=gusts[w]
 return {
  // Above the trees nothing stops the wind.
  wind:(1+1.3*ramp(2600,5000,high))*(1-.35*woods),
  birds:night||wet?0:(.3+.7*woods)*(1-ramp(3200,4300,high))*(evening?.55:1)*(w===3?.35:w===2?.5:1),
  cicadas:wet?0:(1-ramp(1900,2700,high))*(.4+.6*woods)*(night?1:evening?.8:.3)*(w===3?.4:1),
  flags:near*(.15+.85*gust)
 }
}
// A quarter of a second of each loop stands before and after it, because mp3 files start a little late.
const edge=.25,loud={birds:.34,cicadas:.16,flags:.5}
export function recordings(ctx,ears,get=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url+' '+r.status);return r.arrayBuffer()})){
 const loops={}
 function begin(name){
  const gain=ctx.createGain(),loop=loops[name]={level:gain.gain,on:false};gain.gain.value=0;gain.connect(ears)
  get('/sound/'+name+'.mp3').then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.loopStart=edge;src.loopEnd=buffer.duration-edge
   src.connect(gain);src.start(0,edge+Math.random()*(buffer.duration-2*edge));loop.on=true
  }).catch(error=>console.warn('No recording of '+name+':',error))
 }
 return {
  // Each recording is fetched when it is heard for the first time.
  step(levels,paused){
   for(const name in loud){
    const want=paused?0:levels[name]
    if(want>.02&&!loops[name])begin(name)
    loops[name]?.level.setTargetAtTime(want*loud[name],ctx.currentTime,name==='flags'?.35:1.1)
   }
  },
  playing:name=>!!loops[name]?.on
 }
}
