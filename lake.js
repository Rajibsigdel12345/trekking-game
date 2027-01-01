// Still water on every trek: lakes, tarns, the dam pond and the pool under the fall.
// The kit's places and shapes stay; only the surface is new. It mirrors the mountains and the sky,
// knows how deep it is from the ground beneath, ruffles in the wind, and freezes along cold shores.
import * as T from 'three'
import {lying,raining} from './materials.js'
import {rippling,ringTime} from './stream.js'
import {sunDirection} from './kit-sky.js'

const LAYER=5
// Water colours: deep, shallow, how fast it swallows light per metre, and how far ice reaches (in metres of depth).
const kinds={
 ice:{deep:[.016,.062,.070],shallow:[.085,.135,.115],murk:1.15,frost:.34},
 deep:{deep:[.003,.039,.092],shallow:[.030,.145,.155],murk:.42,frost:.08},
 flow:{deep:[.008,.052,.052],shallow:[.075,.115,.090],murk:.85,frost:0},
 box:{deep:[.020,.054,.046],shallow:[.080,.110,.080],murk:1.3,frost:0},
 gem:{deep:[.000,.105,.165],shallow:[.030,.330,.330],murk:.46,frost:0},
 tarn:{deep:[.010,.036,.048],shallow:[.055,.085,.075],murk:.75,frost:.24}
}
// How hard the wind works the water, by weather: clear, cloudy, fog, strong wind, rain, heavy rain, snow, blizzard.
const winds=[.6,.55,.22,1.9,.65,1,.45,1.8]

// One tile of small waves: slope in red and green, its mean square in blue. The smaller copies the
// graphics card makes of it then say how rough the water is where single waves are too small to see.
function rippleTile(){
 const n=256,table=new Float32Array(n),dx=new Float32Array(n*n),dy=new Float32Array(n*n);let seed=4211;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<n;i++)table[i]=Math.sin(i/n*Math.PI*2)
 for(let k=0;k<64;k++){
  const size=2.5*Math.pow(18,k/63),turn=(rnd()+rnd()+rnd()-1.5)*1.5,a=Math.round(Math.cos(turn)*size),b=Math.round(Math.sin(turn)*size),q=Math.hypot(a,b)||1,f=Math.floor(rnd()*n),s=Math.pow(q,-.3)
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const v=table[(a*x+b*y+f)&255]*s;dx[i]+=v*a/q;dy[i]+=v*b/q}
 }
 let sum=0;for(let i=0;i<n*n;i++)sum+=dx[i]*dx[i]+dy[i]*dy[i]
 const rms=Math.sqrt(sum/n/n/2),data=new Uint8Array(n*n*4),unit=v=>Math.max(-1,Math.min(1,v/rms*.3))
 for(let i=0;i<n*n;i++){const x=unit(dx[i]),y=unit(dy[i]);data[i*4]=Math.round(x*127.5+127.5);data[i*4+1]=Math.round(y*127.5+127.5);data[i*4+2]=Math.round((x*x+y*y)*.5*255);data[i*4+3]=255}
 const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t
}

