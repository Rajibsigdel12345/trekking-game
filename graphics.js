import * as T from 'three'
import {sunDirection} from './kit-sky.js'
import {setWet} from './kit-models.js'
import {WET,view,flowOn} from './stream.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Film look, shared by every preset: the kit's ACES curve, then the grading. Light in the middle tones and depth in the
// darks, clean shade instead of violet, green leaves instead of olive ones, and warmth where the sun falls.
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`
vec3 CustomToneMapping( vec3 color ) {
 vec3 g=pow(ACESFilmicToneMapping(color),vec3(.4545));
 float l=dot(g,vec3(.2126,.7152,.0722));
 // Open shade is blue, but not as blue as a clear sky. Strong blue is sky or water and stays.
 float cool=max(0.,g.b-max(g.r,g.g));
 // Only the night is exposed longer than one (kit-sky.js): there blue belongs.
 float night=smoothstep(1.02,1.1,toneMappingExposure);
 cool*=(1.-smoothstep(.25,.6,l))*(1.-smoothstep(.15,.3,cool))*(1.-night);
 g=mix(vec3(l),g,1.05-min(.74,cool*6.));
 // The curve turns deep blue into lilac: back to the blue of a mountain sky.
 float azure=max(0.,g.b-max(g.r,g.g));g.r-=azure*.34;g.g+=azure*.05;
 // Violet is what weak red and blue have in common above green. Real flowers and flags are stronger and stay.
 float violet=max(0.,min(g.r,g.b)-g.g);violet*=1.-smoothstep(.1,.24,violet);g.g+=violet*.8;g.b-=violet*.25;
 g=pow(clamp(g,0.,1.),vec3(.83));g=mix(g,g*g*(3.-2.*g),.4);
 l=dot(g,vec3(.2126,.7152,.0722));
 // Weak colours gain more than strong ones.
 float much=max(g.r,max(g.g,g.b))-min(g.r,min(g.g,g.b));
 g=mix(vec3(l),g,1.+.27*(1.-smoothstep(.05,.55,much))*(1.-min(1.,cool*9.)));
 g*=mix(vec3(1.),vec3(.945,1.025,.92),smoothstep(0.,.1,g.g-max(g.b,g.r*.95)));
 g*=mix(vec3(.985,1.,1.015),vec3(1.022,1.004,.972),smoothstep(.15,.7,l)*(1.-.75*smoothstep(.72,.95,l)));
 g*=mix(vec3(1.),vec3(.95,.99,1.05),night);
 return pow(clamp(g,0.,1.),vec3(2.2));
}`)

// Tileable 3D value noise. Hardware trilinear filtering interpolates the lattice.
function noiseVolume(){
  const data=new Uint8Array(32**3)
  let seed=9127
  for(let i=0;i<data.length;i++){
    seed=seed*16807%2147483647
    data[i]=seed%256
  }
  const volume=new T.Data3DTexture(data,32,32,32)
  volume.format=T.RedFormat
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping
  volume.magFilter=volume.minFilter=T.LinearFilter
  volume.needsUpdate=true
  return volume
}

const vertexShader=`
varying vec2 coord;
void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }
`
function screen(uniforms,fragmentShader){
  return new FullScreenQuad(new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false
  }))
}

// Shared by the passes: where a pixel is in the world, and where it was a frame ago.
const movers=8
const common=`
varying vec2 coord;
uniform mat3 rays;
uniform vec3 eye;
uniform vec2 span;
uniform mat4 previousVP;
uniform mat4 moverNow[${movers}], moverThen[${movers}];
uniform vec3 moverMid[${movers}], moverHalf[${movers}];
float metres(float z){return span.x*span.y/(span.y-(span.y-span.x)*z);}
vec3 toward(vec2 uv){return rays*vec3(uv*2.-1.,1.);}
// Walkers, dogs and rides carry their own movement.
vec2 before(vec3 w){
  vec4 r=previousVP*vec4(w,1.);bool found=false;
  if(dot(w-eye,w-eye)<400.)for(int i=0;i<${movers};i++){
    vec3 l=(moverNow[i]*vec4(w,1.)).xyz,h=abs(l-moverMid[i])-moverHalf[i]*vec2(mix(.5,1.,smoothstep(.05,.7,l.y)),1.).xyx;
    if(!found&&max(h.x,max(h.y,h.z))<0.){r=moverThen[i]*vec4(l,1.);found=true;}
  }
  return r.xy/max(.001,r.w)*.5+.5;
}
float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`

