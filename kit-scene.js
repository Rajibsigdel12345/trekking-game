// Builds a kit trail with the kit's own code (kit/, unchanged) and gives the game
// its ground, limits and walls. The movement limits follow the kit's player.js.
import {MeshStandardMaterial} from 'three'
import {World,MODEL_NAMES} from './kit/world.js'
import {Models} from './kit/models.js'
import {trail as T,height,pathX,pathY,bridgeAt,bridgeY,smooth,START} from './kit/terrain.js'
import {loadModels,library,base} from './kit-models.js'
import {snowfall} from './materials.js'
import {kit} from './game.js'

const detail=scale=>scale<.8?{ground:512,massif:2,plants:190,trees:20,far:130,near:30,treeNear:48}
 :scale<1?{ground:1024,massif:2,plants:300,trees:26,far:200,near:38,treeNear:66}
 :{ground:1024,massif:1,plants:420,trees:30,far:260,near:46,treeNear:88}

export async function kitScene(scene,scale,tell){
 await loadModels(MODEL_NAMES)
 const models=new Models(base);models.items=library
 const world=new World(scene,models,detail(scale))
 let paused=performance.now()
 await world.build(base,async text=>{
  // Let the page draw its loading text without slowing the build.
  if(performance.now()-paused<250)return
  tell(text);await new Promise(r=>setTimeout(r));paused=performance.now()
 })
 // Weather snow settles on the kit ground as it does on the other trek.
 for(const m of world.own)if(m instanceof MeshStandardMaterial&&m.userData.textures){
  const build=m.onBeforeCompile
  m.onBeforeCompile=s=>{
   build(s);s.uniforms.snowfall=snowfall
   s.fragmentShader='uniform float snowfall;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.93),snowfall*.85*smoothstep(.4,.8,normalize(vN).y));
    #include <roughnessmap_fragment>`)
  }
  m.customProgramCacheKey=()=>'kitground'
 }
 // Feet land on the kit's stone steps. Read back where it laid them.
 const slabs=new Map(),cell=(x,s)=>Math.floor(x)+4096*Math.floor(s)
 world.scene.traverse(g=>{
  if(!/^slab_/.test(g.name))return
  const {count,instanceMatrix:{array:m}}=g.children[0]
  for(let i=0;i<count;i++){
   const o=i*16,x=m[o+12],s=-m[o+14],w=Math.hypot(m[o],m[o+2]),d=Math.hypot(m[o+8],m[o+10])
   const slab={x,s,ux:m[o]/w,uz:m[o+2]/w,w:.47*w,d:.52*d,top:m[o+13]+.06*m[o+5]}
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
    const k=cell(x+a,s+b)
    if(!slabs.has(k))slabs.set(k,[])
    slabs.get(k).push(slab)
   }
  }
 })
 const onBridge=(x,s)=>bridgeAt(s,.2)&&Math.abs(x-pathX(s))<1.6
 function floor(x,s){
  if(onBridge(x,s))return bridgeY(s)
  const h=height(x,-s)
  return Math.abs(x-pathX(s))<1.5?Math.max(h,pathY(s)+.05):h
 }
 function footing(x,s){
  let y=floor(x,s)
  if(onBridge(x,s))return y
  const limit=y+.35
  for(const q of slabs.get(cell(x,s))??[]){
   const dx=x-q.x,dz=q.s-s
   if(q.top>y&&q.top<limit&&Math.abs(dx*q.ux+dz*q.uz)<q.w&&Math.abs(dz*q.ux-dx*q.uz)<q.d)y=q.top
  }
  return y
 }
 // Walls push the walker aside.
 function clear(x,s){
  for(const b of world.boxes){
   const dx=x-b.x,dz=-s-b.z
   if(Math.abs(dx)+Math.abs(dz)>26)continue
   const c=Math.cos(b.rot),n=Math.sin(b.rot),w=b.w/2+.35,l=b.l/2+.35
   let u=dx*c-dz*n,v=dx*n+dz*c
   if(Math.abs(u)>=w||Math.abs(v)>=l)continue
   if(w-Math.abs(u)<l-Math.abs(v))u=(u<0?-1:1)*w
   else v=(v<0?-1:1)*l
   x=b.x+u*c+v*n;s=-(b.z-u*n+v*c)
  }
  return [x,s]
 }
 function confine(px,ps,nx,ns){
  let [x,s]=clear(nx,ns)
  const S=T.side,d=x-pathX(s)
  // Off the main trail: the steps down to the beach, and the beach itself.
  if(S&&(kit.onSide(px,ps)?!(s<S.gate-.3&&d<1.6)&&s>S.from:kit.onSide(x,s)&&s<S.gate)){
   if(S.inside(s,d))return [x,s]
   const across=px-pathX(s)
   if(S.inside(s,across))return [px,s]
   if(S.inside(ps,x-pathX(ps)))return [x,ps]
   return [px,ps]
  }
  s=Math.max(START-20,Math.min(T.walkEnd,s))
  const b=bridgeAt(s,3),on=b?smooth(b.t0-3,b.t0,s)*smooth(b.t0+b.length+3,b.t0+b.length,s):0
  const narrow=Math.max(.42,1.2-on),right=on>.02?narrow:T.rightRoom(s),left=on>.02?narrow:T.sideRoom(s)
  return [pathX(s)+Math.max(-left,Math.min(right,x-pathX(s))),s]
 }
 function blocked(x,s,camera){
  if(!camera)return false
  return world.boxes.some(b=>{
   const dx=x-b.x,dz=-s-b.z,c=Math.cos(b.rot),n=Math.sin(b.rot)
   return Math.abs(dx*c-dz*n)<b.w/2+.3&&Math.abs(dx*n+dz*c)<b.l/2+.3
  })
 }
 // Assisted walking takes the kit's detour: down the steps, a pause at the fall, and back.
 let tour=null,toured=false
 function detour(p,dt){
  if(!kit.side)return
  const {at,look,wait}=T.tour,off=kit.onSide(p.x,p.s)
  if(p.s<at-15||p.s>at+50)toured=false
  if(tour&&!off&&!(p.s>at-1&&p.s<at+4))tour=null
  if(!tour&&!toured&&!off&&p.s>at&&p.s<at+3)tour={wait}
  if(!tour)return
  const along=kit.progress(p)
  if(along<kit.total-.6&&tour.wait===wait){
   const q=kit.sideAt(along+2)
   return {heading:Math.atan2(q.x-p.x,q.s-p.s)}
  }
  tour.wait-=dt
  if(tour.wait<=0){tour=null;toured=true;return}
  return {heading:Math.atan2(pathX(look[0])+look[1]-p.x,look[0]-p.s),stop:true}
 }
 let last=performance.now()
 return {
  obstacles:[],floor,footing,blocked,confine,detour,world,
  woods:p=>T.forestAt(p.s)*(bridgeAt(p.s)?.3:1),
  river:p=>T.sound(p.s)[1],
  updateForest(x,s,resolution){
   const now=performance.now(),{near,treeNear}=detail(resolution)
   Object.assign(world.q,{near,treeNear})
   world.update(Math.min(.1,(now-last)/1000),s,1300);last=now
  }
 }
}
