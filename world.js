import {forest} from './forest.js'
import {surface, groundMesh} from './materials.js'
import * as T from 'three'
import {route,path,altitude,stops,clamp,fork} from './game.js'
export const ground=(x,s)=>{
 const d=Math.min(Math.abs(x-path(s)),Math.abs(x-path(s,1)))
 const bank=Math.max(0,d-2.4)
 return altitude(s)-1780+bank*(.18+.12*Math.sin(s*.05+x*.13)+.14*Math.cos(x*.25)) - 3*clamp((14-Math.abs(s-276))/5,0,1)
}
export const floor=(x,s)=>Math.abs(s-276)<15 ? altitude(s)-1779.85:ground(x,s)
// Interpolate the same two triangles per grid cell as landscape().
export function footing(x,s){
 const z=2*Math.floor(s/2),a=2*Math.floor(x/2),u=(x-a)/2,v=(s-z)/2
 const b=ground(a+2,z),c=ground(a,z+2)
 let y=u+v<=1?ground(a,z)*(1-u-v)+b*u+c*v:ground(a+2,z+2)*(u+v-1)+b*(1-v)+c*(1-u)
 if(z<262||z>=290){
  for(const branch of fork(z)||fork(z+2)?[0,1]:[0]){
   const edge=Math.abs(x-((1-v)*path(z,branch)+v*path(z+2,branch)))
   if(edge<=1.77+.15*((1-v)*Math.cos(z)+v*Math.cos(z+2)))
    y=Math.max(y,(1-v)*altitude(z)+v*altitude(z+2)-1779.9)
  }
 }
 const step=2*Math.round(s/2)
 if(step>495&&step<780&&Math.abs(s-step)<=.55&&Math.abs(x-path(step))<=1.725)
  y=Math.max(y,altitude(step)-1779.795)
 if(s>=259.75&&s<=292.25){
  for(let t=Math.max(260,Math.round(s*2)/2-1);t<=Math.min(292,s+1.25);t+=.5){
   const angle=-Math.atan(path(t+.5)-path(t-.5)),dx=x-path(t),dz=t-s
   if(Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))<=2&&Math.abs(dx*Math.sin(angle)+dz*Math.cos(angle))<=.26)
    y=Math.max(y,altitude(t)-1779.795)
  }
  if(s>=262&&s<=290)y=Math.max(y,altitude(s)-1779.795)
 }
 return y
}
export function landscape(scene){
 let seed=567+route.id
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 const alpine=['snow','ice'].includes(route.zone),dry=route.zone==='dry'
 const trees=[],objects=[],batch=new Map(),dummy=new T.Object3D()
 const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),cone=new T.ConeGeometry(1,1,8)
 function add(g,c,x,y,s,w,h,d,a=0,r=0){
  dummy.position.set(x,y,-s);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,r);dummy.updateMatrix()
  if(!batch.has(g))batch.set(g,[])
  batch.get(g).push([dummy.matrix.clone(),new T.Color(c)])
 }
 const glass=new T.BoxGeometry()
 const boulder=new T.IcosahedronGeometry(1,5)
 const points=boulder.attributes.position
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
  const radius=1+.13*Math.sin(4*x+3*z)*Math.cos(5*y-z)+.045*Math.sin(13*z+9*x)
  points.setXYZ(i,x*radius,y*radius,z*radius)
 }
 boulder.computeVertexNormals()
 const timber=new T.BoxGeometry()
 const wood=new Set([0x53372a,0x573725,0x54301e,0x633524,0x986339,0x533328])
 const box=(...args)=>add(args[0]===0xf5b869?glass:wood.has(args[0])?timber:cube,...args)
 const land=[],landColors=[],trail=[],trailColors=[]
 function tile(vertices,tints,a,b,c,d,tint){
  vertices.push(...a,...b,...c,...b,...d,...c)
  const rgb=new T.Color(tint).toArray()
  for(let i=0;i<6;i++)tints.push(...rgb)
  // Preserve the terrain seed used for prop placement.
  rnd();rnd()
 }
 for(let s=-40;s<(route.distanceMeters+60);s+=2){
  const point=(x,t)=>[x,ground(x,t),-t]
  for(let x=-88;x<88;x+=2){
   tile(land,landColors,point(x,s),point(x+2,s),point(x,s+2),point(x+2,s+2),Math.abs(s-276)<13?0xadaca6:alpine?0xffffff:dry?0xffe8bf:Math.sin(x*.18+s*.1)+rnd()>.8?0xe1f6b5:0xc9e398)
  }
  for(const b of fork(s)||fork(s+2)?[0,1]:[0]){
   const edge=(t,k)=>[path(t,b)+k*(1.77+.15*Math.cos(t)),altitude(t)-1779.90,-t]
   if(s<262||s>=290)tile(trail,trailColors,edge(s,-1),edge(s,1),edge(s+2,-1),edge(s+2,1),alpine?0xa3bdcc:0xffecd3)
   if(s>495&&s<780&&!b)box(0x94897a,path(s),altitude(s)-1779.92,s,3.45,.25,1.1)
   if(Math.abs(s-276)>18){
    const x=path(s,b)+(rnd()>.5?1:-1)*(1.5+rnd()*.85)
    add(rock,0x948575,x,ground(x,s)+.09,s,.09+rnd()*.32,.11,.23)
   }
  }
 }
 scene.add(groundMesh(land,landColors,alpine?'snow_02':dry?'rock_face_03':'forest_ground_04',4.8,.86))
 scene.add(groundMesh(trail,trailColors,alpine?'snow_02':'rocky_trail',3.2,1.04))

 function plant(x,y,s,h,angle,w,d){
  dummy.position.set(x,y,-s);dummy.rotation.set(0,angle,0)
  dummy.scale.set(h*w,h,h*d);dummy.updateMatrix()
  const variety=Math.abs(Math.floor(19*x+31*s))%10
  const type=variety<3?0:variety<6?1:variety<8||altitude(s)>2600?2:3
  trees.push({x,s,type,matrix:dummy.matrix.clone()})
  return Math.min(3.45,h*Math.max(w,d)*[.28,.355,.23,.33][type])
 }
 if(!alpine&&!dry)for(const [x,s,h] of [[-5,1,9],[6,3,10],[10,9,6],[-7,17,11],[-4,34,8],[0,46,10],[-6,53,8]]){
  if(Math.abs(x-path(s))<3.6)continue
  const crown=plant(x,ground(x,s),s,h,s,1,1)
  objects.push({x,s,r:.65,crown})
 }
 for(let i=0;i<4600;i++){
  const s=rnd()*(route.distanceMeters+60)-23,x=rnd()*150-75,y=ground(x,s)
  const d=Math.min(Math.abs(x-path(s)),Math.abs(x-path(s,1)))
  if(s<90&&Math.abs(x)<24&&s>0)continue
  if(d<3.6||Math.abs(s-276)<16||d<17&&(s<50||stops.some(t=>Math.abs(s-t.at)<14)))continue
  let crown=0
  const h=3+rnd()*10
  if(alpine||dry||rnd()<.19)add(d<10?boulder:rock,0x78796b,x,y,s,h*.24,h*.25,h*.2)
  else{
   crown=plant(x,y,s,h,rnd()*Math.PI*2,.86+rnd()*.35,.93+rnd()*.14)
  }
  if(d<30)objects.push({x,s,r:.75,crown})
 }
 function flags(x,s,y,width){
  for(const k of [-1,1])box(0x573725,x+k*width/2,y+2.2,s,.12,4.4,.12)
  for(let i=0;i<24;i++){
   const f=i/23
   box([0x1867aa,0xf8f0d8,0xd33f25,0x148579,0xfdb62d][i%5],x+(f-.5)*width,y+4-.82*Math.sin(f*Math.PI),s,width/25,.45,.04,0,.18*Math.cos(f*Math.PI))
  }
 }
 for(const [s,k] of [[10,-1],[19,1],[34,1],[46,1],[64,-1],[301,1],[880,-1],[route.distanceMeters+6,1],[route.distanceMeters+10,-1]]){
  const x=path(s)+k*14,y=ground(x,s)
  objects.push({x,s,r:4.6,house:true})
  box(0xdecdae,x,y+1,s,7,5,6)
  for(const side of [-1,1]){
   box(0x4c515c,x+side*1.96,y+4.1,s,4.4,.24,7.4,0,-side*.34)
   for(const offset of [-2,0,2]){
    box(0x245562,x+offset,y+2,s+side*3.03,1.24,1.5,.14)
    box(0xf5b869,x+offset,y+2,s+side*3.12,.94,1.17,.06)
    box(0x422e23,x+offset,y+2,s+side*3.18,.08,1.22,.05)
   }
  }
  box(0x54301e,x-k*3.51,y+1,s,.15,2.7,1.35)
  box(0x633524,x,y+3.35,s,7.2,.23,6.3)
 }
 flags(-5,9,altitude(9)-1780,15)
 for(let l=0;l<6;l++)box(l===4?0xd59725:0xe4d7bc,-4.3,.28+l*.44,6,2.6-l*.36,.45,2.6-l*.36)
 add(cone,0xc88b26,-4.3,3.25,6,.45,1.52,.45)
 for(let i=0;i<11500;i++){
  const s=rnd()*route.distanceMeters
  if(Math.abs(s-276)<16)continue
  const x=path(s)+(rnd()-.5)*14,d=Math.abs(x-path(s)),y=ground(x,s)
  if(d<1.7)add(rock,0x92765d,x,y+.108,s,.03+rnd()*.13,.026,.065)
  else if(alpine||dry||rnd()<.35)add(rock,0x716659,x,y,s,.17+rnd()*.35,.1+rnd()*.18,.31)
  else for(let k=-1;k<2;k++)add(cone,rnd()<.5?0xac984d:0x69733c,x+k*.08,y+.1,s,.055,.14+rnd()*.36,.05,0,k*.38)
 }
 for(const t of stops)flags(path(t.at),t.at,altitude(t.at)-1780,6)
 box(0x378fa0,0,altitude(276)-1781.3,276,180,.2,20)
 for(let i=0;i<180;i++)box(0xa9ded4,rnd()*150-75,altitude(276)-1781.18,267+rnd()*18,rnd()*3,.035,.12)
 for(let s=260;s<=292;s+=.5){
  const a=-Math.atan(path(s+.5)-path(s-.5))
  box(0x986339,path(s),altitude(s)-1779.91,s,4,.23,.49,a)
  for(const k of [-1,1]){
   box(0x533328,path(s)+k*1.87,altitude(s)-1778.85,s,.11,.11,.59,a)
   if(s%2===0)box(0x533328,path(s)+k*1.87,altitude(s)-1779.4,s,.14,1.3,.14)
  }
 }
 for(const [g,list] of batch){
  const material=g===glass?new T.MeshStandardMaterial({emissive:0xff9835,emissiveIntensity:1.85}):g===rock||g===boulder?surface('rock_face_03',.85):g===timber?surface('weathered_planks',.64):new T.MeshStandardMaterial({flatShading:true})
  const mesh=new T.InstancedMesh(g,material,list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,g===rock||g===boulder||g===timber?c.clone().lerp(new T.Color(0xffffff),.42):c)})
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 return {obstacles:objects,updateForest:forest(scene,trees)}
}