// Half size: contact shade, drifting mist and sunlit air.
const airShader=common+`
uniform sampler2D depthMap;
uniform highp sampler2DShadow shade;
uniform highp sampler3D field;
uniform mat4 shadeVP;
uniform vec2 texel;
uniform float seconds, mist, turnNoise, aspect, shaded;
uniform int samplesFog;
vec3 spot(vec2 uv){return toward(uv)*metres(texture2D(depthMap,uv).r);}
void main(){
  float d=metres(texture2D(depthMap,coord).r);
  vec3 v=toward(coord)*d,ray=normalize(v);
  float grain=fract(dither(gl_FragCoord.xy)+turnNoise),open=1.;
  if(d<380.){
    vec2 e=texel*2.;
    vec3 r=spot(coord+vec2(e.x,0.))-v,l=v-spot(coord-vec2(e.x,0.)),u=spot(coord+vec2(0.,e.y))-v,b=v-spot(coord-vec2(0.,e.y));
    vec3 n=normalize(cross(dot(r,r)<dot(l,l)?r:l,dot(u,u)<dot(b,b)?u:b));
    // Small creases close by, whole walls and trees far away.
    float R=clamp(d*.075,.3,4.),reach=min(R/d/length(rays[1])*.5,.14),turn=grain*6.2831853,sum=0.;
    for(int i=0;i<7;i++){
      float k=(float(i)+fract(grain*7.31))/7.,a=turn+float(i)*2.3999632;
      vec3 q=spot(coord+vec2(cos(a)/aspect,sin(a))*max(k*reach,texel.y*2.))-v;
      float dd=dot(q,q);
      sum+=max(0.,dot(q,n)-.02*R-.0008*d)/(dd+.03*R*R)*max(0.,1.-dd/(R*R));
    }
    open=max(0.,1.-sum*R*.36)*(1.-smoothstep(200.,380.,d))+smoothstep(200.,380.,d);
  }
  float far=min(length(v),270.),fog=0.;
  if(mist>0.){
    float stepSize=far/float(samplesFog);
    for(int i=0;i<16;i++){
      if(i>=samplesFog)break;
      vec3 point=eye+ray*(float(i)+grain)*stepSize;
      vec3 uvw=(point+vec3(seconds*.55,0.,seconds*.17))/vec3(640.,300.,640.);
      float density=texture(field,uvw).r*.73+texture(field,uvw*2.67).r*.27;
      fog+=smoothstep(.28,.8,density)*exp(-max(0.,point.y-eye.y)*.04);
    }
    fog=1.-exp(-mist*stepSize*fog);
  }
  // Metres of sunlit air in front of the pixel, dark where a tree or wall blocks the sun.
  float reach=min(length(v),72.),lit=0.;
  if(shaded>0.)for(int i=0;i<9;i++){
    vec4 q=shadeVP*vec4(eye+ray*reach*(float(i)+grain)/9.,1.);
    vec3 c=q.xyz/q.w;
    lit+=any(greaterThan(abs(c-.5),vec3(.495)))?1.:texture(shade,vec3(c.xy,c.z-.0025));
  }else lit=9.;
  gl_FragColor=vec4(open,fog,lit*reach/9.,min(d,60000.));
}`

// The picture before any water, with its distances, for the water to look into.
const underShader=common+`
uniform sampler2D source, depthMap;
void main(){ivec2 at=ivec2(gl_FragCoord.xy);gl_FragColor=vec4(min(texelFetch(source,at,0).rgb,vec3(60.)),metres(texelFetch(depthMap,at,0).r));}`

