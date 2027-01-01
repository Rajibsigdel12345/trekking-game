// Heaped clouds with sunlit tops and shaded bases. They are marched through a noise volume once and painted into a map of
// the whole sky; from then on a frame only reads that map. When the light or the cover changes, a second map is painted a
// strip at a time and the two dissolve into each other.
// The map runs round the horizon in x; y is the square root of the height, so most of it lies low, where people look.
import * as T from 'three'

const quad='void main(){gl_Position=vec4(position.xy,0.,1.);}'
const hash=`vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
 float cells(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),q=o+h3(mod(i+o,n)+n)-f;d=min(d,dot(q,q));}return 1.-sqrt(d);}
 float smoothed(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float v=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1),w=mix(1.-f,f,o);v+=h3(mod(i+o,n)+n*3.).x*w.x*w.y*w.z;}return v;}`
// The painted light: r sun reaching the cloud, g light from the sky by height, a how much of the sky it hides.
const march=(steps,taps)=>`precision highp float;precision highp sampler3D;uniform sampler3D volume;uniform vec2 size;uniform vec3 sun;uniform float cover;layout(location=0) out vec4 paint;
 const float base=1.,top=2.05;
 float amount(vec3 p,bool fine){
  float h=(p.y-base)/(top-base);if(h<=0.||h>=1.)return 0.;
  vec4 big=texture(volume,vec3(p.xz*.045,.31)),n=texture(volume,p*vec3(.21,.27,.21)+vec3(0.,.13,0.));
  // Groups of clouds with open sky between them; the tallest stand where the group is thickest.
  float group=big.g*.62+texture(volume,vec3(p.zx*.021+.4,.77)).g*.38,here=smoothstep(.79-cover*.60,.99-cover*.52,group+.10*big.r+.12);
  if(here<=0.)return 0.;
  float tall=mix(.34,1.,here),shape=smoothstep(0.,.10,h)*smoothstep(tall,tall*.45,h);
  float d=(n.r*.72+n.b*.28)*shape-(1.-here*.86)*.62+max(0.,cover-.5)*.16;
  if(d<=0.)return 0.;
  if(fine){vec4 e=texture(volume,p*.93+.2);d-=(1.-(e.b*.6+e.a*.4))*.30*(1.-smoothstep(.10,.55,d))*mix(.6,1.,h);}
  return clamp(d*3.4,0.,1.);
 }
 void main(){
  vec2 uv=gl_FragCoord.xy/size;float turn=uv.x*6.2831853,up=uv.y*uv.y;vec3 v=vec3(sin(turn)*sqrt(1.-up*up),up,cos(turn)*sqrt(1.-up*up));
  // The layer bends down to the horizon as it does over a round earth.
  float slope=v.y+.055,near=base/slope,far=top/slope;vec3 at=vec3(v.x,slope,v.z);
  float n=float(${steps}),dt=(far-near)/n,len=min(dt,.16+dt*.25),through=1.,light=0.,ambient=0.,seen=0.;
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.7;
  for(int i=0;i<${steps};i++){
   vec3 p=at*(near+dt*(float(i)+jitter));float d=amount(p,true);
   if(d<=.002)continue;
   float shade=0.,reach=.055;for(int k=0;k<${taps};k++){shade+=amount(p+sun*reach,k<2)*reach;reach*=1.75;}
   float h=(p.y-base)/(top-base),beam=max(exp(-shade*15.),exp(-shade*3.6)*.42),powder=1.-.55*exp(-d*7.);
   float a=1.-exp(-d*len*13.),w=through*a;light+=w*beam*powder;ambient+=w*(.36+.64*h);seen+=w;through*=1.-a;if(through<.02)break;
  }
  seen=max(seen,1e-4);paint=vec4(light/seen,ambient/seen,0.,clamp((1.-through)*1.02,0.,1.));
 }`
// The march is dithered; one smoothing of the finished map takes the pattern out. Light counts by how much cloud holds it.
const calm=`precision highp float;uniform sampler2D raw;layout(location=0) out vec4 paint;
 void main(){ivec2 at=ivec2(gl_FragCoord.xy),n=textureSize(raw,0);vec4 sum=vec4(0.);float all=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){float w=(3.-abs(float(x)))*(3.-abs(float(y)));vec4 q=texelFetch(raw,ivec2((at.x+x+n.x)%n.x,clamp(at.y+y,0,n.y-1)),0);sum+=vec4(q.rgb*(q.a+.002),q.a)*w;all+=w;}
  paint=vec4(sum.rgb/(sum.a+.002*all),sum.a/all);}`
