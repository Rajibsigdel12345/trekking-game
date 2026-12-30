// Loads the abc-trail-kit models once, shares their materials and builds
// instanced copies that are culled by map cell. Adapted from the kit's models.js.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {snowfall} from './materials.js'

export const base='/trail/'
export const wind={value:0}
const names=['house_a','house_b','house_c','lodge_blue','lodge_teal','lodge_red','chorten','shrine','suspension_bridge','rock_overhang','doko','firewood','bench','dry_wall','bamboo','fern_a','fern_b','grass_tuft','tussock','marigold','shrub','far_pine','far_fir','far_rhodo','boulder_a','boulder_b','boulder_c','boulder_big','boulder_alpine','slab_a','slab_b','slab_c','slab_d','edge_a','edge_b','pine_a','pine_b','fir_a','rhodo_a','rhodo_b']
const leaves=/branch|spray|frond|tuft|tussock|marigold|bb_/
const snowy=/^(paving|rock|slate|roof_.*|wall_dry)$/
const items={},shared={},wettable=[]

// Weather snow settles on upward faces, as it does on the ground.
function settle(shader){
 shader.uniforms.snowfall=snowfall
 shader.vertexShader='varying float vUp;\n'+shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
  #ifdef USE_INSTANCING
   vUp=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal).y;
  #else
   vUp=normalize(mat3(modelMatrix)*objectNormal).y;
  #endif`)
 shader.fragmentShader='varying float vUp; uniform float snowfall;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.93),snowfall*.85*smoothstep(.4,.85,vUp));`)
}
function sway(amount){
 return s=>{
  s.uniforms.uWind=wind
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    vec3 wo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   #else
    vec3 wo=(modelMatrix*vec4(position,1.)).xyz;
   #endif
   float sw=min(length(position.xz)*.35+position.y*.25,1.6)*${amount.toFixed(3)};
   transformed.x+=(sin(uWind*1.7+wo.x*.35+wo.z*.21)+.5*sin(uWind*3.9+wo.x*1.3))*sw;
   transformed.z+=sin(uWind*1.3+wo.z*.4)*sw*.7;`)
  // Light passes through leaves; both faces keep the same normal so foliage stays evenly lit.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
    float back=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),3.)*.9+.22;
    reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*back*.2;
   #endif`)
 }
}
function tune(m){
 if(m.userData.tuned)return
 m.userData.tuned=true
 if(m.map)m.map.anisotropy=4
 if(leaves.test(m.name)){
  const n=m.name
  if(/bamboo/.test(n))m.color.setRGB(.92,1,.62)
  m.alphaTest=.38;m.side=T.DoubleSide;m.roughness=.85
  m.color.multiplyScalar(/marigold/.test(n)?1.15:/bb_/.test(n)?.74:/bamboo|frond/.test(n)?.8:.92)
  const amount=/tuft|tussock|frond|marigold/.test(n)?.07:/spray/.test(n)?.05:/bb_/.test(n)?0:.06
  m.onBeforeCompile=sway(amount)
  m.customProgramCacheKey=()=>'leaf'+amount
 }else if(snowy.test(m.name)){
  m.onBeforeCompile=settle
  m.customProgramCacheKey=()=>'settle'
  wettable.push([m,m.roughness])
 }
}
// Wet stone and roofs take a sheen in the rain.
export function setWet(wet){for(const [m,dry] of wettable)m.roughness=wet?dry*.5:dry}

export async function loadModels(){
 const loader=new GLTFLoader()
 loader.register(parser=>({name:'shared_materials',loadMaterial:i=>shared[parser.json.materials[i].name]??=parser.loadMaterial(i)}))
 await Promise.all(names.map(async name=>{
  const {scene}=await loader.loadAsync(base+'models/'+name+'.glb'),parts=[]
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{if(o.isMesh){tune(o.material);parts.push({geometry:o.geometry,material:o.material})}})
  items[name]=parts
 }))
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
  return mesh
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

// Kit textures on plain boxes, mapped in metres so nothing stretches.
const loader=new T.TextureLoader()
function texture(file,colour){
 const map=loader.load(base+'textures/'+file+'.jpg')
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
 }
 m.customProgramCacheKey=()=>'box'+kind
 return m
}
