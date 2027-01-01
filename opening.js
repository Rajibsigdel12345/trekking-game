// The opening. The camera flies over the best places of the trek, then comes down to the trekker and becomes the
// player's own view. Any key, click or tap ends it. Someone who comes back in the middle of a trek only gets the landing.
import {CatmullRomCurve3,Quaternion,Vector3} from 'three'

// Per trek: flights over the goal and over a place on the way. fly and look are points [metres along the path, metres
// to the side, metres above the ground there]; the camera moves evenly through them.
const films={
 classic:[{fly:[[19300,-60,95],[19900,-20,70],[20350,10,52]],look:[[20906,0,60]],sec:6.2,fov:50},{fly:[[-3990,46,44],[-3880,40,30],[-3770,34,24]],look:[[-3700,0,4],[-3600,0,2]],sec:4.8,fov:58}],
 south:[{fly:[[1318,78,34],[1412,44,20]],look:[[1580,-150,66],[1600,-90,72]],sec:6.2,fov:52},{fly:[[36,-54,46],[84,-34,34]],look:[[124,0,2],[140,0,4]],sec:4.8,fov:54}],
 north:[{fly:[[955,16,27],[1050,8,14]],look:[[1330,120,84],[1340,130,92]],sec:6.2,fov:52},{fly:[[300,-18,26],[336,-14,16]],look:[[362,18,14]],sec:4.8,fov:56}],
 tilicho:[{fly:[[1010,-20,62],[1085,20,36]],look:[[1190,20,0]],sec:6.2,fov:54},{fly:[[462,-62,34],[506,-46,30]],look:[[560,0,6]],sec:4.8,fov:56}],
 ebc:[{fly:[[1850,34,60],[1960,16,36]],look:[[2300,0,60]],sec:6.2,fov:54},{fly:[[1322,30,62],[1392,16,40]],look:[[1470,0,14]],sec:4.8,fov:54}],
 mardi:[{fly:[[690,-44,74],[790,-16,52]],look:[[1000,0,56]],sec:6.2,fov:54},{fly:[[1270,26,46],[1370,10,30]],look:[[1512,0,44]],sec:4.8,fov:54}],
 manaslu:[{fly:[[930,-78,58],[1010,-70,36]],look:[[1090,-14,10],[1160,-6,30]],sec:6.2,fov:54},{fly:[[326,18,46],[366,8,32]],look:[[418,-56,14]],sec:4.8,fov:58}],
 phoksundo:[{fly:[[1330,34,54],[1220,44,32]],look:[[1000,70,0]],sec:6.4,fov:56},{fly:[[866,16,46],[836,6,32]],look:[[764,-68,8]],sec:4.8,fov:58}],
 langtang:[{fly:[[900,34,66],[1020,18,44]],look:[[1252,0,34]],sec:6.2,fov:54},{fly:[[806,18,32],[846,6,22]],look:[[891,-54,12]],sec:4.8,fov:56}]
}
const cut=.34,landing=6.4
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}

