// Leaves and stems as real geometry, for the plants close to the trekker. Further off, pictures take over.
import * as T from 'three'

const up=new T.Vector3(0,1,0)
function grower(seed){
 const r=()=>(seed=seed*16807%2147483647)/2147483647,pos=[],nor=[],col=[],flut=[],index=[]
 const side=new T.Vector3(),face=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3()
 const put=(v,normal,c,k,f)=>{pos.push(v.x,v.y,v.z);nor.push(normal.x,normal.y,normal.z);col.push(c[0]*k,c[1]*k,c[2]*k);flut.push(f)}
 // A leaf folded along its midrib, which is paler than the blade. It droops towards the tip. Without rows
 // it is a plain diamond of two triangles.
 function leaf(from,dir,long,wide,droop,c,round,rows=[[.4,1],[.75,.78]]){
  side.crossVectors(dir,up);if(side.lengthSq()<.01)side.set(1,0,0);side.normalize()
  face.crossVectors(side,dir).normalize()
  n.copy(face).multiplyScalar(.6).addScaledVector(round,.6).addScaledVector(up,.3).normalize()
  const at=t=>p.copy(from).addScaledVector(dir,long*t).addScaledVector(up,-droop*long*t*t),k=pos.length/3
  put(at(0),n,c,.6,0)
  if(!rows){
   for(const u of [-1,1])put(at(.45).addScaledVector(side,u*wide/2),n,c,1,.5)
   put(at(1),n,c,1.15,1);index.push(k,k+1,k+2,k+1,k+3,k+2);return
  }
  for(const [t,w] of rows)for(const u of [-1,0,1])put(at(t).addScaledVector(side,u*w*wide/2).addScaledVector(face,u?wide*.16:0),n,c,u?.92:1.35,t)
  put(at(1),n,c,1.1,1)
  let a=k+1
  index.push(k,a,a+1,k,a+1,a+2)
  for(let i=1;i<rows.length;i++,a+=3)index.push(a,a+3,a+4,a,a+4,a+1,a+1,a+4,a+5,a+1,a+5,a+2)
  index.push(a,a+3,a+1,a+1,a+3,a+2)
 }
 function stem(a,b,ra,rb,c,n=3){
  const d=b.clone().sub(a).normalize(),u=new T.Vector3().crossVectors(d,Math.abs(d.y)>.9?new T.Vector3(1,0,0):up).normalize(),v=new T.Vector3().crossVectors(d,u),k=pos.length/3
  for(let i=0;i<n;i++){
   const w=i/n*6.283,o=u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v,Math.sin(w))
   put(a.clone().addScaledVector(o,ra),o,c,.75,0);put(b.clone().addScaledVector(o,rb),o,c,1,0)
  }
  for(let i=0;i<n;i++){const q=k+i*2,e=k+(i+1)%n*2;index.push(q,e,q+1,q+1,e,e+1)}
 }
 // Leaves standing round the end of a twig, as on a rhododendron.
 function whorl(tip,dir,count,long,wide,colour,round,rows){
  const a=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.9?new T.Vector3(1,0,0):up).normalize(),b=new T.Vector3().crossVectors(dir,a),start=r()*6.283
  for(let i=0;i<count;i++){
   const w=start+i/count*6.283+r()*.4,lift=-.15+r()*r()*1.1
   const d=a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b,Math.sin(w)).addScaledVector(dir,lift).normalize()
   leaf(tip,d,long*(.7+r()*.5),wide*(.85+r()*.3),.2+r()*.5,colour(),round,rows)
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [name,list,size] of [['position',pos,3],['normal',nor,3],['color',col,3],['flut',flut,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
  g.setIndex(index);return g
 }
 return {r,leaf,stem,whorl,finish}
}
const shades=(r,[red,green,blue],spread=.35)=>()=>{const k=1-spread/2+r()*spread,y=r()*.25;return [red*k*(1+y),green*k,blue*k*(1-y)]}
const small=[[.3,.9],[.66,.84]],bark=[.1,.065,.04]