// Picture with its air. Alpha keeps the distance for the passes that follow.
const composeShader=common+`
uniform sampler2D source, depthMap, air;
uniform highp sampler3D field;
uniform vec2 airSize;
uniform vec3 haze, sunward, sunlight, sunAt;
uniform float seconds, daylight, beams, drift, murk;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy);
  vec3 col=texelFetch(source,at,0).rgb;
  if(any(isnan(col))||any(isinf(col)))col=vec3(0.);
  float d=metres(texelFetch(depthMap,at,0).r);
  vec2 p=coord*airSize;ivec2 b=ivec2(floor(p)),top=ivec2(airSize)-1;
  vec4 sum=vec4(0.);float total=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 o=b+ivec2(x,y);vec2 off=vec2(o)+.5-p;
    vec4 s=texelFetch(air,clamp(o,ivec2(0),top),0);
    float w=exp(-dot(off,off)*.55)/(.01+abs(s.a-d)/d);sum+=s*w;total+=w;
  }
  sum/=total;
  vec3 v=toward(coord),ray=normalize(v),world=eye+v*d;
  bool sky=d>span.y*.97;
  float light=dot(col,vec3(.3,.6,.1));
  if(!sky){
    // Creases lose sky light first; strong sunlight still reaches them.
    // and haze in front of them hides it.
    float open=mix(1.,mix(sum.r,1.,min(.45,light*.22)),exp(-murk*d*1.6));
    col*=mix(vec3(open),vec3(1.),vec3(.08,.03,0.)*(1.-open));
    // Shadows of clouds crossing the far slopes.
    float cloud=texture(field,vec3((world.xz+sunward.xz/max(.2,sunward.y)*(900.-world.y)+vec2(seconds*7.,seconds*3.))/vec2(5200.),.31)).r;
    col*=1.-drift*smoothstep(.5,.72,cloud)*smoothstep(60.,320.,d);
  }
  float mu=max(0.,dot(ray,sunward));
  // A hill close by that stands before the sun takes the glow with it; far mountains keep the haze in front of them.
  float seen=1.;
  if(mu>.72&&sunAt.z>0.){
    seen=0.;vec2 size=vec2(textureSize(depthMap,0));
    for(int i=0;i<8;i++){float a=float(i)*2.4;vec2 q=clamp(sunAt.xy+vec2(cos(a),sin(a)*1.6)*.012*sqrt(float(i)),.002,.998);seen+=smoothstep(140.,1500.,metres(texelFetch(depthMap,ivec2(q*size),0).r));}
    seen=mix(1.,mix(seen/8.,1.,.12),smoothstep(.72,.93,mu));
  }
  col=mix(col,haze+pow(mu,14.)*vec3(1.,.75,.4)*.4*daylight*seen,sum.g);
  col+=sunlight*beams*sum.b*(.045+.16*mu*mu*mu*mix(.6,1.,seen)+.5*pow(mu,18.)*seen);
  gl_FragColor=vec4(col,min(d,60000.));
}`

