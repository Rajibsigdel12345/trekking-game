import * as T from 'three'
import {point,nearest,bearing,camps,first,end,datum,scale} from './classic.js'
import {features} from './mapped.js'
import {matrix,instances,wind,board,foundation,fading,always,never,leafReach} from './kit-models.js'
import {kitT,smooth,along} from './kit-ground.js'
import {water} from './materials.js'
import {riverCell,pondLevel,roof} from './valley.js'

// Ground cover, laid stones and village walls are planted in short stretches as
// the trekker approaches and removed again behind, so phones never hold them all.
let shrubPicture
const stretch=160,straw=new T.Color()
// Stone steps currently laid out, by unit cell, so feet can land on them.
const steps=new Map(),stepKey=(x,s)=>Math.floor(x)+4096*Math.floor(s)
export function stepHeight(x,s){
 let h=-Infinity
 for(const t of steps.get(stepKey(x,s))??[]){
  const dx=x-t.x,ds=s-t.s
  if(Math.abs(dx*t.cos-ds*t.sin)<t.w&&Math.abs(dx*t.sin+ds*t.cos)<t.d)h=Math.max(h,t.y)
 }
 return h
}
export function wayside(scene,ground,floorAt,solids){
 let all
 const known=()=>all??=solids()
 let seed=8129
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const house=(x,s,m)=>known().some(o=>(o.house||o.kit)&&Math.hypot(o.x-x,o.s-s)<o.r+m)
 const camp=(x,s,m)=>camps.some(c=>Math.hypot(c.x-x,c.s-s)<m)
 const bridged=at=>[...features.bridges,...features.fords].some(([a,b])=>at>a-7&&at<b+7)
 function plant(from,plants){
  let n=from*91+7
  const r=()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  const R=(a,b)=>a+(b-a)*r(),pick=a=>a[r()*a.length|0],lists={}
  const add=(k,m)=>(lists[k]??=[]).push(m)
  const spot=(at,d)=>{const p=point(at),a=bearing(point(at-6),point(at+6));return {x:p.x+d*Math.cos(a),s:p.s-d*Math.sin(a),a}}
  // Level stone steps. Gentle ground gathers its climb into proper risers.
  const riser=.15,laid=[]
  let row=0
  for(let at=from;at<from+stretch;at+=1.85){
   const t=kitT(at),p=point(at),q=point(at+8),o=point(at-8),slope=Math.abs(q.h-o.h)/16
   row++
   // The last short flight above the bridge has its own slabs.
   if(bridged(at)||at>1284&&at<1374)continue
   const mapped=features.stairs.some(([a,b])=>at>=a&&at<=b)||at>=0&&at<192
   // Above the mapped steps the path is trodden earth, with flights of stone where it climbs.
   const flight=slope>.3||slope>.17&&Math.sin(at*.021)+Math.sin(at*.0083)>.2
   const keep=mapped?1:at>1929?flight?.96:0:t<172?1:slope>.045?.96:.62
   if(r()>keep)continue
   const {x,s,a}=spot(at,0),sin=Math.sin(a),cos=Math.cos(a)
   const corner=Math.min(1,Math.max(.6,Math.hypot(q.x-o.x,q.s-o.s)*.28))
   const W=(t<172?2.3:1.85)*corner,base=floorAt(x,s)
   const y=slope*.46>riser?base+.03:Math.ceil(base/riser)*riser+.01
   const top=y+(row%3)*.005,step={x,s,sin,cos,w:W/2,d:.25,y:top}
   laid.push(step)
   for(let u=Math.floor(x-1.3);u<=x+1.3;u++)for(let v=Math.floor(s-1.3);v<=s+1.3;v++){
    const k=stepKey(u,v)
    if(!steps.has(k))steps.set(k,new Set())
    steps.get(k).add(step)
   }
   let u=-W/2
   while(u<W/2-.15){
    const w=Math.min(R(.45,.85),W/2-u+.05),m=u+w/2
    add('slab_'+pick('abcd'),matrix(x+m*cos,top-.05*2.2,s-m*sin,-a+(r()<.5?Math.PI:0),w*.98,2.2,R(.48,.55)))
    u+=w
   }
  }
  for(let at=from;at<from+stretch;at+=2.5)for(const side of [-1,1]){
   const t=kitT(at)
   if(bridged(at)||r()<(t<172?.75:at>1929?.8:t<760?.3:.72))continue
   const {x,s}=spot(at,side*R(1.25,1.55))
   if(nearest(x,s).distance>1.15&&!camp(x,s,3.4))add('edge_'+pick('ab'),matrix(x,ground(x,s)+R(.02,.1),s,R(0,6),R(.3,.6),R(.2,.38),R(.26,.42)))
  }
  // Low terrace walls through the village.
  if(from<960)for(let at=Math.max(from,70);at<Math.min(from+stretch,900);at+=7.8){
   const {x,s,a}=spot(at,-2.35),e=spot(at+3.5,-2.35),b=spot(at-3.5,-2.35)
   if(house(x,s,.6)||nearest(x,s).distance<2.1||camp(x,s,6)||Math.abs(ground(e.x,e.s)-ground(b.x,b.s))>1.1)continue
   const tilt=Math.atan2(ground(e.x,e.s)-ground(b.x,b.s),Math.hypot(e.x-b.x,e.s-b.s))
   // Seven metres of wall must not run across a bend in the path.
   const clear=[-3.4,-2.3,-1.2,0,1.2,2.3,3.4].every(k=>nearest(x+Math.sin(a)*k,s+Math.cos(a)*k).distance>1.35)
   if(clear)add('dry_wall',matrix(x,Math.min(ground(x,s),ground(e.x,e.s),ground(b.x,b.s))-.25,s,Math.PI/2-a,1,1,1,0,tilt*.5))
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
  // Single blades that move with the wind, thickest in the open and beside the path.
  cover(plants*1.5,()=>'blades_'+pick('ab'),11,t=>t<172?.7:1-woods(t)*.45-smooth(900,1010,t)*.45,1.5)
  cover(plants,'grass_tuft',15,t=>smooth(800,760,t)*(t<175?.9:.5))
  cover(plants*1.1,'tussock',26,t=>smooth(712,770,t)*(1-smooth(860,1010,t)*.72))
  cover(plants*(from>1500?.75:.3),'shrub',34,t=>t>770?0:(t<172?.5:1)*(1-smooth(690,770,t)*.8),from>1500?2:2.8)
  const group=new T.Group()
  for(const [k,m] of Object.entries(lists))for(const mesh of instances(k,m,{shadow:/dry|edge|marigold/.test(k)})){
   // Dry mountain grass is straw, not orange.
   if(k==='tussock')m.forEach((_,i)=>mesh.setColorAt(i,straw.setRGB(.95,1,1.7).multiplyScalar(.75+i*37%100/220)))
   if(/^blades/.test(k))m.forEach((o,i)=>{
    const [x,,z]=o.elements.slice(12,15),dry=smooth(600,800,kitT(nearest(x,-z).at)),v=.8+i*53%100/250
    mesh.setColorAt(i,straw.setRGB((.27+.38*dry)*v,(.4+.1*dry)*v,(.09+.1*dry)*v))
   })
   if(k==='shrub')mesh.material=shrubPicture??=fading(mesh.material,leafReach,always)
   group.add(mesh)
  }
  group.userData.bushes=lists.shrub??[]
  group.userData.steps=laid
  scene.add(group)
  return group
 }
 const patches=[]
 for(let from=Math.ceil(first/stretch)*stretch;from<end;from+=stretch)patches.push({from,middle:point(from+stretch/2),group:null})

 // Small kit boards point the way between the camps.
 for(const at of [-3400,-2200,-1240,-480,282,780,1550,2050,4170,5180,6800,8230,9710,11210,12620,14980,16600,18360,20050]){
  const p=point(at),a=bearing(point(at-5),point(at+5)),x=p.x+2.15*Math.cos(a),s=p.s-2.15*Math.sin(a)
  board(scene,'WAY TO ABC \u2191',((end-at)/1000).toFixed(1)+' km',x,ground(x,s),s,-a,.42,'Annapurna trail')
 }
 // Shrubs near the trekker have real stems and leaves.
 const room=300,bushes=['bush_a','bush_b'].flatMap(k=>instances(k,Array(room).fill(new T.Matrix4())))
 for(const m of bushes){m.material=fading(m.material,never,leafReach);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;scene.add(m)}
 let lastX=Infinity,lastS=Infinity,lastReach=0
 function growBushes(x,s){
  lastX=x;lastS=s;lastReach=leafReach.value
  const close=[]
  for(const p of patches)for(const m of p.group?.userData.bushes??[]){
   const d=Math.hypot(m.elements[12]-x,m.elements[14]+s)
   if(d<lastReach+5)close.push([d,m])
  }
  close.sort((a,b)=>a[0]-b[0])
  for(const m of bushes)m.count=0
  for(const [,m] of close){
   // The same shrub must get the same model every time.
   const mesh=bushes[Math.abs(Math.floor(m.elements[12]*7))%2]
   if(mesh.count<room)mesh.setMatrixAt(mesh.count++,m)
  }
  for(const m of bushes){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.count)m.computeBoundingSphere()}
 }
 let detail=0
 return (x,s,scale)=>{
  const plants=scale>1?460:scale===1?380:scale>.8?240:120,reach=scale<.8?46:64
  if(plants!==detail){
   detail=plants
   for(const p of patches)if(p.group){clear(p);p.group=null}
  }
  // One new stretch per frame keeps walking smooth.
  let budget=1,changed=false
  for(const p of patches){
   const d=Math.hypot(p.middle.x-x,p.middle.s-s)
   if(!p.group&&d<reach&&(budget-->0||d<30)){p.group=plant(p.from,plants);changed=true}
   else if(p.group&&d>reach+30){clear(p);p.group=null}
  }
  if(changed||leafReach.value!==lastReach||Math.hypot(x-lastX,s-lastS)>3)growBushes(x,s)
 }
 function clear(p){
  for(const t of p.group.userData.steps)for(let u=Math.floor(t.x-1.3);u<=t.x+1.3;u++)for(let v=Math.floor(t.s-1.3);v<=t.s+1.3;v++){
   const k=stepKey(u,v),cell=steps.get(k)
   if(cell?.delete(t)&&!cell.size)steps.delete(k)
  }
  scene.remove(p.group);for(const m of p.group.children)m.dispose()}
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
 const [name,wide,half]=camp.at===0&&k<0?['house_a',.88,4]:camp.at<1500?['lodge_teal',.82,4]:roof(camp.at)
 put(name,matrix(X,y+.06,S,turn,wide,1,1),900)
 // Stone footing where the ground falls away under the plinth.
 foundation(ground,box,X,y-.1,S,6.7,half*2,-angle)
 const prop=(name,u,v,r=0)=>{const p=pos(-k*u,0,v);put(name,matrix(p.x,ground(p.x,-p.z),-p.z,turn+r),120)}
 if(k>0){prop('bench',4.35,-half*.5);prop('doko',4.3,half*.3)}
 else prop('firewood',4.3,half*.55,Math.PI/2)
 if(alpine)flags.strand(pos(-k*3.95,3,-half+.3),pos(-k*3.95,3,half-.3),.35)
}

