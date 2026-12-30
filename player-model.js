import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modelURL from './character_new.glb?url'

export async function playerModel(scene){
 const {scene:model,animations}=await new GLTFLoader().loadAsync(modelURL)
 const root=new T.Group()
 const bone=name=>model.getObjectByName('mixamorig'+name)
 const hips=bone('Hips'),spine=bone('Spine'),head=bone('Head')
 const eyes=new T.Object3D()
 eyes.position.set(0,.112,.09)
 head.add(eyes)
 const rest=new Map()
 model.updateMatrixWorld(true)
 model.traverse(o=>{
  if(o.isBone)rest.set(o,o.quaternion.clone())
  if(o.isMesh){
   o.castShadow=o.receiveShadow=true
   o.frustumCulled=false
  }
 })
 const size=1.82/1.9
 const limbs=['Left','Right'].map((name,i)=>{
  const thigh=bone(name+'UpLeg'),knee=bone(name+'Leg'),foot=bone(name+'Foot')
  // Store the bind frame relative to a straight, downward pointing limb.
  function bindFrame(joint,child){
   const q=joint.getWorldQuaternion(new T.Quaternion())
   const axis=child.position.clone().normalize().applyQuaternion(q)
   return q.premultiply(new T.Quaternion().setFromUnitVectors(axis,new T.Vector3(0,-1,0)))
  }
  return {side:i?1:-1,thigh,knee,foot,arm:bone(name+'Arm'),elbow:bone(name+'ForeArm'),hand:bone(name+'Hand'),
   upper:knee.position.length()*size,lower:foot.position.length()*size,
   thighFrame:bindFrame(thigh,knee),kneeFrame:bindFrame(knee,foot),
   footFrame:foot.getWorldQuaternion(new T.Quaternion())}
 })
 const sole=bone('LeftFoot').getWorldPosition(new T.Vector3()).y*size
 const hipOffset=-limbs[0].thigh.position.y
 model.scale.setScalar(size)
 model.rotation.y=Math.PI
 root.add(model)
 scene.add(root)

 // Sample only upper-body rotations. The controller owns translation and
 // heading, and terrain IK owns the legs. Left heel strike is at 1/4 cycle.
 function upperBody(name){
  const clip=animations.find(a=>a.name===name)
  return clip.tracks.flatMap(track=>{
   const [key,property]=track.name.split('.')
   const joint=model.getObjectByName(key)
   if(property!=='quaternion'||!rest.has(joint)||!spine.getObjectByName(key))return []
   const curve=track.createInterpolant()
   const q=new T.Quaternion()
   return [(phase,weight)=>joint.quaternion.slerp(q.fromArray(curve.evaluate(phase*clip.duration)),weight)]
  })
 }
 const walking=upperBody('Walking'),running=upperBody('Running')
 function step(){
  for(const [joint,q] of rest)joint.quaternion.copy(q)
  hips.position.set(0,1.009375,0)
 }
 const rotation=(x,y=0,z=0,order='XYZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
 function leg(limb,down,reach,cross,pitch=0,yaw=0){
  const {upper:a,lower:b,thigh,knee,foot,thighFrame,kneeFrame,footFrame}=limb
  const vertical=Math.hypot(down,cross)
  const d=T.MathUtils.clamp(Math.hypot(vertical,reach),Math.abs(a-b)+.001,a+b)
  const bend=Math.acos(T.MathUtils.clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
  const flex=Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend))
  const x=-Math.atan2(reach,vertical)-flex,z=-Math.atan2(cross,down)
  const seat=Math.abs(cross)>.25?Math.sign(cross)*.29:0
  const upper=rotation(x,0,z-seat,'ZXY').multiply(thighFrame)
  const lower=rotation(x+bend,0,z+seat,'ZXY').multiply(kneeFrame)
  thigh.quaternion.copy(upper)
  knee.quaternion.copy(upper.invert().multiply(lower))
  foot.quaternion.copy(lower.invert().multiply(rotation(-pitch,yaw,0,'YXZ')).multiply(footFrame))
 }
 function walk(m){
  step()
  const phase=(m.phase*.5+.25)%1
  for(const sample of walking)sample(phase,m.weight)
  for(const sample of running)sample(phase,m.run*m.weight)
  hips.position.y=(m.height+sole-.095)/size+hipOffset
  spine.quaternion.premultiply(rotation(.26*m.grade+m.shift+.009*Math.sin(m.time*1.9),.12*m.twist,-m.bank))
  head.rotateX(-.15*m.grade-m.dip*.6)
  for(const l of limbs){
   const t=m.feet[l.side]
   leg(l,m.height-(t.y-m.base)-.095,t.reach,t.cross+l.side*(.104-Math.abs(l.thigh.position.x)*size),t.pitch,m.facing-t.yaw)
  }
 }
 function pose(enabled){
  step()
  if(!enabled)return
  spine.rotateY(-.13)
  head.rotateY(.32)
  limbs[1].arm.rotateX(-.36)
  limbs[1].elbow.rotateX(-.63)
 }
 function ride(index,distance){
  step()
  const horse=index===1,bike=index===2
  spine.rotateX(horse?.04:.32)
  if(!horse)hips.position.y-=.065
  for(const l of limbs){
   const phase=distance*2.8
   const drop=bike?.57-l.side*.15*Math.cos(phase):horse?.65:.55
   const reach=bike?.09+l.side*.15*Math.sin(phase):.145
   leg(l,drop,reach,l.side*(horse?.324:.07))
   l.arm.rotateX(-.5)
   l.elbow.rotateX(horse?-.65:-.46)
   {
    // Reach the reins or grips in the parent's frame, independent of the bike heading.
    const grip=root.localToWorld(horse?new T.Vector3(l.side*.164,1.155,-.281):new T.Vector3(l.side*.27,1.04-(bike?.04:.02),-.49))
    for(let i=0;i<4;i++)for(const joint of [l.elbow,l.arm]){
     const wrist=l.hand.getWorldPosition(new T.Vector3())
     const from=joint.parent.worldToLocal(wrist).sub(joint.position).normalize()
     const to=joint.parent.worldToLocal(grip.clone()).sub(joint.position).normalize()
     joint.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(from,to))
    }
   }
  }
 }
 step()
 return {root,eyes,walk,step,ride,pose}
}
