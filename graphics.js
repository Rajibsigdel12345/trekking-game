import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { Reflector } from 'three/addons/objects/Reflector.js'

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

const finalShader=`
varying vec2 coord;
uniform sampler2D source, depthMap, glow;
uniform highp sampler3D field;
uniform mat4 inverseVP, previousVP;
uniform vec3 eye;
uniform float seconds, mist, shutter, daylight;
uniform int samplesFog;
void main(){
  float z=texture2D(depthMap,coord).r;
  vec4 p=inverseVP*vec4(coord*2.-1.,2.*z-1.,1.);
  vec3 world=p.xyz/p.w;
  vec4 old=previousVP*vec4(world,1.);
  vec2 motion=(old.xy/max(.001,old.w)*.5+.5-coord)*shutter;
  motion*=min(1.,.013/max(.00001,length(motion)));
  vec3 col=texture2D(source,coord).rgb;
  if(dot(motion,motion)>.00000015){
    float count=1.;
    for(int i=1;i<=5;i++){
      vec2 q=coord+motion*float(i)*.2;
      float dz=abs(texture2D(depthMap,q).r-z);
      float weight=1.-smoothstep(.0002,.001+(.99-z)*.15+.003,dz);
      col+=texture2D(source,q).rgb*weight;
      count+=weight;
    }
    col/=count;
  }
  vec3 ray=world-eye;
  float distanceFog=min(length(ray),270.);
  vec3 direction=normalize(ray);
  float stepSize=distanceFog/float(samplesFog);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float integrated=0.;
  for(int i=0;i<16;i++){
    if(i>=samplesFog)break;
    vec3 point=eye+direction*(float(i)+jitter)*stepSize;
    vec3 uvw=(point+vec3(seconds*.55,0.,seconds*.17))/vec3(640.,300.,640.);
    float density=texture(field,uvw).r*.73+texture(field,uvw*2.67).r*.27;
    integrated+=smoothstep(.28,.8,density)*exp(-max(0.,point.y-eye.y)*.04);
  }
  float scatter=1.-exp(-mist*stepSize*integrated);
  float sun=pow(max(0.,dot(direction,normalize(vec3(.31,.315,-1.)))),14.);
  col=mix(col,daylight*(vec3(.65,.75,.88)+sun*vec3(.42,.31,.16)),scatter);
  gl_FragColor=vec4(col+texture2D(glow,coord).rgb*1.08,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function graphics(renderer,scene,camera,riverY){
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.03
  renderer.shadowMap.type=T.PCFShadowMap
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const a=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,depthBuffer:false})
  const b=a.clone()
  const blur={inputMap:{value:null},axis:{value:new T.Vector2()},extract:{value:true}}
  const glow=screen(blur,glowShader)
  const uniforms={
    source:{value:target.texture},depthMap:{value:target.depthTexture},glow:{value:b.texture},
    field:{value:noiseVolume()},inverseVP:{value:new T.Matrix4()},previousVP:{value:new T.Matrix4()},
    eye:{value:camera.position},seconds:{value:0},mist:{value:0},shutter:{value:0},
    daylight:{value:1},samplesFog:{value:8}
  }
  const output=screen(uniforms,finalShader)
  const water=new Reflector(new T.PlaneGeometry(178,19.9),{
    textureWidth:512,textureHeight:256,multisample:0,clipBias:.001,color:0x438a96
  })
  water.rotation.x=-Math.PI/2
  water.position.set(0,riverY,-276)
  water.material.uniforms.phase={value:0}
  water.material.fragmentShader='uniform float phase;\n'+water.material.fragmentShader.replace(
    'texture2DProj( tDiffuse, vUv )',
    'texture2D(tDiffuse,vUv.xy/vUv.w+vec2(.002,.004)*sin(gl_FragCoord.y*.57+phase*2.+sin(gl_FragCoord.x*.07)))'
  )
  scene.add(water)
  const vp=new T.Matrix4(),size=new T.Vector2()
  let last=0
  const coated=[]
  scene.traverse(o=>{if(o.material?.isMeshPhysicalMaterial)coated.push(o.material)})
  return (air,time,paused,allowBlur)=>{
    for(const material of coated)material.clearcoat=air.w===4||air.w===5?.67:.07
    const scale=renderer.getPixelRatio()
    const high=hdr&&scale>=1
    water.visible=high&&Math.abs(camera.position.z+276)<85
    water.material.uniforms.phase.value=time
    if(!high){
      last=0
      renderer.render(scene,camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    const w=Math.ceil(size.x/4),h=Math.ceil(size.y/4)
    target.setSize(size.x,size.y)
    a.setSize(w,h);b.setSize(w,h)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(a)
    blur.inputMap.value=target.texture;blur.extract.value=true;blur.axis.value.set(1/w,0)
    glow.render(renderer)
    renderer.setRenderTarget(b)
    blur.inputMap.value=a.texture;blur.extract.value=false;blur.axis.value.set(0,1/h)
    glow.render(renderer)
    renderer.setRenderTarget(null)
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    uniforms.inverseVP.value.copy(vp).invert()
    uniforms.seconds.value=time
    uniforms.mist.value=scene.fog.density*.92
    uniforms.daylight.value=air.night?.16:1
    uniforms.samplesFog.value=scale>1?16:8
    const elapsed=time-last
    uniforms.shutter.value=allowBlur&&!paused&&last&&elapsed>0&&elapsed<.15?Math.min(.45,.009/elapsed):0
    output.render(renderer)
    uniforms.previousVP.value.copy(vp)
    last=time
  }
}