let volume
function grow(renderer){
 if(volume)return volume
 const n=64,t=new T.WebGL3DRenderTarget(n,n,n,{depthBuffer:false});Object.assign(t.texture,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,wrapR:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
 const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{layer:{value:0}},vertexShader:'in vec3 position;'+quad,
  fragmentShader:`precision highp float;uniform float layer;out vec4 paint;${hash}
  void main(){vec3 p=vec3(gl_FragCoord.xy/64.,layer);
   float w4=cells(p,4.),w8=cells(p,8.),w16=cells(p,16.),s=smoothed(p,4.)*.53+smoothed(p,8.)*.27+smoothed(p,16.)*.13+smoothed(p,32.)*.07;
   float billow=w4*.62+w8*.26+w16*.12;paint=vec4(clamp((s-(1.-billow)*.55)/(1.-(1.-billow)*.55)*.75+billow*.42,0.,1.),smoothed(p,4.)*.6+smoothed(p,8.)*.4,w8*.65+w16*.35,w16);}`})
 paint(renderer,m,()=>{for(let i=0;i<n;i++){m.uniforms.layer.value=(i+.5)/n;renderer.setRenderTarget(t,i);renderer.render(stage,eye)}})
 m.dispose();return volume=t.texture
}
const eye=new T.OrthographicCamera(-1,1,1,-1,0,1),sheet=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene();sheet.frustumCulled=false;stage.add(sheet)
function paint(renderer,material,work){
 const was=renderer.getRenderTarget(),clear=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate;sheet.material=material;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false
 work();renderer.setRenderTarget(was);renderer.autoClear=clear;renderer.shadowMap.autoUpdate=shadows
}
export function cloudscape(renderer,scale=1){
 const fine=scale>=.8,w=fine?scale>=1?4096:3072:2048,h=fine?scale>=1?768:640:448,strips=fine?32:32
 const [raw,...maps]=[0,1,2].map(()=>{const t=new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});t.texture.wrapS=T.RepeatWrapping;return t})
 const uniforms={skyA:{value:maps[0].texture},skyB:{value:maps[1].texture},skyMix:{value:0}}
 const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{volume:{value:null},size:{value:new T.Vector2(w,h)},sun:{value:new T.Vector3()},cover:{value:0}},vertexShader:'in vec3 position;'+quad,fragmentShader:march(fine?30:20,fine?4:3)})
 const smooth=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{raw:{value:raw.texture}},vertexShader:'in vec3 position;'+quad,fragmentShader:calm})
 let shown=0,wanted=null,done=0,calmed=0,blend=0
 const strip=(target,i)=>{const x=Math.round(w*i/strips);target.scissorTest=true;target.scissor.set(x,0,Math.round(w*(i+1)/strips)-x,h);renderer.setRenderTarget(target);renderer.render(stage,eye);target.scissorTest=false}
 const aim=q=>{m.uniforms.volume.value=grow(renderer);m.uniforms.sun.value.copy(q.sun);m.uniforms.cover.value=q.cover}
 return {uniforms,
  // The first sky is painted at once, later ones while the old one is still shown.
  show(cover,sun){
   const q={cover:Math.min(1,cover),sun:sun.clone().normalize()}
   if(!wanted){wanted=q;aim(q);paint(renderer,m,()=>{for(let i=0;i<strips;i++)strip(raw,i)});paint(renderer,smooth,()=>{for(let i=0;i<strips;i++)strip(maps[0],i)});done=calmed=strips;blend=1;return}
   if(q.cover===wanted.cover&&q.sun.distanceTo(wanted.sun)<.02)return
   // A change in the middle of a change starts from what is seen most.
   if(calmed>=strips&&blend<1&&blend>.5){shown=1-shown;blend=1;uniforms.skyMix.value=shown}
   wanted=q;done=calmed=0;blend=0;uniforms.skyMix.value=shown
  },
  step(dt){
   if(!wanted)return
   if(done<strips){aim(wanted);paint(renderer,m,()=>{for(let k=0;k<2&&done<strips;k++)strip(raw,done++)});return}
   if(calmed<strips){paint(renderer,smooth,()=>{for(let k=0;k<4&&calmed<strips;k++)strip(maps[1-shown],calmed++)});return}
   if(blend<1){blend=Math.min(1,blend+dt/2.6);const k=blend*blend*(3-2*blend);uniforms.skyMix.value=shown?1-k:k;if(blend===1)shown=1-shown}
  }
 }
}
