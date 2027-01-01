// Smoke of the kitchen fires over the villages: most in the morning and evening, when people cook, little at noon.
// Every column is a handful of soft pictures that rise, widen and drift off; the graphics card moves them all.
import * as T from 'three'

const each=17
// roofs: [{x,y,s}] in game units, the top of a roof. size: how long a metre of smoke is there.
export function hearths(scene,roofs,size=1){
 let seed=4177;const r=()=>(seed=seed*16807%2147483647)/2147483647,at=[],look=[]
 for(const q of roofs){
  if(r()>.7)continue
  const strong=.55+.45*r(),beat=r()*50
  for(let i=0;i<each;i++){at.push(q.x,q.y,-q.s,i/each);look.push(strong,beat,r(),r())}
 }
 if(!at.length)return {step(){}}
 const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1);g.index=plane.index;g.setAttribute('position',plane.attributes.position);g.setAttribute('uv',plane.attributes.uv)
 g.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(at),4));g.setAttribute('look',new T.InstancedBufferAttribute(new Float32Array(look),4));g.instanceCount=at.length/4
 const u={time:{value:0},much:{value:.7},wind:{value:1},tint:{value:new T.Color('#fff')},unit:{value:size}}
 const m=new T.ShaderMaterial({name:'hearth_smoke',uniforms:u,transparent:true,depthWrite:false,vertexShader:`attribute vec4 at,look;uniform float time,wind,unit;varying vec2 vUv;varying float vA,vSeed,vAge;
  void main(){
   vUv=uv;float beat=time*.052+look.y,age=fract(beat+at.w),turn=floor(beat+at.w);vAge=age;vSeed=fract(look.z+turn*.618);
   // It rises fast while it is hot, then leans into the wind and breaks up.
   float up=9.5*(1.-exp(-age*1.9))*(1.25-.35*wind),out_=age*age*(3.+7.5*wind);
   vec3 c=at.xyz+unit*vec3(out_+sin(time*.55+look.y+age*5.)*.45*age,up,out_*.35+sin(time*.4+look.y*2.+age*4.)*.4*age);
   vec4 v=viewMatrix*vec4(c,1.);float s=unit*(.36+age*2.7)*(.85+.3*vSeed),young=1.-smoothstep(.02,.3,age),a=((vSeed-.5)*6.283+age*(vSeed-.5)*2.5)*(1.-young);
   // Fresh from the roof it is one drawn-out thread, not a row of balls.
   v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s*vec2(1.+.3*young,1.+4.*young);
   vA=look.x*mix(1.,.62,young)*smoothstep(0.,.07,age)*pow(1.-age,1.35)*smoothstep(1.5,6.,-v.z/unit)*(1.-smoothstep(260.,420.,-v.z/unit));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform vec3 tint;uniform float much;varying vec2 vUv;varying float vA,vSeed,vAge;
  float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
   vec2 p=vUv*2.-1.;float q=n(vUv*3.2+vSeed*90.)*.6+n(vUv*7.5+vSeed*50.)*.4,d=1.-length(p)-(q-.42)*.75;
   float a=min(.8,smoothstep(0.,.5,d)*vA*much*.95);if(a<.003)discard;
   gl_FragColor=vec4(tint*(.86+.22*q),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 const mesh=new T.Mesh(g,m);mesh.name='hearth_smoke';mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh)
 const hours={Morning:1,Day:.42,Evening:1,Night:.6},winds=[.6,.7,.5,1.4,.9,1.3,.5,2],pale=new T.Color('#c9ccd2');let much=1
 return {mesh,step(time,hour,weather=0){
  const wanted=hours[hour]??.6;much+=(wanted-much)*.02;u.time.value=time;u.much.value=much;u.wind.value+=((winds[weather]??.6)-u.wind.value)*.02
  if(scene.fog){const l=Math.min(1,scene.fog.color.getHSL({}).l*1.6);u.tint.value.copy(scene.fog.color).lerp(pale,.7*l*l)}
 }}
}
