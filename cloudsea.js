// Clouds that fill the valleys under a ridge. Soft pictures that turn to the viewer, drifting slowly; they thin out
// close to the camera, and there are more of them in fog and fewer in strong wind.
import * as T from 'three'

function puff(){
 const n=128,data=new Uint8Array(n*n*4),h=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)}
 const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=q=>q*q*(3-2*q),u=f(x-i),v=f(y-j),m=(a,b,t)=>a+(b-a)*t;return m(m(h(i,j),h(i+1,j),u),m(h(i,j+1),h(i+1,j+1),u),v)}
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const u=x/n*2-1,v=y/n*2-1,r=Math.hypot(u,v*1.25);let q=0,a=.5;for(let o=0;o<5;o++){q+=noise(x/n*4*2**o+9,y/n*4*2**o+3)*a;a*=.5}
  const d=Math.max(0,1-r-(q-.5)*-.9)*Math.max(0,1-r);data[k]=data[k+1]=data[k+2]=Math.round(255*Math.min(1,.74+.3*q+.16*v));data[k+3]=Math.round(255*Math.min(1,d*1.9))
 }
 const t=new T.DataTexture(data,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
// where: from and to along the trail, under: how far the tops lie below the path.
export function cloudSea(scene,{from,to,under},{pathX,pathY},many){
 const count=many?120:60,g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1);g.index=plane.index;g.setAttribute('position',plane.attributes.position);g.setAttribute('uv',plane.attributes.uv)
 let seed=77;const r=()=>(seed=seed*16807%2147483647)/2147483647,at=new Float32Array(count*4),look=new Float32Array(count*2)
 for(let i=0;i<count;i++){
  const t=from+(to-from)*(i+r())/count,side=i%2?1:-1,d=side*(150+r()**1.4*760),size=130+r()*150+Math.abs(d)*.1
  at.set([pathX(t)+d,pathY(t)-under-size*.10+r()*16-Math.abs(d)*.02,-t,size],i*4);look.set([r()*6.28,.55+r()*.4],i*2)
 }
 g.setAttribute('at',new T.InstancedBufferAttribute(at,4));g.setAttribute('look',new T.InstancedBufferAttribute(look,2));g.instanceCount=count
 const u={map:{value:puff()},time:{value:0},tint:{value:new T.Color('#fff')},much:{value:1}}
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`attribute vec4 at;attribute vec2 look;uniform float time;varying vec2 vUv;varying float vA;
  void main(){vUv=uv;vec3 c=at.xyz;c.x+=sin(time*.012+look.x)*24.;c.z+=cos(time*.009+look.x*2.)*20.;c.y+=sin(time*.03+look.x)*2.5;
   vec4 v=viewMatrix*vec4(c,1.);float s=at.w;v.xy+=vec2(position.x*s*1.5,position.y*s*.62);vA=look.y*smoothstep(60.,210.,-v.z)*(1.-smoothstep(1500.,2300.,-v.z));gl_Position=projectionMatrix*v;}`,
  fragmentShader:'uniform sampler2D map;uniform vec3 tint;uniform float much;varying vec2 vUv;varying float vA;void main(){vec4 c=texture2D(map,vUv);float a=c.a*vA*much;if(a<.004)discard;gl_FragColor=vec4(c.rgb*tint,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
 const mesh=new T.Mesh(g,m);mesh.name='cloud_sea';mesh.frustumCulled=false;mesh.renderOrder=6;scene.add(mesh)
 const white=new T.Color('#ffffff'),shares=[1,1.1,1.35,.45,1.1,1.2,1.1,.8];let much=1
 return {mesh,update(dt,s,weather=0){
  u.time.value+=dt;mesh.visible=s>from-420
  if(scene.fog)u.tint.value.copy(scene.fog.color).lerp(white,Math.min(.55,scene.fog.color.getHSL({}).l*.8)).multiplyScalar(1.12)
  much+=((shares[weather]??1)-much)*Math.min(1,dt*.3);u.much.value=much*T.MathUtils.smoothstep(s,from-420,from)
 }}
}
