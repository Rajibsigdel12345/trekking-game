// Builds a kit trail with the kit's own code (kit/, unchanged) and gives the game
// its ground, limits and walls. The movement limits follow the kit's player.js.
import {MeshStandardMaterial,ObjectSpaceNormalMap,MathUtils,DefaultLoadingManager} from 'three'
import {World,MODEL_NAMES} from './kit/world.js'
import {Models} from './kit/models.js'
import {trail as T,height,pathX,pathY,bridgeAt,bridgeY,smooth,START} from './kit/terrain.js'
import {loadModels,library,base} from './kit-models.js'
import {snowfall,settled} from './materials.js'
import {kit,trek} from './game.js'
import {treadGround} from './tracks.js'
import {crags,cragged} from './crags.js'
import {settle} from './settle.js'
import {rim} from './kit-rim.js'
import {lakes} from './lake.js'
import {kitWater} from './kit-water.js'
import {kitPlants} from './kit-plants.js'
import {climate,setClimate,weathered} from './stone.js'
import {waterLevel} from './stream.js'
import {enrich,outline,drape} from './kit-more.js'
import {footbridge,bridgesNear} from './spans.js'
import {trekModels} from './trek-models.js'
import {cloudSea} from './cloudsea.js'
import {fields} from './fields.js'
import {hillside} from './hillside.js'
import {seat} from './seat.js'
import {needs} from './kit-needs.js'
import {strung} from './nature.js'

const detail=scale=>scale<.8?{ground:512,massif:2,plants:190,trees:20,far:130,near:30,treeNear:48}
 :scale<1?{ground:1024,massif:2,plants:300,trees:26,far:200,near:38,treeNear:66}
 :{ground:1024,massif:1,plants:420,trees:30,far:260,near:46,treeNear:88}