// Every mapped waterfall, run down the real slope it stands on.
export function cascades(scene,ground){
 // Away from the path the ground is drawn in eight-unit triangles; follow those, not the finer grid.
 const drawn=(x,s)=>{
  const fine=ground(x,s),d=nearest(x,s).distance
  if(d<20)return fine
  const i=Math.floor(x/8)*8,j=Math.floor(s/8)*8,u=(x-i)/8,v=(s-j)/8,b=ground(i+8,j),c=ground(i,j+8)
  const wide=u+v<=1?ground(i,j)*(1-u-v)+b*u+c*v:ground(i+8,j+8)*(u+v-1)+b*(1-v)+c*(1-u)
  return d<36?Math.max(fine,wide):wide
 }
 const slope=(x,s)=>[(drawn(x+3,s)-drawn(x-3,s))/6,(drawn(x,s+3)-drawn(x,s-3))/6]
 const xyz=[],uv=[],indices=[]
 features.falls.forEach(([x,s],n)=>{
  const far=T.MathUtils.smoothstep(along(x,s).distance,12,70),base=drawn(x,s)
  const go=sign=>{const [a,b]=slope(x,s),g=Math.hypot(a,b);if(g<.3)return false;x+=sign*a/g;s+=sign*b/g;return true}
  for(let i=0;i<60&&drawn(x,s)-base<12+far*45&&go(1);i++);
  let line=[]
  for(let i=0;i<150&&nearest(x,s).distance>1.7;i++){line.push([x,s]);if(!go(-1))break}
  if(line.length<5)return
  for(let k=0;k<4;k++)line=line.map((p,i)=>i&&i<line.length-1?[0,1].map(c=>(line[i-1][c]+2*p[c]+line[i+1][c])/4):p)
  const first=xyz.length/3
  line.forEach(([x,s],i)=>{
   const [a,b]=[line[Math.max(0,i-1)],line[Math.min(line.length-1,i+1)]],dx=b[0]-a[0],ds=b[1]-a[1],l=Math.hypot(dx,ds)||1
   const w=(.55+far*1.1)*(.75+.5*i/line.length+.2*Math.sin(i*.5+n))
   for(let c=0;c<=4;c++){
    const side=c/2-1,X=x+ds/l*side*w,S=s-dx/l*side*w
    xyz.push(X,drawn(X,S)+.16+far*.3,-S);uv.push(side*1.08,i)
   }
   if(i)for(let c=0;c<4;c++){const a=first+i*5+c;indices.push(a-5,a-4,a,a,a-4,a+1)}
  })
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 scene.add(new T.Mesh(g,water(true)))
 for(const [x,s,r] of features.ponds){
  const pond=new T.Mesh(new T.CircleGeometry(r*.8+1.5,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#2c3632',roughness:.24}))
  pond.position.set(x,(pondLevel(x,s)-datum)/scale,-s)
  scene.add(pond)
 }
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
   mist.position.set(x,(p.h-datum)/scale+11+14*Math.sin(i*4.1),-s)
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
   mist.material.opacity=T.MathUtils.smoothstep(distance,20,64)*(air.night?.06:.2+.05*air.w)
  }
 }
}
