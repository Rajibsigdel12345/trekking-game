// Stone for any trek. Step stones are single slabs of the rock that is found there, each with its own shape;
// every stone, laid or loose, takes on what its place and the weather do to it: moss in damp shade, lichen high
// up, a dark film near falling water, rain, snow.
import * as T from 'three'
import {snowfall,wetness,settled} from './materials.js'
import {dampness,moist} from './stream.js'

const {smoothstep,lerp,clamp}=T.MathUtils
// Layers of public/trail/textures/stones.jpg, made by build-stone.py.
export const rocks=['gneiss','slate','quartzite','granite']
const layers=rocks.length+1,colours={value:null},reliefs={value:null}
let current=0
const image=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Could not load '+src));i.src=T.DefaultLoadingManager.resolveURL(src)})
// The surfaces, at the size the graphics setting allows.
export async function stoneSurfaces(px){
 px=Math.min(512,px);if(px===current)return
 current=px
 const [c,n]=await Promise.all(['stones','stones_n'].map(async(name,k)=>{
  const img=await image('/trail/textures/'+name+'.jpg'),canvas=document.createElement('canvas');canvas.width=px;canvas.height=px*layers
  const g=canvas.getContext('2d',{willReadFrequently:true}),data=new Uint8Array(px*px*4*layers),size=img.width
  // One layer at a time, so that none bleeds into the next.
  for(let i=0;i<layers;i++){g.drawImage(img,0,i*size,size,size,0,0,px,px);data.set(g.getImageData(0,0,px,px).data,i*px*px*4)}
  const t=new T.DataArrayTexture(data,px,px,layers)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(!k)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
  return t
 }))
 if(px!==current){c.dispose();n.dispose();return}
 const old=[colours.value,reliefs.value];colours.value=c;reliefs.value=n;for(const t of old)t?.dispose()
}

