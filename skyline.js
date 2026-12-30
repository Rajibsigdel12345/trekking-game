import {cloudBanks} from './wayside.js'
import {flock} from './ranges.js'
import * as T from 'three'

// Only the sky dome follows the camera. The mountains stay in world space.
export function skyline(scene){
 const group=new T.Group()
 const sky=new T.Mesh(new T.SphereGeometry(5100,40,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{light:{value:1}},
  vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec3 d; uniform float light;
   void main(){
    vec3 dir=normalize(d);
    vec3 col=mix(vec3(.91,.93,.94),vec3(.085,.29,.62),smoothstep(.01,.52,dir.y));
    float r=distance(dir,normalize(vec3(.31,.315,-1.)));
    col+=vec3(1.,.8,.55)*(.5*exp(-r*13.)+1.-smoothstep(.019,.024,r));
    gl_FragColor=vec4(col*light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-10
 group.add(sky)

 scene.add(group)
 const birds=flock(scene),clouds=cloudBanks(scene)
 return (pos,air,time)=>{
  birds(pos,time,air.night)
  clouds(pos,air,time,scene.fog.density>0)
  group.position.set(pos.x,pos.y,pos.z)
  sky.material.uniforms.light.value=air.night?.22:1-air.w*.055
 }
}
