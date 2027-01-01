// Three pairs of people walk the trail in both directions. They greet the trekker and each
// other in Nepali, walk along for a while, and tell a story when something comes up.
import * as T from 'three'
import {person} from './people.js'
import {motion,steer,gait} from './locomotion.js'
import {stage} from './speech.js'
import * as words from './stories.js'
const {clamp}=T.MathUtils,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const pairs=[['friends','Suman','Maya',1.3],['porters','Bishnu','Pemba',1.15],['elders','Baje','Sarita',1.05]]

// world: {surface,settle,spot,nearest,scale,length,sites:[{at,topic}],trek,others,tread(foot,person,far),cue}
export function trekkers(scene,hero,world){
 const {spot,nearest,scale,begin:origin,length,surface}=world,goal=words.goals[world.trek]
 const talk=stage((text,voice)=>world.cue('speak',{text,...voice}),world.loud)
 const you={name:'You',color:'#ffca36',voice:{pitch:1,rate:1},head:()=>hero.eyes.getWorldPosition(new T.Vector3())}
 const parties=pairs.map(([kind,a,b,pace],i)=>({kind,pace,i,at:0,way:1,on:false,wait:0,mode:'walk',since:0,met:-1e9,told:0,here:Infinity,members:[a,b].map(n=>person(scene,hero,n))}))
 for(const q of parties)for(const m of q.members){m.party=q;world.others.push(m.body)}
 world.frame=0;let time=0,was=null,heard=false,first=true,meeting=-1e9,pending=null,ear=null,face=0,salute=0,saluting=0
 const seen=new Map(),used=new Map(),events=new Map()
 const lane=(at,side)=>{const a=spot(clamp(at,origin,length)),k=at>length-3*scale?-2:2,b=spot(clamp(at,origin,length)+k*scale),q=Math.atan2((b.x-a.x)*k,(b.s-a.s)*k);return {x:a.x+Math.cos(q)*side,s:a.s-Math.sin(q)*side,yaw:q}}
 // The lines not heard for longest, with this trek's names filled in.
 const pick=(list,extra={})=>{
  const lines=[...list].sort((a,b)=>(used.get(a)??0)-(used.get(b)??0))[0];used.set(lines,time+1)
  return lines.map(([who,ne,en])=>[who,ne.replace('{goal}',goal[0]).replace('{dog}',extra.ne??''),en.replace('{goal}',goal[1]).replace('{dog}',extra.en??'')])
 }
 const say=(party,lines,level,done)=>talk.play(lines,{a:party.members[0],b:party.members[1],you},level,done)
 function put(m,x,s,yaw){m.x=x;m.s=s;m.yaw=yaw;m.m=motion();m.stuck=0;m.tight=0;m.push=0;m.owed=0;gait(m.m,1/60,m,yaw,0,0,false,surface,m.size)}
 function bring(party,at,way,mode='walk'){
  party.at=clamp(at,origin,length);party.way=way;party.on=true;party.mode=mode;party.since=time
  party.members.forEach((m,i)=>{const c=spot(party.at),q=lane(party.at+(i?-.6:.6)*way*scale,i?-.42:.42),[x,s]=world.settle(c.x,c.s,q.x,q.s);put(m,x,s,q.yaw+(way<0?Math.PI:0))})
 }
 function send(party,wait){party.on=false;party.wait=wait;party.here=Infinity;for(const m of party.members){m.root.visible=false;m.body.r=0}if(talk.busy&&party.members.some(m=>Object.values(talk.cast).includes(m)))talk.stop()}
 // Where the next pair comes from: towards the walker from up ahead, or from behind at a quick pace.
 function arrive(party,o){
  const ahead=o.at+o.way*(95+Math.random()*30)*scale,back=o.at-o.way*30*scale,inside=at=>at>origin+6*scale&&at<length-6*scale
  if(inside(ahead)&&(Math.random()<.6||!inside(back)))bring(party,ahead,-o.way)
  else if(inside(back)){bring(party,back,o.way);party.hurry=true}
  else party.wait=10
 }
 function begin(o){
  // At the start of a walk, or after a jump on the map, someone is already near.
  parties.forEach((q,i)=>send(q,[0,16,70][i]))
  const end=o.at>length-22*scale,way=end?-1:1;bring(parties[first?0:Math.floor(time)%3],o.at+way*(end?5:12)*scale,o.way=way,'rest');first=false
 }
 // Fresh snow brings one more story.
 const topicAt=at=>{if(world.snowy()&&!seen.has('snow'))return {at:'snow',topic:'snow'};let best=null,d=17*scale;for(const q of world.sites){const r=Math.abs(q.at-at);if(r<d){d=r;best=q}}return best}
 function tale(party,level,forced){
  const site=topicAt(party.at),fresh=site&&!seen.has(site.at)
  if(fresh||forced&&site&&Math.random()<.4){seen.set(site.at,time);return say(party,pick(words.places[site.topic]),level+1)}
  return say(party,pick(words.chats[party.kind]),level)
 }
 const close=(limit=14)=>parties.filter(q=>q.on&&q.here<limit).sort((a,b)=>a.here-b.here)[0]
 const part=(party,o)=>{party.mode='walk';party.met=time;party.hurry=o.speed<2.4}
 function decide(q,o,dt){
  const here=q.here,same=q.way===o.way,free=!talk.busy,age=time-q.since,mode=m=>{q.mode=m;q.since=time}
  if(q.mode==='rest'||q.mode==='walk'){
   if(o.ride&&o.speed>3&&here<15&&!events.has(q)&&time-(events.get(o.ride)??-1e9)>60){events.set(o.ride,time);say(q,pick(words.events[o.ride===1?'horse':o.ride===2?'bicycle':'motorbike']),2)}
   if(here<6.5&&time-q.met>100&&o.speed<4.2&&talk.rank<2){
    const known=q.told++>0,along=same||q.mode==='rest'||o.still>2&&Math.random()<.5
    q.met=time;q.hurry=false
    say(q,pick(known&&q.told%2?words.again:along?words.join[q.kind]:words.pass[q.kind]),3)
    if(along)q.way=o.way
    mode(along?'join':'greet')
   }
   // Friends talk as they walk, also when they only pass by.
   else if(here<12&&free&&talk.quiet>6&&time-q.met<100)tale(q,1)
   return
  }
  if(q.mode==='greet'){
   // Someone who stops to listen gets a story.
   if(free&&here<5&&o.still>1.4&&age<70&&!q.story){q.story=true;tale(q,2,true);return}
   if(free&&(here>7||o.still<.2||q.story&&talk.quiet>1.6||talk.quiet>5)){if(q.story&&here<7)say(q,pick(words.leave),1);q.story=false;part(q,o)}
   return
  }
  // Walking together.
  q.fast=o.speed>2.7?(q.fast??0)+dt:0;q.back=o.speed>.4&&o.way!==q.way?(q.back??0)+dt:0
  if(here>16||q.fast>2.5||q.back>3){if(here<18&&free)say(q,pick(words.behind),2);part(q,o);return}
  if(free&&!o.side&&(age>230||o.still>50)&&talk.quiet>4){say(q,pick(words.leave),2);part(q,o);return}
  if(free&&here<11&&talk.quiet>(topicAt(q.at)&&!seen.has(topicAt(q.at).at)?1.5:8))tale(q,1)
 }
 // Two pairs that meet greet each other.
 function encounter(o){
  if(time-meeting<45||talk.rank>1)return
  for(const a of parties)for(const b of parties){
   if(a.i>=b.i||!a.on||!b.on||a.way===b.way||Math.min(a.here,b.here)>22)continue
   if(Math.hypot(a.members[0].x-b.members[0].x,a.members[0].s-b.members[0].s)>5)continue
   meeting=time;const up=a.way>0?a:b,down=a.way>0?b:a
   talk.play(pick(words.meet),{a:up.members[0],b:down.members[1],you},2);a.chat=b.chat=time+7;return
  }
 }
 function move(m,i,q,o,dt){
  const lead=i?-.6:.6,narrow=m.tight>.5?0:1;let gx,gs,pace=q.pace*(q.hurry?1.7:1),near=.12,look,stop=false
  const px=o.x-m.x,ps=o.s-m.s,far=Math.hypot(px,ps),toYou=Math.atan2(px,ps),mate=q.members[1-i]
  if(q.mode==='join'&&!o.photo){
   // A little ahead of the walker, both in view; when the walker stops, they turn round and stay.
   if(o.side||o.roaming&&far>6||o.still>.8&&far<4.2)stop=true
   const g=lane(o.at+q.way*(i?1.6:2.9)*scale,q.beside*(i?1:.72)*narrow+(q.beside?q.line:0)*narrow);gx=g.x;gs=g.s;pace=o.speed;look=toYou
  }else if(o.photo&&q.here<9&&q.mode!=='walk'){
   const a=o.facing+Math.PI+(i?.5:-.5),r=i?1.7:2.05;gx=o.x+Math.sin(a)*r;gs=o.s+Math.cos(a)*r;pace=1.4;look=o.facing;near=.25
  }else{
   const g=lane(q.at+q.way*lead*scale,(o.ride&&far<14?(i?-1:1)*1.25:q.lean??(i?-.42:.42))*narrow);gx=g.x;gs=g.s
   if(q.mode==='rest'||q.mode==='greet'&&(o.still>.3||far<2.6)||time<(q.chat??0)){stop=true;look=q.mode==='rest'&&q.here>9?Math.atan2(mate.x-m.x,mate.s-m.s):toYou}
   else if(q.mode==='greet')pace*=.6
  }
  const d=Math.hypot(gx-m.x,gs-m.s)
  let speed=0,angle=look
  if(!stop&&d>near){angle=Math.atan2(gx-m.x,gs-m.s);speed=Math.min(2.9,Math.max(q.mode==='join'?pace+(d-.3)*1.1:pace*clamp(.4+d*.75,.4,1.7),.35),d*2.4+.15)}
  else if(look===undefined)angle=lane(q.at,0).yaw+(q.way<0?Math.PI:0)
  if(speed&&far<24){const open=world.around(m.x,m.s,angle,.28,1,m.veer??1);if(open!==angle){m.veer=Math.sign(wrap(open-angle));angle=open}}
  // Turn on the spot only when it is worth a step.
  if(!speed){m.settled=Math.abs(wrap(angle-m.yaw))<(m.settled?.7:.12);speed=m.settled?0:1e-4}else m.settled=false
  const fromX=m.x,fromS=m.s
  m.yaw=steer(m.m,dt,m.yaw,angle,speed)
  let x=m.x+m.m.x*dt,s=m.s+m.m.s*dt
  // Bodies keep apart.
  for(const n of [{x:o.x,s:o.s,r:o.ride?.95:.62},...parties.flatMap(z=>z.on?z.members:[]).filter(z=>z!==m).map(z=>({x:z.x,s:z.s,r:.6})),...world.beasts?.()??[]]){
   const ux=x-n.x,us=s-n.s,r=Math.hypot(ux,us);if(r<n.r&&r>1e-4){const push=Math.min(n.r-r,dt*1.6)/r;x+=ux*push;s+=us*push}
  }
  ;[x,s]=world.settle(m.x,m.s,x,s);m.x=x;m.s=s
  const went=Math.hypot(x-fromX,s-fromS),wanted=speed*dt
  if(wanted>.002&&went<wanted*.25){m.stuck+=dt;if(m.stuck>.7)m.tight=5}else m.stuck=Math.max(0,m.stuck-dt*2)
  m.tight=Math.max(0,m.tight-dt)
  // Never stand caught behind something: go on a little further along.
  if(m.stuck>4){const g=lane(clamp(nearest(m.x,m.s,q.at).at+q.way*2.5*scale,origin,length),0);put(m,g.x,g.s,m.yaw)}
  gait(m.m,dt,m,m.yaw,x-fromX,s-fromS,false,surface,m.size)
  if(m.m.landed&&far<26)world.tread(m.m.feet[m.m.landed],m.m.landed,far)
  // Solid for the walker, but they give way when somebody keeps pushing.
  // A wheel or a horse's chest touches them while its rider is still a good metre away.
  m.push=clamp(m.push+(far<.52&&o.speed>.05||far<(o.ride&&o.speed<1.2?1.55:.5)&&o.wants?dt:-dt*.6),0,1.4)
  m.body.x=m.x;m.body.s=m.s;m.body.r=.42*(1-clamp((m.push-.35)*2,0,1))
 }
 return {parties,talk,you,place:bring,
  // The nearest person to talk to.
  near(x,s,limit=4.4){return parties.flatMap(q=>q.on?q.members:[]).map(m=>({m,far:Math.hypot(m.x-x,m.s-s)})).filter(q=>q.far<limit).sort((a,b)=>a.far-b.far)[0]},
  // The player asks for a story.
  ask(x,s){const q=this.near(x,s)?.m.party;if(!q)return false;if(q.mode!=='join'){q.mode='greet';q.since=time;q.story=true}q.met=time;if(talk.rank<3)tale(q,3,true);return true},
  // Something happens: those near remark on it.
  tell(name,extra){
   if(time-(events.get(name)??-1e9)<(extra?.every??45))return false
   // Strangers say hello first.
   const q=close(12);if(!q||q.mode==='walk'&&q.here>8||time-q.met>100&&q.mode!=='join')return false
   if(!say(q,pick(words.events[name],extra),2))return false
   events.set(name,time);return true
  },
  // The trekker speaks alone.
  self(name,every=150){if(talk.busy||time-(events.get('self '+name)??-1e9)<every)return false;events.set('self '+name,time);return talk.play(pick(words.self[name]),{you},1)},
  // The sky changed: wait until the player has settled on something.
  sky(w,hour,weather){pending={left:1.7,w,hour,weather:weather||pending?.weather}},
  greeted(guide){return talk.play(words.guide,{guide,you},2)},
  get people(){return parties.flatMap(q=>q.on&&q.here<60?q.members:[])},
  // The trekker's own hands, joined while greeting.
  get salute(){return salute*salute*(3-2*salute)},
  stop(){talk.stop()},
  step(dt,o,camera){
   if(!dt)return
   time+=dt;ear=o;face=o.look
   if(was===null||Math.abs(o.at-was)/scale>30)begin(o);was=o.at
   for(const q of parties){
    if(!q.on){if((q.wait-=dt)<0)arrive(q,o);continue}
    q.at=clamp(q.at,origin,length);const [a,b]=q.members;q.here=Math.min(Math.hypot(a.x-o.x,a.s-o.s),Math.hypot(b.x-o.x,b.s-o.s))
    if(q.here>150||q.mode==='walk'&&q.here>45&&(q.at<origin+4*scale&&q.way<0||q.at>length-4*scale&&q.way>0)){send(q,15+Math.random()*25);continue}
    decide(q,o,dt)
    if(q.mode==='join'&&(q.looked??0)<time){
     // Beside the walker's line there must be room; the open side of the picture comes first.
     q.looked=time+.8;const c=nearest(o.x,o.s,q.at),e=lane(c.at,1);q.line=clamp((o.x-c.x)*(e.x-c.x)+(o.s-c.s)*(e.s-c.s),-3,3)
     const room=side=>[1.6,2.9].every(k=>{const at=o.at+q.way*k*scale,m=lane(at,0),g=lane(at,q.line+side),[x,s]=world.settle(m.x,m.s,g.x,g.s);return Math.hypot(x-g.x,s-g.s)<.2})
     q.beside=[q.way*1.05,-q.way*1.05,q.way*.7,-q.way*.7].find(room)??0
    }
    // The pair's place on the trail, and which side they keep to when somebody comes.
    if(q.mode==='join'&&!o.side)q.at=clamp(nearest(a.x,a.s,q.at).at,origin,length)
    else if(q.mode==='walk'||q.mode==='greet'&&o.still<=.3){
     const lag=q.members.reduce((n,m,i)=>{const g=lane(q.at+q.way*(i?-.6:.6)*scale,0);return Math.max(n,Math.hypot(g.x-m.x,g.s-m.s))},0)
     if(lag<2.2&&time>(q.chat??0))q.at=clamp(q.at+q.way*q.pace*(q.hurry?1.7:1)*(q.mode==='greet'?.5:1)*scale*dt,origin,length)
     if((q.at<=origin||q.at>=length)&&q.here<60){q.way*=-1;q.met=time-70}
     if(q.here<9){const c=nearest(o.x,o.s,q.at),e=lane(c.at,1),k=(o.x-c.x)*(e.x-c.x)+(o.s-c.s)*(e.s-c.s);q.lean=k>=0?-.62:.62}else q.lean=undefined
    }
    q.members.forEach((m,i)=>{
     const far=camera.position.distanceTo(v.set(m.x,camera.position.y,-m.s));m.root.visible=far<(o.light?75:125)
     m.owed+=dt;if(far>38&&(world.frame+i+q.i*2)%3)return
     const owed=Math.min(.2,m.owed);m.owed=0;for(let n=Math.ceil(owed/.034),k=0;k<n;k++)move(m,i,q,o,owed/n)
     if(!m.root.visible)return
     const speaking=talk.speaker===m,to=talk.speaker,busy=q.here<16&&to&&to!==m&&(to===you||to.party===q||to.party&&Math.hypot(to.x-m.x,to.s-m.s)<8)
     const watch=busy?to.head().clone():speaking&&q.mode==='walk'?q.members[1-i].head().clone():q.here<(q.mode==='walk'&&time-q.met<100?4:10)?you.head():null
     m.pose(owed,{watch,greeting:hands(m)?1:0,talking:speaking?1:0})
    })
   }
   world.frame++
   encounter(o)
   if(pending&&(pending.left-=dt)<0){
    const q=close(15);if(q&&(q.mode!=='walk'||q.here<9)){if(pending.weather)say(q,pick([words.events.sky[pending.w]]),4);else say(q,pick(words.events[pending.hour]),4)}
    pending=null
   }
   // While the trekker says hello, the hands come together.
   saluting=Math.max(0,saluting-dt);if(talk.speaker===you&&greeting()&&!heard){saluting=1.7;heard=true}if(talk.speaker!==you)heard=false
   salute+=((saluting>0?1:0)-salute)*(1-Math.exp(-dt*6))
  },
  // Subtitles and voices go on in real time.
  hear(dt,paused){talk.step(dt,who=>{
   if(!ear||who===you)return {far:1,pan:0}
   const x=who.x??ear.x,s=who.s??ear.s,a=Math.atan2(x-ear.x,s-ear.s)-face;return {far:Math.hypot(x-ear.x,s-ear.s),pan:.75*Math.sin(a)}
  },paused)}
 }
 function greeting(){return /^नमस्ते/.test(talk.text??'')}
 function hands(m){return talk.speaker===m&&greeting()||talk.busy&&m.party.mode!=='walk'&&time-m.party.met<3.2&&Object.values(talk.cast).includes(m)}
}
const v=new T.Vector3()
