// Where the near ground meets the mountains. The kit's ground grid widens to steps of 80 m at its outer edge, far coarser
// than the mountains behind it. Here its last columns are drawn in to 165 m, and the mountains, which the kit sinks under
// the ground, come up from there on. kit/ itself stays unchanged.
import {BufferGeometry,Mesh,Box3,Sphere,Vector3} from 'three'
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
const across=59,outer=[99,112,125,138,151,165]
// The mountains come as one piece, so all of them would be drawn wherever one looks. Cut into tiles, only those in view are.
function tiles(far,across=7){
 const {geometry:g,parent}=far,p=g.attributes.position,n=Math.round(Math.sqrt(p.count)),index=g.index.array,parts=new Map()
 for(let k=0;k<index.length;k+=6){
  const cell=index[k],key=Math.floor(cell%n/n*across)+across*Math.floor(Math.floor(cell/n)/n*across)
  if(!parts.has(key))parts.set(key,[]);const list=parts.get(key);for(let i=0;i<6;i++)list.push(index[k+i])
 }
 const point=new Vector3()
 for(const list of parts.values()){
  const part=new BufferGeometry();for(const name in g.attributes)part.setAttribute(name,g.attributes[name]);part.setIndex(list)
  const box=new Box3();for(const i of list)box.expandByPoint(point.fromBufferAttribute(p,i));part.boundingBox=box;part.boundingSphere=box.getBoundingSphere(new Sphere())
  const mesh=new Mesh(part,far.material);mesh.name='mountains';mesh.receiveShadow=far.receiveShadow;mesh.castShadow=far.castShadow;mesh.matrixAutoUpdate=far.matrixAutoUpdate;parent.add(mesh)
 }
 parent.remove(far)
}
export function rim(world,T,{height,pathX}){
 let far=null
 const scenes=[world.scene,world.parent];for(const s of scenes)s.traverse(o=>{if(o.isMesh&&o.material.normalMapType===1)far??=o})
 if(!far)return null
 world.scene.traverse(o=>{
  const g=o.geometry;if(!o.isMesh||!g.attributes.wb||g.attributes.position.count!==41*across)return
  const p=g.attributes.position,n=g.attributes.normal,A=g.attributes.wa,B=g.attributes.wb
  for(let r=0;r<41;r++){
   const k=r*across,z=p.getZ(k),mid=pathX(-z)
   for(const s of [-1,1]){
    const col=i=>k+(s<0?6-i:across-7+i),was=[0,1,2,3,4,5,6].map(i=>{const c=col(i);return {d:Math.abs(p.getX(c)-mid),a:[A.getX(c),A.getY(c),A.getZ(c),A.getW(c)],b:[B.getX(c),B.getY(c),B.getZ(c),B.getW(c)]}})
    outer.forEach((d,i)=>{
     const c=col(i+1),x=mid+s*d,e=d*.05;let j=0;while(j<5&&was[j+1].d<d)j++
     const f=Math.max(0,Math.min(1,(d-was[j].d)/(was[j+1].d-was[j].d))),mix=(u,v)=>u.map((q,m)=>q+(v[m]-q)*f)
     p.setXYZ(c,x,height(x,z),z);A.setXYZW(c,...mix(was[j].a,was[j+1].a));B.setXYZW(c,...mix(was[j].b,was[j+1].b))
     const nx=height(x-e,z)-height(x+e,z),nz=height(x,z-e)-height(x,z+e),l=Math.hypot(nx,2*e,nz);n.setXYZ(c,nx/l,2*e/l,nz/l)
    })
   }
  }
  for(const a of [p,n,A,B])a.needsUpdate=true;g.computeBoundingSphere()
 })
 const p=far.geometry.attributes.position,cell=Math.abs(p.getX(1)-p.getX(0))
 // Where the path is cut into a cliff, the mountain would stand out of the near ground: keep it under the lowest ground around.
 const under=(x,z)=>{let y=1e9;for(let a=-1;a<=1;a+=.5)for(let b=-1;b<=1;b+=.5)y=Math.min(y,height(x+a*cell,z+b*cell));return y-2}
 for(let i=0;i<p.count;i++){
  const t=-p.getZ(i);if(t<=T.T_MIN-10||t>=T.T_MAX+10)continue
  const ad=Math.abs(p.getX(i)-pathX(t));if(ad>=370)continue
  let y=p.getY(i)+45*smooth(300,150,ad)+4*smooth(370,330,ad)-45*smooth(146,112,ad)-3*smooth(163,146,ad)
  if(ad<112)y=Math.min(y,under(p.getX(i),p.getZ(i)))
  p.setY(i,y)
 }
 p.needsUpdate=true;far.geometry.computeVertexNormals()
 tiles(far);return far.material
}
