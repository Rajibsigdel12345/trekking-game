import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modelURL from './man.glb?url'

const smooth=T.MathUtils.smoothstep

// The supplied GLB is a single, unrigged mesh. Bind it in metre-scale space
// without modifying the on-disk asset or its embedded material and UVs.
export async function playerModel(scene){
 const asset=await new GLTFLoader().loadAsync(modelURL)
 const source=asset.scene.getObjectByProperty('isMesh',true)
 const geo=source.geometry
 geo.computeBoundingBox()
 const {min,max}=geo.boundingBox
 const height=1.82/(max.y-min.y)
 geo.translate(-(min.x+max.x)/2,-min.y,0)
 geo.scale(height,height,height)
 geo.rotateY(Math.PI)
 geo.computeTangents()
 const root=new T.Group()
 const body=new T.SkinnedMesh(geo,source.material)
 body.name='Trekker - man.glb'
 body.castShadow=body.receiveShadow=true
 body.frustumCulled=false
 // The trail surface sits slightly above the elevation profile.
 root.add(body)
 const bones=[]
 function joint(parent,name,x,y,z){
  const bone=new T.Bone()
  bone.name=name;bone.position.set(x,y,z)
  parent.add(bone);bones.push(bone)
  return bone
 }
 const pelvis=joint(body,'pelvis',0,.89,0)
 const torso=joint(pelvis,'spine',0,.12,0)
 const head=joint(torso,'head',0,.51,-.012)
 const eyes=new T.Object3D()
 eyes.position.set(0,.165,-.075)
 head.add(eyes)
 const limbs=[]
 for(const side of [-1,1]){
  const thigh=joint(pelvis,'hip'+side,side*.104,0,0)
  const knee=joint(thigh,'knee'+side,0,-.43,0)
  const foot=joint(knee,'ankle'+side,0,-.365,0)
  const arm=joint(torso,'shoulder'+side,side*.225,.395,0)
  const elbow=joint(arm,'elbow'+side,side*.052,-.322,0)
  limbs.push({side,thigh,knee,foot,arm,elbow})
 }
 const position=geo.attributes.position
 const indices=[],weights=[]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const {arm,elbow,thigh,knee,foot}=limbs[Number(x>0)]
  const sleeve=smooth(Math.abs(x),.193,.245)*smooth(y,.69,.755)*(1-smooth(y,1.34,1.485))*(1-smooth(z,.082,.158))
  const leg=(1-smooth(y,.78,.965))*(1-sleeve)
  const spine=smooth(y,.9,1.115)
  const neck=smooth(y,1.48,1.59)
  const bent=1-smooth(y,.408,.518)
  const ankle=1-smooth(y,.074,.165)
  const forearm=1-smooth(y,1.026,1.147)
  const base=1-leg-sleeve
  const links=[[pelvis,base*(1-spine)],[torso,base*spine*(1-neck)],[head,base*neck],
   [arm,sleeve*(1-forearm)],[elbow,sleeve*forearm],
   [thigh,leg*(1-bent)],[knee,leg*bent*(1-ankle)],[foot,leg*ankle]]
  links.sort((a,b)=>b[1]-a[1])
  for(const [bone,w] of links.slice(0,4)){indices.push(bones.indexOf(bone));weights.push(w)}
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 body.normalizeSkinWeights()
 body.bind(new T.Skeleton(bones))
 scene.add(root)
 function walk(m){
  const breath=Math.sin(m.time*1.9)
  pelvis.position.y=m.height
  torso.rotation.set(-.05*m.weight-.26*m.grade-m.shift+.009*breath,.08*m.wave+.12*m.twist,m.bank)
  head.rotation.set(-.6*torso.rotation.x+m.dip*.6,-.65*torso.rotation.y,-.55*m.bank+.008*breath)
  for(const {side,thigh,knee,foot,arm,elbow} of limbs){
   const target=m.feet[side]
   const down=m.height-(target.y-m.base)-.095
   const vertical=Math.hypot(down,target.cross)
   const d=T.MathUtils.clamp(Math.hypot(vertical,target.reach),.066,.795)
   // Solve in the leg plane, then roll that plane toward the ankle.
   const bend=Math.acos(T.MathUtils.clamp((d*d-.43**2-.365**2)/(2*.43*.365),-1,1))
   const flex=Math.atan2(.365*Math.sin(bend),.43+.365*Math.cos(bend))
   thigh.rotation.set(Math.atan2(target.reach,vertical)+flex,0,Math.atan2(target.cross,down),'ZXY')
   knee.rotation.set(-bend,0,0)
   foot.rotation.set(target.pitch,m.facing-target.yaw,0,'YXZ')
   foot.quaternion.premultiply(knee.quaternion.clone().invert().multiply(thigh.quaternion.clone().invert()))
   arm.rotation.set(-side*m.wave*(.27+.29*m.run)+.012*breath,0,side*(.025*m.weight+.008*breath))
   elbow.rotation.x=.07+.17*m.weight+.57*m.run
  }
 }
 function step(t,moving){
  const wave=moving?Math.sin(t):0
  pelvis.position.y=.89
  torso.rotation.set(0,wave*.055,0)
  head.rotation.set(0,-wave*.04,0)
  for(const {side,thigh,knee,foot,arm,elbow} of limbs){
   thigh.rotation.set(side*.43*wave,0,0)
   knee.rotation.x=moving?-.52*Math.max(0,side*Math.cos(t)):0
   foot.rotation.set(0,0,0)
   foot.rotation.x=-.43*(knee.rotation.x+thigh.rotation.x)
   arm.rotation.set(-side*wave*.265,0,0)
   elbow.rotation.x=moving?.18:0
  }
 }
 function pose(enabled){
  step(0,false)
  if(!enabled)return
  torso.rotation.y=-.13
  head.rotation.set(.04,.32,-.045)
  limbs[1].arm.rotation.set(.36,0,.12)
  limbs[1].elbow.rotation.x=.63
 }
 function ride(index,distance){
  const horse=index===1
  const phase=index===2?distance*2.8:0
  torso.rotation.set(horse?-.04:-.14,0,0)
  head.rotation.set(horse?.04:.14,0,0)
  for(const {side,thigh,knee,foot,arm,elbow} of limbs){
   const drop=index===2?.57-side*.15*Math.cos(phase):horse?.65:.55
   const reach=index===2?.09+side*.15*Math.sin(phase):.145
   const bend=Math.acos(Math.min(.998,Math.hypot(drop,reach)/.795))
   thigh.rotation.set(bend+Math.atan2(reach,drop),0,side*(horse?.61:.105),'ZXY')
   knee.rotation.set(-2*bend,0,-side*(horse?.56:.1))
   foot.rotation.x=bend-Math.atan2(reach,drop)
   arm.rotation.set(horse?.5:.48,0,0)
   elbow.rotation.x=horse?.65:.46
  }
 }
 return {root,eyes,walk,step,ride,pose}
}


