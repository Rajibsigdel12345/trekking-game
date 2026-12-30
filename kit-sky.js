// The kit's sky, sun and haze, driven by the game's clock and weather.
import * as T from 'three'

// Haze thins with height, so valley floors fill with blue air and summits stay clear.
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying float vFogH;\n#endif'
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=length(mvPosition.xyz);vFogH=dot(viewMatrix[1].xyz,mvPosition.xyz)+cameraPosition.y;\n#endif'
T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying float vFogH;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n#endif'
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 #ifdef FOG_EXP2
 float hz=1.-exp(-fogDensity*vFogDepth*mix(1.,.34,smoothstep(150.,900.,vFogH)));
 #else
 float hz=smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,hz);
#endif`

const looks={
 morning:{el:33,az:118,sun:'#ffe3bd',power:3.7,top:'#2f6cbb',low:'#bcd5ea',fog:'#a9c3dc',env:1.05,cloud:.35,exposure:1},
 midday:{el:62,az:165,sun:'#fff6e8',power:4,top:'#2a68bd',low:'#b9d4ee',fog:'#abc6e0',env:1.1,cloud:.45,exposure:.95},
 evening:{el:11,az:248,sun:'#ff9d55',power:4.2,top:'#35568f',low:'#f0b68e',fog:'#b39aa0',env:.95,cloud:.5,exposure:1.12},
 cloud:{el:50,az:150,sun:'#e9eef2',power:.7,top:'#aab6bf',low:'#cfd6d9',fog:'#bdc6ca',env:1.5,cloud:1,exposure:1},
 // The kit has no night. Moonlight keeps the game's dark hours.
 night:{el:44,az:205,sun:'#a9bfe8',power:1.1,top:'#101f42',low:'#2b3f63',fog:'#22324f',env:2.6,cloud:.4,exposure:1}
}
const overcast=[0,.45,1,.3,1,1,1,1]
export const sunDirection=new T.Vector3(0,1,0)

export function kitSky(scene,renderer,sun,{sunTurn=0,sunTurns={},deepSky=0}={}){
 const pmrem=new T.PMREMGenerator(renderer)
 const u={top:{value:new T.Color()},low:{value:new T.Color()},sunC:{value:new T.Color()},sunD:{value:sunDirection},cloud:{value:0},time:{value:0},bake:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(1,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms:u,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 top,low,sunC,sunD;uniform float cloud,time,bake;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.07+3.1;a*=.5;}return r;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(low,top,1.-exp(-y*3.4));float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,6.)*.10+pow(s,60.)*.22);
  if(bake<.5)c+=sunC*smoothstep(.99955,.9998,s)*12.*(1.-cloud*.8);
  if(v.y>.015){vec2 p=v.xz/(v.y+.18)*1.5+time*.004;float q=fb(p+fb(p*1.7)*.6);float k=smoothstep(.72-cloud*.34,.98-cloud*.25,q)*smoothstep(.015,.16,v.y);vec3 cc=mix(low*.92+sunC*.10,(vec3(1.)*.98+sunC*.12)*smoothstep(0.,.5,dot(low,vec3(.4))),smoothstep(.45,.9,q));c=mix(c,cc,k*.85);}
  if(v.y<0.)c=mix(low,vec3(.34,.33,.25)*dot(low,vec3(.5)),smoothstep(0.,-.25,v.y));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 }))
 dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome)
 // The north trail turns the sun for a good view and has a deeper blue sky.
 const parse=(p,k)=>({...p,sun:new T.Color(p.sun),top:new T.Color(p.top).lerp(new T.Color('#0b3aa0'),deepSky*(k==='night'?0:k==='cloud'||k==='evening'?.3:1)),low:new T.Color(p.low),fog:new T.Color(p.fog),
  dir:new T.Vector3().setFromSphericalCoords(1,(90-p.el)*Math.PI/180,Math.PI-(p.az-(sunTurns[k]??sunTurn))*Math.PI/180)})
 const sets=Object.fromEntries(Object.entries(looks).map(([k,p])=>[k,parse(p,k)]))
 const mix=(a,b,k)=>{
  const o={}
  for(const f of ['sun','top','low','fog','dir'])o[f]=a[f].clone().lerp(b[f],k)
  o.dir.normalize()
  for(const f of ['power','env','cloud','exposure'])o[f]=a[f]+(b[f]-a[f])*k
  return o
 }
 let now,goal,key,map,last=performance.now()
 function apply(){
  u.top.value.copy(now.top);u.low.value.copy(now.low);u.sunC.value.copy(now.sun).multiplyScalar(Math.min(1,now.power*.9));u.cloud.value=now.cloud
  sunDirection.copy(now.dir);sun.color.copy(now.sun);sun.intensity=now.power
  scene.fog.color.copy(now.fog);scene.environmentIntensity=now.env;renderer.toneMappingExposure=now.exposure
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
  const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;u.time.value+=dt
  const h=hour%24,time=air.night?'night':h>=15.5&&h<18?'evening':h>=10&&h<15.5||h<6||h>=18?'midday':'morning'
  const next=time+air.w
  if(next!==key){
   const over=time==='night'?0:overcast[air.w]
   goal=mix(sets[time],sets.cloud,over)
   if(air.w===5||air.w===7){goal.power*=.6;goal.env*=.8}
   if(!now)now=goal
   key=next;bake()
  }
  now=mix(now,goal,1-Math.exp(-dt*1.6));apply()
  sun.target.position.copy(target);sun.position.copy(target).addScaledVector(now.dir,130)
 }
}
