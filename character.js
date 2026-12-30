import {head,weave} from './portrait.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
export function trekker(scene){
 const root=new T.Group()
 scene.add(root)
 function part(parent,col,x,y,z,w,h,d,round=false){
  const m=new T.Mesh(round?new T.SphereGeometry(.5,36,24):new RoundedBoxGeometry(1,1,1,2,.13),new T.MeshStandardMaterial({color:col,roughness:.83}))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true
  if(w>.09 && !parent.userData.face && col!==0x452818 && col!==0xb77b55){m.material.map=weave;m.material.bumpMap=weave;m.material.bumpScale=.0013}
  parent.add(m);return m
 }
 part(root,0xb3b8a4,0,1.18,0,.477,.62,.31)
 const face=head(root,part)
 part(root,0xa6ad9b,0,1.433,.02,.435,.142,.34,true)
 for(const k of [-1,1]){
  const shoulder=part(root,0xafb5a1,k*.207,1.37,0,.254,.236,.303,true)
  shoulder.rotation.z=-k*.39
  const collar=part(root,0x978e77,k*.095,1.473,-.099,.168,.123,.142,true)
  collar.rotation.z=k*.25
 }
 part(root,0x6e6252,0,1.51,.014,.29,.079,.28,true)
 part(root,0x34332f,0,1.22,-.158,.095,.535,.023)
 for(const k of [-1,1]){
  part(root,0x796449,k*.165,1.295,-.15,.068,.46,.096,true)
  part(root,0x49505a,k*.165,1.27,-.198,.067,.051,.018)
 }
 for(const k of [-1,1]){
  part(root,0x929678,k*.102,1.29,-.174,.086,.102,.022)
  part(root,0xb6b397,k*.102,1.332,-.19,.091,.032,.015)
  part(root,0x897051,k*.102,1.33,-.202,.014,.014,.009,true)
 }
 part(root,0x39271a,0,.923,-.016,.49,.058,.322)
 const pack=new T.Group()
 root.add(pack)
 part(pack,0xd1c1a0,0,1.26,.235,.41,.531,.25)
 part(pack,0xe0ccac,0,1.458,.294,.421,.178,.184)
 for(const k of [-1,1]){
  part(pack,0xb7ac92,k*.199,1.15,.265,.135,.34,.22,true)
  part(pack,0x503824,k*.12,1.407,.396,.032,.21,.018)
  part(pack,0x9c8460,k*.12,1.367,.409,.055,.07,.025)
 }
 for(const k of [-1,1]){
  part(pack,0x1b212a,k*.19,1.2,.432,.018,.395,.032)
  part(pack,0x9caaad,k*.19,1.22,.454,.022,.046,.013)
  part(pack,0x141b23,k*.25,1.15,.37,.086,.027,.036)
 }
 part(pack,0xcbbda2,0,1.154,.379,.345,.238,.122)
 part(pack,0x443227,0,1.205,.444,.32,.012,.009)
 part(pack,0x80664d,0,1.028,.29,.39,.05,.209)
 const limbs=[]
 for(const k of [-1,1]){
  const leg=new T.Group(),arm=new T.Group()
  root.add(leg,arm);leg.position.set(.124*k,.88,0);arm.position.set(k*.29,1.4,0)
  part(leg,0x868a8a,0,-.20,0,.25,.56,.29,true)
  const knee=new T.Group();leg.add(knee);knee.position.y=-.39
  part(knee,0x868a8a,0,-.16,0,.207,.51,.24,true)
  part(leg,0x878989,k*.084,-.203,.024,.096,.17,.2)
  part(knee,0x452818,0,-.38,-.05,.22,.19,.34)
  part(arm,0xb3b8a4,0,-.26,0,.186,.72,.22,true)
  part(arm,0xb77b55,0,-.61,-.03,.14,.19,.18,true)
  const pole=new T.Group()
  arm.add(pole);pole.position.set(k*.05,-.61,-.03)
  part(pole,0x23272b,0,-.37,0,.026,.96,.026)
  part(pole,0xc4a16c,0,-.43,0,.03,.18,.03)
  part(pole,0x181a20,0,-.78,0,.075,.032,.075)
  limbs.push({leg,arm,k,knee,pole})
 }
 return {root,ride(index,distance){
  pack.rotation.z=0
  for(const {leg,arm,k,knee,pole} of limbs){
   const turn=index===2?distance*2.8:0
   const drop=index===2?.557-k*.15*Math.cos(turn):index===1?.63:.545
   const reach=index===2?.09+k*.15*Math.sin(turn):.135
   const bend=Math.acos(Math.min(.998,Math.hypot(drop,reach)/.77))
   leg.position.x=k*(index===1?.315:.173)
   leg.rotation.x=bend+Math.atan2(reach,drop)
   knee.rotation.x=-2*bend
   arm.rotation.set(index===1?.91:.99,0,0)
   pole.visible=false
  }
 },pose(enabled){
  for(const {arm,k,pole} of limbs){
   pole.visible=!enabled
   arm.rotation.set(enabled&&k===1?1.97:.16,0,enabled&&k===1?-.34:0,'ZXY')
  }
 },step(t,moving){
  pack.rotation.z=moving?.038*Math.cos(t):0
  for(const {leg,arm,k,knee,pole} of limbs){
   leg.position.x=k*.124
   pole.visible=true
   leg.rotation.x=moving?k*.52*Math.sin(t):0
   arm.rotation.x=-leg.rotation.x+.16
   knee.rotation.x=moving?-.52*Math.max(0,k*Math.cos(t)):0
   pole.rotation.x=-arm.rotation.x*.56-.12
  }
 }}
}