// Rhododendron leaves are 10 to 20 cm long, 4 to 7 cm wide and crowd at the twig ends, spread like the fingers of
// a hand and held up to the light. A bush close by may take up to about 5000 triangles, a tree crown as many;
// pictures stand in further off.
export function bush(seed){
 const {r,leaf,stem,finish}=grower(seed),old=shades(r,[.062,.112,.03],.45),young=shades(r,[.125,.18,.048],.35),tips=[]
 const go=(v,k)=>v.clone().addScaledVector(new T.Vector3(r()-.5,(r()-.5)*.7,r()-.5),k)
 // Every main stem forks twice, so that twigs fill the inside as well as the outside.
 for(let i=0;i<9;i++){
  const w=i*2.4+r()*.6,out=.25+.6*Math.sqrt((i+.5)/9),foot=new T.Vector3(Math.cos(w)*.07,-.12,Math.sin(w)*.07),fork=new T.Vector3(Math.cos(w)*out*.5,.2+.3*(1-out)+r()*.1,Math.sin(w)*out*.5)
  stem(foot,fork,.019,.012,bark)
  for(let j=0;j<3;j++){
   const side=w+(j-1)*.75+(r()-.5)*.3,high=(1-out*.62)*(.72+.3*r()),mid=fork.clone().lerp(new T.Vector3(Math.cos(side)*out*.95,high*.85,Math.sin(side)*out*.95),.6)
   stem(fork,mid,.011,.007,bark)
   for(let k=0;k<3;k++){const tip=go(new T.Vector3(Math.cos(side)*out,high,Math.sin(side)*out),.42);tip.y=Math.max(.1,tip.y);stem(mid,tip,.006,.004,bark);tips.push([mid,tip])}
  }
 }
 for(const [from,tip] of tips){
  const dir=tip.clone().sub(from).normalize().addScaledVector(up,.55).normalize(),round=new T.Vector3(tip.x,tip.y*.9,tip.z).normalize()
  const a=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.9?new T.Vector3(1,0,0):up).normalize(),b=new T.Vector3().crossVectors(dir,a)
  // Leaves inside the bush get less light than those at its skin.
  const shade=.42+.58*T.MathUtils.smoothstep(tip.length(),.45,.95),fresh=r()<.3
  for(const [count,at,lift,long,rows] of [[7,0,.55,.17,small],[6,-.06,.1,.185,small],[4,-.16,-.1,.17,null]]){
   const start=r()*6.283,base=tip.clone().addScaledVector(dir,at)
   for(let i=0;i<count;i++){
    const w=start+i/count*6.283+(r()-.5)*.5,d=a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b,Math.sin(w)).addScaledVector(dir,lift+(r()-.4)*.35).normalize()
    const c=(fresh&&lift>.3?young:old)().map(v=>v*shade*(lift<0?.8:1))
    leaf(base,d,long*(.75+r()*.45),.05+r()*.016,.08+r()*.22,c,round,rows)
   }
  }
 }
 return finish()
}
// Himalayacalamus: canes 1 to 3.5 cm thick with nodding tops, leaves about 20 by 2 cm.
export function bambooClump(seed){
 const {r,leaf,stem,finish}=grower(seed),green=shades(r,[.075,.135,.03],.5),cane=[.1,.115,.035]
 for(let i=0;i<15;i++){
  const w=i*2.4+r(),high=3.4+r()*1.5,foot=.06+r()*.32,lean=.7+r()*1.1,cos=Math.cos(w),sin=Math.sin(w)
  const at=t=>{const o=foot+lean*t*t;return new T.Vector3(cos*o,-.1+high*(t-.16*t*t*t)-.3*lean*t*t*t,sin*o)}
  for(let k=0;k<5;k++)stem(at(k/5),at((k+1)/5),.016*(1-k/7),.016*(1-(k+1)/7),cane)
  for(let k=0;k<11;k++){
   const t=.28+.72*(k+r()*.6)/11,from=at(Math.min(1,t)),turn=r()*6.283,reach=.25+.35*r()
   const twig=new T.Vector3(Math.cos(turn),.25+r()*.4,Math.sin(turn)).normalize(),end=from.clone().addScaledVector(twig,reach)
   const round=new T.Vector3(end.x,.4,end.z).normalize()
   for(let j=0;j<8;j++){
    const a=turn+(r()-.5)*2.4,d=new T.Vector3(Math.cos(a),.1-r()*.5,Math.sin(a)).normalize()
    leaf(from.clone().lerp(end,.1+.9*j/7),d,.2+r()*.13,.03+r()*.012,.35+r()*.5,green(),round,null)
   }
  }
 }
 return finish()
}
// Picks points on a model's surface; keep(y as a share of the height, v of the picture) decides.
function spots(g,count,r,keep){
 const p=g.attributes.position,uv=g.attributes.uv,ix=g.index,n=(ix?ix.count:p.count)/3,out=[]
 g.computeBoundingBox();const {min,max}=g.boundingBox,v=[0,1,2].map(()=>new T.Vector3())
 for(let tries=0;out.length<count&&tries<count*20;tries++){
  const t=r()*n|0;let a=r(),b=r();if(a+b>1){a=1-a;b=1-b}
  const id=[0,1,2].map(k=>ix?ix.getX(t*3+k):t*3+k),w=[1-a-b,a,b]
  id.forEach((q,k)=>v[k].fromBufferAttribute(p,q))
  const at=new T.Vector3();v.forEach((q,k)=>at.addScaledVector(q,w[k]))
  if(keep((at.y-min.y)/(max.y-min.y),id.reduce((sum,q,k)=>sum+uv.getY(q)*w[k],0)))out.push(at)
 }
 return out
}
// A rhododendron's crown stands where the model has its leaf pictures.
export function crown(spray,seed){
 const {r,stem,whorl,finish}=grower(seed),green=shades(r,[.042,.082,.026],.5)
 const tips=spots(spray,170,r,(h,v)=>v<.62),middle=tips.reduce((m,t)=>m.addScaledVector(t,1/tips.length),new T.Vector3())
 for(const tip of tips){
  const round=tip.clone().sub(middle).normalize(),dir=round.clone().addScaledVector(up,.6).normalize()
  stem(tip.clone().addScaledVector(dir,-.25),tip,.012,.006,bark)
  whorl(tip,dir,8,.24,.078,green,round,null)
  whorl(tip.clone().addScaledVector(dir,-.13),dir,5,.24,.078,green,round,null)
 }
 return finish()
}
// Birches in October: small leaves along the upper twigs, turning yellow.
export function birchLeaves(wood,seed){
 const {r,leaf,finish}=grower(seed),gold=shades(r,[.24,.165,.025],.5),green=shades(r,[.1,.13,.028],.4)
 const at=spots(wood,1000,r,h=>h>.5),middle=at.reduce((m,t)=>m.addScaledVector(t,1/at.length),new T.Vector3())
 for(const from of at){
  const round=from.clone().sub(middle).normalize()
  {
   const d=new T.Vector3(r()-.5,r()*.7-.45,r()-.5).normalize()
   leaf(from.clone().addScaledVector(round,r()*.2),d,.13+r()*.08,.09+r()*.035,.2,r()<.55?gold():green(),round,null)
  }
 }
 return finish()
}
