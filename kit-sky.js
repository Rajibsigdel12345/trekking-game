// The kit's sky, sun and haze, driven by the game's clock and weather.
import * as T from 'three'
import {snowfall} from './materials.js'
import {cloudscape} from './cloudscape.js'

// Haze thins with height, so valley floors fill with blue air and summits stay clear.
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying float vFogH;\n#endif'
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=length(mvPosition.xyz);vFogH=dot(viewMatrix[1].xyz,mvPosition.xyz)+cameraPosition.y;\n#endif'
T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying float vFogH;\nuniform float fogNear;uniform float fogFar;\n#endif'
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 #ifdef FOG_EXP2
 // near: haze of the whole air (thinner high up); far: mist among the trees, which ends where the woods end.
 float hz=1.-exp(-fogNear*vFogDepth*mix(1.,.34,smoothstep(150.,900.,vFogH))-fogFar*190.*(1.-exp(-vFogDepth/190.)));
 #else
 float hz=smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,hz);
#endif`

const looks={
 morning:{el:33,az:118,sun:'#ffe3bd',power:3.75,top:'#225fb6',low:'#b2cfea',fog:'#a9c3dc',env:1.22,cloud:.35,exposure:1},
 midday:{el:62,az:165,sun:'#fff6e8',power:4,top:'#1d59b4',low:'#accbec',fog:'#abc6e0',env:1.22,cloud:.45,exposure:.95},
 evening:{el:11,az:248,sun:'#ffbf88',power:4.4,top:'#28599c',low:'#f2b58a',fog:'#b8a5aa',env:1.15,cloud:.33,exposure:1,glow:1},
 cloud:{el:50,az:150,sun:'#e9eef2',power:.7,top:'#aab6bf',low:'#cfd6d9',fog:'#bdc6ca',env:1.5,cloud:1,exposure:1},
 // The kit has no night. Moonlight keeps the game's dark hours.
 night:{el:44,az:205,sun:'#b4c8ee',power:1.3,top:'#0e1c3e',low:'#263a5e',fog:'#1e2d49',env:2.6,cloud:.08,exposure:1.3,dark:1}
}
const overcast=[0,.45,1,.3,1,1,1,1]
export const sunDirection=new T.Vector3(0,1,0)

