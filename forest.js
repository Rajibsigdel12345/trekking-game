import {surface} from './materials.js'
import * as T from 'three'

// Shared conifer meshes use the same branch positions at both detail levels.
function pine(detailed,type){
 const vertices=[],colors=[]
 let seed=419+type*37
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 function triangle(a,b,c,color){
  vertices.push(...a,...b,...c)
  const rgb=color.toArray()
  colors.push(...rgb,...rgb,...rgb)
 }
 const n=detailed?14:5
 function trunk(i,h){
  const radius=.022*(1.1-h),angle=i*2*Math.PI/n
  return [radius*Math.cos(angle),h,radius*Math.sin(angle)]
 }
 for(let i=0;i<n;i++){
  const bark=new T.Color(i%2?0x583a2a:0x654533)
  triangle(trunk(i,-.055),trunk(i,.96),trunk(i+1,.96),bark)
  triangle(trunk(i,-.055),trunk(i+1,.96),trunk(i+1,-.055),bark)
 }
 const trunkCount=vertices.length/3
 if(type===3){
  // Broadleaf oak with offset crown clusters.
  for(let i=0;i<14;i++){
   const a=i*2.4,r=.15*(1-i/16),y=.55+.027*i
   const size=.155+random()*.035
   const crown=new T.IcosahedronGeometry(size,detailed?1:0)
   const pos=crown.attributes.position
   const pt=j=>[r*Math.cos(a)+pos.getX(j),y+pos.getY(j)*.89,r*Math.sin(a)+pos.getZ(j)]
   for(let j=0;j<pos.count;j+=3)triangle(pt(j),pt(j+1),pt(j+2),new T.Color(0x587534).multiplyScalar(.68+i*.042+.07*Math.sin(j)))
   crown.dispose()
  }
 }else for(let layer=0;layer<13;layer++){
  const base=type===2?.12+layer*.068:.235+layer*.059
  const count=layer>9?6:10
  for(let j=0;j<count;j++){
   const angle=layer*2.39+(j+random()*.35)*Math.PI*2/count
   const length=(type===1?1.32:type===2?.69:1)*(1-base)*(.21+random()*.12)
   const h=base+.035*random()
   const color=new T.Color([0x174534,0x315856,0x133a36][type]).lerp(new T.Color(0x648446),.52*base+random()*.24)
   const point=(t,side,rise)=>[
    length*(t*Math.cos(angle)-side*Math.sin(angle)),
    h+length*(rise-(type===1?.48:.24)*t+.13*t*t),
    length*(t*Math.sin(angle)+side*Math.cos(angle))]
   if(!detailed){
    triangle(point(0,0,.63),point(1,-.26,0),point(.86,.31,0),color)
    triangle(point(0,0,.63),point(0,0,-.14),point(1,0,0),color)
    continue
   }
   // Layered, folded sprays leave gaps for sunlight between branch tips.
   const bark=new T.Color(0x513c2f)
   triangle(point(0,0,.03),point(0,0,-.055),point(.96,0,0),bark)
   for(let k=0;k<7;k++){
    const t=k/7,w=.32*(1-t*.75),tip=t+.23
    const a=point(t,0,.48*(1-t)),b=point(tip,0,.21*(1-t))
    for(const sign of [-1,1]){
     const c=point(t+.16,sign*w,-.06),d=point(t+.36,sign*w*.75,-.155)
     triangle(a,c,b,color)
     triangle(b,c,d,color.clone().multiplyScalar(.76))
     triangle(a,d,point(t+.07,sign*w*.48,.15),color.clone().multiplyScalar(1.14))
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const uv=[]
 for(let i=0;i<vertices.length;i+=3){
  const [x,y,z]=[vertices[i],vertices[i+1],vertices[i+2]]
  uv.push(Math.atan2(x,z)/(2*Math.PI)+.5,y*4)
 }
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.addGroup(0,trunkCount,0)
 geo.addGroup(trunkCount,vertices.length/3-trunkCount,1)
 geo.computeVertexNormals()
 return geo
}

export function forest(scene,trees){
 if(!trees.length)return ()=>{}
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.96})
 const bark=surface("bark_brown_02",.92,{side:T.DoubleSide})
 const meshes=Array.from({length:8},(_,i)=>{
  const mesh=new T.InstancedMesh(pine(i%2,Math.floor(i/2)),[bark,material],trees.length)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
 })
 let lastX=Infinity,lastS=Infinity,lastScale=0
 return (x,s,scale)=>{
  if(Math.hypot(x-lastX,s-lastS)<4&&scale===lastScale)return
  lastX=x;lastS=s;lastScale=scale
  const radius=scale>=1?36:21
  for(const mesh of meshes)mesh.count=0
  for(const t of trees){
   const distance=Math.hypot(x-t.x,s-t.s)
   if(distance>335)continue
   const mesh=meshes[t.type*2+Number(distance<radius)]
   mesh.setMatrixAt(mesh.count++,t.matrix)
  }
  for(const mesh of meshes){
   mesh.instanceMatrix.needsUpdate=true
   mesh.computeBoundingSphere()
  }
 }
}
