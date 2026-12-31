import * as T from 'three'

// Fallen snow, shared by the ground, stone, roofs and plants. lying is what fell, 0 to 1; snowfall is
// how much of it shows at the trekker's height; falling is how hard it snows at this moment.
export const snowfall={value:0},lying={value:0},falling={value:0}
// The first flakes stay in patches; then the patches close. Needs the uniform snowfall.
export const settled=`float layHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float layNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(layHash(i),layHash(i+vec2(1.,0.)),f.x),mix(layHash(i+vec2(0.,1.)),layHash(i+vec2(1.,1.)),f.x),f.y);}
  float laidSnow(vec2 p){if(snowfall<.004)return 0.;float n=layNoise(p*.7)*.5+layNoise(p*3.1)*.3+layNoise(p*13.)*.2;return smoothstep(n*.62,n*.62+.34,snowfall);}`
// Rain soaks the ground quickly and dries off slowly. raining drives the ripples in puddles.
export const wetness={value:0},raining={value:0},moment={value:0}
// How far lamps are lit, 0 by day and 1 at night.
export const lamps={value:0}
// Walkers and dogs that push plants aside: x, height, z, reach.
export const walkers={value:[0,1,2].map(()=>new T.Vector4(0,-1e4,0,0))}
export function updateSnow(weather,dt,temp=-6){
 const rain=weather===5?1:weather===4?.75:0
 raining.value+=(rain-raining.value)*(1-Math.exp(-dt*.9))
 wetness.value+=((rain?1:0)-wetness.value)*(1-Math.exp(-dt*(rain?.35:.03)))
 if(wetness.value<.004&&!rain)wetness.value=0
 moment.value=(moment.value+dt)%3600
 // Snow gathers while it falls and stays when the sky clears. Only warm air and rain take it away.
 const now=weather===7?1:weather===6?.6:0
 falling.value+=(now-falling.value)*(1-Math.exp(-dt*1.2))
 const thaw=now?0:.00004+Math.max(0,temp-4)*.0004+(rain?.014:0)
 lying.value=Math.min(1,Math.max(0,lying.value+dt*((now?now*.075:0)-thaw)))
 // Wherever the player lets it snow, it settles. In the warm valley it melts within minutes.
 snowfall.value+=(lying.value-snowfall.value)*(1-Math.exp(-dt*1.5))
}

// Moving water on top of the kit's river: waves that run with the current, white where they
// break, glacier blue-green in the troughs. q, fo, wuv and uT come from the kit's shader.
export function rapids(s){
  // Noise that also gives its own slope, so the light on the waves stays smooth.
  s.fragmentShader=s.fragmentShader.replace('void main() {',`float riverH=0.;vec2 riverS=vec2(0.);
  vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=hh(i),b=hh(i+vec2(1,0)),c=hh(i+vec2(0,1)),e=hh(i+1.);return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x)));}
  void main() {`).replace('diffuseColor.a=mix(.93,1.,fo);',`
   float away=length(vViewPosition),fine=1.-smoothstep(22.,80.,away);
   vec2 fl=wuv;fl.x+=.5*sin(wuv.y*.11)+.6*nn(wuv*vec2(.3,.13));
   // Standing waves over the stones, then the current's own ripples, then chop.
   vec3 w1=nd(vec2(fl.x*.42,fl.y*.55-uT*.7)),w2=nd(vec2(fl.x*1.25+w1.x*1.3,fl.y*1.15-uT*2.)),w3=nd(vec2(fl.x*3.6-w2.x,fl.y*2.9-uT*3.6));
   riverH=w1.x*.5+w2.x*.33+w3.x*.17*fine+.085*(1.-fine);
   riverS=(w1.yz*vec2(.42,.55)*.5+w2.yz*vec2(1.25,1.15)*.33+w3.yz*vec2(3.6,2.9)*.17*fine)*.3*(1.-smoothstep(60.,240.,away)*.75);
   float side=abs(wuv.x),lace=mix(.5,nn(vec2(fl.x*7.,fl.y*3.2-uT*3.4))*.6+nn(vec2(fl.x*19.,fl.y*9.-uT*4.2))*.4,fine);
   float crest=smoothstep(.56,.8,riverH+.09*smoothstep(2.4,4.4,side));
   fo=.88*crest*smoothstep(.36,.66,lace+crest*.26);
   vec3 calm=mix(diffuse,vec3(dot(diffuse,vec3(.3,.59,.11))),.42),trough=calm*vec3(.22,.34,.34),milk=calm*vec3(.62,.72,.68);
   diffuseColor.rgb=mix(mix(trough,milk,smoothstep(.28,.7,riverH)),vec3(.60,.65,.66)*(.72+.36*lace),fo);
   diffuseColor.a=mix(.95,1.,fo);`)
   .replace('float roughnessFactor=mix(.12,.8,fo);','float roughnessFactor=mix(.1,.85,fo);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);vec2 ux=dFdx(wuv),uy=dFdy(wuv);float det=ux.x*uy.y-uy.x*ux.y;
    if(abs(det)>1e-9){vec3 tu=(px*uy.y-py*ux.y)/det,tv=(py*ux.x-px*uy.x)/det;
     normal=normalize(normal-tu*riverS.x/max(dot(tu,tu),.2)-tv*riverS.y/max(dot(tv,tv),.2));}}`)
}

// The kit's river and waterfall surfaces. uv.x is metres from the middle, uv.y runs downstream.
export function water(falls){
 const time={value:0}
 const m=new T.MeshStandardMaterial({color:falls?'#b9c9d0':'#5f8790',roughness:falls?.6:.12,transparent:true,side:T.DoubleSide,depthWrite:!falls})
 m.onBeforeCompile=s=>{
  s.uniforms.uT=time
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 wuv;').replace('#include <begin_vertex>','#include <begin_vertex>\nwuv=uv;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec2 wuv;uniform float uT;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
   .replace('#include <map_fragment>',falls?`float q=nn(vec2(wuv.x*7.,wuv.y*.55-uT*4.2))*.6+nn(vec2(wuv.x*19.,wuv.y*1.6-uT*6.5))*.4;float e=1.-smoothstep(.35,1.05,abs(wuv.x));diffuseColor.a=smoothstep(.34,.72,q*(.55+e*.75))*.86*smoothstep(0.,.3,e);diffuseColor.rgb*=.85+q*.35;`
    :`float q=nn(vec2(wuv.x*1.1,wuv.y*.5-uT*1.5))*.5+nn(vec2(wuv.x*3.1,wuv.y*1.2-uT*2.6))*.32+nn(vec2(wuv.x*9.,wuv.y*3.4-uT*4.))*.18;float fo=smoothstep(.53,.70,q+.10*smoothstep(2.5,4.4,abs(wuv.x)));diffuseColor.rgb=mix(diffuseColor.rgb*(.55+q*.8),vec3(.88,.94,.96),fo);diffuseColor.a=mix(.93,1.,fo);`)
   .replace('#include <roughnessmap_fragment>',falls?'#include <roughnessmap_fragment>':'float roughnessFactor=mix(.12,.8,fo);')
  if(!falls)rapids(s)
 }
 m.customProgramCacheKey=()=>'water'+falls
 m.onBeforeRender=()=>{time.value=performance.now()*.001%3600}
 return m
}
