// Wooden footbridges, as villagers build them over side streams: peeled logs from bank to bank, boards across,
// pole rails, braces against the banks and dry stone under both ends. The line it is given is where feet go,
// so a bridge may climb or bend. Any trek can use it.
import * as T from 'three'
import {snowfall,wetness,settled} from './materials.js'
import {base} from './kit-models.js'
import {settle} from './stone.js'

const load=(file,colour)=>{const t=new T.TextureLoader().load(base+'textures/'+file+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(colour)t.colorSpace=T.SRGBColorSpace;return t}
let looks=null
function materials(){
 if(looks)return looks
 const wood=new T.MeshStandardMaterial({name:'bridge_wood',map:load('timber',true),normalMap:load('timber_n'),roughness:.86,vertexColors:true})
 wood.onBeforeCompile=s=>{
  s.uniforms.snowfall=snowfall;s.uniforms.wetness=wetness
  s.vertexShader='varying vec3 vSpot;varying float vTop;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=(modelMatrix*vec4(position,1.)).xyz;vTop=normal.y;')
  s.fragmentShader='varying vec3 vSpot;varying float vTop;uniform float snowfall,wetness;\n'+settled+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // Weather greys the wood in patches; shade and damp turn it green below.
   float age=layNoise(vSpot.xz*1.7+vSpot.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.36)))*vec3(1.04,1.,.94),.18+.34*age);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.72,.42),smoothstep(.2,-.6,vTop)*layNoise(vSpot.xz*3.+vSpot.y*2.)*.7);
   float damp=wetness*smoothstep(-.6,.6,vTop+.4);diffuseColor.rgb*=1.-.45*damp;
   float white=laidSnow(vSpot.xz)*smoothstep(.45,.85,vTop)*.93;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.625,.66),white);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,damp*(1.-white));')
 }
 wood.customProgramCacheKey=()=>'bridge_wood'
 const stone=new T.MeshStandardMaterial({name:'bridge_stone',map:load('wall_dry',true),normalMap:load('wall_dry_n'),roughness:.95});stone.userData.stone=true
 stone.onBeforeCompile=settle;stone.customProgramCacheKey=()=>'settle'
 return looks={wood,stone}
}
// Collects boxes and logs into one geometry. Texture runs along the longest side, measured in metres.
function shapes(r){
 const pos=[],nor=[],uv=[],col=[],index=[],V=()=>new T.Vector3()
 const X=V(),Y=V(),Z=V(),q=V()
 const vertex=(p,n,u,v,c)=>{pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(u,v);col.push(...c);return pos.length/3-1}
 return {
  // A board or block: middle, direction of its length, up, sizes. board: one plank of the picture, end to end.
  box(mid,along,up,l,h,w,tint,{board=true,metres=1.5}={}){
   Z.copy(along).normalize();X.crossVectors(up,Z).normalize();Y.crossVectors(Z,X)
   const k=Math.floor(r()*8),shift=r()*3
   for(const [n,a,b,sa,sb,sn] of [[Y,Z,X,l,w,h],[Y,Z,X,l,w,-h],[X,Z,Y,l,h,w],[X,Z,Y,l,h,-w],[Z,Y,X,h,w,l],[Z,Y,X,h,w,-l]]){
    const f=Math.sign(sn),face=n.clone().multiplyScalar(f),at=[]
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     q.copy(mid).addScaledVector(n,sn/2).addScaledVector(a,i*sa/2).addScaledVector(b,j*sb/2)
     at.push(vertex(q,face,board?(k+.5+.42*j)/8:(b===Y?sb*(j+1)/2:sb*(j+1)/2)/metres+shift,(sa*(i+1)/2)/metres+shift,tint))
    }
    // a × b points along n for the first and third pair, against it for the second.
    const turn=new T.Vector3().crossVectors(a,b).dot(face)>0
    index.push(...(turn?[at[0],at[1],at[2],at[0],at[2],at[3]]:[at[0],at[2],at[1],at[0],at[3],at[2]]))
   }
  },
  // A round pole from a to b.
  log(a,b,ra,rb,tint,sides=7){
   Z.subVectors(b,a);const l=Z.length();Z.normalize();X.set(Math.abs(Z.y)>.9?1:0,Math.abs(Z.y)>.9?0:1,0).cross(Z).normalize();Y.crossVectors(Z,X)
   const k=Math.floor(r()*8),shift=r()*3,ring=[[],[]],n=V()
   for(let i=0;i<=sides;i++){
    const w=i/sides*Math.PI*2,fold=Math.abs(i/sides*2-1)
    n.copy(X).multiplyScalar(Math.cos(w)).addScaledVector(Y,Math.sin(w))
    for(const e of [0,1])ring[e].push(vertex(q.copy(e?b:a).addScaledVector(n,e?rb:ra),n,(k+.1+.8*fold)/8,e*l/1.5+shift,tint))
   }
   for(let i=0;i<sides;i++)index.push(ring[0][i],ring[0][i+1],ring[1][i],ring[1][i],ring[0][i+1],ring[1][i+1])
   // Sawn ends are paler.
   for(const e of [0,1]){
    n.copy(Z).multiplyScalar(e?1:-1);const pale=tint.map(v=>v*1.35),m=vertex(e?b:a,n,(k+.5)/8,.5,pale),at=ring[e].map(i=>vertex(q.set(pos[i*3],pos[i*3+1],pos[i*3+2]),n,(k+.4)/8,.55,pale))
    for(let i=0;i<sides;i++)index.push(...(e?[m,at[i],at[i+1]]:[m,at[i+1],at[i]]))
   }
  },
  finish(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   g.setIndex(index);return g
  }
 }
}
const all=[]
// line: [{x,y,s}…] from bank to bank, y is where boots stand. ground(x,s): the earth below, for the parts that reach it.
// How far a line leaves the straight way between its ends.
const bowed=line=>{const a=line[0],z=line.at(-1),l=Math.hypot(z.x-a.x,z.s-a.s);return Math.max(...line.map(p=>Math.abs((p.x-a.x)*(z.s-a.s)-(p.s-a.s)*(z.x-a.x))/l))}
// Bridges that bend are wider, so that a motorbike gets round.
export const room=line=>.92+Math.min(.42,.28*bowed(line))
// boards: only the boards, to lay over a deck that is there already.
export function footbridge(scene,line,{half=room(line),ground,seed=7,boards=false}={}){
 let n=seed|0;const r=()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 const far=[0];for(let i=1;i<line.length;i++)far.push(far[i-1]+Math.hypot(line[i].x-line[i-1].x,line[i].y-line[i-1].y,line[i].s-line[i-1].s))
 const L=far.at(-1),up=new T.Vector3(0,1,0)
 // A place on the bridge: along, to the right, above the boards.
 function at(d,side=0,lift=0){
  d=Math.max(0,Math.min(L,d));let i=1;while(i<line.length-1&&far[i]<d)i++
  const a=line[i-1],b=line[i],k=(d-far[i-1])/(far[i]-far[i-1]||1),p=new T.Vector3(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,-(a.s+(b.s-a.s)*k))
  const c=line[Math.max(0,i-2)],e=line[Math.min(line.length-1,i+1)],go=new T.Vector3(e.x-c.x,e.y-c.y,-(e.s-c.s)).normalize(),right=new T.Vector3().crossVectors(go,up).normalize(),top=new T.Vector3().crossVectors(right,go)
  return Object.assign(p.addScaledVector(right,side).addScaledVector(top,lift),{go,right,top})
 }
 const deck=shapes(r),frame=shapes(r),stone=shapes(r),warm=k=>[1.75*k,1.3*k,.86*k],pole=k=>[1.35*k,1.02*k,.72*k]
 // Boards.
 const count=Math.round(L/.215)
 for(let i=0;i<count;i++){const p=at((i+.5)/count*L,(r()-.5)*.05,-.03+(r()-.5)*.012),tilt=(r()-.5)*.05;deck.box(p,p.right.clone().addScaledVector(p.go,tilt),p.top,2*half+.1+r()*.14,.055,L/count-.018-r()*.012,warm(.72+.5*r()))}
 const a=at(0),z=at(L)
 if(!boards){
 // Three logs carry them, in lengths that follow a bend.
 const bend=bowed(line)
 const pieces=Math.max(1,Math.ceil(bend/.16))
 for(const side of [-half*.72,0,half*.72])for(let i=0;i<pieces;i++){const k=pole(.62+.2*r());frame.log(at(i/pieces*L-.02,side,-.19),at((i+1)/pieces*L+.02,side,-.19),.125+.02*r(),.115+.02*r(),k,8)}
 // Kerbs, posts and rails.
 const posts=Math.max(2,Math.round(L/1.55)),edge=half+.05
 for(const side of [-1,1]){
  let last=null
  for(let i=0;i<=posts;i++){
   const d=Math.max(.12,Math.min(L-.12,i/posts*L)),foot=at(d,side*edge,-.3),k=pole(.8+.35*r()),head=foot.clone().addScaledVector(up,1.27+.05*r()).addScaledVector(foot.right,side*.03)
   frame.log(foot,head,.052,.044,k,6)
   if(last){
    const c=pole(.85+.35*r());frame.log(last.high.clone().addScaledVector(last.go,-.1),head.clone().addScaledVector(up,-.06).addScaledVector(foot.go,.1),.04,.034,c,6)
    frame.log(last.foot.clone().addScaledVector(up,.76),foot.clone().addScaledVector(up,.76),.03,.027,c,5)
    frame.log(last.foot.clone().addScaledVector(up,.35).addScaledVector(last.right,-side*.09),foot.clone().addScaledVector(up,.35).addScaledVector(foot.right,-side*.09),.05,.05,pole(.7+.2*r()),6)
   }
   last={foot,high:head.clone().addScaledVector(up,-.06),go:foot.go,right:foot.right}
  }
 }
 // Under both ends: laid stone that reaches into the bank, and a flat stone to step up from.
 const pale=[1,1,1]
 for(const [d,out] of [[.35,-1],[L-.35,1]]){
  const p=at(d,0,-.3),low=ground?Math.min(...[-1,1].flatMap(k=>[-.5,.6].map(o=>ground(p.x+p.right.x*k*half+p.go.x*o,-(p.z+p.right.z*k*half+p.go.z*o))))):p.y-1.2,deep=Math.min(3.2,Math.max(.7,p.y-low+.35)),flat=new T.Vector3(p.go.x,0,p.go.z)
  stone.box(p.clone().addScaledVector(up,-deep/2),flat,up,1.1,deep,2*half+.55,pale,{board:false,metres:2})
  // Braces lean from the stone out to the logs.
  if(p.y-low>1)for(const side of [-half*.72,half*.72]){const foot=at(d,side,-1.15);foot.addScaledVector(p.go,-out*.4);frame.log(foot,at(d-out*Math.min(2.1,L*.27),side,-.28),.075,.065,pole(.6+.15*r()),6)}
 }
 // Where it bends, a trestle stands on the bed.
 if(bend>.9&&ground)for(const side of [-1,1]){const p=at(L*.5,side*half*.8,-.26),y=Math.max(ground(p.x,-p.z)-.3,p.y-7),foot=new T.Vector3(p.x+p.right.x*side*.35,y,p.z+p.right.z*side*.35);frame.log(foot,p,.1,.085,pole(.6),7)}
 }
 const looks=materials(),out=[]
 for(const [s,m,step] of boards?[[deck,looks.wood,true]]:[[deck,looks.wood,true],[frame,looks.wood,false],[stone,looks.stone,true]]){
  const g=s.finish();if(step)g.userData.step=true
  const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;mesh.name='footbridge';mesh.matrixAutoUpdate=false;scene.add(mesh);out.push(mesh)
 }
 all.push({x:(a.x+z.x)/2,s:-(a.z+z.z)/2,out,half:L/2})
 return {at,length:L}
}
// Far bridges are not drawn.
export function bridgesNear(x,s,far=420){for(const b of all){const on=Math.hypot(b.x-x,b.s-s)<far+b.half;if(b.out[0].visible!==on)for(const m of b.out)m.visible=on}}
