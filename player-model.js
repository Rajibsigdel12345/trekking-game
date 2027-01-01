import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modelURL from './trekker.glb?url' // the light copy of character_new.glb, see build-trekker.py
import {rig} from './rig.js'
import {wetCloth} from './wade.js'

export async function playerModel(scene){
 const {scene:model,animations}=await new GLTFLoader().loadAsync(modelURL)
 const root=new T.Group()
 const bone=name=>model.getObjectByName('mixamorig'+name)
 const eyes=new T.Object3D()
 eyes.position.set(0,.112,.09)
 bone('Head').add(eyes)
 model.updateMatrixWorld(true)
 model.traverse(o=>{
  if(o.isMesh){
   o.castShadow=o.receiveShadow=true
   o.frustumCulled=false
  }
 })
 const size=1.82/1.9
 const frames=['Left','Right'].map((name,i)=>{
  const thigh=bone(name+'UpLeg'),knee=bone(name+'Leg'),foot=bone(name+'Foot')
  // Store the bind frame relative to a straight, downward pointing limb.
  function bindFrame(joint,child){
   const q=joint.getWorldQuaternion(new T.Quaternion())
   const axis=child.position.clone().normalize().applyQuaternion(q)
   return q.premultiply(new T.Quaternion().setFromUnitVectors(axis,new T.Vector3(0,-1,0)))
  }
  return {name,side:i?1:-1,
   upper:knee.position.length()*size,lower:foot.position.length()*size,
   thighFrame:bindFrame(thigh,knee),kneeFrame:bindFrame(knee,foot),
   footFrame:foot.getWorldQuaternion(new T.Quaternion())}
 })
 const sole=bone('LeftFoot').getWorldPosition(new T.Vector3()).y*size
 const hipOffset=-bone('LeftUpLeg').position.y
 // The belt pouches were partly tied to the forearms and stretched with them. Near the belt,
 // give each vertex either to the arm or to the body; whatever joins the body beside the
 // hips is body.
 model.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const {position,skinIndex,skinWeight}=o.geometry.attributes,arm=o.skeleton.bones.map(b=>/Arm|Hand/.test(b.name)),hips=o.skeleton.bones.findIndex(b=>/Hips$/.test(b.name)),v=new T.Vector3(),low=new Map(),same=new Map()
  for(let i=0;i<position.count;i++){
   o.applyBoneTransform(i,v.fromBufferAttribute(position,i));v.applyMatrix4(o.matrixWorld).multiplyScalar(size)
   if(v.y>1.08)continue
   let part=0
   for(let k=0;k<4;k++)if(arm[skinIndex.getComponent(i,k)])part+=skinWeight.getComponent(i,k)
   const key=[position.getX(i),position.getY(i),position.getZ(i)].map(n=>n.toFixed(5)).join()
   if(!same.has(key))same.set(key,i)
   low.set(i,{part,id:same.get(key),arm:part>.66,inner:Math.abs(v.x)<.262})
  }
  const near=new Map(),index=o.geometry.index
  for(let i=0;i<index.count;i+=3){
   const t=[0,1,2].map(k=>low.get(index.getX(i+k)))
   if(t.some(p=>!p))continue
   for(const a of t)for(const b of t)if(a!==b)near.set(a.id,(near.get(a.id)||new Set).add(b.id))
  }
  const queue=[...new Set([...low.values()].filter(p=>!p.arm).map(p=>p.id))],seen=new Set(queue)
  while(queue.length)for(const id of near.get(queue.pop())||[]){
   const p=low.get(id)
   if(seen.has(id)||!p.inner)continue
   seen.add(id);queue.push(id)
  }
  for(const [i,p] of low){
   const keep=!seen.has(p.id),total=keep?p.part:1-p.part
   if(p.part<.01||keep&&p.part>.99)continue
   if(total<.02){skinIndex.setXYZW(i,hips,0,0,0);skinWeight.setXYZW(i,1,0,0,0)}
   else for(let k=0;k<4;k++)skinWeight.setComponent(i,k,arm[skinIndex.getComponent(i,k)]===keep?skinWeight.getComponent(i,k)/total:0)
  }
 })
 model.scale.setScalar(size)
 model.rotation.y=Math.PI
 // From inside the head only the arms and body should show; the shadow keeps its head.
 const peel={value:0},soak={value:new T.Vector3()}
 model.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat()){m.onBeforeCompile=s=>{s.uniforms.peel=peel;s.uniforms.soak=soak;s.vertexShader='attribute float rise;varying float vRise;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRise=rise;');s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+wetCloth).replace('#include <common>','#include <common>\nuniform float peel;uniform vec3 soak;varying float vRise;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(length(vViewPosition)<peel)discard;')}}})
 root.add(model)
 scene.add(root)
 root.updateMatrixWorld(true)
 // How high every point sits on the body, so that clothes get wet up to a line.
 model.traverse(o=>{
  if(!o.isMesh)return
  const at=new T.Vector3(),n=o.geometry.attributes.position.count,rise=new Float32Array(n)
  for(let i=0;i<n;i++)rise[i]=o.getVertexPosition(i,at).applyMatrix4(o.matrixWorld).y-root.position.y
  o.geometry.setAttribute('rise',new T.BufferAttribute(rise,1))
 })
 const rotation=(x,y=0,z=0,order='XYZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
 // How a body with these bones walks and stands. Made for the trekker, and for each copy.
 function walker(model){
  const bone=name=>model.getObjectByName('mixamorig'+name),[hips,spine,neck,head]=['Hips','Spine','Neck','Head'].map(bone),rest=new Map()
  model.traverse(o=>{if(o.isBone)rest.set(o,o.quaternion.clone())})
  const limbs=frames.map(f=>({...f,thigh:bone(f.name+'UpLeg'),knee:bone(f.name+'Leg'),foot:bone(f.name+'Foot'),arm:bone(f.name+'Arm'),elbow:bone(f.name+'ForeArm'),hand:bone(f.name+'Hand')}))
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
  function walk(m,k=1){
   step()
   const phase=(m.phase*.5+.25)%1
   for(const sample of walking)sample(phase,m.weight)
   for(const sample of running)sample(phase,m.run*m.weight)
   hips.position.y=(m.height/k+sole-.095)/size+hipOffset
   spine.quaternion.premultiply(rotation(.26*m.grade+m.shift+.009*Math.sin(m.time*1.9),.12*m.twist,-m.bank))
   head.rotateX(-.15*m.grade-m.dip*.6)
   // Standing still: breathe, look about and move the weight from leg to leg.
   const idle=(1-Math.min(1,m.weight*4))*T.MathUtils.smoothstep(m.time-(m.moved??0),1.2,3.5),t=m.time
   if(m.weight>.05)m.moved=t
   const about=idle*(.62*Math.sin(t*.23+1)*Math.sin(t*.51)+.12*Math.sin(t*1.1)),lean=idle*.024*Math.tanh(3*Math.sin(t*.37))
   if(idle>0){
    hips.position.x-=lean/size;hips.quaternion.premultiply(rotation(0,0,lean*1.1))
    spine.quaternion.premultiply(rotation(.012*idle*Math.sin(t*1.9),about*.16,-lean*1.6))
    neck.rotateY(about*.4);head.rotateY(about*.5);head.rotateX(idle*.07*Math.sin(t*.31+2))
    for(const l of limbs){l.arm.rotateX(idle*.035*Math.sin(t*.9+l.side));l.arm.rotateZ(idle*.012*Math.sin(t*1.9))}
   }
   for(const l of limbs){
    const t=m.feet[l.side]
    leg(l,(m.height-t.y+m.base)/k-.095,t.reach/k,t.cross/k-lean+l.side*(.104-Math.abs(l.thigh.position.x)*size),t.pitch,m.facing-t.yaw)
   }
  }
  // On a stool: the pelvis `high` metres over the ground, the back a little bent.
  const back=[spine,bone('Spine1'),bone('Spine2')]
  function seat(high,lean){
   step();hips.position.y=high/size;hips.quaternion.premultiply(rotation(lean*.3))
   for(const s of back)s.quaternion.multiply(rotation(lean*.23));neck.rotateX(-lean*.35);head.rotateX(-lean*.3)
  }
  return {bone,hips,spine,head,neck,rest,limbs,step,walk,seat}
 }
 // Where the chest and pack are, in the same measures as the root.
 const trunk={object:bone('Spine2'),offset:bone('Spine2').matrixWorld.clone().invert().multiply(root.matrixWorld)}
 const {hips,spine,head,neck,rest,limbs,step,walk}=walker(model)
 const body=rig(root,bone),spines=[spine,bone('Spine1'),bone('Spine2')]
 // Points below are in the trekker's own space: x right, y up from the ground, -z ahead.
 const world=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z)),along=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(root.quaternion)

 function pose(enabled){
  step()
  if(!enabled)return
  spine.rotateY(-.13)
  head.rotateY(.32)
  limbs[1].arm.rotateX(-.36)
  limbs[1].elbow.rotateX(-.63)
 }
 // Pelvis height and tilt, then a curve through the spine. lean is the back's angle from upright.
 function torso(x,y,z,lean,{pelvis=.45,sway=0,twist=0,look=0,turn=0}={}){
  hips.position.set(-x/size,y/size,-z/size)
  hips.quaternion.copy(rest.get(hips)).premultiply(rotation(lean*pelvis,0,sway))
  for(const s of spines)s.quaternion.multiply(rotation(lean*(1-pelvis)/3,twist/3,-sway/3))
  neck.rotateX(-lean*.42-look*.4);head.rotateX(-lean*.42-look*.6);head.rotateY(turn)
  root.updateMatrixWorld(true)
 }
 // Sit on a machine or a horse: hands and feet go to the contact points given in world space.
 function mount({seat,lean,sway=0,twist=0,look=0,turn=0,feet,hands,knees=.25,elbows=.55,squeeze=1,hang=0}){
  step()
  torso(seat.x,seat.y,seat.z,lean,{sway,twist,look,turn})
  for(const i of [0,1]){
   const side=i?1:-1,f=feet[i]
   body.step(i,f.point,f.ahead??along(side*.08,f.pitch??0,-1),along(side*knees,.35,-1),f.up??along(0,1,(f.pitch??0)))
   const h=hands[i]
   body.hold(i,h.point,h.out??along(-side*.12,-.32,-1),h.palm??along(0,-1,.25),along(side*elbows,-.8+hang,.5),h.squeeze??squeeze)
  }
 }
 // Lower to the ground behind planted feet. k runs from standing (0) to seated (1).
 const ease=v=>v*v*(3-2*v),flask=waterBottle();root.add(flask);flask.visible=false
 const mouth=new T.Vector3(),keep=new Map(),hold=new T.Vector3()
 function settle(k,drink,time,scale=1){
  if(k<=0&&drink<=0){flask.visible=false;return}
  const stood=hips.position.clone();keep.clear()
  for(const joint of rest.keys())keep.set(joint,joint.quaternion.clone())
  const s=ease(k),breath=Math.sin(time*1.7)
  if(k>0){
   step()
   const down=ease(Math.min(1,k*1.08)),fold=Math.sin(Math.PI*Math.min(1,k))
   torso(0,T.MathUtils.lerp(stood.y*size,.165,down),.47*s,.1+.62*fold-.04*s+.012*breath,{pelvis:.5-.62*s,look:.25*fold+.05*s})
   body.step(0,world(-.15,.121,.03-.13*s),along(-.22,0,-1),along(-.32,.9,-1))
   body.step(1,world(.17,.121,.03-.02*s),along(.2,0,-1),along(.3,.9,-1))
   // One hand steadies the way down, then both rest over the knees.
   const support=Math.sin(Math.PI*T.MathUtils.clamp((k-.35)/.5,0,1))
   for(const i of [0,1]){
    const side=i?1:-1,knee=body.legs[i].lower.o.getWorldPosition(new T.Vector3())
    const lap=root.worldToLocal(knee).add(new T.Vector3(-side*.02,.075,-.03)),ground=new T.Vector3(side*.34,.07,.62*s)
    const p=new T.Vector3(side*.29,.86,-.08).lerp(lap,s).lerp(ground,i?0:support)
    const out=along(-side*.3,-.55+.2*s,-1).lerp(along(side*.3,-.35,.55),i?0:support)
    body.hold(i,root.localToWorld(p),out,along(0,-1,.35),along(side*.8,-.35,.7),.28,.07,.02)
   }
   // Keep the first moment continuous with whatever the trekker was doing.
   const mix=T.MathUtils.smoothstep(k,0,.22)
   if(mix<1){for(const [joint,q] of keep)joint.quaternion.slerpQuaternions(q,joint.quaternion.clone(),mix);hips.position.lerpVectors(stood,hips.position.clone(),mix)}
  }
  flask.visible=drink>0
  if(drink>0){
   // drink: 0-.22 bring the bottle up, .22-.78 swallow, .78-1 lower it.
   const up=ease(T.MathUtils.clamp(drink/.22,0,1))*ease(T.MathUtils.clamp((1-drink)/.22,0,1)),pour=ease(T.MathUtils.clamp((drink-.16)/.2,0,1))*ease(T.MathUtils.clamp((.86-drink)/.16,0,1))
   head.rotateX(-.36*pour);neck.rotateX(-.14*pour)
   root.updateMatrixWorld(true)
   const tilt=.35+1.32*pour,gulp=pour*Math.max(0,Math.sin(time*7.5))*.006
   mouth.set(0,.012,.118);head.localToWorld(mouth);root.worldToLocal(mouth)
   const axis=new T.Vector3(0,Math.cos(tilt),Math.sin(tilt)),lap=k>.5?new T.Vector3(.2,.44,.02):new T.Vector3(.25,.98,-.17)
   hold.copy(mouth).addScaledVector(axis,-.155+gulp).lerp(lap,1-up);axis.lerp(new T.Vector3(0,1,-.12),1-up).normalize()
   flask.position.copy(hold);flask.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)
   const palm=new T.Vector3(-.82,0,.57).addScaledVector(axis,.82*0-.57*axis.z).normalize(),out=new T.Vector3().crossVectors(palm,axis)
   const before=[body.arms[1].upper.o,body.arms[1].lower.o,body.arms[1].hand.o,...body.arms[1].fingers.map(f=>f.o)].map(o=>[o,o.quaternion.clone()])
   body.hold(1,root.localToWorld(hold.clone()),out.applyQuaternion(root.quaternion),palm.applyQuaternion(root.quaternion),along(.75,-1,.25),.62,.075,.052)
   const mix=ease(T.MathUtils.clamp(Math.min(drink,1-drink)/.09,0,1))
   if(mix<1)for(const [o,q] of before)o.quaternion.slerpQuaternions(q,o.quaternion.clone(),mix)
  }
 }
 // Reach down to the dog. k blends from the walking pose.
 function reach(k,point,time){
  if(k<=0)return
  const before=new Map([...rest.keys()].map(j=>[j,j.quaternion.clone()])),stood=hips.position.clone(),q=root.worldToLocal(point.clone()),low=T.MathUtils.clamp(1.02-q.y,0,.62)
  step();torso(0,(stood.y*size)-low*.42,.1,.28+low*.62,{pelvis:.6,look:-.1,turn:q.x*.5})
  body.step(0,world(-.13,.121,-.02),along(-.1,0,-1),along(-.2,.2,-1));body.step(1,world(.15,.121,.16),along(.15,0,-1),along(.25,.2,-1))
  const stroke=Math.sin(time*4.2)
  body.hold(1,root.localToWorld(q.add(new T.Vector3(.02,.012*Math.abs(stroke),.075*stroke))),along(-.25,-.35,-1),along(0,-1,.2),along(.6,-.3,.8),.16,.07,.02)
  body.hold(0,world(-.17,.62,-.16),along(.2,-.6,-1),along(.1,-1,.3),along(-.8,-.2,.6),.3,.07,.02)
  const mix=ease(Math.min(1,k));for(const [j,p] of before)j.quaternion.slerpQuaternions(p,j.quaternion.clone(),mix);hips.position.lerpVectors(stood,hips.position.clone(),mix)
 }
 step()
 return {root,eyes,trunk,peel,soak,walk,step,mount,settle,reach,pose,flask,world,along,walker,body}
}
// Steel bottle, 1 litre, origin where the hand holds it.
function waterBottle(){
 const g=new T.Group(),mat=o=>new T.MeshStandardMaterial(o)
 const body=new T.Mesh(new T.LatheGeometry([[0,-.125],[.034,-.125],[.0375,-.119],[.0375,.062],[.036,.078],[.026,.1],[.0185,.112],[.0185,.13]].map(p=>new T.Vector2(...p)),28),new T.MeshPhysicalMaterial({color:'#20566b',metalness:.55,roughness:.36,clearcoat:.6}))
 const ring=new T.Mesh(new T.CylinderGeometry(.0205,.0205,.012,24),mat({color:'#c5c9cb',metalness:1,roughness:.25}));ring.position.y=.124
 const lip=new T.Mesh(new T.TorusGeometry(.0165,.0032,8,24),mat({color:'#c5c9cb',metalness:1,roughness:.2}));lip.rotation.x=Math.PI/2;lip.position.y=.136
 g.add(body,ring,lip);g.traverse(o=>{o.castShadow=o.receiveShadow=true});return g
}
