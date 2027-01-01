// A Himalayan mountain dog (Bhotia): big frame, deep chest, drop ears, thick ruff and a plumed
// tail carried over the back. Metres, facing -z, paws on y=0.
import * as T from 'three'
import {flesh,limb,lump,both} from './flesh.js'

const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0)
// Drawn low and long first, then given longer legs and a shorter back.
const rise=y=>y<.45?y*1.12:y+.054,close=z=>z<-.42?z:-.42+(z+.42)*.915
const joints={
 pelvis:[0,.53,.27],lumbar:[0,.555,.14],thorax:[0,.555,-.02],chest:[0,.55,-.17],neck:[0,.585,-.27],nape:[0,.67,-.35],head:[0,.735,-.42],jaw:[0,.716,-.492],
 tail0:[0,.575,.4],tail1:[0,.64,.47],tail2:[0,.735,.5],tail3:[0,.815,.46],tail4:[0,.835,.385],tail5:[0,.79,.325],
 ...Object.fromEntries([['L',-1],['R',1]].flatMap(([n,s])=>Object.entries({
  ear:[s*.062,.803,-.474],
  scapula:[s*.065,.575,-.19],humerus:[s*.085,.425,-.285],radius:[s*.088,.335,-.165],wrist:[s*.085,.135,-.185],hand:[s*.085,.052,-.203],
  femur:[s*.075,.475,.285],tibia:[s*.09,.33,.18],hock:[s*.082,.178,.375],foot:[s*.082,.05,.343]
 }).map(([k,p])=>[k+n,p])))
}
const drawn=structuredClone(joints),ss=T.MathUtils.smoothstep
// A broad head for the size of the dog.
const warp=([x,y,z])=>{const k=1+.13*ss(-z,.34,.45)*ss(y,.56,.68);return [x*k,rise(.72+(y-.72)*k),close(-.4+(z+.4)*k)]}
for(const [n,p] of Object.entries(joints))joints[n]=warp(p)
const names=Object.keys(joints),side=s=>s<0?'L':'R'
function body(){
 const p=(bone,...a)=>limb(bone,...a)
 return [
  // Trunk
  lump('chest',[0,.44,-.17],[.112,.155,.165],{k:.06,fur:.022,dir:[0,-.35,1]}),
  p('chest',[0,.462,-.15],[0,.478,.1],.134,.114,{to:'thorax',flat:.84,k:.06,fur:.02}),
  p('thorax',[0,.488,.05],[0,.5,.26],.108,.1,{to:'pelvis',flat:.84,k:.06,fur:.02}),
  lump('pelvis',[0,.495,.305],[.098,.1,.115],{k:.06,fur:.024,dir:[0,-.3,1]}),
  p('chest',[0,.572,-.22],[0,.556,.3],.05,.048,{to:'pelvis',k:.06,fur:.024}),
  p('chest',[0,.38,-.12],[0,.418,.2],.066,.046,{to:'lumbar',k:.05,fur:.026}),
  lump('chest',[0,.435,-.315],[.075,.085,.055],{k:.06,fur:.044,dir:[0,-1,.25]}),
  p('nape',[0,.7,-.4],[0,.545,-.23],.079,.103,{to:'neck',k:.055,fur:.05}),
  p('nape',[0,.655,-.43],[0,.48,-.315],.057,.064,{to:'chest',k:.055,fur:.052}),
  // Head
  lump('head',[0,.772,-.497],[.084,.066,.087],{k:.03,fur:.012,dir:[0,.25,1]}),
  ...both(s=>lump('head',[s*.034,.7945,-.562],[.027,.0135,.021],{k:.016,fur:.0055,dir:[0,.6,1],turn:[0,s*-.5,s*-.2]})),
  ...both(s=>lump('head',[s*.053,.732,-.505],[.037,.045,.055],{k:.035,fur:.024,dir:[s*.2,-.3,1]})),
  p('head',[0,.7335,-.668],[0,.752,-.566],.0285,.043,{k:.022,fur:.003}),
  p('head',[0,.716,-.655],[0,.725,-.55],.0295,.044,{k:.02,fur:.0045}),
  ...both(s=>p('head',[s*.0215,.706,-.648],[s*.037,.706,-.555],.0205,.0285,{k:.016,fur:.006})),
  ...both(s=>lump('ear'+side(s),[s*.093,.762,-.482],[.0125,.056,.04],{k:.01,fur:.015,dir:[s*.3,-1,.1],turn:[.18,0,s*.36]})),
  // Tail, curled over the back
  ...[0,1,2,3,4].map(i=>p('tail'+i,drawn['tail'+i],drawn['tail'+(i+1)],[.032,.027,.026,.025,.022][i],[.027,.026,.025,.022,.018][i],{to:'tail'+(i+1),k:.03,fur:[.03,.05,.062,.066,.066][i]})),
  p('tail5',drawn.tail5,[0,.745,.31],.018,.012,{k:.02,fur:.062}),
  ...both(s=>{
   const n=side(s)
   return [
    p('scapula'+n,[s*.055,.57,-.19],[s*.086,.425,-.272],.046,.05,{to:'humerus'+n,flat:.72,k:.05,fur:.02}),
    p('humerus'+n,[s*.088,.425,-.27],[s*.09,.33,-.165],.052,.042,{to:'radius'+n,flat:.85,k:.05,fur:.018}),
    p('radius'+n,[s*.088,.33,-.166],[s*.085,.145,-.184],.039,.0245,{k:.035,fur:.0085}),
    p('radius'+n,[s*.088,.3,-.146],[s*.085,.15,-.17],.018,.012,{k:.03,fur:.024}),
    lump('wrist'+n,[s*.085,.136,-.185],[.0255,.026,.0255],{k:.03,fur:.007,dir:[0,-1,0]}),
    p('wrist'+n,[s*.085,.13,-.186],[s*.085,.06,-.202],.0225,.024,{to:'hand'+n,k:.025,fur:.007}),
    ...paw('hand'+n,s*.085,-.222,s,.0345),
    p('femur'+n,[s*.066,.48,.292],[s*.09,.34,.2],.086,.058,{to:'tibia'+n,flat:.64,k:.06,fur:.02}),
    p('femur'+n,[s*.066,.455,.352],[s*.083,.3,.292],.058,.034,{to:'tibia'+n,flat:.78,k:.05,fur:.04,}),
    p('tibia'+n,[s*.091,.33,.195],[s*.082,.19,.366],.051,.0225,{to:'hock'+n,flat:.85,k:.035,fur:.012}),
    lump('hock'+n,[s*.082,.18,.378],[.021,.025,.022],{k:.025,fur:.008,dir:[0,-1,0]}),
    p('hock'+n,[s*.082,.172,.376],[s*.082,.06,.346],.0205,.0225,{to:'foot'+n,k:.025,fur:.008}),
    ...paw('foot'+n,s*.082,.324,s,.0325)
   ]
  })
 ]
}
function paw(bone,x,z,s,w){
 return [lump(bone,[x,.03,z],[w,.027,.043],{k:.02,fur:.006,dir:[0,-.2,-1]}),
  ...[-.75,-.27,.27,.75].map(q=>limb(bone,[x+q*w,.026,z-.022],[x+q*w*1.08,.017,z-.052+Math.abs(q)*.012],.0135,.0125,{k:.007,fur:.004}))]
}
let grown
function geometry(){
 if(grown)return grown
 const skin=flesh(body(),[[[0,.112,.0085],[.112,.17,.0145]],[[-.012,.075,.0085],[.075,.64,.0165],[.64,.86,.0085],[.86,.89,.015]],[[-.75,-.42,.0085],[-.42,.56,.0165]]],names)
 // The lower jaw is its own piece, so that the mouth can open.
 const jaw=flesh([
  ...both(s=>limb('jaw',[s*.012,.687,-.64],[s*.038,.702,-.5],.0145,.021,{k:.016,fur:.006})),
  limb('jaw',[0,.687,-.634],[0,.694,-.52],.0165,.026,{k:.02,fur:.006}),
  lump('jaw',[0,.7,-.5],[.044,.024,.04],{k:.02,fur:.012})
 ],[[[0,.075,.0075]],[[.645,.74,.0075]],[[-.7,-.44,.0085]]],names)
 for(const g of [skin,jaw]){const p=g.attributes.position;g.userData.drawn=p.array.slice();for(let i=0;i<p.count;i++)p.setXYZ(i,...warp([p.getX(i),p.getY(i),p.getZ(i)]))}
 return grown={skin,jaw}
}

