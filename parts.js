// Small modelling kit for the machines: swept tubes, turned parts and toothed discs,
// merged into one mesh per material so a detailed bike stays cheap to draw.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const V=(x,y,z)=>new T.Vector3(x,y,z)
const vec=p=>p.isVector3?p:V(...p)

// Sweep an ellipse along a curve. radius(t) returns a number or [across, along the other axis].
export function sweep(points,radius,{steps,ring=14,side=[1,0,0],caps=true,closed=false,sharp=false}={}){
 const pts=points.map(vec),r=typeof radius==='function'?radius:()=>radius
 const curve=sharp||pts.length===2?Object.assign(new T.CurvePath(),{curves:pts.slice(1).map((p,i)=>new T.LineCurve3(pts[i],p))}):new T.CatmullRomCurve3(pts,closed,'centripetal')
 steps??=pts.length===2?1:pts.length*7
 const length=curve.getLength(),pos=[],nor=[],uv=[],idx=[],s=vec(side).clone(),t=V(),u=V(),n=V()
 for(let i=0;i<=steps;i++){
  const k=i/steps,p=curve.getPointAt(k);t.copy(curve.getTangentAt(k)).normalize()
  s.addScaledVector(t,-s.dot(t))
  if(s.lengthSq()<1e-6)s.set(0,1,.01).addScaledVector(t,-t.y)
  s.normalize();u.crossVectors(t,s)
  const q=r(k),a=q[0]??q,b=q[1]??q
  for(let j=0;j<=ring;j++){
   const w=j/ring*Math.PI*2,c=Math.cos(w),d=Math.sin(w)
   pos.push(p.x+s.x*a*c+u.x*b*d,p.y+s.y*a*c+u.y*b*d,p.z+s.z*a*c+u.z*b*d)
   n.copy(s).multiplyScalar(c*b).addScaledVector(u,d*a).normalize()
   nor.push(n.x,n.y,n.z);uv.push(j/ring,k*length)
   if(i<steps&&j<ring){const e=i*(ring+1)+j,f=e+ring+1;idx.push(e,e+1,f,f,e+1,f+1)}
  }
 }
 if(caps&&!closed)for(const [i,dir] of [[0,-1],[steps,1]]){
  const p=curve.getPointAt(i/steps);t.copy(curve.getTangentAt(i/steps)).multiplyScalar(dir)
  const c=pos.length/3;pos.push(p.x,p.y,p.z);nor.push(t.x,t.y,t.z);uv.push(.5,0)
  for(let j=0;j<=ring;j++){const e=(i*(ring+1)+j)*3;pos.push(pos[e],pos[e+1],pos[e+2]);nor.push(t.x,t.y,t.z);uv.push(j/ring,0)}
  for(let j=0;j<ring;j++)dir>0?idx.push(c,c+1+j,c+2+j):idx.push(c,c+2+j,c+1+j)
 }
 return build(pos,nor,uv,idx)
}
export function build(pos,nor,uv,idx){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 if(!nor)g.computeVertexNormals()
 return g
}
export const rod=(a,b,r,ring=10)=>sweep([a,b],r,{ring,side:[1,.01,.013]})
export function ball(p,r,scale=[1,1,1],seg=16){
 const g=new T.SphereGeometry(r,seg,Math.ceil(seg*.7));g.scale(...scale);g.translate(...vec(p).toArray());return g
}
// Turned about the x axis: profile is a list of [radius, x].
export function turned(profile,seg=48){
 const g=new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),seg);g.rotateZ(-Math.PI/2)
 return g
}
// Flat plate cut from an outline of [forward, up] points, thickness across x.
export function plate(outline,thick,{holes=[],x=0,bevel=.0006,curved=0}={}){
 const path=(P,list)=>{list.forEach(([a,b],i)=>i?P.lineTo(a,b):P.moveTo(a,b));P.closePath?.();return P}
 const shape=path(new T.Shape(),outline)
 for(const [a,b,r] of holes)shape.holes.push(new T.Path().absarc(a,b,r,0,Math.PI*2,true))
 const g=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:10})
 g.translate(0,0,-thick/2);g.rotateY(Math.PI/2);g.translate(x,0,0)
 return g
}
// A toothed wheel about the x axis, with lightening holes.
export function gear(teeth,radius,depth,thick,{x=0,bore=.012,holes=0,holeAt=.6,holeSize=.2}={}){
 const s=new T.Shape(),n=teeth*4
 for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,k=i%4,r=k===1||k===2?radius:radius-depth;i?s.lineTo(r*Math.cos(a),r*Math.sin(a)):s.moveTo(r*Math.cos(a),r*Math.sin(a))}
 s.holes.push(new T.Path().absarc(0,0,bore,0,Math.PI*2,true))
 for(let i=0;i<holes;i++){const a=(i+.5)/holes*Math.PI*2;s.holes.push(new T.Path().absarc(radius*holeAt*Math.cos(a),radius*holeAt*Math.sin(a),radius*holeSize,0,Math.PI*2,true))}
 const g=new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false,curveSegments:8});g.translate(0,0,-thick/2);g.rotateY(Math.PI/2);g.translate(x,0,0)
 return g
}
// Collects geometry by material. finish() adds the merged meshes to a group.
export function assembly(){
 const lists=new Map()
 return {
  add(material,...geometries){
   if(!lists.has(material))lists.set(material,[])
   for(const g of geometries){
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
    if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()])
    lists.get(material).push(g)
   }
   return this
  },
  finish(group=new T.Group()){
   for(const [material,list] of lists){
    const mesh=new T.Mesh(mergeGeometries(list),material)
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
   }
   return group
  }
 }
}
