// Running water for any trek: give it lines that descend, and it lays one unbroken surface over them. The same
// water is clear where it is slow, white where it is steep and churns where it lands, so a fall and the pool
// under it are never two different things. Drawn in a pass of its own, after everything else, so that it can
// show the bed through the shallows and mirror what is really there.
//
// streams(scene,lines) takes the lines in, pour(scene) builds them once all are known: a line that ends in
// another one runs in under its surface and stirs it up there.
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
// How near a place is to water, 1 at the edge and 0 a few metres off, or how much spray of a fall drifts over
// it. Stones there stay damp and grow moss.
const showers=[]
export function dampness(x,s,y,reach=4){
 let least=reach
 for(let r=0;r<reach;r+=.8)for(let i=0;i<(r?8:1);i++){
  const h=waterLevel(x+r*Math.cos(i*.785),s+r*Math.sin(i*.785))
  if(h>y-2.2&&h<y+1.5)least=Math.min(least,r+Math.max(0,y-h)*.7)
 }
 return Math.max(1-least/reach,shower(x,s,y))
}
// How much spray of falls drifts over a place, 0 to 1.
export function shower(x,s,y){
 let most=0
 for(const f of showers){const far=2+f.power*2.4,dx=Math.abs(f.x-x),ds=Math.abs(f.s-s);if(dx<far&&ds<far&&Math.abs(f.y-y)<far)most=Math.max(most,Math.min(1,1.3*(1-Math.hypot(dx,ds)/far)))}
 return most
}
// The moist air along a river or lake, wider and weaker.
export function moist(x,s,y){
 for(const r of [3,6,10,15])for(let i=0;i<8;i++)if(Math.abs(waterLevel(x+r*Math.cos(i*.785+r),s+r*Math.sin(i*.785+r))-y)<8)return 1-r/20
 return 0
}
// Whether water lies within a few steps and not too far below: a bank one can climb down.
export function beside(x,s,y){
 for(let r=0;r<3.5;r+=1.1)for(let i=0;i<(r?8:1);i++){const d=y-waterLevel(x+r*Math.cos(i*.785),s+r*Math.sin(i*.785));if(d>-1.2&&d<3)return true}
 return false
}
export const rippling=rings,ringTime=time
export function splash(x,s,strength=1){rings.value[ring=(ring+1)%12].set(x,-s,time.value,strength)}
// Still water that is drawn elsewhere, so that feet know about it.
export function flooded(x,s,y){const k=cell(x,s);levels.set(k,Math.max(y,levels.get(k)??-Infinity))}
// How near running water is, 0 to 1, for its sound.
const spots=[]
export function murmur(x,s){let most=0;for(const [X,S,loud] of spots){const d=Math.abs(X-x)+Math.abs(S-s);if(d<60)most=Math.max(most,loud*Math.max(0,1-Math.hypot(X-x,S-s)/42)**1.6)}return most}

const {smoothstep,lerp,clamp}=T.MathUtils
const noise=`
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),u.x),mix(hh(i+vec2(0,1)),hh(i+1.),u.x),u.y);}`

// Two small pictures hold every pattern of the water, made once. Reading them is cheaper than working the noise
// out for each pixel, and their smaller copies keep far water calm instead of letting it flicker.
let tiles
function patterns(){
 if(tiles)return tiles
 const N=256,wrap=(v,n)=>(v%n+n)%n,rnd=(x,y,k)=>{const v=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return v-Math.floor(v)}
 // Noise that repeats after n cells, with the same number of cells along both sides.
 const layer=(n,k)=>(x,y)=>{
  const u=x*n/N,v=y*n/N,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=f*f*(3-2*f),b=g*g*(3-2*g),h=(p,q)=>rnd(wrap(i+p,n),wrap(j+q,n),k)
  return lerp(lerp(h(0,0),h(1,0),a),lerp(h(0,1),h(1,1),a),b)
 }
 const sum=(...parts)=>(x,y)=>{let v=0,w=0;for(const [f,k] of parts){v+=f(x,y)*k;w+=k}return v/w}
 const clump=sum([layer(8,1),.5],[layer(16,2),.3],[layer(32,3),.2]),fine=sum([layer(32,4),.45],[layer(64,5),.35],[layer(128,6),.2])
 // Foam that drifts away tears into a lace: white threads round open cells.
 const cells=10,web=(x,y)=>{
  const u=x*cells/N,v=y*cells/N;let a=9,b=9
  for(let i=Math.floor(u)-1;i<u+1;i++)for(let j=Math.floor(v)-1;j<v+1;j++){
   const p=wrap(i,cells),q=wrap(j,cells),d=Math.hypot(i+.1+.8*rnd(p,q,7)-u,j+.1+.8*rnd(p,q,8)-v)
   if(d<a){b=a;a=d}else if(d<b)b=d
  }
  return 1-Math.min(1,(b-a)*2.6)
 }
 const foam=new Uint8Array(N*N*4),wave=new Uint8Array(N*N*4),height=new Float32Array(N*N)
 const swell=sum([layer(5,11),.44],[layer(11,12),.27],[layer(23,13),.17],[layer(47,14),.12])
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
  foam[k*4]=255*clamp((clump(x,y)-.5)*1.7+.5,0,1);foam[k*4+1]=255*clamp((fine(x,y)-.5)*1.9+.5,0,1);foam[k*4+2]=255*web(x,y);foam[k*4+3]=255
  height[k]=swell(x,y)
 }
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
  const h=(a,b)=>height[wrap(y+b,N)*N+wrap(x+a,N)]
  wave[k*4]=255*clamp(.5+(h(1,0)-h(-1,0))*5,0,1);wave[k*4+1]=255*clamp(.5+(h(0,1)-h(0,-1))*5,0,1);wave[k*4+2]=255*clamp((height[k]-.5)*1.8+.5,0,1);wave[k*4+3]=255
 }
 const picture=data=>{const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
 return tiles={foam:{value:picture(foam)},wave:{value:picture(wave)}}
}

