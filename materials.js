import * as T from 'three'

// Weather snow, shared by the ground, stone and roofs.
export const snowfall={value:0}
export function updateSnow(weather,dt){
 const target=weather===7?1:weather===6?.82:0
 snowfall.value+=(target-snowfall.value)*(1-Math.exp(-dt*(target?2.5:.13)))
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
 }
 m.customProgramCacheKey=()=>'water'+falls
 m.onBeforeRender=()=>{time.value=performance.now()*.001%3600}
 return m
}