export function opening({camera,spot,floor,trek,name,region,facts}){
 const box=document.createElement('div');box.id='film';box.hidden=true
 box.innerHTML='<i class="bar"></i><i class="bar"></i><div class="words"></div><b class="veil"></b><button type="button">Skip</button>'
 document.body.append(box)
 const words=box.querySelector('.words'),veil=box.querySelector('.veil'),centre=new Vector3(),aim=new Vector3(),place=new Vector3(),turn=new Quaternion(),lens={near:camera.near,fov:camera.fov}
 let shots=[],n=-1,time=0,on=false,leaving=0,fade=0,done=null,here=''
 const at=([t,d,h])=>{
  const a=spot(t),b=spot(t+4),q=Math.atan2(b.x-a.x,b.s-a.s),x=a.x+d*Math.cos(q),s=a.s-d*Math.sin(q)
  return new Vector3(x,floor(x,s)+h,-s)
 }
 const line=points=>{const v=points.map(at);return v.length>1?new CatmullRomCurve3(v,false,'centripetal'):{getPoint:(k,out)=>out.copy(v[0])}}
 // Whatever the way down is, it stays clear of the ground: lift it where needed and share the lift with its neighbours.
 function clear(points,gap){
  let lift=points.map((v,i)=>Math.max(0,floor(v.x,-v.z)+gap(i/(points.length-1))-v.y))
  for(let k=0;k<14;k++)lift=lift.map((v,i)=>Math.max(v*.999,((lift[i-1]??v)+v+(lift[i+1]??v))/3))
  lift[lift.length-1]=0
  points.forEach((v,i)=>v.y+=lift[i])
  return new CatmullRomCurve3(points,false,'centripetal')
 }
 function down({x,y,s,yaw}){
  // From high beside the trekker round to the place behind the shoulder.
  const N=30,points=[]
  for(let i=0;i<=N;i++){
   const k=1-i/N,a=yaw+Math.PI+1.45*k**1.8,r=3.4+84*k**1.65
   points.push(new Vector3(x+r*Math.sin(a),y+2.1+62*k**1.55,-(s+r*Math.cos(a))))
  }
  return clear(points,u=>1.2+5*smooth(1,.72,u))
 }
 function show(shot){
  words.className='words '+shot.style;words.innerHTML=shot.text
  void words.offsetWidth;words.classList.add('on')
 }
 function next(hero){
  n++;time=0
  if(n>=shots.length)return end()
  const shot=shots[n]
  if(shot.fly){shot.way??=line(shot.fly);shot.to??=line(shot.look)}
  else shot.way=down(hero)
  show(shot)
 }
 function end(){
  on=false;fade=1;box.classList.add('leaving');document.body.classList.remove('filming')
  camera.near=lens.near;camera.updateProjectionMatrix();done?.();done=null
 }
 const skip=()=>{if(on&&!leaving)leaving=1e-6}
 box.querySelector('button').onclick=skip
 addEventListener('keydown',e=>{if(!on)return;skip();if(['Escape','Space','Enter'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation()}},true)
 addEventListener('pointerdown',()=>skip(),true)
 return {
  get on(){return on},get centre(){return centre},get shot(){return n},
  // The trekker is in the picture only from the landing on.
  get landing(){return on&&!shots[n]?.fly},
  start({whole,stop,height,goal},after){
   here=`<small>${stop} · ${height.toLocaleString('en-US')} m</small><p>${goal}</p>`
   shots=[...(whole?films[trek]??[]:[]),{sec:landing}].map((s,i,all)=>({...s,
    style:s.fly?i?'low':'title':'low',
    text:s.fly?i?`<p>${facts}</p>`:`<small>${region} · Nepal</small><h1>${name}</h1>`:all.length>1?here:`<small>${region} · Nepal</small><h1 class="less">${name}</h1><p>${goal}</p>`}))
   n=-1;on=true;leaving=0;done=after;box.hidden=false;box.classList.remove('leaving','open');veil.style.opacity=1;document.body.classList.add('filming')
  },
  skip,
  step(dt){
   if(on){time+=dt;if(leaving)leaving+=dt}
   else if(!box.hidden){fade=Math.max(0,fade-dt/.5);veil.style.opacity=leaving?fade:0;if(!fade)box.hidden=true}
  },
  // Called with the camera where the game wants it; the last flight ends exactly there.
  compose(hero){
   if(!on)return
   if(n<0||(time>=shots[n].sec&&!leaving))next(hero)
   if(leaving>.22){leaving=1;end();veil.style.opacity=1;return}
   if(!on)return
   const shot=shots[n],k=clamp(time/shot.sec),game=place.copy(camera.position),fov=camera.fov
   turn.copy(camera.quaternion)
   if(shot.fly){
    shot.way.getPoint(k,camera.position);shot.to.getPoint(k,aim)
    camera.fov=shot.fov;camera.lookAt(aim);centre.copy(camera.position)
   }else{
    const w=smooth(.5,.97,k),far=(1-k)**2
    shot.way.getPoint(1-(1-k)**1.2,camera.position)
    aim.set(hero.x+24*far*Math.sin(hero.yaw),hero.y+1.5,-(hero.s+24*far*Math.cos(hero.yaw)))
    camera.lookAt(aim)
    camera.position.lerp(game,w);camera.quaternion.slerp(turn,w);camera.fov=fov+(46-fov)*(1-w)
    centre.set(hero.x,hero.y,-hero.s)
    if(k>.86)words.classList.remove('on')
    box.classList.toggle('open',k>.8)
   }
   camera.near=k<1&&shot.fly?.6:lens.near;camera.updateProjectionMatrix()
   const dark=Math.max(1-time/cut,shot.fly?1-(shot.sec-time)/cut:0,leaving/.2)
   veil.style.opacity=clamp(dark).toFixed(3)
  }
 }
}