export async function kitScene(scene,scale,tell){
 // The kit asks for the ground and the mountains only when all models are there. Let their pictures come along now.
 const coming=['forest_floor','grass','meadow','moraine','rock','dirt','paving','snow'].map(n=>T.layers?.[n]??(n==='snow'?null:n)).filter(Boolean).flatMap(n=>[n,n+'_n']).map(n=>[n]).concat(T.far.map(n=>[n,'anonymous'])).map(([n,mode])=>{
  const i=new Image();if(mode)i.crossOrigin=mode;i.src=DefaultLoadingManager.resolveURL(`${base}textures/${n}.jpg`);return i
 })
 await loadModels(needs(T,MODEL_NAMES))
 trekModels(T)
 enrich(T,pathY,pathX)
 // Where the flags flap in the wind.
 for(const [a,b] of T.flags??[]){const t=(a[0]+b[0])/2;strung.push([pathX(t)+(a[1]+b[1])/2,t])}
 const models=new Models(base);models.items=library
 const world=new World(scene,models,detail(scale))
 // Only the still water is the kit's; whatever runs or falls comes from kit-water.js.
 world.streams=()=>{for(const L of T.lakes??[]){world.lake(L);if(L.shore){const m=world.scene.children.at(-1);m.geometry.dispose();m.geometry=outline(L,1.13,L.rt>60?240:96)}}}
 const hang=world.hang.bind(world);world.hang=()=>{world.hang=hang;drape(world,T)}
 let paused=performance.now()
 await world.build(base,async text=>{
  // Let the page draw its loading text without slowing the build.
  if(performance.now()-paused<250)return
  tell(text);await new Promise(r=>setTimeout(r));paused=performance.now()
 })
 coming.length=0
 const faces=rim(world,T,{height,pathX}),probe={uniforms:{},vertexShader:'',fragmentShader:''}
 faces?.onBeforeCompile(probe);const rockFace=probe.uniforms.uRock?.value
 // Weather snow settles on the kit ground as it does on the other trek.
 for(const m of world.own)if(m instanceof MeshStandardMaterial&&m.userData.textures){
  const build=m.onBeforeCompile
  m.onBeforeCompile=s=>{
   build(s);s.uniforms.snowfall=snowfall
   s.fragmentShader='uniform float snowfall;\n'+settled+'\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`trodden=clamp((w[5]+w[6])/max(w[0]+w[1]+w[2]+w[3]+w[4]+w[5]+w[6]+w[7],.01),0.,1.);
    float powder=laidSnow(vW.xz)*smoothstep(.5,.76,normalize(vN).y+(layNoise(vW.xz*1.3+vW.y)-.5)*.3);powder*=1.-trodden*.45*smoothstep(.5,.72,layNoise(vW.xz*3.7)*.6+layNoise(vW.xz*11.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.93),powder*.95);
    #include <roughnessmap_fragment>`)
   // Textures that would not show are not read.
   s.fragmentShader=s.fragmentShader.replace('vec3 n=textureGrad(gNor','vec3 n=length(vW-cameraPosition)>150.?vec3(0.,0.,1.):textureGrad(gNor')
    .replace('vec3 farC=texture(gFar,vec2(fu.x,1.-fu.y)).rgb','vec3 farC=dist<28.?nearC:textureGrad(gFar,vec2(fu.x,1.-fu.y),vec2(dx.x,-dx.y)/gBox.z,vec2(dy.x,-dy.y)/gBox.z).rgb')
   // From thirty metres on the hillside is painted from the sky; stones, turf and gullies are added at two sizes.
   s.fragmentShader=s.fragmentShader.replace('*(.75+.5*dot(nearC,vec3(.9)));',`*(.75+.5*dot(nearC,vec3(.9)));
    if(dist>28.){float rough=steep>.5?4.:w[1]+w[2]>w[3]+w[4]?1.:3.;vec2 far=steep>.5?side:xz;vec2 fdx=steep>.5?sx:dx,fdy=steep>.5?sy:dy;
     float g1=dot(textureGrad(gCol,vec3(far*.047,rough),fdx*.047,fdy*.047).rgb,vec3(.333)),g2=dot(textureGrad(gCol,vec3(far.yx*.0137+.4,4.),fdx.yx*.0137,fdy.yx*.0137).rgb,vec3(.333)),m1=dot(textureLod(gCol,vec3(.5,.5,rough),9.).rgb,vec3(.333)),m2=dot(textureLod(gCol,vec3(.5,.5,4.),9.).rgb,vec3(.333));
     farC*=clamp(1.+(g1/m1-1.)*.62+(g2/m2-1.)*.5,.45,1.7);}`)
    // Far off, steep rock and snow take the colour of the picture too, so that no seam shows where the mountains begin.
    .replace('smoothstep(28.,120.,dist)*(1.-min(path+w[4]*.75,1.))*.85','smoothstep(28.,120.,dist)*(1.-min(path*(1.-smoothstep(160.,300.,dist))+w[4]*.75*(1.-smoothstep(60.,190.,dist)),1.))*mix(.85,1.,smoothstep(120.,260.,dist))')
   // Where the path is cut into a slope its steep edge is rock, not gravel, and steep turf is not smeared either.
   s.fragmentShader=s.fragmentShader.replace('vec3 an=abs(vN);','vec3 fa=normalize(cross(dFdx(vW),dFdy(vW)));fa*=dot(fa,vN)<0.?-1.:1.;vec3 an=abs(normalize(normalize(vN)+fa*12.*(1.-smoothstep(25.,60.,length(vW-cameraPosition)))));').replace('for(int i=0;i<8;i++){ if(w[i]<.02) continue;','float face=smoothstep(.80,.58,an.y);w[4]+=(w[5]+w[6])*face;w[5]*=1.-face;w[6]*=1.-face;\n      for(int i=0;i<8;i++){ if(w[i]<.02) continue;').replace('bool wall=(i==4)&&steep>.5','bool wall=(i<5)&&steep>.5')
   // From a hundred metres on the ground wears the same rock as the mountains behind it.
   if(faces){
    Object.assign(s.uniforms,{uRock:{value:rockFace},gFarN:{value:faces.normalMap}})
    s.fragmentShader=s.fragmentShader.replace('void main() {','uniform sampler2D uRock,gFarN;float farK=0.,wallK=0.,wallH=0.;vec3 farN=vec3(0.,1.,0.);\n'+cragged(scale<.8)+'void main() {')
     .replace('#include <roughnessmap_fragment>',`farK=max(smoothstep(80.,150.,dist),smoothstep(26.,64.,dist)*smoothstep(.5,.9,w[4]/max(w[0]+w[1]+w[2]+w[3]+w[4]+w[5]+w[6]+w[7],.01)));
     if(farK>0.){
      vec2 fuv=vec2(fu.x,1.-fu.y),fgx=vec2(dx.x,-dx.y)/gBox.z,fgy=vec2(dy.x,-dy.y)/gBox.z;vec3 fc=textureGrad(gFar,fuv,fgx,fgy).rgb;farN=normalize(mix(normalize(vN),normalize(textureGrad(gFarN,fuv,fgx,fgy).xyz*2.-1.),smoothstep(90.,190.,dist)));
      fc*=mix(1.5,1.,smoothstep(.55,.9,fc.g)*.75);
      cragH=cragged(fc,vW,farN,dist)*farK;fc=mix(fc,vec3(.80,.85,.92),powder*.9);diffuseColor.rgb=mix(diffuseColor.rgb,fc,farK);
     }
     // Close by, a steep wall gets its hollows, beds and cracks: the ground itself is one smooth slope there.
     wallK=(1.-farK)*smoothstep(.76,.56,fa.y)*smoothstep(.45,.85,w[4]/max(w[0]+w[1]+w[2]+w[3]+w[4]+w[5]+w[6]+w[7],.01));
     if(wallK>.01){
      vec2 wp=abs(fa.x)>abs(fa.z)?vW.zy:vW.xy;
      // Only the broad forms of the rock picture count here; the fine grain is there already.
      float big=(textureLod(uRock,wp*vec2(1.,1.3)/47.,4.6).g-.41)*2.6,mid=(textureLod(uRock,(wp+vec2(wp.y*.35,0.))*vec2(1.,1.5)/19.+.37,4.2).g-.41)*2.4,fine=(textureLod(uRock,wp*vec2(1.,1.6)/6.3+.11,3.6).g-.41)*2.;
      // Beds of rock, never quite level and of uneven height, each one overhanging the next a little.
      float bed=(vW.y+wp.x*.13+big*5.+mid*1.6)/2.9,part=fract(bed),odd=fract(sin(floor(bed)*91.7)*437.5),lip=smoothstep(.0,.72+.2*odd,part)*(1.-smoothstep(.92,1.,part));
      wallH=big*3.2+mid*1.3+fine*.4+lip*(.15+.6*odd);
      float tone=(1.+big*1.5+mid*1.3+fine*.8)*mix(1.,.5+.65*lip,.25+.55*odd);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*clamp(tone,.32,1.55)*mix(vec3(1.),vec3(1.1,.98,.84),smoothstep(.05,.25,mid)*.6),wallK);
     }
     #include <roughnessmap_fragment>`)
     .replace(/normal=normalize\(\(viewMatrix\*vec4\(normalize\(normalize\(vN\)\+gN\*1\.15\),0\.\)\)\.xyz\);/,m=>m+'if(farK>0.){normal=normalize(mix(normal,normalize((viewMatrix*vec4(farN,0.)).xyz),farK));normal=cragRelief(normal,vViewPosition,cragH);}if(wallK>.01)normal=normalize(mix(normal,cragRelief(normal,vViewPosition,wallH),wallK));')
   }
   treadGround(s)
  }
  m.customProgramCacheKey=()=>'kitground'+(faces?'far':'')+(scale<.8)
 }
 // The stones of the two valleys: gneiss and slate towards Annapurna, slate and rusty quartzite in dry Manang.
 const {smoothstep}=MathUtils,dry=/tilicho/.test(trek)
 setClimate(climate({forest:(x,s)=>T.forestAt(s)*(dry?.35:1),metres:(y,s)=>kit.elevation(s,y),rock:h=>{const k=smoothstep(h,3000,4000);return dry?[.12,.4-.15*k,.34,.14+.15*k]:[.48-.2*k,.32-.18*k,.18,.05+.4*k]}}))
 // Side brooks that a log bridge crosses. The kit's own bridge is straight and stands beside the bend of the path.
 const logs=T.things.filter(q=>q[0]==='log_bridge').map(([,t])=>[t-.9,t+8.3]),planks=(x,s)=>logs.some(([a,b])=>s>a&&s<b)&&Math.abs(x-pathX(s))<1.2
 T.brooks=logs.map(([a,b])=>(a+b)/2)
 settle(world.scene,height)
 const water=kitWater(scene,world,T,{height,pathX,pathY})
 seat(world.scene,{ground:water.ground,pathX})
 const plants=kitPlants(scene,world,scale>=1,T.autumn)
 const plots=fields(scene,T.fields,{ground:water.ground,pathX},scale<.8?.6:scale<1?.8:1)
 const town=hillside(scene,T.town,{height,pathX,free:(t,d)=>!world.blocked(pathX(t)+d,-t,7)&&!T.bare?.(t,d)})
 const gone=[];world.scene.traverse(o=>{if(o.name==='log_bridge')gone.push(o)});for(const o of gone)o.removeFromParent()
 for(const [a,b] of logs){const n=Math.ceil((b-a)/.25);footbridge(scene,Array.from({length:n+1},(_,i)=>{const s=a+(b-a)*i/n;return {x:pathX(s),s,y:pathY(s)+.07}}),{ground:water.ground,seed:a|0})}
 // The steel bridge gets wooden boards, and beams of the same colour.
 for(const b of T.BRIDGES)if(b.model==='steel_bridge'){
  const n=Math.ceil(b.length/.5);footbridge(scene,Array.from({length:n+1},(_,i)=>{const s=b.t0+b.length*i/n;return {x:pathX(b.t0+b.length/2),s,y:bridgeY(s)+.035}}),{half:.5,boards:true,seed:b.t0})
  world.scene.traverse(o=>{if(o.name===b.model)for(const m of o.children)if(m.material.name==='frame_pink'){m.material=m.material.clone();m.material.color.set('#5d4430');m.material.roughness=.9}})
 }
 world.scene.traverse(o=>{if(o.isInstancedMesh)weathered(o)})
 for(const m of world.own)if(m instanceof MeshStandardMaterial&&m.normalMapType===ObjectSpaceNormalMap){
  const build=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=s=>{build(s);crags(s,scale<.8);s.uniforms.snowfall=snowfall;s.fragmentShader='uniform float snowfall;\n'+settled+'\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),laidSnow(vCrag.xz)*smoothstep(.5,.76,normalize(texture2D(normalMap,vNormalMapUv).xyz*2.-1.).y)*.9);\n#include <roughnessmap_fragment>')}
  m.customProgramCacheKey=()=>key+'crags'+(scale<.8)
 }
 scene.userData.lakes=lakes(world,T,{pathX,pathY},scale>=.8)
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
  if(planks(x,s))return pathY(s)+.07
  const h=height(x,-s)
  return Math.abs(x-pathX(s))<1.5?Math.max(h,pathY(s)+.05):h
 }
 function footing(x,s){
  let y=floor(x,s)
  if(onBridge(x,s)||planks(x,s))return y
  const limit=y+.35
  for(const q of slabs.get(cell(x,s))??[]){
   const dx=x-q.x,dz=q.s-s
   if(q.top>y&&q.top<limit&&Math.abs(dx*q.ux+dz*q.uz)<q.w&&Math.abs(dz*q.ux-dx*q.uz)<q.d)y=q.top
  }
  return y
 }
 // How much snow lies here, read from the ground the kit laid. Less than nothing on a bridge.
 const laid=new Map()
 world.scene.traverse(o=>{
  const g=o.geometry?.attributes;if(!g?.wb||g.wb.count!==41*59)return
  laid.set(Math.round(-g.position.getZ(0)),g)
 })
 const rows=[...laid.keys()].sort((a,b)=>a-b),first=rows[0],long=rows[1]-rows[0]
 function snowCover(x,s){
  if(onBridge(x,s)||planks(x,s))return -1
  const t0=first+Math.floor((s-first)/long)*long,g=laid.get(t0)
  if(!g)return 0
  const r=Math.max(0,Math.min(40,Math.round((s-t0)/long*40)))*59
  let c=0;while(c<57&&g.position.getX(r+c+1)<x)c++
  const k=Math.max(0,Math.min(1,(x-g.position.getX(r+c))/(g.position.getX(r+c+1)-g.position.getX(r+c)))),w=i=>g.wb.getW(r+c)*(1-k)+g.wb.getW(r+c+1)*k
  return Math.min(1,w()/1.1)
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
 // Metres from the boards of the nearest log bridge: nothing on them, and a big number far away.
 const boards=s=>logs.reduce((m,[a,b])=>Math.min(m,Math.max(a-s,s-b,0)),99)
 // How far before its boards the pillars of a bridge begin.
 const pillars=b=>b.model==='long_bridge'?9:b.model==='suspension_bridge'?8:4.5
 function confine(px,ps,nx,ns){
  let [x,s]=clear(nx,ns)
  const S=T.side,d=x-pathX(s)
  // The beach goes on into the shallows, a few steps and up to the thighs.
  const inside=(s,d)=>S.inside(s,d)||s<343.8&&d<17.8&&[1,2.4].some(k=>S.inside(s-k,d)||S.inside(s,d-k))&&waterLevel(pathX(s)+d,s)-floor(pathX(s)+d,s)<.75
  // Off the main trail: the steps down to the beach, and the beach itself.
  if(S&&(kit.onSide(px,ps)?!(s<S.gate-.3&&d<1.6)&&s>S.from:kit.onSide(x,s)&&s<S.gate)){
   if(inside(s,d))return [x,s]
   const across=px-pathX(s)
   if(inside(s,across))return [px,s]
   if(inside(ps,x-pathX(ps)))return [x,ps]
   return [px,ps]
  }
  s=Math.max(START-20,Math.min(T.walkEnd,s))
  // The last metres lead between the pillars of a bridge, like a funnel, so that nobody stops in front of one of them.
  const b=bridgeAt(s,16),before=b?Math.max(b.t0-s,s-b.t0-b.length,0):99,from=b?pillars(b):0,off=boards(s)
  // A log bridge has rails: nobody steps off it into the brook, and one comes to it between its posts.
  const lead=Math.min(.42+Math.max(0,before-from)*.6,.72+off*.6)
  const middle=b?pathX(s)+(pathX(b.t0+b.length/2)-pathX(s))*(1-smooth(from,from+6,before)):pathX(s)
  // Whoever comes from further out is led in as he walks, never pulled.
  const ease=Math.abs(px-middle)-Math.hypot(nx-px,ns-ps)*.8,room=Math.max(lead,ease),right=Math.min(T.rightRoom(s),room),left=Math.min(T.sideRoom(s),room)
  return [middle+Math.max(-left,Math.min(right,x-middle)),s]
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
 const clouds=T.clouds&&cloudSea(scene,T.clouds,{pathX,pathY},scale>=.85)
 // Where kitchen smoke comes out: at the ridge of every house, a little off its middle.
 const ridge=new Map(),top=n=>{if(!ridge.has(n))ridge.set(n,Math.max(...library[n].map(({geometry:g})=>{g.boundingBox??g.computeBoundingBox();return g.boundingBox.max.y})));return ridge.get(n)}
 const roofs=world.buildings.filter(b=>library[b.n]&&!/toilet|stall/.test(b.n)).map((b,i)=>{const u=b.w*(.14+.12*(i%3))*(i%2?1:-1);return {x:b.x+Math.cos(b.rot)*u,s:-b.z+Math.sin(b.rot)*u,y:b.y+top(b.n)-.35}}).concat(town.roofs.filter((_,i)=>i%3===0))
 const shrines=[...T.things.filter(q=>q[0]==='monastery').map(q=>({x:pathX(q[1])+q[2],s:q[1]})),...world.buildings.filter(b=>b.n==='gumba').map(b=>({x:b.x,s:-b.z}))]
 let last=performance.now()
 return {
  roofs,shrines,drawn:water.ground,
  // On a hanging bridge and just before it there is only one way to go.
  narrow(s){const b=bridgeAt(s,11);return !!b&&Math.max(b.t0-s,s-b.t0-b.length)<pillars(b)+1.5},
  obstacles:[],floor,footing,snowCover,blocked,confine,detour,world,bridged:(at,q)=>!!bridgeAt(q.s,2)||logs.some(([a,b])=>q.s>a-1.5&&q.s<b+1.5),
  woods:p=>T.forestAt(p.s)*(bridgeAt(p.s)?.3:1),
  river:p=>T.sound(p.s)[1],
  updateForest(x,s,resolution,weather){
   const now=performance.now(),{near,treeNear}=detail(resolution)
   Object.assign(world.q,{near,treeNear})
   const dt=Math.min(.1,(now-last)/1000);last=now
   world.update(dt,s,1300);clouds?.update(dt,s,weather)
   water.props.update(x,s);bridgesNear(x,s);plots(x,s);town.step(s);plants(x,s,resolution,near)
  }
 }
}