// Gather many slightly shifted frames into one clean picture at full size.
const resolveShader=common+`
uniform sampler2D frame, past;
uniform vec2 inSize, outSize, jitter;
uniform float fresh,debug;
vec3 pack(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 unpack(vec3 c){return c/max(.002,1.-max(c.r,max(c.g,c.b)));}
vec3 toY(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 toRGB(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
void main(){
  vec2 q=coord*inSize+jitter,mid=floor(q)+.5;ivec2 at=ivec2(mid),top=ivec2(inSize)-1;
  vec3 sum=vec3(0.),mean=vec3(0.),square=vec3(0.),low=vec3(9.),high=vec3(-9.);
  float total=0.,near=1e6,trust=0.;vec2 nearAt=coord;
  float ratio=outSize.x/inSize.x,tight=fresh>.5?.6:1.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec4 s=texelFetch(frame,clamp(at+ivec2(x,y),ivec2(0),top),0);
    vec3 c=toY(pack(s.rgb));
    vec2 o=(mid+vec2(x,y)-q)*ratio;
    float w=exp(-dot(o,o)*tight);
    sum+=c*w;total+=w;trust=max(trust,w);
    mean+=c;square+=c*c;
    if(x==0||y==0){low=min(low,c);high=max(high,c);}
    if(s.a<near){near=s.a;nearAt=(mid+vec2(x,y)-jitter)/inSize;}
  }
  vec3 now=sum/max(total,1e-4);
  mean/=9.;vec3 spread=sqrt(max(square/9.-mean*mean,0.));
  // Edges belong to whatever is in front.
  vec2 then=coord+(before(eye+toward(nearAt)*near)-nearAt);
  float speed=length((then-coord)*outSize);
  vec3 old=now;float keep=0.;
  if(fresh<.5&&all(greaterThan(then,vec2(0.)))&&all(lessThan(then,vec2(1.)))){
    // Sharp sampling of the last picture.
    vec2 px=then*outSize,c1=floor(px-.5)+.5,f=px-c1,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
    vec2 a=(c1-1.)/outSize,b=(c1+w2/w12)/outSize,c=(c1+2.)/outSize;
    vec4 h=vec4(texture2D(past,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(past,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture2D(past,b).rgb,1.)*w12.x*w12.y+vec4(texture2D(past,vec2(c.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(past,vec2(b.x,c.y)).rgb,1.)*w12.x*w3.y;
    old=toY(pack(max(h.rgb/h.a,0.)));
    float slack=mix(1.35,.85,smoothstep(.5,12.,speed));
    vec3 lo=max(low,mean-spread*slack),hi=min(high,mean+spread*slack);
    lo=min(lo,now);hi=max(hi,now);
    // Pull stale colours toward the middle of what is there now.
    vec3 centre=(lo+hi)*.5,half_=(hi-lo)*.5+1e-4,off=(old-centre)/half_;
    old=centre+(old-centre)/max(1.,max(abs(off.x),max(abs(off.y),abs(off.z))));
    keep=1.-mix(.035,.13,trust)*mix(1.,1.9,smoothstep(1.,24.,speed));
  }
  vec3 col=unpack(clamp(toRGB(mix(now,old,keep)),0.,.998));
  if(debug>.5)col=debug>1.5?vec3(1.-keep)*2.:vec3(abs(then-coord)*outSize*.1,0.);
  gl_FragColor=vec4(col,1.);
}`

// Separable blur in linear HDR. Only the bright part of the input feeds the glow.
const glowShader=`
varying vec2 coord;
uniform sampler2D inputMap;
uniform vec2 axis;
uniform bool extract;
void main(){
  vec3 sum=vec3(0.);
  float total=0.;
  for(int i=-6;i<=6;i++){
    float f=float(i),w=exp(-f*f*.09);
    vec3 c=texture2D(inputMap,coord+axis*f).rgb;
    // Discard non-finite highlights before they spread across both blur passes.
    if(any(isnan(c)) || any(isinf(c)))continue;
    if(extract)c*=smoothstep(1.1,2.2,max(c.r,max(c.g,c.b)));
    sum+=w*clamp(c,0.,4.);
    total+=w;
  }
  gl_FragColor=vec4(sum/max(total,.001)*(extract?.25:1.),1.);
}`

