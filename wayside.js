import * as T from 'three'
import {point,nearest,bearing,route,camps} from './game.js'
import features from './data/valley.json' with {type:'json'}
import {matrix,instances,wind} from './kit-models.js'
import {kitT,smooth} from './kit-ground.js'
import {water} from './materials.js'
import {riverCell} from './valley.js'

// Ground cover, laid stones and village walls are planted in short stretches as
// the trekker approaches and removed again behind, so phones never hold them all.
const stretch=320
export function wayside(scene,ground,footing,box,objects){
 let seed=8129
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const house=(x,s,m)=>objects.some(o=>o.house&&Math.hypot(o.x-x,o.s-s)<o.r+m)
 const camp=(x,s,m)=>camps.some(c=>Math.hypot(c.x-x,c.s-s)<m)
 const bridged=at=>features.bridges.some(([a,b])=>at>a-7&&at<b+7)
 const stepped=at=>at<196||features.stairs.some(([a,b])=>at>a-3&&at<b+3)||bridged(at)
 function plant(from,plants){
  let n=from*91+7
  const r=()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  const R=(a,b)=>a+(b-a)*r(),pick=a=>a[r()*a.length|0],lists={}
  const add=(k,m)=>(lists[k]??=[]).push(m)
  const spot=(at,d)=>{const p=point(at),a=bearing(point(at-6),point(at+6));return {x:p.x+d*Math.cos(a),s:p.s-d*Math.sin(a),a}}
  // Laid slabs, flush with the ground the trekker walks on.
  for(let at=from;at<from+stretch;at+=4.6){
   const t=kitT(at)
   if(stepped(at)||r()>(t<172?.96:t<780?.42:.16))continue
   const {x,s,a}=spot(at,0),W=t<172?2.1:1.6
   const pitch=Math.atan(ground(x+.5*Math.sin(a),s+.5*Math.cos(a))-ground(x-.5*Math.sin(a),s-.5*Math.cos(a)))
   if(Math.abs(pitch)>.6)continue
   let u=-W/2
   while(u<W/2-.15){
    const w=Math.min(R(.45,.85),W/2-u+.05),q=u+w/2,X=x+q*Math.cos(a),S=s-q*Math.sin(a)
    if(nearest(X,S).distance<1.3)add('slab_'+pick('abcd'),matrix(X,ground(X,S)-.045,S,-a+R(-.05,.05),w*.98,1,R(.47,.56),pitch,Math.atan(ground(X+.3*Math.cos(a),S-.3*Math.sin(a))-ground(X-.3*Math.cos(a),S+.3*Math.sin(a)))/.6*.5))
    u+=w
   }
  }
  for(let at=from;at<from+stretch;at+=5)for(const side of [-1,1]){
   const t=kitT(at)
   if(bridged(at)||r()<(t<172?.75:t<760?.3:.72))continue
   const {x,s}=spot(at,side*R(1.25,1.55))
   if(nearest(x,s).distance>1.15&&!camp(x,s,3.4))add('edge_'+pick('ab'),matrix(x,ground(x,s)+R(.02,.1),s,R(0,6),R(.3,.6),R(.2,.38),R(.26,.42)))
  }
  // Low terrace walls through the village.
  if(from<960)for(let at=Math.max(from,70);at<Math.min(from+stretch,900);at+=15.6){
   const {x,s,a}=spot(at,-2.35),e=spot(at+7,-2.35),b=spot(at-7,-2.35)
   if(house(x,s,.6)||nearest(x,s).distance<2.1||camp(x,s,6)||Math.abs(ground(e.x,e.s)-ground(b.x,b.s))>1.1)continue
   const tilt=Math.atan2(ground(e.x,e.s)-ground(b.x,b.s),Math.hypot(e.x-b.x,e.s-b.s))
   add('dry_wall',matrix(x,Math.min(ground(x,s),ground(e.x,e.s),ground(b.x,b.s))-.25,s,Math.PI/2-a,1,1,1,0,tilt*.5))
   const m=spot(at,-3.1)
   if(r()<.6)add('marigold',matrix(m.x,ground(m.x,m.s),m.s,R(0,6),R(.8,1.35)))
   const f=spot(at+4,R(2.1,2.9))
   if(r()<.6&&!house(f.x,f.s,.1)&&!camp(f.x,f.s,3))add('marigold',matrix(f.x,ground(f.x,f.s),f.s,R(0,6),R(.7,1.25)))
  }
  const cover=(count,k,spread,chance,low=1.6)=>{
   for(let i=0;i<count;i++){
    const at=from+r()*stretch,t=kitT(at),d=(r()<.5?-1:1)*(low+r()**1.8*spread),keep=r()<chance(t),turn=R(0,6),size=R(.65,1.35)
    const {x,s}=spot(at,d)
    if(!keep||nearest(x,s).distance<low-.15||house(x,s,-.4)||camp(x,s,3.6)||riverCell(x,s)&&ground(x+1,s)-ground(x,s)>.4)continue
    const near=nearest(x,s).distance
    add(typeof k==='function'?k():k,matrix(x,ground(x,s)-.02,s,turn,size*Math.min(1,.45+near*.2)))
   }
  }
  const woods=t=>smooth(168,200,t)*smooth(770,715,t)
  cover(plants*.55,()=>'fern_'+pick('ab'),13,t=>woods(t)*.95)
  cover(plants,'grass_tuft',15,t=>smooth(800,760,t)*(t<175?.9:.5))
  cover(plants*1.1,'tussock',26,t=>smooth(712,770,t)*(1-smooth(860,1010,t)*.72))
  cover(plants*.3,'shrub',34,t=>t>770?0:(t<172?.5:1)*(1-smooth(660,770,t)*.8),2.8)
  const group=new T.Group()
  for(const [k,m] of Object.entries(lists))for(const mesh of instances(k,m,{shadow:/dry|edge|marigold/.test(k)}))group.add(mesh)
  scene.add(group)
  return group
 }
 const patches=[]
 for(let from=0;from<route.distanceMeters;from+=stretch)patches.push({from,middle:point(from+stretch/2),group:null})

 // Painted trail arrows have transparent backgrounds so the rock stays visible.
 function marker(painted){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=128
  const ctx=canvas.getContext('2d')
  if(!painted){
   ctx.fillStyle='#215473';ctx.fillRect(0,0,512,128)
   ctx.strokeStyle='#81a9af';ctx.strokeRect(6,6,500,116)
  }
  ctx.fillStyle='#fff4d8'
  ctx.font='bold 72px sans-serif'
  ctx.fillText('WAY TO ABC',22,90,382)
  ctx.beginPath();ctx.moveTo(416,59);ctx.lineTo(455,14);ctx.lineTo(494,59);ctx.lineTo(466,59);ctx.lineTo(466,110);ctx.lineTo(444,110);ctx.lineTo(444,59);ctx.fill()
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<3400;i++)ctx.fillRect(rand()*512,rand()*128,rand()*3,rand()*4)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map,transparent:true,opacity:painted?.78:.96,depthWrite:false})
 }
 const blue=marker(false),chalk=marker(true)
 for(const at of [38,282,780,1550,2050,4170,5180,6800,8230,9710,11210,12620,14980,16600,18360,20050]){
  const p=point(at),a=bearing(point(at-5),point(at+5))
  const painted=at<1900||at===6800
  const r=painted?0:1.39
  const x=p.x+r*Math.cos(a),s=p.s-r*Math.sin(a),y=footing(x,s)
  const sign=new T.Mesh(new T.PlaneGeometry(1.12,.28),painted?chalk:blue)
  sign.rotation.set(painted?-Math.PI/2:0,-a,0,'YXZ')
  if(!painted){
   box('timber',x,y+.76,s,.072,1.58,.072,-a)
   box('timber',x,y+1.4,s,1.15,.31,.11,-a)
  }
  sign.position.set(x-(painted?0:.061)*Math.sin(a),y+(painted?.016:1.4),-s+(painted?0:.061)*Math.cos(a))
  scene.add(sign)
 }
 let detail=0
 return (x,s,scale)=>{
  const plants=scale>1?460:scale===1?380:scale>.8?240:120,reach=scale<.8?46:64
  if(plants!==detail){
   detail=plants
   for(const p of patches)if(p.group){clear(p);p.group=null}
  }
  // One new stretch per frame keeps walking smooth.
  let budget=1
  for(const p of patches){
   const d=Math.hypot(p.middle.x-x,p.middle.s-s)
   if(!p.group&&d<reach&&(budget-->0||d<30))p.group=plant(p.from,plants)
   else if(p.group&&d>reach+30){clear(p);p.group=null}
  }
 }
 function clear(p){scene.remove(p.group);for(const m of p.group.children)m.dispose()}
}

