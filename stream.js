// Running water for any trek: give it lines that descend, and it lays one unbroken surface over them. The same
// water is clear where it is slow, white where it is steep and churns where it lands, so a fall and the pool
// under it are never two different things. Drawn in a pass of its own, after everything else, so that it can
// show the bed through the shallows and mirror what is really there.
import * as T from 'three'
import {walkers} from './materials.js'

export const WET=6
// What the water pass hands over: the picture without water, its distances in alpha, and whether it is there.
export const view={under:{value:null},on:{value:0},size:{value:new T.Vector2(1,1)},turn:{value:0}}
const time={value:0},haze={value:new T.Color()},rings={value:Array.from({length:12},()=>new T.Vector4(0,0,-99,0))}
const levels=new Map(),cell=(x,s)=>Math.floor(x*2)+16384*Math.floor(s*2)
let ring=0
// Height of the water at a place, or -Infinity on dry land.
export const waterLevel=(x,s)=>levels.get(cell(x,s))??-Infinity
// Nothing takes root in running water, nor right at its edge.
export const wet=(x,s,y,edge=.5)=>[[0,0],[edge,0],[-edge,0],[0,edge],[0,-edge]].some(([a,b])=>waterLevel(x+a,s+b)>y-.05)
export function splash(x,s,strength=1){rings.value[ring=(ring+1)%12].set(x,-s,time.value,strength)}
// How near running water is, 0 to 1, for its sound.
const spots=[]
export function murmur(x,s){let most=0;for(const [X,S,loud] of spots){const d=Math.abs(X-x)+Math.abs(S-s);if(d<60)most=Math.max(most,loud*Math.max(0,1-Math.hypot(X-x,S-s)/42)**1.6)}return most}

const {smoothstep,lerp,clamp}=T.MathUtils
const noise=`
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
// Noise with its own slope, so light on the waves stays smooth.
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=hh(i),b=hh(i+vec2(1,0)),c=hh(i+vec2(0,1)),e=hh(i+1.);return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x)));}`