const finalShader=common+`
uniform sampler2D source, frame, glow, halo;
uniform vec2 outSize;
uniform float shutter, seconds, aspect, flash;
void main(){
  vec3 col=texture2D(source,coord).rgb;
  vec2 e=1./outSize;
  // A little crispness back after gathering frames.
  vec3 round_=(texture2D(source,coord+vec2(e.x,0.)).rgb+texture2D(source,coord-vec2(e.x,0.)).rgb+texture2D(source,coord+vec2(0.,e.y)).rgb+texture2D(source,coord-vec2(0.,e.y)).rgb)*.25;
  col=max(col+clamp(col-round_,-.12*(col+.05),.12*(col+.05))*.75,0.);
  if(shutter>0.){
    float d=texture2D(frame,coord).a;
    vec2 motion=(before(eye+toward(coord)*d)-coord)*shutter;
    motion*=min(1.,.013/max(.00001,length(motion)));
    if(dot(motion,motion)>.00000015){
      float count=1.,j=dither(gl_FragCoord.xy)-.5;
      for(int i=1;i<=5;i++){
        vec2 q=coord+motion*(float(i)+j)*.2;
        float weight=1.-smoothstep(.08,.35,abs(texture2D(frame,q).a-d)/d);
        col+=texture2D(source,q).rgb*weight;
        count+=weight;
      }
      col/=count;
    }
  }
  col+=texture2D(glow,coord).rgb*.95+texture2D(halo,coord).rgb*.55;
  // Lens falloff and fine grain.
  vec2 r=(coord-.5)*vec2(mix(1.,aspect,.5),1.);
  col*=1.-.17*smoothstep(.12,.95,dot(r,r)*1.6);
  // Lightning behind the clouds.
  col*=1.+flash*vec3(.8,.9,1.1);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float n=fract(sin(dot(gl_FragCoord.xy+fract(seconds)*61.7,vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor.rgb+=n*mix(.022,.008,dot(gl_FragColor.rgb,vec3(.33)));
}`

const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}

