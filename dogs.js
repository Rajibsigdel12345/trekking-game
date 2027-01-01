// The mountain dogs that join the trek: how they move, and what they decide to do.
import * as T from 'three'
import {dog,standing,paws} from './dog.js'
import {gait,plant} from './gaits.js'
const {clamp,lerp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),soft=k=>k*k*(3-2*k),TAU=Math.PI*2

const spec=size=>({size,feet:paws,beats:[[0,.5,.75,.25],[0,.5,.5,0],[0,.13,.5,-.38]],duty:[.63,.47,.3],trot:[1.35,2],run:[4.1,5.4],stride:v=>.46+.33*v,lift:[.045,.045,.05],slack:.055,slow:.8})
function level(d,surface){
 const sin=Math.sin(d.yaw),cos=Math.cos(d.yaw),g=(z,x)=>surface(d.x+sin*z+cos*x,d.s+cos*z-sin*x),k=d.model.size,w=.07*k
 const front=(g(.23*k,w)+g(.23*k,-w))/2,rear=(g(-.25*k,w)+g(-.25*k,-w))/2
 return [lerp(rear,front,.52),Math.atan2(front-rear,.48*k)]
}
// Put the whole body where the gait, the ground and the mood want it.
function posture(d,dt,time,surface,look){
 const s=standing(),{model}=d,size=model.size,f=d.phase*TAU,trot=d.go*d.trot*(1-d.run),run=d.go*d.run,walk=d.go*(1-d.trot)
 const [y,pitch]=level(d,surface);d.y=damp(d.y,y,14,dt);if(Math.abs(d.y-y)>.6)d.y=y;d.pitch=damp(d.pitch,clamp(pitch,-.7,.7)*(1-.5*Math.max(d.sit,d.lie)),9,dt)
 d.bank=damp(d.bank,clamp(-d.turn*d.v*.035,-.3,.3),7,dt)
 model.root.position.set(d.x,d.y,-d.s);model.root.rotation.set(d.pitch,-d.yaw,0,'YXZ');model.root.updateMatrixWorld()
 const bob=-.018*trot*Math.cos(2*(f-1.45))-.006*walk*Math.cos(2*f)
 const breath=Math.sin(time*(2.2+d.heat*9))*(.0025+.002*d.heat)
 s.chest.p.y=bob-run*.05*Math.cos(f-1.26)+breath;s.pelvis.p.y=bob-run*.05*Math.cos(f-4.4)
 s.pelvis.pitch=run*(.1+.3*Math.cos(f-2.8));s.chest.pitch=run*-.16*Math.cos(f-2.8)
 s.pelvis.p.z=run*-.05*Math.cos(f-2.8);s.pelvis.roll=walk*.04*Math.sin(f)+d.bank;s.chest.roll=-walk*.03*Math.sin(f)+d.bank
 s.pelvis.yaw=walk*.05*Math.sin(f+1);s.chest.yaw=-walk*.04*Math.sin(f+1)-clamp(d.turn*.09,-.3,.3)*d.go
 d.feet.forEach((q,i)=>{
  const o=s.feet[i],local=model.root.worldToLocal(V(q.x,q.y,-q.s)),fore=i<2,behind=local.z-paws[i].z,lift=q.air?Math.sin(Math.PI*q.t):0
  o.p.copy(local)
  // The pastern trails as the paw leaves the ground and swings through.
  o.bend=paws[i].bend+(fore?clamp(-behind*1.1,-.5,.35)-lift*(1.05+.5*d.run):clamp(-behind*.95,-.65,.4)-lift*(.5+.35*d.run))
  const slope=clamp(q.air?0:Math.atan2(surface(q.x+Math.sin(d.yaw)*.04,q.s+Math.cos(d.yaw)*.04)-surface(q.x-Math.sin(d.yaw)*.04,q.s-Math.cos(d.yaw)*.04),.08)-d.pitch,-.5,.5)
  o.pitch=slope-(q.air?lerp(.9,-.25,q.t)*lift+.35*(1-q.t)*(q.t>0?1:0):clamp((behind-.14)*2.4,0,.6))
 })
 // Sitting and lying: fold the hind legs flat, then the front.
 const sit=soft(d.sit)*(1-soft(d.lie)),lie=soft(d.lie)
 const blend=(k,make)=>{if(k<=0)return;const t=standing();make(t);for(const n of ['pelvis','chest']){s[n].p.lerp(t[n].p,k);for(const a of ['pitch','yaw','roll'])s[n][a]=lerp(s[n][a]??0,t[n][a]??0,k)}s.feet.forEach((q,i)=>{const u=t.feet[i];q.p.lerp(u.p,k);q.p.y+=.05*Math.sin(Math.PI*k);q.bend=lerp(q.bend,u.bend,k);q.pitch=lerp(q.pitch,u.pitch,k);q.out=lerp(i<2?.06:.12,u.out??(i<2?.06:.12),k);q.low=lerp(i<2?0:.1,u.low??(i<2?0:.1),k)})}
 blend(sit+lie>0?sit/(1-lie||1):0,t=>{
  t.pelvis.p.set(0,-.378+breath,-.015);t.pelvis.pitch=.92;t.chest.p.set(0,-.005+breath,.055);t.chest.pitch=.62
  t.feet[0].p.set(-.075,0,paws[0].z+.045);t.feet[1].p.set(.075,0,paws[1].z+.045)
  for(const i of [2,3]){const k=i%2?1:-1;t.feet[i].p.set(k*.128,0,-.005);t.feet[i].bend=1.36;t.feet[i].out=.55}
 })
 blend(lie,t=>{
  t.pelvis.p.set(.02,-.428+breath,.02);t.pelvis.pitch=.12;t.chest.p.set(0,-.4+breath*1.5,.02);t.chest.pitch=-.02
  for(const i of [0,1]){const k=i%2?1:-1;t.feet[i].p.set(k*.105,0,-.5+(i?0:.05));t.feet[i].bend=1.45;t.feet[i].out=.5;t.feet[i].low=-.15}
  for(const i of [2,3]){const k=i%2?1:-1;t.feet[i].p.set(k*.215,0,.07);t.feet[i].bend=1.42;t.feet[i].out=1.7;t.feet[i].low=-.1}
 })
 // Eyes on whatever matters, with the neck taking part of the turn.
 const from=V(0,model.rest('head').y+s.chest.p.y,model.rest('head').z),to=look?model.root.worldToLocal(look.clone()).sub(from):V(0,-.05,-1)
 let yaw=clamp(Math.atan2(-to.x,-to.z),-1.35,1.35),up=clamp(Math.atan2(to.y,Math.hypot(to.x,to.z)),-.7,.75);if(look&&to.z>.35)yaw*=.8
 d.lookYaw=damp(d.lookYaw,look?yaw:0,5,dt);d.lookUp=damp(d.lookUp,look?up:-.06-.1*d.go,5,dt)
 const sniff=soft(d.sniff),nod=.035*walk*Math.cos(2*f+.6)-.05*run*Math.cos(f-2.2)
 s.neck.yaw=d.lookYaw*.62;s.head.yaw=d.lookYaw*.52;s.head.roll=d.tilt
 s.neck.pitch=-s.chest.pitch*.75+d.lookUp*.45-.24*run-.1*trot+nod-1.62*sniff;s.head.pitch=-s.chest.pitch*.25+d.lookUp*.55+.16*run+.06*trot-nod*.6+.35*sniff+.03*sniff*Math.sin(time*9)
 s.chest.p.y-=.1*sniff;s.chest.pitch-=.24*sniff
 const pant=d.heat*(1-sniff);s.jaw=Math.max(.26*pant+.045*pant*Math.sin(time*19),d.bark>0?.42*Math.sin(Math.PI*clamp(d.bark/.22,0,1)):0);s.tongue=pant>.25?1:.3
 if(d.shake>0){const k=Math.sin(Math.PI*clamp(d.shake/1.15,0,1)),a=k*Math.sin(time*44);s.chest.roll+=.42*a;s.pelvis.roll-=.34*Math.sin(time*44-.9)*k;s.head.roll=(s.head.roll??0)+.6*a;s.head.pitch+=.25*k}
 // Ears swing with the stride; the tail tells how the dog feels.
 const flop=trot*.16*Math.sin(2*f)+run*.35*Math.sin(f)+.02*Math.sin(time*1.3);s.ears.lift=clamp(.06+flop+.12*(look?1:0)*(1-d.go),-.1,.6);s.ears.back=-.12*run+.25*d.fond
 s.tail.wag=(.1+.62*d.joy)*Math.sin(d.wag)*(1-.6*d.run);s.tail.drop=.55*d.run+.95*lie+.35*sit-.1*d.joy;s.tail.uncurl=.75*d.run+.9*lie+.3*sit
 d.wag+=dt*(5+13*d.joy)
 d.blinkAt-=dt;if(d.blinkAt<0){d.blinkAt=1.5+Math.random()*4.5;d.blinked=.16}d.blinked=Math.max(0,(d.blinked??0)-dt);s.blink=Math.max(d.blinked>0?Math.sin(Math.PI*d.blinked/.16):0,d.fond*.55,lie*d.sleepy)
 model.set(s)
}
export const names=['Kalu','Seti']
export function companions(scene,world){
 const {surface,settle,spot,nearest,scale}=world
 const pack=[{coat:'kalu',size:1.02},{coat:'seti',size:.93}].map((o,i)=>{
  const model=dog(o);scene.add(model.root);model.root.visible=false
  return {model,gait:spec(o.size),i,name:names[i],x:0,s:0,yaw:0,v:0,turn:0,phase:0,trot:0,run:0,go:0,pitch:0,y:0,bank:0,sit:0,lie:0,sniff:0,lookYaw:0,lookUp:0,tilt:0,joy:.3,heat:0,fond:0,sleepy:0,wag:0,bark:0,blinkAt:2,feet:null,mode:'wait',until:0,met:false,here:false,at:0,events:[]}
 })
 const stand=d=>{plant(d,d.gait,surface);[d.y,d.pitch]=level(d,surface)}
 const put=(d,x,s,yaw)=>{d.x=x;d.s=s;d.yaw=yaw;d.v=d.turn=0;d.at=nearest(x,s).at;d.here=true;d.model.root.visible=true;stand(d)}
 let still=0,time=0
 const events=[],crumbs=[]
 // Along the trail: a point some way on from `at`, and to the side of the path.
 function lane(at,side){const a=spot(at),b=spot(at+2*scale),q=Math.atan2(b.x-a.x,b.s-a.s);return {x:a.x+Math.cos(q)*side,s:a.s-Math.sin(q)*side,yaw:q}}
 function decide(d,o){
  const r=Math.random(),lead=d.i===0?.42:.24
  d.pick=Math.random()*2-1
  if(o.speed>2.6)d.mode=r<lead?'lead':'heel'
  else d.mode=r<lead?'lead':r<lead+.2?'sniff':'heel'
  d.until=time+(d.mode==='sniff'?4.5:d.mode==='lead'?9+Math.random()*8:7+Math.random()*8);d.goal=null
 }
 function think(d,o,dt){
  const far=Math.hypot(o.x-d.x,o.s-d.s),sin=Math.sin(o.facing),cos=Math.cos(o.facing)
  if(!d.met){
   // Waiting by the trail for someone to follow: sees the trekker, gets up and comes over.
   d.age=(d.age??0)+dt;d.seen=(d.seen??0)+(far<20?dt:0)
   if(far<2.7){d.met=true;d.joy=1;d.mode='greet';d.until=time+4.5;events.push({type:'meet',dog:d});return {hold:true,look:true,happy:true}}
   if(d.seen>1.8||d.age>50){
    if(!d.coming){d.coming=true;d.bark=.22;events.push({type:'bark',dog:d},{type:'come',dog:d})}
    return {x:o.x+sin*1.1+cos*(d.i?-.7:.7),s:o.s+cos*1.1-sin*(d.i?-.7:.7),near:.4,pace:2.4,look:true,happy:true}
   }
   return {rest:'sit',look:far<26}
  }
  if(o.pet===d){const x=o.x+sin*.66+cos*.16,s=o.s+cos*.66-sin*.16;d.stay??={x,s};if(Math.hypot(d.stay.x-x,d.stay.s-s)>.5)d.stay={x,s};return {...d.stay,near:.22,face:Math.atan2(o.x-d.x,o.s-d.s),rest:'sit',fond:true,look:true}}
  d.stay=null
  // For a selfie: far enough behind the shoulder to be in the picture, the first one on the open side.
  if(o.photo){const q=o.facing+(d.i?2.62:-2.5),r=d.i?2.35:1.75;return {x:o.x+Math.sin(q)*r,s:o.s+Math.cos(q)*r,near:.2,face:o.facing,rest:'sit',view:true}}
  if(still>3||o.seated){
   // Company: come close, sit, and after a while lie down.
   const k=d.i?-1:1,q=o.facing+k*(o.seated?1.5:1.05),r=o.seated?1.02:1.35
   d.spotAt??={x:o.x+Math.sin(q)*r,s:o.s+Math.cos(q)*r}
   if(Math.hypot(d.spotAt.x-o.x-Math.sin(q)*r,d.spotAt.s-o.s-Math.cos(q)*r)>1.2)d.spotAt=null
   return {...d.spotAt??{x:o.x,s:o.s},near:.25,face:o.seated?o.facing+k*-.25:o.facing+k*.4,rest:still>16+d.i*7?'lie':'sit',look:still<9||Math.sin(time*.23+d.i*2)>.1}
  }
  d.spotAt=null
  if(d.mode==='greet'){if(time<d.until)return {x:o.x-sin*.2+cos*(d.i?-1:1)*.95,s:o.s-cos*.2-sin*(d.i?-1:1)*.95,near:.3,look:true,happy:true};decide(d,o)}
  if(time>d.until)decide(d,o)
  const pace=o.speed
  const free=!o.side&&!o.roaming
  if(d.mode==='sniff'&&far<13&&free){
   d.goal??=(()=>{const q=lane(clampAt(o.at+o.way*(2.5+2.5*Math.abs(d.pick))*scale),Math.sign(d.pick||1)*(world.narrow?.8:1.7));return q})()
   if(Math.hypot(d.goal.x-d.x,d.goal.s-d.s)<.5)return {hold:true,sniff:true}
   return {...d.goal,near:.35,pace:Math.max(1.4,pace)}
  }
  if(d.mode==='lead'&&far<24&&free){
   const q=lane(clampAt(o.at+o.way*(5.5+d.i*1.5+Math.min(5,pace))*scale),d.pick*.7)
   // Far enough ahead: stop, look back and wait.
   if((d.at-o.at)*o.way/scale>8+Math.min(6,pace*1.2))return {hold:true,look:true,turnBack:true}
   return {...q,near:.6,pace:Math.max(pace*1.12,1.2)}
  }
  // At heel: a little behind and to one side, out from under the walker's feet.
  const k=d.i?-1:1,wide=(o.ride?1.7:1.3)+.25*d.pick,behind=o.ride?2.4+.5*Math.abs(d.pick)+d.i*.5:.1+.35*Math.abs(d.pick)+d.i*.3
  return {x:o.x+cos*k*wide-sin*behind,s:o.s-sin*k*wide-cos*behind,near:.35,pace,look:Math.sin(time*.4+d.i*3)>.86}
 }
 const clampAt=at=>clamp(at,world.begin,world.length)
 function move(d,want,o,dt){
  let goal=0,angle=d.yaw
  if(want.x!==undefined&&!want.hold){
   let gx=want.x,gs=want.s;const far=Math.hypot(gx-d.x,gs-d.s)
   if(far>3&&(o.side||o.roaming)&&crumbs.length>4){
    // Off the main trail, follow the walker's own steps.
    let k=0,best=Infinity;crumbs.forEach((q,i)=>{const r=Math.hypot(q.x-d.x,q.s-d.s);if(r<best){best=r;k=i}});const q=crumbs[Math.min(crumbs.length-1,k+2)];gx=q.x;gs=q.s
   }else if(far>4.5){
    // A long way off: keep to the trail instead of cutting across.
    const g=nearest(gx,gs).at,way=Math.sign(g-d.at);if(Math.abs(g-d.at)>4*scale){const q=lane(clampAt(d.at+way*2.6*scale),d.i?-.35:.35);gx=q.x;gs=q.s}
   }
   if(far>want.near){
    angle=Math.atan2(gx-d.x,gs-d.s)
    // Close to the walker, match their pace; further away, hurry.
    goal=Math.min(9.2,Math.max(far<1.1?far*1.5:0,(want.pace??0)*.98+(far-want.near)*1.05,.55))
   }
   // Step round the walker.
   const ox=d.x-o.x,os=d.s-o.s,r=Math.hypot(ox,os)
   if(r<1.15&&goal>0&&o.pet!==d){const away=Math.atan2(ox,os),side=wrap(angle-away);if(Math.abs(side)>1.35)angle=away+Math.sign(side||1)*1.35}
  }else if(want.turnBack){const q=Math.atan2(o.x-d.x,o.s-d.s);if(Math.abs(wrap(q-d.yaw))>1.7)angle=d.yaw+Math.sign(wrap(q-d.yaw))*.9}
  if(!goal&&want.face!==undefined)angle=want.face
  const error=wrap(angle-d.yaw),tight=1-.8*smoothstep(Math.abs(error),.5,1.7)
  goal*=tight;if(d.sit>.25||d.lie>.2)goal=0
  d.v=goal>d.v?Math.min(goal,d.v+dt*(5.5+d.v*.3)):Math.max(goal,d.v-dt*8)
  d.turn=damp(d.turn,(goal||Math.abs(error)>.25)&&d.sit<.3?clamp(error*5.5,-5,5)*(d.v>5?.75:1):0,9,dt)
  d.yaw=wrap(d.yaw+d.turn*dt)
  let x=d.x+Math.sin(d.yaw)*d.v*dt,s=d.s+Math.cos(d.yaw)*d.v*dt
  // Bodies keep apart.
  for(const q of [{x:o.x,s:o.s,r:o.ride?.75:o.pet===d?.55:.5},...pack.filter(e=>e!==d&&e.here).map(e=>({x:e.x,s:e.s,r:.62}))]){
   const ux=x-q.x,us=s-q.s,r=Math.hypot(ux,us)
   if(r<q.r&&r>1e-4){const push=Math.min(q.r-r,dt*2.4)/r;x+=ux*push;s+=us*push}
  }
  [x,s]=settle(d.x,d.s,x,s)
  const went=Math.hypot(x-d.x,s-d.s)/dt;if(went<d.v*.5)d.v=damp(d.v,went,8,dt)
  d.x=x;d.s=s;d.at=nearest(x,s,d.at).at
 }
 return {
  pack,events,
  // Where the dogs start: beside the first stretch of trail, or already with a trekker who has met them.
  place(p,met){
   pack.forEach((d,i)=>{
    const known=i<met;d.met=known;d.mode='heel';d.until=0;d.sit=known?0:1;d.lie=0;still=0
    if(known){const q=lane(clampAt(p.at),0);put(d,p.x+Math.cos(q.yaw)*(i?-1.1:1.1)-Math.sin(q.yaw)*1.4,p.s-Math.sin(q.yaw)*(i?-1.1:1.1)-Math.cos(q.yaw)*1.4,q.yaw);[d.x,d.s]=settle(p.x,p.s,d.x,d.s);stand(d)}
    else{d.age=d.seen=0;d.coming=false;const at=clampAt(p.at+(i?36:6.5)*scale),q=lane(at,i?-1.3:1.35);const [x,s]=settle(...(a=>[a.x,a.s])(spot(at)),q.x,q.s);put(d,x,s,q.yaw+Math.PI+(i?-.5:.5))}
   })
  },
  nearest(x,s){return pack.filter(d=>d.here&&d.met).map(d=>({d,far:Math.hypot(d.x-x,d.s-s)})).sort((a,b)=>a.far-b.far)[0]},
  // A whistle brings them all, also those who have not met the trekker yet.
  call(){for(const d of pack)if(d.here){if(d.met){d.mode='greet';d.until=time+5}else d.seen=9;d.joy=1}},
  head:d=>d.model.bones.head.localToWorld(V(0,.09,-.07)),
  // o: the walker {x,s,at,facing,speed,ride,seated,photo,pet,forward,head,cold}, and the camera.
  step(dt,o,camera){
   if(!dt)return
   time+=dt;still=o.speed<.15?still+dt:0
   const last=crumbs.at(-1);if(!last||Math.hypot(last.x-o.x,last.s-o.s)>.8){if(last&&Math.hypot(last.x-o.x,last.s-o.s)>6)crumbs.length=0;crumbs.push({x:o.x,s:o.s});if(crumbs.length>90)crumbs.shift()}
   for(const d of pack){
    if(!d.here)continue
    const far=Math.hypot(o.x-d.x,o.s-d.s)
    if(far>44&&(d.met||d.i===0||d.seen>1.8||d.age>50)){
     // Left far behind, or the trekker jumped on the map: catch up out of sight, from down the trail.
     if(!d.met)d.seen=9
     const q=lane(clampAt(o.at-15*scale),d.i?-.5:.5),near=Math.hypot(q.x-o.x,q.s-o.s)<40;put(d,near?q.x:o.x-1.2,near?q.s:o.s-1.5,q.yaw)
    }
    d.model.root.visible=far<130
    if(far>130)continue
    const want=think(d,o,dt),seen=want.look&&o.head?o.head:null,arrived=want.x===undefined||Math.hypot(want.x-d.x,want.s-d.s)<(want.near??.3)+.12
    const down=want.rest&&arrived&&d.v<.12&&(want.face===undefined||Math.abs(wrap(want.face-d.yaw))<.5||d.sit>.5)
    d.lie=clamp(d.lie+(down&&want.rest==='lie'&&d.sit>.95?dt/1.3:-dt/.9),0,1);d.sit=clamp(d.sit+(down||d.lie>.3?dt/.85:-dt/.55),0,1)
    d.sniff=damp(d.sniff,want.sniff?1:0,3.5,dt);d.fond=damp(d.fond,want.fond?1:0,4,dt)
    d.joy=damp(d.joy,want.fond||want.happy?1:want.look?.42:.16,want.fond||want.happy?4:.7,dt)
    d.heat=damp(d.heat,clamp((d.v-2.2)/3,0,1)*.9+(d.sit>.6?.35:0)+.1,d.v>2.5?.25:.09,dt)
    d.tilt=damp(d.tilt,want.look&&d.go<.1&&Math.sin(time*.31+d.i*2.1)>.55?.3*(d.i?-1:1):0,4,dt);d.sleepy=damp(d.sleepy,d.lie>.9&&!want.look?1:0,.6,dt)
    d.bark=Math.max(0,d.bark-dt)
    if(d.bark<=0&&d.met&&Math.random()<dt*(want.happy?.7:d.mode==='lead'&&want.look?.12:.006)){d.bark=.22;events.push({type:'bark',dog:d})}
    move(d,want,o,dt)
    gait(d,d.gait,dt,surface,(x,s,yaw,i)=>events.push({type:'paw',x,s,yaw,i,dog:d}))
    posture(d,dt,time,surface,want.view?camera.position:seen)
    // Thinner fur, fewer layers, as the dog gets smaller on screen.
    const size=camera.position.distanceTo(d.model.root.position)
    const fur=size<3?18:size<6?14:size<11?9:size<22?5:2
    d.model.detail(o.light?Math.ceil(fur*.42):fur,time,clamp(d.v*.12+(o.wind??.2),0,.7),o.snow??0)
   }
  }
 }
}