// The kit's prayer flags: sagging cords with small cloths that move in the wind.
export function bunting(scene){
 const pos=[],col=[],flutter=[],idx=[],cords=[]
 const palette=['#23539B','#DAD7CD','#B02A2C','#2F7A46','#D9A82B'].map(c=>new T.Color(c))
 function strand(a,b,sag){
  const n=Math.max(4,Math.round(a.distanceTo(b)/.34))
  const at=u=>a.clone().lerp(b,u).setY(a.y+(b.y-a.y)*u-4*sag*u*(1-u))
  for(let i=0;i<n;i++){
   const p0=at((i+.05)/n),p1=at((i+.95)/n),c=palette[i%5],f=.8+.2*Math.sin(i*7.3),first=pos.length/3
   for(let r=0;r<=2;r++)for(let k=0;k<=2;k++){
    const p=p0.clone().lerp(p1,k/2)
    pos.push(p.x,p.y-r*.14,p.z);col.push(c.r*f,c.g*f,c.b*f);flutter.push(r/2,i*1.7+k*.9)
   }
   for(let r=0;r<2;r++)for(let k=0;k<2;k++){const q=first+r*3+k;idx.push(q,q+3,q+1,q+1,q+3,q+4)}
  }
  for(let i=0;i<24;i++)cords.push(...at(i/24).toArray(),...at((i+1)/24).toArray())
 }
 function finish(){
  const rope=new T.BufferGeometry()
  rope.setAttribute('position',new T.Float32BufferAttribute(cords,3))
  scene.add(new T.LineSegments(rope,new T.LineBasicMaterial({color:'#b9b3a4'})))
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('sway',new T.Float32BufferAttribute(flutter,2))
  g.setIndex(idx);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9})
  mat.onBeforeCompile=s=>{
   s.uniforms.uWind=wind
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 sway;uniform float uWind;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat sw=sin(uWind*3.1+sway.y)*.09+sin(uWind*1.3+sway.y*.23)*.10+.05;transformed.x+=sw*sway.x;transformed.z+=sw*.8*sway.x;transformed.y+=abs(sw)*.35*sway.x;')
  }
  const cloth=new T.Mesh(g,mat)
  cloth.castShadow=true
  scene.add(cloth)
 }
 return {strand,finish}
}

