// Solid things, by their real shape. Whatever stands between knee and head height in the scenery
// is drawn into small maps of the ground plan, which are turned into distances. A body of any
// size is then pushed out along the shortest way, so it slides along walls and round corners.
import * as T from 'three'
import {parts} from './kit-models.js'

const cell=.1,side=64,pad=10,wide=side+2*pad,tile=side*cell
const big=1e6
const roomy=8

// Canes stand so close that nobody gets through.
const clump=new T.CylinderGeometry(.26,.3,3,8).translate(0,1.4,0),canes={name:'canes'}

export function solids(scene,floor,distance,trees=[]){
 const known=new WeakSet(),grid=new Map(),heights=new Map()
 const layer=(low,high,open)=>({low,high,open,tiles:new Map(),masks:new Map()})
 // For a body, lower things are stepped over and higher ones are above the head. The trail itself always
 // stays open. The camera flies higher: it looks over garden walls, not through houses.
 const body=layer(.4,1.75,.57),view=layer(1.5,2.7,0)
 const V=new T.Vector3(),M=new T.Matrix4(),N=new T.Matrix4(),centre=new T.Vector3()
 const cellKey=(i,j)=>i*65536+j
 // Leaves, cloth, water, glow and the ground itself do not stop anybody.
 function hard(o){
  const m=o.material,g=o.geometry?.attributes
  return o.isMesh&&!o.isSkinnedMesh&&g?.position&&!Array.isArray(m)&&!m.isShaderMaterial&&!m.transparent&&!(m.alphaTest>0)&&!o.geometry.userData.step&&!g.sway&&!g.flutter&&!g.wa&&!g.wb&&!/cloth|flag|khata|curtain|rope|wire/i.test(m.name)
 }
 function index(top){
  known.add(top)
  if(top.userData.mover)return
  top.updateMatrixWorld(true)
  top.traverse(o=>{
   // Trees near the walker are drawn from a changing list; they are entered below, for good.
   if(o.isInstancedMesh&&o.instanceMatrix.usage===T.DynamicDrawUsage)return
   if(o.material?.name==='bamboo_spray'){if(o.isInstancedMesh)enter({geometry:clump,material:canes,matrixWorld:o.matrixWorld,isInstancedMesh:true,count:o.count,getMatrixAt:(i,m)=>o.getMatrixAt(i,m)},top);return}
   if(hard(o))enter(o,top)
  })
 }
 function enter(o,top){
  const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere,n=o.isInstancedMesh?o.count:1
  {
   for(let i=0;i<n;i++){
    N.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,M);N.multiply(M)}
    const r=radius*N.getMaxScaleOnAxis();centre.copy(center).applyMatrix4(N)
    if(!(r>.12)||r>70)continue
    const x=centre.x,s=-centre.z,item={o,i,top,e:null}
    for(let a=Math.floor((x-r)/roomy);a<=Math.floor((x+r)/roomy);a++)for(let b=Math.floor((s-r)/roomy);b<=Math.floor((s+r)/roomy);b++){
     const k=cellKey(a,b);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(item)
    }
    // Scenery planted on the way: maps drawn before it came are out of date.
    for(const {tiles} of [body,view])if(tiles.size)for(let a=Math.floor((x-r-1)/tile);a<=Math.floor((x+r+1)/tile);a++)for(let b=Math.floor((s-r-1)/tile);b<=Math.floor((s+r+1)/tile);b++)tiles.delete(cellKey(a,b))
   }
  }
 }
 let count=0,last=null
 const scan=()=>{const c=scene.children;if(c.length===count&&c.at(-1)===last)return;count=c.length;last=c.at(-1);for(const o of c)if(!known.has(o))index(o)}
 // The floor somebody beside this thing stands on. Next to a drop it is the upper one.
 function level(i,j){
  const k=cellKey(i,j);let y=heights.get(k)
  if(heights.size>60000)heights.clear()
  if(y===undefined){y=floor(i*.25,j*.25);heights.set(k,y)}
  return y
 }
 function stand(x,s){
  const i=Math.round(x*4),j=Math.round(s*4),y=level(i,j),top=Math.max(level(i-2,j),level(i+2,j),level(i,j-2),level(i,j+2))
  return top-y>.8?top:y
 }
 const cut=(list,limit,sign)=>{
  const out=[]
  for(let i=0;i<list.length;i++){
   const a=list[i],b=list[(i+1)%list.length],p=(a[2]-limit)*sign,q=(b[2]-limit)*sign
   if(p>=0)out.push(a)
   if(p>=0!==q>=0){const k=p/(p-q);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,limit])}
  }
  return out
 }
 // The ground plan of one thing: which cells its walls cover, hollow insides filled.
 function plan(list,{low,high}){
  const lines=[];let x0=big,x1=-big,s0=big,s1=-big
  for(const {o,i} of list){
   N.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,M);N.multiply(M)}
   const g=o.geometry,P=g.attributes.position,I=g.index,n=I?I.count:P.count,at=new Array(P.count)
   const corner=k=>{if(!at[k]){V.fromBufferAttribute(P,k).applyMatrix4(N);at[k]=[V.x,-V.z,V.y-stand(V.x,-V.z)]}return at[k]}
   for(let k=0;k<n;k+=3){
    const a=corner(I?I.getX(k):k),b=corner(I?I.getX(k+1):k+1),c=corner(I?I.getX(k+2):k+2)
    if(a[2]<low&&b[2]<low&&c[2]<low||a[2]>high&&b[2]>high&&c[2]>high)continue
    let q=[a,b,c]
    if(Math.min(a[2],b[2],c[2])<low)q=cut(q,low,1)
    if(Math.max(a[2],b[2],c[2])>high)q=cut(q,high,-1)
    if(q.length<2)continue
    for(const p of q){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);s0=Math.min(s0,p[1]);s1=Math.max(s1,p[1])}
    lines.push(q)
   }
  }
  if(!lines.length)return null
  const i0=Math.floor(x0/cell)-1,j0=Math.floor(s0/cell)-1,w=Math.floor(x1/cell)+2-i0,h=Math.floor(s1/cell)+2-j0
  if(w*h>4e6)return null
  const map=new Uint8Array(w*h)
  for(const q of lines)for(let k=0;k<q.length;k++){
   const a=q[k],b=q[(k+1)%q.length],u=a[0]/cell-i0,v=a[1]/cell-j0,du=(b[0]-a[0])/cell,dv=(b[1]-a[1])/cell,n=Math.ceil(Math.max(Math.abs(du),Math.abs(dv))*1.5)||1
   for(let m=0;m<=n;m++)map[Math.floor(u+du*m/n)+w*Math.floor(v+dv*m/n)]=1
  }
  // Pour in from outside; what stays dry is inside.
  const todo=[0];map[0]=2
  while(todo.length){
   const k=todo.pop(),i=k%w
   if(i>0&&!map[k-1]){map[k-1]=2;todo.push(k-1)}
   if(i<w-1&&!map[k+1]){map[k+1]=2;todo.push(k+1)}
   if(k>=w&&!map[k-w]){map[k-w]=2;todo.push(k-w)}
   if(k<w*(h-1)&&!map[k+w]){map[k+w]=2;todo.push(k+w)}
  }
  for(let k=0;k<map.length;k++)map[k]=map[k]===2?0:1
  return {i0,j0,w,h,map}
 }
 // Exact distances along rows, then columns.
 const f=new Float32Array(wide),g=new Float32Array(wide),v=new Int16Array(wide),z=new Float32Array(wide+1)
 function pass(d,start,step){
  for(let q=0;q<wide;q++)f[q]=d[start+q*step]
  let k=0;v[0]=0;z[0]=-big;z[1]=big
  for(let q=1;q<wide;q++){
   let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])
   while(s<=z[k]){k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}
   k++;v[k]=q;z[k]=s;z[k+1]=big
  }
  k=0;for(let q=0;q<wide;q++){while(z[k+1]<q)k++;g[q]=(q-v[k])**2+f[v[k]]}
  for(let q=0;q<wide;q++)d[start+q*step]=g[q]
 }
 function build(a,b,L){
  const {masks,open}=L
  const i0=a*side-pad,j0=b*side-pad,x0=i0*cell,s0=j0*cell,x1=x0+wide*cell,s1=s0+wide*cell,groups=new Map(),seen=new Set()
  for(let i=Math.floor(x0/roomy);i<=Math.floor(x1/roomy);i++)for(let j=Math.floor(s0/roomy);j<=Math.floor(s1/roomy);j++){
   const k=cellKey(i,j);let here=grid.get(k);if(!here)continue
   // Scenery that was taken away again.
   if(here.some(q=>q.top.parent!==scene)){here=here.filter(q=>q.top.parent===scene);grid.set(k,here)}
   for(const item of here){
   if(seen.has(item))continue
   seen.add(item)
   if(!item.key){N.copy(item.o.matrixWorld);if(item.o.isInstancedMesh){item.o.getMatrixAt(item.i,M);N.multiply(M)}const e=N.elements;item.key=[e[12].toFixed(3),e[13].toFixed(3),e[14].toFixed(3),e[12]||e[14]?'':item.o.uuid??''].join()}
   // Parts of one model stand on the same spot: a house is its walls, door and windows together.
   if(!groups.has(item.key))groups.set(item.key,[])
   groups.get(item.key).push(item)
  }}
  const map=new Uint8Array(wide*wide);let any=false
  for(const [key,list] of groups){
   let m=masks.get(key)
   if(!m||m.n!==list.length){m={n:list.length,...plan(list,L)};masks.set(key,m);if(masks.size>4000)masks.delete(masks.keys().next().value)}
   if(!m.map)continue
   for(let j=Math.max(m.j0,j0);j<Math.min(m.j0+m.h,j0+wide);j++)for(let i=Math.max(m.i0,i0);i<Math.min(m.i0+m.w,i0+wide);i++)if(m.map[i-m.i0+m.w*(j-m.j0)]){map[i-i0+wide*(j-j0)]=1;any=true}
  }
  if(!any)return null
  if(open)for(let j=0;j<wide;j++)for(let i=0;i<wide;i++)if(map[i+wide*j]&&distance((i0+i+.5)*cell,(j0+j+.5)*cell)<open)map[i+wide*j]=0
  const out=new Float32Array(wide*wide),inn=new Float32Array(wide*wide)
  for(let k=0;k<map.length;k++){out[k]=map[k]?0:1e4;inn[k]=map[k]?1e4:0}
  for(const d of [out,inn]){for(let j=0;j<wide;j++)pass(d,j*wide,1);for(let i=0;i<wide;i++)pass(d,i,wide)}
  for(let k=0;k<map.length;k++)out[k]=(map[k]?.5-Math.sqrt(inn[k]):Math.sqrt(out[k])-.5)*cell
  return out
 }
 function tileAt(a,b,L=body){
  const {tiles}=L
  const k=cellKey(a,b);let t=tiles.get(k)
  if(t===undefined){t=build(a,b,L);tiles.set(k,t);if(tiles.size>220)tiles.delete(tiles.keys().next().value)}
  return t
 }
 const read=(t,a,b,x,s)=>{
  const u=Math.min(wide-1.001,Math.max(0,x/cell-.5-a*side+pad)),w=Math.min(wide-1.001,Math.max(0,s/cell-.5-b*side+pad)),i=Math.floor(u),j=Math.floor(w),p=u-i,q=w-j,k=i+wide*j
  return (t[k]*(1-p)+t[k+1]*p)*(1-q)+(t[k+wide]*(1-p)+t[k+wide+1]*p)*q
 }
 // How far to the nearest solid thing (at most about a metre), less than nothing inside it.
 function gap(x,s,L){const a=Math.floor(x/tile),b=Math.floor(s/tile),t=tileAt(a,b,L);return t?read(t,a,b,x,s):1}
 scan()
 for(const t of trees)for(const {geometry,material} of t.name==='bamboo'?[{geometry:clump,material:canes}]:parts(t.name)){
  const o={geometry,material,matrixWorld:t.matrix,isMesh:true,name:t.name}
  if(hard(o))enter(o,{parent:scene})
 }
 return {
  gap:(x,s)=>gap(x,s,body),view:(x,s)=>gap(x,s,view),scan,
  // Move a round body out of whatever it touches. Returns where it ends up and how far it was pushed.
  push(x,s,r){
   let moved=0
   for(let n=0;n<5;n++){
    const a=Math.floor(x/tile),b=Math.floor(s/tile),t=tileAt(a,b);if(!t)break
    const d=read(t,a,b,x,s);if(d>=r-.002)break
    const e=.07,gx=read(t,a,b,x+e,s)-read(t,a,b,x-e,s),gs=read(t,a,b,x,s+e)-read(t,a,b,x,s-e),l=Math.hypot(gx,gs)
    if(l<1e-4)break
    const go=Math.min(r-d,.3);x+=gx/l*go;s+=gs/l*go;moved+=go
   }
   return [x,s,moved]
  },
  // Draw the next maps before the walker gets there, one at a time.
  ready(x,s,ahead=0,facing=0){
   scan()
   for(const f of [0,ahead])for(let r=0;r<2;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const a=Math.floor((x+Math.sin(facing)*f)/tile)+i,b=Math.floor((s+Math.cos(facing)*f)/tile)+j
    for(const L of [body,view])if(!L.tiles.has(cellKey(a,b))){tileAt(a,b,L);return}
   }
  },
  stats:()=>({tiles:body.tiles.size,masks:body.masks.size,cells:grid.size,heights:heights.size})
 }
}
