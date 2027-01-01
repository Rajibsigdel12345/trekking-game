// What the game adds to the kit's trails without touching kit/: small lakes the real valleys have.
// t and d: metres along the trail and to its side; rt and rd: half its length and width; drop: how far under the path.
const lakes={
 // The little lake in the meadow between Machhapuchhre and Annapurna Base Camp, where the summits stand on their heads.
 south:[{t:957,d:15,rt:11,rd:9.5,drop:1.9,color:'#2c4152'}]
}
import {BufferGeometry,Float32BufferAttribute,Matrix4,Vector3,Quaternion,Color,MeshStandardMaterial,DoubleSide} from 'three'
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k
// How far out a place lies: less than 1 is water. Shores are never round.
// even: how much the shore winds (1 as a small tarn), full: 2 is an ellipse, more fills the corners of a long valley.
const wind=(L,a)=>1+(L.even??1)*(.07*Math.sin(3*a+1)+.05*Math.sin(5*a+L.t)),norm=(u,v,p=2)=>p===2?Math.hypot(u,v):(Math.abs(u)**p+Math.abs(v)**p)**(1/p)
export function shoreOf(L,t,d){const u=(t-L.t)/L.rt,v=(d-L.d)/L.rd,a=Math.atan2(v,u);return norm(u,v,L.full)*wind(L,a)}
// The water's edge as a flat shape, so no water shows where the ground outside dips below the lake.
export function outline(L,edge=1.13,steps=96){
 const at=[0,0,0],index=[]
 for(let i=0;i<=steps;i++){const a=i/steps*Math.PI*2,r=edge/wind(L,a)/norm(Math.cos(a),Math.sin(a),L.full);at.push(Math.sin(a)*r,0,-Math.cos(a)*r);if(i)index.push(0,i+1,i)}
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(at,3));g.setIndex(index);g.computeVertexNormals();return g
}
// Dry grass on a wet cliff hangs in long flat mats with bare rock between them, greener where the spray reaches.
const lump=(x,y,s)=>{const f=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+s)*43758.5453;return v-Math.floor(v)},i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return mix(mix(f(i,j),f(i+1,j),u),mix(f(i,j+1),f(i+1,j+1),u),v)}
// Twenty-one thin strands from one root, dark at the root and pale at the tip.
function strands(){
 const at=[],col=[],nor=[],index=[],r=i=>{const v=Math.sin(i*91.7)*4375.85;return v-Math.floor(v)}
 for(let i=0;i<21;i++){
  const x=(r(i)-.5)*.95,out=(x+(r(i+40)-.5)*.3)*.5,w=.032+r(i+80)*.04,long=.75+r(i+120)*1.25,z=.1+r(i+160)*.35,base=at.length/3,tone=.75+r(i+200)*.4
  for(const [k,side,y,o] of [[.35,-w,.12,0],[.35,w,.12,0],[.8,-w*.8,-long*.4,.7],[.8,w*.8,-long*.4,.7],[1.15,0,-long,1]]){
   at.push(x+out*o+side,y,z*(.35+o*.65));col.push(k*tone,k*tone,k*tone);nor.push(side*3,.35,.9)
  }
  index.push(base,base+2,base+1,base+1,base+2,base+3,base+2,base+4,base+3)
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(at,3));g.setAttribute('normal',new Float32BufferAttribute(nor,3));g.setAttribute('color',new Float32BufferAttribute(col,3));g.setIndex(index);return g
}
const hay=()=>new MeshStandardMaterial({name:'hanging_grass',vertexColors:true,side:DoubleSide,roughness:.95})
export function drape(world,T){
 if(!T.clumps)return
 const before=new Set(world.scene.children);world.hang();const made=world.scene.children.filter(o=>!before.has(o))
 const M=new Matrix4,p=new Vector3,q=new Quaternion,s=new Vector3,c=new Color,straw=new Color(.36,.27,.14),olive=new Color(.17,.21,.075),rust=new Color(.23,.135,.07)
 for(const group of made)for(const m of group.children){
  m.geometry=strands();m.material=hay()
  let left=0
  for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,M);M.decompose(p,q,s)
   const x=p.x+p.z,y=p.y,mat=lump(x*.16,y*.11,1)*.65+lump(x*.5,y*.3,2)*.35,own=lump(i*.77,i*.31,3)
   if(mat<.4&&own<.93)continue
   const k=.75+mat*.55
   s.set(s.x*k*(.8+own*.5),s.y*(.8+own*own*1.5)*k,s.z*.5)
   m.setMatrixAt(left,M.compose(p,q,s))
   const green=smooth(.5,.72,lump(x*.13,y*.09,4)),old=smooth(.6,.8,lump(x*.3,y*.17,5))
   c.copy(straw).lerp(olive,green*.8).lerp(rust,old*.6).multiplyScalar(.6+own*.4)
   m.setColorAt(left++,c)
  }
  m.count=left;m.castShadow=false;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
  m.computeBoundingSphere()
 }
}
export function enrich(T,pathY,pathX){
 const own=T.tarns??lakes[T.id];if(!own||T.enriched)return
 // A lake lies still while the path winds past it: its side is measured from where the path runs at its middle.
 for(const L of own)L.shore=(t,d)=>shoreOf(L,t,d+pathX(t)-pathX(L.t))
 T.enriched=true;T.lakes=[...T.lakes??[],...own]
 const {carve,cover}=T
 // Heights here are measured from the path at t.
 T.carve=(y,q)=>{
  y=carve(y,q)
  for(const L of own){
   if(Math.abs(q.t-L.t)>L.rt*2.2||Math.abs(q.d-L.d)>L.rd*2.6)continue
   const e=L.shore(q.t,q.d),top=pathY(L.t)-L.drop-pathY(q.t),bed=mix(top-2.1,top+.3,smooth(.28,1.1,e)),bank=Math.max(y,top+.3)
   y=mix(mix(bed,bank,smooth(1.04,1.24,e)),y,Math.max(L.cliff?smooth(1.06,1.2,e):smooth(1.3,2.15,e),smooth(5.5,1.9,q.ad)))
  }
  return y
 }
 // Gravel along the water, no snow on it.
 T.cover=q=>{
  const c=cover(q)
  for(const L of own){const e=L.shore(q.t,q.d);if(e<1.3){const k=smooth(1.3,1.08,e);c.camp=Math.max(c.camp??0,k);c.snow=(c.snow??0)*(1-k)}}
  return c
 }
}