const head=`#include <common>
varying vec3 lw;uniform sampler2D ripples,bed,mirror;uniform mat4 mirrorVP;uniform vec4 box;
uniform vec4 rings[12];uniform float uR;uniform float uT,seen,gust,rain,frost,laid,murk,grain,pixels,disc;uniform vec3 deep,shallow,sunward;
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);}
vec3 wave(vec2 p){vec3 a=texture2D(ripples,p).xyz;return vec3(a.xy*2.-1.,a.z);}
float lost(vec3 a){return max(0.,a.z-dot(a.xy,a.xy)*.5);}
`
// L.foot: where the fall comes down; there the water boils and carries foam away.
const paint=(L,x)=>`
 vec3 toEye=cameraPosition-lw;float away=length(toEye);toEye/=away;
 vec2 w=lw.xz,at=(w-box.xy)/box.zw,lie=texture2D(bed,vec2(at.x,1.-at.y)).xy;
 // Metres of water, with an uneven edge that laps a little.
 float depth=lie.x*3.-1.,rag=nn(w*.47)*.55+nn(w*1.9)*.3+nn(w*7.)*.15;
 depth=mix(depth,lie.y*24.,smoothstep(1.3,1.9,depth))-rag*.24+.018*sin(uT*.8+rag*13.);
 // Gusts ruffle some stretches and leave others smooth.
 vec2 g=vec2(w.x*.83+w.y*.56,w.y*.83-w.x*.56)*grain;
 float ruffled=smoothstep(.30,.74,nn(g*vec2(.010,.030)-vec2(uT*.010,0.))*.6+nn(g*vec2(.034,.085)-vec2(uT*.024,4.))*.4);
 float amp=gust*(.05+.20*ruffled)*smoothstep(-.1,.7,depth);
 float foam=0.,swirl=0.;${L.flow?`
 {vec2 v=w-vec2(${x.foot});float r=length(v*vec2(1.,.62));
  float dep=smoothstep(-1.,8.5,w.x-${x.clear}+nn(w*.4)*2.);
  float s1=nn(vec2(w.y*.55+uT*.12,w.x*2.3-r*.8+uT*.75)),s2=nn(vec2(w.y*1.6-uT*.2,w.x*5.5+uT*1.3)),s3=nn(w*7.+vec2(uT*1.6,0.)),str=s1*.5+s2*.32+s3*.18;
  foam=smoothstep(.66,.88,str+.50*exp(-r*.17)-.13)*exp(-r*.07)*.8+smoothstep(2.6,.6,r+s2*1.4);foam=clamp(foam,0.,1.)*smoothstep(.0,.35,dep+.1);
  float rap=smoothstep(.64,.84,nn(vec2(w.x*.8+uT*.9,w.y*1.4))*.5+nn(vec2(w.x*2.6+uT*2.4,w.y*3.5))*.34+nn(w*8.+uT*2.)*.16)*(1.-dep)*smoothstep(6.,-2.,w.x-${x.mid}-8.);
  foam=max(foam,rap*.7);swirl=exp(-r*.055);amp+=.05+.42*swirl;}`:''}
 // Bend the tiles so their repeats do not line up across a wide lake.
 vec2 bent=w+vec2(nn(w*.021),nn(w*.021+9.))*26.+vec2(nn(w*.13),nn(w*.13+5.))*2.2;
 vec3 w1=wave(bent*.271+uT*vec2(.031,.017)*${L.flow?'2.6':'1.'}),w2=wave(vec2(bent.x*.8+bent.y*.6,bent.y*.8-bent.x*.6)*.109+uT*vec2(-.014,.021)*${L.flow?'2.2':'1.'}),w3=wave(vec2(bent.x*.6-bent.y*.8,bent.y*.6+bent.x*.8)*.031+uT*vec2(.006,-.005));
 vec2 lean=(w1.xy*.55+w2.xy*.60+w3.xy*.34)*amp;
 float rough=(lost(w1)*.30+lost(w2)*.36+lost(w3)*.18)*amp*amp+.00001;
 // Rings where drops hit.
 if(rain>.01){rough+=rain*rain*.0012*smoothstep(6.,40.,away);
  if(away<34.)for(int i=0;i<3;i++){float k=float(i);vec2 q=w*(1.7+k*.63)+k*7.3,c=floor(q);float o=hh(c+k*3.1),age=fract(uT*(.8+.3*o)+o*9.);vec2 p=fract(q)-.5-(vec2(hh(c+7.),hh(c+13.))-.5)*.5;float r=length(p),e=r-age*.40;
   lean+=p/max(r,.01)*sin(e*52.)*exp(-e*e*260.)*(1.-age)*.34*rain*step(hh(c+floor(uT*(.8+.3*o)+o*9.)),.35+.5*rain)*smoothstep(34.,10.,away);}}
 // Rings from feet and paws.
 if(away<40.)for(int i=0;i<12;i++){
  float age=uR-rings[i].z;if(age<0.||age>2.6)continue;
  vec2 off=w-rings[i].xy;float d=length(off),x=d-age*1.05-.08;lean+=off/max(d,.02)*cos(x*26.)*rings[i].w*exp(-age*1.5)*exp(-x*x*18.)*.55;
 }
 // Ice grows out from the shore, whiter where snow lies on it.
 float sheet=0.,rim=0.;float cold=frost+laid*frost*2.2;
 if(cold>.01){float q=nn(w*.10)*.55+nn(w*.37)*.30+nn(w*1.6)*.15,reach=cold*(q*3.4-.75)-depth;sheet=smoothstep(0.,.035,reach);rim=sheet*smoothstep(.05,.0,reach);}
 float still=1.-sheet;lean*=still;rough=mix(.0016,rough,still);foam*=still;
 vec3 up=normalize(vec3(-lean.x,1.,-lean.y));
 float sink=max(depth,0.),clear_=exp(-sink*murk*1.7);
 diffuseColor.rgb=mix(shallow,deep,1.-exp(-sink*.55));
 // Thin grey ice, cloudy in places, with old cracks; white only under snow.
 float grit=nn(w*.9)*.6+nn(w*5.)*.25+nn(w*17.)*.15,line_=min(abs(nn(w*.41+nn(w*1.1)*.3)-.5),abs(nn(w*.67+31.)-.5)*1.4);
 vec3 icy=mix(vec3(.13,.18,.20),vec3(.34,.40,.43),smoothstep(.3,.75,grit));
 icy=mix(icy,vec3(.50,.56,.60),smoothstep(.014,.0,line_)*.6);
 icy=mix(icy,vec3(.80,.84,.89),smoothstep(.9-laid*.75,1.1-laid*.75,grit+.12));
 diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.78,.86,.88),foam),icy,sheet);
 float body=max(max(1.-clear_,foam),sheet*.86);
 diffuseColor.rgb+=rim*.12;
`
// The mirror image, spread upward and downward by the waves as it is on real water.
const shine=taps=>`
 float facing=max(dot(up,toEye),0.),spread=sqrt(rough),F=.02+.72*pow(1.-min(1.,facing+spread*.8),5.);F*=1.-sheet*.35;F*=1.-foam*.8;
 vec3 image=vec3(0.);float inside=0.;
 if(seen>.004){
  vec2 along=normalize(toEye.xz+1e-5);float gap=spread*${(2.6/taps).toFixed(3)},total=0.;
  float level=log2(max(1.,pixels*max(gap*1.3,spread*2.*max(toEye.y,.06))));
  for(int i=0;i<${taps};i++){
   float k=float(i)-${((taps-1)/2).toFixed(1)},weight=exp(-k*k*${(9/taps/taps).toFixed(3)});
   vec3 r=reflect(-toEye,normalize(up+vec3(along.x,0.,along.y)*k*gap));r.y=abs(r.y)+.001;
   vec4 q=mirrorVP*vec4(lw+r*220.,1.);vec2 m=q.xy/q.w;
   vec2 rim_=smoothstep(vec2(0.),vec2(.03),m)*smoothstep(vec2(1.),vec2(.97),m);float ok=rim_.x*mix(rim_.y,1.,step(.5,m.y));
   image+=min(textureLod(mirror,clamp(m,.002,.998),level).rgb,vec3(6.))*weight;inside+=ok*weight;total+=weight;
  }
  image/=total;inside/=total;
 }
 // The sun or moon glitters only if the mirror image shows it, not from behind a mountain.
 float open_=0.;if(seen>.004){vec4 q=mirrorVP*vec4(sunward,0.);vec2 m=q.xy/q.w;
  open_=q.w>0.&&all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)))?smoothstep(disc*.5,disc*1.4,dot(textureLod(mirror,m,1.).rgb,vec3(.33))):1.;}
 vec3 bright=mix(reflectedLight.indirectSpecular,image*F,seen*inside)+min(reflectedLight.directSpecular,vec3(5.))*open_*seen*(1.-sheet*.3);
 float cover=1.-(1.-F)*(1.-body),edge=smoothstep(0.,.05+.05*sheet,depth);
 outgoingLight=(totalDiffuse*(1.-F)*body+bright)/max(cover,.02);
 // Ground the water has just left stays dark.
 float damp=smoothstep(-.3,.04,depth)*mix(.42,.12,rain);
 // Even at flat angles the water keeps some of its own colour, so a lake between snowfields stays a lake.
 float all_=mix(damp,cover,edge);
 outgoingLight=mix(vec3(.012,.011,.009)*(.4+totalDiffuse*3.),outgoingLight,edge*cover/max(all_,.001));
 diffuseColor.a=all_;
 #include <opaque_fragment>`

