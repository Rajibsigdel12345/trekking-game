// Fields beside the villages: barley, potatoes and buckwheat in furrows, on terraces cut into the slope behind a
// low stone wall. A trek lists them as fields:[[from,to,side,near,far,crop]]: metres along the path, 1 right or -1
// left, and how far from the path they begin and end. trails/common.js levels the ground for them.
import * as T from 'three'
import {snowfall,wetness,settled} from './materials.js'
import {base,bladeLook} from './kit-models.js'

const chance=seed=>()=>(seed=seed*16807%2147483647)/2147483647
// One plant: bent strips from the root. Each strip is [height, half its width, how far it leans, colour at the root, at the tip, from which height].
function plant(strips,seed){
 const r=chance(seed),pos=[],nor=[],col=[],bend=[],index=[]
 for(const [h,w,lean,low,high,from=0,spread=.1,leaf=false] of strips){
  const a=r()*6.283,far=Math.sqrt(r())*spread,x=far*Math.cos(a),z=far*Math.sin(a),turn=r()*6.283,c=Math.cos(turn),s=Math.sin(turn),k=pos.length/3,n=leaf?3:2,shade=.8+.4*r()
  for(let j=0;j<=n;j++){
   const t=j/n,out=lean*(leaf?t:t*t),wide=w*(leaf?Math.sin(Math.PI*(.12+.88*t)):1),y=from+(h-from)*(leaf?t-.35*t*t:t)
   for(const side of [-1,1]){pos.push(x+c*side*wide+s*out,y,z-s*side*wide+c*out);nor.push(s*.4,.9,c*.4);for(let q=0;q<3;q++)col.push(shade*(low[q]+(high[q]-low[q])*t));bend.push(y/h*(leaf?.8:1))}
  }
  for(let j=0;j<n;j++){const q=k+j*2;index.push(q,q+1,q+2,q+2,q+1,q+3)}
 }
 const g=new T.BufferGeometry()
 for(const [name,list,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['bend',bend,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
 g.setIndex(index);return g
}
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i))
// colour: how the whole field looks from afar.
const crops={
 barley:{row:.42,gap:.3,colour:[.50,.38,.15],build:r=>{const list=[];for(let i=0;i<13;i++){const h=.62+.22*r(),lean=.06+.16*r(),ripe=.75+.25*r();list.push([h,.0045,lean,[.12,.12,.03],[.50*ripe,.38*ripe,.12],0,.16],[h+.11,.013,lean+.05,[.52*ripe,.38*ripe,.12],[.66*ripe,.50*ripe,.2],h-.02,.16])}for(let i=0;i<7;i++)list.push([.3+.22*r(),.008,.22+.1*r(),[.08,.11,.03],[.34,.32,.09],0,.14]);return list}},
 potato:{row:.62,gap:.36,colour:[.13,.19,.06],build:r=>many(26,()=>{const h=.16+.3*r();return [h,.034+.018*r(),.12+.16*r(),[.03,.055,.018],r()<.16?[.36,.30,.08]:[.12,.2,.055],h*.25,.13,true]})},
 buckwheat:{row:.36,gap:.27,colour:[.50,.33,.31],build:r=>{const list=[];for(let i=0;i<9;i++){const h=.4+.26*r(),lean=.05+.12*r();list.push([h,.004,lean,[.3,.05,.05],[.42,.1,.09],0,.15]);for(let k=0;k<5;k++)list.push([h+.05*r(),.0095,.03+.03*r(),r()<.4?[.66,.26,.3]:[.8,.6,.6],r()<.4?[.8,.42,.46]:[.9,.84,.82],h-.04-.05*r(),.17,true])}for(let i=0;i<16;i++)list.push([.18+.3*r(),.026,.09+.08*r(),[.06,.09,.03],r()<.35?[.42,.12,.06]:[.16,.22,.07],.08,.14,true]);return list}}
}
let soil,look
function soils(){
 const load=(file,colour)=>{const t=new T.TextureLoader().load(base+'textures/'+file+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(colour)t.colorSpace=T.SRGBColorSpace;return t}
 const m=new T.MeshStandardMaterial({name:'field_soil',map:load('dirt',true),normalMap:load('dirt_n'),roughness:.97})
 m.onBeforeCompile=s=>{
  s.uniforms.snowfall=snowfall;s.uniforms.wetness=wetness
  s.vertexShader='attribute vec4 crop;varying vec4 vCrop;varying vec3 vSpot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCrop=crop;vSpot=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec4 vCrop;varying vec3 vSpot;uniform float snowfall,wetness;\n'+settled+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // From afar the soil takes the colour of what grows on it, as the plants themselves are no longer drawn.
   float off=smoothstep(34.,56.,distance(vSpot,cameraPosition)),rough_=.7+.6*layNoise(vSpot.xz*2.3);diffuseColor.rgb*=vec3(.72,.60,.50)*(1.-.4*wetness);
   diffuseColor.rgb=mix(diffuseColor.rgb,vCrop.rgb*rough_,off*vCrop.a);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90),laidSnow(vSpot.xz)*(.62+.3*(1.-vCrop.a)));`)
 }
 m.customProgramCacheKey=()=>'field_soil';return m
}
// Hands back what shows the plants only as far as they can be told from the coloured soil.
export function fields(scene,list,{ground,pathX},scale=1){
 const plots=[]
 const at=new T.Matrix4(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0),place=new T.Vector3(),size=new T.Vector3(),tint=new T.Color()
 for(const [from,to,side,near,far,name] of list??[]){
  const crop=crops[name],r=chance(Math.round(from*31+near*7+far)+(side>0?0:977)),long=to-from,deep=far-near,rows=Math.max(3,Math.floor(deep/crop.row)),steps=Math.ceil(long/.9)
  soil??=soils();look??=bladeLook(34,54)
  // Furrows along the path; the outermost line dips into the ground, so no edge floats.
  const pos=[],uv=[],mix=[],index=[],wide=rows*2+1
  for(let i=0;i<=steps;i++)for(let j=0;j<wide;j++){
   const t=from+long*i/steps,a=near+deep*j/(wide-1)+.09*Math.sin(t*.7+near),x=pathX(t)+side*a,end=!i||i===steps||!j||j===wide-1,ridge=j%2
   pos.push(x,ground(x,t)+(end?-.12:ridge?.17:.045),-t);uv.push(a/2.2,t/2.2);mix.push(...crop.colour,end?0:ridge?1:.55)
   if(i&&j){const k=i*wide+j;index.push(...(side>0?[k-wide-1,k-wide,k,k-wide-1,k,k-1]:[k-wide-1,k,k-wide,k-wide-1,k-1,k]))}
  }
  const g=new T.BufferGeometry();for(const [key,l,n] of [['position',pos,3],['uv',uv,2],['crop',mix,4]])g.setAttribute(key,new T.Float32BufferAttribute(l,n))
  g.setIndex(index);g.computeVertexNormals();const bed=new T.Mesh(g,soil);bed.name='field';bed.receiveShadow=true;scene.add(bed)
  // The plants stand on the ridges, in cells of about ten metres that are left out when they are out of sight.
  const shapes=[0,1].map(k=>{const all=crop.build(chance(311+k*97+name.length)),g=plant(scale<.8?all.filter((_,i)=>i%4<2).map(q=>[q[0],q[1]*1.5,...q.slice(2)]):all,53+k*17);g.userData.step=true;return g}),gap=crop.gap/Math.min(1,scale),cells=Math.max(1,Math.round(long/10))
  for(let c=0;c<cells;c++)for(const [k,shape] of shapes.entries()){
   const set=[]
   for(let j=0;j<rows;j++)for(let t=from+long*c/cells+gap*(k+.5);t<from+long*(c+1)/cells;t+=gap*2){
    if(t<from+.5||t>to-.5||r()<.05)continue
    const s=t+(r()-.5)*.14,a=near+deep*(j*2+1)/(wide-1)+.09*Math.sin(s*.7+near)+(r()-.5)*.09,x=pathX(s)+side*a,b=.82+.4*r()
    set.push([at.compose(place.set(x,ground(x,s)+.13,-s),turn.setFromAxisAngle(up,r()*6.283),size.set(b/Math.min(1,scale)**.5,b*(.9+.25*Math.sin(s*.31+a*.4)*r()),b/Math.min(1,scale)**.5)).clone(),.8+.34*r()])
   }
   if(!set.length)continue
   const m=new T.InstancedMesh(shape,look,set.length);set.forEach(([q,l],i)=>{m.setMatrixAt(i,q);m.setColorAt(i,tint.setRGB(l,l,l*.96))});m.name='crop';m.receiveShadow=true;m.computeBoundingSphere();m.boundingSphere.radius+=1;scene.add(m);plots.push(m)
  }
 }
 return (x,s)=>{for(const m of plots){const {center:c,radius}=m.boundingSphere;m.visible=Math.hypot(c.x-x,c.z+s)<radius+62}}
}
