import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'

export const modes=[
 {name:'On foot',lift:0},
 {name:'Horse',speed:4.6,fast:8.5,lift:.51,effort:.5},
 {name:'Bicycle',speed:5.7,fast:10,lift:.04,effort:1.1,freeSprint:true},
 {name:'Dirt bike',speed:8,fast:14,lift:.02,effort:.2,freeSprint:true}
]
const V=(...a)=>new T.Vector3(...a)
const ball=new T.SphereGeometry(1,20,14),cylinder=new T.CylinderGeometry(1,1,1,10)
const materials=new Map()
function add(parent,geometry,color,x,y,z){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.69}))
 const mesh=new T.Mesh(geometry,materials.get(color))
 mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}
function oval(parent,color,x,y,z,w,h,d,tilt=0){
 const m=add(parent,ball,color,x,y,z)
 m.scale.set(w,h,d);m.rotation.x=tilt
 return m
}
function rod(parent,color,a,b,r){
 const start=V(...a),end=V(...b),center=start.clone().lerp(end,.5)
 const m=add(parent,cylinder,color,...center.toArray())
 m.scale.set(r,start.distanceTo(end),r)
 m.quaternion.setFromUnitVectors(V(0,1,0),end.sub(start).normalize())
 return m
}
function joint(parent,x,y,z){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
const iron=0x38424a,rubber=0x16161b,chrome=0xbfc6c9
function cycle(motor){
 const root=new T.Group(),wheels=[],paint=motor?0xff5726:0x169fba
 const L=motor?.76:.59,r=.35
 for(const k of [-1,1]){
  const hub=joint(root,0,r,k*L)
  wheels.push(hub)
  add(hub,new T.TorusGeometry(motor?.272:.315,motor?.078:.035,12,48),rubber,0,0,0).rotation.y=Math.PI/2
  add(hub,new T.TorusGeometry(.272,.016,6,36),chrome,0,0,0).rotation.y=Math.PI/2
  rod(hub,iron,[-.084,0,0],[.084,0,0],.049)
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   rod(hub,chrome,[0,0,0],[0,.275*Math.cos(a),.275*Math.sin(a)],.005)
   if(motor)oval(hub,rubber,0,.33*Math.cos(a),.33*Math.sin(a),.085,.032,.04,a)
  }
  for(const side of [-1,1]){
   const start=[side*.075,r,k*L]
   rod(root,k<0?chrome:iron,start,[side*.061,.82,k<0?-.46:.05],motor?.032:.019)
   if(k>0)rod(root,paint,start,[side*.055,.32,-.09],.023)
  }
 }
 rod(root,paint,[0,.32,-.09],[0,.82,.05],.028)
 rod(root,paint,[0,.32,-.09],[0,.82,-.46],.039)
 rod(root,paint,[0,.82,.05],[0,.82,-.46],.03)
 rod(root,iron,[0,.8,-.46],[0,1.04,-.49],.028)
 rod(root,chrome,[-.34,1.04,-.49],[.34,1.04,-.49],.019)
 oval(root,rubber,0,.86,.04,.12,.052,motor?.46:.17)
 if(motor){
  oval(root,paint,0,.79,-.24,.155,.155,.26)
  oval(root,iron,0,.54,-.07,.145,.203,.25)
  for(let i=0;i<5;i++)oval(root,chrome,0,.47+i*.034,-.15,.152,.014,.156)
  oval(root,paint,0,.8,-.76,.126,.027,.31)
  oval(root,paint,0,.81,.55,.146,.047,.38)
  rod(root,iron,[.165,.64,.19],[.165,.82,.69],.067)
  oval(root,0xff3518,0,.839,.81,.093,.042,.051)
  oval(root,0xffedb4,0,.942,-.591,.102,.105,.064)
 }
 const crank=joint(root,0,.323,-.09)
 for(const k of [-1,1]){
  const offset=motor?0:k*.151
  rod(crank,iron,[k*.105,0,0],[k*.105,offset,0],.016)
  rod(crank,rubber,[k*.105,offset,0],[k*.213,offset,0],.023)
 }
 return {root,animate(distance){
  for(const wheel of wheels)wheel.rotation.x=-distance/r
  if(!motor)crank.rotation.x=-distance*2.8
 }}
}
function horse(asset){
 const root=asset,legs=[],head=joint(root,0,1.75,-.83),tail=joint(root,0,1.37,.77)
 const hair=0x1b1615,leather=0x43281a
 for(const mesh of [...root.children]){
  if(!mesh.isMesh)continue
  mesh.castShadow=mesh.receiveShadow=true
  if(mesh.name.startsWith('leg')){
   const rear=mesh.name.includes('Rear')
   const pos=mesh.geometry.attributes.position
   legs.push({rear,pos,rest:pos.array.slice(),phase:(mesh.name.endsWith('-1')?Math.PI:0)+(rear?Math.PI:0)})
  }else if(mesh.name==='tail')tail.attach(mesh)
  else if(/^(face|ear)/.test(mesh.name))head.attach(mesh)
 }
 for(const k of [-1,1]){
  oval(head,0x150e09,k*.131,-.035,-.154,.017,.016,.022)
  oval(head,hair,k*.065,-.326,-.369,.014,.028,.018,.4)
  rod(head,leather,[k*.133,.086,-.059],[k*.095,-.291,-.312],.009)
  rod(root,leather,[k*.098,1.46,-1.145],[k*.164,1.665,-.281],.006)
  oval(root,0x24494d,k*.268,1.304,.014,.042,.134,.276)
  oval(root,leather,k*.292,1.29,-.068,.032,.132,.14)
 }
 oval(root,leather,0,1.48,.014,.244,.055,.31)
 let last,phase=0,weight=0
 return {root,animate(distance){
  const delta=last==null?0:Math.abs(distance-last)
  last=distance
  if(delta<2)phase+=delta*3.5
  weight+=((delta>.0001?1:0)-weight)*.25
  for(const {pos,rest,phase:offset,rear} of legs){
   const t=phase+offset,swing=Math.max(0,Math.sin(t))*weight
   for(let i=0;i<pos.count;i++){
    const y=rest[3*i+1],a=T.MathUtils.smoothstep(1.15-y,0,1.15)
    pos.setY(i,y+.17*swing*a)
    pos.setZ(i,rest[3*i+2]+.32*Math.cos(t)*weight*a+(rear?.074:-.095)*Math.sin(a*Math.PI)*swing)
   }
   pos.needsUpdate=true
  }
  tail.rotation.z=.135*Math.sin(phase)*weight
  head.rotation.x=.037*Math.sin(phase*2)*weight
 }}
}
export async function transport(scene){
 const asset=await new GLTFLoader().loadAsync('/trail-horse.glb')
 const models=[]
 return (index,hero,distance,grade)=>{
  if(index&&!models[index]){
   const model=index===1?horse(asset.scene):cycle(index===3)
   scene.add(model.root);models[index]=model
  }
  models.forEach(({root,animate},i)=>{
   root.visible=i===index
   if(!root.visible)return
   root.position.copy(hero.position);root.position.y-=modes[i].lift
   root.rotation.set(grade,hero.rotation.y,0,'YXZ')
   animate(distance)
  })
 }
}