// ---- coats
const mix=(a,b,k)=>a.lerp(b,Math.max(0,Math.min(1,k))),C=c=>new T.Color(c)
const lips=(c,x,y,z)=>mix(c,C('#0e0b0a'),ss(-z,.52,.56)*(1-ss(Math.abs(y-.6955),.0035,.0085))*.92)
export const coats={
 // Black and tan, as most Bhotia dogs along the trail.
 kalu:(x,y,z,n)=>{
  const c=C('#15110f'),tan=C('#87512a'),pale=C('#94673c'),X=Math.abs(x),spot=(a,b,d,r)=>1-ss(Math.hypot(X-a,(y-b),(z-d)),r*.55,r)
  if(z<-.4&&y>.62){
   mix(c,tan,ss(-z,.545,.585)*(1-ss(y,.728,.744)));mix(c,tan,(1-ss(y,.7,.728))*ss(-z,.44,.5));mix(c,pale,spot(.032,.807,-.566,.017));lips(c,X,y,z)
  }else{
   const fore=z<.02,low=fore?.25+n*.05:.27+n*.06
   if(X>.03)mix(c,tan,1-ss(y,low-.07,low+.04));mix(c,pale,(1-ss(y,.05,.1))*.35)
   if(!fore)mix(c,tan,ss(z,.335,.375)*(1-ss(y,.44,.5))*.85)
   mix(c,tan,spot(.05,.425,-.352,.05));mix(c,C('#b98a5a'),ss(y,.66,.76)*ss(z,.3,.36)*ss(-Math.hypot(y-.74,(z-.41)*.9),-.085,-.03)*.6)
  }
  return c
 },
 // Red gold with a dark mask, pale legs and a white chest.
 seti:(x,y,z,n)=>{
  const c=C('#74502f'),cream=C('#bfa27a'),white=C('#dcd2c0'),dark=C('#2a1a12'),X=Math.abs(x)
  mix(c,dark,ss(y,.5,.6)*ss(z,-.3,-.1)*(1-ss(z,.3,.42))*.45);mix(c,cream,1-ss(y,.3+n*.05,.44))
  if(z<-.4&&y>.62){mix(c,dark,ss(-z,.56,.62)*.8);mix(c,cream,(1-ss(y,.69,.715))*(1-ss(-z,.56,.6)));lips(c,X,y,z)}
  if(X>.062&&z<-.43&&y>.71)mix(c,dark,.75)
  mix(c,white,(1-ss(X,.028+n*.02,.055+n*.02))*(1-ss(z,-.33,-.25))*(1-ss(y,.55,.66))*ss(y,.28,.36));mix(c,white,1-ss(y,.05,.09))
  if(y>.6&&z>.2)mix(c,cream,ss(z,.28,.36)*.8)
  return c
 }
}
function painted(g,coat){
 const p=new T.BufferAttribute(g.userData.drawn,3),color=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*61+y*23)*Math.sin(z*47+y*39)
  coats[coat](x,y,z,n).toArray(color,i*3)
 }
 const out=new T.BufferGeometry();out.index=g.index;for(const k in g.attributes)out.setAttribute(k,g.attributes[k]);out.setAttribute('color',new T.BufferAttribute(color,3));return out
}
// ---- fur: the skin drawn again in thin layers, each holding fewer and thinner hairs
const furry=`
 attribute vec4 comb;varying vec3 vRest;varying float vHair;varying float vLong;uniform float layers;uniform float blow;uniform float now;uniform vec3 soak;
`
function furMaterial(shells){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,envMapIntensity:.9})
 m.uniforms_={layers:{value:shells},blow:{value:0},now:{value:0},snowy:{value:0},soak:{value:new T.Vector3()}}
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,m.uniforms_)
  s.vertexShader=furry+s.vertexShader
   .replace('#include <begin_vertex>',`
    vRest=position;vLong=comb.w;vHair=${shells?'(float(gl_InstanceID)+.75)/layers*mix(.62,1.,smoothstep(2.,14.,layers))':'0.'};
    float sway=sin(now*2.3+position.z*9.+position.y*7.)*.5+sin(now*3.7+position.x*17.)*.3;
    vec3 lie=comb.xyz*.95+vec3(0.,-.25,0.)+vec3(sway,0.,.4)*blow*smoothstep(.012,.05,comb.w);
    vec3 transformed=position+(normal*(vHair-.38*vHair*vHair)+lie*vHair*vHair*.72)*comb.w*(1.-.55*max(soak.y*smoothstep(soak.x+.05,soak.x-.03,position.y),soak.z*.7));`)
  s.fragmentShader=`varying vec3 vRest;varying float vHair;varying float vLong;uniform float snowy;uniform float layers;uniform vec3 soak;
   float h31(vec3 p){p=fract(p*vec3(.1031,.1103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  `+s.fragmentShader
   .replace('void main() {',`void main(){
    float px=length(fwidth(vRest)),fine=mix(1.,2.,step(.0017,px))*mix(1.,2.,step(.0034,px))*mix(1.,2.,step(.007,px));
    vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*(vRest+sin(vRest.zxy*173.)*.0009)*(vLong>.02?620.:760.)/fine,cell=floor(q);float id=h31(cell);vec3 w=vRest*62.+sin(vRest.yzx*41.)*1.4;float tuft=.5+.25*(sin(w.x+w.y*.7)+sin(w.z*1.1-w.y));
    ${shells?`
    // Each hair is a column through the layers that narrows to its tip.
    vec3 f=fract(q)-.5;float reach=mix(.45,1.,id)*mix(.72,1.,tuft);
    if(vHair>reach||dot(f,f)>mix(.7,mix(.3,.05,smoothstep(3.,14.,layers)),vHair/reach))discard;`:''}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    float deep=mix(.44,1.1,pow(vHair,.6));${shells?'':'deep=mix(1.,.36,smoothstep(.003,.012,vLong));'}
    float vary=smoothstep(.004,.016,vLong);
    diffuseColor.rgb*=deep*mix(1.,mix(.8,1.2,id),mix(.22,1.,vary))*mix(.84,1.14,tuft);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96),snowy*smoothstep(.55,.95,vHair)*step(.45,tuft));
    // Wet fur is dark and hangs in points.
    float dew=max(soak.y*smoothstep(soak.x+.05,soak.x-.03,vRest.y+tuft*.04),soak.z*.8);diffuseColor.rgb*=1.-.55*dew*mix(.75,1.,tuft);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.36,dew*.8);')
   .replace('#include <lights_fragment_begin>',`
    // Light passes a little way through the coat.
    normal=normalize(mix(normal,normalize(vViewPosition),.12));
    #include <lights_fragment_begin>`)
 }
 m.customProgramCacheKey=()=>'fur'+(shells?1:0)
 return m
}
function eyeball(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,6,64,64,64)
 r.addColorStop(0,'#050302');r.addColorStop(.36,'#0a0503');r.addColorStop(.46,'#2c160a');r.addColorStop(.7,'#4a2811');r.addColorStop(.8,'#120906');r.addColorStop(1,'#120a08');g.fillStyle=r;g.fillRect(0,0,128,128)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
