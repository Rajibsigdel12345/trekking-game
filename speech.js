// Nepali speech with subtitles. The browser's own Nepali voice speaks when there is one (or a
// Hindi one, which reads the same letters). Otherwise the game sings the syllables itself.
const vowels={'अ':[640,1240,.085],'आ':[780,1260,.125],'इ':[330,2200,.08],'ई':[300,2280,.12],'उ':[350,850,.08],'ऊ':[330,800,.12],'ए':[440,2000,.115],'ऐ':[580,1750,.13],'ओ':[460,900,.115],'औ':[600,1000,.13],'ऋ':[380,1700,.09]}
const signs={'ा':'आ','ि':'इ','ी':'ई','ु':'उ','ू':'ऊ','े':'ए','ै':'ऐ','ो':'ओ','ौ':'औ','ृ':'ऋ'}
// Where in the mouth a consonant bursts or hisses, and whether the voice goes on through it.
const stops={'क':1700,'ख':1700,'ग':-1500,'घ':-1500,'च':3400,'छ':3400,'ज':-3000,'झ':-3000,'ट':2500,'ठ':2500,'ड':-2300,'ढ':-2300,'त':3300,'थ':3300,'द':-3000,'ध':-3000,'प':900,'फ':1000,'ब':-800,'भ':-800}
const hiss={'श':3300,'ष':3300,'स':5600,'ह':1300},hum='ङञणनमं',glide={'य':[320,2100],'र':[480,1400],'ल':[380,1300],'व':[340,800]}

// The sounds of a text: [{kind, f1, f2, length}], in order.
export function spell(text){
 const out=[],say=(kind,length,f1=0,f2=0)=>out.push({kind,length,f1,f2}),letters=[...text]
 const voiced=(k,last)=>{const [f1,f2,length]=vowels[k];say('vowel',length*(last?1.45:1),f1,f2)}
 letters.forEach((l,i)=>{
  const next=letters[i+1],end=!next||!/[ऀ-ॿ]/.test(next)||next==='।'
  if(vowels[l])voiced(l,end)
  else if(signs[l])voiced(signs[l],end)
  else if(l==='ँ'||l==='ं')say('hum',.04,270,1100)
  else if(l===' ')say('rest',.045)
  else if(',—'.includes(l))say('rest',.16)
  else if('।?!'.includes(l))say(l==='?'?'ask':'rest',.26)
  else if(stops[l]||hiss[l]||hum.includes(l)||glide[l]){
   if(stops[l]){say(stops[l]<0?'murmur':'rest',.035,250,900);say('burst',.02,Math.abs(stops[l]))}
   else if(hiss[l])say('hiss',l==='ह'?.045:.075,hiss[l])
   else if(glide[l])say('vowel',.045,...glide[l])
   else say('hum',.06,270,1200)
   // A bare consonant carries a short a, except at the end of a word.
   if(!signs[next]&&next!=='्'&&!vowels[next]&&!end)voiced('अ')
  }
 })
 return out
}
export const length=text=>spell(text).reduce((n,s)=>n+s.length,0)

// One singer for everyone: a buzzing throat, three formants and breath noise.
export function murmur(ctx,noise,text,{female=false,pitch=1,rate=1,volume=1,pan=0}={},ears=ctx.destination){
 const t0=ctx.currentTime+.05,sounds=spell(text),body=female?1.16:1,base=(female?212:122)*pitch
 const out=ctx.createGain(),side=ctx.createStereoPanner(),soft=ctx.createBiquadFilter()
 out.gain.value=.5*volume;side.pan.value=pan;soft.type='lowpass';soft.frequency.value=4200;out.connect(soft).connect(side).connect(ears)
 const throat=ctx.createOscillator(),wave=new Float32Array(26);for(let k=1;k<26;k++)wave[k]=Math.pow(k,-1.15)
 throat.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(26),wave))
 const shake=ctx.createOscillator(),depth=ctx.createGain();shake.frequency.value=5.1;depth.gain.value=base*.012;shake.connect(depth).connect(throat.frequency)
 const voice=ctx.createGain(),air=ctx.createGain(),breath=ctx.createBufferSource(),shape=ctx.createBiquadFilter();voice.gain.value=air.gain.value=0
 const formants=[[640,5,1],[1240,8,.55],[2600,9,.2]].map(([f,q,g])=>{const b=ctx.createBiquadFilter(),a=ctx.createGain();b.type='bandpass';b.frequency.value=f*body;b.Q.value=q;a.gain.value=g;voice.connect(b).connect(a).connect(out);return b.frequency})
 throat.connect(voice);breath.buffer=noise;breath.loop=true;shape.type='bandpass';shape.Q.value=1.3;breath.connect(shape).connect(air).connect(out)
 const all=sounds.reduce((n,s)=>n+s.length,0)/rate;let t=t0,fresh=true
 for(const s of sounds){
  const d=s.length/rate,done=(t-t0)/all,ask=sounds.at(-1).kind==='ask'&&done>.72?1+(done-.72)*1.1:1
  if(s.kind==='vowel'||s.kind==='hum'||s.kind==='murmur'){
   throat.frequency.setTargetAtTime(base*(1.13-.27*done)*ask*(fresh&&s.kind==='vowel'?1.09:1)*(.985+Math.random()*.03),t,.03)
   formants[0].setTargetAtTime(s.f1*body,t,.016);formants[1].setTargetAtTime(s.f2*body,t,.016);formants[2].setTargetAtTime((s.f2>1700?2950:2550)*body,t,.02)
   voice.gain.setTargetAtTime(s.kind==='vowel'?1:s.kind==='hum'?.42:.2,t,.012);air.gain.setTargetAtTime(s.kind==='vowel'?.03:0,t,.01)
   if(s.kind==='vowel')fresh=false
  }else{
   voice.gain.setTargetAtTime(0,t,.012)
   if(s.f1){shape.frequency.setValueAtTime(s.f1*body,t);air.gain.setTargetAtTime(s.kind==='hiss'?s.f1<2000?.22:.3:.5,t,.004);air.gain.setTargetAtTime(0,t+d*.7,.01)}
   else{air.gain.setTargetAtTime(0,t,.01);if(s.length>.04)fresh=true}
  }
  t+=d
 }
 voice.gain.setTargetAtTime(0,t,.03);air.gain.setTargetAtTime(0,t,.02)
 for(const o of [throat,shake,breath]){o.start(t0);o.stop(t+.3)}
 return ()=>{out.gain.setTargetAtTime(0,ctx.currentTime,.03)}
}

