import * as T from 'three'

import fabricURL from './high_quality_square_texture_image_6ab7d0b9_2K.jpg'
import referenceURL from './Main_character_four_side_view_5c1f472e.jpg'
const loader=new T.TextureLoader()
export const weave=loader.load(fabricURL)
weave.colorSpace=T.SRGBColorSpace
weave.anisotropy=4
const portrait=loader.load(referenceURL)
portrait.colorSpace=T.SRGBColorSpace
portrait.anisotropy=4
const gauss=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2))
const G=(x,y)=>gauss(x-.039,y,.029,.014)

// Coordinates in the face plane. The front of the head faces local negative Z.
function features(x,y){
 const a=Math.abs(x)
 const socket=G(a,y-.003)
 const brow=G(a,y-.023)
 const cheek=gauss(a-.052,y+.024,.034,.023)
 const nose=gauss(a,y+.025,.014,.044)
 const tip=gauss(a,y+.035,.015,.013)
 const mouth=gauss(a,y+.067,.034,.009)
 const chin=gauss(a,y+.103,.041,.023)
 return {socket,brow,cheek,mouth,depth:-.013*socket+.009*brow+.008*cheek+
  .025*nose+.016*tip+.009*gauss(a-.014,y+.039,.009,.008)+.009*mouth+.022*chin+
  .012*gauss(a,y+.067,.048,.039)}
}
function width(y){return .098*(1+.12*T.MathUtils.smoothstep(-y,.055,.12))}

// Map the frontal region of the supplied 1344 by 756 turnaround onto the relief.
function sculpt(){
 const g=new T.SphereGeometry(1,144,104),pos=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)*.142,x=pos.getX(i)*width(y),z=pos.getZ(i)
  const mask=T.MathUtils.smoothstep(-z,0,.38)
  const chin=T.MathUtils.smoothstep(-y,.076,.139)
  pos.setXYZ(i,x,y,z*.108-mask*features(x,y).depth*.74-.038*chin)
  uv.setXY(i,(832-x*268)/1344,1-(110-y*311)/756)
 }
 g.computeVertexNormals()
 return g
}
const face=sculpt()
export function head(root,part){
 const h=new T.Group()
 h.userData.face=true;h.position.set(0,1.678,-.024);root.add(h)
 const mesh=new T.Mesh(face,new T.MeshStandardMaterial({map:portrait,roughness:.74}))
 mesh.castShadow=mesh.receiveShadow=true;h.add(mesh)
 part(h,0xa16c4d,0,-.149,.009,.147,.156,.136,true)
 part(h,0x32241d,0,.038,.046,.208,.231,.168,true)
 for(const k of [-1,1]){
  part(h,0xbb8463,k*.096,-.018,.003,.031,.06,.041,true)
  part(h,0x724733,k*.106,-.018,-.007,.011,.036,.02,true)
  part(h,0x37261f,k*.091,.029,-.012,.026,.089,.055,true)
 }
 // Overlapping tapered locks follow the crown, leaving the forehead exposed.
 const locks=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({roughness:.86}),220)
 const lock=new T.Object3D()
 for(let i=0;i<220;i++){
  const t=i/220,a=i*2.39996,r=Math.sqrt(t)
  lock.position.set(.091*r*Math.sin(a),.128-.063*t+.006*Math.sin(i*4),.012+.098*r*Math.cos(a))
  lock.scale.set(.013,.017,.047)
  lock.rotation.set(-.35+.19*Math.sin(a),.52+.26*Math.sin(i),.1)
  lock.updateMatrix()
  locks.setMatrixAt(i,lock.matrix)
  locks.setColorAt(i,new T.Color(0x412d21).multiplyScalar(.77+.46*Math.cos(i*4)))
 }
 locks.castShadow=locks.receiveShadow=true
 h.add(locks)
 return h
}
