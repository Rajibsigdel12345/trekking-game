import {ranges,flock} from './ranges.js'
import * as T from 'three'

// A distant, non-colliding skyline follows the valley at a slower apparent speed.
export function skyline(scene){
 const group=new T.Group()
 const sky=new T.Mesh(new T.SphereGeometry(1150,40,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{light:{value:1}},
  vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec3 d; uniform float light;
   void main(){
    vec3 dir=normalize(d);
    vec3 col=mix(vec3(.91,.93,.94),vec3(.26,.49,.79),smoothstep(.02,.57,dir.y));
    float r=distance(dir,normalize(vec3(.31,.315,-1.)));
    col+=vec3(1.,.8,.55)*(.5*exp(-r*13.)+1.-smoothstep(.019,.024,r));
    gl_FragColor=vec4(col*light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-10
 group.add(sky)
 ranges(group)
 scene.add(group)
 const birds=flock(scene)
 let high
 return (pos,air,time,scale)=>{
  if(high!==(scale>=1)){
   high=scale>=1
   for(const m of group.children)m.userData.detail?.(high)
  }
  birds(pos,time,air.night)
  group.position.set(pos.x*.8,pos.y,pos.z)
  sky.material.uniforms.light.value=air.night?.22:1-air.w*.055
 }
}