export function graphics(renderer,scene,camera){
  renderer.toneMapping=T.CustomToneMapping
  renderer.toneMappingExposure=1.03
  renderer.shadowMap.type=T.PCFShadowMap
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const half={type:T.HalfFloatType,depthBuffer:false}
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const airMap=new T.WebGLRenderTarget(1,1,{...half,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),mixed=new T.WebGLRenderTarget(1,1,half),under=new T.WebGLRenderTarget(1,1,{...half,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const history=[new T.WebGLRenderTarget(1,1,half),new T.WebGLRenderTarget(1,1,half)]
  const a=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,depthBuffer:false})
  const b=a.clone(),a2=a.clone(),b2=a.clone()
  const blur={inputMap:{value:null},axis:{value:new T.Vector2()},extract:{value:true}}
  const glow=screen(blur,glowShader)
  const list=make=>({value:Array.from({length:movers},make)})
  const u={
    rays:{value:new T.Matrix3()},eye:{value:new T.Vector3()},span:{value:new T.Vector2()},previousVP:{value:new T.Matrix4()},
    moverNow:list(()=>new T.Matrix4()),moverThen:list(()=>new T.Matrix4()),moverMid:list(()=>new T.Vector3()),moverHalf:list(()=>new T.Vector3()),
    depthMap:{value:target.depthTexture},shade:{value:null},shadeVP:{value:new T.Matrix4()},shaded:{value:0},field:{value:noiseVolume()},
    texel:{value:new T.Vector2()},airSize:{value:new T.Vector2()},inSize:{value:new T.Vector2()},outSize:{value:new T.Vector2()},jitter:{value:new T.Vector2()},
    debug:{value:0},flash:{value:0},seconds:{value:0},mist:{value:0},turnNoise:{value:0},aspect:{value:1},shutter:{value:0},fresh:{value:1},beams:{value:0},murk:{value:0},drift:{value:0},
    daylight:{value:1},haze:{value:scene.fog.color},sunward:{value:sunDirection},sunAt:{value:new T.Vector3()},sunlight:{value:new T.Color(1,.75,.4)},samplesFog:{value:8},
    source:{value:target.texture},air:{value:airMap.texture},frame:{value:mixed.texture},past:{value:null},glow:{value:b.texture},halo:{value:b2.texture}
  }
  const airPass=screen(u,airShader),compose=screen(u,composeShader),dry=screen(u,underShader)
  const resolve=screen(u,resolveShader),output=screen({...u,source:{value:null}},finalShader)
  const vp=new T.Matrix4(),frameNow=new T.Matrix4(),size=new T.Vector2(),lens=new T.Matrix4(),place=new T.Vector3(),was=Array.from({length:movers},()=>new T.Matrix4()),known=new Array(movers).fill(null)
  const right=new T.Vector3(),up=new T.Vector3(),ahead=new T.Vector3()
  let last=0,count=0,turn=0,fov=0,share=0,asked=0,slow=0,quick=0,then=0,ceiling=1
  // Rain and snow go on last, in front of the finished picture.
  const front=new T.Scene();scene.userData.front=front
  const depthOut={value:null},depthOn={value:0},frontSize={value:new T.Vector2()};Object.assign(front.userData,{depthMap:depthOut,depthOn,size:frontSize})
  const weatherPass=()=>{if(!front.children.some(o=>o.visible))return;const auto=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.render(front,camera);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows}
  // Draw fewer pixels when frames come late, more again when there is time to spare.
  function pace(pixels){
    const now=performance.now(),dt=now-then;then=now
    // A photo is drawn with every point, however long that takes.
    if(draw.fine){share=1;asked=0;return}
    if(asked!==pixels){asked=pixels;share=T.MathUtils.clamp(Math.sqrt(1.3e6/pixels),.66,1);ceiling=1;slow=quick=0}
    if(dt>120||document.hidden)return
    slow=slow*.97+(dt>23?.03:0);quick=quick*.985+(dt<17.6?.015:0)
    if(slow>.62&&share>.6){ceiling=share-.01;share=Math.max(.6,share-.09);slow=0;quick=0}
    else if(quick>.93&&share<ceiling){share=Math.min(ceiling,share+.05);slow=0;quick=0}
  }
  scene.userData.debug=u.debug
  const draw=(air,time,paused,allowBlur)=>{
    setWet(air.w===4||air.w===5)
    scene.userData.lakes?.(renderer,scene,camera,air)
    const scale=renderer.getPixelRatio()
    const high=hdr&&scale>=1
    renderer.getDrawingBufferSize(size);frontSize.value.copy(size)
    const water=!!scene.userData.water&&flowOn(scene,camera,high)
    if(!high){
      // Without the extra pass water shows its own colour and mirrors the sky only.
      view.on.value=0;if(water)camera.layers.enable(WET)
      last=0;count=0;depthOn.value=0
      renderer.render(scene,camera);camera.layers.disable(WET);weatherPass()
      return
    }
    pace(size.x*size.y)
    const iw=Math.max(2,Math.round(size.x*share/2)*2),ih=Math.max(2,Math.round(size.y*share/2)*2),w=Math.ceil(size.x/4),h=Math.ceil(size.y/4)
    if(target.width!==iw||target.height!==ih){target.setSize(iw,ih);mixed.setSize(iw,ih);under.setSize(iw,ih);airMap.setSize(iw/2,ih/2)}
    if(history[0].width!==size.x||history[0].height!==size.y){for(const t of history)t.setSize(size.x,size.y);a.setSize(w,h);b.setSize(w,h);a2.setSize(Math.ceil(w/4),Math.ceil(h/4));b2.setSize(Math.ceil(w/4),Math.ceil(h/4));count=0}
    camera.updateMatrixWorld()
    camera.matrixWorld.extractBasis(right,up,ahead);u.eye.value.setFromMatrixPosition(camera.matrixWorld)
    // A cut to a new view starts afresh.
    if(place.distanceTo(u.eye.value)>3||Math.abs(fov-camera.fov)>6)count=0
    place.copy(u.eye.value);fov=camera.fov
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const ty=1/camera.projectionMatrix.elements[5],tx=1/camera.projectionMatrix.elements[0]
    u.rays.value.set(right.x*tx,up.x*ty,-ahead.x,right.y*tx,up.y*ty,-ahead.y,right.z*tx,up.z*ty,-ahead.z)
    u.span.value.set(camera.near,camera.far);u.aspect.value=size.x/size.y
    if(!count)u.previousVP.value.copy(vp)
    const moving=scene.userData.movers?.()??[]
    for(let i=0;i<movers;i++){
      const m=moving[i]
      m?.object.updateWorldMatrix(true,false)
      if(!m){u.moverHalf.value[i].set(-1,-1,-1);known[i]=null;continue}
      frameNow.copy(m.object.matrixWorld);if(m.offset)frameNow.multiply(m.offset)
      if(known[i]!==m.object)was[i].copy(frameNow)
      u.moverNow.value[i].copy(frameNow).invert();u.moverThen.value[i].multiplyMatrices(u.previousVP.value,was[i])
      u.moverMid.value[i].copy(m.mid);u.moverHalf.value[i].copy(m.half);was[i].copy(frameNow);known[i]=m.object
    }
    // Shift the picture by part of a pixel each frame.
    const n=turn=(turn+1)%24,jx=halton(n+1,2)-.5,jy=halton(n+1,3)-.5
    lens.copy(camera.projectionMatrix);camera.projectionMatrix.elements[8]-=2*jx/iw;camera.projectionMatrix.elements[9]-=2*jy/ih
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    if(water){
      renderer.setRenderTarget(under);dry.render(renderer)
      view.under.value=under.texture;view.on.value=1;view.size.value.set(iw,ih);view.turn.value=(n*.61803399)%1
      const auto=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate,sky=scene.background
      renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;scene.background=null;camera.layers.set(WET)
      renderer.setRenderTarget(target);renderer.render(scene,camera)
      camera.layers.set(0);scene.background=sky;renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows
    }
    camera.projectionMatrix.copy(lens)
    const sun=scene.children.find(o=>o.isDirectionalLight),shadow=sun?.shadow,lit=renderer.shadowMap.enabled&&shadow?.map?.depthTexture
    {const q=u.sunAt.value.copy(sunDirection).transformDirection(camera.matrixWorldInverse),front=q.z<-.05;q.applyMatrix4(camera.projectionMatrix);q.set(q.x*.5+.5,q.y*.5+.5,front?1:0)}
    u.shaded.value=lit?1:0;if(lit){u.shade.value=shadow.map.depthTexture;u.shadeVP.value.copy(shadow.matrix)}
    if(sun)u.sunlight.value.copy(sun.color).multiplyScalar(sun.intensity)
    const clear=!!scene.userData.clearAir,gloom=[0,.3,1,.25,1,1,1,1][air.w]??0,density=scene.fog.density+(scene.fog.woods??0)
    u.beams.value=density?(air.night?.0016:.0021*(1+.55*T.MathUtils.smoothstep(.75-sunDirection.y,0,.55)))*(1+Math.min(2,density*260)):0
    u.drift.value=air.night?0:.34*(1-gloom)+.1
    u.seconds.value=time;u.murk.value=density
    const bolt=scene.userData.flash??0;u.flash.value=bolt*bolt*(.6+.4*Math.sin(bolt*17))
    u.mist.value=clear&&density<.005?0:density*.92
    u.daylight.value=air.night?.16:1
    u.samplesFog.value=scale>1?12:8
    u.turnNoise.value=(n*.61803399)%1
    u.texel.value.set(1/iw,1/ih);u.airSize.value.set(iw/2,ih/2);u.inSize.value.set(iw,ih);u.outSize.value.copy(size);u.jitter.value.set(jx,jy)
    u.fresh.value=count?0:1
    renderer.setRenderTarget(airMap);airPass.render(renderer)
    renderer.setRenderTarget(mixed);compose.render(renderer)
    u.past.value=history[1].texture
    renderer.setRenderTarget(history[0]);resolve.render(renderer)
    const picture=history[0].texture;history.reverse()
    const soften=(from,to,mid,x,y,first)=>{
      renderer.setRenderTarget(mid);blur.inputMap.value=from;blur.extract.value=first;blur.axis.value.set(1/x,0);glow.render(renderer)
      renderer.setRenderTarget(to);blur.inputMap.value=mid.texture;blur.extract.value=false;blur.axis.value.set(0,1/y);glow.render(renderer)
    }
    soften(picture,b,a,w,h,true);soften(b.texture,b2,a2,a2.width,a2.height,false)
    renderer.setRenderTarget(null)
    const elapsed=time-last
    u.shutter.value=allowBlur&&!paused&&last&&elapsed>0&&elapsed<.15?Math.min(.45,.009/elapsed):0
    output.material.uniforms.source.value=picture
    output.render(renderer)
    depthOut.value=mixed.texture;depthOn.value=1;weatherPass()
    u.previousVP.value.copy(vp)
    last=time;count++
  }
  // Every sort of shader is asked for once: a material on a thousand stones needs building one time only.
  const kinds=new Map();let light=''
  const order=()=>{
    let now=String(scene.environment?.mapping)+renderer.shadowMap.enabled
    scene.traverseVisible(o=>{if(o.isLight)now+=o.type+o.castShadow})
    if(now!==light){light=now;kinds.clear()}
    const stamps=new Map(),fresh=o=>{
      const g=o.geometry?.attributes??{},how=[o.isInstancedMesh,!!o.instanceColor,o.isSkinnedMesh,o.receiveShadow,g.color?.itemSize,Object.keys(g)].join()
      let wanted=false
      for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){
        if(!stamps.has(m))stamps.set(m,m.version+m.customProgramCacheKey())
        let known=kinds.get(m);if(known?.stamp!==stamps.get(m))kinds.set(m,known={stamp:stamps.get(m),set:new Set()})
        if(!known.set.has(how)){known.set.add(how);wanted=true}
      }
      return wanted
    }
    renderer.compile({traverseVisible(){},traverse(see){scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&fresh(o))see(o)})}},camera,scene)
  }
  // Call this as soon as the light is set: the browser then builds shaders while the rest of the trek is put together.
  draw.early=()=>{renderer.setRenderTarget(hdr&&renderer.getPixelRatio()>=1?target:null);order();renderer.setRenderTarget(null)}
  // While shaders are being built, ask the finished ones for their inputs and hand textures to the graphics card.
  // Otherwise the first pictures would stand still for that.
  async function meanwhile(){
    const end=performance.now()+8000,done=new Set(),textures=new Set()
    scene.traverseVisible(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k in m)if(m[k]?.isTexture&&!m[k].isRenderTargetTexture&&m[k].image)textures.add(m[k])})
    const list=[...textures]
    for(;;){
      const start=performance.now(),time=()=>performance.now()-start<14;let waiting=false
      for(const p of renderer.info.programs)if(!done.has(p)){
        if(!time()||!p.isReady()){waiting=true;continue}
        p.getUniforms();p.getAttributes();done.add(p)
      }
      while(list.length&&time())renderer.initTexture(list.shift())
      if(!waiting||start>end)return
      await new Promise(next=>setTimeout(next,4))
    }
  }
  // Have the browser build all shaders side by side before the first picture.
  draw.prepare=async()=>{
    draw.early()
    renderer.setRenderTarget(hdr&&renderer.getPixelRatio()>=1?target:null)
    const high=hdr&&renderer.getPixelRatio()>=1,all=[]
    const build=(...list)=>{const s=new T.Scene();for(const q of list)s.add(new T.Mesh(q._mesh.geometry,q.material));all.push(renderer.compileAsync(s,camera))}
    if(high)build(airPass,compose,resolve,glow,dry)
    if(scene.userData.lakes)all.push(scene.userData.lakes.prepare(renderer,scene,camera))
    renderer.setRenderTarget(null)
    if(high)build(output)
    all.push(renderer.compileAsync(front,camera),meanwhile())
    await Promise.race([Promise.all(all),new Promise(done=>setTimeout(done,8000))])
  }
  return draw
}
