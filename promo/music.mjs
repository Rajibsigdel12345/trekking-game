// The trailer's music, made here from nothing: drums, a drone, a flute line on a five-note scale and wind.
//   node promo/music.mjs <seconds> <out.wav>      (Chrome does the mixing, no sound files are used)
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {beat,bars} from './plan.mjs'
const [,,seconds,out]=process.argv,browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage()
const wav=await page.evaluate(async([seconds,beat,bars])=>{
 const rate=48000,ac=new OfflineAudioContext(2,Math.ceil(seconds*rate),rate),master=ac.createGain(),press=ac.createDynamicsCompressor()
 press.threshold.value=-15;press.ratio.value=3.2;press.attack.value=.004;press.release.value=.18;master.gain.value=.9;master.connect(press).connect(ac.destination)
 const rnd=(s=>()=>(s=s*16807%2147483647)/2147483647)(4711)
 const noise=ac.createBuffer(1,rate*4,rate);{const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}
 // A wide valley: echo made of fading noise.
 const hall=ac.createConvolver(),ir=ac.createBuffer(2,rate*3.4,rate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let q=0;for(let i=0;i<d.length;i++){const k=i/d.length;q+=((rnd()*2-1)-q)*(.75-.6*k);d[i]=q*(1-k)**3.2*(i<900?i/900:1)}}
 hall.buffer=ir;const wet=ac.createGain();wet.gain.value=.55;hall.connect(wet).connect(master)
 const out=(node,dry=1,echo=.3,pan=0)=>{const p=ac.createStereoPanner();p.pan.value=pan;node.connect(p);const a=ac.createGain(),b=ac.createGain();a.gain.value=dry;b.gain.value=echo;p.connect(a).connect(master);p.connect(b).connect(hall)}
 const env=(g,t,points)=>{g.gain.setValueAtTime(0,t);for(const [at,v] of points)g.gain.linearRampToValueAtTime(v,t+at)}
 const hum=(t,f,type='sine')=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);return o}
 const hiss=(t,long,type,f,q=1)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=noise;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);b.Q.value=q;s.connect(b);s.start(t,rnd()*3);s.stop(t+long);return b}
 // Big frame drum
 const boom=(t,loud=1,f=52)=>{const g=ac.createGain(),o=hum(t,f*2.6);o.frequency.exponentialRampToValueAtTime(f,t+.09);o.frequency.exponentialRampToValueAtTime(f*.8,t+.9);env(g,t,[[.004,loud],[.12,loud*.62],[1.1,0]]);o.connect(g);o.start(t);o.stop(t+1.2);out(g,.95,.35)
  const n=hiss(t,.2,'lowpass',900),h=ac.createGain();env(h,t,[[.002,loud*.5],[.07,0]]);n.connect(h);out(h,.7,.3)}
 // Madal: a small two-headed hand drum
 const tap=(t,high,loud=.4,pan=0)=>{const g=ac.createGain(),o=hum(t,high?430:205);o.frequency.exponentialRampToValueAtTime(high?355:138,t+.05);env(g,t,[[.002,loud],[high?.09:.2,loud*.22],[high?.2:.42,0]]);o.connect(g);o.start(t);o.stop(t+.5);out(g,.8,.16,pan)
  const n=hiss(t,.05,'bandpass',high?2600:1200,.8),h=ac.createGain();env(h,t,[[.001,loud*.45],[.03,0]]);n.connect(h);out(h,.7,.1,pan)}
 const shaker=(t,loud)=>{const n=hiss(t,.09,'highpass',6500),g=ac.createGain();env(g,t,[[.012,loud],[.07,0]]);n.connect(g);out(g,.6,.06,.35)}
 // Warm strings: a few saws, slightly apart, behind a filter that opens
 const pad=(t,long,notes,loud,open)=>{const g=ac.createGain(),b=ac.createBiquadFilter();b.type='lowpass';b.frequency.setValueAtTime(260,t);b.frequency.linearRampToValueAtTime(open,t+long*.8);b.Q.value=.5;env(g,t,[[long*.22,loud],[long*.82,loud*.9],[long+.5,0]])
  for(const f of notes)for(const d of [-6,0,7]){const o=hum(t,f,'sawtooth');o.detune.value=d;const q=ac.createGain();q.gain.value=.16;o.connect(q).connect(b);o.start(t);o.stop(t+long+.6)}b.connect(g);out(g,.7,.5)}
 // Bansuri: a bamboo flute, breath and a slow vibrato, sliding a little into each note
 const flute=(t,long,f,loud=.2,from)=>{const g=ac.createGain(),o=hum(t,from??f*.97),o2=hum(t,(from??f*.97)*2),v=hum(t,5.1),vg=ac.createGain(),q=ac.createGain();q.gain.value=.16
  for(const [w,k] of [[o,1],[o2,2]])w.frequency.exponentialRampToValueAtTime(f*k,t+.085)
  vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.0085,t+Math.min(.6,long*.7));v.connect(vg);vg.connect(o.frequency);env(g,t,[[.07,loud],[long*.35,loud*.78],[long*.85,loud*.7],[long+.12,0]])
  o.connect(g);o2.connect(q).connect(g);for(const w of [o,o2,v]){w.start(t);w.stop(t+long+.2)}
  const n=hiss(t,long+.2,'bandpass',f*2,3),h=ac.createGain();env(h,t,[[.05,loud*.22],[long*.5,loud*.08],[long,0]]);n.connect(h).connect(g);out(g,.62,.75,-.12)}
 const rise=(t,long,loud)=>{const n=hiss(t,long,'bandpass',300,.8),g=ac.createGain();n.frequency.exponentialRampToValueAtTime(5200,t+long);env(g,t,[[long*.96,loud],[long,0]]);n.connect(g);out(g,.6,.5)}
 const whoosh=(t,loud)=>{const n=hiss(t-.28,.75,'bandpass',500,.7),g=ac.createGain();n.frequency.exponentialRampToValueAtTime(2600,t);n.frequency.exponentialRampToValueAtTime(420,t+.45);env(g,Math.max(0,t-.28),[[.28,loud],[.72,0]]);n.connect(g);out(g,.5,.4)}
 // Wind all the way through
 {const w=hiss(0,seconds,'bandpass',420,.6),g=ac.createGain();for(let t=0;t<seconds;t+=1.7)w.frequency.linearRampToValueAtTime(300+rnd()*420,t);g.gain.setValueAtTime(.13,0);g.gain.linearRampToValueAtTime(.05,beat*8);g.gain.setValueAtTime(.05,seconds-2);g.gain.linearRampToValueAtTime(0,seconds);w.connect(g);out(g,.5,.2)}
 const D=146.83,scale=[1,9/8,5/4,3/2,5/3,2,9/4,5/2,3],note=i=>D*2*scale[i]
 const chords={D:[73.42,110,146.83,220],G:[98,146.83,196,246.94],Bm:[61.74,123.47,146.83,185],A:[55,110,164.81,220]}
 for(const b of bars){
  const t=b.at*beat,long=b.beats*beat
  if(b.chord)pad(t,long,chords[b.chord],b.pad??.3,b.open??1400)
  if(b.boom)for(const x of b.boom)boom(t+x*beat,b.loud??.9)
  if(b.groove)for(let x=0;x<b.beats*4;x++){const s=t+x*beat/4,k=x%16;if([0,6,10].includes(k))tap(s,false,.42*b.groove,-.2);if([3,4,8,12,14,15].includes(k))tap(s,true,(k===4||k===12?.4:.2)*b.groove,.22);if(x%2===0)shaker(s,(k%4===2?.13:.07)*b.groove)}
  for(const [x,l,i,from] of b.flute??[])flute(t+x*beat,l*beat,note(i),b.breath??.21,from===undefined?undefined:note(from))
  if(b.rise)rise(t+long-b.rise*beat,b.rise*beat,.32)
  for(const x of b.whoosh??[])whoosh(t+x*beat,.16)
 }
 const sound=await ac.startRendering(),L=sound.getChannelData(0),R=sound.getChannelData(1);let top=0;for(let i=0;i<L.length;i++)top=Math.max(top,Math.abs(L[i]),Math.abs(R[i]))
 const n=L.length,bytes=new DataView(new ArrayBuffer(44+n*4)),put=(o,s)=>[...s].forEach((c,i)=>bytes.setUint8(o+i,c.charCodeAt(0)))
 put(0,'RIFF');bytes.setUint32(4,36+n*4,true);put(8,'WAVEfmt ');bytes.setUint32(16,16,true);bytes.setUint16(20,1,true);bytes.setUint16(22,2,true);bytes.setUint32(24,rate,true);bytes.setUint32(28,rate*4,true);bytes.setUint16(32,4,true);bytes.setUint16(34,16,true);put(36,'data');bytes.setUint32(40,n*4,true)
 const k=.89/top;for(let i=0;i<n;i++){bytes.setInt16(44+i*4,L[i]*k*32767,true);bytes.setInt16(46+i*4,R[i]*k*32767,true)}
 const b=new Uint8Array(bytes.buffer);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)
},[+seconds,beat,bars])
await writeFile(out,Buffer.from(wav,'base64'));await browser.close();console.log('music',seconds+' s ->',out)
