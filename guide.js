import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {rig} from './rig.js'

// The guide shares the trekker's body but is his own man: Dhaka topi, dark glasses, a short
// beard, a red down jacket and his poles strapped to the pack. He watches you come, and
// joins his hands in greeting when you are near.
function dhaka(){
 // Hand-woven cotton: rows of small stepped diamonds.
 const c=document.createElement('canvas'),n=c.width=c.height=128,g=c.getContext('2d'),ink=['#7c1420','#e8ded0','#1c1a22','#c8642a','#285a4a']
 g.fillStyle=ink[0];g.fillRect(0,0,n,n)
 for(let y=0;y<n;y+=2)for(let x=0;x<n;x+=2){
  const u=Math.abs((x+(Math.floor(y/32)%2)*16)%32-16),v=Math.abs(y%32-16),d=u+v
  g.fillStyle=d<5?ink[3]:d<9?ink[1]:d<13?ink[2]:d<16?ink[0]:y%32<3?ink[4]:ink[0];g.fillRect(x,y,2,2)
  g.fillStyle=`rgba(${(x+y)%4?0:255},${(x+y)%4?0:240},${(x+y)%4?0:220},.10)`;g.fillRect(x,y,1,2)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,1);t.anisotropy=4;return t
}
// Which garment each point of the body belongs to, and where it sits on the standing body.
// Everyone who wears this body shares the result.
const sewn=new WeakMap()
export function garments(o){
 const from=o.geometry;if(sewn.has(from))return sewn.get(from)
 const v=new T.Vector3(),g=new T.BufferGeometry(),{position,skinIndex,skinWeight}=from.attributes,wear=new Float32Array(position.count),place=new Float32Array(position.count*3)
 for(const k in from.attributes)g.setAttribute(k,from.attributes[k]);g.setIndex(from.index)
 for(let i=0;i<position.count;i++){
  let most=0,b=0;for(let k=0;k<4;k++){const w=skinWeight.getComponent(i,k);if(w>most){most=w;b=skinIndex.getComponent(i,k)}}
  o.applyBoneTransform(i,v.fromBufferAttribute(position,i));v.applyMatrix4(o.matrixWorld)
  const n=o.skeleton.bones[b].name
  wear[i]=/Hand/.test(n)?0:/Head|Neck/.test(n)?1:/Foot|Toe/.test(n)?3:/Leg/.test(n)||/Hips/.test(n)&&v.y<.98&&v.z<.13?2:/Spine|Hips/.test(n)&&v.z>.135?5:4
  v.toArray(place,i*3)
 }
 g.setAttribute('wear',new T.BufferAttribute(wear,1));g.setAttribute('place',new T.BufferAttribute(place,3))
 sewn.set(from,g);return g
}
const solid=(g,o)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial(o));m.castShadow=m.receiveShadow=true;return m}
// The Dhaka topi. It rises a little higher on one side and folds in at the crown.
export function topiHat(){
 const topi=new T.Group(),cloth=dhaka(),side=new T.CylinderGeometry(.92,1,1,40,4,true),sp=side.attributes.position
 for(let i=0;i<sp.count;i++){const y=sp.getY(i)+.5;sp.setY(i,y*(1+.22*sp.getX(i)*y)-.5)}side.computeVertexNormals()
 const wall=solid(side,{map:cloth,roughness:.95,side:T.DoubleSide}),crown=solid(new T.SphereGeometry(.925,32,8,0,Math.PI*2,0,Math.PI/2),{map:cloth,roughness:.95})
 wall.scale.set(.107,.08,.130);crown.scale.set(.107,.018,.130);crown.position.y=.038;crown.rotation.z=.1
 topi.add(wall,crown);topi.position.set(0,1.784,-.028);topi.rotation.x=.10;return topi
}
// Joins the hands in greeting, k from 0 to 1, on top of whatever the arms were doing.
export function namaste(root,body){
 const dir=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(root.quaternion),from=new Map(),bones=body.arms.map(a=>[a.upper.o,a.lower.o,a.hand.o,...a.fingers.map(f=>f.o)])
 return k=>{
  if(k<=.002)return
  for(const i of [0,1]){
   const s=i?1:-1
   from.clear();for(const o of bones[i])from.set(o,o.quaternion.clone())
   body.hold(i,root.localToWorld(new T.Vector3(0,1.315,-.27)),dir(0,1,-.28),dir(-s,0,0),dir(s,-.75,.12),-.3,.085,.027)
   for(const [o,r] of from)o.quaternion.slerpQuaternions(r,o.quaternion.clone(),k)
  }
 }
}
export function localGuide(scene,hero){
 const root=new T.Group(),model=clone(hero.root.children[0]),bone=n=>model.getObjectByName('mixamorig'+n)
 root.add(model);scene.add(root);root.updateMatrixWorld(true)
 const rest=new Map(),names=['Hips','Spine','Spine1','Spine2','Neck','Head'],[hips,spine,,chest,neck,head]=names.map(bone),v=new T.Vector3()
 model.traverse(o=>{
  if(o.isBone)rest.set(o,o.quaternion.clone())
  if(!o.isSkinnedMesh)return
  o.geometry=garments(o);o.castShadow=o.receiveShadow=true;o.frustumCulled=false
  const m=o.material=o.material.clone()
  m.onBeforeCompile=s=>{
   s.vertexShader='attribute float wear;attribute vec3 place;varying float vWear;varying vec3 vPlace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWear=wear;vPlace=place;')
   s.fragmentShader='varying float vWear;varying vec3 vPlace;\nfloat gh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5453);}\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 c=diffuseColor.rgb;float lum=dot(c,vec3(.3,.59,.11)),warm=(c.r-c.b)/max(c.r,.02),part=floor(vWear+.5);
    float bare=smoothstep(.07,.15,lum)*smoothstep(.34,.5,warm);
    vec3 skin=c*vec3(.74,.60,.50);
    if(part<.5)c=skin;
    else if(part<1.5){
     float jaw=smoothstep(1.652,1.628,vPlace.y)*smoothstep(-.015,-.06,vPlace.z),lip=smoothstep(.010,.004,abs(vPlace.y-1.622))*smoothstep(.032,.022,abs(vPlace.x)),tash=smoothstep(.009,.004,abs(vPlace.y-1.643))*smoothstep(.04,.028,abs(vPlace.x))*step(vPlace.z,-.09);
     float hair=max(jaw*(1.-lip),tash)*(.72+.28*gh(floor(vPlace*900.)));
     c=mix(skin,vec3(.018,.013,.010),hair*.8);
    }else if(part<2.5)c=vec3(.115,.098,.072)*clamp(lum/.035,.25,2.4);
    else if(part<3.5)c=c*vec3(.8,.75,.7);
    else if(part<4.5){
     // Down jacket: stitched rows, puffed between.
     float row=abs(fract(vPlace.y*17.)-.5)*2.,puff=smoothstep(.0,.22,1.-row);
     c=mix(vec3(.225,.026,.021)*clamp(lum/.036,.45,1.9)*mix(.5,1.,puff),skin,bare*smoothstep(1.36,1.42,vPlace.y));
    }else c=vec3(.022,.075,.115)*clamp(lum/.036,.3,2.4);
    diffuseColor.rgb=c;}`)
  }
  m.customProgramCacheKey=()=>'guide'
 })
 const body=rig(root,bone),make=solid,topi=topiHat(),join=namaste(root,body)
 root.add(topi)
 const glasses=new T.Group(),dark={color:'#08090b',roughness:.08,metalness:.35,side:T.DoubleSide,envMapIntensity:1.4},frame={color:'#15161a',roughness:.45}
 const arc=(from,to,h,o,y=0,r=1)=>{const m=make(new T.CylinderGeometry(r,r*.97,h,18,1,true,from,to-from),o);m.position.y=y;glasses.add(m)}
 // A lens is a rounded patch wrapped round the face.
 const lens=(k,size,r,o)=>{const g=new T.CircleGeometry(1,32),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),f=Math.pow(Math.max(1e-6,x**4+y**4),-.25)*Math.hypot(x,y)*.45+.55,a=Math.PI+k*.49+x*f*.36*size,h=y*f*.0235*size;q.setXYZ(i,Math.sin(a)*r,h-(k*x<0?.003*Math.abs(x):0),Math.cos(a)*r)}g.computeVertexNormals();glasses.add(make(g,o))}
 for(const k of [-1,1]){const b=Math.PI+k*.84;lens(k,1,1.012,dark);lens(k,1.13,1,frame);const e=Math.PI+k*1.75;arc(Math.min(b,e),Math.max(b,e),.006,frame,.009,1.005)}
 arc(Math.PI-.14,Math.PI+.14,.005,frame,.006,1.005)
 glasses.scale.set(.087,1,.124);glasses.position.set(0,1.681,-.03);root.add(glasses)
 const poles=new T.Group()
 for(const k of [-1,1]){
  const at=(m,y)=>{m.position.set(k*.215,y,.2);poles.add(m)}
  at(make(new T.CylinderGeometry(.008,.008,.42,10),{color:'#2a2d31',metalness:.6,roughness:.35}),1.17)
  at(make(new T.CylinderGeometry(.0095,.0095,.16,10),{color:'#b98a36',metalness:.4,roughness:.4}),1.08)
  at(make(new T.CylinderGeometry(.015,.013,.12,12),{color:'#17181a',roughness:.9}),1.43)
  at(make(new T.CylinderGeometry(.024,.03,.008,16),{color:'#17181a',roughness:.8}),.985)
 }
 root.add(poles);root.updateMatrixWorld(true);head.attach(topi);head.attach(glasses);chest.attach(poles)
 const dir=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(root.quaternion),at=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z)),turn=new T.Quaternion(),e=new T.Euler(),spin=(x,y,z)=>turn.setFromEuler(e.set(x,y,z))
 const stand=hips.position.clone()
 let greet=0,look=0,last=0
 // near: the walker's place. They are greeted within about five metres.
 function update(time,near,talking=false){
  const dt=Math.min(.1,Math.max(0,time-last));last=time
  const far=root.position.distanceTo(near);root.visible=far<140
  if(!root.visible||far>60&&Math.floor(time*20)%4)return
  root.updateMatrixWorld(true);const q=root.worldToLocal(v.copy(near)),angle=Math.atan2(-q.x,-q.z),seen=far<14&&Math.abs(angle)<2
  look+=((seen?T.MathUtils.clamp(angle,-1.05,1.05):.35*Math.sin(time*.21)*Math.sin(time*.47+1))-look)*(1-Math.exp(-dt*3.2))
  greet+=((talking||far<4.6&&seen?1:0)-greet)*(1-Math.exp(-dt*3.6))
  for(const [o,r] of rest)o.quaternion.copy(r)
  const breath=Math.sin(time*1.6),lean=.014*Math.tanh(3*Math.sin(time*.33)),k=greet*greet*(3-2*greet)
  hips.position.copy(stand);hips.position.x-=lean
  hips.quaternion.premultiply(spin(0,0,lean*1.1));spine.quaternion.premultiply(spin(.012*breath+.09*k,look*.14,-lean*1.5))
  neck.rotateY(look*.42);head.rotateY(look*.46);neck.rotateX(.13*k);head.rotateX(.15*k)
  root.updateMatrixWorld(true)
  for(const i of [0,1]){
   const s=i?1:-1
   body.hold(i,at(s*.115,1.275+.004*breath,-.165),dir(-s*.55,.75,-.12),dir(0,-.1,1),dir(s*.75,-1,.25),.85,.07,.03)
  }
  join(k)
 }
 return {root,update}
}