// What a place does to stone. forest(x,s) 0 to 1, metres(y,s) above the sea, rock(h) how common each of the
// rocks is at that height. Answers three numbers that travel with every stone: rock and moss, damp, lichen.
const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)}
const field=(x,s)=>{const i=Math.floor(x),j=Math.floor(s),f=x-i,g=s-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export function climate({forest,metres,rock}){
 const pick=(weights,v)=>{let k=0;v*=weights.reduce((a,b)=>a+b,0);while(k<weights.length-1&&(v-=weights[k])>0)k++;return k}
 return (x,y,s)=>{
  const h=metres(y,s),own=hash(x*3.1,s*2.7),damp=dampness(x,s,y),wood=forest(x,s),high=smoothstep(h,2700,3700)
  // Builders took what lay nearest: a stretch of path is mostly one rock, with strays.
  const share=rock(h),stretch=clamp((field(x/19,s/19)-.5)*1.7+.5,0,.999),kind=pick(share,own<.76?stretch:hash(x*5.3,s*7.9))
  const moss=clamp((wood*.4+.06)*(1-high)*(.45+1.1*field(x/6+9,s/6))+Math.max(damp*.75,moist(x,s,y)*.42)*(1-high*.65)+(own-.5)*.2,0,.98)
  return [kind+moss,clamp(damp*1.15-.12,0,1),clamp((.18+.8*high)*(1-damp)*(.6+.8*own),0,1)]
 }
}
let here=null
export function setClimate(f){here=f}
// Gives every stone of an instanced mesh its place. The numbers ride in the instance colour, which stone does not use.
export function weathered(mesh){
 if(!here||!mesh.material.userData.stone||!mesh.isInstancedMesh)return mesh
 const m=mesh.instanceMatrix.array,list=new Float32Array(mesh.instanceMatrix.count*3)
 for(let i=0;i<mesh.count;i++)list.set(here(m[i*16+12],m[i*16+13],-m[i*16+14]),i*3)
 mesh.instanceColor=new T.InstancedBufferAttribute(list,3)
 return mesh
}

const vertexHead=`varying vec3 vPlace,vStone,vFace;varying float vUp;
`,vertexBody=`#include <defaultnormal_vertex>
 #ifdef USE_INSTANCING_COLOR
  vPlace=instanceColor;
 #else
  vPlace=vec3(0.);
 #endif
 #ifdef USE_INSTANCING
  // A stone that is stretched one way turns its faces the other way.
  mat3 laid=mat3(instanceMatrix);vFace=normalize(mat3(modelMatrix)*laid*(objectNormal/vec3(dot(laid[0],laid[0]),dot(laid[1],laid[1]),dot(laid[2],laid[2]))));
 #else
  vFace=normalize(mat3(modelMatrix)*objectNormal);
 #endif
 vUp=vFace.y;`,vertexEnd=`#include <project_vertex>
 #ifdef USE_INSTANCING
  vStone=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #else
  vStone=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif`
const fragmentHead=`varying vec3 vPlace,vStone,vFace;varying float vUp;uniform float snowfall,wetness;
precision highp sampler2DArray;uniform sampler2DArray stoneMap,stoneRelief;
${settled}
float mossy,soak,crust;
// low: how deep a point lies in the stone's own relief, 0 to 1. rim: how near the edge of a slab.
void weather(inout vec3 c,float low,float rim){
 float moss=fract(vPlace.x),n=layNoise(vStone.xz*2.3+vStone.y*1.9)*.6+layNoise(vStone.xz*8.1-vStone.y*6.3)*.4;
 vec3 a=abs(vFace);vec2 q=a.y>.6?vStone.xz:a.x>a.z?vStone.zy:vStone.xy;
 // Lichen grows in round crusts on dry stone: grey-green, now and then orange.
 crust=0.;
 if(vPlace.z>.05){vec2 g=q*7.,i=floor(g),f=fract(g)-.5;float h=layHash(i),k=layHash(i+17.3),r=.07+.3*k*k;vec2 o=(vec2(layHash(i+3.1),layHash(i+8.7))-.5)*.4;
  crust=smoothstep(r,r-.12,length(f-o)+(n-.5)*.3+(layNoise(q*31.)-.5)*.34)*step(h,vPlace.z*.62)*(.45+.55*layNoise(q*57.));c=mix(c,k>.8?vec3(.42,.2,.045):mix(vec3(.24,.27,.18),vec3(.42,.43,.36),k),crust*.75);}
 mossy=moss<.02?0.:smoothstep(0.,.3,moss*1.35-.92+.3*vUp+(n-.5)*.95+(low-.5)*.45+rim);
 if(mossy>.01)c=mix(c,texture(stoneMap,vec3(q*.9,4.)).rgb*(.75+.5*n),mossy*.94);
 // Water fills the pores: the stone turns darker, moss less so.
 soak=clamp(max(wetness*smoothstep(-.4,.5,vUp),vPlace.y*(.5+.8*n)),0.,1.);
 c*=1.-soak*mix(.52,.3,mossy);
 float white=laidSnow(vStone.xz)*smoothstep(.4,.8,vUp+(n-.5)*.3)*.94;
 c=mix(c,vec3(.60,.625,.66),white);soak*=1.-white;mossy*=1.-white;
}
float film(float rough,float low){
 rough=mix(rough,.95,mossy);
 // A film of water lies in the hollows first.
 return mix(rough,mix(.42,.1,smoothstep(.35,.8,low+soak*.35))*(1.+mossy),soak*smoothstep(-.1,.7,vUp+.25));
}
`
const share=s=>{s.uniforms.snowfall=snowfall;s.uniforms.wetness=wetness;s.uniforms.stoneMap=colours;s.uniforms.stoneRelief=reliefs}
// For stone that keeps its own picture: walls, boulders, roofs.
export function settle(s){
 share(s)
 s.vertexShader=vertexHead+s.vertexShader.replace('#include <defaultnormal_vertex>',vertexBody).replace('#include <project_vertex>',vertexEnd)
 s.fragmentShader=fragmentHead+s.fragmentShader.replace('#include <color_fragment>',`float dark=1.-smoothstep(.03,.34,dot(diffuseColor.rgb,vec3(.33)));weather(diffuseColor.rgb,dark,0.);`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=film(roughnessFactor,dark);`)
}
// For step stones: the rock itself comes from the layers.
export function slabLook(){
 const m=new T.MeshStandardMaterial({name:'step_stone',roughness:.86})
 m.userData.stone=true
 m.onBeforeCompile=s=>{
  share(s)
  s.vertexShader='varying vec3 vCut;varying vec2 vGrain;\n'+vertexHead+s.vertexShader.replace('#include <defaultnormal_vertex>',vertexBody).replace('#include <project_vertex>',vertexEnd+`
  vGrain=vec2(0.);vCut=position;
  #ifdef USE_INSTANCING
   {// Measured in metres, and cut from another part of the rock for every stone.
    vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),o=instanceMatrix[3].xyz;
    vGrain=(normal.y>.5?uv*size.xz:uv*vec2((size.x+size.z)*.5,size.y))*.8;
    float turn=fract(o.x*7.31+o.z*3.17);if(normal.y>.5&&turn>.5)vGrain=vGrain.yx;
    vGrain+=fract(o.xz*vec2(1.37,2.11));}
  #endif`)
  s.fragmentShader='varying vec3 vCut;varying vec2 vGrain;\n'+fragmentHead+s.fragmentShader.replace('#include <color_fragment>',`
   float rock=floor(vPlace.x);vec3 relief=texture(stoneRelief,vec3(vGrain,rock)).xyz;float low=1.-relief.z,own=layHash(floor(vPlace.zy*913.)+rock);
   diffuseColor.rgb=texture(stoneMap,vec3(vGrain,rock)).rgb;
   diffuseColor.rgb*=(.76+.42*own)*mix(vec3(1.),vec3(1.06,.99,.9),fract(own*7.));
   // Boots polish the middle; dirt and moss keep to the edges and the hollows.
   float rim=smoothstep(.3,.52,max(abs(vCut.x),abs(vCut.z)))*step(.5,vUp),side_=1.-smoothstep(.2,.7,vUp);
   diffuseColor.rgb*=1.-.3*rim*(.5+low)-.34*side_*smoothstep(.04,-.12,vCut.y);
   weather(diffuseColor.rgb,low,rim*.5-.22);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=film(mix(roughness,.62,(1.-rim)*(1.-side_)*.6),low);')
   .replace('#include <normal_fragment_maps>',`
   {vec2 bump=relief.xy*2.-1.;if(mossy>.05)bump=mix(bump,texture(stoneRelief,vec3(vStone.xz*.9,4.)).xy*2.-1.,mossy);
    bump*=1.-.6*soak;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 ux=dFdx(vGrain),uy=dFdy(vGrain);
    vec3 a=cross(dy,normal),b=cross(normal,dx),t=a*ux.x+b*uy.x,u=a*ux.y+b*uy.y;float k=max(dot(t,t),dot(u,u));
    if(k>0.)normal=normalize(normal*sqrt(k)+(t*bump.x+u*bump.y)*.9);}`)
 }
 m.customProgramCacheKey=()=>'step_stone'
 return m
}

// A split slab: worn round at the rim, corners knocked off, its top never quite flat. It is as large as the kit's
// slabs, about a metre square and .19 thick with its top at .05, so that it can lie wherever one of those lay.
// tall: a block instead, from its top at 0 down to -1, for stones that stand in water.
export function slab(seed,tall=false){
 const r=()=>(seed=seed*16807%2147483647)/2147483647,pos=[],uv=[],index=[],N=22
 const phase=[r()*6.28,r()*6.28,r()*6.28],chip=[0,1,2,3].map(()=>r()<.55?.05+r()*.13:.015),out=[]
 for(let i=0;i<N;i++){
  const a=(i+.5)/N*6.283,c=Math.cos(a),s=Math.sin(a),p=tall?.62:.36
  let x=.5*Math.sign(c)*Math.abs(c)**p,z=.53*Math.sign(s)*Math.abs(s)**p
  // The corner is knocked off along a line.
  const k=(x>0?1:0)+(z>0?2:0),over=Math.abs(x)/.5+Math.abs(z)/.53-(2-chip[k]*3.2);if(over>0){x-=Math.sign(x)*over*.25;z-=Math.sign(z)*over*.25}
  const wave=1+.028*Math.sin(3*a+phase[0])+.02*Math.sin(7*a+phase[1])+(r()-.5)*.03;out.push([x*wave,z*wave])
 }
 const high=(x,z)=>(tall?-.035:.05)+(tall?.03:.0055)*(Math.sin(x*5+phase[0])+Math.sin(z*4.3+phase[1])*.8+Math.sin((x+z)*7+phase[2])*.4)
 const put=(x,y,z,u,v)=>{pos.push(x,y,z);uv.push(u,v);return pos.length/3-1}
 const ring=f=>out.map(([x,z])=>f(x,z))
 const centre=put(0,high(0,0),0,0,0),tops=[.5,.9,.975].map((k,n)=>ring((x,z)=>put(x*k,high(x*k,z*k)-(n===2?tall?.02:.004:0),z*k,x*k,z*k)))
 let length=0;const along=out.map(([x,z],i)=>{const [a,b]=out[(i+N-1)%N];return length+=Math.hypot(x-a,z-b)})
 const depth=tall?[[.975,-.02],[1.05,-.14],[1.13,-.45],[1.08,-1]]:[[.975,-.004],[1,-.016],[1.01,-.075],[.985,-.18]]
 const sides=depth.map(([k,y],n)=>{const list=out.map(([x,z],i)=>{const j=k+(n?((i*37+n*17+seed)%11/11-.5)*(n>1?.05:.02):0);return put(x*j,(n<1?high(x*k,z*k):tall?0:.05)+y,z*j,along[i],y)});list.push(put(pos[list[0]*3],pos[list[0]*3+1],pos[list[0]*3+2],along[0]+length,y));return list})
 for(let i=0;i<N;i++){
  const j=(i+1)%N;index.push(centre,tops[0][j],tops[0][i])
  for(let k=0;k<2;k++)index.push(tops[k][i],tops[k][j],tops[k+1][i],tops[k+1][i],tops[k][j],tops[k+1][j])
  // The sides are broken faces: every facet has its own corners.
  for(let k=0;k<3;k++){
   const [a,b,c,d]=[sides[k][i],sides[k][i+1],sides[k+1][i],sides[k+1][i+1]].map(v=>put(pos[v*3],pos[v*3+1],pos[v*3+2],uv[v*2],uv[v*2+1]))
   index.push(a,b,c,c,b,d)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 return g
}