const women=/hemkala|हेमकला|swara|स्वरा|kalpana|lekha|google|female|aditi|heera/i
let broken=false
// The best voice for this speaker: Nepali before Hindi, then the right kind of voice.
export function voiceFor(female,list=globalThis.speechSynthesis?.getVoices()??[]){
 if(broken)return null
 const score=v=>(/^ne/i.test(v.lang)?100:/^hi/i.test(v.lang)?50:0)+(women.test(v.name)===female?20:0)+(/natural/i.test(v.name)?5:0)
 return list.filter(v=>score(v)>=50).sort((a,b)=>score(b)-score(a))[0]??null
}
globalThis.speechSynthesis?.getVoices()

// The talk that is going on: one line at a time, with a subtitle.
// sing(text, voice) lets the game's own singer speak and returns how to hush it.
// The browser's own voices do not pass through the game's sound: loud() tells them how loud the game is.
export function stage(sing,loud=()=>1){
 const box=document.createElement('div');box.id='talk';box.hidden=true;box.setAttribute('aria-live','polite');document.body.append(box)
 let script=null,at=0,time=0,least=0,over=true,hush=()=>{},rank=-1,cast={},quiet=99,after=null,held=false
 function voice(text,who,volume,pan){
  const {female=false,pitch=1,rate=1}=who.voice,found=navigator.userActivation?.hasBeenActive===false?null:voiceFor(female)
  over=false
  if(!found){
   const stop=sing(text,{female,pitch,rate,volume,pan});hush=stop||(()=>{});over=true
   return length(text)/rate+.35
  }
  const u=new SpeechSynthesisUtterance(text);let heard=false
  u.voice=found;u.lang=found.lang;u.rate=rate*.98;u.volume=volume*loud()
  // Only one kind of voice in this browser: lower or raise it for the others.
  u.pitch=Math.min(2,Math.max(.1,pitch*(women.test(found.name)===female?1:female?1.45:.62)))
  u.onstart=()=>{heard=true};u.onend=()=>{over=true}
  u.onerror=e=>{over=true;if(!/interrupted|canceled/.test(e.error)&&!heard){broken=true;hush=sing(text,{female,pitch,rate,volume,pan})||(()=>{})}}
  speechSynthesis.cancel();speechSynthesis.speak(u);hush=()=>{u.onerror=u.onend=null;speechSynthesis.cancel()}
  return length(text)/rate*.8+.4
 }
 function open(near){
  const [k,ne,en]=script[at],who=cast[k],{far,pan}=near(who)
  time=0;box.replaceChildren();box.style.setProperty('--tone',who.color)
  const name=document.createElement('b'),said=document.createElement('span'),sense=document.createElement('i')
  name.textContent=who.name;said.lang='ne';said.textContent=ne;sense.textContent=en;box.append(name,said,sense);box.hidden=false
  least=Math.max(voice(ne,who,Math.min(1,Math.max(.12,1.2-far/15)),pan),.9+en.length*.042)
 }
 function finish(){hush();script=null;rank=-1;box.hidden=true;quiet=0;const f=after;after=null;f?.()}
 return {
  // Who is speaking, and to whom.
  get speaker(){return script&&!box.hidden?cast[script[at][0]]:null},get text(){return script&&!box.hidden?script[at][1]:''},get busy(){return !!script},get rank(){return rank},get cast(){return cast},
  // Seconds since the last word.
  get quiet(){return script?0:quiet},
  play(lines,people,level=1,done){
   if(script&&level<=rank)return false
   if(script)finish()
   script=lines;cast=people;rank=level;at=0;after=done??null;box.hidden=true;time=0;least=0;over=true
   return true
  },
  stop(){if(script)finish()},
  // near(person): how far they are, and on which side. Out of earshot, the talk ends for the player.
  step(dt,near,paused=false){
   if(paused){if(script&&!held){held=true;hush();box.hidden=true}return}
   quiet+=dt
   if(!script)return
   if(held){held=false;box.hidden=true}
   if(box.hidden){if(near(cast[script[at][0]]).far>19){finish();return}open(near);return}
   time+=dt
   if(time<least||!over&&time<least+7)return
   // A short breath between speakers.
   if(time<least+.18)return
   if(++at>=script.length)finish();else{hush=()=>{};open(near)}
  }
 }
}