// Kit lodges face the trail at each camp, inside the game's existing footprints.
export function lodge(camp,k,angle,ground,box,objects,flags,put){
 const dx=Math.cos(angle),ds=-Math.sin(angle)
 const x=camp.x+dx*k*9,s=camp.s+ds*k*9
 if(nearest(x,s).distance<5.9)return
 const y=camp.at===0?ground(x,s):ground(camp.x,camp.s)
 // The guide stands on the right at Chhomrong, so that lodge is drawn further back.
 const back=camp.at===0&&k>0?2.6:0,X=x+dx*k*back,S=s+ds*k*back
 const pos=(u,h,v)=>new T.Vector3(X+dx*u+ds*v,y+h,-S-ds*u+dx*v)
 objects.push({x,s,r:4.4,house:true})
 const alpine=camp.at>17500,turn=-angle-k*Math.PI/2
 const [name,wide,half]=camp.at>20000?['lodge_red',.68,5.7]:alpine?['lodge_blue',.74,5.5]:camp.at===0&&k<0?['house_a',.88,4]:['lodge_teal',.82,4]
 put(name,matrix(X,y+.06,S,turn,wide,1,1),900)
 // Stone footing where the ground falls away under the plinth.
 box('drystone',X,y-3.1,S,6.7,6,half*2,-angle)
 const prop=(name,u,v,r=0)=>{const p=pos(-k*u,0,v);put(name,matrix(p.x,ground(p.x,-p.z),-p.z,turn+r),120)}
 if(k>0){prop('bench',4.35,-half*.5);prop('doko',4.3,half*.3)}
 else prop('firewood',4.3,half*.55,Math.PI/2)
 if(alpine)flags.strand(pos(-k*3.95,3,-half+.3),pos(-k*3.95,3,half-.3),.35)
}