let material
export function streamMaterial(){
 if(material)return material
 const {foam,wave}=patterns()
 material=new T.MeshStandardMaterial({name:'stream',color:'#ffffff',roughness:.1,transparent:true,blending:T.NoBlending,side:T.DoubleSide,forceSinglePass:true})
 material.onBeforeCompile=s=>{
  // flow: steepness, churn, speed, silt. way: direction, place across, how far the stream has begun. trip: seconds on its way, seed.
  Object.assign(s.uniforms,{under:view.under,underOn:view.on,screen:view.size,turnNoise:view.turn,uT:time,walkers,rings,foamTile:foam,waveTile:wave})
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 flow,way;attribute vec2 trip;varying vec2 vTrip;varying vec4 vFlow,vWay;varying vec3 vW;varying vec2 wuv;varying float vTilt;uniform float uT;${noise}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vFlow=flow;vWay=way;wuv=uv;vTrip=trip;vTilt=normal.y;
   // Falling water has body: it stands out from the rock, with lumps that travel down it.
   {float far=1.-smoothstep(60.,140.,distance(position,cameraPosition)),mid=1.-pow(min(1.,abs(way.z)),2.),at=trip.x-uT;
    float lump=vn(vec2(uv.x*1.3+9.,at*2.6))*.65+vn(vec2(uv.x*3.1,at*6.1))*.35;
    transformed+=normalize(normal*.6+vec3(way.x,.25,way.y))*flow.x*mid*(.08+.34*lump*far);
    // The boil under a fall heaves.
    transformed.y+=flow.y*mid*far*.22*(vn(vec2(uv.x*1.7,uv.y*1.7-uT*1.6))-.4);}`)
   .replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec4 vFlow,vWay;varying vec3 vW;varying vec2 wuv,vTrip;varying float vTilt;uniform sampler2D under,foamTile,waveTile;uniform float underOn,uT,turnNoise;uniform vec2 screen;
   uniform vec4 walkers[3],rings[12];uniform mat4 projectionMatrix;
   float waveH,foam,thick,relief,sheet,through;vec2 waveS;vec3 bed;
   // Waves seen at two moments and blended, so that they can run at any speed without ever smearing.
   void current(vec2 p,float speed,float steep,out float h,out vec2 g){
    float a=fract(uT*.8),b=fract(uT*.8+.5),w=abs(1.-2.*a),T=1.25,along=mix(1.,.4,steep);h=0.;g=vec2(0.);
    for(int i=0;i<2;i++){
     float ph=(i==0?a:b)-.5,m=i==0?1.-w:w;vec2 q=p+float(i)*vec2(7.3,3.1)+floor(uT*.8+float(i)*.5)*vec2(1.7,5.3)-vec2(0.,speed*ph*T);
     vec3 n1=texture2D(waveTile,q*vec2(.17,.15*along)).xyz-.5,n2=texture2D(waveTile,(q.yx+n1.z*.6)*vec2(.43*along,.47)-uT*.013).xyz-.5;
     h+=m*(n1.z*.62+n2.z*.38);g+=m*(n1.xy*vec2(1.,along)+n2.yx*vec2(1.,along)*.8);
    }
    h+=.5;}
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
   float churn=vFlow.y,away=length(vViewPosition),fine=1.-smoothstep(30.,110.,away);
   // White where the water really drops, clear on the ledges between.
   float steep=vFlow.x*mix(1.,smoothstep(.985,.8,abs(vTilt)),.55*fine);
   current(wuv,vFlow.z,steep,waveH,waveS);
   waveS*=mix(.3+.32*smoothstep(.4,1.4,vFlow.z),.9,max(steep,churn))*mix(.35,1.,fine);
   // Patterns are read by the time the water has been on its way, so they ride with it: drawn out where it
   // races, packed where it slows down, exactly as foam is.
   vec2 ride=vec2(wuv.x,vTrip.x-uT);
   vec4 f1=texture2D(foamTile,ride*vec2(.62,.47)+vTrip.y),f2=texture2D(foamTile,ride.xy*vec2(1.73,1.13)+f1.r*.09+.37);
   float strand=f1.r*.46+f2.r*.3+f2.g*.24;
   // Falling water is made of threads, long and fine, with darker water between them.
   if(steep>.05&&away<120.){vec4 f5=texture2D(foamTile,ride*vec2(1.9,.33)+f1.r*.05+.61),f6=texture2D(foamTile,ride*vec2(4.7,.74)-f1.g*.02);
    // The further it has dropped, the more it breaks up into billows of white.
    float whole=f1.r*.3+f5.r*.24+f5.g*.2+f6.g*.26,burst=smoothstep(3.2,8.,vFlow.z);
    strand=mix(strand,mix(whole,.1+f1.r*.5+f2.r*.3+f6.g*.2,burst*.8),smoothstep(.1,.5,steep));}
   vec2 calm=vec2(wuv.x+.5*sin(wuv.y*.7),ride.y*mix(1.,.6,steep));
   vec4 f3=texture2D(foamTile,calm*vec2(.34,.3)+f1.r*.05),f4=texture2D(foamTile,calm*vec2(.9,.83)-f3.r*.06);
   float lace=max(f3.b,f4.b*.85)*(.55+.6*f4.r);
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
   // White: strands on a fall, a boil that tears into lace below it, a few crests in quick water, lace on the banks.
   vec2 px=gl_FragCoord.xy/screen;float mid=1.-smoothstep(.55,1.05,abs(vWay.z)+(f1.r-.5)*.5);
   float dist=vViewPosition.z;
   vec4 below=underOn>.5?texture2D(under,px):vec4(0.);thick=underOn>.5?below.a-dist:.5;
   float bank=underOn>.5?smoothstep(.22,.02,thick)*(1.-smoothstep(25.,60.,away)):0.;
   float falling_=smoothstep(.34,.72,strand+mid*.32-.06)*smoothstep(.08,.55,steep);
   float froth=f4.r*.4+f2.r*.3+f2.g*.3,boil=smoothstep(.94-churn*.95,1.34-churn*.8,froth+.24);
   float far_=sqrt(churn),torn=smoothstep(1.02-far_*.8,1.3-far_*.62,lace+.12)*smoothstep(.02,.2,churn);
   float crest=smoothstep(.62,.86,waveH)*smoothstep(1.1,2.6,vFlow.z)*(.25+.75*froth);
   foam=clamp(max(max(falling_,max(boil,torn*.8)),max(crest,bank*smoothstep(.45,.75,lace)*.5))+wake*(.3+.6*froth)+ringH*.22,0.,1.);
   relief=mix(froth,strand,smoothstep(.1,.5,steep));
   // How much of a fall is water at all: the rock shows between its strands and its edges are torn.
   // Stones in the lip part it into strands that stay where they are.
   float parted=texture2D(foamTile,vec2(wuv.x*.21+vTrip.y*3.7,wuv.y*.012+vTrip.y)).r;
   sheet=mix(1.,smoothstep(.16,.46,strand+mid*.42-.1-.4*smoothstep(.44,.26,parted)),smoothstep(.25,.7,steep));
   diffuseColor.rgb=mix(vec3(.17,.23,.27),vec3(.8,.84,.86),smoothstep(.2,.8,relief))*foam;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07,.7,foam);')
   .replace('#include <normal_fragment_maps>',`
   {vec3 al=normalize((viewMatrix*vec4(vWay.x,0.,vWay.y,0.)).xyz),ac=normalize((viewMatrix*vec4(-vWay.y,0.,vWay.x,0.)).xyz);
    if(dot(normal,vViewPosition)<0.)normal=-normal;
    normal=normalize(normal-ac*waveS.x-al*waveS.y);
    // Foam and falling water catch the light on every clump.
    if(foam>.05&&away<60.){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1),b=.11*foam*(1.-smoothstep(25.,60.,away));
     vec3 slope=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2)*b;normal=normalize(max(abs(det),1e-9)*normal-slope);}}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+turnNoise);
    vec3 eye_=normalize(vViewPosition),r=reflect(-eye_,normal);
    float F=.02+.98*pow(1.-saturate(dot(normal,eye_)),5.);
    // Between gorge walls only part of the sky can be seen by the water.
    vec3 sky=reflectedLight.indirectSpecular*.55;
    if(underOn>.5&&foam<.8&&away<90.){vec4 m=mirror(-vViewPosition,r,grain);sky=mix(sky,m.rgb*F,m.a);}
    reflectedLight.indirectSpecular=sky*(1.-foam*.8);reflectedLight.directSpecular=min(reflectedLight.directSpecular*(1.-foam*.7),vec3(.45));
    #if NUM_DIR_LIGHTS>0
     // Sunlight shines through falling water from behind.
     reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*foam*(.05+.3*pow(saturate(dot(-eye_,directionalLights[0].direction)),4.));
    #endif
    // The bed, bent by the waves, dimmed and tinted by the water over it.
    vec3 tint=mix(vec3(.3,.17,.2),vec3(1.4,.8,.78),vFlow.w);
    float silt=vFlow.w;vec3 milk=mix(vec3(.022,.03,.026),vec3(.19,.24,.24),silt);
    if(underOn>.5){
     vec2 at=px+normal.xy*vec2(1.,1.)*.035*clamp(thick,0.,1.)/max(.6,dist*.18);
     vec4 q=texture2D(under,clamp(at,.001,.999));if(q.a<dist)q=below;
     float deep=clamp((q.a-dist),0.,8.);vec3 pass_=exp(-deep*tint*1.5);
     bed=q.rgb*pass_+milk*skyLight()*(1.-pass_);
    }else{
     // Without a look at the bed the depth is guessed from the place across, and the ground shines through.
     float c=min(1.,abs(vWay.z)),deep=.25+1.5*(1.-c*c);vec3 pass_=exp(-deep*(tint*1.5+vec3(.16,.13,.13)));
     bed=mix(vec3(.1,.165,.16),vec3(.2,.27,.27),silt)*skyLight()*(1.-pass_)*1.5;
     through=dot(pass_,vec3(.33))*(1.-F)*(1.-foam)*(1.-clamp(churn*.75+steep*.5,0.,.72));
    }
    // Water full of air is milky, even where it carries no foam.
    bed=mix(bed,vec3(.42,.53,.54)*skyLight(),clamp(churn*.75+steep*.5,0.,.72)*smoothstep(0.,.25,thick));
    reflectedLight.indirectDiffuse+=bed*(1.-F)*(1.-foam);}`)
   .replace('#include <opaque_fragment>',`#include <opaque_fragment>
   // No hard line where the water meets stone, nor where a stream begins and ends.
   if(underOn>.5)gl_FragColor.rgb=mix(below.rgb,gl_FragColor.rgb,smoothstep(0.,.07+.0015*away,thick)*smoothstep(0.,1.,vWay.w)*sheet);
   else{float solid=max(1.-through,.04);gl_FragColor=vec4(gl_FragColor.rgb/solid,solid*sheet*smoothstep(0.,1.,vWay.w)*smoothstep(1.,.88,abs(vWay.z)));}`)
   .replace('void main() {',`
   vec3 skyLight(){
    #if NUM_DIR_LIGHTS>0
     return directionalLights[0].color*.16+ambientLightColor*.3+fogColor*.35;
    #else
     return fogColor*.6;
    #endif
   }
   void main() {`)
 }
 material.customProgramCacheKey=()=>'stream'
 return material
}

const chance=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)}
// Uneven, but smooth: for ragged edges and ledges.
const drift=(v,n)=>{const i=Math.floor(v),f=v-i;return lerp(chance(i+n*57),chance(i+1+n*57),f*f*(3-2*f))}
const columns=[-1,-.78,-.5,-.25,0,.25,.5,.78,1]
// Turns a slope into what a mountain stream really does: a pool, a lip, a drop, the next pool. points as for
// streams(), about .8 apart. Hands back the water's points, the level of the bed at every given point, and the drops.
// rapid: how often white water on a slope takes the place of a step, 0 to 1. proud: the rock cannot be cut, so the water keeps its height and leaps out from ledges in front of it.
export function tumble(points,{calm=()=>false,most=3.4,proud=false,rapid=0}={}){
 const p=points.map(q=>({...q}));for(let k=0;k<3;k++){const v=p.map((q,i)=>i&&i<p.length-1?[(p[i-1].x+2*q.x+p[i+1].x)/4,(p[i-1].s+2*q.s+p[i+1].s)/4]:[q.x,q.s]);p.forEach((q,i)=>{[q.x,q.s]=v[i]})}
 const last=p.length-1,run=[0];for(let i=1;i<=last;i++)run[i]=run[i-1]+Math.hypot(p[i].x-p[i-1].x,p[i].s-p[i-1].s)
 const g=p.map((_,i)=>{const a=Math.max(0,i-3),b=Math.min(last,i+3);return (p[a].y-p[b].y)/Math.max(.3,run[b]-run[a])}),y=p.map(q=>q.y),out=[],drops=[]
 let i=0
 while(i<=last){
  const q=p[i];out.push({x:q.x,s:q.s,y:y[i],half:q.half})
  if(i>=last||g[i]<.2||calm(q)){i++;continue}
  // A river also runs down long slopes of white water between its pools; steps alone look like a staircase from afar.
  if(chance(i*1.93+p[0].x*3+5)<rapid){const to=run[i]+4+7*chance(i*5.3+p[0].x);i++;while(i<last&&run[i]<to&&!calm(p[i])){out.push({x:p[i].x,s:p[i].s,y:y[i],half:p[i].half*(1+.12*chance(i*2.1))});i++}continue}
  // How far to the next lip: far on gentle ground, near on steep, never twice the same.
  const long=Math.min((1.9+2.8*chance(i*3.7+p[0].x))*(1+.5*Math.max(0,.5-g[i])),most/g[i])
  let j=i+1;while(j<last&&run[j]-run[i]<long)j++
  while(j<last&&calm(p[j]))j++
  if(proud){
   // Along the ledge, then down to where the slope is at the next one.
   const top=y[i];for(let k=i+1;k<j;k++){y[k]=top-.02*(run[k]-run[i]);out.push({x:p[k].x,s:p[k].s,y:y[k],half:p[k].half})}
   const q0=p[j-1],n=p[j],l=Math.hypot(n.x-q0.x,n.s-q0.s)||1,dx=(n.x-q0.x)/l,ds=(n.s-q0.s)/l,fall=y[j-1]-p[j].y,parts=Math.ceil(fall/.3)+1
   if(j-1===i)out.pop();for(let k=j-1===i?0:1;k<parts;k++){const t=k/parts;out.push({x:q0.x+dx*l*t,s:q0.s+ds*l*t,y:lerp(y[j-1],p[j].y,t*t),half:q0.half*(1+.2*t)})}
   drops.push({x:q0.x,s:q0.s,y:y[j-1],fall,dx,ds,half:q0.half});y[j]=p[j].y;i=j;continue
  }
  const level=p[j].y,fall=y[i]-level;for(let k=i+1;k<=j;k++)y[k]=level-.012*(run[k]-run[j])
  if(fall>.22){
   const n=p[i+1],l=Math.hypot(n.x-q.x,n.s-q.s)||1,dx=(n.x-q.x)/l,ds=(n.s-q.s)/l,wide=Math.min(.75*l,.1+.27*Math.sqrt(fall)),parts=Math.ceil(fall/.22)+1,foot=y[i+1]
   for(let k=1;k<=parts;k++){const t=k/parts;out.push({x:q.x+dx*wide*t,s:q.s+ds*wide*t,y:lerp(y[i],foot,t*t),half:q.half*(1-.16*Math.sin(t*2.6))})}
   drops.push({x:q.x,s:q.s,y:y[i],fall:y[i]-foot,dx,ds,half:q.half})
  }
  i++
  while(i<j){out.push({x:p[i].x,s:p[i].s,y:y[i],half:p[i].half*1.12});i++}
 }
 // The ground steps down just before the water does, so that the water falls in front of it.
 return {points:out,level:y,bed:y.map((v,k)=>Math.min(v,y[Math.min(last,k+1)])),drops}
}
let waiting=[]
// lines: [{points:[{x,s,y,half}],silt,free}], each running downhill; x, s, y in game units, half is half the width.
// silt 0 is a clear forest stream, 1 a glacier river. free: the line is drawn as it is, with its falls through open air. heavy: a great fall, round and whole.
export function streams(scene,lines){
 for(const {points,silt=0,free=false,heavy=false} of lines){
  if(points.length<4)continue
  // Round off the corners of the map's lines.
  let p=points.map(q=>({...q}))
  if(!free)for(let k=0;k<3;k++)p=p.map((q,i)=>i&&i<p.length-1?{...q,x:(p[i-1].x+2*q.x+p[i+1].x)/4,s:(p[i-1].s+2*q.s+p[i+1].s)/4}:q)
  const flat=p.map((q,i)=>i?Math.hypot(q.x-p[i-1].x,q.s-p[i-1].s):0),gap=p.map((q,i)=>i?Math.hypot(flat[i],q.y-p[i-1].y):0)
  const slope=p.map((_,i)=>{const w=free?1:2,a=Math.max(0,i-w),b=Math.min(p.length-1,i+w);let l=0;for(let k=a+1;k<=b;k++)l+=flat[k];return Math.min(9,Math.max(0,(p[a].y-p[b].y)/Math.max(l,.12)))})
  // Steep water comes down in steps: it gathers, then drops. The finer rows give the drops their shape.
  const rows=[];let run=0,beat=0
  for(let i=1;i<p.length;i++){
   const parts=Math.max(1,Math.ceil(gap[i]/(slope[i]>.3?.24:.55)))
   for(let k=0;k<parts;k++){
    const f=k/parts,g=lerp(slope[i-1],slope[i],f),x=lerp(p[i-1].x,p[i].x,f),s=lerp(p[i-1].s,p[i].s,f)
    // No two ledges are alike, so their lengths differ.
    const step=clamp(1.3/Math.max(g,.05),1.1,5)*(.6+1.5*chance(Math.floor(beat)*7.1+p[0].x))
    rows.push({x,s,y:lerp(p[i-1].y,p[i].y,f),beat,ledge:free?0:step*g*smoothstep(g,.25,.6)*smoothstep(g,6,2.5),half:lerp(p[i-1].half,p[i].half,f),run,g})
    run+=gap[i]/parts;beat+=flat[i]/parts/step
   }
  }
  const last=rows.length-1
  rows.forEach((q,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(last,i+1)],dx=b.x-a.x,ds=b.s-a.s,l=Math.hypot(dx,ds);if(l>1e-4){q.dx=dx/l;q.ds=ds/l}else{q.dx=rows[i-1]?.dx??1;q.ds=rows[i-1]?.ds??0}})
  const soft=(name,k)=>{for(;k--;){const v=rows.map((q,i)=>(rows[Math.max(0,i-1)][name]+2*q[name]+rows[Math.min(last,i+1)][name])/4);rows.forEach((q,i)=>q[name]=v[i])}}
  soft('g',free?1:2);soft('dx',4);soft('ds',4)
  for(const q of rows){const l=Math.hypot(q.dx,q.ds)||1;q.dx/=l;q.ds/=l;q.steep=free?smoothstep(q.g,.35,1.3):smoothstep(q.g,.15,.8)}
  // A band wider than its bend would fold over itself.
  rows.forEach((q,i)=>{const a=rows[Math.max(0,i-3)],b=rows[Math.min(last,i+3)],turn=Math.abs(Math.atan2(a.dx*b.ds-a.ds*b.dx,a.dx*b.dx+a.ds*b.ds)),l=Math.hypot(b.x-a.x,b.s-a.s);if(turn>.05)q.half=Math.min(q.half,Math.max(.35,l/turn*.92))})
  soft('half',3)
  for(const q of rows)for(let u=-q.half;u<=q.half;u+=.4)flooded(q.x+q.ds*u,q.s-q.dx*u,q.y)
  waiting.push({rows,silt,free,heavy,seed:chance(rows[0].x+rows[0].s)})
 }
}
// Builds what streams() took in.
export function pour(scene){
 // Where falls land stays known to the scene, for sounds and stones.
 const feet=scene.userData.landings??=[],lines=waiting,where=new Map(),key=(x,s)=>Math.floor(x/3)+8192*Math.floor(s/3);waiting=[]
 lines.forEach((line,n)=>line.rows.forEach((q,i)=>{const k=key(q.x,q.s);if(!where.has(k))where.set(k,[]);where.get(k).push([n,i])}))
 const meeting=(n,q,reach)=>{
  let best=null,least=reach
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [m,i] of where.get(key(q.x+a*3,q.s+b*3))??[])if(m!==n){
   const r=lines[m].rows[i],d=Math.hypot(r.x-q.x,r.s-q.s);if(d<least&&Math.abs(r.y-q.y)<3){least=d;best=[m,i]}
  }
  return best
 }
 lines.forEach((line,n)=>{
  const {rows}=line,last=rows.length-1,end=rows[last],hit=meeting(n,end,Math.max(3,end.half+2))
  let fall=0,speed=.8,churn=0,trip=0,top=null
  rows.forEach((q,i)=>{
   const d=i?q.run-rows[i-1].run:0
   if(q.steep>.35){if(!fall)top=i;fall+=i?Math.max(0,rows[i-1].y-q.y):0}
   else if(fall>.35)land(q,i)
   else fall=0
   churn*=Math.exp(-d/2.6);q.churn=Math.max(q.churn??0,churn)
   // Water picks up speed on a slope and loses it again in a pool.
   const wanted=Math.min(.7+line.silt*.9+4.2*Math.sqrt(q.g),Math.max(1.4+line.silt,Math.sqrt(1.5+11.8*fall)));speed+=(wanted-speed)*(1-Math.exp(-d/(wanted>speed?.5:1.1)));q.speed=speed
   q.trip=trip+=d/speed
  })
  function land(q,i){
   // Here a fall lands.
   churn=Math.max(churn,clamp(.5+fall*.3,0,1));feet.push({x:q.x,y:q.y,s:q.s,dx:q.dx,ds:q.ds,half:q.half,power:clamp(fall/2.5,.25,line.heavy?6:3),drop:fall});if(fall>.45)(line.veils??=[]).push([Math.max(0,top-1),i]);fall=0
  }
  if(fall>.35)land(end,last)
  if(hit){
   // The end slips in under the surface it meets, and stirs it.
   const other=lines[hit[0]].rows,r=other[hit[1]],from=end.y-(r.y-.12),power=clamp(.35+end.steep*.4+end.half*.12,0,1)
   for(let i=last;i>=0&&end.run-rows[i].run<1.6;i--){const w=1-(end.run-rows[i].run)/1.6;rows[i].y=Math.min(rows[i].y,rows[i].y-Math.max(0,from)*w*w)}
   for(let i=Math.max(0,hit[1]-24);i<other.length;i++){const d=other[i].run-r.run;if(d>14)break;(other[i].stir??=[]).push([end,power*Math.exp(-Math.abs(d)/(d<0?.7:3.2)),1.1+Math.max(0,d)*.35])}
   line.joined=true
  }
 })
 for(const line of lines){
  const {rows,silt,heavy,seed}=line,last=rows.length-1,torn=.34
  // The boil starts just above the foot of the fall.
  for(let i=last-1;i>=0;i--)rows[i].churn=Math.max(rows[i].churn,rows[i+1].churn*Math.exp(-(rows[i+1].run-rows[i].run)*1.8))
  const reach=(q,c)=>q.half*(1-.22*q.steep+.2*q.churn)*c*(heavy?1.06+.12*drift(q.run*.9,c<0?1:2):.72+.5*drift(q.run*.55+seed*40,c<0?1:2)-torn*q.steep*drift(q.run*1.7+seed*70,c<0?6:7))
  // A strip of the stream: every so many rows, and how many bands across.
  const strip=(list,across,plain)=>{
   const pos=[],uv=[],flow=[],way=[],trip=[],index=[]
   list.forEach((q,i)=>{
    // Where another stream comes in, the water is stirred on that side.
    const stirred=r=>{let most=q.churn;for(const [e,power,wide] of q.stir??[]){const off=(e.x-q.x)*q.ds-(e.s-q.s)*q.dx-r;most=Math.max(most,power*Math.exp(-off*off/(wide*wide)))}return most}
    const half=q.half*(1-.22*q.steep+.2*q.churn),begun=Math.min(1,Math.min(q.run,line.joined?9:rows[last].run-q.run)/1.6)
    for(const c of across){
     // Water gathers behind a ledge and drops over it, sooner here and later there.
     const part=((q.beat+.9*drift(c*1.7+q.run*.13,3))%1+1)%1,hold=plain?0:Math.min(.42,Math.max(0,(part-smoothstep(part,.4,1))*q.ledge)),r=reach(q,c)
     // Heavy water is round: it stands highest in the middle.
     const round=heavy?(1-c*c)*q.half*.35*q.steep:0
     pos.push(q.x+q.ds*r+q.dx*round,q.y+hold,-(q.s-q.dx*r+q.ds*round));uv.push(c*half,q.run);flow.push(q.steep,stirred(r),q.speed,silt);way.push(q.dx,-q.ds,c,begun);trip.push(q.trip,seed)
    }
    const n=across.length;if(i)for(let c=0;c<n-1;c++){const a=(i-1)*n+c;index.push(a,a+1,a+n,a+n,a+1,a+n+1)}
   })
   const g=new T.BufferGeometry()
   for(const [name,v,n] of [['position',pos,3],['uv',uv,2],['flow',flow,4],['way',way,4],['trip',trip,2]])g.setAttribute(name,new T.Float32BufferAttribute(v,n))
   g.setIndex(index);g.computeVertexNormals()
   const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<-.02)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))
   return add(scene,new T.Mesh(g,streamMaterial()))
  }
  // Close by the water is made of fine pieces. From afar five of them are one plain band, without the ledges: those would look like a row of boxes.
  for(let first=0;first<last;first+=384){
   const block=rows.slice(first,first+385);if(block.length<2)break
   const far=strip(block.filter((_,i)=>i%5===0||i===block.length-1),[-1,0,1],true),reach=far.geometry.boundingSphere;far.userData.sight=[110,1400,reach]
   for(let i=0;i<block.length-1;i+=96)strip(block.slice(i,i+97),columns).userData.sight=[-1,110,reach]
  }
  for(let i=0;i<rows.length;i+=8)spots.push([rows[i].x,rows[i].s,clamp(.22+silt*.3+rows[i].steep*.35+rows[i].churn*.3,0,1)])
  for(let i=0,v=line.veils??[];i<v.length;i+=6)veil(scene,v.slice(i,i+6).map(([a,b])=>rows.slice(a,b+1)),seed,heavy?[1,2,3,4]:[1,2])
 }
 for(const f of feet)if(f.drop>.6)showers.push(f)
 const cells=new Map()
 for(const f of feet){const k=Math.floor(f.x/64)+4096*Math.floor(f.s/64);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(f)}
 for(const list of cells.values())spray(scene,list)
 return feet
}
// Loose water in front of a fall: two thin layers that fall a little faster and further out than the sheet, so
// that it has depth when you walk past it.
let loose
function veil(scene,falls,seed,layers){
 const heavy=layers.length>2
 const pos=[],uv=[],trip=[],index=[]
 for(const rows of falls)for(const k of layers)rows.forEach((q,i)=>{
  const down=rows[0].y-q.y,tall=rows[0].y-rows.at(-1).y,out=(.05+.07*Math.sqrt(down))*k*Math.min(1,down*2),first=pos.length/3
  for(let j=0;j<5;j++){const c=j/2-1,r=c*q.half*(.8+.14*k)*(.85+.3*drift(q.run*.8+k*9,c<0?4:5));pos.push(q.x+q.ds*r+q.dx*out*(1.3-c*c*.6),q.y+.1+out*.3,-(q.s-q.dx*r+q.ds*out*(1.3-c*c*.6)));uv.push(c*q.half,c);trip.push(q.trip*(k>1?.86:.93),seed+k*.31,Math.min(1,down/.5)*smoothstep(tall-down,-.05,.4),k)}
  if(i)for(let j=0;j<4;j++){const a=first-5+j;index.push(a,a+1,a+5,a+5,a+1,a+6)}
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('trip',new T.Float32BufferAttribute(trip,4));g.setIndex(index)
 loose??=new T.ShaderMaterial({name:'veil',transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{uT:time,haze,sun,foamTile:patterns().foam},vertexShader:`
  attribute vec4 trip;uniform float uT;varying vec4 vTrip;varying vec2 q;varying float away;${noise}
  void main(){vTrip=trip;q=uv;vec3 p=position;float at=trip.x-uT;p.y+=(vn(vec2(uv.x*2.3+trip.w*5.,at*4.))-.5)*.12*trip.z;
   vec4 v=modelViewMatrix*vec4(p,1.);away=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`
  uniform sampler2D foamTile;uniform float uT;uniform vec3 haze,sun;varying vec4 vTrip;varying vec2 q;varying float away;
  void main(){vec2 r=vec2(q.x,vTrip.x-uT);vec4 a=texture2D(foamTile,r*vec2(.8,.5)+vTrip.y),b=texture2D(foamTile,r*vec2(2.6,1.35)-vTrip.y);
   float s=a.r*.5+b.r*.25+b.g*.25,edge=1.-smoothstep(.5,1.05,abs(q.y)+(a.r-.5)*.7),body=smoothstep(.5+.05*vTrip.w,.74+.05*vTrip.w,s+edge*.08)*edge*vTrip.z*(vTrip.w>1.5?.5:.68);
   if(body<.01)discard;gl_FragColor=vec4((haze*.62+sun*.2)*(.65+.75*s),body);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 const mesh=add(scene,new T.Mesh(g,loose));mesh.renderOrder=2;mesh.userData.sight=[-1,heavy?400:130,g.boundingSphere]
}
const bodies=[]
function add(scene,mesh){mesh.layers.set(WET);scene.userData.water=true;scene.add(mesh);if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();bodies.push(mesh);return mesh}

// Mist that hangs and drops that jump where falls land. They live in the shader only.
let mist_
function spray(scene,feet){
 const g=new T.InstancedBufferGeometry(),from=[],seed=[],kind=[];g.setIndex([0,1,2,0,2,3])
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 let r=4177;const rnd=()=>(r=r*16807%2147483647)/2147483647
 for(const f of feet){
  const mist=Math.round(4+7*Math.min(5,f.power)),drops=Math.round(10+22*f.power)
  for(let i=0;i<mist+drops;i++){
   const u=(rnd()*2-1)*f.half*.75,back=rnd()*.5
   from.push(f.x+f.ds*u-f.dx*back,f.y,-(f.s-f.dx*u-f.ds*back));seed.push(rnd(),rnd(),rnd(),rnd());kind.push(i<mist?0:1,f.power,f.dx,-f.ds)
  }
 }
 g.setAttribute('from',new T.InstancedBufferAttribute(new Float32Array(from),3));g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4));g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(kind),4))
 g.instanceCount=from.length/3
 mist_??=new T.ShaderMaterial({name:'spray',transparent:true,depthWrite:false,uniforms:{uT:time,under:view.under,underOn:view.on,screen:view.size,haze},vertexShader:`
  attribute vec3 from;attribute vec4 seed,kind;uniform float uT;varying vec2 q;varying float a,dist,mist;varying vec2 cell_;
  void main(){
   q=position.xy;mist=1.-kind.x;cell_=seed.xy*17.;
   float life=mist>.5?mix(2.6,4.4,seed.x):mix(.38,.75,seed.x)*sqrt(kind.y+.35),age=fract(uT/life+seed.w),t=age*life;
   vec3 p=from;vec2 r;float turn=seed.z*6.283;
   if(mist>.5){p+=vec3(kind.z*t*.35+sin(turn)*t*.12,.15+t*.3*(.5+kind.y*.5),kind.w*t*.35+cos(turn)*t*.12);r=vec2(.35+t*.42*(.6+kind.y*.5));a=smoothstep(0.,.25,age)*(1.-age)*(1.-age)*(.2+.03*kind.y);}
   else{float up=mix(1.1,2.9,seed.y)*sqrt(kind.y+.35);vec2 side=vec2(sin(turn),cos(turn))*mix(.2,1.1,seed.y)+kind.zw*.7;p+=vec3(side.x*t,up*t-4.9*t*t,side.y*t);r=vec2(.009+.014*seed.x);a=.75*(1.-age*.5);}
   vec4 v=viewMatrix*vec4(p,1.);dist=-v.z;float far=mist>.5?260.:45.;
   // Drops smaller than a pixel turn faint instead of flickering.
   float least=dist*.0011;if(mist<.5&&r.x<least){a*=r.x/least;r=vec2(least);}
   a*=1.-smoothstep(far*.6,far,dist);v.xy+=q*r;gl_Position=a<.002||dist<.2?vec4(2.,2.,2.,1.):projectionMatrix*v;
  }`,fragmentShader:`uniform sampler2D under;uniform float underOn;uniform vec2 screen;uniform vec3 haze;varying vec2 q,cell_;varying float a,dist,mist;${noise}
  void main(){
   float d=length(q),body=mist>.5?smoothstep(1.,.15,d+(vn(q*1.6+cell_)-.5)*.7):smoothstep(1.,.3,d);
   if(mist>.5&&underOn>.5)body*=smoothstep(0.,.5,texture2D(under,gl_FragCoord.xy/screen).a-dist);
   body*=a*smoothstep(.3,1.6,dist);if(body<.003)discard;gl_FragColor=vec4(haze*(mist>.5?1.05:1.25),body);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 // Room for the mist to rise and the drops to jump.
 g.boundingSphere=new T.Box3().setFromPoints(feet.map(f=>new T.Vector3(f.x,f.y,-f.s))).getBoundingSphere(new T.Sphere());g.boundingSphere.radius+=9
 const mesh=add(scene,new T.Mesh(g,mist_));mesh.renderOrder=3;mesh.userData.sight=[-1,260,g.boundingSphere]
}
const own=[-1,900,null],sun={value:new T.Color()},lens=new T.Frustum(),both=new T.Matrix4()
// Once a frame, before the picture is drawn. Tells whether any water is in sight.
export function flowOn(scene,camera,look=true){
 // With the picture underneath at hand the water mixes it in itself; without it the graphics card does.
 if(material)material.blending=look?T.NoBlending:T.NormalBlending
 time.value=performance.now()*.001%3600;haze.value.copy(scene.fog.color)
 for(const o of scene.children)if(o.isLight){o.layers.enable(WET);if(o.isDirectionalLight)sun.value.copy(o.color).multiplyScalar(o.intensity)}
 camera.updateMatrixWorld();lens.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 let any=false
 for(const m of bodies){
  const [from,to,round]=m.userData.sight??own,d=Math.max(0,(round??m.geometry.boundingSphere).distanceToPoint(camera.position))
  m.visible=d>=from&&d<to
  if(m.visible&&!any)any=lens.intersectsSphere(m.geometry.boundingSphere)
 }
 return any
}
