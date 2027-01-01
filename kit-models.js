// Loads the abc-trail-kit models once, shares their materials and builds
// instanced copies that are culled by map cell. Adapted from the kit's models.js.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {snowfall,walkers,lamps,settled} from './materials.js'
import {settle,slab,slabLook,stoneSurfaces,weathered} from './stone.js'
import {bush,bambooClump,crown,birchLeaves} from './foliage.js'

export const base='/trail/'
export const wind={value:0}
const names=['house_a','house_b','house_c','lodge_blue','lodge_teal','lodge_red','chorten','shrine','suspension_bridge','rock_overhang','doko','firewood','bench','abc_sign','dry_wall','bamboo','fern_a','fern_b','grass_tuft','tussock','marigold','shrub','far_pine','far_fir','far_rhodo','boulder_a','boulder_b','boulder_c','boulder_big','boulder_alpine','edge_a','edge_b','pine_a','pine_b','fir_a','rhodo_a','rhodo_b','birch_a','birch_b','boulder_pale_a','boulder_pale_b','cairn']
const leaves=/branch|spray|frond|tuft|tussock|marigold|bb_/
const snowy=/^(paving|rock|slate|roof_.*|wall_dry|rock_pale|concrete|falls_cliff)$/
const items={},shared={},lit=[]