// Kit waterfalls on the approach to Himalaya.
export function cascades(scene,ground){
 const center=point(10850),angle=.96,dx=Math.cos(angle),ds=-Math.sin(angle)
 const xyz=[],uv=[],indices=[]
 for(const [offset,wide,from,wob] of [[-8,.45,6,1],[-5.6,.8,5,2],[-3.4,.4,7,3],[-1,.95,5,4],[1.4,.5,6,7],[3.9,.75,6,5],[6.6,.4,5,8],[8.6,.65,6,6]]){
  const first=xyz.length/3
  for(let i=0;i<=120;i++){
   const r=from+i*.42
   const v=offset*(1.15-.008*r)+Math.sin(r*.23+wob)*.8+Math.sin(r*.71+wob*3)*.25
   const w=wide*(1.2-.6*i/120+.2*Math.sin(i*.14+wob))
   for(let c=0;c<=4;c++){
    const side=c/2-1,u=v+side*w,x=center.x-dx*r-ds*u,s=center.s-ds*r+dx*u
    xyz.push(x,ground(x,s)+.16,-s);uv.push(side*1.08,-r)
   }
   if(i)for(let c=0;c<4;c++){const a=first+i*5+c;indices.push(a-5,a-4,a,a,a-4,a+1)}
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 scene.add(new T.Mesh(g,water(true)))
}

// Soft valley cloud banks stay below the high ridges.
export function cloudBanks(scene){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')
 const fill=ctx.createRadialGradient(64,64,0,64,64,64)
 fill.addColorStop(0,'rgba(255,255,255,.72)')
 fill.addColorStop(.6,'rgba(255,255,255,.26)')
 fill.addColorStop(1,'rgba(255,255,255,0)')
 ctx.fillStyle=fill;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(canvas)
 const banks=[]
 for(const at of [5800,10900,12400,15300,18000,20200,20900]){
  const p=point(at)
  for(let i=0;i<16;i++){
   const a=i*2.4,r=75+45*Math.sin(i*3.74+at)
   const mat=new T.SpriteMaterial({map,color:0xdfe8ec,transparent:true,depthWrite:false})
   const mist=new T.Sprite(mat)
   const x=p.x+r*Math.cos(a),s=p.s+r*Math.sin(a)
   mist.position.set(x,(p.h-route.start)/8+11+14*Math.sin(i*4.1),-s)
   mist.scale.set(62+20*Math.sin(i),17+6*Math.cos(i),1)
   scene.add(mist);banks.push({mist,x})
  }
 }
 return (pos,air,time,enabled,tint)=>{
  for(const {mist,x} of banks){
   mist.position.x=x+6*Math.sin(time*.033+x)
   const distance=mist.position.distanceTo(pos)
   mist.visible=enabled&&distance>20&&distance<350
   mist.material.color.copy(tint)
   mist.material.opacity=T.MathUtils.smoothstep(distance,20,64)*(air.night?.09:.36+.04*air.w)
  }
 }
}
