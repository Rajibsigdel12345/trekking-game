// A Himalayan trekking horse. The painted body comes from trail-horse.glb; the legs get joints,
// the mane and tail get hair, and it carries a carpet saddle as the horses above Manang do.
import * as T from 'three'
import {sweep,rod,ball,turned,plate,assembly} from './parts.js'
import {gait,plant} from './gaits.js'

const V=(...a)=>new T.Vector3(...a),{lerp,clamp,smoothstep}=T.MathUtils,soft=k=>k*k*(3-2*k)
export const hooves={size:1,feet:[{x:-.15,z:-.47},{x:.15,z:-.47},{x:-.16,z:.74},{x:.16,z:.74}],beats:[[0,.5,.75,.25],[0,.5,.5,0],[0,.27,.7,0]],duty:[.62,.43,.34],trot:[2.1,2.9],run:[5.9,7.2],stride:v=>1.05+.42*v,lift:[.07,.08,.06],slack:.09,slow:.55}
// Joints as [height, z], from the shoulder or hip to the hoof.
const fore=[[1.2,-.39],[.93,-.375],[.475,-.402],[.165,-.412],[.02,-.47]],hind=[[1.17,.57],[.92,.52],[.55,.79],[.165,.79],[.02,.74]]
const flat=(p,q)=>[q[0]-p[0],q[1]-p[1]],len=([a,b])=>Math.hypot(a,b),angle=([y,z])=>Math.atan2(-z,-y)
// Give a leg mesh five bones, each point following the joints above and below it.
function jointed(mesh,rear){
 const J=rear?hind:fore,g=mesh.geometry,p=g.attributes.position,index=new Uint16Array(p.count*4),weight=new Float32Array(p.count*4)
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);let k=0;while(k<4&&y<J[k+1]?.[0])k++
  k=Math.min(k,3)
  // Blend across each joint.
  const up=J[k][0],down=J[k+1][0],soften=k===0?.12:.045,a=k>0?.5*(1-smoothstep(up-y,0,soften)):0,b=k<3?.5*(1-smoothstep(y-down,0,k===0?.12:.045)):0
  index.set([k,Math.max(0,k-1),Math.min(3,k+1),0],i*4);weight.set([1-a-b,a,b,0],i*4)
 }
 g.setAttribute('skinIndex',new T.BufferAttribute(index,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
 const bones=[0,1,2,3].map(()=>new T.Bone()),skin=new T.SkinnedMesh(g,mesh.material);skin.castShadow=skin.receiveShadow=true;skin.frustumCulled=false
 bones.forEach((b,i)=>{b.position.set(0,J[i][0],J[i][1]);mesh.parent.add(b);b.updateMatrixWorld(true)})
 mesh.parent.add(skin);mesh.removeFromParent();skin.bind(new T.Skeleton(bones),new T.Matrix4())
 const seg=[0,1,2,3].map(i=>flat(J[i],J[i+1])),size=seg.map(len),base=seg.map(angle)
 // Bend two bones in the plane of the leg. side says which way the joint folds.
 const two=(a,b,l,m,side)=>{const d=flat(a,b),f=clamp(len(d),Math.abs(l-m)+.004,(l+m)*.998),t=angle(d),q=Math.acos(clamp((l*l+f*f-m*m)/(2*l*f),-1,1));return t+side*q}
 const go=(from,l,t)=>[from[0]-Math.cos(t)*l,from[1]-Math.sin(t)*l]
 return ({y,z,t,air,run})=>{
  const lift=air?Math.sin(Math.PI*t):0,far=z-J[4][1],at=[]
  if(rear){
   // Hip and thigh, then hock and cannon held at the angle the stride asks for.
   const past=base[3]+(air?lerp(-.55,.15,t)*-1*.9*lift:clamp(-far*.5,-.35,.45)),fet=[y+.02+Math.cos(past)*size[3],z+Math.sin(past)*size[3]]
   const can=base[2]+clamp(-far*.72,-.55,.5)+lift*(.42+.35*run),hock=[fet[0]+Math.cos(can)*size[2],fet[1]+Math.sin(can)*size[2]]
   const hip=[J[0][0],J[0][1]],a=two(hip,hock,size[0],size[1],1),st=go(hip,size[0],a),b=angle(flat(st,hock)),h=go(st,size[1],b),c=angle(flat(h,fet))
   at.push([hip,a],[st,b],[h,c],[go(h,size[2],c),past])
  }else{
   const past=base[3]+(air?-lift*(1.1+.5*run)*(1-t*.6):clamp(-far*.55,-.45,.45)),fet=[y+.02+Math.cos(past)*size[3],z+Math.sin(past)*size[3]]
   const arm=base[0]+clamp(-far*.38,-.24,.24)+lift*.12,sh=J[0],el=go(sh,size[0],arm)
   const a=two(el,fet,size[1],size[2],1),kn=go(el,size[1],a),b=angle(flat(kn,fet))
   at.push([sh,arm],[el,a],[kn,b],[go(kn,size[2],b),past])
  }
  at.forEach(([q,a],i)=>{bones[i].position.set(0,q[0],q[1]);bones[i].rotation.x=a-base[i]})
 }
}
// Ribbons of hair. roots: [point, direction, share of the length, colour, normal of the skin it lies flat on]; each hangs under its own weight.
export function hair(roots,{length,width,fall,curl=.03,seed=3,bends=7}){
 let r=seed;const rnd=()=>(r=r*16807%2147483647)/2147483647,pos=[],uv=[],col=[],sway=[],idx=[]
 for(const [root,out,size=1,[red,green,blue]=[1,.92,.85],skin] of roots){
  const l=length*size*(.72+.45*rnd()),w=width*(.6+.8*rnd()),n=bends,tone=.55+.75*rnd(),drift=(rnd()-.5)*curl*3,p=root.clone(),dir=out.clone().normalize(),across=(skin?skin.clone().add(V(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.7)):V(rnd()-.5,rnd()*.3,rnd()-.5)).cross(dir).normalize(),start=pos.length/3
  for(let i=0;i<=n;i++){
   const k=i/n,half=w*(1-k*k*.85)*.5
   for(const e of [-1,1]){pos.push(p.x+across.x*half*e,p.y+across.y*half*e,p.z+across.z*half*e);uv.push((e+1)/2,k);col.push(tone*red,tone*green,tone*blue);sway.push(k*k)}
   dir.lerp(fall,.34).normalize();p.addScaledVector(dir,l/n);p.z+=Math.sin(k*5+drift*40)*curl*.12;p.x+=drift*.06
   if(i<n)idx.push(start+i*2,start+i*2+1,start+i*2+2,start+i*2+2,start+i*2+1,start+i*2+3)
  }
 }
 const g=new T.BufferGeometry();g.setIndex(idx).setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2)).setAttribute('color',new T.Float32BufferAttribute(col,3)).setAttribute('sway',new T.Float32BufferAttribute(sway,1));g.computeVertexNormals();return g
}
export const wind={now:{value:0},gust:{value:0}}
export function hairLook(){
 const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.clearRect(0,0,64,128)
 for(let i=0;i<46;i++){const x=3+Math.random()*58,q=60+Math.random()*195|0;g.strokeStyle=`rgb(${q},${q},${q})`;g.lineWidth=1.2+Math.random()*1.6;g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+Math.random()*8-4,64,32+(x-32)*(.35+Math.random()*.5),70+Math.random()*62);g.stroke()}
 const map=new T.CanvasTexture(c);map.flipY=false
 const m=new T.MeshStandardMaterial({color:'#2a1d18',map,alphaTest:.35,vertexColors:true,side:T.DoubleSide,roughness:.62})
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,wind);s.vertexShader='attribute float sway;uniform float now,gust;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=vec3(sin(now*2.1+position.y*6.+position.z*9.)*.05,0.,gust*.16+sin(now*2.9+position.y*8.)*.03)*sway*(.4+gust);')}
 return m
}
// A woven Tibetan saddle carpet.
function carpet(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')
 g.fillStyle='#6d1f1c';g.fillRect(0,0,256,256);g.lineWidth=9;g.strokeStyle='#1e2d4c';g.strokeRect(9,9,238,238);g.lineWidth=4;g.strokeStyle='#c99a45';g.strokeRect(20,20,216,216);g.strokeStyle='#2f5a55';g.strokeRect(29,29,198,198)
 for(let i=0;i<9;i++)for(const [x,y] of [[34+i*23.5,34],[34+i*23.5,222],[34,34+i*23.5],[222,34+i*23.5]]){g.fillStyle=i%2?'#c99a45':'#e0d3b8';g.fillRect(x-4,y-4,8,8)}
 for(const [x,y,r] of [[128,128,46],[128,70,17],[128,186,17],[70,128,17],[186,128,17]]){g.fillStyle='#1e2d4c';g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.fill();g.fillStyle='#c99a45';g.beginPath();g.moveTo(x,y-r*.66);g.lineTo(x+r*.66,y);g.lineTo(x,y+r*.66);g.lineTo(x-r*.66,y);g.fill();g.fillStyle='#8d2c24';g.beginPath();g.arc(x,y,r*.34,0,7);g.fill()}
 const d=g.getImageData(0,0,256,256);for(let i=0;i<d.data.length;i+=4){const x=i/4%256,y=i/1024|0,n=.82+.13*((x>>1)+(y>>1)&1)+Math.random()*.16;for(let k=0;k<3;k++)d.data[i+k]*=n}g.putImageData(d,0,0)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function horse(asset){
 const root=asset,parts=Object.fromEntries(root.children.filter(o=>o.isMesh).map(o=>[o.name,o]))
 for(const o of Object.values(parts))o.castShadow=o.receiveShadow=true
 const legs=['legFore-1','legFore1','legRear-1','legRear1'].map((n,i)=>jointed(parts[n],i>1))
 const hidden=[parts.barrel,parts.neck];root.updateMatrixWorld(true)
 const group=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);g.updateMatrixWorld(true);return g}
 const neck=group(root,0,1.3,-.38),head=group(neck,0,.47,-.47),dock=group(root,0,1.4,.77)
 neck.attach(parts.neck);for(const n of ['face','ear-1','ear1'])head.attach(parts[n])
 parts.mane.removeFromParent();parts.tail.removeFromParent()
 const add=(parent,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.position.set(x,y,z);parent.add(m);return m}
 const place=(parent,mesh)=>{const g=new T.Group();g.add(mesh);root.add(g);parent.attach(g);return mesh}
 const look=o=>new T.MeshStandardMaterial(o),strands=hairLook(),hide=look({color:'#5d3420',roughness:.72}),dark=look({color:'#1b1310',roughness:.55}),leather=look({color:'#4a2a17',roughness:.6}),brass=look({color:'#b98d40',roughness:.32,metalness:1}),steel=look({color:'#aeb3b6',roughness:.35,metalness:1}),wool=look({color:'#9c2a22',roughness:1})
 // Close the painted shell at the chest and muzzle.
 place(root,new T.Mesh(new T.SphereGeometry(1,20,14),hide)).position.set(0,1.13,-.56);root.children.at(-1).children[0].scale.set(.1,.15,.075)
 const rump=place(root,new T.Mesh(new T.SphereGeometry(1,24,18),look({color:'#1d1512',roughness:.75})));rump.position.set(0,1.2,.79);rump.scale.set(.085,.2,.07)
 const nose=place(head,new T.Mesh(new T.SphereGeometry(1,22,16),look({color:'#3a2a25',roughness:.6})));nose.position.set(0,1.424,-1.196);nose.scale.set(.05,.058,.04);nose.rotation.x=.35
 for(const k of [-1,1]){const n=place(head,new T.Mesh(new T.SphereGeometry(1,12,10),dark));n.position.set(k*.034,1.448,-1.218);n.scale.set(.012,.02,.012);n.rotation.z=k*.5
  const e=place(head,new T.Mesh(new T.SphereGeometry(.019,16,12),new T.MeshPhysicalMaterial({color:'#170d08',roughness:.08,clearcoat:1})));e.position.set(k*.119,1.724,-.99)}
 // Mane over the crest, forelock between the ears, tail from the dock.
 const crest=new T.CatmullRomCurve3([V(0,1.905,-.95),V(0,1.9,-.86),V(0,1.83,-.7),V(0,1.72,-.52),V(0,1.61,-.36),V(0,1.545,-.24)]),R=(()=>{let s=9;return()=>(s=s*16807%2147483647)/2147483647})()
 const mane=Array.from({length:190},()=>{const p=crest.getPoint(R()),k=R()<.86?1:-1;p.x+=k*.012*R();return [p,V(k*(.75+.4*R()),.42,(R()-.5)*.5)]})
 place(neck,new T.Mesh(hair(mane,{length:.3,width:.036,fall:V(.1,-1,.1),curl:.03}),strands))
 place(head,new T.Mesh(hair(Array.from({length:26},()=>[V((R()-.5)*.05,1.9,-.955+R()*.03),V((R()-.5)*.5,.35,-1)]),{length:.19,width:.026,fall:V(0,-1,-.38),curl:.02}),strands))
 const tail=place(dock,new T.Mesh(hair(Array.from({length:150},()=>{const a=R()*6.283,k=R();return [V(Math.cos(a)*.03,1.405-k*.09,.79+k*.05+Math.sin(a)*.02),V(Math.cos(a)*.35,.12-k*.3,.95)]}),{length:.86,width:.045,fall:V(0,-1,.06),curl:.05,seed:11}),strands))
 // How far out the body is, by angle from the top and distance along the back.
 const bp=parts.barrel.geometry.attributes.position,shell=new Map(),mid=1.2
 for(let i=0;i<bp.count;i++){const a=Math.round(Math.atan2(Math.abs(bp.getX(i)),bp.getY(i)-mid)/.13),z=Math.round(bp.getZ(i)/.06),r=Math.hypot(bp.getX(i),bp.getY(i)-mid),k=a+','+z;shell.set(k,Math.max(shell.get(k)??0,r))}
 const out=(a,z)=>{const u=Math.abs(a)/.13,v=z/.06,i=Math.floor(u),j=Math.floor(v),q=(i,j)=>shell.get(i+','+j)??shell.get(i+','+(j-1))??shell.get(i+','+(j+1))??.3;return lerp(lerp(q(i,j),q(i+1,j),u-i),lerp(q(i,j+1),q(i+1,j+1),u-i),v-j)}
 const wrap=(a0,a1,z0,z1,off,na=36,nz=16)=>{
  const pos=[],uv=[],idx=[]
  for(let j=0;j<=nz;j++)for(let i=0;i<=na;i++){const a=lerp(a0,a1,i/na),z=lerp(z0,z1,j/nz),edge=Math.min(1,Math.min(i,na-i,j*1.5,(nz-j)*1.5)/1.5),r=out(a,z)+lerp(.004,off,edge);pos.push(Math.sin(a)*r,mid+Math.cos(a)*r,z);uv.push(i/na,j/nz)}
  for(let j=0;j<nz;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+na+1;idx.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setIndex(idx).setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
 }
 const pad=look({map:carpet(),roughness:1,side:T.DoubleSide});add(root,wrap(-1.45,1.45,-.27,.43,.022),pad)
 add(root,wrap(-1.02,1.02,-.17,.3,.04,24,12),leather)
 const tack=assembly(),y0=mid+out(0,0)
 // Seat with a raised front and back, girth, breast strap.
 tack.add(leather,sweep([[0,y0+.055,-.17],[0,y0+.045,-.06],[0,y0+.042,.08],[0,y0+.058,.2],[0,y0+.09,.27]],t=>[.15+.03*Math.sin(t*3),.026],{steps:16,ring:20,side:[1,0,0]}))
 for(const [z,h,w] of [[-.185,.085,.1],[.285,.08,.16]])tack.add(leather,sweep([[-w,y0-.01,z],[-w*.6,y0+h*.8,z],[0,y0+h,z],[w*.6,y0+h*.8,z],[w,y0-.01,z]],.021,{steps:18,ring:10}))
 tack.add(brass,sweep([[-.05,y0+.105,-.187],[0,y0+.11,-.189],[.05,y0+.105,-.187]],.007,{steps:8,ring:8}))
 const ray=new T.Raycaster(),skin=(core,dir,off)=>{dir.normalize();ray.set(core.clone().addScaledVector(dir,1.4),dir.clone().negate());const h=ray.intersectObjects(hidden,false)[0],p=h?h.point:core.clone().addScaledVector(dir,.3);return p.addScaledVector(dir,off)}
 const girth=Array.from({length:41},(_,i)=>{const a=lerp(.85,Math.PI*2-.85,i/40);return skin(V(0,mid,-.04),V(Math.sin(a),Math.cos(a),0),.007)})
 // The breast strap goes round the chest from one side of the carpet to the other.
 const chest=k=>skin(V(0,1.17+.12*Math.abs(k)**2.4,-.27),V(Math.sin(k*1.62),.02,-Math.cos(k*1.62)),.008),breast=Array.from({length:33},(_,i)=>chest(i/16-1))
 tack.add(leather,sweep(girth,[.026,.0045],{steps:80,ring:8,side:[0,0,1]}),sweep(breast,[.019,.005],{steps:80,ring:8,side:[0,1,0]}))
 for(const k of [-1,1]){
  // Stirrup leathers and irons.
  tack.add(leather,sweep([[k*.285,1.43,-.02],[k*.345,1.2,-.06],[k*.37,.985,-.1]],[.014,.003],{steps:14,ring:8,side:[0,0,1]}))
  tack.add(steel,sweep(Array.from({length:17},(_,i)=>{const a=Math.PI*(i/16),r=.062;return [k*.37+Math.cos(a)*r,.885+Math.sin(a)*.1,-.1]}),.0055,{steps:24,ring:8}),plate([[-.032,-.004],[.032,-.004],[.032,.004],[-.032,.004]],.124,{x:0}).translate(k*.37,.883,-.1))
  for(const q of [.3,.58]){const w=chest(k*q);tack.add(wool,ball([w.x,w.y-.022,w.z-.008],.021))}
 }
 const bell=chest(0);tack.add(wool,ball([0,bell.y-.03,bell.z-.012],.03));tack.add(brass,ball([0,bell.y-.07,bell.z-.014],.021,[1,1.05,1]));tack.finish(root)
 // Bridle.
 const bridle=assembly()
 for(const k of [-1,1]){
  bridle.add(leather,sweep([[k*.075,1.88,-.9],[k*.128,1.76,-.935],[k*.118,1.6,-1.04],[k*.078,1.472,-1.135]],[.0085,.003],{steps:18,ring:8,side:[0,0,1]}),sweep([[k*.128,1.76,-.935],[k*.1,1.64,-.86],[0,1.585,-.86]],[.0075,.003],{steps:12,ring:8,side:[0,0,1]}))
  bridle.add(steel,new T.TorusGeometry(.021,.0035,8,20).rotateY(Math.PI/2).translate(k*.08,1.455,-1.146))
  bridle.add(wool,ball([k*.112,1.825,-.945],.024))
 }
 bridle.add(leather,sweep([[-.11,1.62,-1.045],[-.075,1.665,-1.1],[0,1.685,-1.12],[.075,1.665,-1.1],[.11,1.62,-1.045]],[.0095,.003],{steps:18,ring:8,side:[0,1,0]}),sweep([[-.113,1.825,-.945],[-.06,1.855,-1.0],[0,1.86,-1.015],[.06,1.855,-1.0],[.113,1.825,-.945]],[.0095,.003],{steps:18,ring:8,side:[0,1,0]}))
 const straps=new T.Group();bridle.finish(straps);root.add(straps);head.attach(straps)
 // Reins run from the bit to the rider's hands.
 const n=14,reins=[-1,1].map(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*4*3),3));const idx=[];for(let i=0;i<n-1;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,b,a+4,b,b+4,a+4)}g.setIndex(idx);const m=add(root,g,leather);m.frustumCulled=false;return g})
 const d={x:0,s:0,yaw:0,v:0,turn:0,trot:0,run:0,go:0,phase:0,feet:null},bob={y:0,pitch:0},hands=[V(),V()]
 let placed=false,last=0
 return {root,seat:V(0,y0+.115,.06),gait:d,bob,
  grips:k=>root.localToWorld(V(k*.095,y0+.34,-.34)),
  feet:k=>root.localToWorld(V(k*.37,.893,-.1)),
  // r is the riding state; the root already stands where the horse is.
  pose(r,surface,onStep){
   const dt=clamp(r.time-last,0,.1),p=root.position;last=r.time
   Object.assign(d,{x:p.x,s:-p.z,yaw:-root.rotation.y,v:r.v,turn:r.turn})
   if(!d.feet||Math.hypot(d.feet[0].x-d.x,d.feet[0].s-d.s)>2.4)plant(d,hooves,surface)
   if(dt)gait(d,hooves,dt,surface,onStep)
   const f=d.phase*Math.PI*2,trot=d.go*d.trot*(1-d.run),run=d.go*d.run,walk=d.go*(1-d.trot)
   // The back rises and falls with the stride and carries the rider with it.
   bob.y=-.032*trot*Math.cos(2*(f-1.3))-.012*walk*Math.cos(2*f)-.045*run*Math.cos(f-1.2);bob.pitch=run*.075*Math.cos(f-2.6)+.012*walk*Math.sin(2*f)
   root.position.y+=bob.y;root.rotation.x+=bob.pitch;root.updateMatrixWorld(true)
   d.feet.forEach((q,i)=>{const l=root.worldToLocal(V(q.x,q.y,-q.s));legs[i]({y:l.y,z:l.z,t:q.t,air:q.air,run:d.run})})
   const nod=.05*walk*Math.cos(2*f+.5)+.02*trot*Math.cos(2*f)-.085*run*Math.cos(f-2.2)
   neck.rotation.x=-.05*d.run*d.go+nod+.012*Math.sin(r.time*.9)-(1-d.go)*.05*(1+Math.sin(r.time*.33));neck.rotation.y=-clamp(r.turn*.09,-.2,.2);head.rotation.x=-nod*.55+.03*Math.sin(r.time*1.1);head.rotation.y=(1-d.go)*.13*Math.sin(r.time*.41)*Math.sin(r.time*.17)
   for(const [n,k] of [['ear-1',1],['ear1',1.7]])parts[n].rotation.y=.18*Math.max(0,Math.sin(r.time*k+k*9))**6
   dock.rotation.x=.12*trot+.42*run;dock.rotation.z=.06*Math.sin(r.time*1.4)+.05*Math.sin(f)*d.go
   wind.now.value=r.time;wind.gust.value=clamp(r.v*.11,0,1);root.updateMatrixWorld(true)
  },
  // Called once the rider's hands are where they belong.
  rein(grip){
   [-1,1].forEach((k,i)=>{
    const a=root.worldToLocal(head.localToWorld(V(k*.082,1.452-1.77,-1.146+.85))),b=root.worldToLocal(grip(k).clone()),pos=reins[i].attributes.position,side=V(1,0,0)
    for(let j=0;j<n;j++){
     const t=j/(n-1),q=a.clone().lerp(b,t);q.y-=.085*Math.sin(Math.PI*t);q.x+=k*.075*Math.sin(Math.PI*Math.min(1,t*1.35))*(t<.74?1:Math.max(0,(1-t)/.26))
     for(let e=0;e<4;e++)pos.setXYZ(j*4+e,q.x+(e===0?.0025:e===2?-.0025:0),q.y+(e===1?.0085:e===3?-.0085:0),q.z)
    }
    pos.needsUpdate=true;reins[i].computeVertexNormals()
   })
  }
 }
}