let shared
function trimmings(){
 return shared??={
  eye:new T.MeshPhysicalMaterial({map:eyeball(),roughness:.08,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.6}),
  lid:new T.MeshStandardMaterial({color:'#0d0a09',roughness:.6}),
  nose:new T.MeshPhysicalMaterial({color:'#0b0909',roughness:.42,clearcoat:.5,clearcoatRoughness:.35}),
  mouth:new T.MeshStandardMaterial({color:'#3b1417',roughness:.5}),tongue:new T.MeshPhysicalMaterial({color:'#b9525a',roughness:.4,clearcoat:.35}),
  tooth:new T.MeshStandardMaterial({color:'#e6dcc3',roughness:.4}),claw:new T.MeshStandardMaterial({color:'#1a1512',roughness:.5}),
  collar:new T.MeshStandardMaterial({color:'#7a2a1e',roughness:.8}),brass:new T.MeshStandardMaterial({color:'#c79a45',roughness:.28,metalness:1})
 }
}
const N=V(),B=V(),Q=new T.Quaternion(),P=new T.Quaternion(),M=new T.Matrix4(),E=new T.Euler(),basis=(along,pole,out)=>{
 const y=along.clone().normalize(),z=pole.clone().addScaledVector(y,-pole.dot(y));if(z.lengthSq()<1e-6)z.set(1,0,0);z.normalize();return out.setFromRotationMatrix(M.makeBasis(N.crossVectors(y,z),y,z))
}
const turn=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
export function dog({coat='kalu',size=1,collar=true}={}){
 const root=new T.Group(),bones=Object.fromEntries(names.map(n=>{const b=new T.Bone();b.name=n;b.position.set(...joints[n]);root.add(b);return [n,b]})),at=n=>V(...joints[n])
 root.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(names.map(n=>bones[n])),{skin,jaw}=geometry(),t=trimmings(),layers=[],furs=[]
 for(const g of [skin,jaw]){
  const painted_=painted(g,coat),under=furMaterial(0),base=new T.SkinnedMesh(painted_,under);base.castShadow=base.receiveShadow=true
  const shell=new T.InstancedBufferGeometry();shell.index=painted_.index;for(const k in painted_.attributes)shell.setAttribute(k,painted_.attributes[k]);shell.instanceCount=18
  const over=furMaterial(18),coatMesh=new T.SkinnedMesh(shell,over);coatMesh.receiveShadow=true
  for(const m of [base,coatMesh]){m.frustumCulled=false;root.add(m);m.bind(skeleton,new T.Matrix4())}
  layers.push([shell,over]);furs.push(under,over)
 }
 const attach=(bone,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(...warp([x,y,z])).sub(at(bone));if(bone==='head'||bone==='jaw')geo.scale(1.12,1.12,1.12);m.castShadow=true;bones[bone].add(m);return m}
 const lids=[]
 for(const s of [-1,1]){
  const e=attach('head',new T.SphereGeometry(.0128,24,16).rotateX(Math.PI/2),t.eye,s*.0398,.7735,-.5738);e.material=t.eye;e.geometry.attributes.uv.array.forEach((_,i,a)=>{if(i%2)return;const p=e.geometry.attributes.position,k=i/2;a[i]=.5+p.getX(k)/.0128*.5;a[i+1]=.5+p.getY(k)/.0128*.5});e.rotation.set(0,s*-.42,0)
  const rim=attach('head',new T.TorusGeometry(.0118,.0036,10,30),t.lid,s*.0408,.7735,-.5782);rim.rotation.set(.05,s*-.5,s*.16);rim.scale.set(1.2,.8,1)
  const lid=attach('head',new T.SphereGeometry(.0139,20,10,0,Math.PI*2,0,Math.PI/2),t.lid,s*.0398,.7735,-.5738);lid.rotation.order='YXZ';lid.rotation.y=s*-.42;lids.push(lid)
  // Nostrils and teeth.
  attach('head',new T.SphereGeometry(.0052,10,8),t.lid,s*.0085,.7365,-.6965).scale.set(1,.8,.7)
  const fang=attach('jaw',new T.ConeGeometry(.0034,.017,8),t.tooth,s*.0165,.707,-.634);fang.castShadow=false
  const upper=attach('head',new T.ConeGeometry(.0038,.02,8).rotateX(Math.PI),t.tooth,s*.019,.695,-.642);upper.castShadow=false
  for(const [b,x,z] of [['hand'+side(s),s*.085,-.222],['foot'+side(s),s*.082,.324]])for(const q of [-.75,-.27,.27,.75]){const c=attach(b,new T.ConeGeometry(.0042,.018,7).rotateX(-Math.PI/2-.45),t.claw,x+q*.0365,.0165,z-.07+Math.abs(q)*.012);c.castShadow=false}
 }
 const nose=attach('head',new T.SphereGeometry(.0205,24,16),t.nose,0,.7405,-.6815);nose.scale.set(1,.78,.9)
 const palate=attach('head',new T.SphereGeometry(1,18,10),t.mouth,0,.699,-.585);palate.scale.set(.026,.006,.075)
 const floor_=attach('jaw',new T.SphereGeometry(1,18,10),t.mouth,0,.7055,-.585);floor_.scale.set(.0225,.006,.068)
 const tongue=new T.Group();tongue.position.copy(V(...warp([0,.7105,-.55])).sub(at('jaw')));bones.jaw.add(tongue)
 const lick=new T.SphereGeometry(1,20,14);{const p=lick.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setXYZ(i,p.getX(i)*(.0165+.003*Math.max(0,-z)),p.getY(i)*.005-.003*(1-Math.abs(p.getX(i)))-Math.max(0,-z-.45)**2*.075,z*.082-.06)}lick.computeVertexNormals()}
 tongue.add(new T.Mesh(lick,t.tongue))
 if(collar){
  const band=attach('neck',new T.TorusGeometry(.113,.0075,8,48),t.collar,0,.612,-.335);band.rotation.x=.78;band.scale.set(.95,1.1,2)
  const bell=attach('neck',new T.SphereGeometry(.0175,18,12),t.brass,0,.508,-.434);bell.scale.y=.95
 }
 const pose=Object.fromEntries(names.map(n=>[n,{p:at(n),q:new T.Quaternion()}])),rest=n=>V(...joints[n])
 // A joint hanging from another: carried along by it, then turned by its own rotation.
 function hang(n,from,q){const a=pose[from],b=pose[n];b.p.copy(rest(n).sub(rest(from)).applyQuaternion(a.q).add(a.p));b.q.copy(a.q);if(q)b.q.multiply(q)}
 const bind=(n,child,pole)=>basis(rest(child).sub(rest(n)),pole,new T.Quaternion()).invert()
 const back=V(0,0,1),front=V(0,0,-1),binds={}
 for(const s of ['L','R']){
  binds['humerus'+s]=bind('humerus'+s,'radius'+s,back);binds['radius'+s]=bind('radius'+s,'wrist'+s,back);binds['wrist'+s]=bind('wrist'+s,'hand'+s,back)
  binds['femur'+s]=bind('femur'+s,'tibia'+s,front);binds['tibia'+s]=bind('tibia'+s,'hock'+s,front);binds['hock'+s]=bind('hock'+s,'foot'+s,front)
 }
 const length=(a,b)=>rest(a).distanceTo(rest(b))
 // Bend two bones so that the third joint meets the target.
 function reach(a,b,c,target,pole){
  const l=length(a,b),m=length(b,c),d=target.clone().sub(pose[a].p),far=T.MathUtils.clamp(d.length(),Math.abs(l-m)+.004,(l+m)*.997);d.normalize()
  const h=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),along=(l*l-m*m+far*far)/(2*far),off=Math.sqrt(Math.max(0,l*l-along*along))
  pose[b].p.copy(pose[a].p).addScaledVector(d,along).addScaledVector(h,off);pose[c].p.copy(pose[a].p).addScaledVector(d,far)
  basis(pose[b].p.clone().sub(pose[a].p),h,pose[a].q).multiply(binds[a]);basis(pose[c].p.clone().sub(pose[b].p),h,pose[b].q).multiply(binds[b])
 }
 // o: hip and chest offsets, spine bend, neck and head angles, tail, and four paws in dog space.
 function set(o){
  const {pelvis:h,chest:c}=o
  pose.pelvis.p.copy(rest('pelvis')).add(h.p);pose.pelvis.q.copy(turn(h.pitch,h.yaw??0,h.roll??0))
  const flex=(c.pitch-h.pitch)/3,twist=((c.yaw??0)-(h.yaw??0))/3,roll=((c.roll??0)-(h.roll??0))/3,q=turn(flex,twist,roll)
  hang('lumbar','pelvis',q);hang('thorax','lumbar',q);hang('chest','thorax',q)
  // The front follows the hips unless told where to be: slide the whole back to split the difference.
  const wish=rest('chest').add(c.p),miss=wish.sub(pose.chest.p)
  pose.lumbar.p.addScaledVector(miss,.33);pose.thorax.p.addScaledVector(miss,.66);pose.chest.p.addScaledVector(miss,1)
  const n=o.neck,e=o.head
  hang('neck','chest',turn(n.pitch*.5,n.yaw*.35,0));hang('nape','neck',turn(n.pitch*.5,n.yaw*.35,0));hang('head','nape',turn(e.pitch,e.yaw,e.roll??0))
  hang('jaw','head',turn(-o.jaw,0,0))
  for(const s of ['L','R'])hang('ear'+s,'head',turn(o.ears.back??0,0,(s==='L'?-1:1)*(o.ears.lift??0)))
  const w=o.tail;for(let i=0;i<6;i++)hang('tail'+i,i?'tail'+(i-1):'pelvis',turn(i?w.uncurl*[0,.42,.5,.6,.5,.3][i]:w.drop,(i?.34:1)*w.wag*Math.cos(i*.55)+0,(i?.12:.4)*w.wag))
  o.feet.forEach((f,i)=>{
   const s=i%2?'R':'L',fore=i<2,k=i%2?1:-1
   if(fore){
    hang('scapula'+s,'chest',turn(T.MathUtils.clamp((f.p.z+.2)*-.55,-.3,.35)))
    hang('humerus'+s,'scapula'+s)
    const d=V(0,-Math.cos(f.bend),-Math.sin(f.bend)),wrist=f.p.clone().add(V(0,joints['hand'+s][1],0)).addScaledVector(d,-length('wrist'+s,'hand'+s))
    reach('humerus'+s,'radius'+s,'wrist'+s,wrist,V(k*(f.out??.06),f.low??0,1))
    pose['hand'+s].p.copy(pose['wrist'+s].p).addScaledVector(d,length('wrist'+s,'hand'+s));basis(d,V(0,0,1),pose['wrist'+s].q).multiply(binds['wrist'+s])
    pose['hand'+s].q.copy(turn(f.pitch,f.yaw??0))
   }else{
    hang('femur'+s,'pelvis')
    const d=V(0,-Math.cos(f.bend),-Math.sin(f.bend)),hock=f.p.clone().add(V(0,joints['foot'+s][1],0)).addScaledVector(d,-length('hock'+s,'foot'+s))
    reach('femur'+s,'tibia'+s,'hock'+s,hock,V(k*(f.out??.12),f.low??.1,-1))
    pose['foot'+s].p.copy(pose['hock'+s].p).addScaledVector(d,length('hock'+s,'foot'+s));basis(d,V(0,0,-1),pose['hock'+s].q).multiply(binds['hock'+s])
    pose['foot'+s].q.copy(turn(f.pitch,f.yaw??0))
   }
  })
  tongue.scale.set(1,1,Math.max(.25,o.tongue??0));tongue.visible=o.jaw>.05
  lids.forEach(l=>l.rotation.x=T.MathUtils.lerp(.36,-1.35,o.blink??0))
  for(const n of names){bones[n].position.copy(pose[n].p);bones[n].quaternion.copy(pose[n].q)}
 }
 root.scale.setScalar(size)
 return {root,bones,set,size,pose,rest,
  wet(w){for(const m of furs)m.uniforms_.soak.value.set(w.to/size,w.how,w.all)},
  // Fewer layers of fur further away.
  detail(count,time,wind,snow){
   for(const [g,m] of layers){g.instanceCount=count;m.uniforms_.layers.value=count}
   for(const m of furs){m.uniforms_.now.value=time;m.uniforms_.blow.value=wind;m.uniforms_.snowy.value=snow}
  }}
}
// Standing square. A paw's point is on the ground below its last joint.
const slant=(a,b)=>Math.atan2(joints[a][2]-joints[b][2],joints[a][1]-joints[b][1])
export const paws=['handL','handR','footL','footR'].map((n,i)=>({x:joints[n][0],z:joints[n][2],bend:slant(['wristL','wristR','hockL','hockR'][i],n)}))
export const standing=()=>({pelvis:{p:V(),pitch:0},chest:{p:V(),pitch:0},neck:{pitch:0,yaw:0},head:{pitch:0,yaw:0},jaw:0,ears:{},tail:{drop:0,uncurl:0,wag:0},
 feet:paws.map(({x,z,bend})=>({p:V(x,0,z),bend,pitch:0}))})
