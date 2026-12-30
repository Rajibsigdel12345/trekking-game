import * as T from 'three'

// Reuse positions and normals across spatially culled index buffers.
export function chunks(scene,geo,material,shadow=false){
 const groups=new Map(),v=geo.attributes.position,idx=geo.index.array
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],key=Math.floor(v.getX(a)/256)+64*Math.floor(v.getZ(a)/256)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(a,idx[i+1],idx[i+2])
 }
 for(const indices of groups.values()){
  const g=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(geo.attributes))g.setAttribute(key,attr)
  g.setIndex(indices)
  const bounds=new T.Box3(),p=new T.Vector3()
  for(const i of indices)bounds.expandByPoint(p.fromBufferAttribute(v,i))
  g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=shadow
  scene.add(mesh)
 }
}
