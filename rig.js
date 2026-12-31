// Two-bone inverse kinematics with hands that close, for the skinned trekker.
// Targets are world points. A pole says which way the knee or elbow points.
import * as T from 'three'

const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),H=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3()
const Q=new T.Quaternion(),P=new T.Quaternion(),M=new T.Matrix4()
// Orientation whose y axis is `along` and whose z axis leans towards `pole`.
function frame(along,pole,out){
 Y.copy(along).normalize();Z.copy(pole).addScaledVector(Y,-pole.dot(Y))
 if(Z.lengthSq()<1e-8)Z.set(Y.y,Y.z,Y.x).addScaledVector(Y,-(Y.x*Y.y+Y.y*Y.z+Y.z*Y.x))
 Z.normalize();X.crossVectors(Y,Z)
 return out.setFromRotationMatrix(M.makeBasis(X,Y,Z))
}
export function rig(root,bone){
 root.updateMatrixWorld(true)
 const at=o=>o.getWorldPosition(new T.Vector3()),turn=o=>o.getWorldQuaternion(new T.Quaternion())
 // Remember, in each joint's own frame, where the limb runs and which way it folds.
 function joint(o,child,pole){
  const q=turn(o).invert(),along=at(child).sub(at(o)).normalize()
  return {o,length:at(child).distanceTo(at(o)),bind:frame(along.applyQuaternion(q),pole.clone().applyQuaternion(q),new T.Quaternion()).invert()}
 }
 function aim({o,bind},along,pole){
  frame(along,pole,Q).multiply(bind)
  o.quaternion.copy(o.parent.getWorldQuaternion(P).invert().multiply(Q));o.updateWorldMatrix(false,false)
 }
 function solve(upper,lower,target,pole){
  upper.o.updateWorldMatrix(true,false)
  A.setFromMatrixPosition(upper.o.matrixWorld);D.copy(target).sub(A)
  const a=upper.length,b=lower.length,d=T.MathUtils.clamp(D.length(),Math.abs(a-b)+.004,(a+b)*.9985);D.normalize()
  H.copy(pole).addScaledVector(D,-pole.dot(D)).normalize()
  const along=(a*a-b*b+d*d)/(2*d),off=Math.sqrt(Math.max(0,a*a-along*along))
  B.copy(D).multiplyScalar(along).addScaledVector(H,off);C.copy(D).multiplyScalar(d).sub(B)
  const pole_=H.clone(),fore=C.clone()
  aim(upper,B.clone(),pole_);aim(lower,fore,pole_)
 }
 const forward=new T.Vector3(0,0,-1),back=new T.Vector3(0,0,1)
 const arms=['Left','Right'].map((n,i)=>{
  const side=i?1:-1,hand=bone(n+'Hand'),mid=bone(n+'HandMiddle1'),axis=at(mid).sub(at(hand)).normalize()
  const thumbward=at(bone(n+'HandIndex1')).sub(at(bone(n+'HandPinky1'))).normalize(),palm=new T.Vector3().crossVectors(axis,thumbward).normalize()
  if(palm.x*side>0)palm.negate()
  const curl=new T.Vector3().crossVectors(axis,palm).normalize(),fingers=[]
  for(const f of ['Index','Middle','Ring','Pinky'])for(const k of [1,2,3]){const o=bone(n+'Hand'+f+k);fingers.push({o,rest:o.quaternion.clone(),axis:curl.clone().applyQuaternion(turn(o).invert()),amount:[1.05,1.25,.8][k-1],spread:f==='Pinky'?1.12:f==='Index'?.92:1})}
  // The thumb folds across the palm rather than with the fingers.
  const across=new T.Vector3().crossVectors(axis,thumbward).multiplyScalar(palm.dot(new T.Vector3().crossVectors(axis,thumbward))>0?1:-1)
  const fold=new T.Vector3().crossVectors(at(bone(n+'HandThumb2')).sub(at(bone(n+'HandThumb1'))).normalize(),across).normalize()
  for(const k of [1,2,3]){const o=bone(n+'HandThumb'+k);fingers.push({o,rest:o.quaternion.clone(),axis:fold.clone().applyQuaternion(turn(o).invert()),amount:[.5,.45,.5][k-1],spread:1})}
  return {side,upper:joint(bone(n+'Arm'),bone(n+'ForeArm'),back),lower:joint(bone(n+'ForeArm'),hand,back),hand:joint(hand,mid,palm),fingers}
 })
 const legs=['Left','Right'].map((n,i)=>({side:i?1:-1,upper:joint(bone(n+'UpLeg'),bone(n+'Leg'),forward),lower:joint(bone(n+'Leg'),bone(n+'Foot'),forward),
  foot:joint(bone(n+'Foot'),bone(n+'ToeBase'),new T.Vector3(0,1,0))}))
 const toe=legs.map((l,i)=>at(bone((i?'Right':'Left')+'ToeBase')).sub(at(l.foot.o)))
 const G=new T.Vector3(),W=new T.Vector3()
 return {
  grip(i,k){for(const f of arms[i].fingers)f.o.quaternion.copy(f.rest).multiply(Q.setFromAxisAngle(f.axis,k*f.amount*f.spread))},
  // Close the hand round a bar at `point`. `out` runs wrist to knuckles, `palm` faces the bar.
  hold(i,point,out,palm,pole,squeeze=1,reach=.078,thick=.03){
   const a=arms[i];G.copy(out).normalize();W.copy(palm).addScaledVector(G,-palm.dot(G)).normalize()
   const wrist=point.clone().addScaledVector(G,-reach).addScaledVector(W,-thick),o=G.clone(),p=W.clone()
   solve(a.upper,a.lower,wrist,pole);aim(a.hand,o,p);this.grip(i,squeeze)
  },
  // Put the sole under the ankle at `point`, toes along `ahead`.
  step(i,point,ahead,pole,up=new T.Vector3(0,1,0)){
   const l=legs[i];solve(l.upper,l.lower,point,pole)
   // The foot bone slopes down to the toes: keep that slope.
   const flat=G.copy(ahead).normalize(),slope=toe[i].y/Math.hypot(toe[i].x,toe[i].z),d=flat.clone().addScaledVector(up,slope)
   aim(l.foot,d,up)
  },
  ankle:.121,ball:.132,legs,arms
 }
}