let material
export function streamMaterial(){
 if(material)return material
 material=new T.MeshStandardMaterial({name:'stream',color:'#ffffff',roughness:.1,transparent:true,blending:T.NoBlending,side:T.DoubleSide})
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{under:view.under,underOn:view.on,screen:view.size,turnNoise:view.turn,uT:time,walkers,rings})
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 flow;attribute vec3 way;attribute float wave_,cover;varying float vCover;varying vec4 vFlow;varying vec3 vWay,vW;varying vec2 wuv;uniform float uT;${noise}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vFlow=flow;vWay=way;wuv=uv;vCover=cover;
   // Falling water has body: it stands out from the rock, with lumps that travel down it.
   {float far=1.-smoothstep(60.,140.,distance(position,cameraPosition)),mid=1.-pow(min(1.,abs(wave_)),2.);
    float lump=nd(vec2(uv.x*1.3+9.,uv.y*.55-uT*3.4)).x*.65+nd(vec2(uv.x*2.9,uv.y*1.2-uT*5.)).x*.35;
    transformed+=normalize(normal*.6+vec3(way.x,.25,way.y))*flow.x*mid*(.1+.34*lump*far);
    // The boil under a fall heaves.
    transformed.y+=flow.y*mid*far*.2*(nd(vec2(uv.x*1.7,uv.y*1.7-uT*1.6)).x-.4);}`)
   .replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec4 vFlow;varying vec3 vWay,vW;varying vec2 wuv;uniform sampler2D under;uniform float underOn,uT,turnNoise;uniform vec2 screen;
   uniform vec4 walkers[3],rings[12];uniform mat4 projectionMatrix;${noise}
   float waveH,foam,thick,cover;vec2 waveS;vec3 bed;
   // Waves seen at two moments and blended, so that they can run at any speed without ever smearing.
   vec3 layer(vec2 p,vec2 k,float speed,float at){return nd((p-vec2(0.,speed*at))*k);}
   void current(vec2 p,float speed,float steep,out float h,out vec2 g,out float strand){
    float a=fract(uT*.8),b=fract(uT*.8+.5),w=abs(1.-2.*a),T=1.25;h=0.;g=vec2(0.);strand=0.;
    for(int i=0;i<2;i++){
     float ph=(i==0?a:b)-.5,m=i==0?1.-w:w;vec2 q=p+float(i)*vec2(7.3,3.1)+floor(uT*.8+float(i)*.5)*vec2(1.7,5.3);
     float along=mix(1.,.34,steep);
     vec3 n1=layer(q,vec2(.9,.8*along),speed,ph*T),n2=layer(q+n1.x*.5,vec2(2.3,1.9*along),speed*1.1,ph*T),n3=layer(q+n2.x*.3,vec2(6.1,4.6*along),speed*1.2,ph*T);
     h+=m*(n1.x*.5+n2.x*.32+n3.x*.18);
     g+=m*(n1.yz*vec2(.9,.8*along)*.5+n2.yz*vec2(2.3,1.9*along)*.32+n3.yz*vec2(6.1,4.6*along)*.18);
     strand+=m*(nd((q-vec2(0.,speed*ph*T))*vec2(5.,.45)).x*.5+nd((q-vec2(0.,speed*1.15*ph*T))*vec2(13.,1.5)).x*.32+nd((q-vec2(0.,speed*1.3*ph*T))*vec2(29.,5.)).x*.18);
    }}
   // Follows a mirrored ray through the picture until it meets something.
   vec4 mirror(vec3 o,vec3 r,float grain){
    float t=.12+.25*grain,go=.3;
    for(int i=0;i<20;i++){
     vec3 q=o+r*t;if(q.z>-.15)break;
     vec4 c=projectionMatrix*vec4(q,1.);vec2 at=c.xy/c.w*.5+.5;
     if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.))))break;
     float gap=-q.z-texture2D(under,at).a;
     if(gap>0.&&gap<go*1.6+.35){
      float lo=t-go,hi=t;
      for(int k=0;k<4;k++){float m=(lo+hi)*.5;vec3 z=o+r*m;vec4 e=projectionMatrix*vec4(z,1.);at=e.xy/e.w*.5+.5;if(-z.z>texture2D(under,at).a)hi=m;else lo=m;}
      vec2 side=smoothstep(vec2(0.),vec2(.08),at)*smoothstep(vec2(0.),vec2(.08),1.-at);
      return vec4(min(texture2D(under,at).rgb,vec3(4.)),side.x*side.y);
     }
     t+=go;go*=1.27;
    }
    return vec4(0.);}`)
   .replace('#include <map_fragment>',`
   float steep=vFlow.x,churn=vFlow.y,away=length(vViewPosition),fine=1.-smoothstep(30.,110.,away),strand;
   current(wuv,vFlow.z,steep,waveH,waveS,strand);
   waveS*=mix(.05+.05*smoothstep(.4,1.4,vFlow.z),.16,max(steep,churn))*mix(.35,1.,fine);strand=mix(.5,strand,1.-smoothstep(90.,260.,away));
   // Rings from feet and splashes, carried off by the current.
   float ringH=0.;
   if(away<40.)for(int i=0;i<12;i++){
    float age=uT-rings[i].z;if(age<0.||age>2.6)continue;
    vec2 off=vW.xz-rings[i].xy-vWay.xy*vFlow.z*.35*age;float d=length(off),front=age*1.05+.08,x=d-front;
    float a=rings[i].w*exp(-age*1.5)*exp(-x*x*22.);
    vec2 out_=off/max(d,.02);float slope=cos(x*26.)*a*.55;
    waveS+=vec2(dot(out_,vec2(-vWay.y,vWay.x)),dot(out_,vWay.xy))*slope;ringH+=a*max(0.,sin(x*26.));
   }
   // Water parts round legs and closes behind them.
   float wake=0.;
   if(away<40.)for(int i=0;i<3;i++){
    vec2 off=vW.xz-walkers[i].xz;float deep=vW.y-walkers[i].y;if(deep<-.1||deep>1.5||dot(off,off)>9.)continue;
    float al=dot(off,vWay.xy),ac=abs(dot(off,vec2(-vWay.y,vWay.x))),run=clamp(vFlow.z*.5,.4,1.6);
    float collar=smoothstep(.17,.03,abs(length(off)-.24)),vee=smoothstep(.13,.02,abs(ac-.16-al*.3))*smoothstep(0.,.2,al)*exp(-al*1.3/run);
    wake=max(wake,max(collar,vee*.9));
   }
   // White: strands on a fall, a boil that thins out below it, a few crests in quick water, lace on the banks.
   vec2 px=gl_FragCoord.xy/screen;float mid=1.-smoothstep(.72,1.05,abs(vWay.z));
   float dist=vViewPosition.z;
   vec4 below=underOn>.5?texture2D(under,px):vec4(0.);thick=underOn>.5?below.a-dist:.5;
   float bank=underOn>.5?smoothstep(.22,.02,thick)*(1.-smoothstep(25.,60.,away)):0.;
   float falling_=smoothstep(.36,.63,strand*(.74+.36*mid)+(waveH-.5)*.35)*smoothstep(.12,.7,steep)*.94;
   float boil=churn*smoothstep(.62-.5*churn,.95-.45*churn,strand*.55+waveH*.6);
   float crest=smoothstep(.52,.72,waveH)*smoothstep(.9,2.4,vFlow.z)*(.4+.6*strand);
   float lace=bank*smoothstep(.5,.72,strand)*.55;
   foam=clamp(max(max(falling_,boil),max(crest,lace))+wake*(.35+.6*strand)+ringH*.25,0.,1.);
   diffuseColor.rgb=vec3(.56,.61,.63)*(.45+.8*strand)*foam;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07,.75,foam);')
   .replace('#include <normal_fragment_maps>',`
   {vec3 al=normalize((viewMatrix*vec4(vWay.x,0.,vWay.y,0.)).xyz),ac=normalize((viewMatrix*vec4(-vWay.y,0.,vWay.x,0.)).xyz);
    if(dot(normal,vViewPosition)<0.)normal=-normal;
    normal=normalize(normal-ac*waveS.x-al*waveS.y);}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+turnNoise);
    vec3 eye_=normalize(vViewPosition),r=reflect(-eye_,normal);
    float F=.02+.98*pow(1.-saturate(dot(normal,eye_)),5.);
    // Between gorge walls only part of the sky can be seen by the water.
    vec3 sky=reflectedLight.indirectSpecular*.55;
    if(underOn>.5&&foam<.8&&away<90.){vec4 m=mirror(-vViewPosition,r,grain);sky=mix(sky,m.rgb*F,m.a);}
    reflectedLight.indirectSpecular=sky*(1.-foam*.8);reflectedLight.directSpecular=min(reflectedLight.directSpecular*(1.-foam*.7),vec3(.45));
    // The bed, bent by the waves, dimmed and tinted by the water over it.
    vec3 tint=mix(vec3(.3,.17,.2),vec3(1.4,.8,.78),vFlow.w);
    float silt=vFlow.w;vec3 milk=mix(vec3(.022,.03,.026),vec3(.19,.24,.24),silt);
    if(underOn>.5){
     vec2 at=px+normal.xy*vec2(1.,1.)*.035*clamp(thick,0.,1.)/max(.6,dist*.18);
     vec4 q=texture2D(under,clamp(at,.001,.999));if(q.a<dist)q=below;
     float deep=clamp((q.a-dist),0.,8.);vec3 pass_=exp(-deep*tint*1.5);
     bed=q.rgb*pass_+milk*skyLight()*(1.-pass_);
    }else bed=mix(vec3(.05,.065,.057),vec3(.17,.23,.23),silt)*skyLight();
    reflectedLight.indirectDiffuse+=bed*(1.-F)*(1.-foam);}`)
   .replace('#include <opaque_fragment>',`#include <opaque_fragment>
   // No hard line where the water meets stone, nor where a stream begins and ends.
   if(underOn>.5)gl_FragColor.rgb=mix(below.rgb,gl_FragColor.rgb,smoothstep(0.,.07+.0015*away,thick)*smoothstep(0.,1.,cover));`)
   .replace('void main() {',`varying float vCover;
   vec3 skyLight(){
    #if NUM_DIR_LIGHTS>0
     return directionalLights[0].color*.16+ambientLightColor*.3+fogColor*.35;
    #else
     return fogColor*.6;
    #endif
   }
   void main() {cover=vCover;`)
 }
 material.customProgramCacheKey=()=>'stream'
 return material
}

const chance=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)}
// Uneven, but smooth: for ragged edges and ledges.
const drift=(v,n)=>{const i=Math.floor(v),f=v-i;return lerp(chance(i+n*57),chance(i+1+n*57),f*f*(3-2*f))}
// lines: [{points:[{x,s,y,half}],silt}], each running downhill; x, s, y in game units, half is half the width.
// silt 0 is a clear forest stream, 1 a glacier river.
export function streams(scene,lines){
 const feet=[],columns=[-1,-.78,-.5,-.25,0,.25,.5,.78,1]
 for(const {points,silt=0} of lines){
  if(points.length<4)continue
  // Round off the corners of the map's lines.
  let p=points.map(q=>({...q}))
  for(let k=0;k<3;k++)p=p.map((q,i)=>i&&i<p.length-1?{...q,x:(p[i-1].x+2*q.x+p[i+1].x)/4,s:(p[i-1].s+2*q.s+p[i+1].s)/4}:q)
  const gap=p.map((q,i)=>i?Math.hypot(q.x-p[i-1].x,q.s-p[i-1].s):0)
  const slope=p.map((_,i)=>{const a=Math.max(0,i-2),b=Math.min(p.length-1,i+2);let l=0;for(let k=a+1;k<=b;k++)l+=gap[k];return Math.max(0,(p[a].y-p[b].y)/Math.max(l,.3))})
  // Steep water comes down in steps: it gathers, then drops. The finer rows give the drops their shape.
  const rows=[];let run=0,beat=0
  for(let i=1;i<p.length;i++){
   const parts=slope[i]>.3?4:2
   for(let k=0;k<parts;k++){
    const f=k/parts,g=lerp(slope[i-1],slope[i],f),x=lerp(p[i-1].x,p[i].x,f),s=lerp(p[i-1].s,p[i].s,f)
    // No two ledges are alike, so their lengths differ.
    const step=clamp(1.3/Math.max(g,.05),1.1,5)*(.6+1.5*chance(Math.floor(beat)*7.1+p[0].x))
    rows.push({x,s,y:lerp(p[i-1].y,p[i].y,f),beat,ledge:step*g*smoothstep(g,.25,.6),half:lerp(p[i-1].half,p[i].half,f),run})
    run+=gap[i]/parts;beat+=gap[i]/parts/step
   }
  }
  const last=rows.length-1
  rows.forEach((q,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(last,i+1)],dx=b.x-a.x,ds=b.s-a.s,l=Math.hypot(dx,ds)||1;q.dx=dx/l;q.ds=ds/l;q.g=Math.max(0,(a.y-b.y)/Math.max(b.run-a.run,.1))})
  const soft=(name,k)=>{for(;k--;){const v=rows.map((q,i)=>(rows[Math.max(0,i-1)][name]+2*q[name]+rows[Math.min(last,i+1)][name])/4);rows.forEach((q,i)=>q[name]=v[i])}}
  soft('g',2);soft('dx',4);soft('ds',4)
  let fall=0,speed=.8,churn=0
  rows.forEach((q,i)=>{
   const d=i?q.run-rows[i-1].run:0
   q.steep=smoothstep(q.g,.15,.8)
   if(q.steep>.35)fall+=i?Math.max(0,rows[i-1].y-q.y):0
   else if(fall>.35){
    // Here a fall lands.
    churn=Math.max(churn,clamp(.45+fall*.3,0,1));feet.push({x:q.x,y:q.y,s:q.s,dx:q.dx,ds:q.ds,half:q.half,power:clamp(fall/2.5,.25,1.6)});fall=0
   }else fall=0
   churn*=Math.exp(-d/2.6);q.churn=churn
   // Water picks up speed on a slope and loses it again in a pool.
   const wanted=.7+silt*.9+4.2*Math.sqrt(q.g);speed+=(wanted-speed)*(1-Math.exp(-d/(wanted>speed?.8:1.8)));q.speed=speed
  })
  // The boil starts just above the foot of the fall.
  for(let i=last-1;i>=0;i--)rows[i].churn=Math.max(rows[i].churn,rows[i+1].churn*Math.exp(-(rows[i+1].run-rows[i].run)*1.8))
  for(let first=0;first<last;first+=96){
   const list=rows.slice(first,first+97);if(list.length<2)break
   const pos=[],uv=[],flow=[],way=[],wave=[],cover=[],index=[]
   list.forEach((q,i)=>{
    const half=q.half*(1-.22*q.steep+.2*q.churn)
    for(const c of columns){
     // Water gathers behind a ledge and drops over it, sooner here and later there.
     const part=((q.beat+.9*drift(c*1.7+q.run*.13,3))%1+1)%1,hold=Math.min(.42,Math.max(0,(part-smoothstep(part,.4,1))*q.ledge))
     const reach=half*c*(.72+.5*drift(q.run*.55,c<0?1:2))
     pos.push(q.x+q.ds*reach,q.y+hold,-(q.s-q.dx*reach));uv.push(c*half,q.run);flow.push(q.steep,q.churn,q.speed,silt);way.push(q.dx,-q.ds,c);wave.push(c)
     cover.push(Math.min(1,Math.min(q.run,rows[last].run-q.run)/1.6))
    }
    if(i)for(let c=0;c<8;c++){const a=(i-1)*9+c;index.push(a,a+1,a+9,a+9,a+1,a+10)}
    for(let u=-half;u<=half;u+=.4){const k=cell(q.x+q.ds*u,q.s-q.dx*u);levels.set(k,Math.max(q.y,levels.get(k)??-Infinity))}
   })
   const g=new T.BufferGeometry()
   for(const [name,v,n] of [['position',pos,3],['uv',uv,2],['flow',flow,4],['way',way,3],['wave_',wave,1],['cover',cover,1]])g.setAttribute(name,new T.Float32BufferAttribute(v,n))
   g.setIndex(index);g.computeVertexNormals()
   const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))
   add(scene,new T.Mesh(g,streamMaterial()))
   for(let i=0;i<list.length;i+=8)spots.push([list[i].x,list[i].s,clamp(.22+silt*.3+list[i].steep*.35+list[i].churn*.3,0,1)])
  }
 }
 if(feet.length)add(scene,spray(feet)).renderOrder=2
 return feet
}
// A still pool in the same water.
export function pool(scene,x,s,y,r){
 const g=new T.CircleGeometry(r,40).rotateX(-Math.PI/2).translate(x,y,-s),n=g.attributes.position.count,fill=(k,v)=>new T.Float32BufferAttribute(Array(n).fill(v).flat(),k)
 for(let i=0;i<n;i++){const p=g.attributes.position;g.attributes.uv.setXY(i,p.getX(i),p.getZ(i))}
 g.setAttribute('flow',fill(4,[0,0,.12,.1]));g.setAttribute('way',fill(3,[1,0,0]));g.setAttribute('wave_',fill(1,[0]));g.setAttribute('cover',fill(1,[1]))
 add(scene,new T.Mesh(g,streamMaterial()))
 for(let u=-r;u<=r;u+=.4)for(let v=-r;v<=r;v+=.4)if(u*u+v*v<r*r)levels.set(cell(x+u,s+v),y)
}
function add(scene,mesh){mesh.layers.set(WET);scene.userData.water=true;scene.add(mesh);return mesh}

// Mist that hangs and drops that jump where falls land. They live in the shader only.
function spray(feet){
 const g=new T.InstancedBufferGeometry(),from=[],seed=[],kind=[];g.setIndex([0,1,2,0,2,3])
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 let r=4177;const rnd=()=>(r=r*16807%2147483647)/2147483647
 for(const f of feet){
  const mist=Math.round(4+7*f.power),drops=Math.round(10+22*f.power)
  for(let i=0;i<mist+drops;i++){
   const u=(rnd()*2-1)*f.half*.75,back=rnd()*.5
   from.push(f.x+f.ds*u-f.dx*back,f.y,-(f.s-f.dx*u-f.ds*back));seed.push(rnd(),rnd(),rnd(),rnd());kind.push(i<mist?0:1,f.power,f.dx,-f.ds)
  }
 }
 g.setAttribute('from',new T.InstancedBufferAttribute(new Float32Array(from),3));g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4));g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(kind),4))
 g.instanceCount=from.length/3
 const mesh=new T.Mesh(g,new T.ShaderMaterial({name:'spray',transparent:true,depthWrite:false,uniforms:{uT:time,under:view.under,underOn:view.on,screen:view.size,haze},vertexShader:`
  attribute vec3 from;attribute vec4 seed,kind;uniform float uT;varying vec2 q;varying float a,dist,mist;varying vec2 cell_;
  void main(){
   q=position.xy;mist=1.-kind.x;cell_=seed.xy*17.;
   float life=mist>.5?mix(2.6,4.4,seed.x):mix(.38,.75,seed.x)*sqrt(kind.y+.35),age=fract(uT/life+seed.w),t=age*life;
   vec3 p=from;vec2 r;float turn=seed.z*6.283;
   if(mist>.5){p+=vec3(kind.z*t*.35+sin(turn)*t*.12,.15+t*.3*(.5+kind.y*.5),kind.w*t*.35+cos(turn)*t*.12);r=vec2(.35+t*.42*(.6+kind.y*.5));a=smoothstep(0.,.25,age)*(1.-age)*(1.-age)*.2;}
   else{float up=mix(1.1,2.9,seed.y)*sqrt(kind.y+.35);vec2 side=vec2(sin(turn),cos(turn))*mix(.2,1.1,seed.y)+kind.zw*.7;p+=vec3(side.x*t,up*t-4.9*t*t,side.y*t);r=vec2(.009+.014*seed.x);a=.75*(1.-age*.5);}
   vec4 v=viewMatrix*vec4(p,1.);dist=-v.z;float far=mist>.5?260.:45.;
   // Drops smaller than a pixel turn faint instead of flickering.
   float least=dist*.0011;if(mist<.5&&r.x<least){a*=r.x/least;r=vec2(least);}
   a*=1.-smoothstep(far*.6,far,dist);v.xy+=q*r;gl_Position=a<.002||dist<.2?vec4(2.,2.,2.,1.):projectionMatrix*v;
  }`,fragmentShader:`uniform sampler2D under;uniform float underOn;uniform vec2 screen;uniform vec3 haze;varying vec2 q,cell_;varying float a,dist,mist;${noise}
  void main(){
   float d=length(q),body=mist>.5?smoothstep(1.,.15,d+(nd(q*1.6+cell_).x-.5)*.7):smoothstep(1.,.3,d);
   if(mist>.5&&underOn>.5)body*=smoothstep(0.,.5,texture2D(under,gl_FragCoord.xy/screen).a-dist);
   body*=a*smoothstep(.3,1.6,dist);if(body<.003)discard;gl_FragColor=vec4(haze*(mist>.5?1.05:1.25),body);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}))
 mesh.frustumCulled=false
 return mesh
}
// Once a frame, before the picture is drawn.
export function flowOn(scene){time.value=performance.now()*.001%3600;haze.value.copy(scene.fog.color);for(const o of scene.children)if(o.isLight)o.layers.enable(WET)}
