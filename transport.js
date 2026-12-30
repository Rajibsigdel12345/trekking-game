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
function horse(){
 const root=new T.Group(),coat=0x86452c,mane=0x261a18,leather=0x472717
 const body=joint(root,0,0,0),legs=[]
 oval(body,coat,0,1.095,.024,.316,.374,.79)
 oval(body,coat,0,1.115,.503,.328,.373,.37)
 oval(body,coat,0,1.12,-.444,.298,.366,.353)
 oval(body,coat,0,1.465,-.679,.202,.551,.274,-.52)
 oval(body,mane,0,1.58,-.5,.093,.484,.111,-.58)
 const head=joint(body,0,1.82,-.955)
 oval(head,coat,0,-.03,-.043,.16,.195,.237,-.23)
 oval(head,coat,0,-.157,-.207,.126,.276,.128,.77)
 oval(head,0x442b22,0,-.32,-.353,.122,.1,.119)
 for(const k of [-1,1]){
  oval(head,mane,k*.089,.167,.015,.045,.119,.044,-.19)
  oval(head,0x120e0a,k*.141,-.025,-.123,.022,.029,.03)
  rod(head,leather,[k*.124,-.285,-.32],[k*.137,.06,.06],.019)
  rod(body,leather,[k*.13,1.54,-1.26],[k*.225,1.55,-.524],.011)
  for(const end of [-1,1]){
   const thigh=joint(root,k*.171,1.16,end*.49)
   oval(thigh,coat,0,-.204,0,.127,.342,.14)
   const shin=joint(thigh,0,-.52,0)
   oval(shin,coat,0,-.17,0,.069,.24,.073)
   rod(shin,mane,[0,-.29,0],[0,-.57,0],.048)
   oval(shin,rubber,0,-.576,-.019,.082,.075,.099)
   legs.push({thigh,shin,phase:(k===1?Math.PI:0)+(end===1?1.55:0)})
  }
 }
 const tail=oval(body,mane,0,.923,.878,.089,.493,.109,-.27)
 oval(body,0x3b535a,0,1.302,.024,.345,.161,.452)
 oval(body,leather,0,1.428,.03,.226,.064,.301)
 return {root,animate(d){
  for(const {thigh,shin,phase} of legs){
   const t=d*3.2+phase
   thigh.rotation.x=.41*Math.sin(t)
   shin.rotation.x=-.36*Math.max(0,Math.cos(t))
  }
  body.position.y=.025*Math.sin(d*6.4)
  tail.rotation.z=.17*Math.sin(d*3.2)
  head.rotation.x=.072*Math.sin(d*3.2)
 }}
}
export function transport(scene){
 const models=[]
 return (index,hero,distance,grade)=>{
  if(index&&!models[index]){
   const model=index===1?horse():cycle(index===3)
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
