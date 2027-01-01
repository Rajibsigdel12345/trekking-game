// Prints pressed into the ground: boots, paws, hooves, tyres and resting places. A height map
// travels with the trekker; the ground shaders read it for depth, slope, shade and packed snow.
import * as T from 'three'
import {snowfall,falling,settled,wetness,raining,moment} from './materials.js'
import {sunDirection} from './kit-sky.js'

const tiles=8,V=new T.Vector2()
const smooth=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)}
export const treads={map:{value:null},box:{value:new T.Vector4(0,0,0,0)},size:{value:20.48},sun:{value:sunDirection}}

// ---- shapes of the prints, drawn from the real thing. 1 is deepest; rim is snow pushed up.
const kinds={
 // Hiking boot, 30 cm: heel, arch and ball, with lugs that bite deeper.
 boot:{w:.17,l:.36,f:(x,y)=>{
  const u=(y+.15)/.3,half=u<.32?.036+.004*Math.sin(u*9.8):.036+.0135*smooth(.3,.66,u)*(1-.55*smooth(.74,1,u)),bend=.006*Math.sin(Math.max(0,u-.2)*3.6)
  const X=x-bend,across=Math.abs(X)-half,end=Math.max(-(y+.148),y-.148),corner=Math.hypot(Math.max(0,across+.03),Math.max(0,end+.034))-.032,d=Math.max(corner,Math.min(across,0)>0?1:-1)
  const row=(y+Math.abs(X)*.55)/.0245,lug=smooth(.16,.3,Math.abs(row-Math.floor(row)-.5))*smooth(.002,.006,Math.abs(X)-.001),arch=smooth(.3,.36,u)*(1-smooth(.44,.52,u))
  return [d,.74-.26*arch+.26*lug*(1-arch)]
 }},
 paw:{w:.13,l:.14,f:(x,y)=>{
  const e=(cx,cy,a,b)=>Math.hypot((x-cx)/a,(y-cy)/b)-1
  const pad=Math.min(e(0,-.014,.022,.017),e(-.013,-.022,.012,.012),e(.013,-.022,.012,.012)),toes=Math.min(e(-.027,.007,.0095,.0135),e(.027,.007,.0095,.0135),e(-.0105,.026,.0095,.0145),e(.0105,.026,.0095,.0145))
  const claw=Math.min(e(-.0112,.0455,.0025,.005),e(.0112,.0455,.0025,.005),e(-.0315,.0245,.0025,.005),e(.0315,.0245,.0025,.005))
  return [Math.min(pad,toes,claw)*.012,claw<Math.min(pad,toes)?.6:.95]
 }},
 hoof:{w:.19,l:.2,f:(x,y)=>{
  const r=Math.hypot(x,y*(y<0?.92:1)),outer=r-.062,cut=y<-.028?Math.abs(x)-.022:1,inner=.043-r
  return [Math.max(outer,y<-.05?-.05-y:-1),inner>0||cut<0?.45:1]
 }},
 // Tyres repeat along their length.
 knobby:{w:.12,l:.24,run:true,f:(x,y)=>{
  const r=y/.04,i=r-Math.floor(r),b=Math.floor(r)&1,mid=smooth(.1,.2,Math.abs(i-.5))*(Math.abs(x)<.013?1:0),side=smooth(.12,.22,Math.abs(((r+.5)%1+1)%1-.5))*(Math.abs(Math.abs(x)-.0225)<.0055?1:0)
  return [Math.abs(x)-.029,.58+.42*Math.max(b?mid:mid*.6,side)]
 }},
 block:{w:.2,l:.28,run:true,f:(x,y)=>{
  const r=y/.07,i=r-Math.floor(r),mid=(Math.abs(i-.5)<.27&&Math.abs(x)<.02)?1:0,q=((r+.5)%1+1)%1,side=(Math.abs(q-.5)<.25&&Math.abs(Math.abs(x)-.037)<.012)?1:0
  return [Math.abs(x)-.054,.5+.5*Math.max(mid,side)]
 }},
 // Where somebody sat or lay down.
 seat:{w:.9,l:.8,f:(x,y)=>[(Math.hypot(x/.24,(y+.02)/.2)-1)*.2,.72+.1*Math.sin(x*50+Math.sin(y*37)*2)]},
 bed:{w:.8,l:1.2,f:(x,y)=>[(Math.hypot(x/.2,y/.42)-1)*.2,.66+.1*Math.sin(x*43+Math.sin(y*31)*2)]}
}
const names=Object.keys(kinds),cellW=96,cellH=192
function atlas(){
 const w=cellW*names.length,h=cellH,data=new Uint8Array(w*h*4)
 let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const grain=Float32Array.from({length:w*h},rnd)
 names.forEach((n,k)=>{
  const o=kinds[n],soft=n==='seat'||n==='bed'?.06:.0055,rimWide=n==='seat'||n==='bed'?.1:o.run?.016:.021
  for(let j=0;j<h;j++)for(let i=0;i<cellW;i++){
   const x=((i+.5)/cellW-.5)*o.w,y=((j+.5)/h-.5)*o.l,[d,depth]=o.f(x,y),q=(j*w+k*cellW+i)*4,noise=grain[j*w+k*cellW+i]
   const crumb=.5*noise+.5*Math.sin(x*310+Math.sin(y*270)*2)*Math.sin(y*240+x*90)
   const press=(1-smooth(-soft,soft*.55,d+.0014*(crumb-.2)))*depth*(.94+.06*noise),rim=d>-soft*.3?Math.max(0,1-Math.abs(d-rimWide*.42)/(rimWide*.62))*(.62+.38*crumb):0
   data[q]=Math.round(255*press);data[q+1]=Math.round(255*Math.max(0,Math.min(1,rim)));data[q+3]=255
  }
 })
 const t=new T.DataTexture(data,w,h);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const most=512
export function tracks(renderer,cover){
 const able=renderer.extensions.has('EXT_color_buffer_float')
 if(!able)return {press(){},roll(){},lift(){},step(){},quality(){},snow:()=>0}
 let target,span=20.48,tile=span/tiles,cx=NaN,cz=NaN,count=0,filled=0
 const store=new Map(),order=[],fresh=[],scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,1,0,-1,1),pos=new Float32Array(most*4*3),uv=new Float32Array(most*4*3),geo=new T.BufferGeometry()
 geo.setIndex(Array.from({length:most},(_,i)=>[0,1,2,0,2,3].map(k=>i*4+k)).flat())
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('uv3',new T.BufferAttribute(uv,3).setUsage(T.DynamicDrawUsage))
 const map=atlas(),make=(rim)=>new T.ShaderMaterial({uniforms:{map:{value:map}},depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:rim?T.MaxEquation:T.MinEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  vertexShader:'attribute vec3 uv3;varying vec3 q;void main(){q=uv3;gl_Position=projectionMatrix*vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec3 q;uniform sampler2D map;void main(){vec4 t=texture2D(map,q.xy);'+(rim?'if(t.g<.02)discard;gl_FragColor=vec4(t.g*q.z*.3,0.,0.,1.);}':'if(t.r<.004)discard;gl_FragColor=vec4(-t.r*q.z,0.,0.,1.);}')})
 const mesh=new T.Mesh(geo,make(true)),rimLook=mesh.material,pressLook=make(false);mesh.frustumCulled=false;scene.add(mesh)
 const fill=new T.Mesh(new T.PlaneGeometry(4,4),new T.ShaderMaterial({uniforms:{keep:{value:1}},depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcAlphaFactor,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform float keep;void main(){gl_FragColor=vec4(keep);}'}))
 fill.frustumCulled=false;const wipe=new T.Scene();wipe.add(fill)
 function size(scale){
  const px=scale<.8?1024:scale<1?2048:3072;span=scale<.8?15.36:scale<1?20.48:30.72;tile=span/tiles
  target?.dispose();target=new T.WebGLRenderTarget(px,px,{type:T.HalfFloatType,format:T.RedFormat,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});target.texture.wrapS=target.texture.wrapT=T.RepeatWrapping
  treads.map.value=target.texture;treads.size.value=span;cx=cz=NaN
  store.clear();order.length=0;for(const p of all)file(p)
 }
 const all=[]
 const key=(i,j)=>i+','+j
 function file(p){
  const r=Math.hypot(p.w,p.l)/2
  for(let i=Math.floor((p.x-r)/tile);i<=Math.floor((p.x+r)/tile);i++)for(let j=Math.floor((p.z-r)/tile);j<=Math.floor((p.z+r)/tile);j++){
   const k=key(i,j);let list=store.get(k);if(!list){store.set(k,list=[]);order.push(k)}list.push(p)
  }
  while(order.length>900)store.delete(order.shift())
 }
 // One quad, in the wrapped space of the map.
 function quad(p,ox,oz){
  if(count>=most)flush()
  const c=Math.cos(p.a),s=Math.sin(p.a),x=p.x/span-ox,z=p.z/span-oz,w=p.w/span/2,l=p.l/span/2,k=p.kind/names.length,e=1/names.length,m=.5/(cellW*names.length)
  const v0=p.v0??0,v1=p.v1??1,left=p.flip?k+e-m:k+m,right=p.flip?k+m:k+e-m
  // Forward is -z on the map and up the print.
  const put=(n,a,b,u,v)=>{const i=(count*4+n)*3;pos[i]=x+a*w*c+b*l*s;pos[i+1]=z+a*w*s-b*l*c;pos[i+2]=0;uv[i]=u;uv[i+1]=v;uv[i+2]=p.deep}
  put(0,-1,-1,left,v0);put(1,1,-1,right,v0);put(2,1,1,right,v1);put(3,-1,1,left,v1);count++
 }
 function flush(){
  if(!count)return
  geo.setDrawRange(0,count*6);for(const n of ['position','uv3']){const a=geo.attributes[n];a.clearUpdateRanges();a.addUpdateRange(0,count*12);a.needsUpdate=true}
  mesh.material=rimLook;renderer.render(scene,camera);mesh.material=pressLook;renderer.render(scene,camera);count=0
 }
 const wrapped=(p)=>{
  const r=Math.hypot(p.w,p.l)/2/span,x=p.x/span,z=p.z/span
  for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)for(let j=Math.floor(z-r);j<=Math.floor(z+r);j++)quad(p,i,j)
 }
 function add(p){all.push(p);if(all.length>7000)all.splice(0,1000);file(p);fresh.push(p)}
 const wheels=new Map()
 size(renderer.getPixelRatio())
 return {
  quality:size,cover,target:()=>target,span:()=>span,
  // One print. yaw is the heading, deep 0..1.
  press(kind,x,s,yaw,deep=1,flip=false){const k=kinds[kind];add({kind:names.indexOf(kind),x,z:-s,a:yaw,w:k.w,l:k.l,deep,flip})},
  // A wheel rolling on from where it last was.
  roll(id,kind,x,s,deep=1){
   const last=wheels.get(id)
   if(!last||Math.hypot(x-last.x,s-last.s)>2){wheels.set(id,{x,s,run:0});return}
   const d=Math.hypot(x-last.x,s-last.s);if(d<.16)return
   const k=kinds[kind],v0=last.run/k.l%1,v1=v0+d/k.l
   for(let a=v0;a<v1-1e-6;){
    // Split where the pattern repeats.
    const b=Math.min(v1,Math.floor(a+1e-6)+1),f=((a+b)/2-v0)/(v1-v0),A=a-Math.floor(a+1e-6)
    add({kind:names.indexOf(kind),x:last.x+(x-last.x)*f,z:-(last.s+(s-last.s)*f),a:Math.atan2(x-last.x,s-last.s),w:k.w,l:(b-a)*k.l+.012,deep,v0:Math.max(0,A),v1:Math.min(1,A+b-a)});a=b
   }
   last.x=x;last.s=s;last.run+=d
  },
  lift(id){wheels.delete(id)},
  // Move the map with the trekker and draw what is new.
  step(x,s,dt){
   if(!target)return
   const i=Math.floor(x/tile),j=Math.floor(-s/tile),kept=renderer.getRenderTarget(),auto=renderer.autoClear,colour=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.autoUpdate
   const moved=i!==cx||j!==cz
   filled+=dt*falling.value
   if(!moved&&!fresh.length&&filled<2){treads.box.value.set(x,-s,span/2-tile,1);return}
   renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target)
   const px=target.width/tiles,h=tiles/2
   if(moved){
    renderer.setClearColor(0,0);const mod=n=>((n%tiles)+tiles)%tiles
    for(let a=i-h;a<i+h;a++)for(let b=j-h;b<j+h;b++){
     if(!Number.isNaN(cx)&&a>=cx-h&&a<cx+h&&b>=cz-h&&b<cz+h)continue
     target.scissorTest=true;target.scissor.set(mod(a)*px,mod(b)*px,px,px);renderer.setRenderTarget(target);renderer.clear(true,false,false)
     for(const p of store.get(key(a,b))??[]){const ox=Math.floor(a/tiles),oz=Math.floor(b/tiles);quad(p,ox,oz)}
     flush()
    }
    target.scissorTest=false;renderer.setRenderTarget(target);cx=i;cz=j
   }
   for(const p of fresh)if(Math.abs(p.x-x)<span*.5&&Math.abs(p.z+s)<span*.5)wrapped(p)
   flush();fresh.length=0
   if(filled>=2){
    // Falling snow slowly fills the prints.
    const keep=Math.exp(-filled*.012);fill.material.uniforms.keep.value=keep;renderer.render(wipe,camera);for(const p of all)p.deep*=keep;filled=0
   }
   renderer.setRenderTarget(kept);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows;renderer.setClearColor(colour,alpha)
   treads.box.value.set(x,-s,span/2-tile,1)
  }
 }
}

// Adds the prints to a ground shader that blends eight surfaces into cSum, nSum and gN.
export function treadGround(s){
 Object.assign(s.uniforms,{treadMap:treads.map,treadBox:treads.box,treadSize:treads.size,treadSun:treads.sun,snowfall,wetness,raining,rainTime:moment})
 let f=s.fragmentShader
 if(!f.includes('uniform float snowfall'))f=f.replace('#include <common>','#include <common>\nuniform float snowfall;')
 if(!f.includes('float laidSnow'))f=f.replace('#include <common>','#include <common>\n'+settled)
 f=f.replace('#include <common>',`#include <common>
  uniform sampler2D treadMap;uniform vec4 treadBox;uniform float treadSize;uniform vec3 treadSun;uniform float wetness,raining,rainTime;
  float tHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float tNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tHash(i),tHash(i+vec2(1.,0.)),f.x),mix(tHash(i+vec2(0.,1.)),tHash(i+vec2(1.,1.)),f.x),f.y);}
  // Height and slope together, for snow relief.
  vec3 tHill(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=tHash(i),b=tHash(i+vec2(1.,0.)),c=tHash(i+vec2(0.,1.)),e=tHash(i+vec2(1.,1.));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y,d*vec2(b-a+(a-b-c+e)*u.y,c-a+(a-b-c+e)*u.x));}
  float tPool=0.,tWet=0.,tGlint=0.;
  // Rings spreading from drops, as a slope.
  vec2 tRings(vec2 p){vec2 sum=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?5.:7.3)+float(k)*17.3,c=floor(q);float a=tHash(c),t=fract(rainTime*(.9+.5*a)+a*7.);vec2 o=fract(q)-.5-(vec2(tHash(c+3.1),tHash(c+7.7))-.5)*.5;float d=length(o),w=d-t*.42;sum+=o/max(d,.01)*sin(w*70.)*exp(-w*w*420.)*(1.-t)*step(d,.48);}return sum;}
  float tSnow=0.,tSoft=0.,tDry=0.,tDeep=0.,tLit=1.;
  float treadAt(vec2 q){return texture(treadMap,q/treadSize).r;}`)
 // Snow ends in ragged tongues, not in a soft blur.
 f=f.replace('for(int i=0;i<8;i++){ if(w[i]<.02) continue;',`{float all=0.;for(int i=0;i<8;i++)all+=w[i];float part=w[7]/max(all,1e-3);if(part>.02&&part<.98)w[7]*=smoothstep(.3,.62,part+(tNoise(xz*.31)-.5)*.62+(tNoise(xz*1.9)-.5)*.34);}
   for(int i=0;i<8;i++){ if(w[i]<.02) continue;`)
 f=f.replace('tot+=a;','tot+=a; if(i==7)tSnow+=a;else if(i==5||i==3)tSoft+=a;else if(i<3)tDry+=a;')
 // Straight after the ground's own colour and normal are known.
 f=f.replace('#include <roughnessmap_fragment>',`
  {
   vec2 rel=abs(vW.xz-treadBox.xy);float away=length(vW-cameraPosition);
   float shown=treadBox.w*(1.-smoothstep(treadBox.z*.86,treadBox.z,max(rel.x,rel.y)))*smoothstep(.45,.75,normalize(vN).y);
   float fresh=laidSnow(vW.xz),snowy=clamp(tSnow/max(tot,1e-4)+fresh,0.,1.),give=snowy+(tSoft*.2+tDry*.13)/max(tot,1e-4)*(1.-snowy);
   // Prints in earth show only close by; prints in snow carry further.
   shown*=1.-smoothstep(mix(10.,17.,snowy),mix(15.,25.,snowy),away);
   // Snow evens out what it covers.
   gN*=1.-.8*fresh;
   if(shown*give>.01){
    vec3 eye=normalize(cameraPosition-vW);vec2 slide=eye.xz/max(eye.y,.4);float D=mix(.016,.056,snowy);
    vec2 q=vW.xz;float hh=treadAt(q);
    // Look down into the print rather than at a flat picture of it.
    if(away<7.)for(int i=0;i<4;i++){q=vW.xz+slide*hh*D;hh=treadAt(q);}
    float e=treadSize*.0006+away*.0007;
    vec2 g=vec2(treadAt(q+vec2(e,0.))-treadAt(q-vec2(e,0.)),treadAt(q+vec2(0.,e))-treadAt(q-vec2(0.,e)))*D/(2.*e);
    gN+=vec3(-g.x,0.,-g.y)*shown*mix(.5,.95,snowy);
    vec2 toSun=treadSun.xz/max(treadSun.y,.3);float wall=0.,shut=0.;
    // Less sky reaches the bottom of a print, whatever the weather.
    if(away<16.&&snowy>.1){vec2 o=vec2(.034,0.);shut=clamp((max(0.,treadAt(q+o)-hh)+max(0.,treadAt(q-o)-hh)+max(0.,treadAt(q+o.yx)-hh)+max(0.,treadAt(q-o.yx)-hh))*.34,0.,1.);}
    if(away<9.)for(int i=1;i<4;i++){float r=.014*float(i);wall=max(wall,(treadAt(q+toSun*r)-hh)*D-r);}
    tDeep=clamp(-hh,0.,1.)*shown*snowy;tLit=(1.-smoothstep(.0,.012,wall)*shown*mix(.25,.5,snowy))*(1.-shut*shown*mix(.2,.42,snowy));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.565,.71),tDeep*.86)*mix(1.,.8,clamp(-hh,0.,1.)*shown*(1.-snowy)*give*4.)*tLit;
    diffuseColor.rgb+=clamp(hh,0.,.3)*shown*snowy*.2;
   }
   if(snowy>.04){
    // Wind-packed snow: soft drifts, ripples across the wind, and grain close by.
    float near=1.-smoothstep(18.,70.,away);vec2 w=mat2(.83,-.56,.56,.83)*vW.xz;
    vec3 drift=tHill(w*vec2(.42,.17)),ripple=tHill(w*vec2(2.6,.75)+drift.x*2.2);
    vec2 slope=(drift.yz*vec2(.42,.17)*.7+ripple.yz*vec2(2.6,.75)*.05)*near;
    // Lumps over what lies beneath, and trampled edges on the path.
    if(away<30.){float k=1.-smoothstep(12.,30.,away);slope+=(tHill(w*1.35+7.).yz*1.35*.075+tHill(w*5.2).yz*5.2*.022*(.25+trodden))*k;}
    if(away<9.){vec3 grain=tHill(vW.xz*46.);slope+=grain.yz*.05*(1.-smoothstep(3.,9.,away));}
    // The print was pressed after the wind had its way.
    gN.xz-=(slope*mat2(.83,-.56,.56,.83))*snowy*(1.-tDeep*.8);
    diffuseColor.rgb*=mix(vec3(1.),snowTone(vW.xz)*(1.+(.16*(drift.x-.5)+.1*(ripple.x-.5))*near)/vec3(.84,.88,.93),snowy);
   }
   float level=normalize(vN).y;tWet=wetness*(1.-snowy)*smoothstep(.2,.7,level);
   if(tWet>.01){
    // Water gathers in the hollows of flat ground, prints included.
    float hollow=tNoise(vW.xz*.55)*.62+tNoise(vW.xz*1.9+5.)*.26+tNoise(vW.xz*6.3)*.12;
    tPool=smoothstep(.62,.7,hollow+.09*wetness-.09)*smoothstep(.955,.992,level)*smoothstep(.45,.95,tWet)*(1.-smoothstep(45.,80.,away));
    diffuseColor.rgb*=mix(1.,.6,tWet)*mix(1.,.72,tPool);
    gN*=1.-tPool*.97;
    if(tPool>.01&&away<16.)gN.xz+=tRings(vW.xz)*.5*tPool*raining*(1.-smoothstep(9.,16.,away));
   }
   if(snowy>.3&&away<26.){
    // Ice crystals catch the sun one at a time as the eye moves.
    vec2 cell=floor(vW.xz*(away<7.?170.:80.));float a=tHash(cell);
    if(a>.965){float b=tHash(cell+31.7);tGlint=pow(max(0.,sin(b*61.+dot(normalize(cameraPosition-vW),vec3(37.,19.,29.))*(3.+4.*b))),40.)*snowy*(1.-smoothstep(12.,26.,away))*(1.-tDeep);}
   }
  }
  #include <roughnessmap_fragment>
  roughnessFactor=mix(mix(roughnessFactor,.5,tWet),.05,tPool);`)
 f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS>0
   reflectedLight.directSpecular+=directLight.color*tGlint*1.6;
  #endif`)
 s.fragmentShader=f
}