// A patch of single grass blades, about a metre wide. Each blade is a thin bent strip that narrows to its
// tip; the shader below bends it in gusts and away from whoever walks through.
function blades(count,seed){
 const r=()=>(seed=seed*16807%2147483647)/2147483647,pos=[],nor=[],col=[],bend=[],index=[]
 for(let i=0;i<count;i++){
  const a=r()*6.283,far=Math.sqrt(r())*.62,x=far*Math.cos(a),z=far*Math.sin(a)
  const turn=r()*6.283,c=Math.cos(turn),s=Math.sin(turn),h=(.16+.3*r()*r()+.1*r())*(1.15-far*.6),w=.005+.005*r(),lean=h*(.15+.55*r()),tint=.75+.5*r(),dry=r()<.2?1:r()*.35,k=pos.length/3
  for(let j=0;j<=3;j++){
   const t=j/3,out=lean*t*t,wide=w*(1-t*t),y=h*(t-.12*t*t)
   for(const side of j<3?[-1,1]:[0]){
    pos.push(x+c*side*wide+s*out,y,z-s*side*wide+c*out);nor.push(s*.35,.94,c*.35)
    // Dark at the root, light at the tip, a few blades gone to straw.
    const shade=tint*(.3+.7*t);col.push(shade*(1+dry*.9),shade*(1+dry*.25),shade*(1-dry*.1));bend.push(t)
   }
  }
  index.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5,k+4,k+5,k+6)
 }
 const g=new T.BufferGeometry()
 for(const [name,list,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['bend',bend,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
 g.setIndex(index)
 return g
}
// A tussock of the high meadows: long dry blades from one root that arch outward on every side.
// kinds of blade colour: at the root, in the middle, at the tip.
const straw=[[.11,.06,.02],[.47,.28,.075],[.76,.53,.20]],lawn=[[.035,.055,.012],[.105,.175,.035],[.30,.36,.10]]
function clump(count,seed,colours=straw,size=1){
 const r=()=>(seed=seed*16807%2147483647)/2147483647,pos=[],nor=[],col=[],bend=[],index=[]
 for(let i=0;i<count;i++){
  const a=r()*6.283,out=.03+.13*Math.sqrt(r()),c=Math.cos(a),s=Math.sin(a),h=(.26+.26*r())*size,reach=(.08+.42*r())*(.5+out*4)*size,w=(.0065+.005*r())*Math.sqrt(size),twist=(r()-.5)*.8,k=pos.length/3,ripe=.7+.45*r(),green=r()<.16
  for(let j=0;j<=2;j++){
   const t=j/2,away=out+reach*t*t,y=h*(1.25*t-.32*t*t*(1+reach)),wide=w*(1-.55*t)
   for(const side of j<2?[-1,1]:[0]){
    pos.push(c*away-s*(side*wide+twist*t*t*.1),y,s*away+c*(side*wide+twist*t*t*.1));nor.push(c*.45,.85,s*.45)
    const q=colours[j];col.push(q[0]*ripe*(green?.55:1),q[1]*ripe*(green?1.05:1),q[2]*ripe);bend.push(t*.8)
   }
  }
  index.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
 }
 const g=new T.BufferGeometry()
 for(const [name,list,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['bend',bend,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
 g.setIndex(index);return g
}
export function bladeLook(from=26,to=36){
 const m=new T.MeshStandardMaterial({name:'blades_tuft',vertexColors:true,roughness:.8,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.uWind=wind;s.uniforms.walkers=walkers;s.uniforms.snowfall=snowfall
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute float bend;uniform float uWind,snowfall;uniform vec4 walkers[3];varying float vBend;`).replace('#include <project_vertex>',`
   vec4 field=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    field=instanceMatrix*field;
   #endif
   field=modelMatrix*field;
   vBend=bend;
   // Gusts roll across the slope as wide waves; each blade also trembles on its own.
   float gust=.5+.5*sin(dot(field.xz,vec2(.22,.13))-uWind*1.5);gust*=.55+.45*sin(dot(field.xz,vec2(-.05,.09))+uWind*.43);
   float shiver=sin(uWind*5.3+field.x*4.1+field.z*3.3)*.25+sin(uWind*2.6+field.z*2.2)*.3;
   float lean=bend*bend*(.05+.2*max(gust,0.)+.05*shiver)*(1.-.6*snowfall);
   field.x+=lean;field.z+=lean*.55;field.y-=lean*.45*bend;
   for(int i=0;i<3;i++){
    vec3 off=field.xyz-walkers[i].xyz;float d=length(off.xz),k=(1.-smoothstep(walkers[i].w*.4,walkers[i].w*1.15,d))*smoothstep(1.6,.9,abs(off.y))*bend;
    field.xz+=off.xz/max(d,.05)*k*.22;field.y-=k*.17;
   }
   // Blades sink into the ground with distance instead of popping out.
   field.y-=bend*${to>40?'1.1':'.5'}*smoothstep(${from}.,${to}.,distance(field.xz,cameraPosition.xz));
   vec4 mvPosition=viewMatrix*field;
   gl_Position=projectionMatrix*mvPosition;`)
  // World position for shadows and fog must follow the bent blade.
  s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>','vec4 worldPosition=field;')
  s.fragmentShader='varying float vBend;uniform float snowfall;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.61,.66),snowfall*.62*vBend);`)
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
    // Sunlight shines through the tips.
    reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vBend*(.06+.3*pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),3.));
   #endif`)
 }
 m.customProgramCacheKey=()=>'blades'+from+to
 return m
}

// Draws a material only between two distances from the eye. Two models that share a limit dissolve into
// each other over three metres, because both use the same grain. The eye is where the plant lists are centred.
export const always={value:1e6},never={value:-1e6},viewer={value:new T.Vector2()},leafReach={value:14},treeReach={value:54}
// A clone alone would lose the shader changes.
function copy(source){const m=source.clone();m.onBeforeCompile=source.onBeforeCompile;m.customProgramCacheKey=source.customProgramCacheKey;return m}
export function fading(source,from,to){
 const m=copy(source),before=source.onBeforeCompile,key='fade'+source.customProgramCacheKey()
 m.onBeforeCompile=(s,renderer)=>{
  before.call(m,s,renderer)
  s.uniforms.viewer=viewer;s.uniforms.fadeFrom=from;s.uniforms.fadeTo=to
  s.vertexShader='varying float vAway;uniform vec2 viewer;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
   vAway=distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz,viewer);`)
  s.fragmentShader='varying float vAway;uniform float fadeFrom,fadeTo;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   float grain=.002+.996*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(smoothstep(fadeFrom-1.5,fadeFrom+1.5,vAway)<grain||smoothstep(fadeTo-1.5,fadeTo+1.5,vAway)>=grain)discard;`)
 }
 m.customProgramCacheKey=()=>key
 return m
}
// The close-up plants, grown once the kit's models are there to grow on.
function growLeaves(){
 const look=(name,amount,low)=>{
  const m=new T.MeshStandardMaterial({name,vertexColors:true,roughness:.7,side:T.DoubleSide})
  m.onBeforeCompile=sway(amount,low,true);m.customProgramCacheKey=()=>'mesh_leaf'+amount+low
  return m
 }
 const low=look('leaves_low',.05,true),high=look('leaves_high',.06,false)
 const add=(name,geometry,material)=>{geometry.userData.step=true;items[name]=[{geometry,material}]}
 const picture=name=>items[name].find(p=>/spray|birch/.test(p.material.name)).geometry
 for(const [i,k] of ['a','b'].entries()){
  add('bush_'+k,bush(311+i*97),low)
  if(items['rhodo_'+k])add('leaves_rhodo_'+k,crown(picture('rhodo_'+k),523+i*71),high)
  if(items['birch_'+k])add('leaves_birch_'+k,birchLeaves(picture('birch_'+k),811+i*53),high)
 }
 add('leaves_bamboo',bambooClump(77),high)
 // From afar a birch is the broadleaf picture in its own autumn colour.
 if(items.far_rhodo)items.far_birch=items.far_rhodo.map(({geometry,material})=>{const m=copy(material);m.color.setRGB(.95,.72,.3);return {geometry,material:m}})
}

function sway(amount,low,leafy=false){
 return s=>{
  s.uniforms.uWind=wind;s.uniforms.walkers=walkers;s.uniforms.snowfall=snowfall
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;uniform vec4 walkers[3];varying vec2 vLoad;'+(leafy?'attribute float flut;':'')).replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    vec3 wo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   #else
    vec3 wo=(modelMatrix*vec4(position,1.)).xyz;
   #endif
   float sw=min(length(position.xz)*.35+position.y*.25,1.6)*${amount.toFixed(3)};
   transformed.x+=(sin(uWind*1.7+wo.x*.35+wo.z*.21)+.5*sin(uWind*3.9+wo.x*1.3))*sw;
   transformed.z+=sin(uWind*1.3+wo.z*.4)*sw*.7;
   ${leafy?`// Every leaf trembles on its own, more in a gust.
   float gust=.35+.65*smoothstep(-.4,1.,sin(dot(wo.xz,vec2(.22,.13))-uWind*1.5));
   transformed+=normal*flut*gust*.028*sin(uWind*6.3+position.x*37.+position.y*23.+position.z*31.+wo.x);`:''}
   // Snow lies on the upper side of leaves, uneven from plant to plant.
   vLoad=vec2(abs(normal.y),fract(sin(dot(floor(wo.xz*3.),vec2(41.3,289.1)))*43758.5453));
   ${low?`// Stems give way to whoever brushes past.
   for(int i=0;i<3;i++){
    vec3 off=wo-walkers[i].xyz;float d=length(off.xz),k=(1.-smoothstep(walkers[i].w*.35,walkers[i].w,d))*smoothstep(1.7,1.1,off.y)*smoothstep(.02,.35,position.y);
    if(k>0.){vec3 push=vec3(off.x/max(d,.05),-.55,off.z/max(d,.05))*k*walkers[i].w*.55;
     #ifdef USE_INSTANCING
      mat3 im=mat3(instanceMatrix);push=push*im/max(.01,dot(im[0],im[0]));
     #endif
     transformed+=push;}
   }`:''}`)
  // Light passes through leaves; both faces keep the same normal so foliage stays evenly lit.
  s.fragmentShader='varying vec2 vLoad;uniform float snowfall;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   // Leaves right in front of the eye dissolve, so that a bush never hides the trekker.
   float close=length(vViewPosition);if(close<2.4&&smoothstep(1.1,2.4,close)<.004+.992*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;`).replace('#include <color_fragment>',`#include <color_fragment>
   // The dark between the leaves stays dark, so a snowy tree keeps its shape.
   float load=snowfall*smoothstep(.3,.85,vLoad.x)*(${amount?'.1+.42*vLoad.y':'.05+.3*vLoad.y'});
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.60,.67)*clamp(.12+dot(diffuseColor.rgb,vec3(2.,3.,2.)),.2,1.),load);`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   // These normals can point away from the viewer, where gloss turns into white glare.
   reflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular*=.3;
   #if NUM_DIR_LIGHTS>0
    float back=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),3.)*.9+.22;back*=1.-load*1.4;
    reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*back*.2;
   #endif`)
 }
}
// The Himalayan birch: cream and copper bark that peels in curls, with dark dashes across it and a rough grey foot.
function birchBark(s){
 s.uniforms.snowfall=snowfall
 s.vertexShader='varying vec3 vBark;varying float vSeed;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vBark=position;vSeed=0.;
  #ifdef USE_INSTANCING
   vSeed=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.73)*40.;
  #endif`)
 s.fragmentShader='varying vec3 vBark;varying float vSeed;uniform float snowfall;\n'+settled+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float round_=(vBark.x-vBark.z)*11.+vSeed,near=1.-smoothstep(14.,34.,length(vViewPosition));
   float sheet=layNoise(vec2(round_*.22,vBark.y*1.9+vSeed)),curl=layNoise(vec2(round_*.5+7.,vBark.y*6.5)),dash=layNoise(vec2(round_*.9,vBark.y*62.)),wide_=layNoise(vec2(round_*.35+3.,vBark.y*17.));
   vec3 bark=mix(vec3(.47,.37,.29),vec3(.62,.54,.46),sheet);
   bark=mix(bark,vec3(.30,.145,.085),smoothstep(.56,.74,curl)*.75);
   bark*=1.-.62*near*smoothstep(.70,.82,dash)*smoothstep(.45,.6,wide_);bark*=1.-.35*near*smoothstep(.05,.0,abs(curl-.6));
   bark=mix(bark,vec3(.13,.115,.10)*(.7+.6*dash),smoothstep(.75,.05,vBark.y+curl*.3)*.85);diffuseColor.rgb=bark;}`)
}
function tune(m){
 if(m.userData.tuned)return
 m.userData.tuned=true
 if(m.map)m.map.anisotropy=4
 picture(m.map);picture(m.normalMap)
 if(leaves.test(m.name)){
  const n=m.name
  if(/bamboo/.test(n))m.color.setRGB(.66,1,.55)
  // Far conifers are dark blue-green, not bleached by the sun.
  if(/bb_(fir|pine)/.test(n))m.color.setRGB(.86,1,.93)
  if(/bb_rhodo/.test(n))m.color.setRGB(.74,1,.6)
  if(n==='tussock')m.color.setRGB(.70,.74,1.25)
  m.alphaTest=.38;m.side=T.DoubleSide;m.roughness=.85
  m.color.multiplyScalar(/marigold/.test(n)?1.15:/bb_/.test(n)?.46:/bamboo/.test(n)?.6:/frond/.test(n)?.72:.92)
  const amount=/tuft|tussock|frond|marigold/.test(n)?.07:/spray/.test(n)?.05:/bb_/.test(n)?0:.06
  const low=/tuft|tussock|frond|marigold|droop|rhodo_spray|shrub/.test(n)
  m.onBeforeCompile=sway(amount,low)
  m.customProgramCacheKey=()=>'leaf'+amount+low
 }else if(snowy.test(m.name)){
  // Granite of the gorge: pale beside slate, but never chalk.
  if(m.name==='rock_pale')m.color.setRGB(.62,.61,.585)
  m.onBeforeCompile=settle;m.userData.stone=true
  m.customProgramCacheKey=()=>'settle'
 }else if(m.name==='birch_bark'){
  m.onBeforeCompile=birchBark;m.customProgramCacheKey=()=>'birch_bark'
 }else if(/^(glass|curtain|sign_window)$|^tent_(orange|yellow)|^canvas_(blue|cream|green)/.test(m.name)){
  // Somebody is home after dark: lamps behind glass and curtains, lanterns in the tents.
  const tent=/tent|canvas/.test(m.name)
  m.emissive.set(tent?m.color:'#ff9d45');if(tent&&m.map){m.emissive.set('#ffb765');m.emissiveMap=m.map}
  m.emissiveIntensity=0;lit.push([m,tent?.55:m.name==='glass'?1.5:.8])
 }
}
// Wet stone and roofs take a sheen in the rain.
export function setWet(){for(const [m,glow] of lit)m.emissiveIntensity=glow*lamps.value}

// The kit's firs end as blunt as a brush. Their upper third narrows to a tip, a little unevenly from whorl to whorl.
function taper(parts){
 let top=0;for(const {geometry:g} of parts){g.computeBoundingBox();top=Math.max(top,g.boundingBox.max.y)}
 for(const {geometry:g} of parts){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),u=(y/top-.58)/.42;if(u<=0)continue
   if(y>top*.8)p.setY(i,top*.8+(y-top*.8)*(1-.35*(y/top-.8)/.2))
   const k=(1-.9*u**1.5)*(1+.22*Math.sin(y*5.1+Math.atan2(p.getZ(i),p.getX(i))*2)*(1-u));p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
 }
}
export {items as library}
export async function loadModels(wanted=names){
 const loader=new GLTFLoader()
 loader.register(parser=>({name:'shared_materials',loadMaterial:i=>shared[parser.json.materials[i].name]??=parser.loadMaterial(i)}))
 // Laid stones are cut here, not loaded.
 const look=slabLook(),cut=(name,geometry)=>{geometry.userData.step=true;items[name]=[{geometry,material:look}]}
 for(const [i,k] of ['a','b','c','d'].entries())cut('slab_'+k,slab(37+i*811))
 for(const [i,k] of ['a','b','c'].entries())cut('block_'+k,slab(5003+i*977,true))
 await Promise.all([stoneSurfaces(largest>512?512:256),...wanted.filter(name=>!items[name]).map(async name=>{
  const {scene}=await loader.loadAsync(base+'models/'+name+'.glb'),parts=[]
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{if(o.isMesh){tune(o.material);
   // Laid slabs and the small stones along the path are stepped over.
   if(/^edge_/.test(name))o.geometry.userData.step=true;parts.push({geometry:o.geometry,material:o.material})}})
  if(/^fir/.test(name))taper(parts)
  items[name]=parts
 })])
 if(!items.leaves_bamboo)growLeaves()
}
const bladeMaterial=bladeLook()
for(const [name,count,seed] of [['blades_a',90,71],['blades_b',70,917]]){
 const geometry=blades(count,seed);geometry.userData.step=true
 items[name]=[{geometry,material:bladeMaterial}]
}
{const near=bladeLook(13,18);for(const [name,geometry] of [['tussock_blades',clump(76,4441)],['grass_tuft_blades',clump(34,1733,lawn,.72)]]){geometry.userData.step=true;items[name]=[{geometry,material:near}]}}
// Low and Medium hold smaller copies of every picture, as the ground does. The files are loaded once.
const pictures=new Map()
let largest=Infinity
function fit(t){
 const full=pictures.get(t),k=Math.min(1,largest/Math.max(full.width,full.height))
 if(k===1){if(t.image===full)return;t.image=full}
 else{
  const c=document.createElement('canvas');c.width=Math.round(full.width*k);c.height=Math.round(full.height*k)
  const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(full,0,0,c.width,c.height);t.image=c
 }
 t.dispose();t.needsUpdate=true
}
function picture(t){if(t?.image?.width&&!pictures.has(t)){pictures.set(t,t.image);fit(t)}}
export function textureSize(px){
 if(px===largest)return
 largest=px;for(const t of pictures.keys())fit(t)
 if(items.slab_a)stoneSurfaces(px>512?512:256).catch(error=>console.warn(error))
}
export const parts=name=>items[name]

export const matrix=(x,y,s,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0)=>new T.Matrix4().compose(
 new T.Vector3(x,y,-s),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(sx,sy,sz))

export function instances(name,matrices,{shadow=false,receive=true}={}){
 return items[name].map(({geometry,material})=>{
  const mesh=new T.InstancedMesh(geometry,material,matrices.length)
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m))
  mesh.castShadow=shadow;mesh.receiveShadow=receive
  mesh.computeBoundingSphere()
  return weathered(mesh)
 })
}
// Static props: collect placements, then draw each model once per map cell.
export function scenery(scene){
 const placed=new Map(),cells=[]
 return {
  put(name,m,reach=420,shadow=true){
   const e=m.elements,key=[name,reach,Math.floor(e[12]/96),Math.floor(e[14]/96)].join()
   if(!placed.has(key))placed.set(key,{name,reach,shadow,list:[]})
   placed.get(key).list.push(m)
  },
  finish(){
   for(const {name,reach,shadow,list} of placed.values())for(const mesh of instances(name,list,{shadow})){
    scene.add(mesh);cells.push([mesh,reach])
   }
   placed.clear()
  },
  update(x,s){
   for(const [mesh,reach] of cells){
    const {center,radius}=mesh.boundingSphere
    mesh.visible=Math.hypot(center.x-x,center.z+s)-radius<reach
   }
  }
 }
}

// A dry stone base from the plinth down past the lowest ground under its corners.
export function foundation(ground,box,x,top,s,w,d,turn){
 const c=Math.cos(turn),n=Math.sin(turn)
 let low=ground(x,s)
 for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2])low=Math.min(low,ground(x+u*c+v*n,s+u*n-v*c))
 low=Math.min(low-.5,top-1)
 box('drystone',x,(top+low)/2,s,w,top-low,d,turn)
}

// The kit's two-post board. Base Camp keeps the kit's own lettering; other
// places get the same layout with their name.
export function board(scene,title,below,x,y,s,turn,size,above='Namaste'){
 let map
 if(title!=='ANNAPURNA BASE CAMP'){
  const c=document.createElement('canvas');c.width=1024;c.height=552
  const g=c.getContext('2d')
  g.fillStyle='#18231f';g.fillRect(0,0,1024,552)
  g.strokeStyle='#d6b548';g.lineWidth=6;g.strokeRect(16,24,992,506)
  g.textAlign='center'
  const line=(text,px,at,colour,limit)=>{
   g.save();g.translate(512,at);g.font='bold '+px+'px "Arial Narrow","Roboto Condensed",Arial,sans-serif';g.fillStyle=colour
   // Tall, narrow capitals like the kit's lettering.
   g.scale(Math.min(.72,limit/g.measureText(text).width),1);g.fillText(text,0,0);g.restore()
  }
  line(above,84,140,'#efe9da',860)
  line(title,150,338,'#f2cd5c',930)
  line(below,104,476,'#efe9da',860)
  map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4
 }
 for(const {geometry,material} of items.abc_sign){
  let look=material
  if(map&&material.name==='sign'){look=material.clone();look.map=map}
  const mesh=new T.Mesh(geometry,look)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.applyMatrix4(matrix(x,y+.75*size,s,turn,size))
  scene.add(mesh)
 }
}

// Kit textures on plain boxes, mapped in metres so nothing stretches.
const loader=new T.TextureLoader()
function texture(file,colour){
 const map=loader.load(base+'textures/'+file+'.jpg',picture)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 if(colour)map.colorSpace=T.SRGBColorSpace
 return map
}
const kinds={
 timber:['timber',1.5,.75],stone:['wall_house',2,.9],drystone:['wall_dry',2,.95],plaster:['plaster',3,.95],slate:['slate',2,.72],
 steel:[0x89929a,0,.45,.6],gold:[0xb88a35,0,.38,.85],dark:[0x0c0a08,0,1],red:[0x8e3a24,0,.55],blue:[0x5e9ccb,0,.6]
}
export function boxMaterial(kind){
 const [look,metres,roughness,metalness=0]=kinds[kind]
 if(!metres)return new T.MeshStandardMaterial({color:look,roughness,metalness})
 const m=new T.MeshStandardMaterial({map:texture(look,true),normalMap:texture(look+'_n'),roughness})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 full=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 facing=abs(normal);
   vec2 flat_=facing.x>.5?full.zy:facing.y>.5?full.xz:full.xy;
   ${kind==='timber'?'if(facing.y<.5&&length(instanceMatrix[1].xyz)<max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)))flat_=flat_.yx;':''}
   vMapUv=vNormalMapUv=flat_/${metres.toFixed(1)};`)
  if(m.userData.stone)settle(s)
 }
 if(/stone|slate/.test(kind))m.userData.stone=true
 m.customProgramCacheKey=()=>'box'+kind
 return m
}