export function lakes(world,trail,{pathX,pathY},fine){
 const list=trail.lakes??[],group=world.scene
 if(!list.length)return
 const ripples=rippleTile(),time={value:0},gust={value:.6},black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true
 const image={value:black},matrix={value:new T.Matrix4()},pixels={value:300},disc={value:3}
 const waters=list.map(L=>{
  // A trek without the kit brings its own surface and says where it lies.
  const x=L.mesh?.position.x??pathX(L.t)+L.d,y=L.mesh?.position.y??pathY(L.t)-L.drop,z=L.mesh?.position.z??-L.t,mesh=L.mesh??group.children.find(o=>o.isMesh&&Math.abs(o.position.x-x)<1e-6&&Math.abs(o.position.z+L.t)<1e-6&&/^lake/.test(o.material.customProgramCacheKey?.()))
  if(!mesh)return
  const look=kinds[L.ice?'ice':L.gem?'gem':L.deep?'deep':L.flow?'flow':L.box?'box':'tarn'],reach=L.box?1:1.3,w=L.rd*2*reach,l=L.rt*2*reach
  const own={bed:{value:black},seen:{value:0},box:{value:new T.Vector4(x-w/2,z-l/2,w,l)},deep:{value:new T.Vector3(...look.deep)},shallow:{value:new T.Vector3(...look.shallow)},murk:{value:look.murk},frost:{value:look.frost},grain:{value:Math.max(1,Math.min(4.5,120/L.rt))}}
  const places=L.flow?{foot:(pathX(L.foot[0])+L.foot[1]).toFixed(2)+','+(-L.foot[0]).toFixed(2),clear:(pathX(L.t)+L.clear).toFixed(2),mid:pathX(L.t).toFixed(2)}:null
  const material=new T.MeshStandardMaterial({color:'#ffffff',roughness:.1,transparent:true})
  const taps=fine?5:3
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,own,{ripples:{value:ripples},mirror:image,mirrorVP:matrix,uT:time,uR:ringTime,rings:rippling,gust,rain:raining,laid:lying,pixels,disc,sunward:{value:sunDirection}})
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lw;').replace('#include <begin_vertex>','#include <begin_vertex>\nlw=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader=s.fragmentShader.replace('#include <common>',head).replace('#include <map_fragment>',paint(L,places))
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(pow(2.*rough+.00004,.25),.07,.75);')
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(up,0.)).xyz);')
    .replace('#include <opaque_fragment>',shine(taps))
  }
  material.customProgramCacheKey=()=>'water'+(L.flow?'flow':'')+taps
  if(world.own)world.own.splice(world.own.indexOf(mesh.material),1,material);mesh.material.dispose();mesh.material=material
  return {L,mesh,y,own,x,z,w,l,half:Math.max(w,l)/2}
 }).filter(Boolean)
 if(!waters.length)return
 const ground=[];group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&(o.geometry.attributes.wb||o.material.normalMapType===T.ObjectSpaceNormalMap))ground.push(o)})

 const around=[...group.children]
 // How deep the water is everywhere: the ground drawn once from straight above.
 function sound(renderer){
  // Some old phones cannot draw into fine colours.
  if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))target.texture.type=T.UnsignedByteType
  const level={value:0},probe=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,uniforms:{level},vertexShader:'varying float h;void main(){vec4 p=modelMatrix*vec4(position,1.);h=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying float h;uniform float level;void main(){float d=level-h;gl_FragColor=vec4(clamp((d+1.)/3.,0.,1.),clamp(d/24.,0.,1.),0.,1.);}'})
  const s=new T.Scene();for(const o of ground){const m=new T.Mesh(o.geometry,probe);m.matrixAutoUpdate=false;o.updateWorldMatrix(true,false);m.matrix.copy(o.matrixWorld);s.add(m)}
  const was=renderer.getRenderTarget(),colour=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();renderer.setClearColor(0xffffff,1)
  for(const q of waters){
   const n=v=>Math.min(1024,Math.max(128,Math.ceil(v/.3)))
   const map=new T.WebGLRenderTarget(n(q.w),n(q.l),{generateMipmaps:false}),eye=new T.OrthographicCamera(-q.w/2,q.w/2,q.l/2,-q.l/2,1,4000)
   eye.position.set(q.x,q.y+2000,q.z);eye.up.set(0,0,-1);eye.lookAt(q.x,q.y,q.z);level.value=q.y
   renderer.setRenderTarget(map);renderer.clear();renderer.render(s,eye);q.own.bed.value=map.texture;q.map=map
  }
  renderer.setRenderTarget(was);renderer.setClearColor(colour,alpha);probe.dispose()
 }

 const target=new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
 const eye=new T.PerspectiveCamera();eye.matrixAutoUpdate=false;eye.matrixWorldAutoUpdate=false;eye.layers.set(LAYER)
 const flip=new T.Matrix4().makeScale(-1,1,1),over=new T.Matrix4(),half=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),plane=new T.Plane(),clip=new T.Vector4(),q4=new T.Vector4()
 const size=new T.Vector2(),view=new T.Frustum(),vp=new T.Matrix4(),here=new T.Vector3(),ball=new T.Sphere(),thenPlace=new T.Vector3(1e9,0,0),thenTurn=new T.Quaternion(),nowTurn=new T.Quaternion(),spare=new T.Vector3()
 let sounded=false,marked=false,count=0,current=null,last=performance.now(),clock=0
 const middle=new T.Box3(),centre=new T.Vector3()
 // What the water can mirror: sky, mountains and ground, and near the shore also tents, signs and boulders.
 function mark(scene){
  marked=true
  for(const o of scene.children)if(o.isLight||o.renderOrder===10&&o.material?.side===T.BackSide)o.layers.enable(LAYER)
  for(const o of ground)o.layers.enable(LAYER)
  if(fine)for(const o of around){
   if(ground.includes(o)||waters.some(q=>q.mesh===o))continue
   const parts=o.children.some(c=>c.isGroup)?o.children.flatMap(c=>c.isGroup?c.children:[]):[o]
   for(const part of parts){
    if(/tussock|grass|fern|slab|edge/.test(part.name))continue
    middle.setFromObject(part);if(middle.isEmpty())continue;middle.getCenter(centre)
    if(waters.some(q=>Math.hypot(Math.max(0,Math.abs(centre.x-q.x)-q.w/2),Math.max(0,Math.abs(centre.z-q.z)-q.l/2))<45&&middle.max.y>q.y+.3))part.traverse(c=>c.layers.enable(LAYER))
   }
  }
 }
 const reach=140
 const gap=q=>Math.hypot(Math.max(0,Math.abs(here.x-q.x)-q.w/2),Math.max(0,Math.abs(here.z-q.z)-q.l/2))
 function reflect(renderer,scene,camera,q){
  over.makeScale(1,-1,1);over.elements[13]=2*q.y
  eye.matrixWorld.multiplyMatrices(over,camera.matrixWorld).multiply(flip);eye.matrixWorldInverse.copy(eye.matrixWorld).invert()
  eye.near=camera.near;eye.far=camera.far
  const e=eye.projectionMatrix.copy(camera.projectionMatrix).elements
  // A little wider than the picture, so waves near its border still find something to mirror.
  e[0]/=1.12;e[5]/=1.12
  matrix.value.copy(half).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
  // Cut away what lies under the water (oblique near plane, after Lengyel).
  plane.normal.set(0,1,0);plane.constant=-q.y-.02;plane.applyMatrix4(eye.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  q4.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
  clip.multiplyScalar(2/clip.dot(q4));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  const was=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
  image.value=black
  renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.render(scene,eye)
  renderer.setRenderTarget(was);renderer.shadowMap.autoUpdate=shadows
  image.value=target.texture
 }
 function step(renderer,scene,camera,air){
  if(!sounded){sounded=true;sound(renderer)}
  if(!marked)mark(scene)
  const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;clock=(clock+dt)%3600;time.value=clock
  gust.value+=((winds[air.w]??.6)-gust.value)*(1-Math.exp(-dt*.5));disc.value=air.night?.5:3
  camera.updateMatrixWorld();here.setFromMatrixPosition(camera.matrixWorld);view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  let best=null,least=reach
  for(const q of waters){
   ball.center.set(q.x,q.y,q.z);ball.radius=Math.hypot(q.w,q.l)/2
   const d=gap(q);q.away=d
   if(here.y>q.y+.05&&d<least&&view.intersectsSphere(ball)){best=q;least=d}
  }
  const cut=best!==current||here.distanceTo(thenPlace)>2.5||camera.getWorldQuaternion(nowTurn).angleTo(thenTurn)>.12
  if(best!==current){for(const q of waters)q.own.seen.value=0;current=best}
  if(!best)return
  best.own.seen.value=T.MathUtils.smoothstep(reach-best.away,0,30)
  renderer.getDrawingBufferSize(size)
  const wide=Math.round(fine?Math.min(960,size.x*.5):Math.min(560,size.x*.5)),high=Math.max(2,Math.round(wide*size.y/size.x))
  if(target.width!==wide||target.height!==high){target.setSize(wide,high);count=0}
  pixels.value=high*camera.projectionMatrix.elements[5]*.5
  // Every second picture is enough: the image is laid over the water from where it was taken.
  if(cut||count%2===0){reflect(renderer,scene,camera,best);thenPlace.copy(here);thenTurn.copy(nowTurn)}
  count++
 }
 // Shaders for the mirror are built with the others, before the first picture.
 step.prepare=(renderer,scene,camera)=>{
  if(!marked)mark(scene)
  const s=new T.Scene(),done=new Set(),was=renderer.getRenderTarget()
  scene.traverse(o=>{if(o.isMesh&&(o.layers.mask&1<<LAYER)&&!done.has(o.material)){done.add(o.material);const m=o.isInstancedMesh?o.clone():new T.Mesh(o.geometry,o.material);m.receiveShadow=o.receiveShadow;s.add(m)}})
  renderer.setRenderTarget(target);const ready=renderer.compileAsync(s,camera,scene);renderer.setRenderTarget(was);return ready
 }
 step.list=waters;step.image=target
 return step
}