// Tiling cloud texture: billows in red, two smooth fields for bending them in green and blue.
function cloudNoise(){
 const n=256,data=new Uint8Array(n*n*4);let seed=77;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const field=(first,octaves,billow)=>{
  const out=new Float32Array(n*n);let amp=1,total=0
  for(let o=0,f=first;o<octaves;o++,f*=2,amp*=.52){
   const g=Float32Array.from({length:f*f},rnd),step=n/f;total+=amp
   for(let j=0;j<n;j++){const v=j/step,b=Math.floor(v),q=v-b,w=q*q*(3-2*q),r0=b%f*f,r1=(b+1)%f*f
    for(let i=0;i<n;i++){const x=i/step,a=Math.floor(x),t=x-a,k=t*t*(3-2*t),a1=(a+1)%f,z=(g[r0+a]*(1-k)+g[r0+a1]*k)*(1-w)+(g[r1+a]*(1-k)+g[r1+a1]*k)*w;out[j*n+i]+=amp*(billow&&o>0?1-Math.abs(z*2-1):z)}}
  }
  let lo=9,hi=-9;for(const v of out){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  return out.map(v=>(v-lo)/(hi-lo))
 }
 const a=field(4,7,true),b=field(4,3),c=field(4,3)
 for(let i=0;i<n*n;i++){data[i*4]=a[i]*255;data[i*4+1]=b[i]*255;data[i*4+2]=c[i]*255;data[i*4+3]=255}
 const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
export function kitSky(scene,renderer,sun,{sunTurn=0,sunTurns={},deepSky=0}={},scale=1){
 const pmrem=new T.PMREMGenerator(renderer)
 const clouds=cloudscape(renderer,scale),u={...clouds.uniforms,top:{value:new T.Color()},low:{value:new T.Color()},sunC:{value:new T.Color()},sunD:{value:sunDirection},cloud:{value:0},time:{value:0},bake:{value:0},dark:{value:0},glow:{value:0},veil:{value:cloudNoise()}}
 const dome=new T.Mesh(new T.SphereGeometry(1,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms:u,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 top,low,sunC,sunD;uniform float cloud,time,bake,dark,glow;uniform sampler2D veil,skyA,skyB;uniform float skyMix;
  float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  // Billows with torn edges, drifting and slowly changing shape.
  float puff(vec2 p){vec2 w=texture(veil,p*.043+time*.0004).gb-.5;return texture(veil,p*.085+w*.35).r*.72+texture(veil,p*.34+w*.6-time*.0011).r*.28;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,sunD),0.);
  // In the evening the gold lies low, deepest towards the sun, with rose above it and blue higher up.
  vec3 rose=mix(low,vec3(.82,.60,.60),.5*glow);vec3 c=mix(mix(low,rose,glow*smoothstep(.0,.16,y)*(1.-.6*pow(s,3.))),top,1.-exp(-y*(4.7+glow*(3.2-2.6*pow(s,4.)))));
  // Haze glows round the sun; the far horizon lies in deeper air.
  c+=sunC*(pow(s,6.)*.10+pow(s,60.)*.22+pow(s,900.)*.9)*(1.-dark*.75);
  if(bake<.5&&dark<.99)c+=sunC*smoothstep(.99955,.9998,s)*12.*(1.-cloud*.8)*(1.-dark);
  if(dark>.01&&bake<.5&&v.y>-.02){
   // Stars in their real spread of brightness, the band of the galaxy, and a moon with its seas.
   vec3 g=v*120.,cell=floor(g);float a=h(cell),k=0.;
   if(a>.982){vec3 o=fract(g)-.5-(vec3(h(cell+1.7),h(cell+5.3),h(cell+9.1))-.5)*.6;float m=pow((a-.982)/.018,5.);k=(1.1+11.*m)*smoothstep(.2+.15*m,.0,length(o))*(.8+.2*sin(time*(3.+a*900.)+a*4000.));}
   vec3 gn=normalize(vec3(.62,-.34,.7)),ga=normalize(cross(gn,vec3(0.,1.,0.)));float across=dot(v,gn),band=abs(across),dust=puff(vec2(atan(dot(v,ga),dot(v,cross(gn,ga))),across)*8.5+3.);
   vec3 gal=vec3(.30,.34,.46)*smoothstep(.34,.0,band)*(.25+smoothstep(.35,.7,dust))*.55;
   c+=(vec3(.85,.92,1.)*k+gal)*dark*smoothstep(.0,.16,v.y);
   vec3 mr=normalize(cross(vec3(0.,1.,0.),sunD)),mu=cross(sunD,mr);vec2 q=vec2(dot(v,mr),dot(v,mu))/.026;float r=length(q);
   if(s>.9&&r<1.15){float sea=smoothstep(.42,.62,puff(q*1.7+4.)),face=sqrt(max(0.,1.-r*r));c=mix(c,vec3(1.25,1.22,1.12)*(1.-.38*sea)*(.75+.35*face)*mix(1.,.05,smoothstep(-.15,.5,q.x*.75-q.y*.2-face*.55+.1)),smoothstep(1.03,.97,r)*dark);}
   c+=vec3(.5,.6,.8)*pow(s,220.)*.22*dark;
  }
  // Thin ice clouds high up, drawn out by the wind.
  if(v.y>.04&&bake<.5){vec2 p=v.xz/(v.y+.22);float q=texture(veil,vec2(p.x*.05+p.y*.02,p.y*.21-p.x*.03)+time*.0002).r*.6+texture(veil,p*.11+time*.0003).g*.4;c=mix(c,mix(vec3(1.)*dot(low,vec3(.36))+sunC*.10,vec3(1.02,.66,.52)*(.8+.35*s),glow),smoothstep(.50,.92,q)*smoothstep(.04,.3,v.y)*.34*(1.-cloud*.6)*(1.-dark*.8));}
  if(v.y>.002){
   vec2 at=vec2(atan(v.x,v.z)/6.2831853+time*.00005,sqrt(v.y));vec4 q=skyMix<=0.?texture(skyA,at):skyMix>=1.?texture(skyB,at):mix(texture(skyA,at),texture(skyB,at),skyMix);
   if(q.a>.003){
    // Sunlit tops, blue-grey bases, and a silver rim before the sun. Far clouds sink into the haze.
    vec3 white=(vec3(.92)+sunC*.30)*smoothstep(0.,.5,dot(low,vec3(.4))),under=mix(low*.62+top*.26,low*.22+top*.62,glow)*mix(1.,.86,cloud);
    white=mix(white,vec3(1.06,.70,.50)*(.86+.3*s),glow*.85);
    vec3 cc=under*mix(.72,1.18,q.g)+white*q.r*mix(1.02,.5,smoothstep(.7,1.4,cloud))*(1.-dark*.45)+sunC*(pow(s,9.)*(1.-q.a*.85)*.8+pow(s,40.)*(1.-q.a)*.6)*(1.-dark*.6);
    float deep=exp(-.05/max(v.y,.004));c=mix(c,mix(low*1.02,cc,deep),q.a*mix(.35,.98,deep));
   }}
  if(v.y<0.)c=mix(low,vec3(.34,.33,.25)*dot(low,vec3(.5)),smoothstep(0.,-.25,v.y));
  // The sky lights the shade, but eyes get used to its blue.
  if(bake>.5)c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,.66-.2*glow);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 }))
 dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome)
 // The north trail turns the sun for a good view and has a deeper blue sky.
 const parse=(p,k)=>({dark:0,glow:0,...p,sun:new T.Color(p.sun),top:new T.Color(p.top).lerp(new T.Color('#0b3aa0'),deepSky*(k==='night'?0:k==='cloud'||k==='evening'?.3:1)),low:new T.Color(p.low),fog:new T.Color(p.fog),
  dir:new T.Vector3().setFromSphericalCoords(1,(90-p.el)*Math.PI/180,Math.PI-(p.az-(sunTurns[k]??sunTurn))*Math.PI/180)})
 const sets=Object.fromEntries(Object.entries(looks).map(([k,p])=>[k,parse(p,k)]))
 const mix=(a,b,k)=>{
  const o={}
  for(const f of ['sun','top','low','fog','dir'])o[f]=a[f].clone().lerp(b[f],k)
  o.dir.normalize()
  for(const f of ['power','env','cloud','exposure','dark','glow'])o[f]=a[f]+(b[f]-a[f])*k
  return o
 }
 let now,goal,key,map,last=performance.now()
 function apply(){
  u.top.value.copy(now.top);u.low.value.copy(now.low);u.sunC.value.copy(now.sun).multiplyScalar(Math.min(1,now.power*.9));u.cloud.value=now.cloud;u.dark.value=now.dark;u.glow.value=now.glow
  sunDirection.copy(now.dir);sun.color.copy(now.sun);sun.intensity=now.power
  scene.fog.color.copy(now.fog);
  // Under trees and on wooded slopes eyes get used to the shade: more light from the sky there, by day and in sunshine.
  const shade=Math.min(1,(scene.fog.woods??0)*625)*(1-now.dark)*Math.min(1,now.power/3.7);scene.environmentIntensity=now.env*(1+.65*shade)
  // And they narrow when everything is white.
  renderer.toneMappingExposure=now.exposure*(1-.14*snowfall.value)
 }
 // Reflections and fill light come from the sky itself.
 function bake(){
  const kept=now;now=goal;apply()
  const s=new T.Scene(),m=dome.clone();m.scale.setScalar(50);u.bake.value=1;s.add(m)
  const tone=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping
  const next=pmrem.fromScene(s,.02);renderer.toneMapping=tone;u.bake.value=0
  map?.dispose();map=next;scene.environment=next.texture;now=kept;apply()
 }
 return (target,air,hour)=>{
  const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;u.time.value+=dt;clouds.step(dt)
  const h=hour%24,time=air.night?'night':h>=15.5&&h<18?'evening':h>=10&&h<15.5||h<6||h>=18?'midday':'morning'
  const next=time+air.w
  if(next!==key){
   const over=time==='night'?0:overcast[air.w]
   goal=mix(sets[time],sets.cloud,over)
   // Heavy cloud lets less light through.
   if(air.w>3&&time!=='night'){const k=[.82,.66,.7,.6][air.w-4];goal.power*=[.8,.5,.7,.5][air.w-4];goal.env*=k;goal.cloud=1.6;for(const c of [goal.top,goal.low,goal.fog])c.multiplyScalar(.45+.55*k)}
   if(!now)now=goal
   key=next;clouds.show(goal.cloud,goal.dir);bake()
  }
  now=mix(now,goal,1-Math.exp(-dt*1.6));apply()
  sun.target.position.copy(target);sun.position.copy(target).addScaledVector(now.dir,130)
 }
}
